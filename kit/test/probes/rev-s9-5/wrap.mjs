// A select under an ancestor marked data-part="value": does it follow its options at all? Three bundles, chromium.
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
    const url = `${base}/wrap-${which}.html`;
    await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body><form id="f"><div data-part="value"><ui-select id="w" name="w" aria-label="w" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></form><script src="${bundle}"></script></body>` }));
    await page.goto(url);
    await page.waitForFunction(() => customElements.get('ui-select'));
    await page.waitForTimeout(150);
    const res = await page.evaluate(async () => {
      const wait = () => new Promise((r) => setTimeout(r, 60)), s = document.getElementById('w');
      const read = () => JSON.stringify(s.value) + '/' + JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent) + '/' + JSON.stringify(new FormData(document.getElementById('f')).get('w'));
      const seen = [`start ${read()}`];
      s.querySelector('ui-option[value=b]').textContent = 'Bee'; await wait(); seen.push(`chosen option relabelled Bee ${read()}`);
      s.querySelector('ui-option[value=b]').remove(); await wait(); seen.push(`chosen option removed ${read()}`);
      return seen.join(' | ');
    });
    console.log(`${which}: ${res}`);
  }
} finally { await browser.close(); }
server.close();
