// usage: node edit.mjs <worktree> <case>
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
const [wt, which] = process.argv.slice(2);
const edit = (rel, fn) => { const f = join(wt, rel); const s = readFileSync(f, 'utf8'); const t = fn(s); if (t === s) throw new Error(`no change made to ${rel}`); writeFileSync(f, t); };
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`anchor not found exactly once: ${a.slice(0, 60)}`); return s.replace(a, () => b); };
const SUITE = 'kit/test/browser.test.js';
const oldScript = () => writeFileSync(join(wt, 'scripts/check.mjs'), execSync('git show 0bc4116^:scripts/check.mjs', { cwd: wt, encoding: 'utf8', maxBuffer: 1 << 26 }));
const cases = {
  // normal run with the script as it was before the fix
  'old-normal': () => oldScript(),
  // the reported break: the demo hangs before load, every engine
  'demo-pre-all': () => edit('demo/demo.js', (s) => 'while (true) {}\n' + s),
  'demo-pre-all-old': () => { oldScript(); edit('demo/demo.js', (s) => 'while (true) {}\n' + s); },
  'demo-pre-chromium': () => edit('demo/demo.js', (s) => 'if (/Chrome/.test(navigator.userAgent)) while (true) {}\n' + s),
  // the jig hangs before load, every engine (needs a build)
  'jig-pre-all': () => edit('jig/jig.src.html', (s) => once(s, '<head>', '<head>\n<script>while (true) {}</script>')),
  // one break per engine: chromium: the demo hangs after load (180s bound). firefox: a call in the kit part throws after the suite finished. webkit: the suite page hangs before load (60s bound).
  'three-ends': () => {
    edit('demo/demo.js', (s) => s + '\nif (/Chrome/.test(navigator.userAgent)) addEventListener("load", () => setTimeout(() => { for (;;) {} }, 0));\n');
    edit(SUITE, (s) => 'if (!/Chrome|Firefox/.test(navigator.userAgent)) while (true) {}\n' + once(s, 'window.results = results;', "window.results = results;\nif (/Firefox/.test(navigator.userAgent)) customElements.get = () => { throw new Error('reviewer break: a call in the kit part'); };"));
  },
  // the kit part's own goto: chromium: the suite page navigates away while loading (repo content only). firefox: the goto call throws. webkit: the page is closed under the goto.
  'kit-goto': () => {
    edit(SUITE, (s) => "if (/Chrome/.test(navigator.userAgent)) location.replace('about:blank');\n" + s);
    edit('scripts/check.mjs', (s) => once(s, "const results = await (async () => { await page.goto(", "const results = await (async () => { if (name === 'firefox') throw new Error('reviewer break: goto in the kit part'); if (name === 'webkit') await page.close(); await page.goto("));
  },
};
if (!cases[which]) throw new Error('unknown case ' + which);
cases[which]();
console.log('edited for', which);
