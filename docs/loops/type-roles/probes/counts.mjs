// Counts of each rename's touch points, by folder, in a tree. Generated files and run records are left out.
// node counts.mjs <repo>  -> JSON { label: { pattern, total, files, byFolder } }
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const root = process.argv[2];
const skip = (f) => /(^|\/)(node_modules|dist|\.git)(\/|$)/.test(f) || f.startsWith('docs/loops/') || f.startsWith('.claude/worktrees/') || /^kit\/catalog\./.test(f) || /^tokens\/tokens\.[a-z]+\.css$/.test(f) || f === 'docs/vocabulary.json';
const all = (await readdir(root, { recursive: true })).filter((f) => !skip(f) && /\.(m?js|ts|css|html|md|json)$/.test(f));
const texts = [];
for (const f of all) { try { texts.push([f, await readFile(join(root, f), 'utf8')]); } catch { /* a folder */ } }
const folder = (f) => { const p = f.split('/'); if (p.length === 1) return '(root)'; if (p[0] === 'kit' && p.length > 2) return `kit/${p[1]}`; if (p[0] === '.claude') return '.claude'; return p[0]; };
const Q = {
  'recipe (the word)': /\brecipes?\b/gi,
  'kit/recipes (the path)': /kit\/recipes\b/g,
  'recipe-<id> (keys, stems, test files)': /\brecipe-[a-z]/g,
  'RecipeManifest, defineRecipe': /\b(RecipeManifest|defineRecipe)\b/g,
  'a11y.pattern (objects in manifests)': /\bpattern:\s*\{\s*name:/g,
  'a11y.pattern (the field named in code and docs)': /a11y\.pattern|\.pattern\b/g,
  'Prop.role (values in manifests)': /\brole:\s*"(content|id|state|config)"/g,
  'Prop.role (code that reads it)': /\bp\.role\b/g,
};
const out = {};
for (const [label, re] of Object.entries(Q)) {
  const by = {}; let total = 0, files = 0;
  for (const [f, t] of texts) { const n = (t.match(re) ?? []).length; if (n) { by[folder(f)] = (by[folder(f)] ?? 0) + n; total += n; files++; } }
  out[label] = { pattern: String(re), total, files, byFolder: Object.fromEntries(Object.entries(by).sort()) };
}
console.log(JSON.stringify(out, null, 1));
