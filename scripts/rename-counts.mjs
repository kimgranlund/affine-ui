// The rename counts of docs/vocabulary.json: how many places each retired label is still written, by folder. `check` recounts them for a rename in use (scripts/token-schema.mjs renameDrift); a done one keeps its figures before and after,
// and docs/loops/type-roles/probes/counts.mjs prints the same query. Generated files, run records and the vocabulary itself are left out.
// node scripts/rename-counts.mjs [root]  prints JSON { query: { pattern, total, files, byFolder } }
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const QUERIES = {
  'recipe (the word)': /\brecipes?\b/gi,
  'kit/recipes (the path)': /kit\/recipes\b/g,
  'recipe-<id> (keys, stems, test files)': /\brecipe-[a-z]/g,
  'RecipeManifest, defineRecipe': /\b(RecipeManifest|defineRecipe)\b/g,
  'a11y.pattern (objects in manifests)': /\bpattern:\s*\{\s*name:/g,
  'a11y.pattern (the field named in code and docs)': /a11y\.pattern|\.pattern\b/g,
  'Prop.role (values in manifests)': /\brole:\s*"(content|id|state|config)"/g,
  'Prop.role (code that reads it)': /\bp\.role\b/g,
};
const skipFile = (f) => f.startsWith('docs/loops/') || /^kit\/catalog\./.test(f) || /^tokens\/tokens\.[a-z]+\.css$/.test(f) || f === 'docs/vocabulary.json';
const skipDir = (d) => ['node_modules', 'dist', '.git'].includes(d) || d === '.claude/worktrees' || d === '.worktrees';
async function walk(root, dir = '') {
  const out = [];
  for (const e of await readdir(join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) { if (!skipDir(e.name) && !skipDir(rel)) out.push(...(await walk(root, rel))); }
    else if (!skipFile(rel) && /\.(m?js|ts|css|html|md|json)$/.test(e.name)) out.push(rel);
  }
  return out;
}
const folder = (f) => { const p = f.split('/'); if (p.length === 1) return '(root)'; if (p[0] === 'kit' && p.length > 2) return `kit/${p[1]}`; if (p[0] === '.claude') return '.claude'; return p[0]; };

/** { query: { pattern, total, files, byFolder } } for the tree at `root`. */
export async function countRenames(root) {
  const texts = [];
  for (const f of await walk(root)) texts.push([f, await readFile(join(root, f), 'utf8')]);
  const out = {};
  for (const [label, re] of Object.entries(QUERIES)) {
    const by = {}; let total = 0, files = 0;
    for (const [f, t] of texts) { const n = (t.match(re) ?? []).length; if (n) { by[folder(f)] = (by[folder(f)] ?? 0) + n; total += n; files++; } }
    out[label] = { pattern: String(re), total, files, byFolder: Object.fromEntries(Object.entries(by).sort()) };
  }
  return out;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await countRenames(process.argv[2] ?? process.cwd()), null, 1));
