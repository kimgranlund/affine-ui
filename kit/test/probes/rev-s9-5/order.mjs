// n30, step 1, with the order of the page's own observer callbacks logged. Chromium, three bundles.
import { readFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-rev-s9-5';
const HERE = '/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/rev-s9-5';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import(`${WT}/node_modules/playwright/index.js`);
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const olds = { '996d689': readFileSync(`${HERE}/dist-996d689.js`, 'utf8'), 'edd9d8e': readFileSync(`${HERE}/dist-edd9d8e.js`, 'utf8') };
const browser = await engines.chromium.launch();
try {
  for (const [which, bundle] of [['tip', `${base}/kit/dist/affine-ui.min.js`], ['996d689', `${base}/dist-996d689.js`], ['edd9d8e', `${base}/dist-edd9d8e.js`]]) {
    const page = await (await browser.newContext()).newPage();
    for (const [k, body] of Object.entries(olds)) await page.route(`${base}/dist-${k}.js`, (r) => r.fulfill({ contentType: 'text/javascript', body }));
    const url = `${base}/order-${which}.html`;
    await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body><form id="f"></form><script src="${bundle}"></script></body>` }));
    await page.goto(url);
    await page.waitForFunction(() => customElements.get('ui-select'));
    const res = await page.evaluate(async () => {
      const A = window.AffineUI, f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 60));
      const host = document.createElement('div'); f.append(host);
      const v = A.signal('b'), opts = A.signal(['a', 'b', 'c']);
      A.render(A.html`<ui-select id="tq" name="tq" aria-label="tq" value=${() => v.value}><div data-part="list">${() => opts.value.map((x) => A.html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`, host); await wait();
      const s = document.getElementById('tq'), log = [];
      const names = () => [...s.querySelectorAll('ui-option')].map((o) => o.getAttribute('value')).join('');
      new MutationObserver((records) => log.push(`observer: ${records.map((r) => r.type === 'attributes' ? `${r.target.localName} attr ${r.attributeName}: ${r.oldValue} > ${r.target.getAttribute(r.attributeName)}` : `${r.target.localName}[${r.target.getAttribute("data-part") ?? ""}] +${r.addedNodes.length} -${r.removedNodes.length}`).join(', ')}; options ${names()}; value ${s.value}`)).observe(s, { subtree: true, childList: true, attributes: true, attributeFilter: ["value"], attributeOldValue: true });
      v.value = 'y'; log.push('wrote v'); await null; log.push(`after await: attr ${s.getAttribute('value')}, options ${names()}`); opts.value = ['x', 'y', 'z']; log.push('wrote opts'); await wait();
      log.push(`end: value ${s.value}`);
      return log.join(' | ');
    });
    console.log(`${which}: ${res}`);
  }
} finally { await browser.close(); }
server.close();
