// @ts-check
/**
 * preview.mjs: the preview door: a local page of every screen of a document file in every state, redrawn whenever the file changes, whoever changed
 * it (the CLI, an agent, a chat). It holds no rule about the document: what it shows comes from `export` and `check` lines run as the `ci` caller, none that writes.
 *
 *   createPreview({ file, world, root? }) → { handle({ method, url }) → { status, type, body }, digest() → string }
 *   servePreview(preview, { port?, host?, every?, route? }) → Promise<{ url, close() }>   127.0.0.1 only; GET /events streams a hash of the file each time it changes
 *
 * Only the Host 127.0.0.1 or localhost at its port is answered. Routes: `/` the page (preview.html beside this file), `/state.json` what it draws (name, digest, screens and states, check, the last change,
 * proposals), `/screen/<id>?state=<s>` that screen's export (a state it does not have is a 404) or its refusal (422), and, given `root` (a checkout, whose exports link `/tokens/…` and `/kit/…`), those folders' files.
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { open } from './store.mjs';
import { Refusal } from '../document.js';

const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.html': 'text/html' };
const esc = (/** @type {string} */ s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);
const page = (/** @type {string} */ title, /** @type {string} */ text) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title></head><body><pre style="white-space:pre-wrap;font:13px/1.5 ui-monospace,monospace;color:#a11">${esc(text)}</pre></body></html>`;

/** @param {{ file: string, world: any, root?: URL | null }} options */
export function createPreview({ file, world, root = null }) {
  const session = () => open(file, { world, caller: 'ci', surface: 'ci' }).session;
  const read = (/** @type {any} */ s, /** @type {string} */ line) => s.run(line)[0];
  /** @param {any} s */
  function state(s) {
    const doc = s.doc, last = s.history().at(-1) ?? null, check = read(s, 'check');
    return { name: doc.name, digest: s.digest(), screens: doc.screens.map((/** @type {any} */ x) => ({ id: x.id, name: x.name, states: ['base', ...Object.keys(x.states)] })),
      check: check.ok ? check.text : '', last: last && { line: last.line, why: last.why, by: last.by }, proposals: s.proposals().length };
  }
  /** @param {{ method: string, url: string }} req @returns {{ status: number, type: string, body: string | Buffer, cors?: string }} */
  function handle({ method, url }) {
    if (method !== 'GET' && method !== 'HEAD') return { status: 405, type: 'text/plain', body: 'GET only' };
    const u = new URL(url, 'http://preview');
    let path;
    try { path = decodeURIComponent(u.pathname); } catch { return { status: 400, type: 'text/plain', body: 'a malformed escape in the path' }; }
    try {
      if (path === '/') return { status: 200, type: 'text/html', body: readFileSync(new URL('./preview.html', import.meta.url)) };
      if (path === '/state.json' || path === '/chat') return { status: 200, type: 'application/json', body: path === '/chat' ? '{"ready":false}' : JSON.stringify(state(session())) }; // a chat's route answers /chat first
      const screen = /^\/screen\/([\w-]+)$/.exec(path);
      if (screen) {
        // The state must be one of the screen's, by name, so a query cannot add words to the line (a base=, a why): the review of L-491.
        const s = session(), st = u.searchParams.get('state') ?? 'base', known = s.doc.screens.find((/** @type {any} */ x) => x.id === screen[1]);
        if (st !== 'base' && !(known && Object.hasOwn(known.states, st))) return { status: 404, type: 'text/plain', body: known ? `@${screen[1]} has no such state; its states: base${Object.keys(known.states).map((n) => `, ${n}`).join('')}` : `no screen @${screen[1]}` };
        const r = read(s, `export @${screen[1]}${st === 'base' ? '' : ` state=${st}`} base=/`);
        return r.ok ? { status: 200, type: 'text/html', body: r.text } : { status: 422, type: 'text/html', body: page(`@${screen[1]}`, `refused (${r.error.code}): ${r.error.message}${r.error.teach ? `\ntry: ${r.error.teach}` : ''}`) };
      }
      if (root && /^\/(tokens|kit)\/[\w./-]+$/.test(path) && !path.split('/').includes('..')) {
        const f = new URL(`.${path}`, root), ext = /** @type {keyof typeof TYPES} */ (path.slice(path.lastIndexOf('.')));
        if (TYPES[ext] && existsSync(f) && statSync(f).isFile()) return { status: 200, type: TYPES[ext], body: readFileSync(f), cors: '*' }; // the frames are sandboxed (origin null), so their module scripts need it
      }
      return { status: 404, type: 'text/plain', body: `no ${path} here` };
    } catch (e) {
      return { status: 500, type: 'text/html', body: page('refused', `refused (${/** @type {any} */ (e).code ?? 'error'}): ${/** @type {any} */ (e).message}`) };
    }
  }
  /** A hash of the file's bytes, or "" with no file: what /events compares. Not the document's digest, which a proposal or a rejection leaves as it was. */
  const digest = () => { try { return existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16) : ''; } catch { return 'unreadable'; } };
  return { handle, digest };
}

/** @param {ReturnType<typeof createPreview>} preview @param {{ port?: number, host?: string, every?: number, route?: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => boolean }} [options] @returns {Promise<{ url: string, close: () => Promise<void> }>} */
export function servePreview(preview, { port = 4180, host = '127.0.0.1', every = 250, route } = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) return Promise.reject(new Refusal('port', `${port} is no port: give one from 1 to 65535`, '--port=0, for any free one'));
  /** @type {Set<import('node:http').ServerResponse>} */ const streams = new Set();
  let seen = preview.digest();
  const timer = setInterval(() => { const d = preview.digest(); if (d !== seen) { seen = d; for (const s of streams) s.write(`data: ${d}\n\n`); } }, every);
  const server = createServer((req, res) => {
    // Only this machine's names for the server: a page on another name that resolves here (DNS rebinding) is refused.
    const port = /** @type {import('node:net').AddressInfo} */ (server.address()).port;
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host ?? '')) { res.writeHead(403, { 'content-type': 'text/plain' }); res.end('this preview answers only 127.0.0.1 and localhost'); return; }
    if (route?.(req, res)) return; // the chat's POST /chat (chat.mjs), behind the same Host check
    if (req.url === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(`data: ${seen}\n\n`); streams.add(res); req.on('close', () => streams.delete(res)); return;
    }
    const r = preview.handle({ method: req.method ?? 'GET', url: req.url ?? '/' });
    res.writeHead(r.status, { 'content-type': `${r.type}; charset=utf-8`, 'cache-control': 'no-store', ...(r.cors ? { 'access-control-allow-origin': r.cors } : {}) }); res.end(req.method === 'HEAD' ? undefined : r.body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', (/** @type {any} */ e) => { clearInterval(timer); reject(e.code === 'EADDRINUSE' ? new Refusal('port', `port ${port} is in use, perhaps by another preview`, `--port=${port + 1}`) : e); });
    server.listen(port, host, () => {
      const a = /** @type {import('node:net').AddressInfo} */ (server.address());
      resolve({ url: `http://${host}:${a.port}/`, close: () => new Promise((done) => { clearInterval(timer); for (const s of streams) s.end(); server.close(() => done()); server.closeAllConnections(); }) });
    });
  });
}
