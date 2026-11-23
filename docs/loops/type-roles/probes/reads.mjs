// For each token name given (or every token of the type and color groups), which kit stylesheets read it: var(--name followed by , ) or space.
// node reads.mjs <repo> [names...]
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const root = process.argv[2];
const walk = async (dir) => (await readdir(join(root, dir), { recursive: true })).filter((f) => f.endsWith('.css')).map((f) => `${dir}/${f}`);
const files = [...await walk('kit/components'), ...await walk('kit/recipes'), ...await walk('kit/blocks'), ...await walk('kit/shells')];
const texts = new Map();
for (const f of files) texts.set(f, (await readFile(join(root, f), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ''));
let names = process.argv.slice(3);
if (!names.length) {
  const reg = (await import(join(root, 'tokens/registry.ts'))).default;
  for (const g of reg.filter((g) => ['type', 'color'].includes(g.id))) names.push(...g.constants.map((c) => c.name), ...g.derived.map((d) => d.name));
  names.push('--font-mono');
}
const owner = (f) => { const p = f.split('/'); return p[1] === 'components' ? p[2] : `${p[1].slice(0, -1)}-${p[2]}`; };
for (const n of names) {
  const re = new RegExp(`var\\(\\s*${n}\\s*[,)]`);
  const hit = [...new Set(files.filter((f) => re.test(texts.get(f))).map(owner))].sort();
  const comps = hit.filter((h) => !/^(recipe|block|shell)-/.test(h));
  const rest = hit.filter((h) => /^(recipe|block|shell)-/.test(h));
  console.log(`${n}\t${comps.length}\t${rest.length}\t${comps.join(' ')}\t${rest.join(' ')}`);
}
