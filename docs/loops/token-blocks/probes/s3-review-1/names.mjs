// Usage: node names.mjs <worktree> [base-rev]
// Lists (1) the case count of each component at the worktree and at a base revision of kit/test/cases.js,
// (2) every listed property with the sentinel scripts/check.mjs would set, grouped by which arm of the sentinel table it takes.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [tree, rev = '819b1f7'] = process.argv.slice(2);
if (!tree) { console.log('usage: node names.mjs <worktree> [base-rev]'); process.exit(2); }
const list = (await import(join(tree, 'kit/components/registry.ts'))).default;
const head = await import(join(tree, 'kit/test/cases.js'));
const dir = mkdtempSync(join(tmpdir(), 'cases-'));
writeFileSync(join(dir, 'cases.mjs'), execFileSync('git', ['show', `${rev}:kit/test/cases.js`], { cwd: tree }));
const old = await import(join(dir, 'cases.mjs'));
console.log('cases per component: base -> head (extra names)');
let a = 0, b = 0;
for (const c of list) {
  const x = old.cases(c), y = head.cases(c); a += x.length; b += y.length;
  console.log(`  ${c.id.padEnd(12)} ${String(x.length).padStart(3)} -> ${String(y.length).padStart(3)}  properties ${c.properties?.length ?? 0}  ${y.filter((k) => !x.some((o) => o.name === k.name)).map((k) => k.name).join(' | ')}`);
}
console.log(`  total ${a} -> ${b}`);
const src = execFileSync('grep', ['-n', 'const sentinel', join(tree, 'scripts/check.mjs')]).toString();
const sentinel = new Function('return ' + src.slice(src.indexOf('(n) =>')).replace(/;\s*$/, ''))();
const arms = {};
for (const c of list) for (const p of c.properties ?? []) (arms[sentinel(p.name)] ??= []).push(`${p.name} [${p.default}]`);
for (const [v, names] of Object.entries(arms)) { console.log(`\nsentinel ${v}: ${names.length}`); for (const n of names) console.log('  ' + n); }
