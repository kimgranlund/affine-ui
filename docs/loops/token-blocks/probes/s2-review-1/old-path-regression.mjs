// Review probe, S2 of the token-blocks loop: the rules for unmarked stylesheets say the same after the range as before it.
// node old-path-regression.mjs <worktree> <base-commit>
// For each fault in a real, unmarked stylesheet it runs the static check twice, with scripts/check.mjs as committed and as it was at <base-commit>
// (written to scripts/.check-base.mjs for the run, then removed), and compares every line but the new self-test line.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const [tree, baseCommit] = process.argv.slice(2);
if (!tree || !baseCommit) { console.error('usage: node old-path-regression.mjs <worktree> <base-commit>'); process.exit(2); }
const P = (f) => join(tree, f);
const restore = () => spawnSync('git', ['checkout', '--', 'kit'], { cwd: tree });
const baseFile = P('scripts/.check-base.mjs');
const edit = (f, from, to) => { const t = readFileSync(P(f), 'utf8'), out = t.replace(from, to); if (out === t) throw new Error(`edit changed nothing in ${f}: ${from}`); writeFileSync(P(f), out); };
const B = 'kit/components/button/button.css';
const faults = [
  ['nothing', () => {}],
  ['a wrong colour fallback', () => edit(B, 'var(--color-bench, white)', 'var(--color-bench, black)')],
  ['a wrong focus-ring fallback', () => edit(B, 'var(--focus-ring, 2px solid teal)', 'var(--focus-ring, 2px solid red)')],
  ['a wrong constant fallback', () => edit(B, 'var(--border, 1px)', 'var(--border, 2px)')],
  ['a token read with no fallback', () => edit(B, 'var(--control-height, 2.375em)', 'var(--control-height)')],
  ['a token read in a styling declaration', () => edit(B, 'gap: var(--button-gap)', 'gap: var(--gutter, 0.4375em)')],
  ['an em outside a fallback', () => edit(B, 'ui-button:state(disabled) { opacity: 0.45;', 'ui-button:state(disabled) { padding: 0.5em;')],
  ['a manifest default changed', () => edit('kit/components/button/button.manifest.ts', '{ name: "--button-bg", default: "var(--color-bench, white)" }', '{ name: "--button-bg", default: "var(--color-bench, snow)" }')],
  ['a property the manifest does not list', () => edit(B, 'ui-button[hidden]', 'ui-button:hover { --button-extra: 1px; }\n  ui-button[hidden]')],
  ['a token read in a base file', () => edit('kit/components/toggle/toggle.css', 'cursor: pointer;', 'cursor: pointer; gap: var(--gutter, 0.4375em);')],
  ['tier.css reads a token', () => edit('kit/components/tier/tier.css', /\{/, '{ } ui-tier { gap: var(--gutter, 0.4375em); } @layer kit {')],
];
const run = (script) => { const r = spawnSync(process.execPath, [script, '--static'], { cwd: tree, encoding: 'utf8' }); return { status: r.status, text: (r.stdout + r.stderr).split('\n').filter((l, i, a) => !l.includes('the token-block rules catch each fault') ).join('\n') }; };
try {
  writeFileSync(baseFile, spawnSync('git', ['show', `${baseCommit}:scripts/check.mjs`], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout);
  for (const [what, setUp] of faults) {
    restore(); setUp();
    const head = run('scripts/check.mjs'), base = run('scripts/.check-base.mjs');
    const fails = head.text.split('\n').filter((l) => l.startsWith('FAIL') && !/is current/.test(l));
    console.log(`${head.text === base.text && head.status === base.status ? 'same' : 'DIFFERENT'}  exit ${head.status}/${base.status}  ${what}: ${fails.length} FAIL line(s) besides stale generated pages${fails.length ? ' — ' + fails.join(' | ').slice(0, 160) : ''}`);
    if (head.text !== base.text) { const a = head.text.split('\n'), b = base.text.split('\n'); a.forEach((l, i) => { if (l !== b[i]) console.log(`   head: ${l}\n   base: ${b[i]}`); }); }
  }
} finally { restore(); rmSync(baseFile, { force: true }); }
