// check.mjs's section "entry files": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir } from 'node:fs/promises';
import { at, read } from '../fs.mjs';
import { stripCss, stripJs } from '../strip.mjs';
import { section, check, checkSources } from './shared.mjs';

export default async function run(S) {
  const { budgetLines, entryLayoutProblems, diskFs, memoryFs, esb } = S;
// ---- entry files: each stays inside the budget the root AGENTS.md states ----
section('entry files');
{
  const agents = await read('AGENTS.md').catch(() => '');
  const budget = /(\d+) non-blank lines per entry file, (\d+) words per line/.exec(agents);
  check(!!budget, 'AGENTS.md states the budget for entry files', 'the Learning section of the root AGENTS.md must say "N non-blank lines per entry file, M words per line"');
  const [maxLines, maxWords] = budget ? [+budget[1], +budget[2]] : [0, 0];
  for (const l of await budgetLines(diskFs, maxLines, maxWords)) check(l.ok, l.what, l.detail);

  // D230: only the root holds CLAUDE.md and AGENTS.md; a folder's guide is an INDEX.md and a CONTEXT.md, each named on a row of the root AGENTS.md table, the route an agent follows
  // (nothing loads them by themselves). The root CLAUDE.md imports AGENTS.md, so Claude Code loads the table at session start.
  {
    const layout = await entryLayoutProblems(diskFs, agents);
    check(!layout.length, 'entry files: only the root holds CLAUDE.md and AGENTS.md, each folder guide is an INDEX.md and a CONTEXT.md, and the root AGENTS.md table routes each (D230)', layout.join('; '));
    // Claude Code skips an import inside code or a comment, so the file is read line by line as CommonMark reads it: a fence (its character and length; a backtick fence's info string holds
    // no backtick, else the line opens a code span) and an HTML comment block (from a line that starts "<!--" to the line holding "-->", or the end) hide a line; an indented line is a code block.
    const imports = (text) => {
      let fence = null, comment = false;
      for (const line of text.split(/\r\n|\r|\n/)) {
        if (comment) { comment = !line.includes('-->'); continue; }
        if (fence) { const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line); if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null; continue; }
        const open = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
        if (open && !(open[1][0] === '`' && open[2].includes('`'))) { fence = open[1]; continue; }
        if (/^ {0,3}<!--/.test(line)) { comment = !line.slice(line.indexOf('<!--') + 4).includes('-->'); continue; }
        if (/^@AGENTS\.md[ \t]*$/.test(line)) return true;
      }
      return false;
    };
    const claude = await read('CLAUDE.md').catch(() => '');
    check(imports(claude), 'the root CLAUDE.md imports AGENTS.md on a line of its own, outside a fence or a comment, so Claude Code loads the routes at session start', 'add a line "@AGENTS.md" to the root CLAUDE.md, at the start of a line and outside code and comments');
    const importCases = [['the import as written', '# A\n\n@AGENTS.md\n', true], ['no import', '# A\n\nRead AGENTS.md.\n', false], ['the import in a fence', '# A\n\n```\n@AGENTS.md\n```\n', false],
      ['the import in a tilde fence', '# A\n\n~~~\n@AGENTS.md\n~~~\n', false], ['the import in a comment', '# A\n\n<!--\nx\n@AGENTS.md\n-->\n', false], ['the import indented', '# A\n\n    @AGENTS.md\n', false],
      ['the import after a closed fence', '# A\n\n```\nx\n```\n\n@AGENTS.md\n', true],
      ['the import after an unclosed "<!--" in a sentence', 'A comment opens with <!-- and is dropped.\n\n@AGENTS.md\n', true], ['the import after a "<!--" in a code span', 'Keep it outside a `<!--` comment.\n\n@AGENTS.md\n', true],
      ['the import after a line that starts with a code span', '```npm run check``` must exit 0.\n\n@AGENTS.md\n', true], ['the import after a 4-tick fence holding a 3-tick line', '````\n```\n````\n\n@AGENTS.md\n', true],
      ['the import after a fence line inside a closed comment', '<!--\n```\n-->\n\n@AGENTS.md\n', true], ['the import after a closer indented three spaces', '```\nx\n   ```\n@AGENTS.md\n', true], ['the import after a one-line comment', '<!-- x -->\n@AGENTS.md\n', true], ['the import with CRLF line ends', '# A\r\n\r\n@AGENTS.md\r\n', true],
      ['the import in a 4-tick fence quoting a fence', '````md\n```\n@AGENTS.md\n```\n````\n', false], ['the import in an unclosed fence', '# A\n\n```\n@AGENTS.md\n', false],
      ['the import in an unclosed comment', '# A\n\n<!-- note\n@AGENTS.md\n', false], ['the import in a backtick fence with a tilde line', '```\n~~~\n@AGENTS.md\n```\n', false],
      ['the import in a fence indented three spaces', '   ```\n@AGENTS.md\n   ```\n', false]];
    const importMissed = importCases.filter(([, text, want]) => imports(text) !== want).map(([what]) => what);
    check(!importMissed.length, `entry files: the import line refuses a missing import and one hidden in a fence, a comment or an indent, and passes one after a closed fence or comment, a code span or a longer fence (${importCases.length} fixtures), on fixtures`, importMissed.join('; '));
    const row = '| `kit/` | k | `kit/INDEX.md` | `kit/CONTEXT.md` |';
    const tree = { 'AGENTS.md': '', 'CLAUDE.md': '', 'kit/INDEX.md': '', 'kit/CONTEXT.md': '', 'kit/core/x.js': '', 'node_modules/p/CLAUDE.md': '', '.claude/worktrees/w/kit/CLAUDE.md': '', '.worktrees/w/kit/CLAUDE.md': '' };
    const at2 = (extra, drop = []) => { const m = { ...tree, ...extra }; for (const d of drop) delete m[d]; return memoryFs(m); };
    const cases = [['the fixture as written', at2({}), row, null],
      ['a folder CLAUDE.md', at2({ 'kit/core/CLAUDE.md': '' }), row, 'kit/core/CLAUDE.md: only the root'],
      ['a folder AGENTS.md', at2({ 'kit/AGENTS.md': '' }), row, 'kit/AGENTS.md: only the root'],
      ['a CONTEXT.md with no INDEX.md', at2({}, ['kit/INDEX.md']), row, 'kit/ holds CONTEXT.md and no INDEX.md'],
      ['an INDEX.md with no CONTEXT.md', at2({}, ['kit/CONTEXT.md']), row, 'kit/ holds INDEX.md and no CONTEXT.md'],
      ['a CONTEXT.md with no row', at2({}), row.replace(' `kit/CONTEXT.md` ', ' x '), 'kit/CONTEXT.md has no row'],
      ['a CONTEXT.md named only in prose', at2({}), row.replace(' `kit/CONTEXT.md` ', ' x ') + '\nRead `kit/CONTEXT.md` first.', 'kit/CONTEXT.md has no row'],
      ['a new folder guide with no row', at2({ 'site/INDEX.md': '', 'site/CONTEXT.md': '' }), row, 'site/CONTEXT.md has no row']];
    const missed = [];
    for (const [what, fs, text, want] of cases) { const got = await entryLayoutProblems(fs, text); if (want ? !got.some((p) => p.startsWith(want)) : got.length) missed.push(`${what}: ${got.join('; ') || 'nothing'}`); }
    check(!missed.length, `entry files: the layout line refuses a folder CLAUDE.md or AGENTS.md, a half guide and a guide with no row, and passes one routed (${cases.length} fixtures), on fixtures`, missed.join(' | '));
  }

  // The entry runs every section module (L-323): a dropped `await import` would drop a whole section and print nothing. Modules that are not sections are named here.
  // The entry is reprinted by esbuild first (L-343): comments are gone, a call inside a block or after a condition is indented (or folded away when the condition is false), so a call at column 0 of the reprint runs
  // whatever the source's layout; a line commented out, in a block comment, under `if (false)` or after it is not at column 0. With no esbuild the line fails.
  const NOT_SECTIONS = ['shared.mjs', 'helpers.mjs', 'only-names.mjs', 'schema-rules.mjs', 'package-rules.mjs', 'dtcg-rules.mjs', 'readme-rules.mjs', 'token-rules.mjs', 'id-rules.mjs', 'entry-page-rules.mjs', 'entry-html-rules.mjs', 'way-rules.mjs', 'suite-bound.mjs', 'suite-costs.mjs', 'compose-pages.mjs', 'icon-csp.mjs', 'public-fonts.mjs']; // helpers and rules the sections import (L-376)
  const reprint = async (text) => (await esb?.transform(text, { loader: 'js', format: 'esm', legalComments: 'none' }))?.code ?? null;
  const unrun = (printed, files) => files.filter((f) => f.endsWith('.mjs') && !NOT_SECTIONS.includes(f) && !new RegExp(`^await \\(await import\\("\\./check/${f.replace(/\./g, '\\.')}"\\)\\)\\.default\\(S\\);$`, 'm').test(printed ?? ''));
  const sorted = (list) => [...new Set(list)].sort();
  {
    const entry = await read('scripts/check.mjs'), files = await diskFs.files('scripts/check');
    const KIT = "await (await import('./check/kit.mjs')).default(S);";
    const variants = [['a section dropped from the entry', entry.replace(KIT + '\n', '')], ['a section commented out of the entry', entry.replace(KIT, '// ' + KIT)], ['a section in a block comment', entry.replace(KIT, '/*\n' + KIT + '\n*/')], ['a section under `if (false)` in braces', entry.replace(KIT, 'if (false) {\n' + KIT + '\n}')], ['a section under `if (false)` with no braces', entry.replace(KIT, 'if (false)\n' + KIT)], ['a section under `if (process.env.X)`', entry.replace(KIT, 'if (process.env.X) {\n' + KIT + '\n}')]];
    const printed = await reprint(entry);
    const real = unrun(printed, files); // the fixtures differ from the real entry by one module, so a real fault does not read as a fixture's; compared as sets, so a fault in any module sorts the same
    const fixtures = [], late = [...files, 'zz-late.mjs']; // a real fault in a later module: the entry lacks its line
    for (const [what, text] of variants) fixtures.push([what, unrun(await reprint(text), files), [...real, 'kit.mjs']]);
    fixtures.push(['a shared module is no section', unrun(printed, [...files, 'shared.mjs']), real], ['a module that is neither', unrun(printed, [...files, 'stray.mjs']), [...real, 'stray.mjs']], ['a real fault in a module that sorts after kit.mjs, with kit.mjs dropped too', unrun(await reprint(variants[0][1]), late), [...unrun(printed, late), 'kit.mjs']]);
    const missed = fixtures.filter(([, got, want]) => JSON.stringify(sorted(got)) !== JSON.stringify(sorted(want))).map(([what, got]) => `${what}: ${got.join(', ') || 'nothing'}`);
    check(printed !== null && !real.length, 'scripts/check.mjs imports and runs every section module in scripts/check/', printed === null ? 'esbuild is missing, so the entry cannot be read as code' : `not run by the entry: ${real.join(', ')} (a module that is no section goes in NOT_SECTIONS in scripts/check/entry-files.mjs)`);
    check(!missed.length, `check: the entry's section line refuses a dropped, commented-out, block-commented or conditional section and passes a shared module (${fixtures.length} fixtures)`, missed.join(' | '));
  }

  // S1 and S7 (code rubric): no check line passes by construction, and each stale, note and time line goes through `say` (check/shared.mjs). The sources are reprinted by esbuild first, so a comment holds neither; the fixtures are joined from parts so this file does not hold what it looks for.
  {
    const sources = await checkSources();
    const CALL = /(?<![\w.$])check\(\s*true\b/, PRINT = /console\.log\(\s*[`'"](?:stale|note|time)\s/;
    const problemsIn = (code) => [CALL.test(code) && 'a check line that is true by construction', PRINT.test(code) && 'a direct console.log of a stale, note or time line'].filter(Boolean);
    const called = (arg) => ['check', '(', arg].join('');
    const logged = (quote, kind) => ['console', '.log(', quote, kind, '  x', quote, ')'].join('');
    const found = [];
    if (esb) for (const f of sources) { const code = (await esb.transform(await read(f), { loader: 'js', format: 'esm', legalComments: 'none' }).catch(() => null))?.code; if (code == null) found.push(`${f}: it does not parse`); else for (const p of problemsIn(code)) found.push(`${f}: ${p}`); }
    check(!!esb && !found.length, 'check: no section holds a constant-true check call or a direct console.log of a stale, note or time line (they go through say)', esb ? `${found.join('; ')}: a line that cannot fail proves nothing, so test the thing; print stale, note and time through say() in scripts/check/shared.mjs` : 'esbuild is missing, so the sources cannot be read');
    const cases = [['a call that is true', called('true, "x")'), 1], ['a spaced call', called(' true , "x")'), 1], ['a call split over lines', called('\n  true,\n  "x")'), 1], ['a stale line in a template', logged('`', 'stale'), 1], ['a note line in single quotes', logged("'", 'note'), 1], ['a time line in double quotes', logged('"', 'time'), 1],
      ['a call that tests something', called('!bad.length, "x")'), 0], ['a name that only starts with true', called('trueish, "x")'), 0], ['a method called check', ['o.', called('true, "x")')].join(''), 0], ['a log of another kind', logged('`', 'FAIL'), 0], ['the printer', "say('time', 'x')", 0]];
    const missed = [];
    for (const [what, code, red] of cases) if (problemsIn(code).length !== red) missed.push(`${what} was ${red ? 'passed' : 'refused'}`);
    if (esb) for (const [what, text] of [['a line commented out', '// ' + called('true, "x")')], ['a block comment', '/* ' + logged('`', 'time') + ' */']]) if (problemsIn((await esb.transform(text, { loader: 'js', legalComments: 'none' })).code).length) missed.push(`${what} was refused`);
    check(!missed.length, `check: the rule against a constant-true check call and a direct console.log of a stale, note or time line refuses each real form of a constant-true check call and of a direct console.log (spaced, split, each quote) and passes a real test, the printer, and either in a comment (${cases.length + 2} fixtures), on fixtures`, missed.join('; '));
  }

  // S5: one stripper (scripts/strip.mjs) for every source this check reads. A comment ends a token, so it leaves a space; a `//` inside a URL or a string is not a comment.
  {
    const css = ['a', '/', '**', '/', 'b'].join(''), block = ['/', '* x', ' *', '/'].join('');
    const bad = [];
    if (stripCss(`a${block}b`) !== 'a b') bad.push(`a comment between two words left "${stripCss(`a${block}b`)}", not "a b"`);
    if (stripCss(css) !== 'a b' || stripCss(`a${block}b`, '') !== 'ab') bad.push('an empty comment, or a fill of none, was not read');
    if (stripCss(`x${block}\ny`) !== 'x \ny') bad.push('a comment lost the line it ended on');
    if (stripJs(`go(); // gone\nnext();`) !== 'go(); \nnext();') bad.push('a trailing line comment was kept');
    if (stripJs('// whole\nkeep();') !== '\nkeep();') bad.push('a line that is a comment was kept');
    if (stripJs(`load('https://x.test/a'); // gone`) !== `load('https://x.test/a'); `) bad.push('a URL was cut at its //');
    if (stripJs(`const a = '//', b = 1;`) !== `const a = '//', b = 1;`) bad.push('a // inside a string was cut');
    if (stripJs(`a${block}b // c`) !== 'a b ') bad.push('a block and a line comment together were not both removed');
    check(!bad.length, 'check: stripCss leaves a space where a comment was and stripJs strips a line comment but not a URL or a string, on fixtures', bad.join('; '));
  }

  // .claude/rules/*.md load by `paths:` (L-288): the same budget, and every file or script a rule names in backticks exists. Read here, not through entryFiles, so each fixture is a text.
  // Claude Code reads every .md under .claude/rules/ recursively, so a rule in a subfolder loads too (L-326): this reads them, and holds each glob to at least one file.
  const rulesIn = async (fs, dir = '.claude/rules') => [...(await fs.files(dir)).filter((f) => f.endsWith('.md')).map((f) => `${dir}/${f}`), ...(await Promise.all((await fs.dirs(dir)).map((d) => rulesIn(fs, `${dir}/${d}`)))).flat()];
  const filesUnder = async (fs, dir) => [...(await fs.files(dir)).map((f) => `${dir}/${f}`), ...(await Promise.all((await fs.dirs(dir)).filter((d) => d !== 'node_modules' && d !== '.git').map((d) => filesUnder(fs, `${dir}/${d}`)))).flat()];
  const globRe = (g) => new RegExp('^' + g.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\{([^}]*)\}/g, (_, a) => `(?:${a.split(',').join('|')})`).replace(/\*\*\//g, '\u0001').replace(/\*\*/g, '\u0002').replace(/\*/g, '[^/]*').replace(/\u0002/g, '.*').replace(/\u0001/g, '(?:.*/)?') + '$');
  const globMatches = async (fs, g) => { const parts = g.split('/'), at1 = parts.findIndex((s) => /[*{]/.test(s)), dir = parts.slice(0, at1 < 0 ? -1 : at1).join('/'); return (await filesUnder(fs, dir || '.')).filter((f) => globRe(g).test(f.replace(/^\.\//, ''))).length; };
  const ruleFiles = await rulesIn(diskFs);
  check(ruleFiles.length > 0, '.claude/rules holds the path-scoped rules', 'no .md file in .claude/rules');
  const exists = (path) => readFile(at(path)).then(() => true, () => readdir(at(path)).then(() => true, () => false));
  const scripts = Object.keys(JSON.parse(await read('package.json')).scripts);
  const ruleProblems = async (text, fs = diskFs) => {
    const out = [];
    const lines = text.split('\n').filter((l) => l.trim());
    if (lines.length > maxLines) out.push(`${lines.length} of ${maxLines} lines`);
    for (const l of lines.filter((l) => /^- /.test(l))) if (!/^- When .+, because /.test(l)) out.push(`a bullet does not read "When …, because …": "${l.slice(0, 60)}…"`);
    const long = lines.filter((l) => l.trim().split(/\s+/).length > maxWords);
    if (long.length) out.push(`${long.length} line(s) over ${maxWords} words`);
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const globs = [...head.matchAll(/^\s*-\s*"([^"]+)"\s*$/gm)].map((m) => m[1]);
    if (!/^paths:\s*$/m.test(head) || !globs.length) out.push('front matter has no `paths:` list of quoted globs');
    for (const g of globs) { if (!/^[\w.*\/{},-]+$/.test(g)) out.push(`glob ${g} is not a path glob`); else if (!(await globMatches(fs, g))) out.push(`glob ${g} matches no file`); }
    for (const [, ref] of text.matchAll(/`([^`\n]+)`/g)) {
      const script = /^npm run ([\w:-]+)/.exec(ref)?.[1];
      if (script) { if (!scripts.includes(script)) out.push(`names missing script ${ref}`); continue; }
      if (/^[\w.\/-]+(\/|\.(md|ts|mjs|js|css|html|json))$/.test(ref) && !(await exists(ref)) && !(await exists('.claude/' + ref))) out.push(`names missing path ${ref}`);
    }
    return out;
  };
  for (const f of ruleFiles) { const p = await ruleProblems(await read(f)); check(!p.length, `${f}: inside the budget, has paths, and every file it names exists`, p.join('; ')); }
  if (ruleFiles.length) {
    const base = '---\npaths:\n  - "docs/code-rubric.md"\n---\n# Fixture\n\nA rule file of the check\'s own, so a breach of the first real rule is no fixture\'s failure.\n';   /* a fixture: no real rules file is its base */
    const fixtures = [['a 61st line', base + Array.from({ length: maxLines }, (_, i) => `extra ${i}`).join('\n'), /of \d+ lines/], ['a line of 71 words', base + '\n' + Array.from({ length: maxWords + 1 }, () => 'w').join(' '), /over \d+ words/],
      ['a misspelt glob', base.replace(/^(\s+- ")([^"]+)"/m, '$1$2x"'), /matches no file/],
      ['a missing path', base + '\n`docs/loops/no-such-lane/result.md`', /missing path/], ['a missing script', base + '\n`npm run no-such-script`', /missing script/], ['no paths', base.replace(/^paths:\n(\s+- .*\n)+/m, ''), /paths/]];
    const missed = [];
    for (const [what, text, want] of fixtures) if (!(await ruleProblems(text)).some((p) => want.test(p))) missed.push(what);
    // A rule in a subfolder is read, and its glob held to a file; a glob with braces and a bare one match what they name.
    const fsx = memoryFs({ '.claude/rules/a.md': '', '.claude/rules/sub/b.md': '', '.claude/rules/sub/deep/c.md': '', '.claude/rules/sub/notes.txt': '', 'kit/core/x.js': '', 'kit/test/y.js': '' });
    const found = (await rulesIn(fsx)).join(',');
    if (found !== '.claude/rules/a.md,.claude/rules/sub/b.md,.claude/rules/sub/deep/c.md') missed.push(`rules in subfolders read: ${found}`);
    const withGlob = (g) => `---\npaths:\n  - "${g}"\n---\n# x\n`;
    if ((await ruleProblems(withGlob('kit/{core,test}/**'), fsx)).length) missed.push('a brace glob that matches');
    if (!(await ruleProblems(withGlob('kit/{core,tset}/nope/**'), fsx)).some((p) => /matches no file/.test(p))) missed.push('a glob that matches nothing, in a fixture tree');
    // A trailing `**` reaches every level: a folder that holds subfolders only still matches.
    const deepFs = memoryFs({ '.claude/rules/a.md': '', 'kit/deep/a/b/c.js': '' });
    if ((await ruleProblems(withGlob('kit/**'), deepFs)).length) missed.push('a trailing ** over a folder of subfolders only');
    if ((await ruleProblems(withGlob('kit/deep/a/**'), deepFs)).length) missed.push('a trailing ** two levels down');
    const bullets = [];
    for (const [what, text, red] of [['no When', base + '\n- Record it, because it is old.', true], ['no because', base + '\n- When a thing happens, do it.', true], ['a full line', base + '\n- When a thing happens, do it, because it breaks.', false], ['a because with no When', base + '\n- If a thing happens, do it, because it breaks.', true]]) if (((await ruleProblems(text)).some((p) => /does not read "When/.test(p))) !== red) bullets.push(what);
    check(!bullets.length, 'rules: a bullet that does not read "When …, because …" is refused, a full one passes, on fixtures', 'not as expected: ' + bullets.join(', '));
    check(!(await ruleProblems(base)).length && !missed.length, 'rules: the budget, the paths front matter and the named-file rule each refuse a break, on fixtures', 'not refused: ' + missed.join(', '));
  }
}
}
