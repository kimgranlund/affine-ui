// Reviewer's probes, part 3, on the kit's real controls (none uses the path yet): what a ui-field label click gives a ui-checkbox per engine,
// and what proposeChange does with a key whose accessor normalises (ui-slider's value). Usage: node probe3.mjs <worktree> [engine,...]
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const worktree = process.argv[2];
if (!worktree) { console.error('usage: node probe3.mjs <worktree> [engines]'); process.exit(2); }
const { serve } = await import(pathToFileURL(join(worktree, 'scripts/serve.mjs')).href);
const pw = (await import(pathToFileURL(join(worktree, 'node_modules/playwright/index.js')).href)).default;
const wanted = (process.argv[3] ?? 'chromium,firefox,webkit').split(',');
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
for (const name of wanted) {
  const browser = await pw[name].launch();
  const page = await (await browser.newContext()).newPage();
  await page.goto(`${base}/kit/test/?only=none`);
  await page.waitForFunction(() => window.results);
  await page.evaluate(async () => {
    const { sourceOf } = await import('/kit/core/change.js');
    const stage = document.getElementById('stage');
    stage.innerHTML = '<ui-field label="Field label"><ui-checkbox id="cb">Own text</ui-checkbox></ui-field><ui-field label="Switch label"><ui-switch id="sw"></ui-switch></ui-field>';
    await new Promise((r) => setTimeout(r, 50));
    window.got = [];
    for (const id of ['cb', 'sw']) document.getElementById(id).addEventListener('click', (e) => window.got.push({ id, trusted: e.isTrusted, detail: e.detail, pointerType: e.pointerType, sourceOf: sourceOf(e), checked: e.currentTarget.checked }));
  });
  for (const sel of ['ui-field:nth-of-type(1) > [data-part="label"]', 'ui-field:nth-of-type(2) > [data-part="label"]', '#cb']) { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + 8, b.y + b.height / 2); }
  const clicks = await page.evaluate(() => window.got);
  const slider = await page.evaluate(async () => {
    const stage = document.getElementById('stage');
    stage.innerHTML = '<ui-slider aria-label="s" min="0" max="100" step="10" value="50"></ui-slider>';
    await new Promise((r) => setTimeout(r, 50));
    const el = stage.firstElementChild, seen = [];
    el.addEventListener('beforechange', (e) => seen.push(['beforechange', e.detail.previous, e.detail.value]));
    el.addEventListener('input', () => seen.push(['input', el.value]));
    const a = el.proposeChange('value', 52, { reason: 'drag', announce: 'input' });   // snaps back to 50: no change
    const b = el.proposeChange('value', '68', { reason: 'drag', announce: 'input' }); // reads 70 after
    return { a, b, reads: el.value, seen };
  });
  console.log(`\n== ${name}\nlabel clicks: ${JSON.stringify(clicks)}\nslider: ${JSON.stringify(slider)}`);
  await browser.close();
}
server.close();
process.exit(0);
