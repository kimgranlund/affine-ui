// Review probe, S2 of the token-blocks loop: call blockProblems directly.
// Exports load(worktree): it copies scripts/check.mjs up to the kit section into a module beside this file (imports pointed at the worktree), and returns what that module declares.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

export async function load(tree) {
  const src = readFileSync(join(tree, 'scripts/check.mjs'), 'utf8');
  const cut = src.indexOf('// ---- kit: each manifest matches');
  if (cut < 0) throw new Error('scripts/check.mjs has no kit section marker');
  const url = (f) => pathToFileURL(join(tree, 'scripts', f)).href;
  const head = src.slice(0, cut)
    .replace("from './lib.mjs'", `from '${url('lib.mjs')}'`)
    .replace("from './serve.mjs'", `from '${url('serve.mjs')}'`)
    .replace('const section = (name) => console.log(`\\n${name}`);', 'const section = () => {};')
    .replace("const check = (ok, what, detail = '') => {", "const check = (ok, what, detail = '') => { if (ok) return;");
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'gen');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, 'prelude.mjs');
  writeFileSync(out, head + '\nexport { blockProblems, allTokens, varCalls, cssRules, stripComments, squash, fallbackOf, constantDefault, components, read, cssFiles };\n');
  return import(pathToFileURL(out).href + '?t=' + Date.now());
}
