// Usage: node run.mjs <worktree (for node_modules)> <root to serve: a tree with kit/ and tokens/> <scenarios.js> [engines]
// Serves <root>, adds /__probe.html and /__scenarios.js, exposes drive(), prints window.probe (an object of name -> lines) per engine.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const [worktree, root, scen, engineArg = 'chromium,firefox,webkit'] = process.argv.slice(2);
if (!worktree || !root || !scen) { console.error('usage: node run.mjs <worktree> <root> <scenarios.js> [engines]'); process.exit(2); }
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml' };
const ids = ['icon', 'button', 'field', 'field-group', 'input', 'select', 'option', 'number', 'textarea', 'slider', 'checkbox', 'switch', 'radio-group', 'radio', 'stack', 'card', 'join'];
const css = ['/tokens/tokens.geometry.css', '/tokens/tokens.color.css', '/tokens/tokens.motion.css', '/tokens/reset.css', '/kit/components/text/text.css', '/kit/components/toggle/toggle.css', ...ids.map((i) => `/kit/components/${i}/${i}.css`)];
const PAGE = `<!doctype html><meta charset="utf-8"><title>probe</title>${css.map((h) => `<link rel="stylesheet" href="${h}">`).join('')}<body><div id="stage"></div>
<script type="module">${ids.map((i) => `import '/kit/components/${i}/${i}.define.js';`).join('')}
import('/__scenarios.js').catch((e) => { window.probe = { error: [String(e && e.stack || e)] }; });</script>`;
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/__probe.html') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGE); }
  const file = url.pathname === '/__scenarios.js' ? path.resolve(scen) : path.join(root, decodeURIComponent(url.pathname));
  fs.readFile(file, (err, data) => { if (err) { res.writeHead(404); return res.end('no'); } res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }); res.end(data); });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const pw = (await import(pathToFileURL(path.join(worktree, 'node_modules/playwright/index.js')).href)).default;
for (const name of engineArg.split(',')) {
  const browser = await pw[name].launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.exposeFunction('drive', async (steps) => {
    for (const s of steps) {
      if ('type' in s) await page.keyboard.type(s.type);
      else if ('press' in s) await page.keyboard.press(s.press);
      else if ('down' in s) { await page.mouse.move(...s.down); await page.mouse.down(); }
      else if ('move' in s) await page.mouse.move(...s.move);
      else if ('up' in s) { await page.mouse.move(...s.up); await page.mouse.up(); }
      else if ('click' in s) await page.mouse.click(...s.click);
      else if ('insert' in s) await page.keyboard.insertText(s.insert);
    }
  });
  await page.goto(`${base}/__probe.html`);
  const out = await page.waitForFunction(() => window.probe, null, { timeout: 90000 }).then((h) => h.jsonValue()).catch((e) => ({ timeout: [String(e)] }));
  console.log(`=== ${name}`);
  for (const [k, v] of Object.entries(out)) { console.log(`## ${k}`); for (const line of v) console.log(`   ${line}`); }
  if (errors.length) console.log('page errors:', JSON.stringify(errors));
  await browser.close();
}
server.close();
