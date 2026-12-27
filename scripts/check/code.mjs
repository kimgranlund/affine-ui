// check.mjs's section "code": run(S) is called by scripts/check.mjs in the order the sections print.
// What a tool can say of the source without running it, so no browser test has to: the types of the kit and Compose (scripts/types.mjs) and the unused names and common mistakes (`.oxlintrc.json`).
// Each half is run once more on a planted fault, or a config that reads nothing would pass. A tool that is not installed is a FAIL naming the fix, never a pass.
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at } from '../fs.mjs';
import { typeErrors } from '../types.mjs';
import { shardsOf, unevenSplit } from './suite-costs.mjs';
import { section, check } from './shared.mjs';

const INSTALL = 'a dev package is missing: run npm install (npm ci in a fresh clone)';
/** Source the type check does not read, each with its reason. */
const UNTYPED = { 'kit/blocks/jig/jig.js': 'the panel is written as one closure over a context object; typing it is a rewrite' };

/** oxlint over `paths` with the repo's rules: `{ ran, found }`, a line per problem. @param {string[]} paths */
const lint = (paths) => {
  const bin = at('node_modules/.bin/oxlint');
  if (!existsSync(bin)) return { ran: false, found: [] };
  const r = spawnSync(bin, ['-c', at('.oxlintrc.json'), '--format', 'unix', ...paths], { cwd: at('.'), encoding: 'utf8', timeout: 120000 });
  const found = r.stdout.split('\n').filter((l) => /:\d+:\d+: /.test(l));
  return { ran: true, found: r.status && !found.length ? [`oxlint ended with ${r.status ?? r.signal}: ${(r.stdout + r.stderr).trim().slice(0, 300)}`] : found };
};
const shown = (/** @type {string[]} */ list) => `${list.slice(0, 12).join('\n        ')}${list.length > 12 ? `\n        and ${list.length - 12} more` : ''}`;

export default async function run() {
section('code');
{
  const { ran, errors } = await typeErrors();
  check(ran && !errors.length, 'code: the kit and Compose hold their types, each component\'s props as its manifest gives them (node scripts/types.mjs)', ran ? shown(errors) : INSTALL);
  // Planted: a boolean prop of a manifest given a string, and a prop no manifest has, on the real class.
  const FAULT = '.cache/types/fault.js', CONFIG = '.cache/types/fault.json';
  await writeFile(at(FAULT), "// @ts-check\nimport { UITooltip } from '../../kit/components/tooltip/tooltip.js';\nconst t = new UITooltip();\nt.open = 'yes';\nt.opened = true;\nt.open = true;\n");
  await writeFile(at(CONFIG), JSON.stringify({ extends: '../../jsconfig.json', include: ['props.d.ts', 'fault.js'] }));
  const planted = ran ? (await typeErrors([CONFIG])).errors : [];
  check(planted.length === 2 && planted[0].includes('fault.js(4,') && planted[1].includes('fault.js(5,'), 'code: the type check refuses a prop of the wrong type and a prop the manifest lacks, and takes the right one (a planted file)', ran ? shown(planted) || 'nothing found' : INSTALL);
  const js = async (/** @type {string} */ dir) => (await readdir(at(dir), { recursive: true })).map((f) => `${dir}/${f}`).filter((f) => /\.m?js$/.test(f) && !/\/(test|dist)\//.test(f) && f !== 'compose/api.js');
  const bare = []; for (const f of [...await js('kit'), ...await js('compose')]) if (!UNTYPED[/** @type {keyof typeof UNTYPED} */ (f)] && !/^(#![^\n]*\n)?\/\/ @ts-check\b/.test(await readFile(at(f), 'utf8'))) bare.push(f);
  check(!bare.length, 'code: every source file of the kit and Compose starts with // @ts-check, but those UNTYPED names', `${bare.join(', ')}: the type check skips a file without it (UNTYPED in scripts/check/code.mjs holds the exceptions and their reasons)`);
}
{
  const { ran, found } = lint(['.']);
  check(ran && !found.length, 'code: no unused name and no common mistake in the source, the tests and the scripts (npx oxlint, .oxlintrc.json)', ran ? shown(found) : INSTALL);
  const dir = await mkdtemp(join(tmpdir(), 'affine-lint-'));
  try {
    await writeFile(join(dir, 'fault.js'), "import { a } from './a.js';\nexport const f = (x) => { const unused = 1; return x === NaN; };\n");
    const planted = lint([dir]).found, rules = ['no-unused-vars', 'use-isnan'];
    check(ran && planted.length === 3 && rules.every((r) => planted.some((l) => l.includes(r))), 'code: the linter refuses an unused import, an unused variable and a comparison with NaN (a planted file)', ran ? shown(planted) || 'nothing found' : INSTALL);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
{
  const files = ['a', 'b', 'c', 'd', 'e', 'f'], even = { a: 10, b: 10, c: 10, d: 10, e: 10, f: 10 }, skewed = { a: 60, b: 1, c: 1, d: 30, e: 1, f: 30 };
  const thirds = shardsOf(files, 3, even), told = unevenSplit([['a', 'b', 'c', 'd'], ['e'], ['f']], skewed);
  check(JSON.stringify(thirds) === '[["a","b"],["c","d"],["e","f"]]' && JSON.stringify(shardsOf(files, 3, skewed)) === '[["a"],["b","c","d"],["e","f"]]' && unevenSplit(thirds, even) === null && unevenSplit([['a'], ['b', 'c', 'd'], ['e', 'f']], skewed) === null && /took 92, 1, 30s, and 60, 32, 31s .*a 60, d 30, f 30$/.test(told ?? ''), 'code: the kit suite is split by what its files take; an uneven split prints the measured seconds, an even one and one no split can better print nothing (fixtures)', `${JSON.stringify(thirds)}; ${told}`);
}
}
