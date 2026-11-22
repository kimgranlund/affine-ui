// uncapped: paint.mjs with its 6-line cap on differences removed, so "red on these cases only" can be read from the output.
//   node uncapped.mjs <worktree> [paint's own arguments…]
//   UNCAP_ENGINES=chromium,firefox   run fewer engines        UNCAP_FRAMES=F14,dark   run fewer frames
//   UNCAP_SUMMARY=1                  print, after the run, the distinct "frame" and "case" names that had a difference, per component line
// It reads <worktree>/docs/loops/token-blocks/paint.mjs, changes only what is listed in `patches` (each must apply exactly once), writes the
// result to the OS temp dir and runs it. Nothing in the comparison, the frames' HTML or the cases is touched.
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const head = resolve(process.argv[2]);
const rest = process.argv.slice(3);
const url = (p) => pathToFileURL(join(head, p)).href;
let src = readFileSync(join(head, 'docs/loops/token-blocks/paint.mjs'), 'utf8');
const patches = [
  ["'../../../scripts/lib.mjs'", JSON.stringify(url('scripts/lib.mjs'))],
  ["new URL('../../../', import.meta.url)", `new URL(${JSON.stringify(pathToFileURL(head).href + '/')})`],
  ["for (const from of ['playwright',", `for (const from of [${JSON.stringify(url('node_modules/playwright/index.mjs'))},`],
  ['for (const l of lines.slice(0, 6))', 'for (const l of lines)'],
  ['if (lines.length > 6)', 'if (false)'],
  ["for (const name of ['chromium', 'firefox', 'webkit']) {", "for (const name of (process.env.UNCAP_ENGINES ?? 'chromium,firefox,webkit').split(',')) {"],
  ["{ key: 'bare', size: 16, tokens: false },\n];", "{ key: 'bare', size: 16, tokens: false },\n].filter((f) => !process.env.UNCAP_FRAMES || process.env.UNCAP_FRAMES.split(',').includes(f.key));"],
];
for (const [from, to] of patches) {
  if (src.split(from).length !== 2) { console.log(`uncapped: cannot patch paint.mjs, expected exactly one of: ${from}`); process.exit(3); }
  src = src.replace(from, () => to);
}
const dir = mkdtempSync(join(tmpdir(), 'uncapped-'));
const file = join(dir, 'paint.uncapped.mjs');
writeFileSync(file, src);
const run = spawnSync(process.execPath, [file, ...rest], { cwd: head, encoding: 'utf8', maxBuffer: 1 << 30 });
rmSync(dir, { recursive: true, force: true });
process.stdout.write(run.stdout);
process.stderr.write(run.stderr);
if (process.env.UNCAP_SUMMARY) {
  // difference lines are "        <frame> · <case> · <what>"; a case name may itself hold " · " (variant · state), so the what is the last part
  let line = '';
  const sum = new Map();
  for (const l of run.stdout.split('\n')) {
    if (/^(pass|FAIL)  /.test(l)) { line = l.replace(/\s+\(.*$/, ''); continue; }
    if (!l.startsWith('        ') || l.trim().startsWith('driver:')) continue;
    const parts = l.trim().split(' · ');
    if (parts.length < 3) continue;
    const s = sum.get(line) ?? { frames: new Set(), cases: new Set(), props: new Set() };
    s.frames.add(parts[0]); s.cases.add(parts.slice(1, -1).join(' · ')); s.props.add(parts.at(-1).replace(/: .*$/, '').replace(/^<[^>]+>#\d+/, (m) => m.replace(/#\d+/, '')));
    sum.set(line, s);
  }
  console.log('---- summary of differences');
  for (const [k, s] of sum) console.log(`${k}\n    frames: ${[...s.frames].join(', ')}\n    cases:  ${[...s.cases].join(' | ')}\n    what:   ${[...s.props].slice(0, 12).join(' | ')}${s.props.size > 12 ? ` | and ${s.props.size - 12} more` : ''}`);
}
console.log(`uncapped: paint exited ${run.status}`);
process.exit(run.status ?? 1);
