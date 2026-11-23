// A static file server for the demo and the browser tests, node scripts/serve.mjs [port]. It also builds the test kit, /kit/test/kit.iife.js, once per server.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testKit } from './lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

/** The site, generated from the source as it is on disk now. A child process, because this process has the manifests and `site/` modules cached from its first import: a reload must show an edit without a build or a restart. */
const freshSite = () => new Promise((resolve, reject) => execFile(process.execPath, ['--input-type=module', '-e', "import { siteHtml } from './scripts/lib.mjs'; process.stdout.write(await siteHtml());"],
  { cwd: root, maxBuffer: 256 * 1024 * 1024 }, (error, out, err) => (error ? reject(new Error(err || error.message)) : resolve(out))));

export function serve(port = 0) {
  let kit; // built once per server, on the first request
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    // The root is the site, live: what `npm run build` would write to site/dist/site.html, from the source as it is now. A failure is shown, not hidden behind the last build.
    if (path === '/') {
      try { const body = await freshSite(); res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(body); }
      catch (error) { res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }); res.end(`the site did not build from the source:\n\n${error.message}`); }
      return;
    }
    if (path === '/kit/test/kit.iife.js') {
      try { kit ??= testKit(); const body = await kit; res.writeHead(200, { 'content-type': 'text/javascript' }); res.end(body); }
      catch (error) { kit = undefined; res.writeHead(500); res.end(String(error.message)); }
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
  const server = await serve(Number(process.argv[2]) || Number(process.env.PORT) || 8080);
  const at = `http://127.0.0.1:${server.address().port}`;
  console.log(`${at}/  the site, live from the source\n${at}/demo/  the demo\n${at}/jig/dist/jig.html  the jig, as built`);
}
