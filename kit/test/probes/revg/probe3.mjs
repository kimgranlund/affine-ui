// Review-g probe: static markup parsed after the kit is defined (the bundle as a classic script), new build against the build at a3d6c7d.
import { readFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/no-native-review-g';
const HERE = '/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/revg';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const markup = `<form id="f">
<ui-select id="p1" name="p1" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select>
<ui-select id="p2" name="p2" value="c" placeholder="Pick"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select>
<ui-select id="p3" name="p3"><div data-part="list"><ui-option value="a" disabled>A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
<ui-select id="p4" name="p4"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
<ui-select id="p5" name="p5" placeholder="Pick" required><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
</form><script>window.__same = !window.__t && !window.__m;</script>`;
const mark = `<script>window.__t = false; setTimeout(() => { window.__t = true; }); { const mc = new MessageChannel(); mc.port1.onmessage = () => { window.__m = true; }; mc.port2.postMessage(0); }</script>`;
const page1 = (head, tail) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/tokens/tokens.css"><link rel="stylesheet" href="/kit/kit.css">${head}${mark}</head><body style="margin:0;font-size:14px">${markup}${tail}</body></html>`;
const pages = {
  'bundle in head, this tip': page1('<script src="/kit/dist/affine-ui.min.js"></script>', ''),
  'bundle in head, a3d6c7d': page1('<script src="/old-dist.js"></script>', ''),
  'bundle at the end of body, this tip': page1('', '<script src="/kit/dist/affine-ui.min.js"></script>'),
  'module in head, this tip': page1('<script type="module" src="/kit/components/index.js"></script>', ''),
};
const oldDist = readFileSync(`${HERE}/old-dist.js`, 'utf8');
for (const name of ['chromium', 'firefox', 'webkit']) {
  const browser = await engines[name].launch();
  const page = await (await browser.newContext()).newPage();
  page.on('pageerror', (e) => console.log(`${name} pageerror: ${e.message}`));
  await page.route(`${base}/old-dist.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: oldDist }));
  let i = 0;
  for (const [label, body] of Object.entries(pages)) {
    const url = `${base}/parse${++i}.html`;
    await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body }));
    await page.goto(url);
    await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ['p1', 'p2', 'p3', 'p4', 'p5'].map((id) => { const s = document.getElementById(id); return `${id} ${JSON.stringify(s.value)}/${JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent)}/${JSON.stringify(new FormData(document.getElementById('f')).get(id))}`; }).join(' | ') + ` | markup parsed in the head script's task: ${window.__same}`);
    console.log(`${name} | ${label} (want p1 b, p2 c, p3 b, p4 a, p5 ""): ${r}`);
  }
  await browser.close();
}
server.close();
