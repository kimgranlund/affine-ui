// The jig keeps its own palette: every element's computed colours in the built jig equal those of the built jig at a base commit,
// in both media and with data-theme. node probe-jig.mjs <worktree> <base-commit>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { wt, pw, say, done } from './lib.mjs';
const baseCommit = process.argv[3] ?? '6ce84e7';
const before = execFileSync('git', ['-C', wt, 'show', `${baseCommit}:jig/dist/jig.html`], { encoding: 'utf8', maxBuffer: 1 << 28 });
const after = readFileSync(join(wt, 'jig/dist/jig.html'), 'utf8');
const snap = () => {
  const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'caretColor', 'textDecorationColor', 'boxShadow', 'backgroundImage', 'accentColor', 'colorScheme'];
  const out = [];
  for (const el of document.querySelectorAll('*')) { if (['SCRIPT', 'STYLE', 'HEAD', 'META', 'TITLE', 'LINK'].includes(el.tagName)) continue; for (const pseudo of [null, '::before', '::after']) { const s = getComputedStyle(el, pseudo); out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.dataset.part ? '[' + el.dataset.part + ']' : ''}${pseudo ?? ''} | ` + props.map((p) => s[p]).join(' | ')); } }
  const probe = document.createElement('i'); probe.style.outline = 'var(--focus-ring)'; document.body.append(probe); const s = getComputedStyle(probe); out.push(`ring | ${s.outlineColor} ${s.outlineStyle} ${s.outlineWidth}`); probe.remove();
  return out;
};
for (const engine of ['chromium', 'firefox', 'webkit']) {
  const browser = await pw[engine].launch();
  const shots = {};
  for (const [label, html] of [['before', before], ['after', after]]) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    await context.route(/^https?:\/\/(?!probe\.test)/, (r) => r.abort());
    await context.route('http://probe.test/jig.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
    const page = await context.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    for (const [media, theme] of [['light', null], ['dark', null], ['light', 'dark'], ['dark', 'light']]) {
      await page.emulateMedia({ colorScheme: media, reducedMotion: 'reduce' });
      await page.goto('http://probe.test/jig.html'); await page.waitForFunction(() => customElements.get('ui-button'));
      if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      await page.waitForTimeout(600);
      shots[`${label} ${media} ${theme}`] = await page.evaluate(snap);
    }
    shots[`${label} errors`] = errors;
    await context.close();
  }
  for (const [media, theme] of [['light', null], ['dark', null], ['light', 'dark'], ['dark', 'light']]) {
    const a = shots[`before ${media} ${theme}`], b = shots[`after ${media} ${theme}`];
    const bad = []; if (a.length !== b.length) bad.push(`element count ${a.length} to ${b.length}`); else for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) bad.push(`${a[i]}  =>  ${b[i]}`);
    say(!bad.length, `${engine}: jig, ${media} media, data-theme ${theme}: ${a.length} computed colour rows equal ${baseCommit}`, `${bad.length} differ; first: ${bad.slice(0, 3).join(' ;; ')}`);
  }
  say(!shots['after errors'].length, `${engine}: jig: no page error`, shots['after errors'].join(' | '));
  await browser.close();
}
done();
