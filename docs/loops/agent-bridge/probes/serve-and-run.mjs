// Usage: node serve-and-run.mjs <worktree> <probe-page.js> [engines=chromium]
// Serves <worktree> on a free port, adds /__probe.html (a stage and the probe module at /__probe.js), prints window.probe as JSON per engine.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [worktree, probe, engineArg = 'chromium'] = process.argv.slice(2);
if (!worktree || !probe) { console.error('usage: node serve-and-run.mjs <worktree> <probe.js> [chromium,firefox,webkit]'); process.exit(2); }
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__probe.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end('<!doctype html><meta charset="utf-8"><body><div id="stage"></div><script type="module" src="/__probe.js"></script>'); }
  const file = url.pathname === '/__probe.js' ? path.resolve(probe) : url.pathname.startsWith('/__') ? path.join(path.dirname(path.resolve(probe)), url.pathname.slice(3)) : path.join(worktree, decodeURIComponent(url.pathname));
  fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end('no'); } res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const pw = await import(pathToFileURL(path.join(worktree, 'node_modules/playwright/index.mjs')).href);
for (const name of engineArg.split(',')) {
  const browser = await pw[name].launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/__probe.html`);
  const out = await page.waitForFunction(() => window.probe, null, { timeout: 30000 }).then((h) => h.jsonValue()).catch((e) => ({ timeout: String(e) }));
  console.log(`=== ${name}`);
  for (const [k, v] of Object.entries(out)) console.log(`${k}: ${JSON.stringify(v)}`);
  if (errors.length) console.log('page errors:', errors);
  await browser.close();
}
server.close();
