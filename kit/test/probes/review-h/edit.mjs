// usage: node edit.mjs <worktree> <case>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [wt, which] = process.argv.slice(2);
const edit = (rel, fn) => { const f = join(wt, rel); const s = readFileSync(f, 'utf8'); const t = fn(s); if (t === s) throw new Error(`no change made to ${rel}`); writeFileSync(f, t); };
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`anchor not found exactly once: ${a.slice(0, 60)}`); return s.replace(a, () => b); };
const SUITE = 'kit/test/browser.test.js';
const cases = {
  'pre-chromium': () => edit(SUITE, (s) => 'if (/Chrome/.test(navigator.userAgent)) while (true) {}\n' + s),
  'pre-firefox': () => edit(SUITE, (s) => 'if (/Firefox/.test(navigator.userAgent)) while (true) {}\n' + s),
  'pre-webkit': () => edit(SUITE, (s) => 'if (!/Chrome|Firefox/.test(navigator.userAgent)) while (true) {}\n' + s),
  // Chromium: a wait that is never met inside the first test. Firefox: the page hangs after the suite has finished, inside the check's props evaluate.
  'intest-after': () => edit(SUITE, (s) => {
    s = once(s, "await test('html: every kind of hole, written once and updated in place', async () => {", "await test('html: every kind of hole, written once and updated in place', async () => {\n  if (/Chrome/.test(navigator.userAgent)) await new Promise(() => {});");
    return once(s, 'window.results = results;', "window.results = results;\nif (/Firefox/.test(navigator.userAgent)) { const make = document.createElement; document.createElement = function (t) { if (t === 'ui-tier') for (;;) {} return make.apply(this, arguments); }; }");
  }),
  // three real failures: one in the suite, one on the demo, one on the jig (needs a build)
  'real-fails': () => {
    edit(SUITE, (s) => once(s, "await test('html: every kind of hole, written once and updated in place', async () => {", "await test('html: every kind of hole, written once and updated in place', async () => {\n  throw new Error('reviewer break: the first test of the suite');"));
    edit('demo/index.html', (s) => once(s, '<ui-select aria-label="Region" placeholder="Choose a region">', '<ui-select placeholder="Choose a region">'));
    edit('jig/jig.src.html', (s) => once(s, '.jig ui-textarea, .tool ui-textarea { width: 100%; }', '.jig ui-textarea, .tool ui-textarea { width: 100%; }\n#note { position: absolute; left: -300vw; }'));
  },
  'demo-pre-firefox-old': () => edit('demo/demo.js', (s) => 'if (/Firefox/.test(navigator.userAgent)) while (true) {}\n' + s),
  'demo-post-webkit': () => edit('demo/demo.js', (s) => s + '\nif (!/Chrome|Firefox/.test(navigator.userAgent)) addEventListener("load", () => setTimeout(() => { for (;;) {} }, 0));\n'),
  'jig-block': () => edit('jig/jig.src.html', (s) => once(s, '.jig ui-textarea, .tool ui-textarea { width: 100%; }', '.jig ui-textarea, .tool ui-textarea { width: 100%; display: block; }')),
};
if (!cases[which]) throw new Error('unknown case ' + which);
cases[which]();
console.log('edited for', which);
