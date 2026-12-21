// Runs the check's own bare-"layer" and word rules over text the check does not read: kit/core comments, kit and token manifests, the READMEs, llms.txt, decisions.
import fs from 'node:fs'; import path from 'node:path';
const R = process.argv[2];
const { bareLayerProblems, scriptWords, WORD_RULES } = await import(path.join(R, 'scripts/token-schema.mjs'));
const walk = (d, f, out = []) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/node_modules|dist|test/.test(p)) walk(p, f, out); } else if (f(p)) out.push(p); } return out; };
const groups = {
  'kit/core comments': walk('kit/core', (p) => p.endsWith('.js')).map((f) => [f, scriptWords(fs.readFileSync(path.join(R, f), 'utf8')).replace(/\/\/|\/\*\*?|\*\//g, '  ')]),
  manifests: walk('kit', (p) => p.endsWith('.manifest.ts')).map((f) => [f, scriptWords(fs.readFileSync(path.join(R, f), 'utf8'))]),
  readmes: ['README.md', 'llms.txt', 'packages/kit/README.md', 'packages/tokens/README.md', 'packages/catalog/README.md'].map((f) => [f, fs.readFileSync(path.join(R, f), 'utf8')]),
  decisions: [['docs/decisions.md', fs.readFileSync(path.join(R, 'docs/decisions.md'), 'utf8')]],
};
for (const [g, texts] of Object.entries(groups)) {
  const p = bareLayerProblems(texts);
  const w = []; for (const [f, t] of texts) for (const [re] of WORD_RULES) { const m = new RegExp(re.source, 'gi'); for (const x of t.matchAll(m)) w.push(`${f}: ${x[0]}`); }
  console.log(`${g}: ${texts.length} files, bare layer ${p.length}, word rules ${w.length}`);
  for (const x of p.slice(0, 6)) console.log('  ', x.slice(0, 170));
  for (const x of w.slice(0, 4)) console.log('  W', x);
}
