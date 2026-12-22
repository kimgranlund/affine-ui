// A static file server for the demo and the browser tests, node scripts/serve.mjs [port]. It also builds the test kit, /kit/test/kit.iife.js, and builds it again after a source changes,
// and answers POST /api/model, one model request with the key from its environment (model-route.mjs); `npm run serve` loads .env into that environment
// (Node's --env-file-if-exists, D242): the server process reads the file, and nothing prints from it.
// The generated files are not in git (D63): run as a command, it builds every one first, then answers the site, the built demo and the jig from the source at each request.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testKit } from './build/bundles.mjs';
import { build } from './build/outputs.mjs';
import { handleModel, localHost } from './model-route.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

/** A page generated from the source as it is on disk now (`siteHtml`, `demoHtml`, `jigHtml`, each from the module of `PAGE_MODULE`). A child process, because this process has the manifests and `site/` modules cached from its first import: a reload must show an edit without a build or a restart. */
const PAGE_MODULE = { siteHtml: 'site-data', demoHtml: 'pages', jigHtml: 'pages' };
export const freshPage = (fn) => new Promise((resolve, reject) => execFile(process.execPath, ['--input-type=module', '-e', `import { ${fn} } from './scripts/build/${PAGE_MODULE[fn]}.mjs'; process.stdout.write(await ${fn}());`],
  { cwd: root, maxBuffer: 256 * 1024 * 1024 }, (error, out, err) => (error ? reject(new Error(err || error.message)) : resolve(out))));
/** The built pages a live server answers from the source at each request, by path. The root is always live; `check`'s server reads the demo and the jig from what its build wrote, since a child process per request is too slow for its bounds. */
export const LIVE = { '/demo/dist/demo.html': 'demoHtml', '/jig/dist/jig.html': 'jigHtml' };

/** `live`: answer LIVE's pages from the source too (the command does). `fresh(fn)` makes one; a fixture passes its own. `bundle()` makes the test kit; a fixture passes its own. */
export function serve(port = 0, { live = false, fresh = freshPage, bundle = testKit } = {}) {
  const server = createServer(async (req, res) => {
    // Only this machine's names (a rebinding page names another), and no dotfile or dot folder: `.env`, which `npm run serve` loads the key from, sits in the root served here (D242), beside `.git` and `.claude`.
    if (!localHost(req.headers.host)) { res.writeHead(403); res.end('this server answers 127.0.0.1, localhost and [::1] only'); return; }
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    if (path.split(/[/\\]/).some((part) => part.startsWith('.'))) { res.writeHead(404); res.end('not found'); return; }
    // The root is the site, live: what `npm run build` would write to site/dist/site.html, from the source as it is now. A failure is shown, not hidden behind the last build.
    const made = path === '/' ? 'siteHtml' : live ? LIVE[path] : undefined;
    if (made) {
      try { const body = await fresh(made); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(body); }
      catch (error) { res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }); res.end(`${path === '/' ? 'the site' : path} did not build from the source:\n\n${error.message}`); }
      return;
    }
    // One Messages API request for a page of this server, with the key read from this process's environment at each request (model-route.mjs, D215).
    if (path === '/api/model') {
      const chunks = []; for await (const c of req) chunks.push(c);
      const { status, json } = await handleModel({ method: req.method ?? 'GET', headers: req.headers, body: Buffer.concat(chunks).toString('utf8') }, { env: process.env, fetch });
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(json));
      return;
    }
    if (path === '/kit/test/kit.iife.js') {
      try { const body = await bundle(); res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(body); }
      catch (error) { res.writeHead(500); res.end(String(error.message)); }
      return;
    }
    const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // A clone has no generated file: build them all (the token files the pages link, the catalog), writing only those that changed.
  const failed = Object.entries(await build()).filter(([, r]) => r.error);
  for (const [path, r] of failed) console.error(`${path} does not build: ${r.error.message.split('\n')[0]}`);
  const server = await serve(Number(process.argv[2]) || Number(process.env.PORT) || 8080, { live: true });
  const at = `http://127.0.0.1:${server.address().port}`;
  console.log(`${at}/  the site, live from the source\n${at}/demo/  the demo\n${at}/demo/dist/demo.html and ${at}/jig/dist/jig.html  the demo and the jig as built, from the source at each request\nthe token files and the catalog are as built at start: rerun npm run build after editing a token stylesheet or a manifest`);
}
