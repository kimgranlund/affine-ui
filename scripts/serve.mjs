// A static file server for the demo and the browser tests, node scripts/serve.mjs [port]. It also builds the test kit, /kit/test/kit.iife.js, once per server.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { testKit } from './lib.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

export function serve(port = 0) {
  let kit; // built once per server, on the first request
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    if (path === '/') { res.writeHead(302, { location: '/demo/' }); res.end(); return; }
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
  console.log(`http://127.0.0.1:${server.address().port}/demo/`);
}
