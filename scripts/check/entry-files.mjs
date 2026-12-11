// check.mjs's section "entry files": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir } from 'node:fs/promises';
import { at, read, root } from '../lib.mjs';
import { section, check } from './shared.mjs';

export default async function run(S) {
  const { budgetLines, diskFs } = S;
// ---- entry files: each stays inside the budget the root CLAUDE.md states ----
section('entry files');
{
  const budget = /(\d+) non-blank lines per entry file, (\d+) words per line/.exec(await read('CLAUDE.md'));
  check(!!budget, 'CLAUDE.md states the budget for entry files', 'the Learning section must say "N non-blank lines per entry file, M words per line"');
  const [maxLines, maxWords] = budget ? [+budget[1], +budget[2]] : [0, 0];
  for (const l of await budgetLines(diskFs, maxLines, maxWords)) check(l.ok, l.what, l.detail);

  // The entry runs every section module (L-323): a dropped `await import` would drop a whole section and print nothing. Modules that are not sections are named here.
  const NOT_SECTIONS = ['shared.mjs', 'helpers.mjs'];
  const unrun = (entry, files) => files.filter((f) => f.endsWith('.mjs') && !NOT_SECTIONS.includes(f) && !new RegExp(`^await \\(await import\\('\\./check/${f.replace(/\./g, '\\.')}'\\)\\)\\.default\\(S\\);`, 'm').test(entry));
  {
    const entry = await read('scripts/check.mjs'), files = await diskFs.files('scripts/check');
    const withoutKit = entry.replace(/^await \(await import\('\.\/check\/kit\.mjs'\)\)\.default\(S\);\n/m, ''), commented = entry.replace(/^(await \(await import\('\.\/check\/kit\.mjs'\)\)\.default\(S\);)$/m, '// $1');
    const real = unrun(entry, files); // the fixtures differ from the real entry by one module, so a real fault does not read as a fixture's
    const fixtures = [['a section dropped from the entry', unrun(withoutKit, files), [...real, 'kit.mjs']], ['a section commented out of the entry', unrun(commented, files), [...real, 'kit.mjs']], ['a shared module is no section', unrun(entry, [...files, 'shared.mjs']), real], ['a module that is neither', unrun(entry, [...files, 'stray.mjs']), [...real, 'stray.mjs']]];
    const missed = fixtures.filter(([, got, want]) => JSON.stringify(got) !== JSON.stringify(want)).map(([what, got]) => `${what}: ${got.join(', ') || 'nothing'}`);
    check(!real.length, 'scripts/check.mjs imports and runs every section module in scripts/check/', `not run by the entry: ${real.join(', ')} (a module that is no section goes in NOT_SECTIONS in scripts/check/entry-files.mjs)`);
    check(!missed.length, `check: the entry's section line refuses a dropped or commented section and passes a shared module (${fixtures.length} fixtures)`, missed.join(' | '));
  }

  // .claude/rules/*.md load by `paths:` (L-288): the same budget, and every file or script a rule names in backticks exists. Read here, not through entryFiles, so each fixture is a text.
  const ruleFiles = (await diskFs.files('.claude/rules')).filter((f) => f.endsWith('.md')).map((f) => `.claude/rules/${f}`);
  check(ruleFiles.length > 0, '.claude/rules holds the path-scoped rules', 'no .md file in .claude/rules');
  const exists = (path) => readFile(at(path)).then(() => true, () => readdir(at(path)).then(() => true, () => false));
  const scripts = Object.keys(JSON.parse(await read('package.json')).scripts);
  const ruleProblems = async (text) => {
    const out = [];
    const lines = text.split('\n').filter((l) => l.trim());
    if (lines.length > maxLines) out.push(`${lines.length} of ${maxLines} lines`);
    const long = lines.filter((l) => l.trim().split(/\s+/).length > maxWords);
    if (long.length) out.push(`${long.length} line(s) over ${maxWords} words`);
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const globs = [...head.matchAll(/^\s*-\s*"([^"]+)"\s*$/gm)].map((m) => m[1]);
    if (!/^paths:\s*$/m.test(head) || !globs.length) out.push('front matter has no `paths:` list of quoted globs');
    for (const g of globs) if (!/^[\w.*\/{},-]+$/.test(g)) out.push(`glob ${g} is not a path glob`);
    for (const [, ref] of text.matchAll(/`([^`\n]+)`/g)) {
      const script = /^npm run ([\w:-]+)/.exec(ref)?.[1];
      if (script) { if (!scripts.includes(script)) out.push(`names missing script ${ref}`); continue; }
      if (/^[\w.\/-]+(\/|\.(md|ts|mjs|js|css|html|json))$/.test(ref) && !(await exists(ref)) && !(await exists('.claude/' + ref))) out.push(`names missing path ${ref}`);
    }
    return out;
  };
  for (const f of ruleFiles) { const p = await ruleProblems(await read(f)); check(!p.length, `${f}: inside the budget, has paths, and every file it names exists`, p.join('; ')); }
  if (ruleFiles.length) {
    const base = await read(ruleFiles[0]);
    const fixtures = [['a 61st line', base + Array.from({ length: maxLines }, (_, i) => `extra ${i}`).join('\n'), /of \d+ lines/], ['a line of 71 words', base + '\n' + Array.from({ length: maxWords + 1 }, () => 'w').join(' '), /over \d+ words/],
      ['a missing path', base + '\n`docs/loops/no-such-lane/result.md`', /missing path/], ['a missing script', base + '\n`npm run no-such-script`', /missing script/], ['no paths', base.replace(/^paths:\n(\s+- .*\n)+/m, ''), /paths/]];
    const missed = [];
    for (const [what, text, want] of fixtures) if (!(await ruleProblems(text)).some((p) => want.test(p))) missed.push(what);
    check(!(await ruleProblems(base)).length && !missed.length, 'rules: the budget, the paths front matter and the named-file rule each refuse a break, on fixtures', 'not refused: ' + missed.join(', '));
  }
}
}
