// @ts-check
/**
 * chat.mjs: the chat door (D233): a person types what they want, in the terminal or in the preview page, and the model loop (model.mjs) edits
 * the file as the `agent` caller while the preview redraws. It imports model.mjs, preview.mjs and store.mjs; it holds no rule about the document.
 *
 *   startChat({ file, world, chat, port?, input, output, served? }) → Promise<void>   the preview with its chat on, and a prompt on input, until input ends
 *   chatRoute(chat, run) → (req, res) → boolean     GET /chat (is a chat here), POST /chat { text } → { say, steps } or { error }
 *
 * Words go to the model. A message that starts with "/" is the person's own line, run as the `person` caller (`/undo`, `/accept p1`, `/tree`),
 * in either place. POST /chat answers only a page of this server (its Origin), with a JSON body under 64 KiB; one message at a time (409 while busy).
 * The key stays in this process: no response and no page holds it.
 */
import { createInterface } from 'node:readline';
import { open, save } from './store.mjs';
import { createPreview, servePreview } from './preview.mjs';
import { render } from '../session.js';
import { Refusal } from '../document.js';

/** The person's own line on the file. @param {string} file @param {any} world @param {string} line */
export function personLine(file, world, line) {
  try {
    const { session } = open(file, { world, caller: 'person', surface: 'cli' }), before = session.script(), results = session.run(line);
    if (session.script() !== before) save(file, session);
    return { ok: results.every((r) => r.ok), text: results.map(render).join('\n') };
  } catch (e) { if (!(e instanceof Refusal)) throw e; return { ok: false, text: `refused (${e.code}): ${e.message}` }; } // a file that no longer replays: the chat goes on
}

/** @param {{ ask: (text: string, o?: any) => Promise<any>, busy: () => boolean }} chat @param {(line: string) => { ok: boolean, text: string }} run */
export function chatRoute(chat, run) {
  /** @param {import('node:http').IncomingMessage} req @param {import('node:http').ServerResponse} res @returns {boolean} */
  return (req, res) => {
    if (req.url !== '/chat') return false;
    const reply = (/** @type {number} */ status, /** @type {any} */ json) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(json)); };
    if (req.method === 'GET') { reply(200, { ready: true }); return true; }
    if (req.method !== 'POST') { reply(405, { error: 'GET or POST only' }); return true; }
    if (req.headers.origin !== `http://${req.headers.host}`) { reply(403, { error: 'only a page of this preview may send a message' }); return true; }
    if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) { reply(415, { error: 'send JSON: { "text": "…" }' }); return true; }
    let body = '', over = false;
    req.setEncoding('utf8');
    req.on('data', (c) => { if (!over) body += c; if (body.length > 65536) over = true; });
    req.on('end', async () => {
      if (over) return reply(413, { error: 'a message is at most 64 KiB' });
      /** @type {any} */ let m; try { m = JSON.parse(body); } catch { return reply(400, { error: 'the body is not JSON' }); }
      const text = typeof m?.text === 'string' ? m.text.trim() : '';
      if (!text) return reply(400, { error: 'say something: { "text": "…" }' });
      if (text.startsWith('/')) { const r = run(text.slice(1)); return reply(r.ok ? 200 : 422, { say: r.text, steps: [] }); }
      if (chat.busy()) return reply(409, { error: 'the model is still answering the last message' });
      try { reply(200, await chat.ask(text)); } catch (e) { reply(502, { error: /** @type {any} */ (e).message }); }
    });
    return true;
  };
}

/** @param {{ file: string, world: any, chat: any, port?: number, root?: URL | null, input: NodeJS.ReadableStream, output: { write: (s: string) => any }, served?: (s: any) => any }} o */
export async function startChat({ file, world, chat, port = 4180, root = null, input, output, served }) {
  const run = (/** @type {string} */ line) => personLine(file, world, line);
  const s = await servePreview(createPreview({ file, world, root }), { port, route: chatRoute(chat, run) });
  output.write(`preview and chat of ${file}: ${s.url}\nsay what to design; a line starting with / is your own (/undo, /accept p1); end with Ctrl+D\n`);
  await served?.(s);
  const rl = createInterface({ input, terminal: false });
  try {
    for await (const raw of rl) {
      const text = raw.trim();
      if (!text) continue;
      if (text.startsWith('/')) { output.write(`${run(text.slice(1)).text}\n`); continue; }
      try {
        const r = await chat.ask(text, { onStep: (/** @type {any} */ st) => output.write(`  ${st.ok ? '·' : '✗'} ${st.tool}${st.input?.lines ? `: ${st.input.lines.join(' ; ')}` : st.input?.line ? `: ${st.input.line}` : ''}${st.ok ? '' : ` (${st.text.split('\n')[0]})`}\n`) });
        output.write(`${r.say}\n`);
      } catch (e) { output.write(`refused (chat): ${/** @type {any} */ (e).message}\n`); }
    }
  } finally { await s.close(); }
}
