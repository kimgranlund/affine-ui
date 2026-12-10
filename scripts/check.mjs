// One command that says whether the repo is sound. Exit 0: every check passed. Exit 1: a check failed. Exit 2: it could not run.
// node scripts/check.mjs            everything
// node scripts/check.mjs --static   skip the browser (no Playwright needed)
// node scripts/check.mjs --webkit-owed   a locked screen makes WebKit a `skip` line saying it is owed, not a FAIL (stack.mjs done; never the batch)
// node scripts/check.mjs --only a,b a PARTIAL run for a lane that builds: the static sections, then per engine only kit/test/<a>.test.js and <b>.test.js and the
//                                   headless, props, examples and reach lines of a and b, and the parser-form line (a component id, a block's, shell's or private component's tag, or pattern-<id>);
//                                   `pages` adds the demo pages and the jig. Its last line says it was partial; it is never the gate.
import { readFile, readdir, mkdtemp, realpath } from 'node:fs/promises';
import { rmSync, existsSync, chmodSync, symlinkSync, lstatSync, readFileSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { join, posix, dirname } from 'node:path';
import { isDeepStrictEqual, inspect } from 'node:util';
import { pathToFileURL } from 'node:url';
import { at, read, root, tokenGroups, components, manifestFolders, sections, paletteFile, colorSource, colorSourcePath, strengthMeasure, colorDefaults, colorScales, cssFiles, jigBundle, esbuild, patterns, blocks, shells, privateComponents, elementsFrom, patternItemsFrom, registryLacksDefault } from './lib.mjs';
import { serve, LIVE } from './serve.mjs';
import { toMarkup, viewProblems, MARKUP_FROM_STRING, withoutComments } from './lib.mjs'; // a block's view (L-244)
import { phraseProblems, phraseKeyProblems, phraseLiveProblems, pageScriptProblem } from './lib.mjs'; // phrases (L-228, D127); a page's script (L-251)
import { catalog, catalogFrom, catalogJson, catalogText, readsRadiusStart, cssReads, index, indexFrom, readItems } from './lib.mjs';
import { PROTOTYPES } from './lib.mjs'; // the prototypes folder's one name (D60)
import { groupCss, elevationCasts, withGenerated } from './lib.mjs';
import { THEMES, THEME_ERRORS, loadThemes, themeCss, themeFromChangeSet, themeSource, themeSelector, themeAttributes } from './lib.mjs'; // the themes (L-063) // the elevation group's generated casts (L-061)
import { tokenGroupSheets, tokenGroupIds, bareReads, allCssProblems, ALL_CSS_PARTS, packageLanding, packageName, buildPackages, packageSources, packagePlan, packageGenerated, agentKeys, packageIndex, packageEntries, packageSchemas, loaderTable, withSpecifiers, entrySchema, propSchema, schemaInstance, jsonSchemaProblems, SCHEMA_IDS, GLOBAL_ATTRS, FORM_GLOBAL_ATTRS, propAttribute, runtimeSpecifier, catalogEntries, a2uiJson, PACKAGES, PACKAGES_DIR, packageSetProblems, packageCeilingProblems, packageExportProblems, packageManifestProblems, resolveExport, packDry } from './lib.mjs'; // the two npm packages (D123)
import { packagedProse } from './lib.mjs'; // the packaged catalog.md's prose (L-252)
import { build, buildDiffers, GENERATED, pageHash, keepPages, ICONS_REGISTERED } from './lib.mjs'; // the generated files, not in git (D63)
import { parse as parseMarkup, tree as markupTree, validate, report as markupReport, layoutOnly, RULES, ADVICE_RULES, BUILT_IN } from './validate.mjs';
import { OWED, OWED_FLAG, owedLine, skipLine, skipsIn, endText, ranProblems, passCounts, fewerThan, endsPassed, exitDrained } from './gate.mjs'; // what this check's output means to stack.mjs
import { countRenames, QUERIES } from './rename-counts.mjs';
import { registerIds, derive as deriveBoard, behind as boardBehind, snapshotOf as boardSnapshot, diskFs as boardFs, readSnapshot as boardSynced, SYNCED as BOARD_SYNCED } from './board.mjs'; // the run board's rows and the register's ids
import { preupgradeStatic, preupgradeBrowser } from './preupgrade-check.mjs'; // boxes before the scripts arrive (kit/test/preupgrade.js)
import { siteStatic, siteBrowser, materialWalk, MATERIAL_WALK_FIXTURE } from './site-check.mjs'; // site: the site's lines (site/CLAUDE.md)
import { colourSourceProblems, tokenSchemaProblems, colourPairProblems, rolePairProblems, typeRoleProblems, aliasReads, taxonomyProblems, fillsFor, wordRuleProblems, bareLayerProblems, scriptWords, vocabularyProblems, vocabularyClosure, renameProblems, renameDrift, wholeProblems, elevationProblems, topLevel, materialProblems, shadeProblems, themeProblems, themeBuiltProblems } from './token-schema.mjs'; // the token schema and the vocabulary

const fails = [], notRun = []; // notRun: the engines a skip line stands for
// --only a,b | --only=a,b: component ids, layer tags, pattern-<id>, kit/test file names (kit/test/<name>.test.js) and `pages`. Anything else is exit 2, so a typo cannot pass for a run.
const onlyArg = (() => { const i = process.argv.findIndex((a) => a === '--only' || a.startsWith('--only=')); return i < 0 ? null : (process.argv[i].startsWith('--only=') ? process.argv[i].slice(7) : process.argv[i + 1] ?? '').split(',').filter(Boolean); })();
// Before anything runs: a name this list does not hold is exit 2 at once, with the nearest valid names. `--names-only` stops there (stack.mjs done asks it before it builds).
if (onlyArg || process.argv.includes('--names-only')) {
  const { onlyNames, unknownOnly } = await import('./lib.mjs'); const valid = await onlyNames(); const bad = unknownOnly(onlyArg ?? [], valid.all);
  if (!onlyArg?.length || bad.length) {
    console.log(`--only ${(onlyArg ?? []).join(',')}: ${onlyArg?.length ? bad.map((b) => `unknown "${b.name}"${b.suggest.length ? ` (did you mean ${b.suggest.join(', ')}?)` : ''}`).join('; ') : 'names nothing'}. A name is a component id (kit/components/registry.ts), a block's, shell's or private component's tag, pattern-<id>, a file kit/test/<name>.test.js, pages (the demo and the jig), or site.`);
    process.exit(2);
  }
  if (process.argv.includes('--names-only')) { console.log(`--only ${onlyArg.join(',')}: every name is valid`); process.exit(0); }
}
const section = (name) => console.log(`\n${name}`);
const checkLine = (ok, what, detail = '') => `${ok ? 'pass' : 'FAIL'}  ${what}${ok || !detail ? '' : '\n        ' + detail}`;
const check = (ok, what, detail = '') => { console.log(checkLine(ok, what, detail)); if (!ok) fails.push(what); };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const diff = (a, b) => `only in the first: ${[...a].filter((x) => !b.includes(x)).join(', ') || 'none'}; only in the second: ${[...b].filter((x) => !a.includes(x)).join(', ') || 'none'}`;

// ---- build: the generated files are not in git (D63), so the check builds them first, then holds the build to be deterministic ----
section('build');
{
  const first = await build(); // writes each file whose bytes differ; every later section reads what it wrote
  await buildPackages(); // dist/packages/<name>/ (D123), read by the packages section
  for (const [path, r] of Object.entries(first)) if (r.error) check(false, `${path} builds`, r.error.message.split('\n')[0]);
  const again = await build({ write: async () => {} }); // a second build, in memory
  const differs = await buildDiffers((path) => read(path).catch(() => null), again);
  check(!differs.length, `the build is deterministic: each of the ${GENERATED.length} generated files it wrote equals a second build in memory`, `${differs.join(', ')}: a generator in scripts/lib.mjs reads something besides the source (the clock, a directory's order, a random number), or build() did not write it`);
  // Fixtures: a generator that answers differently on its second call, and a writer that skips a file, are each caught; two equal builds are not.
  const memory = (store, skip) => async (path, text) => { if (path !== skip) store[path] = text; };
  let calls = 0;
  const make = () => [['a.txt', async () => 'a'], ['b.txt', async () => `b${calls++ ? ' at another time' : ''}`]];
  const fixBad = [];
  const store1 = {}; await build({ make: make(), write: memory(store1) });
  if ((await buildDiffers((p) => store1[p] ?? null, await build({ make: make(), write: memory({}) }))).join() !== 'b.txt') fixBad.push('a generator that differs on its second call is not caught');
  calls = 0; const store2 = {}; await build({ make: make(), write: memory(store2, 'a.txt') });
  calls = 0; if ((await buildDiffers((p) => store2[p] ?? null, await build({ make: make(), write: memory({}) }))).join() !== 'a.txt') fixBad.push('a skipped write is not caught');
  calls = 0; const store3 = {}; await build({ make: make(), write: memory(store3) });
  calls = 0; if ((await buildDiffers((p) => store3[p] ?? null, await build({ make: make(), write: memory({}) }))).length) fixBad.push('two equal builds differ');
  const thrown = await build({ make: [['c.txt', async () => { throw new Error('no'); }]], write: memory({}) });
  if (!thrown['c.txt']?.error || !(await buildDiffers(() => null, thrown)).includes('c.txt')) fixBad.push('a generator that throws is not reported');
  check(!fixBad.length, 'the build: a generator that differs on its second call, a skipped write and a throw are each caught, and two equal builds are not, on fixtures', fixBad.join('; '));

  // Every generated path is ignored by git, so no commit carries one again (git check-ignore --no-index reads .gitignore even for a file still in the index).
  const ignored = (cwd, paths) => spawnSync('git', ['check-ignore', '--no-index', '--', ...paths], { cwd, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const notIgnored = GENERATED.filter((p) => !ignored(root, GENERATED).includes(p));
  const fixDir = await mkdtemp(join(tmpdir(), 'affine-ignore-'));
  let fixtureMissed = 'git could not run';
  try {
    const { writeFile } = await import('node:fs/promises');
    if (!spawnSync('git', ['init', '-q'], { cwd: fixDir }).status) {
      const full = await read('.gitignore');
      await writeFile(join(fixDir, '.gitignore'), full.split('\n').filter((l) => l.trim() !== 'site/dist/').join('\n'));
      fixtureMissed = GENERATED.filter((p) => !ignored(fixDir, GENERATED).includes(p)).join();
    }
  } finally { rmSync(fixDir, { recursive: true, force: true }); }
  check(!notIgnored.length && fixtureMissed === 'site/dist/site.html', `.gitignore ignores every generated file (${GENERATED.length}), and a fixture without its site/dist/ line leaves site/dist/site.html out`, notIgnored.length ? `not ignored: ${notIgnored.join(', ')}: add each to .gitignore` : `the fixture found "${fixtureMissed}" unignored, not site/dist/site.html`);
}

// ---- tokens: each manifest matches its stylesheet, the registry is complete ----
section('tokens');
const groups = await tokenGroups();
const groupFolders = await manifestFolders('tokens');
check(same(groups.map((g) => g.id), groupFolders), 'tokens/registry.ts lists every group folder', diff(groups.map((g) => g.id), groupFolders));
const declared = (block) => [...block.matchAll(/^\s*(--[\w-]+):\s*(.+?);/gm)].map((m) => [m[1], m[2]]);
const declaredAnywhere = (block) => [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]);
const allTokens = new Set();
for (const g of groups) {
  const css = await groupCss(g); // the stylesheet as the build writes it: the elevation group's derived block gains its generated casts (withGenerated in scripts/lib.mjs)
  const s = g.id === 'color' ? { constants: css, derived: '' } : sections(css);
  const constants = g.id === 'color' ? [...new Map(declaredAnywhere(css).reverse())].reverse() : [...new Map(declared(s.constants))];
  const derived = declared(s.derived);
  for (const [name] of [...constants, ...derived]) allTokens.add(name);
  const cOk = same(constants.map(([n]) => n), g.constants.map((c) => c.name));
  const dOk = same(derived.map(([n]) => n), g.derived.map((d) => d.name));
  const values = g.constants.every((c) => constants.find(([n]) => n === c.name)?.[1] === c.default);
  const formulas = g.derived.every((d) => derived.find(([n]) => n === d.name)?.[1] === d.formula);
  check(cOk && dOk && values && formulas, `tokens/${g.id}: the manifest matches ${g.files[0]}`,
    !cOk ? 'constants: ' + diff(constants.map(([n]) => n), g.constants.map((c) => c.name)) : !dOk ? 'derived: ' + diff(derived.map(([n]) => n), g.derived.map((d) => d.name)) : !values ? 'a constant\'s default differs from the stylesheet' : 'a derived formula differs from the stylesheet');
}

// Elevation (L-061, D82): the casts are generated by scripts/lib.mjs from the group's constants, never typed, and the built file holds exactly the generator's output; a shadow may be fractional,
// any other length of the group is whole at 10, 14 and 22px. Fixtures: a cast typed into elevation.css, a hand edit of the built file, a changed constant, h0 not none; a non-shadow
// fractional length (it fails, the exception is the shadow's only), the same value as a shadow (it passes), a shadow length in px (not a line in F), a length with no line.
{
  const eg = groups.find((g) => g.id === 'elevation');
  const raw = sections(await read('tokens/elevation/elevation.css')).derived, built = await read('tokens/tokens.geometry.css').catch(() => '');
  let casts = [], why = '';
  try { casts = elevationCasts(eg.constants); } catch (e) { why = e.message; }
  const real = why ? [why] : elevationProblems({ raw, built, casts });
  const again = why ? '' : JSON.stringify(elevationCasts(eg.constants));
  const deterministic = !why && again === JSON.stringify(casts);
  const counts = casts.map((c) => `${c.name.slice(12)} ${c.layers}`).join(', ');
  check(!real.length && deterministic && casts.length === 8, `tokens/elevation: the eight casts (h0 to h5, inset-1, inset-2) are generated from the constants, twice alike, never typed, and tokens/tokens.geometry.css holds each as generated (layers: ${counts})`, real.slice(0, 4).join('; ') || (deterministic ? 'want eight casts' : 'elevationCasts gives another answer on its second call'));
  const withKeys = (n) => elevationCasts(eg.constants.map((c) => (c.name === '--elevation-h3-keys' ? { ...c, default: String(n) } : c)));
  const h3 = casts.find((c) => c.name === '--elevation-h3')?.formula ?? '';
  const cases = why ? [] : [
    ['a cast typed into elevation.css', elevationProblems({ raw: raw + '\n  --elevation-h3: none;', built, casts }), 'types --elevation-h3'],
    ['a hand edit of the built file', elevationProblems({ raw, built: built.replace(/(--elevation-h2:[^;]*?\/ )0\.16\)/, '$10.5)'), casts }), '--elevation-h2 is not what elevationCasts gives'],
    ['a changed constant (h3 with four key layers) against the built file', elevationProblems({ raw, built, casts: withKeys(4) }), '--elevation-h3 is not what elevationCasts gives'],
    ['h0 not none', elevationProblems({ raw, built: built.replace('--elevation-h0: none;', '--elevation-h0: 0 0 0 0 black;'), casts: casts.map((c) => (c.name === '--elevation-h0' ? { ...c, formula: '0 0 0 0 black', layers: 1 } : c)) }), 'h0 casts no shadow'],
  ];
  const missed = cases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  if (!why && withKeys(4).find((c) => c.name === '--elevation-h3')?.layers !== 5) missed.push('h3 with four key layers does not have five layers: the generator does not follow its constants');
  check(!why && !missed.length, `tokens/elevation: the generated-casts rule bites (${cases.length + 1} fixtures)`, missed.join(' | ') || why);
  // L-064: a cast prints each number at no more than CAST_DIGITS significant digits (D82: a shadow is paint), never a double's float noise such as 0.39999999999999997; the count is the least that keeps every length coefficient as generated (0.03515625 has seven).
  // Read here from the built file's declarations, digit by digit, not through the generator; fixtures: a noisy alpha and a noisy length.
  const CAST_DIGITS = 7;
  const castDigits = (css) => [...css.matchAll(/^\s*(--elevation-(?:h\d|inset-\d)):\s*([^;]*);/gm)].flatMap(([, name, value]) => [...value.matchAll(/(?<![\w#.-])-?(\d+(?:\.\d+)?(?:e-?\d+)?)/g)].map((m) => [name, m[1]]).filter(([, n]) => n.replace(/e.*$/, '').replace('.', '').replace(/^0+/, '').length > CAST_DIGITS).map(([nm, n]) => `${nm} prints ${n}, more than ${CAST_DIGITS} significant digits`));
  const digitsReal = castDigits(built);
  const digitsCases = [['a noisy alpha', castDigits(built.replace(/(--elevation-h2:[^;]*?\/ )[\d.]+\)/, '$10.39999999999999997)')), '0.39999999999999997'], ['a noisy length', castDigits(built.replace(/(--elevation-h3:[^;]*?calc\()[\d.]+( \*)/, '$10.7500000000000001$2')), '0.7500000000000001']];
  const digitsMissed = digitsCases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what]) => what);
  check(!digitsReal.length && !digitsMissed.length && built.includes('--elevation-h2:'), `tokens/elevation: every number of the built casts prints at ${CAST_DIGITS} significant digits or fewer, and the rule bites (${digitsCases.length} fixtures: a noisy alpha, a noisy length)`, [...digitsReal.slice(0, 4), ...digitsMissed.map((w) => `the fixture ${w} passed`)].join('; ') + '. elevationCasts in scripts/lib.mjs prints each number at that many digits');
  // L-068: one cast pinned apart from the generator. The lines above compare the built file with elevationCasts itself, so a wrong sign in the generator passed them all. Here h3 at 14px text
  // (M = 5, q = 0.75 M = 3.75) is written out layer by layer from massimo-v4's shadows.ts (castLayers at its `popup` level, s 1 and five keys), computed there and typed here: drop, blur and
  // spread in px, and the alpha in light and in dark. The built file's --elevation-h3 is parsed and resolved at M = 5 and must equal them (lengths exactly, alphas within the printed digits).
  const H3_AT_14 = [ // [drop, blur, spread, light alpha, dark alpha]: the contact layer, then key layers 1 to 5
    [0.234375, 0.46875, 0, 0.12, 0.3],
    [0.46875, 0.9375, -0.1171875, 0.0763786371784765, 0.2270967741935484],
    [0.9375, 1.875, -0.234375, 0.054992618768503074, 0.1135483870967742],
    [1.875, 3.75, -0.46875, 0.03959468551332221, 0.0567741935483871],
    [3.75, 7.5, -0.9375, 0.028508173569591993, 0.02838709677419355],
    [7.5, 15, -1.875, 0.020525884970106233, 0.014193548387096775],
  ];
  const pinProblems = (css) => {
    const value = /^\s*--elevation-h3:\s*([^;]*);/m.exec(css)?.[1];
    if (!value) return ['the built file declares no --elevation-h3'];
    const layers = topLevel(value), out = [], M = 14 - 9;
    if (layers.length !== H3_AT_14.length) return [`--elevation-h3 has ${layers.length} layers, Massimo's popup ${H3_AT_14.length}`];
    const length = (t) => (t === '0' ? 0 : Number(/^calc\((-?[\d.e-]+) \* var\(--margin\)\)$/.exec(t)?.[1] ?? NaN) * M);
    layers.forEach((l, i) => {
      const m = /^0 (0|calc\([^)]*\)\)) (0|calc\([^)]*\)\)) (0|calc\([^)]*\)\)) light-dark\(rgb\([\d ]+\/ ([\d.e-]+)\), rgb\([\d ]+\/ ([\d.e-]+)\)\)$/.exec(l);
      if (!m) { out.push(`layer ${i}: cannot read "${l.slice(0, 80)}"`); return; }
      const got = [length(m[1]), length(m[2]), length(m[3]), Number(m[4]), Number(m[5])];
      ['drop', 'blur', 'spread', 'light alpha', 'dark alpha'].forEach((what, k) => { const want = H3_AT_14[i][k]; if (!(Math.abs(got[k] - want) <= (k < 3 ? 1e-9 : Math.abs(want) * 1e-6))) out.push(`layer ${i}'s ${what} is ${got[k]}${k < 3 ? 'px' : ''} at 14px, Massimo's formula gives ${want}`); });
    });
    return out;
  };
  const pinReal = pinProblems(built);
  const flipped = built.replace(/^(\s*--elevation-h3:[^;]*)/m, (d) => d.replace(/calc\(-(0\.0234375) /, 'calc($1 '));
  const pinCases = [
    ['a key layer\'s spread with its sign flipped', pinProblems(flipped), 'layer 1\'s spread is 0.1171875px'],
    ['a light alpha off by a digit', pinProblems(built.replace(/^(\s*--elevation-h3:[^;]*?)0\.07637864/m, '$10.07737864')), 'layer 1\'s light alpha'],
  ];
  const pinMissed = pinCases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!pinReal.length && !pinMissed.length && flipped !== built, `tokens/elevation: --elevation-h3 at 14px text equals massimo-v4's popup cast written out apart from the generator: each of its ${H3_AT_14.length} layers' drop, blur and spread in px and alpha in light and dark; the pin bites (${pinCases.length} fixtures: a spread's sign flipped, an alpha off by a digit)`, [...pinReal.slice(0, 4), ...pinMissed].join(' | ') + (pinReal.length ? '. elevationCasts in scripts/lib.mjs no longer gives Massimo\'s cast' : ''));
  const wholeReal = wholeProblems(eg);
  const guideKind = (name, kind) => ({ ...eg, derived: [...eg.derived, { name, formula: kind === 'shadow' ? '0 calc(0.75 * var(--margin)) 0 0 light-dark(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.2))' : 'calc(0.75 * var(--margin))', line: '0.75F - 6.75' }], guidance: [...eg.guidance, { tokens: [name], layer: 'semantic', kind, scales: 'F', what: 'x', use: 'x' }] });
  const swapH3 = (formula) => ({ ...eg, derived: eg.derived.map((d) => (d.name === '--elevation-h3' ? { ...d, formula } : d)) });
  const wholeCases = [
    ['a non-shadow length that is fractional', wholeProblems(guideKind('--elevation-fixture', 'length')), '--elevation-fixture is 0.75px at 10px'],
    ['the same value as a shadow (D82)', wholeProblems(guideKind('--elevation-fixture', 'shadow')), null],
    ['a shadow length in px', wholeProblems(swapH3(h3.replace(/calc\(0\.046875 \* var\(--margin\)\)/, '0.5px'))), 'is not a multiple of M'],
    ['a length with no line', wholeProblems({ ...eg, derived: [...eg.derived, { name: '--elevation-fixture', formula: 'var(--margin)' }] }), 'cannot be held whole'],
    ['a whole line', wholeProblems({ ...eg, derived: [...eg.derived, { name: '--elevation-fixture', formula: 'var(--slot)', line: '2F - 8' }] }), null],
  ];
  const wholeMissed = wholeCases.filter(([, ps, w]) => (w === null ? ps.length : !ps.some((x) => x.includes(w)))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!wholeReal.length && !wholeMissed.length && eg.derived.length === 8, `tokens/elevation: every length of the group is whole at 10, 14 and 22px but a shadow's, which may be fractional (D82) and is a multiple of M; the rule bites (${wholeCases.length} fixtures)`, [...wholeReal, ...wholeMissed].slice(0, 4).join(' | '));
}

// Materials (L-062, D77, D80): every relief role is --relief-<relief>-<aspect> and initial on the root; materials.css's rules are one scope per material, ending at the next region naming one,
// on :scope, .scope and ui-tier, each setting every relief role once and nothing else, Flat each to initial. Fixtures: each an edit of the real stylesheet or manifest.
{
  const schema = await import(at('tokens/manifest.ts'));
  const mg = groups.find((g) => g.id === 'materials');
  const raw = await read('tokens/materials/materials.css');
  const real = materialProblems(raw, mg, schema);
  const head = (id, sel = ':scope, .scope, ui-tier') => `@scope ([data-material="${id}"]) to ([data-material]) {\n  ${sel} {\n`;
  const add = (id, line) => raw.replace(head(id), head(id) + `    ${line}\n`);
  const withRole = (name, value) => ({ ...mg, constants: [...mg.constants, { name, default: value }] });
  const cases = [
    ['a material that sets a length', materialProblems(add('physical', 'padding: 3px;'), mg, schema), 'physical sets padding'],
    ['a material that moves a fill', materialProblems(add('outline', '--fill: var(--color-over-2);'), mg, schema), 'outline sets --fill'],
    ['a material that repaints a rung', materialProblems(add('frosted-glass', '--color-over-1: white;'), mg, schema), 'frosted-glass sets --color-over-1'],
    ['flat with a value', materialProblems(raw.replace(head('flat') + '    --relief-lifted-ground: initial;', head('flat') + '    --relief-lifted-ground: red;'), mg, schema), 'flat sets --relief-lifted-ground to red'],
    ['a material that leaves a role to its host', materialProblems(raw.replace(/    --relief-floating-filter: initial;\n(  \}\n\}\n\/\* Where an engine)/, '$1'), mg, schema), 'outline sets --relief-floating-filter 0 times'],
    ['a scope that does not stop at a nested material', materialProblems(raw.replace('[data-material="frosted-glass"]) to ([data-material])', '[data-material="frosted-glass"]) to (.x)'), mg, schema), 'frosted-glass: its scope ends at .x'],
    ['a scope on its region only', materialProblems(raw.replace(head('liquid-glass'), head('liquid-glass', ':scope')), mg, schema), 'liquid-glass: its rule is on :scope'],
    ['a material gone', materialProblems(raw.replace(/@scope \(\[data-material="outline"\][\s\S]*?(?=\/\* Where an engine)/, ''), mg, schema), 'outline has no scope'],
    ['a material commented out', materialProblems(raw.replace(/(@scope \(\[data-material="outline"\][\s\S]*?)(?=\/\* Where an engine)/, '/* $1 */'), mg, schema), 'outline has no scope'],
    ['a material named off the list', materialProblems(raw.replace('[data-material="liquid-glass"]', '[data-material="glass"]'), mg, schema), 'names one of'],
    ['a line inside a lit material\'s edge', materialProblems(raw.replace(/(\[data-material="physical"\][\s\S]*?--relief-lifted-shadow: )/, '$1inset 0 var(--border, 1px) 0 var(--paint-bevel-top), '), mg, schema), 'physical: --relief-lifted-shadow draws a line'],
    ['a ring inside a flush edge', materialProblems(raw.replace(/(\[data-material="liquid-glass"\][\s\S]*?--relief-flush-shadow: )/, '$1inset 0 0 0 calc(var(--border, 1px) / 2) var(--paint-recess-ring), '), mg, schema), 'liquid-glass: --relief-flush-shadow draws a line'],
    ['a rim under an edge that is drawn', materialProblems(raw.replace(/(\[data-material="frosted-glass"\][\s\S]*?--relief-floating-edge: )transparent/, '$1var(--color-edge)'), mg, schema), 'frosted-glass: --relief-floating-edge is'],
    ['a rim with no shade', materialProblems(raw.replace(/(\[data-material="physical"\][\s\S]*?--relief-lifted-shade: )[^;]+/, '$1initial'), mg, schema), 'a rim needs all three'],
    ['no two-tone border', materialProblems(raw.replace(/@supports not [\s\S]*$/, ''), mg, schema), 'holds 0 blocks'],
    ['a two-tone border the wrong way round', materialProblems(raw.replace('--relief-floating-edge: var(--relief-floating-lit) var(--relief-floating-shade) var(--relief-floating-shade) var(--relief-floating-lit)', '--relief-floating-edge: var(--relief-floating-shade) var(--relief-floating-lit) var(--relief-floating-lit) var(--relief-floating-shade)'), mg, schema), 'the two-tone block: --relief-floating-edge'],
    ['a two-tone border on fewer materials', materialProblems(raw.replace('@scope ([data-material="physical"], ', '@scope ('), mg, schema), 'the two-tone block is on'],
    ['a relief off the list', materialProblems(raw, withRole('--relief-raised-ground', 'initial'), schema), '--relief-raised-ground: a relief role is'],
    ['a relief role set on the root', materialProblems(raw, { ...mg, constants: mg.constants.map((c) => (c.name === '--relief-lifted-shadow' ? { ...c, default: 'none' } : c)) }, schema), '--relief-lifted-shadow is none on the root'],
  ];
  const missed = cases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!real.length && !missed.length, `tokens/materials: each of the ${schema.MATERIALS.length} materials is one scope that stops at the next region naming one and sets every one of the ${mg.constants.filter((c) => c.name.startsWith('--relief-')).length} relief roles and nothing else (no rung, fill or length; Flat unset), each role initial on the root; the rule bites (${cases.length} fixtures)`, [...real, ...missed].slice(0, 6).join(' | '));
}

// D90: a rim's shade never reads stronger than its light, over the materials' stops (L-128). Fixtures: a stop weakened or strengthened, through the constant, a scheme and a scope.
{
  const raw = await read('tokens/materials/materials.css'), color = await read('tokens/color/color.css');
  const real = shadeProblems(raw, color), swap = (from, to) => { const t = raw.replace(from, to); return t === raw ? { read: 0, problems: ['the fixture changes nothing'] } : shadeProblems(t, color); };
  const cases = [
    ['the shade before D90', swap('rgb(27 28 32 / 0.05), rgb(0 0 0 / 0.6)', 'rgb(27 28 32 / 0.16), rgb(0 0 0 / 0.6)'), 'physical, light: --relief-lifted-shade reads stronger'],
    ['a dark light that is weaker than its shade', swap('--paint-bevel-top: light-dark(rgb(255 255 255 / 0.9), rgb(255 255 255 / 0.25))', '--paint-bevel-top: light-dark(rgb(255 255 255 / 0.9), rgb(255 255 255 / 0.03))'), 'physical, dark: --relief-floating-shade reads stronger'],
    ['a frosted rim the wrong way round', swap(/(\[data-material="frosted-glass"\][\s\S]*?--relief-lifted-lit: )var\(--paint-rim-frosted-top\)(;\s*--relief-lifted-shade: )var\(--paint-rim-frosted-bottom\)/, '$1var(--paint-rim-frosted-bottom)$2var(--paint-rim-frosted-top)'), 'frosted-glass, light: --relief-lifted-shade reads stronger'],
    ['a solid part\'s shade', swap('--paint-solid-shade: rgb(0 0 0 / 0.3)', '--paint-solid-shade: rgb(0 0 0 / 0.5)'), 'liquid-glass, dark: --relief-lifted-solid-shade reads stronger'],
    ['a stop this does not read', swap('--paint-solid-lit: rgb(255 255 255 / 0.6)', '--paint-solid-lit: hsl(0 0% 100%)'), 'is not a colour this reads'],
    ['a shade in a comment', swap('--paint-solid-shade: rgb(0 0 0 / 0.3);', '--paint-solid-shade: rgb(0 0 0 / 0.3); /* --paint-solid-shade: rgb(0 0 0 / 0.9); */'), null],
  ];
  const missed = cases.filter(([, r, want]) => (want === null ? r.problems.length : !r.problems.some((x) => x.includes(want)))).map(([what, r]) => `${what}: ${r.problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(real.read > 0 && !real.problems.length && !missed.length, `tokens/materials: no rim's shade reads stronger than its light, in lightness over each ground a rim can have (D90; ${real.read} comparisons, ${cases.length} fixtures)`, [...(real.read ? [] : ['nothing was read']), ...real.problems, ...missed].slice(0, 6).join(' | '));
}

// Themes (L-063, D75, D76, D77, D81): each theme of tokens/themes/registry.ts holds only inputs that exist, with values of their kind and a reason, both schemes, Affine first with none;
// each built tokens/tokens.theme-<id>.css declares exactly its overrides, the colour read from the source's JSON here, not from themeCss. Fixtures: edits of the real themes and files, each way.
// The jig's change set becomes a theme through themeFromChangeSet, which these rules accept, and refuses a set that pins derived values.
// A theme file that does not load (L-067) is a FAIL naming it, and the theme lines after it do not run; build, check and serve go on (`loadThemes` in lib.mjs). Fixtures: data: modules, one that does not parse, one that throws.
{
  check(!THEME_ERRORS.length, `tokens/themes: every theme file loads (${THEMES.length} themes)`, THEME_ERRORS.map((e) => `${e.file} does not load: ${e.message}`).join(' | ') + '. Fix the file; until then no theme is built and the theme lines do not run');
  const mod = (code) => `data:text/javascript,${encodeURIComponent(code)}`;
  const good = mod('export default { id: "fixture-good" };'), broken = mod('export default { id: ;'), throws = mod('throw new Error("a fixture that throws");'); // no ' inside: encodeURIComponent keeps it, and the registry quotes each URL with it
  const runs = [
    ['a theme file that does not parse', await loadThemes(mod(`import a from '${good}'; import b from '${broken}'; export default [a, b];`), [['tokens/themes/good.theme.ts', good], ['tokens/themes/broken.theme.ts', broken]]), 'tokens/themes/broken.theme.ts'],
    ['a theme file that throws', await loadThemes(mod(`import a from '${throws}'; export default [a];`), [['tokens/themes/good.theme.ts', good], ['tokens/themes/throws.theme.ts', throws]]), 'tokens/themes/throws.theme.ts'],
    ['a registry that does not parse', await loadThemes(mod('export default [;'), [['tokens/themes/good.theme.ts', good]]), 'tokens/themes/registry.ts'],
  ];
  const sound = await loadThemes(mod(`import a from '${good}'; export default [a];`), []);
  const missedLoad = runs.filter(([, r, file]) => r.themes.length || r.errors.length !== 1 || r.errors[0].file !== file).map(([what, r]) => `${what}: ${JSON.stringify(r.errors)}`);
  if (sound.errors.length || sound.themes[0]?.id !== 'fixture-good') missedLoad.push(`a sound registry: ${JSON.stringify(sound)}`);
  check(!missedLoad.length, `tokens/themes: a theme file that does not load is named, not thrown (${runs.length + 1} fixtures: one that does not parse, one that throws, a broken registry, a sound one)`, missedLoad.join(' | '));
}
if (!THEME_ERRORS.length) {
  const schema = await import(at('tokens/manifest.ts'));
  const { COLOUR_SCALES } = await import(at('tokens/themes/theme.ts'));
  let src = {};
  try { src = await colorSource(); } catch {}
  const ctx = { groups, families: Object.keys(src), scales: [...COLOUR_SCALES], MATERIALS: schema.MATERIALS, files: (await readdir(at('tokens/themes'))).filter((f) => f.endsWith('.theme.ts')).sort(), exists: (p) => existsSync(at(p)) };
  const real = themeProblems(THEMES, ctx);
  const builtOf = async (t) => read(`tokens/tokens.theme-${t.id}.css`).catch(() => '');
  const built = [];
  for (const t of THEMES) built.push(...themeBuiltProblems(t, await builtOf(t), src, t.faces ? await read(t.faces.stylesheet).catch(() => null) : null));
  const mv = THEMES.find((t) => t.id === 'mauve-violet'), mvCss = await builtOf(mv), affCss = await builtOf(THEMES[0]);
  const edit = (patch) => THEMES.map((t) => (t.id === 'mauve-violet' ? { ...t, ...patch(t) } : t));
  const k = (name, value, reason = 'a fixture') => ({ constants: { [name]: { value, reason } } });
  const cases = [
    ['a constant that does not exist', themeProblems(edit(() => k('--slot-tilt', '2')), ctx), '--slot-tilt, which is no constant'],
    ['a derived token named as an input', themeProblems(edit(() => k('--control-height', '30px')), ctx), 'a derived token of tokens/control'],
    ['a colour role set directly (D75)', themeProblems(edit(() => k('--color-ink', 'red')), ctx), 'of the colour group'],
    ['a scale step set directly', themeProblems(edit(() => k('--accent-9', 'red')), ctx), 'of the colour group'],
    ['a relief role set by a theme, not a material', themeProblems(edit(() => k('--relief-lifted-ground', 'red')), ctx), 'a relief role'],
    ['a value of the wrong kind', themeProblems(edit(() => k('--slot-offset', '2')), ctx), '--slot-offset is 2, a number; its default -8px is a px'],
    ['an override equal to its default', themeProblems(edit(() => k('--slot-slope', '2')), ctx), 'is its default'],
    ['an override with no reason', themeProblems(edit(() => k('--slot-slope', '2.5', ' ')), ctx), 'has no reason'],
    ['a family the source lacks', themeProblems(edit((t) => ({ colour: { ...t.colour, accent: { light: 'heather', dark: 'violet', reason: 'x' } } })), ctx), '"heather", no family'],
    ['a scale with no dark family (D76)', themeProblems(edit((t) => ({ colour: { ...t.colour, accent: { light: 'violet', reason: 'x' } } })), ctx), 'missing: every theme has both schemes'],
    ['a role named as a scale', themeProblems(edit((t) => ({ colour: { ...t.colour, ink: { light: 'mauve', dark: 'mauve', reason: 'x' } } })), ctx), 'colour names ink, which is no role scale'],
    ['a material off the list', themeProblems(edit(() => ({ material: 'glass' })), ctx), 'material "glass" is none of'],
    ['a material with no reason', themeProblems(edit(() => ({ material: 'physical' })), ctx), 'has no materialReason'],
    ['an elevation key that is not an elevation constant', themeProblems(edit(() => ({ elevation: { '--slot-slope': { value: '2.5', reason: 'x' } } })), ctx), 'no constant of tokens/elevation'],
    ['an elevation constant under constants', themeProblems(edit(() => k('--elevation-ratio', '3')), ctx), 'goes in the elevation field'],
    ['faces that name no stylesheet', themeProblems(edit(() => ({ faces: { stylesheet: 'tokens/serif.css', reason: 'x' } })), ctx), 'faces names "tokens/serif.css"'],
    ['a key that is no input (a formula)', themeProblems(edit(() => ({ formulas: { '--slot': 'calc(3 * var(--F))' } })), ctx), 'holds formulas, which is no input'],
    ['Affine with an override', themeProblems(THEMES.map((t, i) => (i ? t : { ...t, ...k('--slot-slope', '2.5') })), ctx), 'affine overrides an input'],
    ['Affine not first', themeProblems([...THEMES.slice(1), THEMES[0]], ctx), 'Affine, today\'s inputs, comes first'],
    ['a theme file not in the registry', themeProblems(THEMES.filter((t) => t.id !== 'sage-teal'), ctx), 'sage-teal.theme.ts is not in tokens/themes/registry.ts'],
    ['a registry entry with no file', themeProblems([...THEMES, { ...mv, id: 'ghost' }], ctx), 'lists ghost, which has no file'],
    ['a built file with a role it does not override', themeBuiltProblems(mv, mvCss.replace(/\n\}\n/, '\n  --color-ink: red;\n}\n'), src), 'declares --color-ink, which mauve-violet does not override'],
    ['a built file with a step not the source\'s', themeBuiltProblems(mv, mvCss.replace(/(--accent-9: light-dark\(oklch\()0\./, '$11.'), src), '--accent-9 is'],
    ['a built file missing a step', themeBuiltProblems(mv, mvCss.replace(/\n  --neutral-a12:[^\n]*/, ''), src), '--neutral-a12 is not declared'],
    ['a built file with a rule elsewhere', themeBuiltProblems(mv, `${mvCss}\nui-button { padding: 0; }\n`, src), 'has a rule on ui-button'],
    ['Affine\'s built file with a declaration', themeBuiltProblems(THEMES[0], `${affCss}:root[data-affine-theme="affine"] { --slot-slope: 2.5; }\n`, src), 'which affine does not override'],
  ];
  // the jig's change set (kit/blocks/jig/jig.js changeSet()): its changes become constants a theme holds; a set that pins a derived value is refused
  const set = { $schema: 'jig.changeset/1', note: 'a rounder control', changes: [{ path: '/radius/slope', label: 'Slope', from: 1, to: 2, home: 'tokens/radius/radius.css --radius-slope' }, { path: '/radius/offset', label: 'Offset', from: -6, to: -16, home: 'tokens/radius/radius.css --radius-offset' }], overrides: [] };
  const jigMissed = [];
  try {
    const t = themeFromChangeSet(set, { id: 'round', name: 'Round', sentence: 'Rounder controls.' }, groups);
    const ps = themeProblems([...THEMES, t], { ...ctx, files: [...ctx.files, 'round.theme.ts'] });
    if (ps.length || t.constants['--radius-offset']?.value !== '-16px' || t.constants['--radius-slope']?.value !== '2') jigMissed.push(`the change set's theme is ${JSON.stringify(t.constants)}: ${ps.slice(0, 2).join('; ')}`);
    if (!themeSource(t).includes('"--radius-offset"')) jigMissed.push('themeSource does not write the overrides');
    if (themeBuiltProblems(t, themeCss(t, { groups, src }), src).length) jigMissed.push(`its built file: ${themeBuiltProblems(t, themeCss(t, { groups, src }), src).slice(0, 2).join('; ')}`);
  } catch (e) { jigMissed.push(`themeFromChangeSet threw: ${e.message}`); }
  try { themeFromChangeSet({ ...set, overrides: [{ target: '--control-height', to: 31 }] }, { id: 'pin', name: 'Pin', sentence: 'x' }, groups); jigMissed.push('a change set with overrides was accepted'); } catch (e) { if (!/inputs only/.test(e.message)) jigMissed.push(`a change set with overrides: ${e.message}`); }
  // D101: a set made under a theme is that theme's file with the changes over it, never the changes alone; its from is the theme's value (Editorial's --end-empty-share is 1, Affine's 0.5)
  {
    const ed = THEMES.find((t) => t.id === 'editorial'), edBefore = JSON.stringify(ed);
    const home = (prop) => `tokens/themes/editorial.theme.ts ${prop}`;
    const under = (changes, theme = 'editorial', extra = {}) => ({ $schema: 'jig.changeset/1', note: 'wider empty ends', context: { theme }, changes, overrides: [], ...extra });
    const run = (set) => { try { return themeFromChangeSet(set, { id: 'ignored', name: 'Ignored', sentence: 'Ignored.' }, groups); } catch (e) { return e; } };
    const moved = run(under([{ path: '/end/empty-share', label: 'Empty', from: 1, to: 1.5, home: home('--end-empty-share') }]));
    const added = run(under([{ path: '/end/cell-share', label: 'Cell', from: 1, to: 1.5, home: home('--end-cell-share') }]));
    const back = run(under([{ path: '/end/empty-share', label: 'Empty', from: 1, to: 0.5, home: home('--end-empty-share') }]));
    const none = run(under([]));
    const elevated = run(under([{ path: '/elevation/ratio', label: 'Ratio', from: 0, to: 3, home: home('--elevation-ratio') }]));
    const fix = (name, ok) => { if (!ok) jigMissed.push(`a set made under Editorial: ${name}`); };
    fix('a moved constant replaces the theme\'s value', moved?.constants?.['--end-empty-share']?.value === '1.5' && moved.constants['--end-empty-share'].reason === 'wider empty ends');
    fix('it is Editorial: id, name, sentence, material, faces, colour and the constants it did not move', moved?.id === 'editorial' && moved.name === 'Editorial' && moved.sentence === ed.sentence && moved.material === ed.material && JSON.stringify(moved.faces) === JSON.stringify(ed.faces) && JSON.stringify(moved.colour) === JSON.stringify(ed.colour) && moved.constants['--radius-offset']?.value === '3px' && moved.constants['--label-case']?.value === 'uppercase');
    fix('a constant the theme lacks is added beside its own', added?.constants?.['--end-cell-share']?.value === '1.5' && added.constants['--end-empty-share']?.value === '1');
    fix('a constant moved back to its default drops its entry', back?.constants && !('--end-empty-share' in back.constants) && '--label-case' in back.constants);
    fix('with no change it is the theme itself', none?.id === 'editorial' && JSON.stringify(none) === edBefore);
    fix('the result is a theme the registry accepts', !(moved instanceof Error) && !themeProblems(THEMES.map((t) => (t.id === 'editorial' ? moved : t)), ctx).length && !(added instanceof Error) && !themeProblems(THEMES.map((t) => (t.id === 'editorial' ? added : t)), ctx).length && !(back instanceof Error) && !themeProblems(THEMES.map((t) => (t.id === 'editorial' ? back : t)), ctx).length);
    fix('themeSource is Editorial\'s file with the change: its faces and the moved value', !(moved instanceof Error) && themeSource(moved).includes('editorial-faces.css') && /"--end-empty-share": \{\s*"value": "1.5"/.test(themeSource(moved)) && themeSource(moved).includes('"--label-tracking"'));
    fix('an elevation constant goes to the elevation field', !(elevated instanceof Error) && elevated.elevation?.['--elevation-ratio']?.value === '3' && !('--elevation-ratio' in (elevated.constants ?? {})));
    fix('the registry\'s own theme is not changed', JSON.stringify(ed) === edBefore);
    const unknown = run(under([{ path: '/end/empty-share', from: 1, to: 1.5, home: home('--end-empty-share') }], 'no-such-theme'));
    fix('a theme that is none is refused, naming it', unknown instanceof Error && /no-such-theme/.test(unknown.message));
    const fixAffine = (name, ok) => { if (!ok) jigMissed.push(`a set made under Affine: ${name}`); };
    const aff = run({ $schema: 'jig.changeset/1', note: 'wider empty ends', context: { theme: 'affine' }, changes: [{ path: '/end/empty-share', from: 0.5, to: 1.5, home: 'tokens/control/control.css --end-empty-share' }], overrides: [] });
    fixAffine('a set made on Affine is as before: a theme of the given id with the changes alone', aff?.id === 'ignored' && Object.keys(aff.constants ?? {}).join() === '--end-empty-share');
    fixAffine('a set with no change made on Affine is still refused', run({ $schema: 'jig.changeset/1', note: 'x', context: { theme: 'affine' }, changes: [], overrides: [] }) instanceof Error);
    // D105: a change whose from equals its to writes nothing, under every theme. The entries are as the jig writes them: ArrowUp then ArrowDown on Affine's empty share ("was 0.5, now 0.5"), and Editorial's empty share typed to its own 1 ("was 1, now 1").
    const same = { path: '/end/empty-share', label: 'Empty end', from: 0.5, to: 0.5, home: 'tokens/control/control.css --end-empty-share' };
    const sameEd = { path: '/end/empty-share', label: 'Empty end', from: 1, to: 1, home: home('--end-empty-share') };
    const mk = (note, theme, changes) => ({ $schema: 'jig.changeset/1', ...(note === undefined ? {} : { note }), context: { theme }, changes, overrides: [] });
    const affMixed = run(mk('rounder', 'affine', [same, { path: '/radius/slope', label: 'Slope', from: 1, to: 2, home: 'tokens/radius/radius.css --radius-slope' }]));
    fixAffine('a change that did not move writes no constant, so the theme passes the registry\'s check', affMixed?.id === 'ignored' && Object.keys(affMixed.constants ?? {}).join() === '--radius-slope' && !themeProblems([...THEMES, affMixed], { ...ctx, files: [...ctx.files, 'ignored.theme.ts'] }).length);
    fixAffine('a set of such changes is refused as a set with no change, not written at its default', run(mk('x', 'affine', [same])) instanceof Error && /no changes/.test(run(mk('x', 'affine', [same])).message));
    const kept = run(mk('a note that must not replace Editorial\'s reason', 'editorial', [sameEd]));
    fix('under Editorial an unmoved change keeps the theme\'s value and its own reason, whatever the note says', JSON.stringify(kept) === edBefore);
    fix('under Editorial a set of unmoved changes needs no note', JSON.stringify(run(mk(undefined, 'editorial', [sameEd]))) === edBefore);
    const mixed = run(mk('wider cells', 'editorial', [sameEd, { path: '/end/cell-share', label: 'Cell', from: 1, to: 1.5, home: home('--end-cell-share') }]));
    fix('mixed with a real change only the real one is written, with the note', mixed?.constants?.['--end-cell-share']?.reason === 'wider cells' && mixed.constants['--end-empty-share']?.value === ed.constants['--end-empty-share'].value && mixed.constants['--end-empty-share'].reason === ed.constants['--end-empty-share'].reason);
  }
  // the branches no theme uses yet: an elevation override (its casts generated again on the root, its scopes and its tiers), faces (the @import first), a material (by attribute)
  const elev = { ...mv, id: 'fixture-elevation', colour: {}, elevation: { '--elevation-ratio': { value: '3', reason: 'a fixture' } } };
  const elevCss = themeCss(elev, { groups, src }), sel = themeSelector(elev.id);
  const h3Default = elevationCasts(groups.find((g) => g.id === 'elevation').constants).find((c) => c.name === '--elevation-h3').formula;
  const h3Theme = new RegExp(`--elevation-h3: ([^;]+);`).exec(elevCss.slice(elevCss.indexOf(`${sel}, ${sel} .scope, ${sel} ui-tier {`)))?.[1];
  // faces (L-067): the test-only theme fixture-faces takes tokens/fonts.css as its face stylesheet; its built file carries the faces, never a relative @import, each rule under its root selector
  const fontsCss = await read('tokens/fonts.css');
  const faced = { ...mv, id: 'fixture-faces', colour: {}, faces: { stylesheet: 'tokens/fonts.css', reason: 'a fixture' } }, facedCss = themeCss(faced, { groups, src, faces: fontsCss });
  const faceThrows = (text) => { try { themeCss(faced, { groups, src, faces: text }); return ''; } catch (e) { return e.message; } };
  const branchMissed = [
    themeProblems([...THEMES, elev], { ...ctx, files: [...ctx.files, 'fixture-elevation.theme.ts'] }).length && 'an elevation override is refused',
    !elevCss.includes(`${sel}, ${sel} .scope, ${sel} ui-tier {`) && 'an elevation override builds no casts rule on the root, its scopes and its tiers',
    (!h3Theme || h3Theme === h3Default) && 'an elevation override leaves --elevation-h3 as the default cast',
    themeBuiltProblems(elev, elevCss, src).length && `the elevation theme's own file: ${themeBuiltProblems(elev, elevCss, src)[0]}`,
    !themeBuiltProblems(elev, elevCss.replace(/(ui-tier \{\n)/, '$1  --slot: 3px;\n'), src).some((x) => x.includes('declares --slot, which is no cast')) && 'a non-cast in the casts rule is not caught',
    themeProblems([...THEMES, faced], { ...ctx, files: [...ctx.files, 'fixture-faces.theme.ts'] }).length && 'faces naming tokens/fonts.css are refused',
    /@import url\("fonts\.css"\)/.test(facedCss) && 'faces are still a relative @import, which a page that inlines its sheets cannot follow',
    !/^\/\*[\s\S]*?\*\/\n@import url\("https:\/\/fonts\.googleapis\.com\//.test(facedCss) && 'the faces\' absolute @import is not first',
    !facedCss.includes(':root[data-affine-theme="fixture-faces"] .t-display, :root[data-affine-theme="fixture-faces"] .t-heading') && 'the faces\' rules are not under the theme\'s root',
    themeBuiltProblems(faced, facedCss, src, fontsCss).length && `the faces theme's own file: ${themeBuiltProblems(faced, facedCss, src, fontsCss)[0]}`,
    !themeBuiltProblems(faced, facedCss.replace(/@import[^\n]*\n/, ''), src, fontsCss).some((x) => x.includes('does not carry its faces\'')) && 'a faces file without its @import is not caught',
    !themeBuiltProblems(faced, facedCss.replace(':root[data-affine-theme="fixture-faces"] .t-kicker {', '.t-kicker {'), src, fontsCss).some((x) => x.includes('lacks its faces\' rule .t-kicker')) && 'a face rule left unscoped is not caught',
    !/a relative URL/.test(faceThrows('@import url("serif.css");\n.t-display { font-family: serif; }')) && 'a face stylesheet with a relative @import is not refused',
    !/a nested rule/.test(faceThrows('@media print { .t-display { font-family: serif; } }')) && 'a face stylesheet with a nested rule is not refused',
    themeAttributes({ id: 'x', material: 'physical' })['data-material'] !== 'physical' && 'a Physical theme gives no data-material',
    'data-material' in themeAttributes(mv) && 'a Flat theme gives a data-material',
  ].filter(Boolean);
  jigMissed.push(...branchMissed);
  const missed = cases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!real.length && !built.length, `tokens/themes: each of the ${THEMES.length} themes (${THEMES.map((t) => t.id).join(', ')}) holds only inputs that exist, each value of its default's kind with its reason, both schemes, Affine first with none (D75, D76), and its built tokens/tokens.theme-<id>.css declares exactly its overrides, its colour the source's own`, [...real, ...built].slice(0, 5).join(' | '));
  check(!missed.length && !jigMissed.length, `tokens/themes: the theme rules bite (${cases.length} fixtures); an elevation override regenerates its casts, faces are carried in under the theme's root with their absolute @import first (L-067) and a material goes by attribute (14 more); and a jig change set becomes a theme they accept while one that pins a derived value is refused`, [...missed, ...jigMissed].slice(0, 6).join(' | '));
}

// Each token file loads alone: a var() with no fallback names a property that file declares, and a colour fallback is the one the colour manifest states.
const colorGroup = groups.find((g) => g.id === 'color');
const fallbackOf = Object.fromEntries(colorGroup.constants.map((c) => [c.name, /fallback: ([^;]+)/.exec(c.note ?? '')?.[1].trim()]));
for (const file of ['tokens.geometry.css', 'tokens.color.css', 'tokens.color.srgb.css', 'tokens.motion.css', 'reset.css', 'tokens.palettes.css']) {
  const css = (await read('tokens', file).catch(() => '')).replace(/\/\*[\s\S]*?\*\//g, '');
  const own = new Set([...css.matchAll(/(--[\w-]+)\s*:/g), ...css.matchAll(/@property\s+(--[\w-]+)/g)].map((m) => m[1]));
  const bare = [...new Set([...css.matchAll(/var\(\s*(--[\w-]+)\s*\)/g)].map((m) => m[1]))].filter((n) => !own.has(n));
  const wrong = [...css.matchAll(/var\(\s*(--color-[\w-]+)\s*,\s*([^()]*)\)/g)].filter((m) => fallbackOf[m[1]] !== m[2].trim()).map((m) => `${m[1]} falls back to ${m[2].trim()}, the manifest says ${fallbackOf[m[1]]}`);
  check(css !== '' && !bare.length && !wrong.length, `tokens/${file} loads alone`, [bare.length ? `var() with no fallback names a property from another file: ${bare.join(', ')}; give it a fallback` : '', ...wrong].filter(Boolean).join('; '));
}

// The token package's per-group files and all.css (D137): each group's file loads alone (a group that reads another's properties holds that group first), any pair together is as sound, and all.css is the system files and the page base concatenated, with no @import and its layers ordered.
{
  const pk = (f) => read('dist/packages/tokens', f).catch(() => '');
  const sheets = await tokenGroupSheets(), ids = groups.map((g) => g.id);
  const loose = [], each = {};
  for (const id of ids) {
    const css = await pk(`groups/${id}.css`); each[id] = css;
    const bare = bareReads(css);
    if (!css) loose.push(`groups/${id}.css is not built`);
    else if (bare.length) loose.push(`groups/${id}.css reads ${bare.slice(0, 3).join(', ')} with no fallback and declares none of them`);
    else if (!css.includes(sheets[id].css.trim())) loose.push(`groups/${id}.css does not hold the group's own stylesheet`);
    for (const n of sheets[id].needs) if (!css.includes(sheets[n].css.trim())) loose.push(`groups/${id}.css lacks ${n}, which it needs`);
  }
  const pairs = []; for (const a of ids) for (const b of ids) if (a < b) pairs.push([a, b]);
  const pairBad = pairs.filter(([a, b]) => bareReads(`${each[a]}\n${each[b]}`).length).map(([a, b]) => `${a}+${b}`);
  const needing = ids.filter((id) => sheets[id].needs.length);
  const stripped = needing.length ? bareReads(each[needing[0]].replace(sheets[sheets[needing[0]].needs[0]].css.trim(), '')) : [];
  const parts = { 'geometry.css': await pk('geometry.css'), 'color.css': await pk('color.css'), 'motion.css': await pk('motion.css'), 'reset.css': await pk('reset.css') };
  const all = await pk('all.css'), allReal = allCssProblems(all, parts);
  const swapped = all.replace('@layer base, kit;', '@layer kit, base;');
  const withImport = `@import url("x.css");\n${all}`;
  const noPart = all.replace(parts['motion.css'].trim().replace(/^\/\* GENERATED[^\n]*\*\/\n?/, '').trim(), '');
  const blockFirst = `@layer kit { x { y: 1 } }\n${all}`;
  const allFix = [['an @import', allCssProblems(withImport, parts), /@import/], ['layers named in the wrong order', allCssProblems(swapped, parts), /@layer base, kit/], ['a part missing', allCssProblems(noPart, parts), /does not hold motion\.css/], ['a layer block before the statement', allCssProblems(blockFirst, parts), /@layer block comes before|first @layer statement/]];
  const allBad = allFix.filter(([, got, re]) => !got.some((x) => re.test(x))).map(([w]) => w);
  check(JSON.stringify(tokenGroupIds()) === JSON.stringify([...ids].sort()) && !loose.length && !pairBad.length && needing.length >= 5 && stripped.length > 0 && !allReal.length && !allBad.length, `tokens: each of the ${ids.length} groups/<id>.css loads alone (${needing.length} of them hold the groups they read first, in registry order), every one of the ${pairs.length} pairs of them together does too, one with the group it needs cut out does not (a fixture), and all.css is ${ALL_CSS_PARTS.join(', ')} concatenated with no @import and \`@layer base, kit;\` its first layer statement (${allFix.length} fixtures)`, `${loose.slice(0, 3).join('; ')}${pairBad.length ? `; pairs ${pairBad.slice(0, 3).join(', ')}` : ''}${allReal.length ? `; ${allReal.join('; ')}` : ''}${allBad.length ? `; not caught: ${allBad.join(', ')}` : ''}${stripped.length ? '' : '; the fixture with a needed group cut out still loads alone'}`);
}

// Colour is a pass-through (D74): the six semantic scales of color.css, their contrast colour and the roles that point at a step are what scripts/lib.mjs's colorDefaults says, in color.css and in the manifest.
{
  const problems = [];
  let want = {};
  try { want = colorDefaults(await colorSource()); } catch (e) { problems.push(`${colorSourcePath} cannot be read: ${e.message}`); }
  const css = await read('tokens/color/color.css');
  for (const [name, value] of Object.entries(want)) {
    const inCss = new RegExp(`^\\s*${name}:\\s*([^;]+);`, 'm').exec(css)?.[1].trim();
    const inManifest = colorGroup.constants.find((c) => c.name === name)?.default;
    if (/undefined/.test(value)) problems.push(`${name}: the source lacks a step (${value})`);
    if (inCss !== value) problems.push(`${name} is ${inCss} in color.css, the source says ${value}`);
    if (inManifest !== value) problems.push(`${name} is ${inManifest} in the manifest, the source says ${value}`);
  }
  if (!colorGroup.rules.some((r) => r.includes(colorSourcePath))) problems.push(`the colour manifest's rules must name ${colorSourcePath}`);
  check(!problems.length && Object.keys(want).length === 6 * 25 + 5, `tokens/color: the six semantic scales (neutral, accent, critical, warning, success, information: 1 to 12, a1 to a12, contrast), on-accent and the four status roles are as ${colorSourcePath} and the picks say, in color.css and the manifest`, problems.slice(0, 4).join('; '));
}
// tokens/tokens.palettes.css: optional, generated from the same source, every family with 12 steps, 12 alpha steps and the 050 to 950 ramp. Its "loads alone" line is above.
{
  let built = null, why = '';
  try { built = await paletteFile(); } catch (e) { why = e.message; }
  if (why) check(false, 'tokens/tokens.palettes.css builds', why);
  if (built !== null) {
    const src = await colorSource();
    const scales = Object.keys(src), names = [...built.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
    const want = scales.flatMap((s) => [...Array.from({ length: 12 }, (_, i) => `--${s}-${i + 1}`), ...Array.from({ length: 12 }, (_, i) => `--${s}-a${i + 1}`), ...['050', ...Array.from({ length: 18 }, (_, i) => String(100 + 50 * i))].map((k) => `--${s}-${k}`)]);
    check(scales.length === 31 && same(names, want), `tokens/tokens.palettes.css holds the ${scales.length} families of the source: 1 to 12, a1 to a12 and 050 to 950 each (${names.length} names)`, diff(names, want).slice(0, 300));
  }
}
// Passed through (D74): every value of tokens.palettes.css and of each semantic scale in color.css is the source file's own `css` for that step and mode, read here from the JSON
// (not from paletteFile or colorDefaults) and compared with the files as they are on disk. The fixture changes one value of each file in memory and must be caught.
{
  let src = {};
  try { src = await colorSource(); } catch {}
  const fam = Object.entries(src);
  const palWant = fam.flatMap(([s, f]) => [
    ...Object.keys(f.steps ?? {}).map((k) => [`--${s}-${k}`, f.steps[k].light.css, f.steps[k].dark.css]),
    ...Object.keys(f.alpha ?? {}).map((k) => [`--${s}-${k}`, f.alpha[k].light.css, f.alpha[k].dark.css]),
    ...Object.keys(f.tonal ?? {}).map((k) => [`--${s}-${k}`, f.tonal[k].css, null]),
  ]);
  const SCALES = { neutral: ['slate', 'sand'], accent: ['blue', 'blue'], critical: ['red', 'red'], warning: ['amber', 'amber'], success: ['green', 'green'], information: ['blue', 'blue'] }; // D34, D67, D71, D74, D79
  const roleWant = Object.entries(SCALES).flatMap(([s, [l, d]]) => [
    ...Array.from({ length: 12 }, (_, i) => [`--${s}-${i + 1}`, src[l]?.steps?.[i + 1]?.light?.css, src[d]?.steps?.[i + 1]?.dark?.css]),
    ...Array.from({ length: 12 }, (_, i) => [`--${s}-a${i + 1}`, src[l]?.alpha?.[`a${i + 1}`]?.light?.css, src[d]?.alpha?.[`a${i + 1}`]?.dark?.css]),
  ]);
  // The sRGB companion (D78): steps 1 to 12 the source's srgb.css, the alpha steps the same as the default's; every other declaration of it equals the default file's.
  const srgbWant = Object.entries(SCALES).flatMap(([s, [l, d]]) => [
    ...Array.from({ length: 12 }, (_, i) => [`--${s}-${i + 1}`, src[l]?.steps?.[i + 1]?.light?.srgb?.css, src[d]?.steps?.[i + 1]?.dark?.srgb?.css]),
    ...roleWant.filter(([n]) => n.startsWith(`--${s}-a`)),
  ]);
  const palCss = await read('tokens/tokens.palettes.css').catch(() => ''), colCss = await read('tokens/color/color.css'), srgbCss = await read('tokens/tokens.color.srgb.css').catch(() => ''), defCss = await read('tokens/tokens.color.css').catch(() => '');
  const declsOf = (text) => new Map([...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const companionRest = (text) => { const c = declsOf(text), d = declsOf(defCss), steps = new Set(srgbWant.map(([n]) => n)); return [...new Set([...c.keys(), ...d.keys()])].filter((n) => !steps.has(n) && c.get(n) !== d.get(n)).map((n) => `tokens.color.srgb.css: ${n} is ${c.get(n)}, tokens.color.css has ${d.get(n)}`); };
  const real = [...colourSourceProblems(palCss, palWant, 'tokens.palettes.css'), ...colourSourceProblems(colCss, roleWant, 'color.css'), ...colourSourceProblems(srgbCss, srgbWant, 'tokens.color.srgb.css'), ...companionRest(srgbCss)];
  check(fam.length === 31 && palWant.length === 31 * 43 && srgbWant.length === 144 && !real.length, `tokens/color: each of the ${palWant.length} values of tokens.palettes.css and the ${roleWant.length} steps of the six semantic scales in color.css is the source file's css (Display P3) for its step and mode, and each of the ${srgbWant.length} in tokens.color.srgb.css its srgb.css (alpha as the default), the rest of that file the default's, as written`, real.slice(0, 4).join('; ') || `${fam.length} families read from ${colorSourcePath}`);
  const bump = (text, name) => text.replace(new RegExp(`(${name}:\\s*light-dark\\(oklch\\()0\\.`), '$11.');
  const cases = [
    ['one changed step in tokens.palettes.css', colourSourceProblems(bump(palCss, '--violet-7'), palWant, 'tokens.palettes.css'), '--violet-7 is'],
    ['one changed step of a semantic scale in color.css', colourSourceProblems(bump(colCss, '--critical-11'), roleWant, 'color.css'), '--critical-11 is'],
    ['a hex in place of the source\'s css', colourSourceProblems(colCss.replace(/--neutral-12:[^;]+;/, '--neutral-12: light-dark(#101119, #e7e7e0);'), roleWant, 'color.css'), '--neutral-12 is'],
    ['one changed step in tokens.color.srgb.css', colourSourceProblems(bump(srgbCss, '--warning-3'), srgbWant, 'tokens.color.srgb.css'), '--warning-3 is'],
    ['the Display P3 value in the sRGB companion', colourSourceProblems(srgbCss.replace(/--accent-9:[^;]+;/, `--accent-9: ${declsOf(defCss).get('--accent-9')};`), srgbWant, 'tokens.color.srgb.css'), '--accent-9 is'],
    ['a role of the companion that is not the default\'s', companionRest(srgbCss.replace(/--color-ink:[^;]+;/, '--color-ink: var(--neutral-12);')), '--color-ink is'],
  ];
  const missed = cases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `tokens/color: the pass-through rule bites (${cases.length} fixtures)`, missed.join(' | '));
}
// fonts.css changes nothing unless loaded: no token file declares --font-mono (a page's own stays), --font-display defaults to the body face, and only fonts.css reads --font-display or wires a role to a face.
{
  const colorCss = await read('tokens/color/color.css');
  const fromCss = (name) => new RegExp('^\\s*' + name + ':\\s*([^;]+);', 'm').exec(colorCss)?.[1].trim();
  const def = (name) => { const m = colorGroup.constants.find((c) => c.name === name)?.default; return m === fromCss(name) ? m : `${m} in the manifest, ${fromCss(name)} in color.css`; };
  const declared = [];
  for (const f of await readdir(at('tokens'), { recursive: true })) {
    if (/(^|\/)(dist|node_modules)\//.test(f) || !/\.css$/.test(f) || f === 'fonts.css') continue;
    if (/(^|[;{\s])--font-mono\s*:/.test(await read('tokens', f))) declared.push(`tokens/${f}`);
  }
  if (colorGroup.constants.some((c) => c.name === '--font-mono')) declared.push('tokens/color/color.manifest.ts');
  const reads = [];
  for (const dir of ['tokens', 'kit/components', 'demo', 'jig', 'site']) {
    for (const f of await readdir(at(dir), { recursive: true })) {
      if (/(^|\/)(dist|node_modules)\//.test(f) || !/\.(css|html|js)$/.test(f) || `${dir}/${f}` === 'tokens/fonts.css') continue;
      if (/var\(\s*--font-display/.test(await read(dir, f))) reads.push(`${dir}/${f}`);
    }
  }
  const roles = (await read('tokens/type/type-roles.css').catch(() => '')).replace(/\/\*[\s\S]*?\*\//g, '');
  const problems = [
    declared.length && `--font-mono is declared in ${declared.join(', ')}: only tokens/fonts.css sets it, so a page's own --font-mono is not outranked`,
    def('--font-display') !== def('--font-body') && `--font-display defaults to ${def('--font-display')}, not the --font-body default`,
    reads.length && `read outside tokens/fonts.css: ${reads.join(', ')}`,
    /font-family/.test(roles) && 'tokens/type/type-roles.css sets font-family: only tokens/fonts.css wires a role to a face',
  ].filter(Boolean);
  check(!problems.length, 'fonts.css changes nothing unless loaded', problems.join('; '));
}

// The token schema (tokens/manifest.ts): system, layers and guidance on every group, complete in type and colour; the colour pairs; the type roles, modifiers and faces
// against type-roles.css, fonts.css and reset.css; no component reads an alias or a scale step. Each rule is a function of scripts/token-schema.mjs, proved on fixtures below.
{
  const schema = await import(at('tokens/manifest.ts'));
  const decisions = [...(await read('docs/decisions.md')).matchAll(/^\| (D\d+) \|/gm)].map((m) => m[1]);
  const open = registerIds(await read('docs/STATE.md'));
  const typeGroup = groups.find((g) => g.id === 'type');
  const typeCss = { roles: await read('tokens/type/type-roles.css'), fonts: await read('tokens/fonts.css'), reset: await read('tokens/reset.css'), color: await read('tokens/color/color.css') };
  const body = colorGroup.constants.find((c) => c.name === '--font-body')?.default;
  const steps = [...(await read('tokens/tokens.palettes.css').catch(() => '')).matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
  // Kit stylesheets: components, patterns, blocks and shells. Pages (demo/, site/) are not held to the alias rule.
  const compCss = [];
  for (const dir of ['kit/components', 'kit/patterns', 'kit/blocks', 'kit/shells']) for (const f of await readdir(at(dir), { recursive: true }).catch(() => [])) if (f.endsWith('.css')) compCss.push([`${dir}/${f}`, await read(dir, f)]);
  const run = (gs, css = typeCss, files = compCss) => {
    const ty = gs.find((g) => g.id === 'type'), co = gs.find((g) => g.id === 'color');
    const old = new Set((co.guidance ?? []).filter((x) => x.aliasOf).flatMap((x) => x.tokens));
    return [...tokenSchemaProblems(gs, schema, { decisions, open }), ...colourPairProblems(co, css.color), ...typeRoleProblems(ty, css, body), ...taxonomyProblems(gs, schema), ...aliasReads(files, steps).map(([f, n, v]) => `${f} ${v} ${n}: a kit stylesheet reads roles, never an alias or a scale step`), ...aliasReads(files, [...old]).filter(([, n]) => old.has(n)).map(([f, n, v]) => `${f} ${v} ${n}, an old name kept until the bump: read the role it names`)];
  };
  const schemaLines = tokenSchemaProblems(groups, schema, { decisions, open }), pairLines = colourPairProblems(colorGroup, typeCss.color), typeLines = typeRoleProblems(typeGroup, typeCss, body), aliasLines = aliasReads(compCss, steps);
  const taxLines = taxonomyProblems(groups, schema), oldNames = new Set((colorGroup.guidance ?? []).filter((x) => x.aliasOf).flatMap((x) => x.tokens)), oldLines = aliasReads(compCss, [...oldNames]).filter(([, n]) => oldNames.has(n));
  check(!schemaLines.length, 'tokens: every group declares its layers (every one its tokens need) and a system; guidance names its tokens once, in a layer the group declares, each on a token of the group; type and colour tokens all have guidance, semantic ones what and use, and so do the thirteen of GUIDED_BY_NAME; every geometry, motion and materials token is in an entry with what, use and scales; each avoid, decision and question exists', schemaLines.slice(0, 6).join('; '));
  check(!pairLines.length, 'tokens/color: the roles and the ring are the ones color.css declares, each of the kind its name says; every role\'s pairs are entries of contrast, and every contrast pair is listed by its fg and its ground, both roles (or the ring), each ground in its fg\'s on and each ground of its on in a pair', pairLines.slice(0, 6).join('; '));
  // D113 (L-193): every text strength measured at its step on every ground the contrast list pairs it with, both schemes; the misses the manifest accepts are named in the detail, and fixtures move a palette value.
  {
    const src = await colorSource(), real = strengthMeasure(colorGroup, src);
    const accepted = real.rows.filter((r) => r.accepted).map((r) => `${r.strength} on ${r.ground} (${r.scheme}) Lc ${r.lc.toFixed(1)}`);
    check(real.rows.length >= 70 && !real.problems.length, `tokens/color: each of the ${colorGroup.strengths?.length} text strengths meets its APCA target (Lc 0.0.98G, sRGB) in each of ${real.rows.length} cells (35 pairs, two schemes), or its ground redefines it, or the manifest accepts the miss (${accepted.length} accepted)`, real.problems.slice(0, 4).join('; ') || `accepted, left for the user: ${accepted.join('; ')}`);
    const moved = (fam, mode, step, oklch) => { const c = structuredClone(src); c[fam].steps[step][mode].srgb.oklch = oklch; return c; };
    const mutate = (fn) => { const g = structuredClone(colorGroup); fn(g); return g; };
    const inkMiss = moved('slate', 'light', '11', [0.75, 0.01, 260]);
    const tintBad = mutate((g) => { g.constants.find((c) => c.name === '--color-tint').default = 'var(--accent-6)'; g.strengthAccepted = []; });
    const scoped = mutate((g) => { g.constants.find((c) => c.name === '--color-tint').default = 'var(--accent-6)'; g.strengthAccepted = []; g.strengths = g.strengths.filter((x) => x.role === '--color-muted'); g.strengthScopes = ['--color-muted'].map((strength) => ({ ground: '--color-tint', strength, step: '--neutral-12' })); });
    const scopedLow = mutate((g) => { g.strengthAccepted = []; g.strengthScopes = [{ ground: '--color-tint', strength: '--color-ink', step: '--neutral-8' }]; });
    const stale = mutate((g) => { g.strengthAccepted = [...g.strengthAccepted, { strength: '--color-ink', ground: '--color-mid', scheme: 'light', reason: 'x' }]; });
    const none = mutate((g) => { g.strengthAccepted = []; });
    const bad = (r, text) => r.problems.some((p) => p.includes(text));
    check(bad(strengthMeasure(none, inkMiss), '--color-ink on --color-mid (light)') && !bad(strengthMeasure(colorGroup, src), '--color-ink on --color-mid'), 'tokens/color: a palette value moved so ink misses on the mid rung makes the strength line red (fixture), and the real palette does not', strengthMeasure(none, inkMiss).problems.slice(0, 2).join('; '));
    check(bad(strengthMeasure(tintBad, src), '--color-muted on --color-tint') && bad(strengthMeasure(tintBad, src), 'the ground does not redefine it'), 'tokens/color: a ground moved so a strength misses on it, with no scope, makes the line red and names the ground (fixture)');
    check(!strengthMeasure(scoped, src).problems.some((p) => p.includes('--color-tint')) && strengthMeasure(scoped, src).rows.some((r) => r.scoped && r.ok), 'tokens/color: the same ground with a scope that redefines each missed strength at a step that meets its target is green (fixture)', strengthMeasure(scoped, src).problems.filter((p) => p.includes('--color-tint')).slice(0, 2).join('; '));
    check(bad(strengthMeasure(scopedLow, src), 'though the ground\'s scope redefines it as --neutral-8'), 'tokens/color: a scope whose step does not meet the target is still red (fixture)');
    const disabledUp = mutate((g) => { g.constants.find((c) => c.name === '--color-disabled').default = 'var(--neutral-9)'; g.strengthAccepted = []; });
    check(bad(strengthMeasure(disabledUp, src), '--color-disabled on --color-mid (light)') && bad(strengthMeasure(disabledUp, src), "not below --color-faint's") && !bad(strengthMeasure(none, src), '--color-disabled'), 'tokens/color: disabled moved to neutral 9, above faint (neutral 8), makes the strength line red, and the real palette does not (fixture)', strengthMeasure(disabledUp, src).problems.slice(0, 2).join('; '));
    check(bad(strengthMeasure(stale, src), 'meets its target'), 'tokens/color: an accepted miss that no longer misses is red (fixture)');
  }
  check(!typeLines.length, 'tokens/type: the roles and modifiers are the classes of type-roles.css, both ways; sizes (and the token each class reads), lines, line heights, weights, tracking and faces equal type-roles.css, fonts.css, reset.css and the model; each face\'s stack, file, weights and users agree', typeLines.slice(0, 6).join('; '));
  const dirsSeen = ['kit/components/', 'kit/patterns/', 'kit/blocks/', 'kit/shells/'].filter((d) => !compCss.some(([f]) => f.startsWith(d)));
  check(!aliasLines.length && !dirsSeen.length, `kit stylesheets (${compCss.length}: components, patterns, blocks, shells): none reads or sets a colour alias or a scale step, even with a CSS escape in its name (they read roles); demo/ and site/ are pages and may read an alias`, [...aliasLines.map(([f, n, v]) => `${f} ${v} ${n}`), ...dirsSeen.map((d) => `no stylesheet found under ${d}`)].slice(0, 6).join('; '));
  check(!taxLines.length, `tokens: the taxonomy (D80, D81): every colour role, the ring and the fills name a family; the ${schema.SURFACE_RUNGS.length} rungs of the surface ladder are one role each, two neutral steps, over never darker than under in either scheme; an alias kept until a bump is exactly var() of the role it names; the fills are the page's rung and its neighbours; the levels manifest ties each container level to a rung and a line role`, taxLines.slice(0, 6).join('; '));
  check(!oldLines.length, `kit stylesheets: none reads ${oldNames.size ? [...oldNames].join(' or ') : 'a colour alias kept until a bump (none now)'}; each reads the role its alias names`, oldLines.slice(0, 6).map(([f, n, v]) => `${f} ${v} ${n}`).join('; '));
  // Retired names (D80, L-066): paper and bench went at the 0.34.0 bump (D71), each for the rung it named. No source under tokens, kit, site, demo, jig, scripts or prototypes names one,
  // in a stylesheet (a CSS escape decoded), a script, a test, a manifest or a page; generated files follow their sources, and this file holds the list and its fixtures.
  // A name built at run time (`--color-${n}`) is not seen. The labels stay in docs/vocabulary.json as hidden labels of the rungs.
  const RETIRED = [['--color-paper', '--color-mid'], ['--color-bench', '--color-over-1'], ['--color-quiet', '--color-muted']];
  const retiredReads = (files) => {
    const out = [];
    for (const [f, text] of files) {
      const plain = text.replace(/\\([0-9a-fA-F]{1,6})\s?|\\([^\n])/g, (_, hex, ch) => (hex ? String.fromCodePoint(Math.min(parseInt(hex, 16) || 0xfffd, 0x10ffff)) : ch)).toLowerCase();
      for (const [old, now] of RETIRED) if (new RegExp(`${old}(?![\\w-])`).test(plain)) out.push(`${f} names ${old}, retired (paper and bench at 0.34.0, quiet in D113): read ${now}`);
    }
    return out;
  };
  // The folders read, prototypes/ among them since L-068 (a prototype reading var(--color-bench) passed before). `fsys.list(dir)` lists a folder's files recursively, `fsys.read(path)` reads one.
  const RETIRED_DIRS = ['tokens', 'kit', 'site', 'demo', 'jig', 'scripts', 'prototypes'];
  const retiredSources = async (fsys) => {
    const out = [];
    for (const dir of RETIRED_DIRS) for (const f of await fsys.list(dir)) {
      const path = `${dir}/${f}`;
      if (!/\.(css|m?js|ts|html|json|md)$/.test(f) || /(^|\/)(node_modules|dist)\//.test(path) || GENERATED.includes(path) || path === 'scripts/check.mjs' || path.startsWith('tokens/color/source/')) continue;
      out.push([path, await fsys.read(path)]);
    }
    return out;
  };
  const srcFiles = await retiredSources({ list: (d) => readdir(at(d), { recursive: true }).catch(() => []), read: (p) => read(p) });
  const retiredLines = retiredReads(srcFiles);
  const unread = RETIRED_DIRS.filter((d) => !srcFiles.some(([f]) => f.startsWith(`${d}/`)));
  check(srcFiles.length > 100 && !retiredLines.length && !unread.length, `tokens: no source under ${RETIRED_DIRS.join(', ')} (${srcFiles.length} files) names ${RETIRED.map(([o, n]) => `${o} (now ${n})`).join(' or ')}, retired at the 0.34.0 bump (D80), quiet in D113`, [...retiredLines.slice(0, 8), ...unread.map((d) => `no file was read under ${d}/`)].join('; '));
  const retiredCases = [
    ['a stylesheet reading paper', [['kit/components/x/x.css', '@layer kit { x { background: var(--color-paper, whitesmoke); } }']], 'names --color-paper'],
    ['a stylesheet reading bench through an escape', [['kit/patterns/x/x.css', '@layer kit { x { background: var(--color-\\62 ench); } }']], 'names --color-bench'],
    ['a token file declaring paper', [['tokens/color/color.css', ':root { --color-paper: var(--color-mid); }']], 'names --color-paper'],
    ['a test probing bench in a string, upper case', [['kit/test/x.test.js', "probe.style.color = 'VAR(--COLOR-BENCH)';"]], 'names --color-bench'],
    ['a page naming paper in a comment', [['demo/x.html', '<!-- the ground is --color-paper -->']], 'names --color-paper'],
    ['a stylesheet reading quiet', [['kit/components/x/x.css', '@layer kit { x { color: var(--color-quiet, gray); } }']], 'names --color-quiet'],
    ['a longer name that only starts like it', [['site/x.css', 'a { color: var(--color-paperish); background: var(--color-bench-x); }']], null],
  ];
  const retiredMissed = retiredCases.filter(([, files, want]) => { const got = retiredReads(files); return want === null ? got.length : !got.some((p) => p.includes(want)); }).map(([what]) => what);
  // the folders, on a tree in memory: a prototype's page reading bench is gathered and named; a file under a folder the line does not read (docs/) is not
  const memTree = { 'prototypes/x/index.html': '<style>main { background: var(--color-bench); }</style>', 'docs/x.md': 'the old --color-paper' };
  const memSources = await retiredSources({ list: async (d) => Object.keys(memTree).filter((p) => p.startsWith(`${d}/`)).map((p) => p.slice(d.length + 1)), read: async (p) => memTree[p] });
  const memLines = retiredReads(memSources);
  if (!memLines.some((p) => p.startsWith('prototypes/x/index.html names --color-bench'))) retiredMissed.push('a prototype page reading bench (in memory) is not read');
  if (memLines.some((p) => p.startsWith('docs/'))) retiredMissed.push('a file under docs/ is read');
  check(!retiredMissed.length, `tokens: the retired-name line bites (${retiredCases.length + 2} fixtures, a prototype's page among them)`, retiredMissed.join(' | '));
  // Fixtures: each breaks one rule in memory; the line passes when each prints its problem. Each takes what it breaks by name and supplies the rest itself, so a valid edit of the tree
  // (an answered question, a removed `guidance`) cannot end the check with a TypeError: a thing not found is a stand-in, and the fixture reports that it printed nothing.
  const g = (id, gs) => gs.find((x) => x.id === id);
  const guideFor = (gs, grp, name) => g(grp, gs)?.guidance?.find((x) => x.tokens.includes(name)) ?? { tokens: [], pairs: [], on: [], avoid: [] };
  const roleFor = (gs, id) => g('type', gs).roles.find((r) => r.id === id) ?? { size: {}, sizes: {}, avoid: [{}] };
  const modFor = (gs, id) => g('type', gs).modifiers.find((r) => r.id === id) ?? { sets: {}, on: [], avoid: [{}] };
  const faceFor = (gs, id) => g('type', gs).faces.find((r) => r.id === id) ?? { usedBy: [], weights: [] };
  const firstOf = (gs, grp) => g(grp, gs).constants[0].name;
  const edit = (fn, css = typeCss) => { const gs = structuredClone(groups); fn(gs); return run(gs, css); };
  // No alias is kept now (paper and bench went at 0.34.0, L-066): the alias rules are proved on one a fixture adds, a constant and its guidance, as L-065 kept them.
  const oldAlias = (gs, name = '--color-old', of = '--color-mid') => { const co = g('color', gs); const c = { name, default: `var(${of})`, note: 'x' }; co.constants.push(c); co.guidance.push({ tokens: [name], layer: 'semantic', kind: 'role', family: 'ground', aliasOf: of, scales: 'none', what: 'x', use: 'y' }); return c; };
  const aliased = () => { const gs = structuredClone(groups); oldAlias(gs); return gs; };
  const dropLayer = (grp, id) => edit((gs) => { g(grp, gs).layers = g(grp, gs).layers.filter((l) => l.id !== id); });
  const cases = [
    ['a group without a system', edit((gs) => { delete g('motion', gs).system; }), 'tokens/motion: system is undefined'],
    ['a system not in the list', edit((gs) => { g('radius', gs).system = 'layout'; }), 'system is "layout"'],
    ['the shell group without its layers', edit((gs) => { delete g('shell', gs).layers; }), 'tokens/shell: declares no layers'],
    ['the small group with an empty layer list', edit((gs) => { g('small', gs).layers = []; }), 'tokens/small: declares no layers'],
    ['the tiers group without its layers', edit((gs) => { delete g('tiers', gs).layers; }), 'tokens/tiers: declares no layers'],
    ['the grid group without its layers', edit((gs) => { delete g('grid', gs).layers; }), 'tokens/grid: declares no layers'],
    ['control without its primitive layer', dropLayer('control', 'primitive'), 'tokens/control: declares no primitive layer'],
    ['colour without its implementation layer', dropLayer('color', 'implementation'), 'tokens/color: declares no implementation layer'],
    ['colour without its primitive layer (the scales)', dropLayer('color', 'primitive'), 'tokens/color: declares no primitive layer'],
    ['motion without its semantic layer', edit((gs) => { const m = g('motion', gs); m.guidance = [{ tokens: m.constants.map((c) => c.name), layer: 'semantic', what: 'x', use: 'y' }]; m.layers = m.layers.filter((l) => l.id !== 'semantic'); }), 'tokens/motion: declares no semantic layer'],
    ['type without its semantic layer', dropLayer('type', 'semantic'), 'tokens/type: declares no semantic layer'],
    ['a layer out of stack order', edit((gs) => { g('control', gs).layers.reverse(); }), 'out of stack order'],
    ['a token in a layer its group does not declare', edit((gs) => { g('motion', gs).guidance = [{ tokens: [firstOf(gs, 'motion')], layer: 'primitive', what: 'x', use: 'y' }]; }), 'is not a token layer the group declares'],
    ['guidance on a token the group lacks', edit((gs) => { guideFor(gs, 'type', '--text-body').tokens.push('--text-huge'); }), 'which is not a token of the group'],
    ['a token with guidance twice', edit((gs) => { guideFor(gs, 'type', '--text-body').tokens.push('--text-label'); }), '--text-label has guidance twice'],
    ['a colour token with no guidance', edit((gs) => { guideFor(gs, 'color', '--font-display').tokens = []; }), 'no guidance for --font-display'],
    ['a semantic type token without use', edit((gs) => { guideFor(gs, 'type', '--leading').use = ' '; }), 'needs what and use'],
    ['avoid names no token', edit((gs) => { guideFor(gs, 'color', '--color-ink').avoid = [{ when: 'x', instead: '--color-paperish' }]; }), 'which is no token of the color system'],
    ['avoid names a token of another system', edit((gs) => { guideFor(gs, 'color', '--color-ink').avoid = [{ when: 'x', instead: '--slot' }]; }), 'which is no token of the color system'],
    ['an on that is no token of the group', edit((gs) => { guideFor(gs, 'color', '--color-ink').on = ['--color-nowhere']; }), 'on names --color-nowhere, which is not a token of the group'],
    ['a question that is not open', edit((gs) => { guideFor(gs, 'color', '--color-mid').question = 'Q0'; }), 'question Q0 is not open'],
    ['a decision not in docs/decisions.md', edit((gs) => { guideFor(gs, 'color', '--color-mid').decision = 'D999'; }), 'decision D999 is not in docs/decisions.md'],
    ['a kind outside TOKEN_KINDS', edit((gs) => { guideFor(gs, 'color', '--color-mid').kind = 'speed'; }), 'kind "speed" is not one of'],
    ['a layer id outside the stack', edit((gs) => { g('motion', gs).layers[0].id = 'raw'; }), 'layer "raw" is not one of'],
    ['control without its guidance (the first dozen)', edit((gs) => { g('control', gs).guidance = []; }), '--control-height needs a guidance entry with what and use'],
    ['a motion token with no use', edit((gs) => { guideFor(gs, 'motion', '--motion-easing').use = ''; }), '--motion-easing needs a guidance entry'],
    ['a geometry token in no guidance entry (L-052)', edit((gs) => { const x = guideFor(gs, 'grid', '--grid-inset'); x.tokens = x.tokens.filter((t) => t !== '--grid-inset'); }), 'tokens/grid: no guidance entry for --grid-inset'],
    ['a geometry entry with no what (L-052)', edit((gs) => { delete guideFor(gs, 'shell', '--popup-cap').what; }), '--popup-cap: a geometry guidance entry needs what'],
    ['a motion entry with no scales (L-052)', edit((gs) => { delete guideFor(gs, 'motion', '--motion-busy-duration').scales; }), '--motion-busy-duration: a motion guidance entry needs scales'],
    ['a materials entry with no scales (L-067)', edit((gs) => { delete guideFor(gs, 'materials', '--paint-outline-line').scales; }), '--paint-outline-line: a color guidance entry needs scales'],
    ['a pair not in contrast', edit((gs) => { guideFor(gs, 'color', '--color-ink').pairs.push('--color-ink on --color-accent'); }), 'which is not an entry of contrast'],
    ['a contrast pair its fg does not list', edit((gs) => { const x = guideFor(gs, 'color', '--color-muted'); x.pairs = x.pairs.slice(1); }), 'the pairs of --color-muted do not list it'],
    ['a contrast fg that is not a role', edit((gs) => { g('color', gs).contrast.push({ fg: '--neutral-9', ground: '--color-mid', kind: 'text' }); }), 'its fg --neutral-9 is not a role or the ring'],
    ['a ground missing from on', edit((gs) => { guideFor(gs, 'color', '--color-edge').on = ['--color-mid']; }), 'which its on does not list'],
    ['an on ground with no pair', edit((gs) => { guideFor(gs, 'color', '--color-edge').on.push('--color-tint'); }), '--color-edge: its on lists --color-tint, and contrast has no pair'],
    ['a role with no pair', edit((gs) => { guideFor(gs, 'color', '--color-tint').pairs = []; }), '--color-tint: a role with no pair'],
    ['a pair that does not name its token', edit((gs) => { guideFor(gs, 'color', '--color-critical').pairs.push('--color-ink on --color-mid'); }), 'which does not name it'],
    ['a role given another kind', edit((gs) => { guideFor(gs, 'color', '--color-tint').kind = 'alias'; }), '--color-tint: color.css declares it as role (by its name), the manifest says kind alias'],
    ['an alias given the kind of a role', edit((gs) => { guideFor(gs, 'color', '--accent-9').kind = 'role'; }), '--accent-9: color.css declares it as alias'],
    ['a role color.css declares and the manifest lacks', edit(() => {}, { ...typeCss, color: typeCss.color + '\n:root { --color-ghost: red; }' }), '--color-ghost: color.css declares it and the manifest has no guidance'],
    ['a role the manifest has and color.css lacks', edit(() => {}, { ...typeCss, color: typeCss.color.replace(/--color-tint\s*:/, '--color-tinx:') }), '--color-tint: the manifest has it as a role; color.css does not declare it'],
    ['a role class missing from type-roles.css', run(groups, { ...typeCss, roles: typeCss.roles.replace(/\.t-title\b/g, '.t-titel') }), 'the manifest\'s t-title is not a class of type-roles.css'],
    ['a class in type-roles.css that no role names', run(groups, { ...typeCss, roles: typeCss.roles + '\n.t-caption { --_s: var(--text-label); }' }), 'has .t-caption, which is no role'],
    ['a size line that is not the derived entry\'s', edit((gs) => { roleFor(gs, 'heading').size.line = '2F - 6'; }), 'heading: its line is 2F - 6'],
    ['a size token that is not a derived entry', edit((gs) => { roleFor(gs, 'display').size.token = '--title-step'; }), 'is not a derived entry'],
    ['Title pointed at the body size, which is a derived entry', edit((gs) => { Object.assign(roleFor(gs, 'title').size, { token: '--text-body', line: 'F' }); }), 'title: its size token is --text-body, type-roles.css has .t-title read --text-title'],
    ['a line height the stylesheet does not make', edit((gs) => { roleFor(gs, 'body').lineHeight = 'size'; }), 'body: lineHeight "size", type-roles.css makes "size + leading"'],
    ['a role class that sets its own line height', run(groups, { ...typeCss, roles: typeCss.roles.replace('.t-body { --_s: var(--text-body); }', '.t-body { --_s: var(--text-body); line-height: 1; }') }), 'body: lineHeight "size + leading", type-roles.css makes null'],
    ['a weight the stylesheet does not set', run(groups, { ...typeCss, roles: typeCss.roles.replace('.t-title { --_s: var(--text-title); font-weight: 600; }', '.t-title { color: var(--color-strong, black); --_s: var(--text-title); font-weight: 700; }') }), 'title: weight'],
    ['fonts.css giving Display another weight', run(groups, { ...typeCss, fonts: typeCss.fonts.replace('font-weight: 800', 'font-weight: 900') }), 'display: weight'],
    ['fonts.css wiring Title to the display face', run(groups, { ...typeCss, fonts: typeCss.fonts.replace('.t-display, .t-heading', '.t-display, .t-title, .t-heading') }), 'title: face'],
    ['a size at 14px off the model', edit((gs) => { roleFor(gs, 'label').sizes.md = 13; }), 'label: md at 14px is 13'],
    ['a second tier-multiplied role', edit((gs) => { roleFor(gs, 'heading').tierMultiplied = true; }), 'only Display, is tierMultiplied'],
    ['five roles', edit((gs) => { g('type', gs).roles.pop(); }), '5 roles, the model has six'],
    ['a role whose avoid names no role', edit((gs) => { roleFor(gs, 'display').avoid = [{ when: 'x', instead: 'caption' }]; }), 'display: avoid names caption'],
    ['a modifier on no role', edit((gs) => { modFor(gs, 'kicker').on = ['caption']; }), 'kicker: on names caption'],
    ['the kicker\'s weight unlike its class', edit((gs) => { modFor(gs, 'kicker').sets.weight = '600'; }), 'kicker: sets.weight is 600'],
    ['a face whose stack is not its file\'s', edit((gs) => { faceFor(gs, 'ibm-plex-mono').family = 'Courier, monospace'; }), 'face ibm-plex-mono: family'],
    ['a face weight fonts.css does not import', edit((gs) => { faceFor(gs, 'inter-tight').weights = [600, 700]; }), 'face inter-tight: weights'],
    ['a face usedBy that disagrees with the roles', edit((gs) => { faceFor(gs, 'inter').usedBy.push('heading'); }), 'face inter: usedBy'],
    ['a face declared in a file that does not declare it', edit((gs) => { faceFor(gs, 'inter').declaredIn = 'tokens/fonts.css'; }), 'face inter: tokens/fonts.css does not declare --font-body'],
    ['a face with no token whose family its file lacks', edit((gs) => { faceFor(gs, 'system-ui').family = 'cursive, serif'; }), 'face system-ui: tokens/reset.css does not declare cursive, serif'],
    ['a face declared in a file the check does not read', edit((gs) => { faceFor(gs, 'inter').declaredIn = 'tokens/nowhere.css'; }), 'face inter: declaredIn tokens/nowhere.css is not a file the check reads'],
    ['a component reading an alias', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { color: var(--accent-11); } }']]), 'kit/components/x/x.css reads --accent-11'],
    ['a component reading a scale step, upper case and spaced', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { color: VAR( --Violet-9, red); } }']]), 'reads --violet-9'],
    ['a pattern reading an alias through a CSS escape', run(groups, typeCss, [['kit/patterns/x/x.css', '@layer kit { x { color: var(--\\61 ccent-9); } }']]), 'kit/patterns/x/x.css reads --accent-9'],
    ['a block reading a neutral through an escaped dash', run(groups, typeCss, [['kit/blocks/x/x.css', '@layer kit { x { color: var(--neutral\\-3); } }']]), 'kit/blocks/x/x.css reads --neutral-3'],
    ['a shell setting an alias', run(groups, typeCss, [['kit/shells/x/x.css', '@layer kit { x { --accent-9: red; } }']]), 'kit/shells/x/x.css sets --accent-9'],
    ['a stylesheet setting a scale step through an escape', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { --\\6e eutral-2: red; } }']]), 'sets --neutral-2'],
    ['a component reading a step of a status scale', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { color: var(--critical-11); } }']]), 'kit/components/x/x.css reads --critical-11'],
    ['a pattern reading an alpha step', run(groups, typeCss, [['kit/patterns/x/x.css', '@layer kit { x { background: var(--neutral-a3); } }']]), 'kit/patterns/x/x.css reads --neutral-a3'],
    ['a block reading a contrast colour', run(groups, typeCss, [['kit/blocks/x/x.css', '@layer kit { x { color: var(--accent-contrast); } }']]), 'kit/blocks/x/x.css reads --accent-contrast'],
    ['a scale step color.css declares and the manifest lacks', edit(() => {}, { ...typeCss, color: typeCss.color + '\n:root { --success-a13: red; }' }), '--success-a13: color.css declares it and the manifest has no guidance'],
    ['a scale step only in a comment', run(groups, typeCss, [['kit/components/x/x.css', '/* var(--neutral-3) */ @layer kit { x { color: var(--color-ink); } }']]), null],
    ['a role with no family (L-065)', edit((gs) => { delete guideFor(gs, 'color', '--color-muted').family; }), '--color-muted: a role needs a family'],
    ['a family outside the list', edit((gs) => { guideFor(gs, 'color', '--color-line').family = 'border'; }), '--color-line: a role needs a family, one of'],
    ['a family on a scale step', edit((gs) => { guideFor(gs, 'color', '--accent-9').family = 'accent'; }), 'only a role, the ring or a fill has a family'],
    ['the ring with no family', edit((gs) => { delete guideFor(gs, 'color', '--focus-ring').family; }), '--focus-ring: a ring needs a family'],
    ['a rung no role names', edit((gs) => { delete guideFor(gs, 'color', '--color-under-2').rung; }), 'rung under-2: 0 roles name it'],
    ['a rung on a role of another name', edit((gs) => { guideFor(gs, 'color', '--color-track').rung = 'under-2'; }), '--color-track: rung under-2 is a role of family ground named --color-<rung>'],
    ['over-2 darker than over-1 in dark', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-over-2').default = 'light-dark(var(--neutral-1), var(--neutral-1))'; }), '--color-over-2 (light 1, dark 1) is darker than over-1'],
    ['under-1 lighter than mid in light', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-under-1').default = 'light-dark(var(--neutral-1), var(--neutral-1))'; }), '--color-mid (light 2, dark 1) is darker than under-1'],
    ['a rung that is not two neutral steps', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-mid').default = 'light-dark(white, black)'; }), '--color-mid: a rung is light-dark'],
    ['an alias that is not var() of its role', edit((gs) => { oldAlias(gs).default = 'light-dark(var(--neutral-2), var(--neutral-1))'; }), '--color-old: an alias of --color-mid is exactly var(--color-mid)'],
    ['an alias of an alias', edit((gs) => { oldAlias(gs); oldAlias(gs, '--color-older', '--color-old'); }), 'aliasOf names --color-old, which is no role, or is an alias itself'],
    ['an alias with pairs of its own', edit((gs) => { oldAlias(gs); guideFor(gs, 'color', '--color-old').pairs = ['--color-ink on --color-mid']; }), 'an alias kept until a bump has no pairs'],
    ['a contrast pair on an alias', edit((gs) => { oldAlias(gs, '--color-old', '--color-over-1'); g('color', gs).contrast.push({ fg: '--color-ink', ground: '--color-old', kind: 'body' }); }), 'its ground --color-old is an old name of --color-over-1'],
    ['a fill that is not the page\'s neighbour', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--fill-up').default = 'var(--color-over-2)'; }), '--fill-up is var(--color-over-2) on the root'],
    ['a level missing from containers', edit((gs) => { g('levels', gs).containers = g('levels', gs).containers.filter((t) => t.level !== 'dialog'); }), 'containers names part, control, field, group, surface, region, page'],
    ['a level\'s edge that is no line role', edit((gs) => { g('levels', gs).containers.find((t) => t.level === 'dialog').edge = '--color-accent'; }), 'dialog\'s edge --color-accent is not a colour role of family line'],
    ['a level\'s rung off the ladder', edit((gs) => { g('levels', gs).containers.find((t) => t.level === 'surface').rung = 'over-3'; }), 'surface\'s rung over-3 is not a rung'],
    ['a kit stylesheet reading an alias kept until a bump', run(aliased(), typeCss, [['kit/components/x/x.css', '@layer kit { x { background: var(--color-old, whitesmoke); } }']]), 'kit/components/x/x.css reads --color-old, an old name'],
    ['a kit stylesheet reading that alias through an escape', run(aliased(), typeCss, [['kit/patterns/x/x.css', '@layer kit { x { background: var(--color-\\6f ld); } }']]), 'kit/patterns/x/x.css reads --color-old, an old name'],
  ];
  const baseline = run(groups); // a fixture that must stay quiet adds nothing to what the tree itself reports
  const missed = cases.filter(([, problems, want]) => want === null ? problems.some((p) => !baseline.includes(p)) : !problems.some((p) => p.includes(want))).map(([what, problems]) => `${what}: ${problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `tokens: the schema, colour-pair, type-role and alias-read rules each bite (${cases.length} fixtures)`, missed.join(' | '));
}

// ---- component properties: the rules a stylesheet with `properties` keeps (kit/CLAUDE.md, docs/model.md "Fallbacks without the tokens") ----
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const squash = (v) => v.replace(/\s+/g, ' ').trim();
/** Splits a selector list at its top-level commas. */
const selectorList = (sel) => { const parts = []; let d = 0, s = 0; for (let k = 0; k <= sel.length; k++) { const ch = sel[k]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if ((ch === ',' && !d) || k === sel.length) { parts.push(sel.slice(s, k).trim()); s = k + 1; } } return parts; };
/** A nested selector resolved against its parent, as the browser reads it: `&` is the parent (`:is(…)` for a list), and a selector without `&` is a descendant of it. */
const nestSelector = (parent, sel) => {
  if (parent === null) return sel;
  const p = selectorList(parent).length > 1 ? `:is(${parent})` : parent;
  return selectorList(sel).map((s) => (s.includes('&') ? s.replaceAll('&', p) : `${p} ${s}`)).join(', ');
};
/**
 * Every rule of a stylesheet, comments already stripped: its selector and declarations, at-rules entered (@layer, @media), not their preludes.
 * A rule nested in a style rule is a rule of its own, its selector resolved against its parent (CSS nesting), and an at-rule nested in one keeps the parent's selector.
 * `@property --x { … }` is a rule whose selector is `@property --x`: it registers the name, so the block rules read it as a declaration of it.
 */
function cssRules(css) {
  const out = [];
  /** One block's body: its declarations (when `collect`), and every nested block walked. `parent` is the style rule it is inside, null at the top. */
  const walk = (text, parent, collect) => {
    const decls = [];
    let depthP = 0, start = 0, k = 0;
    while (k <= text.length) {
      const ch = text[k];
      if (ch === '(') depthP++; else if (ch === ')') depthP--;
      if (ch === '{' && !depthP) {
        const prelude = squash(text.slice(start, k).replace(/^[\s;}]+/, ''));
        let depth = 1, j = k + 1;
        while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
        const body = text.slice(k + 1, j - 1);
        if (/^@property\b/i.test(prelude)) { const name = prelude.slice(9).trim(); out.push({ selector: `@property ${name}`, property: name, decls: walk(body, null, true) }); }
        else if (prelude.startsWith('@')) { const inner = walk(body, parent, parent !== null); if (inner.length) out.push({ selector: parent, decls: inner }); }
        else { const own = { selector: nestSelector(parent, prelude), decls: [] }; out.push(own); own.decls = walk(body, own.selector, true); }
        k = j; start = j; continue;
      }
      if ((ch === ';' && !depthP) || k === text.length) {
        const d = text.slice(start, k), colon = d.indexOf(':');
        if (collect && colon > 0) decls.push([d.slice(0, colon).trim(), squash(d.slice(colon + 1))]);
        start = k + 1;
      }
      k++;
    }
    return decls;
  };
  walk(css, null, false);
  return out;
}
/** The one reader of var(): every var() in a text, nested ones too, in any case, with white space or line breaks after `var(` and around the name (comments are stripped by the caller). Its name, its fallback (null when it has none) and its whole text. */
function varCalls(value) {
  const calls = [];
  for (const m of value.matchAll(/(?<![\w-])var\(/gi)) {
    let depth = 1, j = m.index + 4;
    while (j < value.length && depth) { if (value[j] === '(') depth++; else if (value[j] === ')') depth--; j++; }
    const inner = value.slice(m.index + 4, j - 1), comma = inner.indexOf(',');
    calls.push({ name: (comma < 0 ? inner : inner.slice(0, comma)).trim(), fallback: comma < 0 ? null : squash(inner.slice(comma + 1)), text: value.slice(m.index, j) });
  }
  return calls;
}
const constantDefault = new Map(groups.flatMap((g) => g.constants.map((c) => [c.name, c.default])));
// A token read is a var() of a name a token group declares, or of --font-mono (no group declares it: tokens/fonts.css does, so it needs a fallback and no more).
const isTokenRead = (name) => allTokens.has(name) || name === '--font-mono';
/** What is wrong with the fallback of one token read, or null: a colour's is its note in the colour manifest, the focus ring's its default with named colours, a constant's its manifest default. */
function fallbackProblem(v) {
  // a rim's stops (L-118) and a lifted part's face (L-110): read bare, so that with no material the rim's private name is unset and the surface has no such layer
  if (v.fallback === null && /^--relief-[a-z]+-((solid-)?(lit|shade|blend)|face(-dark)?)$/.test(v.name)) return null;
  if (v.fallback === null) return `${v.text} has no fallback`;
  if (v.name.startsWith('--color-')) return v.fallback !== fallbackOf[v.name] ? `${v.name} falls back to ${v.fallback}, the colour manifest's note says ${fallbackOf[v.name]}` : null;
  if (v.name === '--focus-ring') return v.fallback !== fallbackOf[v.name] ? `--focus-ring falls back to ${v.fallback}, the colour manifest's note says ${fallbackOf[v.name]}` : null;
  // a fill (L-110) falls back to its page's role, itself with its named colour: var(--color-over-1, white), so it draws with no token file too
  if (FILLS.includes(v.name)) { const role = /^var\((--color-[\w-]+)\)$/.exec(squash(constantDefault.get(v.name) ?? ''))?.[1]; const want = `var(${role}, ${fallbackOf[role]})`; return v.fallback === want ? null : `${v.name} falls back to ${v.fallback}, not ${want}`; }
  // a relief role (tokens/materials, L-062) is unset on the root (`initial`): a surface's fallback behind it is the surface's own value, not the token's
  if (constantDefault.has(v.name) && !v.name.startsWith('--font-') && constantDefault.get(v.name) !== 'initial' && v.fallback !== squash(constantDefault.get(v.name))) return `${v.name} falls back to ${v.fallback}, the manifest default is ${constantDefault.get(v.name)}`;
  return null;
}

// ---- the token block (kit/CLAUDE.md, Properties; docs/decisions.md D25): every stylesheet of a component with properties holds `/* tokens */` and keeps these rules ----
const channels = new Set(['--pn', '--rows', '--popup-x', '--popup-y', '--popup-width', '--popup-space', '--popup-content', '--radius-start', '--radius-end', '--row-radius', '--tw', '--th', '--at']);
/**
 * The surfaces of the kit and their container levels (D80, tokens/levels `containers`): each paints its level's rung through `bg`, draws its border through `edge` (null: it draws none, or
 * another stylesheet draws it), and declares the three fills on itself (`selector`, its rule as written). The one place a styling rule declares a token: `--fill`, `--fill-up`, `--fill-down`.
 */
const SURFACES = [
  ['kit/components/card/card.css', 'ui-card', 'surface', '--_card-bg', '--_card-border-color'],
  ['kit/components/card/card.css', 'ui-card[level="dialog"]', 'dialog', '--_card-dialog-bg', '--_card-dialog-border-color'],
  ['kit/components/popover/popover.css', 'ui-popover', 'dialog', '--_popover-bg', '--_popover-border-color'],
  ['kit/components/menu/menu.css', 'ui-menu', 'dialog', '--_menu-bg', '--_menu-border-color'],
  ['kit/components/select/select.css', 'ui-select > [data-part="list"]', 'dialog', '--_select-list-bg', '--_select-list-border-color'],
  ['kit/components/combobox/combobox.css', 'ui-combobox > [data-part="list"]', 'dialog', '--_combobox-list-bg', '--_combobox-list-border-color'],
  ['kit/components/date-picker/date-picker.css', 'ui-date-picker > [data-part="calendar"]', 'dialog', '--_date-picker-popup-bg', '--_date-picker-popup-border-color'],
  ['kit/components/tooltip/tooltip.css', 'ui-tooltip', 'dialog', '--_tooltip-bg', '--_tooltip-border-color'],
  ['kit/components/hover-card/hover-card.css', 'ui-hover-card', 'dialog', '--_hover-card-bg', '--_hover-card-border-color'],
  ['kit/patterns/dialog/dialog.css', 'dialog.dialog', 'dialog', '--_pattern-dialog-bg', '--_pattern-dialog-border-color'],
  ['kit/patterns/drawer/drawer.css', 'dialog.drawer', 'dialog', '--_pattern-drawer-bg', '--_pattern-drawer-border-color'],
  ['kit/patterns/toast/toast.css', 'section.toasts > [data-part="toast"]', 'dialog', '--_pattern-toast-bg', '--_pattern-toast-border-color'],
  ['kit/patterns/preview/preview.css', 'div.preview', 'dialog', '--_pattern-preview-bg', '--_pattern-preview-border-color'],
  ['kit/patterns/alert/alert.css', 'div.alert', 'surface', '--_pattern-alert-bg', '--_pattern-alert-border-color'],
  ['kit/patterns/empty/empty.css', 'div.empty', 'surface', '--_pattern-empty-bg', '--_pattern-empty-border-color'],
  ['kit/patterns/item/item.css', 'div.item', 'surface', '--_pattern-item-bg', '--_pattern-item-border-color'],
  ['kit/blocks/nav-menu/nav-menu.css', 'block-nav-menu ui-disclosure > [data-part="panel"]', 'dialog', '--_block-nav-menu-panel-bg', '--_block-nav-menu-panel-border-color'],
  ['kit/blocks/trigger/trigger.css', 'block-trigger > [data-part="panel"]', 'dialog', '--_block-trigger-panel-bg', '--_block-trigger-panel-border-color'],
  ['kit/blocks/index/index.css', 'block-index > [data-part="stage"]', 'region', '--_block-index-stage-bg', null],
  ['kit/shells/app/app.css', 'shell-app', 'page', '--_shell-app-bg', null],
  ['kit/shells/app/components/sidebar/sidebar.css', 'shell-app-sidebar', 'region', '--_shell-app-sidebar-bg', '--_shell-app-sidebar-border-color'],
].map(([file, selector, level, bg, edge]) => ({ file, selector, level, bg, edge }));
const FILLS = ['--fill', '--fill-up', '--fill-down'];
const SURFACE_SELECTORS = new Set(SURFACES.map((x) => x.selector));
const lookProps = new Set(['color', 'background', 'background-color', 'border-color', 'outline', 'outline-offset', 'opacity', 'font-weight', 'font-size', 'font-family', 'line-height', 'letter-spacing', 'text-transform', 'border-radius']);
/** An em length in a value: any sign, case or exponent (`-1em`, `1EM`, `5e-1em`, `.5em`), not a name that holds the letters (`--gap-1em`) and not rem. */
const emIn = (value) => /(?<![\w.-])[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?em(?![\w-])/i.test(value);
/** The channels a styling rule may declare, by stylesheet: join.css sets the two radii its members read, the slider's own rule its three. */
const CHANNEL_HOMES = 'only the token block declares one; a styling rule may declare a channel only where it is set: --radius-start and --radius-end in join.css, --tw, --th and --at on ui-slider itself, --row-radius on the tag of a list (menu, listbox, select, combobox), and before the script, under :not(:defined) alone, --rows in textarea.css and --pn in splitter.css';
/** The channel a component's script writes, which its stylesheet reads from an attribute while the script is late: only where every selector of the rule holds :not(:defined …) on the tag. */
const CHANNEL_BEFORE = { textarea: '--rows', splitter: '--pn' };
const channelBefore = (c, selector, name) => CHANNEL_BEFORE[c.id] === name && selector.split(/,(?![^(]*\))/).every((s) => s.trim().startsWith(c.tag) && /^[^\s>+~]*:not\(:defined[,)][^\s>+~]*$/.test(s.trim()));
/**
 * The problems of one component whose own stylesheet holds the marker. `own` and `base` are `{ file, raw }` (raw: comments kept); `all` is every component stylesheet in the same shape; `ids` every component id.
 * Rule letters are the plan's (docs/loops/token-blocks/plan.md, S2): first (a), one per line (b), public names (c), private names (d), what rules read (e) and declare (f), defaults (g), look literals (h), base files (i), manifest (j).
 */
function blockProblems({ c, ids, own, base, all, tokenNames = allTokens }) {
  const problems = [];
  const isTok = (n) => tokenNames.has(n) || n === '--font-mono';
  const priv = `--_${c.id}-`;
  const longer = ids.filter((o) => o.startsWith(c.id + '-')).map((o) => `--_${o}-`);
  const isMine = (n) => n.startsWith(priv) && !longer.some((p) => n.startsWith(p));
  const { file, raw } = own[0];
  const head = /^(?:\s*\/\*(?:(?!\*\/)[\s\S])*\*\/)*\s*@layer\s+kit\s*\{\s*\/\* tokens \*\/\s*([^{}]*?)\s*\{/.exec(raw);
  if (!head || squash(head[1]) !== c.tag) return [`${file}: the token block is not first: only comments and white space come before \`@layer kit {\`, then exactly \`/* tokens */\` and one rule whose selector is ${c.tag}`];
  const body = raw.slice(head.index + head[0].length, raw.indexOf('}', head.index + head[0].length));
  if (body.includes('/*')) problems.push(`${file}: a comment inside the token block: the block holds only tokens, put the note above @layer`);
  const pub = [], privNames = new Set(), nested = [];
  for (const line of stripComments(body).split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m = /^(--_[\w-]+):\s*(.*);$/.exec(line);
    if (!m) { problems.push(`${file}: \`${line}\` is not one \`${priv}<role>: var(--${c.id}-<role>, <default>);\` line (a block line holds one token, whole, on one line)`); continue; }
    const [, name, value] = m, role = name.slice(priv.length);
    const calls = varCalls(value), outer = calls[0];
    if (!isMine(name)) { problems.push(`${file}: ${name} is not a private name of ${c.id}: it starts \`${priv}\` and no longer id's`); continue; }
    if (!outer || outer.text !== value || outer.fallback === null || outer.name !== `--${c.id}-${role}`) { problems.push(`${file}: ${name} must be exactly var(--${c.id}-${role}, <default>), nothing before, after or beside it`); continue; }
    if (isTok(outer.name)) problems.push(`${file}: ${outer.name} is a token's name: a public name may not be one`);
    if (privNames.has(name)) problems.push(`${file}: ${name} is declared twice`);
    privNames.add(name);
    pub.push({ name: outer.name, fallback: outer.fallback });
    for (const v of calls.slice(1)) nested.push({ ...v, line: name });
  }
  for (const v of nested) {
    if (isTok(v.name)) { const bad = fallbackProblem(v); if (bad) problems.push(`${file}: ${v.line}: ${bad}`); }
    else if (isMine(v.name)) { if (!privNames.has(v.name)) problems.push(`${file}: ${v.line} reads ${v.name}, which the block does not declare`); }
    else if (!channels.has(v.name)) problems.push(`${file}: ${v.line}: ${v.text} names no token, no private name of the block and no channel`);
  }
  const ok = (name) => privNames.has(name) || channels.has(name);
  const join = /(^|\/)join\.css$/.test(file);
  const rules = cssRules(stripComments(raw)).slice(1);
  const publics = new Set([...pub.map((p) => p.name), ...(c.properties ?? []).map((p) => p.name)]);
  // An @property rule registers its name (with an initial value): the block rules read it as a declaration of that name, in a rule of its own.
  const ruleDecls = (r) => (r.property ? [[r.property, r.decls.map(([k, v]) => `${k}: ${v}`).join('; ')]] : r.decls);
  for (const r of rules) for (const [name, value] of ruleDecls(r)) {
    const at = `${file}: \`${r.selector} { ${name}: ${value} }\``;
    if (FILLS.includes(name) && !r.property) {
      // A surface sets its fills for what sits in it (D80); the surface tie line holds their values to its level's rungs.
      if (!SURFACE_SELECTORS.has(squash(r.selector))) problems.push(`${at} declares ${name}: a fill is declared only on a surface's own rule, one of SURFACES in scripts/check.mjs`);
      continue;
    }
    if (name.startsWith('--')) {
      const channel = (join && ['--radius-start', '--radius-end'].includes(name)) || (c.id === 'slider' && r.selector === c.tag && ['--tw', '--th', '--at'].includes(name)) || (['menu', 'listbox', 'select', 'combobox'].includes(c.id) && r.selector === c.tag && name === '--row-radius') || channelBefore(c, r.selector, name);
      if (publics.has(name)) problems.push(`${at} declares the public name ${name}: the kit never declares one, only the block reads it`);
      else if (name.startsWith(priv)) problems.push(`${at} declares ${name} outside the block`);
      else if (!channel || r.property) problems.push(`${at} declares a custom property: ${CHANNEL_HOMES}`);
      if (r.property) continue;
    }
    for (const v of varCalls(value)) if (!ok(v.name)) problems.push(`${at} reads ${isTok(v.name) ? 'the token ' : publics.has(v.name) ? 'the public name ' : ''}${v.name}${v.name.startsWith('--_') ? ', which the block does not declare' : ''}: a rule reads only the block's private names and the channels`);
    if (lookProps.has(name.toLowerCase()) && !/^(inherit|currentcolor|none|0)$/i.test(value) && !varCalls(value).some((v) => ok(v.name))) problems.push(`${at} is a look literal: give it a token in the block`);
    if (emIn(value)) problems.push(`${at} holds an em outside a block line: a length reads a token, with its fallback`);
  }
  for (const f of base) for (const r of cssRules(stripComments(f.raw))) for (const [name, value] of ruleDecls(r)) {
    if (name.startsWith('--')) problems.push(`${f.file}: a base file declares ${name}: its components' blocks do`);
    if (varCalls(value).length) problems.push(`${f.file}: a base file reads var() in \`${name}: ${value}\`: its components' blocks do`);
    if (emIn(value)) problems.push(`${f.file}: \`${name}: ${value}\` holds an em outside a block line`);
  }
  for (const f of all) {
    if (f.file === file || base.some((b) => b.file === f.file)) continue;
    for (const r of cssRules(stripComments(f.raw))) for (const [name] of ruleDecls(r)) {
      if (publics.has(name)) problems.push(`${f.file} declares the public name ${name} of ${c.tag}: the kit never declares one`);
      else if (isMine(name)) problems.push(`${f.file} declares ${name}, a private name of ${c.tag}: only its block does`);
    }
  }
  const names = pub.map((p) => p.name), listed = (c.properties ?? []).map((p) => p.name);
  if (!same(names, listed)) problems.push(`properties: ${diff(names, listed)} (first: the block; second: the manifest)`);
  else if (names.join() !== listed.join()) problems.push(`properties are in a different order from the block: ${names.join(', ')} (the block's order is the manifest's)`);
  for (const p of c.properties ?? []) { const line = pub.find((q) => q.name === p.name); if (line && line.fallback !== squash(p.default)) problems.push(`${p.name} falls back to ${line.fallback} in the block, the manifest default is ${p.default} (npm run fix:manifests rewrites the manifest to the block)`); }
  return [...new Set(problems)];
}

const line1 = (e) => String(e?.message ?? e).split('\n')[0];
// ---- the layers above components (kit/patterns, kit/blocks, kit/shells; docs/loops/layers/plan.md, L1): each rule reads through a file source, so the disk and a fixture go through the same code ----
/** The repo on disk: `read` a file (null if none), `dirs` and `files` of a folder ('' is the root); a symbolic link is neither, so node_modules is never entered. */
const diskFs = {
  read: (p) => readFile(at(p), 'utf8').catch(() => null),
  dirs: async (p) => (await readdir(at(p || '.'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => d.name).sort(),
  files: async (p) => (await readdir(at(p || '.'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isFile()).map((d) => d.name).sort(),
};
/** A fixture: the same three over a map of path to text. */
const memoryFs = (map) => {
  const under = (p) => Object.keys(map).filter((k) => !p || k.startsWith(p + '/')).map((k) => (p ? k.slice(p.length + 1) : k).split('/'));
  return { read: async (p) => map[p] ?? null, dirs: async (p) => [...new Set(under(p).filter((s) => s.length > 1).map((s) => s[0]))].sort(), files: async (p) => under(p).filter((s) => s.length === 1).map((s) => s[0]).sort() };
};
const pkgExports = JSON.parse(await read('package.json')).exports ?? {};
/** Where a specifier written in `importer` lands, from the root: ./ and ../ from its folder, /x from the root, @affine-ui/kit/… through package.json `exports`; null for a package, a URL or node:, false when it is no path. */
function landsAt(importer, spec) {
  const norm = (s, base) => { try { return decodeURIComponent(new URL(s, base).pathname).slice(1); } catch { return false; } };
  if (spec.startsWith('./') || spec.startsWith('../')) return norm(spec, `file:///${importer}`);
  if (spec.startsWith('/') && !spec.startsWith('//')) return norm(spec, 'file:///');
  for (const [key, target] of Object.entries(pkgExports)) {
    const k = key.replace(/^\.\//, ''), t = String(target).replace(/^\.\//, '');
    if (k.endsWith('*') ? spec.startsWith(`@affine-ui/kit/${k.slice(0, -1)}`) : spec === `@affine-ui/kit/${k}`) return norm('/' + (k.endsWith('*') ? t.slice(0, -1) + spec.slice(`@affine-ui/kit/${k.slice(0, -1)}`.length) : t), 'file:///');
  }
  return null;
}
const esb = await esbuild();
/** esbuild over a file source: every import resolved by `landsAt` and loaded from `fs`; what is not ours stays external. */
const fsPlugin = (fs) => ({ name: 'fs', setup(b) {
  b.onResolve({ filter: /.*/ }, (a) => {
    const path = a.kind === 'entry-point' ? a.path : landsAt(a.importer, a.path);
    return typeof path === 'string' ? { path, namespace: 'fs' } : { path: a.path, external: true };
  });
  b.onLoad({ filter: /.*/, namespace: 'fs' }, async (a) => {
    const contents = await fs.read(a.path);
    return contents === null ? { errors: [{ text: `${a.path} does not exist` }] } : { contents, loader: a.path.endsWith('.ts') ? 'ts' : 'js' };
  });
} });
/** One entry bundled from a file source: the files that put code in the output, and what the entry exports. esbuild parses, so a comment or a string imports nothing. */
async function bundled(fs, entry) {
  if (!esb) throw new Error('esbuild is not installed: run `npm install`');
  const r = await esb.build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', metafile: true, logLevel: 'silent', outdir: 'out', absWorkingDir: root, plugins: [fsPlugin(fs)] })
    .catch((e) => { throw new Error((e.errors ?? []).map((x) => `${x.location ? `${x.location.file}:${x.location.line}: ` : ''}${x.text}`).join('; ') || line1(e)); });
  const outs = Object.values(r.metafile.outputs);
  return { inputs: new Set(outs.flatMap((o) => Object.entries(o.inputs).filter(([, v]) => v.bytesInOutput > 0).map(([k]) => k.replace(/^fs:/, '')))), exports: outs.flatMap((o) => o.exports) };
}
let emptyDir = null;
/** The specifiers a script imports, statically or by a literal import(), read by esbuild. Only the script's own: a template import() makes esbuild read the files it matches, and their imports reach the plugin too. */
async function specifiersOf(code, file) {
  if (!esb) throw new Error('esbuild is not installed: run `npm install`');
  const seen = [];
  if (!emptyDir) { emptyDir = await realpath(await mkdtemp(join(tmpdir(), 'affine-specs-'))); process.on('exit', () => rmSync(emptyDir, { recursive: true, force: true })); } // a template import() is matched against the files of resolveDir: an empty one matches none
  await esb.build({ stdin: { contents: code, sourcefile: file, loader: 'js', resolveDir: emptyDir }, bundle: true, write: false, logLevel: 'silent', format: 'esm', plugins: [{ name: 'specs', setup(b) { b.onResolve({ filter: /.*/ }, (a) => { if (a.importer === join(emptyDir, file)) seen.push(a.path); return { path: a.path, external: true }; }); } }] })
    .catch((e) => { throw new Error(`${file}: ${(e.errors ?? [])[0]?.text ?? line1(e)}`); });
  return seen;
}
/**
 * The text of every string literal and every static piece of a template literal in a script, read from esbuild's output (comments gone, quotes settled, and with minifySyntax adjacent literals
 * joined: "<ui-" + "button>" is one string). A small tokenizer walks it: strings, templates with their ${} holes (walked as code), regular expressions (after an operator or a keyword), code.
 */
async function stringsOf(code) {
  if (!esb) throw new Error('esbuild is not installed: run `npm install`');
  const out = (await esb.transform(code, { minifyWhitespace: true, minifySyntax: true, legalComments: 'none', format: 'esm', loader: 'js' })).code;
  const strings = [];
  let i = 0, prev = '';
  const regexAfter = (p) => p === '' || /[(,=:[!&|?{};+\-*%<>~^]$/.test(p) || /(?:^|[^\w$])(?:return|typeof|case|do|else|in|of|new|delete|void|throw|instanceof|yield|await)$/.test(p);
  const quoted = (q) => { let t = ''; i++; while (i < out.length && out[i] !== q) { if (out[i] === '\\') { t += out[i + 1]; i += 2; } else t += out[i++]; } i++; return t; };
  const template = () => {
    let t = ''; i++;
    while (i < out.length && out[i] !== '`') {
      if (out[i] === '\\') { t += out[i + 1]; i += 2; }
      else if (out[i] === '$' && out[i + 1] === '{') { strings.push(t); t = ''; i += 2; code_(1); }
      else t += out[i++];
    }
    i++; strings.push(t);
  };
  function code_(depth) {
    while (i < out.length) {
      const ch = out[i];
      if (ch === '"' || ch === "'") { strings.push(quoted(ch)); prev = 'x'; }
      else if (ch === '`') { template(); prev = 'x'; }
      else if (ch === '/' && regexAfter(prev)) { i++; let cls = false; while (i < out.length && (cls || out[i] !== '/')) { if (out[i] === '\\') i++; else if (out[i] === '[') cls = true; else if (out[i] === ']') cls = false; i++; } i++; while (/[a-z]/i.test(out[i] ?? '')) i++; prev = 'x'; }
      else if (ch === '{') { depth && depth++; prev += ch; i++; }
      else if (ch === '}') { if (depth && --depth === 0) { i++; return; } prev += ch; i++; }
      else { if (!/\s/.test(ch)) prev = (prev + ch).slice(-12); i++; }
    }
  }
  code_(0);
  return strings;
}
/** The script as esbuild prints it (comments gone, quotes settled, adjacent literals joined): what a call is looked for in. */
const minifiedOf = async (code) => { if (!esb) throw new Error('esbuild is not installed: run `npm install`'); return (await esb.transform(code, { minifyWhitespace: true, minifySyntax: true, legalComments: 'none', format: 'esm', loader: 'js' })).code; };
/** The ui-, block- and shell- tags a script writes as markup: an opening `<tag` inside one of its strings, or the literal tag handed to h(, createElement( or createElementNS( (its second argument; J2, D128). A selector string ('#x ui-button') writes nothing. */
const tagsWritten = async (code) => {
  const TAG = '(?:ui|block|shell)-[a-z][a-z0-9-]*', Q = '(["\'`])', min = await minifiedOf(code);
  const calls = [/(?<![\w$.])h\(\s*/, /\bcreateElement\(\s*/, /\bcreateElementNS\(\s*[^,()]*,\s*/].flatMap((head) => [...min.matchAll(new RegExp(`${head.source}${Q}(${TAG})\\1`, 'gi'))].map((m) => m[2]));
  return [...new Set([...(await stringsOf(code)).flatMap((t) => [...t.matchAll(/<((?:ui|block|shell)-[a-z][a-z0-9-]*)/gi)].map((m) => m[1])), ...calls].map((t) => t.toLowerCase()))].sort();
};
/** The script elements of a page, its comments removed first: any case, any spacing around `=`, any quotes. */
function scriptsOf(html) {
  const out = [];
  for (const m of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    const attrs = Object.fromEntries([...m[1].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? '']));
    const type = (attrs.type ?? '').trim().toLowerCase();
    // The browser runs a script whose type is empty or a JavaScript MIME type as a classic script; any other type (application/json, importmap, text/template) is data.
    const classic = type === '' || /^(?:text|application)\/(?:x-)?(?:java|ecma)script$|^text\/(?:jscript|livescript)$|^text\/javascript1\.[0-5]$/.test(type);
    out.push({ src: attrs.src ?? null, module: type === 'module', classic, body: m[2] });
  }
  return out;
}
/** The stylesheet links of a page, comments removed, each href from the root. */
const linksOf = (page, html) => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<link\b([^>]*)>/gi)].map((m) => Object.fromEntries([...m[1].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? ''])))
  .filter((a) => a.rel?.toLowerCase().split(/\s+/).includes('stylesheet') && a.href).map((a) => landsAt(page, a.href.startsWith('/') || /^\w+:/.test(a.href) ? a.href : './' + a.href.replace(/^\.\//, ''))).filter((p) => typeof p === 'string');
/** Every entry file inside the budget: every CLAUDE.md at any depth (not under node_modules, .git, dist or .claude/worktrees, where other checkouts live), each agent, each skill's
 *  SKILL.md and the other .md files beside it (the build-loop's briefs.md), and docs/loops/README.md, which every lane reads. */
async function entryFiles(fs) {
  const out = [];
  const skip = (p) => /(^|\/)(node_modules|\.git|dist)$/.test(p) || p === '.claude/worktrees';
  const walk = async (dir) => {
    if ((await fs.files(dir)).includes('CLAUDE.md')) out.push(dir ? `${dir}/CLAUDE.md` : 'CLAUDE.md');
    for (const d of await fs.dirs(dir)) { const p = dir ? `${dir}/${d}` : d; if (!skip(p)) await walk(p); }
  };
  await walk('');
  out.push(...(await fs.files('.claude/agents')).map((f) => `.claude/agents/${f}`));
  for (const s of await fs.dirs('.claude/skills')) { const here = await fs.files(`.claude/skills/${s}`); if (here.includes('SKILL.md')) out.push(...['SKILL.md', ...here.filter((f) => f.endsWith('.md') && f !== 'SKILL.md')].map((f) => `.claude/skills/${s}/${f}`)); }
  if ((await fs.files('docs/loops')).includes('README.md')) out.push('docs/loops/README.md');
  return out;
}
/** Each entry file against the budget: `{ file, ok, what, detail }`. */
async function budgetLines(fs, maxLines, maxWords) {
  const out = [];
  for (const file of await entryFiles(fs)) {
    const text = await fs.read(file);
    if (text === null) continue;
    const lines = text.split('\n').filter((l) => l.trim());
    const long = lines.filter((l) => l.trim().split(/\s+/).length > maxWords);
    out.push({ file, ok: lines.length <= maxLines && !long.length, what: `${file}: ${lines.length} of ${maxLines} lines`,
      detail: lines.length > maxLines ? `${lines.length - maxLines} over: delete or merge a line before adding one (CLAUDE.md, Learning)` : `${long.length} line(s) over ${maxWords} words, starting "${long[0]?.trim().slice(0, 50)}"` });
  }
  return out;
}

/** Every negative margin in the files given ({ file, text }): a margin declaration whose value has a negative number, a product or quotient by one,
 *  or reads, as a whole component or through a chain of var() fallbacks, a custom property declared with one. CSS from stylesheets, <style> blocks and
 *  style attributes (also inside a script's strings); comments stripped. A subtraction (`calc(a - b)`) is not read: no text can say it is negative. */
function negativeMarginProblems(files) {
  const css = [];
  for (const { file, text } of files) {
    if (file.endsWith('.css')) css.push({ file, text: stripComments(text) });
    if (/\.(html|m?js)$/.test(file)) {
      for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) css.push({ file, text: stripComments(m[1]) });
      for (const m of text.matchAll(/\bstyle\s*=\s*\\?(["'])([\s\S]*?)\\?\1/gi)) css.push({ file, text: `x{${m[2]}}` });
    }
  }
  const decls = [];
  for (const { file, text } of css) for (const m of text.matchAll(/(?<![\w-])(--[\w-]+|margin(?:-[a-z]+)*)\s*:\s*([^;{}]*)/gi)) decls.push({ file, name: m[1].startsWith('--') ? m[1] : m[1].toLowerCase(), value: m[2].trim().replace(/\s*!important$/i, '') });
  const negative = (v) => /(^|[\s(,])-(\d|\.\d)/.test(v) || /[*/]\s*-\s*(\d|\.\d|var\(|calc\()/i.test(v) || /(^|[\s(,*/])-(var|calc)\(/i.test(v);
  const byName = new Map();
  for (const d of decls) if (d.name.startsWith('--')) { if (!byName.has(d.name)) byName.set(d.name, []); byName.get(d.name).push(d); }
  /** Whether a value is negative itself or through the aliases it is: `var(--a, fallback)` as a whole is --a's declarations or the fallback. */
  const reaches = (value, seen = new Set()) => {
    if (negative(value)) return value;
    const alias = /^var\(\s*(--[\w-]+)\s*(?:,\s*([\s\S]*))?\)$/i.exec(value.trim());
    if (!alias) return null;
    const [, name, fallback] = alias;
    if (!seen.has(name)) { seen.add(name); for (const d of byName.get(name) ?? []) { const r = reaches(d.value, seen); if (r) return `${name}: ${r}`; } }
    return fallback ? reaches(fallback, seen) : null;
  };
  /** A value's top-level components (a shorthand's lengths). */
  const parts = (v) => { const out = []; let d = 0, s = ''; for (const ch of v) { if (ch === '(') d++; else if (ch === ')') d--; if (/\s/.test(ch) && !d) { if (s) out.push(s); s = ''; } else s += ch; } if (s) out.push(s); return out; };
  const problems = [];
  for (const d of decls) {
    if (d.name.startsWith('--')) continue;
    for (const p of parts(d.value)) { const r = reaches(p); if (r) { problems.push(`${d.file}: \`${d.name}: ${d.value}\` is negative${r === p ? '' : ` (${r})`}`); break; } }
  }
  return problems;
}

/** What is wrong with a layer stylesheet's shape: a rule outside `@layer kit`, a selector that does not start at `start`, a px above 2 (any case). Comments are stripped first. */
function sheetShapeProblems(file, raw, start) {
  const text = stripComments(raw), problems = [];
  let depth = 0, prelude = '';
  for (const ch of text) {
    if (depth) { if (ch === '{') depth++; else if (ch === '}') depth--; continue; }
    if (ch === '{') { if (!/^@layer\s+kit$/i.test(prelude.trim())) problems.push(`${file}: \`${squash(prelude) || '{'}\` is outside @layer kit: every rule sits inside \`@layer kit { … }\``); prelude = ''; depth = 1; }
    else if (ch === ';') { if (prelude.trim()) problems.push(`${file}: \`${squash(prelude)};\` is outside @layer kit`); prelude = ''; }
    else prelude += ch;
  }
  if (prelude.trim()) problems.push(`${file}: \`${squash(prelude).slice(0, 40)}\` is outside @layer kit`);
  const startsHere = (sel) => sel.startsWith(start) && !/^[\w-]/.test(sel.slice(start.length));
  for (const r of cssRules(text)) {
    if (/^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/i.test(r.selector)) continue; // a keyframe
    const parts = []; let d = 0, s = 0;
    for (let k = 0; k <= r.selector.length; k++) { const ch = r.selector[k]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if ((ch === ',' && !d) || k === r.selector.length) { parts.push(r.selector.slice(s, k).trim()); s = k + 1; } }
    for (const sel of parts) if (!startsHere(sel)) problems.push(`${file}: the selector \`${sel}\` does not start at ${start}`);
  }
  for (const m of text.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/gi)) if (Number(m[1]) > 2) problems.push(`${file}: a ${m[0]} literal: lengths come from tokens`);
  return problems;
}
/** The token rules every layer stylesheet keeps, as a component's do: tokens and colours read equal the manifest's; properties listed, then a token block on `start` with the stem's names (blockProblems), else no token read. */
async function sheetTokenProblems(fs, { m, stem, start, own, base, ids, all }) {
  const problems = [];
  const raw = await fs.read(own);
  if (raw === null) return [`${own} does not exist`];
  const baseRaws = [];
  for (const f of base) baseRaws.push({ file: f, raw: (await fs.read(f)) ?? '' });
  const text = [...baseRaws.map((b) => stripComments(b.raw)), stripComments(raw)].join('\n');
  const used = [...new Set(varCalls(text).map((v) => v.name).filter((n) => n.startsWith('--')))];
  const geometry = used.filter((n) => allTokens.has(n) && !n.startsWith('--color-') && !n.startsWith('--font-') && n !== '--focus-ring');
  const colors = used.filter((n) => n.startsWith('--color-'));
  if (!Array.isArray(m.tokens) || !same(geometry, m.tokens)) problems.push(`tokens: ${diff(geometry, m.tokens ?? [])} (first: the stylesheet; second: the manifest)`);
  if (!Array.isArray(m.colors) || !same(colors, m.colors)) problems.push(`colors: ${diff(colors, m.colors ?? [])} (first: the stylesheet; second: the manifest)`);
  if (!Array.isArray(m.properties)) problems.push('the manifest has no `properties` field: list its own properties, an empty list if its stylesheet reads no token');
  else if (!m.properties.length) { const reads = [...new Set(varCalls(stripComments(raw)).map((v) => v.name).filter(isTokenRead))]; if (reads.length) problems.push(`${own} reads tokens (${reads.join(', ')}) and the manifest lists no properties: list them, named --${stem}-<role>`); }
  else if (!raw.includes('/* tokens */')) problems.push(`${own} has no \`/* tokens */\` block: a manifest that lists properties opens its stylesheet with one, on ${start}, names --${stem}-<role> and --_${stem}-<role>`);
  else problems.push(...blockProblems({ c: { id: stem, tag: start, properties: m.properties }, ids, own: [{ file: own, raw }], base: baseRaws, all }));
  return problems;
}
/** The exact define file of a block, a shell or a private component (a block's and a shell's also import what it uses and its private components, in the manifest's order). */
function defineText(e) {
  const m = e.m;
  if (e.layer === 'private') return `// @ts-check\n/** Registers <${m.tag}>. */\nimport { define } from '../../../../core/element.js';\nimport { ${m.class} } from './${m.file}';\ndefine('${m.tag}', ${m.class});\n`;
  const uses = (m.uses?.components ?? []).map((id) => `import '../../components/${id}/${id}.define.js';\n`).join('');
  const own = (m.private ?? []).map((id) => `import './components/${id}/${id}.define.js';\n`).join('');
  return `// @ts-check\n/** Registers <${m.tag}>. */\nimport { define } from '../../core/element.js';\n${uses}${own}import { ${m.class} } from './${m.file}';\ndefine('${m.tag}', ${m.class});\n`;
}
/**
 * Every layer of a world: `data` holds the registries as read ({ components, patterns, blocks, shells, private }), `fs` the files. Returns the lines to print, `{ ok, what, detail }`.
 * The rules: every registry lists every folder; tags, define files, classes and stylesheets of blocks, shells and private components; patterns and their scripts; `uses` against the bundle; no page imports a private folder.
 */
async function layerLines(fs, data) {
  const lines = [], line = (ok, what, problems) => lines.push({ ok, what, detail: problems.join('; ') });
  const items = elementsFrom(data).filter((e) => e.layer !== 'components');
  const patternList = patternItemsFrom(data.patterns);
  const componentIds = data.components.map((c) => c.id);
  // the registries
  {
    const problems = [];
    // A folder in a layer without its manifest is no item the rules see (no tag, no stylesheet, no define file read), so it fails on its own.
    const folders = async (dir) => { const out = []; for (const d of await fs.dirs(dir)) if ((await fs.files(`${dir}/${d}`)).includes(`${d}.manifest.ts`)) out.push(d); else problems.push(`${dir}/${d} has no ${d}.manifest.ts: every folder under kit/patterns, kit/blocks, kit/shells and their components/ is an item, and no rule reads one without its manifest; add the manifest and list it in ${dir}/registry.ts, or move the folder out of the kit`); return out; };
    const noDefault = (path) => `${path} has no default export: a list exported only by name reads as empty; end it with \`export default <list>;\``;
    for (const [layer, list] of [['patterns', data.patterns], ['blocks', data.blocks], ['shells', data.shells]]) {
      const have = await folders(`kit/${layer}`);
      if ((data.noDefault ?? []).includes(`kit/${layer}/registry.ts`)) problems.push(noDefault(`kit/${layer}/registry.ts`));
      else if (!same(list.map((m) => m.id), have)) problems.push(`kit/${layer}/registry.ts and its folders differ: ${diff(list.map((m) => m.id), have)} (first: the registry; second: the folders)`);
    }
    for (const layer of ['blocks', 'shells']) for (const owner of await fs.dirs(`kit/${layer}`)) {
      const dir = `kit/${layer}/${owner}/components`;
      const have = await folders(dir), p = data.private.find((x) => x.layer === layer && x.owner === owner), m = data[layer].find((b) => b.id === owner);
      if (!have.length && !p) continue;
      if (!p || p.list === null) { problems.push(`${dir} has no registry.ts: list its components there`); continue; }
      if (p.noDefault) { problems.push(noDefault(`${dir}/registry.ts`)); continue; }
      if (!same(p.list.map((c) => c.id), have)) problems.push(`${dir}/registry.ts and its folders differ: ${diff(p.list.map((c) => c.id), have)} (first: the registry; second: the folders)`);
      if (m && !same(m.private ?? [], p.list.map((c) => c.id))) problems.push(`kit/${layer}/${owner}: the manifest's private and ${dir}/registry.ts differ: ${diff(m.private ?? [], p.list.map((c) => c.id))}`);
    }
    line(!problems.length, 'kit/patterns, kit/blocks and kit/shells: each registry, and each private components/registry.ts, lists every folder', problems);
  }
  const stems = [...items.map((e) => e.tag), ...patternList.map((r) => r.key)];
  const all = [];
  for (const x of [...elementsFrom(data).filter((e) => e.layer === 'components'), ...items, ...patternList]) all.push({ file: x.css.at(-1), raw: (await fs.read(x.css.at(-1))) ?? '' });
  // blocks, shells and their private components
  for (const e of items) {
    const m = e.m, problems = [];
    const want = e.layer === 'private' ? `${e.owner.split('/')[0].slice(0, -1)}-${e.owner.split('/')[1]}-${m.id}` : `${e.layer.slice(0, -1)}-${m.id}`;
    if (m.tag !== want) problems.push(`tag is ${m.tag}, expected ${want}: ${e.layer === 'private' ? 'a private component is <block|shell>-<owner>-<id>' : `a ${e.layer.slice(0, -1)} is ${e.layer.slice(0, -1)}-<id>`}`);
    const source = ((await fs.read(e.file)) ?? '') + (m.base === 'UIToggleElement' ? (await fs.read('kit/components/toggle/toggle.js')) ?? '' : m.base === 'UITextElement' ? (await fs.read('kit/components/text-field/text-field.js')) ?? '' : '');
    if ((await fs.read(e.file)) === null) problems.push(`${e.file} does not exist`);
    if (/(?<![\w.])define\(|customElements\.define/.test(source)) problems.push(`${m.file} or its base registers a tag: that belongs in ${m.id}.define.js`);
    if ((await fs.read(e.define)) !== defineText(e)) problems.push(`${e.define} is missing or is not exactly: ${JSON.stringify(defineText(e))}`);
    if (/attachShadow|shadowRoot|adoptedStyleSheets|<slot[\s>]/i.test(source)) problems.push('uses a shadow root or a slot: every layer is light DOM');
    if (e.layer !== 'blocks') {
      if (varCalls(stripComments(source)).some((v) => v.name.startsWith('--'))) problems.push(`${m.file} reads a token in script: the look belongs in ${m.css} (a block may: it reads and prints token values)`);
      for (const x of source.matchAll(/(?<![\w.-])(\d*\.?\d+)px\b/gi)) if (Number(x[1]) > 2) problems.push(`a ${x[0]} literal in ${m.file}: lengths come from tokens`);
    }
    if (e.layer !== 'private') {
      if (!Array.isArray(m.regions) || m.regions.some((r) => typeof r.part !== 'string' || typeof r.required !== 'boolean' || typeof r.what !== 'string')) problems.push('regions must be a list of { part, required, what }');
      if (!Array.isArray(m.uses?.components) || !Array.isArray(m.uses?.patterns)) problems.push('uses must be { components: [], patterns: [] }');
      if (!Array.isArray(m.private)) problems.push('private must be a list of ids');
      for (const id of m.uses?.components ?? []) if (!componentIds.includes(id)) problems.push(`uses names the component ${id}, which kit/components/registry.ts does not hold`);
      for (const id of m.uses?.patterns ?? []) if (!patternList.some((r) => r.id === id)) problems.push(`uses names the pattern ${id}, which kit/patterns/registry.ts does not hold`);
    }
    problems.push(...sheetShapeProblems(e.css.at(-1), (await fs.read(e.css.at(-1))) ?? '', m.tag));
    problems.push(...await sheetTokenProblems(fs, { m, stem: m.tag, start: m.tag, own: e.css.at(-1), base: e.css.slice(0, -1), ids: stems, all: all.filter((f) => f.file !== e.css.at(-1)) }));
    line(!problems.length, `${e.dir}: the manifest matches ${m.file}, ${m.id}.define.js and ${m.css}`, problems);
    if (e.layer === 'private') continue;
    // uses, against what the define file bundles: each component's define file, each private one, each pattern's script
    const usesBad = [];
    try {
      const { inputs } = await bundled(fs, e.define);
      const got = componentIds.filter((id) => inputs.has(`kit/components/${id}/${id}.define.js`));
      if (!same(got, m.uses?.components ?? [])) usesBad.push(`uses.components: ${diff(got, m.uses?.components ?? [])} (first: what ${e.define} bundles; second: the manifest)`);
      const privGot = items.filter((p) => p.owner === `${e.layer}/${m.id}` && inputs.has(p.define)).map((p) => p.id);
      if (!same(privGot, m.private ?? [])) usesBad.push(`private: ${diff(privGot, m.private ?? [])} (first: what ${e.define} bundles; second: the manifest)`);
      for (const r of patternList.filter((r) => r.script)) {
        const named = (m.uses?.patterns ?? []).includes(r.id), there = inputs.has(r.script);
        if (named !== there) usesBad.push(named ? `uses names the pattern ${r.id} and ${e.define} does not bundle its script ${r.script}` : `${e.define} bundles ${r.script}, the script of the pattern ${r.id}, and uses does not name it`);
      }
    } catch (error) { usesBad.push(`${e.define} does not bundle: ${line1(error)}`); }
    line(!usesBad.length, `${e.dir}: uses and private equal what ${m.id}.define.js bundles`, usesBad);
    // the tags its class writes as markup: each is in uses, or one of its private components, or itself. A tag built from a variable is seen only by the browser line on a page that runs it.
    {
      const bad = [];
      const allowed = new Set([m.tag, ...(m.uses?.components ?? []).map((id) => data.components.find((c) => c.id === id)?.tag).filter(Boolean), ...items.filter((p) => p.owner === `${e.layer}/${m.id}`).map((p) => p.tag)]);
      try { for (const [fileName, path] of [[m.file, e.file], ...(typeof m.view === 'string' ? [[m.view, `${e.dir}/${m.view}`]] : [])]) for (const t of await tagsWritten((await fs.read(path)) ?? '')) if (!allowed.has(t)) bad.push(`${fileName} writes <${t}>, which is not in uses.components${(m.private ?? []).length ? ' or private' : ''}: add its id to uses and its define file to ${m.id}.define.js`); }
      catch (error) { bad.push(`could not read ${e.file}: ${line1(error)}`); }
      line(!bad.length, `${e.dir}: every ui- tag ${m.file} and its view write as markup is in uses (a tag joined from a variable is seen only in the browser)`, bad);
    }
  }
  // patterns
  for (const r of patternList) {
    const m = r.m, problems = [];
    if (typeof m.selector !== 'string' || !(m.selector === m.element || m.selector.startsWith(m.element + '.') || m.selector.startsWith(m.element + '['))) problems.push(`selector ${m.selector} does not start at its element ${m.element}`);
    if ((m.children ?? []).some((c) => c.by !== 'author')) problems.push('a pattern makes nothing: every child is by "author"');
    if (m.script) {
      try { const { exports } = await bundled(fs, m.script); for (const x of m.exports ?? []) if (!exports.includes(x.name)) problems.push(`${m.script} does not export ${x.name}, which the manifest declares`); }
      catch (error) { problems.push(`${m.script} does not bundle: ${line1(error)}`); }
    } else if ((m.exports ?? []).length) problems.push('exports are declared and script is null');
    problems.push(...sheetShapeProblems(r.css[0], (await fs.read(r.css[0])) ?? '', m.selector));
    problems.push(...await sheetTokenProblems(fs, { m, stem: r.key, start: m.selector, own: r.css[0], base: [], ids: stems, all: all.filter((f) => f.file !== r.css[0]) }));
    line(!problems.length, `${r.dir}: the manifest matches ${m.css}${m.script ? ` and ${m.script}` : ''}`, problems);
  }
  // pages may not import a private components/ folder: every .js and .mjs under demo, jig and kit/test, and each page's scripts (src, and the body of a module script)
  {
    const problems = [];
    const pageFiles = [];
    const walk = async (dir) => { for (const f of await fs.files(dir)) if (/\.(html|m?js)$/.test(f)) pageFiles.push(`${dir}/${f}`); for (const d of await fs.dirs(dir)) if (d !== 'dist' && d !== 'node_modules') await walk(`${dir}/${d}`); };
    for (const dir of ['demo', 'jig', 'kit/test', 'site']) await walk(dir);
    const privateAt = (p) => /^kit\/(blocks|shells)\/[^/]+\/components\//.test(p ?? '');
    for (const f of pageFiles) {
      const text = (await fs.read(f)) ?? '';
      try {
        const specs = [];
        // An src is a URL: a bare name is relative to the page, as ./ is. An import specifier is not (a bare name is a package).
        const url = (src) => (src.startsWith('/') || src.startsWith('.') || /^\w+:/.test(src) ? src : './' + src);
        if (f.endsWith('.html')) for (const s of scriptsOf(text)) { if (s.src) specs.push([s.src, url(s.src)]); if ((s.module || s.classic) && !s.src) for (const x of await specifiersOf(s.body, f)) specs.push([x, x]); }
        else for (const x of await specifiersOf(text, f)) specs.push([x, x]);
        for (const [shown, spec] of specs) { const to = landsAt(f, spec); if (privateAt(to)) problems.push(`${f} imports ${shown}, a private component of kit/${to.split('/').slice(1, 3).join('/')}: import its owner's define file`); }
      } catch (error) { problems.push(`could not read ${f}: ${line1(error)}`); }
    }
    line(!problems.length, 'no page imports a block\'s or shell\'s private components (every script and module script under demo, jig, kit/test and site)', problems);
  }
  return lines;
}

/**
 * The page-links rule: each page links the CSS of every element and pattern it uses, once, each base's file before its own; a block or a shell also needs the CSS of what it uses and of its private components, before its own.
 * `pages` is [[page, sources]]: sources null means every component (kit/test/index.html); else the texts searched for tags and pattern selectors.
 */
async function linkProblems(fs, pages, data) {
  const els = elementsFrom(data), patternList = patternItemsFrom(data.patterns), problems = [];
  const patternUsed = (r, text) => {
    const [, el = '', classes = ''] = /^([a-z][\w-]*)?((?:\.[\w-]+)*)/i.exec(r.m.selector) ?? [];
    const cls = classes.split('.').filter(Boolean);
    return [...text.matchAll(new RegExp(`<${el || '[a-z][\\w-]*'}\\b([^>]*)>`, 'gi'))].some((m) => cls.every((c) => new RegExp(`\\bclass\\s*=\\s*["']?[^"'>]*(?<![\\w-])${c}(?![\\w-])`, 'i').test(m[1])));
  };
  for (const [page, sources] of pages) {
    const html = (await fs.read(page)) ?? '';
    const sheets = linksOf(page, html);
    const linked = sheets.filter((p) => /^kit\/(components|patterns|blocks|shells)\//.test(p));
    const base = ['geometry', 'color', 'motion'].map((k) => `tokens/tokens.${k}.css`).concat('tokens/reset.css');
    if (base.some((f) => sheets.includes(f))) {
      const pos = base.map((f) => sheets.indexOf(f));
      for (const f of base) if (!sheets.includes(f)) problems.push(`${page} links a token file and not ${f}`);
      if (!pos.includes(-1) && pos.some((n, i) => i && n < pos[i - 1])) problems.push(`${page} does not link geometry, color, motion, reset in that order`);
      const firstOther = sheets.findIndex((p) => linked.includes(p));
      if (firstOther !== -1 && pos.some((n) => n > firstOther)) problems.push(`${page} links a component before the token files`);
    }
    const text = sources ? (await Promise.all(sources.map((s) => fs.read(s)))).map((t) => t ?? '').join('\n') : null;
    const usedEls = els.filter((e) => (text === null ? e.layer === 'components' : new RegExp(`(?<![\\w-])${e.tag}(?![\\w-])`).test(text)));
    const usedPatterns = text === null ? [] : patternList.filter((r) => patternUsed(r, text));
    const need = (files, own, what) => {
      for (const f of files) if (!linked.includes(f)) problems.push(`${page} uses ${what} and does not link ${f}`);
      for (const f of files) if (f !== own && linked.includes(f) && linked.includes(own) && linked.indexOf(f) > linked.indexOf(own)) problems.push(`${page} links ${f} after ${own}`);
    };
    for (const e of usedEls) {
      const files = [...e.css];
      if (e.layer === 'blocks' || e.layer === 'shells') {
        const deps = [...(e.m.uses?.components ?? []).flatMap((id) => els.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(e.m.uses?.patterns ?? []).flatMap((id) => patternList.find((r) => r.id === id)?.css ?? []), ...els.filter((p) => p.owner === `${e.layer}/${e.id}`).flatMap((p) => p.css)];
        files.unshift(...deps);
      }
      need([...new Set(files)], e.css.at(-1), e.tag);
    }
    for (const r of usedPatterns) need(r.css, r.css[0], `the pattern ${r.m.selector}`);
    for (const f of new Set(linked)) if (linked.indexOf(f) !== linked.lastIndexOf(f)) problems.push(`${page} links ${f} twice`);
  }
  return [...new Set(problems)];
}
/** The pages the links rule reads: kit/test/index.html (every component), kit/test/parse.html, and every demo/*.html with the local scripts it loads. */
async function linkPages(fs) {
  const pages = [['kit/test/index.html', null], ['kit/test/parse.html', ['kit/test/parse.html']]];
  for (const f of (await fs.files('demo')).filter((f) => f.endsWith('.html'))) {
    const page = `demo/${f}`, html = (await fs.read(page)) ?? '';
    const local = scriptsOf(html).filter((s) => s.src).map((s) => landsAt(page, s.src.startsWith('/') || /^\w+:/.test(s.src) ? s.src : './' + s.src.replace(/^\.\//, ''))).filter((p) => typeof p === 'string' && p.startsWith('demo/'));
    pages.push([page, [page, ...local]]);
  }
  return pages;
}

// Role pairing (D62, scripts/token-schema.mjs rolePairProblems): no contrast is measured, since a page may swap the colours under the roles; every kit stylesheet draws a role
// only on a ground the colour manifest's `contrast` list pairs it with, where one declaration block sets both. Fixtures edit the real stylesheets and the real list.
{
  const items = await readItems();
  const color = groups.find((x) => x.id === 'color');
  const real = rolePairProblems(items, color, cssRules);
  check(real.judged > 0 && !real.problems.length, `kit stylesheets: in the ${real.judged} declaration blocks (of ${real.items} components, patterns, blocks and shells) that set both a ground and a text or mark colour from a role, each colour on that ground is a pair of the colour manifest's contrast list`, real.judged ? real.problems.slice(0, 6).join('; ') : 'no block was judged: the parser or the role list reads nothing');
  const button = items.find((x) => x.name === 'ui-button');
  const withButton = (fn) => items.map((x) => (x === button ? { ...x, css: x.css.map(fn) } : x));
  const onAccent = 'var(--button-primary-fg, var(--color-on-accent, black))';
  const primary = 'ui-button[variant="primary"] {';
  const cases = [
    ['the primary button\'s label in ink, through its private name', rolePairProblems(withButton((t) => t.replace(onAccent, 'var(--button-primary-fg, var(--color-ink, black))')), color, cssRules), '--color-ink (color) on --color-accent'],
    ['the same in upper case and spaced', rolePairProblems(withButton((t) => t.replace(onAccent, 'VAR( --button-primary-fg , Var(  --color-ink , black ) )')), color, cssRules), '--color-ink (color) on --color-accent'],
    ['the same through a CSS escape', rolePairProblems(withButton((t) => t.replace(onAccent, 'var(--button-primary-fg, var(--\\63 olor-ink, black))')), color, cssRules), '--color-ink (color) on --color-accent'],
    ['a block that sets muted text on the accent directly, its property in capitals', rolePairProblems(withButton((t) => t.replace(primary, `ui-button[data-x] { BACKGROUND: var(--color-accent, skyblue); COLOR: var(--color-muted, dimgray); }\n  ${primary}`)), color, cssRules), 'ui-button { ui-button[data-x] }: --color-muted (color) on --color-accent'],
    ['a state that redeclares a private ground', rolePairProblems(withButton((t) => t.replace(primary, `ui-button[data-y] { --_button-bg: var(--color-accent, skyblue); }\n  ${primary}`)), color, cssRules), 'ui-button { ui-button }: --color-ink (color) on --color-accent'],
    ['a pair the list drops', rolePairProblems(items, { ...color, contrast: color.contrast.filter((x) => !(x.fg === '--color-on-accent' && x.ground === '--color-accent')) }, cssRules), '--color-on-accent (color) on --color-accent'],
    ['a warning badge on the track, which the list does not pair', rolePairProblems(items.map((x) => (x.name === 'span.badge' || x.name === 'badge' ? { ...x, css: x.css.map((t) => t.replace('var(--pattern-badge-warning-bg, var(--color-over-1, white))', 'var(--pattern-badge-warning-bg, var(--color-track, gainsboro))')) } : x)), color, cssRules), '--color-warning (color) on --color-track'],
    ['the information pairs dropped from the list', rolePairProblems(items, { ...color, contrast: color.contrast.filter((x) => x.fg !== '--color-information') }, cssRules), '--color-information (color) on --color-over-1'],
    ['the wrong colour only in a comment', rolePairProblems(withButton((t) => t.replace(primary, `${primary} /* color: var(--color-ink); */`)), color, cssRules), null],
    ['no stylesheet', rolePairProblems([], color, cssRules), 'judged none'],
  ];
  const missed = cases.filter(([, r, want]) => (want === 'judged none' ? r.judged !== 0 : want === null ? r.problems.length !== real.problems.length : !r.problems.some((p) => p.includes(want)))).map(([what, r]) => `${what}: ${r.problems.slice(0, 2).join('; ') || `nothing (${r.judged} judged)`}`);
  check(!missed.length, `kit stylesheets: the role-pairing rule bites (${cases.length} fixtures)`, missed.join(' | '));
}

// The surface ladder's ties (D80): each surface of the kit (SURFACES) paints the rung its container level names in the levels manifest, draws its border in the level's edge role,
// and declares --fill, --fill-up and --fill-down on its own rule as its rung and the rungs one up and one down. Each layer manifest's level is a container level. Fixtures edit the real stylesheets.
{
  const schema = await import(at('tokens/manifest.ts'));
  const levels = groups.find((x) => x.id === 'levels');
  const texts = new Map();
  for (const sf of SURFACES) if (!texts.has(sf.file)) texts.set(sf.file, await read(sf.file).catch(() => null));
  /** The role a private name's block line falls back to: `--_x: var(--x, var(--color-y, …))` gives --color-y, read through a relief role (L-062), whose fallback is the surface's own. */
  const roleOf = (text, priv) => new RegExp(`${priv}\\s*:\\s*var\\(\\s*--[\\w-]+\\s*,\\s*(?:var\\(\\s*--relief-[\\w-]+\\s*,\\s*)?var\\(\\s*(--[\\w-]+)`).exec(text)?.[1] ?? null;
  const tieProblems = (textOf) => {
    const out = [];
    for (const sf of SURFACES) {
      const raw = textOf(sf.file);
      if (raw === null || raw === undefined) { out.push(`${sf.file} does not exist`); continue; }
      const text = stripComments(raw);
      const tie = (levels.containers ?? []).find((t) => t.level === sf.level), fills = fillsFor(sf.level, levels, schema.SURFACE_RUNGS);
      if (!tie || !fills) { out.push(`${sf.selector}: level ${sf.level} names no rung in tokens/levels containers`); continue; }
      const rule = cssRules(text).filter((r) => r.selector && squash(r.selector) === sf.selector);
      const decls = new Map(rule.flatMap((r) => r.decls));
      if (!rule.length) { out.push(`${sf.file}: no rule \`${sf.selector}\`: the surface's own rule paints it and sets its fills`); continue; }
      const ground = decls.get('background') ?? decls.get('background-color');
      if (ground !== `var(${sf.bg})` && ground !== `var(${sf.bg.replace(/-bg$/, '-rim')},) var(${sf.bg})`) out.push(`${sf.selector}: its ground is ${ground ?? 'unset'}, not var(${sf.bg}), alone or under its rim`);
      const rung = roleOf(text, sf.bg);
      if (rung !== `--color-${tie.rung}`) out.push(`${sf.selector}: ${sf.bg} defaults to ${rung ?? 'no role'}; the ${sf.level} level paints --color-${tie.rung}`);
      if (sf.edge) {
        const drawn = [...decls].some(([k, v]) => /^border/.test(k) && v.includes(`var(${sf.edge})`));
        if (!drawn) out.push(`${sf.selector}: no border reads var(${sf.edge})`);
        const edge = roleOf(text, sf.edge);
        if (edge !== tie.edge) out.push(`${sf.selector}: ${sf.edge} defaults to ${edge ?? 'no role'}; the ${sf.level} level's edge is ${tie.edge}`);
      }
      for (const [n, want] of [['--fill', fills.fill], ['--fill-up', fills.up], ['--fill-down', fills.down]]) if (decls.get(n) !== `var(${want})`) out.push(`${sf.selector}: ${n} is ${decls.get(n) ?? 'unset'}, the ${sf.level} level's is var(${want})`);
    }
    return out;
  };
  const real = tieProblems((f) => texts.get(f));
  check(!real.length, `kit: each of the ${SURFACES.length} surfaces (${[...new Set(SURFACES.map((x) => x.level))].join(', ')} levels) paints its level's rung, draws its level's edge and sets its fills on itself, as tokens/levels containers says (D80)`, real.slice(0, 6).join('; '));
  const swap = (file, from, to) => (f) => (f === file ? (texts.get(f) ?? '').replace(from, to) : texts.get(f));
  const cases = [
    ['a card on the page\'s rung', swap('kit/components/card/card.css', '--_card-bg: var(--card-bg, var(--relief-lifted-ground, var(--color-over-1, white)))', '--_card-bg: var(--card-bg, var(--relief-lifted-ground, var(--color-mid, whitesmoke)))'), 'ui-card: --_card-bg defaults to --color-mid; the surface level paints --color-over-1'],
    ['a popover on the page\'s rung (as before L-065)', swap('kit/components/popover/popover.css', 'var(--color-over-2, white)', 'var(--color-mid, whitesmoke)'), 'ui-popover: --_popover-bg defaults to --color-mid; the dialog level paints --color-over-2'],
    ['a dialog bordered by a line', swap('kit/patterns/dialog/dialog.css', 'var(--pattern-dialog-border-color, var(--relief-floating-edge, var(--color-edge, lightgray)))', 'var(--pattern-dialog-border-color, var(--relief-floating-edge, var(--color-line, gainsboro)))'), 'dialog.dialog: --_pattern-dialog-border-color defaults to --color-line; the dialog level\'s edge is --color-edge'],
    ['a menu without its fills', swap('kit/components/menu/menu.css', /--fill-up:[^;]+;/, ''), 'ui-menu: --fill-up is unset'],
    ['a card whose fill-down is the page\'s', swap('kit/components/card/card.css', '--fill-down: var(--color-mid);', '--fill-down: var(--color-under-1);'), 'ui-card: --fill-down is var(--color-under-1), the surface level\'s is var(--color-mid)'],
    ['the sidebar painting a literal', swap('kit/shells/app/components/sidebar/sidebar.css', 'background: var(--_shell-app-sidebar-rim,) var(--_shell-app-sidebar-bg)', 'background: white'), 'shell-app-sidebar: its ground is white'],
    ['a surface whose rule is gone', swap('kit/patterns/item/item.css', /div\.item \{/g, 'div.items {'), 'no rule `div.item`'],
  ];
  const missed = cases.filter(([, textOf, want]) => !tieProblems(textOf).some((x) => x.includes(want))).map(([what, textOf]) => `${what}: ${tieProblems(textOf).slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `kit: the surface tie rule bites (${cases.length} fixtures)`, missed.join(' | '));
  // Each layer manifest's level is one of the container levels (tokens/manifest.ts CONTAINER_LEVELS): blocks, shells and their private components.
  const levelOf = [];
  for (const [layer, reg] of [['blocks', 'kit/blocks/registry.ts'], ['shells', 'kit/shells/registry.ts']]) {
    const list = (await import(at(reg))).default ?? [];
    for (const e of list) {
      const id = e.id ?? e;
      const m = (await import(at(`kit/${layer}/${id}/${id}.manifest.ts`))).default;
      levelOf.push([m.tag, m.level]);
      for (const pid of m.private ?? []) levelOf.push([`${m.tag}-${pid}`, (await import(at(`kit/${layer}/${id}/components/${pid}/${pid}.manifest.ts`))).default.level]);
    }
  }
  const badLevel = (rows) => rows.filter(([, l]) => !schema.CONTAINER_LEVELS.includes(l)).map(([t, l]) => `${t}: level ${l} is not one of ${schema.CONTAINER_LEVELS.join(', ')}`);
  const lv = badLevel(levelOf), lvFix = badLevel([['block-x', 'raised']]);
  check(levelOf.length > 0 && !lv.length && lvFix.length === 1, `kit: each of the ${levelOf.length} block, shell and private manifests names a container level (CONTAINER_LEVELS; a fixture level "raised" is refused)`, [...lv, ...(lvFix.length ? [] : ['the fixture level "raised" passed'])].slice(0, 6).join('; '));
}

// Relief roles (L-062): each surface that draws a ground, an edge or a cast reads the relief roles of its relief through its own properties: its ground and edge fall back to
// `--relief-<relief>-ground` and `-edge` before its own value, and it has a shadow (and, lifted or floating, a backdrop filter) of its own whose default is the relief's, drawn on the rule that
// paints its ground. No kit stylesheet or script names a material. Fixtures edit the real stylesheets.
const RELIEF_SURFACES = [
  ['kit/components/button/button.css', 'lifted', '--_button-bg', '--_button-border-color'],
  ['kit/components/card/card.css', 'lifted', '--_card-bg', '--_card-border-color'],
  ['kit/patterns/alert/alert.css', 'lifted', '--_pattern-alert-bg', '--_pattern-alert-border-color'],
  ['kit/patterns/empty/empty.css', 'lifted', '--_pattern-empty-bg', '--_pattern-empty-border-color'],
  ['kit/patterns/item/item.css', 'lifted', '--_pattern-item-bg', '--_pattern-item-border-color'],
  ['kit/shells/app/components/sidebar/sidebar.css', 'lifted', '--_shell-app-sidebar-bg', '--_shell-app-sidebar-border-color'],
  ['kit/blocks/index/index.css', 'lifted', '--_block-index-stage-bg', null],
  ['kit/components/input/input.css', 'flush', '--_input-bg', '--_input-border-color'],
  ['kit/components/number/number.css', 'flush', '--_number-bg', '--_number-border-color'],
  ['kit/components/textarea/textarea.css', 'flush', '--_textarea-bg', '--_textarea-border-color'],
  ['kit/components/select/select.css', 'flush', '--_select-bg', '--_select-border-color'],
  ['kit/components/combobox/combobox.css', 'flush', '--_combobox-bg', '--_combobox-border-color'],
  ['kit/components/date-picker/date-picker.css', 'flush', '--_date-picker-bg', '--_date-picker-border-color'],
  ['kit/components/listbox/listbox.css', 'flush', '--_listbox-bg', '--_listbox-border-color'],
  ['kit/components/otp/otp.css', 'flush', '--_otp-bg', '--_otp-border-color'],
  ['kit/components/slider/slider.css', 'recessed', '--_slider-track-bg', null],
  ['kit/components/card/card.css', 'floating', '--_card-dialog-bg', '--_card-dialog-border-color'],
  ['kit/components/popover/popover.css', 'floating', '--_popover-bg', '--_popover-border-color'],
  ['kit/components/menu/menu.css', 'floating', '--_menu-bg', '--_menu-border-color'],
  ['kit/components/select/select.css', 'floating', '--_select-list-bg', '--_select-list-border-color'],
  ['kit/components/combobox/combobox.css', 'floating', '--_combobox-list-bg', '--_combobox-list-border-color'],
  ['kit/components/date-picker/date-picker.css', 'floating', '--_date-picker-popup-bg', '--_date-picker-popup-border-color'],
  ['kit/components/tooltip/tooltip.css', 'floating', '--_tooltip-bg', '--_tooltip-border-color'],
  ['kit/components/hover-card/hover-card.css', 'floating', '--_hover-card-bg', '--_hover-card-border-color'],
  ['kit/patterns/dialog/dialog.css', 'floating', '--_pattern-dialog-bg', '--_pattern-dialog-border-color'],
  ['kit/patterns/drawer/drawer.css', 'floating', '--_pattern-drawer-bg', '--_pattern-drawer-border-color'],
  ['kit/patterns/toast/toast.css', 'floating', '--_pattern-toast-bg', '--_pattern-toast-border-color'],
  ['kit/patterns/preview/preview.css', 'floating', '--_pattern-preview-bg', '--_pattern-preview-border-color'],
  ['kit/blocks/nav-menu/nav-menu.css', 'floating', '--_block-nav-menu-panel-bg', '--_block-nav-menu-panel-border-color'],
  ['kit/blocks/trigger/trigger.css', 'floating', '--_block-trigger-panel-bg', '--_block-trigger-panel-border-color'],
].map(([file, relief, bg, edge]) => ({ file, relief, bg, edge }));
{
  const schema = await import(at('tokens/manifest.ts'));
  const kitFiles = [];
  const walkKit = async (dir) => { for (const e of await readdir(at(dir), { withFileTypes: true })) { const p = `${dir}/${e.name}`; if (e.isDirectory()) { if (p !== 'kit/test') await walkKit(p); } else if (/\.(css|js)$/.test(e.name)) kitFiles.push(p); } };
  await walkKit('kit');
  const texts = new Map();
  for (const f of kitFiles) texts.set(f, await read(f));
  /** The var() a private name's block line reads first behind its public name: `--_x: var(--x, var(--relief-y, …))` gives --relief-y. */
  const firstIn = (text, priv) => new RegExp(`${priv}\\s*:\\s*var\\(\\s*--[\\w-]+\\s*,\\s*var\\(\\s*(--[\\w-]+)`).exec(text)?.[1] ?? null;
  const lineOf = (text, priv) => new RegExp(`${priv}\\s*:\\s*([^;]+);`).exec(text)?.[1].trim() ?? null;
  let rims = new Set(); // the rims the last reading found sound
  const reliefProblems = (textOf) => {
    const out = [];
    rims = new Set();
    for (const sf of RELIEF_SURFACES) {
      const raw = textOf(sf.file);
      if (raw == null) { out.push(`${sf.file} does not exist`); continue; }
      const text = stripComments(raw);
      if (!schema.RELIEFS.includes(sf.relief)) { out.push(`${sf.bg}: relief ${sf.relief} is not one of ${schema.RELIEFS.join(', ')}`); continue; }
      for (const [priv, aspect] of [[sf.bg, 'ground'], ...(sf.edge ? [[sf.edge, 'edge']] : [])]) {
        let got = firstIn(text, priv);
        // A lifted part that is no surface takes the rung above its host first (L-110): its up ground over --fill-up, then the relief's ground.
        if (aspect === 'ground' && got === priv.replace(/-bg$/, '-up-bg')) {
          const up = lineOf(text, got) ?? '';
          if (SURFACES.some((x) => x.bg === priv) || sf.relief !== 'lifted' || !/color-mix\(in oklab, var\(--fill-up, .*\) var\(--relief-lifted-face\), transparent\), color-mix\(in oklab, var\(--fill-up, .*\) var\(--relief-lifted-face-dark\), transparent\)/.test(up)) out.push(`${sf.file}: ${got} is not a lifted part's share of its host's --fill-up, in light and in dark`);
          got = new RegExp(`${priv}\\s*:\\s*var\\(\\s*--[\\w-]+\\s*,\\s*var\\(\\s*${got}\\s*,\\s*var\\(\\s*(--[\\w-]+)`).exec(text)?.[1] ?? null;
        }
        if (got !== `--relief-${sf.relief}-${aspect}`) out.push(`${sf.file}: ${priv} reads ${got ?? 'nothing'} behind its public name, not --relief-${sf.relief}-${aspect}, then its own value`);
      }
      const own = [['shadow', 'box-shadow'], ...(['lifted', 'floating'].includes(sf.relief) ? [['filter', 'backdrop-filter']] : [])];
      const rule = cssRules(text).find((r) => r.decls.some(([k, v]) => /^background(-color)?$/.test(k) && v.includes(`var(${sf.bg})`)));
      if (!rule) { out.push(`${sf.file}: no rule paints its ground from ${sf.bg}`); continue; }
      for (const [aspect, prop] of own) {
        const priv = sf.bg.replace(/-bg$/, `-${aspect}`), pub = priv.replace(/^--_/, '--');
        const want = `var(${pub}, var(--relief-${sf.relief}-${aspect}, none))`;
        if (lineOf(text, priv) !== want) out.push(`${sf.file}: ${priv} is ${lineOf(text, priv) ?? 'not declared'}, not ${want}`);
        if (!rule.decls.some(([k, v]) => k === prop && v === `var(${priv})`)) out.push(`${sf.file}: \`${rule.selector}\` paints the ground and draws no ${prop}: var(${priv})`);
      }
    }
    // The rim (L-118, D90): a lifted or floating surface with a border has one, its relief's stops in the border's area over the ground, and no rule of the surface's own state or variant drops it with a shorthand.
    for (const sf of RELIEF_SURFACES) {
      const raw = textOf(sf.file);
      if (raw == null || !sf.edge || !['lifted', 'floating'].includes(sf.relief)) continue;
      const text = stripComments(raw), rim = sf.bg.replace(/-bg$/, '-rim'), line = lineOf(text, rim) ?? 'not declared', R = `--relief-${sf.relief}`;
      if (!line.startsWith(`var(${rim.replace(/^--_/, '--')}, linear-gradient(to bottom right, var(${R}-lit) `) || !line.includes(`, var(${R}-shade) `) || !line.endsWith(') border-box border-area no-repeat,)')) out.push(`${sf.file}: ${rim} is ${line.slice(0, 120)}, not a layer of var(${R}-lit) and var(${R}-shade) in border-area`);
      const rules = cssRules(text), own = rules.find((r) => r.decls.some(([k, v]) => /^background(-color)?$/.test(k) && v.includes(`var(${sf.bg})`)));
      if (own && !own.decls.some(([k, v]) => k === 'background' && v === `var(${rim},) var(${sf.bg})`)) out.push(`${sf.file}: \`${own.selector}\` paints its ground with no rim, not background: var(${rim},) var(${sf.bg})`);
      // the surface's own selector with a state or a variant on it and no combinator after, read past nested parentheses
      const outer = (sel) => { let d = 0, out2 = ''; for (const ch of sel) { if (ch === ')' || ch === ']') d--; if (!d) out2 += ch; if (ch === '(' || ch === '[') d++; } return out2; };
      const split = (sel) => { const out2 = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out2.push(cur); cur = ''; } else cur += ch; } return [...out2, cur].map(squash); };
      const self = own ? squash(own.selector) : null;
      const mine = (sel) => self !== null && sel.startsWith(self) && /^[[:]/.test(sel.slice(self.length)) && !/[\s>+~]/.test(outer(sel.slice(self.length)));
      for (const r of rules) if (r.selector && split(r.selector).some(mine)) for (const [k, v] of r.decls) if (k === 'background' && v !== 'none' && !/var\(--_[\w-]+-rim,\)/.test(v) && !/var\(--_button-quiet-/.test(v)) out.push(`${sf.file}: \`${r.selector}\` sets background: ${v}, which drops the rim: a state sets background-color`);
    }
    // Every rim the kit declares, a surface's or a variant's (L-128): its two stops blend by its relief's -blend over one length. It is the one role the two-tone block of materials.css unsets, so in an engine
    // without border-area a rim that does not read it stays a layer the engine cannot parse, the whole background is invalid and the surface loses its ground. No other name paints in border-area.
    for (const [f] of texts) {
      const raw = f.endsWith('.css') ? textOf(f) : null;
      if (raw == null) continue;
      for (const r of cssRules(stripComments(raw))) for (const [k, v] of r.decls) {
        if (/^--_[\w-]+-rim$/.test(k)) {
          const m = /^var\(\s*--[\w-]+-rim\s*,\s*linear-gradient\(\s*to bottom right\s*,\s*var\(--relief-([a-z]+)-((?:solid-)?)lit\) calc\(50% - var\(--relief-([a-z]+)-blend\) \* ([\s\S]+?)\), var\(--relief-([a-z]+)-((?:solid-)?)shade\) calc\(50% \+ var\(--relief-([a-z]+)-blend\) \* ([\s\S]+?)\)\) border-box border-area no-repeat,\)$/.exec(squash(v));
          if (!m || new Set([m[1], m[3], m[5], m[7]]).size !== 1 || m[2] !== m[6] || m[4] !== m[8]) out.push(`${f}: ${k} does not blend its light and its shade by its relief's blend: it is ${squash(v).slice(0, 160)}; where border-area is missing that role is unset and takes the layer away, else the ground goes with it`);
          else rims.add(`${f} ${k}`);
        } else if (/border-area/i.test(v)) out.push(`${f}: \`${r.selector}\` paints in border-area by ${k}: a rim is a private name --_…-rim that reads its relief's roles`);
      }
    }
    for (const [f] of texts) { const t = textOf(f); if (t != null && /data-material/i.test(f.endsWith('.css') ? stripComments(t) : t)) out.push(`${f} names a material (data-material): a component reads its relief's roles, and the page picks the material`); }
    return out;
  };
  const real = reliefProblems((f) => (texts.has(f) ? texts.get(f) : null)), rimCount = rims.size;
  const swap = (file, from, to) => (f) => (f === file ? (texts.get(f) ?? '').replace(from, to) : (texts.has(f) ? texts.get(f) : null));
  const cases = [
    ['a button that reads the floating ground', swap('kit/components/button/button.css', 'var(--relief-lifted-ground', 'var(--relief-floating-ground'), '--_button-bg reads --relief-floating-ground'],
    ['a card that falls straight to its rung', swap('kit/components/card/card.css', 'var(--relief-lifted-ground, var(--color-over-1, white))', 'var(--color-over-1, white)'), '--_card-bg reads --color-over-1'],
    ['a popover that draws no shadow', swap('kit/components/popover/popover.css', ' box-shadow: var(--_popover-shadow);', ''), 'draws no box-shadow: var(--_popover-shadow)'],
    ['a dialog whose filter is not the relief\'s', swap('kit/patterns/dialog/dialog.css', 'var(--relief-floating-filter, none)', 'none'), '--_pattern-dialog-filter is var(--pattern-dialog-filter, none)'],
    ['a text box whose edge reads no relief', swap('kit/components/input/input.css', 'var(--relief-flush-edge, ', 'var(--relief-flush-x, '), '--_input-border-color reads --relief-flush-x'],
    ['a button that stands on its own rung', swap('kit/components/button/button.css', /var\(--fill-up, var\(--color-over-1, white\)\)/g, 'var(--color-over-1, white)'), '--_button-up-bg is not a lifted part'],
    ['a card with no rim', swap('kit/components/card/card.css', 'background: var(--_card-rim,) var(--_card-bg)', 'background: var(--_card-bg)'), 'paints its ground with no rim'],
    ['a hover that drops the rim', swap('kit/components/button/button.css', ':hover { background-color: var(--_button-hover-bg)', ':hover { background: var(--_button-hover-bg)'), 'drops the rim'],
    ['a popover lit by another relief', swap('kit/components/popover/popover.css', 'var(--relief-floating-lit)', 'var(--relief-lifted-lit)'), '--_popover-rim is'],
    ['a rim over the whole ground', swap('kit/patterns/dialog/dialog.css', 'border-box border-area no-repeat', 'border-box no-repeat'), '--_pattern-dialog-rim is'],
    ['a rim with hard stops, no blend', swap('kit/patterns/drawer/drawer.css', /(--relief-floating-(?:lit|shade)\)) calc\(50% [-+] var\(--relief-floating-blend\) \* 0px\)/g, '$1 50%'), 'drawer.css: --_pattern-drawer-rim does not blend'],
    ['a rim whose shade alone has no blend', swap('kit/shells/app/components/sidebar/sidebar.css', /(--relief-lifted-shade\)) calc\(50% \+ var\(--relief-lifted-blend\) \* 0px\)/, '$1 50%'), 'sidebar.css: --_shell-app-sidebar-rim does not blend'],
    ['a variant\'s rim that blends by another relief', swap('kit/components/button/button.css', /(--_button-sm-primary-rim: [^;]*?)--relief-lifted-blend/, '$1--relief-floating-blend'), 'button.css: --_button-sm-primary-rim does not blend'],
    ['a blend only in a comment', swap('kit/components/card/card.css', /(--_card-dialog-rim: [^;]*?)calc\(50% - (var\(--relief-floating-blend\) \* calc\(var\(--_card-dialog-radius\) \+ var\(--control-height, 2\.375em\) \/ 2 \* \(1 - sign\(var\(--_card-dialog-radius\)\)\)\))\)/, '$1 50% /* $2 */'), 'card.css: --_card-dialog-rim does not blend'],
    ['a gradient in border-area with no rim of its own', swap('kit/components/card/card.css', 'background: var(--_card-rim,)', 'background: linear-gradient(red, red) border-box border-area,'), 'paints in border-area by background'],
    ['a component that names a material', swap('kit/components/button/button.css', '@layer kit {', '@layer kit {\n  [data-material="outline"] ui-button { color: red; }'), 'button.css names a material'],
    ['a component script that names one', (f) => (f === 'kit/components/card/card.js' ? `${texts.get(f)}\n// this.closest('[DATA-MATERIAL]')` : (texts.has(f) ? texts.get(f) : null)), 'card.js names a material'],
  ];
  const missed = cases.filter(([, textOf, want]) => !reliefProblems(textOf).some((x) => x.includes(want))).map(([what, textOf]) => `${what}: ${reliefProblems(textOf).slice(0, 2).join('; ') || 'nothing'}`);
  check(!real.length && !missed.length, `kit: each of the ${RELIEF_SURFACES.length} surfaces reads its relief's roles (${schema.RELIEFS.map((r) => `${r} ${RELIEF_SURFACES.filter((x) => x.relief === r).length}`).join(', ')}) behind its own ground and edge, draws its own shadow (and, lifted or floating, backdrop filter) defaulting to the relief's, each of the kit's ${rimCount} rims blends by its relief's blend (the role an engine without border-area unsets), and no kit stylesheet or script names a material; the rule bites (${cases.length} fixtures)`, [...real, ...missed].slice(0, 6).join(' | '));
}

// Focus rings at no offset (D66): every `outline-offset` a kit stylesheet declares is 0 by default, read through the item's own private name, whose
// public property stays a page's way to move it. A literal is resolved as written; a var() through the item's private declarations to the last fallback.
{
  const items = await readItems();
  const zero = (v) => /^0(px|em|rem)?$/i.test(v.trim());
  const offsets = (list) => {
    const problems = []; let seen = 0;
    for (const it of list) {
      const rs = it.css.flatMap((t) => cssRules(t.replace(/\/\*[\s\S]*?\*\//g, '')));
      const defs = new Map();
      for (const r of rs) for (const [p, v] of r.decls) if (p.startsWith('--')) defs.set(p, v);
      const last = (v, depth = 0) => {
        const m = /^\s*var\(\s*(--[\w-]+)\s*(?:,([\s\S]*))?\)\s*$/i.exec(v);
        if (!m || depth > 8) return v;
        if (m[1].startsWith('--_') && defs.has(m[1])) return last(defs.get(m[1]), depth + 1);
        return m[2] === undefined ? v : last(m[2], depth + 1);
      };
      for (const r of rs) for (const [p, v] of r.decls) {
        if (p.toLowerCase() !== 'outline-offset') continue;
        seen++;
        const d = last(v);
        if (!zero(d)) problems.push(`${it.name} { ${r.selector} }: outline-offset ${v.trim()} is ${d.trim()} by default; a focus ring is drawn at no offset (D66): make the default 0px and keep the item's own property for a page`);
      }
    }
    return { seen, problems };
  };
  const real = offsets(items);
  check(real.seen > 0 && !real.problems.length, `kit stylesheets: every focus ring's outline-offset (${real.seen} declarations) is 0 by default (D66)`, real.seen ? real.problems.slice(0, 6).join('; ') : 'no outline-offset was read: the parser reads nothing');
  const button = items.find((x) => x.name === 'ui-button');
  const withButton = (fn) => items.map((x) => (x === button ? { ...x, css: x.css.map(fn) } : x));
  const cases = [
    ['the button\'s default back at 2px', offsets(withButton((t) => t.replace('var(--button-focus-offset, 0px)', 'var(--button-focus-offset, 2px)'))), 'is 2px by default'],
    ['the button\'s default inside, at -2px', offsets(withButton((t) => t.replace('var(--button-focus-offset, 0px)', 'var(--button-focus-offset, -2px)'))), 'is -2px by default'],
    ['a literal offset on the ring', offsets(withButton((t) => t.replace('outline-offset: var(--_button-focus-offset)', 'outline-offset: 2px'))), 'outline-offset 2px is 2px'],
    ['a literal offset only in a comment', offsets(withButton((t) => t.replace('outline-offset: var(--_button-focus-offset);', 'outline-offset: var(--_button-focus-offset); /* outline-offset: 2px; */'))), null],
  ];
  const missed = cases.filter(([, r, want]) => (want === null ? r.problems.length !== real.problems.length : !r.problems.some((x) => x.includes(want)))).map(([what, r]) => `${what}: ${r.problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `kit stylesheets: the no-offset rule bites (${cases.length} fixtures)`, missed.join(' | '));
}

// Named fallback colours (D23, D69, L-060): a kit stylesheet's fallback colour is a named colour from the user's pages "Medium chroma" (40 names) and "Neutral" (11), in
// `/Users/kimba/Projects/_shared/CSS Colors (named)/Named CSS Color Tonal Palettes-project/` (`Medium.dc.html`, `Neutral.dc.html`), copied here so that the check reads no file outside the repo.
// A name that is not on them (crimson, deepskyblue) fails wherever it stands in a declaration: a var() fallback, a shorthand, light-dark(). The "grey" spelling of a gray name is the same colour
// and passes. The colour manifest's `fallback: <name>` notes are held to the same lists.
{
  const NAMED = new Set(('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen').split(' '));
  const MEDIUM = 'aquamarine cadetblue cornflowerblue darkcyan darkgoldenrod darkkhaki darkolivegreen darksalmon darkseagreen darkslateblue darkturquoise goldenrod indianred khaki lightcoral lightpink lightsalmon lightseagreen lightskyblue mediumaquamarine mediumseagreen mediumturquoise midnightblue olive olivedrab palegoldenrod paleturquoise palevioletred peru pink plum saddlebrown salmon sandybrown seagreen sienna skyblue steelblue teal turquoise'.split(' ');
  const NEUTRAL = 'black darkgray dimgray gainsboro gray lightgray seashell silver snow white whitesmoke'.split(' ');
  const allowed = new Set([...MEDIUM, ...NEUTRAL].flatMap((n) => (n.includes('gray') ? [n, n.replace('gray', 'grey')] : [n])));
  const named = (value) => {
    const v = value.replace(/"[^"]*"|'[^']*'/g, ' ').replace(/url\([^)]*\)/gi, ' ').replace(/--[\w-]+/g, ' ');
    return [...v.matchAll(/(?<![\w-])([a-z]+)(?![\w(-])/gi)].map((m) => m[1].toLowerCase()).filter((w) => NAMED.has(w));
  };
  const offList = (list) => {
    const found = []; let seen = 0;
    for (const it of list) for (const t of it.css) for (const r of cssRules(t.replace(/\/\*[\s\S]*?\*\//g, ''))) for (const [p, v] of r.decls) {
      for (const w of named(v)) { seen++; if (!allowed.has(w)) found.push(`${it.name} { ${r.selector} }: ${p}: ${w}`); }
    }
    return { seen, found };
  };
  const notes = (group) => {
    const found = []; let seen = 0;
    for (const p of group.constants ?? []) for (const [field, text] of [['note', p.note ?? ''], ['default', p.default ?? '']]) {
      for (const m of text.matchAll(/fallback: (?:[\d.]+px solid )?([a-z]+)/g)) { seen++; if (!allowed.has(m[1])) found.push(`${group.id} ${p.name} ${field}: ${m[1]}`); }
    }
    return { seen, found };
  };
  const items = await readItems();
  const color = groups.find((x) => x.id === 'color');
  const real = offList(items), realNotes = notes(color);
  const where = 'a named fallback colour is one of the 40 of the user\'s "Medium chroma" page or the 11 of "Neutral" (Named CSS Color Tonal Palettes, Medium.dc.html and Neutral.dc.html, copied into scripts/check.mjs; D23, D69)';
  check(real.seen > 0 && !real.found.length, `kit stylesheets: each of ${real.seen} named colours is on the user's Medium chroma or Neutral list (L-060)`, real.seen ? `${where}: ${[...new Set(real.found)].slice(0, 6).join('; ')}` : 'no named colour was read: the parser reads nothing');
  check(realNotes.seen > 0 && !realNotes.found.length, `colour manifest: each of ${realNotes.seen} \`fallback:\` names is on the same lists (L-060)`, realNotes.seen ? `${where}: ${realNotes.found.slice(0, 6).join('; ')}` : 'no fallback note was read');
  const button = items.find((x) => x.name === 'ui-button');
  const withButton = (fn) => items.map((x) => (x === button ? { ...x, css: x.css.map(fn) } : x));
  const ground = 'var(--color-ink, black)';
  const hasGround = button.css.some((t) => t.includes('var(--color-ink, black)') || t.includes('var(--color-ink, black'));
  const cases = [
    ['a name off the lists in a var() fallback', offList(withButton((t) => t.replace('var(--color-ink, black)', 'var(--color-ink, crimson)'))), '--_button-fg: crimson'],
    ['a name off the lists inside a shorthand', offList(withButton((t) => t.replace(/2px solid [a-z]+/, '2px solid deepskyblue'))), 'deepskyblue'],
    ['a name off the lists inside light-dark()', offList(withButton((t) => t.replace('var(--color-ink, black)', 'light-dark(tomato, black)'))), '--_button-fg: tomato'],
    ['a listed name in a shorthand', offList(withButton((t) => t.replace(/2px solid [a-z]+/, '2px solid steelblue'))), null],
    ['a grey spelling of a listed gray', offList(withButton((t) => t.replace('var(--color-ink, black)', 'var(--color-ink, dimgrey)'))), null],
    ['an off-list name only in a comment', offList(withButton((t) => t.replace('var(--color-ink, black)', 'var(--color-ink, black) /* crimson */'))), null],
    ['an off-list name in a custom property\'s name, not its value', offList(withButton((t) => t.replace('var(--color-ink, black)', 'var(--color-crimson, black)'))), null],
  ];
  const missed = cases.filter(([, r, want]) => (want === null ? r.found.length !== real.found.length : !r.found.some((x) => x.includes(want)))).map(([what, r]) => `${what}: ${r.found.slice(0, 2).join('; ') || 'nothing'}`);
  const noteCases = [
    ['a note naming crimson', notes({ ...color, constants: [...color.constants, { name: '--x', note: 'fallback: crimson' }] }), 'crimson'],
    ['a focus ring note naming deepskyblue', notes({ ...color, constants: [...color.constants, { name: '--y', default: '2px solid var(--accent-8)', note: 'fallback: 2px solid deepskyblue' }] }), 'deepskyblue'],
    ['a note naming a listed colour', notes({ ...color, constants: [...color.constants, { name: '--z', note: 'fallback: salmon' }] }), null],
  ].filter(([, r, want]) => (want === null ? r.found.length !== realNotes.found.length : !r.found.some((x) => x.includes(want)))).map(([what, r]) => `${what}: ${r.found.slice(0, 2).join('; ') || 'nothing'}`);
  check(hasGround && !missed.length && !noteCases.length, `kit stylesheets: the named-colour rule bites (${cases.length + 3} fixtures)`, hasGround ? [...missed, ...noteCases].join(' | ') : `${ground} is not in the button's stylesheet: the fixtures need a new anchor`);
}

// Hover only where a pointer can hover (L-058): a touch fires :hover on a tap and leaves it on until the next tap elsewhere, so every :hover rule of a kit
// stylesheet sits inside `@media (hover: hover)`. The query must require it itself (L-068): every condition `and`-joined, one of them `(hover: hover)`, with no `not`, `or` or second
// query, so `not (hover: hover)`, which a touch screen matches, is refused. The browser line "a tapped ui-button keeps its rest look" taps one in a touch context in each engine.
/** Whether an `@media` prelude requires `(hover: hover)`: only `and`-joined parenthesised conditions (after an optional `all` or `screen and`), one of them that feature, nothing negated, no `or`, no comma. */
const HOVER_ONLY = /^@media\s+(?:(?:only\s+)?(?:all|screen)\s+and\s+)?(?:\([^()]*\)\s+and\s+)*\(\s*hover\s*:\s*hover\s*\)(?:\s+and\s+\([^()]*\))*\s*$/i;
{
  const items = await readItems();
  const outside = (css) => {
    const found = []; let seen = 0;
    const walk = (text, inHover) => {
      let depthP = 0, start = 0, k = 0;
      while (k < text.length) {
        const ch = text[k];
        if (ch === '(') depthP++; else if (ch === ')') depthP--;
        if (ch === '{' && !depthP) {
          const prelude = squash(text.slice(start, k).replace(/^[\s;}]+/, ''));
          let depth = 1, j = k + 1;
          while (j < text.length && depth) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; j++; }
          const here = inHover || HOVER_ONLY.test(prelude);
          if (!prelude.startsWith('@') && /:hover\b/i.test(prelude)) { seen++; if (!here) found.push(prelude); }
          walk(text.slice(k + 1, j - 1), here);
          k = j; start = j; continue;
        }
        if (ch === ';' || ch === '}') start = k + 1;
        k++;
      }
    };
    walk(stripComments(css), false);
    return { seen, found };
  };
  const scan = (list) => { let seen = 0; const problems = []; for (const it of list) for (const t of it.css) { const r = outside(t); seen += r.seen; for (const sel of r.found) problems.push(`${it.name} { ${sel} }`); } return { seen, problems }; };
  const real = scan(items);
  check(real.seen > 0 && !real.problems.length, `kit stylesheets: every :hover rule (${real.seen}) sits inside @media (hover: hover), so a touch leaves no hover behind (L-058)`, real.seen ? `${real.problems.slice(0, 6).join('; ')}: move each into \`@media (hover: hover) { … }\`` : 'no :hover rule was read: the parser reads nothing');
  const button = items.find((x) => x.name === 'ui-button');
  const withButton = (fn) => items.map((x) => (x === button ? { ...x, css: x.css.map(fn) } : x));
  const extra = (rule) => withButton((t) => t.replace(/\}\s*$/, `${rule}\n}`));
  const cases = [
    ['a hover rule outside the media query', scan(extra('ui-button:hover { opacity: 0.5; }')), 'ui-button:hover'],
    ['the same in upper case', scan(extra('ui-button:HOVER { opacity: 0.5; }')), 'ui-button:HOVER'],
    ['inside another media query', scan(extra('@media (min-width: 1px) { ui-button.x:hover { opacity: 0.5; } }')), 'ui-button.x:hover'],
    ['inside the media query, spaced and upper case', scan(extra('@MEDIA ( HOVER : HOVER ) { ui-button.y:hover { opacity: 0.5; } }')), null],
    ['only in a comment', scan(extra('/* ui-button.z:hover { opacity: 0.5; } */')), null],
    ['beside another condition', scan(extra('@media (min-width: 1px) and (hover: hover) { ui-button.w:hover { opacity: 0.5; } }')), null],
    ['under not (hover: hover), which a touch screen matches (L-068)', scan(extra('@media not (hover: hover) { ui-button.n:hover { opacity: 0.5; } }')), 'ui-button.n:hover'],
    ['under (not (hover: hover))', scan(extra('@media (not (hover: hover)) { ui-button.p:hover { opacity: 0.5; } }')), 'ui-button.p:hover'],
    ['in a list with a query that does not ask for hover', scan(extra('@media (hover: hover), (min-width: 1px) { ui-button.l:hover { opacity: 0.5; } }')), 'ui-button.l:hover'],
    ['joined by or', scan(extra('@media (hover: hover) or (min-width: 1px) { ui-button.o:hover { opacity: 0.5; } }')), 'ui-button.o:hover'],
  ];
  const missed = cases.filter(([, r, want]) => (want === null ? r.problems.length !== real.problems.length : !r.problems.some((x) => x.includes(want)))).map(([what, r]) => `${what}: ${r.problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `kit stylesheets: the hover-media rule bites (${cases.length} fixtures)`, missed.join(' | '));
}

// ---- kit: each manifest matches its source, the registry is complete ----
section('kit');
const list = await components();
const layerData = { components: list, patterns: await patterns(), blocks: await blocks(), shells: await shells(), private: await privateComponents(),
  noDefault: (await Promise.all(['patterns', 'blocks', 'shells'].map(async (l) => (await registryLacksDefault(`kit/${l}/registry.ts`) ? `kit/${l}/registry.ts` : null)))).filter(Boolean) };
const layerSheets = [...elementsFrom(layerData).filter((e) => e.layer !== 'components'), ...patternItemsFrom(layerData.patterns)].map((x) => x.css.at(-1));
const folders = await manifestFolders('kit/components');
check(same(list.map((c) => c.id), folders), 'kit/components/registry.ts lists every component folder', diff(list.map((c) => c.id), folders));
for (const c of list) {
  let source = await read('kit/components', c.id, c.file);
  if (c.base === 'UIToggleElement') source += await read('kit/components/toggle/toggle.js');
  if (c.base === 'UITextElement') source += await read('kit/components/text-field/text-field.js');
  let styles = '';
  const files = [];
  for (const file of cssFiles(c)) { const raw = await read('kit/components', file).catch(() => ''), text = stripComments(raw); files.push({ file, text, raw }); styles += text; }
  const marked = files.at(-1)?.raw.includes('/* tokens */'); // the component's own stylesheet is the last
  const used = [...new Set(varCalls(styles).map((v) => v.name).filter((n) => n.startsWith('--')))];
  const geometry = used.filter((n) => allTokens.has(n) && !n.startsWith('--color-') && !n.startsWith('--font-') && n !== '--focus-ring');
  const colors = used.filter((n) => n.startsWith('--color-'));
  const problems = [];
  if (c.tag !== `ui-${c.id}`) problems.push(`tag is ${c.tag}, expected ui-${c.id}`);
  if (/(?<![\w.])define\(|customElements\.define/.test(source)) problems.push(`${c.file} or its base registers a tag: that belongs in ${c.id}.define.js`);
  const defineFile = `// @ts-check\n/** Registers <${c.tag}>. */\nimport { define } from '../../core/element.js';\nimport { ${c.class} } from './${c.file}';\ndefine('${c.tag}', ${c.class});\n`;
  if ((await read('kit/components', c.id, `${c.id}.define.js`).catch(() => null)) !== defineFile) problems.push(`${c.id}.define.js is missing or is not exactly: import define from core/element.js, import ${c.class} from ./${c.file}, define('${c.tag}', ${c.class})`);
  if (!styles) problems.push(`no stylesheet ${c.css}`);
  if (/attachShadow|shadowRoot|adoptedStyleSheets|<slot[\s>]/.test(source)) problems.push('uses a shadow root or a slot: components are light DOM');
  if (varCalls(source).some((v) => v.name.startsWith('--'))) problems.push('reads a token in script: the look belongs in ' + c.css);
  if (!same(geometry, c.tokens)) problems.push('tokens: ' + diff(geometry, c.tokens));
  if (!same(colors, c.colors)) problems.push('colors: ' + diff(colors, c.colors));
  for (const m of (source + styles).matchAll(/(?<![\w-])(\d+(?:\.\d+)?)px/g)) if (!['0', '1', '2'].includes(m[1])) problems.push(`a ${m[1]}px literal: lengths come from tokens`);
  if (!Array.isArray(c.properties)) problems.push('the manifest has no `properties` field: list the component\'s own properties, an empty list if its stylesheet reads no token');
  else if (!c.properties.length) for (const f of files) { const reads = [...new Set(varCalls(f.text).map((v) => v.name).filter(isTokenRead))]; if (reads.length) problems.push(`${f.file.split('/').pop()} reads tokens (${reads.join(', ')}) and the manifest lists no properties: list them`); }
  if (Array.isArray(c.properties) && c.properties.length && !marked) problems.push(`${c.css} has no \`/* tokens */\` block: a component that lists properties opens its stylesheet with one (kit/CLAUDE.md, Properties)`);
  check(!problems.length, `kit/${c.id}: the manifest matches ${c.file} and ${c.css}`, problems.join('; '));
  if (marked && Array.isArray(c.properties)) {
    const raws = files.map((f) => ({ file: f.file, raw: f.raw }));
    const every = [];
    for (const o of list) for (const file of cssFiles(o).slice(-1)) every.push({ file, raw: await read('kit/components', file).catch(() => '') });
    for (const file of layerSheets) every.push({ file, raw: await read(file).catch(() => '') });
    const blockBad = blockProblems({ c, ids: list.map((o) => o.id), own: raws.slice(-1), base: raws.slice(0, -1), all: every });
    check(!blockBad.length, `kit/${c.id}: the token block is first, holds only tokens, and matches the manifest`, blockBad.join('; '));
  }
}
{
  // Each rule of blockProblems proved on a fixture: it passes as written, and each mutation prints its own problem (and changes the text, so a mutation that missed fails the line).
  const css = `/* <ui-box>: a fixture. */
/* Source of this component's look. */

@layer kit {
  /* tokens */
  ui-box {
    --_box-gap: var(--box-gap, var(--gutter, 0.4375em));
    --_box-pad: var(--box-pad, calc(var(--margin, 0.4375em) + var(--_box-gap)));
    --_box-radius: var(--box-radius, var(--control-radius, 0.625em));
    --_box-bg: var(--box-bg, var(--color-over-1, white));
    --_box-ring: var(--box-ring, var(--focus-ring, 2px solid steelblue));
    --_box-weight: var(--box-weight, 500);
    --_box-dot-bg: var(--box-dot-bg, transparent);
    --_box-dot-radius: var(--box-dot-radius, 50%);
    --_box-rows: var(--box-rows, calc(var(--rows, 2) * 1.5em));
    --_box-opacity: var(--box-opacity, 0.45);
  }
  ui-box { display: flex; gap: var(--_box-gap); padding: var(--_box-pad); min-height: var(--_box-rows); font-weight: var(--_box-weight); background: var(--_box-bg);
    border-radius: var(--radius-start, var(--_box-radius)) var(--radius-end, var(--_box-radius)); color: inherit; }
  ui-box[hidden] { display: none !important; }
  ui-box::before { content: ""; border-radius: var(--_box-dot-radius); background: var(--_box-dot-bg); }
  ui-box:focus-visible { outline: var(--_box-ring); }
  ui-box:state(disabled) { opacity: var(--_box-opacity); }
}
`;
  const props = [['--box-gap', 'var(--gutter, 0.4375em)'], ['--box-pad', 'calc(var(--margin, 0.4375em) + var(--_box-gap))'], ['--box-radius', 'var(--control-radius, 0.625em)'], ['--box-bg', 'var(--color-over-1, white)'], ['--box-ring', 'var(--focus-ring, 2px solid steelblue)'],
    ['--box-weight', '500'], ['--box-dot-bg', 'transparent'], ['--box-dot-radius', '50%'], ['--box-rows', 'calc(var(--rows, 2) * 1.5em)'], ['--box-opacity', '0.45']].map(([name, def]) => ({ name, default: def }));
  const baseCss = '@layer kit { :is(ui-box, ui-crate) { box-sizing: border-box; display: inline-flex; cursor: pointer; } }';
  const sibling = { file: 'box-lid/box-lid.css', raw: '@layer kit {\n  /* tokens */\n  ui-box-lid {\n    --_box-lid-gap: var(--box-lid-gap, 1em);\n  }\n  ui-box-lid { gap: var(--_box-lid-gap); }\n}\n' };
  const make = (m = {}) => ({ c: { id: 'box', tag: 'ui-box', properties: m.properties ?? props }, ids: ['box', 'box-lid'], own: [{ file: 'box/box.css', raw: (m.edit ?? ((t) => t))(css) }], base: m.base ?? [{ file: 'text-field/text-field.css', raw: baseCss }], all: m.all ?? [sibling], ...(m.tokenNames ? { tokenNames: m.tokenNames } : {}) });
  const swap = (from, to) => (t) => t.replace(from, to);
  const reads = (value) => swap('gap: var(--_box-gap); padding', `gap: ${value}; padding`);
  const mutations = [
    ['something before the marker', { edit: swap('@layer kit {', 'ui-box { color: red; }\n@layer kit {') }, 'token block is not first'],
    ['`/* Tokens */` as the marker', { edit: swap('/* tokens */', '/* Tokens */') }, 'token block is not first'],
    ['the block not on the bare tag', { edit: swap('ui-box {\n    --_box-gap', 'ui-box:hover {\n    --_box-gap') }, 'token block is not first'],
    ['display:flex in the block', { edit: swap('--_box-weight:', 'display:flex;\n    --_box-weight:') }, '`display:flex;` is not one'],
    ['two declarations on one line', { edit: swap('--_box-weight: var(--box-weight, 500);', '--_box-weight: var(--box-weight, 500); --_box-extra: var(--box-extra, 1);') }, '--_box-weight must be exactly var(--box-weight'],
    ['a line break in a default', { edit: swap('var(--box-weight, 500);', 'var(--box-weight,\n      500);') }, 'is not one'],
    ['a comment in the block', { edit: swap('--_box-weight:', '/* weight */\n    --_box-weight:') }, 'a comment inside the token block'],
    ['a mismatched suffix', { edit: swap('var(--box-weight, 500)', 'var(--box-font-weight, 500)') }, '--_box-weight must be exactly var(--box-weight'],
    ["a longer id's private name in the block", { edit: swap('--_box-weight:', '--_box-lid-weight:') }, 'is not a private name of box'],
    ["a block line with a token's name", { tokenNames: new Set([...allTokens, '--box-gap']) }, "--box-gap is a token's name"],
    ...['var(--margin, 0.4375em)', 'VAR(--margin, 0.4375em)', 'var( --margin, 0.4375em)', 'var(\n--margin, 0.4375em)'].map((v) => [`a styling rule reads a token as ${JSON.stringify(v)}`, { edit: reads(v) }, 'reads the token --margin']),
    ['a styling rule reads a public name', { edit: reads('var(--box-gap)') }, 'reads the public name --box-gap'],
    ['a styling rule reads an undeclared private name', { edit: reads('var(--_box-nope)') }, '--_box-nope, which the block does not declare'],
    ['a block default reads an undeclared private name', { edit: swap('+ var(--_box-gap))', '+ var(--_box-nope))') }, 'reads --_box-nope, which the block does not declare'],
    ['a public name declared in a styling rule', { edit: swap('ui-box[hidden]', 'ui-box:hover { --box-gap: 1px; }\n  ui-box[hidden]') }, 'declares the public name --box-gap'],
    ['a private name declared outside the block', { edit: swap('ui-box[hidden]', 'ui-box:hover { --_box-gap: 1px; }\n  ui-box[hidden]') }, 'declares --_box-gap outside the block'],
    ['another stylesheet declares its private name', { all: [sibling, { file: 'x/x.css', raw: '@layer kit { ui-x { --_box-extra: 1px; } }' }] }, 'a private name of ui-box'],
    ['another stylesheet declares its public name', { all: [sibling, { file: 'x/x.css', raw: '@layer kit { ui-x { --box-gap: 1px; } }' }] }, 'declares the public name --box-gap of ui-box'],
    ['a fill declared off a surface (L-065)', { edit: swap('ui-box[hidden]', 'ui-box:hover { --fill: var(--color-over-2); }\n  ui-box[hidden]') }, 'declares --fill: a fill is declared only on a surface\'s own rule'],
    ['a channel declared in a styling rule', { edit: swap('ui-box[hidden]', 'ui-box:hover { --tw: 1px; }\n  ui-box[hidden]') }, 'declares a custom property: only the token block declares one; a styling rule may declare a channel only where it is set: --radius-start and --radius-end in join.css, --tw, --th and --at on ui-slider itself, --row-radius on the tag of a list (menu, listbox, select, combobox), and before the script'],
    ['a channel of the textarea, before the script, in another component', { edit: swap('ui-box[hidden]', 'ui-box:not(:defined) { --rows: 1; }\n  ui-box[hidden]') }, 'declares a custom property: only the token block declares one'],
    ['the manifest out of order', { properties: [props[1], props[0], ...props.slice(2)] }, 'in a different order'],
    ['the manifest with a wrong default', { properties: props.map((p) => (p.name === '--box-weight' ? { ...p, default: '600' } : p)) }, '--box-weight falls back to 500'],
    ['the manifest with an extra name', { properties: [...props, { name: '--box-extra', default: '1' }] }, 'only in the second: --box-extra'],
    ['the manifest missing a name', { properties: props.slice(1) }, 'only in the first: --box-gap'],
    ['opacity: 0.45 in a styling rule', { edit: swap('opacity: var(--_box-opacity)', 'opacity: 0.45') }, 'opacity: 0.45 }` is a look literal'],
    ['border-radius: 50% in a styling rule', { edit: swap('border-radius: var(--_box-dot-radius)', 'border-radius: 50%') }, 'border-radius: 50% }` is a look literal'],
    ['a var() in a base file', { base: [{ file: 'text-field/text-field.css', raw: baseCss.replace('cursor: pointer', 'gap: var(--_box-gap)') }] }, 'a base file reads var()'],
    ['a custom property in a base file', { base: [{ file: 'text-field/text-field.css', raw: baseCss.replace('cursor: pointer', '--x: 1px') }] }, 'a base file declares --x'],
    ['a wrong colour fallback', { edit: swap('var(--color-over-1, white)', 'var(--color-over-1, black)') }, '--color-over-1 falls back to black'],
    ['an em outside a block line', { edit: swap('padding: var(--_box-pad)', 'padding: 0.5em') }, 'holds an em outside a block line'],
    ['a commented-out block line', { edit: swap('--_box-weight: var(--box-weight, 500);', '/* --_box-weight: var(--box-weight, 500); */') }, 'only in the second: --box-weight'],
    ...['-1em', '1EM', '5e-1em', '+.5Em'].map((v) => [`an em outside a block line as ${v}`, { edit: swap('padding: var(--_box-pad)', `margin: ${v}; padding: var(--_box-pad)`) }, 'holds an em outside a block line']),
    ['a nested rule reads a token', { edit: swap('ui-box[hidden] {', 'ui-box:hover { & > span { color: var(--margin, 0.4375em); } }\n  ui-box[hidden] {') }, '`ui-box:hover > span { color: var(--margin, 0.4375em) }` reads the token --margin'],
    ['a nested rule without & holds a look literal', { edit: swap('ui-box[hidden] {', 'ui-box { span { opacity: 0.3; } }\n  ui-box[hidden] {') }, '`ui-box span { opacity: 0.3 }` is a look literal'],
    ['a nested @media in a styling rule reads a token', { edit: swap('ui-box[hidden] {', 'ui-box:hover { @media (min-width: 1px) { gap: var(--margin, 0.4375em); } }\n  ui-box[hidden] {') }, '`ui-box:hover { gap: var(--margin, 0.4375em) }` reads the token --margin'],
    ['@property registers a private name outside the block', { edit: swap('ui-box[hidden] {', "@property --_box-gap { syntax: '<length>'; inherits: true; initial-value: 0px; }\n  ui-box[hidden] {") }, 'declares --_box-gap outside the block'],
    ['@property registers a public name', { edit: swap('ui-box[hidden] {', "@property --box-gap { syntax: '<length>'; inherits: true; initial-value: 0px; }\n  ui-box[hidden] {") }, 'declares the public name --box-gap'],
    ['@property registers a channel', { edit: swap('ui-box[hidden] {', "@property --tw { syntax: '<length>'; inherits: true; initial-value: 0px; }\n  ui-box[hidden] {") }, 'declares a custom property: only the token block declares one; a styling rule may declare a channel only where it is set: --radius-start and --radius-end in join.css'],
    ['another stylesheet registers its public name by @property', { all: [sibling, { file: 'x/x.css', raw: "@layer kit { @property --box-gap { syntax: '*'; inherits: true; } }" }] }, 'declares the public name --box-gap of ui-box'],
  ];
  const faults = [];
  // emIn itself: what is an em and what is not
  for (const [v, want] of [['-1em', true], ['1EM', true], ['5e-1em', true], ['.5em', true], ['calc(2em - 1px)', true], ['1rem', false], ['var(--gap-1em)', false], ['--x-2em', false], ['1.5', false], ['1em5', false]]) if (emIn(v) !== want) faults.push(`emIn(${JSON.stringify(v)}) is ${!want}, expected ${want}`);
  const clean = blockProblems(make());
  if (clean.length) faults.push(`the fixture itself fails: ${clean.join('; ')}`);
  for (const [what, m, want] of mutations) {
    if (m.edit && m.edit(css) === css) { faults.push(`${what}: the edit changed nothing`); continue; }
    const got = blockProblems(make(m));
    if (!got.some((p) => p.includes(want))) faults.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  // a channel read from an attribute before the script: in its own component, under :not(:defined), in an @supports or not; nowhere else
  const channelIn = (id, rule) => blockProblems({ c: { id, tag: `ui-${id}`, properties: props.map((p) => ({ name: p.name.replace('box', id), default: p.default.replaceAll('box', id) })) }, ids: [id], base: [], all: [], own: [{ file: `${id}/${id}.css`, raw: css.replaceAll('box', id).replace(`ui-${id}[hidden]`, `${rule}\n  ui-${id}[hidden]`) }] });
  for (const [id, rule, want] of [
    ['textarea', 'ui-textarea[rows]:not(:defined) { --rows: attr(rows type(<number>), 2); }', false], ['splitter', '@supports (width: attr(x type(<length>))) { ui-splitter:not(:defined) { --pn: 0.5; } }', false],
    ['textarea', 'ui-textarea[rows] { --rows: 3; }', true], ['textarea', '@supports (width: attr(x type(<length>))) { ui-textarea[rows] { --rows: 3; } }', true], ['textarea', 'ui-textarea:not(:defined) { --pn: 0.5; }', true], ['textarea', 'ui-textarea:not(:defined), ui-textarea { --rows: 3; }', true],
    ['textarea', 'ui-textarea:not(:defined) > span { --rows: 3; }', true], ['splitter', 'ui-splitter > :not(:defined) { --pn: 0.5; }', true], ['splitter', '/* :not(:defined) */ ui-splitter { --pn: 0.5; }', true], ['splitter', 'ui-splitter:not(:defined) { --rows: 2; }', true], ['splitter', 'ui-splitter:not([value]):hover { --pn: 0.5; }', true],
  ]) { const got = channelIn(id, rule); if (want ? !got.some((p) => p.includes('declares a custom property')) : got.length) faults.push(`${rule}: expected ${want ? 'a fault' : 'none'}, got ${got.join(' | ') || 'no problem'}`); }
  check(!faults.length, 'kit: the token-block rules catch each fault in their fixtures', faults.join('; '));
}
// The gate (scripts/gate.mjs, L-128): what stack.mjs reads from this check's output, and that a test page ran what it was given. `done`, `test` and `batch` are run in a throwaway repo (STACK_ROOT) whose
// npm and check are stand-ins: a skip line of an engine that did not run is refused, WebKit's owed line is let through by `done` and `test` and marks the stack layer, and a failed git add commits nothing.
{
  const bad = [];
  const said = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  said('skips: none', skipsIn('pass  a\n  skip in a detail\nskipped'), { owed: false, refused: [] });
  said('skips: the owed line', skipsIn(`pass  a\n${owedLine()}\n`), { owed: true, refused: [] });
  said('skips: another engine', skipsIn(`${owedLine()}\n${skipLine('firefox', 'not installed')}`), { owed: true, refused: ['skip  firefox: not installed'] });
  said('skips: a reworded owed line', skipsIn('skip  webkit: owed').owed, false);
  said('the last line: passed', endText({}), '\nall checks passed');
  said('the last line: failed, partial', endText({ fails: ['x'], partial: 'PARTIAL', skipped: ['webkit'] }), '\n1 failed:\n  x\n\nPARTIAL');
  said('the last line: partial', endText({ partial: 'PARTIAL' }), '\nPARTIAL');
  if (/all checks passed/.test(endText({ skipped: ['webkit'] })) || !/webkit did not run/.test(endText({ skipped: ['webkit'] }))) bad.push('an engine that did not run: the last line says all checks passed, or does not name it');
  said('ran: what was given', ranProblems(['a', 'b'], ['a', 'b']), []);
  said('ran: one skipped', ranProblems(['a', 'b'], ['a']), ['given and not run: b']);
  said('ran: one more, one twice', ranProblems(['a'], ['a', 'a', 'b']), ['run and not given: b', 'run twice: a']);
  said('ran: the page says nothing', ranProblems(['a'], undefined).length, 1);
  said('passes: counted in all and per engine', passCounts('pass  a\npass  chromium: b\npass  webkit: c\nFAIL  firefox: d\n  pass in a detail'), { total: 3, chromium: 1, firefox: 0, webkit: 1 });
  said('fewer: none', fewerThan({ total: 3, chromium: 1 }, { total: 3, chromium: 1 }), []);
  said('fewer: more is not fewer', fewerThan({ total: 4, chromium: 2 }, { total: 3, chromium: 1 }), []);
  said('fewer: one engine, the total kept', fewerThan({ total: 3, chromium: 0, firefox: 2 }, { total: 3, chromium: 1, firefox: 1 }), ['chromium 0 where the last green had 1']);
  said('fewer: a key the last green lacks is not compared', fewerThan({ total: 2, webkit: 0 }, { total: 2 }), []);
  said('fewer: no last green', fewerThan({ total: 1 }, null), []);
  // One wording, in gate.mjs: neither reader nor printer holds the mark or the flag as text of its own, comments aside.
  for (const f of ['scripts/check.mjs', 'scripts/stack.mjs']) { const code = (await esb?.transform(await read(f), { loader: 'js', legalComments: 'none' }))?.code ?? ''; if (!code || code.includes(OWED) || code.includes(`'${OWED_FLAG}'`) || code.includes(`"${OWED_FLAG}"`)) bad.push(`${f} holds ${code ? `"${OWED}" or "${OWED_FLAG}" itself` : 'nothing'}: import it from scripts/gate.mjs`); }
  // L-158: after the check's last `await exitDrained(` there is no `process.exit(` or `console.log(`, and there is an `endText(`: a bare console.log then process.exit loses the end line on a slow pipe (macOS), and a batch then refuses a sound check or tags a cut one.
  const tail = (code) => { const at = code.lastIndexOf('await exitDrained('); return at >= 0 && !/process\.exit\(|console\.log\(/.test(code.slice(at)) && code.slice(at).includes('endText('); };
  const checkCode = (await esb?.transform(await read('scripts/check.mjs'), { loader: 'js', legalComments: 'none' }))?.code ?? '';
  if (!tail(checkCode)) bad.push('scripts/check.mjs: after its last `await exitDrained(` there is a `process.exit(` or a `console.log(`, or no `endText(` (or it has no `await exitDrained(`): a bare process.exit after console.log loses the end line when the reader is slow (gate.mjs exitDrained)');
  const tailFixtures = [['the end line by console.log and process.exit', 'x();\nconsole.log(endText({}));\nprocess.exit(0);\n', false], ['exitDrained last', 'x();\nawait exitDrained(0, endText({}));\n', true], ['a bare exit after exitDrained', 'x();\nawait exitDrained(0, endText({}));\nprocess.exit(0);\n', false], ['exitDrained without the end text', 'x();\nawait exitDrained(0, "");\n', false]];
  for (const [what, text, want] of tailFixtures) { const code = (await esb?.transform(text, { loader: 'js' }))?.code ?? ''; if (tail(code) !== want) bad.push(`the end-of-check line, fixture "${what}": expected ${want ? 'accepted' : 'refused'}`); }
  const repo = await realpath(await mkdtemp(join(tmpdir(), 'affine-gate-'))), out = join(repo, '..', `${repo.split('/').at(-1)}-out.json`), bin = `${repo}-bin`;
  try {
    const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_'))), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.com', STACK_ROOT: repo, GATE_OUT: out, TMPDIR: bin }; // stack.mjs's own logs and copies go there too
    const sh = (c, args, more = {}) => spawnSync(c, args, { cwd: repo, encoding: 'utf8', env: { ...env, ...more } });
    const put = async (p, text, mode) => { const { mkdir, writeFile } = await import('node:fs/promises'); await mkdir(join(p, '..'), { recursive: true }); await writeFile(p, text, mode ? { mode } : undefined); };
    const realGit = spawnSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
    await put(join(repo, 'scripts/check.mjs'), `import { readFileSync } from 'node:fs'; const o = JSON.parse(readFileSync(process.env.GATE_OUT, 'utf8')); if (process.argv.includes('--names-only') || process.argv.includes('--static')) process.exit(0); console.log(o.out); if (o.err) console.error(o.err); if (!o.noPackages) { const { mkdirSync, writeFileSync } = await import('node:fs'); mkdirSync('dist/packages/kit', { recursive: true }); writeFileSync('dist/packages/kit/package.json', '{}'); } if (o.blockLog) { const { mkdirSync } = await import('node:fs'); mkdirSync(process.env.STACK_ROOT + '/.green/' + o.blockLog + '/check.log', { recursive: true }); } if (o.kill) process.kill(process.pid, 'SIGKILL'); process.exit(0);\n`);
    await put(join(repo, 'a/x'), '1\n'); await put(join(repo, 'docs/registry.ts'), 'export default { pages: [] };\n'); // the file a green batch's keep step reads, with no pages
    const layers = (state) => JSON.stringify({ next: 2, green: 0, greenCounts: { total: 2, chromium: 1, firefox: 0, webkit: 0 }, layers: [{ id: 'L-001', slug: 'a', title: 'A', files: ['a'], after: [], state, before: [] }] });
    await put(join(repo, 'docs/loops/stack/queue.json'), layers('active')); await put(join(repo, 'docs/loops/stack/L-001-a/log.md'), '| When | What |\n');
    await put(`${bin}/npm`, '#!/bin/sh\n[ "$2" = check ] && exec node scripts/check.mjs\nexit 0\n', 0o755);
    await put(`${bin}/noadd/git`, `#!/bin/sh\n[ "$1" = add ] && { echo "add refused" >&2; exit 1; }\nexec ${realGit} "$@"\n`, 0o755);
    const PATH = `${bin}:${env.PATH}`;
    sh('git', ['init', '-q']); sh('git', ['add', '-A']); sh('git', ['commit', '-qm', 'base']);
    const stack = async (args, output, path = PATH, kill = false, more = {}) => {
      sh('git', ['reset', '-q', '--hard']); sh('git', ['clean', '-fdq']); await put(out, JSON.stringify({ out: output, kill, err: more.err, blockLog: more.blockLog, noPackages: more.noPackages })); await put(join(repo, 'a/x'), `${output}\n`);
      if (more.noCounts) { const qf = join(repo, 'docs/loops/stack/queue.json'), qq = JSON.parse(await readFile(qf, 'utf8')); delete qq.greenCounts; await put(qf, JSON.stringify(qq)); }
      const before = sh('git', ['rev-parse', 'HEAD']).stdout, r = sh('node', [at('scripts/stack.mjs'), ...args], { PATH: path }), queue = JSON.parse(await readFile(join(repo, 'docs/loops/stack/queue.json'), 'utf8')), q = queue.layers[0], tags = sh('git', ['tag', '--list', 'green-*']).stdout.split('\n').filter(Boolean), packages = await readFile(join(repo, '.green', `green-${tags.length}`, 'packages/kit/package.json'), 'utf8').catch(() => null), kept = await readFile(join(repo, '.green', `green-${tags.length}`, 'check.log'), 'utf8').catch(() => null);
      const committed = sh('git', ['rev-parse', 'HEAD']).stdout !== before;
      if (committed) sh('git', ['reset', '-q', '--hard', before.trim()]);
      return { exit: r.status, committed, state: q.state, owed: !!q.webkitOwed, text: r.stdout + r.stderr, tags: tags.length, counts: queue.greenCounts, kept, packages };
    };
    const gone = skipLine('firefox', 'not installed'), DONE = ['done', 'L-001', '--only', 'button'], TEST = ['test', 'L-001', '--only', 'button'];
    const short = ({ exit, committed, state, owed }) => ({ exit, committed, state, owed });
    const green = await stack(DONE, 'pass  a');
    said('done, all passed', short(green), { exit: 0, committed: true, state: 'done', owed: false });
    said('done, WebKit owed', short(await stack(DONE, `pass  a\n${owedLine()}`)), { exit: 0, committed: true, state: 'done', owed: true });
    for (const [what, text] of [['an engine not installed', `pass  a\n${gone}`], ['an engine not installed beside WebKit owed', `${owedLine()}\n${gone}`], ['a reworded owed line', 'skip  webkit: owed to the batch']]) {
      const r = await stack(DONE, text);
      said(`done, ${what}`, short(r), { exit: 1, committed: false, state: 'active', owed: false });
      if (!/did not run/.test(r.text)) bad.push(`done, ${what}: it does not say what did not run: ${r.text.slice(0, 160)}`);
    }
    const noAdd = await stack(DONE, 'pass  a', `${bin}/noadd:${PATH}`);
    said('done, git add fails', short(noAdd), { exit: 1, committed: false, state: 'active', owed: false });
    if (!/git add failed/.test(noAdd.text)) bad.push(`done, git add fails: ${noAdd.text.slice(0, 160)}`);
    said('test, WebKit owed', (await stack(TEST, owedLine())).exit, 0);
    said('test, an engine not installed', (await stack(TEST, gone)).exit, 1);
    const batch = await stack(['batch'], gone);
    if (batch.exit !== 1 || !/did not run/.test(batch.text)) bad.push(`batch, an engine not installed: exit ${batch.exit}, ${batch.text.slice(0, 160)}`);
    const owedBatch = await stack(['batch'], owedLine());
    if (owedBatch.exit !== 1 || !/did not run/.test(owedBatch.text)) bad.push(`batch, WebKit owed: exit ${owedBatch.exit}, ${owedBatch.text.slice(0, 160)}`);
    // A batch tags only a check that exited 0 and ended with its end line; fewer pass lines than the last green (the queue's greenCounts: 2 in all, 1 in Chromium) is refused with no FAIL, the whole output kept;
    // a green one tags, keeps its output in .green/green-<n>/check.log and stores its counts; --fewer with a reason lets fewer on. All of these reach the keep step, in a repo with a docs/registry.ts and no pages.
    const END = endText({}), enough = 'pass  a\npass  chromium: b';
    for (const [what, args, text, kill, why] of [
      ['no end line', ['batch'], enough, false, /end line/],
      ['a check killed by a signal after its lines', ['batch'], `${enough}${END}`, true, /killed by SIGKILL/],
      ['fewer in all', ['batch'], `pass  a${END}`, false, /fewer lines passed/],
      ['fewer in one engine, the total kept', ['batch'], `pass  a\npass  b${END}`, false, /fewer lines passed/],
    ]) {
      const r = await stack(args, text, PATH, kill);
      if (r.exit !== 1 || r.tags !== 0 || !why.test(r.text) || !/check-\w+/.test(r.text)) bad.push(`batch, ${what}: exit ${r.exit}, ${r.tags} tags, ${r.text.slice(0, 240)}`);
    }
    const ok = await stack(['batch'], `${enough}${END}`);
    if (ok.exit !== 0 || ok.tags !== 1 || !ok.kept?.includes('pass  chromium: b') || !endsPassed(ok.kept) || ok.counts?.total !== 2 || ok.counts?.chromium !== 1) bad.push(`batch, as many as the last green: exit ${ok.exit}, ${ok.tags} tags, log kept ${ok.kept === null ? 'no' : 'yes'}, counts ${JSON.stringify(ok.counts)}, ${ok.text.slice(0, 240)}`);
    const few = await stack(['batch', '--fewer', 'a test file removed'], `pass  a${END}`);
    if (few.exit !== 0 || few.tags !== 2 || few.counts?.total !== 1 || !few.kept) bad.push(`batch, fewer with --fewer and a reason: exit ${few.exit}, ${few.tags} tags, counts ${JSON.stringify(few.counts)}, ${few.text.slice(0, 240)}`);
    // L-211: a green batch keeps the built packages beside its pages, .green/green-<n>/packages/; a snapshot that built none is not tagged.
    if (ok.packages !== '{}') bad.push(`batch, a green one keeps dist/packages in .green/green-<n>/packages/: it kept ${JSON.stringify(ok.packages)}`);
    const noPkg = await stack(['batch'], `${enough}${END}`, PATH, false, { noPackages: true });
    if (noPkg.exit !== 1 || noPkg.tags !== few.tags || !/could not be kept/.test(noPkg.text)) bad.push(`batch, no built packages: exit ${noPkg.exit}, ${noPkg.tags} tags, ${noPkg.text.slice(0, 240)}`);
    // L-158: a warning on stderr after the end line is not a cut (the end line is the last line of stdout), text on stdout after it is; a copy of the log that fails refuses the tag; with no stored counts the batch says it compared nothing.
    const warned = await stack(['batch'], `${enough}${END}`, PATH, false, { err: 'npm warn something after the end line' });
    if (warned.exit !== 0 || warned.tags !== few.tags + 1) bad.push(`batch, a warning on stderr after the end line: exit ${warned.exit}, ${warned.tags} tags, ${warned.text.slice(0, 240)}`);
    const trailing = await stack(['batch'], `${enough}${END}\nnpm notice a line after the end line`);
    if (trailing.exit !== 1 || trailing.tags !== warned.tags || !/end line/.test(trailing.text)) bad.push(`batch, text on stdout after the end line: exit ${trailing.exit}, ${trailing.tags} tags, ${trailing.text.slice(0, 240)}`);
    const nolog = await stack(['batch'], `${enough}${END}`, PATH, false, { blockLog: `green-${warned.tags + 1}` });
    if (nolog.exit !== 1 || nolog.tags !== warned.tags || !/could not be kept/.test(nolog.text)) bad.push(`batch, the copy of the log fails: exit ${nolog.exit}, ${nolog.tags} tags, ${nolog.text.slice(0, 240)}`);
    const nocounts = await stack(['batch'], `${enough}${END}`, PATH, false, { noCounts: true });
    if (nocounts.exit !== 0 || nocounts.tags !== warned.tags + 1 || !/no counts are stored/.test(nocounts.text) || nocounts.counts?.total !== 2) bad.push(`batch, no counts stored: exit ${nocounts.exit}, ${nocounts.tags} tags, counts ${JSON.stringify(nocounts.counts)}, ${nocounts.text.slice(0, 240)}`);
    // The check's tail reaches a reader that is slow: a child writes a megabyte to a pipe nobody reads for a moment, then ends by exitDrained; on macOS a bare process.exit leaves the end line behind (Linux pipes are synchronous, so only the first holds there).
    for (const [what, call] of [['exitDrained', 'exitDrained(0, "the end line")']]) {
      const child = spawn(process.execPath, ['--input-type=module', '-e', `import { exitDrained } from ${JSON.stringify(at('scripts/gate.mjs'))}; process.stdout.write('x'.repeat(1 << 20) + '\\n'); ${call}`], { stdio: ['ignore', 'pipe', 'inherit'] });
      let got = ''; child.stdout.setEncoding('utf8'); await new Promise((r) => setTimeout(r, 400)); child.stdout.on('data', (d) => { got += d; }); await new Promise((r) => child.on('close', r));
      const whole = got.trimEnd().endsWith('the end line');
      if (!whole) bad.push(`${what}: the reader lost the end line of a megabyte it was slow to read (${got.length} bytes)`);
    }
  } catch (error) { bad.push(`the throwaway repo: ${line1(error)}`); }
  finally { for (const p of [repo, out, bin]) rmSync(p, { recursive: true, force: true }); }
  check(!bad.length, 'the gate: `done`, `test` and `batch` refuse a check in which an engine did not run, but WebKit owed on a locked screen (never `batch`); `batch` refuses fewer pass lines than the last green, in all or in one engine, unless --fewer gives a reason, and keeps its whole output; a failed git add commits nothing; the last line names an engine that did not run; a test page ran what it was given (fixtures, run in a throwaway repo)', bad.slice(0, 8).join(' | '));
}
// kit/test/suite.js runs the files it lists, in its order; a test file on disk it does not list runs nowhere. Its FILES are read by running the module itself (bundled by esbuild with
// harness.js stubbed and no test file in reach, under ?only= so it imports none), not by matching its text; both ways are compared.
async function suiteListProblems(text, onDisk) {
  if (!esb) return ['esbuild is not installed: run `npm install`'];
  if (!emptyDir) { emptyDir = await realpath(await mkdtemp(join(tmpdir(), 'affine-specs-'))); process.on('exit', () => rmSync(emptyDir, { recursive: true, force: true })); }
  let files;
  const saved = Object.fromEntries(['window', 'document', 'location'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  try {
    const r = await esb.build({ stdin: { contents: text, sourcefile: 'suite.js', resolveDir: emptyDir, loader: 'js' }, bundle: true, write: false, format: 'esm', logLevel: 'silent',
      plugins: [{ name: 'suite', setup(b) { b.onResolve({ filter: /.*/ }, (a) => (a.path === './harness.js' ? { path: 'harness', namespace: 'stub' } : { path: a.path, external: true })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const results = [];', loader: 'js' })); } }] });
    Object.assign(globalThis, { window: {}, document: { body: { append() {} }, createElement: () => ({}) } });
    Object.defineProperty(globalThis, 'location', { value: { search: '?only=' }, configurable: true, writable: true });
    files = (await import('data:text/javascript,' + encodeURIComponent(r.outputFiles[0].text))).FILES;
  } catch (error) { return [`kit/test/suite.js does not run in Node with harness.js stubbed: ${line1(error)}`]; }
  finally { for (const [k, d] of Object.entries(saved)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } }
  if (!Array.isArray(files)) return ['kit/test/suite.js exports no FILES list'];
  const p = [];
  for (const f of onDisk) if (!files.includes(f)) p.push(`kit/test/${f}.test.js is not in FILES in kit/test/suite.js, so it runs nowhere: add it`);
  for (const f of files) if (!onDisk.includes(f)) p.push(`kit/test/suite.js lists ${f}, and kit/test/${f}.test.js does not exist`);
  for (const f of new Set(files)) if (files.indexOf(f) !== files.lastIndexOf(f)) p.push(`kit/test/suite.js lists ${f} twice`);
  return p;
}
{
  const onDisk = (await readdir(at('kit/test'))).filter((f) => f.endsWith('.test.js')).map((f) => f.slice(0, -'.test.js'.length));
  const text = await read('kit/test/suite.js');
  const problems = await suiteListProblems(text, onDisk);
  check(!problems.length, 'kit/test/suite.js lists every kit/test/*.test.js, once, and nothing else', problems.join('; '));
  // proved on a fixed suite of the same shape: it passes as written; a file left out, one only in a comment, one listed twice, a list that names a missing file each print their problem
  const fixture = (files) => `import { results } from './harness.js';\nexport const FILES = [\n  ${files},\n];\nconst only = new URLSearchParams(location.search).get('only');\nconst wanted = only === null ? FILES : FILES.filter((f) => only.split(',').includes(f));\nfor (const f of wanted) await import(\`./\${f}.test.js\`);\nwindow.suiteFiles = FILES;\nwindow.results = results;\n`;
  const disk = ['a', 'b'];
  const faults = [];
  const clean = await suiteListProblems(fixture("'a', 'b'"), disk);
  if (clean.length) faults.push(`the fixture itself fails: ${clean.join(' | ')}`);
  for (const [files, d, want] of [["'a', 'b'", [...disk, 'ghost'], 'kit/test/ghost.test.js is not in FILES'], ["'a'", disk, 'kit/test/b.test.js is not in FILES'], ["'a', /* 'b', */", disk, 'kit/test/b.test.js is not in FILES'],
    ["'a', 'b'", ['a'], 'lists b, and kit/test/b.test.js does not exist'], ["'a', 'b', 'b'", disk, 'lists b twice']]) {
    const got = await suiteListProblems(fixture(files), d);
    if (!got.some((g) => g.includes(want))) faults.push(`expected "${want}", got ${got.join(' | ') || 'nothing'}`);
  }
  check(!faults.length, 'kit: the suite-list line catches each fault in its fixtures', faults.join('; '));
}
const node = spawnSync(process.execPath, ['--test', at('kit/test/signals.test.mjs')], { encoding: 'utf8' });
check(node.status === 0, 'kit: signals tests (Node)', node.stdout.split('\n').filter((l) => /^not ok/.test(l)).join(' | '));
const formatTests = spawnSync(process.execPath, ['--test', at('site/format.test.mjs')], { encoding: 'utf8' });
check(formatTests.status === 0, 'site: the markup formatter (Node tests: real manifests\' markup, lossless, stable, wraps at the measure)', formatTests.stdout.split('\n').filter((l) => /^not ok/.test(l)).join(' | ') || formatTests.stderr.slice(0, 300));

{
  // every file under a folder, relative to the root; only node_modules is left out
  const walk = async (dir) => {
    const out = [];
    for (const e of await readdir(at(dir), { withFileTypes: true })) {
      const p = `${dir}/${e.name}`;
      if (e.isDirectory()) { if (e.name !== 'node_modules') out.push(...await walk(p)); } else out.push(p);
    }
    return out;
  };
  const files = [];
  for (const dir of ['kit', 'demo', 'jig', 'scripts', 'tokens', 'site']) files.push(...await walk(dir));
  const barrel = (spec) => /(^|\/)index\.[cm]?js$/.test(spec) || /(^|\/)(core|components)\/?$/.test(spec);
  const problems = files.filter((f) => f.startsWith('kit/') && barrel(f)).map((f) => `${f} exists`);
  for (const f of files.filter((f) => /\.(m?js|html)$/.test(f))) {
    const text = await read(f);
    for (const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bsrc=)["']([^"'\n]*)["']/g)) {
      if (barrel(m[1])) problems.push(`${f} imports ${m[1]}`);
    }
  }
  check(!problems.length, 'kit/ has no barrel: no index.js (or .mjs) under kit/, and no file under kit, demo, jig, scripts, tokens or site imports one or a bare components/ or core/ folder; only node_modules is left out', problems.join('; '));
}
{
  // Layers, lowest first. Found by esbuild (it parses, so a comment or a string is no import); a plugin records every specifier and resolves it here: ./ and ../, /kit/..., and a bare package name through `exports`.
  // Every repo-local target has a rank or is listed. Pages (demo, jig, kit/test) rank above shells. A listed file belongs to no layer and ranks below all: it may import only listed files.
  const listed = ['kit/manifest.ts'];
  const rank = (f) => listed.includes(f) ? -1 : f.startsWith('tokens/') ? 0 : f.startsWith('kit/core/') ? 1 : f.startsWith('kit/components/') ? 2 : /^kit\/(patterns|blocks)\//.test(f) ? 3 : f.startsWith('kit/shells/') ? 4 : /^(demo|jig|kit\/test|site)\//.test(f) ? 5 : null; // null: in no layer
  const walk = async (dir) => {
    const out = [];
    let entries = [];
    try { entries = await readdir(at(dir), { withFileTypes: true }); } catch { return out; } // patterns, blocks and shells may not exist yet
    for (const e of entries) { const p = `${dir}/${e.name}`; if (e.isDirectory()) { if (e.name !== 'node_modules') out.push(...await walk(p)); } else if (/\.(m?js|ts)$/.test(e.name)) out.push(p); }
    return out;
  };
  const files = [];
  for (const dir of ['tokens', 'kit/core', 'kit/components', 'kit/patterns', 'kit/blocks', 'kit/shells']) files.push(...await walk(dir));
  files.push(...listed);
  const exportsMap = JSON.parse(await read('package.json')).exports ?? {};
  const decode = (path) => { try { return decodeURIComponent(path); } catch { return null; } }; // a bare % is not an escape: the path is not one file
  const norm = (spec, base) => decode(new URL(spec, base).pathname)?.slice(1) ?? false; // the real path: dots and doubled slashes settled; false when it is malformed
  const resolve = (importer, spec) => {
    if (spec.startsWith('./') || spec.startsWith('../')) return norm(spec, `file:///${importer}`);
    if (spec.startsWith('/') && !spec.startsWith('//')) return norm(spec, 'file:///');
    for (const [key, target] of Object.entries(exportsMap)) {
      const k = key.replace(/^\.\//, ''), t = String(target).replace(/^\.\//, '');
      if (k.endsWith('*') ? spec.startsWith(`@affine-ui/kit/${k.slice(0, -1)}`) : spec === `@affine-ui/kit/${k}`) return norm('/' + (k.endsWith('*') ? t.slice(0, -1) + spec.slice(`@affine-ui/kit/${k.slice(0, -1)}`.length) : t), 'file:///');
    }
    return null; // a package, a URL or a node: module: not ours
  };
  const problems = [];
  const seen = [];
  const es = await esbuild();
  if (!es) problems.push('esbuild is not installed: run `npm install`');
  else {
    const plugin = { name: 'imports', setup(b) { b.onResolve({ filter: /.*/ }, (a) => { if (a.kind === 'entry-point') return undefined; seen.push([a.importer, a.path]); return { path: a.path, external: true }; }); } };
    try {
      // verbatimModuleSyntax: a value import in a .ts file is kept even if unused, as Node keeps it; `import type` is dropped; `{ type X }` is kept, so it is read and checked like a value import. Each entry has its own output name, so two files with one base name do not clash.
      await es.build({ entryPoints: files.map((f, i) => ({ in: at(f), out: String(i) })), bundle: true, outdir: at('.layers-out'), write: false, logLevel: 'silent', plugins: [plugin], format: 'esm', tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } } });
    } catch (e) {
      const where = (e.errors ?? []).map((x) => `${x.location ? `${String(x.location.file).replace(root, '')}:${x.location.line}: ` : ''}${x.text}`);
      problems.push(`could not read the imports: ${where.length ? where.join('; ') : String(e.message).split('\n')[0]}`);
    }
  }
  for (const [abs, spec] of seen) {
    const importer = abs.slice(root.length).replaceAll('\\', '/');
    const target = resolve(importer, spec);
    if (target === false) { problems.push(`${importer} imports ${spec}, which is not a path (a bare % is no escape)`); continue; }
    if (target === null) continue;
    const mine = rank(importer), theirs = rank(target);
    if (theirs === null) problems.push(`${importer} imports ${spec}, a file that is in no layer and not listed (${listed.join(', ')})`);
    else if (mine !== null && theirs > mine) problems.push(`${importer} imports ${spec}, ${mine < 0 ? 'and a listed file imports nothing from a layer' : 'a higher layer'}`);
    const priv = /^kit\/(blocks|shells)\/([^/]+)\/components\//.exec(target);
    if (priv && !importer.startsWith(`kit/${priv[1]}/${priv[2]}/`)) problems.push(`${importer} imports ${spec}, private to kit/${priv[1]}/${priv[2]}/`);
  }
  check(!problems.length, 'no file imports from a higher layer or another block\'s private folder (tokens, kit/core, kit/components, kit/patterns and kit/blocks, kit/shells, then the pages demo, jig and kit/test, lowest first; only the pages are not read, kit/manifest.ts is listed and imports nothing from a layer)', problems.join('; '));
}
{
  const pkg = JSON.parse(await read('package.json'));
  const walk = async (dir) => (await readdir(at(dir), { withFileTypes: true })).flatMap((e) => e.isDirectory() ? [] : [`${dir}/${e.name}`]);
  const defines = [], classes = [], all = [...await walk('kit/core')];
  for (const d of await readdir(at('kit/components'), { withFileTypes: true })) if (d.isDirectory()) {
    const here = await walk(`kit/components/${d.name}`);
    all.push(...here);
    defines.push(...here.filter((f) => f.endsWith('.define.js')));
    classes.push(...here.filter((f) => f === `kit/components/${d.name}/${d.name}.js`));
  }
  for (const e of elementsFrom(layerData).filter((e) => e.layer !== 'components')) { defines.push(e.define); classes.push(e.file); all.push(e.define, e.file); }
  const glob = (g) => new RegExp('^' + g.replace(/^\.\//, '').replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '(?:.*/)?') + '$');
  const exists = async (p) => { try { await readFile(at(p)); return true; } catch { try { await readdir(at(p)); return true; } catch { return false; } } };
  const problems = [];
  for (const [key, target] of Object.entries(pkg.exports ?? {})) {
    const t = String(target).replace(/^\.\//, '');
    if (!await exists(t.replace(/\/?\*.*$/, '') || '.')) problems.push(`exports "${key}" names ${target}, which does not exist`);
  }
  for (const key of ['./core/*', './components/*', './patterns/*', './blocks/*', './shells/*']) if (!pkg.exports?.[key]) problems.push(`exports has no "${key}"`);
  const effects = pkg.sideEffects || [];
  if (!Array.isArray(effects)) problems.push('sideEffects is not a list');
  else {
    for (const g of effects) if (!g.includes('*') && !await exists(g.replace(/^\.\//, ''))) problems.push(`sideEffects names ${g}, which does not exist`);
    for (const f of defines) if (!effects.some((g) => glob(g).test(f))) problems.push(`sideEffects does not reach ${f}`);
    for (const g of effects.filter((g) => !g.startsWith('**') && g.includes('*'))) if (!all.some((f) => glob(g).test(f))) problems.push(`sideEffects ${g} matches no file`);
    for (const f of classes) if (effects.some((g) => glob(g).test(f))) problems.push(`sideEffects reaches the class file ${f}: only define files and css have effects`);
  }
  check(!problems.length, 'package.json exports and sideEffects name only files that exist, exports has ./core/*, ./components/*, ./patterns/*, ./blocks/* and ./shells/*, and sideEffects matches every define file and no class file', problems.join('; '));
}

// ---- packages (D123): dist/packages/affine-ui (the runtime) and dist/packages/catalog, each a complete npm package, built from the repo and published from there ----
section('packages');
{
  const version = JSON.parse(await read('package.json')).version;
  const { writeFile, mkdir, cp } = await import('node:fs/promises');
  const diskFiles = async (dir) => (await readdir(dir, { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(dir, e.parentPath.split('\\').join('/')), e.name)).sort();
  const sources = await packageSources();
  // The prune (L-212): a file with no extension left in a built package (a Makefile, a NOTES) goes at the next build, and the build leaves the planned files.
  {
    const dir = at(PACKAGES_DIR, 'kit'), stray = ['Makefile', 'NOTES', 'components/button/scratch', '.npmrc', 'components/button/.hidden'];
    for (const f of stray) { await mkdir(dirname(join(dir, f)), { recursive: true }); await writeFile(join(dir, f), 'x'); }
    // A link to a folder outside the package (an `npm install ../affine-ui` leaves one) is removed and its target kept: the prune never follows it (L-213). A stray folder or link beside the two packages goes too.
    const victim = await mkdtemp(join(tmpdir(), 'affine-prunevictim-')), beside = at(PACKAGES_DIR, 'stray-beside');
    await writeFile(join(victim, 'keep.txt'), 'keep'); await writeFile(join(victim, 'package.json'), '{}');
    symlinkSync(victim, join(dir, 'node_modules'), 'dir'); symlinkSync(victim, join(dir, 'components', 'linked'), 'dir'); symlinkSync(join(victim, 'keep.txt'), join(dir, 'link-to-file'));
    await mkdir(beside, { recursive: true }); await writeFile(join(beside, 'x.txt'), 'x'); symlinkSync(victim, at(PACKAGES_DIR, 'link-beside'), 'dir');
    let kept = false;
    try {
      await buildPackages();
      kept = existsSync(join(victim, 'keep.txt')) && existsSync(join(victim, 'package.json'));
    } finally { rmSync(victim, { recursive: true, force: true }); }
    const left = [...stray, 'node_modules', 'components/linked', 'link-to-file'].filter((f) => lstatSync(join(dir, f), { throwIfNoEntry: false }));
    const besideLeft = ['stray-beside', 'link-beside'].filter((f) => lstatSync(at(PACKAGES_DIR, f), { throwIfNoEntry: false }));
    check(!left.length && !besideLeft.length && kept && existsSync(join(dir, 'package.json')), 'packages: a build removes a file with no extension or a dotfile left in a package (one inside a folder too), a link to a folder or a file (and keeps what it pointed at), and a folder or link beside the two packages, and keeps the planned files (fixtures)', `left behind: ${[...left, ...besideLeft].join(', ')}${kept ? '' : '; the link\'s target lost its files'}: the prune in buildPackages (scripts/lib.mjs) must remove a link and never follow it`);
  }
  // The git line: dist/ is ignored, and a fixture without it is not.
  {
    const ignored = (cwd, p) => spawnSync('git', ['check-ignore', '--no-index', '--', p], { cwd, encoding: 'utf8' }).stdout.trim() === p;
    const fix = await mkdtemp(join(tmpdir(), 'affine-pkgignore-'));
    let fixture = 'git could not run';
    try { if (!spawnSync('git', ['init', '-q'], { cwd: fix }).status) { await writeFile(join(fix, '.gitignore'), (await read('.gitignore')).split('\n').filter((l) => l.trim() !== '/dist/').join('\n')); fixture = ignored(fix, `${PACKAGES_DIR}/kit/package.json`); } } finally { rmSync(fix, { recursive: true, force: true }); }
    check(ignored(root, `${PACKAGES_DIR}/kit/package.json`) && fixture === false, '.gitignore ignores dist/ (the built packages), and a fixture without its dist/ line does not', fixture === false ? 'add dist/ to .gitignore' : `the fixture said ${fixture}`);
  }
  // Fixtures for the pure rules, each broken once.
  {
    const bad = [];
    const ok = ['core/element.js', 'components/button/button.css', 'components/button/button.define.js', 'jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'package.json', 'README.md', 'CHANGELOG.md'];
    const okTok = ['reset.css', 'fonts.css', 'geometry.css', 'color.css', 'color.srgb.css', 'motion.css', 'palettes.css', 'all.css', 'themes/glass.css', 'groups/control.css', 'package.json', 'README.md', 'CHANGELOG.md'];
    const okCat = ['catalog.json', 'catalog.md', 'index.json', 'a2ui.json', 'entries/ui-button.json', 'entries/pattern-dialog.json', 'schemas/ui-button.schema.json', 'jsx.d.ts', 'bin/validate.mjs', 'package.json', 'README.md'];
    if (packageSetProblems('kit', ok).length || packageSetProblems('catalog', okCat).length || packageSetProblems('tokens', okTok).length) bad.push('a clean set is refused');
    for (const [name, path, what] of [['kit', 'test/button.test.js', 'a test folder'], ['kit', 'components/button/button.test.js', 'a test file'], ['kit', 'components/button/button.manifest.ts', 'a manifest in the runtime'], ['kit', 'kit/choices.ts', 'a type file in the runtime'], ['kit', 'catalog.json', 'the catalog in the runtime'], ['kit', 'bin/validate.mjs', 'the validator in the runtime'],
      ['kit', 'prototypes/x/index.html', 'a prototype'], ['kit', 'components/button/CLAUDE.md', 'a guide'], ['kit', 'color/source/radix/blue.json', 'a source JSON'], ['kit', 'site/dist/site.html', 'a built page'], ['catalog', 'scripts/build.mjs', 'a script'], ['catalog', 'bin/other.mjs', 'a second bin script'], ['catalog', 'kit/core/element.js', 'a runtime script in the catalog'], ['catalog', 'kit/components/button/button.css', 'a stylesheet in the catalog'], ['catalog', 'kit/test/x.test.js', 'a test'], ['catalog', 'docs/model.md', 'a doc'], ['catalog', 'kit/manifest.ts', 'a .ts type file in the catalog (L-208)'], ['catalog', 'kit/components/button/button.manifest.ts', 'a .ts manifest in the catalog'], ['catalog', 'tokens/color/source/radix/blue.json', 'a colour source JSON in the catalog'], ['catalog', 'entries/ui-button.ts', 'an entry as .ts'], ['catalog', 'other.d.ts', 'a second .d.ts beside jsx.d.ts'], ['catalog', 'kit/jsx.d.ts', 'jsx.d.ts in a folder'], ['kit', 'jsx.d.ts', 'the catalog\'s type file in the kit'], ['kit', 'other.d.ts', 'a third type file in the kit'], ['kit', 'geometry.css', 'a token stylesheet in the kit'], ['tokens', 'core/signals.js', 'a script in the tokens'], ['tokens', 'themes/x.ts', 'a .ts file in the tokens'], ['tokens', 'jsx.d.ts', 'a type file in the tokens'], ['tokens', 'stray.css', 'a stylesheet the tokens do not name'], ['tokens', 'color/source/radix/blue.json', 'a source JSON in the tokens'], ['tokens', 'themes/x/y.css', 'a theme in a folder']])
      if (!packageSetProblems(name, [...({ kit: ok, tokens: okTok, catalog: okCat })[name], path]).some((p) => p.startsWith(path))) bad.push(`${what} (${path}) is not refused`);
    const pk = { exports: { './core/*': './core/*', './a.css': './a.css' }, sideEffects: ['./**/*.define.js', '**/*.css'], files: ['core'], bin: { x: './bin/v.mjs' } };
    const have = ['core/e.js', 'a.css', 'components/b/b.define.js', 'bin/v.mjs'];
    if (packageExportProblems(pk, have).length) bad.push('a sound exports map is refused');
    for (const [what, change] of [['an export to a missing file', (p) => { p.exports['./b.css'] = './b.css'; }], ['a wildcard export that matches nothing', (p) => { p.exports['./x/*'] = './x/*'; }], ['a sideEffects glob that matches nothing', (p) => { p.sideEffects.push('./**/*.nothing.js'); }], ['a sideEffects glob that reaches a class file', (p) => { p.sideEffects.push('./core/*.js'); }], ['a files entry that matches nothing', (p) => { p.files.push('gone'); }], ['a bin that is missing', (p) => { p.bin.y = './bin/none.mjs'; }]]) {
      const q = JSON.parse(JSON.stringify(pk)); change(q);
      if (!packageExportProblems(q, have).length) bad.push(`${what} is not caught`);
    }
    if (resolveExport(pk, './core/signals.js') !== 'core/signals.js' || resolveExport(pk, './a.css') !== 'a.css') bad.push('resolveExport misses a pattern or an exact key');
    if (resolveExport(pk, './components/b/b.css') !== null || resolveExport({ exports: { './core/*': './core/*' } }, './core/x/y.js') !== 'core/x/y.js') bad.push('resolveExport resolves a name no key holds, or cuts a nested path');
    // package.json: a sound one per package is accepted; each break is caught once (D137): name, version, privacy, licence, author, public access, the kit's exact tokens dependency, the catalog's optional kit peer, the sideEffects, an export named other than its path.
    const soundPkg = (f) => ({ name: packageName(f), version, type: 'module', author: 'Kim Granlund', license: 'MIT', description: 'd', repository: { type: 'git', url: 'git+https://github.com/kimgranlund/affine-ui.git', directory: `packages/${f}` }, publishConfig: { access: 'public' }, sideEffects: ['**/*.css'], exports: { './a.css': './a.css', ...(f === 'kit' ? { './jsx-runtime': './jsx-runtime.js', './jsx-runtime.js': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js', './jsx-dev-runtime.js': './jsx-dev-runtime.js' } : {}) }, ...(f === 'kit' ? { dependencies: { [packageName('tokens')]: version } } : {}), ...(f === 'catalog' ? { peerDependencies: { [packageName('kit')]: version }, peerDependenciesMeta: { [packageName('kit')]: { optional: true } } } : {}) });
    for (const f of PACKAGES) if (packageManifestProblems(soundPkg(f), f, version).length) bad.push(`a sound package.json of ${f} is refused: ${packageManifestProblems(soundPkg(f), f, version)[0]}`);
    const kitNames = packageName('kit');
    for (const [what, f, change] of [['a wrong name', 'kit', (p) => { p.name = 'x'; }], ['no repository (npm refuses provenance)', 'tokens', (p) => { delete p.repository; }], ['another directory', 'catalog', (p) => { p.repository.directory = 'packages/kit'; }], ['the old unscoped name', 'catalog', (p) => { p.name = 'affine-ui-catalog'; }], ['a version other than the repo\'s', 'kit', (p) => { p.version = '0.0.1'; }], ['private', 'kit', (p) => { p.private = true; }], ['no licence', 'tokens', (p) => { delete p.license; }], ['no author', 'kit', (p) => { delete p.author; }], ['another author', 'catalog', (p) => { p.author = 'Someone'; }], ['no public access', 'tokens', (p) => { delete p.publishConfig; }], ['no sideEffects in the kit', 'kit', (p) => { delete p.sideEffects; }], ['sideEffects without the stylesheets in the tokens', 'tokens', (p) => { p.sideEffects = ['./x.js']; }], ['the kit without its tokens dependency', 'kit', (p) => { delete p.dependencies; }], ['the kit\'s tokens dependency as a range', 'kit', (p) => { p.dependencies[packageName('tokens')] = `^${version}`; }], ['a catalog peer at another version', 'catalog', (p) => { p.peerDependencies[kitNames] = '0.0.1'; }], ['a catalog peer that is not optional', 'catalog', (p) => { delete p.peerDependenciesMeta; }], ['an export named other than its file', 'tokens', (p) => { p.exports['./geometry.css'] = './tokens.geometry.css'; }], ['an alias not on the list', 'kit', (p) => { p.exports['./jsx'] = './jsx-runtime.js'; }], ['a listed alias without its own key', 'kit', (p) => { p.exports = { './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' }; }], ['a listed alias gone', 'kit', (p) => { p.exports = { './jsx-runtime.js': './jsx-runtime.js' }; }]]) {
      const q = soundPkg(f); if (f === 'kit') q.exports = { './jsx-runtime.js': './jsx-runtime.js', './jsx-dev-runtime.js': './jsx-dev-runtime.js', './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' }; change(q);
      if (!packageManifestProblems(q, f, version).length) bad.push(`${what} is not caught`);
    }
    if (packageManifestProblems({ ...soundPkg('kit'), exports: { './jsx-runtime.js': './jsx-runtime.js', './jsx-dev-runtime.js': './jsx-dev-runtime.js', './jsx-runtime': './jsx-runtime.js', './jsx-dev-runtime': './jsx-dev-runtime.js' } }, 'kit', version).length) bad.push('the two listed JSX aliases are refused');
    check(!bad.length, 'packages: the file-set, exports, sideEffects, resolution and package.json rules each catch a break on a fixture, and refuse nothing sound', bad.join('; '));
  }
  // What each package must hold, derived from the sources and not from `packagePlan` (L-211): a file the plan drops is then missing, where a set taken from the plan itself agrees with it.
  // kit/core files no shipped file imports but the package exports on purpose (`./core/*`), each with its reason; nothing else in that folder ships unimported.
  const CORE_PUBLIC = { 'agent.js': 'the agent bridge (createAgent, D31): a page imports it as @affine-ui/kit/core/agent.js to expose its controls to an agent; no kit file does', 'lens.js': 'startLens, Liquid Glass\'s refraction (L-097): a page that picks the material starts it itself (the demo and the site do); no kit file does', 'jsx.js': 'the JSX runtime (h, For, mount): a page imports it as @affine-ui/kit/core/jsx.js, and a block may import it for h() (D128)', 'jsx-runtime.js': 'the automatic JSX runtime (jsx, jsxs, Fragment over h, J4): a page\'s compiler imports it as @affine-ui/kit/jsx-runtime (jsxImportSource); no kit file does', 'loader.js': 'startLoader (L-208): a page starts it with the generated core/loader.data.js; no kit file does', 'a2ui.js': 'createA2ui (L-208): A2UI JSON to markup, given the catalog package\'s a2ui.json; no kit file does' };
  const expected = { tokens: new Set(), kit: new Set(), catalog: new Set() };
  {
    const runtime = expected['kit'], catalogSet = expected['catalog'], tokenSet = expected['tokens'];
    for (const item of (await index()).items) for (const p of [...item.load.css, item.load.define, item.load.script]) if (p) { const l = packageLanding(p); if (!l) throw new Error(`${p} lands in no package`); expected[l[0]].add(l[1]); }
    // kit/core is not taken whole (L-213): a file there ships because a shipped file imports it (the closure below) or because CORE_PUBLIC names it with its reason, so a scratch file dropped in the folder is refused.
    for (const f of Object.keys(CORE_PUBLIC)) runtime.add(`core/${f}`);
    for (const c of await components()) for (const f of [`${c.id}.js`, `${c.id}.define.js`, `${c.id}.css`]) if (existsSync(at('kit/components', c.id, f))) runtime.add(`components/${c.id}/${f}`);
    // The tokens package (D137), from the token registry and the theme registry, never from the plan: the page base, the three system files, the optional files, a file per theme and per group, all.css.
    for (const f of ['reset.css', 'fonts.css', 'geometry.css', 'color.css', 'color.srgb.css', 'motion.css', 'palettes.css', 'all.css', 'CHANGELOG.md', ...THEMES.map((t) => `themes/${t.id}.css`), ...groups.map((g) => `groups/${g.id}.css`)]) tokenSet.add(f);
    for (const f of ['jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'CHANGELOG.md']) runtime.add(f);
    catalogSet.add('CHANGELOG.md');
    // The catalog package (L-208) holds generated JSON and Markdown and the validator, no .ts: the files below come from the index, not from agentKeys() or the plan.
    for (const it of (await index()).items) if (['components', 'patterns', 'blocks', 'shells'].includes(it.layer)) { catalogSet.add(`entries/${it.key}.json`); if (it.layer !== 'patterns') catalogSet.add(`schemas/${it.key}.schema.json`); }
    for (const f of ['catalog.json', 'catalog.md', 'index.json', 'a2ui.json', 'jsx.d.ts', 'bin/validate.mjs']) catalogSet.add(f);
    runtime.add('core/loader.data.js');
  }
  // Files a package holds that no source line above names, each with its reason (package.json and README.md are the templates under packages/).
  const LICENSE_WHY = 'the root LICENSE, copied by the plan (D135)';
  const ALLOWED_EXTRA = { 'tokens': [['package.json', 'the package template, packages/tokens/'], ['README.md', 'the package template, packages/tokens/'], ['LICENSE', LICENSE_WHY]], 'kit': [['package.json', 'the package template, packages/kit/'], ['README.md', 'the package template, packages/kit/'], ['LICENSE', LICENSE_WHY]], 'catalog': [['package.json', 'the package template, packages/catalog/'], ['README.md', 'the package template, packages/catalog/'], ['LICENSE', LICENSE_WHY]] };
  // What the expected scripts import, transitively: a class file, a base or a shared helper is named by the file that needs it, never by a glob. The runtime's expected set takes it in, so each such file must exist too.
  const closureOf = {};
  const GEN = (name, p) => (name === 'tokens' ? p === 'all.css' || p === 'CHANGELOG.md' || p.startsWith('groups/') : name === 'kit' ? ['core/loader.data.js', 'jsx-runtime.js', 'jsx-dev-runtime.js', 'elements.d.ts', 'react.d.ts', 'CHANGELOG.md'].includes(p) : p !== 'bin/validate.mjs' && p !== 'package.json' && p !== 'README.md');
  // The repo file a package file is copied from (a generated one names package.json, a file that exists).
  const sourceFor = (name, p) => (GEN(name, p) ? 'package.json' : name === 'tokens' ? (/^themes\//.test(p) ? `tokens/tokens.theme-${p.slice(7, -4)}.css` : /^(reset|fonts)\.css$/.test(p) ? `tokens/${p}` : `tokens/tokens.${p}`) : name === 'catalog' ? (p === 'bin/validate.mjs' ? 'scripts/validate.mjs' : p) : `kit/${p}`);
  for (const name of PACKAGES) {
    const named = new Set(expected[name]);
    const queue = [...named].filter((f) => /\.(js|ts)$/.test(f) && f !== 'bin/validate.mjs');
    while (queue.length) {
      const f = queue.pop(), text = await readFile(at(sourceFor(name, f)), 'utf8').catch(() => '');
      for (const m of text.matchAll(/(?:from|import)\s*['"](\.{1,2}\/[^'"]+\.(?:js|ts))['"]/g)) { const t = posix.normalize(posix.join(posix.dirname(f), m[1])); if (!named.has(t)) { named.add(t); queue.push(t); } }
    }
    closureOf[name] = named;
  }
  for (const f of closureOf['kit']) expected['kit'].add(f);
  const built = {};
  for (const name of PACKAGES) {
    const dir = at(PACKAGES_DIR, name);
    const disk = await diskFiles(dir).catch(() => []);
    built[name] = { dir, disk, pkg: JSON.parse(await readFile(join(dir, 'package.json'), 'utf8').catch(() => '{}')) };
    // exactly its file set: the plan from the repo, byte for byte, and nothing else
    const plan = new Map(packagePlan(name, sources).map(([from, to]) => [to, from])); plan.set('package.json', null); plan.set('README.md', null); for (const g of packageGenerated(name)) plan.set(g, null); // generated: each has its own line below
    const missing = [...plan.keys()].filter((p) => !disk.includes(p)), extra = disk.filter((p) => !plan.has(p));
    const stale = [];
    for (const [to, from] of plan) if (from && disk.includes(to) && !(await readFile(at(from))).equals(await readFile(join(dir, to)))) stale.push(to);
    check(!missing.length && !extra.length && !stale.length && !packageSetProblems(name, disk).length, `${name}: ${PACKAGES_DIR}/${name} holds exactly its ${plan.size} files, each equal to its source, and no test, prototype, script, guide, source JSON or built page${name === 'kit' ? ', no manifest' : ''}`, `${missing.length ? `missing ${missing.slice(0, 5).join(', ')}; ` : ''}${extra.length ? `extra ${extra.slice(0, 5).join(', ')}; ` : ''}${stale.length ? `stale ${stale.slice(0, 5).join(', ')}; ` : ''}${packageSetProblems(name, disk).slice(0, 5).join('; ')}: npm run build`);
    const lacks = [...expected[name]].filter((p) => !disk.includes(p));
    const sourceOf = (p) => sourceFor(name, p);
    const unsourced = [...expected[name]].filter((p) => !existsSync(at(sourceOf(p))));
    check(expected[name].size > ({ tokens: 25, kit: 200, catalog: 100 })[name] && !lacks.length && !unsourced.length, `${name}: it holds each of the ${expected[name].size} files the sources name (${name === 'tokens' ? 'the page base, the three system files and the optional ones, a file per registered theme and per token group, all.css' : name === 'kit' ? "every load path of the index, kit/core, each component's class, define file and stylesheet, the JSX runtimes, the two type files" : 'every registry and manifest, choices, a2ui, the two manifest type files, each theme file, the catalog and the validator'}), which the plan did not choose`, lacks.length ? `missing ${lacks.slice(0, 6).join(', ')}${lacks.length > 6 ? ` and ${lacks.length - 6} more` : ''}: a path was dropped from packagePlan (scripts/lib.mjs)` : `the expectation names ${unsourced.slice(0, 4).join(', ') || 'too few files'}, which no source holds`);
    // The ceiling (L-212): the sources' set above is a floor; every file the package holds is also named by it or by this short list, each with its reason, so a scratch file, an unregistered theme file, a stray manifest or an unimported file in kit/core (named only by an import of a shipped file or by CORE_PUBLIC) cannot ship.
    {
      const allowed = ALLOWED_EXTRA[name];
      const base = [...disk], strays = name === 'kit' ? ['components/button/scratch-notes.js', 'core/scratch.js', 'scratch.d.ts'] : name === 'tokens' ? ['themes/retired.css', 'groups/retired.css', 'stray.css'] : ['kit/draft.manifest.ts'];
      const named = closureOf[name];
      const noReason = packageCeilingProblems([], new Set(), [['x/', ''], ['y', '  ']]).length === 2 && !packageCeilingProblems([], new Set(), [['x/', 'because']]).length;
      const ceiling = packageCeilingProblems(disk, named, allowed);
      const missed = strays.filter((s) => !packageCeilingProblems([...base, s], named, allowed).some((p) => p.startsWith(`${s}:`)));
      check(!ceiling.length && !missed.length && noReason && allowed.every(([a]) => disk.some((p) => (a.endsWith('/') ? p.startsWith(a) : p === a))), `${name}: every one of its ${disk.length} files is named by the sources or by one of ${allowed.length} allowances with a reason (${allowed.map(([a]) => a).join(', ')}), and a stray ${strays.join(' or ')} or an allowance with no reason is refused (fixtures)`, `${ceiling.slice(0, 8).join('; ')}${missed.length ? `; the fixture ${missed.join(', ')} was not refused` : ''}${noReason ? '' : '; an allowance with no reason was not refused'}`);
    }
    {
      // D135: the licence ships and names its author, in the file and in package.json; a fixture drops each and the rule must see it.
      const rootText = await readFile(at('LICENSE'), 'utf8').catch(() => '');
      const licenceProblems = (text, pkg, files) => [...(/^MIT License\n/.test(text) && /^Copyright \(c\) 2026 Kim Granlund$/m.test(text) ? [] : ['the LICENSE is not the MIT text under Kim Granlund']), ...(files.includes('LICENSE') ? [] : ['the package holds no LICENSE']), ...(pkg.author === 'Kim Granlund' ? [] : ['package.json has no author "Kim Granlund"'])];
      const mine = join(dir, 'LICENSE');
      const got = licenceProblems(await readFile(mine, 'utf8').catch(() => ''), built[name].pkg, disk);
      const sound = licenceProblems(rootText, { author: 'Kim Granlund' }, ['LICENSE']);
      const fx = [licenceProblems(rootText, { author: 'Kim Granlund' }, []), licenceProblems(rootText, {}, ['LICENSE']), licenceProblems(rootText.replace('Kim Granlund', 'Someone'), { author: 'Kim Granlund' }, ['LICENSE'])];
      check(!got.length && !sound.length && fx.every((f) => f.length === 1), `${name}: it holds the MIT LICENSE under Kim Granlund and its package.json names that author (D135); a fixture without the file, without the author, or with another name is refused`, `${got.join('; ')}${sound.length ? `; the sound fixture is refused: ${sound}` : ''}${fx.every((f) => f.length === 1) ? '' : '; a fixture was not refused exactly once'}`);
    }
    check(!packageManifestProblems(built[name].pkg, name, version).length && !packageExportProblems(built[name].pkg, disk).length, `${name}: its package.json has its name, the repo's version ${version}, a licence and module type, and every exports, sideEffects, files and bin entry names a file it holds`, [...packageManifestProblems(built[name].pkg, name, version), ...packageExportProblems(built[name].pkg, disk)].join('; '));
  }
  // npm pack: each package packs, to exactly the files on disk; its sizes are printed (gzipped tarball, unpacked, files)
  {
    const broken = await mkdtemp(join(tmpdir(), 'affine-pack-'));
    let fixture;
    try { await writeFile(join(broken, 'package.json'), '{ "name": '); fixture = await packDry(broken); } finally { rmSync(broken, { recursive: true, force: true }); }
    check(fixture.ok === false && fixture.error, 'packages: npm pack on a broken package.json fails, on a fixture', `the fixture packed: ${JSON.stringify(fixture)}`);
    for (const name of PACKAGES) {
      const r = await packDry(built[name].dir);
      const lost = r.ok ? built[name].disk.filter((p) => !r.files.includes(p)) : [];
      check(r.ok && !lost.length && r.files.length === r.count, `${name}: npm pack --dry-run succeeds and packs every file: ${r.ok ? `${(r.size / 1024).toFixed(0)} KB gzipped, ${(r.unpacked / 1024).toFixed(0)} KB unpacked, ${r.count} files` : r.error}`, lost.length ? `not packed: ${lost.slice(0, 5).join(', ')}: the package.json files list drops them` : r.error ?? 'npm pack failed');
    }
  }
  // a page resolves through the runtime's export names: its define import and its stylesheet links, and every define file and stylesheet the package holds
  {
    const runtime = built['kit'];
    const page = `<link rel="stylesheet" href="@affine-ui/tokens/reset.css"><link rel="stylesheet" href="@affine-ui/tokens/geometry.css"><link rel="stylesheet" href="@affine-ui/tokens/color.css"><link rel="stylesheet" href="@affine-ui/tokens/motion.css"><link rel="stylesheet" href="@affine-ui/kit/components/button/button.css"><script type="module">import '@affine-ui/kit/components/button/button.define.js'; import { signal } from '@affine-ui/kit/core/signals.js';</script>`;
    const specs = [...page.matchAll(/(?:href|from|import)\s*=?\s*["']@affine-ui\/(tokens|kit)\/([^"']+)["']/g)].map((m) => [m[1], `./${m[2]}`]);
    const unresolved = (pkgs, list) => list.filter(([f, s]) => { const t = resolveExport(pkgs[f].pkg, s); return !t || !pkgs[f].disk.includes(t); });
    const both = { tokens: built.tokens, kit: runtime };
    const reachable = ['tokens', 'kit'].flatMap((f) => built[f].disk.filter((p) => /\.(css|js)$/.test(p)).map((p) => [f, `./${p}`]));
    const lost = unresolved(both, [...specs, ...reachable]);
    const noComponents = { ...both, kit: { ...runtime, pkg: { exports: { ...runtime.pkg.exports } } } }; delete noComponents.kit.pkg.exports['./components/*'];
    const renamed = { ...both, tokens: { ...built.tokens, pkg: { exports: { ...built.tokens.pkg.exports, './geometry.css': './tokens.length.css' } } } };
    check(specs.length === 7 && !lost.length && unresolved(noComponents, specs).length > 0 && unresolved(renamed, specs).length > 0, `@affine-ui/tokens and @affine-ui/kit: a page's seven imports and links resolve through the exports of the two packages, as does each of the ${reachable.length} scripts and stylesheets they hold (a fixture without ./components/* or with a token file renamed does not)`, `${specs.length} imports read; not resolved: ${lost.slice(0, 5).map(([f, s]) => `${f} ${s}`).join(', ')}`);
    // every define file bundles from the package alone: each relative import lands inside it
    const defines = runtime.disk.filter((p) => p.endsWith('.define.js'));
    const bundleErrors = async (dir, entries) => { const r = await (await esbuild()).build({ entryPoints: entries.map((e) => join(dir, e)), bundle: true, write: false, outdir: join(dir, '.out'), format: 'esm', logLevel: 'silent', absWorkingDir: dir }).catch((e) => e); return r.errors?.map((e) => e.text) ?? []; };
    const lone = await mkdtemp(join(tmpdir(), 'affine-bundle-'));
    let fixErrors;
    try { await writeFile(join(lone, 'a.define.js'), "import './gone.js';\n"); fixErrors = await bundleErrors(lone, ['a.define.js']); } finally { rmSync(lone, { recursive: true, force: true }); }
    const errors = await bundleErrors(runtime.dir, defines);
    check(fixErrors.length > 0 && !errors.length && defines.length > 0 && defines.length === sources.filter((f) => /^kit\/.+\.define\.js$/.test(f) && !f.startsWith('kit/test/')).length, `@affine-ui/kit: each of its ${defines.length} define files bundles from the package alone, and a fixture that imports a missing file does not`, errors.slice(0, 3).join('; ') || `fixture errors ${fixErrors.length}, define files ${defines.length}`);
  }
  // JSX for a page with its own build (J4, D128): esbuild bundles one .jsx file through the built package.json, classic (jsxFactory h) and automatic (jsxImportSource @affine-ui/kit), and core/jsx.js is in the output
  {
    const runtime = built['kit'];
    const fixture = 'import { h, Fragment } from "@affine-ui/kit/core/jsx.js";\nexport const view = <><ui-button disabled={true} on:my-event={() => 1} prop:value="a">Go</ui-button></>;\n';
    const bundleJsx = async (mode, patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-jsx-'));
      try {
        await cp(runtime.dir, join(tmp, 'node_modules/@affine-ui/kit'), { recursive: true });
        if (patch) { const f = join(tmp, 'node_modules/@affine-ui/kit/package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); patch(pk); await writeFile(f, JSON.stringify(pk)); }
        await writeFile(join(tmp, 'page.jsx'), mode !== 'classic' ? fixture.split('\n').slice(1).join('\n') : fixture);
        const opts = mode === 'automatic' || mode === 'dev' ? { jsx: 'automatic', jsxImportSource: '@affine-ui/kit', ...(mode === 'dev' ? { jsxDev: true } : {}) } : { jsx: 'transform', jsxFactory: 'h', jsxFragment: 'Fragment' };
        const r = await (await esbuild()).build({ entryPoints: [join(tmp, 'page.jsx')], bundle: true, write: false, metafile: true, format: 'esm', logLevel: 'silent', absWorkingDir: tmp, ...opts }).catch((e) => ({ errors: e.errors ?? [{ text: String(e.message) }], metafile: { inputs: {} } }));
        return { errors: (r.errors ?? []).map((e) => e.text), inputs: Object.keys(r.metafile.inputs), text: r.outputFiles?.[0]?.text ?? '' };
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const results = {};
    for (const mode of ['classic', 'automatic', 'dev']) results[mode] = await bundleJsx(mode, null);
    const without = await bundleJsx('automatic', (pk) => { delete pk.exports['./jsx-runtime']; });
    const withoutDev = await bundleJsx('dev', (pk) => { delete pk.exports['./jsx-dev-runtime']; });
    const sound = (r) => !r.errors.length && r.inputs.some((i) => i.endsWith('core/jsx.js')) && r.text.includes('on:my-event') && r.text.includes('prop:value');
    check(sound(results.classic) && sound(results.automatic) && results.automatic.inputs.some((i) => i.endsWith('core/jsx-runtime.js')) && without.errors.length > 0 && sound(results.dev) && results.dev.inputs.some((i) => i.endsWith('jsx-dev-runtime.js')) && withoutDev.errors.length > 0, '@affine-ui/kit: a .jsx page bundles through the built package.json in classic mode (jsxFactory h) and in automatic mode (jsxImportSource @affine-ui/kit, which reads ./jsx-runtime, the one extensionless alias a compiler forces) and in development mode (esbuild jsxDev, which reads ./jsx-dev-runtime), keeping prop: and on: names and core/jsx.js; with ./jsx-runtime or ./jsx-dev-runtime removed from exports its mode fails (fixtures)', `classic: ${results.classic.errors.join('; ') || 'ok'}; automatic: ${results.automatic.errors.join('; ') || 'ok'}; dev: ${results.dev.errors.join('; ') || 'ok'}; without the exports: ${without.errors.length} and ${withoutDev.errors.length} errors`);
  }
  // JSX element types (J5, D128): the catalog package's jsx.d.ts, reached by its export name from an installed copy of both packages, under TypeScript (a devDependency; nothing at run time reads it), in both JSX modes.
  // One good file has no error; each bad file has exactly one error, with its code and the token it names (a nonzero exit alone would pass if the types did not resolve and every file failed for that). Each mutation of the package turns the line red.
  {
    const tscPath = at('node_modules/.bin/tsc');
    const typeText = await readFile(join(built['catalog'].dir, 'jsx.d.ts'), 'utf8').catch(() => '');
    const items = (await index()).items.filter((it) => ['components', 'blocks', 'shells'].includes(it.layer));
    const tagsOf = (text) => [...text.matchAll(/^ {4}"((?:ui|block|shell)-[a-z0-9-]+)": /gm)].map((m) => m[1]);
    const sameTags = (text) => { const have = tagsOf(text), want = items.map((it) => it.key); return have.length === want.length && want.every((t, i) => have[i] === t) && new Set(have).size === have.length; };
    // The good files: every kind of key once. `signal` is a literal, since signals.js has no types of its own.
    const sig = 'const open = { value: false, peek: () => false };\n';
    const goodAuto = `${sig}export const a = <ui-select name="x" value="a" disabled={open} on:change={(e) => e.type} onInput={(e) => e.target} prop:value={open.value ? 'a' : 'b'} aria-label="x" data-foo="1" tabindex={0}><ui-option value="a">A</ui-option></ui-select>;\nexport const b = <ui-button variant="primary" size="sm" ref={(el) => { el.focus(); }}>Go</ui-button>;\nexport const c = <div class="x" anything="1"><block-composer on:submit={() => 1} onSubmit={[() => 1, { once: true }]} /></div>;\nexport const d = <><svg viewBox="0 0 1 1"><path d="M0" /></svg></>;\nexport const e = <ui-input form="f" aria-label="x" />;\n`;
    const goodClassic = `import { h, Fragment, For, mount } from '@affine-ui/kit/core/jsx.js';\nconst items = [{ id: 1 }];\nexport const a = <><ui-select value="a" /><For each={items} key={(i) => i.id}>{(i, n) => <li>{i.id}{n.value}</li>}</For></>;\nexport const b = h('ui-select', { value: 'a' }, 'x');\nmount(a, document.body);\n`;
    const head = "import { h, Fragment } from '@affine-ui/kit/core/jsx.js';\n";
    // [file, source, TS code, a token the message holds, mode]
    const bad = [
      ['unknown-prop', 'export const x = <ui-select nope="1" />;', 'TS2322', 'nope', 'automatic'],
      ['enum', 'export const x = <ui-button variant="loud" />;', 'TS2322', '"loud"', 'automatic'],
      ['boolean', 'export const x = <ui-select disabled="yes" />;', 'TS2322', 'boolean', 'automatic'],
      ['tag', 'export const x = <ui-selct />;', 'TS2339', 'ui-selct', 'automatic'],
      ['prop-function', 'export const x = <ui-select prop:value={() => "x"} />;', 'TS2322', '() => string', 'automatic'],
      ['event', 'export const x = <block-composer on:submti={() => 1} />;', 'TS2322', 'on:submti', 'automatic'],
      ['form-on-a-surface', 'export const x = <ui-card form="f" />;', 'TS2322', 'form', 'automatic'],
      ['classic-tag', `${head}export const x = <ui-selct />;`, 'TS2339', 'ui-selct', 'classic'],
      ['classic-h', `${head}export const x = h('ui-select', { nope: 1 });`, 'TS2769', 'No overload', 'classic'],
    ];
    const run = async (patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-tsc-'));
      try {
        for (const name of PACKAGES) await cp(built[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        if (patch) await patch(join(tmp, 'node_modules'));
        const problems = [];
        for (const mode of ['automatic', 'classic', 'dev']) {
          const files = { [`good-${mode}.tsx`]: mode === 'classic' ? goodClassic : goodAuto, ...Object.fromEntries(bad.filter((b) => b[4] === mode).map((b) => [`${b[0]}.tsx`, b[1]])) };
          for (const [f, text] of Object.entries(files)) await writeFile(join(tmp, f), text);
          const options = { strict: true, noEmit: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', lib: ['es2022', 'dom'], types: ['@affine-ui/catalog/jsx.d.ts'], skipLibCheck: false, ...(mode !== 'classic' ? { jsx: mode === 'dev' ? 'react-jsxdev' : 'react-jsx', jsxImportSource: '@affine-ui/kit' } : { jsx: 'react', jsxFactory: 'h', jsxFragmentFactory: 'Fragment' }) };
          await writeFile(join(tmp, `tsconfig-${mode}.json`), JSON.stringify({ compilerOptions: options, files: Object.keys(files) }));
          const r = spawnSync(tscPath, ['-p', `tsconfig-${mode}.json`, '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
          if (r.error) { problems.push(`${mode}: tsc did not run: ${r.error.message}`); continue; }
          const errors = (r.stdout + r.stderr).split('\n').filter((l) => /^\S.*\(\d+,\d+\): error TS\d+/.test(l) || /^error TS\d+/.test(l));
          const of = (f) => errors.filter((l) => l.startsWith(`${f}(`));
          if (errors.some((l) => !Object.keys(files).some((f) => l.startsWith(`${f}(`)))) problems.push(`${mode}: an error outside the fixtures: ${errors.find((l) => !Object.keys(files).some((f) => l.startsWith(`${f}(`)))}`);
          if (of(`good-${mode}.tsx`).length) problems.push(`good-${mode}.tsx: ${of(`good-${mode}.tsx`)[0]}`);
          for (const b of bad.filter((x) => x[4] === mode)) { const e = of(`${b[0]}.tsx`); if (e.length !== 1 || !e[0].includes(` ${b[2]}:`) || !e[0].includes(b[3])) problems.push(`${b[0]}.tsx: wanted one ${b[2]} naming ${b[3]}, got ${e.length ? e.join(' | ').slice(0, 200) : 'no error'}`); }
        }
        return problems;
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const editTypes = (fn) => async (nm) => { const f = join(nm, '@affine-ui/catalog/jsx.d.ts'); await writeFile(f, fn(await readFile(f, 'utf8'))); };
    const mutations = [
      ['a tag dropped (ui-select)', editTypes((t) => t.replace(/^ {4}"ui-select": [\s\S]*?\n {4}\};\n/m, ''))],
      ['an enum widened to string (ui-button variant)', editTypes((t) => t.replace(/variant\?: Live<[^;]+>;/, 'variant?: Live<string>;'))],
      ['a boolean widened to string (disabled)', editTypes((t) => t.replaceAll('\n      disabled?: Live<boolean>;', '\n      disabled?: Live<string>;'))],
      ['an index signature on the intrinsic tags', editTypes((t) => t.replace('interface Kit {', 'interface Kit {\n    [tag: `ui-${string}`]: Global;'))],
      ['the event keys opened (on:${string})', editTypes((t) => t.replace('type Open = {', 'type Open0 = {').replace('interface Global {', 'interface Global {\n    [name: `on:${string}`]: any;'))],
      ['the h() declaration dropped', editTypes((t) => t.replace("export function h<K extends keyof JSX.IntrinsicElements>", "export function h0<K extends keyof JSX.IntrinsicElements>"))],
      ['the form attribute dropped from the form controls', editTypes((t) => t.replaceAll(' & { form?: Live<string> }', ''))],
      ['the ./jsx.d.ts export removed', async (nm) => { const f = join(nm, '@affine-ui/catalog/package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); delete pk.exports['./jsx.d.ts']; await writeFile(f, JSON.stringify(pk)); }],
    ];
    let have = null, real = [], reds = [];
    if (existsSync(tscPath) && typeText) {
      real = await run(null);
      for (const [what, patch] of mutations) reds.push([what, (await run(patch)).length]);
    }
    const quiet = ['catalog', 'runtime'].every((k, i) => { const pk = built[i ? 'kit' : 'catalog'].pkg; return !JSON.stringify(pk).includes('typescript'); });
    have = typeText ? tagsOf(typeText) : [];
    const dropped = typeText.replace(/^ {4}"ui-select": [\s\S]*?\n {4}\};\n/m, '');
    const unmutated = reds.filter(([, n]) => !n).map(([w]) => w);
    check(existsSync(tscPath) && !!typeText && !real.length && !unmutated.length && sameTags(typeText) && !sameTags(dropped) && quiet && have.length === items.length, `@affine-ui/catalog: jsx.d.ts holds exactly the ${items.length} tags of the components, blocks and shells (no private tag, no pattern), and TypeScript ${existsSync(tscPath) ? 'reads it by its export name from an installed copy of both packages' : ''} in both JSX modes: one good file per mode has no error and each of ${bad.length} bad files has exactly its one error (an unknown prop, form on a surface, an enum value, a boolean, an unknown tag, a function for prop:, on:submti, h() with an unknown prop); each of ${mutations.length} mutations of the package turns it red (a tag dropped, form dropped, an enum or a boolean widened, an index signature on the tags, on:\${string} opened, h() dropped, ./jsx unexported); neither package.json names typescript`, !existsSync(tscPath) ? 'node_modules/.bin/tsc is missing: run npm ci (typescript is a devDependency, J5)' : !typeText ? 'dist/packages/catalog/jsx.d.ts is missing: npm run build' : `${real.slice(0, 4).join('; ')}${unmutated.length ? `; not red under: ${unmutated.join(', ')}` : ''}${sameTags(typeText) ? '' : `; the tags differ from the index (${have.length} against ${items.length})`}${quiet ? '' : '; a package.json names typescript'}`);
  }
  // Element types (D137): the kit's elements.d.ts (an interface per tag and HTMLElementTagNameMap) and react.d.ts (React 19's JSX.IntrinsicElements), read from installed copies of the three packages under TypeScript and @types/react (devDependencies; nothing at run time).
  // One good file per kind has no error; each bad file has exactly one, with its code and a token it names; each mutation of the generated files turns the line red.
  {
    const tscPath = at('node_modules/.bin/tsc'), reactTypes0 = at('node_modules/@types/react'), csstype = at('node_modules/csstype');
    const elementsText = await readFile(join(built['kit'].dir, 'elements.d.ts'), 'utf8').catch(() => ''), reactText = await readFile(join(built['kit'].dir, 'react.d.ts'), 'utf8').catch(() => '');
    const items = (await index()).items.filter((it) => ['components', 'blocks', 'shells'].includes(it.layer));
    const mapTags = (text) => [...(/interface HTMLElementTagNameMap \{([\s\S]*?)\n  \}/.exec(text)?.[1] ?? '').matchAll(/"([a-z-]+)": /g)].map((m) => m[1]);
    const intrinsic = (text) => [...(/interface IntrinsicElements \{([\s\S]*?)\n    \}\n  \}\n\}/.exec(text)?.[1] ?? '').matchAll(/^ {6}"([a-z-]+)": El</gm)].map((m) => m[1]);
    const sameList = (have, want) => have.length === want.length && want.every((w, i) => have[i] === w);
    const wantTags = items.map((it) => it.key);
    const goodDom = "const b = document.createElement('ui-button');\nb.variant = 'primary'; b.disabled = true;\nconst s = document.querySelector('ui-select');\nif (s) { s.value = 'a'; const d: boolean = s.disabled; void d; }\nconst c = document.createElement('block-composer'); void c;\nconst p = document.createElement('div'); p.title = 'x';\nexport {};\n";
    const goodReact = "import type { ReactElement } from 'react';\nexport const a: ReactElement = <div className=\"x\" aria-label=\"y\"><ui-button variant=\"primary\" disabled>Go</ui-button><ui-select value=\"a\" name=\"n\" class=\"z\" /><block-composer /></div>;\n";
    const bad = [
      ['dom-tag', "export const x: HTMLElementTagNameMap['ui-selct'] = null as never;", 'TS2339', 'ui-selct', 'dom'],
      ['dom-enum', "document.createElement('ui-button').variant = 'loud';\nexport {};", 'TS2322', 'loud', 'dom'],
      ['dom-boolean', "document.createElement('ui-select').disabled = 'yes';\nexport {};", 'TS2322', 'boolean', 'dom'],
      ['dom-unknown-prop', "document.createElement('ui-button').nope;\nexport {};", 'TS2339', 'nope', 'dom'],
      ['dom-other-tag-prop', "document.createElement('ui-select').variant;\nexport {};", 'TS2339', 'variant', 'dom'],
      ['react-unknown-attribute', "export const x = <ui-button nope=\"1\" />;", 'TS2322', 'nope', 'react'],
      ['react-enum', "export const x = <ui-button variant=\"loud\" />;", 'TS2322', 'loud', 'react'],
      ['react-boolean', "export const x = <ui-select disabled=\"yes\" />;", 'TS2322', 'boolean', 'react'],
      ['react-tag', "export const x = <ui-selct />;", 'TS2339', 'ui-selct', 'react'],
    ];
    const run = async (patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-elements-'));
      try {
        for (const name of PACKAGES) await cp(built[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        await cp(reactTypes0, join(tmp, 'node_modules/@types/react'), { recursive: true }); await cp(csstype, join(tmp, 'node_modules/csstype'), { recursive: true });
        if (patch) await patch(join(tmp, 'node_modules/@affine-ui/kit'));
        const problems = [];
        for (const mode of ['dom', 'react']) {
          const files = { [`good-${mode}.${mode === 'dom' ? 'ts' : 'tsx'}`]: mode === 'dom' ? goodDom : goodReact, ...Object.fromEntries(bad.filter((b) => b[4] === mode).map((b) => [`${b[0]}.${mode === 'dom' ? 'ts' : 'tsx'}`, b[1]])) };
          for (const [f, text] of Object.entries(files)) await writeFile(join(tmp, f), text);
          const types = mode === 'dom' ? ['@affine-ui/kit/elements.d.ts'] : ['@affine-ui/kit/elements.d.ts', '@affine-ui/kit/react.d.ts'];
          await writeFile(join(tmp, `tsconfig-${mode}.json`), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, moduleResolution: 'bundler', module: 'esnext', target: 'es2022', lib: ['es2022', 'dom'], types, skipLibCheck: false, ...(mode === 'react' ? { jsx: 'react-jsx', jsxImportSource: 'react' } : {}) }, files: Object.keys(files) }));
          const r = spawnSync(tscPath, ['-p', `tsconfig-${mode}.json`, '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
          if (r.error) { problems.push(`${mode}: tsc did not run: ${r.error.message}`); continue; }
          const errors = (r.stdout + r.stderr).split('\n').filter((l) => /^\S.*\(\d+,\d+\): error TS\d+/.test(l) || /^error TS\d+/.test(l));
          const names = Object.keys(files), of = (f) => errors.filter((l) => l.startsWith(`${f}(`));
          const outside = errors.find((l) => !names.some((f) => l.startsWith(`${f}(`)));
          if (outside) problems.push(`${mode}: an error outside the fixtures: ${outside.slice(0, 200)}`);
          const goodName = names[0];
          if (of(goodName).length) problems.push(`${goodName}: ${of(goodName)[0].slice(0, 200)}`);
          for (const b of bad.filter((x) => x[4] === mode)) { const e = of(`${b[0]}.${mode === 'dom' ? 'ts' : 'tsx'}`); if (e.length !== 1 || !e[0].includes(` ${b[2]}:`) || !e[0].includes(b[3])) problems.push(`${b[0]}: wanted one ${b[2]} naming ${b[3]}, got ${e.length ? e.join(' | ').slice(0, 200) : 'no error'}`); }
        }
        return problems;
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const edit = (file, fn) => async (kit) => { const f = join(kit, file); await writeFile(f, fn(await readFile(f, 'utf8'))); };
    const mutations = [
      ['a tag dropped from HTMLElementTagNameMap (ui-select)', edit('elements.d.ts', (x) => x.replace(/^ {4}"ui-select": [^\n]*\n/m, ''))],
      ['an enum widened to string (ui-button variant)', edit('elements.d.ts', (x) => x.replace(/(interface UiButtonElement[\s\S]*?\n  variant: )[^;]+;/, '$1string;'))],
      ['a boolean widened to string (ui-select disabled)', edit('elements.d.ts', (x) => x.replace(/(interface UiSelectElement[\s\S]*?\n  disabled: )boolean;/, '$1string;'))],
      ['the map made open (an index signature)', edit('elements.d.ts', (x) => x.replace('interface HTMLElementTagNameMap {', 'interface HTMLElementTagNameMap {\n    [tag: `ui-${string}`]: HTMLElement;'))],
      ['a tag dropped from the React elements (ui-select)', edit('react.d.ts', (x) => x.replace(/^ {6}"ui-select": El<UiSelectElement, \{[\s\S]*?\n {6}\}>;\n/m, ''))],
      ['an enum widened in React (ui-button variant)', edit('react.d.ts', (x) => x.replace(/(El<UiButtonElement, \{[\s\S]*?\n {8}variant\?: )[^;]+;/, '$1string;'))],
      ['a boolean widened in React (ui-select disabled)', edit('react.d.ts', (x) => x.replace(/(El<UiSelectElement, \{[\s\S]*?\n {8}disabled\?: )boolean;/, '$1string;'))],
      ['an index signature on React\'s intrinsic elements', edit('react.d.ts', (x) => x.replace('interface IntrinsicElements {', 'interface IntrinsicElements {\n      [tag: `ui-${string}`]: any;'))],
      ['the ./elements.d.ts export removed', async (kit) => { const f = join(kit, 'package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); delete pk.exports['./elements.d.ts']; await writeFile(f, JSON.stringify(pk)); }],
    ];
    let real = [], reds = [];
    const ready = existsSync(tscPath) && existsSync(reactTypes0) && existsSync(csstype) && elementsText && reactText;
    if (ready) { real = await run(null); for (const [what, patch] of mutations) reds.push([what, (await run(patch)).length]); }
    const unmutated = reds.filter(([, n]) => !n).map(([w]) => w);
    const dropped = elementsText.replace(/^ {4}"ui-select": [^\n]*\n/m, '');
    check(ready && !real.length && !unmutated.length && sameList(mapTags(elementsText), wantTags) && !sameList(mapTags(dropped), wantTags) && sameList(intrinsic(reactText), wantTags) && !JSON.stringify(built['kit'].pkg).includes('typescript'), `@affine-ui/kit: elements.d.ts maps each of the ${wantTags.length} tags of the components, blocks and shells (no private tag, no pattern) in HTMLElementTagNameMap, react.d.ts gives React 19 the same ${wantTags.length}, and TypeScript with @types/react reads both from an installed copy of the three packages by their export names: a good file per kind has no error and each of ${bad.length} bad files has exactly its one error (an unknown tag, an enum value, a boolean, an unknown property, another tag's property, an unknown attribute); each of ${mutations.length} mutations (a tag, an enum or a boolean widened, an open index signature, the export gone) turns it red`, !ready ? 'node_modules/.bin/tsc, @types/react or the built elements.d.ts and react.d.ts is missing: npm ci and npm run build' : `${real.slice(0, 4).join('; ')}${unmutated.length ? `; not red under: ${unmutated.join(', ')}` : ''}${sameList(mapTags(elementsText), wantTags) ? '' : `; the map holds ${mapTags(elementsText).length} tags, the index ${wantTags.length}`}${sameList(intrinsic(reactText), wantTags) ? '' : `; react.d.ts holds ${intrinsic(reactText).length}`}`);
  }
  // sideEffects, as the package's own consumer meets it (L-211): a bundler resolving `@affine-ui/kit/...` keeps a define import only where package.json says the file has effects; without the glob it bundles the import to nothing and the tag is never registered
  {
    const runtime = built['kit'];
    // Every define file the package holds, each bundled alone as a consumer's page would import it: the tag its own `define('tag', …)` names must be registered in the bundle (components, blocks, shells, private components, patterns with a define: all 60).
    const defineFiles = runtime.disk.filter((p) => p.endsWith('.define.js')).sort();
    const tagOf = async (f) => (/\bdefine\(\s*['"]([a-z][a-z0-9-]*)['"]/.exec(await readFile(join(runtime.dir, f), 'utf8')) ?? [])[1];
    const bundled = async (patch) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-consumer-'));
      const out = {};
      try {
        await cp(runtime.dir, join(tmp, 'node_modules/@affine-ui/kit'), { recursive: true });
        if (patch) { const f = join(tmp, 'node_modules/@affine-ui/kit/package.json'); const pk = JSON.parse(await readFile(f, 'utf8')); patch(pk); await writeFile(f, JSON.stringify(pk)); }
        const es = await esbuild();
        for (const [k, f] of defineFiles.entries()) {
          await writeFile(join(tmp, `page${k}.js`), `import '@affine-ui/kit/${f}';\n`);
          const r = await es.build({ entryPoints: [join(tmp, `page${k}.js`)], bundle: true, write: false, format: 'esm', logLevel: 'silent', absWorkingDir: tmp }).catch((e) => ({ outputFiles: [{ text: `error: ${e.message}` }] }));
          out[f] = r.outputFiles[0].text;
        }
      } finally { rmSync(tmp, { recursive: true, force: true }); }
      return out;
    };
    const tags = Object.fromEntries(await Promise.all(defineFiles.map(async (f) => [f, await tagOf(f)])));
    // A tag is registered in a bundle when it calls customElements and names the tag, in either quote (the `&&` binds first: the old line let a bare mention of the tag count).
    const registers = (text, tag) => /customElements/.test(text) && (text.includes(`"${tag}"`) || text.includes(`'${tag}'`));
    const silent = (texts) => defineFiles.filter((f) => !tags[f] || !registers(texts[f], tags[f]));
    check(registers('customElements.define("ui-x", X)', 'ui-x') && registers("customElements.define('ui-x', X)", 'ui-x') && !registers('const tag = "ui-x"', 'ui-x') && !registers("const tag = 'ui-x'", 'ui-x') && !registers('customElements.define("ui-y", Y)', 'ui-x'), '@affine-ui/kit: a bundle registers a tag only when it calls customElements and names that tag (a bare mention of the tag, or another tag registered, does not count: fixtures)', 'the registers rule of the sideEffects line is wrong: `&&` and `||` need their parentheses');
    // The two patches fixtures make to package.json's sideEffects; a package whose sideEffects is not a list (true, missing) is a FAIL line below, not a TypeError that ends the check.
    const effects = (pk) => (Array.isArray(pk.sideEffects) ? pk.sideEffects : []);
    const narrow = (pk) => { pk.sideEffects = effects(pk).map((g) => (/define/.test(g) ? './components/**/*.define.js' : g)); }, drop = (pk) => { pk.sideEffects = effects(pk).filter((g) => !/define/.test(g)); };
    const notAList = [true, undefined, 'x', {}].map((v) => { const pk = { sideEffects: v }; try { narrow(pk); drop(pk); return Array.isArray(pk.sideEffects); } catch { return false; } });
    const real = await bundled(null), narrowed = await bundled(narrow), noGlob = await bundled(drop);
    check(notAList.every(Boolean) && Array.isArray(runtime.pkg.sideEffects), '@affine-ui/kit: the sideEffects patches of the next line take a package.json whose sideEffects is not a list (true, missing, a string, an object) without throwing, and the built one is a list (fixtures)', `the built package.json has sideEffects ${JSON.stringify(runtime.pkg.sideEffects)}, which is not a list${notAList.every(Boolean) ? '' : '; a patch threw on a non-list'}`);
    const kinds = new Set(defineFiles.map((f) => f.split('/')[0]));
    check(defineFiles.length > 50 && ['components', 'blocks', 'shells'].every((k) => kinds.has(k)) && !silent(real).length && silent(narrowed).length > 0 && silent(noGlob).length === defineFiles.length, `@affine-ui/kit: a bundler that resolves each of the ${defineFiles.length} define files (${[...kinds].join(', ')}) through the built package.json keeps the import and registers its tag, and one whose sideEffects lacks the define glob, or is narrowed to ./components/, bundles some or all of them to nothing (fixtures)`, `${silent(real).length ? `no tag registered by ${silent(real).slice(0, 4).join(', ')}: sideEffects in packages/kit/package.json lacks ./**/*.define.js` : `the fixtures left the tags registered (${silent(narrowed).length} lost with the glob narrowed, ${silent(noGlob).length} with it gone), so the line cannot fail`}`);
  }
  // the catalog package: its registries import from their own folder, and its validator bin runs on a sample and a counter-example
  {
    const cat = built['catalog'];
    const runNode = (args, input, cwd = cat.dir) => spawnSync(process.execPath, args, { cwd, input, encoding: 'utf8' });
    const good = runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-button>Save</ui-button>'), badRun = runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-nothing></ui-nothing>');
    const alone = await mkdtemp(join(tmpdir(), 'affine-bin-'));
    let noCatalog;
    try { await mkdir(join(alone, 'bin')); await cp(join(cat.dir, 'bin/validate.mjs'), join(alone, 'bin/validate.mjs')); noCatalog = runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-button>Save</ui-button>', alone); } finally { rmSync(alone, { recursive: true, force: true }); }
    check(good.status === 0 && /0 errors/.test(good.stdout) && /catalog\.json/.test(good.stdout) && badRun.status === 1 && /unknown-tag/.test(badRun.stdout) && noCatalog.status === 2, '@affine-ui/catalog: bin/validate.mjs, run from the package folder, passes a button (exit 0), refuses an unknown tag (exit 1, unknown-tag) and, with no catalog.json beside it, cannot run (exit 2)', `exits ${good.status}, ${badRun.status}, ${noCatalog.status}; ${good.stdout.split('\n')[0]}; ${badRun.stdout.split('\n')[0]}`);
    // The installed bin's own messages (L-212): no --fresh, no lib.mjs path, a catalog that is not JSON is said so; the repo's validator is unchanged.
    {
      const alone = await mkdtemp(join(tmpdir(), 'affine-binmsg-'));
      try {
        await mkdir(join(alone, 'bin')); await cp(join(cat.dir, 'bin/validate.mjs'), join(alone, 'bin/validate.mjs'));
        const run = (args) => runNode(['bin/validate.mjs', ...args], '<ui-button>Save</ui-button>', alone);
        const fresh = run(['--fragment', '--fresh', '-']), none = run(['--fragment', '-']);
        await writeFile(join(alone, 'catalog.json'), '{ not json');
        const junk = run(['--fragment', '-']);
        const repoFresh = spawnSync(process.execPath, [at('scripts/validate.mjs'), '--fragment', '--fresh', '-'], { cwd: root, input: '<ui-button>Save</ui-button>', encoding: 'utf8' });
        const said = (r, text) => r.status === 2 && r.stdout.includes(text);
        check(said(fresh, 'affine-ui-validate has no --fresh: it reads catalog.json beside bin/') && said(none, 'cannot read the catalog: catalog.json is missing beside bin/. Reinstall @affine-ui/catalog.') && !/lib\.mjs/.test(none.stdout) && said(junk, 'cannot read the catalog: catalog.json is not valid JSON') && repoFresh.status === 0 && /the manifests\)/.test(repoFresh.stdout), '@affine-ui/catalog: the installed bin says "no --fresh" for --fresh, "catalog.json is missing beside bin/" for a missing catalog (no lib.mjs path) and "is not valid JSON" for a broken one, each with exit 2, and the repo validator still reads the manifests for --fresh', `fresh ${fresh.status} ${fresh.stdout.slice(0, 120)}; missing ${none.status} ${none.stdout.slice(0, 160)}; broken ${junk.status} ${junk.stdout.slice(0, 120)}; repo --fresh ${repoFresh.status}`);
      } finally { rmSync(alone, { recursive: true, force: true }); }
    }
    // A catalog the bin cannot read, or that is not one (L-213): its own message, exit 2, never a stack or the repo's "Run npm run build".
    {
      const alone = await mkdtemp(join(tmpdir(), 'affine-bincat-'));
      try {
        await mkdir(join(alone, 'bin')); await cp(join(cat.dir, 'bin/validate.mjs'), join(alone, 'bin/validate.mjs'));
        const run = () => runNode(['bin/validate.mjs', '--fragment', '-'], '<ui-button>Save</ui-button>', alone), file = join(alone, 'catalog.json');
        const got = [];
        await mkdir(file); got.push(['a folder', run(), 'catalog.json beside bin/ cannot be read (EISDIR). Reinstall @affine-ui/catalog.']); rmSync(file, { recursive: true });
        await writeFile(file, '{}'); chmodSync(file, 0o000);
        if (process.getuid?.() !== 0) got.push(['an unreadable file', run(), 'catalog.json beside bin/ cannot be read (EACCES). Reinstall @affine-ui/catalog.']);
        chmodSync(file, 0o644);
        for (const body of ['null', '{}', '[]', '{"components":3}']) { await writeFile(file, body); got.push([`a catalog holding ${body}`, run(), 'catalog.json is not a catalog. Reinstall @affine-ui/catalog.']); }
        const bad = got.filter(([, r, text]) => !(r.status === 2 && r.stdout.includes(`cannot read the catalog: ${text}`) && !/npm run build|--fresh|at |Error/.test(r.stdout))).map(([what, r]) => `${what}: exit ${r.status} ${r.stdout.slice(0, 120)}`);
        check(!bad.length, `@affine-ui/catalog: the installed bin says "cannot be read (<code>)" for a catalog.json that is a folder or unreadable and "is not a catalog" for one holding null, {}, [] or no components list, each with exit 2 and no stack or build hint (${got.length} fixtures)`, bad.join('; '));
      } finally { rmSync(alone, { recursive: true, force: true }); }
    }
    // the bin runs as an executable (npm links a bin by its shebang and sets its mode), not only as `node bin/validate.mjs` (L-211)
    {
      const asBin = async (strip) => {
        const tmp = await mkdtemp(join(tmpdir(), 'affine-exec-'));
        try {
          await cp(cat.dir, tmp, { recursive: true });
          const f = join(tmp, 'bin/validate.mjs'), text = await readFile(f, 'utf8');
          if (strip) await writeFile(f, text.replace(/^#![^\n]*\n/, ''));
          chmodSync(f, 0o755);
          const r = spawnSync(f, ['--fragment', '-'], { cwd: tmp, input: '<ui-button>Save</ui-button>', encoding: 'utf8', env: { ...process.env, PATH: `${dirname(process.execPath)}:${process.env.PATH}` } });
          return { first: text.split('\n')[0], status: r.status, out: r.stdout, error: r.error?.code };
        } finally { rmSync(tmp, { recursive: true, force: true }); }
      };
      const real = await asBin(false), bare = await asBin(true);
      check(real.first === '#!/usr/bin/env node' && real.status === 0 && /0 errors/.test(real.out) && bare.status !== 0, '@affine-ui/catalog: bin/validate.mjs starts #!/usr/bin/env node and, made executable and run by its path, validates a button; without its first line it does not run (a fixture)', `first line "${real.first}", exit ${real.status} ${real.error ?? ''}; without the shebang exit ${bare.status}: put #!/usr/bin/env node first in scripts/validate.mjs`);
    }
    // The catalog package as a consumer gets it (L-208): both tarballs packed and installed into a scratch project, offline, so nothing here reads dist/packages/ or the repo's .ts. Every line below reads `inst`.
    const inst = await mkdtemp(join(tmpdir(), 'affine-installed-'));
    const instRoot = join(inst, 'node_modules');
    let installError = '';
    try {
      const tarballs = [];
      for (const name of PACKAGES) {
        const p = spawnSync('npm', ['pack', built[name].dir, '--pack-destination', inst, '--ignore-scripts', '--json'], { encoding: 'utf8' });
        try { tarballs.push(join(inst, JSON.parse(p.stdout)[0].filename)); } catch { installError = `npm pack ${name}: ${(p.stderr || p.stdout).split('\n')[0]}`; }
      }
      if (!installError) {
        await writeFile(join(inst, 'package.json'), JSON.stringify({ name: 'scratch', private: true, type: 'module' }));
        const i = spawnSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', ...tarballs], { cwd: inst, encoding: 'utf8', timeout: 180000 });
        if (i.status !== 0) installError = `npm install: ${(i.stderr || i.stdout).split('\n').find((l) => l.trim()) ?? 'failed'}`;
      }
      const inCat = (...p) => join(instRoot, '@affine-ui', 'catalog', ...p), inRun = (...p) => join(instRoot, '@affine-ui', 'kit', ...p), inTok = (...p) => join(instRoot, '@affine-ui', 'tokens', ...p);
      const readJson = async (...p) => JSON.parse(await readFile(inCat(...p), 'utf8'));
      const repoCat = JSON.parse(await read('kit/catalog.json'));
      const wanted = catalogEntries(repoCat);
      // 1. a subprocess in the scratch project: the validator through its export name, the data files through theirs, the way a consumer imports them
      const probe = installError ? { error: installError } : (() => {
        const code = "const v = await import('@affine-ui/catalog/bin/validate.mjs'); const t = (await import('@affine-ui/kit/core/loader.data.js')).default; const a = await import('@affine-ui/kit/core/a2ui.js'); const c = (await import('node:fs')).readFileSync(new URL(import.meta.resolve('@affine-ui/catalog/catalog.json'))); const cat = JSON.parse(c); const r = v.validate('<ui-button>Save</ui-button>', cat, { fragment: true }), bad = v.validate('<ui-nothing></ui-nothing>', cat, { fragment: true }); console.log(JSON.stringify({ exports: Object.keys(v).sort(), loader: Object.keys(t).length, adapter: Object.keys(a), errors: r.errors.length, badErrors: bad.errors.map((e) => e.id) }));";
        const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: inst, encoding: 'utf8' });
        try { return JSON.parse(r.stdout); } catch { return { error: (r.stderr || 'no output').split('\n').find((l) => l.trim()) ?? 'no output' }; }
      })();
      const installedFiles = installError ? [] : (await readdir(inCat(), { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(inCat(), e.parentPath.split('\\').join('/')), e.name));
      const tsFiles = installedFiles.filter((p) => /\.(ts|mts|cts)$/.test(p) && p !== 'jsx.d.ts');
      check(!probe.error && !tsFiles.length && probe.exports.includes('parse') && probe.exports.includes('validate') && probe.exports.includes('report') && probe.errors === 0 && probe.badErrors.includes('unknown-tag') && probe.adapter.includes('createA2ui') && probe.loader > 55, `@affine-ui/catalog: installed from its tarball beside @affine-ui/kit (offline, in a scratch project) it holds no .ts file but the generated jsx.d.ts, and \`@affine-ui/catalog/validate\` imports in Node (${(probe.exports ?? []).join(', ')}), passes a button and refuses an unknown tag; \`@affine-ui/kit/core/loader.data.js\` (${probe.loader} tags) and \`@affine-ui/kit/core/a2ui.js\` import by their names`, probe.error ?? `${tsFiles.slice(0, 3).join(', ') || 'the probe disagreed'}: ${JSON.stringify(probe)}`);
      // 1b. the three packages as a consumer meets them (D137): the kit's exact dependency brought the tokens in; each export of the tokens resolves, by Node, to the file of that path; the catalog installed alone runs (its kit peer is optional)
      {
        const tokPkg = JSON.parse(await readFile(inTok('package.json'), 'utf8').catch(() => '{}'));
        const probeNode = (cwd, code) => spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd, encoding: 'utf8' });
        const sample = Object.keys(tokPkg.exports ?? {}).map((k) => (k.endsWith('/*') ? [k.replace('*', 'glass.css').replace('./groups/glass.css', './groups/control.css')] : [k])).flat();
        const got = installError ? { out: '' } : { out: probeNode(inst, `import { existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; const bad = []; for (const k of ${JSON.stringify(sample)}) { const u = import.meta.resolve('@affine-ui/tokens/' + k.slice(2)); if (!existsSync(fileURLToPath(u)) || !u.endsWith('/node_modules/@affine-ui/tokens/' + k.slice(2))) bad.push(k); } console.log(JSON.stringify({ n: ${sample.length}, bad }));`).stdout };
        let resolved = {}; try { resolved = JSON.parse(got.out); } catch { /* reported below */ }
        const kitDep = JSON.parse(await readFile(inRun('package.json'), 'utf8').catch(() => '{}')).dependencies ?? {};
        const alone = async (stripMeta) => {
          const dir = await mkdtemp(join(tmpdir(), 'affine-catalogalone-'));
          try {
            const src = stripMeta ? join(dir, 'src') : null;
            if (src) { await cp(built['catalog'].dir, src, { recursive: true }); const f = join(src, 'package.json'), pk = JSON.parse(await readFile(f, 'utf8')); delete pk.peerDependenciesMeta; await writeFile(f, JSON.stringify(pk)); }
            const pack = spawnSync('npm', ['pack', src ?? built['catalog'].dir, '--pack-destination', dir, '--ignore-scripts', '--json'], { encoding: 'utf8' });
            const tgz = join(dir, JSON.parse(pack.stdout)[0].filename), use = join(dir, 'use');
            await mkdir(use); await writeFile(join(use, 'package.json'), JSON.stringify({ name: 'scratch', private: true, type: 'module' }));
            const i = spawnSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', tgz], { cwd: use, encoding: 'utf8', timeout: 180000 });
            const hasKit = existsSync(join(use, 'node_modules/@affine-ui/kit'));
            const bin = i.status === 0 ? spawnSync(join(use, 'node_modules/.bin/affine-ui-validate'), ['--fragment', '-'], { input: '<ui-button>Save</ui-button>', encoding: 'utf8' }) : { status: null, stdout: '' };
            const mod = i.status === 0 ? probeNode(use, "const v = await import('@affine-ui/catalog/bin/validate.mjs'); console.log(typeof v.validate)") : { stdout: '' };
            return { installed: i.status === 0, hasKit, binOk: bin.status === 0 && /0 errors/.test(bin.stdout), modOk: mod.stdout.trim() === 'function' };
          } catch (e) { return { installed: false, hasKit: false, binOk: false, modOk: false, error: e.message }; } finally { rmSync(dir, { recursive: true, force: true }); }
        };
        const real = await alone(false), noMeta = await alone(true);
        check(!installError && resolved.n >= 8 && !(resolved.bad ?? ['x']).length && kitDep[packageName('tokens')] === version && existsSync(inTok('all.css')) && real.installed && !real.hasKit && real.binOk && real.modOk && !(noMeta.installed && !noMeta.hasKit), `@affine-ui/tokens: installed beside the kit (which depends on it at exactly ${version}) each of its ${resolved.n} exports, a wildcard by a sample, resolves in Node to the file of that path; @affine-ui/catalog installed alone, with no kit, runs its bin and imports its validator, and one packed without peerDependenciesMeta does not install alone (a fixture)`, installError || `${JSON.stringify(resolved)}; kit depends on ${JSON.stringify(kitDep)}; alone ${JSON.stringify(real)}; without the meta ${JSON.stringify(noMeta)}`);
      }
      // 2. the index
      const indexText = installError ? '{"items":[]}' : await readFile(inCat('index.json'), 'utf8');
      const idx = JSON.parse(indexText);
      const indexProblems = (index, keys) => {
        const have = index.items.map((i) => i.key), out = [];
        for (const k of keys) if (!have.includes(k)) out.push(`${k} is not in the index`);
        for (const k of have) if (!keys.includes(k)) out.push(`${k} is in the index and no registry`);
        for (const i of index.items) { if (!i.use?.trim()) out.push(`${i.key}: no use`); if (!i.example?.trim()) out.push(`${i.key}: no example`); if (!i.entry) out.push(`${i.key}: no entry file`); }
        // each item's props (attribute, type, values) and parts are the catalog entry's, read from its manifest props and children, not from the index's own derivation
        for (const i of index.items) {
          const w = wanted.find((x) => x.key === i.key);
          if (!w) continue;
          const props = (w.entry.props ?? []).filter((p) => propAttribute(p)), got = i.props ?? [];
          if (!!w.entry.props !== !!i.props || props.length !== got.length) out.push(`${i.key}: ${got.length} props where the catalog has ${props.length}`);
          else props.forEach((p, n) => {
            if (got[n].name !== propAttribute(p)) out.push(`${i.key}: prop ${n} is ${got[n].name}, the catalog's is ${propAttribute(p)}`);
            else if (got[n].type !== p.type) out.push(`${i.key}: ${got[n].name} has type ${got[n].type}, the catalog's is ${p.type}`);
            else if (JSON.stringify(got[n].values ?? null) !== JSON.stringify(p.values ?? null)) out.push(`${i.key}: ${got[n].name} has values ${JSON.stringify(got[n].values ?? null)}, the catalog's are ${JSON.stringify(p.values ?? null)}`);
          });
          const parts = w.entry.children.map((c) => c.part).filter(Boolean);
          if (JSON.stringify(i.parts) !== JSON.stringify(parts)) out.push(`${i.key}: parts ${JSON.stringify(i.parts)}, the catalog's are ${JSON.stringify(parts)}`);
        }
        return out;
      };
      const keys = wanted.map((w) => w.key), size = Buffer.byteLength(indexText);
      const untyped = { ...idx, items: idx.items.map((i) => (i.props ? { ...i, props: i.props.map(({ values, ...p }) => ({ ...p, type: 'string' })) } : i)) }, noParts = { ...idx, items: idx.items.map((i) => ({ ...i, parts: ['nonsense'] })) };
      const dropped = { ...idx, items: idx.items.slice(1) }, noUse = { ...idx, items: idx.items.map((i, n) => (n ? i : { ...i, use: '' })) };
      check(!indexProblems(idx, keys).length && size < 64 * 1024 && indexProblems(dropped, keys).length > 0 && indexProblems(noUse, keys).length > 0 && indexProblems(untyped, keys).some((p) => /type string|has values/.test(p)) && indexProblems(noParts, keys).some((p) => /parts/.test(p)) && idx.items.length === 83 + (keys.length - 83), `@affine-ui/catalog: index.json is ${(size / 1024).toFixed(1)} KB (under 64 KB, a prompt's size), names each of the ${keys.length} components, patterns, blocks and shells of the registries once, each with a use, an example, its entry file, and the props (attribute, type, values) and parts of its catalog entry; an index without one, with an empty use, with every prop a string or with wrong parts is refused (fixtures)`, `${indexProblems(idx, keys).slice(0, 4).join('; ')}${size >= 64 * 1024 ? `; ${size} bytes` : ''}`);
      // 3. each entry and schema file is its catalog entry and schema, derived again from the repo's catalog
      const plain = withSpecifiers(repoCat), entries = packageEntries(plain), schemas = packageSchemas(repoCat);
      const filesBad = [];
      for (const [k, e] of entries) if (JSON.stringify(await readJson('entries', `${k}.json`).catch(() => null)) !== JSON.stringify(e)) filesBad.push(`entries/${k}.json`);
      for (const [k, s] of schemas) if (JSON.stringify(await readJson('schemas', `${k}.schema.json`).catch(() => null)) !== JSON.stringify(s)) filesBad.push(`schemas/${k}.schema.json`);
      const installedCatalog = installError ? {} : await readJson('catalog.json');
      if (JSON.stringify(installedCatalog) !== JSON.stringify(plain)) filesBad.push('catalog.json');
      check(!installError && !filesBad.length && entries.size === keys.length && schemas.size === keys.length - repoCat.patterns.length, `@affine-ui/catalog: its ${entries.size} entry files, ${schemas.size} schemas and catalog.json equal what the repo's catalog gives, each entry with its corrections`, installError || filesBad.slice(0, 5).join(', '));
      // 4. every load is a specifier that resolves through the exports of the installed kit or tokens package to a file it holds; no repo path stays
      {
        const installedOf = async (pick) => ({ pkg: JSON.parse(await readFile(pick('package.json'), 'utf8').catch(() => '{}')), files: installError ? [] : (await readdir(pick(), { recursive: true, withFileTypes: true })).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(pick(), e.parentPath.split('\\').join('/')), e.name)) });
        const installedPk = { kit: await installedOf(inRun), tokens: await installedOf(inTok) };
        const loads = [];
        const walk = (v, where) => { if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'load') for (const [n, p] of Object.entries(x)) for (const s of [].concat(p)) loads.push([`${where}.load.${n}`, s]); else walk(x, `${where}.${k}`); } };
        walk(installedCatalog, 'catalog');
        const unresolved = (list) => list.filter(([, s]) => { const m = /^@affine-ui\/(kit|tokens)\/(.+)$/.exec(s); if (!m) return true; const t = resolveExport(installedPk[m[1]].pkg, `./${m[2]}`); return !t || !installedPk[m[1]].files.includes(t); });
        const md = installError ? '' : await readFile(inCat('catalog.md'), 'utf8');
        const repoPathsIn = (text) => [...text.matchAll(/(?<![\w/-])(?:kit|tokens)\/[\w<>*./-]*/g)].map((m) => m[0]).filter((p) => p !== 'tokens/<group>/<file>' && p !== 'tokens/' && p !== 'tokens/.');
        const mdRepoPaths = repoPathsIn(md);
        const proseSample = 'Accessibility: announced through kit/core/live.js. Faces: without `tokens/fonts.css` the faces stay. GENERATED from `tokens/type/type.manifest.ts`. GENERATED from kit/blocks/*/*.manifest.ts.';
        const fixtureRepo = [['x', 'kit/components/input/input.css']], fixtureGone = [['x', '@affine-ui/kit/components/input/gone.css']];
        check(loads.length > 150 && !unresolved(loads).length && !mdRepoPaths.length && !/npm run validate/.test(md) && /affine-ui-validate/.test(md) && unresolved(fixtureRepo).length === 1 && unresolved(fixtureGone).length === 1 && repoPathsIn(proseSample).length === 4 && !repoPathsIn(packagedProse(proseSample)).length && runtimeSpecifier('kit/core/dialog.js') === '@affine-ui/kit/core/dialog.js' && runtimeSpecifier('tokens/reset.css') === '@affine-ui/tokens/reset.css' && runtimeSpecifier('tokens/tokens.theme-glass.css') === '@affine-ui/tokens/themes/glass.css' && runtimeSpecifier('tokens/tokens.color.srgb.css') === '@affine-ui/tokens/color.srgb.css', `@affine-ui/catalog: each of the ${loads.length} \`load\` paths of its catalog.json is a specifier that resolves through the installed @affine-ui/kit's or @affine-ui/tokens's exports to a file it holds; catalog.md names no repo path anywhere in its prose (a runtime file is its specifier) and tells its reader to run the bin; a repo path or a missing file does not resolve (fixtures)`, `${unresolved(loads).slice(0, 3).map(([w, s]) => `${w}: ${s}`).join('; ')}${mdRepoPaths.length ? `; catalog.md names ${mdRepoPaths[0]}` : ''}`);
      }
      // 5. the schemas: each accepts every element of its manifest's examples and refuses the counter-examples a per-element schema can; the other counter-example ids are named, so a new one fails until it is sorted
      {
        const { parse } = await import(at('scripts/validate.mjs'));
        const NOT_EXPRESSIBLE = { 'needs-name': 'a name comes from a label, a field or text: the nesting', within: 'where an element sits', accepts: 'what a part holds', context: 'what provides a context above it', 'needs-text': 'text content', 'head-holds-title': 'where a heading sits', 'field-needs-label': 'a field and its label', 'field-one-control': 'what a field holds', 'icon-only-needs-name': 'an icon child and a name', 'nests-small-controls': 'nesting', 'option-label-in-part': 'where a label sits', 'join-needs-joinable': 'what a join holds', count: 'how many of a part', 'nested-interactive': 'nesting', 'needs-alt': 'the alt attribute of an image pattern, not a component', 'sortable-heading-holds-button': 'a table heading\'s children', 'locale-phrases-json': 'the text of a script part', 'locale-not-between': 'what sits between a kit parent and its part' };
        const elementsOf = (markup, tag) => { const out = []; (function walk(nodes) { for (const n of nodes) if (n.type === 'element') { if (n.tag === tag) out.push(n); walk(n.children); if (n.tag === 'template') walk(n.content ?? []); } })(parse(markup).nodes); return out; };
        const problems = (schemaFor, entry, key, corrections = repoCat.corrections) => {
          const out = [];
          let instances = 0;
          for (const ex of entry.examples) for (const n of elementsOf(ex.markup, entry.tag)) { instances++; for (const p of jsonSchemaProblems(schemaFor, schemaInstance(entry, n))) out.push(`${key} example "${ex.title}": ${p}`); }
          if (!instances) out.push(`${key}: no element of the schema in any example, so it was not tested`);
          for (const [id, list] of Object.entries(corrections[entry.tag] ?? {})) {
            if (SCHEMA_IDS.includes(id)) for (const c of list) { if (!elementsOf(c.markup, entry.tag).some((n) => jsonSchemaProblems(schemaFor, schemaInstance(entry, n)).length)) out.push(`${key}: the counter-example "${c.title}" (${id}) is accepted`); }
            else if (!(id in NOT_EXPRESSIBLE)) out.push(`${key}: counter-example id ${id} is in neither SCHEMA_IDS nor the list a schema cannot express`);
          }
          return out;
        };
        const bad = [];
        for (const { entry, key, kind } of wanted) if (kind !== 'pattern') bad.push(...problems(await readJson('schemas', `${key}.schema.json`).catch(() => ({ type: 'string' })), entry, key));
        // fixtures: a schema that lost an enum or its closed attributes accepts a counter-example, and one that was never given an instance is said
        const owner = repoCat.components.find((c) => repoCat.corrections[c.tag]?.['enum-value'] && c.examples.some((x) => /\s(?:variant|type|size|gap|mode)=/.test(x.markup))) ?? repoCat.components.find((c) => repoCat.corrections[c.tag]?.['enum-value']);
        const closed = () => JSON.parse(JSON.stringify(entrySchema(owner)));
        const openEnum = closed(); for (const p of Object.values(openEnum.properties.attributes.properties)) delete p.enum;
        const typed = closed(); for (const p of Object.values(typed.properties.attributes.properties)) if (p.type) p.type = 'array';
        const enumCounter = problems(openEnum, owner, owner.tag).some((p) => /counter-example/.test(p));
        const typedProblems = problems(typed, owner, owner.tag).some((p) => /example/.test(p) && !/counter-example/.test(p));
        const empty = problems(entrySchema(owner), { ...owner, examples: [{ title: 't', markup: '<p>none</p>' }] }, owner.tag).some((p) => /not tested/.test(p));
        const unsorted = problems(entrySchema(owner), owner, owner.tag, { [owner.tag]: { ...repoCat.corrections[owner.tag], "brand-new-rule": [] } }).some((p) => /neither SCHEMA_IDS/.test(p));
        // one fixture per schema id: a counter-example written for the id, which the real schema refuses and the schema with that rule taken out accepts (the catalog holds none of unknown-attribute and boolean-value, so each is written here)
        const withProp = (type, extra = () => true) => repoCat.components.find((c) => c.props.some((p) => propAttribute(p) && p.type === type && extra(p)));
        const attrOf = (c, type, extra = () => true) => propAttribute(c.props.find((p) => propAttribute(p) && p.type === type && extra(p)));
        const counter = (c, id, markup, schema) => problems(schema, c, c.tag, { [c.tag]: { [id]: [{ title: `fixture ${id}`, markup }] } }).some((p) => /counter-example/.test(p));
        const idFixtures = {
          'unknown-attribute': { c: owner, markup: `<${owner.tag} no-such-attribute="x"></${owner.tag}>`, mutate: (sc) => { sc.properties.attributes.additionalProperties = true; } },
          'enum-value': { c: owner, markup: `<${owner.tag} ${attrOf(owner, 'enum')}="no-such-value"></${owner.tag}>`, mutate: (sc) => { for (const q of Object.values(sc.properties.attributes.properties)) delete q.enum; } },
          'number-value': (() => { const c = withProp('number'); return { c, markup: `<${c.tag} ${attrOf(c, 'number')}="not-a-number"></${c.tag}>`, mutate: (sc) => { for (const q of Object.values(sc.properties.attributes.properties)) if (q.type === 'number') delete q.type; } }; })(),
          'boolean-value': (() => { const c = withProp('boolean'); return { c, markup: `<${c.tag} ${attrOf(c, 'boolean')}="maybe"></${c.tag}>`, mutate: (sc) => { for (const q of Object.values(sc.properties.attributes.properties)) if (q.type === 'boolean') delete q.type; } }; })(),
          'missing-prop': (() => { const c = repoCat.components.find((x) => x.props.some((p) => propAttribute(p) && p.required)); return { c, markup: `<${c.tag}></${c.tag}>`, mutate: (sc) => { delete sc.properties.attributes.required; } }; })(),
        };
        const idMissed = SCHEMA_IDS.filter((id) => {
          const x = idFixtures[id];
          if (!x?.c) return true;
          const real = entrySchema(x.c), cut = JSON.parse(JSON.stringify(real));
          x.mutate(cut);
          return counter(x.c, id, x.markup, real) || !counter(x.c, id, x.markup, cut);
        });
        const ids = [...new Set(Object.values(repoCat.corrections).flatMap((m) => Object.keys(m)))];
        const unsortedFixture = ids.filter((i) => !SCHEMA_IDS.includes(i) && !(i in NOT_EXPRESSIBLE));
        check(!bad.length && enumCounter && typedProblems && empty && unsorted && !unsortedFixture.length && !idMissed.length, `@affine-ui/catalog: each of the ${schemas.size} installed schemas accepts every element of its manifest's examples, and refuses the counter-examples of ${SCHEMA_IDS.join(', ')}; the ${Object.keys(NOT_EXPRESSIBLE).length} other counter-example ids (nesting, names, text) are the validator's alone; a schema without its enum, with a wrong type or tested on no element is refused, and one fixture per id (a counter-example written here, refused by the schema and accepted by it with its rule taken out: closed attributes, enum, number and boolean types, required) holds each of the ${SCHEMA_IDS.length}`, `${bad.slice(0, 3).join('; ')}${unsortedFixture.length ? `; unsorted ids ${unsortedFixture.join(', ')}` : ''}${idMissed.length ? `; no fixture holds ${idMissed.join(', ')}` : ''}${enumCounter && typedProblems && empty ? '' : '; a fixture did not fail the line'}`);
      }
      // 6. the loader's table: the installed one equals the repo catalog's, names every component, block, shell and private tag with a define file, and its files are the runtime's
      {
        const table = installError ? {} : (await import(pathToFileURL(inRun('core/loader.data.js')).href)).default;
        const want = loaderTable(repoCat);
        const tableProblems = (t) => {
          const out = [];
          for (const [tag, e] of Object.entries(want)) { if (!t[tag]) out.push(`${tag}: no row`); else if (JSON.stringify(t[tag]) !== JSON.stringify(e)) out.push(`${tag}: differs`); }
          for (const [tag, e] of Object.entries(t)) for (const f of [...e.css, ...(e.define ? [e.define] : [])]) if (!existsSync(inRun(f))) out.push(`${tag}: ${f} is not in the runtime`);
          const css = (t['ui-input'] ?? t['ui-icon']).css;
          if (t['ui-input'] && !(css.indexOf('components/text-field/text-field.css') >= 0 && css.indexOf('components/text-field/text-field.css') < css.indexOf('components/input/input.css'))) out.push('ui-input: its base text-field.css is not before input.css');
          return out;
        };
        const noSelect = { ...table }; delete noSelect['ui-select'];
        const swapped = { ...table, 'ui-input': { ...table['ui-input'], css: [...(table['ui-input']?.css ?? [])].reverse() } };
        const missingFile = { ...table, 'ui-icon': { ...table['ui-icon'], define: 'components/icon/gone.define.js' } };
        const defined = repoCat.components.every((c) => table[c.tag]?.define) && repoCat.blocks.every((b) => table[b.tag]?.define) && repoCat.shells.every((s) => table[s.tag]?.define);
        check(!installError && !tableProblems(table).length && defined && Object.keys(table).length > 55 && tableProblems(noSelect).length > 0 && tableProblems(swapped).length > 0 && tableProblems(missingFile).length > 0 && (table['ui-tabs']?.with ?? []).join() === 'ui-tab,ui-tab-panel' && (table['ui-select']?.with ?? []).includes('ui-option'), `@affine-ui/kit: the installed core/loader.data.js has a row for each of ${Object.keys(table).length} tags (every component, block, shell and private component), each equal to its catalog entry's \`load\`, every file in the runtime, a base before its component, and a container's items (ui-tabs: ui-tab, ui-tab-panel) in \`with\`; a table without a tag, with a base after its component or naming a missing file is refused (fixtures)`, installError || tableProblems(table).slice(0, 4).join('; '));
      }
      // 7. the validator module runs in a browser: it imports no node: module at the top (the a2ui test imports it into the page); a fixture with one is refused
      {
        const source = await readFile(inCat('bin/validate.mjs'), 'utf8').catch(() => '');
        const staticNode = (text) => text.split('\n').filter((l) => /^\s*import\b[^(]*['"]node:/.test(l) || /^\s*export\b.*from\s*['"]node:/.test(l));
        check(!installError && source.startsWith('#!') && !staticNode(source).length && staticNode("import { x } from 'node:fs';\nexport const y = 1;").length === 1 && staticNode("const { readFile } = await import('node:fs/promises');").length === 0, '@affine-ui/catalog: the validator module has no static node: import, so a browser takes parse and validate (kit/test/a2ui.test.js imports it into each engine); a fixture that imports node:fs at its top is refused', staticNode(source).join('; '));
      }
      // 8. every file the catalog holds resolves through its exports to itself (the bin by its name), and its README names each kind of file
      {
        const readme = await readFile(inCat('README.md'), 'utf8').catch(() => '');
        const pkg = built['catalog'].pkg, disk = built['catalog'].disk;
        const unreached = (p0) => disk.filter((p) => !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'].includes(p) && resolveExport(p0, `./${p}`) !== p);
        const promised = ['index.json', 'entries/', 'schemas/', 'catalog.json', 'catalog.md', 'a2ui.json', 'bin/validate.mjs', 'jsx.d.ts'];
        const unnamed = promised.filter((n) => !readme.includes(n));
        const reaches = (p0) => promised.filter((n) => !n.endsWith('/') && resolveExport(p0, `./${n}`) !== n);
        const noEntries = { exports: { ...pkg.exports } }; delete noEntries.exports['./entries/*'];
        const noIndex = { exports: { ...pkg.exports } }; delete noIndex.exports['./index.json'];
        check(!unreached(pkg).length && !reaches(pkg).length && !unnamed.length && resolveExport(pkg, './bin/validate.mjs') === 'bin/validate.mjs' && resolveExport(pkg, './jsx.d.ts') === 'jsx.d.ts' && unreached(noEntries).length > 0 && reaches(noIndex).includes('index.json'), `@affine-ui/catalog: each of its ${disk.filter((p) => !['package.json', 'README.md', 'LICENSE', 'CHANGELOG.md'].includes(p)).length} files resolves through its exports to itself (the bin and the type file by their own paths: no alias), and its README names ${promised.join(', ')} (a fixture without ./entries/* or ./index.json does not)`, `${unreached(pkg).slice(0, 4).join(', ')}${reaches(pkg).length ? `; no export for ${reaches(pkg).join(', ')}` : ''}${unnamed.length ? `; README lacks ${unnamed.join(', ')}` : ''}`);
      }
    } finally { rmSync(inst, { recursive: true, force: true }); }
  }
}

// Each page links the CSS of every ui-* tag it uses, once, each base's file before its component's own: the cascade is the link order. Since the layers: every demo/*.html, and block and shell tags (with what they use) and pattern selectors too.
{
  const problems = await linkProblems(diskFs, await linkPages(diskFs), layerData);
  check(!problems.length, 'each page links the CSS of every ui-* tag it uses, base first', problems.join('; '));
}

// The change path: no component, pattern, block or shell makes its own input or change event; it goes through UIElement.proposeChange or announce (kit/core/element.js).
// esbuild strips the comments and settles spacing and quotes first, so a commented-out form counts for nothing and a spaced or quoted one is still found.
/** The forms in one file's code (esbuild's minified output) that make an event of their own, or that hide which event they make: each is a problem. */
function ownEventForms(code) {
  const own = [];
  if (/new (?:[\w$]+\.)*InputEvent\(/.test(code)) own.push('new InputEvent(');
  for (const m of code.matchAll(/new (?:[\w$]+\.)*((?:Custom)?Event)\((["'`])(input|change)\2/g)) own.push(`new ${m[1]}('${m[3]}')`);
  // An event whose type is not a literal (a helper such as fire(el, type), a variable, a template with a hole) may be input or change: the guard cannot tell, so it is refused.
  for (const m of code.matchAll(/new (?:[\w$]+\.)*((?:Custom|Input)?Event)\((?!(["'])[^"'`]*\2|`[^`$]*`)([^,)]{0,40})/g)) own.push(`new ${m[1]}(${m[3]}…), a type not written as a literal`);
  for (const m of code.matchAll(/\bemit\((["'`])(input|change)\1/g)) own.push(`emit('${m[2]}')`);
  // The old DOM way: createEvent and initEvent, whatever the type.
  if (/\.createEvent\(/.test(code)) own.push('document.createEvent(');
  if (/\.initEvent\(/.test(code)) own.push('initEvent(');
  for (const m of code.matchAll(/import\{([^}]*)\}from"[^"]*\/shared\.js"/g)) if (m[1].split(',').some((n) => n.trim().split(' ')[0] === 'commit')) own.push('commit from shared.js');
  if (/import\*as [\w$]+ ?from"[^"]*\/shared\.js"/.test(code) && /[\w$]\.commit\(/.test(code)) own.push('commit through a namespace import of shared.js');
  // A dynamic import of shared.js hides which names it takes: import it statically.
  if (/\bimport\((["'`])[^"'`]*\/shared\.js\1\)/.test(code)) own.push('a dynamic import() of shared.js');
  return [...new Set(own)];
}
const minified = async (es, text) => (await es.transform(text, { minifyWhitespace: true, legalComments: 'none', format: 'esm' })).code;
{
  const es = await esbuild();
  const walk = async (dir) => { let out = []; for (const e of await readdir(at(dir), { withFileTypes: true }).catch(() => [])) out = out.concat(e.isDirectory() ? await walk(`${dir}/${e.name}`) : /\.m?js$/.test(e.name) ? [`${dir}/${e.name}`] : []); return out; };
  const problems = [];
  for (const dir of ['kit/components', 'kit/patterns', 'kit/blocks', 'kit/shells']) for (const file of await walk(dir)) {
    const own = ownEventForms(await minified(es, await read(file)));
    if (own.length) problems.push(`${file}: ${own.join(', ')}`);
  }
  check(!problems.length, 'no component, pattern, block or shell fires its own input or change event: each goes through proposeChange or announce (kit/core/element.js)', problems.join('; ') + '. Propose a new value with this.proposeChange(key, value, { reason, event }), re-announce an approved one with this.announce(type). The guard reads each file alone: it does not see a helper imported from kit/core that fires an event, an event built elsewhere and passed to dispatchEvent, or a constructor reached by a computed name (window[\'Ev\' + \'ent\'], Reflect.construct)');
  // The guard proved on fixtures: each form below must be caught, each green one must not.
  const forms = [
    ["el.dispatchEvent(new Event('change', { bubbles: true }));", 'new Event'], ['el.dispatchEvent(new CustomEvent( "input" ));', 'new CustomEvent'], ['el.dispatchEvent(new window.InputEvent("input"));', 'new InputEvent('],
    ["const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true })); fire(this, 'change');", 'a type not written as a literal'], ['el.dispatchEvent(new CustomEvent(`${kind}`));', 'a type not written as a literal'],
    ["const e = document.createEvent('Event'); e.initEvent('change', true, false); el.dispatchEvent(e);", 'document.createEvent('], ["e.initEvent('input', true, false);", 'initEvent('],
    ["const { commit } = await import('../shared.js'); commit(this);", 'a dynamic import() of shared.js'], ["import('../shared.js').then((m) => m.commit(this));", 'a dynamic import() of shared.js'],
    ["import { place, commit as c } from '../shared.js'; c(this);", 'commit from shared.js'], ["import * as s from '../shared.js'; s.commit(this);", 'commit through a namespace import'], ["this.emit( 'change' );", "emit('change')"],
  ];
  const green = ["el.dispatchEvent(new Event('toggle'));", "// el.dispatchEvent(new Event('change'));", "/* new Event(type) */ const t = 'x';", "import { place } from '../shared.js'; place(this);", "const m = await import('./other.js');", "el.dispatchEvent(new CustomEvent('ui-open', { detail: 1 }));"];
  const faults = [];
  for (const [code, want] of forms) { const got = ownEventForms(await minified(es, code)); if (!got.some((g) => g.includes(want))) faults.push(`${JSON.stringify(code)}: expected "${want}", got ${got.join(' | ') || 'nothing'}`); }
  for (const code of green) { const got = ownEventForms(await minified(es, code)); if (got.length) faults.push(`${JSON.stringify(code)} is no own event and was caught: ${got.join(' | ')}`); }
  check(!faults.length, 'kit: the change-path guard catches each form in its fixtures', faults.join('; '));
}

// ---- no negative margin (D42): a length that must be given back is padding on the side that needs it ----
{
  // Every source stylesheet, every page's <style> and style attribute, and every style attribute a script writes, under kit, tokens, site, demo and jig; not a generated file.
  const generated = (f) => /(^|\/)dist\//.test(f) || /^tokens\/tokens\.[\w-]+\.css$/.test(f) || /^kit\/catalog\./.test(f) || /^kit\/test\/kit\.iife\.js$/.test(f);
  const walk = async (dir) => { let out = []; for (const e of await readdir(at(dir), { withFileTypes: true }).catch(() => [])) { if (e.name === 'node_modules') continue; out = out.concat(e.isDirectory() ? await walk(`${dir}/${e.name}`) : /\.(css|html|m?js)$/.test(e.name) ? [`${dir}/${e.name}`] : []); } return out; };
  const files = [];
  for (const dir of ['kit', 'tokens', 'site', 'demo', 'jig']) for (const f of await walk(dir)) if (!generated(f)) files.push({ file: f, text: await read(f) });
  check(!negativeMarginProblems(files).length, 'kit: no negative margin in a source stylesheet, a page\'s <style> or style attribute, or a custom property a margin reads (kit, tokens, site, demo, jig; D42)',
    negativeMarginProblems(files).slice(0, 8).join('; ') + '. A length that must be given back is padding on the side that needs it, or a margin on what is placed: see docs/loops/stack/L-006-no-negative-margins-anywhere-in-the-kit/result.md');
  // Each form must bite alone, and the formula constants must pass.
  const bites = [
    ['margin: -1px', 'a.css', 'x { margin: -1px; }'],
    ['margin-top: calc(-1 * var(--x))', 'a.css', 'x { margin-top: calc(-1 * var(--x)); }'],
    ['calc(var(--x) / -2)', 'a.css', 'x { margin-block: calc(var(--x) / -2); }'],
    ['a custom property a margin reads', 'a.css', 'x { --foo-margin: calc(-1 * var(--m)); } x > y { margin-inline: 0 var(--foo-margin); }'],
    ['the fallback of a property a margin reads', 'a.css', 'x { --_x-pull: var(--x-pull, calc(-1 * var(--m))); } x { margin-inline: var(--_x-pull); }'],
    ['upper case and spaced', 'a.css', 'x { MARGIN-LEFT :  CALC( -0.5EM ); }'],
    ['a page\'s <style>', 'p.html', '<style>.a { margin-inline-start: -4px }</style><p class="a">x</p>'],
    ['a style attribute', 'p.html', '<p style="margin-top:-2px">x</p>'],
    ['a style attribute a script writes', 'a.js', "el.innerHTML = '<span style=\"margin-bottom: calc(var(--g) * -1)\">';"],
  ];
  const quiet = [
    ['the formula constant --margin-offset', 'a.css', ':root { --margin-offset: -1px; } :root { --margin: max(calc(var(--mg) * (var(--slot) - var(--F) + var(--margin-offset))), var(--border)); } x { margin-inline-start: var(--margin); }'],
    ['a commented-out one', 'a.css', '/* x { margin: -1px; } */ x { margin: 0; }'],
    ['a negative custom property no margin reads', 'a.css', 'x { --tilt: -1deg; transform: rotate(var(--tilt)); margin: 0 var(--gap); }'],
    ['a subtraction', 'a.css', 'x { margin-top: calc(var(--a) - 1px); }'],
  ];
  const faults = [];
  for (const [what, file, text] of bites) if (!negativeMarginProblems([{ file, text }]).length) faults.push(`${what}: not caught`);
  for (const [what, file, text] of quiet) { const got = negativeMarginProblems([{ file, text }]); if (got.length) faults.push(`${what}: caught, ${got[0]}`); }
  check(!faults.length, `kit: the negative-margin line catches each form in its fixtures and passes the formula constants (${bites.length} + ${quiet.length} fixtures)`, faults.join('; '));
}

// ---- examples: the README, examples/ and llms.txt (L-277). Each example is a real file; the README's block equals it, and the file works against the built packages ----
let exampleJsx = null; // the JSX example's bundled page, built in the examples section for the browser part's line (L-297)
section('examples');
{
  const { writeFile, mkdir, cp, readdir: readdirAll } = await import('node:fs/promises');
  const { markdownBlocks, agentSection, llmsFromReadme, exampleProblems, readmeShapeProblems, readmeLinkProblems, cdnProblems, themingProblems, snippetProblems, toolCommands, styleCoverageProblems, resolveExport: resolveExp, EXAMPLE_LOCAL, RAW_PREFIX } = await import('./lib.mjs');
  const rootPkg = JSON.parse(await read('package.json')), version = rootPkg.version;
  const readme = (await read('README.md')) ?? '', llms = (await read('llms.txt')) ?? '';
  const list = async (dir) => (await readdirAll(at(dir), { recursive: true, withFileTypes: true }).catch(() => [])).filter((e) => e.isFile()).map((e) => posix.join(dir, posix.relative(at(dir), e.parentPath.split('\\').join('/')), e.name)).sort();
  const exampleFiles = await list('examples'), files = {};
  for (const f of exampleFiles) files[f] = await read(f);
  const folders = [...new Set(exampleFiles.map((f) => f.split('/')[1]))];
  const builtPk = {};
  for (const name of PACKAGES) {
    const dir = at(PACKAGES_DIR, name);
    const disk = (await readdirAll(dir, { recursive: true, withFileTypes: true }).catch(() => [])).filter((e) => e.isFile()).map((e) => posix.join(posix.relative(dir, e.parentPath.split('\\').join('/')), e.name)).sort();
    builtPk[name] = { dir, disk, pkg: JSON.parse(await readFile(join(dir, 'package.json'), 'utf8').catch(() => '{}')) };
  }
  const validator = at(PACKAGES_DIR, 'catalog/bin/validate.mjs');
  // what the built validator prints, and exits, for each example of the agent folder (a fragment, as the README runs it)
  const ran = {}, exits = {};
  for (const f of exampleFiles.filter((p) => p.startsWith('examples/agent/') && p.endsWith('.html'))) {
    const r = spawnSync(process.execPath, [validator, '--fragment', f], { cwd: root, encoding: 'utf8' });
    ran[f] = r.stdout; exits[f] = r.status;
  }
  const tokenText = (await Promise.all(['tokens/tokens.geometry.css', 'tokens/tokens.color.css'].map((f) => read(f).catch(() => '')))).join('\n');
  const themeIds = THEMES.map((t) => t.id), themeFileFor = (id) => `${EXAMPLE_LOCAL}tokens/themes/${id}.css`;

  // 1. the README's blocks equal their files; each marker, folder and address is accounted for
  const input = { files, ran, folders, version };
  const real = exampleProblems(readme, input);
  const flip = (text, from, to) => text.replace(from, to);
  const fixtures = [
    ['a block edited by one word', exampleProblems(flip(readme, 'Save</ui-button>\n</body>', 'Send</ui-button>\n</body>'), input), /differs from the file/],
    ['a file the marker names that does not exist', exampleProblems(flip(readme, 'examples/plain-html/index.html cdn', 'examples/plain-html/gone.html cdn'), input), /no such example file/],
    ['an example folder no block names', exampleProblems(readme, { ...input, folders: [...folders, 'orphan'] }), /examples\/orphan\/ has no block/],
    ['a CDN version that is not the package\'s', exampleProblems(readme, { ...input, version: '0.38.0' }), /differs from the file/],
    ['a cdn marker on a file with no local address', exampleProblems(flip(readme, 'examples/bundler/main.js -->', 'examples/bundler/main.js cdn -->'), input), /no .* address to replace/],
    ['a validator block that is not its output', exampleProblems(flip(readme, '2 errors, 0 advice', '1 error, 0 advice'), input), /validator's output/],
    ['a marker with no fence after it', exampleProblems(readme.replace('<!-- file: examples/agent/broken.html -->\n```html', '<!-- file: examples/agent/broken.html -->\n\n```html'), input), /not followed by a code fence/],
    ['a marker dropped from a folder that keeps another block (the tsconfig block then drifts unseen)', exampleProblems(flip(readme, '<!-- file: examples/jsx/tsconfig.json -->\n', ''), input), /examples\/jsx\/tsconfig\.json is in no block/],
    ['a stylesheet block of the JSX example with its marker dropped', exampleProblems(flip(readme, '<!-- file: examples/jsx/styles.css -->\n', ''), input), /examples\/jsx\/styles\.css is in no block/],
    ['a marker in upper case and spaced, which still counts', exampleProblems(flip(readme, '<!-- file: examples/bundler/main.js -->', '<!--   FILE:   examples/bundler/main.js   -->').replace('import \'@affine-ui/tokens/reset.css\';', 'import \'@affine-ui/tokens/reset.css\'; //'), input), /differs from the file/],
    ['a marker inside a fence, which counts for nothing', markdownBlocks('```md\n<!-- file: x -->\n```\n```js\n1\n```\n').blocks.filter((b) => b.marker).length ? ['a marker inside a fence was read'] : [], null],
    ['a fence that never closes', exampleProblems(`${readme}\n\`\`\`js\nx`, input), /never closes/],
  ];
  const fixtureBad = fixtures.filter(([what, got, re]) => (re ? !got.some((p) => re.test(p)) : got.length)).map(([w]) => w);
  check(!real.length && !fixtureBad.length && exits['examples/agent/page.html'] === 0 && exits['examples/agent/broken.html'] === 1, `examples: each README block equals its file under examples/ (the CDN form with the built package's address replaced), the agent output equals what the built validator prints (exit 0 for page.html, 1 for broken.html), each marker has its fence and each folder a block; ${fixtures.length} fixtures each red`, `${real.join(' | ')}${fixtureBad.length ? `; the line does not catch: ${fixtureBad.join(', ')}` : ''}${exits['examples/agent/page.html'] !== 0 || exits['examples/agent/broken.html'] !== 1 ? `; exits ${JSON.stringify(exits)}` : ''}`);

  // 2. the README's shape, its links, its addresses
  const description = rootPkg.description;
  const shapeReal = readmeShapeProblems(readme, description);
  const lines = readme.split('\n');
  const shapeFixtures = [
    ['too short', readmeShapeProblems(lines.slice(0, 120).join('\n'), description), /250 to 350/],
    ['a heading added', readmeShapeProblems(flip(readme, '## Credits', '## Extra\n\n## Credits'), description), /H2 headings/],
    ['a count written by hand', readmeShapeProblems(flip(readme, 'Five ways in.', 'Forty-six components, 12 patterns.'), description), /hand-written count/],
    ['no line about CLAUDE.md', readmeShapeProblems(flip(readme, 'is for changing Affine itself', 'is for something'), description), /changing Affine itself/],
    ['no raw prefix', readmeShapeProblems(flip(readme, RAW_PREFIX, 'https://example.com/'), description), /raw prefix/],
    ['a description the README does not hold', readmeShapeProblems(readme, 'Something else.'), /description/],
  ];
  const shapeBad = shapeFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  const generatedPath = (p) => GENERATED.includes(p.replace(/\/$/, '')) || /^(dist|\.green)(\/|$)/.test(p);
  const linkOpts = { exists: (p) => existsSync(at(p)), generated: generatedPath };
  const linkReal = readmeLinkProblems(readme, linkOpts);
  const linkFixtures = [
    ['a link to a file that is not there', readmeLinkProblems('[x](kit/nothing.md)\n', linkOpts), /names no file/],
    ['a link to a generated file', readmeLinkProblems('[x](kit/catalog.json)\n', linkOpts), /generated file/],
    ['a link to a built folder', readmeLinkProblems('[x](dist/packages/kit/README.md)\n', linkOpts), /names no file|generated file/],
    ['a link inside a fence, which counts for nothing', readmeLinkProblems('```md\n[x](kit/nothing.md)\n```\n', linkOpts), null],
  ];
  const linkBad = linkFixtures.filter(([, got, re]) => (re ? !got.some((p) => re.test(p)) : got.length)).map(([w]) => w);
  const cdnReal = cdnProblems(readme, version, builtPk);
  const cdnFixtures = [
    ['a renamed CDN path', cdnProblems(flip(readme, 'components/button/button.css', 'components/button/button-x.css'), version, builtPk), /no file or export/],
    ['a CDN version that is not the package\'s', cdnProblems(readme, '0.1.0', builtPk), /the version is/],
    ['a specifier the exports do not reach', cdnProblems(`${readme}\n\`@affine-ui/kit/nothing/here.js\`\n`, version, builtPk), /no file or export/],
    ['a catalog file that is not in the package', cdnProblems(flip(readme, `catalog@${version}/index.json`, `catalog@${version}/indexes.json`), version, builtPk), /no file or export/],
  ];
  const cdnBad = cdnFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  check(!shapeReal.length && !shapeBad.length, `README: 250 to 350 lines, one H1, the H2s in order, no hand-written count, the CLAUDE.md line first in "For coding agents", the raw prefix, package.json's description; ${shapeFixtures.length} fixtures each red`, `${shapeReal.join(' | ')}${shapeBad.length ? `; not caught: ${shapeBad.join(', ')}` : ''}`);
  check(!linkReal.length && !linkBad.length, `README: each relative link names a file in git (never a generated one); ${linkFixtures.length} fixtures`, `${linkReal.join(' | ')}${linkBad.length ? `; not caught: ${linkBad.join(', ')}` : ''}`);
  check(Object.values(builtPk).every((b) => b.disk.length) && !cdnReal.length && !cdnBad.length && /^0\.\d+\.\d+/.test(version), `README: each CDN address and each @affine-ui/kit specifier it names is a file or an export of the built package, at package.json's version (${version}); ${cdnFixtures.length} fixtures`, `${cdnReal.join(' | ') || (Object.values(builtPk).every((b) => b.disk.length) ? '' : 'dist/packages is not built: npm run build')}${cdnBad.length ? `; not caught: ${cdnBad.join(', ')}` : ''}`);

  // 3. llms.txt is the README's agent section, as a file with absolute addresses
  const wantLlms = llmsFromReadme(readme);
  const llmsFixtures = [
    ['a link changed', flip(llms, 'kit/choices.ts', 'kit/choice.ts')],
    ['a line dropped', llms.split('\n').filter((l) => !l.startsWith('5. ')).join('\n')],
    ['the prefix changed', llms.replaceAll(RAW_PREFIX, 'https://example.com/')],
    ['the README moved on', ''],
  ].map(([w, t]) => [w, w === 'the README moved on' ? llmsFromReadme(flip(readme, 'kit/choices.ts', 'kit/choice.ts')) === llms : t === wantLlms]);
  const llmsLinks = [...llms.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((u) => u.startsWith(RAW_PREFIX));
  const llmsGone = llmsLinks.filter((u) => !existsSync(at(u.slice(RAW_PREFIX.length).split('#')[0])));
  check(llms === wantLlms && !llmsGone.length && llmsLinks.length > 5 && llmsFixtures.every(([, equal]) => !equal), `llms.txt equals the README's "For coding agents" with each relative link made a raw address (${llmsFixtures.length} drifted copies each differ), and each address names a file`, llms === wantLlms ? `${llmsGone.join(', ') || 'a fixture still equals it'}` : 'llms.txt differs from what the README gives: regenerate it by hand from the section (node -e "import(\'./scripts/lib.mjs\').then(m=>process.stdout.write(m.llmsFromReadme(require(\'fs\').readFileSync(\'README.md\',\'utf8\'))))")');

  // 4. each page validates, and each local address lands in the built package
  const cat = JSON.parse((await read('kit/catalog.json')) ?? '{}');
  const pages = exampleFiles.filter((f) => f.endsWith('.html') && !f.startsWith('examples/agent/'));
  const pageFaults = [];
  for (const f of pages) {
    const r = validate(files[f], cat);
    for (const e of r.errors) pageFaults.push(`${f}: ${e.id} ${e.message}`);
    for (const m of files[f].matchAll(/(?:href|import(?:\s[^'"]*)?|"@affine-ui\/kit\/":)\s*=?\s*["']((?:\.\.\/){2}dist\/packages\/[^"']+)["']/g)) {
      const rel = m[1].slice(`../../${PACKAGES_DIR}/`.length), name = rel.split('/')[0], path = rel.slice(name.length + 1);
      if (path && !builtPk[name]?.disk.includes(path)) pageFaults.push(`${f}: ${m[1]} is not a file of the built package`);
    }
    if (files[f].includes('importmap') && !files[f].includes(EXAMPLE_LOCAL)) pageFaults.push(`${f}: no address into ${EXAMPLE_LOCAL}`);
    for (const p of cdnProblems(files[f], version, builtPk)) pageFaults.push(`${f}: ${p}`); // a bare @affine-ui/kit/... import a page's module script names
    if (/data-affine-theme/.test(files[f]) && !/<html\b[^>]*\sdata-affine-theme=/i.test(files[f])) pageFaults.push(`${f}: data-affine-theme is not on <html>: a theme goes on the root only`);
  }
  const pageMutations = [
    ['a bare import that is not a file of the package', files['examples/theming/theme.html'].replace('button.define.js', 'button.defin.js')],
    ['the theme on <body>', files['examples/plain-html/index.html'].replace('<html lang="en" data-affine-theme="affine">', '<html lang="en">').replace('<body>', '<body data-affine-theme="affine">')],
  ].filter(([, html]) => !(cdnProblems(html, version, builtPk).length || (/data-affine-theme/.test(html) && !/<html\b[^>]*\sdata-affine-theme=/i.test(html)))).map(([w]) => w);
  if (pageMutations.length) pageFaults.push(`the page lines do not catch: ${pageMutations.join(', ')}`);
  const brokenPage = validate('<!doctype html><html lang="en"><head><title>x</title></head><body><ui-buttn></ui-buttn></body></html>', cat).errors.length;
  check(pages.length >= 3 && !pageFaults.length && brokenPage > 0, `examples: each of the ${pages.length} pages under examples/ passes the validator and each stylesheet and module it names is a file of the built package (a fixture with an unknown tag does not)`, pageFaults.join(' | ') || (brokenPage ? 'fewer than three pages' : 'the validator passed the fixture'));

  // 5. the theming page's overrides and the theme page
  const themePage = files['examples/theming/theme.html'] ?? '', tokenPage = files['examples/theming/index.html'] ?? '';
  const thOpts = { tokenText, themeIds, themeFileFor };
  const thReal = themingProblems(tokenPage, themePage, thOpts);
  const thFixtures = [
    ['an override of a token that does not exist', themingProblems(flip(tokenPage, '--radius-offset', '--radius-offsett'), themePage, thOpts), /no built token stylesheet declares/],
    ['a theme that is not registered', themingProblems(tokenPage, flip(themePage, 'data-affine-theme="mauve-violet"', 'data-affine-theme="nope"'), thOpts), /not a registered theme/],
    ['a theme page that does not link its file', themingProblems(tokenPage, flip(themePage, 'themes/mauve-violet.css', 'themes/sage-teal.css'), thOpts), /does not link/],
    ['no overrides', themingProblems(flip(tokenPage, /:root\s*\{[^}]*\}/.exec(tokenPage)?.[0] ?? 'x', ''), themePage, thOpts), /no `:root/],
  ];
  const thBad = thFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
  check(!thReal.length && !thBad.length && !!tokenText, `examples/theming: each name its :root block overrides is declared by the built token files, its theme page names a registered theme, links its file and sets its attribute; ${thFixtures.length} fixtures`, `${thReal.join(' | ')}${thBad.length ? `; not caught: ${thBad.join(', ')}` : ''}${tokenText ? '' : '; the token files are not built: npm run build'}`);

  // 6. the bundler and the JSX example, in a scratch project holding the built packages (the way an installed copy does)
  {
    const scratch = async (patchModules, work) => {
      const tmp = await mkdtemp(join(tmpdir(), 'affine-example-'));
      try {
        for (const name of PACKAGES) await cp(builtPk[name].dir, join(tmp, 'node_modules', packageName(name)), { recursive: true });
        if (patchModules) await patchModules(join(tmp, 'node_modules'));
        return await work(tmp);
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    };
    const bundle = (entry, extra = {}) => async (tmp) => (await (await esbuild()).build({ entryPoints: [join(tmp, entry)], bundle: true, write: false, outdir: join(tmp, 'out'), absWorkingDir: tmp, logLevel: 'silent', metafile: true, ...extra }).catch((e) => ({ errors: e.errors ?? [{ text: String(e.message) }], outputFiles: [] })));
    const outOf = (r) => ({ errors: (r.errors ?? []).map((e) => e.text), js: (r.outputFiles ?? []).filter((o) => o.path.endsWith('.js')).map((o) => o.text).join(''), css: (r.outputFiles ?? []).filter((o) => o.path.endsWith('.css')).map((o) => o.text).join('') });
    const bundler = async (main, patch) => scratch(patch, async (tmp) => { await writeFile(join(tmp, 'main.js'), main); return outOf(await bundle('main.js')(tmp)); });
    const main = files['examples/bundler/main.js'] ?? '';
    const sound = (o) => !o.errors.length && o.js.includes('ui-button') && o.css.length > 1000;
    const okMain = await bundler(main), noDefine = await bundler(main.replace(/^import '@affine-ui\/kit\/components\/button\/button\.define\.js';\n?/m, '')), noFile = await bundler(main, async (nm) => rmSync(join(nm, '@affine-ui/kit/components/button/button.define.js')));
    const noCss = await bundler(main.replace(/^import '@affine-ui\/tokens\/reset\.css';\n?/m, "import '@affine-ui/tokens/gone.css';\n"));
    check(sound(okMain) && !sound(noDefine) && !sound(noFile) && !sound(noCss), 'examples/bundler: main.js bundles through the built package.json (esbuild, as the README runs it) into a script that registers ui-button and a stylesheet; one without the define import, with the define file gone, or with a stylesheet that is not there does not (fixtures)', `real: ${okMain.errors.join('; ') || (sound(okMain) ? 'ok' : 'no ui-button in the script or no stylesheet')}; fixtures sound: ${[noDefine, noFile, noCss].map(sound).join(', ')}`);

    const tscPath = at('node_modules/.bin/tsc');
    const jsxRun = (app, patch) => scratch(patch, async (tmp) => {
      for (const f of ['tsconfig.json']) await writeFile(join(tmp, f), files[`examples/jsx/${f}`] ?? '{}');
      await writeFile(join(tmp, 'app.tsx'), app);
      const r = spawnSync(tscPath, ['-p', 'tsconfig.json', '--pretty', 'false'], { cwd: tmp, encoding: 'utf8', timeout: 120000 });
      const b = outOf(await bundle('app.tsx', { jsx: 'automatic', jsxImportSource: '@affine-ui/kit' })(tmp));
      return { status: r.status, error: r.error?.message, out: (r.stdout + r.stderr).split('\n').find((l) => /error TS/.test(l)) ?? '', bundle: b };
    });
    const app = files['examples/jsx/app.tsx'] ?? '';
    if (existsSync(tscPath)) {
      const good = await jsxRun(app), badTag = await jsxRun(app.replace('<ui-button', '<ui-buton').replace('</ui-button>', '</ui-buton>')), badValue = await jsxRun(app.replace('variant="primary"', 'variant="loud"')), noTypes = await jsxRun(app, async (nm) => rmSync(join(nm, '@affine-ui/catalog/jsx.d.ts')));
      check(good.status === 0 && !good.error && !good.bundle.errors.length && good.bundle.js.includes('ui-button') && badTag.status !== 0 && /ui-buton/.test(badTag.out) && badValue.status !== 0 && /loud/.test(badValue.out) && noTypes.status !== 0, 'examples/jsx: app.tsx type-checks under its tsconfig.json against the built packages (TypeScript, strict) and bundles with esbuild\'s automatic JSX through @affine-ui/kit; a misspelt tag, a variant a manifest does not list and a package without its type file each fail (fixtures)', `real: ${good.error || good.out || good.bundle.errors.join('; ') || 'ok'}; misspelt tag: ${badTag.status}/${badTag.out.slice(0, 80)}; variant: ${badValue.status}/${badValue.out.slice(0, 80)}; no types: ${noTypes.status}`);
    } else check(false, 'examples/jsx: app.tsx type-checks', 'node_modules/.bin/tsc is missing: run npm ci');
  }

  // 7. the commands the README shows, run as written from where it leaves the reader (L-297): in a project holding the packed tarballs (offline), and from a clone
  {
    let npmCache; // set under tmp below, empty: a command may not pass by what this machine's npm cache holds (CI has none)
    const sh = (cmd, cwd) => spawnSync('sh', ['-c', cmd], { cwd, encoding: 'utf8', timeout: 120000, env: { ...process.env, npm_config_cache: npmCache, npm_config_offline: 'true', npm_config_update_notifier: 'false', PATH: `${at('node_modules/.bin')}:${process.env.PATH}` } });
    const readOf = (f) => files[f] ?? '';
    const tmp = await mkdtemp(join(tmpdir(), 'affine-readme-'));
    npmCache = join(tmp, 'npm-cache');
    try {
      // the project: the three packed tarballs installed offline, with the example files an adopter has copied in
      const proj = join(tmp, 'project'), tgz = join(tmp, 'tgz'); await mkdir(proj, { recursive: true }); await mkdir(tgz);
      await writeFile(join(proj, 'package.json'), '{"name":"p","version":"1.0.0","private":true}');
      const tarballs = [];
      for (const name of PACKAGES) { const p = spawnSync('npm', ['pack', builtPk[name].dir, '--pack-destination', tgz, '--ignore-scripts', '--json'], { encoding: 'utf8' }); try { tarballs.push(join(tgz, JSON.parse(p.stdout)[0].filename)); } catch { /* reported below */ } }
      const inst = tarballs.length === PACKAGES.length ? spawnSync('npm', ['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock', ...tarballs], { cwd: proj, encoding: 'utf8', timeout: 180000 }) : { status: 1, stderr: 'npm pack failed' };
      // a reader's project has esbuild once `npx esbuild` has fetched it: link the repo's (its platform binary resolves from the real path)
      if (inst.status === 0) { mkdirSync(join(proj, 'node_modules', '.bin'), { recursive: true }); symlinkSync(at('node_modules/esbuild'), join(proj, 'node_modules', 'esbuild')); symlinkSync(join('..', 'esbuild', 'bin', 'esbuild'), join(proj, 'node_modules', '.bin', 'esbuild')); }
      const put = async (dir, from, to = from.split('/').pop()) => { await mkdir(dirname(join(dir, to)), { recursive: true }); await writeFile(join(dir, to), readOf(from)); };
      for (const f of ['examples/bundler/main.js', 'examples/jsx/app.tsx', 'examples/jsx/styles.css', 'examples/jsx/tsconfig.json', 'examples/agent/page.html']) await put(proj, f);
      for (const f of ['examples/agent/page.html', 'examples/agent/broken.html']) await put(proj, f, f);
      // the clone: the repo's layout, its built packages and tools linked in
      const clone = join(tmp, 'clone'); await mkdir(join(clone, 'examples'), { recursive: true });
      symlinkSync(at('dist'), join(clone, 'dist')); symlinkSync(at('node_modules'), join(clone, 'node_modules'));
      for (const f of ['examples/bundler/main.js', 'examples/jsx/app.tsx', 'examples/jsx/styles.css', 'examples/jsx/tsconfig.json']) await put(clone, f, f);
      const brokenBlock = markdownBlocks(readme).blocks.find((b) => b.marker?.kind === 'run' && b.marker.path === 'examples/agent/broken.html')?.body.trim() ?? '';
      const soundOut = (dir, js, css, needs) => { const rd = (f) => { try { return readFileSync(join(dir, 'dist', f), 'utf8'); } catch { return ''; } }; return needs.every((n) => rd(`${js}.js`).includes(n)) && rd(`${css}.css`).length > 1000; };
      const require_ = (f) => readFileSync(f, 'utf8');
      /** Run every command of `text` as written; what is wrong. */
      const runAll = (text) => {
        const cmds = toolCommands(text), problems = [];
        if (inst.status !== 0) return [`npm install of the packed packages failed: ${(inst.stderr || '').split('\n')[0]}`];
        for (const mode of ['project', 'fetch', 'alias', 'clone']) if (!cmds.some((c) => c.mode === mode)) problems.push(`the README shows no ${mode} command`);
        for (const { cmd, tool, mode } of cmds) {
          const file = /(page|broken)\.html|main\.js|app\.tsx/.exec(cmd)?.[0] ?? '';
          const cwd = mode === 'clone' ? root : mode === 'alias' ? join(clone, 'examples', file === 'main.js' ? 'bundler' : 'jsx') : proj;
          if (mode === 'alias') { for (const d of ['bundler', 'jsx']) mkdirSync(join(clone, 'examples', d), { recursive: true }); for (const [f, d] of [['main.js', 'bundler'], ['app.tsx', 'jsx'], ['styles.css', 'jsx']]) cpSync(join(proj, f), join(clone, 'examples', d, f)); }
          const r = sh(cmd, cwd), where = `\`${cmd.slice(0, 90)}\``;
          if (tool === 'validate') {
            const want = /broken\.html/.test(cmd) ? 1 : 0;
            if (r.status !== want) { problems.push(`${where} exits ${r.status}, not ${want}: ${(r.stderr || r.stdout).split('\n')[0]}`); continue; }
            // npm run prints its own two header lines first, which the filter drops
            if (want === 1) { const got = r.stdout.split('\n').filter((l) => !l.startsWith('> ')).join('\n').trim().replace('kit/catalog.json', 'catalog.json'); if (got !== brokenBlock) problems.push(`${where} prints other than the README's block`); }
            else if (!/^0 errors/m.test(r.stdout)) problems.push(`${where} prints ${JSON.stringify(r.stdout.split('\n').filter((l) => l && !l.startsWith('> '))[0])}, not "0 errors"`);
          } else {
            if (r.status !== 0) { problems.push(`${where} exits ${r.status}: ${(r.stderr || r.stdout).split('\n').find((l) => /error|ERROR/i.test(l)) ?? ''}`); continue; }
            const dir = mode === 'alias' ? cwd : proj, name = file === 'main.js' ? 'main' : 'app', css = file === 'main.js' ? 'main' : 'styles';
            const needs = file === 'main.js' ? ['ui-button'] : ['ui-button', 'ui-input', 'ui-field'];
            if (!soundOut(dir, name, css, needs)) problems.push(`${where}: dist/${name}.js does not register ${needs.join(', ')} or dist/${css}.css is missing`);
          }
        }
        return problems;
      };
      const realRun = runAll(readme);
      const mutated = [
        ['the validator named wrongly in a command', readme.replace('`npx affine-ui-validate --fragment page.html`', '`npx affine-ui-validat --fragment page.html`')],
        ['the clone command without its script', readme.replace('npm run validate -- --fragment examples/agent/broken.html', 'npm run validat -- --fragment examples/agent/broken.html')],
        ['a bundle command naming a missing file', readme.replace('npx esbuild main.js --bundle --outdir=dist\n', 'npx esbuild mian.js --bundle --outdir=dist\n')],
      ].map(([w, text]) => [w, text !== readme && runAll(text).length > 0]);
      const notRed = mutated.filter(([, red]) => !red).map(([w]) => w);
      check(!realRun.length && !notRed.length, `README: each command it shows (${toolCommands(readme).length}: the validator in a project, fetched by npx -p, from a clone, and esbuild in a project and by alias from a clone) runs as written offline, in a project holding the packed packages or in the clone, with the exit and output the README prints; ${mutated.length} mutated commands each fail`, `${realRun.join(' | ')}${notRed.length ? `; not red: ${notRed.join(', ')}` : ''}`);

      // the loader snippet and any other block that imports from the kit: each name it imports is exported, each name it calls is imported
      const exportsOf = (spec) => { const m = /^@affine-ui\/(tokens|kit|catalog)\/(.+)$/.exec(spec); if (!m) return null; const b = builtPk[m[1]], to = b.disk.includes(m[2]) ? m[2] : resolveExp(b.pkg, `./${m[2]}`); if (!to || !b.disk.includes(to)) return null; const src = readFileSync(join(b.dir, to), 'utf8'); return [...src.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([\w$]+)/g)].map((x) => x[1]).concat([...src.matchAll(/export\s*\{([^}]*)\}/g)].flatMap((x) => x[1].split(',').map((s) => s.trim().split(/\s+as\s+/).pop()))).concat(/export\s+default\b/.test(src) ? ['default'] : []); };
      const snipReal = snippetProblems(readme, exportsOf);
      const snipFixtures = [
        ['a misspelt call', snippetProblems(flip(readme, 'startLoader(table)', 'startLoder(table)'), exportsOf), /calls startLoder\(\)/],
        ['an import the file does not export', snippetProblems(flip(readme, '{ startLoader }', '{ startLoadr }'), exportsOf), /does not export startLoadr/],
        ['an import of a file that is not there', snippetProblems(flip(readme, 'core/loader.data.js', 'core/loader.datas.js'), exportsOf), /not a file of the built package/],
      ];
      const snipBad = snipFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
      const hasSnippet = markdownBlocks(readme).blocks.some((b) => !b.marker && /startLoader/.test(b.body));
      check(!snipReal.length && !snipBad.length && hasSnippet, `README: the loader snippet imports names the built core/loader.js and loader.data.js export and calls only what it imports; ${snipFixtures.length} fixtures each red`, `${snipReal.join(' | ')}${snipBad.length ? `; not caught: ${snipBad.join(', ')}` : ''}${hasSnippet ? '' : '; no unmarked block holds startLoader'}`);

      // the JSX example's page: its stylesheets cover every tag app.tsx uses, and the bundled page is kept for the browser part
      const catalogJson_ = JSON.parse(readFileSync(join(builtPk.catalog.dir, 'catalog.json'), 'utf8'));
      const styles = readOf('examples/jsx/styles.css'), appSrc = readOf('examples/jsx/app.tsx');
      const covReal = styleCoverageProblems(styles, appSrc, catalogJson_);
      const covFixtures = [
        ['the input stylesheet removed', styleCoverageProblems(styles.replace(/@import '@affine-ui\/kit\/components\/input\/input\.css';\n?/, ''), appSrc, catalogJson_), /input\.css, which ui-input needs/],
        ['the base stylesheet of the text controls removed', styleCoverageProblems(styles.replace(/@import '@affine-ui\/kit\/components\/text-field\/text-field\.css';\n?/, ''), appSrc, catalogJson_), /text-field\.css/],
        ['the geometry tokens removed', styleCoverageProblems(styles.replace(/@import '@affine-ui\/tokens\/geometry\.css';\n?/, ''), appSrc, catalogJson_), /geometry\.css/],
        ['a tag the app uses that styles.css does not cover', styleCoverageProblems(styles, `${appSrc}\n<ui-select />`, catalogJson_), /select\.css/],
      ];
      const covBad = covFixtures.filter(([, got, re]) => !got.some((p) => re.test(p))).map(([w]) => w);
      check(!covReal.length && !covBad.length, `examples/jsx: styles.css imports the three token files and each stylesheet the catalog's load lists ask of every tag app.tsx uses; ${covFixtures.length} fixtures each red`, `${covReal.join(' | ')}${covBad.length ? `; not caught: ${covBad.join(', ')}` : ''}`);
      // the page for the browser: the bundle the README's project command made, and a variant with the input's stylesheet left out
      const indexHtml = readOf('examples/jsx/index.html');
      const less = sh(`printf '%s\\n' "$(grep -v 'input/input.css' styles.css)" > less.css && npx esbuild less.css --bundle --outdir=dist-less`, proj);
      const rd = (f) => { try { return readFileSync(join(proj, f), 'utf8'); } catch { return ''; } };
      exampleJsx = { index: indexHtml, js: rd('dist/app.js'), css: rd('dist/styles.css'), lessCss: less.status === 0 ? rd('dist-less/less.css') : '' };
      check(!!exampleJsx.js && exampleJsx.css.length > 1000 && /\.\/dist\/app\.js/.test(indexHtml) && /\.\/dist\/styles\.css/.test(indexHtml) && !!exampleJsx.lessCss && exampleJsx.lessCss.length < exampleJsx.css.length, 'examples/jsx: index.html links the dist/app.js and dist/styles.css the README\'s command writes, and a variant bundle without the input stylesheet is smaller (the browser line loads both)', `app.js ${exampleJsx.js.length} bytes, styles.css ${exampleJsx.css.length}, variant ${exampleJsx.lessCss.length}`);
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  }
}

// ---- layers: patterns, blocks and shells (docs/loops/layers/plan.md, L1), from their registries; then each rule proved on a fixture ----
section('layers');
for (const l of await layerLines(diskFs, layerData)) check(l.ok, l.what, l.detail);
{
  // Each layer rule proved on a fixture world, in memory, through the same functions as the repo: a pattern with a script (note), a block that uses a component and the pattern (x), a shell with a private component (y, y-bar), a page that uses them.
  // The world passes as written; each fault below changes it and must print its own problem; each commented-out form of an import, and a skipped CLAUDE.md, must stay green.
  const lines = (n) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join('\n') + '\n';
  const files = {
    'kit/core/element.js': 'export class UIElement extends HTMLElement {}\nexport function define(tag, c) { customElements.define(tag, c); }\n',
    'kit/core/note.js': "export function openNote(el) { return el.localName; }\n// export function closeNote() {}\n",
    'kit/components/button/button.define.js': "globalThis.button = 1;\n",
    'kit/components/card/card.define.js': "globalThis.card = 1;\n",
    'kit/patterns/note/note.manifest.ts': 'export default {};\n',
    'kit/patterns/note/note.css': '/* a fixture */\n@layer kit {\n  /* tokens */\n  aside.note {\n    --_pattern-note-gap: var(--pattern-note-gap, var(--gutter, 0.4375em));\n  }\n  aside.note { display: grid; gap: var(--_pattern-note-gap); }\n  aside.note > [data-part="title"] { font-weight: inherit; }\n}\n',
    'kit/blocks/x/x.manifest.ts': 'export default {};\n',
    'kit/blocks/x/x.js': "import { UIElement } from '../../core/element.js';\nimport { openNote } from '../../core/note.js';\n// import '../../components/card/card.define.js';\nconst probe = 'var(--margin) 3px'; // a block may read and print token values\nconst sel = '#x ui-card, ui-card[open]'; const ok = '<ui-button>Go</ui-button>'; // '<ui-card>' in a comment writes nothing\nconst re = /<ui-card>/g;\nexport class BlockX extends UIElement { connected() { openNote(this); return probe; } }\n",
    'kit/blocks/x/x.define.js': "// @ts-check\n/** Registers <block-x>. */\nimport { define } from '../../core/element.js';\nimport '../../components/button/button.define.js';\nimport { BlockX } from './x.js';\ndefine('block-x', BlockX);\n",
    'kit/blocks/x/x.css': '@layer kit {\n  block-x { display: contents; } /* 3px */\n}\n',
    'kit/blocks/x/CLAUDE.md': lines(60),
    'kit/shells/y/y.manifest.ts': 'export default {};\n',
    'kit/shells/y/y.js': "import { UIElement } from '../../core/element.js';\nexport class ShellY extends UIElement {}\n",
    'kit/shells/y/y.define.js': "// @ts-check\n/** Registers <shell-y>. */\nimport { define } from '../../core/element.js';\nimport './components/bar/bar.define.js';\nimport { ShellY } from './y.js';\ndefine('shell-y', ShellY);\n",
    'kit/shells/y/y.css': '@layer kit {\n  shell-y { display: flex; }\n  shell-y > main { flex: 1; }\n}\n',
    'kit/shells/y/components/registry.ts': 'export default [];\n',
    'kit/shells/y/components/bar/bar.manifest.ts': 'export default {};\n',
    'kit/shells/y/components/bar/bar.js': "import { UIElement } from '../../../../core/element.js';\nexport class ShellYBar extends UIElement {}\n",
    'kit/shells/y/components/bar/bar.define.js': "// @ts-check\n/** Registers <shell-y-bar>. */\nimport { define } from '../../../../core/element.js';\nimport { ShellYBar } from './bar.js';\ndefine('shell-y-bar', ShellYBar);\n",
    'kit/shells/y/components/bar/bar.css': '@layer kit {\n  shell-y-bar { display: block; }\n}\n',
    'demo/y.html': '<!doctype html>\n<link rel="stylesheet" href="../kit/components/button/button.css">\n<link rel="stylesheet" href="../kit/patterns/note/note.css">\n<link rel="stylesheet" href="../kit/blocks/x/x.css">\n<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">\n<link rel="stylesheet" href="../kit/shells/y/y.css">\n'
      + '<shell-y><shell-y-bar></shell-y-bar><main><block-x><aside class="note"></aside></block-x></main></shell-y>\n'
      + '<!-- <script type="module" src="../kit/shells/y/components/bar/bar.define.js"></script> -->\n<script type="module" src="./y.js"></script>\n'
      + "<script type=\"module\">\n  import '../kit/shells/y/y.define.js';\n  // import '../kit/shells/y/components/bar/bar.define.js';\n</script>\n"
      + '<script type="application/json">{"not": "import(\'../kit/shells/y/components/bar/bar.define.js\')"}</script>\n<script>/* import(\'../kit/shells/y/components/bar/bar.define.js\') */ window.x = 1;</script>\n',
    'demo/y.js': "import '../kit/blocks/x/x.define.js';\n// import '../kit/shells/y/components/bar/bar.js';\n",
    'node_modules/pkg/CLAUDE.md': lines(61),
    '.claude/worktrees/other/kit/CLAUDE.md': lines(61),
  };
  const base = { properties: [], tokens: [], colors: [], props: [], children: [], events: [], states: [], provides: [], consumes: [], a11y: { role: null, name: '', keys: [] }, example: '', notes: [], summary: '' };
  const button = list.find((c) => c.id === 'button'), card = list.find((c) => c.id === 'card');
  const world = () => ({
    components: [button, card],
    patterns: [{ ...base, id: 'note', element: 'aside', selector: 'aside.note', css: 'note.css', script: 'kit/core/note.js', exports: [{ name: 'openNote', signature: 'openNote(el) → string' }], tokens: ['--gutter'], properties: [{ name: '--pattern-note-gap', default: 'var(--gutter, 0.4375em)' }] }],
    blocks: [{ ...base, id: 'x', tag: 'block-x', class: 'BlockX', base: 'UIElement', file: 'x.js', css: 'x.css', level: 'region', regions: [{ part: '', required: true, what: 'anything' }], uses: { components: ['button'], patterns: ['note'] }, private: [] }],
    shells: [{ ...base, id: 'y', tag: 'shell-y', class: 'ShellY', base: 'UIElement', file: 'y.js', css: 'y.css', level: 'page', regions: [{ part: 'main', required: true, what: 'main' }], uses: { components: [], patterns: [] }, private: ['bar'] }],
    private: [{ layer: 'shells', owner: 'y', dir: 'kit/shells/y/components', list: [{ ...base, id: 'bar', tag: 'shell-y-bar', class: 'ShellYBar', base: 'UIElement', file: 'bar.js', css: 'bar.css', level: 'region' }] }],
  });
  /** Every problem the rules find in a world: the layer lines, the page links of demo/*.html, the budget. */
  const run = async (map, data) => {
    const fs = memoryFs(map), out = [];
    for (const l of await layerLines(fs, data)) if (!l.ok) out.push(`${l.what}: ${l.detail}`);
    out.push(...await linkProblems(fs, (await linkPages(fs)).filter(([p]) => p.startsWith('demo/')), data));
    for (const l of await budgetLines(fs, 60, 70)) if (!l.ok) out.push(`${l.what}: ${l.detail}`);
    return out;
  };
  const edit = (path, from, to) => (m) => { if (!m[path]?.includes(from)) throw new Error(`the fixture ${path} has no ${JSON.stringify(from)}`); m[path] = m[path].replace(from, to); };
  const add = (path, text) => (m) => { m[path] = text; };
  const drop = (path) => (m) => { delete m[path]; };
  const html = 'demo/y.html', priv = "'../kit/shells/y/components/bar/bar.define.js'";
  // [what, change to the files, change to the registries, a part of the problem it must print]
  const faults = [
    ['a block folder with a shadow-root class and a ui- define file but no manifest', (m) => { m['kit/blocks/z/z.js'] = "export class Z extends HTMLElement { constructor() { super(); this.attachShadow({ mode: 'open' }); } }\n"; m['kit/blocks/z/z.define.js'] = "import { Z } from './z.js';\ncustomElements.define('ui-z', Z);\n"; }, null, 'kit/blocks/z has no z.manifest.ts'],
    ['a pattern folder with only a stylesheet', add('kit/patterns/z/z.css', '@layer kit { z { color: red; } }\n'), null, 'kit/patterns/z has no z.manifest.ts'],
    ['a private folder with no manifest', add('kit/shells/y/components/qux/qux.js', 'export class Qux extends HTMLElement {}\n'), null, 'kit/shells/y/components/qux has no qux.manifest.ts'],
    ['an unlisted block folder', add('kit/blocks/z/z.manifest.ts', ''), null, 'kit/blocks/registry.ts and its folders differ: only in the first: none; only in the second: z'],
    ['an unlisted pattern folder', add('kit/patterns/z/z.manifest.ts', ''), null, 'kit/patterns/registry.ts and its folders differ'],
    ['an unlisted private folder', add('kit/shells/y/components/baz/baz.manifest.ts', ''), null, 'kit/shells/y/components/registry.ts and its folders differ'],
    ['a private folder with no registry', null, (d) => { d.private[0].list = null; }, 'kit/shells/y/components has no registry.ts'],
    ['a private registry.ts with a named export only', null, (d) => { d.private[0].list = []; d.private[0].noDefault = true; }, 'kit/shells/y/components/registry.ts has no default export'],
    ['a layer registry.ts with a named export only', null, (d) => { d.blocks = []; d.noDefault = ['kit/blocks/registry.ts']; }, 'kit/blocks/registry.ts has no default export'],
    ['a ui- tag on a block', null, (d) => { d.blocks[0].tag = 'ui-x'; }, 'tag is ui-x, expected block-x'],
    ['a private component tagged without its owner', null, (d) => { d.private[0].list[0].tag = 'shell-bar'; }, 'tag is shell-bar, expected shell-y-bar'],
    ['a define file that registers two tags', edit('kit/blocks/x/x.define.js', "define('block-x', BlockX);", "define('block-x', BlockX);\ndefine('block-x2', BlockX);"), null, 'kit/blocks/x/x.define.js is missing or is not exactly'],
    ['a define file that registers a tag of another layer', edit('kit/shells/y/components/bar/bar.define.js', "define('shell-y-bar'", "define('ui-bar'"), null, 'bar.define.js is missing or is not exactly'],
    ['a class that registers its tag', edit('kit/shells/y/y.js', 'export class', "customElements.define('shell-y', class {});\nexport class"), null, 'y.js or its base registers a tag'],
    ['uses missing a component its define file bundles', edit('kit/blocks/x/x.js', "// import '../../components/card", "import '../../components/card"), null, 'only in the first: card; only in the second: none (first: what kit/blocks/x/x.define.js bundles'],
    ['uses naming a component its define file does not bundle', null, (d) => { d.blocks[0].uses.components.push('card'); }, 'only in the first: none; only in the second: card (first: what kit/blocks/x/x.define.js bundles'],
    ['uses naming a component that does not exist', null, (d) => { d.blocks[0].uses.components.push('nope'); }, 'uses names the component nope'],
    ['uses not naming a pattern whose script is bundled', null, (d) => { d.blocks[0].uses.patterns = []; }, 'bundles kit/core/note.js, the script of the pattern note, and uses does not name it'],
    ...[['a string', "'<ui-card heading=\"x\"></ui-card>'"], ['a template', '`<ui-card heading="${1}">`'], ['two joined strings', "'<ui-' + 'card>'"], ['upper case', "'<UI-CARD>'"], ['a string after a regex', "/\"/.test('x') && '<ui-card>'"]]
      .map(([how, lit]) => [`a block class writing a tag its uses lack, as ${how}`, edit('kit/blocks/x/x.js', "const probe = 'var(--margin) 3px';", `const probe = 'var(--margin) 3px'; const more = ${lit};`), null, 'x.js writes <ui-card>, which is not in uses.components']),
    ['uses naming a pattern whose script the define file does not bundle', edit('kit/blocks/x/x.js', "import { openNote } from '../../core/note.js';\n", "// import { openNote } from '../../core/note.js';\nconst openNote = (el) => el;\n"), null, 'uses names the pattern note and kit/blocks/x/x.define.js does not bundle its script kit/core/note.js'],
    ['private naming a component the define file does not bundle', edit('kit/shells/y/y.define.js', "import './components/bar/bar.define.js';\n", ''), null, 'private: only in the first: none; only in the second: bar (first: what kit/shells/y/y.define.js bundles'],
    ['private naming a component whose define file only a comment imports', edit('kit/shells/y/y.define.js', "import './components/bar/bar.define.js';\n", "// import './components/bar/bar.define.js';\n"), null, 'private: only in the first: none; only in the second: bar (first: what kit/shells/y/y.define.js bundles'],
    ['private not naming a private component its define file bundles', null, (d) => { d.shells[0].private = []; }, "the manifest's private and kit/shells/y/components/registry.ts differ"],
    ['a pattern script missing an export', null, (d) => { d.patterns[0].exports.push({ name: 'closeNote', signature: '' }); }, 'kit/core/note.js does not export closeNote'],
    ['a pattern selector that is not its element', null, (d) => { d.patterns[0].selector = 'div.note'; }, 'selector div.note does not start at its element aside'],
    ['a pattern rule that does not start at its selector', edit('kit/patterns/note/note.css', 'aside.note > [data-part', 'aside.notes > [data-part'), null, 'the selector `aside.notes > [data-part="title"]` does not start at aside.note'],
    ['a pattern token block with a component stem', edit('kit/patterns/note/note.css', '--_pattern-note-gap: var(--pattern-note-gap,', '--_note-gap: var(--note-gap,'), null, 'is not a private name of pattern-note'],
    ...[['src', `<script type="module" src=${priv}></script>`], ['src in upper case', `<SCRIPT TYPE="MODULE" SRC=${priv}></SCRIPT>`], ['src with spaces', `<script type = "module" src = ${priv} ></script>`], ['src unquoted', '<script src=../kit/shells/y/components/bar/bar.define.js></script>'],
      ['an inline import', `<script type="module">import ${priv};</script>`], ['an inline import()', `<script type="module">await import(${priv});</script>`],
      ['a classic inline script\'s import()', `<script>import(${priv}).then(() => {});</script>`], ['a classic inline script of type text/javascript', `<script type="text/javascript">window.addEventListener('load', () => import(${priv}));</script>`],
      ['a classic inline script in upper case', `<SCRIPT TYPE="TEXT/JAVASCRIPT">import(${priv});</SCRIPT>`]]
      .map(([how, tag]) => [`a page html importing a private folder by ${how}`, edit(html, '<script type="module" src="./y.js">', `${tag}\n<script type="module" src="./y.js">`), null, 'demo/y.html imports ../kit/shells/y/components/bar/bar.define.js, a private component of kit/shells/y']),
    ['a page script importing a private folder', edit('demo/y.js', "// import '../kit/shells/y/components/bar/bar.js'", "import '../kit/shells/y/components/bar/bar.js'"), null, 'demo/y.js imports ../kit/shells/y/components/bar/bar.js'],
    ['a test file importing a private folder by the package', add('kit/test/y.test.js', "import '@affine-ui/kit/shells/y/components/bar/bar.js';\n"), null, 'kit/test/y.test.js imports @affine-ui/kit/shells/y/components/bar/bar.js'],
    ...['gap: 3px', 'gap: 3PX', 'gap: .5px 3.5px'].map((v) => [`${JSON.stringify(v)} in a block's CSS`, edit('kit/blocks/x/x.css', 'display: contents;', `display: contents; ${v};`), null, 'kit/blocks/x/x.css: a 3']),
    ['a rule outside @layer kit', edit('kit/blocks/x/x.css', '@layer kit {', 'block-x { color: red; }\n@layer kit {'), null, '`block-x` is outside @layer kit'],
    ['a block selector that is not its tag', edit('kit/blocks/x/x.css', 'block-x { display', 'block-xy { display'), null, 'the selector `block-xy` does not start at block-x'],
    ['a token read with no properties listed', edit('kit/shells/y/y.css', 'flex: 1;', 'flex: 1; padding: var(--margin, 0.4375em);'), null, 'reads tokens (--margin) and the manifest lists no properties'],
    ['a shell class reading a token', edit('kit/shells/y/y.js', 'export class ShellY extends UIElement {}', "export class ShellY extends UIElement { connected() { this.style.gap = 'var(--margin)'; } }"), null, 'y.js reads a token in script'],
    ['a 4px in a private class', edit('kit/shells/y/components/bar/bar.js', '{}', "{ connected() { this.style.width = '4px'; } }"), null, 'a 4px literal in bar.js'],
    ['a shadow root in a block', edit('kit/blocks/x/x.js', 'connected() {', 'connected() { this.attachShadow({ mode: "open" });'), null, 'uses a shadow root or a slot'],
    ['a nested CLAUDE.md of 61 lines', add('kit/blocks/x/CLAUDE.md', lines(61)), null, 'kit/blocks/x/CLAUDE.md: 61 of 60 lines'],
    ['a skill\'s briefs.md of 61 lines', (m) => { m['.claude/skills/z/SKILL.md'] = 'x\n'; m['.claude/skills/z/briefs.md'] = lines(61); }, null, '.claude/skills/z/briefs.md: 61 of 60 lines'],
    ['a briefs.md line of 71 words', (m) => { m['.claude/skills/z/SKILL.md'] = 'x\n'; m['.claude/skills/z/briefs.md'] = 'w '.repeat(71) + '\n'; }, null, '.claude/skills/z/briefs.md: 1 of 60 lines: 1 line(s) over 70 words'],
    ['a docs/loops/README.md of 61 lines', add('docs/loops/README.md', lines(61)), null, 'docs/loops/README.md: 61 of 60 lines'],
    ['a page using shell-y without linking its private CSS', edit(html, '<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">\n', ''), null, 'demo/y.html uses shell-y and does not link kit/shells/y/components/bar/bar.css'],
    ['a page using block-x without linking a component it uses', edit(html, '<link rel="stylesheet" href="../kit/components/button/button.css">\n', ''), null, 'demo/y.html uses block-x and does not link kit/components/button/button.css'],
    ['a page linking a shell before its private CSS', edit(html, '<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">\n<link rel="stylesheet" href="../kit/shells/y/y.css">', '<link rel="stylesheet" href="../kit/shells/y/y.css">\n<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">'), null, 'demo/y.html links kit/shells/y/components/bar/bar.css after kit/shells/y/y.css'],
    ['a page using the pattern without linking it', edit(html, '<link rel="stylesheet" href="../kit/patterns/note/note.css">\n', ''), null, 'demo/y.html uses the pattern aside.note and does not link kit/patterns/note/note.css'],
  ];
  const problems = [];
  const clean = await run({ ...files }, world()).catch((e) => [`threw: ${line1(e)}`]);
  if (clean.length) problems.push(`the fixture itself fails: ${clean.join(' | ')}`);
  for (const [what, change, data, want] of faults) {
    const map = { ...files }, d = world();
    try { change?.(map); data?.(d); } catch (e) { problems.push(`${what}: ${line1(e)}`); continue; }
    const got = await run(map, d).catch((e) => [`threw: ${line1(e)}`]);
    if (!got.some((p) => p.includes(want))) problems.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  // The line names no count: a fault added later does not rename it.
  check(!problems.length, 'layers: the block, shell and pattern rules catch each fault in their fixtures', problems.join('; '));
}

// ---- schema: each manifest on the schema of kit/manifest.ts, its examples and counter-examples through scripts/validate.mjs, kit/choices.ts; then each rule proved on a fixture ----
section('schema');
const { KINDS } = await import(at('kit/manifest.ts'));
const kitChoices = (await import(at('kit/choices.ts'))).default;
const NEW_KEYS = ['id', 'tag', 'class', 'base', 'file', 'css', 'kinds', 'summary', 'use', 'avoid', 'status', 'props', 'children', 'within', 'effects', 'events', 'states', 'provides', 'consumes', 'phrases', 'tokens', 'colors', 'properties', 'a11y', 'example', 'examples', 'rules', 'counterExamples', 'behaviour'];
const FORMS = ['UIFormElement', 'UITextElement', 'UIToggleElement'];
/** The kinds an ARIA role implies, and the roles a kind needs (a11y.role's first word; none is a manifest with no role). */
const ROLE_KINDS = { button: ['action', 'control'], link: ['action'], textbox: ['control'], combobox: ['control'], spinbutton: ['control'], slider: ['control'], checkbox: ['control'], switch: ['control'], radio: ['option', 'control'], option: ['option'], radiogroup: ['group'], group: ['group'] };
const KIND_ROLES = { action: ['button', 'link'], control: ['button', 'textbox', 'combobox', 'spinbutton', 'slider', 'checkbox', 'switch', 'radio', 'listbox', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tablist', 'tab', 'tree', 'treeitem', 'grid', 'treegrid', 'separator'],
  option: ['option', 'radio', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tab', 'treeitem'] };
/** Split a selector list or a complex selector at a character outside brackets, parentheses and strings. */
function splitTop(s, test) {
  const out = [];
  let depth = 0, quote = null, cur = '';
  for (const ch of s) {
    if (quote) { cur += ch; if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (!depth && test(ch)) { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}
/** Every :state() a selector puts on a tag: a compound's own type, or the plain types of a leading :is()/:where(), or (inside :not(), :is(), :where()) the tags of the compound around it. */
function selectorStates(selector, inherited, out) {
  for (const complex of splitTop(selector, (ch) => ch === ',')) {
    for (const comp of splitTop(complex, (ch) => /[\s>+~]/.test(ch))) {
      const type = /^([a-zA-Z][\w-]*|\*)/.exec(comp)?.[1]?.toLowerCase();
      const rest = comp.slice(type?.length ?? 0);
      const pseudos = [];
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '[') { let d = 1; while (++i < rest.length && d) { if (rest[i] === '[') d++; else if (rest[i] === ']') d--; } i--; continue; }
        if (rest[i] !== ':') continue;
        const m = /^::?([\w-]+)/.exec(rest.slice(i));
        if (!m) continue;
        let j = i + m[0].length, args = null;
        if (rest[j] === '(') { let d = 1, k = j + 1; while (k < rest.length && d) { if (rest[k] === '(') d++; else if (rest[k] === ')') d--; k++; } args = rest.slice(j + 1, k - 1); j = k; }
        pseudos.push({ name: m[1].toLowerCase(), args, at: i });
        i = j - 1;
      }
      let tags = type && type !== '*' ? [type] : null;
      const lead = pseudos[0];
      if (!tags && lead?.at === 0 && ['is', 'where'].includes(lead.name)) { const ts = splitTop(lead.args, (ch) => ch === ','); if (ts.every((t) => /^[a-zA-Z][\w-]*$/.test(t))) tags = ts.map((t) => t.toLowerCase()); }
      tags ??= inherited;
      for (const p of pseudos) {
        if (p.name === 'state' && p.args) for (const t of tags) out.push({ tag: t, state: p.args.trim() });
        else if (['not', 'is', 'where'].includes(p.name) && p.args) selectorStates(p.args, tags, out);
        else if (p.name === 'has' && p.args) selectorStates(p.args, [], out);
      }
    }
  }
  return out;
}
const statesIn = (css) => cssRules(stripComments(css)).flatMap((r) => selectorStates(r.selector, [], []));
const nameOfState = (s) => (typeof s === 'string' ? s : s?.name);
/** What is wrong with a manifest's shape. ctx: { components (tags and their parts), sheets [{ file, text }], choices }. Every component manifest is on the schema. */
// ---- conformance (docs/loops/parity/plan.md, L1 and L2): a11y.apgPattern, tabStops and keymap on the schema, and the drive of a state; the browser part runs the rows ----
const { FROZEN } = await import(at('kit/test/cases.js'));
/** A role whose component takes focus and so must state its APG pattern, its tab stops and a keymap (outside FROZEN). */
const INTERACTIVE_ROLES = new Set(['button', 'link', 'checkbox', 'switch', 'radio', 'radiogroup', 'combobox', 'listbox', 'slider', 'spinbutton', 'textbox', 'searchbox', 'tab', 'tablist', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'tree', 'treeitem', 'grid', 'treegrid']);
const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/';
/** Each row of `a.keymap` has the KeyRow shape of kit/manifest.ts and says a line of `a.keys`, word for word. Shared by the component schema and the layer schema. */
function keymapRowProblems(a) {
  const p = [];
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const strs = (x) => Array.isArray(x) && x.every(str);
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  if (!Array.isArray(a.keymap)) return ['a11y.keymap is not a list of rows'];
  a.keymap.forEach((r, i) => {
    const w = `keymap row ${i + 1}`;
    if (!isObj(r)) { p.push(`${w} is not a row`); return; }
    keysIn(r, ['says', 'markup', 'start', 'before', 'keys', 'expect'], w);
    if (!(a.keys ?? []).includes(r.says)) p.push(`${w} says ${JSON.stringify(r.says)}, which is not a line of a11y.keys, word for word`);
    if (!str(r.start)) p.push(`${w} has no start (a selector, or 'tab')`);
    if (r.markup !== undefined && !str(r.markup)) p.push(`${w}: markup is not markup`);
    if (!strs(r.keys) || !r.keys.length) p.push(`${w} has no keys`);
    if (r.before !== undefined && !strs(r.before)) p.push(`${w}: before is not a list of keys`);
    if (!isObj(r.expect) || !Object.keys(r.expect).length) { p.push(`${w} expects nothing`); return; }
    keysIn(r.expect, ['focus', 'active', 'attrs', 'states', 'changes'], `${w} expect`);
    for (const k of ['focus', 'active']) if (k in r.expect && !str(r.expect[k])) p.push(`${w}: expect.${k} is not a selector`);
    if ('changes' in r.expect && !(Number.isInteger(r.expect.changes) && r.expect.changes >= 0)) p.push(`${w}: expect.changes is not a whole number`);
    if ('attrs' in r.expect && (!isObj(r.expect.attrs) || Object.values(r.expect.attrs).some((v) => !isObj(v) || Object.values(v).some((x) => x !== null && typeof x !== 'string')))) p.push(`${w}: expect.attrs is not { selector: { attribute: text or null } }`);
    if ('states' in r.expect && (!isObj(r.expect.states) || Object.values(r.expect.states).some((v) => typeof v !== 'boolean'))) p.push(`${w}: expect.states is not { state or selector: true or false }`);
  });
  return p;
}
function a11yProblems(m) {
  const p = [];
  const a = m.a11y;
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const strs = (x) => Array.isArray(x) && x.every(str);
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  if (!isObj(a)) return ['a11y is not { role, name, keys }'];
  keysIn(a, ['role', 'name', 'keys', 'apgPattern', 'tabStops', 'keymap'], 'a11y');
  if (!strs(a.keys)) p.push('a11y.keys is not a list of sentences');
  if (a.apgPattern !== undefined && a.apgPattern !== null) {
    if (!isObj(a.apgPattern) || !str(a.apgPattern.name) || !str(a.apgPattern.url)) p.push('a11y.apgPattern is not { name, url } or null');
    else { keysIn(a.apgPattern, ['name', 'url'], 'a11y.apgPattern'); if (!a.apgPattern.url.startsWith(APG)) p.push(`a11y.apgPattern.url ${a.apgPattern.url} is not an APG pattern page (${APG}…)`); }
  }
  if (a.tabStops !== undefined && !(Number.isInteger(a.tabStops) && a.tabStops >= 0)) p.push('a11y.tabStops is not a whole number');
  if (a.keymap !== undefined) {
    p.push(...keymapRowProblems(a));
    if (Array.isArray(a.keymap)) for (const line of a.keys ?? []) if (!a.keymap.some((r) => r?.says === line)) p.push(`the line of a11y.keys ${JSON.stringify(line)} is the says of no keymap row: write a row that proves it, or move the sentence to behaviour`);
  }
  const role = /^[a-z]+/.exec(a.role ?? '')?.[0] ?? null;
  if (!FROZEN.includes(m.id) && INTERACTIVE_ROLES.has(role)) {
    if (a.apgPattern === undefined) p.push(`a11y.role is ${role}: name its APG pattern in a11y.apgPattern ({ name, url }, or null when none covers it)`);
    if (a.tabStops === undefined) p.push(`a11y.role is ${role}: say how many Tab stops its example has in a11y.tabStops`);
    if (!Array.isArray(a.keymap) || !a.keymap.length) p.push(`a11y.role is ${role}: a keymap is required outside the frozen 18 (kit/manifest.ts, KeyRow)`);
  }
  for (const s of m.states ?? []) {
    if (!isObj(s) || s.drive === undefined) continue;
    const d = s.drive;
    if (!isObj(d) || ('keys' in d) === ('attrs' in d)) p.push(`state ${s.name}: drive is not { keys, start? } or { attrs }`);
    else if ('keys' in d) { keysIn(d, ['keys', 'start'], `state ${s.name} drive`); if (!strs(d.keys) || !d.keys.length) p.push(`state ${s.name}: drive.keys is not a list of keys`); if ('start' in d && !str(d.start)) p.push(`state ${s.name}: drive.start is not a selector`); }
    else { keysIn(d, ['attrs'], `state ${s.name} drive`); if (!isObj(d.attrs) || Object.values(d.attrs).some((v) => typeof v !== 'string')) p.push(`state ${s.name}: drive.attrs is not { attribute: text }`); }
  }
  return p;
}
function schemaProblems(m, ctx) {
  const p = [];
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  const declared = new Set((m.states ?? []).map(nameOfState));
  for (const sheet of ctx.sheets) for (const s of statesIn(sheet.text)) if (s.tag === m.tag && !declared.has(s.state)) p.push(`${sheet.file} styles ${m.tag}:state(${s.state}), which states does not declare`);
  for (const k of Object.keys(m)) if (!NEW_KEYS.includes(k)) p.push(k === 'level' ? 'level: kinds holds it, so delete level' : k === 'notes' ? 'notes: they move, word for word, into behaviour' : `the unknown key ${k}`);
  p.push(...phraseProblems(m));
  if (!Array.isArray(m.kinds) || !m.kinds.length) p.push('kinds is missing or not a list of kinds');
  else {
    for (const k of m.kinds) if (!KINDS.includes(k)) p.push(`the kind ${k} is not one of ${KINDS.join(', ')} (kit/manifest.ts; a new kind is asked of the user)`);
    if (new Set(m.kinds).size !== m.kinds.length) p.push('kinds names a kind twice');
    if (FORMS.includes(m.base) && !m.kinds.includes('form-control')) p.push(`its base ${m.base} is a form base, and kinds lacks form-control`);
    if (!FORMS.includes(m.base) && m.kinds.includes('form-control')) p.push(`form-control in kinds, and its base ${m.base} is not a form base`);
  }
  // kinds against the role the manifest states (a11y.role, first word): the validator's accepts, its interactive test and the native-control lines read kinds, so a kind a role implies must be there, and a kind no role backs must not.
  if (Array.isArray(m.kinds)) {
    const role = /^[a-z]+/.exec(m.a11y?.role ?? '')?.[0] ?? null;
    const implied = ROLE_KINDS[role] ?? [];
    for (const k of implied) if (!m.kinds.includes(k)) p.push(`a11y.role is ${role} and kinds lacks ${k}: a ${role} is ${implied.join(' and ')} (the validator's accepts and interactive tests read kinds; the table is ROLE_KINDS in scripts/check.mjs)`);
    for (const [k, roles] of Object.entries(KIND_ROLES)) if (m.kinds.includes(k) && !roles.includes(role)) p.push(`${k} in kinds, and a11y.role is ${role ?? 'none'}: ${k} needs a role of ${roles.join(', ')} (KIND_ROLES in scripts/check.mjs; a new role such as menuitem or tab goes in that table and ROLE_KINDS)`);
  }
  // A prop's purpose, where its type or name settles it (the catalog a model reads shows it): an enum is config, name is id, a form state is state, defaultValue is config.
  for (const pr of m.props ?? []) {
    const want = pr.type === 'enum' ? 'config' : pr.name === 'name' ? 'id' : ['disabled', 'required', 'checked', 'readonly'].includes(pr.name) ? 'state' : pr.name === 'defaultValue' ? 'config' : null;
    if (want && pr.purpose !== undefined && pr.purpose !== want) p.push(`prop ${pr.name} has the purpose ${pr.purpose}, and ${pr.type === 'enum' ? 'an enum' : pr.name} is ${want}`);
  }
  if (!str(m.use)) p.push('use is missing: say when to choose it');
  if (!['stable', 'experimental'].includes(m.status)) p.push('status is not stable or experimental');
  if (!Array.isArray(m.states)) p.push('states is not a list (an empty list if it has none)');
  if (!Array.isArray(m.behaviour) || m.behaviour.some((b) => typeof b !== 'string')) p.push('behaviour is not a list of sentences');
  if (!Array.isArray(m.effects)) p.push('effects is not a list (an empty list if it does nothing to what is inside)');
  for (const e of m.effects ?? []) { keysIn(e, ['on', 'does'], 'an effect'); if (e.on !== '*' && !KINDS.includes(e.on)) p.push(`an effect on ${e.on}, which is not a kind or *`); if (!str(e.does)) p.push('an effect with no does'); }
  for (const pr of m.props ?? []) {
    keysIn(pr, ['name', 'type', 'default', 'values', 'attribute', 'note', 'purpose', 'required', 'valueNotes'], `prop ${pr.name}`);
    if (!['content', 'id', 'state', 'config'].includes(pr.purpose)) p.push(`prop ${pr.name} has no purpose (content, id, state or config)`);
    if ('required' in pr && typeof pr.required !== 'boolean') p.push(`prop ${pr.name}: required is not true or false`);
    if (pr.type === 'enum') { const keys = Object.keys(pr.valueNotes ?? {}); if (!pr.valueNotes || !same(keys, pr.values ?? [])) p.push(`prop ${pr.name}: valueNotes and values differ: ${diff(keys, pr.values ?? [])}`); }
    else if (pr.valueNotes) p.push(`prop ${pr.name} is not an enum and has valueNotes`);
  }
  for (const c of m.children ?? []) {
    keysIn(c, ['part', 'by', 'what', 'accepts', 'count', 'order'], `part "${c.part}"`);
    for (const t of c.accepts ?? []) {
      if (/^ui-/.test(t) || t.includes('-') && !KINDS.includes(t)) p.push(`part "${c.part}" accepts ${t}: a ui- tag is never in accepts; name its kind`);
      else if (!KINDS.includes(t) && t !== 'text' && !/^[a-z][a-z0-9]*$/.test(t)) p.push(`part "${c.part}" accepts ${t}, which is not a kind, text or a native tag`);
    }
    if (c.count !== undefined && !['one', 'optional', 'many'].includes(c.count)) p.push(`part "${c.part}": count ${c.count} is not one, optional or many`);
    if (c.order !== undefined && !['first', 'last', 'any'].includes(c.order)) p.push(`part "${c.part}": order ${c.order} is not first, last or any`);
  }
  for (const w of m.within ?? []) {
    const mm = /^([a-z][a-z0-9-]*)(?: > \[data-part=([\w-]+)\])?$/.exec(w);
    const host = mm && ctx.components.find((c) => c.tag === mm[1]);
    if (!mm) p.push(`within "${w}" is not <tag> or <tag> > [data-part=<part>]`);
    else if (!host) p.push(`within "${w}" names ${mm[1]}, which is not a kit component`);
    else if (mm[2] && !host.children.some((c) => c.part === mm[2])) p.push(`within "${w}": ${mm[1]} has no part ${mm[2]}`);
  }
  for (const e of m.events ?? []) keysIn(e, ['name', 'when', 'detail', 'value'], `event ${e.name}`);
  for (const s of m.states ?? []) if (!isObj(s) || !str(s.name) || !str(s.means) || !str(s.reach)) p.push(`state ${nameOfState(s)} is not { name, means, reach }`); else keysIn(s, ['name', 'means', 'reach', 'drive'], `state ${s.name}`);
  p.push(...a11yProblems(m));
  const ruleIds = (m.rules ?? []).map((r) => r.id);
  if (!Array.isArray(m.rules)) p.push('rules is not a list (an empty list if it has none)');
  for (const r of m.rules ?? []) {
    keysIn(r, ['id', 'text'], `rule ${r.id}`);
    if (BUILT_IN.includes(r.id)) p.push(`rule ${r.id} takes the id of a built-in error: every markup is checked for that already`);
    else if (!RULES.includes(r.id)) p.push(`rule ${r.id}: the validator does not implement it (scripts/validate.mjs RULES: ${RULES.join(', ')})`);
    if (!str(r.text)) p.push(`rule ${r.id} has no text`);
    if (!(m.counterExamples ?? []).some((x) => x.breaks === r.id)) p.push(`no counter-example trips rule ${r.id}: a rule nothing trips is a rule nothing enforces`);
  }
  if (!Array.isArray(m.counterExamples) || !m.counterExamples.length) p.push('no counter-example: every manifest has at least one');
  for (const x of m.counterExamples ?? []) {
    keysIn(x, ['title', 'markup', 'breaks', 'fix'], `counter-example "${x.title}"`);
    if (!BUILT_IN.includes(x.breaks) && !ruleIds.includes(x.breaks)) p.push(`counter-example "${x.title}" breaks ${x.breaks}, which is no built-in error and none of its rules`);
  }
  if (!Array.isArray(m.examples)) p.push('examples is not a list');
  for (const e of m.examples ?? []) { keysIn(e, ['title', 'markup'], 'an example'); if (!str(e.title) || !str(e.markup)) p.push('an example with no title or markup'); }
  for (const a of m.avoid ?? []) {
    keysIn(a, ['when', 'instead', 'why'], 'an avoid');
    if (a.instead === m.tag) { p.push(`avoid "${a.when}": instead is ${m.tag} itself`); continue; }
    // Every choice that holds the instead; the avoid stands when one of them also has an option for this tag (an option can sit in several choices: ui-select, ui-tabs).
    const holding = ctx.choices.filter((ch) => ch.options.some((o) => o.use === a.instead));
    const forTag = (ch) => ch.options.some((o) => o.use === m.tag || o.use.startsWith(m.tag + ' '));
    if (!holding.length) p.push(`avoid "${a.when}": instead "${a.instead}" is the use of no option in kit/choices.ts`);
    else if (!holding.some(forTag)) p.push(holding.length === 1 ? `avoid "${a.when}": the choice ${holding[0].id} has no option for ${m.tag}` : `avoid "${a.when}": no choice that holds ${a.instead} (${holding.map((ch) => ch.id).join(', ')}) has an option for ${m.tag}`);
  }
  return p;
}
/** Each example and each fix passes the validator and draws no `accepts` advice (a manifest's own markup holds only what it accepts); each counter-example fails with exactly its rule. */
function exampleProblems(m, cat) {
  const p = [];
  const say = (r) => r.errors.map((e) => `${e.id} (${e.at}: ${e.message})`).join('; ');
  const unaccepted = (r) => r.advice.filter((a) => a.id === 'accepts').map((a) => `${a.at}: ${a.message}`).join('; ');
  for (const [title, markup] of [['example', m.example], ...(m.examples ?? []).map((e) => [`example "${e.title}"`, e.markup])]) {
    const r = validate(markup, cat, { fragment: true });
    if (r.errors.length) p.push(`its ${title} fails: ${say(r)}`);
    if (unaccepted(r)) p.push(`its ${title} holds what its parts do not accept (accepts advice): ${unaccepted(r)}`);
  }
  for (const x of m.counterExamples ?? []) {
    const r = validate(x.markup, cat);
    const advised = ADVICE_RULES.includes(x.breaks); // a rule of advice (L-077): the counter-example draws that advice and no error
    const ids = advised ? [...new Set(r.advice.filter((a) => a.id === x.breaks).map((a) => a.id))] : [...new Set(r.errors.map((e) => e.id))];
    if (advised && r.errors.length) p.push(`counter-example "${x.title}" fails with ${say(r)}, and ${x.breaks} is advice: it must draw no error`);
    else if (ids.length !== 1 || ids[0] !== x.breaks) p.push(`counter-example "${x.title}" fails with ${ids.join(', ') || 'nothing'}, not ${x.breaks} alone${r.errors.length ? `: ${say(r)}` : ''}`);
    const f = validate(x.fix, cat);
    if (f.errors.length) p.push(`the fix of counter-example "${x.title}" fails: ${say(f)}`);
    if (advised && f.advice.some((a) => a.id === x.breaks)) p.push(`the fix of counter-example "${x.title}" still draws the advice ${x.breaks}`);
    if (unaccepted(f)) p.push(`the fix of counter-example "${x.title}" holds what its parts do not accept (accepts advice): ${unaccepted(f)}`);
  }
  return p;
}
const kitSheets = [];
for (const o of list) for (const file of cssFiles(o)) if (!kitSheets.some((s) => s.file === file)) kitSheets.push({ file, text: await read('kit/components', file).catch(() => '') });
for (const file of layerSheets) kitSheets.push({ file, text: await read(file).catch(() => '') });
const kitCatalog = await catalog();
for (const m of list) {
  const bad = schemaProblems(m, { components: list, sheets: kitSheets, choices: kitChoices });
  check(!bad.length, `kit/${m.id}: the manifest holds to the schema`, bad.join('; '));
  const exBad = exampleProblems(m, kitCatalog);
  check(!exBad.length, `kit/${m.id}: its examples pass the validator and each counter-example fails for its rule alone`, `${exBad.join('; ')} (npm run validate -- --fresh <file> prints the same; scripts/validate.mjs's header says what each id means)`);
}
{
  const p = [];
  const ids = kitChoices.map((c) => c.id);
  if (new Set(ids).size !== ids.length) p.push('two choices share an id');
  for (const c of kitChoices) {
    for (const k of Object.keys(c)) if (!['id', 'question', 'options'].includes(k)) p.push(`choice ${c.id} has the unknown key ${k}`);
    if (!c.question?.trim() || !Array.isArray(c.options) || c.options.length < 2) p.push(`choice ${c.id} needs a question and two options or more`);
    for (const o of c.options ?? []) {
      if (!o.when?.trim() || !o.use?.trim()) p.push(`choice ${c.id}: an option has no when or use`);
      const tag = /^(ui-[a-z-]+)(?:\s|$)/.exec(o.use ?? '')?.[1];
      if (tag && !list.some((m) => m.tag === tag)) p.push(`choice ${c.id}: ${tag} is not a kit component`);
      if (!tag && !/^a native </.test(o.use ?? '')) p.push(`choice ${c.id}: "${o.use}" is neither a kit tag nor "a native <…>"`);
    }
  }
  check(!p.length, 'kit/choices.ts: each choice has a question and options that name a kit tag or a native element (each avoid is checked against it in its manifest\'s schema line)', p.join('; '));
}
// Every choice is named by some manifest's avoid: an avoid names a choice when its instead is the use of one of the choice's options and
// the choice has an option for the manifest's own tag (the schema line's rule), so a consumer who reaches for the wrong option is told.
// UNNAMED_CHOICES: a choice left with no avoid on purpose, by id, each with its reason in a comment. None since L-028.
const UNNAMED_CHOICES = [];
/** The ids of the choices no avoid of `manifests` names, but those in `except`. */
const unnamedChoices = (choices, manifests, except = []) => choices.filter((ch) => !except.includes(ch.id) && !manifests.some((m) => (m.avoid ?? []).some((a) => a.instead !== m.tag
  && ch.options.some((o) => o.use === a.instead) && ch.options.some((o) => o.use === m.tag || o.use.startsWith(m.tag + ' '))))).map((ch) => ch.id);
{
  const left = unnamedChoices(kitChoices, list, UNNAMED_CHOICES);
  check(!left.length, 'kit/choices.ts: every choice is named by the avoid of a manifest that has an option in it', `no avoid names ${left.join(', ')}: add one to the manifest of the option a consumer would wrongly reach for, its instead the right option's use word for word, or list the choice in UNNAMED_CHOICES in scripts/check.mjs with the reason`);
  const faults = [];
  const fixture = { id: 'fixture', question: 'Which?', options: [{ when: 'a', use: 'ui-avatar' }, { when: 'b', use: 'ui-spinner' }] };
  const avatar = (instead) => ({ tag: 'ui-avatar', avoid: [{ when: 'x', instead, why: 'y' }] });
  for (const [what, choices, manifests, except, want] of [
    ['a choice no avoid of the kit names', [fixture], list, [], ['fixture']],
    ['an avoid whose instead is in the choice, on a tag with no option in it', [fixture], [{ tag: 'ui-button', avoid: [{ when: 'x', instead: 'ui-spinner', why: 'y' }] }], [], ['fixture']],
    ['an avoid whose instead is its own tag', [fixture], [avatar('ui-avatar')], [], ['fixture']],
    ['an avoid whose instead is in another choice only', [fixture], [avatar('ui-select')], [], ['fixture']],
    ['an avoid that names it', [fixture], [avatar('ui-spinner')], [], []],
    ['a choice listed as an exception', [fixture], [], ['fixture'], []],
  ]) { const got = unnamedChoices(choices, manifests, except); if (JSON.stringify(got) !== JSON.stringify(want)) faults.push(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
  check(!faults.length, 'kit/choices.ts: the every-choice-named line catches each fault in its fixtures (6 fixtures)', faults.join('; '));
}
// kit/a2ui.ts (L-086): the A2UI basic catalog mapped to Affine markup is plain data nothing reads, so this line ties it to the kit: every ui-, block-
// or shell- tag and every pattern selector it names in an `affine` field exists, so a rename or a removal cannot leave the table stale.
/** The names in `table` (A2uiComponent[]) that are no tag or selector of `known`. */
const a2uiUnknown = (table, known) => table.flatMap((c) => (c.affine.match(/\b(?:ui|block|shell)-[a-z-]+|\b[a-z]+\.[a-z-]+/g) ?? []).filter((n) => !known.has(n)).map((n) => `${c.a2ui}: ${n}`));
{
  const { a2uiBasicCatalog } = await import(at('kit/a2ui.ts'));
  const layerTags = [];
  for (const reg of ['kit/blocks/registry.ts', 'kit/shells/registry.ts']) layerTags.push(...((await import(at(reg))).default ?? []).map((m) => m.tag));
  const selectors = ((await import(at('kit/patterns/registry.ts'))).default ?? []).map((m) => m.selector);
  const known = new Set([...list.map((m) => m.tag), ...layerTags, ...selectors]);
  const bad = a2uiUnknown(a2uiBasicCatalog, known);
  check(!bad.length && a2uiBasicCatalog.length === 18, 'kit/a2ui.ts: the 18 A2UI basic components each map to a tag or pattern the kit holds', bad.length ? `names no kit element: ${bad.join(', ')}` : `${a2uiBasicCatalog.length} entries, not 18`);
  const faults = [];
  for (const [what, table, want] of [
    ['a renamed tag', [{ a2ui: 'Text', affine: 'ui-texty', props: [] }], ['Text: ui-texty']],
    ['a missing pattern', [{ a2ui: 'Divider', affine: 'hr.rule', props: [] }], ['Divider: hr.rule']],
    ['a known tag with its attribute', [{ a2ui: 'Row', affine: 'ui-stack row', props: [] }], []],
  ]) { const got = a2uiUnknown(table, known); if (JSON.stringify(got) !== JSON.stringify(want)) faults.push(`${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); }
  check(!faults.length, 'kit/a2ui.ts: the mapping line catches a renamed tag and a missing pattern (3 fixtures)', faults.join('; '));
  // L-208: the machine-readable half of the table, which kit/core/a2ui.js reads. Each `tags` entry is a kit tag or pattern selector; each `attr` is an attribute of one of those tags (a prop, by propAttribute); a `values` map is held to the prop's enum.
  const a2uiTies = (table, byTag) => table.flatMap((c) => {
    const out = [];
    if (!c.tags?.length) out.push(`${c.a2ui}: no tags`);
    for (const t of c.tags ?? []) if (!known.has(t)) out.push(`${c.a2ui}: tag ${t} is no kit tag or selector`);
    for (const p of c.props) if (p.attr) {
      const owners = (c.tags ?? []).map((t) => byTag.get(t)).filter(Boolean), prop = owners.flatMap((e) => e.props).find((q) => propAttribute(q) === p.attr);
      if (!prop) out.push(`${c.a2ui}: ${p.from} sets ${p.attr}, which no tag of ${(c.tags ?? []).join(', ')} has`);
      else if (prop.type === 'enum') for (const v of Object.values(p.values ?? {})) if (!prop.values.includes(v)) out.push(`${c.a2ui}: ${p.from} maps to ${v}, not one of ${prop.values.join(', ')}`);
    }
    return out;
  });
  {
    // locale-not-between (L-230, L-261): a ui-locale inside a kit element hides what it wraps from it; one holding only its phrases script hides nothing
    const real = JSON.parse(await read('kit/catalog.json')), F = { fragment: true };
    const ids = (m) => validate(m, real, F).errors.map((e) => e.id);
    const only = ids('<ui-select aria-label="S"><ui-locale><script type="application/json" data-part="phrases">{}</script></ui-locale><ui-option value="a">A</ui-option></ui-select>');
    const holds = ids('<ui-select aria-label="S"><ui-locale><ui-option value="a">A</ui-option></ui-locale></ui-select>');
    check(!only.includes('locale-not-between') && holds.includes('locale-not-between'), 'validate: a ui-locale inside a kit element is between only when it holds more than its script (2 fixtures)', `script only: [${only}]; an option inside: [${holds}]: the rule in scripts/validate.mjs reads the locale's element children other than script`);
  }
  const byTagKit = new Map(catalogEntries(JSON.parse(await read('kit/catalog.json'))).filter((x) => x.entry.tag).map((x) => [x.entry.tag, x.entry]));
  const ties = a2uiTies(a2uiBasicCatalog, byTagKit);
  const tied = [
    ['no tags', [{ a2ui: 'Text', tags: [], props: [] }], 'no tags'],
    ['an unknown tag', [{ a2ui: 'Text', tags: ['ui-texty'], props: [] }], 'ui-texty is no kit tag'],
    ['an attribute no tag has', [{ a2ui: 'Text', tags: ['ui-text'], props: [{ from: 'x', attr: 'nosuch' }] }], 'sets nosuch'],
    ['a value outside the enum', [{ a2ui: 'Text', tags: ['ui-text'], props: [{ from: 'variant=h1', attr: 'variant', values: { h1: 'giant' } }] }], 'maps to giant'],
  ].filter(([, table, want]) => !a2uiTies(table, byTagKit).some((m) => m.includes(want))).map(([what]) => what);
  check(!ties.length && !tied.length, 'kit/a2ui.ts: each component lists its `tags` (kit tags or selectors) and each `attr` and `values` row names an attribute of one of them and a value of its enum; a table with no tags, an unknown tag, an attribute no tag has or a value off the enum is refused (4 fixtures)', `${ties.slice(0, 4).join('; ')}${tied.length ? `; the fixtures did not fail: ${tied.join(', ')}` : ''}`);
  // lib.mjs keeps its own copy of the validator's global attributes (the two cannot import each other): the copies are equal
  const validator = await import('./validate.mjs');
  check(isDeepStrictEqual([...validator.GLOBAL].sort(), [...GLOBAL_ATTRS].sort()) && isDeepStrictEqual([...validator.FORM_GLOBAL], [...FORM_GLOBAL_ATTRS]) && !isDeepStrictEqual([...validator.GLOBAL].sort(), [...GLOBAL_ATTRS, 'nosuch'].sort()), "scripts/lib.mjs: the global attributes its schemas allow (GLOBAL) are the validator's own (GLOBAL and FORM_GLOBAL of scripts/validate.mjs); a copy with one more is not equal (fixture)", 'update the list in lib.mjs to match validate.mjs');
}
// The validator proved on a fixture catalog, made in memory by catalogFrom from fixture manifests on the schema (THE TABLE's rows, trimmed), so it does not move as the real manifests change.
const fx = (id, kinds, o = {}) => ({ id, tag: `ui-${id}`, class: 'X', base: o.base ?? 'UIElement', file: `${id}.js`, css: `${id}.css`, kinds, status: o.status ?? 'stable', summary: id, use: id, props: o.props ?? [], children: o.children ?? [],
  ...(o.within ? { within: o.within } : {}), effects: [], events: [], states: [], provides: o.provides ?? [], consumes: o.consumes ?? [], tokens: [], colors: [], properties: [], a11y: { role: null, name: '', keys: [] },
  example: `<ui-${id}></ui-${id}>`, examples: [], rules: (o.rules ?? []).map((r) => ({ id: r, text: r })), counterExamples: [], behaviour: [] });
const str = (name, purpose = 'content') => ({ name, type: 'string', default: '', purpose });
const bool = (name) => ({ name, type: 'boolean', default: false, purpose: 'state' });
const en = (name, values) => ({ name, type: 'enum', default: values[0], values, purpose: 'config', valueNotes: Object.fromEntries(values.map((v) => [v, v])) });
const part = (p, by, accepts, more = {}) => ({ part: p, by, what: p || 'content', ...(accepts ? { accepts } : {}), ...more });
const fixtureComponents = [
  fx('icon', ['icon', 'part'], { props: [str('name', 'id'), en('size', ['md', 'sm', 'lg'])], children: [part('glyph', 'element'), part('', 'author', ['svg'], { count: 'optional' })] }),
  fx('button', ['action', 'form-control', 'control'], { base: 'UIFormElement', props: [str('name', 'id'), bool('disabled'), en('variant', ['default', 'primary', 'quiet']), en('type', ['button', 'submit', 'reset']), en('size', ['md', 'sm'])], children: [part('', 'author', ['text', 'icon']), part('submit', 'element')], rules: ['icon-only-needs-name'] }),
  fx('field', ['field'], { props: [str('label'), str('help'), en('layout', ['auto', 'stacked', 'inline', 'hidden'])], children: [part('label', 'element', ['text']), part('', 'author', ['form-control', 'input', 'select', 'textarea']), part('help', 'element', ['text'])], rules: ['field-needs-label', 'field-one-control'] }),
  fx('input', ['form-control', 'control'], { base: 'UITextElement', props: [str('name', 'id'), str('placeholder'), { name: 'maxlength', type: 'number', default: -1, purpose: 'config' }, bool('disabled')], children: [part('', 'author', ['icon', 'text', 'action', 'form-control']), part('text', 'element', [])], rules: ['needs-name', 'nests-small-controls'] }),
  fx('select', ['form-control', 'control'], { base: 'UIFormElement', provides: ['SelectContext'], props: [str('name', 'id'), str('placeholder')], children: [part('', 'author', ['icon'], { count: 'optional', order: 'first' }), part('list', 'author', ['option']), part('value', 'element'), part('chevron', 'element')], rules: ['needs-name'] }),
  fx('option', ['option', 'part'], { consumes: ['SelectContext'], within: ['ui-select > [data-part=list]'], props: [str('value', 'id'), bool('disabled')], children: [part('', 'author', ['text', 'icon']), part('label', 'author', ['text']), part('end', 'author', ['text'])], rules: ['needs-text', 'option-label-in-part'] }),
  { ...fx('card', ['surface'], { props: [str('heading')], children: [part('heading', 'element', ['text']), part('description', 'author', ['text']), part('', 'author'), part('actions', 'author', ['action', 'a'])] }),
    counterExamples: [{ title: 'An input among the actions', markup: '<ui-card heading="x"><div data-part="actions"><ui-input aria-label="E"></ui-input></div></ui-card>', breaks: 'accepts', fix: '<ui-card heading="x"><ui-input aria-label="E"></ui-input><div data-part="actions"><ui-button>Go</ui-button></div></ui-card>' }] },
  fx('join', ['group'], { children: [part('', 'author', ['form-control'])], rules: ['join-needs-joinable'] }),
  fx('radio-group', ['group', 'form-control'], { base: 'UIFormElement', provides: ['RadioContext'], props: [str('name', 'id'), str('value', 'state')], children: [part('', 'author', ['option', 'group'])], rules: ['needs-name'] }),
  fx('radio', ['option', 'control'], { consumes: ['RadioContext'], props: [{ ...str('value', 'id'), required: true }, bool('disabled')], children: [part('mark', 'element'), part('', 'author', ['text', 'icon'])], rules: ['needs-text'] }),
  fx('beta', ['surface'], { status: 'experimental' }),
  fx('checkbox', ['form-control', 'control'], { base: 'UIToggleElement', props: [str('name', 'id'), bool('disabled'), en('size', ['md', 'sm', 'lg'])], children: [part('mark', 'element'), part('', 'author', ['text', 'icon'])], rules: ['needs-text'] }),
  fx('pair', ['surface'], { children: [part('', 'author', ['action'], { count: 'one', order: 'last' }), part('body', 'author', ['text'])] }), // fixture only: count one, order last
  fx('image', ['part'], { props: [str('src'), str('alt'), en('variant', ['medium-feature', 'header'])], children: [part('image', 'element')], rules: ['needs-alt'] }),
];
const fixtureCss = { button: 'ui-button { border-radius: VAR( --radius-start, 1px); }', input: 'ui-input { border-radius: var(--radius-start, 1px) var(--radius-end); }', select: '/* var(--radius-start) */ ui-select { color: red; }' };
const fixtureCatalog = (comps = fixtureComponents) => catalogFrom({ components: comps, choices: kitChoices, kinds: KINDS, version: '0.0.0', css: (m) => fixtureCss[m.id] ?? '' });
// The parser forms, each with the tree it must give. The browser line holds each engine's <template> parse to the same trees.
const PARSER_FORMS = [
  ['a comment', '<!-- a note --><ui-button>Save</ui-button>', [{ comment: ' a note ' }, ['ui-button', [], ['Save']]]],
  ['an upper-case tag and attribute', '<UI-BUTTON VARIANT="primary">Save</UI-BUTTON>', [['ui-button', [['variant', 'primary']], ['Save']]]],
  ['unquoted and bare attributes', '<ui-button variant=primary disabled>Save</ui-button>', [['ui-button', [['variant', 'primary'], ['disabled', '']], ['Save']]]],
  ['a <br>', '<ui-button>Save<br>now</ui-button>', [['ui-button', [], ['Save', ['br', [], []], 'now']]]],
  ['& and &amp;', '<ui-button aria-label="Save &amp; close">Fish & chips &lt;3&#33;</ui-button>', [['ui-button', [['aria-label', 'Save & close']], ['Fish & chips <3!']]]],
  ['> inside quotes', '<ui-button aria-label="a > b">x</ui-button>', [['ui-button', [['aria-label', 'a > b']], ['x']]]],
  ['a <p> closed by a <div>', '<ui-card><p data-part="description">a<div>b</div></ui-card>', [['ui-card', [], [['p', [['data-part', 'description']], ['a']], ['div', [], ['b']]]]]],
  ['a duplicate attribute', '<ui-button variant="quiet" variant="primary">x</ui-button>', [['ui-button', [['variant', 'quiet']], ['x']]]],
  ['an svg of the author\'s own, self-closed and camel-cased', '<ui-icon><svg viewBox="0 0 256 256"><path d="M0 0h256v256z"/><linearGradient id="g"></linearGradient></svg></ui-icon>', [['ui-icon', [], [['svg', [['viewBox', '0 0 256 256']], [['path', [['d', 'M0 0h256v256z']], []], ['linearGradient', [['id', 'g']], []]]]]]]],
  ['li, dt, dd and option with their end tags left out', '<ul><li>a<li>b</ul><dl><dt>x<dd>y</dl><select><option>a<option>b</select>', [['ul', [], [['li', [], ['a']], ['li', [], ['b']]]], ['dl', [], [['dt', [], ['x']], ['dd', [], ['y']]]], ['select', [], [['option', [], ['a']], ['option', [], ['b']]]]]],
  ['a <p> left open at its parent\'s end', '<ui-card><ul><li>a</ul><p>text</ui-card>', [['ui-card', [], [['ul', [], [['li', [], ['a']]]], ['p', [], ['text']]]]]],
  ['a table, its tbody left out', '<table><tr><td>a<td>b</table>', [['table', [], [['tbody', [], [['tr', [], [['td', [], ['a']], ['td', [], ['b']]]]]]]]]],
];
{
  const cat = fixtureCatalog();
  const D = {}, F = { fragment: true }, U = { upgraded: true, fragment: true };
  const opt = '<div data-part="list"><ui-option value="eu">Europe</ui-option></div>';
  // [what, markup, mode, the error ids exactly, advice ids it must hold]
  const cases = [
    ['parse: an unclosed tag', '<ui-button>Save', D, ['parse']], ['parse: green', '<ui-button>Save</ui-button>', D, []],
    ['parse: a self-closed custom element', '<ui-button>Save<ui-icon name="x"/></ui-button>', D, ['parse']],
    ['parse: an end tag that closes nothing', '<ui-button>Save</ui-button></div>', D, ['parse']],
    ['parse: an unclosed tag still validates the rest', '<ui-button variant="big">', D, ['parse', 'enum-value']],
    ['unknown-tag', '<ui-nope></ui-nope>', D, ['unknown-tag']],
    ['unknown-attribute', '<ui-button colour="red">Save</ui-button>', D, ['unknown-attribute']], ['unknown-attribute: on*', '<ui-button onclick="go()">Save</ui-button>', D, ['unknown-attribute']],
    ['unknown-attribute: green, globals', '<ui-button id="s" class="x" style="" title="t" lang="en" dir="ltr" hidden tabindex="0" inert autofocus role="button" aria-pressed="true" data-x="1">Save</ui-button>', D, []],
    ['enum-value', '<ui-button variant="big">Save</ui-button>', D, ['enum-value']], ['enum-value: green', '<ui-button variant="primary">Save</ui-button>', D, []],
    ['boolean-value', '<ui-button disabled="false">Save</ui-button>', D, ['boolean-value']], ['boolean-value: green', '<ui-button disabled="DISABLED">Save</ui-button><ui-button disabled="">Save</ui-button>', D, []],
    ['number-value', '<ui-input maxlength="ten" aria-label="Name"></ui-input>', D, ['number-value']], ['number-value: green', '<ui-input maxlength=" 10 " aria-label="Name"></ui-input>', D, []],
    ['missing-prop', '<ui-radio-group name="plan" aria-label="Plan"><ui-radio>Free</ui-radio></ui-radio-group>', D, ['missing-prop']], ['missing-prop: green', '<ui-radio-group name="plan" aria-label="Plan"><ui-radio value="free">Free</ui-radio></ui-radio-group>', D, []],
    ['unknown-part', '<ui-card><div data-part="footer"></div></ui-card>', D, ['unknown-part']], ['unknown-part: green', '<ui-card><div data-part="actions"><ui-button>Go</ui-button></div></ui-card>', D, []],
    ['part-twice', '<ui-card><p data-part="description">a</p><p data-part="description">b</p></ui-card>', D, ['part-twice']],
    ['count', `<ui-select aria-label="Region"><ui-icon name="a"></ui-icon><ui-icon name="b"></ui-icon>${opt}</ui-select>`, D, ['count']], ['count: green', `<ui-select aria-label="Region"><ui-icon name="a"></ui-icon>${opt}</ui-select>`, D, []],
    ['accepts: a button in a button is an error', '<ui-button><ui-button>Inner</ui-button>Outer</ui-button>', D, ['accepts']],
    ['accepts: a card in a field is advice', '<ui-field label="Email"><ui-card heading="x"></ui-card><ui-input name="e"></ui-input></ui-field>', D, [], ['accepts']],
    ['accepts: a ui-input in a card\'s actions (THE TABLE\'s counter-example)', '<ui-card heading="x"><div data-part="actions"><ui-input aria-label="E"></ui-input></div></ui-card>', D, ['accepts']],
    ['accepts: a native button in a card\'s actions is an error', '<ui-card><div data-part="actions"><button>Go</button></div></ui-card>', D, ['accepts']],
    ['accepts: a part that accepts nothing', '<ui-input aria-label="Name"><span data-part="text"><ui-button size="sm">x</ui-button></span></ui-input>', D, ['accepts']],
    ['accepts: kind option, not the native <option>', '<ui-select aria-label="R"><div data-part="list"><option>A</option></div></ui-select>', D, [], ['accepts']],
    ['within: an option outside a select is an error (context not reported with it)', '<div><ui-option value="eu">Europe</ui-option></div>', D, ['within']],
    ['within: the same as a fragment passes', '<div><ui-option value="eu">Europe</ui-option></div>', F, []],
    ['within: nested in the list passes, with advice', '<ui-select aria-label="R"><div data-part="list"><div><ui-option value="eu">Europe</ui-option></div></div></ui-select>', D, [], ['accepts']],
    ['context: a radio alone', '<ui-radio value="a">A</ui-radio>', D, ['context']], ['context: a radio alone as a fragment', '<ui-radio value="a">A</ui-radio>', F, []],
    ['native-control', '<ui-input aria-label="Name"><span><input></span></ui-input>', D, ['native-control']], ['native-control: green in a field', '<ui-field label="Email"><input name="e"></ui-field>', D, []],
    ['created-part', '<ui-card heading="x"><p data-part="description" data-created>d</p></ui-card>', U, ['created-part']],
    ['created-part: green', '<ui-card heading="x"><h2 data-part="heading" data-created>x</h2></ui-card><ui-button type="submit">Go<button data-part="submit" data-created hidden type="submit"></button></ui-button>', U, []],
    ['created-part: not upgraded', '<ui-card heading="x"><p data-part="description" data-created>d</p></ui-card>', D, []],
    ['icon-only-needs-name', '<ui-button><ui-icon name="trash"></ui-icon></ui-button>', D, ['icon-only-needs-name']], ['icon-only-needs-name: green', '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>', D, []],
    ['needs-name', '<ui-input name="email"></ui-input>', D, ['needs-name']], ['needs-name: as a fragment', '<ui-input name="email"></ui-input>', F, []],
    ['needs-name: green when hidden from the accessibility tree', '<ui-input name="x" aria-hidden="true"></ui-input>', D, []], ['needs-name: aria-hidden="false" hides nothing', '<ui-input name="x" aria-hidden="false"></ui-input>', D, ['needs-name']],
    ['needs-name: green by field, label for and aria-label', '<ui-field label="Email"><ui-input name="e"></ui-input></ui-field><label for="q">Q</label><ui-input id="q"></ui-input><ui-input aria-label="R"></ui-input>', D, []],
    ['needs-text', `<ui-select aria-label="Region"><div data-part="list"><ui-option value="eu"> </ui-option></div></ui-select>`, D, ['needs-text']], ['needs-text: green', `<ui-select aria-label="Region">${opt}</ui-select>`, D, []],
    ['option-label-in-part: bare text beside an end part is advice, no error', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a">Save<span data-part="end">Ctrl S</span></ui-option></div></ui-select>', D, [], ['option-label-in-part']],
    ['option-label-in-part: an unmarked span is bare text too', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a"><span>Save</span><span data-part="end">Ctrl S</span></ui-option></div></ui-select>', D, [], ['option-label-in-part']],
    ['option-label-in-part: green with the label in its part, an icon before it', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a"><ui-icon name="x"></ui-icon><span data-part="label">Save</span><span data-part="end">Ctrl S</span></ui-option></div></ui-select>', D, [], { exact: [] }],
    ['option-label-in-part: green with no end part', `<ui-select aria-label="R">${opt}</ui-select>`, D, [], { exact: [] }],
    ['option-label-in-part: the advice also in a fragment', '<ui-option value="a">Save<span data-part="end">Ctrl S</span></ui-option>', F, [], ['option-label-in-part']],
    // needs-alt (L-079): an absent alt is an error, in a document and in a fragment; alt="" (decorative, written bare or empty) passes; aria-hidden="true" hides it from everyone.
    ['needs-alt: no alt', '<ui-image src="a.png"></ui-image>', D, ['needs-alt']], ['needs-alt: no alt, in a fragment too', '<ui-image src="a.png"></ui-image>', F, ['needs-alt']],
    ['needs-alt: green with alt=""', '<ui-image src="a.png" alt=""></ui-image><ui-image src="b.png" alt></ui-image>', D, []], ['needs-alt: green with its text', '<ui-image src="a.png" alt="A cat"></ui-image>', D, []],
    ['needs-alt: an aria-label is no alt', '<ui-image src="a.png" aria-label="A cat"></ui-image>', D, ['needs-alt']], ['needs-alt: green when hidden from the accessibility tree', '<ui-image src="a.png" aria-hidden="true"></ui-image>', D, []],
    ['needs-alt: ALT in upper case is the same attribute', '<UI-IMAGE SRC="a.png" ALT=""></UI-IMAGE>', D, []],
    ['field-needs-label', '<ui-field><ui-input name="e"></ui-input></ui-field>', D, ['field-needs-label']], ['field-needs-label: green with its own label', '<ui-field><label data-part="label">Email</label><ui-input name="e"></ui-input></ui-field>', D, []],
    ['field-one-control', '<ui-field label="Name"><ui-input name="a"></ui-input><ui-input name="b" aria-label="B"></ui-input></ui-field>', D, ['field-one-control']],
    ['field-one-control: green, a control nested in the control and a button', '<ui-field label="Name"><ui-input name="a"><ui-button size="sm">Go</ui-button></ui-input></ui-field>', D, []],
    ['nests-small-controls', '<ui-input aria-label="Q"><ui-button>Go</ui-button></ui-input>', D, ['nests-small-controls']], ['nests-small-controls: green', '<ui-input aria-label="Q"><ui-button size="sm">Go</ui-button></ui-input>', D, []],
    ['join-needs-joinable', `<ui-join><ui-input aria-label="E"></ui-input><ui-select aria-label="R">${opt}</ui-select></ui-join>`, D, ['join-needs-joinable']], ['join-needs-joinable: green', '<ui-join><ui-input aria-label="E"></ui-input><ui-button>Go</ui-button></ui-join>', D, []],
    ['order: an icon after the list is advice', `<ui-select aria-label="R">${opt}<ui-icon name="globe"></ui-icon></ui-select>`, D, [], ['order']],
    ['stray-part', '<div><p data-part="description">x</p></div>', D, [], ['stray-part']],
    ['experimental', '<ui-beta></ui-beta>', D, [], ['experimental']],
    ...PARSER_FORMS.filter(([w]) => !/duplicate|closed by/.test(w)).map(([w, markup]) => [`parser: ${w}`, markup, D, []]),
    ['parser: an upper-case enum is still checked', '<UI-BUTTON VARIANT="big">Save</UI-BUTTON>', D, ['enum-value']], ['parser: an unquoted enum is still checked', '<ui-button variant=big>Save</ui-button>', D, ['enum-value']],
    // the parser: what the browser accepts is no error; a <p> left open is advice until something lands inside it by mistake
    ['parse: a <p> left open at its parent\'s end is advice', '<ui-card><p>text</ui-card>', D, [], { exact: ['parse'] }],
    ['parse: content after an end tag the browser ignored', '<ui-card><p>text</ui-card><ui-button>Go</ui-button>', D, ['parse']],
    ['parse: an end tag ignored because a <div> is open', '<ui-button><div>x</ui-button>', D, ['parse']],
    ['parse: an HTML tag inside an svg ends it', '<ui-icon><svg><p>x</p></svg></ui-icon>', D, ['parse']],
    ['parse: a table is no error, a cell outside one is advice', '<ui-card><table><thead><tr><th>h<tbody><tr><td>a</table></ui-card><td>x</td>', D, [], ['parse']],
    // the review of 2026-11-23: the kit's own markup
    ['nests-small-controls: an icon is no control', '<ui-input aria-label="E"><ui-icon name="x"></ui-icon></ui-input>', D, []],
    // A mark keeps its default size, md, inside an input (L-039): unsized, md and sm fit; lg is the largest and fails; a button at md, its default and its largest, fails.
    ['nests-small-controls: an unsized mark is md and fits', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox aria-label="x"></ui-checkbox></ui-input>', D, []],
    ['nests-small-controls: a mark at md fits', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox size="md" aria-label="x"></ui-checkbox></ui-input>', D, []],
    ['nests-small-controls: a mark at sm fits', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox size="sm" aria-label="x"></ui-checkbox></ui-input>', D, []],
    ['nests-small-controls: a mark at lg', '<ui-input aria-label="E"><span data-part="text"></span><ui-checkbox size="lg" aria-label="x"></ui-checkbox></ui-input>', D, ['nests-small-controls']],
    ['nests-small-controls: a button at md, written', '<ui-input aria-label="E"><span data-part="text"></span><ui-button size="md">Go</ui-button></ui-input>', D, ['nests-small-controls']],
    ['field-needs-label: a field with no control, a row of actions', '<ui-field><div class="bar"><ui-button type="submit">Save</ui-button></div></ui-field>', D, []],
    ['needs-text: a checkbox named by aria-label', '<ui-checkbox aria-label="Exact"></ui-checkbox>', D, []], ['needs-text: a checkbox with neither', '<ui-checkbox></ui-checkbox>', D, ['needs-text']],
    ['needs-text: an option is its text alone', '<ui-select aria-label="R"><div data-part="list"><ui-option value="a" aria-label="A"></ui-option></div></ui-select>', D, ['needs-text']],
    ['needs-text: a radio is its text alone', '<ui-radio-group name="p" aria-label="P"><ui-radio value="a" aria-label="A"></ui-radio></ui-radio-group>', D, ['needs-text']],
    ['needs-text: in a fragment too', '<ui-option value="eu"> </ui-option>', F, ['needs-text']],
    ['unknown-attribute: what a text control mirrors', '<ui-input aria-label="x" inputmode="numeric" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="true"></ui-input>', D, []],
    ['unknown-attribute: HTML globals, and form on a form control', '<ui-button form="f" popovertarget="m" translate="no" accesskey="s" draggable="false" popover part="p">Go</ui-button>', D, []],
    ['unknown-attribute: form on what is no form control', '<ui-card form="f"></ui-card>', D, ['unknown-attribute']],
    ['accepts: a button in a button through a span', '<ui-button><span><ui-button>in</ui-button></span>out</ui-button>', D, ['accepts']],
    ['accepts: a link in a button through a span', '<ui-button><span><a href="/x">in</a></span>out</ui-button>', D, ['accepts']],
    ['nests-small-controls: through a span', '<ui-input aria-label="q"><span><ui-button>Go</ui-button></span></ui-input>', D, ['nests-small-controls']],
    ['icon-only-needs-name: through a span', '<ui-button><span><ui-icon name="trash"></ui-icon></span></ui-button>', D, ['icon-only-needs-name']],
    ['nested-interactive: a ui-button in a native a', '<a href="/x"><ui-button>in</ui-button></a>', D, ['nested-interactive']],
    ['nested-interactive: a ui-button in a native button, through a span', '<button><span><ui-button>in</ui-button></span></button>', D, ['nested-interactive']],
    ['nested-interactive: green, a label holds its control', '<label>Name <ui-input name="n"></ui-input></label>', D, []],
    ['accepts: a link among a card\'s actions', '<ui-card><div data-part="actions"><a href="/x">More</a><ui-button>Go</ui-button></div></ui-card>', D, []],
    // each line below holds a branch the cases above leave free
    ['count: none of one', '<ui-pair></ui-pair>', D, ['count']], ['count: two of one', '<ui-pair><ui-button>a</ui-button><ui-button>b</ui-button></ui-pair>', D, ['count']],
    ['order: last, green', '<ui-pair><span data-part="body">x</span><ui-button>a</ui-button></ui-pair>', D, [], { exact: [] }], ['order: last', '<ui-pair><ui-button>a</ui-button><span data-part="body">x</span></ui-pair>', D, [], ['order']],
    ['created-part: a created element that is no part', '<ui-card heading="x"><span data-created>x</span></ui-card>', U, ['created-part']],
    ['accepts: text in a part that accepts text is no advice', '<ui-card heading="x"><span data-part="description">Some <b>bold</b> text</span></ui-card>', D, [], { exact: [] }],
    ['needs-name: green by aria-labelledby', '<ui-input aria-labelledby="l"></ui-input>', D, []],
    ['needs-name: a field names its first control only', '<ui-field label="x"><ui-input name="a"></ui-input><ui-input name="b"></ui-input></ui-field>', D, ['field-one-control', 'needs-name']],
    ['field-one-control: a hidden input and a button are no control', '<ui-field label="x"><input type="hidden" name="t"><ui-input name="a"></ui-input><ui-button>Go</ui-button></ui-field>', D, []],
    ['native-control: not reported beside accepts', '<ui-button><input>x</ui-button>', D, ['accepts']],
    ['native-control: in a group that is a form control', '<ui-radio-group name="p" aria-label="P"><span><input></span></ui-radio-group>', D, ['native-control']],
    ['within: a part of that name under another tag', '<ui-card><div data-part="list"><ui-option value="a">A</ui-option></div></ui-card>', D, ['unknown-part', 'within']],
    ['accepts: a native a is interactive', '<ui-button><a href="/x">x</a></ui-button>', D, ['accepts']],
    ['accepts: kind option is interactive', '<ui-button><ui-option value="a">A</ui-option></ui-button>', F, ['accepts']],
    ['number-value: empty', '<ui-input maxlength="" aria-label="N"></ui-input>', D, ['number-value']],
    ['accepts: no part "" on the schema accepts nothing unmarked', '<ui-beta><ui-button>x</ui-button></ui-beta>', D, ['accepts']],
    // A <template>'s content is a fragment of its own (L-047): still read, in either mode and at any depth, but nothing in it looks up past it and nothing above reaches into it.
    ['template: a wrong element inside is still read', '<div><template><ui-button variant="big">Save</ui-button></template></div>', D, ['enum-value']],
    ['template: a nested one is read too', '<template><div><template><ui-button variant="big">Save</ui-button></template></div></template>', D, ['enum-value']],
    ['template: its content is a fragment (an unnamed input, a bare option, a lone radio)', '<template><ui-input></ui-input><div><ui-option value="eu">Europe</ui-option></div><ui-radio value="a">A</ui-radio></template>', D, []],
    ['template: a correct example inside passes', '<template><ui-select aria-label="R"><div data-part="list"><ui-option value="eu">Europe</ui-option></div></ui-select></template>', D, []],
    ['template: the document around it is still a document', '<ui-input></ui-input><template><ui-input></ui-input></template>', D, ['needs-name']],
    ['template: a kit control above does not hold its native control', '<ui-button><template><input></template>x</ui-button>', D, []],
    ['template: a native a above does not hold its button', '<a href="#x"><template><button>x</button></template>x</a>', D, []],
    ['template: upgraded mode stops at it (a data-created element inside is no created part)', '<ui-button><template><ui-button><span data-created="">x</span></ui-button></template>x</ui-button>', U, []],
  ];
  const faults = [];
  {
    const n = validate('<ui-input></ui-input><template><ui-input></ui-input></template>', cat).errors.filter((e) => e.id === 'needs-name').length;
    if (n !== 1) faults.push(`template: the unnamed input outside a template is one needs-name and the one inside none; got ${n}`);
  }
  for (const [what, markup, mode, want, wantAdvice = []] of cases) {
    let r;
    try { r = validate(markup, cat, mode); } catch (e) { faults.push(`${what}: threw ${line1(e)}`); continue; }
    const ids = [...new Set(r.errors.map((e) => e.id))].sort();
    if (JSON.stringify(ids) !== JSON.stringify([...want].sort())) faults.push(`${what}: expected errors [${want.join(', ')}], got [${ids.join(', ')}]${r.errors.length ? ` (${r.errors.map((e) => e.message).join(' | ')})` : ''}`);
    if (!Array.isArray(wantAdvice)) { if (JSON.stringify(r.advice.map((x) => x.id)) !== JSON.stringify(wantAdvice.exact)) faults.push(`${what}: expected advice exactly [${wantAdvice.exact.join(', ')}], got [${r.advice.map((x) => `${x.id}: ${x.message}`).join(' | ')}]`); continue; }
    for (const a of wantAdvice) if (!r.advice.some((x) => x.id === a)) faults.push(`${what}: expected advice ${a}, got [${r.advice.map((x) => x.id).join(', ')}]`);
  }
  {
    // needs-name: a label element and a field name a form control only, so a group that is none (a toggle group) is unnamed by either, and the message does not send it to a field.
    const group = fx('toggles', ['group'], { children: [part('', 'author', ['action'])], rules: ['needs-name'] });
    const gcat = fixtureCatalog([...fixtureComponents.map((m) => (m.id === 'field' ? { ...m, children: m.children.map((c) => (c.part === '' ? { ...c, accepts: [...c.accepts, 'group'] } : c)) } : m)), group]);
    const g = '<ui-button>L</ui-button>';
    for (const [what, markup, want] of [
      ['in a field', `<ui-field label="A"><ui-toggles>${g}</ui-toggles></ui-field>`, true], ['by a label for its id', `<label for="t">A</label><ui-toggles id="t">${g}</ui-toggles>`, true],
      ['inside a label', `<label>A <ui-toggles>${g}</ui-toggles></label>`, true], ['by aria-label', `<ui-toggles aria-label="A">${g}</ui-toggles>`, false],
      ['a form control inside a label', '<label>A <ui-input></ui-input></label>', false],
    ]) { const ids = validate(markup, gcat).errors.map((e) => e.id); if (ids.includes('needs-name') !== want) faults.push(`needs-name, a group that is no form control ${what}: expected ${want ? '' : 'no '}needs-name, got [${ids.join(', ')}]`); }
    const said = (markup) => validate(markup, gcat).errors.find((e) => e.id === 'needs-name')?.message ?? '';
    if (!said(`<ui-field label="A"><ui-toggles>${g}</ui-toggles></ui-field>`).includes('does not name it')) faults.push(`needs-name tells a group that is no form control to use a field: ${said(`<ui-field label="A"><ui-toggles>${g}</ui-toggles></ui-field>`)}`);
    if (!said('<ui-input></ui-input>').includes('put it in a ui-field')) faults.push(`needs-name no longer offers a field to a form control: ${said('<ui-input></ui-input>')}`);
  }
  {
    // head-holds-title (D51): a heading or a description directly in the surface is an error; inside its head part it is none, and a part inside a part the
    // kit element declares is no stray-part. A part inside a plain element, or inside a part of no kit element, still is.
    const panel = fx('panel', ['surface'], { props: [str('heading')], children: [part('head', 'element'), part('heading', 'element', ['text']), part('description', 'author', ['text']), part('', 'author')], rules: ['head-holds-title'] });
    const pcat = fixtureCatalog([...fixtureComponents, panel]);
    for (const [what, markup, mode, want, advice] of [
      ['a description directly in it', '<ui-panel heading="x"><p data-part="description">d</p></ui-panel>', {}, ['head-holds-title'], []],
      ['an author\'s heading directly in it', '<ui-panel><h2 data-part="heading">x</h2><p>b</p></ui-panel>', {}, ['head-holds-title'], []],
      ['a heading and a description in the head', '<ui-panel><div data-part="head"><h2 data-part="heading">x</h2><p data-part="description">d</p></div><p>b</p></ui-panel>', {}, [], []],
      ['upgraded: the created head and heading, the description in the head', '<ui-panel heading="x"><div data-part="head" data-created=""><strong data-part="heading" data-created="">x</strong></div><p>b</p></ui-panel>', { upgraded: true, fragment: true }, [], []],
      ['a description in a plain div of it is a stray part', '<ui-panel><div><p data-part="description">d</p></div></ui-panel>', {}, [], ['stray-part']],
      ['a head of no kit element holds a stray part', '<div data-part="head"><p data-part="description">d</p></div>', {}, [], ['stray-part', 'stray-part']],
      ['a part in the head is a part: what it does not accept', '<ui-panel><div data-part="head"><p data-part="description">d <ui-button>Go</ui-button></p></div></ui-panel>', {}, ['accepts'], []],
      ['a part in the head is a part: two of it', '<ui-panel><div data-part="head"><p data-part="description">a</p><p data-part="description">b</p></div></ui-panel>', {}, ['part-twice'], []],
      // the fixture catalog holds no pattern: a dialog with its heading directly in it is no fault here (the layer fixtures below hold the pattern's rule)
      ['a dialog in a catalog with no pattern', '<dialog class="dialog" open><h2 data-part="heading">x</h2></dialog>', {}, [], ['stray-part']],
    ]) {
      const r = validate(markup, pcat, mode), ids = [...new Set(r.errors.map((e) => e.id))].sort(), adv = r.advice.map((x) => x.id);
      if (JSON.stringify(ids) !== JSON.stringify(want) || JSON.stringify(adv) !== JSON.stringify(advice)) faults.push(`head-holds-title, ${what}: expected errors [${want}] and advice [${advice}], got [${ids}] and [${adv}]`);
    }
  }
  {
    // The layers (D55, L-046): a fixture catalog with three patterns, a block with a private component and a shell, made by catalogFrom as the real one is. A pattern is known by its element
    // and class, a block, shell or private component by its tag; inside each the validator reads on; each layer's parts and rules hold as a component's.
    const lp = (id, selector, children, rules = [], counterExamples = []) => ({ id, summary: id, use: id, status: 'experimental', element: selector.split('.')[0], selector, css: `${id}.css`, script: null, exports: [], children: children.map((c) => ({ part: c, by: 'author', what: c || 'content' })), tokens: [], colors: [], properties: [], a11y: { role: null, name: '', keys: [] }, example: `<${selector.split('.')[0]} class="${selector.split('.')[1]}"></${selector.split('.')[0]}>`, notes: [], rules: rules.map((r) => ({ id: r, text: r })), counterExamples });
    const le = (id, tag, o = {}) => ({ id, tag, class: 'X', base: 'UIElement', file: `${id}.js`, css: `${id}.css`, level: 'region', summary: id, use: id, status: 'experimental', props: o.props ?? [], children: (o.children ?? []).map((c) => ({ part: c, by: 'author', what: c || 'content' })), events: [], states: [], provides: [], consumes: [], tokens: [], colors: [], properties: [], a11y: { role: null, name: '', keys: [] }, example: `<${tag}></${tag}>`, examples: [], notes: [], rules: (o.rules ?? []).map((r) => ({ id: r, text: r })), counterExamples: o.counterExamples ?? [], ...(o.layer ? { regions: [], uses: { components: [], patterns: [] }, private: o.private ?? [] } : {}) });
    const cx = { title: 'A heading out of its head', markup: '<dialog class="dialog" aria-label="d"><h2 data-part="heading">x</h2></dialog>', breaks: 'head-holds-title', fix: '<dialog class="dialog" aria-label="d"><div data-part="head"><h2 data-part="heading">x</h2></div></dialog>' };
    const lcat = catalogFrom({ components: fixtureComponents, choices: kitChoices, kinds: KINDS, version: '0.0.0', css: (m) => fixtureCss[m.id] ?? '',
      patterns: [lp('dialog', 'dialog.dialog', ['head', 'heading', 'description', '', 'actions'], ['head-holds-title', 'needs-name'], [cx]), lp('empty', 'div.empty', ['head', 'heading', 'description'], ['head-holds-title']), lp('story', 'section.story', ['pair', 'side', 'code']), lp('table', 'table.table', [''], ['sortable-heading-holds-button'])],
      blocks: [le('x', 'block-x', { layer: true, props: [str('label'), en('place', ['end', 'start'])], children: ['handle', 'dialog', ''], rules: ['needs-name'], private: ['handle'] })],
      shells: [le('y', 'shell-y', { layer: true })],
      private: [{ layer: 'blocks', owner: 'x', list: [le('handle', 'block-x-handle', { children: ['glyph'] })] }] });
    const L = '<block-x aria-label="X">', E = '</block-x>';
    for (const [what, markup, mode, want, advice] of [
      ['a pattern by its element and class: its parts are its own, so no stray-part', '<dialog class="dialog" open aria-label="x"><div data-part="head"><h2 data-part="heading">x</h2><p data-part="description">d</p></div><form method="dialog" data-part="actions"></form></dialog>', {}, [], []],
      ['a data-part a pattern does not declare, directly in it', '<dialog class="dialog" aria-label="x"><div data-part="footer"></div></dialog>', {}, ['unknown-part'], []],
      ['the class on another element is not the pattern', '<div class="dialog"><div data-part="footer"></div></div>', {}, [], ['stray-part']],
      ['the element with a class that only starts with the pattern\'s', '<div class="emptyish"><h2 data-part="heading">x</h2></div>', {}, [], ['stray-part']],
      ['head-holds-title on a pattern, its class among others', '<div class="wide empty"><h3 data-part="heading">x</h3></div>', {}, ['head-holds-title'], []],
      ['head-holds-title on a pattern: a description directly in it', '<dialog class="dialog" aria-label="x"><div data-part="head"><h2 data-part="heading">x</h2></div><p data-part="description">d</p></dialog>', {}, ['head-holds-title'], []],
      ['head-holds-title: a pattern that does not list the rule', '<section class="story" aria-label="s"><h2 data-part="heading">x</h2></section>', {}, ['unknown-part'], []],
      // sortable-heading-holds-button (L-126)
      ['sortable-heading-holds-button: a bare heading', '<table class="table"><thead><tr><th aria-sort="none">N</th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: text beside the button', '<table class="table"><thead><tr><th aria-sort="none">N <button type="button">N</button></th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: a second element beside the button', '<table class="table"><thead><tr><th aria-sort="none"><button type="button">N</button><span>x</span></th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: a link is no button', '<table class="table"><thead><tr><th aria-sort="none"><a href="#">N</a></th></tr></thead></table>', {}, ['sortable-heading-holds-button'], []],
      ['sortable-heading-holds-button: green with the button, a plain heading and a grab-only one', '<table class="table"><thead><tr><th aria-sort="ascending"><button type="button">N</button></th><th>P</th><th data-grab>G</th></tr></thead></table>', {}, [], []],
      ['sortable-heading-holds-button: not the table pattern', '<table class="index"><thead><tr><th aria-sort="none">N</th></tr></thead></table>', {}, [], []],
      ['needs-name on a pattern, as a document', '<dialog class="dialog"><div data-part="head"><h2 data-part="heading">x</h2></div></dialog>', {}, ['needs-name'], []],
      ['needs-name on a pattern, as a fragment', '<dialog class="dialog"><div data-part="head"><h2 data-part="heading">x</h2></div></dialog>', { fragment: true }, [], []],
      ['parts through parts, at any depth', '<section class="story"><div data-part="pair"><div data-part="side"><pre data-part="code">x</pre></div></div></section>', {}, [], []],
      ['a deeper part the pattern does not declare is a stray part, no error', '<section class="story"><div data-part="pair"><b data-part="nope">x</b></div></section>', {}, [], ['stray-part']],
      ['a part under a plain element in a pattern is a stray part', '<section class="story"><div><pre data-part="code">x</pre></div></section>', {}, [], ['stray-part']],
      ['inside a block: an unknown tag', `${L}<ui-nope></ui-nope>${E}`, {}, ['unknown-tag'], []],
      ['inside a block: a component\'s own fault', `${L}<ui-button variant="big">Go</ui-button>${E}`, {}, ['enum-value'], []],
      ['inside a shell: a component\'s own fault', '<shell-y><ui-button variant="big">Go</ui-button></shell-y>', {}, ['enum-value'], []],
      ['inside a block: a pattern\'s rule', `${L}<dialog data-part="dialog" class="dialog"><div data-part="head"></div></dialog>${E}`, {}, ['needs-name'], []],
      ['a block tag the catalog lacks', '<block-nope></block-nope>', {}, ['unknown-tag'], []],
      ['a block\'s attribute that is no prop', '<block-x aria-label="X" colour="red"></block-x>', {}, ['unknown-attribute'], []],
      ['a block\'s enum', '<block-x aria-label="X" place="middle"></block-x>', {}, ['enum-value'], []],
      ['a block\'s props and globals, green', '<block-x aria-label="X" label="l" place="start" id="b" hidden data-x="1"></block-x>', {}, [], []],
      ['a block\'s unknown part', `${L}<div data-part="nope"></div>${E}`, {}, ['unknown-part'], []],
      ['a block\'s own rule', '<block-x></block-x>', {}, ['needs-name'], []],
      ['a block\'s part that is a pattern holds its own parts', `${L}<block-x-handle data-part="handle"><span data-part="glyph">+</span></block-x-handle><dialog data-part="dialog" class="dialog" aria-label="d"><div data-part="head"></div></dialog>${E}`, {}, [], []],
      ['a private component\'s unknown part', `${L}<block-x-handle data-part="handle"><span data-part="nope">+</span></block-x-handle>${E}`, {}, ['unknown-part'], []],
      // L-049: the walk goes on inside a private component, and a shell's own attributes are read as a block's
      ['inside a private component: a component\'s own fault', `${L}<block-x-handle data-part="handle"><span data-part="glyph"><ui-button variant="big">Go</ui-button></span></block-x-handle>${E}`, {}, ['enum-value'], []],
      ['a shell\'s attribute that is no prop', '<shell-y colour="red"></shell-y>', {}, ['unknown-attribute'], []],
    ]) {
      const r = validate(markup, lcat, mode), ids = [...new Set(r.errors.map((e) => e.id))].sort(), adv = r.advice.filter((x) => x.id !== 'experimental').map((x) => x.id);
      if (JSON.stringify(ids) !== JSON.stringify([...want].sort()) || JSON.stringify(adv) !== JSON.stringify(advice)) faults.push(`layers, ${what}: expected errors [${want}] and advice [${advice}], got [${ids}] and [${adv}]${r.errors.length ? ` (${r.errors.map((e) => e.message).join(' | ')})` : ''}`);
    }
    // a pattern's fault is owned by its selector, a block's by its tag, so the CLI prints that manifest's fix (the catalog's corrections hold a layer's counter-examples)
    const owned = (markup) => validate(markup, lcat).errors.map((e) => e.tag).join();
    if (owned(cx.markup) !== 'dialog.dialog') faults.push(`layers: a pattern's head-holds-title is owned by ${owned(cx.markup)}, expected dialog.dialog`);
    if (owned('<block-x></block-x>') !== 'block-x') faults.push(`layers: a block's needs-name is owned by ${owned('<block-x></block-x>')}, expected block-x`);
    const lines = markupReport(validate(cx.markup, lcat), lcat);
    if (!lines.some((l) => l.startsWith(`  fix: ${cx.title}: `))) faults.push(`layers, report: no fix: line for the pattern's counter-example, got ${lines.join(' | ')}`);
  }
  {
    // The CLI's report names the fix of the manifest that owns the fault, though it is reported on the child.
    const lines = markupReport(validate('<ui-card heading="x"><div data-part="actions"><ui-input aria-label="E"></ui-input></div></ui-card>', cat), cat);
    if (!lines.some((l) => l.startsWith('  fix: An input among the actions: '))) faults.push(`report: no fix: line for the card's accepts error, got ${lines.join(' | ')}`);
    for (const [markup, owner] of [['<ui-input aria-label="Q"><ui-button>Go</ui-button></ui-input>', 'ui-input'], ['<ui-join><ui-select aria-label="R"><div data-part="list"><ui-option>A</ui-option></div></ui-select></ui-join>', 'ui-join']]) { const e = validate(markup, cat).errors[0]; if (e?.tag !== owner) faults.push(`${e?.id}: owned by ${e?.tag}, expected ${owner}`); }
  }
  for (const [what, markup, want] of PARSER_FORMS) { const got = markupTree(parseMarkup(markup).nodes); if (JSON.stringify(got) !== JSON.stringify(want)) faults.push(`parser, ${what}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); }
  {
    // A manifest's own markup holds only what its parts accept: a button whose accepts lost `icon` fails on its example's icon, which is advice and no error.
    const narrow = fixtureCatalog(fixtureComponents.map((m) => (m.id === 'button' ? { ...m, children: [part('', 'author', ['text']), part('submit', 'element')] } : m)));
    const button = { ...fixtureComponents.find((m) => m.id === 'button'), example: '<ui-button><ui-icon name="x"></ui-icon>Save</ui-button>' };
    if (!exampleProblems(button, narrow).some((x) => x.includes('accepts advice'))) faults.push('a manifest example that draws accepts advice passes its examples line');
    if (exampleProblems(button, cat).length) faults.push(`a manifest example that draws no advice fails its examples line: ${exampleProblems(button, cat).join('; ')}`);
    const withFix = { ...button, counterExamples: [{ title: 'x', markup: '<ui-button colour="red">x</ui-button>', breaks: 'unknown-attribute', fix: '<ui-button><div>x</div></ui-button>' }] };
    if (!exampleProblems(withFix, cat).some((x) => x.includes('accepts advice'))) faults.push('a counter-example fix that draws accepts advice passes its examples line');
  }
  const j = cat.components.filter((c) => c.joinable).map((c) => c.tag).join(', ');
  if (j !== 'ui-button, ui-input') faults.push(`joinable: ${j}, expected ui-button, ui-input (VAR( in upper case counts, a commented-out read does not)`);
  const need = cat.components.find((c) => c.tag === 'ui-option').needs;
  if (JSON.stringify(need) !== JSON.stringify([{ context: 'SelectContext', from: ['ui-select'] }])) faults.push(`needs of ui-option: ${JSON.stringify(need)}`);
  check(!faults.length, 'schema: the validator catches each fault in its fixtures', faults.join('; '));
}
// The line the validator reports (L-128): written out here for one source, and for 300 lines the number of the line itself. A node on the first line, on the line after blank ones, text that starts at a newline
// (its line is the one that newline ends), CRLF, a fault on the first line and one at the end of the input past the last newline.
{
  const src = '<p>\n<b>one</b>\n\ntwo</p>\n</i>\n<ui-x a=1 a=2>\n', got = [];
  const walk = (list) => { for (const n of list) { got.push(`${n.tag ?? n.type} ${n.line}`); walk(n.children ?? []); } };
  const r = parseMarkup(src); walk(r.nodes);
  const want = ['p 1', 'text 1', 'b 2', 'text 2', 'text 2', 'text 4', 'ui-x 6', 'text 6'], faults = [];
  const eqs = (what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) faults.push(`${what}: ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); };
  eqs('the nodes', got, want);
  eqs('the errors', r.errors.map((e) => e.at), ['line 5', 'line 6', 'line 7']);
  eqs('an error on the first line', parseMarkup('</i>').errors.map((e) => e.at), ['line 1']);
  eqs('an error after two blank lines', parseMarkup('\n\n</i>').errors.map((e) => e.at), ['line 3']);
  eqs('a CRLF is one line', parseMarkup('a\r\nb</i>').errors.map((e) => e.at), ['line 2']);
  // a long page, so that a search which is right on a few lines and wrong on many is found: an element on each of 300 lines, and at each the line counted again
  const many = Array.from({ length: 300 }, (_, i) => (i % 7 ? `<b>${i}</b>` : '')).join('\n'), wrong = [];
  const lines = many.split('\n').flatMap((l, i) => (l ? [i + 1] : []));
  parseMarkup(many).nodes.filter((n) => n.tag === 'b').forEach((n, i) => { if (n.line !== lines[i]) wrong.push(`${lines[i]} read as ${n.line}`); });
  if (wrong.length) faults.push(`300 lines: ${wrong.slice(0, 3).join(', ')}`);
  check(!faults.length, 'schema: the validator names the line a node or a fault is on (nodes, text that starts at a newline, CRLF, 300 lines)', `${faults.join('; ')}: lineAt in scripts/validate.mjs`);
}
{
  // The kit's own markup through the validator on the real catalog.
  // The validator reads inside a block or shell tag (D55, L-046), so a page is one document, its blocks' content included. A page with no kit element inspected fails, so the line cannot pass by reading nothing.
  const cat = kitCatalog;
  const faults = [], seen = new Map();
  const run = (where, page, markup, mode) => {
    const r = validate(markup, cat, mode);
    for (const e of r.errors) faults.push(`${where}: ${e.id} ${e.at}: ${e.message}`);
    const walk = (nodes) => { for (const n of nodes) if (n.type === 'element') { if (n.tag.startsWith('ui-')) seen.set(page, (seen.get(page) ?? 0) + 1); walk(n.children); } };
    walk(parseMarkup(markup).nodes);
  };
  for (const file of ['demo/index.html', 'demo/shell.html', 'jig/jig.src.html']) {
    const html = await read(file).catch(() => '');
    const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(html)?.[1];
    if (body === undefined) { faults.push(`${file}: no <body>`); continue; }
    run(file, file, body, {});
  }
  for (const m of list) for (const [title, markup] of [['example', m.example], ...(m.examples ?? []).map((e) => [`example "${e.title}"`, e.markup])]) run(`kit/${m.id} ${title}`, 'manifests', markup, { fragment: true });
  const { cases: kitCases } = await import(at('kit/test/cases.js'));
  const extra = [...new Set(list.flatMap((m) => kitCases(m).map((c) => c.html)))];
  for (const markup of extra) run(`kit/test/cases.js "${markup.slice(0, 60)}"`, 'kit/test/cases.js', markup, { fragment: true });
  for (const page of ['demo/index.html', 'demo/shell.html', 'jig/jig.src.html', 'manifests', 'kit/test/cases.js']) if (!seen.get(page)) faults.push(`${page}: no kit element was inspected`);
  check(!faults.length, `schema: the kit's own pages (demo, shell, jig), every manifest example and kit/test/cases.js pass the validator on the real catalog`,
    `${faults.slice(0, 8).join('; ')}${faults.length > 8 ? `; and ${faults.length - 8} more` : ''}: a rule that refuses the kit's own markup is wrong, or the markup is; npm run validate -- --fresh <file> shows one page`);
}
{
  // The built pages whole (L-047): each file as one document, its head, scripts and every <template> included, each template's content a fragment of its own. The site's pages are
  // route templates, so the rules that look up (needs-name, within, context) hold its chrome only. Errors fail, advice is counted. A page with no kit element read, or a site with no
  // template content read, fails, so the line cannot pass by reading nothing; two mutations of the real site, one in a route and one in the chrome, must fail it.
  const pageFaults = (file, html) => {
    const r = validate(html, kitCatalog);
    const nodes = parseMarkup(html).nodes;
    let kitEls = 0, inTemplates = 0;
    const walk = (ns, deep) => { for (const n of ns) if (n.type === 'element') { if (n.tag.startsWith('ui-')) { kitEls++; if (deep) inTemplates++; } walk(n.children, deep || n.tag === 'template'); } };
    walk(nodes, false);
    const faults = r.errors.map((e) => `${file}: ${e.id} ${e.at}: ${e.message}`);
    if (!kitEls) faults.push(`${file}: no kit element was read`);
    if (file.startsWith('site/') && !inTemplates) faults.push(`${file}: no kit element inside a template was read`);
    return { faults, advice: r.advice };
  };
  const faults = [], counts = {};
  const pages = ['site/dist/site.html', 'demo/dist/demo.html', 'demo/shell.html', 'jig/dist/jig.html'];
  let siteHtml = '';
  for (const file of pages) {
    const html = await read(file).catch(() => null);
    if (html === null) { faults.push(`${file}: cannot be read (npm run build)`); continue; }
    if (file === 'site/dist/site.html') siteHtml = html;
    const r = pageFaults(file, html);
    faults.push(...r.faults);
    for (const a of r.advice) counts[a.id] = (counts[a.id] ?? 0) + 1;
  }
  const said = Object.entries(counts).sort().map(([id, n]) => `${n} ${id}`).join(', ') || 'none';
  check(!faults.length, `schema: the built pages (site, demo, shell, jig) pass the validator whole, each <template>'s content as a fragment (advice: ${said})`,
    `${faults.slice(0, 8).join('; ')}${faults.length > 8 ? `; and ${faults.length - 8} more` : ''}: fix the page's source and rebuild, or the rule; npm run validate <file> shows one page`);
  // The mutations: a wrong enum on the first ui-button inside a route template (a fault in either mode), and an unnamed ui-input in the chrome, before the first route.
  const bad = [];
  const route = siteHtml.indexOf('<template data-route=');
  const inRoute = route < 0 ? '' : siteHtml.slice(0, route) + siteHtml.slice(route).replace('<ui-button ', '<ui-button variant="big" ');
  const inChrome = route < 0 ? '' : siteHtml.slice(0, route) + '<ui-input></ui-input>' + siteHtml.slice(route);
  for (const [what, html, id] of [['a wrong variant in a route', inRoute, 'enum-value'], ['an unnamed input in the chrome', inChrome, 'needs-name']]) {
    if (!html) { bad.push(`${what}: the site has no route template`); continue; }
    const got = pageFaults('site/dist/site.html', html).faults;
    if (!got.some((f) => f.includes(` ${id} `))) bad.push(`${what}: expected ${id}, got [${got.join(' | ')}]`);
  }
  check(!bad.length, 'schema: the built-pages line fails on a wrong variant inside a site route and on an unnamed input in its chrome (2 mutations of the real site)', bad.join('; '));
}
{
  // The demo shows every component: demo/index.html holds at least one element of each registered component. A component that only sits inside another (its manifest's `within`, such as ui-tab-panel
  // inside ui-tabs) is covered by its container, when the page holds a container. A tag in a comment, a `<template>` or a script's text is not an element the page holds. Blocks and shells have pages of their own (the shell page, the jig, the site).
  const tagsOf = (html) => new Set([...html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|template)\b[\s\S]*?<\/\1\s*>/gi, '').matchAll(/<(ui-[a-z0-9-]+)(?=[\s>\/])/gi)].map((m) => m[1].toLowerCase()));
  const uncovered = (html, comps) => { const held = tagsOf(html); return comps.filter((c) => !held.has(c.tag) && !(c.within ?? []).some((w) => held.has(/^(ui-[a-z0-9-]+)/.exec(w)?.[1]))).map((c) => c.tag); };
  const html = await read('demo/index.html').catch(() => '');
  const missing = uncovered(html, list);
  check(!missing.length, `demo: demo/index.html holds an element of every registered component (${list.length}; a part that only sits inside another is covered by its container)`, `no element on the demo for: ${missing.join(', ')}. Add a card for it in demo/index.html, with its define import in demo/demo.js and its stylesheet linked (read its manifest, kit/components/<id>/<id>.manifest.ts), and check the markup with npm run validate`);
  const fix = [{ tag: 'ui-a' }, { tag: 'ui-b-part', within: ['ui-b > [data-part=list]'] }, { tag: 'ui-b' }];
  const cases = [['an element missing', '<ui-b></ui-b>', ['ui-a']], ['a part whose container is held', '<ui-a></ui-a><ui-b></ui-b>', []], ['a part whose container is missing', '<ui-a></ui-a><!-- <ui-b> -->', ['ui-b-part', 'ui-b']], ['a tag only in a comment, and a longer tag name', '<!-- <ui-a> --><ui-a-more></ui-a-more><ui-b></ui-b>', ['ui-a']], ['a tag in upper case', '<UI-A></UI-A><UI-B></UI-B>', []], ['a tag only inside a template', '<template><ui-a></ui-a></template><ui-b></ui-b>', ['ui-a']], ['a tag only in a script string', '<script>const s = "<ui-a></ui-a>";</script><ui-b></ui-b>', ['ui-a']], ['a tag held beside a template and a script', '<template><ui-a></ui-a></template><script type="module">el.innerHTML = "<ui-a>";</script><ui-a></ui-a><ui-b></ui-b>', []]];
  const bad = cases.filter(([, h, want]) => JSON.stringify(uncovered(h, fix)) !== JSON.stringify(want)).map(([what, h, want]) => `${what}: expected ${JSON.stringify(want)}, got ${JSON.stringify(uncovered(h, fix))}`);
  check(!bad.length, 'demo: the every-component rule catches a missing element, a comment, a template, a script string, a longer tag name, and covers a part by its container, on fixtures', bad.join('; '));
}
{
  // The real catalog's own proofs: every named rule is used by a manifest, the user's three cases, and each pattern's examples as documents.
  const faults = [];
  const unusedRules = (manifests) => RULES.filter((id) => !manifests.some((m) => (m.rules ?? []).some((r) => r.id === id)));
  for (const id of unusedRules([...list, ...layerData.patterns])) faults.push(`the rule ${id} is implemented in scripts/validate.mjs and no manifest lists it: a rule nothing uses is dead code, so list it in a manifest's rules or delete it`);
  const cases = [
    ['a button inside a button is an error', '<ui-button><ui-button>Inner</ui-button>Outer</ui-button>', ['accepts'], []],
    ['a card inside a field is advice', '<ui-field label="Email"><ui-card heading="x"></ui-card><ui-input name="e"></ui-input></ui-field>', [], ['accepts']],
    ['an option outside a select\'s list is a within error', '<div><ui-option value="eu">Europe</ui-option></div>', ['within'], []],
  ];
  for (const [what, markup, errors, advice] of cases) {
    const r = validate(markup, kitCatalog);
    const got = [...new Set(r.errors.map((e) => e.id))];
    if (JSON.stringify(got) !== JSON.stringify(errors)) faults.push(`${what}: errors ${got.join(', ') || 'none'}, expected ${errors.join(', ') || 'none'}`);
    for (const a of advice) if (!r.advice.some((x) => x.id === a)) faults.push(`${what}: no ${a} advice`);
  }
  for (const r of layerData.patterns) {
    const v = validate(r.example, kitCatalog);
    for (const e of v.errors) faults.push(`kit/patterns/${r.id} example: ${e.id} ${e.at}: ${e.message}`);
  }
  const probe = unusedRules([{ rules: [{ id: 'needs-name' }] }]);
  if (probe.length !== RULES.length - 1 || probe.includes('needs-name')) faults.push(`the unused-rule test is wrong: ${probe.join(', ')}`);
  check(!faults.length, `schema: every named rule of the validator is used by a manifest, the three cases (a button in a button, a card in a field, an option outside a select's list) give their results on the real catalog, and each pattern's example passes as a document`, faults.join('; '));
}
{
  // The manifest checks proved on one fixture manifest on the schema (a button) in the fixture catalog: it passes as written, and each fault prints its own problem.
  const sheets = [{ file: 'button/button.css', text: '@layer kit { ui-button:state(disabled) { opacity: .5; } :is(ui-button, ui-input):state(disabled) { cursor: default; } ui-button:is([disabled], :state(disabled)) { opacity: .5; } /* ui-button:state(pressed) */ }' }];
  const good = () => ({
    id: 'button', tag: 'ui-button', class: 'UIButton', base: 'UIFormElement', file: 'button.js', css: 'button.css', kinds: ['action', 'form-control', 'control'], summary: 'A button.', use: 'An action on this page: submit, open, toggle, delete.',
    avoid: [{ when: 'It navigates', instead: 'a native <a href>', why: 'A link can be opened in a new tab, copied and announced as a link.' }], status: 'stable',
    props: [str('name', 'id'), bool('disabled'), en('variant', ['default', 'primary', 'quiet']), en('size', ['md', 'sm'])],
    children: [part('', 'author', ['text', 'icon']), part('submit', 'element')], effects: [], events: [{ name: 'click', when: 'On activation.' }],
    states: [{ name: 'disabled', means: 'Takes no activation', reach: 'the disabled attribute, or a disabled fieldset above' }], provides: [], consumes: [], tokens: [], colors: [], properties: [], a11y: { role: 'button', name: 'Its text', keys: [] },
    example: '<ui-button variant="primary">Save</ui-button>', examples: [{ title: 'Icon only', markup: '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>' }],
    rules: [{ id: 'icon-only-needs-name', text: 'An icon-only button needs aria-label.' }],
    counterExamples: [{ title: 'An icon button with no name', markup: '<ui-button><ui-icon name="trash"></ui-icon></ui-button>', breaks: 'icon-only-needs-name', fix: '<ui-button aria-label="Delete"><ui-icon name="trash"></ui-icon></ui-button>' }],
    behaviour: ['A toggle button: set aria-pressed on the element.'],
  });
  const run = (m, ss = sheets) => {
    const comps = [...fixtureComponents.filter((c) => c.tag !== m.tag), m];
    return [...schemaProblems(m, { components: comps, sheets: ss, choices: kitChoices }), ...(Array.isArray(m.kinds) && Array.isArray(m.states) ? exampleProblems(m, fixtureCatalog(comps)) : [])];
  };
  const prop = (name, f) => (m) => { m.props = m.props.map((p) => (p.name === name ? f({ ...p }) : p)); };
  const sheet = (rule) => [{ file: sheets[0].file, text: sheets[0].text.replace('/* ui-button', `${rule} /* ui-button`) }];
  // The fixture outside the frozen 18, with a pattern, tab stops and a keymap whose rows say every line of its keys, and a state with a drive.
  const goodConf = () => { const m = good(); m.id = 'x-conf'; m.a11y = { ...m.a11y, keys: ['Enter presses'], apgPattern: { name: 'Button', url: 'https://www.w3.org/WAI/ARIA/apg/patterns/button/' }, tabStops: 1, keymap: [{ says: 'Enter presses', start: 'tab', keys: ['Enter'], expect: { changes: 1, attrs: { 'ui-button': { 'aria-pressed': null } } } }] }; m.states[0].drive = { attrs: { disabled: '' } }; return m; };
  // [what, change to the manifest (or a sheets list), a part of the problem it must print, the manifest (good unless given)]
  const faults = [
    ['an unknown kind', (m) => { m.kinds.push('widget'); }, 'the kind widget is not one of'],
    ['no kinds', (m) => { delete m.kinds; }, 'kinds is missing or not a list of kinds'],
    ['level beside kinds', (m) => { m.level = 'control'; }, 'level: kinds holds it'],
    ['no use', (m) => { delete m.use; }, 'use is missing'],
    ['no status', (m) => { delete m.status; }, 'status is not stable or experimental'],
    ['no behaviour', (m) => { delete m.behaviour; }, 'behaviour is not a list of sentences'],
    ['no effects', (m) => { delete m.effects; }, 'effects is not a list'],
    ['no rules', (m) => { delete m.rules; }, 'rules is not a list'],
    ['no states', (m) => { delete m.states; }, 'states is not a list'],
    ['a form base without form-control', (m) => { m.kinds = ['action', 'control']; }, 'is a form base, and kinds lacks form-control'],
    ['form-control on a base that is not a form base', (m) => { m.base = 'UIElement'; }, 'form-control in kinds, and its base UIElement is not a form base'],
    ['a ui- tag in accepts', (m) => { m.children[0].accepts = ['text', 'ui-icon']; }, 'accepts ui-icon: a ui- tag is never in accepts'],
    ['a stray valueNotes key', prop('variant', (p) => ({ ...p, valueNotes: { ...p.valueNotes, loud: 'x' } })), 'valueNotes and values differ: only in the first: loud'],
    ['an enum with no valueNotes', prop('size', (p) => { delete p.valueNotes; return p; }), 'prop size: valueNotes and values differ'],
    ['a prop with no purpose', prop('name', (p) => { delete p.purpose; return p; }), 'prop name has no purpose'],
    ['a button without action in kinds', (m) => { m.kinds = ['form-control', 'control']; }, 'a11y.role is button and kinds lacks action'],
    ['a button without control in kinds', (m) => { m.kinds = ['action', 'form-control']; }, 'a11y.role is button and kinds lacks control'],
    ['action in kinds with no role', (m) => { m.a11y = { ...m.a11y, role: null }; }, 'action in kinds, and a11y.role is none'],
    ['option in kinds on a button', (m) => { m.kinds = [...m.kinds, 'option']; }, 'option in kinds, and a11y.role is button'],
    ['an enum prop with the purpose content', prop('variant', (p) => ({ ...p, purpose: 'content' })), 'prop variant has the purpose content, and an enum is config'],
    ['name with the purpose config', prop('name', (p) => ({ ...p, purpose: 'config' })), 'prop name has the purpose config, and name is id'],
    ['disabled with the purpose config', prop('disabled', (p) => ({ ...p, purpose: 'config' })), 'prop disabled has the purpose config, and disabled is state'],
    ['an unimplemented rule', (m) => { m.rules.push({ id: 'needs-love', text: 'x' }); }, 'rule needs-love: the validator does not implement it'],
    ['a rule that takes a built-in id', (m) => { m.rules.push({ id: 'enum-value', text: 'x' }); }, 'takes the id of a built-in error'],
    ['a rule with no counter-example', (m) => { m.rules.push({ id: 'needs-name', text: 'x' }); }, 'no counter-example trips rule needs-name'],
    ['no counter-example at all', (m) => { m.rules = []; m.counterExamples = []; }, 'no counter-example: every manifest has at least one'],
    ['a counter-example that trips two rules', (m) => { m.counterExamples[0].markup = '<ui-button variant="big"><ui-icon name="trash"></ui-icon></ui-button>'; }, 'fails with enum-value, icon-only-needs-name, not icon-only-needs-name alone'],
    ['a counter-example that trips nothing', (m) => { m.counterExamples[0].markup = m.counterExamples[0].fix; }, 'fails with nothing, not icon-only-needs-name alone'],
    ['a counter-example that breaks an unknown id', (m) => { m.counterExamples.push({ title: 'x', markup: '<ui-button>x</ui-button>', breaks: 'nope', fix: '<ui-button>x</ui-button>' }); }, 'breaks nope, which is no built-in error'],
    ['a failing fix', (m) => { m.counterExamples[0].fix = '<ui-button><ui-icon name="trash"></ui-icon></ui-button>'; }, 'the fix of counter-example "An icon button with no name" fails'],
    ['a failing example', (m) => { m.examples[0].markup = '<ui-button variant="huge">x</ui-button>'; }, 'its example "Icon only" fails: enum-value'],
    ['an avoid with no matching choice', (m) => { m.avoid[0].instead = 'a link'; }, 'instead "a link" is the use of no option in kit/choices.ts'],
    ['an avoid that names its own tag', (m) => { m.avoid[0].instead = 'ui-button'; }, 'instead is ui-button itself'],
    ['an avoid whose choice has no option for the tag', (m) => { m.avoid[0].instead = 'ui-switch'; }, 'the choice on-off has no option for ui-button'],
    ['an avoid whose several choices have no option for the tag', (m) => { m.avoid[0].instead = 'ui-select'; }, 'no choice that holds ui-select (one-of, menu-or-select, type-or-pick, list-in-view) has an option for ui-button'],
    ['notes beside behaviour', (m) => { m.notes = ['x']; }, 'notes: they move'],
    ['an unknown key', (m) => { m.colour = 'red'; }, 'the unknown key colour'],
    ['an unknown key in a part', (m) => { m.children[0].accept = ['text']; }, 'part "" has the unknown key accept'],
    ['a bare-string state on the schema', (m) => { m.states = ['disabled']; }, 'state disabled is not { name, means, reach }'],
    ['an undeclared :state()', sheet('ui-button:state(pressed) {}'), 'styles ui-button:state(pressed), which states does not declare'],
    ['an undeclared :state() in upper case and spaced', sheet('UI-BUTTON:STATE( pressed ) {}'), 'styles ui-button:state(pressed)'],
    ['an undeclared :state() inside :not()', sheet('ui-button:not(:state(pressed)) {}'), 'styles ui-button:state(pressed)'],
    ['an undeclared :state() on a leading :is()', sheet(':is(ui-input, ui-button):state(pressed) {}'), 'styles ui-button:state(pressed)'],
    ['a bad within', (m) => { m.within = ['ui-select >> list']; }, 'within "ui-select >> list" is not <tag>'],
    ['a within on a tag that is no component', (m) => { m.within = ['ui-nope']; }, 'names ui-nope, which is not a kit component'],
    ['a within on a part the tag lacks', (m) => { m.within = ['ui-select > [data-part=menu]']; }, 'ui-select has no part menu'],
    // phrases (L-228, D127): the words a component says, each a key, its English default and the params its text holds
    ['a phrase text with a hole its params lack', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'next', default: 'Next {name}', params: [] }]; }, 'phrase next: {name} is not in params'],
    ['a phrase param its text never uses', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'next', default: 'Next', params: ['name'] }]; }, 'phrase next: the param name is never used'],
    ['a phrase whose plural param is not in params', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'items', default: { one: '{n} item', other: '{n} items' }, params: ['n'], plural: 'count' }]; }, 'phrase items: plural count is not in params'],
    ['a phrase key written twice with two defaults', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'next', default: 'Next' }, { key: 'next', default: 'Following' }]; }, 'phrase next is listed twice'],
    ['phrases with no LocaleContext in consumes', (m) => { m.phrases = [{ key: 'next', default: 'Next' }]; }, 'phrases are the words the element reads from the page\'s locale, so consumes must hold LocaleContext'],
    // conformance (L1, L2): a11y.apgPattern, tabStops, keymap and a state's drive
    ['an interactive role outside the frozen 18 with no pattern', (m) => { m.id = 'x-conf'; }, 'a11y.role is button: name its APG pattern'],
    ['an interactive role outside the frozen 18 with no tab stops', (m) => { m.id = 'x-conf'; }, 'say how many Tab stops'],
    ['an interactive role outside the frozen 18 with no keymap', (m) => { m.id = 'x-conf'; }, 'a keymap is required outside the frozen 18'],
    ['a keymap row that says no line of keys', (m) => { m.a11y.keymap[0].says = 'Enter submits'; }, 'says "Enter submits", which is not a line of a11y.keys', goodConf],
    ['a line of keys with no row', (m) => { m.a11y.keys.push('Space presses'); }, 'the line of a11y.keys "Space presses" is the says of no keymap row', goodConf],
    ['a row with no keys', (m) => { m.a11y.keymap[0].keys = []; }, 'keymap row 1 has no keys', goodConf],
    ['a row with no start', (m) => { delete m.a11y.keymap[0].start; }, 'keymap row 1 has no start', goodConf],
    ['a row that expects nothing', (m) => { m.a11y.keymap[0].expect = {}; }, 'keymap row 1 expects nothing', goodConf],
    ['a row with an unknown expect key', (m) => { m.a11y.keymap[0].expect.value = 'x'; }, 'keymap row 1 expect has the unknown key value', goodConf],
    ['a row whose changes is not a count', (m) => { m.a11y.keymap[0].expect.changes = 'one'; }, 'expect.changes is not a whole number', goodConf],
    ['a row whose states are not booleans', (m) => { m.a11y.keymap[0].expect.states = { on: 'yes' }; }, 'expect.states is not', goodConf],
    ['a pattern that is not an APG page', (m) => { m.a11y.apgPattern.url = 'https://example.com/button'; }, 'is not an APG pattern page', goodConf],
    ['tab stops that are not a count', (m) => { m.a11y.tabStops = 1.5; }, 'a11y.tabStops is not a whole number', goodConf],
    ['an unknown key in a11y', (m) => { m.a11y.keyMap = []; }, 'a11y has the unknown key keyMap', goodConf],
    ['a drive with both keys and attrs', (m) => { m.states[0].drive = { keys: ['Enter'], attrs: { x: '' } }; }, 'state disabled: drive is not { keys, start? } or { attrs }'],
    ['a drive with an unknown key', (m) => { m.states[0].drive = { keys: ['Enter'], via: 'x' }; }, 'state disabled drive has the unknown key via'],
    ['a drive whose attrs are not text', (m) => { m.states[0].drive = { attrs: { disabled: true } }; }, 'drive.attrs is not { attribute: text }'],
  ];
  const problems = [];
  // An instead held by several choices resolves to one that also has the tag: ui-tooltip is in over-the-page first, which has no ui-button, and in icon-words, which has one.
  const goodTwoChoices = () => { const m = good(); m.avoid.push({ when: 'The words describe a button that already has a name', instead: 'ui-tooltip', why: 'A description is read after the name.' }); return m; };
  for (const [what, make] of [['the fixture', good], ['the fixture outside the frozen 18 with a keymap', goodConf], ['the fixture with an avoid whose instead is in two choices, the second with its tag', goodTwoChoices]]) { const clean = run(make()); if (clean.length) problems.push(`${what} itself fails: ${clean.join(' | ')}`); }
  for (const [what, change, want, make = good] of faults) {
    const m = make();
    let ss = sheets;
    if (Array.isArray(change)) ss = change; else change(m);
    const got = run(m, ss);
    if (!got.some((p) => p.includes(want))) problems.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  check(!problems.length, 'schema: the manifest checks catch each fault in their fixtures', problems.join('; '));
}

// ---- schema, the layers (docs/loops/schema-stages/plan.md, 4a): every pattern, block, shell and private manifest holds only its type's keys, and each field of ENVELOPE it carries has the component's shape ----
/** The fields of PatternManifest, LayerManifest (ComponentManifest's, with a layer's own) and PrivateManifest (LayerManifest's without regions, uses and private), in kit/manifest.ts. */
const PATTERN_KEYS = ['id', 'summary', 'use', 'avoid', 'status', 'element', 'selector', 'css', 'script', 'exports', 'children', 'tokens', 'colors', 'properties', 'phrases', 'a11y', 'example', 'examples', 'rules', 'counterExamples', 'notes'];
const LAYER_KEYS = [...NEW_KEYS, 'notes', 'level', 'regions', 'uses', 'private', 'view'];
const PRIVATE_KEYS = LAYER_KEYS.filter((k) => !['regions', 'uses', 'private', 'view'].includes(k));
const { ENVELOPE } = await import(at('kit/manifest.ts'));
/**
 * What is wrong with a layer manifest's keys and envelope shapes. `layer`: pattern, block, shell or private. It requires `status` and `use` on all four (D52, D53, L-045; a private component takes its owner's rules), and shapes the rest only where present;
 * it requires no apgPattern, tabStops or keymap. A rule it carries (4b, D55, L-046) is one the validator implements, never a built-in id, and some counter-example trips it; a counter-example breaks a built-in id or one of its rules; none is required.
 * The browser part runs a layer's keymap where it has one (4c, L-021), and requires none.
 */
function layerSchemaProblems(m, layer) {
  const p = [];
  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const str = (x) => typeof x === 'string' && x.trim() !== '';
  const keysIn = (o, keys, what) => { for (const k of Object.keys(o ?? {})) if (!keys.includes(k)) p.push(`${what} has the unknown key ${k}`); };
  const type = { pattern: 'PatternManifest', block: 'LayerManifest', shell: 'LayerManifest', private: 'PrivateManifest' }[layer];
  const allowed = { pattern: PATTERN_KEYS, block: LAYER_KEYS, shell: LAYER_KEYS, private: PRIVATE_KEYS }[layer];
  if (!type) return [`no layer ${layer}: pattern, block, shell or private`];
  if (!isObj(m)) return ['the manifest is not an object'];
  for (const k of Object.keys(m)) if (!allowed.includes(k)) p.push(`the unknown key ${k}: kit/manifest.ts ${type} has no such field${layer === 'pattern' && k === 'behaviour' ? ' (a pattern keeps notes)' : ''}${layer === 'private' && ['regions', 'uses', 'private'].includes(k) ? ' (a private component has no regions, uses or private of its own)' : ''}`);
  if (layer === 'shell' && 'view' in m) p.push('the unknown key view: only a block has a view (J6, D128)');
  p.push(...phraseProblems(m, { needsContext: layer !== 'pattern' }));
  // required on every layer since L-045 (D52: experimental until the user promotes one; D53: the builder's sentence stands unless the user objects)
  for (const k of ['status', 'use']) if (!(k in m)) p.push(`${k} is missing: kit/manifest.ts ${type} requires it${k === 'status' ? ' ("experimental" until the user promotes it, D52)' : ' (when to choose it, D53)'}`);
  // the envelope, each field where present
  if ('id' in m && !str(m.id)) p.push('id is not a name');
  if ('summary' in m && !str(m.summary)) p.push('summary is not a sentence');
  if ('status' in m && !['stable', 'experimental'].includes(m.status)) p.push(`status ${JSON.stringify(m.status)} is not stable or experimental`);
  if ('use' in m && !str(m.use)) p.push('use is not a sentence');
  if ('avoid' in m) {
    if (!Array.isArray(m.avoid)) p.push('avoid is not a list');
    else for (const a of m.avoid) { if (!isObj(a)) { p.push('an avoid is not { when, instead, why }'); continue; } keysIn(a, ['when', 'instead', 'why'], 'an avoid'); if (!str(a.when) || !str(a.instead) || !str(a.why)) p.push('an avoid lacks a when, an instead or a why'); }
  }
  if ('a11y' in m) {
    const a = m.a11y;
    if (!isObj(a)) p.push('a11y is not { role, name, keys }');
    else {
      keysIn(a, layer === 'pattern' ? ['role', 'name', 'keys'] : ['role', 'name', 'keys', 'apgPattern', 'tabStops', 'keymap'], 'a11y');
      if (a.role !== null && typeof a.role !== 'string') p.push('a11y.role is not text or null');
      if (typeof a.name !== 'string') p.push('a11y.name is not text');
      if (!Array.isArray(a.keys) || !a.keys.every(str)) p.push('a11y.keys is not a list of sentences');
      if (a.apgPattern !== undefined && a.apgPattern !== null) {
        if (!isObj(a.apgPattern) || !str(a.apgPattern.name) || !str(a.apgPattern.url)) p.push('a11y.apgPattern is not { name, url } or null');
        else { keysIn(a.apgPattern, ['name', 'url'], 'a11y.apgPattern'); if (!a.apgPattern.url.startsWith(APG)) p.push(`a11y.apgPattern.url ${a.apgPattern.url} is not an APG pattern page (${APG}…)`); }
      }
      if (a.tabStops !== undefined && !(Number.isInteger(a.tabStops) && a.tabStops >= 0)) p.push('a11y.tabStops is not a whole number');
      if (a.keymap !== undefined) p.push(...keymapRowProblems(a));
    }
  }
  if ('example' in m && typeof m.example !== 'string') p.push('example is not markup');
  if ('examples' in m) {
    if (!Array.isArray(m.examples)) p.push('examples is not a list');
    else for (const e of m.examples) {
      if (!isObj(e)) { p.push('an example is not { title, markup }'); continue; }
      keysIn(e, ['title', 'markup', 'state'], 'an example');
      if (!str(e.title) || !str(e.markup)) p.push('an example with no title or markup');
      if ('state' in e && !['hover', 'focus-visible'].includes(e.state)) p.push(`example "${e.title}": state ${JSON.stringify(e.state)} is not hover or focus-visible`);
    }
  }
  if ('rules' in m) {
    if (!Array.isArray(m.rules)) p.push('rules is not a list');
    else for (const r of m.rules) {
      if (!isObj(r)) { p.push('a rule is not { id, text }'); continue; }
      keysIn(r, ['id', 'text'], `rule ${r.id}`);
      if (!str(r.id) || !str(r.text)) p.push(`rule ${r.id ?? '?'} lacks an id or a text`);
      if (BUILT_IN.includes(r.id)) p.push(`rule ${r.id} takes the id of a built-in error: every markup is checked for that already`);
      else if (str(r.id) && !RULES.includes(r.id)) p.push(`rule ${r.id}: the validator does not implement it (scripts/validate.mjs RULES: ${RULES.join(', ')})`);
      if (!(Array.isArray(m.counterExamples) ? m.counterExamples : []).some((x) => x?.breaks === r.id)) p.push(`no counter-example trips rule ${r.id}: a rule nothing trips is a rule nothing enforces`);
    }
  }
  if ('counterExamples' in m) {
    if (!Array.isArray(m.counterExamples)) p.push('counterExamples is not a list');
    else for (const x of m.counterExamples) {
      if (!isObj(x)) { p.push('a counter-example is not { title, markup, breaks, fix }'); continue; }
      keysIn(x, ['title', 'markup', 'breaks', 'fix'], `counter-example "${x.title}"`);
      for (const k of ['title', 'markup', 'breaks', 'fix']) if (!str(x[k])) p.push(`counter-example "${x.title ?? '?'}" has no ${k}`);
      if (str(x.breaks) && !BUILT_IN.includes(x.breaks) && !(Array.isArray(m.rules) ? m.rules : []).some((r) => r?.id === x.breaks)) p.push(`counter-example "${x.title}" breaks ${x.breaks}, which is no built-in error and none of its rules`);
    }
  }
  return p;
}
{
  const bad = [];
  const every = [...layerData.patterns.map((m) => ['pattern', m]), ...layerData.blocks.map((m) => ['block', m]), ...layerData.shells.map((m) => ['shell', m]), ...layerData.private.flatMap((x) => (x.list ?? []).map((m) => ['private', m]))];
  for (const [layer, m] of every) { const got = layerSchemaProblems(m, layer); if (got.length) bad.push(`${layer} ${m.id}: ${got.join('; ')}`); }
  check(!bad.length && every.length > 0, `schema: every pattern, block, shell and private manifest holds only its type's keys, in their shapes (kit/manifest.ts, ENVELOPE: ${ENVELOPE.join(', ')})`, bad.join(' | ') || 'no layer manifest was read');
}
{
  // The layers' own markup on the real catalog (D55, L-046): each example and examples[].markup passes as a fragment with no accepts advice, each counter-example fails as a document with
  // exactly its rule and its fix passes, as a component's (exampleProblems). A counter-example is checked where one is written; none is required.
  const every = [...layerData.patterns, ...layerData.blocks, ...layerData.shells, ...layerData.private.flatMap((x) => x.list ?? [])];
  const bad = every.flatMap((m) => exampleProblems(m, kitCatalog).map((x) => `${m.selector ?? m.tag}: ${x}`));
  const count = every.reduce((n, m) => n + (m.counterExamples ?? []).length, 0);
  check(!bad.length && count > 0, `schema: every pattern, block, shell and private manifest's examples pass the validator and each of its ${count} counter-examples fails for its rule alone`, `${bad.join('; ') || 'no layer has a counter-example'} (npm run validate -- --fresh <file> prints the same)`);
  // the line's rule on the real dialog pattern: a counter-example that trips nothing, one that trips two, and a failing fix are each caught
  const dialog = layerData.patterns.find((m) => m.id === 'dialog'), miss = [];
  const edit = (f) => { const m = structuredClone(dialog); f(m.counterExamples[0]); return exampleProblems(m, kitCatalog); };
  if (!dialog?.counterExamples?.length || exampleProblems(dialog, kitCatalog).length) miss.push('the dialog pattern has no counter-example, or its own fail');
  else {
    if (!edit((x) => { x.markup = x.fix; }).some((p) => p.includes('fails with nothing'))) miss.push('a counter-example that trips nothing passed');
    if (!edit((x) => { x.markup = x.markup.replace('</dialog>', '<ui-button variant="huge">x</ui-button></dialog>'); }).some((p) => p.includes('not head-holds-title alone'))) miss.push('a counter-example that trips two passed');
    if (!edit((x) => { x.fix = x.markup; }).some((p) => p.includes('the fix of counter-example'))) miss.push('a failing fix passed');
  }
  check(!miss.length, 'schema: the layers\' counter-example line catches one that trips nothing, one that trips two and a failing fix (3 fixtures on the dialog pattern)', miss.join('; '));
}
{
  // A block's view (L-244, J6, D128): the module of what a block draws, with no DOM, each example through toMarkup and the validator; the lines below are the proof, since no block has a view yet.
  const coreUrl = pathToFileURL(at('kit/core/') ).href;
  const loadText = (src) => import(`data:text/javascript,${encodeURIComponent(src.replaceAll("'../../core/", `'${coreUrl}`))}`);
  // a block's class draws through h() whether or not it names a view (L-264); viewProblems reads a class only when a view is named, so a block with none is read here
  const blockProblems = async (m, files, load) => [...(m.view === undefined && files.cls != null && MARKUP_FROM_STRING.test(withoutComments(files.cls)) ? [`its class writes markup from a string (${withoutComments(files.cls).match(MARKUP_FROM_STRING)[0]}): a block draws through h(), never innerHTML, outerHTML=, insertAdjacentHTML, createContextualFragment or DOMParser`] : []), ...await viewProblems(m, files, load, kitCatalog, (md, c) => validate(md, c, { fragment: true }))];
  const run = (m, view, cls = 'class X {}') => blockProblems(m, { cls, view }, loadText);
  const GOOD = "import { h } from '../../core/jsx.js';\nimport { signal } from '../../core/signals.js';\nconst busy = signal(false);\nexport const examples = [{ title: 'Save', build: () => h('ui-button', { variant: 'primary', disabled: busy }, 'Save') }];\n";
  const withEx = (build, extra = '') => `import { h } from '../../core/jsx.js';\n${extra}export const examples = [{ title: 'One', build: () => ${build} }];\n`;
  const m = { ...layerData.blocks[0], id: 'x', tag: 'block-x', file: 'x.js', view: 'x.view.js' };
  const cases = [
    ['a view that imports only jsx.js, signals.js and bind.js, with a DOM-free example', await run(m, GOOD), null],
    ['a block with no view and a clean class passes', await run({ ...m, view: undefined }, null), null],
    ['a block with no view and an innerHTML in its class is refused', await run({ ...m, view: undefined }, null, 'el.innerHTML = x'), /its class writes markup from a string \(innerHTML\)/],
    ['a block with no view and innerHTML only in a comment passes', await run({ ...m, view: undefined }, null, '// el.innerHTML = x\nclass X {}'), null],
    ['innerHTML in a comment of the class and the view counts for nothing', await run(m, `// el.innerHTML = 1\n/* insertAdjacentHTML */\n${GOOD}`, '// innerHTML\nclass X {}'), null],
    ['a view that imports element.js', await run(m, GOOD.replace("import { signal }", "import { UIElement } from '../../core/element.js';\nimport { signal }")), /imports \.\.\/\.\.\/core\/element\.js/],
    ['a view that imports a component', await run(m, GOOD + "import '../../components/button/button.js';\n"), /imports \.\.\/\.\.\/components\/button\/button\.js/],
    ['a view that re-exports from another module', await run(m, GOOD + "export { html } from '../../core/html.js';\n"), /imports \.\.\/\.\.\/core\/html\.js/],
    ['a view that calls import()', await run(m, GOOD + "const late = () => import('../../core/html.js');\n"), /calls import\(\)/],
    ['an example with a wrong enum value', await run(m, withEx("h('ui-button', { variant: 'huge' }, 'x')")), /enum-value/],
    ['an example with an unknown part', await run(m, withEx("h('ui-card', null, h('div', { 'data-part': 'nope' }, 'x'))")), /unknown-part/],
    ['an example with an unknown tag', await run(m, withEx("h('ui-selct', null)")), /unknown-tag/],
    ['a class that keeps innerHTML', await run(m, GOOD, 'class X { f() { this.innerHTML = "<b>"; } }'), /its class writes markup from a string \(innerHTML\)/],
    ['a class that keeps insertAdjacentHTML', await run(m, GOOD, 'x.insertAdjacentHTML("beforeend", s)'), /insertAdjacentHTML/],
    ['a class that assigns outerHTML', await run(m, GOOD, 'x.outerHTML = s'), /outerHTML/],
    ['a class that only compares outerHTML', await run(m, GOOD, 'if (x.outerHTML == s) y()'), null],
    ['a view that keeps createContextualFragment', await run(m, GOOD + 'range.createContextualFragment(s);\n'), /its view writes markup from a string \(createContextualFragment\)/],
    ['a view that keeps DOMParser', await run(m, GOOD + 'new DOMParser();\n'), /writes markup from a string \(DOMParser\)/],
    ['a view that exports no examples', await run(m, "import { h } from '../../core/jsx.js';\nexport const view = h('div');\n"), /exports no `examples`/],
    ['a view with an empty list of examples', await run(m, "import { h } from '../../core/jsx.js';\nexport const examples = [];\n"), /exports no `examples`/],
    ['an example with no build', await run(m, "import { h } from '../../core/jsx.js';\nexport const examples = [{ title: 'x' }];\n"), /not \{ title, build/],
    ['two examples with one title', await run(m, GOOD + "examples.push({ title: 'Save', build: () => null });\n"), /two examples .* "Save"/],
    ['an example that touches the DOM', await run(m, withEx("document.createElement('ui-button')")), /does not build without a DOM/],
    ['a view file that is missing', await run(m, null), /is not a file beside the manifest/],
    ['a view named like a script', await run({ ...m, view: 'x.js' }, GOOD), /<name>\.view\.js/],
  ];
  const wrong = cases.filter(([, got, want]) => (want ? !got.some((x) => want.test(x)) : got.length)).map(([what, got]) => `${what}: ${got.join('; ') || 'passed'}`);
  // toMarkup: what a description writes, with no DOM
  const { h, For, Fragment } = await import(at('kit/core/jsx.js'));
  const { signal } = await import(at('kit/core/signals.js'));
  const tm = [
    ['a live attribute read once, a function in a text hole called', toMarkup(h('p', { title: signal('a') }, () => 'b', signal(3))), '<p title="a">b3</p>'],
    ['aria false written, other false removed, true written empty', toMarkup(h('i', { 'aria-pressed': false, hidden: false, inert: true })), '<i aria-pressed="false" inert=""></i>'],
    ['prop:, on…, on: and ref skipped, bool: by its truth', toMarkup(h('i', { 'prop:value': 1, onClick() {}, 'on:x-y'() {}, ref() {}, 'bool:open': 1, 'bool:busy': 0 })), '<i open=""></i>'],
    ['For built with each row\'s index, a Fragment, a component function and text escaped', toMarkup(h(Fragment, null, h(For, { each: signal(['a', 'b']) }, (x, i) => h('b', null, x, ':', i)), h(({ children }) => h('u', null, children), null, '<&>'))), '<b>a:0</b><b>b:1</b><u>&lt;&amp;&gt;</u>'],
    ['void elements and nothing for null, false and true', toMarkup([h('br'), null, false, true, undefined]), '<br>'],
    ['an upper-case void tag written as a void element', toMarkup([h('BR'), h('INPUT', { type: 'text' })]), '<BR><INPUT type="text">'],
    ['a quote in an attribute escaped', toMarkup(h('i', { title: 'a"b&c' })), '<i title="a&quot;b&amp;c"></i>'],
    ['a script\'s text raw, a style\'s too, a title\'s escaped', toMarkup([h('script', { type: 'application/json' }, '{"a":"<b>&"}'), h('style', null, 'a>b{}'), h('title', null, '<b>')]), '<script type="application/json">{"a":"<b>&"}</script><style>a>b{}</style><title>&lt;b&gt;</title>'],
    ['a script text holding its end tag refused', (() => { try { return toMarkup(h('script', null, 'x</SCRIPT>')); } catch { return 'refused'; } })(), 'refused'],
    ['an element inside a script refused', (() => { try { return toMarkup(h('script', null, h('b'))); } catch { return 'refused'; } })(), 'refused'],
    ['an attribute name that breaks out refused', (() => { try { return toMarkup(h('i', { 'a b="c" onclick': 'x' })); } catch { return 'refused'; } })(), 'refused'],
    ['a script text holding <!-- refused, in any case', ['<!--<script>', '<!--', 'x<!--y'].map((t) => { try { return toMarkup(h('script', null, t)); } catch { return 'refused'; } }).join(), 'refused,refused,refused'],
    ['a style holding <!-- is written as it is', toMarkup(h('style', null, 'a<!--b')), '<style>a<!--b</style>'],
    ['a tag name that breaks out refused', ['i onclick=x', 'i>', 'i/', '', '1a', 'a<b', 'a\u0001'].map((n) => { try { return toMarkup(h(n)); } catch { return 'refused'; } }).join(), 'refused,refused,refused,refused,refused,refused,refused'],
    ['an upper-case script is raw, and holds no end tag, as a lower-case one', [toMarkup(h('SCRIPT', null, '{"a":"<b>"}')), (() => { try { return toMarkup(h('SCRIPT', null, 'x</script>')); } catch { return 'refused'; } })(), toMarkup(h('STYLE', null, 'a>b'))].join('|'), '<SCRIPT>{"a":"<b>"}</SCRIPT>|refused|<STYLE>a>b</STYLE>'],
    ['a control character in an attribute name refused', ['a\u0000b', 'a\u0001b', 'a\u001fb', 'a\u007fb', 'a\u0085b'].map((n) => { try { return toMarkup(h('i', { [n]: 'x' })); } catch { return 'refused'; } }).join(), 'refused,refused,refused,refused,refused'],
    ['a quote, an angle and an equals in a name refused', ['a"b', 'a>b', 'a=b', 'a/b', 'a<b', "a'b", 'a b', ''].map((n) => { try { return toMarkup(h('i', { [n]: 'x' })); } catch { return 'refused'; } }).join(), 'refused,refused,refused,refused,refused,refused,refused,refused'],
  ].filter(([, got, want]) => got !== want).map(([what, got, want]) => `${what}: ${got} is not ${want}`);
  // the schema: only a block has a view, and it is a name
  const schema = [['a shell with a view', layerSchemaProblems({ id: 'y', tag: 'shell-y', view: 'y.view.js' }, 'shell'), /only a block has a view/], ['a private component with a view', layerSchemaProblems({ id: 'z', tag: 'block-x-z', view: 'z.view.js' }, 'private'), /unknown key view/]].filter(([, got, want]) => !got.some((x) => want.test(x))).map(([what]) => `${what} passed the schema`);
  // the real blocks
  const real = [];
  for (const b of layerData.blocks) {
    const dir = `kit/blocks/${b.id}`, cls = await readFile(at(dir, b.file), 'utf8'), view = b.view && existsSync(at(dir, b.view)) ? await readFile(at(dir, b.view), 'utf8') : null;
    for (const x of await blockProblems(b, { cls, view }, () => import(pathToFileURL(at(dir, b.view)).href))) real.push(`${b.tag}: ${x}`);
  }
  const withView = layerData.blocks.filter((b) => b.view).length;
  check(!wrong.length && !tm.length && !schema.length && !real.length, `blocks: a block's view imports only core/jsx.js, signals.js and bind.js, builds each example with no DOM, passes the validator, and every block's class, with or without a view, and each view write no markup from a string (${withView} of ${layerData.blocks.length} blocks have one; ${cases.length} view fixtures, 16 toMarkup fixtures, 2 schema fixtures)`, `${[...wrong, ...tm, ...schema, ...real].slice(0, 6).join(' | ')}`);
}
{
  // Each layer-schema rule proved on fixtures: a pattern, a block with a keymap, a shell and a private component that pass as written; each fault changes one and must print its own problem.
  const a11y = () => ({ role: null, name: '', keys: [] });
  const pattern = () => ({ id: 'note', summary: 'A note.', use: 'For a note.', status: 'experimental', element: 'aside', selector: 'aside.note', css: 'note.css', script: null, exports: [], children: [], tokens: [], colors: [], properties: [], a11y: a11y(), example: '<aside class="note"></aside>', examples: [{ title: 'focused', markup: '<aside class="note"></aside>', state: 'focus-visible' }], notes: [] });
  const element = (id, tag) => ({ id, tag, class: 'X', base: 'UIElement', file: `${id}.js`, css: `${id}.css`, level: 'region', summary: 'An element.', use: 'For an element.', status: 'experimental', props: [], children: [], events: [], states: [], provides: [], consumes: [], tokens: [], colors: [], properties: [], a11y: a11y(), example: `<${tag}></${tag}>`, examples: [], notes: [] });
  const block = () => ({ ...element('x', 'block-x'), regions: [], uses: { components: [], patterns: [] }, private: [],
    a11y: { role: 'group', name: 'Its aria-label', keys: ['Enter opens it.'], keymap: [{ says: 'Enter opens it.', start: 'tab', keys: ['Enter'], expect: { states: { open: true } } }] },
    rules: [{ id: 'needs-name', text: 'It carries aria-label.' }], counterExamples: [{ title: 'No name', markup: '<block-x></block-x>', breaks: 'needs-name', fix: '<block-x aria-label="X"></block-x>' }] });
  const shell = () => ({ ...element('y', 'shell-y'), level: 'page', regions: [{ part: 'main', required: true, what: 'main' }], uses: { components: [], patterns: [] }, private: ['bar'] });
  const priv = () => element('bar', 'shell-y-bar');
  const makers = { pattern, block, shell, private: priv };
  // [what, layer, change, a part of the problem it must print]
  const faults = [
    ['a pattern with colour', 'pattern', (m) => { m.colour = 'x'; }, 'the unknown key colour: kit/manifest.ts PatternManifest has no such field'],
    ['a pattern with behaviour', 'pattern', (m) => { m.behaviour = ['x']; }, 'the unknown key behaviour'],
    ['a pattern with kinds', 'pattern', (m) => { m.kinds = ['surface']; }, 'the unknown key kinds'],
    ['a block with status beta', 'block', (m) => { m.status = 'beta'; }, 'status "beta" is not stable or experimental'],
    ['a block whose keymap row says no line of its keys', 'block', (m) => { m.a11y.keymap[0].says = 'Enter opens the panel.'; }, 'keymap row 1 says "Enter opens the panel.", which is not a line of a11y.keys'],
    ['a pattern example with the state active', 'pattern', (m) => { m.examples[0].state = 'active'; }, 'state "active" is not hover or focus-visible'],
    ['a block counter-example with no fix', 'block', (m) => { delete m.counterExamples[0].fix; }, 'counter-example "No name" has no fix'],
    ['a private manifest with regions', 'private', (m) => { m.regions = []; }, 'the unknown key regions: kit/manifest.ts PrivateManifest has no such field'],
    // L-045: status and use required on every layer
    ['a pattern with no status', 'pattern', (m) => { delete m.status; }, 'status is missing: kit/manifest.ts PatternManifest requires it'],
    ['a pattern with no use', 'pattern', (m) => { delete m.use; }, 'use is missing: kit/manifest.ts PatternManifest requires it'],
    ['a block with no status', 'block', (m) => { delete m.status; }, 'status is missing: kit/manifest.ts LayerManifest requires it'],
    ['a shell with no use', 'shell', (m) => { delete m.use; }, 'use is missing: kit/manifest.ts LayerManifest requires it'],
    ['a private manifest with no status', 'private', (m) => { delete m.status; }, 'status is missing: kit/manifest.ts PrivateManifest requires it'],
    ['a pattern with status beta', 'pattern', (m) => { m.status = 'beta'; }, 'status "beta" is not stable or experimental'],
    ['a pattern avoid with no why', 'pattern', (m) => { m.avoid = [{ when: 'x', instead: 'ui-card' }]; }, 'an avoid lacks a when, an instead or a why'],
    // L-228: a layer's phrases, as a component's; a pattern has no consumes, so only its text is read
    ['a block phrase text with a hole its params lack', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: 'Go {where}', params: [] }]; }, 'phrase go: {where} is not in params'],
    ['a block phrase param its text never uses', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: 'Go', params: ['where'] }]; }, 'phrase go: the param where is never used'],
    ['a block phrase with a plural param not in params', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: { one: 'a', other: 'b' }, params: [] }]; }, 'phrase go: plural count is not in params'],
    ['a block phrase key written twice', 'block', (m) => { m.consumes = ['LocaleContext']; m.phrases = [{ key: 'go', default: 'Go' }, { key: 'go', default: 'Away' }]; }, 'phrase go is listed twice'],
    ['a block with phrases and no LocaleContext', 'block', (m) => { m.phrases = [{ key: 'go', default: 'Go' }]; }, 'consumes must hold LocaleContext'],
    ['a shell with phrases and no LocaleContext', 'shell', (m) => { m.phrases = [{ key: 'go', default: 'Go' }]; }, 'consumes must hold LocaleContext'],
    ['a pattern phrase text with a hole its params lack', 'pattern', (m) => { m.phrases = [{ key: 'copy', default: 'Copy {what}' }]; }, 'phrase copy: {what} is not in params'],
    ['a pattern phrase with an unknown key', 'pattern', (m) => { m.phrases = [{ key: 'copy', default: 'Copy', colour: 'x' }]; }, 'phrase copy has the unknown key colour'],
    // L-046 (D55): a layer's rules and counter-examples, as a component's
    ['a pattern rule the validator does not implement', 'pattern', (m) => { m.rules = [{ id: 'needs-colour', text: 'x' }]; m.counterExamples = [{ title: 'c', markup: 'x', breaks: 'needs-colour', fix: 'y' }]; }, 'rule needs-colour: the validator does not implement it'],
    ['a pattern rule with a built-in id', 'pattern', (m) => { m.rules = [{ id: 'unknown-part', text: 'x' }]; m.counterExamples = [{ title: 'c', markup: 'x', breaks: 'unknown-part', fix: 'y' }]; }, 'rule unknown-part takes the id of a built-in error'],
    ['a pattern rule nothing trips', 'pattern', (m) => { m.rules = [{ id: 'needs-name', text: 'x' }]; }, 'no counter-example trips rule needs-name'],
    ['a block rule no counter-example trips', 'block', (m) => { m.counterExamples[0].breaks = 'unknown-part'; }, 'no counter-example trips rule needs-name'],
    ['a block counter-example breaking a rule it does not list', 'block', (m) => { m.rules = []; }, 'breaks needs-name, which is no built-in error and none of its rules'],
  ];
  const problems = [];
  for (const [layer, make] of Object.entries(makers)) { const clean = layerSchemaProblems(make(), layer); if (clean.length) problems.push(`the ${layer} fixture itself fails: ${clean.join(' | ')}`); }
  for (const [what, layer, change, want] of faults) {
    const m = makers[layer]();
    change(m);
    const got = layerSchemaProblems(m, layer);
    if (!got.some((x) => x.includes(want))) problems.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  check(!problems.length, 'schema: the layer-manifest rules catch each fault in their fixtures', problems.join('; '));
}
{
  // L-228 (D127): LocaleContext is ambient, a phrase key has one default across the kit, the catalog prints phrases and says "Reads the page's locale", and an entry with none is byte for byte what it was.
  const loc = (id, extra = {}) => ({ ...fx(id, ['surface'], { consumes: ['LocaleContext'] }), ...extra });
  const phr = [{ key: 'next', default: 'Next {name}', params: ['name'] }, { key: 'items', default: { one: '{count} item', other: '{count} items' }, params: ['count'], plural: 'count', note: 'Counted' }];
  const miss = [];
  const catWith = (...comps) => catalogFrom({ components: comps, choices: kitChoices, kinds: KINDS, version: '0.0.0', css: () => '' });
  const withPhrases = catWith(loc('lx', { phrases: phr }), fx('plain', ['surface']));
  const mdWith = await catalogText(withPhrases);
  const entry = withPhrases.components.find((c) => c.tag === 'ui-lx');
  if (entry.needs.length) miss.push(`needs of a consumer of LocaleContext is ${JSON.stringify(entry.needs)}, not empty`);
  if (/Sits under/.test(mdWith.split('### ui-lx')[1].split('### ui-plain')[0])) miss.push('a consumer of LocaleContext prints a "Sits under" line');
  if (/under\s+\|/.test(mdWith) || mdWith.includes('under  ')) miss.push('the "What goes inside what" table prints "under" with no tag for LocaleContext');
  if (!mdWith.includes('Reads the page\'s locale')) miss.push('no "Reads the page\'s locale" line');
  if (!mdWith.includes('Phrases:') || !mdWith.includes('`next`') || !mdWith.includes('`items`')) miss.push('no Phrases line with both keys');
  if (!entry.phrases || entry.phrases.length !== 2 || entry.phrases[1].plural !== 'count') miss.push('catalog.json has no phrases on the item');
  if (!withPhrases.phraseKeys || withPhrases.phraseKeys.length !== 2 || withPhrases.phraseKeys[0].key !== 'items' || withPhrases.phraseKeys[0].by.join() !== 'ui-lx') miss.push(`the key table is ${JSON.stringify(withPhrases.phraseKeys)}`);
  // the validator reads needs: with the context skipped, a consumer with no provider stays valid anywhere
  const noOne = validate('<ui-lx></ui-lx>', withPhrases, { fragment: false });
  if (noOne.errors.some((e) => e.id === 'context')) miss.push('the validator wants a provider of LocaleContext above ui-lx');
  // entries with no phrases are byte for byte the same with or without the field's machinery
  const bare = catWith(fx('plain', ['surface'])), bareEmpty = catWith({ ...fx('plain', ['surface']), phrases: [] });
  if (JSON.stringify(bare) !== JSON.stringify(bareEmpty)) miss.push('an item with phrases: [] changed the catalog');
  if ('phraseKeys' in bare) miss.push('a catalog with no phrases has a key table');
  if (JSON.stringify(bare.components[0]) !== JSON.stringify(withPhrases.components.find((c) => c.tag === 'ui-plain'))) miss.push('an item with no phrases changed beside one that has them');
  const mdBare = await catalogText(bare);
  if (/Phrases|Reads the page/.test(mdBare)) miss.push('a catalog with no phrases prints a Phrases or locale line');
  check(!miss.length, 'catalog: LocaleContext is skipped in needs and in the Sits under lines, phrases print per item and in a key table, and an entry with none is unchanged (9 fixtures)', miss.join('; '));
}
{
  // A phrase key means one phrase across the kit (a page's table is keyed by key alone), and the live class against the manifest (L-228).
  const A = { name: 'ui-a', phrases: [{ key: 'close', default: 'Close' }] }, B = { name: 'ui-b', phrases: [{ key: 'close', default: 'Close' }, { key: 'open', default: 'Open' }] };
  const keyCase = (what, items, want) => { const got = phraseKeyProblems(items); return (want ? got.some((x) => x.includes(want)) : !got.length) ? null : `${what}: ${got.join(' | ') || 'no problem'}`; };
  const liveCase = (what, manifest, got, want) => { const r = phraseLiveProblems(manifest, got); return (want ? r.some((x) => x.includes(want)) : !r.length) ? null : `${what}: ${r.join(' | ') || 'no problem'}`; };
  const miss = [
    keyCase('two items saying one key the same way', [A, B], null),
    keyCase('one key with two defaults', [A, { name: 'ui-c', phrases: [{ key: 'close', default: 'Dismiss' }] }], 'phrase close: ui-a says "Close", ui-c says "Dismiss"'),
    keyCase('one key with two param lists', [A, { name: 'ui-c', phrases: [{ key: 'close', default: 'Close', params: [] }, { key: 'x', default: '{n}', params: ['n'] }] }, { name: 'ui-d', phrases: [{ key: 'x', default: '{n}', params: ['n', 'm'] }] }], 'phrase x: ui-c and ui-d name different params'),
    keyCase('items with no phrases', [{ name: 'ui-e' }], null),
    liveCase('a class with the manifest\'s words', [{ key: 'close', default: 'Close' }], { close: { default: 'Close' } }, null),
    liveCase('a key the class lacks', [{ key: 'close', default: 'Close' }, { key: 'open', default: 'Open' }], { close: { default: 'Close' } }, 'the manifest lists the phrase open, which the class lacks'),
    liveCase('a key the manifest lacks', [{ key: 'close', default: 'Close' }], { close: { default: 'Close' }, open: { default: 'Open' } }, 'the class has the phrase open, which the manifest lacks'),
    liveCase('a differing default', [{ key: 'close', default: 'Close' }], { close: { default: 'Shut' } }, 'phrase close: the manifest says "Close", the class "Shut"'),
    liveCase('a differing plural param', [{ key: 'n', default: { one: 'a', other: 'b' }, params: ['count'] }], { n: { default: { one: 'a', other: 'b' }, plural: 'num' } }, 'phrase n: plural is count in the manifest, num in the class'),
    liveCase('a function default is not compared', [{ key: 'n', default: 'x' }], { n: { default: null, fn: true } }, null),
    liveCase('a key a base class has, listed on the subclass', [{ key: 'close', default: 'Close' }], { close: { default: 'Close' } }, null),
  ].filter(Boolean);
  // the real kit passes the same two rules: every item's keys together, and the live class (the browser part) is the live line
  const items = [...list.map((m) => ({ name: m.tag, phrases: m.phrases })), ...[...layerData.patterns.map((m) => ({ name: m.selector, phrases: m.phrases })), ...layerData.blocks.map((m) => ({ name: m.tag, phrases: m.phrases })), ...layerData.shells.map((m) => ({ name: m.tag, phrases: m.phrases })), ...layerData.private.flatMap((x) => (x.list ?? []).map((m) => ({ name: m.tag, phrases: m.phrases })))]];
  const real = phraseKeyProblems(items);
  check(!miss.length, `schema: a phrase key has one default in the whole kit, and the live class is held to the manifest's phrases (${11} fixtures)`, miss.join('; '));
  check(!real.length, `schema: each phrase key of the kit has one default, one param list and one plural param across every manifest (${new Set(items.flatMap((i) => (i.phrases ?? []).map((p) => p.key))).size} keys)`, real.join('; '));
}
{
  // A site page may show a JSON data script (ui-locale's phrases, L-230), never one that runs (L-251): siteHtml() inlines every page template in site.html.
  const cases = [
    ['a page with no script', '<template data-route="/a"><p>x</p></template>', false],
    ['a JSON data script', '<template data-route="/a"><ui-locale><script type="application/json" data-part="phrases">{}</script></ui-locale></template>', false],
    ['two JSON data scripts, single quotes', "<template><script type='application/json'>{}</script><script type=\"application/json\">{}</script></template>", false],
    ['a script that runs', '<template><script>alert(1)</script></template>', true],
    ['a module script', '<template><script type="module">x()</script></template>', true],
    ['a stray </script', '<template><p>&lt;</p></script></template>', true],
    ['a data- attribute named type', '<template><script data-type="application/json">x()</script></template>', true],
    ['a decoy in another attribute', `<template><script type="module" data-x='type="application/json"'>x()</script></template>`, true],
    ['the first type wins', '<template><script type="text/javascript" type="application/json">x()</script></template>', true],
    ['the first type wins, JSON first', '<template><script type="application/json" type="text/javascript">{}</script></template>', false],
    ['a charset parameter', '<template><script type="application/json; charset=utf-8">{}</script></template>', false],
    ['an upper-case name and an unquoted value', '<template><script TYPE=application/json>{}</script></template>', false],
    ['a no-break space is part of a name, not white space', '<template><script x\u00a0type="application/json" type="module">x()</script></template>', true],
    ['an upper-case value', '<template><script type="Application/JSON">{}</script></template>', false],
    ['no type among other attributes', '<template><script async data-part="x">x()</script></template>', true],
  ];
  const miss = cases.filter(([, t, bad]) => !!pageScriptProblem(t) !== bad).map(([what, , bad]) => `${what}: ${bad ? 'passed' : 'refused: ' + pageScriptProblem(cases.find((c) => c[0] === what)[1])}`);
  check(!miss.length, `site: a page template may hold a JSON data script and no other (pageScriptProblem, ${cases.length} fixtures)`, miss.join('; '));
}
{
  // A layer's avoid (L-045, kit/manifest.ts LayerAvoid): kit/choices.ts has no option for a layer, so its instead names, word for word, something that exists: an option's use, a component's, block's or shell's tag, or a pattern's selector, and never the manifest itself.
  /** What is wrong with the avoids of a layer manifest `m`, against `d` ({ components, patterns, blocks, shells }) and `choices`. */
  const layerAvoidProblems = (m, d, choices) => {
    const own = m.tag ?? m.selector, names = new Set([...choices.flatMap((ch) => ch.options.map((o) => o.use)), ...d.components.map((c) => c.tag), ...d.patterns.map((r) => r.selector), ...d.blocks.map((b) => b.tag), ...d.shells.map((b) => b.tag)]);
    return (m.avoid ?? []).flatMap((a) => (a.instead === own ? [`avoid "${a.when}": instead is ${own} itself`] : names.has(a.instead) ? [] : [`avoid "${a.when}": instead "${a.instead}" is no option's use in kit/choices.ts and no tag or pattern selector of the kit`]));
  };
  const every = [...layerData.patterns, ...layerData.blocks, ...layerData.shells, ...layerData.private.flatMap((x) => x.list ?? [])];
  const bad = every.flatMap((m) => layerAvoidProblems(m, layerData, kitChoices).map((x) => `${m.tag ?? m.selector}: ${x}`));
  check(!bad.length, `schema: each avoid of a pattern, block, shell or private manifest names as instead an option's use, a kit tag or a pattern selector, not itself (${every.reduce((n, m) => n + (m.avoid ?? []).length, 0)} avoids)`, bad.join('; '));
  const pat = { selector: 'aside.note', avoid: [{ when: 'x', instead: 'ui-card', why: 'y' }] };
  const faults = [['an instead that names nothing', { ...pat, avoid: [{ ...pat.avoid[0], instead: 'ui-nothing' }] }, 'is no option\'s use'], ['an instead that is the pattern itself', { ...pat, avoid: [{ ...pat.avoid[0], instead: 'aside.note' }] }, 'instead is aside.note itself'], ['a block whose instead is its own tag', { tag: 'block-x', avoid: [{ when: 'x', instead: 'block-x', why: 'y' }] }, 'instead is block-x itself']];
  const d = { components: [{ tag: 'ui-card' }], patterns: [{ selector: 'aside.note' }], blocks: [{ tag: 'block-x' }], shells: [] };
  const miss = [];
  if (layerAvoidProblems(pat, d, kitChoices).length) miss.push(`the fixture itself fails: ${layerAvoidProblems(pat, d, kitChoices).join(' | ')}`);
  if (layerAvoidProblems({ ...pat, avoid: [{ ...pat.avoid[0], instead: kitChoices[0].options[0].use }] }, d, kitChoices).length) miss.push('an instead that is an option\'s use failed');
  for (const [what, m, want] of faults) if (!layerAvoidProblems(m, d, kitChoices).some((x) => x.includes(want))) miss.push(`${what} was not caught`);
  check(!miss.length, `schema: the layer-avoid rule passes an option's use and a kit tag and catches an instead that names nothing and one that names itself (${faults.length + 2} fixtures)`, miss.join('; '));
}

// ---- before the script: what the kit draws while its scripts are late (scripts/preupgrade-check.mjs; docs/decisions.md D91) ----
section('before the script');
await preupgradeStatic(check, read);

// ---- conformance, the static lines (docs/loops/parity/plan.md, L2): what a component outside the frozen 18 must have beside its keymap, and the anchor floor ----
section('conformance');
/** The geometry test, the beforechange rows file and the anchor floor, read through a file source, so the disk and a fixture go through the same code. */
async function conformanceProblems(fs, ids, frozen) {
  const out = { frozen: [], geometry: [], beforechange: [], anchor: [] };
  if (frozen.length > 18) out.frozen.push(`FROZEN in kit/test/cases.js holds ${frozen.length} ids: it may only shrink from the 18 built before the gate`);
  for (const id of frozen) if (!ids.includes(id)) out.frozen.push(`FROZEN names ${id}, which is not in kit/components/registry.ts: take it out`);
  if (new Set(frozen).size !== frozen.length) out.frozen.push('FROZEN names an id twice');
  for (const id of ids.filter((x) => !frozen.includes(x))) {
    const t = await fs.read(`kit/test/${id}.test.js`);
    if (t === null) out.geometry.push(`kit/test/${id}.test.js does not exist`);
    else if (!(await stringsOf(t)).some((x) => x.includes('geometry at 10, 14 and 22px'))) out.geometry.push(`kit/test/${id}.test.js has no test named "… geometry at 10, 14 and 22px"`);
    const cls = await fs.read(`kit/components/${id}/${id}.js`);
    if (cls === null) continue;
    const code = esb ? await minified(esb, cls).catch(() => stripJsComments(cls)) : stripJsComments(cls);
    if (/static\s*agent\s*=[^;]*?\bkey\s*:/.test(code) && (await fs.read(`kit/test/beforechange/${id}.js`)) === null) out.beforechange.push(`ui-${id}'s static agent has a key and kit/test/beforechange/${id}.js does not exist: write its rows (kit/test/beforechange.test.js says the shape)`);
  }
  const walk = async (dir) => [...(await fs.files(dir)).filter((f) => f.endsWith('.css')).map((f) => `${dir}/${f}`), ...(await Promise.all((await fs.dirs(dir)).map((d) => walk(`${dir}/${d}`)))).flat()];
  for (const f of await walk('kit')) {
    const css = stripComments((await fs.read(f)) ?? '');
    for (const m of css.matchAll(/(?<![\w-])position-(anchor|area)\s*:\s*([^;{}]*)/gi)) {
      const v = m[2].trim().toLowerCase().replace(/\s*!important$/, ''), words = v.split(/\s+/).filter(Boolean);
      if (m[1].toLowerCase() === 'anchor' && ['normal', 'none'].includes(v)) out.anchor.push(`${f}: position-anchor: ${v} (its initial value moved after the floor: write the anchor's name)`);
      if (m[1].toLowerCase() === 'area') {
        if (words.some((w) => /block|inline|self|^start$|^end$|^span-start$|^span-end$/.test(w))) out.anchor.push(`${f}: position-area: ${v} has a block or inline keyword, which is after the floor: use physical ones`);
        else if (words.length !== 2 || words.includes('span-all')) out.anchor.push(`${f}: position-area: ${v} is not two keywords without span-all: one keyword, or one with span-all, overflows the viewport at the floor (docs/loops/core-popup/result.md)`);
      }
    }
  }
  return out;
}
const stripJsComments = (js) => js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
{
  const ids = list.map((m) => m.id);
  const got = await conformanceProblems(diskFs, ids, FROZEN);
  check(!got.frozen.length, 'conformance: FROZEN in kit/test/cases.js only shrinks: at most the 18 built before the gate, each in the registry', got.frozen.join('; '));
  check(!got.geometry.length, 'conformance: each component outside the frozen 18 has kit/test/<id>.test.js with a test named "geometry at 10, 14 and 22px"', got.geometry.join('; '));
  check(!got.beforechange.length, 'conformance: each class outside the frozen 18 whose static agent has a key has kit/test/beforechange/<id>.js', got.beforechange.join('; '));
  check(!got.anchor.length, 'conformance: anchor syntax inside the floor: no position-anchor: normal or none, and position-area as two physical keywords without span-all, in every stylesheet under kit/', got.anchor.join('; '));
  // proved on a fixture repo: it passes as written, and each fault prints its problem; a commented-out form counts for nothing, a spaced and an upper-case one count
  const good = () => ({
    'kit/test/b.test.js': "import { test } from './harness.js';\nawait test('ui-b: geometry at 10, 14 and 22px', async () => {});\n",
    'kit/components/b/b.js': "export class B extends UIElement {\n  static agent = { component: 'b', key: 'value', actions: ['setValue'] };\n}\n",
    'kit/test/beforechange/b.js': 'export default [];\n',
    'kit/components/b/b.css': '@layer kit { ui-b > [data-part="list"] { position-area: bottom span-right; } /* position-area: block-end; */ }',
    'kit/components/a/a.css': '@layer kit { ui-a { color: red; } }',
  });
  const faults = [];
  const clean = await conformanceProblems(memoryFs(good()), ['a', 'b'], ['a']);
  if (Object.values(clean).flat().length) faults.push(`the fixture itself fails: ${Object.values(clean).flat().join(' | ')}`);
  const commented = await conformanceProblems(memoryFs({ ...good(), 'kit/components/b/b.js': "export class B {\n  // static agent = { key: 'value' };\n  /* static agent = { key: 'v' } */\n}\n", 'kit/test/beforechange/b.js': null }), ['a', 'b'], ['a']);
  if (commented.beforechange.length) faults.push(`a key only in a comment counts: ${commented.beforechange.join(' | ')}`);
  const cases = [
    ['frozen', 'more than 18 frozen', {}, ['a', 'b'], [...Array.from({ length: 18 }, (_, i) => `x${i}`), 'a'], 'may only shrink'],
    ['frozen', 'a frozen id not in the registry', {}, ['a', 'b'], ['a', 'gone'], 'FROZEN names gone'],
    ['geometry', 'no test file', { 'kit/test/b.test.js': null }, ['a', 'b'], ['a'], 'kit/test/b.test.js does not exist'],
    ['geometry', 'a test without the name', { 'kit/test/b.test.js': "await test('ui-b: geometry', async () => {});" }, ['a', 'b'], ['a'], 'has no test named'],
    ['geometry', 'the name only in a comment', { 'kit/test/b.test.js': "// await test('ui-b: geometry at 10, 14 and 22px', async () => {});\nawait test('ui-b', () => {});" }, ['a', 'b'], ['a'], 'has no test named'],
    ['geometry', 'the name in upper case', { 'kit/test/b.test.js': "await test('ui-b: GEOMETRY AT 10, 14 AND 22PX', () => {});" }, ['a', 'b'], ['a'], 'has no test named'],
    ['beforechange', 'a keyed class with no rows file', { 'kit/test/beforechange/b.js': null }, ['a', 'b'], ['a'], 'kit/test/beforechange/b.js does not exist'],
    ['beforechange', 'a keyed class, spaced over lines, with no rows file', { 'kit/test/beforechange/b.js': null, 'kit/components/b/b.js': "export class B {\n  static   agent =\n  {\n    component: 'b',\n    key :'value',\n  };\n}\n" }, ['a', 'b'], ['a'], 'kit/test/beforechange/b.js does not exist'],
    ['beforechange', 'a frozen descriptor (Object.freeze) with no rows file', { 'kit/test/beforechange/b.js': null, 'kit/components/b/b.js': "export class B {\n  static agent = Object.freeze({ component: 'b', state: Object.freeze(['min']), key: 'value' });\n}\n" }, ['a', 'b'], ['a'], 'kit/test/beforechange/b.js does not exist'],
    ['anchor', 'position-anchor: normal', { 'kit/components/a/a.css': '@layer kit { ui-a { position-anchor: normal; } }' }, ['a', 'b'], ['a'], 'position-anchor: normal'],
    ['anchor', 'a logical position-area, upper case and spaced', { 'kit/components/a/a.css': '@layer kit { ui-a { POSITION-AREA :  Block-End  span-inline-end } }' }, ['a', 'b'], ['a'], 'has a block or inline keyword'],
    ['anchor', 'one position-area keyword', { 'kit/patterns/x/x.css': '@layer kit { .x { position-area: bottom; } }' }, ['a', 'b'], ['a'], 'is not two keywords'],
    ['anchor', 'span-all', { 'kit/components/a/a.css': '@layer kit { ui-a { position-area: bottom span-all; } }' }, ['a', 'b'], ['a'], 'is not two keywords'],
  ];
  for (const [key, what, change, ids2, frozen2, want] of cases) {
    const map = { ...good(), ...change };
    for (const k of Object.keys(map)) if (map[k] === null) delete map[k];
    const g = await conformanceProblems(memoryFs(map), ids2, frozen2);
    if (!g[key].some((x) => x.includes(want))) faults.push(`${what}: expected "${want}" under ${key}, got ${Object.values(g).flat().join(' | ') || 'nothing'}`);
  }
  check(!faults.length, 'conformance: the static lines catch each fault in their fixtures', faults.join('; '));
}
// ---- generated files: built and held deterministic in the build section; here what they hold ----
section('generated');
{
  // The catalog (scripts/lib.mjs catalog()): neither file holds what it leaves out. Tested by the manifests' own values, so a word in prose cannot pass for one.
  const json = await catalogJson(kitCatalog), md = await catalogText(kitCatalog);
  const leaks = [];
  // The layers (L-045): their notes, behaviour, file and class, against the catalog's prose: every example's markup is cut first. Not their property names: a child's or region's `what` names one a page may set (dialog.dialog's --pattern-dialog-gap); the `properties` key itself stays banned below.
  const layerManifests = [...layerData.patterns, ...layerData.blocks, ...layerData.shells, ...layerData.private.flatMap((x) => x.list ?? [])];
  /** Every string of a parsed catalog but an example's markup, one a line, unescaped, so a sentence with quotes is found as written. */
  const prose = (cat) => { const out = []; const walk = (o) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!(k === 'markup' && typeof v === 'string')) walk(v); }; walk(cat); return out.join('\n'); };
  // A file name counts as leaked only where it stands as a name, not as the tail of a longer path: block-dialog's "dialog.js" is not
  // kit/core/dialog.js, which the dialog pattern's script field names (L-085).
  // A class name counts only as a whole name: ui-text's UIText is not the base UITextElement, which a component's `base` names (L-088).
  const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const holds = (text, v, file, cls) => v === file ? new RegExp(`(^|[^/\\w.-])${esc(v)}`).test(text) : v === cls ? new RegExp(`(^|[^\\w$])${esc(v)}(?![\\w$])`).test(text) : text.includes(v);
  check(!holds('"kit/core/dialog.js"', 'dialog.js', 'dialog.js') && holds('"dialog.js"', 'dialog.js', 'dialog.js') && holds('a dialog.js b', 'dialog.js', 'dialog.js')
    && !holds('"base": "UITextElement"', 'UIText', 'text.js', 'UIText') && holds('"UIText"', 'UIText', 'text.js', 'UIText') && holds('a UIText b', 'UIText', 'text.js', 'UIText'),
  'the catalog leak lines take a file name only as a name, not as the tail of a longer path, and a class name only as a whole name, not as the head of a longer one (6 fixtures)', 'holds() misreads a path or a longer class name, or misses a bare name');
  const layerLeaks = (jsonText, mdText) => {
    const out = [], texts = [['kit/catalog.json', prose(JSON.parse(jsonText))], ['kit/catalog.md', mdText.replace(/```html\n[\s\S]*?\n```/g, '')]];
    for (const m of layerManifests) for (const v of [...(m.notes ?? []), ...(m.behaviour ?? []), m.file, m.class].filter(Boolean)) for (const [name, text] of texts) if (holds(text, v, m.file, m.class)) out.push(`${name} holds ${m.tag ?? m.selector}'s "${v.slice(0, 40)}"`);
    return out;
  };
  // a keymap's rows too (L-049): the catalog takes a11y from an allow-list, and a block's or component's a11y passed whole would carry them
  const banned = (o, path = '', out = []) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (['behaviour', 'notes', 'tokens', 'colors', 'properties', 'file', 'class', 'view', 'note', 'keymap'].includes(k) && !(k === 'note' && (/^(components|blocks|shells)\.\d+\.props\.\d+\.$/.test(path) || /(^|\.)(phrases|phraseKeys)\.\d+\.$/.test(path)))) out.push(`kit/catalog.json has ${path}${k}`); banned(v, `${path}${k}.`, out); } return out; };
  leaks.push(...banned(JSON.parse(json)));
  {
    const real = JSON.parse(json), miss = [];
    const keyed = list.find((m) => m.a11y?.keymap?.length), block = layerData.blocks.find((m) => m.a11y?.keymap?.length);
    const ci = real.components.findIndex((c) => c.tag === keyed?.tag), bi = (real.blocks ?? []).findIndex((c) => c.tag === block?.tag);
    if (ci < 0 || bi < 0) miss.push('no component or block with a keymap to make a fixture of');
    else {
      const comp = structuredClone(real); comp.components[ci].a11y = keyed.a11y;
      const blk = structuredClone(real); blk.blocks[bi].a11y = block.a11y;
      if (!banned(comp).includes(`kit/catalog.json has components.${ci}.a11y.keymap`)) miss.push(`${keyed.tag}'s whole a11y was not caught`);
      if (!banned(blk).includes(`kit/catalog.json has blocks.${bi}.a11y.keymap`)) miss.push(`${block.tag}'s whole a11y was not caught`);
    }
    // L-250: a phrase's note is the one other note the catalog keeps (the Phrases table prints it); a note anywhere else is still a leak
    const phraseNote = { components: [{ phrases: [{ key: 'k', default: 'x', note: 'n' }], private: [{ phrases: [{ key: 'j', default: 'y', note: 'n' }] }] }], phraseKeys: [{ key: 'k', default: 'x', note: 'n', by: ['ui-x'] }] };
    if (banned(phraseNote).length) miss.push(`a phrase's note was refused: ${banned(phraseNote).join(', ')}`);
    if (!banned({ components: [{ summary: 'x', note: 'n' }] }).length) miss.push('a note beside a component was not caught');
    if (!banned({ blocks: [{ tag: 'block-x', view: 'x.view.js' }] }).length) miss.push('a block\'s view in the catalog was not caught');
    check(!miss.length && !banned(real).some((l) => l.endsWith('.keymap')), 'kit/catalog.json holds no keymap rows, and a component\'s and a block\'s whole a11y put in it are caught, and a phrase\'s note passes while a note beside a component is caught (4 fixtures)', `${[...banned(real).filter((l) => l.endsWith('.keymap')), ...miss].join('; ')}: catalogFrom and layerCatalog in scripts/lib.mjs pick a11y from an allow-list`);
  }
  // a component entry holds only these keys, so a manifest field cannot leak under a name of its own (`tokenList: m.tokens`, L-017)
  const ENTRY = ['tag', 'kinds', 'base', 'status', 'summary', 'use', 'avoid', 'load', 'props', 'children', 'within', 'effects', 'events', 'states', 'a11y', 'rules', 'examples', 'needs', 'joinable', 'readsLocale', 'phrases', 'reads'];
  // and a pattern, block or shell entry (L-045, D54) only these: the check's own lists, not the generator's
  const PATTERN_ENTRY = ['id', 'selector', 'element', 'status', 'summary', 'use', 'avoid', 'load', 'exports', 'children', 'a11y', 'rules', 'examples', 'phrases', 'reads'];
  const LAYER_ENTRY = ['tag', 'level', 'status', 'summary', 'use', 'avoid', 'load', 'uses', 'private', 'props', 'children', 'regions', 'events', 'states', 'a11y', 'rules', 'examples', 'readsLocale', 'phrases', 'reads'];
  const PRIVATE_ENTRY = ['tag', 'status', 'summary', 'use', 'load', 'children', 'readsLocale', 'phrases'];
  const strayKeys = (cat) => [
    ...cat.components.flatMap((c) => Object.keys(c).filter((k) => !ENTRY.includes(k)).map((k) => `${c.tag}.${k}`)),
    ...(cat.patterns ?? []).flatMap((c) => Object.keys(c).filter((k) => !PATTERN_ENTRY.includes(k)).map((k) => `${c.selector}.${k}`)),
    ...[...(cat.blocks ?? []), ...(cat.shells ?? [])].flatMap((c) => [...Object.keys(c).filter((k) => !LAYER_ENTRY.includes(k)).map((k) => `${c.tag}.${k}`), ...(c.private ?? []).flatMap((x) => Object.keys(x).filter((k) => !PRIVATE_ENTRY.includes(k)).map((k) => `${x.tag}.${k}`))]),
  ];
  for (const k of strayKeys(JSON.parse(json))) leaks.push(`kit/catalog.json has components ${k}, a key outside the entry's allow-list`);
  const strayFixture = JSON.parse(json); strayFixture.components[0].tokenList = list.find((m) => m.tag === strayFixture.components[0].tag)?.tokens ?? ['--slot'];
  check(!strayKeys(JSON.parse(json)).length && strayKeys(strayFixture).join() === `${strayFixture.components[0].tag}.tokenList`, `kit/catalog.json: each component entry holds only the ${ENTRY.length} keys catalogFrom emits, and a fixture with the \`tokens\` field under another key (tokenList) is caught`, `${strayKeys(JSON.parse(json)).join(', ') || 'the fixture with tokenList was not caught'}: catalogFrom in scripts/lib.mjs emits from an allow-list; add a new key to ENTRY here only if it is generated`);
  {
    // the layers' allow-lists, each proved: a pattern, a block, a shell and a private entry each given the manifest's `tokens` under another key, and a pattern's `notes` under its own name, must be caught
    const real = JSON.parse(json), miss = [];
    const fixture = (edit) => { const c = structuredClone(real); edit(c); return c; };
    const cases = [
      ['a pattern entry with tokenList', fixture((c) => { c.patterns[0].tokenList = layerData.patterns[0].tokens; }), `${real.patterns[0].selector}.tokenList`],
      ['a block entry with tokenList', fixture((c) => { c.blocks[0].tokenList = layerData.blocks[0].tokens; }), `${real.blocks[0].tag}.tokenList`],
      ['a shell entry with tokenList', fixture((c) => { c.shells[0].tokenList = layerData.shells[0].tokens; }), `${real.shells[0].tag}.tokenList`],
      ['a private entry with tokenList', fixture((c) => { c.shells[0].private[0].tokenList = ['--slot']; }), `${real.shells[0].private[0]?.tag}.tokenList`],
    ];
    for (const [what, c, want] of cases) if (strayKeys(c).join() !== want) miss.push(`${what}: got ${strayKeys(c).join() || 'nothing'}`);
    const noted = layerData.patterns.find((m) => m.notes.length);
    if (!layerLeaks(JSON.stringify(fixture((c) => { c.patterns.find((x) => x.id === noted.id).summary += ` ${noted.notes[0]}`; })), md).length) miss.push(`a pattern's note (${noted.id}) put in the catalog's json was not caught`);
    if (!layerLeaks(json, `${md}\nSee ${layerData.blocks[0].class}.\n`).length) miss.push('a block\'s class put in the catalog\'s md was not caught');
    if (layerLeaks(json, `${md}\n\`\`\`html\n<x title="${layerData.shells[0].notes[0]}"></x>\n\`\`\`\n`).length) miss.push('a note inside an example\'s markup counted as a leak');
    check(!miss.length && !strayKeys(real).length, `kit/catalog.json: each pattern, block and shell entry, and each private one under its owner, holds only its allow-list's keys (${PATTERN_ENTRY.length}, ${LAYER_ENTRY.length} and ${PRIVATE_ENTRY.length}), and a leaked field is caught in each (${cases.length + 3} fixtures)`, `${[...strayKeys(real), ...miss].join('; ')}: layerCatalog in scripts/lib.mjs emits from an allow-list`);
  }
  {
    // The layers' entries derived a second time from the registries as check read them (never the index): every pattern by its selector, block and shell by its tag, in registry order, each private component under its owner, with its manifest's status, summary, use and avoid
    const ruleList = (m) => (m.rules ?? []).map((r) => ({ id: r.id, text: r.text }));
    const want = (d) => ({
      patterns: d.patterns.map((m) => ({ name: m.selector, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: ruleList(m), private: [] })),
      blocks: d.blocks.map((m) => ({ name: m.tag, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: ruleList(m), private: (d.private.find((x) => x.layer === 'blocks' && x.owner === m.id)?.list ?? []).map((x) => x.tag) })),
      shells: d.shells.map((m) => ({ name: m.tag, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: ruleList(m), private: (d.private.find((x) => x.layer === 'shells' && x.owner === m.id)?.list ?? []).map((x) => x.tag) })),
    });
    const got = (cat) => Object.fromEntries(['patterns', 'blocks', 'shells'].map((k) => [k, (cat[k] ?? []).map((m) => ({ name: m.selector ?? m.tag, status: m.status, summary: m.summary, use: m.use, avoid: m.avoid ?? null, rules: m.rules ?? null, private: (m.private ?? []).map((x) => x.tag) }))]));
    const layerEntryProblems = (cat, w) => {
      const g = got(cat), out = [];
      if (cat.schema !== 2) out.push(`schema is ${cat.schema}, not 2 (D54)`);
      for (const k of ['patterns', 'blocks', 'shells']) {
        const names = (l) => l.map((x) => x.name);
        for (const n of names(w[k])) if (!names(g[k]).includes(n)) out.push(`${k} lacks ${n}`);
        for (const n of names(g[k])) if (!names(w[k]).includes(n)) out.push(`${k} lists ${n}, which no registry names`);
        if (!out.length && names(g[k]).join() !== names(w[k]).join()) out.push(`${k} is out of registry order`);
        for (const e of g[k]) { const x = w[k].find((y) => y.name === e.name); if (x) for (const f of ['status', 'summary', 'use', 'avoid', 'rules', 'private']) if (!isDeepStrictEqual(e[f], x[f])) out.push(`${e.name}'s ${f} is not its manifest's`); }
      }
      return out;
    };
    const real = JSON.parse(json), w = want(layerData), found = layerEntryProblems(real, w);
    check(!found.length, `kit/catalog.json (schema 2): every pattern, block and shell is an entry, in registry order, with its manifest's status, summary, use, avoid and rules, and its private components under it (${real.patterns.length} patterns, ${real.blocks.length} blocks, ${real.shells.length} shells; derived again from the registries)`, `${found.slice(0, 6).join('; ')}: layerCatalog in scripts/lib.mjs makes them; run \`npm run build\``);
    const fx = (edit) => { const c = structuredClone(real); edit(c); return c; }, miss = [];
    const cases = [
      ['a pattern dropped', fx((c) => { c.patterns.pop(); }), 'patterns lacks'],
      ['a block dropped', fx((c) => { c.blocks.shift(); }), 'blocks lacks'],
      ['the shell dropped', fx((c) => { c.shells = []; }), 'shells lacks'],
      ['a private component dropped from its owner', fx((c) => { c.shells[0].private = []; }), "'s private is not its manifest's"],
      ['a pattern\'s status changed', fx((c) => { c.patterns[0].status = 'stable'; }), "'s status is not its manifest's"],
      ['a block\'s use dropped', fx((c) => { delete c.blocks[0].use; }), "'s use is not its manifest's"],
      ['a pattern\'s rules dropped', fx((c) => { c.patterns.find((x) => x.rules?.length).rules = []; }), "'s rules is not its manifest's"],
      ['schema 1', fx((c) => { c.schema = 1; }), 'schema is 1'],
    ];
    for (const [what, c, wantText] of cases) if (!layerEntryProblems(c, w).some((x) => x.includes(wantText))) miss.push(`${what} was not caught`);
    if (!layerEntryProblems(real, { ...w, patterns: [...w.patterns, { ...w.patterns[0], name: 'aside.extra' }] }).some((x) => x.includes('patterns lacks aside.extra'))) miss.push('a pattern added to the registries alone was not caught');
    check(!miss.length, `kit/catalog.json layers: a dropped pattern, block, shell or private component, a changed status, a dropped use, dropped rules, schema 1 and a pattern the registries add alone each fail (${cases.length + 1} fixtures)`, miss.join('; '));
    // kit/catalog.md: a section each, ## Patterns, ## Blocks, ## Shells after ## Components, each item a ### heading by its name, in registry order, its status on the line under it
    const mdProblems = (text) => {
      const out = [], at = (h) => text.indexOf(`\n## ${h}\n`);
      const order = ['Components', 'Patterns', 'Blocks', 'Shells'].map(at);
      if (order.some((i) => i < 0) || order.some((i, j) => j && i < order[j - 1])) return [`kit/catalog.md lacks ## Patterns, ## Blocks or ## Shells after ## Components (${order.join(', ')})`];
      [['patterns', 1], ['blocks', 2], ['shells', 3]].forEach(([k, j]) => {
        const part = text.slice(order[j], order[j + 1] ?? text.length), heads = [...part.matchAll(/^### (.+)\n\n(.*)$/gm)];
        const names = heads.map((h) => h[1]);
        if (names.join() !== w[k].map((x) => x.name).join()) out.push(`its ${k} section heads ${names.join(', ')}, expected ${w[k].map((x) => x.name).join(', ')}`);
        for (const h of heads) { const x = w[k].find((y) => y.name === h[1]); if (x && !h[2].includes(`; ${x.status}. `)) out.push(`${h[1]}'s line does not say ${x.status}`); }
      });
      return out;
    };
    const mdFound = mdProblems(md), mdMiss = [];
    if (!mdProblems(md.replace(`\n### ${w.shells[0].name}\n`, '\n### shell-other\n')).length) mdMiss.push('a shell heading renamed was not caught');
    if (!mdProblems(md.replace(`\n### ${w.patterns[0].name}\n\n${w.patterns[0].name.split('.')[0]}; ${w.patterns[0].status}. `, `\n### ${w.patterns[0].name}\n\n${w.patterns[0].name.split('.')[0]}. `)).length) mdMiss.push('a pattern\'s status dropped from its line was not caught');
    if (!mdProblems(md.replace('\n## Blocks\n', '\n## Block\n')).length) mdMiss.push('a section renamed was not caught');
    check(!mdFound.length && !mdMiss.length, `kit/catalog.md: ## Patterns, ## Blocks and ## Shells follow ## Components, each item a ### heading in registry order with its status (3 fixtures)`, [...mdFound, ...mdMiss].join('; '));
  }
  {
    // The geometry, motion and materials guidance (L-052, L-067), derived a second time from the token manifests as check read them (`groups`), never from the catalog: kit/catalog.json's `geometry` and `motion`
    // (each group's id, title and guidance, each entry from its allow-list, the manifest's `tokens` as `names`), and kit/catalog.md's ## Geometry and ## Motion, one line an entry.
    const GROUP_KEYS = ['id', 'title', 'guidance'], ENTRY_KEYS = ['names', 'layer', 'kind', 'what', 'use', 'avoid', 'scales'], AVOID_KEYS = ['when', 'instead', 'why'];
    const SAID = { F: 'scales with F', viewport: 'scales with the viewport', fixed: 'fixed', none: 'not a length' };
    const TITLE = { geometry: 'Geometry', motion: 'Motion', materials: 'Materials' }; // materials (L-067): the colour system's group with what, use and scales, by its id
    const wantGuides = (gs) => Object.fromEntries(['geometry', 'motion', 'materials'].map((sys) => [sys, gs.filter((g) => (sys === 'materials' ? g.id === 'materials' : g.system === sys) && (g.guidance ?? []).length).map((g) => ({ id: g.id, title: g.title, entries: g.guidance }))]));
    const tick = (s) => `\`${s}\``;
    const lineOf = (e) => `- ${e.tokens.map(tick).join(', ')} (${e.layer}, ${SAID[e.scales]}): ${e.what} ${e.use}${(e.avoid ?? []).map((a) => ` Not for ${a.when}: ${tick(a.instead)}${a.why ? `; ${a.why}` : ''}.`).join('')}`;
    const avoidOf = (list) => JSON.stringify((list ?? []).map((a) => [a.when, a.instead, a.why ?? null]));
    const guideProblems = (cat, mdText, w) => {
      const out = [];
      for (const sys of ['geometry', 'motion', 'materials']) {
        const got = cat[sys];
        if (!Array.isArray(got)) { out.push(`kit/catalog.json has no ${sys} section`); continue; }
        if (got.map((g) => g.id).join() !== w[sys].map((g) => g.id).join()) out.push(`kit/catalog.json ${sys} lists ${got.map((g) => g.id).join(', ')}, expected ${w[sys].map((g) => g.id).join(', ')}`);
        for (const g of got) {
          for (const k of Object.keys(g)) if (!GROUP_KEYS.includes(k)) out.push(`kit/catalog.json ${sys}.${g.id}.${k}: a key outside the group's allow-list`);
          (g.guidance ?? []).forEach((e, i) => {
            for (const k of Object.keys(e)) if (!ENTRY_KEYS.includes(k)) out.push(`kit/catalog.json ${sys}.${g.id}.guidance.${i}.${k}: a key outside the entry's allow-list`);
            for (const a of e.avoid ?? []) for (const k of Object.keys(a)) if (!AVOID_KEYS.includes(k)) out.push(`kit/catalog.json ${sys}.${g.id}.guidance.${i}.avoid.${k}: a key outside the avoid's allow-list`);
          });
          const x = w[sys].find((y) => y.id === g.id);
          if (!x) continue;
          if (g.title !== x.title) out.push(`kit/catalog.json ${sys}.${g.id}: title ${g.title}, expected ${x.title}`);
          if ((g.guidance ?? []).length !== x.entries.length) out.push(`kit/catalog.json ${sys}.${g.id}: ${(g.guidance ?? []).length} entries, expected ${x.entries.length}`);
          for (const e of x.entries) {
            const h = (g.guidance ?? []).find((y) => (y.names ?? []).join() === e.tokens.join());
            if (!h) { out.push(`kit/catalog.json ${sys}.${g.id} lacks the entry ${e.tokens.join(', ')}`); continue; }
            for (const f of ['layer', 'kind', 'what', 'use', 'scales']) if (h[f] !== e[f]) out.push(`kit/catalog.json ${sys}.${g.id} ${e.tokens.join(', ')}: ${f} is not its manifest's`);
            if (avoidOf(h.avoid) !== avoidOf(e.avoid)) out.push(`kit/catalog.json ${sys}.${g.id} ${e.tokens.join(', ')}: avoid is not its manifest's`);
          }
        }
        const start = mdText.indexOf(`\n## ${TITLE[sys]}\n`);
        if (start < 0) { out.push(`kit/catalog.md has no ## ${TITLE[sys]} section`); continue; }
        const end = mdText.indexOf('\n## ', start + 1), part = mdText.slice(start, end < 0 ? mdText.length : end) + '\n';
        for (const x of w[sys]) {
          if (!part.includes(`\n${x.title} (\`${x.id}\`):\n`)) out.push(`kit/catalog.md's ## ${TITLE[sys]} has no line for the group ${x.id}`);
          for (const e of x.entries) if (!part.includes(`\n${lineOf(e)}\n`)) out.push(`kit/catalog.md's ## ${TITLE[sys]} lacks the line of ${e.tokens.join(', ')}`);
        }
        const lines = part.split('\n').filter((l) => l.startsWith('- ')).length, n = w[sys].reduce((s, x) => s + x.entries.length, 0);
        if (lines !== n) out.push(`kit/catalog.md's ## ${TITLE[sys]} has ${lines} entry lines, expected ${n}`);
      }
      return out;
    };
    const real = JSON.parse(json), w = wantGuides(groups), found = guideProblems(real, md, w);
    const count = (sys) => w[sys].reduce((s, x) => s + x.entries.length, 0);
    check(!found.length, `kit/catalog.json and kit/catalog.md: the geometry, motion and materials guidance, every entry of every group (${count('geometry')} geometry, ${count('motion')} motion, ${count('materials')} materials), each from its allow-list, equal a second derivation from the token manifests`, `${found.slice(0, 6).join('; ')}: guideCatalog and catalogText in scripts/lib.mjs make them; run \`npm run build\``);
    const fx = (edit) => { const c = structuredClone(real); edit(c); return c; }, miss = [];
    const firstLine = lineOf(w.geometry[0].entries[0]);
    const cases = [
      ['a decision leaked into an entry', fx((c) => { c.geometry[0].guidance[0].decision = 'D35'; }), md, 'a key outside the entry\'s allow-list'],
      ['the manifest\'s tokens key leaked into an entry', fx((c) => { c.motion[0].guidance[0].tokens = c.motion[0].guidance[0].names; }), md, 'a key outside the entry\'s allow-list'],
      ['an entry dropped from the json', fx((c) => { c.geometry.at(-1).guidance.pop(); }), md, `lacks the entry`],
      ['a use changed in the json', fx((c) => { c.motion[0].guidance[0].use = 'Anywhere.'; }), md, 'use is not its manifest\'s'],
      ['the motion section gone from the json', fx((c) => { delete c.motion; }), md, 'kit/catalog.json has no motion section'],
      ['an entry\'s line dropped from the md', real, md.replace(`\n${firstLine}\n`, '\n'), `lacks the line of ${w.geometry[0].entries[0].tokens.join(', ')}`],
      ['the ## Motion section renamed', real, md.replace('\n## Motion\n', '\n## Movement\n'), 'kit/catalog.md has no ## Motion section'],
      ['the materials section gone from the json (L-067)', fx((c) => { delete c.materials; }), md, 'kit/catalog.json has no materials section'],
      ['a materials entry\'s line dropped from the md (L-067)', real, md.replace(`\n${lineOf(w.materials[0].entries[0])}\n`, '\n'), `lacks the line of ${w.materials[0].entries[0].tokens.join(', ')}`],
    ];
    for (const [what, c, text, wantText] of cases) if (!guideProblems(c, text, w).some((x) => x.includes(wantText))) miss.push(`${what} was not caught`);
    // and the derivation alone moved, the catalog untouched: an entry the manifests gain must be missed by the catalog
    const more = structuredClone(groups); more.find((g) => g.id === 'grid').guidance.push({ tokens: ['--grid-extra'], layer: 'semantic', kind: 'length', scales: 'F', what: 'x', use: 'y' });
    if (!guideProblems(real, md, wantGuides(more)).some((x) => x.includes('lacks the entry --grid-extra'))) miss.push('an entry the manifests gain alone was not caught');
    check(!miss.length, `kit/catalog.json and kit/catalog.md guidance: a leaked decision, a leaked tokens key, a dropped entry, a changed use, a missing section (motion, materials), a dropped md line (geometry, materials), a renamed md section and an entry the manifests gain alone each fail (${cases.length + 1} fixtures)`, miss.join('; '));
  }
  for (const m of list) {
    // not a prop's note: a valueNote may say the same; not the hand-written `tokens` field's names, which the generated `reads` and `readBy` print (L-013), while the `tokens` key itself stays banned above
    const values = [...(m.behaviour ?? []), ...m.properties.map((x) => x.name), m.file, m.class];
    for (const v of values) for (const [name, text] of [['kit/catalog.md', md], ['kit/catalog.json', json]]) if (holds(text, v, m.file, m.class)) leaks.push(`${name} holds ${m.id}'s "${v.slice(0, 40)}"`);
  }
  leaks.push(...layerLeaks(json, md));
  check(!leaks.length, 'kit/catalog.md and kit/catalog.json hold no behaviour, notes, `tokens` field, properties, file, class or view of any manifest of any layer, and a note only on a prop (built in memory)', `${leaks.slice(0, 8).join('; ')}: catalogFrom in scripts/lib.mjs emits from an allow-list; keep these out of it`);
}
{
  // The index (L-018, scripts/lib.mjs indexFrom): every registry entry once, in cascade and registry order. Derived here a second time from the registries as check read them, never from the index.
  /** The entries the registries name, as `{ key, layer, owner, id, name, m }`: token groups, components, patterns, then each block and shell after its private components (owner the owner's tag; name a tag, a pattern's selector or a group's title; m the registry's own manifest). */
  const registryList = (data) => {
    const out = [...data.tokens.map((g) => ({ key: `tokens-${g.id}`, layer: 'tokens', owner: null, id: g.id, name: g.title, m: g })), ...data.components.map((c) => ({ key: c.tag, layer: 'components', owner: null, id: c.id, name: c.tag, m: c })), ...data.patterns.map((r) => ({ key: `pattern-${r.id}`, layer: 'patterns', owner: null, id: r.id, name: r.selector, m: r }))];
    for (const [layer, own] of [['blocks', data.blocks], ['shells', data.shells]]) for (const b of own) {
      for (const c of data.private.find((x) => x.layer === layer && x.owner === b.id)?.list ?? []) out.push({ key: c.tag, layer: 'private', owner: b.tag, id: c.id, name: c.tag, m: c });
      out.push({ key: b.tag, layer, owner: null, id: b.id, name: b.tag, m: b });
    }
    return out;
  };
  /** What is wrong with an index against the registries' list, as `{ rule, text }`: missing, extra, duplicate, order, layer (and owner), pattern-key, and (L-022) an item's manifest, id or name not the registry's own: the catalog and the site are built from `m`. */
  const indexProblems = (idx, want) => {
    const out = [], got = idx.items.map((it) => it.key), exp = want.map((w) => w.key), n = (list, k) => list.filter((x) => x === k).length;
    for (const k of new Set(exp)) if (n(got, k) < n(exp, k)) out.push({ rule: 'missing', text: `the index lacks ${k}` });
    for (const k of new Set(got)) if (n(got, k) > n(exp, k)) out.push({ rule: 'extra', text: `the index lists ${k}, which no registry names${n(exp, k) ? ' that often' : ''}` });
    for (const k of new Set(got)) if (n(got, k) > 1) out.push({ rule: 'duplicate', text: `the index lists the key ${k} ${n(got, k)} times: a block, shell or private tag clashes with another entry's` });
    if (!out.length && got.join() !== exp.join()) out.push({ rule: 'order', text: `the index is out of registry order from ${got.find((k, i) => k !== exp[i])}` });
    for (const it of idx.items) {
      const w = want.find((x) => x.key === it.key);
      if (w && (it.layer !== w.layer || (it.owner ?? null) !== w.owner)) out.push({ rule: 'layer', text: `${it.key} is listed as ${it.layer}${it.owner ? ` of ${it.owner}` : ''}, where its registry makes it ${w.layer}${w.owner ? ` of ${w.owner}` : ''}` });
      if (it.layer === 'patterns' && it.key !== `pattern-${it.id}`) out.push({ rule: 'pattern-key', text: `the pattern ${it.id} is keyed ${it.key}, not pattern-${it.id}` });
      if (w && it.m !== w.m && !isDeepStrictEqual(it.m, w.m)) out.push({ rule: 'manifest', text: `${it.key} carries a manifest that is not its registry's own` });
      if (w && it.id !== w.id) out.push({ rule: 'id', text: `${it.key} has the id ${it.id}, where its registry's is ${w.id}` });
      if (w && it.name !== w.name) out.push({ rule: 'name', text: `${it.key} is named ${it.name}, where its registry makes it ${w.name}` });
    }
    return out;
  };
  const indexData = { ...layerData, tokens: groups };
  const want = registryList(indexData), real = await index(), found = indexProblems(real, want);
  check(!found.length, `the index lists every registry entry once, in registry order, each with its registry's own manifest, id and name (${real.items.length} entries: ${['tokens', 'components', 'patterns', 'blocks', 'shells', 'private'].map((l) => `${real.items.filter((it) => it.layer === l).length} ${l}`).join(', ')})`, `${found.slice(0, 6).map((p) => p.text).join('; ')}: indexFrom in scripts/lib.mjs builds it from the registries`);
  // the fixtures: each mutates the index alone with the derivation untouched, or the derivation alone with the index untouched
  const miss = [], expect = (name, idx, list, rule) => { if (!indexProblems(idx, list).some((p) => p.rule === rule)) miss.push(`${name} was not caught by the ${rule} rule`); };
  const lastPattern = real.items.findLastIndex((it) => it.layer === 'patterns');
  expect('an entry dropped from the index', { items: real.items.filter((_, i) => i !== lastPattern) }, want, 'missing');
  expect('an entry dropped from the registries, the index untouched', real, want.filter((w) => w.key !== want.findLast((x) => x.layer === 'blocks')?.key), 'extra');
  expect('a private component listed as public', { items: real.items.map((it) => (it.layer === 'private' ? { ...it, layer: 'components', owner: null } : it)) }, want, 'layer');
  const clash = { ...indexData, blocks: [...indexData.blocks, { ...indexData.blocks[0], id: 'clash', tag: indexData.components[0].tag }] };
  expect('a block whose tag clashes with a component\'s', indexFrom(clash), want, 'duplicate');
  expect('a clashing block in the registries, the index untouched', real, registryList(clash), 'missing');
  expect('a pattern keyed by a tag', { items: real.items.map((it) => (it.layer === 'patterns' && it.key === 'pattern-dialog' ? { ...it, key: it.m.element } : it)) }, want, 'pattern-key');
  const [a, b] = [real.items.findIndex((it) => it.layer === 'components'), real.items.findIndex((it) => it.layer === 'components') + 1];
  expect('two components swapped', { items: real.items.map((it, i) => (i === a ? real.items[b] : i === b ? real.items[a] : it)) }, want, 'order');
  // L-022: the index mutated alone, on a component (a pattern's wrong id would also trip pattern-key): another manifest (one prop default changed), a wrong id, a wrong name
  const onFirst = (f) => ({ items: real.items.map((it, i) => (i === a ? f(it) : it)) });
  expect('a component carrying another manifest (one default changed)', onFirst((it) => ({ ...it, m: { ...it.m, props: it.m.props.map((p, j) => (j === 0 ? { ...p, default: `${p.default ?? ''}-other` } : p)) } })), want, 'manifest');
  expect('a component with a wrong id', onFirst((it) => ({ ...it, id: real.items[b].id })), want, 'id');
  expect('a component with a wrong name', onFirst((it) => ({ ...it, name: real.items[b].name })), want, 'name');
  check(!miss.length, 'the index fixtures: an entry dropped from the index, one dropped from the registries, a private component listed as public, a block whose tag clashes with a component\'s (in the index, and in the registries alone), a pattern keyed by a tag, two components swapped, a component carrying another manifest, one with a wrong id and one with a wrong name each fail (10 fixtures)', miss.join('; '));
}
{
  // Which element reads which token (L-013): kit/catalog.json's `reads` and `readBy` come from readsFrom in scripts/lib.mjs, a scanner. Derived here a second time from the stylesheets by this file's own var() reader, after comments and strings are cut.
  const stripStrings = (css) => css.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""');
  const reader = (css) => [...new Set(varCalls(stripStrings(stripComments(css))).map((v) => v.name).filter((n) => /^--[\w-]+$/.test(n)))];
  const system = new Set([...allTokens, '--font-mono']);
  const guided = new Set(groups.flatMap((g) => (g.guidance ?? []).flatMap((e) => e.tokens)));
  const layerOf = { components: 'components', blocks: 'blocks', shells: 'shells' };
  /** The second derivation: `{ reads: { layer: { name: Set } }, readBy: { token: { layer: Set } } }` from the files, a private component's reads counted to its owner. */
  const derive = async (texts) => {
    const els = elementsFrom(layerData), reads = { components: {}, patterns: {}, blocks: {}, shells: {} };
    const add = (layer, name, files) => { const s = (reads[layer][name] ??= new Set()); for (const f of files) for (const n of reader(texts(f))) if (system.has(n)) s.add(n); };
    for (const e of els) {
      if (e.layer === 'private') { const [layer, id] = e.owner.split('/'); add(layer, els.find((o) => o.layer === layer && o.id === id).tag, e.css); }
      else add(layerOf[e.layer], e.tag, e.css);
    }
    for (const r of patternItemsFrom(layerData.patterns)) add('patterns', r.id, r.css);
    const readBy = {};
    for (const t of system) {
      const by = Object.fromEntries(Object.keys(reads).map((l) => [l, new Set(Object.keys(reads[l]).filter((k) => reads[l][k].has(t)))]));
      if (guided.has(t) || Object.values(by).some((s) => s.size)) readBy[t] = by;
    }
    return { reads, readBy };
  };
  /** What differs between a catalog's generated lists and the derivation, as sets (the order is the generator's). */
  const readsProblems = (cat, want) => {
    const out = [], diff = (where, got, exp) => { const g = new Set(got ?? []); const miss = [...exp].filter((x) => !g.has(x)), extra = [...g].filter((x) => !exp.has(x)); if (miss.length || extra.length) out.push(`${where}:${miss.length ? ` lacks ${miss.join(', ')}` : ''}${extra.length ? ` has ${extra.join(', ')}, which its stylesheets do not read` : ''}`); };
    for (const c of cat.components) diff(`${c.tag} reads`, c.reads, want.reads.components[c.tag] ?? new Set());
    for (const t of new Set([...Object.keys(cat.readBy ?? {}), ...Object.keys(want.readBy)])) {
      if (!want.readBy[t]) { out.push(`readBy lists ${t}, which nothing reads and no guidance names`); continue; }
      if (!cat.readBy?.[t]) { out.push(`readBy lacks ${t}`); continue; }
      for (const l of Object.keys(want.reads)) diff(`readBy ${t} ${l}`, cat.readBy[t][l], want.readBy[t][l]);
    }
    return out;
  };
  const texts = new Map();
  for (const e of [...elementsFrom(layerData), ...patternItemsFrom(layerData.patterns)]) for (const f of e.css) if (!texts.has(f)) texts.set(f, await read(f).catch(() => ''));
  const want = await derive((f) => texts.get(f));
  const found = readsProblems(kitCatalog, want);
  const count = Object.keys(kitCatalog.readBy ?? {}).length, pairs = Object.values(kitCatalog.readBy ?? {}).reduce((n, by) => n + Object.values(by).flat().length, 0);
  check(!found.length, `kit/catalog.json: every component's \`reads\` and the reverse index \`readBy\` equal a second derivation from the stylesheets (${count} tokens, ${pairs} reads by components, patterns, blocks and shells)`, `${found.slice(0, 6).join('; ')}${found.length > 6 ? `; and ${found.length - 6} more` : ''}. readsFrom and cssReads in scripts/lib.mjs make them; run \`npm run build\``);
  // the fixtures: each form of a read, both readers; a read in a comment or a string, and a declaration, are no read; a read dropped from the index fails
  const forms = [['VAR(--slot)', true], ['var(\n  --slot )', true], ['var( /* c */ --slot)', true], ['var(--x, var(--slot, 1em))', true], ['/* var(--slot) */', false], ['content: "var(--slot)"', false], ["content: 'a\\' var(--slot)'", false], ['--slot: 1px', false], ['--x: var(--slotted)', false]];
  const miss = [];
  for (const [css, reads] of forms) for (const [who, fn] of [['cssReads', cssReads], ['the second reader', reader]]) if (fn(`a { ${css}; }`).includes('--slot') !== reads) miss.push(`${who} ${reads ? 'misses' : 'counts'} ${JSON.stringify(css)}`);
  const dropped = structuredClone(kitCatalog);
  const victim = Object.keys(dropped.readBy).find((t) => dropped.readBy[t].components.length);
  if (victim) { const tag = dropped.readBy[victim].components.shift(); dropped.components.find((c) => c.tag === tag).reads = dropped.components.find((c) => c.tag === tag).reads.filter((x) => x !== victim); }
  if (!victim || !readsProblems(dropped, want).some((p) => p.includes(`lacks ${victim}`))) miss.push('a read dropped from readBy and from its component\'s reads was not found');
  // readBy only, with every component's reads untouched: a pattern listed under a token it does not read, and a block dropped from one it reads (L-017)
  const wrong = structuredClone(kitCatalog), pats = Object.keys(want.reads.patterns);
  const wt = Object.keys(wrong.readBy).find((t) => pats.some((p) => !want.readBy[t].patterns.has(p))), wp = wt && pats.find((p) => !want.readBy[wt].patterns.has(p));
  if (wt) wrong.readBy[wt].patterns.push(wp);
  if (!wt || !readsProblems(wrong, want).some((p) => p.startsWith(`readBy ${wt} patterns:`) && p.includes(`has ${wp}`))) miss.push(`a pattern listed in readBy under a token it does not read was not found (${wt} ${wp})`);
  const noBlock = structuredClone(kitCatalog), bt = Object.keys(noBlock.readBy).find((t) => noBlock.readBy[t].blocks?.length);
  const bb = bt && noBlock.readBy[bt].blocks.shift();
  if (!bt || !readsProblems(noBlock, want).some((p) => p.startsWith(`readBy ${bt} blocks:`) && p.includes(`lacks ${bb}`))) miss.push(`a block dropped from readBy only was not found (${bt} ${bb})`);
  // an escape outside a string: the escaped quote opens no string, so the read after it counts (cssReads only: the second reader's string cut takes that quote for one)
  if (!cssReads('a\\"b { inline-size: var(--slot); content: "x"; }').includes('--slot')) miss.push('cssReads took an escaped quote outside a string for the start of one and missed the read after it');
  const commented = await derive((f) => (f === 'kit/components/button/button.css' ? `${texts.get(f)}\n/* var(--shell-measure) */ a { content: "var(--shell-measure)"; }` : texts.get(f)));
  if (readsProblems(kitCatalog, commented).length) miss.push('the second derivation counted a read in a comment or a string');
  const extra = await derive((f) => (f === 'kit/components/button/button.css' ? `${texts.get(f)}\nui-button { inline-size: var(--shell-measure); }` : texts.get(f)));
  if (!readsProblems(kitCatalog, extra).some((p) => p.includes('ui-button reads: lacks --shell-measure'))) miss.push('a new read in a stylesheet was not found missing from the catalog');
  check(!miss.length, `kit/catalog.json reads: both readers take each form and skip a comment, a string and a declaration, an escape outside a string, and the comparison catches a dropped read, a new one, a wrong pattern and a dropped block in readBy only (${forms.length * 2 + 6} fixtures)`, miss.join('; '));
  // Not relied on: the query table of the type-roles lane is a record of one day, not a source. No generator or check names it.
  const needle = ['docs', 'loops', 'type-roles'].join('/');
  const names = (text) => text.includes(needle);
  const sources = ['scripts/lib.mjs', 'scripts/build.mjs', 'scripts/check.mjs', 'scripts/site-check.mjs', 'site/pages.mjs', 'site/copy.mjs', 'site/site.js'];
  const reliers = [];
  for (const f of sources) if (names(await read(f).catch(() => ''))) reliers.push(f);
  check(!reliers.length && names(`const t = await read('${needle}/result.md');`), `kit/catalog.json reads: no generator or check names ${needle}, whose query table the index replaces (${sources.length} files)`, reliers.length ? `${reliers.join(', ')} names it: derive the reads from the stylesheets (readsFrom in scripts/lib.mjs)` : 'the rule no longer sees a read of that file in a fixture');
}
{
  try {
    const bundle = await jigBundle();
    const have = new Set(bundle.ids);
    const src = await read('jig/jig.src.html');
    const inSrc = elementsFrom(layerData).filter((c) => new RegExp(`(?<![\\w-])${c.tag}(?![\\w-])`).test(src));
    // and the tags the class of each block or shell on the page writes as markup into it (the canvas of block-jig), read from its strings
    const written = [];
    for (const b of inSrc.filter((c) => c.layer === 'blocks' || c.layer === 'shells')) { const vw = b.layer === 'blocks' ? layerData.blocks.find((x) => x.tag === b.tag)?.view : undefined; written.push(...await tagsWritten(await read(b.file)), ...(typeof vw === 'string' ? await tagsWritten(await read(`${b.file.slice(0, b.file.lastIndexOf('/'))}/${vw}`)) : [])); }
    const used = elementsFrom(layerData).filter((c) => inSrc.includes(c) || written.includes(c.tag));
    const missing = used.filter((c) => !have.has(c.key)).map((c) => c.tag);
    const unknown = written.filter((t) => !elementsFrom(layerData).some((c) => c.tag === t));
    const exported = bundle.exports.includes('registerIcons');
    check(!missing.length && !unknown.length && exported, 'jig/kit.js defines every ui-* tag jig/jig.src.html uses and kit/blocks/jig/jig.js and jig.view.js write', missing.length || unknown.length ? `the jig's bundle has no define file for ${[...missing, ...unknown].join(', ')}${unknown.length ? ` (${unknown.join(', ')}: no registry holds it)` : ''}: add the component to the block's uses and its define file to the block's define file, or a page's own to jig/kit.js (a comment does not import)` : "jig/kit.js does not export registerIcons: add export { registerIcons } from '../kit/components/icon/icon.js';");
  } catch (error) { check(false, 'jig/kit.js defines every ui-* tag jig/jig.src.html uses and kit/blocks/jig/jig.js and jig.view.js write', `the bundle does not build: ${error.message}`); }
}
// tagsWritten sees a tag handed to h(, createElement( or createElementNS( (J2, D128), and a querySelector string is no write; each fixture is read through the function the jig line above uses.
{
  const cases = [
    ['h(\'ui-select\') is a write', "h('ui-select', null)", ['ui-select']],
    ['createElement("ui-input") is a write', 'const e = document.createElement("ui-input");', ['ui-input']],
    ['createElementNS(ns, "block-x") is a write of its second argument', 'doc.createElementNS("http://www.w3.org/1999/xhtml", "block-composer")', ['block-composer']],
    ['a comment and a querySelector string write nothing', "// h('ui-tabs')\nel.querySelector('ui-button'); el.matches(\"ui-select\"); x.h('ui-card'); createElement(tag)", []],
    ['a native tag is no kit tag', "h('div'); createElement('span')", []],
  ];
  const bad = [];
  for (const [name, code, want] of cases) { const got = await tagsWritten(code); if (got.join() !== want.join()) bad.push(`${name}: got [${got}], wanted [${want}]`); }
  check(!bad.length, `the tags a script writes include a literal tag of h(, createElement( and createElementNS(, and no selector string (${cases.length} fixtures)`, bad.join(' | '));
}
// One binding core (J3, D128): kit/core/html.js and kit/core/jsx.js reach the DOM only through kit/core/bind.js, so the two template forms cannot bind differently. Read from esbuild's printed code (comments gone):
// neither calls (as a method) setAttribute(, toggleAttribute(, addEventListener(, moveBefore( or insertBefore(, nor removeAttribute( but html.js's compile step, which strips the placeholder attribute it just parsed (removeAttribute(attribute.name)); both import bind.js.
{
  const FORBIDDEN = /\.(setAttribute|toggleAttribute|addEventListener|moveBefore|insertBefore)\(|\.(removeAttribute)\((?!attribute\.name\))/g;
  const coreWrites = async (code) => [...new Set([...(await minifiedOf(code)).matchAll(FORBIDDEN)].map((m) => `${m[1] ?? m[2]}(`))];
  const real = {};
  for (const file of ['kit/core/html.js', 'kit/core/jsx.js']) real[file] = { writes: await coreWrites((await read(file)) ?? ''), imports: await specifiersOf((await read(file)) ?? '', file) };
  const problems = [];
  for (const [file, r] of Object.entries(real)) {
    if (r.writes.length) problems.push(`${file} calls ${r.writes.join(' ')} itself: write the DOM through a helper of kit/core/bind.js`);
    if (!r.imports.includes('./bind.js')) problems.push(`${file} does not import ./bind.js`);
  }
  const html = (await read('kit/core/html.js')) ?? '';
  const mutants = [['setAttribute(', 'el.setAttribute("a", v);'], ['removeAttribute(', 'el.removeAttribute("a");'], ['toggleAttribute(', 'el.toggleAttribute("a", v);'], ['addEventListener(', 'el.addEventListener("click", h);'], ['moveBefore(', 'parent.moveBefore(n, ref);'], ['insertBefore(', 'parent.insertBefore(n, ref);']];
  const missed = [];
  for (const [call, add] of mutants) if (!(await coreWrites(html + '\n' + add)).includes(call)) missed.push(call);
  if (await coreWrites(html + "\n// el.setAttribute('a', 1)\nconst s = 'x';") .then((w) => w.length !== real['kit/core/html.js'].writes.length)) missed.push('a comment counted');
  check(!problems.length && !missed.length, `kit/core/html.js and kit/core/jsx.js write the DOM only through kit/core/bind.js (six calls, each red on a copy that adds it)`, [...problems, ...missed.map((c) => `the line does not see ${c} added to a copy of html.js`)].join(' | '));
}
// The jig is on the kit's palette (L-056, D69's "The jig uses the kit's palette"): its source writes no colour of its own (a hex, rgb(), hsl(), oklch() or a named colour beside a colour property), and its build inlines tokens/tokens.color.css,
// so it follows the palette and the scheme. Comments are stripped first; the fixtures hold a hex, an upper-case and a spaced function, a named colour, and one inside a comment that must pass.
{
  const jigColours = (src) => {
    const css = [...src.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const out = [];
    for (const m of css.matchAll(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb|color)\s*\(/gi)) out.push(m[0]);
    for (const m of css.matchAll(/(?:^|[;{\s])(?:color|background(?:-color)?|border(?:-[a-z]+)*-color|fill|stroke|outline-color)\s*:\s*(?!var\b|transparent\b|currentcolor\b|inherit\b|none\b|initial\b|unset\b)([a-z]+)\b(?![-(])/gim)) out.push(m[1]);
    return out;
  };
  const src = await read('jig/jig.src.html');
  const found = jigColours(src);
  check(!found.length && /\/\*TOKENS:color\*\//.test(src), 'jig/jig.src.html writes no colour of its own and inlines the kit\'s colour tokens (/*TOKENS:color*/)', `${found.length ? `colours: ${[...new Set(found)].join(', ')}; read the kit's roles instead (var(--color-mid), var(--color-ink) …, tokens/color/color.css)` : ''}${/\/\*TOKENS:color\*\//.test(src) ? '' : ' no /*TOKENS:color*/ mark: jigHtml in scripts/lib.mjs fills it with tokens/tokens.color.css'}`);
  const wrap = (css) => `<style>${css}</style>`;
  const caught = [':root { --paper: #dfe1ea; }', 'a { color: RGB (1 2 3); }', 'a { background: white; }', 'a { fill: OKLCH(0.5 0.1 200); }'].every((c) => jigColours(wrap(c)).length > 0) && jigColours(wrap('/* #fff */ a { color: var(--color-ink); background: transparent; } b { background: linear-gradient(var(--color-line), var(--color-line)); }')).length === 0;
  check(caught, 'the jig colour line catches a hex, an upper-case and a spaced colour function and a named colour, and passes one in a comment', 'jigColours in scripts/check.mjs');
}

// ---- agents: the three roles and the loop that runs them point at things that exist ----
// site: site/dist/site.html is current, every registry entry has a page, its tables equal the manifests, its specimens validate (scripts/site-check.mjs)
section('site');
await siteStatic({ check });

// ---- prototypes (D60, prototypes/CLAUDE.md): a light check. The registry is well formed and matches its folders; a prototype links only the kit and the tokens (and its own files) by relative paths that exist;
// and nothing in the system names the folder, so that it can move. Pure functions over a file source, so the disk and the fixtures go through the same code.
section('prototypes');
{
  const STATUSES = ['example', 'trial', 'promoted', 'dropped'];
  /** A text with its comments gone: HTML's and CSS's block comments everywhere, a `//` line comment only in a script file (in HTML and CSS it starts a protocol-relative address). */
  const stripCode = (path, text) => { const t = text.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, ''); return /\.(m?js|ts)$/i.test(path) ? t.replace(/(^|[^:'"\w])\/\/[^\n]*/g, '$1') : t; };
  const KEYS = ['id', 'name', 'summary', 'status', 'date', 'became'];
  /** The places a text links or imports: html href and src, JS import and from, CSS @import and url(). Comments are stripped first: a comment loads nothing. Any case, spaces around `=` and inside `import (`. */
  const refsIn = (path, text) => {
    // a line comment only in a script file: in HTML and CSS `//` starts a protocol-relative address, which must be seen
    const bare = stripCode(path, text);
    const out = [];
    if (/\.html?$/i.test(path)) for (const m of bare.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi)) out.push(m[1] ?? m[2] ?? m[3]);
    for (const m of bare.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"'\n]+)["']/gi)) out.push(m[1]);
    for (const m of bare.matchAll(/(?:@import\s+(?:url\(\s*)?|\burl\(\s*)["']?([^"')\s;]+)/gi)) out.push(m[1]);
    return out.filter((r) => r !== '' && !r.startsWith('#'));
  };
  /** `src`: { entries (the registry's default export, or anything), files: { path: text } under the folder, exists(path) for the rest of the repo, dir }. Returns problems. */
  const prototypeProblems = ({ entries, files, exists, dir }) => {
    const out = [];
    if (!Array.isArray(entries)) return [`${dir}/registry.ts has no list as its default export`];
    const ids = entries.map((e) => e?.id);
    entries.forEach((e, i) => {
      const at = `${dir}/registry.ts entry ${i + 1} (${e?.id ?? 'no id'})`;
      for (const k of Object.keys(e ?? {})) if (!KEYS.includes(k)) out.push(`${at}: unknown field ${k}; an entry holds ${KEYS.join(', ')}`);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e?.id ?? '')) out.push(`${at}: the id is lowercase words joined by hyphens`);
      if (ids.filter((x) => x === e?.id).length > 1) out.push(`${at}: the id is used twice`);
      if (!String(e?.name ?? '').trim()) out.push(`${at}: needs a name`);
      if (!/^[^\n]*[.!?]$/.test(String(e?.summary ?? '').trim()) || /[.!?]\s+[A-Z]/.test(String(e?.summary ?? ''))) out.push(`${at}: the summary is one sentence`);
      if (!STATUSES.includes(e?.status)) out.push(`${at}: status ${JSON.stringify(e?.status)} is none of ${STATUSES.join(', ')}`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e?.date ?? '')) out.push(`${at}: the date is YYYY-MM-DD`);
      if ((e?.status === 'promoted') !== (e?.became !== undefined)) out.push(`${at}: \`became\` is written for a promoted prototype, and only for one`);
      else if (e?.became !== undefined && !(/^kit\/(components|patterns|blocks|shells)\/[a-z0-9-]+$/.test(e.became) && exists(e.became))) out.push(`${at}: became ${e.became}, which is no item folder of a layer (kit/components/<id>, …)`);
      if (e?.id && files[`${dir}/${e.id}/index.html`] === undefined) out.push(`${at}: no ${dir}/${e.id}/index.html`);
    });
    const folders = [...new Set(Object.keys(files).map((f) => f.slice(dir.length + 1).split('/')).filter((p) => p.length > 1).map((p) => p[0]))];
    for (const f of folders) if (!ids.includes(f)) out.push(`${dir}/${f}/ has no entry in ${dir}/registry.ts`);
    for (const [path, text] of Object.entries(files)) {
      const own = path.slice(dir.length + 1).split('/');
      if (own.length < 2 || !/\.(html?|m?js|css)$/i.test(path)) continue;
      const home = `${dir}/${own[0]}/`;
      for (const ref of refsIn(path, text)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(ref) || ref.startsWith('/')) { out.push(`${path} links ${ref}: only a relative path into kit/, tokens/ or its own folder`); continue; }
        const to = posix.normalize(posix.join(posix.dirname(path), ref.split(/[?#]/)[0]));
        const inside = to.startsWith(home) || /^(kit|tokens)\//.test(to);
        if (!inside) out.push(`${path} links ${ref}, which is ${to}: only kit/, tokens/ and its own folder`);
        else if (!(to.startsWith(home) ? files[to] !== undefined : exists(to))) out.push(`${path} links ${ref}, which is ${to}: not in the tree`);
      }
    }
    return out;
  };
  /** `files`: { path: text } of the system's folders. Every file but a built one (under a dist folder) and the two that must name the folder (the check, scripts/check.mjs, and lib.mjs's PROTOTYPES) may not name a path under it: code with its comments stripped, prose as written. */
  const REVERSE = ['kit', 'tokens', 'site', 'demo', 'jig', 'scripts'];
  const EXEMPT = ['scripts/check.mjs', 'scripts/lib.mjs'];
  const reverseProblems = (files, dir) => {
    const name = new RegExp(`(^|[^\\w-])${dir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/`, 'i');
    const out = [];
    for (const [path, text] of Object.entries(files)) {
      if (EXEMPT.includes(path) || path.split('/').includes('dist')) continue;
      const bare = /\.(m?js|ts|css|html?)$/i.test(path) ? stripCode(path, text) : text;
      const m = name.exec(bare);
      if (m) out.push(`${path} names ${bare.slice(m.index, m.index + 60).split('\n')[0].trim()}: nothing in ${REVERSE.join(', ')} imports, links or names a file of ${dir}/, so that it can move`);
    }
    return out;
  };
  const walkAll = async (d) => { const out = []; for (const e of await readdir(at(d), { withFileTypes: true }).catch(() => [])) { const p = `${d}/${e.name}`; if (e.isDirectory()) { if (!['node_modules', '.git'].includes(e.name)) out.push(...await walkAll(p)); } else out.push(p); } return out; };
  const textOf = async (list) => Object.fromEntries(await Promise.all(list.map(async (f) => [f, await read(f).catch(() => '')])));
  const existsSync = (await import('node:fs')).existsSync;
  const exists = (p) => existsSync(at(p));
  const here = existsSync(at(PROTOTYPES, 'registry.ts'));
  const protoFiles = here ? await textOf(await walkAll(PROTOTYPES)) : {};
  const entries = here ? (await import(at(PROTOTYPES, 'registry.ts'))).default : [];
  const real = { entries, files: protoFiles, exists, dir: PROTOTYPES };
  const problems = here ? prototypeProblems(real) : [];
  check(!problems.length, here ? `${PROTOTYPES}/: the registry is well formed (id, name, one sentence, a status of ${STATUSES.join(', ')}, a date, \`became\` only when promoted), each entry has its folder and index.html and each folder its entry, and every page links only kit/, tokens/ or its own files by relative paths that exist (${entries.length} prototypes)` : `${PROTOTYPES}/ is not in the tree: nothing to hold (the folder may move, D60)`, `${problems.slice(0, 6).join('; ')}. ${PROTOTYPES}/CLAUDE.md says how a prototype is made`);
  const sysFiles = await textOf((await Promise.all(REVERSE.map(walkAll))).flat().filter((f) => !/\.(png|jpe?g|gif|webp|woff2?|ico)$/i.test(f)));
  const rev = reverseProblems(sysFiles, PROTOTYPES);
  check(!rev.length, `nothing in ${REVERSE.join(', ')} imports, links or names a file of ${PROTOTYPES}/ (${Object.keys(sysFiles).length} files; built files and ${EXEMPT.join(' and ')} aside), so the folder can move`, `${rev.slice(0, 6).join('; ')}. Only the site's list reads the registry, through PROTOTYPES and prototypes() in scripts/lib.mjs`);
  // fixtures: each rule on a tree of its own (the real registry and files, one thing changed), red where it should be, and the comment form passing
  const base = { entries: [{ id: 'x', name: 'X', summary: 'Tries x.', status: 'trial', date: '2026-01-01' }], files: { [`${PROTOTYPES}/registry.ts`]: '', [`${PROTOTYPES}/x/index.html`]: '<link rel="stylesheet" href="../../tokens/reset.css"><script type="module" src="../../kit/components/button/button.define.js"></script><script type="module" src="./x.js"></script>', [`${PROTOTYPES}/x/x.js`]: "import '../../kit/core/element.js';" }, exists, dir: PROTOTYPES };
  const withEntry = (edit) => ({ ...base, entries: [edit({ ...base.entries[0] })] });
  const withPage = (html) => ({ ...base, files: { ...base.files, [`${PROTOTYPES}/x/index.html`]: html } });
  const cases = [
    ['a well-formed prototype', base, null],
    ['a status off the list', withEntry((e) => ({ ...e, status: 'wip' })), 'is none of'],
    ['a summary of two sentences', withEntry((e) => ({ ...e, summary: 'Tries x. And y.' })), 'one sentence'],
    ['a date in another form', withEntry((e) => ({ ...e, date: '1 Jan 2026' })), 'YYYY-MM-DD'],
    ['a promoted prototype with no became', withEntry((e) => ({ ...e, status: 'promoted' })), '`became` is written'],
    ['a promoted prototype that became nothing that exists', withEntry((e) => ({ ...e, status: 'promoted', became: 'kit/components/nothing-here' })), 'no item folder'],
    ['a promoted prototype that became a real component', withEntry((e) => ({ ...e, status: 'promoted', became: 'kit/components/button' })), null],
    ['an unknown field', withEntry((e) => ({ ...e, owner: 'me' })), 'unknown field owner'],
    ['an entry with no folder', withEntry((e) => ({ ...e, id: 'y' })), `no ${PROTOTYPES}/y/index.html`],
    ['a folder with no entry', { ...base, files: { ...base.files, [`${PROTOTYPES}/z/index.html`]: '' } }, `${PROTOTYPES}/z/ has no entry`],
    ['a link to a URL', withPage('<link rel="stylesheet" href="https://cdn.example/x.css">'), 'only a relative path'],
    ['an absolute path', withPage('<script type="module" src="/kit/components/button/button.define.js"></script>'), 'only a relative path'],
    ['a link into the demo', withPage('<link rel="stylesheet" href="../../demo/index.html">'), 'only kit/, tokens/ and its own folder'],
    ['a link into another prototype', withPage('<script type="module" src="../y/y.js"></script>'), 'only kit/, tokens/ and its own folder'],
    ['a kit file that does not exist', withPage('<link rel="stylesheet" href="../../kit/components/nothing/nothing.css">'), 'not in the tree'],
    ['a spaced, upper-case link', withPage('<LINK REL="stylesheet" HREF = "https://cdn.example/x.css">'), 'only a relative path'],
    ['a spaced import in an inline script', withPage("<script type=\"module\">import ( 'https://cdn.example/x.js' );</script>"), 'only a relative path'],
    ['a CSS url() out of bounds', withPage('<style>@import url("../../site/site.css");</style>'), 'only kit/, tokens/ and its own folder'],
    ['a protocol-relative stylesheet', withPage('<link rel="stylesheet" href=//cdn.example/x.css>'), 'only a relative path'],
    ['a protocol-relative url() in a style', withPage('<style>a { background: url(//cdn.example/x.png); }</style>'), 'only a relative path'],
    ['a link only in a comment', withPage('<!-- <link rel="stylesheet" href="https://cdn.example/x.css"> -->'), null],
  ];
  const missed = cases.filter(([, src, want]) => { const got = prototypeProblems(src); return want === null ? got.length : !got.some((p) => p.includes(want)); }).map(([what, src]) => `${what}: ${prototypeProblems(src).slice(0, 2).join('; ') || 'nothing'}`);
  const named = (path, text) => reverseProblems({ [path]: text }, PROTOTYPES);
  const revCases = [
    ['a kit import', named('kit/core/x.js', `import '../../${PROTOTYPES}/x/x.js';`), true],
    ['a spaced dynamic import in the site', named('site/x.js', `await import ( '../${PROTOTYPES}/registry.ts' );`), true],
    ['an upper-case link in the demo', named('demo/x.html', `<a HREF="../${PROTOTYPES.toUpperCase()}/x/">x</a>`), true],
    ['a guide that names a file', named('jig/CLAUDE.md', `See \`${PROTOTYPES}/x/index.html\`.`), true],
    ['a name only in a comment', named('tokens/x.css', `/* ${PROTOTYPES}/x */ a { color: red; }`), false],
    ['the site route, which is no file', named('site/copy.mjs', `{ path: '/${PROTOTYPES}' }`), false],
    ['a built file', named('site/dist/site.html', `<a href="/${PROTOTYPES}/x/">x</a>`), false],
    ['the exempt generator', named('scripts/lib.mjs', `'${PROTOTYPES}/registry.ts'`), false],
  ];
  const revMissed = revCases.filter(([, got, red]) => (got.length > 0) !== red).map(([what, got]) => `${what}: ${got[0] ?? 'nothing'}`);
  check(!missed.length && !revMissed.length, `${PROTOTYPES}: both rules bite (${cases.length} fixtures of the registry and links, ${revCases.length} of the reverse), and a link only in a comment passes`, [...missed, ...revMissed].join(' | '));
}

section('agents');
{
  const exists = (path) => readFile(at(path)).then(() => true, () => readdir(at(path)).then(() => true, () => false));
  const scripts = Object.keys(JSON.parse(await read('package.json')).scripts);
  // A subagent may edit or not; the main session's agent (declared by "agent" in .claude/settings.json) inherits every tool and reports to the user, not the skill.
  const roles = { planner: 'read', builder: 'edit', reviewer: 'read', orchestrator: 'main' };
  const subagents = Object.keys(roles).filter((r) => roles[r] !== 'main');
  const found = (await readdir(at('.claude/agents')).catch(() => [])).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  check(same(found, Object.keys(roles)), '.claude/agents holds planner, builder, reviewer and orchestrator', diff(found, Object.keys(roles)));
  const skill = await read('.claude/skills/build-loop/SKILL.md').catch(() => '');
  check(subagents.every((r) => skill.includes('`' + r + '`')) && /^name: build-loop$/m.test(skill), '.claude/skills/build-loop names its three agents');
  const settings = JSON.parse(await read('.claude/settings.json').catch(() => '{}'));
  const mains = Object.keys(roles).filter((r) => roles[r] === 'main');
  check(mains.includes(settings.agent), '.claude/settings.json: "agent" names the main session\'s agent in .claude/agents', `it is ${JSON.stringify(settings.agent)}, the main agent is ${mains.join(', ')}`);
  const models = {};
  const texts = { '.claude/skills/build-loop/SKILL.md': skill, '.claude/CLAUDE.md': await read('.claude/CLAUDE.md').catch(() => '') };
  for (const [role, kind] of Object.entries(roles)) {
    const text = texts[`.claude/agents/${role}.md`] = await read('.claude/agents', role + '.md').catch(() => '');
    const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? '';
    const toolsLine = /^tools: (.+)$/m.exec(head)?.[1];
    const tools = (toolsLine ?? '').split(/,\s*/);
    const problems = [];
    if (!new RegExp(`^name: ${role}$`, 'm').test(head)) problems.push('name is not ' + role);
    if (!/^description: .{40,}$/m.test(head)) problems.push('no description');
    if (kind === 'main') { if (toolsLine !== undefined) problems.push('the main agent lists tools, so it may lose Agent'); }
    else if ((kind === 'edit') !== tools.some((t) => t === 'Edit' || t === 'Write')) problems.push(kind === 'edit' ? 'cannot edit' : 'is read-only but lists Edit or Write');
    models[role] = /^model: (\w+)$/m.exec(head)?.[1] ?? 'inherit';
    if (!['inherit', 'haiku', 'sonnet', 'opus', 'fable'].includes(models[role])) problems.push(`model ${models[role]} is not an alias`);
    const effort = /^effort: (.*)$/m.exec(head)?.[1];
    if (effort !== undefined && !['low', 'medium', 'high', 'xhigh', 'max'].includes(effort)) problems.push(`effort ${effort} is not a level`);
    if (kind !== 'main' && !/^```\n[A-Z]+ /m.test(text)) problems.push('no report block');
    check(!problems.length, `.claude/agents/${role}.md: front matter, tools${kind === 'main' ? '' : ' and a report block'}`, problems.join('; '));
  }
  check(models.reviewer !== 'inherit' && models.reviewer !== models.builder, '.claude/agents: the reviewer is pinned to a model other than the builder\'s', `builder is ${models.builder}, reviewer is ${models.reviewer}`);
  // The build-loop's briefs and the loops README are read by every lane as the agents' files are (L-030).
  for (const f of ['.claude/skills/build-loop/briefs.md', 'docs/loops/README.md']) texts[f] = await read(f).catch(() => '');
  /** What a text names in backticks that does not exist: an `npm run` script package.json lacks, or a path (from the root, or from .claude/) with a file's extension or a closing slash. */
  const namedMissing = async (text, has, scriptList) => {
    const missing = [];
    for (const [, ref] of text.matchAll(/`([^`\n]+)`/g)) {
      const script = /^npm run ([\w:-]+)/.exec(ref)?.[1];
      if (script) { if (!scriptList.includes(script)) missing.push(ref); continue; }
      if (/^[\w.\/-]+(\/|\.(md|ts|mjs|js|css|html|json))$/.test(ref) && !(await has(ref)) && !(await has('.claude/' + ref))) missing.push(ref);
    }
    return missing;
  };
  for (const [file, text] of Object.entries(texts)) {
    const missing = await namedMissing(text, exists, scripts);
    check(!missing.length, `${file}: every file and script it names exists`, 'missing: ' + missing.join(', '));
  }
  {
    // Fixtures: each file this line reads, with one name added that does not exist, must be refused for that name alone.
    const bad = [];
    for (const [file, text] of Object.entries(texts)) {
      const base = await namedMissing(text, exists, scripts);
      for (const [what, extra] of [['a missing path', ' `docs/loops/no-such-lane/result.md`'], ['a missing script', ' `npm run no-such-script`'], ['a missing folder', ' `kit/no-such-folder/`'], ['a missing path from .claude/', ' `skills/no-such-skill/SKILL.md`']]) {
        const got = await namedMissing(text + extra, exists, scripts);
        if (JSON.stringify(got) !== JSON.stringify([...base, extra.trim().slice(1, -1)])) bad.push(`${file} with ${what}: got ${JSON.stringify(got)}`);
      }
    }
    check(!bad.length, `agents: the named-file rule refuses a missing path, a missing script, a missing folder and a missing path under .claude/ in each of the ${Object.keys(texts).length} files it reads, on fixtures`, bad.join('; '));
  }
}

// ---- records: one register of open questions, a status on every document, a kind for every published page (docs/registry.ts) ----
section('records');
{
  const { createHash } = await import('node:crypto');
  const reg = (await import(at('docs/registry.ts'))).default;
  const onDisk = [...(await readdir(at('docs'))).filter((f) => f.endsWith('.md') || f.endsWith('.json')), 'loops/README.md', 'loops/board.synced.json'];
  const statusLine = (d) => d.status === 'maintained' ? 'Status: maintained.' : d.status === 'record' ? `Status: record of ${d.date}, waits for ${d.waitsFor}.` : `Status: superseded by ${d.by}.`;
  const docBad = [];
  if (!same(reg.docs.map((d) => d.file), onDisk)) docBad.push(`docs/registry.ts and the files under docs/ differ (${diff(reg.docs.map((d) => d.file), onDisk)})`);
  for (const d of reg.docs) {
    const text = await read('docs', d.file).catch(() => '');
    // A JSON document cannot carry a status line: its top-level "status" field holds the same sentence.
    const third = d.file.endsWith('.json') ? (() => { try { return String(JSON.parse(text).status ?? ''); } catch { return 'not valid JSON'; } })() : text.split('\n')[2] ?? '';
    if (!['maintained', 'record', 'superseded'].includes(d.status)) docBad.push(`${d.file}: status "${d.status}" is not maintained, record or superseded`);
    else if (d.status === 'record' && !(/^\d{4}-\d\d-\d\d$/.test(d.date ?? '') && d.waitsFor)) docBad.push(`${d.file}: a record needs a date and the goal it waits for`);
    else if (d.status === 'superseded' && !(d.by && await read(d.by).then(() => true, () => false))) docBad.push(`${d.file}: superseded by a file that does not exist`);
    else if (third !== statusLine(d)) docBad.push(`${d.file}: its ${d.file.endsWith('.json') ? 'status field' : 'third line'} is "${third.slice(0, 60)}", the registry says "${statusLine(d)}"`);
  }
  check(!docBad.length, 'docs: every document (.md or .json) is in docs/registry.ts, with the status its third line, or a JSON document\'s status field, states', docBad.join('; '));

  // The register: the "Open decisions" section of docs/STATE.md. A reference to a Q id anywhere else must name an entry it holds.
  const state = await read('docs/STATE.md');
  const regText = state.slice(state.indexOf('\n## Open decisions'), state.indexOf('\n## ', state.indexOf('\n## Open decisions') + 4));
  const open = regText.split('\n### ')[0]; // a sub-section holds what is settled, not open
  const entries = [...open.matchAll(/^- \*\*(Q\d+)\*\* \((.*?)\): /gm)].map((m) => ({ id: m[1], head: m[2] })); // the head ends at the first `): `, so it may hold a bracket
  const qBad = [];
  if (!regText) qBad.push('docs/STATE.md has no "## Open decisions" section');
  for (const e of entries) if (!/^asked \d{4}-\d\d-\d\d; blocks [^;]+(; deferred until [^;]+)?$/.test(e.head)) qBad.push(`${e.id}: its head must read "asked YYYY-MM-DD; blocks …" and may end "; deferred until …", it reads "${e.head}"`);
  const ids = entries.map((e) => e.id);
  if (new Set(ids).size !== ids.length) qBad.push(`an id is used twice: ${ids.join(', ')}`);
  for (const m of open.matchAll(/^[-*] \*\*(?!Q\d+\*\* \(.*?\): )[^\n]{0,40}/gm)) qBad.push(`an entry without an id and a head: "${m[0]}"`);
  const elsewhere = [['docs/STATE.md', state.replace(open, open.replace(/^- \*\*Q\d+\*\* /gm, '- '))]]; // the whole file but the entries' own ids: the settled part and an entry's text are scanned too
  for (const f of [...new Set(['CLAUDE.md', '.claude/CLAUDE.md', 'kit/CLAUDE.md', 'tokens/CLAUDE.md', 'scripts/CLAUDE.md', 'jig/CLAUDE.md', 'demo/CLAUDE.md', ...(await entryFiles(diskFs)).filter((f) => f.endsWith('CLAUDE.md'))]), 'docs/registry.ts', '.claude/skills/build-loop/SKILL.md', '.claude/skills/build-loop/briefs.md', '.claude/agents/planner.md', '.claude/agents/builder.md', '.claude/agents/reviewer.md', '.claude/agents/orchestrator.md', ...reg.docs.filter((d) => d.file !== 'STATE.md').map((d) => `docs/${d.file}`)]) elsewhere.push([f, await read(f).catch(() => '')]);
  for (const [f, text] of elsewhere) for (const m of text.matchAll(/(?<![\w-])Q(\d+)(?![\w-])/g)) if (!ids.includes(`Q${m[1]}`)) qBad.push(`${f} refers to Q${m[1]}, which the register does not hold (answered, or never asked)`);
  check(!qBad.length, 'docs/STATE.md: every open question has an id, the date asked and what it blocks, and no file refers to one that is not open', [...new Set(qBad)].join('; '));

  const branch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout?.trim();
  check(branch !== 'main' || !/^## In progress/m.test(state), 'docs/STATE.md on main has no "In progress" section', 'a loop keeps that section on its own branch and removes it when it finishes: a loop was merged unfinished, or a session worked on main');

  // Published pages. A generated page is stale when its source file is no longer the one that was published. A stale line does not fail: read it, as a skip line.
  const pageBad = [];
  for (const m of state.matchAll(/https:\/\/claude\.ai\/artifact\/\w+/g)) if (!reg.pages.some((p) => p.url === m[0])) pageBad.push(`docs/STATE.md names ${m[0]}, which docs/registry.ts does not list`);
  for (const p of reg.pages) {
    if (!['live', 'generated', 'snapshot'].includes(p.kind) || !/^https:\/\//.test(p.url ?? '')) { pageBad.push(`${p.title}: needs a url and a kind of live, generated or snapshot`); continue; }
    if (p.kind === 'snapshot' && !/^\d{4}-\d\d-\d\d$/.test(p.asOf ?? '')) pageBad.push(`${p.title}: a snapshot needs the date it is as of`);
    if (p.kind !== 'generated') continue;
    const bytes = await readFile(at(p.source ?? '')).catch(() => null);
    if (!bytes) { pageBad.push(`${p.title}: its source ${p.source} does not exist`); continue; }
    const now = pageHash(bytes); // the hash a green batch prints for its kept page (keepPages in scripts/lib.mjs)
    if (now !== p.published) console.log(`stale  ${p.title}: ${p.source} is not what was published (${p.published || 'never recorded'}); republish it, then set published: "${now}" in docs/registry.ts`);
  }
  check(!pageBad.length, 'docs/registry.ts: every published page has a url and a kind, a snapshot its date, a generated page its source', pageBad.join('; '));

  // The run board, "Affine UI Runs" (live): its rows are derived from the records by scripts/board.mjs; only a session can write them, so a board behind is `stale`, not a FAIL.
  {
    const synced = boardSynced(boardFs(root));
    const shapeOk = !!synced && synced.status === 'Status: maintained.' && synced.synced && typeof synced.synced === 'object' && Object.values(synced.synced).every((h) => /^[0-9a-f]{16}$/.test(h));
    check(shapeOk, `${BOARD_SYNCED}: a status and a 16-digit hash per synced document`, 'write it only with node scripts/board.mjs synced');
    const board = deriveBoard(boardFs(root));
    const late = boardBehind(board, synced);
    const n = late.changed.length + late.gone.length;
    if (n) console.log(`stale  Affine UI Runs: ${n} rows behind the records; run node scripts/board.mjs diff, write them, then node scripts/board.mjs synced`);

    // Fixtures: an in-memory tree with a finished lane, a lane mid-run, a dropped layer, a layer in a green batch, a layer done since, an active layer and a register.
    const loopLog = (slug, rows) => `# ${slug}: the run's log\n\nWritten by \`scripts/loop.mjs\`; times are the clock's, UTC.\n\n| Time | Node | Result |\n|---|---|---|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
    const layerLog = (rows) => `| When (UTC) | What |\n|---|---|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
    const tree = () => ({
      'docs/loops/alpha/log.md': loopLog('alpha', [['2026-01-01T00:00:00Z', 'start', 'from loop/next at a1'], ['2026-01-01T01:00:00Z', 'gate', 'green: 10 passes'], ['2026-01-01T01:00:05Z', 'finish', 'merged into loop/next']]),
      'docs/loops/alpha/result.md': '# alpha: result\n',
      'docs/loops/beta/log.md': loopLog('beta', [['2026-01-02T00:00:00Z', 'start', 'from loop/next at b1']]),
      'docs/loops/handmade/log.md': '# handmade: the run\n\nWritten by hand.\n\n| Time | Node | Result |\n|---|---|---|\n| 2026-01-01T00:00:00Z | gate | green |\n',
      'docs/loops/stack/queue.json': JSON.stringify({ next: 5, green: 1, layers: [
        { id: 'L-001', slug: 'one', title: 'One', state: 'done', asked: '2026-01-03T00:00:00Z', finished: '2026-01-03T01:00:00Z', green: 'green-1' },
        { id: 'L-002', slug: 'two', title: 'Two', state: 'dropped', asked: '2026-01-03T00:00:00Z', note: 'not wanted' },
        { id: 'L-003', slug: 'three', title: 'Three', state: 'done', asked: '2026-01-03T00:00:00Z', finished: '2026-01-03T03:00:00Z' },
        { id: 'L-004', slug: 'four', title: 'Four', state: 'active', asked: '2026-01-03T00:00:00Z', started: '2026-01-03T03:00:00Z' },
      ] }),
      'docs/loops/stack/L-001-one/log.md': layerLog([['2026-01-03T00:00:00Z', 'added'], ['2026-01-03T01:00:00Z', 'done: static'], ['2026-01-03T02:00:00Z', 'in green-1']]),
      'docs/STATE.md': '# State\n\n## Open decisions (the register)\n\n- **Q2** (asked 2026-01-01; blocks nothing): x\n- **Q7** (asked 2026-01-01; blocks y): z\n\n### Settled\n\n- **Q9** is not open\n\n## Known gaps\n',
    });
    const memFs = (files) => ({ read: (p) => files[p] ?? null, list: (d) => [...new Set(Object.keys(files).filter((p) => p.startsWith(`${d}/`)).map((p) => p.slice(d.length + 1).split('/')[0]))] });
    const byKey = (docs) => Object.fromEntries(docs.map((d) => [`${d.collection}/${d.doc_id}`, d]));
    const unitBad = [];
    const got = byKey(deriveBoard(memFs(tree())));
    const expect = (key, want) => { const d = got[key]; if (!d) { unitBad.push(`${key} is not derived`); return; } if (!isDeepStrictEqual(d.data, want)) unitBad.push(`${key} is ${JSON.stringify(d.data)}, expected ${JSON.stringify(want)}`); };
    expect('runs/alpha', { title: 'alpha: result', order: 9, state: 'done', node: 'finish', branch: 'loop/alpha', check: 'green: 10 passes', updated: '2026-01-01T01:00:05Z' });
    expect('runs/beta', { title: 'beta', order: 10, state: 'running', node: 'start', branch: 'loop/beta', updated: '2026-01-02T00:00:00Z' });
    expect('steps/stack.L-001', { run: 'stack', n: 'L-001', order: 1, title: 'One', state: 'passed', note: 'in green-1', updated: '2026-01-03T02:00:00Z' });
    expect('steps/stack.L-002', { run: 'stack', n: 'L-002', order: 2, title: 'Two', state: 'gap', note: 'dropped: not wanted', updated: '2026-01-03T00:00:00Z' });
    expect('steps/stack.L-003', { run: 'stack', n: 'L-003', order: 3, title: 'Three', state: 'merged', note: 'not yet in a green batch', updated: '2026-01-03T03:00:00Z' });
    expect('steps/stack.L-004', { run: 'stack', n: 'L-004', order: 4, title: 'Four', state: 'building', note: '', updated: '2026-01-03T03:00:00Z' });
    expect('runs/stack', { title: 'The layer stack', order: 11, state: 'running', step: 'L-004', steps_total: 4, steps_merged: 2, steps_passed: 1, node: 'batch', check: 'last green batch green-1', updated: '2026-01-03T03:00:00Z' });
    expect('runs/register', { title: 'Open decisions (the register)', order: 12, state: 'waiting', waiting: '2 open: Q2, Q7' });
    if (got['runs/handmade']) unitBad.push('a log scripts/loop.mjs did not write is derived as a lane');
    if (got['runs/alpha'] && !isDeepStrictEqual(got['runs/alpha'].createOnly, ['title', 'order'])) unitBad.push("a lane's title and order are not create-only");
    check(!unitBad.length, 'run board: the derivation of a finished lane, a lane mid-run, a dropped layer, a layer in a green batch, one done since, an active one and the register, on fixtures', unitBad.join('; '));

    const staleBad = [];
    const base = tree(), snap = boardSnapshot(deriveBoard(memFs(base)));
    const count = (files) => { const b = boardBehind(deriveBoard(memFs(files)), snap); return b.changed.length + b.gone.length; };
    if (count(tree()) !== 0) staleBad.push(`an identical board reads ${count(tree())} rows behind`);
    const added = tree(); const q = JSON.parse(added['docs/loops/stack/queue.json']); q.layers.push({ id: 'L-005', slug: 'five', title: 'Five', state: 'queued', asked: '2026-01-04T00:00:00Z' }); added['docs/loops/stack/queue.json'] = JSON.stringify(q);
    if (count(added) === 0) staleBad.push('a layer added to the queue is not behind');
    const grown = tree(); grown['docs/loops/beta/log.md'] = loopLog('beta', [['2026-01-02T00:00:00Z', 'start', 'from loop/next at b1'], ['2026-01-02T01:00:00Z', 'gate', 'red: 1 FAIL']]);
    if (count(grown) === 0) staleBad.push('a lane log that gained a row is not behind');
    if (boardBehind(deriveBoard(memFs(tree())), { status: 'Status: maintained.', synced: {} }).changed.length !== Object.keys(snap.synced).length) staleBad.push('an empty snapshot does not count every document behind');
    check(!staleBad.length, 'run board: a layer added and a lane log row added make it stale, an identical board does not, an empty snapshot counts every row, on fixtures', staleBad.join('; '));
  }

  // The route trial (docs/loops/route-trial/tasks.json, schema 6a): its answer key names what exists, and each trial record beside it answers every task once.
  // A heading is a Markdown heading line outside a code fence, its text matched exactly (`kit/catalog.md#ui-button` is `### ui-button`).
  const headingsOf = (text) => { const out = new Set(); let fence = false; for (const line of text.split('\n')) { if (/^\s*(```|~~~)/.test(line)) fence = !fence; else if (!fence) { const m = /^#{1,6} +(.+?) *#* *$/.exec(line); if (m) out.add(m[1]); } } return out; };
  const routeProblems = async (doc, records, readText) => {
    const out = []; // [rule, message]
    const tasks = Array.isArray(doc?.tasks) ? doc.tasks : [];
    if (!Array.isArray(doc?.tasks) || !tasks.length) out.push(['shape', 'tasks.json has no tasks array']);
    if (typeof doc?.status !== 'string' || !/^Status: /.test(doc.status)) out.push(['shape', 'tasks.json needs a "status" field that reads "Status: …"']);
    const ids = tasks.map((t) => t?.id);
    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) out.push(['duplicate', `the id "${id}" is used twice`]);
    for (const t of tasks) {
      if (typeof t?.id !== 'string' || !t.id || typeof t.task !== 'string' || !t.task || !Array.isArray(t.expect) || !t.expect.length) { out.push(['shape', `task ${JSON.stringify(t?.id)} needs an id, a task and a non-empty expect`]); continue; }
      if (t.as !== 'consumer' && t.as !== 'author') out.push(['as', `${t.id}: "as" is ${JSON.stringify(t.as)}, not consumer or author`]);
      for (const e of t.expect) {
        const [path, heading] = String(e).split(/#(.*)/s);
        const text = await readText(path);
        if (text === null) { out.push(['path', `${t.id}: ${path} does not exist`]); continue; }
        if (heading !== undefined && !(path.endsWith('.md') && headingsOf(text).has(heading))) out.push(['heading', `${t.id}: ${path} has no heading "${heading}"`]);
      }
    }
    for (const [name, rec] of records) {
      const rows = Array.isArray(rec?.rows) ? rec.rows : [];
      if (!Array.isArray(rec?.rows)) { out.push(['record', `${name}: has no rows array`]); continue; }
      const seen = rows.map((r) => r?.id);
      for (const id of ids) { const n = seen.filter((s) => s === id).length; if (n !== 1) out.push(['record', `${name}: ${n ? n + ' rows' : 'no row'} for task ${id}`]); }
      for (const s of new Set(seen.filter((s) => !ids.includes(s)))) out.push(['record', `${name}: a row for ${JSON.stringify(s)}, which is no task`]);
      for (const r of rows) if (!(Array.isArray(r?.opened) && typeof r?.answer === 'string' && typeof r?.match === 'boolean')) out.push(['record', `${name}: the row for ${JSON.stringify(r?.id)} needs opened (a list), answer (text) and match (true or false)`]);
    }
    return out;
  };
  const readOrNull = (p) => read(p).catch(() => null);
  const trialDir = 'docs/loops/route-trial';
  let trial = null, trialWhy = '';
  try { trial = JSON.parse(await read(`${trialDir}/tasks.json`)); } catch (e) { trialWhy = e.message; }
  const records = [];
  for (const f of (await readdir(at(trialDir)).catch(() => [])).filter((f) => f.endsWith('.json') && f !== 'tasks.json').sort()) {
    try { records.push([`${trialDir}/${f}`, JSON.parse(await read(`${trialDir}/${f}`))]); } catch (e) { records.push([`${trialDir}/${f}`, { why: e.message }]); }
  }
  const trialBad = trial ? await routeProblems(trial, records, readOrNull) : [['shape', `${trialDir}/tasks.json cannot be read: ${trialWhy}`]];
  check(!trialBad.length, `route trial: every task's answer names an existing file or heading, ids are unique, and each trial record has a row per task (${trial?.tasks?.length ?? 0} tasks, ${records.length} records)`, trialBad.map((p) => p[1]).join('; ') + `. Fix ${trialDir}/tasks.json or the record: an expect entry is a repo path, or a .md path, # and a heading's exact text`);

  // Fixtures, each one change to a sample that passes, each caught by its own rule alone.
  {
    const files = { 'a.md': '# A\n\n## Author\n\n```\n## Fenced\n```\n', 'b.ts': 'x' };
    const readFixture = async (p) => files[p] ?? null;
    const sample = () => ({ status: 'Status: maintained.', tasks: [{ id: 't1', as: 'consumer', task: 'one', expect: ['a.md#A', 'b.ts'] }, { id: 't2', as: 'author', task: 'two', expect: ['a.md#Author'] }] });
    const row = (id) => ({ id, opened: ['a.md'], answer: 'b.ts', match: true });
    const fixtureBad = [];
    const control = await routeProblems(sample(), [['r.json', { rows: [row('t1'), row('t2')] }]], readFixture);
    if (control.length) fixtureBad.push(`the unchanged sample is refused: ${control.map((p) => p[1]).join('; ')}`);
    const cases = [
      ['path', 'a missing path', (d) => { d.tasks[0].expect[1] = 'c.ts'; }],
      ['heading', 'a missing heading', (d) => { d.tasks[0].expect[0] = 'a.md#B'; }],
      ['heading', 'a heading only inside a code fence', (d) => { d.tasks[1].expect[0] = 'a.md#Fenced'; }],
      ['duplicate', 'a duplicate id', (d) => { d.tasks.push({ ...d.tasks[0] }); }],
      ['as', 'an "as" that is neither value', (d) => { d.tasks[1].as = 'maintainer'; }],
      ['record', 'a record with a task left out', null, [['r.json', { rows: [row('t1')] }]]],
    ];
    for (const [rule, what, change, recs] of cases) {
      const d = sample(); change?.(d);
      const got = await routeProblems(d, recs ?? [['r.json', { rows: [row('t1'), row('t2')] }]], readFixture);
      if (!got.length || got.some((p) => p[0] !== rule)) fixtureBad.push(`${what}: expected the ${rule} rule alone, got ${got.length ? got.map((p) => `${p[0]} (${p[1]})`).join(', ') : 'nothing'}`);
    }
    check(!fixtureBad.length, 'route trial: the answer-key rules catch a missing path, a missing heading, a fenced heading, a duplicate id, an "as" that is neither value and a record with a task left out, on fixtures', fixtureBad.join('; '));
  }
}

// ---- entry files: each stays inside the budget the root CLAUDE.md states ----
// ---- vocabulary: docs/vocabulary.json is well formed, and every schema field or closed value a term names is in tokens/manifest.ts or kit/manifest.ts ----
section('vocabulary');
{
  let doc = null, why = '';
  try { doc = JSON.parse(await read('docs/vocabulary.json')); } catch (e) { why = e.message; }
  const lineCount = new Map();
  const lines = (p) => lineCount.get(p) ?? null;
  const load = async (p) => { if (!lineCount.has(p)) lineCount.set(p, await read(p).then((t) => t.split('\n'), () => null)); };
  for (const c of doc?.concepts ?? []) for (const e of c.evidence ?? []) await load(e.split(':')[0]);
  const texts = { 'tokens/manifest.ts': await read('tokens/manifest.ts'), 'kit/manifest.ts': await read('kit/manifest.ts') };
  const shape = doc ? vocabularyProblems(doc, lines) : [`docs/vocabulary.json does not parse: ${why}`];
  check(!shape.length, `docs/vocabulary.json is well formed: ${doc?.concepts?.length ?? 0} terms, ids unique and hyphenated, every link and replacedBy an id, no label accepted twice, every evidence file exists and shows its term`, shape.slice(0, 6).join('; '));
  const closed = doc ? vocabularyClosure(doc, texts) : [];
  check(!closed.length, 'docs/vocabulary.json: every schema field and closed value a term names is in the schema file it names', closed.slice(0, 6).join('; '));
  const counted = await countRenames(root);
  const broken = doc ? renameProblems(doc, counted) : [];
  check(!broken.length, 'docs/vocabulary.json: every rename touch, in use or done, names a query scripts/rename-counts.mjs has, with that query\'s pattern', broken.slice(0, 4).join('; '));
  const drift = doc ? renameDrift(doc, counted) : [];
  // Not a failure: every merge that writes the word moves these totals, and a check that goes red on each merge is ceremony. The line prints the figures to write when someone plans the rename.
  if (drift.length) console.log(`stale  docs/vocabulary.json: a rename's totals moved since they were written (${drift.slice(0, 4).join('; ')}); rewrite them before the rename lane (scripts/rename-counts.mjs counts them)`);
  else check(true, `docs/vocabulary.json: each rename in use has the totals scripts/rename-counts.mjs counts in the tree, and each done one (${(doc?.concepts ?? []).filter((c) => c.rename?.status === 'done').length}) names a query the counter has, with its pattern`);
  // Fixtures: each breaks one rule in memory, on a small vocabulary this block supplies (so no edit of the real one can end the check), over two real files.
  await load('tokens/manifest.ts');
  const found = [];
  lineCount.get('tokens/manifest.ts').forEach((l, i) => { for (const w of l.match(/[a-z]{5,}/gi) ?? []) if (!found.some((f) => f.w.toLowerCase() === w.toLowerCase() || f.w.toLowerCase().includes(w.toLowerCase()) || w.toLowerCase().includes(f.w.toLowerCase()))) found.push({ w, e: `tokens/manifest.ts:${i + 1}` }); });
  const [first, second] = found; // two terms of the file, each named by a word on its own line
  const label = first.w, evidence = first.e;
  const base = { schemes: [{ id: 's' }], concepts: [
    { id: 'alpha', prefLabel: label, definition: 'a', scheme: 's', evidence: [evidence], rename: { status: 'in use, to be renamed', from: 'a', to: 'b', touches: [{ query: 'recipe (the word)', pattern: String(QUERIES['recipe (the word)']), total: 3, files: 1, byFolder: { kit: 3 } }] } },
    { id: 'beta', prefLabel: second.w, definition: 'b', scheme: 's', evidence: [second.e] },
  ] };
  const v = (fn) => { const d = structuredClone(base); fn(d); return [...vocabularyProblems(d, lines), ...vocabularyClosure(d, texts)]; };
  const one = (d) => d.concepts[0], two = (d) => d.concepts[1];
  const done = (d) => { one(d).rename = { status: 'done', from: 'a', to: 'b', touches: [{ query: 'recipe (the word)', pattern: String(QUERIES['recipe (the word)']), before: { total: 3, files: 1, byFolder: { kit: 3 } }, after: { total: 0, files: 0, byFolder: {} } }] }; };
  const drifted = (fn) => { const d = structuredClone(base); fn(d); return renameDrift(d, structuredClone(counted)); };
  // A touch the counter cannot count fails, and is not drift: its FAIL says why, and no stale line says totals moved.
  const failing = (fn) => { const d = structuredClone(base); fn(d); const c = structuredClone(counted), s = renameDrift(d, c); return s.length ? [`printed as stale, not a FAIL (${s.length} drift lines)`] : renameProblems(d, c); };
  const cases = [
    ['a small vocabulary that is well formed', v(() => {}), null],
    ['an id used twice', v((d) => { d.concepts.push({ ...structuredClone(two(d)), prefLabel: 'other label', altLabel: [] }); }), 'the id is used twice'],
    ['an id with a capital', v((d) => { one(d).id = 'Token-layer'; }), 'an id is lowercase words joined by hyphens'],
    ['a broader id that does not exist', v((d) => { one(d).broader = ['no-such-term']; }), 'broader names no-such-term'],
    ['a narrower id that does not exist', v((d) => { one(d).narrower = ['no-such-term']; }), 'narrower names no-such-term'],
    ['a replacedBy id that does not exist', v((d) => { one(d).deprecated = true; one(d).replacedBy = 'no-such-term'; }), 'replacedBy names no-such-term'],
    ['a label accepted by two terms', v((d) => { two(d).altLabel = [one(d).prefLabel.toUpperCase()]; }), 'is accepted by'],
    ['a retired label another term accepts', v((d) => { two(d).hiddenLabel = [one(d).prefLabel]; }), 'the retired label'],
    ['an evidence path that does not exist', v((d) => { one(d).evidence = ['docs/nowhere.md:3']; }), 'evidence docs/nowhere.md does not exist'],
    ['an evidence line that does not show the term', v((d) => { one(d).prefLabel = 'zzqx'; }), 'the file shows none of "zzqx"'],
    ['an evidence line that shows a retired label', v((d) => { one(d).prefLabel = 'zzqx'; one(d).hiddenLabel = [label.toUpperCase()]; }), null],
    ['an unknown field', v((d) => { one(d).synonyms = ['x']; }), 'unknown field synonyms'],
    ['a schema field the file lacks', v((d) => { one(d).schema = [{ file: 'kit/manifest.ts', field: 'Prop.nosuchfield' }]; }), 'kit/manifest.ts Prop has no field nosuchfield'],
    ['a closed value the file lacks', v((d) => { one(d).schema = [{ file: 'tokens/manifest.ts', field: 'TokenGroup.system', values: ['nosuchvalue'] }]; }), "has no value 'nosuchvalue'"],
    ['a schema type the file lacks', v((d) => { one(d).schema = [{ file: 'kit/manifest.ts', field: 'NoSuchType' }]; }), 'has no type NoSuchType'],
    ['a schema file other than the two', v((d) => { one(d).schema = [{ file: 'docs/registry.ts', field: 'x' }]; }), 'a term names a field of tokens/manifest.ts or kit/manifest.ts'],
    ['an undeclared scheme', v((d) => { one(d).scheme = 'other'; }), 'scheme other is not declared'],
    ['a missing definition', v((d) => { one(d).definition = ' '; }), 'needs a prefLabel and a definition'],
    ['no evidence', v((d) => { one(d).evidence = []; }), 'needs evidence'],
    ['a malformed rename', v((d) => { one(d).rename.touches[0].total = 'many'; }), 'a rename needs'],
    ['a rename total that has drifted', drifted(() => {}), `"recipe (the word)" counts have moved: the file says 3 in 1 files, the tree has ${counted['recipe (the word)'].total} in ${counted['recipe (the word)'].files} files`],
    ['a rename whose figures are the tree\'s', drifted((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)']); }), null],
    ['a rename by-folder figure that has drifted', drifted((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)'], { byFolder: { kit: 1 } }); }), 'counts have moved'],
    ['a rename query the counter does not have', failing((d) => { one(d).rename.touches[0].query = 'nothing'; }), 'is none of scripts/rename-counts.mjs'],
    ['a rename pattern that is not the query\'s', failing((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)'], { pattern: '/x/g' }); }), 'has pattern /x/g'],
    ['a done rename whose pattern is not the query\'s', failing((d) => { done(d); one(d).rename.touches[0].pattern = '/x/g'; }), 'has pattern /x/g'],
    ['a rename whose figures are the tree\'s has no problem', failing((d) => { Object.assign(one(d).rename.touches[0], counted['recipe (the word)']); }), null],
    // A done rename (L-009): before and after figures, held for shape and query, never recounted, so it prints no stale line.
    ['a done rename with its before and after figures', v((d) => { done(d); }), null],
    ['a done rename with no after figures', v((d) => { done(d); delete one(d).rename.touches[0].after; }), 'a rename needs'],
    ['a done rename that still has a status of in use', v((d) => { done(d); one(d).rename.status = 'in use, to be renamed'; }), 'a rename needs'],
    ['a rename with a status of its own', v((d) => { done(d); one(d).rename.status = 'half done'; }), 'a rename needs'],
    ['a done rename whose figures are not the tree\'s', drifted((d) => { done(d); }), null],
    ['a done rename whose query the counter does not have', failing((d) => { done(d); one(d).rename.touches[0].query = 'nothing'; }), 'is none of scripts/rename-counts.mjs'],
  ];
  const missed = cases.filter(([, problems, want]) => want === null ? problems.length : !problems.some((p) => p.includes(want))).map(([what, problems]) => `${what}: ${problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `docs/vocabulary.json: its shape, closure and rename rules each bite (${cases.length} fixtures, on a vocabulary of their own)`, missed.join(' | '));
}
// The word rules (D80): one meaning per word where a phrase can be found mechanically, in every entry file and every token manifest's `what` (guidance and layers), and the six closed axes
// of tokens/manifest.ts share no value. What it cannot read: a bare "layer", "level" or "tier" in prose (the work stack's "layer" is read in the files that describe the stack, below), the component kinds that share
// five words with the container levels (kit/manifest.ts KINDS).
{
  const axes = await import(at('tokens/manifest.ts'));
  const texts = [];
  for (const f of await entryFiles(diskFs)) texts.push([f, await read(f).catch(() => '')]);
  for (const g of groups) {
    for (const x of g.guidance ?? []) if (x.what) texts.push([`tokens/${g.id} ${x.tokens[0]}`, x.what]);
    for (const l of g.layers ?? []) texts.push([`tokens/${g.id} layer ${l.id}`, l.what]);
    for (const t of g.containers ?? []) texts.push([`tokens/${g.id} ${t.level}`, t.note]);
  }
  const real = wordRuleProblems(texts, axes);
  check(texts.length > 50 && !real.length, `the word rules hold in ${texts.length} texts (entry files, token manifests' what): "tier" only a space tier, "level" never a shadow's height, "layer" never a ground or a height; the six closed axes share no value and no relief or elevation takes another axis's word. Not read: a bare "layer", "level" or "tier" in prose (the next line reads "layer" in the files that describe the work stack), the kinds that share words with the levels`, real.slice(0, 6).join('; '));
  const w = (text) => wordRuleProblems([['fixture', text]], axes);
  const ax = (edit) => wordRuleProblems([], { ...axes, ...edit });
  const cases = [
    ['the token stack in tiers', w('One of the three tiers of the token stack.'), '"tier" is a space tier only'],
    ['a token tier', w('A Token Tier holds raw values.'), '"tier" is a space tier only'],
    ['a shadow level', w('The card casts at elevation level 2.'), '"level" is a container level only'],
    ['levels of elevation', w('Five levels of elevation.'), '"level" is a container level only'],
    ['a surface layer', w('A popover sits on the surface-layer.'), '"layer" never names a ground or a height'],
    ['Carbon\'s numbered layer', w('The card takes layer-01.'), '"layer" never names a ground or a height'],
    ['a relief named ground', ax({ RELIEFS: ['ground', 'flush'] }), 'the relief "ground" takes a word'],
    ['an elevation named overlay', ax({ ELEVATIONS: ['h0', 'overlay'] }), 'the elevation "overlay" takes a word'],
    ['a value of two axes', ax({ MATERIALS: ['flat', 'surface'] }), '"surface" is a value of both container level and material'],
    ['the accepted compounds', w('A cascade layer, a token layer, the top layer, a container level, a space tier and the three layers of the token stack.'), null],
  ];
  const missed = cases.filter(([, problems, want]) => (want === null ? problems.length : !problems.some((p) => p.includes(want)))).map(([what, problems]) => `${what}: ${problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `the word rules each bite (${cases.length} fixtures)`, missed.join(' | '));
}
// The work stack's word (D80, L-067): in the entry files that describe the stack and in scripts/stack.mjs's comments and messages (`scriptWords`: never its code, where `q.layers` is a field),
// every "layer" takes its compound: a stack layer, a kit layer, a token layer, a cascade layer, the top layer, a shadow's layers. The agents (.claude/agents/) are not read: they are outside L-067's scope.
{
  const STACK_TEXTS = ['CLAUDE.md', '.claude/CLAUDE.md', '.claude/skills/build-loop/SKILL.md', '.claude/skills/build-loop/briefs.md', 'docs/loops/README.md', 'prototypes/CLAUDE.md', 'scripts/CLAUDE.md'];
  const texts = [];
  for (const f of STACK_TEXTS) texts.push([f, await read(f).catch(() => '')]);
  texts.push(['scripts/stack.mjs', scriptWords(await read('scripts/stack.mjs').catch(() => ''))]);
  const real = bareLayerProblems(texts);
  check(texts.every(([, t]) => t.length > 100) && !real.length, `the work stack's word: every "layer" in ${STACK_TEXTS.length} entry files and scripts/stack.mjs's comments and messages takes its compound (a stack layer, a kit layer, a token layer, a cascade layer; D80)`, real.slice(0, 6).join(' | '));
  const b = (text) => bareLayerProblems([['fixture', text]]);
  const cases = [
    ['a bare layer', b('If so it is a layer, not a lane.'), 1],
    ['the layer stack', b('`docs/loops/stack/` holds the layer stack.'), 1],
    ['a layer\'s possessive', b('A layer\'s state: queued or done.'), 1],
    ['Layers at the start of a line', b('Layers, lowest first: tokens, kit/core.'), 1],
    ['the compounds', b('A stack layer, two stack layers, a kit layer, the kit layers\' entries, a token layer, a cascade layer, the top-layer, @layer kit, a shadow\'s contact layer, a layer of the stack and the three layers of the token stack.'), 0],
    ['code and quotes', b('The `layers` field, `--layer-x`, and "layer" as a word.'), 0],
    ['a message in a script', bareLayerProblems([['fixture.mjs', scriptWords("die(`no layer ${id}`);")]]), 1],
    ['a comment in a script', bareLayerProblems([['fixture.mjs', scriptWords('const a = 1; // every layer in order')]]), 1],
    ['a field in a script\'s code, and a nested template', bareLayerProblems([['fixture.mjs', scriptWords("const n = q.layers.length; log(`a ${q.layers.map((l) => `${l.id}`).join()} stack layer`);")]]), 0],
  ];
  const missed = cases.filter(([, ps, n]) => ps.length !== n).map(([what, ps, n]) => `${what}: ${ps.length} problems, expected ${n}${ps.length ? `: ${ps[0]}` : ''}`);
  check(!missed.length, `the work stack's word rule bites (${cases.length} fixtures: a bare layer, the layer stack, a possessive, a capital, the compounds, code and quotes, a script's message, comment and code)`, missed.join(' | '));
}

section('entry files');
{
  const budget = /(\d+) non-blank lines per entry file, (\d+) words per line/.exec(await read('CLAUDE.md'));
  check(!!budget, 'CLAUDE.md states the budget for entry files', 'the Learning section must say "N non-blank lines per entry file, M words per line"');
  const [maxLines, maxWords] = budget ? [+budget[1], +budget[2]] : [0, 0];
  for (const l of await budgetLines(diskFs, maxLines, maxWords)) check(l.ok, l.what, l.detail);
}

// ---- browser: the kit's suite, the manifests against the live classes, and the jig ----
/** A page's own native control may sit in these kit elements and no others: the layout-only ones, from the registry. Layout-only (validate.mjs `layoutOnly`): kinds field, group, surface or page,
 *  and none of control, form-control, part or option; `form-control` follows the base (UIFormElement, UITextElement, UIToggleElement). Derived, so a new component is judged by its manifest. */
const NATIVE_SELECTOR = 'input, select, textarea, button';
const LAYOUT_TAGS = new Set(list.filter((c) => layoutOnly(c.kinds)).map((c) => c.tag)); // from each manifest's kinds
/** The native elements a kit component makes, the named exceptions to D22: ui-button's hidden submit, and ui-upload's created, hidden file input (D57). Each sits directly in its component. */
const MADE_NATIVE = [{ tag: 'button', type: 'submit', in: 'ui-button', created: false }, { tag: 'input', type: 'file', in: 'ui-upload', created: true }];
/** Whether a native element found inside a ui-* element is one of MADE_NATIVE: { tag, created, type, hidden, directIn }. */
const madeNative = (x) => MADE_NATIVE.some((m) => x.tag === m.tag && x.type === m.type && x.hidden && x.directIn === m.in && (!m.created || x.created));
/** The faults among the native elements found inside ui-* elements (each { tag, created, type, hidden, directIn, chain }, chain the ui-* tags above it, outermost first):
 *  inControl, a page's native control (not a button) in a kit element that is not layout-only; strays, any native element that is neither a page's in layout-only elements only nor one of MADE_NATIVE. */
function nativeFaults(nativeEls, layoutTags) {
  const inControl = nativeEls.filter((x) => !madeNative(x) && x.tag !== 'button' && x.chain.some((t) => !layoutTags.has(t))).map((x) => `${x.tag} in ${x.chain.join(' > ')}`);
  const strays = nativeEls.filter((x) => !((!x.created && x.chain.every((t) => layoutTags.has(t))) || madeNative(x))).map((x) => `${x.tag}${x.created ? ' (made by a component)' : ''}${x.type ? `[type=${x.type}]` : ''}${x.hidden ? ' (hidden)' : ''} in ${x.chain.join(' > ')}`);
  return { inControl, strays };
}
// The native-element rule (nativeFaults) on fixtures: each named exception passes, and a native control just off it fails.
{
  const layout = new Set(['ui-field']);
  const el = (o) => ({ tag: 'input', created: true, type: 'file', hidden: true, directIn: 'ui-upload', chain: ['ui-upload'], ...o });
  const cases = [
    ['ui-upload\'s created, hidden file input', el({}), false],
    ['ui-button\'s hidden submit', el({ tag: 'button', type: 'submit', directIn: 'ui-button', chain: ['ui-button'] }), false],
    ['a page\'s input in a ui-field', el({ created: false, type: null, hidden: false, directIn: 'ui-field', chain: ['ui-field'] }), false],
    ['a created text input in ui-upload', el({ type: 'text' }), true],
    ['a created file input that is drawn', el({ hidden: false }), true],
    ['a created file input in another component', el({ directIn: 'ui-input', chain: ['ui-input'] }), true],
    ['a created file input in a wrapper inside ui-upload', el({ directIn: 'span', chain: ['ui-upload'] }), true],
    ['an author\'s hidden file input in ui-upload', el({ created: false }), true],
  ];
  const wrong = cases.filter(([, x, bad]) => { const f = nativeFaults([x], layout); return (f.inControl.length + f.strays.length > 0) !== bad || (bad && !f.strays.length); }).map(([what, , bad]) => `${what}: ${bad ? 'passed' : 'failed'}`);
  check(!wrong.length, `kit: the native-element rule allows ui-button's hidden submit and ui-upload's hidden file input by name, and fails on any other (${cases.length} fixtures)`, wrong.join('; '));
}
/** The role each text control exposes, on its text part. */
const TEXT_ROLES = { 'ui-input': 'textbox', 'ui-number': 'spinbutton', 'ui-textarea': 'textbox', 'ui-slider': 'slider', 'ui-select': 'combobox' };
/** What a page's ui-input, ui-number, ui-textarea, ui-slider and ui-select elements expose as an accessible tree, and the native controls inside any ui-* element (a text control's role is on its text part; a slider and a select are their own role, read from their internals).
 *  One not on screen (a hidden tab, a hidden box) is copied into view and read there: ariaSnapshot() is empty for what is not rendered.
 *  For the slider and the select, Chromium (a CDP session passed as `cdp`) reads the browser's real accessibility tree: role, name, and not ignored. Firefox and WebKit have no CDP, so there the element is read instead: its internals role, no role attribute over it, no aria-hidden on it or above it, and a name by the accname order (aria-labelledby text, then aria-label, then label text). A name that comes only from `title` is refused in every engine. */
async function inputsOf(page, cdp = null) {
  const tags = Object.keys(TEXT_ROLES);
  const found = await page.evaluate(({ tags, NATIVE_SELECTOR }) => {
    const boxes = [...document.querySelectorAll(tags.join(', '))];
    document.getElementById('probe-host')?.remove();
    const host = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'probe-host' }));
    host.style.cssText = 'position:fixed;left:0;top:0;width:300px;font-size:14px';
    let copies = 0;
    const hiddenFromAt = [];
    boxes.forEach((box, i) => {
      const visible = box.checkVisibility({ visibilityProperty: true });
      if (visible && box.closest('[aria-hidden="true"]')) hiddenFromAt.push(i);
      const shown = visible && !box.closest('[aria-hidden="true"]');
      if (shown) { box.setAttribute('data-probe', String(i)); return; }
      const copy = box.cloneNode(true);
      copy.removeAttribute('id'); copy.removeAttribute('hidden'); copy.setAttribute('data-probe', String(i));
      host.appendChild(copy); copies++;
    });
    // Every ui-* element, and every native interactive element that sits inside one, with the ui-* elements above it (outermost first).
    // What those are is judged outside the page, against the registry.
    const ui = [...document.querySelectorAll('*')].filter((el) => el.localName.startsWith('ui-') && !el.closest('#probe-host')).length;
    const nativeEls = [...document.querySelectorAll(NATIVE_SELECTOR)].filter((el) => !el.closest('#probe-host')).map((el) => {
      const chain = []; for (let up = el.parentElement; up; up = up.parentElement) if (up.localName.startsWith('ui-')) chain.unshift(up.localName);
      return { tag: el.localName, created: el.hasAttribute('data-created'), type: el.getAttribute('type'), hidden: el.hidden && !el.checkVisibility(), directIn: el.parentElement?.localName ?? null, chain };
    }).filter((x) => x.chain.length);
    return { n: boxes.length, copies, ui, nativeEls, hiddenFromAt };
  }, { tags, NATIVE_SELECTOR });
  await page.waitForTimeout(100);
  const problems = [];
  for (let i = 0; i < found.n; i++) {
    const locator = page.locator(`[data-probe="${i}"]`).first();
    const tag = await locator.evaluate((el) => el.localName), role = TEXT_ROLES[tag];
    if (role === 'slider' || role === 'combobox') {
      // The slider and the select are their own role, set through ElementInternals; Playwright's accessibility snapshot reads only attributes and tags, so it shows nothing for them.
      // Chromium: read the real tree. Elsewhere: read the element.
      const own = await locator.evaluate((el) => {
        const text = (node) => (node?.textContent ?? '').trim();
        const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)).filter(Boolean);
        const name = (ids.length ? ids.map(text).join(' ').trim() : '') || (el.getAttribute('aria-label') ?? '').trim() || [...(el.labels ?? [])].map(text).join(' ').trim();
        return { role: el.internals?.role ?? null, override: el.getAttribute('role'), name, title: el.getAttribute('title') };
      });
      const faults = [];
      if (cdp) {
        const { result } = await cdp.send('Runtime.evaluate', { expression: `document.querySelector('[data-probe="${i}"]')` });
        const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
        const node = nodes?.[0];
        if (!node || node.ignored || node.role?.value !== role) faults.push(`the browser's tree says ${node?.ignored ? 'ignored' : JSON.stringify(node?.role?.value ?? null)}, not ${role}`);
        else if (!String(node.name?.value ?? '').trim()) faults.push('the browser gives it no name');
      }
      // The browser may name a control from its title attribute, which is a tooltip and not a label. The name must come from aria-labelledby, aria-label or a label (read from the element in every engine).
      if (!own.name) faults.push(`no name from aria-labelledby, aria-label or label text${own.title ? ` (title ${JSON.stringify(own.title)} does not count)` : ''}`);
      if (!cdp) {
        if (own.role !== role) faults.push(`role ${JSON.stringify(own.role)}`);
        if (own.override !== null && own.override !== role) faults.push(`a role attribute ${JSON.stringify(own.override)} overrides it`);
      }
      if (found.hiddenFromAt.includes(i)) faults.push('aria-hidden on it or above it');
      if (faults.length) problems.push(`${tag} ${i}: ${faults.join(', ')}`);
      continue;
    }
    const snapshot = (await locator.ariaSnapshot()).trim();
    // An affix, a key hint or a nested button shows as text or a button beside it; the box must hold exactly one control of its role, and it must be named.
    const boxes = snapshot.split('\n').filter((line) => new RegExp(`^- ${role}\\b`).test(line));
    if (boxes.length !== 1 || !new RegExp(`^- ${role} "[^"]+"(?::.*)?$`).test(boxes[0])) problems.push(`${tag} ${i}: ${JSON.stringify(snapshot)}`);
  }
  await page.evaluate(() => { document.getElementById('probe-host')?.remove(); document.querySelectorAll('[data-probe]').forEach((b) => b.removeAttribute('data-probe')); });
  // A native control a page wrote may sit in layout-only kit elements; in any other it is a fault (D22). A part a component made carries data-created (kit/core/element.js): the native things it may make are MADE_NATIVE, by name.
  const { inControl, strays } = nativeFaults(found.nativeEls, LAYOUT_TAGS);
  delete found.nativeEls;
  return { ...found, problems, inControl, strays };
}

/** Three frames: a page that measures in requestAnimationFrame has finished. */
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
/** A real drag along a slider, with the mouse: press at one share of its width, move through the middle, release at the other. Throws when it is missing or off screen; the button is let up either way. */
async function dragAlong(page, selector, from, to) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded({ timeout: 3000 });
  const box = await el.boundingBox();
  if (!box) throw new Error(`${selector} has no box`);
  const y = box.y + box.height / 2, x = (share) => box.x + box.width * share;
  let down = false;
  try {
    await page.mouse.move(x(from), y);
    await page.mouse.down(); down = true;
    await page.mouse.move(x((from + to) / 2), y, { steps: 3 });
    await page.mouse.move(x(to), y, { steps: 3 });
  } finally { if (down) await page.mouse.up(); }
}
/** The longest a browser's kit suite may take, in ms. See scripts/CLAUDE.md for how it was picked. */
// The kit part's bounds catch a hang, not a slow suite: the suite grows with every component. The page is stalled when no test starts for SUITE_STALL_MS (the slowest test takes about 4s);
// the checks that follow the suite on that page have SUITE_BOUND_MS; and the whole part has SUITE_CAP_MS, for a page that keeps starting tests and never ends (a test that reloads it).
const SUITE_BOUND_MS = 60000, SUITE_STALL_MS = 20000, SUITE_CAP_MS = 300000;
// The kit suite runs in SUITE_SHARDS pages per engine, each its own context, each a contiguous run of kit/test/suite.js's FILES (`?only=`), so the merged results are in the unsplit order. The default is a third of the cores
// (the three engines run at once), 1 to 3; SUITE_SHARDS=1 runs the one page of before. A --only run is never split.
const SUITE_SHARDS = Math.max(1, Math.min(8, Number(process.env.SUITE_SHARDS) || Math.min(3, Math.floor(cpus().length / 3))));
const suiteFiles = async () => { const text = await read('kit/test/suite.js'); return [...text.slice(text.indexOf('export const FILES = ['), text.indexOf('];', text.indexOf('export const FILES = [')) ).matchAll(/'([^']+)'/g)].map((m) => m[1]); };
/** Seconds the slow test files take (Chromium, on a loaded machine), measured with a stopwatch round each `import` in kit/test/suite.js; the rest of the 100 files average 0.4. The split is only as even as these are: a stale figure costs time, never a result. */
const FILE_SECONDS = { carousel: 18, 'hover-card': 11, tooltip: 9, beforechange: 8, select: 8, 'block-index': 5, 'hover-press': 5, 'block-command': 4, listbox: 4, 'date-picker': 4, combobox: 4, menu: 3, button: 3, popover: 3 };
/** `files` in `n` contiguous runs of near equal cost: concatenating the runs' results gives the one page's order. Each cut falls after the file whose running cost is nearest its share of the total. */
const shardsOf = (files, n) => {
  const sums = []; files.reduce((run, f) => { sums.push(run + (FILE_SECONDS[f] ?? 0.4)); return sums.at(-1); }, 0);
  const cuts = [];
  for (let k = 1; k < Math.min(n, files.length); k++) {
    const lo = (cuts.at(-1) ?? -1) + 1, hi = files.length - 1 - (Math.min(n, files.length) - k); // the last file of run k: one past the last cut at least, and room for the runs after it
    let best = lo; for (let j = lo; j <= hi; j++) if (Math.abs(sums[j] - sums.at(-1) * k / n) < Math.abs(sums[best] - sums.at(-1) * k / n)) best = j;
    cuts.push(best);
  }
  return [...cuts, files.length - 1].map((end, i) => files.slice(i ? cuts[i - 1] + 1 : 0, end + 1));
};
/** The longest the demo and the jig may take together on one engine, in ms. */
const PAGES_BOUND_MS = 180000;
const first = (e) => String(e?.message ?? e).split('\n')[0];
const TIMED_OUT = Symbol('timed out');
/** Races work against a timer on this side: a page that hangs never answers Playwright, so no call on it can be trusted to return. The work is left running and its late failure is ignored.
 *  Resolves to undefined when the work finished, TIMED_OUT when the bound fired, or { error } when any call inside the work rejected (a goto that timed out, a page that closed): no rejection escapes, so the caller can fail the one engine and go on. */
const bounded = async (work, ms) => {
  let timer;
  try { return await Promise.race([work.then(() => undefined, (error) => ({ error })), new Promise((r) => { timer = setTimeout(() => r(TIMED_OUT), ms); })]); }
  finally { clearTimeout(timer); work.catch(() => {}); }
};
/** Trusted input for a test page: synthetic events are not trusted and some engines ignore them. Steps: {type}, {press}, {keydown|keyup: key}, {down|move|up|click: [x, y]}, {release: true}.
 *  {keydown} holds a key (a Playwright key name: 'Shift', 'Space') until its {keyup}. A test that fails between a down and its up leaves the button or the key pressed (WebKit then fails the next pointer test too):
 *  the step {release: true} lets up the button and every key still held, and the suite sends it before each test. */
const exposeDrive = async (page, env = null) => {
  let held = false;
  const keys = new Set();
  // WebKit's test mouse has landed far off its coordinates while the session was locked (docs/STATE.md, Not verified), and three full checks were red on its pointer lines with the cause unseen (L-257).
  // With `env` (the engine's pointer record, see pointerEnv) every pointer step is followed by a read of where the page saw the mouse: the page keeps the last mouse event's position in window.__pointer.
  // A landing off by more than a pixel is sent again, up to three times, 100ms apart, and counted in env.resent; one that still lands off is recorded in env.faults. Nothing is thrown: the test then passes or fails on its own,
  // and a failed line of the engine says in its detail what the record holds (pointerNote), so a pointer line red by the environment is told from one red by the kit.
  if (env) await page.addInitScript(() => { const p = window.__pointer = [NaN, NaN]; for (const t of ['mousemove', 'mousedown', 'mouseup']) window.addEventListener(t, (e) => { p[0] = e.clientX; p[1] = e.clientY; }, true); });
  let dragFramed = false; // a drag that began over a frame: the frame holds the mouse until its up, so a step after it (even one over the page's <html>) is not read either
  const moveTo = async (xy, ending = false, opening = false) => {
    await page.mouse.move(...xy);
    if (!env) return;
    if (dragFramed) { env.framed++; if (ending) dragFramed = false; return; }
    // The page's own mouse listener sees nothing of an event that lands in an iframe (each frame has its window): a step over a frame is counted as not read, never as a miss.
    const framed = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'IFRAME', xy).catch(() => undefined);
    if (framed === undefined) return;
    if (framed) { env.framed++; if (opening) dragFramed = true; return; }
    env.checked++;
    let saw = null;
    for (let i = 0; i < 4; i++) {
      saw = await page.evaluate(() => window.__pointer?.slice() ?? null).catch(() => undefined);
      if (saw === undefined) return; // the page is gone or navigating: nothing to read
      if (saw && Math.abs(saw[0] - xy[0]) <= 1 && Math.abs(saw[1] - xy[1]) <= 1) { if (i) env.resent++; return; }
      if (i < 3) { await new Promise((r) => setTimeout(r, 100)); await page.mouse.move(...xy); }
    }
    env.faults.push({ at: Date.now() - env.start, sent: xy, saw, locked: env.lockedNow() });
  };
  await page.exposeFunction('drive', async (steps) => {
    for (const s of steps) {
      if ('release' in s) { if (held) { held = false; await page.mouse.up(); } dragFramed = false; for (const k of [...keys].reverse()) { keys.delete(k); await page.keyboard.up(k); } continue; }
      if ('keydown' in s) { await page.keyboard.down(s.keydown); keys.add(s.keydown); }
      else if ('keyup' in s) { await page.keyboard.up(s.keyup); keys.delete(s.keyup); }
      else if ('type' in s) await page.keyboard.type(s.type);
      else if ('press' in s) await page.keyboard.press(s.press);
      else if ('down' in s) { await moveTo(s.down, false, true); await page.mouse.down(); held = true; }
      else if ('move' in s) await moveTo(s.move);
      else if ('up' in s) { await moveTo(s.up, true); await page.mouse.up(); held = false; dragFramed = false; }
      else if ('click' in s) { await moveTo(s.click); await page.mouse.down(); await page.mouse.up(); }
      else throw new Error(`drive: unknown step ${JSON.stringify(s)}`);
    }
  });
};
/** The record of one engine's pointer: how many steps were read back, how many were sent again, the ones that never landed, and whether the macOS session was locked during the run
 *  (read when asked, and every 2s). Only WebKit keeps one: it is the engine whose test mouse the session's state reaches. `screenLocked` reads the session's plist (below). */
const pointerEnv = (readLock) => {
  const env = { start: Date.now(), checked: 0, framed: 0, resent: 0, faults: [], lockedAtMs: null, timer: null, lockedNow: () => { const l = readLock(); if (l && env.lockedAtMs === null) env.lockedAtMs = Date.now() - env.start; return l; } };
  env.timer = setInterval(() => { env.lockedNow(); }, 2000); env.timer.unref();
  return env;
};
/** What a failed WebKit line says about its pointer, added to its detail: whether the test mouse landed where it was sent and whether the session locked during the run. Said even when clean, so a failure with
 *  a clean record reads as the kit's or the test's, not the environment's. */
const pointerNote = (env) => {
  if (!env) return '';
  const locked = env.lockedNow(), at = (ms) => `${(ms / 1000).toFixed(0)}s`;
  const lock = env.lockedAtMs === null ? 'the macOS session stayed unlocked' : `the macOS session was locked ${locked ? 'and still is' : 'during the run'} (first seen ${at(env.lockedAtMs)} in): the pointer lines of this run are not trustworthy, unlock the screen and run the check again`;
  const f = env.faults[0];
  return ` [the test mouse, read back after each step: ${env.checked} steps${env.framed ? ` (${env.framed} over a frame, not read)` : ''}, ${env.resent} sent again, ${env.faults.length} never landed${f ? ` (first at ${at(f.at)}: sent ${f.sent.map(Math.round)}, the page saw ${f.saw ? f.saw.map(Math.round) : 'none'})` : ''}; ${lock}]`;
};
/** The longest the page of the reach lines may take to load, and the longest one component's measuring may take, in ms. There is no bound on the whole part: a new component adds time, not a limit. */
const REACH_BOUND_MS = 20000;
/** What a reach case sets on a name, chosen by the name's suffix, first match wins. A radius takes 7px, not 3px: the nested radius is 3px at every size, so 3px would change nothing. */
const sentinel = (n) => (/-radius$/.test(n) ? '7px' : /-corner-shape$/.test(n) ? 'bevel' : /-focus-ring$/.test(n) ? '3px dotted rgb(1, 2, 3)' : /-(bg|fg|color|fill)$/.test(n) ? 'rgb(1, 2, 3)' : /-opacity$/.test(n) ? '0.5' : /-font-weight$/.test(n) ? '900' : /-text-transform$/.test(n) ? 'lowercase' : /-duration$/.test(n) ? '0.5s' : /-easing$/.test(n) ? 'linear' : /-font$/.test(n) ? 'serif' : /-shadow$/.test(n) ? '0px 0px 0px 3px rgb(1, 2, 3)' : /-filter$/.test(n) ? 'blur(3px)' : /-rim$/.test(n) ? 'linear-gradient(rgb(1, 2, 3), rgb(1, 2, 3)) border-box,' : '3px');
/** Closes a browser in at most 10s. A close that does not return is left behind: the check ends with process.exit, and Playwright ends the browsers it launched then. */
/** The routes every context of the check shares: Google Fonts' stylesheet is answered empty and noted (tokens/fonts.css), its font files refused, and the icon CDN answered with one glyph, so the check stays off the network. */
const routeOffline = async (context, fontsAsked, iconAsked) => {
  await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.googleapis\.com\//i, (r) => { fontsAsked.push(r.request().url()); return r.fulfill({ contentType: 'text/css', body: '' }); });
  await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.gstatic\.com\//i, (r) => r.abort());
  // ui-icon loads icons from a CDN at run time. The check stays off the network: it answers each such request itself and notes what was asked.
  await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => { iconAsked(r.request().url()); return r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M0,0H256V256H0Z"/></svg>' }); });
};
const closeBrowser = async (browser) => {
  let timer;
  await Promise.race([browser.close().catch(() => {}), new Promise((r) => { timer = setTimeout(r, 10000); })]);
  clearTimeout(timer);
};

/** The kit rules that paint a rim: those whose background layers a `--_…-rim` over a ground. { file, selector, plain, drops }: `plain` the selector with no pseudo-element or state a resting element lacks, `drops` the same sheet's selectors that set a background with no rim. */
const RIM_RULES = [];
for (const dir of ['components', 'patterns', 'blocks', 'shells']) for (const e of (await readdir(at(`kit/${dir}`), { recursive: true })).filter((f) => f.endsWith('.css')).sort()) {
  const file = `kit/${dir}/${e.split('\\').join('/')}`, rules = cssRules((await read(file)).replace(/\/\*[\s\S]*?\*\//g, '')).filter((r) => r.selector);
  const grounds = rules.flatMap((r) => r.decls.filter(([k]) => k === 'background').map(([, v]) => ({ selector: r.selector, rim: /var\(\s*--_[\w-]+-rim\s*,\s*\)/.test(v) })));
  const drops = grounds.filter((g) => !g.rim && !/::/.test(g.selector)).map((g) => g.selector);
  for (const g of grounds) if (g.rim) RIM_RULES.push({ file, selector: g.selector, plain: g.selector.replace(/\[open\]|:popover-open/g, ''), drops });
}
/** Markup for the rim rules no example reaches. */
const RIM_MARKUP = [...['', ' size="sm"'].flatMap((s) => ['', ' variant="primary"'].map((v) => `<ui-button${s}${v}>A</ui-button>`)), '<ui-card level="dialog"></ui-card>'];

const partial = !!onlyArg;
let only = null, onlyFiles = [];
if (partial) {
  const files = (await readdir(at('kit/test'))).filter((f) => f.endsWith('.test.js')).map((f) => f.slice(0, -'.test.js'.length));
  const keys = [...elementsFrom(layerData).filter((e) => e.layer !== 'components').map((e) => e.key), ...patternItemsFrom(layerData.patterns).map((r) => r.key)];
  const unknown = onlyArg.filter((n) => !files.includes(n) && !list.some((c) => c.id === n) && !keys.includes(n) && n !== 'pages' && n !== 'site');
  if (!onlyArg.length || unknown.length) { console.log(`--only ${onlyArg.join(',')}: ${onlyArg.length ? `unknown ${unknown.join(', ')}` : 'names nothing'}. A name is a component id (kit/components/registry.ts), a block's, shell's or private component's tag, pattern-<id>, a file kit/test/<name>.test.js, pages (the demo and the jig), or site.`); process.exit(2); }
  only = new Set(onlyArg);
  onlyFiles = onlyArg.filter((n) => files.includes(n));
}
/** Whether a partial run names this item: a component by its id, anything else by its key (a tag, pattern-<id>); a private component also when its owner's tag is named. */
const named = (x) => !only || (x.layer === 'components' ? only.has(x.id) : only.has(x.key) || (x.layer === 'private' && only.has(`${x.owner.split('/')[0].slice(0, -1)}-${x.owner.split('/')[1]}`)));
const layerEls = elementsFrom(layerData), layerPatterns = patternItemsFrom(layerData.patterns);
/** Each tag's define file, from the root: what a frame imports for a tag in an example. */
const defineOf = Object.fromEntries(layerEls.map((e) => [e.tag, e.define]));
if (!process.argv.includes('--static')) {
  section(partial ? 'browser (partial: --only)' : 'browser');
  let pw;
  for (const from of ['playwright', '/opt/npm-tools/node_modules/playwright/index.js']) { try { pw = await import(from); break; } catch { /* next */ } }
  const engines = pw?.default ?? pw;
  if (!engines) { console.log('cannot run the browser checks: Playwright is not installed (npm install, then npx playwright install)'); process.exit(fails.length ? 1 : 2); }
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  // The server's root is the site, generated from the source at each request (scripts/serve.mjs): the same text the build writes.
  {
    const root = await fetch(`${base}/`).then(async (r) => ({ status: r.status, type: r.headers.get('content-type') ?? '', body: await r.text() })).catch((error) => ({ status: 0, type: '', body: String(error) }));
    // The one difference by design (L-056, D71): the built file carries ICONS_REGISTERED, the page it publishes may fetch no icon; the dev server's site does not, so it loads a missing icon.
    const built = ((await diskFs.read('site/dist/site.html')) ?? '').replace(`\n${ICONS_REGISTERED}`, '');
    check(root.status === 200 && /^text\/html/.test(root.type) && root.body === built, 'serve: the root answers with the site, generated from the source (the build\'s file less its registered-icons line)',
      root.status !== 200 ? `GET / answered ${root.status}: ${root.body.slice(0, 300)}` : root.body === built ? `its content type is "${root.type}"` : 'GET / differs from site/dist/site.html less its registered-icons line: freshPage() in scripts/serve.mjs no longer calls what the build calls');
  }
  // `npm run serve` (live) answers the built demo and jig from the source at each request, as the build would write them (D63); check's own server reads what its build wrote. A fixture's generator shows which answers.
  {
    const get = (b, path) => fetch(`${b}${path}`).then(async (r) => ({ status: r.status, body: await r.text() })).catch((error) => ({ status: 0, body: String(error) }));
    const liveBad = [];
    const live = await serve(0, { live: true }), liveBase = `http://127.0.0.1:${live.address().port}`;
    for (const path of Object.keys(LIVE)) { const got = await get(liveBase, path), want = ((await diskFs.read(path.slice(1))) ?? '').replace(`\n${ICONS_REGISTERED}`, ''); if (got.status !== 200 || got.body !== want) liveBad.push(`the live server's ${path} (${got.status}) is not what the build wrote${got.status !== 200 ? `: ${got.body.slice(0, 200)}` : ''}`); }
    live.close();
    const fake = (fn) => Promise.resolve(`made by ${fn}`);
    const liveFix = await serve(0, { live: true, fresh: fake }), plainFix = await serve(0, { fresh: fake });
    for (const [path, fn] of Object.entries(LIVE)) {
      if ((await get(`http://127.0.0.1:${liveFix.address().port}`, path)).body !== `made by ${fn}`) liveBad.push(`a live server with a fixture generator does not answer ${path} from it`);
      if ((await get(`http://127.0.0.1:${plainFix.address().port}`, path)).body === `made by ${fn}`) liveBad.push(`check's server answers ${path} from a generator, not from its build`);
    }
    if ((await get(`http://127.0.0.1:${plainFix.address().port}`, '/')).body !== 'made by siteHtml') liveBad.push('the root is not generated at each request');
    liveFix.close(); plainFix.close();
    check(!liveBad.length, `serve: run as npm run serve, ${Object.keys(LIVE).join(' and ')} answer from the source at each request, as the build writes them; check's server reads its build; fixtures`, liveBad.join('; '));
  }
  // WebKit's test mouse lands far off its coordinates while the macOS session is locked, and its suite then hangs (docs/STATE.md, Not verified):
  // the lock is read from the session's own record and that engine fails at once, saying why, instead of a timeout that names a test.
  const screenLocked = (plist) => /<key>CGSSessionScreenIsLocked<\/key>\s*<true\/>/.test(plist);
  check(screenLocked('<key>CGSSessionScreenIsLocked</key>\n\t\t\t<true/>') && !screenLocked('<key>CGSSessionScreenIsLocked</key>\n\t\t\t<false/>') && !screenLocked('<key>CGSSessionOnConsoleKey</key>\n\t\t\t<true/>'),
    'browser: the locked-screen reading tells a locked session from an unlocked one and from another true key (fixtures)', 'screenLocked() in scripts/check.mjs misreads its fixtures');
  // The pointer's read-back (exposeDrive, L-257), on a stand-in page whose mouse lands where a script says: a landing off is sent again and counted, one that never lands is a fault, a lock is said, a clean run says it was clean.
  {
    const run = async (landings, steps, lockReads = [false], framed = false) => {
      let sentCount = 0, drive = null;
      const page = { addInitScript: async () => {}, exposeFunction: async (n, f) => { drive = f; }, mouse: { move: async () => { sentCount++; }, down: async () => {}, up: async () => {} }, evaluate: async (fn, arg) => (arg ? (Array.isArray(framed) ? framed.shift() : framed) : landings.length > 1 ? landings.shift() : landings[0]) };
      const reads = [...lockReads], env = pointerEnv(() => reads.shift() ?? reads.at(-1) ?? false); clearInterval(env.timer);
      await exposeDrive(page, env);
      await drive(steps);
      return { env, sentCount, note: pointerNote(env) };
    };
    const right = await run([[10, 20]], [{ move: [10, 20] }]);
    const late = await run([[0, 0], [0, 0], [10.4, 19.6]], [{ click: [10, 20] }]);
    const lost = await run([[300, 300]], [{ down: [10, 20] }, { up: [10, 20] }]);
    const gone = await run([undefined], [{ move: [10, 20] }]);
    const locked = await run([[10, 20]], [{ move: [10, 20] }], [true]);
    const over = await run([[300, 300]], [{ down: [10, 20] }, { move: [30, 40] }, { up: [30, 40] }], [false], true);
    // a drag that starts over a frame and ends over the page's <html>: the move and the up are the frame's, so framed, not never-landed; the next drag is read again
    const dragOut = await run([[300, 300]], [{ down: [10, 20] }, { move: [30, 40] }, { up: [30, 40] }, { click: [5, 5] }], [false], [true, false, false, false]);
    // a drag over a frame ended by `release` (no up step): the clicks after it are read again, not counted as the frame's
    const rel = await run([[300, 300]], [{ down: [10, 20] }, { release: true }, { click: [5, 5] }, { click: [6, 6] }, { click: [7, 7] }], [false], [true, false, false, false]);
    const none = await exposeDrive({ addInitScript: async () => { throw new Error('read back without a record'); }, exposeFunction: async () => {}, mouse: {} }, null).then(() => true, () => false);
    check(right.env.checked === 1 && right.env.resent === 0 && !right.env.faults.length && right.sentCount === 1 && /1 steps, 0 sent again, 0 never landed/.test(right.note) && /stayed unlocked/.test(right.note)
      && late.env.resent === 1 && !late.env.faults.length && late.sentCount === 3 && lost.env.faults.length === 2 && lost.env.checked === 2 && /2 never landed \(first at \ds: sent 10,20, the page saw 300,300\)/.test(lost.note) && lost.sentCount === 8
      && gone.env.checked === 1 && !gone.env.faults.length && gone.sentCount === 1
      && over.env.framed === 3 && over.env.checked === 0 && !over.env.faults.length && over.sentCount === 3 && /3 over a frame, not read/.test(over.note)
      && dragOut.env.framed === 3 && dragOut.env.checked === 1 && dragOut.env.faults.length === 1
      && rel.env.framed === 1 && rel.env.checked === 3 && rel.env.faults.length === 3 &&
      locked.env.lockedAtMs !== null && /locked .*unlock the screen and run the check again/.test(locked.note) && none,
      'browser: the pointer read-back sends a mouse that landed off again and counts it, records one that never lands, reads nothing of a page that is gone or of a step over a frame, and says in a failed line whether the session locked (fixtures)',
      `right ${JSON.stringify([right.env.checked, right.env.resent, right.env.faults.length, right.sentCount])}, late ${JSON.stringify([late.env.resent, late.env.faults.length, late.sentCount])}, lost ${JSON.stringify([lost.env.faults.length, lost.env.checked, lost.sentCount, lost.note])}, gone ${JSON.stringify([gone.env.checked, gone.sentCount])}, locked ${locked.note}: exposeDrive and pointerNote in scripts/check.mjs misread their fixtures`);
  }
  const readLock = () => process.platform === 'darwin' && screenLocked(spawnSync('ioreg', ['-n', 'Root', '-d1', '-a'], { encoding: 'utf8' }).stdout ?? '');
  const locked = readLock();
  // `--webkit-owed` (stack.mjs done and test pass it): only while the session is read as locked is WebKit a `skip` line, and the other engines decide the exit; unlocked, the flag changes nothing.
  const webkitOwed = process.argv.includes(OWED_FLAG);
  let ran = 0;
  // The three engines run at once (each in its own browser and context, one server): what an engine prints is held and printed together, in engine order, when all have ended, so no two engines' lines mix.
  // An engine's own `console` and `report` below shadow the global ones; `fails` is shared.
  const sink = (lines) => ({ log: (...a) => lines.push(a.map((x) => (typeof x === 'string' ? x : inspect(x))).join(' ')) });
  const outputs = {};
  const runEngine = async (name) => {
    const lines = outputs[name] = [], console = sink(lines), report = (ok, what, detail = '') => { console.log(checkLine(ok, what, detail)); if (!ok) fails.push(what); };
    const engineStart = Date.now();
    const env = name === 'webkit' ? pointerEnv(readLock) : null; // L-257: where the test mouse landed and whether the session locked mid-run, said in a failed WebKit line's detail
    if (name === 'webkit' && locked && webkitOwed) { console.log(owedLine()); notRun.push(name); return; }
    if (name === 'webkit' && locked) { report(false, 'webkit: the screen is unlocked, so its test mouse lands where it is sent', 'the macOS session is locked (CGSSessionScreenIsLocked): WebKit was not run. Unlock the screen and run the check again'); return; }
    // A part that timed out is left running on a closed browser: once it is abandoned its late lines are dropped, so they cannot read as failures of their own.
    let abandoned = false;
    const check = (...args) => { if (!abandoned) report(...args); };
    let browser;
    try { browser = await engines[name].launch(); } catch { console.log(skipLine(name, 'not installed')); notRun.push(name); return; }
    ran++;
    const context = await browser.newContext();
    const fontsAsked = [];
    let iconsAsked = [];
    await routeOffline(context, fontsAsked, (u) => iconsAsked.push(u));

    // the kit's own suite
    let page = await context.newPage();
    let errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Trusted input for the suite: synthetic events are not trusted and some engines ignore them. Steps: {type}, {press}, {keydown|keyup: key}, {down|move|up|click: [x, y]}, {release: true}.
    // A test that fails between a down and its up leaves the button or a key pressed (WebKit then fails the next pointer test too): the step {release: true} lets up the button and every held key, and the suite sends it before each test.
    await page.exposeFunction('fontsAsked', () => fontsAsked.slice());
    await exposeDrive(page, env);
    // The suite has a hard bound (SUITE_BOUND_MS, scripts/CLAUDE.md). A page that hangs never answers Playwright, so the bound is a timer on this side: when it fires the engine fails, its browser is closed and the next engine runs.
    // Everything on the suite page (goto, the wait, every evaluate) is inside kitPart, which is raced against the bound below. goto has no timeout of its own: a page that hangs before load must be reported as a timeout, not as a finished suite.
    // For the timeout's message and the `time` line: when the suite page finished, and how often it loaded (a second load is a test that navigated it, a form submit for instance, and the suite then starts over).
    // The suite page, or SUITE_SHARDS of them. The first shard is `page`, which the checks after the suite use; the others have a context each, are closed when the suite ends, and are watched by the stall bound one apiece.
    const shardList = partial ? [null] : shardsOf(await suiteFiles(), SUITE_SHARDS);
    const kitStart = Date.now(); let suiteMs = null, loads = 0, beat = Date.now();
    const ownBrowsers = [], shardMs = [], beats = shardList.map(() => Date.now()), shardDone = shardList.map(() => false), shardPages = [page];
    await page.exposeFunction('suiteBeat', () => { beats[0] = Date.now(); });
    page.on('load', () => { loads++; });
    // Each page's `given` (the files of its query) against what it says it imported: a file the page passed over is in no result, so no test line of its own could say so.
    const ranBad = [];
    const suiteOn = async (pg, query, given) => { await pg.goto(`${base}/kit/test/${query}`, { timeout: 0 }); const h = await pg.waitForFunction(() => window.results, null, { timeout: 0 }); const r = await h.jsonValue(); ranBad.push(...ranProblems(given, await pg.evaluate(() => window.suiteRan))); return r; };
    const shardTags = new Set(); // the tags a later shard defined, which the first page imports before its manifests are read against the live classes
    const kitPart = (async () => {
    const results = await (async () => {
      if (shardList.length === 1) return suiteOn(page, partial ? `?only=${onlyFiles.join(',')}` : '', partial ? onlyFiles : shardList[0]).finally(() => { shardDone[0] = true; });
      const runs = shardList.map(async (files, i) => {
        let pg = page;
        if (i > 0) {
          // A browser of its own, not a context of the first: pages of one Firefox share a mouse-drag session, and a drag in one loses another's (seen in two of three full runs).
          const own = await engines[name].launch();
          ownBrowsers.push(own);
          const ctx = await own.newContext();
          const asked = [];
          await routeOffline(ctx, asked, () => {});
          pg = await ctx.newPage();
          shardPages[i] = pg;
          pg.on('pageerror', (e) => errors.push(e.message));
          await pg.exposeFunction('fontsAsked', () => asked.slice());
          await exposeDrive(pg, env);
          await pg.exposeFunction('suiteBeat', () => { beats[i] = Date.now(); });
        }
        try { return await suiteOn(pg, `?only=${files.join(',')}`, files); } finally { shardDone[i] = true; shardMs[i] = Date.now() - kitStart; }
      });
      const parts = await Promise.all(runs.map((r) => r.catch(() => null)));
      // The runs together must be every file the suite page lists: a FILES entry the reader above did not see would run nowhere, and no line would say so.
      const listed = await page.evaluate(() => window.suiteFiles).catch(() => null);
      if (listed && JSON.stringify(listed) !== JSON.stringify(shardList.flat())) { errors.push(`the suite was split by scripts/check.mjs over ${shardList.flat().length} files, kit/test/suite.js lists ${listed.length}: its FILES list is read as single-quoted names only (${listed.filter((f) => !shardList.flat().includes(f)).join(', ') || 'none missing'})`); return null; }
      return parts.some((r) => !r) ? null : parts.flat();
    })().catch(() => null);
    suiteMs = Date.now() - kitStart; beat = Date.now();
    if (shardList.length > 1) {
      const tags = layerEls.filter((e) => e.layer === 'components' && named(e)).map((e) => e.tag);
      for (const pg of shardPages.slice(1)) {
        for (const t of await pg.evaluate((list) => list.filter((t) => customElements.get(t)), tags).catch(() => [])) shardTags.add(t);
        await pg.context().close().catch(() => {});
      }
      for (const b of ownBrowsers) await b.close().catch(() => {});
    }
    if (results && process.env.SUITE_TIMES) { const by = {}; for (const r of results) { const k = r.name.split(/[:,]/)[0]; by[k] = (by[k] ?? 0) + (r.ms ?? 0); } console.log(`time  ${name}: slowest groups: ${Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}s`).join(', ')}`); console.log(`time  ${name}: slowest tests: ${[...results].sort((x, y) => (y.ms ?? 0) - (x.ms ?? 0)).slice(0, 12).map((r) => `${r.name.slice(0, 60)} ${r.ms}ms`).join(' | ')}`); }
    if (!results) check(false, `${name}: kit suite finished`, errors.join(' | '));
    else for (const r of results) check(r.ok, `${name}: ${r.name}`, r.ok ? r.error : `${r.error}${pointerNote(env)}`);
    if (results) check(!ranBad.length, `${name}: each kit suite page ran the test files it was given (${shardList.length} page${shardList.length > 1 ? 's' : ''}, ${partial ? onlyFiles.length : shardList.flat().length} files)`, `${ranBad.join('; ')}: kit/test/suite.js imports what ?only= names, every one of FILES without it, and says so in window.suiteRan`);

    // A hover that reaches the page late (L-257): apply() in kit/test/cases.js waits for the pointer's state after its driver returned, and names the wait when none comes. The stand-in driver delivers the move 300ms after it returned.
    {
      const fp = await context.newPage();
      await exposeDrive(fp, null);
      await fp.route(`${base}/pointer-fixture.html`, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"><button style="width:80px;height:40px">x</button>' }));
      let got;
      await bounded((async () => {
        await fp.goto(`${base}/pointer-fixture.html`);
        got = await fp.evaluate(async () => {
          const { apply } = await import('/kit/test/cases.js'), button = document.querySelector('button'), real = window.drive, c = { state: 'hover', name: 'fixture', tag: 'button' };
          const out = {};
          out.late = await apply(c, button, { host: document.body, drive: (steps) => { setTimeout(() => real(steps), 300); return Promise.resolve(); } }).then(() => 'reached', (e) => e.message);
          await real([{ move: [500, 500] }]);
          out.never = await apply({ ...c, name: 'never' }, button, { host: document.body, drive: () => Promise.resolve() }).then(() => 'reached', (e) => e.message);
          return out;
        });
      })(), 20000);
      const late = got?.late, never = got?.never;
      check(late === 'reached' && /^the hover driver did not produce the state on never \(button\) within 1000ms$/.test(never ?? ''), `${name}: a hover that reaches the page after its driver returned is waited for, and one that never comes fails naming the wait (fixture)`, `late: ${late}; never: ${never}: apply() in kit/test/cases.js waits PAUSE_MS for a hover or press state`);
      await fp.close();
    }
    // every manifest against its live class: components, private components, blocks and shells. The suite defines the components; the other layers' define files are imported here.
    const extra = layerEls.filter((e) => (e.layer !== 'components' && named(e)) || (e.layer === 'components' && shardTags.has(e.tag))).map((e) => `/${e.define}`);
    const importFailed = await page.evaluate(async (urls) => { const bad = []; for (const u of urls) await import(u).catch((e) => bad.push(`${u}: ${e.message}`)); return bad; }, extra);
    if (importFailed.length) check(false, `${name}: the define files of the layers above components import on the suite page`, importFailed.join(' | '));
    const live = await page.evaluate((list) => list.map((c) => {
      const ctor = customElements.get(c.tag);
      if (!ctor) return { id: c.id, problem: 'not defined' };
      const el = document.createElement(c.tag);
      const kebab = (n) => n.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
      const attrs = [...ctor.observedAttributes].sort(), want = c.props.filter((p) => p.attribute !== false).map((p) => p.attribute || kebab(p.name)).sort();
      if (JSON.stringify(attrs) !== JSON.stringify(want)) return { id: c.id, problem: `props differ. class: ${attrs.join(', ')}. manifest: ${want.join(', ')}` };
      const off = c.props.filter((p) => !Object.is(el[p.name], p.default) && String(el[p.name]) !== String(p.default));
      if (off.length) return { id: c.id, problem: 'defaults differ: ' + off.map((p) => `${p.name} is ${el[p.name]}, manifest says ${p.default}`).join('; ') };
      // the phrases of the class chain (kit/core/element.js merges them the same way), each as text: a function default has none to compare
      const table = {};
      const chain = [];
      for (let k = ctor; k && k !== HTMLElement; k = Object.getPrototypeOf(k)) if (Object.hasOwn(k, 'phrases')) chain.unshift(k.phrases);
      for (const t of chain) for (const [key, d] of Object.entries(t)) {
        const decl = typeof d === 'object' && d !== null && 'default' in d ? d : { default: d };
        table[key] = typeof decl.default === 'function' ? { fn: true } : { default: decl.default, ...(decl.plural !== undefined ? { plural: decl.plural } : {}) };
      }
      return { id: c.id, table };
    }), layerEls.filter(named).map((e) => ({ ...e.m, id: e.tag, props: e.m.props.map((p) => ({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default })) })));
    const phrasesOf = new Map(layerEls.filter(named).map((e) => [e.tag, e.m.phrases ?? []]));
    for (const r of live) { if (!r.problem && r.table) r.problem = phraseLiveProblems(phrasesOf.get(r.id), r.table).join('; '); check(!r.problem, `${name}: ${r.id} props, defaults and phrases match its manifest`, r.problem); }
    // Elevation (L-061): each cast parses as a box-shadow in this engine, with its layer count (insets inset), read where it is used in a scope at 10, 14 and 22px, so a cast resolves
    // at that scope's F: its far layer drops its coefficient times that scope's M (F − 9), and a dark scheme takes the dark alpha. The fixture declares h3's value on the root only,
    // as a cast declared where F is not set would be: in a 22px scope it keeps the root's drop and must fail.
    if (!partial || only.has('tokens')) {
      const eg = groups.find((g) => g.id === 'elevation');
      const want = elevationCasts(eg.constants).map((c) => {
        const layers = c.formula === 'none' ? [] : topLevel(c.formula);
        const far = layers.length ? Number(/^(?:inset )?0 (?:calc\((-?[\d.e-]+) \* var\(--margin\)\)|0)/.exec(layers[layers.length - 1])?.[1] ?? 0) : 0;
        return { name: c.name, layers: c.layers, inset: layers.filter((l) => l.startsWith('inset ')).length, far };
      });
      const measure = (casts, fixture) => page.evaluate(({ casts, fixture }) => {
        const split = (v) => { const out = []; let d = 0, cur = ''; for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
        const style = document.createElement('style');
        if (fixture) style.textContent = `:root { --elevation-fixture: ${fixture}; }`;
        document.head.append(style);
        const host = document.createElement('div');
        document.body.append(host);
        const bad = [];
        for (const F of [10, 14, 22]) for (const scheme of ['light', 'dark']) {
          const scope = document.createElement('div');
          scope.className = 'scope';
          scope.style.cssText = `font-size:${F}px;color-scheme:${scheme}`;
          host.append(scope);
          for (const c of casts) {
            const probe = document.createElement('div');
            probe.style.boxShadow = `var(${c.name})`;
            scope.append(probe);
            const v = getComputedStyle(probe).boxShadow, layers = v === 'none' ? [] : split(v);
            const inset = layers.filter((l) => /\binset\b/.test(l)).length;
            const px = (l) => [...l.replace(/rgba?\([^)]*\)|color\([^)]*\)/g, '').matchAll(/(-?[\d.e-]+)px/g)].map((m) => Number(m[1]));
            const drop = layers.length ? px(layers[layers.length - 1])[1] : 0, M = F - 9;
            const alpha = layers.length ? Number(/rgba\([^)]*,\s*([\d.e-]+)\)/.exec(layers[0])?.[1] ?? 1) : null;
            if (layers.length !== c.layers || inset !== c.inset) bad.push(`${c.name} at ${F}px ${scheme}: ${layers.length} layers (${inset} inset), want ${c.layers} (${c.inset}): ${v.slice(0, 80)}`);
            else if (layers.length && Math.abs(drop - c.far * M) > 0.02) bad.push(`${c.name} at ${F}px: its far layer drops ${drop}px, want ${c.far * M}px (${c.far} M): declared where F is not set?`);
            if (layers.length) c[`alpha-${F}-${scheme}`] = alpha;
            probe.remove();
          }
        }
        for (const c of casts) if (c.layers && c['alpha-14-light'] === c['alpha-14-dark']) bad.push(`${c.name}: its first layer has alpha ${c['alpha-14-light']} in both schemes: light-dark() did not take the scheme`);
        host.remove(); style.remove();
        return bad;
      }, { casts, fixture });
      const real = await measure(want, null).catch((e) => [`threw ${first(e)}`]);
      check(!real.length, `${name}: tokens/elevation: each of the ${want.length} casts parses as a box-shadow with its layer count (insets inset), and in a scope at 10, 14 and 22px its far layer drops its share of that scope's M, in both schemes`, real.slice(0, 3).join(' | '));
      const h3 = want.find((c) => c.name === '--elevation-h3');
      const fixtureBad = await measure([{ ...h3, name: '--elevation-fixture' }], elevationCasts(eg.constants).find((c) => c.name === '--elevation-h3').formula).catch((e) => [`threw ${first(e)}`]);
      const countBad = await measure([{ ...h3, name: '--elevation-h2' }], null).catch((e) => [`threw ${first(e)}`]);
      check(fixtureBad.some((b) => b.includes('at 22px') && b.includes('declared where F is not set')) && countBad.some((b) => b.includes('--elevation-h2 at 10px light: 5 layers') && b.includes('want 6')), `${name}: tokens/elevation: the cast line bites (h3's value declared on the root only fails in a 22px scope; h2 read against h3's six layers fails on its count)`, [...fixtureBad, ...countBad].join(' | ') || 'the fixtures passed');
    }
    // Touch (L-068): a context made with hasTouch (Chromium also isMobile) reports hover: none and takes taps; Firefox takes hasTouch too (Playwright does not support isMobile there),
    // reports hover: none and keeps :hover on a tapped element, as the other two do, so the line runs in all three. A ui-button is tapped and, once :active lets go, must keep its rest look,
    // its background and border colour equal to an untapped twin's. Fixture: the same tap on a button with a hover rule under `@media not (hover: hover)`, which a touch screen matches, must read as not at rest.
    if (!partial || only.has('hover-press')) {
      const touch = await browser.newContext({ hasTouch: true, ...(name === 'chromium' ? { isMobile: true } : {}) });
      try {
        await touch.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.(?:googleapis|gstatic)\.com\//i, (r) => r.abort());
        await touch.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.abort());
        const url = `${base}/kit/test/touch-fixture.html`;
        await touch.route(url, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="../../tokens/tokens.geometry.css"><link rel="stylesheet" href="../../tokens/tokens.color.css"><link rel="stylesheet" href="../../tokens/tokens.motion.css"><link rel="stylesheet" href="../../tokens/reset.css"><link rel="stylesheet" href="../components/button/button.css"><style>@layer kit { @media not (hover: hover) { ui-button.fixture:hover { background: rgb(255 0 0); } } }</style><script src="./kit.iife.js"></script><body><p><ui-button id="tap">Save</ui-button> <ui-button id="twin">Save</ui-button></p><p><ui-button id="fx" class="fixture">Save</ui-button> <ui-button id="fx-twin" class="fixture">Save</ui-button></p></body>` }));
        const tp = await touch.newPage();
        await tp.goto(url);
        await tp.waitForFunction(() => customElements.get('ui-button'));
        const media = await tp.evaluate(() => ({ none: matchMedia('(hover: none)').matches, hover: matchMedia('(hover: hover)').matches }));
        const lookAfterTap = async (id) => {
          await tp.tap(`#${id}`);
          // Chromium holds :active (the press look) for a moment after a tap; the rest look is read once it lets go, while :hover stays on the tapped element in every engine
          await tp.waitForFunction((id) => !document.getElementById(id).matches(':active'), id, { timeout: 5000 });
          return tp.evaluate((id) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => {
            const read = (el) => { for (const a of el.getAnimations({ subtree: true })) a.finish(); const s = getComputedStyle(el); return `${s.backgroundColor} / ${s.borderTopColor}`; };
            r({ tapped: read(document.getElementById(id)), twin: read(document.getElementById(`${id}-twin`) ?? document.getElementById('twin')) });
          }))), id);
        };
        const real = await lookAfterTap('tap'), fx = await lookAfterTap('fx');
        check(media.none && !media.hover && real.tapped === real.twin && fx.tapped !== fx.twin, `${name}: a tapped ui-button keeps its rest look in a touch context (hover: none), so a touch leaves no hover behind; the line bites (a hover rule under not (hover: hover) shows after the tap)`,
          !media.none || media.hover ? `the touch context reports hover: ${media.hover ? 'hover' : 'not none'}: it does not stand for a touch screen` : real.tapped !== real.twin ? `the tapped button draws ${real.tapped}, its twin ${real.twin}: a :hover rule applies on touch; keep each inside @media (hover: hover)` : `the fixture's tapped button draws ${fx.tapped} as its twin does: the tap leaves no hover, so the line reads nothing`);
      } catch (e) { check(false, `${name}: a tapped ui-button keeps its rest look in a touch context (hover: none)`, `threw ${first(e)}`); }
      finally { await touch.close(); }
    }
    // Themes (L-063): under each theme, its built file on the page and data-affine-theme on the root, every derived length of the geometry and type groups (not a shadow, D82) read in a scope
    // at 10, 14 and 22px stays whole wherever it is whole with no theme: the system's own fractions (the marks' and the range's small lengths, D35) are listed with no theme and not held.
    // The fixture is a theme whose control radius offset is −6.5px, built by themeCss: its radius is fractional at every size.
    if (!partial || only.has('tokens')) {
      const names = groups.filter((g) => g.system === 'geometry' || g.system === 'type').flatMap((g) => g.derived.map((d) => d.name)).filter((n) => !/^--elevation-/.test(n));
      const wholeUnder = (list) => page.evaluate(async ({ list, names }) => {
        const root = document.documentElement, was = root.getAttribute('data-affine-theme'), styles = [], bad = [], base = new Map(), loads = [];
        let read = 0;
        // A theme's file that opens with an @import (its faces) is held back by Firefox and WebKit until the import loads: wait for it, or the theme reads as no theme there (the L-128 review).
        for (const t of list) {
          const s = document.createElement('style'); s.textContent = t.css;
          if (/@import/.test(t.css)) loads.push(new Promise((ok) => { s.addEventListener('load', ok, { once: true }); s.addEventListener('error', ok, { once: true }); setTimeout(ok, 5000); }));
          document.head.append(s); styles.push(s);
        }
        await Promise.all(loads);
        const host = document.createElement('div');
        document.body.append(host);
        try {
          for (const t of [{ id: null }, ...list]) {
            if (t.id) root.setAttribute('data-affine-theme', t.id); else root.removeAttribute('data-affine-theme');
            for (const F of [10, 14, 22]) {
              const scope = document.createElement('div');
              scope.className = 'scope';
              scope.style.fontSize = `${F}px`;
              host.append(scope);
              for (const n of names) {
                const probe = document.createElement('div');
                probe.style.cssText = `display:block;margin-left:var(${n})`;
                scope.append(probe);
                const v = parseFloat(getComputedStyle(probe).marginLeft);
                if (Number.isFinite(v)) { read++; if (Math.abs(v - Math.round(v)) > 0.01) { if (!t.id) base.set(`${n}@${F}`, v); else if (base.get(`${n}@${F}`) !== v) bad.push(`${t.id}: ${n} is ${v}px at ${F}px${base.has(`${n}@${F}`) ? `, ${base.get(`${n}@${F}`)}px with no theme` : ''}`); } }
                probe.remove();
              }
              scope.remove();
            }
          }
        } finally {
          host.remove(); for (const s of styles) s.remove();
          if (was === null) root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', was);
        }
        return { bad, read, base: [...base.keys()] };
      }, { list, names });
      const src = await colorSource();
      const list = await Promise.all(THEMES.map(async (t) => ({ id: t.id, css: await read(`tokens/tokens.theme-${t.id}.css`).catch(() => '') })));
      const fixtureTheme = { id: 'fixture-fraction', name: 'Fixture', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', constants: { '--radius-offset': { value: '-6.5px', reason: 'a fixture' } } };
      const real = await wholeUnder(list).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      const fixture = await wholeUnder([{ id: fixtureTheme.id, css: themeCss(fixtureTheme, { groups, src }) }]).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      check(!real.bad.length && real.read > 0, `${name}: tokens/themes: under each of the ${THEMES.length} themes every derived length of the geometry and type groups (${names.length} tokens, ${real.read} reads) at 10, 14 and 22px is whole wherever it is whole with no theme, and the system's own fractions keep their value (${real.base?.length ?? 0} fractional with none: ${(real.base ?? []).join(', ')})`, real.bad.slice(0, 4).join(' | ') + '. A fractional pixel means a theme\'s constant is wrong (Do not round)');
      check([10, 14, 22].every((F) => fixture.bad.includes(`fixture-fraction: --control-radius is ${F - 6.5}px at ${F}px`)) && fixture.bad.every((b) => b.startsWith('fixture-fraction: --')), `${name}: tokens/themes: the wholeness line bites (a theme with a −6.5px radius offset makes the control radius fractional at 10, 14 and 22px, ${fixture.bad.length} lengths in all, none of them the system's own fractions)`, fixture.bad.slice(0, 4).join(' | ') || 'the fixture passed');
      // L-135: a share of H for a button's end is whole at every size only in steps of 0.5 (H is always even): a theme that sets 1.5 and 1 passes the same line, one that sets 0.25 fails on --end-cell and --end-empty
      const shareTheme = (id, cell, empty) => ({ id, name: 'Fixture', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', constants: { '--end-cell-share': { value: cell, reason: 'a fixture' }, '--end-empty-share': { value: empty, reason: 'a fixture' } } });
      const halves = await wholeUnder([{ id: 'fixture-halves', css: themeCss(shareTheme('fixture-halves', '1.5', '1'), { groups, src }) }]).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      const quarters = await wholeUnder([{ id: 'fixture-quarters', css: themeCss(shareTheme('fixture-quarters', '0.25', '0.25'), { groups, src }) }]).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      check(!halves.bad.length && halves.read > 0, `${name}: tokens/themes: a theme that sets the button's end shares in steps of 0.5 (1.5 and 1) keeps every derived length whole at 10, 14 and 22px`, halves.bad.slice(0, 4).join(' | '));
      check([10, 14, 22].every((F) => ['--end-cell', '--end-empty'].every((n) => quarters.bad.includes(`fixture-quarters: ${n} is ${(0.25 * (4 * F - 26))}px at ${F}px`))) && quarters.bad.every((b) => b.startsWith('fixture-quarters: --')), `${name}: tokens/themes: the wholeness line bites on a share of 0.25 (--end-cell and --end-empty are fractional at 14px text, ${quarters.bad.length} lengths in all)`, quarters.bad.slice(0, 4).join(' | ') || 'the fixture passed');
      // faces (L-067): the test-only theme fixture-faces (tokens/fonts.css as its faces), its built file inlined as the site inlines it, with no other stylesheet of faces on the page:
      // under its attribute the Display role takes Inter Tight and weight 800; under Affine, and with no theme, it keeps the body face. So the faces load inlined and apply under their theme only.
      const facedTheme = { id: 'fixture-faces', name: 'Fixture', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', faces: { stylesheet: 'tokens/fonts.css', reason: 'a fixture' } };
      const facedCss = themeCss(facedTheme, { groups, src, faces: await read('tokens/fonts.css') });
      const faces = await page.evaluate(async (css) => {
        const root = document.documentElement, was = root.getAttribute('data-affine-theme');
        // Firefox and WebKit apply a sheet only once its @import has loaded (the check answers the font requests itself): wait for its load or error event
        const style = document.createElement('style'); const done = new Promise((r) => { style.onload = style.onerror = r; setTimeout(r, 8000); }); style.textContent = css; document.head.append(style); await done;
        const h = document.createElement('h2'); h.className = 'ty t-display'; h.textContent = 'Faces'; document.body.append(h);
        const read = (id) => { if (id) root.setAttribute('data-affine-theme', id); else root.removeAttribute('data-affine-theme'); const cs = getComputedStyle(h); return { face: cs.fontFamily, weight: cs.fontWeight }; };
        try { return { none: read(null), affine: read('affine'), faced: read('fixture-faces'), linked: [...document.querySelectorAll('link[href*="fonts.css"]')].length }; }
        finally { h.remove(); style.remove(); if (was === null) root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', was); }
      }, facedCss).catch((e) => ({ error: first(e) }));
      check(!faces.error && !faces.linked && /Inter Tight/.test(faces.faced?.face) && faces.faced?.weight === '800' && !/Inter Tight/.test(faces.none?.face) && faces.affine?.face === faces.none?.face && faces.affine?.weight === faces.none?.weight, `${name}: tokens/themes: a theme's faces load from its built file inlined, with no relative @import, and apply under that theme only (the test-only theme fixture-faces: Display in ${faces.faced?.face?.split(',')[0]} ${faces.faced?.weight}; under Affine and with none, ${faces.none?.face?.split(',')[0]} ${faces.none?.weight})`, JSON.stringify(faces));
    }
    // A component that lists `properties` must lay out the same without the tokens as with them, at 16px. See docs/model.md "Fallbacks without the tokens".
    // Two frames, each with its own registry: one links the four page files (tokens, colour, motion, reset) and the component's CSS, the example in a `.scope` at 16px; the other links the component's CSS only, at 16px.
    // The same line height and face on both, inline on the host (reset.css gives them to the first, on :root; they are not the component's), and every element's box, padding, border, radius, gap, font size and line height are compared. Each enum value and boolean is set on the root in turn.
    // A block or a shell also links what it uses and its private components; a pattern has no tag, its root is its selector.
    const headless = [...layerEls, ...layerPatterns].filter((x) => x.m.properties?.length && named(x)).map((x) => {
      const deps = x.layer === 'blocks' || x.layer === 'shells' ? [...(x.m.uses?.components ?? []).flatMap((id) => layerEls.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(x.m.uses?.patterns ?? []).flatMap((id) => layerPatterns.find((r) => r.id === id)?.css ?? []), ...layerEls.filter((p) => p.owner === `${x.layer}/${x.id}`).flatMap((p) => p.css)] : [];
      return { tag: x.tag ?? x.key, root: x.tag ?? x.m.selector, example: x.m.example, props: x.m.props ?? [], css: [...new Set([...deps, ...x.css])], defines: defineOf };
    });
    for (const c of headless) {
      const problem = await page.evaluate(async (c) => {
        const url = (path) => new URL('/' + path, location.href).href;
        const tagsIn = [...new Set([c.tag, ...[...c.example.matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)].map((m) => m[1])])].filter((t) => c.defines[t]);
        const sheet = (files) => files.map((f) => `<link rel="stylesheet" href="${url(f)}">`).join('');
        const base = '<style>body { margin: 0; width: 600px; }</style>', face = 'font-family:system-ui,sans-serif;'; // the face is inline on the host: no stylesheet linked in one frame only can outrank it
        // reset.css also gives a scope's children the scope's body line (L-033), the page base's and not the component's: the first frame takes it back in the same layer, so a scope inside an example (specimens) inherits in both frames as before
        const unscoped = '<style>@layer base { :is(.scope, ui-tier) > * { line-height: inherit; } }</style>';
        const frames = {
          with: `<!doctype html>${sheet(['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css'])}${sheet(c.css)}${base}${unscoped}<body><div class="scope" style="font-size:16px"><div id="host" style="${face}line-height:var(--line-body)"></div></div>`,
          without: `<!doctype html>${sheet(c.css)}${base}<body><div style="font-size:16px"><div id="host" style="${face}line-height:1.5em"></div></div>`,
        };
        const variants = [{}, ...c.props.filter((p) => p.type === 'boolean').map((p) => ({ [p.attribute || p.name.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase())]: '' })), ...c.props.filter((p) => p.type === 'enum').flatMap((p) => (p.values || []).map((v) => ({ [p.attribute || p.name.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase())]: v })))];
        const measure = async (html) => {
          const frame = document.createElement('iframe');
          frame.style.cssText = 'width:640px;height:400px;border:0;display:block';
          frame.srcdoc = html;
          document.body.append(frame);
          await new Promise((r) => frame.addEventListener('load', r, { once: true }));
          try {
            const win = frame.contentWindow, doc = frame.contentDocument, host = doc.getElementById('host');
            for (const tag of tagsIn) await win.eval(`import(${JSON.stringify(url(c.defines[tag]))})`);
            const icon = await win.eval(`import(${JSON.stringify(url('kit/components/icon/icon.js'))})`);
            icon.setIconSource(null);
            const out = [];
            for (const attrs of variants) {
              host.innerHTML = c.example;
              const root = host.querySelector(c.root);
              for (const [k, v] of Object.entries(attrs)) root.setAttribute(k, v);
              for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); // not rAF: WebKit runs none in a frame that is off screen
              const o = host.getBoundingClientRect();
              out.push([...host.querySelectorAll('*')].map((el, i) => {
                const st = win.getComputedStyle(el), r = el.getBoundingClientRect();
                return { at: `${JSON.stringify(attrs)} <${el.localName}>#${i}`, box: [r.left - o.left, r.top - o.top, r.width, r.height], padding: [st.paddingTop, st.paddingRight, st.paddingBottom, st.paddingLeft], border: [st.borderTopWidth, st.borderRightWidth, st.borderBottomWidth, st.borderLeftWidth], radius: [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomRightRadius, st.borderBottomLeftRadius], gap: [st.rowGap, st.columnGap], fontSize: [st.fontSize], lineHeight: [st.lineHeight] };
              }));
            }
            return out;
          } finally { frame.remove(); }
        };
        const a = await measure(frames.with), b = await measure(frames.without);
        const bad = [];
        const same = (x, y) => (typeof x === 'number' ? Math.abs(x - y) <= 0.01 : x === y || (parseFloat(x) === parseFloat(x) && String(x).endsWith('px') && Math.abs(parseFloat(x) - parseFloat(y)) <= 0.01));
        a.forEach((vs, v) => {
          if (vs.length !== b[v].length) { bad.push(`${vs.length} elements with the tokens, ${b[v].length} without`); return; }
          vs.forEach((e, i) => { for (const k of ['box', 'padding', 'border', 'radius', 'gap', 'fontSize', 'lineHeight']) e[k].forEach((x, j) => { if (!same(x, b[v][i][k][j])) bad.push(`${e.at} ${k}[${j}]: ${x} with the tokens, ${b[v][i][k][j]} without`); }); });
        });
        return bad.slice(0, 6).join('; ') + (bad.length > 6 ? `; and ${bad.length - 6} more` : '');
      }, c);
      check(!problem, `${name}: ${c.tag} without the tokens lays out as with them at 16px`, problem + ' (a fallback in the stylesheet or the manifest differs from the token at F = 16; see docs/model.md, "Fallbacks without the tokens")');
    }
    // The schema in the browser (scripts/validate.mjs): first its parser against this engine's on the parser forms, then each component's examples mounted. Inside the kit part, so the suite's bound covers it.
    const browserTree = (markups) => page.evaluate((markups) => markups.map((markup) => {
      const t = document.createElement('template');
      t.innerHTML = markup;
      const treeOf = (nodes) => [...nodes].flatMap((n) => (n.nodeType === 1 ? [[n.localName, [...n.attributes].map((a) => [a.name, a.value]), treeOf(n.childNodes)]] : n.nodeType === 3 ? [n.data] : n.nodeType === 8 ? [{ comment: n.data }] : []));
      return treeOf(t.content.childNodes);
    }), markups);
    {
      const trees = await browserTree(PARSER_FORMS.map(([, markup]) => markup));
      const off = PARSER_FORMS.filter(([, markup], i) => JSON.stringify(markupTree(parseMarkup(markup).nodes)) !== JSON.stringify(trees[i])).map(([what, markup], i) => `${what}: validate.mjs ${JSON.stringify(markupTree(parseMarkup(markup).nodes))}, ${name} ${JSON.stringify(trees[PARSER_FORMS.findIndex(([w]) => w === what)])}`);
      check(!off.length, `${name}: validate.mjs parses each parser form as ${name}'s <template> does`, `${off.join('; ')}: change parse() in scripts/validate.mjs to read the form as the browser does`);
    }
    for (const m of list.filter((c) => named({ layer: 'components', id: c.id }))) {
      const problems = [];
      const markups = [['example', m.example], ...(m.examples ?? []).map((e) => [`example "${e.title}"`, e.markup]), ...(m.counterExamples ?? []).map((x) => [`the fix of "${x.title}"`, x.fix])];
      for (const [what, markup] of markups) {
        const before = errors.length;
        const got = await page.evaluate(async ({ markup, defines }) => {
          const t = document.createElement('template');
          t.innerHTML = markup;
          const treeOf = (nodes) => [...nodes].flatMap((n) => (n.nodeType === 1 ? [[n.localName, [...n.attributes].map((a) => [a.name, a.value]), treeOf(n.childNodes)]] : n.nodeType === 3 ? [n.data] : n.nodeType === 8 ? [{ comment: n.data }] : []));
          const tree = treeOf(t.content.childNodes);
          const tags = [...new Set([...t.content.querySelectorAll('*')].map((e) => e.localName).filter((n) => n.startsWith('ui-')))];
          const failed = [];
          for (const tag of tags) if (!customElements.get(tag) && defines[tag]) await import(new URL('/' + defines[tag], location.href).href).catch((e) => failed.push(`${tag}: ${e.message}`));
          const form = document.createElement('form');
          document.body.append(form);
          try {
            form.innerHTML = markup;
            const els = [...form.querySelectorAll('*')].filter((e) => e.localName.startsWith('ui-'));
            const undefinedTags = els.filter((e) => !customElements.get(e.localName)).map((e) => e.localName);
            const late = await Promise.race([Promise.all(els.map((e) => e.settled)).then(() => false), new Promise((r) => setTimeout(() => r(true), 5000))]);
            for (let n = 0; n < 2; n++) await new Promise((r) => setTimeout(r, 0));
            // host: the kit element it belongs to, its parent or, for a part created inside a part (the card's heading in its head), its parent's parent
            const created = [...form.querySelectorAll('[data-created]')].map((e) => ({ tag: e.localName, part: e.getAttribute('data-part'), host: (e.parentElement?.localName.includes('-') ? e.parentElement : e.parentElement?.hasAttribute('data-part') ? e.parentElement.parentElement : e.parentElement)?.localName }));
            return { tree, failed, undefinedTags, late, created, upgraded: form.innerHTML };
          } finally { form.remove(); }
        }, { markup, defines: defineOf }).catch((e) => ({ error: first(e) }));
        if (got.error) { problems.push(`${what} threw: ${got.error}`); continue; }
        if (errors.length > before) problems.push(`${what}: a page error: ${errors.slice(before).join(' | ')}`);
        if (got.failed.length) problems.push(`${what}: a define file did not import: ${got.failed.join(' | ')}`);
        if (got.undefinedTags.length) problems.push(`${what}: ${[...new Set(got.undefinedTags)].join(', ')} not defined`);
        if (got.late) problems.push(`${what}: an element did not settle in 5s`);
        const ours = markupTree(parseMarkup(markup).nodes);
        if (JSON.stringify(ours) !== JSON.stringify(got.tree)) problems.push(`${what}: validate.mjs parses it as ${JSON.stringify(ours).slice(0, 200)}, ${name} as ${JSON.stringify(got.tree).slice(0, 200)}`);
        for (const c of got.created) if (!list.find((o) => o.tag === c.host)?.children.some((ch) => ch.part && ch.part === c.part && ch.by === 'element')) problems.push(`${what}: ${c.host ?? 'no kit element'} created <${c.tag} data-part="${c.part}">, which its manifest does not declare by "element"`);
        const after = validate(got.upgraded, kitCatalog, { fragment: true, upgraded: true });
        if (after.errors.length) problems.push(`${what}, after upgrade: ${after.errors.map((e) => `${e.id} (${e.at}: ${e.message})`).join('; ')} in ${got.upgraded.slice(0, 300)}`);
      }
      check(!problems.length, `${name}: ${m.tag} examples run`, `${problems.join('; ')}. Each example, each examples[].markup and each counter-example's fix is mounted in a <form>, settled, parsed by both, and its upgraded markup validated (scripts/validate.mjs, upgraded mode): an attribute the element writes on itself that is no prop widens the global list in validate.mjs, never a manifest`);
    }
    if (named({ layer: 'components', id: 'spinner' })) {
      // Reduced motion stays with each component: a spinner's ring turns, and with the preference on it turns slower (the user's word: "A slower turn"). "Turns" is read from the running
      // animation, not from a name: one animation on the ring, running, whose keyframes rotate, and its period.
      const ringMotion = () => page.evaluate(async (define) => {
        if (!customElements.get('ui-spinner')) await import(new URL('/' + define, location.href).href);
        const s = document.createElement('ui-spinner'); s.setAttribute('aria-label', 'Saving'); document.body.append(s);
        await s.settled;
        const anims = document.getAnimations().filter((a) => a.effect?.target === s && a.effect?.pseudoElement === '::before');
        const out = { name: getComputedStyle(s, '::before').animationName, running: anims.filter((a) => a.playState === 'running').length, rotates: anims.some((a) => a.effect.getKeyframes().some((k) => /rotate|matrix/.test(String(k.transform)))), period: anims[0]?.effect.getComputedTiming().duration ?? null };
        s.remove(); return out;
      }, defineOf['ui-spinner']).catch((e) => ({ error: `threw ${first(e)}` }));
      const turning = await ringMotion();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const slow = await ringMotion();
      await page.emulateMedia({ reducedMotion: null });
      const turns = (m) => m.running === 1 && m.rotates === true;
      check(turns(turning) && turning.period === 1000 && turns(slow) && slow.period === 3000, `${name}: ui-spinner: its ring turns, a turn a second, and slower under prefers-reduced-motion, a turn in three seconds`, `with no preference the ring has ${JSON.stringify(turning)}, with reduce ${JSON.stringify(slow)}: one running animation whose keyframes rotate, of 1000 and then 3000 ms, is wanted. The @keyframes ui-spinner-turn or the @media (prefers-reduced-motion: reduce) rule in kit/components/spinner/spinner.css is lost, or the ring no longer turns`);
      // The ring is drawn: a ring one track thick in the circle of its square, nothing in the centre, nothing in the corners of the square or outside it, at rest and at an eighth of a turn,
      // read from a screenshot of the page (a computed style cannot say what a mask paints). Also under forced colours, where a background-image may be dropped.
      const shotRing = async (size, turn, forced) => {
        const marks = await page.evaluate(async ({ define, size, turn }) => {
          if (!customElements.get('ui-spinner')) await import(new URL('/' + define, location.href).href);
          document.getElementById('spinner-shot')?.remove();
          const wrap = document.createElement('div'); wrap.id = 'spinner-shot';
          wrap.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:2147483647;background:white';
          wrap.innerHTML = `<div class="scope" style="position:absolute;left:100px;top:100px;font-size:54px"><ui-spinner ${size ? `size="${size}"` : ''} aria-label="Saving"></ui-spinner></div>`;
          document.body.append(wrap);
          const el = wrap.querySelector('ui-spinner'); await el.settled;
          const anim = document.getAnimations().find((a) => a.effect?.target === el && a.effect?.pseudoElement === '::before');
          if (anim) { anim.pause(); anim.currentTime = turn * parseFloat(getComputedStyle(el, '::before').animationDuration) * 1000; }
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const box = el.getBoundingClientRect(), st = getComputedStyle(el, '::before');
          return { cx: box.left + box.width / 2, cy: box.top + box.height / 2, h: parseFloat(st.width) / 2, boxH: box.width / 2, animated: !!anim, forced: matchMedia('(forced-colors: active)').matches };
        }, { define: defineOf['ui-spinner'], size, turn }).catch((e) => ({ error: `threw ${first(e)}` }));
        if (marks.error) return [marks.error];
        const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 300 } })).toString('base64');
        const got = await page.evaluate(async ({ png, m }) => {
          const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const cv = new OffscreenCanvas(300, 300), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const px = (x, y) => cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
          const g = px(5, 5), off = (x, y) => { const p = px(x, y); return Math.max(Math.abs(p[0] - g[0]), Math.abs(p[1] - g[1]), Math.abs(p[2] - g[2])); };
          const w = parseFloat(getComputedStyle(document.querySelector('#spinner-shot ui-spinner'), '::before').getPropertyValue('width'));
          const mid = m.h - 3; // 3px inside the ring's outer edge: on the ring, whatever its thickness (the thinnest is 2px at 14px text; here 54px text, 9px)
          const rows = [];
          for (const [what, x, y, want] of [
            ['the centre', m.cx, m.cy, false],
            ['the ring, to the right', m.cx + mid, m.cy, true], ['the ring, below', m.cx, m.cy + mid, true], ['the ring, to the left', m.cx - mid, m.cy, true], ['the ring, above', m.cx, m.cy - mid, true],
            ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [`3px inside the corner of the ring's square (${i < 0 ? 'left' : 'right'}, ${j < 0 ? 'top' : 'bottom'})`, m.cx + i * (m.h - 3), m.cy + j * (m.h - 3), false]),
            ...[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([i, j]) => [`10px outside the box (${['above', 'right', 'below', 'left'][[[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(([a, b]) => a === i && b === j)]})`, m.cx + i * (m.boxH + 10), m.cy + j * (m.boxH + 10), false]),
            ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [`10px outside the box's corner (${i < 0 ? 'left' : 'right'}, ${j < 0 ? 'top' : 'bottom'})`, m.cx + i * (m.boxH + 10), m.cy + j * (m.boxH + 10), false]),
          ]) { const d = off(x, y); if ((d > 12) !== want) rows.push(`${what} is ${want ? 'not painted' : 'painted'} (${Math.round(x)},${Math.round(y)}: ${d} from the ground)`); }
          document.getElementById('spinner-shot')?.remove();
          return rows;
        }, { png, m: marks }).catch((e) => [`threw ${first(e)}`]);
        return got;
      };
      for (const size of [null, 'lg', 'sm']) {
        for (const turn of [0, 1 / 8]) {
          const rows = await shotRing(size, turn);
          check(!rows.length, `${name}: ui-spinner${size ? ` size ${size}` : ''}: a ring, painted inside its circle only, at ${turn ? 'an eighth of a turn' : 'rest'}`, `${rows.join('; ')}. The mask in kit/components/spinner/spinner.css must cut the conic ground to a ring one track thick with a transparent stop at the circle's edge, so the corners of the square stay clear`);
        }
      }
      // Under forced colours the ring still draws (the browser may drop a background-image there): only where the engine honours the emulation.
      await page.emulateMedia({ forcedColors: 'active' }).catch(() => {});
      const isForced = await page.evaluate(() => matchMedia('(forced-colors: active)').matches).catch(() => false);
      if (isForced) {
        const rows = await shotRing(null, 0);
        check(!rows.length, `${name}: ui-spinner: under forced colours the ring is still drawn`, `${rows.join('; ')}. kit/components/spinner/spinner.css needs a @media (forced-colors: active) rule that draws the ring in system colours`);
      } else console.log(`note  ${name}: forced colours cannot be emulated here, so the spinner's forced-colours ring is not tested`);
      await page.emulateMedia({ forcedColors: null }).catch(() => {});
    }
    if (named({ key: 'pattern-table', layer: 'patterns' })) {
      // L-072: the table's marks (the sort carets, ascending, descending and unsorted, and the grabber) are masks, so a computed style cannot say what they paint. Read from a screenshot of a table at 22px
      // text, light and dark, and under forced colours (Chromium and Firefox force the palette; Playwright's WebKit matches the forced-colors query and forces no colour: there this line holds the rule's order and `currentcolor`, not the forced palette): each mark paints in its own box, as a glyph and not a filled square (a mask lost leaves a square), and nothing in the 3px beside it.
      const tp = await context.newPage();
      const shotMarks = async (scheme, forced) => {
        await tp.emulateMedia({ colorScheme: scheme, forcedColors: forced ? 'active' : null }).catch(() => {});
        const html = ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/patterns/badge/badge.css', 'kit/patterns/table/table.css'].map((p) => '<link rel="stylesheet" href="' + base + '/' + p + '">').join('')
          + '<style>html { color-scheme: ' + scheme + '; } body { margin: 0; padding: 24px; background: Canvas; }</style>'
          + '<div class="scope" style="font-size:22px;width:880px"><table class="table"><caption>Settings</caption><thead><tr><th scope="col" data-grab aria-sort="ascending" id="a"><button type="button">Name</button></th><th scope="col" aria-sort="none" id="n"><button type="button">Status</button></th><th scope="col" data-figure aria-sort="descending" id="d"><button type="button">Default</button></th></tr></thead><tbody><tr><td>size</td><td>New</td><td data-figure>14</td></tr></tbody></table></div>';
        await tp.setContent(html, { waitUntil: 'load' });
        await tp.evaluate(() => document.fonts.ready);
        const marks = await tp.evaluate(() => [['a', '::before'], ['a', '::after'], ['n', '::after'], ['d', '::after']].map(([id, ps]) => {
          const e = document.getElementById(id), c = getComputedStyle(e, ps), w = parseFloat(c.width), gap = parseFloat(ps === '::before' ? c.marginRight : c.marginLeft);
          const t = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); const tr = r.getBoundingClientRect();
          return { id, ps, w, x0: ps === '::before' ? tr.left - gap - w : tr.right + gap, top: t.top, bottom: t.bottom, content: c.content, bg: c.backgroundColor, ink: getComputedStyle(e).color, forced: matchMedia('(forced-colors: active)').matches };
        }));
        const png = (await tp.screenshot({ clip: { x: 0, y: 0, width: 1000, height: 200 } })).toString('base64');
        const rows = await tp.evaluate(async ({ png, marks }) => {
          const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
          const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const g = cx.getImageData(2, 2, 1, 1).data;
          const ink = (x, y) => { const d = cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data; return Math.max(Math.abs(d[0] - g[0]), Math.abs(d[1] - g[1]), Math.abs(d[2] - g[2])) > 12; };
          const out = [];
          for (const m of marks) {
            let inside = 0, outside = 0;
            for (let y = Math.ceil(m.top); y < m.bottom - 2; y++) for (let x = Math.floor(m.x0 - 3); x < m.x0 + m.w + 3; x++) if (ink(x, y)) { if (x < m.x0 - 0.5 || x > m.x0 + m.w + 0.5) outside++; else inside++; }
            if (m.content === 'none' || m.content === 'normal') out.push(m.id + m.ps + ' has no box (content ' + m.content + ')');
            else if (inside < m.w) out.push(m.id + m.ps + ' paints ' + inside + ' pixels in its ' + m.w + 'px box: not drawn');
            else if (inside > 0.8 * m.w * m.w) out.push(m.id + m.ps + ' paints ' + inside + ' pixels of its ' + m.w + 'px square: it is filled, not a glyph');
            if (outside) out.push(m.id + m.ps + ' paints ' + outside + ' pixels outside its box');
            if (m.forced && m.bg !== m.ink) out.push(m.id + m.ps + ' is ' + m.bg + ' under forced colours, not its heading\'s forced text colour ' + m.ink + ' (L-199)');
          }
          return { rows: out, forced: marks[0].forced };
        }, { png, marks });
        return rows;
      };
      try {
        for (const scheme of ['light', 'dark']) {
          const { rows } = await shotMarks(scheme, false);
          check(!rows.length, name + ': pattern-table: the sort carets and the grabber paint inside their box and nothing outside it, at 22px, ' + scheme, rows.join('; ') + '. The mask-image of th::after and th[data-grab]::before in kit/patterns/table/table.css is lost or leaks, or the mark has no colour');
        }
        const { rows, forced } = await shotMarks('light', true);
        if (forced) check(!rows.length, name + ': pattern-table: under forced colours each mark still paints' + (name === 'webkit' ? ' (Playwright\'s WebKit matches the forced-colors query and forces no colour: there this line holds the rule\'s order and currentcolor, not the forced palette)' : ''), rows.join('; ') + '. The @media (forced-colors: active) rule in kit/patterns/table/table.css must give each mark forced-color-adjust: none, then preserve-parent-color, color: inherit and background-color: currentcolor, and come after the rules that set the mark\'s background, or the mask is blanked or takes the page\'s ink');
        else console.log('note  ' + name + ': the forced-colors query does not match here, so the table marks under forced colours are not tested');
      } finally { await tp.close().catch(() => {}); }
    }
    if (named({ layer: 'components', id: 'listbox' })) {
      // L-199 (D66, D115): a flush listbox's active row under forced colours. Its text and inset line must be the system's text colour (the list's own forced colour, never the page's ink: Chromium
      // keeps an author colour under `forced-color-adjust: none` unless `preserve-parent-color` follows it), and the line must paint against the row. Playwright's WebKit matches the forced-colors query and forces no colour: there this line holds the rule's order and `currentcolor`, not the forced palette; an engine whose query does not match prints a note.
      const lp = await context.newPage();
      try {
        const url = `${base}/__flush-listbox-forced.html`;
        await lp.route(url, (r) => r.fulfill({ contentType: 'text/html', body: ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/components/option/option.css', 'kit/components/listbox/listbox.css'].map((x) => `<link rel="stylesheet" href="${base}/${x}">`).join('')
          + `<style>body { margin: 0; padding: 24px; background: Canvas; }</style><div class="scope" style="font-size:22px;width:300px"><ui-listbox flush aria-label="Letters"><ui-option id="a">Alpha</ui-option><ui-option id="b" selected>Beta</ui-option><ui-option id="c">Gamma</ui-option></ui-listbox></div>`
          + `<script type="module">import '${base}/${defineOf['ui-option']}'; import '${base}/${defineOf['ui-listbox']}';</script>` }));
        const rows = []; let forced = false;
        for (const [sys, pageScheme] of [['light', 'dark'], ['dark', 'light']]) {
          await lp.emulateMedia({ colorScheme: sys, forcedColors: 'active' }).catch(() => {});
          await lp.goto(url, { waitUntil: 'load' });
          await lp.waitForFunction(() => customElements.get('ui-listbox') && customElements.get('ui-option'));
          await lp.evaluate((s) => { document.documentElement.style.colorScheme = s; }, pageScheme);
          for (const [id, keys] of [['a', ['Home']], ['b', ['Home', 'ArrowDown']]]) {
            await lp.focus('ui-listbox'); for (const k of keys) await lp.keyboard.press(k);
            await lp.waitForFunction((id) => document.getElementById(id).matches(':state(active)'), id);
            const m = await lp.evaluate((id) => {
              const o = document.getElementById(id), r = o.getBoundingClientRect(), st = getComputedStyle(o);
              return { forced: matchMedia('(forced-colors: active)').matches, color: st.color, list: getComputedStyle(o.parentElement).color, shadow: st.boxShadow, x: r.left, y: r.top + r.height / 2, w: r.width };
            }, id);
            forced = m.forced; if (!m.forced) continue;
            if (m.color !== m.list) rows.push(`${sys} system, row ${id}: its text is ${m.color}, not the list's forced ${m.list}`);
            if (!m.shadow.startsWith(m.list) || !m.shadow.includes('inset')) rows.push(`${sys} system, row ${id}: its inset line is ${m.shadow}, not ${m.list} inset`);
            const png = (await lp.screenshot({ clip: { x: 0, y: 0, width: 400, height: 300 } })).toString('base64');
            const got = await lp.evaluate(async ({ png, m }) => {
              const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
              const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
              const px = (x, y) => cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
              const lum = (p) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]); };
              const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
              // the row's own ground, painted (the author's tint on a selected row, else the list's), against its text colour (its computed colour drawn on a pixel) and its inset line at the row's edge
              const ground = px(m.x + m.w - 20, m.y), ink = (() => { cx.fillStyle = m.color; cx.fillRect(0, 0, 1, 1); return cx.getImageData(0, 0, 1, 1).data; })();
              const line = px(m.x + 1, m.y);
              return { text: ratio(ink, ground), line: ratio(line, ground) };
            }, { png, m });
            if (!(got.text >= 4.5)) rows.push(`${sys} system, row ${id}: its text is ${got.text.toFixed(2)}:1 against the row's own ground, under 4.5`);
            if (!(got.line >= 3)) rows.push(`${sys} system, row ${id}: its inset line is ${got.line.toFixed(2)}:1 against the row's own ground at the row's edge, under 3`);
          }
        }
        if (forced) check(!rows.length, `${name}: ui-listbox flush: under forced colours the active row, unselected and selected, has the system's text colour and a painted inset line, whichever scheme the page pins`, `${rows.join('; ')}. The @media (forced-colors: active) rule in kit/components/listbox/listbox.css needs forced-color-adjust: none, then forced-color-adjust: preserve-parent-color (Firefox does not parse it), color: inherit an inset line in currentcolor, and a selected row with no background of its own (its tint under the other scheme's forced text colour is unreadable)`);
        else console.log(`note  ${name}: the forced-colors query does not match here, so the flush listbox's forced-colours row is not tested`);
      } finally { await lp.close().catch(() => {}); }
    }
    if (named({ layer: 'components', id: 'treegrid' })) {
      // L-158: the tree grid's caret is a clip of an outline, so a box cannot say where it is drawn (a clip moved by 3px or a `top` on the rule leaves every box where it was). Read from a screenshot at 10, 14 and 22px:
      // the ink between the cell's start and its label is the caret, and its middle (the weight-centred row of its pixels) is the label's middle within half a pixel, on a row of text alone and on a line made taller by an inline-block.
      const cp = await context.newPage();
      try {
        const rows = [];
        for (const f of [10, 14, 22]) for (const [what, inner] of [['text alone', ''], ['an inline-block two lines tall', ' <span style="display:inline-block;height:2lh;width:2em"></span>']]) {
          const html = ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/patterns/index/index.css', 'kit/components/treegrid/treegrid.css'].map((p) => '<link rel="stylesheet" href="' + base + '/' + p + '">').join('')
            + '<style>html { color-scheme: light; } body { margin: 0; padding: 24px; background: Canvas; }</style>'
            + '<div class="scope" style="font-size:' + f + 'px;width:50em"><ui-treegrid aria-label="Files"><table class="index"><thead><tr><th>Name</th></tr></thead><tbody><tr id="kit" aria-expanded="false"><td id="c"><span id="lab">kit</span>' + inner + '</td></tr><tr aria-level="2"><td>core</td></tr></tbody></table></ui-treegrid></div>';
          await cp.setContent(html, { waitUntil: 'load' });
          await cp.evaluate(() => document.fonts.ready);
          const g = await cp.evaluate(() => { const c = document.getElementById('c').getBoundingClientRect(), l = document.getElementById('lab').getBoundingClientRect(); return { x0: c.left, x1: l.left, xr: c.right - 3, top: c.top, bottom: c.bottom, mid: l.top + l.height / 2 }; });
          const png = (await cp.screenshot({ clip: { x: 0, y: 0, width: 1300, height: 300 } })).toString('base64');
          const got = await cp.evaluate(async ({ png, g }) => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
            const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
            const bg = cx.getImageData(2, 2, 1, 1).data; let sum = 0, weighted = 0;
            const far = (y) => { const d = cx.getImageData(Math.floor(g.xr), y, 1, 1).data; return Math.max(Math.abs(d[0] - bg[0]), Math.abs(d[1] - bg[1]), Math.abs(d[2] - bg[2])) > 12; }; // a row ruled across the cell is the line, not the caret
            for (let y = Math.floor(g.top); y < Math.ceil(g.bottom); y++) if (!far(y)) for (let x = Math.ceil(g.x0 + 1); x < Math.floor(g.x1 - 1); x++) { const d = cx.getImageData(x, y, 1, 1).data, w = Math.max(Math.abs(d[0] - bg[0]), Math.abs(d[1] - bg[1]), Math.abs(d[2] - bg[2])); sum += w; weighted += w * (y + 0.5); }
            return { sum, y: sum ? weighted / sum : null };
          }, { png, g });
          if (!got.sum) rows.push(f + 'px ' + what + ': no caret is drawn before the label');
          else if (!(Math.abs(got.y - g.mid) <= 0.5)) rows.push(f + 'px ' + what + ': the drawn caret is ' + (got.y - g.mid).toFixed(2) + 'px from its label\'s middle');
        }
        check(!rows.length, name + ': ui-treegrid: the caret as drawn (its painted pixels) is within half a pixel of its label\'s middle, at 10, 14 and 22px', rows.join('; ') + '. The caret rule in kit/components/treegrid/treegrid.css moves the paint (a clip, a top, a transform) off the box the layout test reads');
      } finally { await cp.close().catch(() => {}); }
    }
    if (!only || only.has('materials')) {
      // L-118 (D90): the rim is the border, one stroke. Read from painted pixels at 3x, each edge's midpoint (mean of five points along it) at half a border width of depth, then at 1.5 to 4.5: under each
      // lit material, in both schemes, a card, a default button and a primary button are brighter in the middle of the top and left stroke than just inside it; an input's stroke is its own edge colour; and on no edge
      // is there a second line within three border widths inside the stroke (a depth brighter, or darker, than the depths on both sides of it, or a bright one beside the stroke that ends at once where a falloff fades). The fixture draws the look before L-118 (a clear edge, an inset lit line inside it).
      const rp3 = await browser.newPage({ deviceScaleFactor: 3, viewport: { width: 640, height: 200 } });
      const rimShot = async (material, scheme, old) => {
        await rp3.evaluate(async ({ material, scheme, old }) => {
          document.documentElement.style.colorScheme = scheme;
          document.body.innerHTML = `<div id="rim" class="scope" data-material="${material}" style="position:fixed;inset:0;font-size:14px;background:var(--color-mid)">
            <ui-card id="card" style="position:absolute;left:20px;top:20px;width:120px;height:120px"></ui-card><ui-button id="button" style="position:absolute;left:180px;top:20px;width:120px">A</ui-button>
            <ui-button id="primary" variant="primary" style="position:absolute;left:180px;top:80px;width:120px">A</ui-button><ui-input id="input" aria-label="x" style="position:absolute;left:340px;top:20px;width:120px"></ui-input>
            <i id="edge" style="position:absolute;left:500px;top:20px;width:40px;height:40px;background:var(--color-edge)"></i></div>`
            + (old ? '<style>#rim > :is(ui-card, ui-button) { border-color: transparent; box-shadow: inset 1px 1px 0 var(--o), inset -1px -1px 0 var(--o2); --o: rgb(255 255 255 / 0.9); --o2: rgb(0 0 0 / 0.3); } #rim > ui-card { background: var(--color-over-1); } #rim > ui-button { background: var(--color-over-1); } #rim > ui-button[variant="primary"] { background: var(--color-accent); } #rim > ui-input { box-shadow: inset 0 0 0 1px var(--color-mid), inset 0 0 0 2px light-dark(red, white); }</style>' : '');
          await Promise.all([...document.querySelectorAll('#rim > *')].map((e) => e.settled));
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }, { material, scheme, old });
        const png = (await rp3.screenshot()).toString('base64');
        return rp3.evaluate(async ({ png }) => {
          const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
          const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const at = (x, y) => [...cx.getImageData(Math.floor(x * 3), Math.floor(y * 3), 1, 1).data].slice(0, 3);
          const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
          const Y = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          const swatch = at(520, 40), out = [];
          for (const id of ['card', 'button', 'primary', 'input']) {
            const el = document.getElementById(id), b = el.getBoundingClientRect(), B = parseFloat(getComputedStyle(el).borderTopWidth), mx = b.left + b.width / 2, my = b.top + b.height / 2;
            const sides = { top: (d, o) => [mx + o, b.top + d], left: (d, o) => [b.left + d, my + o], bottom: (d, o) => [mx + o, b.bottom - d], right: (d, o) => [b.right - d, my + o] };
            for (const [side, pos] of Object.entries(sides)) {
              const depth = (k) => [-2, -1, 0, 1, 2].reduce((s, o) => s + Y(at(...pos((k + 0.5) * B, o))), 0) / 5;
              const p = [0, 1, 2, 3, 4].map(depth);
              if (id === 'input') { const c = at(...pos(0.5 * B, 0)); if (c.some((v, n) => Math.abs(v - swatch[n]) > 4)) out.push(`${id} ${side}: the stroke is rgb(${c}), not its edge rgb(${swatch})`); }
              else if (['top', 'left'].includes(side) && !(p[0] > p[1] + 0.008)) out.push(`${id} ${side}: the stroke is not the lit line (${p[0].toFixed(3)}, just inside it ${p[1].toFixed(3)})`);
              for (let k = 1; k <= 3; k++) { const u = p[k] - p[k - 1], v = p[k] - p[k + 1]; if (Math.min(Math.abs(u), Math.abs(v)) > 0.012 && u * v > 0) out.push(`${id} ${side}: a second line ${k} border width${k > 1 ? 's' : ''} inside the stroke (${p.map((x) => x.toFixed(3)).join(' ')})`); }
              if (p[1] - p[2] > 0.02 + 3 * Math.abs(p[2] - p[3])) out.push(`${id} ${side}: a line beside the stroke, which ends in one border width where a falloff fades (${p.map((x) => x.toFixed(3)).join(' ')})`);
            }
          }
          return out;
        }, { png });
      };
      try {
        await rp3.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${['card', 'button', 'input'].map((id) => `import '/kit/components/${id}/${id}.define.js';`).join('\n')}\nwindow.rimReady = true;\n` }));
        await rp3.goto(`${base}/kit/test/`); await rp3.waitForFunction(() => window.rimReady);
        const bad = [], blind = [];
        for (const material of ['physical', 'frosted-glass', 'liquid-glass']) for (const scheme of ['light', 'dark']) {
          for (const x of await rimShot(material, scheme, false)) bad.push(`${material}, ${scheme}: ${x}`);
          const seen = await rimShot(material, scheme, true);
          for (const id of ['card', 'button', 'primary', 'input']) if (!seen.some((x) => x.startsWith(`${id} `))) blind.push(`${material}, ${scheme}: the fixture's ${id} is not caught`);
        }
        check(!bad.length && !blind.length, `${name}: materials: the rim is the border, one stroke: the top and left stroke of a card, a default and a primary button is the lit line, an input's is its edge, and no second line is painted within three border widths inside, under each lit material, light and dark (24 parts, their old look caught)`, [...bad, ...blind].slice(0, 6).join('; '));
        // Forced colours (Chromium and Firefox force the palette; not run in WebKit, which prints a note: Playwright's WebKit matches the forced-colors query and forces no colour). Read first without them: the border is clear under a gradient in Chromium and two-tone with no gradient in Firefox, so a border that is only
        // "not clear" proves nothing in Firefox. With them each side of a card, a default, a primary button and an input is the engine's CanvasText, 1px solid, computed and painted, and differs from the ground inside it;
        // the engine sets a gradient's background-image to none, so Chromium paints no rim over or under it. The fixture keeps the parts' own colours (forced-color-adjust: none).
        const forcedShot = async (keep) => {
          await rimShot('physical', 'light', false);
          if (keep) await rp3.evaluate(() => document.body.append(Object.assign(document.createElement('style'), { textContent: '#rim > * { forced-color-adjust: none; }' })));
          const png = (await rp3.screenshot()).toString('base64');
          return rp3.evaluate(async ({ png }) => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
            const at = (x, y) => [...cx.getImageData(Math.floor(x * 3), Math.floor(y * 3), 1, 1).data].slice(0, 3);
            const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = 'forced-color-adjust: none; color: CanvasText'; const text = getComputedStyle(probe).color; probe.remove();
            const far = (a, b) => a.some((v, n) => Math.abs(v - b[n]) > 4), want = text.match(/\d+/g).slice(0, 3).map(Number), out = [];
            for (const id of ['card', 'button', 'primary', 'input']) {
              const el = document.getElementById(id), c = getComputedStyle(el), b = el.getBoundingClientRect(), x = b.left + b.width / 2 + 20, y = b.top + b.height / 2;
              if (c.backgroundImage !== 'none') out.push(`${id}: its background-image is ${c.backgroundImage.slice(0, 60)}`);
              for (const [side, px, inner] of [['Top', [x, b.top + 0.5], [x, b.top + 4.5]], ['Left', [b.left + 0.5, y], [b.left + 4.5, y]], ['Bottom', [x, b.bottom - 0.5], [x, b.bottom - 4.5]], ['Right', [b.right - 0.5, y], [b.right - 4.5, y]]]) {
                const said = `${c[`border${side}Width`]} ${c[`border${side}Style`]} ${c[`border${side}Color`]}`, p = at(...px), q = at(...inner);
                if (said !== `1px solid ${text}`) out.push(`${id}: its ${side.toLowerCase()} border is ${said}, not 1px solid ${text}`);
                if (far(p, want)) out.push(`${id}: its ${side.toLowerCase()} border is painted rgb(${p}), not ${text}`);
                if (!far(p, q)) out.push(`${id}: its ${side.toLowerCase()} border is painted as the ground inside it, rgb(${q})`);
              }
            }
            return { on: matchMedia('(forced-colors: active)').matches, out };
          }, { png });
        };
        const own = await forcedShot(false);
        await rp3.emulateMedia({ forcedColors: 'active' }).catch(() => {});
        const forced = await forcedShot(false), kept = forced.on ? await forcedShot(true) : null;
        const blindTo = (r) => ['card', 'button', 'primary', 'input'].filter((id) => !r.out.some((x) => x.startsWith(`${id}: its top border is painted`)) || !r.out.some((x) => x.startsWith(`${id}: its bottom border is 1px`)));
        if (forced.on && name !== 'webkit') check(!own.on && !forced.out.length && !blindTo(own).length && !blindTo(kept).length, `${name}: materials: under forced colours each side of a lit part's border is 1px of the system's text colour, computed and painted, with no gradient (without them, and with forced-color-adjust: none, all four parts are told apart)`, [...forced.out, ...blindTo(own).map((id) => `without forced colours ${id} reads the same`), ...blindTo(kept).map((id) => `with forced-color-adjust: none ${id} reads the same`)].slice(0, 6).join('; '));
        else console.log(`note  ${name}: forced colours cannot be emulated here (this line is not run in WebKit), so the lit parts' border under forced colours is not tested`);
      } finally { await rp3.close().catch(() => {}); }
      // L-128: a surface that paints a rim has a ground. The list is every kit rule whose background layers a `--_…-rim` over a ground (RIM_RULES, read from the stylesheets); each must have an element on the page, made by
      // its item's examples, its private components' and RIM_MARKUP, and under each lit material, light and dark, its computed background colour must not be clear: a rim layer an engine cannot parse takes the ground with it (Firefox, the
      // drawer and the sidebar). An element that a rule of the same sheet gives a ground with no rim (a quiet button) is passed over. The fixture makes the drawer's and the sidebar's rim a layer no engine parses.
      const rp4 = await context.newPage();
      try {
        const owners = [...layerEls, ...layerPatterns].filter((x) => RIM_RULES.some((r) => x.css.includes(r.file)));
        await rp4.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.rimReady = true;\n` }));
        await rp4.goto(`${base}/kit/test/`); await rp4.waitForFunction(() => window.rimReady);
        const markup = [...owners.flatMap((x) => [x.m.example, ...(x.m.examples ?? []).map((e) => e.markup)]), ...RIM_MARKUP].filter(Boolean);
        const read = await rp4.evaluate(async ({ css, defines, markup, rules, materials }) => {
          for (const f of css) if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === new URL(`/${f}`, location.href).href)) await new Promise((r) => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/${f}`, onload: r, onerror: r })));
          for (const d of defines) await import(`/${d}`);
          const host = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'scope' })), out = { missing: [], bare: [], fixture: [] };
          host.style.fontSize = '14px';
          host.innerHTML = markup.map((m) => `<form>${m}</form>`).join('');
          await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled));
          const held = rules.map((r) => ({ ...r, els: [...document.querySelectorAll(r.plain)].filter((e) => !r.drops.some((d) => e.matches(d))) }));
          for (const r of held) if (!r.els.length) out.missing.push(`${r.file}: no element is \`${r.selector}\``);
          const clear = (c) => /^transparent$|^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(c);
          const sweep = () => { const bad = []; for (const m of materials) for (const scheme of ['light', 'dark']) { host.dataset.material = m; host.style.colorScheme = scheme; for (const r of held) for (const e of r.els) { const c = getComputedStyle(e).backgroundColor; if (clear(c)) { bad.push(`${r.file} \`${r.selector}\`: ${c} under ${m}, ${scheme}`); break; } } } return bad; };
          out.bare = sweep();
          const st = document.head.appendChild(document.createElement('style'));
          st.textContent = 'dialog.drawer { --_pattern-drawer-rim: linear-gradient(red, red) border-box no-such-box,; } shell-app-sidebar { --_shell-app-sidebar-rim: linear-gradient(red, red) border-box no-such-box,; }';
          out.fixture = sweep(); st.remove(); host.remove();
          return out;
        }, { css: [...new Set(owners.flatMap((x) => x.css))], defines: layerEls.filter((x) => x.layer !== 'components').map((x) => x.define), markup, rules: RIM_RULES, materials: ['physical', 'frosted-glass', 'liquid-glass'] });
        const fixture = ['drawer.css', 'sidebar.css'].filter((f) => !['physical', 'frosted-glass', 'liquid-glass'].every((m) => read.fixture.some((x) => x.includes(f) && x.includes(m))));
        check(RIM_RULES.length > 0 && !read.missing.length && !read.bare.length && !fixture.length, `${name}: materials: every surface that paints a rim has a ground, opaque or translucent, under each lit material, light and dark (${RIM_RULES.length} rules of the components, patterns, blocks and shells; a fixture's lost ground is caught)`, [...read.missing, ...read.bare, ...fixture.map((f) => `the fixture's ${f} is not caught`)].slice(0, 8).join('; '));
      } finally { await rp4.close().catch(() => {}); }
    }
    if (named({ layer: 'components', id: 'progress' })) {
      // An indeterminate bar marches (the user's word: "An animated indeterminate bar"): one running animation on the fill, of the busy cycle, slower under reduced motion. The march is
      // read from the screenshot too: half a dash in is a dash and a dash and a half in a gap, and half a period on they have swapped (a computed background-position cannot say what is painted).
      const march = (half) => page.evaluate(async ({ define, half }) => {
        if (!customElements.get('ui-progress')) await import(new URL('/' + define, location.href).href);
        document.getElementById('progress-shot')?.remove();
        const wrap = document.createElement('div'); wrap.id = 'progress-shot';
        wrap.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:100px;z-index:2147483647;background:white';
        wrap.innerHTML = '<div class="scope" style="position:absolute;left:20px;top:20px;width:260px;font-size:54px"><ui-progress aria-label="Working"></ui-progress></div>';
        document.body.append(wrap);
        const el = wrap.querySelector('ui-progress'); await el.settled;
        const fill = el.querySelector('[data-part="fill"]');
        const anims = document.getAnimations().filter((a) => a.effect?.target === fill);
        const period = anims[0]?.effect.getComputedTiming().duration ?? null;
        if (anims[0]) { anims[0].pause(); anims[0].currentTime = half ? period / 2 : 0; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const box = el.getBoundingClientRect();
        const dash = (() => { const i = document.createElement('i'); i.style.cssText = 'position:absolute;width:var(--_progress-dash)'; el.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; })();
        return { running: anims.length, period, x: box.left + dash / 2, x2: box.left + 1.5 * dash, y: box.top + box.height / 2, dash };
      }, { define: defineOf['ui-progress'], half }).catch((e) => ({ error: `threw ${first(e)}` }));
      const painted = async (m) => {
        const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 100 } })).toString('base64');
        return page.evaluate(async ({ png, m }) => {
          const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const cv = new OffscreenCanvas(300, 100), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const at = (x) => { const p = cx.getImageData(Math.floor(x), Math.floor(m.y), 1, 1).data; return [p[0], p[1], p[2]]; };
          return [at(m.x), at(m.x2)];
        }, { png, m }).catch((e) => `threw ${first(e)}`);
      };
      const at0 = await march(false), px0 = await painted(at0);
      const atHalf = await march(true), pxHalf = await painted(atHalf);
      await page.evaluate(() => document.getElementById('progress-shot')?.remove());
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const slow = await march(false);
      await page.evaluate(() => document.getElementById('progress-shot')?.remove());
      await page.emulateMedia({ reducedMotion: null });
      // Half a dash in and a dash and a half in: a dash and a gap at the start, and the other way round half a period on (the dashes moved one dash).
      const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) > 24;
      const differ = Array.isArray(px0) && Array.isArray(pxHalf) && far(px0[0], px0[1]) && far(px0[0], pxHalf[0]) && far(px0[1], pxHalf[1]) && !far(px0[0], pxHalf[1]) && !far(px0[1], pxHalf[0]);
      check(at0.running === 1 && at0.period === 1000 && slow.running === 1 && slow.period === 3000 && differ, `${name}: ui-progress: indeterminate, its dashes march, one dash and gap a second, slower under prefers-reduced-motion, and the paint moves`, `with no preference the fill has ${JSON.stringify(at0)}, with reduce ${JSON.stringify(slow)}; half a dash and a dash and a half in, the pixels are ${JSON.stringify(px0)} at the start and ${JSON.stringify(pxHalf)} half a period on. One animation of 1000 and then 3000 ms, and a dash and a gap that have swapped, are wanted: kit/components/progress/progress.css's ui-progress-march or its reduced-motion rule is lost`);
    }
    if (!partial) {
    // Reduced motion stays with each component: with the preference on, a switch's track has no transition.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await page.evaluate(() => { const sw = document.createElement('ui-switch'); document.body.append(sw); const track = sw.querySelector('[data-part="track"]'); const out = track ? [getComputedStyle(track).transitionDuration, getComputedStyle(track, '::before').transitionDuration] : null; sw.remove(); return out; });
    await page.emulateMedia({ reducedMotion: null });
    check(reduced?.every((d) => d === '0s') === true, `${name}: ui-switch: its transition is 0s under prefers-reduced-motion`, `the track and its thumb have transition-duration ${JSON.stringify(reduced)}: the @media (prefers-reduced-motion: reduce) rule in kit/components/switch/switch.css is lost`);
    // Only Chromium lets the check force a garbage collection, so only it prints this line. 20 plain fields are the control group: if they survive, the GC call did not work.
    if (name === 'chromium') {
      const cdp = await context.newCDPSession(page);
      await page.evaluate(() => {
        // Each group has its own host: a leaked field keeps its parent alive, and a shared host would keep the control group alive with it.
        const hosts = [document.createElement('div'), document.createElement('div')];
        document.body.append(...hosts);
        const make = (host, inner) => { const f = document.createElement('ui-field'); f.label = 'L'; f.innerHTML = inner; host.append(f); return new WeakRef(f); };
        window.leakRefs = { never: [], plain: [] };
        for (let i = 0; i < 20; i++) { window.leakRefs.never.push(make(hosts[0], '<x-never-defined></x-never-defined><ui-input name="n"></ui-input>')); window.leakRefs.plain.push(make(hosts[1], '<ui-input name="n"></ui-input>')); }
        return new Promise((r) => setTimeout(() => { for (const f of document.querySelectorAll('body > div > ui-field')) f.remove(); for (const h of hosts) h.remove(); r(); }, 50));
      });
      for (let i = 0; i < 5; i++) { await page.waitForTimeout(100); await cdp.send('HeapProfiler.collectGarbage'); }
      const left = await page.evaluate(() => ({ never: window.leakRefs.never.filter((r) => r.deref()).length, plain: window.leakRefs.plain.filter((r) => r.deref()).length }));
      check(left.never === 0 && left.plain === 0, `chromium: a removed ui-field waiting on an element that is never defined is collected (${left.never} of 20 left)`,
        left.plain ? `the control group of plain fields was not collected (${left.plain} of 20 left): the forced GC did not work, so this line proves nothing` : 'a pending customElements.whenDefined keeps the field alive: look at watch() in kit/components/field/field.js; its callback must hold only weak references');
      await cdp.detach();
    }
    }
    await page.close();
    })();
    // The bound, on this side (a hung page answers nothing): stalled, past the checks' bound, or past the cap.
    let why = '';
    const kitEnd = await new Promise((done) => {
      const timer = setInterval(() => {
        const quiet = Date.now() - (suiteMs === null ? Math.min(...beats.filter((_, i) => !shardDone[i])) : beat);
        why = suiteMs === null && quiet > SUITE_STALL_MS ? `no test started for ${SUITE_STALL_MS / 1000}s` : suiteMs !== null && quiet > SUITE_BOUND_MS ? `the checks after the suite took more than ${SUITE_BOUND_MS / 1000}s` : Date.now() - kitStart > SUITE_CAP_MS ? `the whole part took more than ${SUITE_CAP_MS / 1000}s` : '';
        if (why) { clearInterval(timer); done(TIMED_OUT); }
      }, 250);
      kitPart.then(() => { clearInterval(timer); done(undefined); }, (error) => { clearInterval(timer); done({ error }); });
    });
    kitPart.catch(() => {});
    if (kitEnd?.error) {
      abandoned = true;
      report(false, `${name}: kit suite failed: ${first(kitEnd.error)}`, `a call on the suite page /kit/test/ threw before the suite and its checks finished. The ${name} browser was closed and the other engines ran. ${errors.join(' | ')}`);
      for (const b of ownBrowsers) await closeBrowser(b);
      await closeBrowser(browser);
      return;
    }
    if (kitEnd === TIMED_OUT) {
      abandoned = true;
      // Where it stopped. The page may not answer, so the question has a bound of its own.
      const stalled = shardPages[beats.reduce((m, b, i) => (!shardDone[i] && (m < 0 || b < beats[m]) ? i : m), -1)] ?? page; // the page whose last test started longest ago
      const at = suiteMs !== null ? null : await Promise.race([stalled.evaluate(() => ({ running: window.running, ran: window.ran })).catch(() => null), new Promise((r) => setTimeout(() => r(null), 2000))]);
      const where = suiteMs !== null ? `The suite page finished in ${(suiteMs / 1000).toFixed(1)}s; the checks that follow it on that page did not.`
        : at?.running ? `The suite page had not finished: ${at.ran} tests were done and "${at.running}" was running.` : 'The suite page had not finished and did not answer when asked which test was running.';
      const loaded = loads > 1 ? ` The page loaded ${loads} times: a test navigated it (a form that was submitted, for instance), and the suite started over.` : '';
      report(false, `${name}: kit suite timed out: ${why}`, `the suite page /kit/test/ stopped: a test or a component hangs, usually a loop that never ends or a wait that is never met (a slow suite does not trip this: the bound is ${SUITE_STALL_MS / 1000}s without a test starting, ${SUITE_BOUND_MS / 1000}s for the checks after the suite, ${SUITE_CAP_MS / 1000}s in all). ${where}${loaded} The ${name} browser was closed and the other engines ran. ${errors.join(' | ')}`);
      for (const b of ownBrowsers) await closeBrowser(b);
      await closeBrowser(browser);
      return;
    }
    if (shardList.length > 1) console.log(`time  ${name}: the kit suite ran in ${shardList.length} pages, each ended after ${shardMs.map((ms) => `${(ms / 1000).toFixed(1)}s`).join(', ')}`);
    console.log(`time  ${name}: the kit suite page finished in ${(suiteMs / 1000).toFixed(1)}s and its checks ${((Date.now() - kitStart - suiteMs) / 1000).toFixed(1)}s after${loads > 1 ? `; the page loaded ${loads} times` : ''}`);

    // the demo and the jig, bounded together by PAGES_BOUND_MS: a call on a hung page never returns
    const pagesPart = partial && !only.has('pages') ? Promise.resolve() : (async () => {
    // the demo: loads clean, and every ui-select on it is named and one control tall
    page = await context.newPage();
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    iconsAsked = [];
    let cdp = name === 'chromium' ? await context.newCDPSession(page) : null;
    await page.goto(`${base}/demo/`);
    await page.waitForFunction(() => customElements.get('demo-rating'), null, { timeout: 15000 }).catch(() => {});
    const demo = await page.evaluate(async () => {
      const settled = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await settled();
      const selects = [...document.querySelectorAll('ui-select')].map((box) => {
        const named = !!([...(box.labels ?? [])].find((l) => l.textContent.trim()) || box.getAttribute('aria-label')?.trim() || box.getAttribute('aria-labelledby')?.trim());
        const probe = document.createElement('div');
        probe.style.height = 'var(--control-height)';
        box.parentElement.appendChild(probe);
        const want = probe.getBoundingClientRect().height;
        probe.remove();
        return { name: box.id || box.getAttribute('name') || box.getAttribute('aria-label') || box.localName, role: box.internals?.role ?? null, options: box.querySelectorAll(':scope > [data-part="list"] > ui-option').length, native: box.querySelectorAll('select').length, named, height: box.getBoundingClientRect().height, want };
      });
      const undefinedTags = [...new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t) && !customElements.get(t)))];
      return { defined: !!customElements.get('ui-field'), undefinedTags, tags: new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => t.startsWith('ui-'))).size, selects };
    });
    check(demo.defined && !demo.undefinedTags.length && !errors.length, `${name}: the demo loads with no error and defines every ui-* tag it holds (${demo.tags} tags)`, [!demo.defined && 'ui-field is not defined on /demo/', demo.undefinedTags.length && `not defined: ${demo.undefinedTags.join(', ')}: add the define import to demo/demo.js`, ...errors].filter(Boolean).join(' | '));
    const bad = demo.selects.flatMap((x) => [x.role !== 'combobox' && `${x.name}: role ${JSON.stringify(x.role)}, not combobox`, !x.options && `${x.name}: no ui-option in its list part`, x.native && `${x.name}: a native select inside`, !x.named && `${x.name}: no label text, aria-label or aria-labelledby`, x.height !== x.want && `${x.name}: ${x.height}px tall, a control is ${x.want}px`].filter(Boolean));
    check(demo.selects.length > 0 && !bad.length, `${name}: every ui-select on the demo is named and one control tall (${demo.selects.length} found)`, demo.selects.length ? bad.join(' | ') : 'no ui-select found on the demo');
    await page.waitForFunction(() => [...document.querySelectorAll('ui-icon[name]')].every((i) => i.querySelector(':scope > svg[data-part="glyph"]')), null, { timeout: 5000 }).catch(() => {});
    // Nothing changes on a page that does not load tokens/fonts.css: every role keeps the body stack, a number's text and a mono textarea the monospace fallback.
    // The demo has no .t-display and no ui-textarea[mono]: a probe stands in for each that is missing, and is removed.
    const faces = await page.evaluate(() => {
      const of = (css) => { const p = document.createElement('span'); p.style.fontFamily = css; document.body.append(p); const v = getComputedStyle(p).fontFamily; p.remove(); return v; };
      const probes = [];
      const pick = (selector, make) => { let el = document.querySelector(selector); if (!el) { el = make(); document.body.append(el); probes.push(el); } return el; };
      const span = (cls) => () => { const e = document.createElement('span'); e.className = 'ty ' + cls; return e; };
      const els = [
        ['.t-display', pick('.t-display', span('t-display')), 'body'],
        ['.t-heading', pick('.t-heading', span('t-heading')), 'body'],
        ['.t-subheading', pick('.t-subheading', span('t-subheading')), 'body'],
        ['.t-kicker', pick('.t-kicker', span('t-kicker')), 'body'],
        ['a ui-number text part', document.querySelector('ui-number > [data-part="text"]'), 'mono'],
        ['a ui-textarea[mono]', pick('ui-textarea[mono]', () => { const e = document.createElement('ui-textarea'); e.setAttribute('mono', ''); e.setAttribute('aria-label', 'probe'); return e; }), 'mono'],
      ];
      const out = { body: of('var(--font-body)'), mono: of('ui-monospace, Menlo, monospace'), found: els.map(([what, el, want]) => [what, el ? getComputedStyle(el).fontFamily : null, want]) };
      probes.forEach((e) => e.remove());
      return out;
    });
    const faceProblems = faces.found.map(([what, got, want]) => [what, got, faces[want]]).filter(([, got, want]) => got === null || got !== want).map(([what, got, want]) => `${what} is ${got}, expected ${want}`);
    // The page base: reset.css is linked, so the root has the mid rung, the body face and the body line. Each is compared with the token read on the page.
    const pageBase = await page.evaluate(() => {
      const of = (css, prop, host = document.body) => { const p = document.createElement('span'); p.style[prop] = css; host.append(p); const v = getComputedStyle(p)[prop]; p.remove(); return v; };
      const root = getComputedStyle(document.documentElement), body = getComputedStyle(document.body);
      return { paper: [root.backgroundColor, of('var(--color-mid)', 'backgroundColor')], line: [body.lineHeight, of('var(--line-body)', 'lineHeight')], family: [root.fontFamily, of('var(--font-body)', 'fontFamily')] };
    });
    const baseProblems = Object.entries(pageBase).filter(([, [got, want]]) => !got || got !== want).map(([what, [got, want]]) => `${what}: ${got}, expected ${want}`);
    // The command palette's trigger hugs its content (L-024: block-command is display: contents, and the section's column stretched it across the page).
    const hug = await page.evaluate(() => { const b = document.querySelector('#command [data-part="trigger"]'); const w = b.getBoundingClientRect().width; b.style.width = 'max-content'; const own = b.getBoundingClientRect().width; b.style.width = ''; return [w, own]; });
    check(Math.abs(hug[0] - hug[1]) <= 0.5, `${name}: the demo's command palette trigger is as wide as its content`, `it is ${hug[0]}px wide, its content ${hug[1]}px: the trigger's rule in demo/index.html`);
    check(!baseProblems.length, `${name}: the demo has the page base: the root background is the mid rung, its font the body face, the body line height the body line`, baseProblems.join(' | ') + '. The page must link tokens/reset.css after the token files');
    check(!faceProblems.length, `${name}: the demo keeps the body face on display, heading, subheading and kicker and the monospace fallback on a number's text and a mono textarea`, faceProblems.join(' | ') + '. The demo must not load tokens/fonts.css, --font-display must default to the body face, and --font-mono must be declared nowhere but tokens/fonts.css');
    const demoInputs = await inputsOf(page, cdp);
    // demo/icons.js registers every icon the demo draws and turns the CDN off (D21 stays the kit's default): a page published as one file may not reach it. The route above answers any request, so the line reads the requests and the glyphs.
    // A name with its size: each size draws its own weight (ui-icon's WEIGHTS), so a page registers each weight its icons' sizes ask for.
    const iconsOf = () => [...document.querySelectorAll('ui-icon[name]')].map((i) => ({ name: `${i.getAttribute('name')} at ${['sm', 'lg'].includes(i.getAttribute('size')) ? i.getAttribute('size') : 'md'}`, drawn: !!i.querySelector(':scope > svg[data-part="glyph"]') }));
    const iconLine = (found, asked) => [!found.length && 'the page has no ui-icon', found.some((i) => !i.drawn) && 'drawn blank: ' + [...new Set(found.filter((i) => !i.drawn).map((i) => i.name))].join(', ') + ' (add the path data of the weight that size draws in, sm bold, md regular, lg light, to registerIcons in demo/icons.js)', asked.length && 'requested from the network: ' + asked.join(', ')].filter(Boolean);
    const icons = await page.evaluate(iconsOf);
    const iconProblems = iconLine(icons, iconsAsked);
    check(!iconProblems.length, `${name}: every ui-icon on the demo is drawn from the page's own icons, and none is requested from the network (${new Set(icons.map((i) => i.name)).size} names at their sizes)`, iconProblems.join(' | '));
    // The colour scheme: no attribute follows the OS preference, and data-theme forces one whatever the OS says. The mid rung is the root's background, accent a primary button's.
    {
      const read = () => page.evaluate(() => [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.querySelector('ui-button[variant="primary"]')).backgroundColor]);
      // A step's colour as this engine computes the source's own css (D74: OKLCH, passed through), on a probe in the page, so the expectation is never a hand conversion.
      const src = await colorSource(), rgbOf = (m, sc, n) => page.evaluate((v) => { const i = document.createElement('i'); i.style.color = v; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, src[sc].steps[n][m].css);
      const slateBlue = [await rgbOf('light', 'slate', 2), await rgbOf('light', 'blue', 9)], sandBlue = [await rgbOf('dark', 'sand', 1), await rgbOf('dark', 'blue', 9)]; // the mid rung and accent, from the source file
      const got = [];
      try {
        for (const [scheme, theme, want, label] of [['light', null, slateBlue, 'light media'], ['dark', null, sandBlue, 'dark media'], ['dark', 'light', slateBlue, 'data-theme light under dark media'], ['light', 'dark', sandBlue, 'data-theme dark under light media']]) {
          await page.emulateMedia({ colorScheme: scheme });
          await page.evaluate((t) => (t ? document.documentElement.setAttribute('data-theme', t) : document.documentElement.removeAttribute('data-theme')), theme);
          const now = await read();
          if (now.join() !== want.join()) got.push(`${label}: ${now.join(' / ')}, expected ${want.join(' / ')}`);
          // Every link in the demo's sections (the header's are block-nav-menu's) reads accent 11 of the scheme's accent scale (L-024: the Structures grid's links had the browser's link colour).
          const link = want === slateBlue ? await rgbOf('light', 'blue', 11) : await rgbOf('dark', 'blue', 11);
          const off = await page.evaluate(() => [...document.querySelectorAll('main > section a[href]')].map((a) => [a.textContent.trim(), getComputedStyle(a).color]));
          if (!off.length) got.push(`${label}: no section holds a link`);
          for (const [text, color] of off) if (color !== link) got.push(`${label}: the link "${text}" is ${color}, expected accent 11 ${link}`);
        }
      } finally { await page.emulateMedia({ colorScheme: null }); await page.evaluate(() => document.documentElement.removeAttribute('data-theme')); }
      check(!got.length, `${name}: the colour scheme follows prefers-color-scheme and data-theme, and every link in the demo's sections reads accent 11`, got.join(' | ') + ' (the links: the demo\'s link rule in demo/index.html; the mid rung and accent of slate and blue in light, sand and blue in dark, from tokens/color/source/radix/: tokens/color/color.css)');
    }
    // The JSX example (L-297): the page the README's command bundles loads, and a ui-button, a ui-input and a ui-field are drawn at control height (30px at 14px text); with the input's stylesheet left out it is not.
    {
      const fake = 'http://affine-example.test';
      const load = async (css) => {
        const pg = await context.newPage(), errs = [];
        pg.on('pageerror', (e) => errs.push(e.message));
        await pg.route(`${fake}/**`, (r) => {
          const path = new URL(r.request().url()).pathname;
          if (path === '/index.html') return r.fulfill({ contentType: 'text/html', body: exampleJsx.index });
          if (path === '/dist/app.js') return r.fulfill({ contentType: 'text/javascript', body: exampleJsx.js });
          if (path === '/dist/styles.css') return r.fulfill({ contentType: 'text/css', body: css });
          return r.fulfill({ status: 404, body: '' });
        });
        try {
          await pg.goto(`${fake}/index.html`);
          await pg.waitForFunction(() => customElements.get('ui-input') && document.querySelector('ui-button'), null, { timeout: 15000 }).catch(() => {});
          const m = await pg.evaluate(async () => {
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            document.body.style.fontSize = '14px';
            const h = (s) => document.querySelector(s)?.getBoundingClientRect().height ?? null, w = (s) => document.querySelector(s)?.getBoundingClientRect().width ?? null;
            return { button: h('ui-button'), input: h('ui-input'), inputWidth: w('ui-input'), label: document.querySelector('ui-field')?.textContent.includes('Email') };
          });
          return { ...m, errs };
        } finally { await pg.close(); }
      };
      if (!exampleJsx) check(false, `${name}: the JSX example's bundled page loads with a ui-button and a ui-input at control height`, 'the examples section did not build the page: read its lines above');
      else {
        const good = await load(exampleJsx.css), less = await load(exampleJsx.lessCss);
        const ok = (m) => m.button === 30 && m.input === 30 && m.inputWidth > 100 && m.label && !m.errs.length;
        check(ok(good) && !ok(less), `${name}: the JSX example's page (examples/jsx/index.html over the bundle the README's command writes) draws a ui-button and a ui-input 30px tall at 14px text, and with the input's stylesheet left out it does not`, `page: button ${good.button}, input ${good.input} x ${good.inputWidth}, label ${good.label}${good.errs.length ? `, errors ${good.errs.join('; ')}` : ''}; without the input stylesheet: button ${less.button}, input ${less.input} x ${less.inputWidth} (it must not read 30 and wide)`);
      }
    }
    // The built demo, one file: nothing it needs may come from a link or a module. Same checks as the live page, and a 30px button at 14px text.
    {
      const built = await context.newPage();
      const builtErrors = [];
      built.on('pageerror', (e) => builtErrors.push(e.message));
      built.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) builtErrors.push(m.text()); });
      const requested = [];
      built.on('request', (r) => { if (/^https?:/.test(r.url()) && r.url() !== `${base}/demo/dist/demo.html`) requested.push(r.url()); });
      iconsAsked = [];
      await built.goto(`${base}/demo/dist/demo.html`);
      await built.waitForFunction(() => customElements.get('demo-rating'), null, { timeout: 15000 }).catch(() => {});
      const b = await built.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const tags = [...new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t)))];
        const scope = document.createElement('div');
        scope.style.fontSize = '14px';
        const button = document.createElement('ui-button');
        button.textContent = 'Probe';
        scope.append(button);
        document.body.append(scope);
        const height = button.getBoundingClientRect().height;
        scope.remove();
        return { tags: tags.length, undefinedTags: tags.filter((t) => !customElements.get(t)), height, links: document.querySelectorAll('link[rel="stylesheet"]').length, scripts: document.querySelectorAll('script[src]').length };
      });
      const builtProblems = [b.undefinedTags.length && `not defined: ${b.undefinedTags.join(', ')}`, b.height !== 30 && `a ui-button is ${b.height}px tall at 14px text, expected 30`, b.links && `${b.links} stylesheet links left`, b.scripts && `${b.scripts} script with a src left`, requested.length && `requested: ${requested.join(', ')}`, ...builtErrors].filter(Boolean);
      check(!builtProblems.length && b.tags > 0, `${name}: demo/dist/demo.html loads with no error, defines every ui-* tag it holds (${b.tags} tags), and a ui-button is 30px tall at 14px text`, builtProblems.join(' | ') + '. Run `npm run build`; look at demoHtml() in scripts/lib.mjs: every stylesheet and the script must be inlined');
      const builtIcons = iconLine(await built.evaluate(iconsOf), iconsAsked);
      check(!builtIcons.length, `${name}: demo/dist/demo.html draws every ui-icon from the page's own icons`, builtIcons.join(' | '));
      // Icons where allowed (L-056, D71): the live demo, served from the source, loads a name it has not registered from the online source (the route above answers it);
      // the built one, the file that is published, keeps the source off (the build writes <meta name="affine-icons" content="registered">), so the same name stays blank and asks nothing.
      const unregistered = async (p) => {
        const at = iconsAsked.length;
        await p.evaluate(() => { const i = document.createElement('ui-icon'); i.setAttribute('name', 'acorn'); i.id = 'l056-probe'; document.body.append(i); });
        await p.waitForFunction(() => document.querySelector('#l056-probe > svg[data-part="glyph"]'), null, { timeout: 3000 }).catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        const drawn = await p.evaluate(() => { const i = document.getElementById('l056-probe'); const d = !!i?.querySelector(':scope > svg[data-part="glyph"]'); i?.remove(); return d; });
        return { drawn, asked: iconsAsked.slice(at).filter((u) => /\/acorn/.test(u)).length > 0 };
      };
      const onLive = await unregistered(page), onBuilt = await unregistered(built);
      iconsAsked = iconsAsked.filter((u) => !/\/acorn/.test(u));
      check(onLive.drawn && onLive.asked && !onBuilt.drawn && !onBuilt.asked, `${name}: an unregistered icon loads from the online source on the live demo and stays blank, unasked, on demo/dist/demo.html`, `live: ${onLive.asked ? 'asked' : 'not asked'}, ${onLive.drawn ? 'drawn' : 'blank'}; built: ${onBuilt.asked ? 'asked' : 'not asked'}, ${onBuilt.drawn ? 'drawn' : 'blank'}. demo/icons.js turns the source off only under the build's <meta name="affine-icons" content="registered"> (demoHtml in scripts/lib.mjs)`);
      await built.close();
    }
    // Focus rings are not clipped on the demo, and the code field's wrapper is no stray Tab stop. At 1280 and 380px: the code field and the tab panel take focus, and the
    // outline each draws (its width and offset out from the box that owns it) lies inside the padding box of every ancestor that scrolls or clips; then Tab from the Day
    // field to the code field passes only stops that have a role and a name (a box that scrolls is a Tab stop in Firefox, so an unnamed one would show here).
    const ringProblems = [], viewport = page.viewportSize() ?? { width: 1280, height: 720 };
    for (const width of [1280, 380]) {
      await page.setViewportSize({ width, height: viewport.height });
      await frames(page);
      for (const [what, selector] of [['the code field', '#book ui-otp [data-part="text"]'], ['the tab panel', 'ui-tabs ui-tab-panel:not([hidden])']]) {
        const out = await page.evaluate((selector) => {
          const el = document.querySelector(selector);
          if (!el) return { missing: true };
          el.focus();
          let owner = el;
          while (owner && getComputedStyle(owner).outlineStyle === 'none') owner = owner.parentElement;
          if (!owner) return { noRing: true };
          const own = getComputedStyle(owner), reach = parseFloat(own.outlineWidth) + parseFloat(own.outlineOffset), b = owner.getBoundingClientRect();
          const ring = { left: b.left - reach, top: b.top - reach, right: b.right + reach, bottom: b.bottom + reach }, clipped = [];
          for (let a = owner.parentElement; a && a !== document.documentElement && a !== document.body; a = a.parentElement) {
            const s = getComputedStyle(a);
            if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
            const ab = a.getBoundingClientRect(), pad = { left: ab.left + a.clientLeft, top: ab.top + a.clientTop };
            pad.right = pad.left + a.clientWidth; pad.bottom = pad.top + a.clientHeight;
            const over = [ring.left < pad.left - 0.01 && 'left', ring.right > pad.right + 0.01 && 'right', ring.top < pad.top - 0.01 && 'top', ring.bottom > pad.bottom + 0.01 && 'bottom'].filter(Boolean);
            if (over.length) clipped.push(`${a.localName}${a.className ? '.' + a.className : ''} (overflow ${s.overflowX}/${s.overflowY}) cuts the ${over.join(', ')}`);
          }
          return { clipped, reach };
        }, selector);
        if (out.missing) ringProblems.push(`${width}px: no ${what} on the page`);
        else if (out.noRing) ringProblems.push(`${width}px: ${what} draws no outline when focused`);
        else if (out.clipped.length) ringProblems.push(`${width}px: the outline of ${what} is cut by ${out.clipped.join('; ')}`);
      }
    }
    await page.setViewportSize(viewport);
    await frames(page);
    const stops = await page.evaluate(async () => {
      const day = document.querySelector('#book ui-date-picker [data-part="text"]') ?? document.querySelector('#book ui-date-picker input, #book ui-date-picker'), code = document.querySelector('#book ui-otp [data-part="text"]');
      day.focus();
      return { code: !!code };
    });
    const named = [], tabbed = [];
    for (let n = 0; n < 12 && stops.code; n++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return { body: true };
        const own = a.closest('[role]') ?? a, role = a.getAttribute('role') ?? a.internals?.role ?? ({ button: 'button', a: 'link', input: 'textbox' })[a.localName] ?? null;
        const ids = (a.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
        const name = (a.getAttribute('aria-label') || ids || a.closest('ui-field, ui-otp, ui-date-picker')?.getAttribute('aria-label') || a.closest('ui-field')?.getAttribute('label') || (a.textContent ?? '')).replace(/\s+/g, ' ').trim();
        return { tag: `${a.localName}${a.className ? '.' + a.className : ''}${a.getAttribute('data-part') ? '[' + a.getAttribute('data-part') + ']' : ''}`, role: role ?? own.getAttribute('role'), name, code: !!a.closest('#book ui-otp') };
      });
      if (at.body) { tabbed.push('the document'); break; }
      if (at.code) { tabbed.push('the code field'); break; }
      tabbed.push(at.tag);
      if (!at.role || !at.name) named.push(`${at.tag} has ${at.role ? 'a role' : 'no role'} and ${at.name ? 'a name' : 'no name'}`);
    }
    check(!ringProblems.length && stops.code && !named.length && tabbed.at(-1) === 'the code field', `${name}: on the demo the code field's and the tab panel's focus outlines lie inside every scrolling or clipping ancestor at 1280 and 380px, and Tab from Day to the code field stops only at an element with a role and a name`, [...ringProblems, !stops.code && 'no code field in #book', ...named, tabbed.at(-1) !== 'the code field' && `Tab never reached the code field: ${tabbed.join(' > ')}`].filter(Boolean).join(' | '));
    // The page's own section rule does not reach the toast pattern's `section.toasts`: two toasts sit one gutter apart (the pattern's gap), not a surface padding.
    for (let n = 0; n < 2; n++) await page.click('#toast-btn');
    const toasts = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const region = document.querySelector('section.toasts'), items = [...region.querySelectorAll(':scope > [data-part="toast"]')].map((t) => t.getBoundingClientRect());
      const probe = document.createElement('i');
      probe.style.cssText = 'position:absolute;display:block;width:var(--gutter)';
      region.append(probe);
      const gutter = probe.getBoundingClientRect().width;
      probe.remove();
      const gap = items.length > 1 ? items[1].top - items[0].bottom : null, set = getComputedStyle(region).rowGap;
      region.replaceChildren();
      return { count: items.length, gap, gutter, set };
    });
    check(toasts.count === 2 && toasts.gap !== null && Math.abs(toasts.gap - toasts.gutter) < 0.02, `${name}: on the demo two toasts sit one gutter apart, the toast pattern's gap, and the page's own section rule does not reach them`, `${toasts.count} toasts, ${toasts.gap}px apart (the region's row gap reads ${toasts.set}), the gutter is ${toasts.gutter}px`);
    // A material never moves a box (L-062): every element of the demo, its popover open inside its card, under each material as with none; a fixture that pads a button under Outline is caught.
    {
      const { MATERIALS } = await import(at('tokens/manifest.ts'));
      const args = { materials: MATERIALS, open: ['ui-popover[for="share-btn"]'] };
      const real = await page.evaluate(materialWalk(), args), fixture = await page.evaluate(materialWalk(), { ...args, extra: MATERIAL_WALK_FIXTURE });
      check(real.elements > 200 && real.opened === 1 && !real.count && fixture.count > 0 && fixture.moved.every((x) => x.startsWith('outline:')), `${name}: a material never moves a box: the demo's ${real.elements} elements, its popover open, keep their boxes under each of ${MATERIALS.join(', ')} (a fixture that pads a button under Outline moves ${fixture.count})`,
        `${real.opened === 1 ? '' : 'the demo\'s share popover did not open; '}${real.count ? `${real.count} boxes moved: ${real.moved.join(' | ')}` : ''}${fixture.count ? '' : ' the fixture moved nothing: the walk does not read the boxes'}. A material sets relief roles only (tokens/materials); a surface reads them for its ground, edge, shadow and backdrop filter, never a length`);
    }
    // Themes (L-063, D76): the demo renders under each theme in both schemes, its built file on the page and data-affine-theme on the root. Every theme is walked for boxes (every element,
    // the share popover open) and moves none, unless it changes a constant of a geometry or type group, whose lengths the wholeness line (tokens/themes, above) holds instead, or brings
    // faces, whose glyphs may move a box (L-068: the walk read a theme's shape before, so any constant, a motion one too, dropped it silently). Each scale a theme swaps repaints the first role
    // that points at one of its steps to that step of its family, read from the source's JSON in each scheme, apart from the generator.
    // Fixtures: a theme rule that pads a button (a box moves), a theme file that sets nothing (no role repaints), a swap with a motion constant and a padding rule (walked, so it moves).
    {
      const src = await colorSource();
      const roles = colorGroup.constants;
      const heldWhole = new Set(groups.filter((g) => g.id !== 'elevation' && (g.system === 'geometry' || g.system === 'type')).flatMap((g) => g.constants.map((c) => c.name)));
      /** Why a theme is not walked for boxes, or '' when it is: a geometry or type constant (the wholeness line holds it), or faces. */
      const exempt = (t) => { const k = Object.keys(t.constants ?? {}).filter((n) => heldWhole.has(n)); return k.length ? `changes ${k.join(', ')}` : t.faces ? 'brings faces' : ''; };
      const themeArgs = await Promise.all(THEMES.map(async (t) => {
        const colourOnly = !exempt(t);
        const expect = Object.entries(t.colour ?? {}).map(([scale, f]) => {
          const role = roles.find((c) => new RegExp(`^var\\(--${scale}-\\d+\\)$`).test(c.default));
          const n = Number(/-(\d+)\)$/.exec(role?.default ?? '')?.[1]);
          return { scale, role: role?.name, light: src[f.light]?.steps?.[n]?.light?.css, dark: src[f.dark]?.steps?.[n]?.dark?.css, kept: { light: f.light === colorScales[scale]?.[0], dark: f.dark === colorScales[scale]?.[1] } };
        });
        return { id: t.id, css: await read(`tokens/tokens.theme-${t.id}.css`).catch(() => ''), colourOnly, expect };
      }));
      const walk = (themes, extra = '') => page.evaluate(async ({ themes, extra, open }) => {
        const root = document.documentElement, wasTheme = root.getAttribute('data-affine-theme'), wasScheme = root.getAttribute('data-theme');
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const styles = [...themes.map((t) => t.css), extra].map((css) => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); return s; });
        const opened = [];
        for (const sel of open) { const el = document.querySelector(sel); try { el.showPopover(); opened.push(el); } catch { /* not a popover */ } }
        const els = [...document.body.querySelectorAll('*')];
        const label = (e) => `${e.localName}${e.id ? `#${e.id}` : ''}${e.dataset?.part ? `[data-part=${e.dataset.part}]` : ''}`;
        const boxes = async () => { await frame(); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch { /* finished */ } } return els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }); };
        const paint = (value) => { const p = document.createElement('i'); p.style.color = value; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };
        const moved = [], colours = [];
        try {
          for (const scheme of ['light', 'dark']) {
            root.setAttribute('data-theme', scheme);
            root.removeAttribute('data-affine-theme');
            const base = await boxes(), before = Object.fromEntries(themes.flatMap((t) => t.expect).map((e) => [e.role, paint(`var(${e.role})`)]));
            for (const t of themes) {
              root.setAttribute('data-affine-theme', t.id);
              const got = await boxes();
              if (t.colourOnly) got.forEach((b, i) => { if (b.some((v, k) => Math.abs(v - base[i][k]) > 0.01)) moved.push(`${t.id} ${scheme}: ${label(els[i])} [${base[i].join(', ')}] to [${b.join(', ')}]`); });
              for (const e of t.expect) {
                const now = paint(`var(${e.role})`), want = paint(e[scheme]);
                if (now !== want) colours.push(`${t.id} ${scheme}: ${e.role} paints ${now}, ${e.scale}'s family paints ${want}`);
                else if (now === before[e.role] && !e.kept[scheme]) colours.push(`${t.id} ${scheme}: ${e.role} paints ${now}, as with no theme`);
              }
            }
          }
        } finally {
          if (wasTheme === null) root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', wasTheme);
          if (wasScheme === null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', wasScheme);
          for (const el of opened) { try { el.hidePopover(); } catch { /* closed */ } }
          for (const s of styles) s.remove();
          for (const a of document.getAnimations()) { try { a.play(); } catch { /* gone */ } }
        }
        return { elements: els.length, opened: opened.length, moved: moved.slice(0, 6), count: moved.length, colours: colours.slice(0, 6), colourCount: colours.length };
      }, { themes, extra, open: ['ui-popover[for="share-btn"]'] });
      const swaps = themeArgs.filter((t) => t.expect.length);
      const real = await walk(themeArgs).catch((e) => ({ error: first(e) }));
      const padded = await walk(swaps.slice(0, 1), `${themeSelector(swaps[0]?.id)} ui-button { padding-inline-start: 9px; }`).catch((e) => ({ error: first(e) }));
      const empty = await walk(swaps.slice(0, 1).map((t) => ({ ...t, css: '' }))).catch((e) => ({ error: first(e) }));
      const motion = groups.find((g) => g.id === 'motion')?.constants[0]?.name, geometry = groups.find((g) => g.id === 'radius')?.constants[0]?.name;
      const withMotion = swaps[0] && { ...THEMES.find((t) => t.id === swaps[0].id), constants: { [motion]: { value: '1ms', reason: 'a fixture' } } }, withGeometry = withMotion && { ...withMotion, constants: { [geometry]: { value: '-6px', reason: 'a fixture' } } };
      const motionArg = withMotion && { ...swaps[0], colourOnly: !exempt(withMotion) };
      const motioned = motionArg ? await walk([motionArg], `${themeSelector(motionArg.id)} ui-button { padding-inline-start: 9px; }`).catch((e) => ({ error: first(e) })) : { error: 'no swap to add a constant to' };
      const exemptBad = [!motion && 'the motion group has no constant', !geometry && 'the radius group has no constant', withGeometry && !exempt(withGeometry) && `a swap that changes ${geometry} is walked for boxes, though the wholeness line holds it`].filter(Boolean);
      check(!motioned.error && motioned.count > 0 && !exemptBad.length, `${name}: the theme walk reads every theme that keeps the geometry (L-068): a swap with a motion constant (${motion}) and a rule that pads a button moves ${motioned.count ?? 0} boxes; a swap that changes ${geometry} is left to the wholeness line`, motioned.error ?? (exemptBad.join('; ') || 'the swap with a motion constant was not walked: whether a theme moves no box is read from its shape'));
      check(!real.error && real.elements > 200 && real.opened === 1 && !real.count && !real.colourCount, `${name}: the demo renders under each of the ${THEMES.length} themes in light and dark: the ${real.elements} elements, its popover open, keep their boxes under each theme that keeps the geometry (${themeArgs.filter((t) => t.colourOnly).map((t) => t.id).join(', ') || 'none'}${THEMES.filter(exempt).length ? `; left to the wholeness line: ${THEMES.filter(exempt).map((t) => `${t.id}, which ${exempt(t)}`).join('; ')}` : ''}), and each swapped scale repaints its role to its family's step (${swaps.map((t) => `${t.id}: ${t.expect.map((e) => e.role).join(', ')}`).join('; ')})`,
        real.error ?? `${real.opened === 1 ? '' : 'the share popover did not open; '}${[...real.moved, ...real.colours].join(' | ')}. A theme sets inputs only (tokens/themes); a theme that changes no geometry or type constant moves no box`);
      check(swaps.length > 0 && !padded.error && !empty.error && padded.count > 0 && empty.colourCount > 0, `${name}: the theme walk bites (a theme rule that pads a button moves ${padded.count ?? 0} boxes; a theme file that sets nothing leaves ${empty.colourCount ?? 0} roles unpainted)`, padded.error ?? empty.error ?? 'a fixture passed');
    }

    // A real drag on the demo's size slider resizes its scope: the opposite state first (14px text, a 30px control), then the drag.
    const demoSize = () => page.evaluate(() => { const s = document.getElementById('size'), sc = document.getElementById('scope'), b = sc?.querySelector('ui-button'); return { value: s ? s.value : null, font: sc ? sc.style.fontSize : null, height: b ? b.getBoundingClientRect().height : null, out: document.getElementById('size-out')?.textContent ?? null }; });
    let dragged = null, dragError = '';
    const beforeDrag = await demoSize();
    try { await dragAlong(page, '#size', 0.9, 0.12); await frames(page); dragged = await demoSize(); } catch (e) { dragError = first(e); }
    const v = Number(dragged?.value);
    check(!dragError && beforeDrag.value === '14' && beforeDrag.height === 30 && v < 14 && v >= 10 && dragged.font === `${v}px` && dragged.height === 4 * v - 26 && dragged.out === `${v}px text, ${4 * v - 26}px controls`, `${name}: dragging the demo's size slider resizes its scope`, `before ${JSON.stringify(beforeDrag)}, after ${JSON.stringify(dragged)}${dragError ? ', ' + dragError : ''}. #size must exist, expected: a real drag from 0.9 to 0.12 of its width changes its value to 10 or more but under 14, and the scope's font size and its control's height (4F - 26) must follow; look at the slider's input handler in demo/ and the part positions in slider.css`);
    if (cdp) await cdp.detach();
    await page.close();

    // Every other demo/*.html (a shell's page, say): loads with no error, and every ui-, block- and shell- tag on it is defined.
    for (const f of (await readdir(at('demo'))).filter((f) => f.endsWith('.html') && f !== 'index.html').sort()) {
      const other = await context.newPage(), otherErrors = [];
      other.on('pageerror', (e) => otherErrors.push(e.message));
      other.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) otherErrors.push(m.text()); });
      iconsAsked = [];
      await other.goto(`${base}/demo/${f}`);
      const tagsOn = () => [...new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t)))];
      await other.waitForFunction(`(${tagsOn})().every((t) => customElements.get(t))`, null, { timeout: 5000 }).catch(() => {});
      const o = await other.evaluate(`(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const tags = (${tagsOn})(); return { tags: tags.length, undefinedTags: tags.filter((t) => !customElements.get(t)) }; })()`);
      check(o.tags > 0 && !o.undefinedTags.length && !otherErrors.length, `${name}: demo/${f} loads with no error and defines every ui-, block- and shell- tag it holds (${o.tags} tags)`, [!o.tags && 'it holds no ui-, block- or shell- element', o.undefinedTags.length && `not defined: ${o.undefinedTags.join(', ')}: import its define file in the page's script (a block's or shell's brings what it uses)`, ...otherErrors].filter(Boolean).join(' | '));
      const otherIcons = iconLine(await other.evaluate(iconsOf), iconsAsked).filter((x) => !x.startsWith('the page has no'));
      check(!otherIcons.length, `${name}: demo/${f} draws every ui-icon from the page's own icons`, otherIcons.join(' | '));
      await other.close();
    }

    // the jig: loads clean, holds the contract's shape, an arrow key makes one change, and no rule fails across the range
    page = await context.newPage();
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    iconsAsked = [];
    cdp = name === 'chromium' ? await context.newCDPSession(page) : null;
    await page.goto(`${base}/jig/dist/jig.html`);
    await page.waitForFunction(() => window.jig, null, { timeout: 15000 }).catch(() => {});
    const jig = await page.evaluate(async () => {
      // The tags on the page that are not defined, and whether block-jig is, read first: a jig whose block never ran has no window.jig, and the line must still name block-jig.
      const tagsOn = (root) => [...new Set([...root.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t)))];
      const defined = () => ({ undefinedTags: tagsOn(document).filter((t) => !customElements.get(t)), blockJig: !!customElements.get('block-jig') && !!document.querySelector('block-jig') });
      if (!window.jig) return { loaded: false, ...defined() };
      const out = { loaded: true, kind: document.querySelector('[data-jig]')?.getAttribute('data-jig'), canvas: !!document.querySelector('[data-jig-canvas]'), constants: document.querySelectorAll('[data-jig-constant]').length, notNumber: [...document.querySelectorAll('[data-jig-constant]')].filter((e) => e.localName !== 'ui-number').map((e) => `${e.localName}${e.getAttribute('data-part') ? '[data-part=' + e.getAttribute('data-part') + ']' : ''} (${e.getAttribute('data-jig-constant')})`) };
      out.clean = window.jig.changeSet().changes.length === 0;
      out.sha = /^[0-9a-f]{64}$/.test(window.jig.changeSet().base.sha256);
      const fails = () => [...document.querySelectorAll('.checks li[data-state="fail"]')].map((e) => e.textContent.trim().slice(0, 90));
      out.rules = {};
      const slider = document.getElementById('c-f');
      for (const size of [10, 14, 22]) { slider.value = String(size); slider.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.rules[size] = fails(); }
      slider.value = '14'; slider.dispatchEvent(new Event('input', { bubbles: true }));
      const button = document.querySelector('#nest-card ui-button');
      out.control = button ? button.getBoundingClientRect().height : 0;
      out.voided = [...document.querySelectorAll('.host, .scope, ui-tier')].filter((el) => !getComputedStyle(el).getPropertyValue('--control-height')).map((el) => el.id || el.className || el.localName);
      // Again after it has run (its canvas written, three sizes solved), and the ui- tags inside block-jig.
      Object.assign(out, defined());
      out.inBlock = tagsOn(document.querySelector('block-jig') ?? document.createElement('div')).filter((t) => t.startsWith('ui-'));
      document.querySelector('[data-jig-constant]')?.focus();
      return out;
    });
    {
      const jm = layerData.blocks.find((b) => b.id === 'jig');
      const usesTags = (jm?.uses?.components ?? []).map((id) => `ui-${id}`);
      const outside = (jig.inBlock ?? []).filter((t) => !usesTags.includes(t));
      check(jig.loaded && jig.blockJig && !(jig.undefinedTags ?? []).length && !outside.length, `${name}: the built jig defines block-jig and every ui-, block- and shell- tag on it after it has run, and each ui- tag inside block-jig is in its uses`,
        [!jig.loaded && 'the jig did not load (window.jig never set)', !jig.blockJig && 'block-jig is not defined on jig/dist/jig.html, or the page holds none: jig/kit.js imports kit/blocks/jig/jig.define.js', jig.undefinedTags?.length && `not defined: ${jig.undefinedTags.join(', ')}`, outside.length && `inside block-jig and not in kit/blocks/jig/jig.manifest.ts uses: ${outside.join(', ')}`].filter(Boolean).join(' | ') + '. Add the component to uses and its define file to kit/blocks/jig/jig.define.js, then npm run build');
    }
    check(jig.loaded && !errors.length, `${name}: the jig loads with no error`, errors.join(' | '));
    check(!iconsAsked.length, `${name}: the jig asks the network for no icon`, iconsAsked.join(' | '));
    // The jig on the kit's palette (L-056): its ground is the mid rung and its text the ink, as the source file's own css computes them in each scheme (slate 2 and 11 in light, sand 1 and 11 in dark), never a hand conversion.
    {
      const src = await colorSource(), rgbOf = (css) => page.evaluate((v) => { const i = document.createElement('i'); i.style.color = v; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, css);
      const want = { light: [await rgbOf(src.slate.steps[2].light.css), await rgbOf(src.slate.steps[11].light.css)], dark: [await rgbOf(src.sand.steps[1].dark.css), await rgbOf(src.sand.steps[11].dark.css)] };
      const got = [];
      try {
        for (const scheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme: scheme });
          const now = await page.evaluate(() => { const b = getComputedStyle(document.body); const c = document.createElement('i'); c.style.color = 'var(--color-mid)'; document.body.append(c); const paper = getComputedStyle(c).color; c.remove(); return [b.backgroundColor, b.color, paper]; });
          if (now[0] !== want[scheme][0] || now[1] !== want[scheme][1]) got.push(`${scheme}: the jig's ground ${now[0]} and text ${now[1]}, the kit's mid and ink ${want[scheme].join(' and ')}`);
        }
      } finally { await page.emulateMedia({ colorScheme: null }); }
      check(!got.length, `${name}: the jig's ground and text are the kit's mid rung and ink in light and dark (tokens/tokens.color.css inlined)`, got.join(' | ') + '. jig/jig.src.html reads var(--color-mid) and var(--color-ink); jigHtml fills /*TOKENS:color*/');
    }
    if (jig.loaded) {
      await page.keyboard.press('ArrowUp');
      const changes = await page.evaluate(() => window.jig.changeSet().changes);
      const refused = await page.evaluate(() => { const set = window.jig.changeSet(); set.base.sha256 = '0'.repeat(64); set.base.version = 'x'; return window.jig.importSet(JSON.stringify(set)).length > 0; });
      check(jig.kind === 'system' && jig.canvas && jig.constants > 0, `${name}: the jig has its markers (${jig.constants} constants)`, `kind ${jig.kind}, canvas ${jig.canvas}, ${jig.constants} data-jig-constant elements: the jig needs data-jig on its root, a data-jig-canvas, and a data-jig-constant on each constant's ui-number`);
      check(!jig.notNumber.length, `${name}: every data-jig-constant sits on a ui-number element, not on its text part`, `found on: ${jig.notNumber.join(', ')}. Put the marker on the ui-number (jig/CLAUDE.md)`);
      check(jig.clean && jig.sha, `${name}: the jig's change set is empty at load and its base hash is stamped`);
      check(changes.length === 1 && /^tokens\//.test(changes[0].home), `${name}: ArrowUp makes one change, and its home is a token file`, JSON.stringify(changes).slice(0, 200));
      check(refused, `${name}: the jig refuses a change set made against another base`);
      const jigInputs = await inputsOf(page, cdp);
      const n = demoInputs.n + jigInputs.n, ui = demoInputs.ui + jigInputs.ui, native = [...demoInputs.inControl, ...jigInputs.inControl], strays = [...demoInputs.strays, ...jigInputs.strays], copies = demoInputs.copies + jigInputs.copies;
      check(ui > 0 && native.length === 0, `${name}: no kit control holds a native input, select or textarea, at any depth, on the demo or the jig (${ui} ui-* elements inspected)`, ui ? `${native.length} found, ${[...new Set(native)].join(', ')}: no kit control holds a native input, select or textarea (decision D22) but ui-upload's hidden file input (D57). A page's own may sit only in ${[...LAYOUT_TAGS].join(', ')}` : 'no ui-* element found on either page');
      check(ui > 0 && strays.length === 0, `${name}: the only native elements a kit component makes are ui-button's hidden submit and ui-upload's hidden file input; every other native control inside a ui-* is the page's, in layout-only elements (a part a component made carries data-created)`, ui ? `${strays.length} found, ${[...new Set(strays)].join(', ')}. A native button, input, select or textarea may sit only in ${[...LAYOUT_TAGS].join(', ')}; the ones allowed in any other are a hidden button[type=submit] directly in a ui-button (decision D22) and a created, hidden input[type=file] directly in a ui-upload (D57). One marked (made by a component) was made by a kit class, whatever its parent: look for a button, input, select or textarea in a component's static parts` : 'no ui-* element found on either page');
      check(n > 0 && !demoInputs.problems.length && !jigInputs.problems.length, `${name}: every ui-input, ui-number, ui-textarea, ui-slider and ui-select on the demo and the jig exposes one named textbox, spinbutton, slider or combobox (${n}; ${copies} not on screen, read on a copy; a slider and a select are read from ${name === 'chromium' ? "the browser's accessibility tree, and the element for a name" : 'the element: only Chromium gives a page driver the accessibility tree (CDP), so Firefox and WebKit read the internals role and the accname order from the element'})`, n ? [...demoInputs.problems, ...jigInputs.problems].join(' | ') + '. Expected one named textbox, spinbutton, slider or combobox on each: give it an aria-label, an aria-labelledby or a label for it (a title does not name it); look at the element named before the colon' : 'no ui-input, ui-number, ui-textarea, ui-slider or ui-select found on either page');
      check(jig.control === 30, `${name}: a canvas button is 30px tall at 14px text`, `it is ${jig.control}`);
      check(!jig.voided.length, `${name}: every scope in the jig resolves its tokens`, `--control-height is empty on: ${jig.voided.join(', ')}. A scope must not take line-height from a token (tokens/CLAUDE.md)`);
      for (const [size, list] of Object.entries(jig.rules)) check(!list.length, `${name}: no jig rule fails at ${size}px text`, list.join(' | '));
      // Undo belongs to the text while typing in one of the jig's text controls, and to the jig otherwise. The dial change from ArrowUp above is still there.
      const note = () => page.evaluate(() => document.getElementById('note').value);
      const count = () => page.evaluate(() => window.jig.changeSet().changes.length);
      await page.evaluate(() => document.getElementById('note').focus());
      await page.keyboard.type('why');
      const typed = [await note(), await count()];
      await page.keyboard.press('ControlOrMeta+Z');
      const text = [await note(), await count()];
      check(typed[0] === 'why' && typed[1] === 1 && text[1] === 1 && text[0].length < 3, `${name}: undo while typing in the jig undoes the text, not a dial change`, `typed ${JSON.stringify(typed)}, after undo ${JSON.stringify(text)}: the jig's undo handler must leave a key in a ui-input or ui-textarea text part alone`);
      const dialFocused = await page.evaluate(() => { const d = document.querySelector('[data-jig-constant]'); if (!d) return false; d.focus(); return true; });
      if (dialFocused) await page.keyboard.press('ControlOrMeta+Z');
      const dial = await count();
      check(dialFocused && dial === 0, `${name}: undo outside a text control undoes the dial change`, dialFocused ? `${dial} changes remain after undo with a dial focused` : 'the jig has no [data-jig-constant] element to focus, so undo outside a text control was not tried. Each constant\'s ui-number needs the marker (jig/CLAUDE.md)');
      // A trusted press low in a text box, below its text, must leave focus in that box's text part (the box is a column its text part fills; a block box left the press on the element itself).
      const areas = await page.evaluate(() => { const all = [...document.querySelectorAll('ui-textarea')]; const onScreen = (a) => { const r = a.getBoundingClientRect(); return a.checkVisibility() && r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth; }; const seen = all.find(onScreen); if (seen) seen.setAttribute('data-t-area', ''); return { all: all.length, shown: !!seen }; });
      let low = null, lowError = '';
      if (areas.shown) {
        try {
          const area = page.locator('[data-t-area]');
          await page.evaluate(() => document.activeElement?.blur());
          const where = () => page.evaluate(() => { const a = document.querySelector('[data-t-area]'), part = a.querySelector(':scope > [data-part="text"]'), at = document.activeElement; return { inText: !!part && at === part, at: at ? at.localName + (at.id ? '#' + at.id : '') : null, boxHeight: a.getBoundingClientRect().height, textBottom: part ? part.getBoundingClientRect().bottom - a.getBoundingClientRect().top : null }; });
          const beforePress = await where();
          await area.scrollIntoViewIfNeeded({ timeout: 3000 });
          const box = await area.boundingBox();
          // Read focus while the button is still down: a click on the element itself would focus the text part afterwards, and hide that the press landed beside it.
          await page.mouse.move(box.x + box.width / 2, box.y + box.height - 4);
          await page.mouse.down();
          try { low = { before: beforePress, held: await where() }; } finally { await page.mouse.up(); }
          low.after = await where();
        } catch (e) { lowError = first(e); }
        await page.evaluate(() => document.querySelector('[data-t-area]')?.removeAttribute('data-t-area'));
      }
      check(areas.shown && !lowError && low && !low.before.inText && low.held.inText && low.after.inText, `${name}: a mouse press low in a jig text box leaves focus in its text part`,
        !areas.all ? 'the jig has no ui-textarea, so this line could not run. The jig needs one (its #note box)' : !areas.shown ? `the jig has ${areas.all} ui-textarea but none on screen, so this line could not press one. One must be visible at load (its #note box)`
          : `${JSON.stringify(low)}${lowError ? ', ' + lowError : ''}. A real press 4px above the bottom edge of a ui-textarea must have focus in its [data-part="text"] while the button is still down (held) and after the release (after); if it is on the box or the body, the text part does not fill the box: look at the jig's rules for ui-textarea (display must stay the kit's column, jig/jig.src.html) and at text-field.css`);
      // Solve's target is a ui-select; a pick re-solves, by mouse and by keys, and nothing else moves.
      const solveState = () => page.evaluate(() => { const isOff = (id) => { const b = document.getElementById(id); return !b || b.disabled === true || b.hasAttribute('disabled'); }; const el = document.getElementById('s-target'); return { tag: el?.localName ?? null, options: el ? el.querySelectorAll('ui-option').length : 0, native: document.querySelectorAll('select').length, value: el?.value ?? null, out: document.getElementById('s-out')?.textContent ?? null, open: el ? el.matches(':state(open)') : false, changes: window.jig.changeSet().changes.length, undoOff: isOff('undo'), redoOff: isOff('redo') }; });
      const before = await solveState();
      const target = page.locator('#s-target');
      let mouse = null, keys = null, geo = null, solveError = '';
      if (before.tag === 'ui-select' && before.options >= 2) {
        try {
          await target.scrollIntoViewIfNeeded({ timeout: 3000 });
          await target.click({ timeout: 3000 });
          const opened = await solveState();
          geo = await page.evaluate(() => { const box = document.getElementById('s-target'), probe = box.parentElement.appendChild(document.createElement('div')), margin = (probe.style.height = 'var(--margin)', probe.getBoundingClientRect().height), _ = probe.remove(), list = box.querySelector('[data-part="list"]'), row = box.querySelector('ui-option'), ref = document.getElementById('s-value'), l = list.getBoundingClientRect(), b = box.getBoundingClientRect(); return { row: row.getBoundingClientRect().height, control: ref.getBoundingClientRect().height, box: b.height, margin, below: l.top - b.bottom, above: b.top - l.bottom, side: l.top >= b.bottom - 0.5 ? 'below' : l.bottom <= b.top + 0.5 ? 'above' : 'over it', left: l.left - b.left, inside: l.top >= 0 && l.left >= 0 && l.bottom <= document.documentElement.clientHeight && l.right <= document.documentElement.clientWidth, shown: l.height > 0 }; });
          const second = page.locator('#s-target ui-option').nth(1);
          const optionValue = await second.getAttribute('value');
          await second.click({ timeout: 3000 });
          mouse = { opened: opened.open, after: await solveState(), optionValue };
          await page.mouse.move(0, 0);
          await target.focus({ timeout: 3000 });
          await page.keyboard.press('ArrowDown');
          const openedByKey = (await solveState()).open;
          await page.keyboard.press('ArrowDown');
          await page.keyboard.press('Enter');
          keys = { opened: openedByKey, after: await solveState() };
        } catch (e) { solveError = String(e.message).split('\n')[0]; }
      }
      // The buttons' disabled state is repainted only by update(); the history is what a pick must keep. The dial change undone above is in the redo list: after the picks, Redo must still bring it back.
      let history = null;
      if (!solveError && keys) {
        try {
          const changes = () => page.evaluate(() => window.jig.changeSet().changes.length);
          await page.locator('#redo').click({ timeout: 3000 });
          const redone = await changes();
          await page.locator('#undo').click({ timeout: 3000 });
          history = { redone, undone: await changes() };
        } catch (e) { solveError = String(e.message).split('\n')[0]; }
      }
      const kept = !!history && !before.redoOff && history.redone === before.changes + 1 && history.undone === before.changes;
      const solved = kept && before.tag === 'ui-select' && before.options >= 2 && before.native === 0 && before.value === '--control-height' && !!before.out && !before.open
        && !solveError && mouse && mouse.opened && mouse.after.value === mouse.optionValue && mouse.after.value !== before.value && mouse.after.out !== before.out && !mouse.after.open
        && keys && keys.opened && keys.after.value !== mouse.after.value && keys.after.out !== mouse.after.out && !keys.after.open && keys.after.changes === before.changes && mouse.after.changes === before.changes
        && mouse.after.undoOff === before.undoOff && mouse.after.redoOff === before.redoOff && keys.after.undoOff === before.undoOff && keys.after.redoOff === before.redoOff;
      check(!!geo && geo.shown && geo.row === geo.control && geo.row === geo.box && geo.inside && Math.abs(geo.left) < 1 && geo.margin > 0 && Math.abs((geo.side === 'below' ? geo.below : geo.side === 'above' ? geo.above : NaN) - geo.margin) < 0.02, `${name}: the jig's Solve list opens inside the viewport at the select, one panel margin from it, with rows one panel control tall`, `it opened ${geo?.side}: measured ${JSON.stringify(geo)}. The list must start one panel margin (--margin) below the select's box, or end that far above it (gap below ${geo?.below}, above ${geo?.above}, wanted ${geo?.margin}); it is a descendant of the panel and must read its tokens (row = a panel ui-number's height)`);
      check(solved, `${name}: the jig's Solve target is a ui-select, and picking one re-solves`, `before ${JSON.stringify(before)}; mouse ${JSON.stringify(mouse)}; keys ${JSON.stringify(keys)}; Redo after the picks ${JSON.stringify(history)}${solveError ? '; ' + solveError : ''}. #s-target must be a ui-select with at least two ui-option, no native select in the jig, and a pick must run solve() without opening, stepping or undoing anything else: the change count and the Undo and Redo buttons' disabled state (undoOff, redoOff) stay as they were, so a pick must not call remember(). The history itself is read too: the dial change undone before the picks must still be redoable after them (Redo brings the change count to ${before.changes + 1}), so a pick that empties the redo list fails even if the buttons were not repainted`);
      // Tab from the open list: the engine moves focus on from the select to the next control. The option is picked, the list closes, and focus must land in #s-value.
      let tab = null;
      if (before.tag === 'ui-select') {
        try {
          await page.mouse.move(0, 0);
          await target.focus({ timeout: 3000 });
          await page.keyboard.press('Escape');
          await page.keyboard.press('ArrowDown');
          const opened = (await solveState()).open;
          await page.keyboard.press('Tab');
          await frames(page);
          tab = await page.evaluate(() => { const a = document.activeElement, v = document.getElementById('s-value'); return { closed: !document.getElementById('s-target').matches(':state(open)'), inValue: !!v && (a === v || v.contains(a)), at: a ? a.localName + (a.id ? '#' + a.id : '') + (a.getAttribute('data-part') ? '[data-part=' + a.getAttribute('data-part') + ']' : '') : null }; });
          tab.opened = opened;
        } catch (e) { tab = { error: String(e.message).split('\n')[0] }; }
      }
      check(!!tab && tab.opened === true && tab.closed && tab.inValue, `${name}: Tab from the open Solve list closes it and leaves focus in the Target number beside it`, `${JSON.stringify(tab)}: with the list open by ArrowDown, a real Tab must end with focus inside #s-value; an engine that drops focus to the body (Firefox, the list hidden while it holds focus) leaves a keyboard user at the top of the page`);

      // Trusted drags and keys on the jig's own sliders. The undo above has left the change set empty; each line puts back what it moved.
      const start = await page.evaluate(() => JSON.stringify(window.jig.changeSet()));
      const view = () => page.evaluate(() => ({ f: document.getElementById('c-f')?.value ?? null, outF: document.getElementById('o-f')?.textContent ?? null, height: document.querySelector('#nest-card ui-button')?.getBoundingClientRect().height ?? null, zoom: document.getElementById('c-zoom')?.value ?? null, outZoom: document.getElementById('o-zoom')?.textContent ?? null, ctxZoom: window.jig.changeSet().context.zoom, ctxF: window.jig.changeSet().context.fontSize }));
      const view0 = await view();
      let viewError = '', viewDrag = null, zoomDrag = null, imported = null;
      try { await dragAlong(page, '#c-f', 0.3, 0.8); await frames(page); viewDrag = await view(); } catch (e) { viewError = first(e); }
      const F = Number(viewDrag?.f);
      check(!viewError && view0.f === '14' && view0.height === 30 && F > 14 && viewDrag.outF === `${F}px` && viewDrag.height === 4 * F - 26 && viewDrag.ctxF === F, `${name}: dragging the jig's font-size slider resizes the canvas`, `before ${JSON.stringify(view0)}, after ${JSON.stringify(viewDrag)}${viewError ? ', ' + viewError : ''}. Expected: a real drag on #c-f must set the font size: its read-out, the context and a canvas control's height (4F - 26)`);
      viewError = '';
      try { await dragAlong(page, '#c-zoom', 0.1, 0.9); await frames(page); zoomDrag = await view(); } catch (e) { viewError = first(e); }
      const Z = Number(zoomDrag?.zoom);
      check(!viewError && view0.zoom === '5' && view0.ctxZoom === 5 && Z > 5 && zoomDrag.outZoom === `${Z}\u00d7` && zoomDrag.ctxZoom === Z, `${name}: dragging the jig's zoom slider sets the zoom`, `before ${JSON.stringify(view0)}, after ${JSON.stringify(zoomDrag)}${viewError ? ', ' + viewError : ''}. Expected: a real drag on #c-zoom from 0.1 to 0.9 of its width raises the zoom above 5, with the read-out "N\u00d7" and the context following; look at the slider's pointer handling (kit/components/slider) and the jig's #c-zoom listener`);
      // The sliders follow the page's own state: a context set by an imported change set, and a row of the size table, write back to them.
      viewError = '';
      // The size table is on the Sizes tab: select the tab with a real click, then click the row's button the same way.
      try {
        await page.evaluate(() => { const set = window.jig.changeSet(); set.context.fontSize = 18; set.context.zoom = 7; window.jig.importSet(JSON.stringify(set)); });
        await frames(page);
        imported = await view();
        await page.locator('#tabbtn-sizes').click({ timeout: 3000 });
        const rowButton = page.locator('#matrix tr[data-n="12"] ui-button.go');
        await rowButton.scrollIntoViewIfNeeded({ timeout: 3000 });
        await rowButton.click({ timeout: 3000 });
        await frames(page);
        imported = { ...imported, row: await view() };
      } catch (e) { viewError = first(e); }
      check(!viewError && imported?.f === '18' && imported.outF === '18px' && imported.zoom === '7' && imported.outZoom === '7\u00d7' && imported.row.f === '12' && imported.row.outF === '12px', `${name}: the jig's view sliders follow an imported context and a click on a size row`, `after import ${JSON.stringify(imported)}${viewError ? ', ' + viewError : ''}. Expected: an imported fontSize 18 and zoom 7 show on #c-f and #c-zoom (value and read-out), and a real click on the Sizes tab (#tabbtn-sizes) and then on row 12's button sets them to 12. If an error is named, Playwright could not click that element: look at it being visible and unobstructed. Otherwise look at update() in jig/jig.src.html writing back to the sliders`);
      await page.evaluate((json) => window.jig.importSet(json), start);
      await frames(page);
      // One constant's slider and its number box follow each other, and the change set records it.
      const pick = await page.evaluate(() => {
        const box = [...document.querySelectorAll('[data-jig-constant]')].find((n) => n.parentElement.querySelector('ui-slider')?.checkVisibility());
        if (!box) return null;
        box.setAttribute('data-t-number', ''); box.parentElement.querySelector('ui-slider').setAttribute('data-t-slider', '');
        return box.getAttribute('data-jig-constant');
      });
      const rowState = () => page.evaluate(() => {
        const n = document.querySelector('[data-t-number]'), r = document.querySelector('[data-t-slider]');
        const t = r.querySelector('[data-part="thumb"]').getBoundingClientRect(), b = r.getBoundingClientRect(), min = Number(r.min), max = Number(r.max);
        return { number: n.value, slider: r.value, pn: Number(r.style.getPropertyValue('--pn')), want: (Number(r.value) - min) / (max - min), thumb: (t.left + t.width / 2 - b.left - t.width / 2) / (b.width - t.width), changes: window.jig.changeSet().changes.map((c) => [c.home, c.to]) };
      });
      const agree = (r) => Number(r.number) === Number(r.slider) && Math.abs(r.pn - r.want) < 1e-9 && Math.abs(r.thumb - r.want) < 1e-3;
      let rowError = '', r0 = null, r1 = null, r2 = null, r3 = null;
      if (pick) {
        try {
          r0 = await rowState();
          await dragAlong(page, '[data-t-slider]', 0.1, 0.75); await frames(page);
          r1 = await rowState();
          await page.evaluate(() => document.querySelector('[data-t-number]').focus());
          await page.keyboard.press('ArrowUp'); await frames(page);
          r2 = await rowState();
          await page.evaluate(() => document.querySelector('[data-t-slider]').focus());
          await page.keyboard.press('ArrowRight'); await frames(page);
          r3 = await rowState();
        } catch (e) { rowError = first(e); }
      }
      const moved = (a, b) => a && b && a.slider !== b.slider;
      check(pick && !rowError && r0.changes.length === 0 && agree(r0) && moved(r0, r1) && agree(r1) && r1.changes.length === 1 && r1.changes[0][1] === Number(r1.slider), `${name}: a constant's slider and its number box follow each other, and the change set records it (drag)`, `${pick ?? 'no constant has a visible slider'}: before ${JSON.stringify(r0)}, after a drag ${JSON.stringify(r1)}${rowError ? ', ' + rowError : ''}. Expected: a real drag from 0.1 to 0.75 of the slider changes its value; the number box, the --pn and the thumb position all equal it, and the change set holds one change to that value. Look at the slider's pointer handling and at the jig's slider-to-number sync`);
      check(pick && !rowError && moved(r1, r2) && agree(r2) && r2.changes[0]?.[1] === Number(r2.number), `${name}: stepping a constant's number box with a key moves its slider and thumb`, `${pick}: before ${JSON.stringify(r1)}, after ArrowUp ${JSON.stringify(r2)}${rowError ? ', ' + rowError : ''}. Expected: ArrowUp in the number box moves the slider's value, --pn and thumb, and the change set records the box's value. Look at the jig's number-to-slider sync`);
      check(pick && !rowError && moved(r2, r3) && agree(r3) && r3.changes[0]?.[1] === Number(r3.slider), `${name}: a key on a constant's slider changes the constant`, `${pick}: before ${JSON.stringify(r2)}, after ArrowRight ${JSON.stringify(r3)}${rowError ? ', ' + rowError : ''}. Expected: ArrowRight on the focused slider moves its value, the number box, --pn and thumb, and the change set records it. Look at the slider's keydown handler (kit/components/slider)`);
      await page.evaluate((json) => { document.querySelectorAll('[data-t-number], [data-t-slider]').forEach((e) => { e.removeAttribute('data-t-number'); e.removeAttribute('data-t-slider'); }); window.jig.importSet(json); }, start);
      await frames(page);
    }
    if (cdp) await cdp.detach();
    })();
    const pagesStart = Date.now();
    const pagesEnd = await bounded(pagesPart, PAGES_BOUND_MS);
    if (!partial || only.has('pages')) console.log(`time  ${name}: the demo and the jig pages ${pagesEnd === TIMED_OUT || pagesEnd?.error ? 'ended after' : 'took'} ${((Date.now() - pagesStart) / 1000).toFixed(1)}s`);
    if (pagesEnd?.error) { abandoned = true; report(false, `${name}: the demo and the jig failed: ${first(pagesEnd.error)}`, `a call on /demo/ or /jig/dist/jig.html threw before both pages finished (a page that does not load, or closed under the check). The ${name} browser was closed, the reach lines did not run and the other engines ran.`); }
    else if (pagesEnd === TIMED_OUT) { abandoned = true; report(false, `${name}: the demo and the jig timed out after ${PAGES_BOUND_MS / 1000}s`, `/demo/ or /jig/dist/jig.html did not finish in ${PAGES_BOUND_MS / 1000}s (a normal run takes a few seconds): a page hangs, usually a loop that never ends. Run the page in a browser and look at the console. The ${name} browser was closed, the reach lines did not run and the other engines ran.`); }
    reach: if (!abandoned) {
      // Reach (kit/test/cases.js; S3 of docs/loops/token-blocks): each listed property, set inline on the element and on a wrapper, must change a case's snapshot when it should.
      // Its own page: the suite page with its tests replaced by the kit's define files, so it has the suite's stylesheets and none of its state. Each component is one evaluate, bounded on its own.
      // A case is mounted, put in its state, made to hold still; then, with no wait, each name is set, measured and unset. A change counts only if unsetting it puts the snapshot back.
      const rerrors = [];
      const rp = await context.newPage();
      rp.on('pageerror', (e) => rerrors.push(e.message));
      await exposeDrive(rp, env);
      await rp.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.reachReady = true;\n` }));
      const loaded = await bounded((async () => { await rp.goto(`${base}/kit/test/`, { timeout: 0 }); await rp.waitForFunction(() => window.reachReady, null, { timeout: 0 }); })(), REACH_BOUND_MS);
      if (loaded) {
        abandoned = true;
        report(false, `${name}: the reach page did not load in ${REACH_BOUND_MS / 1000}s`, `${loaded === TIMED_OUT ? 'the page did not finish loading' : first(loaded.error)}: a define file in the registry failed to import, so window.reachReady was never set. ${rerrors.join(' | ')}`);
        await closeBrowser(browser);
        break reach;
      }
      await rp.bringToFront();
      const reachOf = [];
      const reachStart = Date.now();
      // Every item with properties: the components, then the private components, blocks and shells (each with the CSS of what it uses, its private components' and its own, as the headless line links them), then the patterns, whose root is their selector.
      const reachItems = [...layerEls, ...layerPatterns].filter((x) => x.m.properties?.length && named(x)).map((x) => {
        const deps = x.layer === 'blocks' || x.layer === 'shells' ? [...(x.m.uses?.components ?? []).flatMap((id) => layerEls.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(x.m.uses?.patterns ?? []).flatMap((id) => layerPatterns.find((r) => r.id === id)?.css ?? []), ...layerEls.filter((p) => p.owner === `${x.layer}/${x.id}`).flatMap((p) => p.css)] : [];
        return { x, tag: x.tag ?? x.key, root: x.tag ?? x.m.selector, css: x.layer === 'components' ? [] : [...new Set([...deps, ...x.css])], own: x.css.at(-1) };
      });
      /** The page function of one item's reach: every case, each name set inline and on a wrapper. */
      const reachPage = async (c) => {
            const now = () => performance.now();
            const paint = await import('/kit/test/cases.js'), icon = await import('/kit/components/icon/icon.js');
            // A layer item: its stylesheets linked (once, after the page's own) and the define files of its tag and of every tag in its example imported.
            for (const f of c.css) if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === new URL(`/${f}`, location.href).href)) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/${f}` }); l.dataset.reach = f; document.head.append(l); await new Promise((r) => { l.onload = r; l.onerror = r; }); }
            for (const d of c.defines) await import(`/${d}`);
            icon.registerIcons(paint.standIns([c])); icon.setIconSource(null);
            const settle = async (host) => { await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 20)); }; // 20 ms on the clock: a chain of 0 ms timers can end with no other timer fired, and a moving page then reads as still
            const out = { inline: {}, wrap: {}, tried: [], drivers: [], unsteady: [], cases: 0, ms: { waits: 0, inline: 0, wrap: 0 } };
            for (const p of c.names) { out.inline[p.name] = false; out.wrap[p.name] = false; }
            for (const k of paint.cases(c)) {
              out.cases++;
              const host = document.createElement('div');
              host.className = 'scope'; host.style.fontSize = '17px'; // not 14: a sentinel of 3px must not equal a default such as 3em / 14
              document.body.append(host);
              const start = now(), spent = { inline: 0, wrap: 0 };
              try {
                const wrap = document.createElement('div');
                host.append(wrap);
                wrap.innerHTML = k.html;
                await settle(host);
                const root = wrap.querySelector(k.root);
                if (!root) { out.drivers.push(`${c.tag}: its example has no ${k.root}`); continue; }
                // The example's own inline custom properties on the root (the App Shell's --shell-app-min-height) move to the host: unsetting a name on the root would delete them, and they would shadow the wrapper's.
                for (const n of [...root.style].filter((n) => n.startsWith('--'))) { host.style.setProperty(n, root.style.getPropertyValue(n)); root.style.removeProperty(n); }
                for (const [a, v] of Object.entries(k.attrs)) root.setAttribute(a, v);
                try { await paint.apply(k, root, { drive: window.drive, host: wrap }); } catch (e) { out.drivers.push(String(e.message ?? e)); continue; }
                // The base holds still: two snapshots a settle apart are equal, in at most three settles.
                let base = JSON.stringify(paint.snapshot(host)), held = false;
                for (let n = 0; n < 3 && !held; n++) { await settle(host); const s = JSON.stringify(paint.snapshot(host)); held = s === base; base = s; }
                if (!held) { out.unsteady.push(k.name); continue; }
                const found = { inline: new Set(), wrap: new Set() };
                let steady = true;
                for (const [mode, el] of [['inline', root], ['wrap', wrap]]) {
                  const t = now();
                  // A corner shape (L-091) draws nothing in an engine without corner-shape: it counts as reached there, since no style could show it.
                  if (!CSS.supports('corner-shape', 'bevel')) for (const p of c.names) if (/-corner-shape$/.test(p.name)) found[mode].add(p.name);
                  const left = c.names.filter((p) => !out[mode][p.name]);
                  const set = (list) => list.forEach((p) => el.style.setProperty(p.name, p.value));
                  const unset = (list) => list.forEach((p) => el.style.removeProperty(p.name));
                  const snap = () => JSON.stringify(paint.snapshot(host));
                  if (left.length) {
                    set(left); const all = snap(); unset(left);
                    if (all !== base) for (const p of left) {
                      set([p]); const withIt = snap(); unset([p]);
                      if (withIt === base) continue;
                      if (snap() === base) found[mode].add(p.name); else { steady = false; break; }
                    }
                  }
                  spent[mode] = now() - t;
                  if (!steady) break;
                }
                if (!steady) { out.unsteady.push(k.name); continue; }
                out.tried.push(k.name);
                for (const mode of ['inline', 'wrap']) for (const n of found[mode]) out[mode][n] = true;
              } finally {
                await paint.letGo(host, window.drive); // a press case's button, let up while its host is mounted (L-058)
                host.remove(); document.querySelectorAll('span[data-paint]').forEach((s) => s.remove());
                out.ms.inline += spent.inline; out.ms.wrap += spent.wrap; out.ms.waits += now() - start - spent.inline - spent.wrap;
              }
            }
            await window.drive([{ move: [0, 0] }, { release: true }]); // a press case holds the button until the next case: let it up before the next item
            return out;
          };
      const reachArgs = (item) => { const c = item.x.m; const tagsIn = [...new Set([...(item.x.tag ? [item.x.tag] : []), ...[...[c.example ?? '', ...(c.examples ?? []).map((e) => e.markup)].join(' ').matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)].map((m) => m[1])])].filter((t) => defineOf[t]); return { id: c.id, tag: item.tag, root: item.root, props: c.props ?? [], example: c.example, examples: item.x.layer === 'components' && FROZEN.includes(c.id) ? [] : (c.examples ?? []), states: c.states ?? [], css: item.css, defines: tagsIn.filter((t) => item.x.layer !== 'components' || t !== item.x.tag).map((t) => defineOf[t]), names: c.properties.map((p) => ({ name: p.name, value: sentinel(p.name) })) }; };
      for (const item of reachItems) {
        const c = item.x.m;
        const block = ((await read(item.own).catch(() => '')) ?? '').includes('/* tokens */');
        let res;
        const end = await bounded((async () => {
          res = await rp.evaluate(reachPage, reachArgs(item)).catch((e) => ({ error: first(e) }));
        })(), REACH_BOUND_MS);
        if (end === TIMED_OUT || end?.error) {
          abandoned = true;
          report(false, `${name}: the reach lines timed out at ${item.tag} after ${REACH_BOUND_MS / 1000}s`, `${end === TIMED_OUT ? `measuring ${item.tag} did not finish` : first(end.error)}: a state driver or a settle never returned. The ${name} browser was closed and the other engines ran. ${rerrors.join(' | ')}`);
          await closeBrowser(browser);
          break reach;
        }
        reachOf.push({ c: { ...c, tag: item.tag }, item, block, res });
      }
      // A property read only under a media feature (the slower periods of the busy marks under reduced motion) restyles nothing in the plain pass: each item with a name
      // that reached nowhere is measured again, for those names only, under prefers-reduced-motion: reduce, and a name found there counts.
      if (!abandoned) {
        await rp.emulateMedia({ reducedMotion: 'reduce' });
        for (const r of reachOf) {
          if (r.res?.error) continue;
          const left = new Set(Object.entries(r.res.inline).filter(([, ok]) => !ok).map(([n]) => n));
          if (!left.size) continue;
          const args = reachArgs(r.item);
          args.names = args.names.filter((p) => left.has(p.name));
          let again;
          const end = await bounded((async () => { again = await rp.evaluate(reachPage, args).catch((e) => ({ error: first(e) })); })(), REACH_BOUND_MS);
          if (end === TIMED_OUT || end?.error || again?.error) continue;
          for (const mode of ['inline', 'wrap']) for (const [n, ok] of Object.entries(again[mode])) if (ok) r.res[mode][n] = true;
        }
        await rp.emulateMedia({ reducedMotion: null });
      }
      console.log(`time  ${name}: the reach lines measured ${reachItems.length} items in ${((Date.now() - reachStart) / 1000).toFixed(1)}s`);
      const said = (r) => (r.res.error ? `${r.c.tag}: ${r.res.error}` : null);
      const inlineBad = reachOf.flatMap((r) => { if (said(r)) return [said(r)]; const left = Object.entries(r.res.inline).filter(([, ok]) => !ok).map(([n]) => n); return left.length ? [`${left.join(', ')} on ${r.c.tag} (cases tried: ${r.res.tried.join(', ') || 'none'})`] : []; });
      check(!inlineBad.length, `${name}: every listed property restyles its component, pattern, block or shell, set on the element`, `no case's computed style or box changed when ${inlineBad.join('; ')} was set: the stylesheet does not read the property, or no case in kit/test/cases.js (a layer item's: its manifest example) puts it in the state that reads it`);
      const wrapBad = reachOf.flatMap((r) => said(r) ? [said(r)] : Object.entries(r.res.wrap).filter(([, ok]) => ok !== r.block).map(([n, ok]) => `${n} ${ok ? 'reaches' : 'does not reach'} ${r.c.tag}, whose stylesheet ${r.block ? 'has' : 'has no'} token block`));
      check(!wrapBad.length, `${name}: every listed property set on an ancestor reaches its component, pattern, block or shell`, `${wrapBad.slice(0, 6).join('; ')}${wrapBad.length > 6 ? `; and ${wrapBad.length - 6} more` : ''}`);
      const stateBad = reachOf.flatMap((r) => [...(r.res.drivers || []), ...(r.res.unsteady || []).map((n) => `${r.c.tag}: ${n} did not hold still`)]);
      check(!stateBad.length, `${name}: each case reaches its state and holds still`, `${[...new Set(stateBad)].slice(0, 6).join('; ')}: a driver in kit/test/cases.js did not produce the :state(), :focus-visible or :popover-open it claims, or a case's computed style kept changing with nothing set${pointerNote(env)}`);
      await rp.close();
    }
    conformance: if (!abandoned) {
      // The conformance gate (kit/test/conformance.js; docs/loops/parity/plan.md, L2), for every component, block, shell and private component whose manifest has a11y.keymap: its own page, the suite page with its tests
      // replaced by the kit's define files, as the reach lines have. Each row runs on a fresh mount with trusted keys, then again with `disabled` on the root where it has that prop.
      // After each row the roles are read (in Chromium also from the browser's tree, through CDP) and focus must be drawn. Each component is bounded at REACH_BOUND_MS.
      // Then every block, shell and private component with a keymap (L-021; patterns have none): after the components, so a layer's CSS and what its rows leave cannot reach their lines.
      // A layer item links the CSS of what it uses, its private components' and its own (a private component's, its owner's), and imports the define file of its tag and of every tag its example and rows write.
      const cssOf = (x) => [...new Set([...(x.m.uses?.components ?? []).flatMap((id) => layerEls.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(x.m.uses?.patterns ?? []).flatMap((id) => layerPatterns.find((r) => r.id === id)?.css ?? []), ...layerEls.filter((p) => p.owner === `${x.layer}/${x.id}`).flatMap((p) => p.css), ...x.css])];
      const items = [
        ...list.filter((m) => m.a11y?.keymap?.length && named({ layer: 'components', id: m.id })).map((m) => ({ m, layer: 'components', path: `kit/components/${m.id}/${m.id}.manifest.ts`, css: [], defines: [] })),
        ...layerEls.filter((x) => x.layer !== 'components' && x.m.a11y?.keymap?.length && named(x)).map((x) => {
          const owner = x.layer === 'private' ? layerEls.find((o) => `${o.layer}/${o.id}` === x.owner) : null;
          const markup = [x.m.example ?? '', ...x.m.a11y.keymap.map((r) => r.markup ?? '')].join(' ');
          const tags = [...new Set([x.tag, ...[...markup.matchAll(/<((?:block|shell)-[a-z-]+)/g)].map((t) => t[1])])].filter((t) => defineOf[t]);
          return { m: x.m, layer: x.layer, path: `${x.dir}/${x.m.id}.manifest.ts`, css: owner ? [...new Set([...cssOf(owner), ...x.css])] : cssOf(x), defines: tags.map((t) => defineOf[t]) };
        }),
      ];
      if (!items.length) break conformance;
      const cerrors = [];
      const cp = await context.newPage();
      cp.on('pageerror', (e) => cerrors.push(e.message));
      await exposeDrive(cp, env);
      await cp.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.conformanceReady = true;\n` }));
      const loaded = await bounded((async () => { await cp.goto(`${base}/kit/test/`, { timeout: 0 }); await cp.waitForFunction(() => window.conformanceReady, null, { timeout: 0 }); })(), REACH_BOUND_MS);
      if (loaded) {
        abandoned = true;
        report(false, `${name}: the conformance page did not load in ${REACH_BOUND_MS / 1000}s`, `${loaded === TIMED_OUT ? 'the page did not finish loading' : first(loaded.error)}: a define file in the registry failed to import. ${cerrors.join(' | ')}`);
        await closeBrowser(browser);
        break conformance;
      }
      await cp.bringToFront();
      const ccdp = name === 'chromium' ? await context.newCDPSession(cp) : null;
      const confStart = Date.now();
      const inPage = async ({ pm, row, disabled, mark, tabs }) => {
        const conf = await import('/kit/test/conformance.js');
        let host = document.getElementById('conformance-host');
        if (!host) { host = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'conformance-host', className: 'scope' })); host.style.fontSize = '14px'; }
        if (tabs) { host.innerHTML = pm.example; await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); return conf.tabStops(host, window.drive); }
        return conf.runRow(pm, row, { host, drive: window.drive, disabled, mark });
      };
      for (const { m, layer, path, css, defines } of items) {
        const res = { keys: [], roles: new Set(), focus: [], tabs: null };
        const pm = { id: m.id, tag: m.tag, example: m.example, states: m.states };
        const counted = layer === 'components' || m.a11y.tabStops !== undefined; // a layer item's tab stops are counted only where it states them
        const end = await bounded((async () => {
          if (css.length || defines.length) await cp.evaluate(async ({ css, defines }) => {
            for (const f of css) if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === new URL(`/${f}`, location.href).href)) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/${f}` }); l.dataset.conf = f; document.head.append(l); await new Promise((r) => { l.onload = r; l.onerror = r; }); }
            for (const d of defines) await import(`/${d}`);
          }, { css, defines });
          if (counted) res.tabs = await cp.evaluate(inPage, { pm, tabs: true });
          const withDisabled = (m.props ?? []).some((p) => p.name === 'disabled');
          for (const [i, row] of m.a11y.keymap.entries()) {
            const at = `row ${i + 1} (${row.before?.length ? `${row.before.join(' ')} then ` : ''}${row.keys.join(' ')}; says "${row.says.length > 48 ? row.says.slice(0, 48) + '…' : row.says}")`;
            for (const disabled of withDisabled ? [false, true] : [false]) {
              const r = await cp.evaluate(inPage, { pm, row, disabled, mark: !!ccdp && !disabled });
              res.keys.push(...r.keys.map((f) => `${at}${disabled ? ', disabled' : ''}: ${f}`));
              for (const f of r.roles) res.roles.add(f);
              res.focus.push(...r.focus.map((f) => `${at}: ${f}`));
              for (let k = 0; ccdp && !disabled && k < r.marked; k++) {
                const { result } = await ccdp.send('Runtime.evaluate', { expression: `document.querySelector('#conformance-host [data-conf-ax="${k}"]')` });
                const { nodes } = await ccdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
                const node = nodes?.[0];
                if (!node || node.ignored || !String(node.name?.value ?? '').trim()) res.roles.add(`after the keys: <${(await cp.evaluate((k) => document.querySelector(`#conformance-host [data-conf-ax="${k}"]`)?.localName, k))}> has ${node?.ignored ? 'no node (ignored)' : 'no name'} in Chromium's accessibility tree`);
              }
            }
          }
        })(), REACH_BOUND_MS);
        if (end === TIMED_OUT || end?.error) {
          abandoned = true;
          report(false, `${name}: the conformance lines timed out at ${m.tag} after ${REACH_BOUND_MS / 1000}s`, `${end === TIMED_OUT ? `the rows of ${m.tag} did not finish` : first(end.error)}: a row's keys or a settle never returned. The ${name} browser was closed and the other engines ran. ${cerrors.join(' | ')}`);
          await closeBrowser(browser);
          break conformance;
        }
        const some = (xs) => `${[...xs].slice(0, 6).join('; ')}${xs.length > 6 || xs.size > 6 ? `; and ${(xs.length ?? xs.size) - 6} more` : ''}`;
        check(!res.keys.length, `${name}: ${m.tag} keys follow its keymap`, `${some(res.keys)}. Each row is in ${path}, a11y.keymap (kit/manifest.ts, KeyRow); fix the component or the row`);
        check(!res.roles.size, `${name}: ${m.tag} roles are named and owned`, `${some(res.roles)} (kit/test/conformance.js, roles: a name from aria-labelledby, aria-label, a label or content, never title; the ARIA required owner pairs; every id an aria- attribute names)`);
        if (counted) check(res.tabs === m.a11y.tabStops, `${name}: ${m.tag} has its tab stops`, `Tab passes ${res.tabs} stops inside its example; a11y.tabStops says ${m.a11y.tabStops ?? 'nothing'}`);
        check(!res.focus.length, `${name}: ${m.tag} shows where focus is after each row`, `${some(res.focus)}: the focused element, or an ancestor inside the mount, draws an outline, or an element is :state(active)`);
      }
      console.log(`time  ${name}: the conformance lines ran ${items.reduce((n, { m }) => n + m.a11y.keymap.length, 0)} rows of ${items.length} components, blocks, shells and private components in ${((Date.now() - confStart) / 1000).toFixed(1)}s`);
      if (ccdp) await ccdp.detach();
      await cp.close();
    }
    // Before and after the scripts (scripts/preupgrade-check.mjs): each component's examples keep their boxes while its define file is late. Its own pages and its own stall bound.
    if (!abandoned) {
      const stopped = await preupgradeBrowser({ context, base, name, check, named: (m) => named({ layer: 'components', id: m.id }), log: console.log, newContext: (o) => browser.newContext(o) }).catch((error) => first(error));
      if (stopped) { abandoned = true; report(false, `${name}: the lines on boxes before the script stopped`, `${stopped} The ${name} browser was closed, the site's lines did not run and the other engines ran.`); await closeBrowser(browser); }
    }
    // site: every page of site/dist/site.html and the heavy fixture (scripts/site-check.mjs), bounded on its own
    if (!abandoned && (!partial || only.has('site'))) {
      // Like the kit part's, the site's bounds catch a hang, not a slow part: it grows with every page. It is stalled when no line and no beat is reported for SITE_STALL_MS
      // (the walks beat once a page; its longest phase without a beat, the row hovers in Firefox, takes about 20s), and has SITE_CAP_MS in all, for a page that keeps reporting and never ends.
      const SITE_STALL_MS = 120000, SITE_CAP_MS = 600000;
      let siteProf = Date.now(), siteBeat = Date.now(), siteLast = 'nothing yet', siteWhere = ''; const siteStart = Date.now();
      const siteCheck = (ok, what, ...rest) => { const t = Date.now(); if (process.env.SITE_PROFILE) console.log(`time  ${name}: site +${((t - siteProf) / 1000).toFixed(1)}s ${what.slice(0, 110)}`); siteProf = t; siteBeat = t; siteLast = what; siteWhere = ''; return check(ok, what, ...rest); };
      // a walk over every page prints one line for all of them, so it beats once a page: a beat counts as a line for the stall and prints nothing (L-026)
      const siteBeatNow = (where) => { siteBeat = Date.now(); siteWhere = where; };
      // a context of its own for a walk (same browser), or in a browser of its own for a line that drives the mouse (pages of one Firefox share a mouse session); both answer the icon and font hosts as the first does
      const siteContext = (own) => async () => { const b = own ? await engines[name].launch() : browser; const c = await b.newContext(); await routeOffline(c, [], () => {}); return { context: c, close: () => (own ? closeBrowser(b) : c.close().catch(() => {})) }; };
      let siteWhy = '', siteWatch;
      const siteStalled = new Promise((resolve) => { siteWatch = setInterval(() => {
        const now = Date.now();
        if (now - siteBeat > SITE_STALL_MS) { siteWhy = `no line reported for ${SITE_STALL_MS / 1000}s after "${siteLast}"${siteWhere ? `, the last progress ${siteWhere}` : ''}`; resolve(TIMED_OUT); }
        else if (now - siteStart > SITE_CAP_MS) { siteWhy = `more than ${SITE_CAP_MS / 1000}s in all, the last line "${siteLast}"`; resolve(TIMED_OUT); }
      }, 1000); });
      const siteEnd = await Promise.race([siteBrowser({ context, base, name, check: siteCheck, beat: siteBeatNow, newContext: siteContext(false), ownContext: siteContext(true) }).then((v) => v, (error) => ({ error })), siteStalled]);
      clearInterval(siteWatch);
      console.log(`time  ${name}: the site's lines ${siteEnd === TIMED_OUT || siteEnd?.error ? 'ended after' : 'finished in'} ${((Date.now() - siteStart) / 1000).toFixed(1)}s`);
      if (siteEnd?.error) { abandoned = true; report(false, `${name}: the site failed: ${first(siteEnd.error)}`, `a call on /site/dist/site.html or the heavy fixture threw (scripts/site-check.mjs). The ${name} browser was closed and the other engines ran.`); }
      else if (siteEnd === TIMED_OUT) { abandoned = true; report(false, `${name}: the site timed out: ${siteWhy}`, `/site/dist/site.html or the heavy fixture stopped: a page hangs, or a settled never resolves (a slow part is not a hang: the bound is ${SITE_STALL_MS / 1000}s with no line or walk beat, ${SITE_CAP_MS / 1000}s in all). Open the page in a browser and look at the console. The ${name} browser was closed and the other engines ran.`); }
    }
    if (env) clearInterval(env.timer);
    await closeBrowser(browser);
    console.log(`done  ${name}: ${((Date.now() - engineStart) / 1000).toFixed(1)}s`);
  };
  const names = ['chromium', 'firefox', 'webkit'];
  const guarded = (name) => runEngine(name).catch((error) => { (outputs[name] ??= []).push(checkLine(false, `${name}: the engine's run threw: ${first(error)}`, String(error?.stack ?? error).slice(0, 600))); fails.push(`${name}: the engine's run threw`); });
  const browserStart = Date.now();
  // CHECK_SERIAL=1 runs them one after another, as before (to measure, or to rule concurrency out of a failure).
  if (process.env.CHECK_SERIAL) for (const name of names) await guarded(name); else await Promise.all(names.map(guarded));
  console.log(`time  the engines ran ${process.env.CHECK_SERIAL ? 'one after another' : 'at once'} in ${((Date.now() - browserStart) / 1000).toFixed(1)}s`);
  for (const name of names) for (const line of outputs[name] ?? []) console.log(line);
  server.close();
  if (!ran) await exitDrained(fails.length ? 1 : 2, 'cannot run the browser checks: no browser is installed (npx playwright install)');
}

await exitDrained(fails.length ? 1 : 0, endText({ fails, skipped: notRun, partial: !partial ? null : `PARTIAL RUN, NOT THE GATE (--only ${onlyArg.join(',')}): the static sections, ${process.argv.includes('--static') ? 'no browser,' : `test files ${onlyFiles.join(', ') || '(none)'} the parser-form lines and the props, headless, examples and reach lines of the named items${only.has('pages') ? ', and the demo pages and the jig' : ''}; not run: every other test file, the motion and GC lines${only.has('pages') ? '' : ', the demo pages, the jig and the colour-scheme line'}.`} Run npm run check before you finish.` }));
