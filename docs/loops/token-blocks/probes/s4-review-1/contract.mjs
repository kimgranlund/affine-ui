// S4 review 1: button.manifest.ts against the plan's contract. Usage: node contract.mjs <worktree> [--base=a867184]
// The 12 old names keep their defaults (read from the base commit); the 20 new ones are transcribed from plan.md, S4; tokens and colors are unchanged.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const tree = resolve(process.argv[2]);
const rev = (process.argv.find((a) => a.startsWith('--base=')) ?? '--base=a867184').slice(7);
const head = (await import(pathToFileURL(join(tree, 'kit/components/button/button.manifest.ts')).href)).default;
const dir = mkdtempSync(join(tmpdir(), 'contract-'));
mkdirSync(join(dir, 'kit/components/button'), { recursive: true });
for (const f of ['kit/manifest.ts', 'kit/components/button/button.manifest.ts']) writeFileSync(join(dir, f), execFileSync('git', ['show', `${rev}:${f}`], { cwd: tree }));
const base = (await import(pathToFileURL(join(dir, 'kit/components/button/button.manifest.ts')).href)).default;
const plan = {
  '--button-primary-bg': 'var(--color-accent, teal)', '--button-primary-border-color': 'var(--color-accent, teal)', '--button-primary-fg': 'var(--color-on-accent, white)',
  '--button-quiet-bg': 'transparent', '--button-quiet-border-color': 'transparent', '--button-pressed-bg': 'var(--color-tint, gainsboro)',
  '--button-pressed-border-color': 'var(--color-ink, black)', '--button-quiet-pressed-bg': 'transparent', '--button-quiet-pressed-fg': 'var(--color-ink, black)',
  '--button-sm-height': 'var(--nested-height, calc(24em / 14))', '--button-sm-padding-inline': 'var(--margin, 0.5em)', '--button-sm-gap': 'calc(var(--gutter, 0.5em) / 2 + var(--margin, 0.5em))',
  '--button-sm-radius': 'var(--nested-radius, calc(3em / 14))', '--button-sm-icon-margin': 'calc(-1 * var(--margin, 0.5em))', '--button-sm-icon-box-size': 'var(--nested-height, calc(24em / 14))',
  '--button-sm-icon-glyph-size': 'var(--text-label, 1em)', '--button-font-weight': '500', '--button-line-height': '1', '--button-focus-offset': '2px', '--button-disabled-opacity': '0.45',
};
const bad = [];
if (head.properties.length !== 32) bad.push(`${head.properties.length} names, the contract says 32`);
base.properties.forEach((p, i) => { const q = head.properties[i]; if (q?.name !== p.name || q.default !== p.default) bad.push(`old name ${p.name}: ${p.default} -> ${q?.name} ${q?.default}`); });
for (const [n, d] of Object.entries(plan)) { const q = head.properties.find((p) => p.name === n); if (!q) bad.push(`missing ${n}`); else if (q.default !== d) bad.push(`${n}: ${q.default}, the plan says ${d}`); }
for (const q of head.properties.slice(base.properties.length)) if (!(q.name in plan)) bad.push(`not in the plan: ${q.name}`);
for (const k of ['tokens', 'colors', 'props', 'states', 'children', 'events']) if (JSON.stringify(head[k]) !== JSON.stringify(base[k])) bad.push(`${k} changed`);
console.log(bad.length ? `FAIL  ${bad.join('; ')}` : `pass  button.manifest.ts: 32 properties, the 12 of ${rev} unchanged, the 20 new as the plan lists them; tokens, colors, props, states, children and events unchanged`);
process.exit(bad.length ? 1 : 0);
