// check.mjs's section "code": run(S) is called by scripts/check.mjs in the order the sections print.
// What a tool can say of the source without running it, so no browser test has to: the types of the kit and Compose (scripts/types.mjs) and the unused names and common mistakes (`.oxlintrc.json`).
// Each half is run once more on a planted fault, the types held to the files they must read and the lint to a file of each kind in each folder, or a config that reads less would pass. A tool that is not installed is a FAIL naming the fix, never a pass.
import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { at } from '../fs.mjs';
import { classErrors, typeErrors, typedFiles } from '../types.mjs';
import { shardsOf, unevenSplit } from './suite-costs.mjs';
import { section, check } from './shared.mjs';

const INSTALL = 'a dev package is missing: run npm install (npm ci in a fresh clone)';
/** Source the type check does not read, each with its reason. */
const UNTYPED = { 'kit/blocks/jig/jig.js': 'the panel is written as one closure over a context object; typing it is a rewrite' };

/** oxlint over a folder with the config at its root: `{ ran, found }`, a line per problem. @param {string} cwd */
const lint = (cwd) => {
  const bin = at('node_modules/.bin/oxlint');
  if (!existsSync(bin)) return { ran: false, found: [] };
  const r = spawnSync(bin, ['-c', join(cwd, '.oxlintrc.json'), '--format', 'unix', '.'], { cwd, encoding: 'utf8', timeout: 120000 });
  const found = (r.stdout ?? '').split('\n').filter((l) => /:\d+:\d+: /.test(l));
  return { ran: true, found: r.status !== 0 && !found.length ? [`oxlint ended with ${r.status ?? r.signal}: ${`${r.stdout ?? ''}${r.stderr ?? ''}`.trim().slice(0, 300)}`] : found };
};
const shown = (/** @type {string[]} */ list) => `${list.slice(0, 12).join('\n        ')}${list.length > 12 ? `\n        and ${list.length - 12} more` : ''}`;

export default async function run() {
section('code');
{
  const { ran, errors, held } = await typeErrors();
  check(ran && !errors.length, 'code: the kit and Compose hold their types, each component\'s props as its manifest gives them (node scripts/types.mjs)', ran ? shown(errors) : INSTALL);
  // Planted: a boolean prop of a manifest given a string, and a prop no manifest has, on the real class.
  const dir = await mkdtemp(join(tmpdir(), 'affine-types-'));
  try {
    const FAULT = join(dir, 'fault.js'), CONFIG = join(dir, 'fault.json');
    await writeFile(FAULT, `// @ts-check\nimport { UITooltip } from ${JSON.stringify(at('kit/components/tooltip/tooltip.js'))};\nconst t = new UITooltip();\nt.open = 'yes';\nt.opened = true;\nt.open = true;\n`);
    await writeFile(CONFIG, JSON.stringify({ extends: at('jsconfig.json'), include: [at('.cache/types/props.d.ts'), FAULT] }));
    const planted = ran ? (await typeErrors([CONFIG])).errors : [];
    check(planted.length === 2 && planted[0].includes('fault.js(4,') && planted[1].includes('fault.js(5,'), 'code: the type check refuses a prop of the wrong type and a prop the manifest lacks, and takes the right one, on a fixture', ran ? shown(planted) || 'nothing found' : INSTALL);
  } finally { await rm(dir, { recursive: true, force: true }); }
  const js = async (/** @type {string} */ dir) => (await readdir(at(dir), { recursive: true })).map((f) => `${dir}/${f}`).filter((f) => /\.m?js$/.test(f) && !/\/(test|dist)\//.test(f) && f !== 'compose/api.js');
  const own = classErrors("let nope;\nfunction f() {\n  nope = 1;\n}\nclass X {\n  /** @type {number} */ held = 1;\n  set wide(v) {}\n  go() {\n    this.open = true; this.held++; this.wide = 2; this.hidden = true;\n    this.nope = 1;\n    if (this.nope === 1 || (() => this.nope) || this.#mine) return;\n    this.opne = true; // this.said = 1\n    this.count ??= 1;\n    return /** @type {any} */ (this).open;\n  }\n}\n", ['open']);
  check(own.length === 4 && ['10: this.nope', '12: this.opne', '13: this.count', '14: this is cast'].every((p, i) => own[i].startsWith(p)), 'code: a class that writes a property nothing declares, or casts itself to any, is an error, on a fixture', own.join('; '));
  const read = new Set(ran ? typedFiles() : []), unread = [], loose = [];
  // The first line of code decides: a header under a `// @ts-nocheck`, or over one, reads nothing.
  const typed = (/** @type {string} */ text) => /^(#![^\n]*\n)?\/\/ @ts-check\b/.test(text) && !/^\s*(\/\/+|\/\*)\s*@ts-nocheck\b/m.test(text);
  for (const f of [...await js('kit'), ...await js('compose')]) if (!Object.hasOwn(UNTYPED, f) && !(read.has(f) && typed(await readFile(at(f), 'utf8')))) unread.push(f);
  for (const f of await js('kit')) if (!Object.hasOwn(UNTYPED, f) && !held.includes(f) && /^(?:export )?class \w+ extends (?:UI\w+|HTMLElement)\b/m.test(await readFile(at(f), 'utf8'))) loose.push(f);
  check(ran && !loose.length, 'code: that rule reads every file of the kit with an element class, the base classes among them', ran ? loose.join(', ') : INSTALL);
  check(ran && !unread.length, 'code: the type check reads every source file of the kit and Compose, each starting with // @ts-check, but those UNTYPED names', ran ? `${unread.join(', ')}: give it the header, no @ts-nocheck, and a place in the include of jsconfig.json or compose/jsconfig.json (UNTYPED in scripts/check/code.mjs holds the exceptions and their reasons)` : INSTALL);
  check(typed('// @ts-check\nlet a;') && typed('#!/usr/bin/env node\n// @ts-check\n') && !typed('// @ts-check\n// @ts-nocheck\n') && !typed('// @ts-check\n/// @ts-nocheck\n') && !typed('let a;\n// @ts-check'), 'code: a file with no // @ts-check at its head, or with a // @ts-nocheck, counts as unread, on fixtures', 'typed() in scripts/check/code.mjs');
}
{
  const { ran, found } = lint(at('.'));
  check(ran && !found.length, 'code: no unused name and no common mistake in the source, the tests and the scripts (npx oxlint, .oxlintrc.json)', ran ? shown(found) : INSTALL);
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'affine-lint-'))); // macOS's temp folder is behind a link, and an ignore pattern does not match through one
  try {
    // One faulty file in each place the config must read, under the repo's own config: an ignore pattern that grew shows as a place with no finding.
    const places = ['kit/core', 'kit/components/a', 'kit/patterns/a', 'kit/blocks/a', 'kit/shells/a', 'kit/test', 'compose', 'compose/test', 'tokens', 'site', 'jig', 'demo', 'prototypes/a', 'scripts', 'scripts/build', 'scripts/check', 'packages/a'].flatMap((p) => ['js', 'mjs', 'ts'].map((e) => `${p}/fault.${e}`));
    await copyFile(at('.oxlintrc.json'), join(dir, '.oxlintrc.json'));
    for (const p of places) { await mkdir(dirname(join(dir, p)), { recursive: true }); await writeFile(join(dir, p), "import { a } from './a.js';\nexport const f = (x) => { const unused = 1; return x === NaN; };\n"); }
    const planted = lint(dir).found, count = (/** @type {string} */ p, /** @type {string} */ rule) => planted.filter((l) => relative('.', l).startsWith(`${p}:`) && l.includes(rule)).length;
    const missed = places.filter((p) => count(p, 'no-unused-vars') !== 2 || count(p, 'use-isnan') !== 1);
    check(ran && !missed.length, 'code: the linter refuses an unused import, an unused variable and a comparison with NaN in each folder of source, on fixtures', ran ? `not all three found in ${missed.join(', ')}` : INSTALL);
  } finally { await rm(dir, { recursive: true, force: true }); }
}
{
  const files = ['a', 'b', 'c', 'd', 'e', 'f'], even = { a: 10, b: 10, c: 10, d: 10, e: 10, f: 10 }, skewed = { a: 60, b: 1, c: 1, d: 30, e: 1, f: 30 };
  const thirds = shardsOf(files, 3, even), told = unevenSplit([['a', 'b', 'c', 'd'], ['e'], ['f']], skewed);
  check(JSON.stringify(thirds) === '[["a","b"],["c","d"],["e","f"]]' && JSON.stringify(shardsOf(files, 3, skewed)) === '[["a"],["b","c","d"],["e","f"]]' && unevenSplit(thirds, even) === null && unevenSplit([['a'], ['b', 'c', 'd'], ['e', 'f']], skewed) === null && /took 92, 1, 30s, and 60, 32, 31s .*a 60, d 30, f 30$/.test(told ?? ''), 'code: the kit suite is split by what its files take; an uneven split prints the measured seconds, an even one and one no split can better print nothing (fixtures)', `${JSON.stringify(thirds)}; ${told}`);
}
}
