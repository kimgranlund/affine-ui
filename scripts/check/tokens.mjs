// check.mjs's section "tokens": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir, mkdtemp, realpath } from 'node:fs/promises';
import { rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, read, root } from '../fs.mjs';
import { tokenGroups, sections, groupCss, withGenerated, tokenGroupSheets, tokenGroupIds, bareReads, ALL_CSS_PARTS } from '../build/tokens.mjs';
import { components, manifestFolders, patterns, blocks, shells, elementsFrom, patternItemsFrom, index } from '../build/registries.mjs';
import { paletteFile, colorSource, colorSourcePath, colorDefaults } from '../build/colour.mjs';
import { strengthMeasure, allCssProblems, tokenFileProblems } from './token-rules.mjs';
import { esbuild } from '../build/bundles.mjs';
import { serve } from '../serve.mjs';
import { readItems } from '../build/reads.mjs';
import { elevationCasts, themeCss, themeSelector, themeAttributes } from '../theme.mjs';
import { THEMES, THEME_ERRORS, loadThemes, themeFromChangeSet, themeSource } from '../build/themes.mjs';
import { build, GENERATED } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { registerIds } from '../board.mjs'; // the run board's rows and the register's ids
import { colourSourceProblems, tokenSchemaProblems, colourPairProblems, rolePairProblems, typeRoleProblems, aliasReads, taxonomyProblems, fillsFor, wholeProblems, elevationProblems, topLevel, parseLine, materialProblems, shadeProblems, themeProblems, themeBuiltProblems } from '../token-schema.mjs'; // the token schema and the vocabulary
import { fails, section, check, same, diff } from './shared.mjs';
import { stripCss as stripComments } from '../strip.mjs';
import { layerHelpers } from './helpers.mjs';

export default async function run(S) {
// ---- tokens: each manifest matches its stylesheet, the registry is complete ----
section('tokens');
const groups = await tokenGroups();
const groupFolders = await manifestFolders('tokens');
check(same(groups.map((g) => g.id), groupFolders), 'tokens/registry.ts lists every group folder', diff(groups.map((g) => g.id), groupFolders));
{
  // T2 (docs/code-rubric.md; L-371): a group's manifest holds only the fields `TokenGroup` declares in tokens/manifest.ts (read as text: a type is no value).
  const typeText = await read('tokens/manifest.ts');
  const fieldsOf = (text) => { const body = /export type TokenGroup = \{([\s\S]*?)\n\};/.exec(text)?.[1] ?? ''; return [...body.matchAll(/^ {2}(\w+)\??:/gm)].map((m) => m[1]); };
  const extraKeys = (manifest, fields) => Object.keys(manifest).filter((k) => !fields.includes(k));
  const fields = fieldsOf(typeText);
  const extra = groups.flatMap((g) => extraKeys(g, fields).map((k) => `tokens/${g.id}: ${k}`));
  check(fields.length > 10 && !extra.length, 'tokens: every group manifest holds only the fields TokenGroup declares in tokens/manifest.ts (T2)', extra.length ? `not in TokenGroup: ${extra.join(', ')}; add the field to the type, or take it out` : `TokenGroup read ${fields.length} fields`);
  const fixture = `export type TokenGroup = {\n  id: string;\n  /** doc */\n  files: string[];\n  extra?: number;\n};\n`;
  const wrong = [['a field of the type', extraKeys({ id: 1, extra: 2 }, fieldsOf(fixture)).length === 0], ['a field not in the type', extraKeys({ id: 1, other: 2 }, fieldsOf(fixture)).join() === 'other'], ['an optional field is read', fieldsOf(fixture).includes('extra')], ['a field only in a comment is not read', !fieldsOf(fixture.replace('extra?: number;', '/* extra?: number; */')).includes('extra')]].filter((c) => !c[1]).map((c) => c[0]);
  check(!wrong.length, 'tokens: the T2 rule refuses a manifest field the type does not declare and reads an optional one, on fixtures', 'not as expected: ' + wrong.join(', '));
}
const declared = (block) => [...block.matchAll(/^\s*(--[\w-]+):\s*(.+?);/gm)].map((m) => [m[1], m[2]]);
const declaredAnywhere = (block) => [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]);
const allTokens = new Set();
for (const g of groups) {
  const css = await groupCss(g); // the stylesheet as the build writes it: the elevation group's derived block gains its generated casts (withGenerated in scripts/build/tokens.mjs)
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

// Elevation (L-061, D82): the casts are generated by scripts/theme.mjs from the group's constants, never typed, and the built file holds exactly the generator's output; a shadow may be fractional,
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
  check(!digitsReal.length && !digitsMissed.length && built.includes('--elevation-h2:'), `tokens/elevation: every number of the built casts prints at ${CAST_DIGITS} significant digits or fewer, and the rule bites (${digitsCases.length} fixtures: a noisy alpha, a noisy length)`, [...digitsReal.slice(0, 4), ...digitsMissed.map((w) => `the fixture ${w} passed`)].join('; ') + '. elevationCasts in scripts/theme.mjs prints each number at that many digits');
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
    const length = (t) => (t === '0' ? 0 : Number(/^calc\((-?[\d.e-]+) \* var\(--control-margin\)\)$/.exec(t)?.[1] ?? NaN) * M);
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
  check(!pinReal.length && !pinMissed.length && flipped !== built, `tokens/elevation: --elevation-h3 at 14px text equals massimo-v4's popup cast written out apart from the generator: each of its ${H3_AT_14.length} layers' drop, blur and spread in px and alpha in light and dark; the pin bites (${pinCases.length} fixtures: a spread's sign flipped, an alpha off by a digit)`, [...pinReal.slice(0, 4), ...pinMissed].join(' | ') + (pinReal.length ? '. elevationCasts in scripts/theme.mjs no longer gives Massimo\'s cast' : ''));
  const wholeReal = wholeProblems(eg);
  const guideKind = (name, kind) => ({ ...eg, derived: [...eg.derived, { name, formula: kind === 'shadow' ? '0 calc(0.75 * var(--control-margin)) 0 0 light-dark(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.2))' : 'calc(0.75 * var(--control-margin))', line: '0.75F - 6.75' }], guidance: [...eg.guidance, { tokens: [name], layer: 'semantic', kind, scales: 'F', what: 'x', use: 'x' }] });
  const swapH3 = (formula) => ({ ...eg, derived: eg.derived.map((d) => (d.name === '--elevation-h3' ? { ...d, formula } : d)) });
  const wholeCases = [
    ['a non-shadow length that is fractional', wholeProblems(guideKind('--elevation-fixture', 'length')), '--elevation-fixture is 0.75px at 10px'],
    ['the same value as a shadow (D82)', wholeProblems(guideKind('--elevation-fixture', 'shadow')), null],
    ['a shadow length in px', wholeProblems(swapH3(h3.replace(/calc\(0\.046875 \* var\(--control-margin\)\)/, '0.5px'))), 'is not a multiple of M'],
    ['a length with no line', wholeProblems({ ...eg, derived: [...eg.derived, { name: '--elevation-fixture', formula: 'var(--control-margin)' }] }), 'cannot be held whole'],
    ['a whole line', wholeProblems({ ...eg, derived: [...eg.derived, { name: '--elevation-fixture', formula: 'var(--control-slot)', line: '2F - 8' }] }), null],
  ];
  const wholeMissed = wholeCases.filter(([, ps, w]) => (w === null ? ps.length : !ps.some((x) => x.includes(w)))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!wholeReal.length && !wholeMissed.length && eg.derived.length === 8, `tokens/elevation: every length of the group is whole at 10, 14 and 22px but a shadow's, which may be fractional (D82) and is a multiple of M; the rule bites (${wholeCases.length} fixtures)`, [...wholeReal, ...wholeMissed].slice(0, 4).join(' | '));
}

// Materials (L-062, D77, D80): every relief role is --materials-relief-<relief>-<aspect> and initial on the root; materials.css's rules are one scope per material, ending at the next region naming one,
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
    ['a material that moves a fill', materialProblems(add('outline', '--color-fill: var(--color-over-2);'), mg, schema), 'outline sets --color-fill'],
    ['a material that repaints a rung', materialProblems(add('frosted-glass', '--color-over-1: white;'), mg, schema), 'frosted-glass sets --color-over-1'],
    ['flat with a value', materialProblems(raw.replace(head('flat') + '    --materials-relief-lifted-ground: initial;', head('flat') + '    --materials-relief-lifted-ground: red;'), mg, schema), 'flat sets --materials-relief-lifted-ground to red'],
    ['a material that leaves a role to its host', materialProblems(raw.replace(/    --materials-relief-floating-filter: initial;\n(  \}\n\}\n\/\* Where an engine)/, '$1'), mg, schema), 'outline sets --materials-relief-floating-filter 0 times'],
    ['a scope that does not stop at a nested material', materialProblems(raw.replace('[data-material="frosted-glass"]) to ([data-material])', '[data-material="frosted-glass"]) to (.x)'), mg, schema), 'frosted-glass: its scope ends at .x'],
    ['a scope on its region only', materialProblems(raw.replace(head('liquid-glass'), head('liquid-glass', ':scope')), mg, schema), 'liquid-glass: its rule is on :scope'],
    ['a material gone', materialProblems(raw.replace(/@scope \(\[data-material="outline"\][\s\S]*?(?=\/\* Where an engine)/, ''), mg, schema), 'outline has no scope'],
    ['a material commented out', materialProblems(raw.replace(/(@scope \(\[data-material="outline"\][\s\S]*?)(?=\/\* Where an engine)/, '/* $1 */'), mg, schema), 'outline has no scope'],
    ['a material named off the list', materialProblems(raw.replace('[data-material="liquid-glass"]', '[data-material="glass"]'), mg, schema), 'names one of'],
    ['a line inside a lit material\'s edge', materialProblems(raw.replace(/(\[data-material="physical"\][\s\S]*?--materials-relief-lifted-shadow: )/, '$1inset 0 var(--control-border, 1px) 0 var(--materials-paint-bevel-top), '), mg, schema), 'physical: --materials-relief-lifted-shadow draws a line'],
    ['a ring inside a flush edge', materialProblems(raw.replace(/(\[data-material="liquid-glass"\][\s\S]*?--materials-relief-flush-shadow: )/, '$1inset 0 0 0 calc(var(--control-border, 1px) / 2) var(--materials-paint-recess-ring), '), mg, schema), 'liquid-glass: --materials-relief-flush-shadow draws a line'],
    ['a rim under an edge that is drawn', materialProblems(raw.replace(/(\[data-material="frosted-glass"\][\s\S]*?--materials-relief-floating-edge: )transparent/, '$1var(--color-edge)'), mg, schema), 'frosted-glass: --materials-relief-floating-edge is'],
    ['a rim with no shade', materialProblems(raw.replace(/(\[data-material="physical"\][\s\S]*?--materials-relief-lifted-shade: )[^;]+/, '$1initial'), mg, schema), 'a rim needs all three'],
    ['no two-tone border', materialProblems(raw.replace(/@supports not [\s\S]*?(?=\/\* Where the reader)/, ''), mg, schema), 'holds 0 blocks'],
    ['a two-tone border the wrong way round', materialProblems(raw.replace('--materials-relief-floating-edge: var(--materials-relief-floating-lit) var(--materials-relief-floating-shade) var(--materials-relief-floating-shade) var(--materials-relief-floating-lit)', '--materials-relief-floating-edge: var(--materials-relief-floating-shade) var(--materials-relief-floating-lit) var(--materials-relief-floating-lit) var(--materials-relief-floating-shade)'), mg, schema), 'the two-tone block: --materials-relief-floating-edge'],
    ['a two-tone border on fewer materials', materialProblems(raw.replace('@scope ([data-material="physical"], ', '@scope ('), mg, schema), 'the two-tone block is on'],
    ['no solid glass under reduced transparency', materialProblems(raw.replace(/@media \(prefers-reduced-transparency[\s\S]*$/, ''), mg, schema), 'holds 0 blocks `@media (prefers-reduced-transparency'],
    ['a see-through face under reduced transparency', materialProblems(raw.replace(/(prefers-reduced-transparency: reduce[\s\S]*?--materials-relief-lifted-face: )100%/, '$190%'), mg, schema), 'the reduced-transparency block: --materials-relief-lifted-face is 90%'],
    ['one glass left see-through', materialProblems(raw.replace('@scope ([data-material="frosted-glass"], [data-material="liquid-glass"])', '@scope ([data-material="liquid-glass"])'), mg, schema), 'the reduced-transparency block is on liquid-glass'],
    ['a relief off the list', materialProblems(raw, withRole('--materials-relief-raised-ground', 'initial'), schema), '--materials-relief-raised-ground: a relief role is'],
    ['a relief role set on the root', materialProblems(raw, { ...mg, constants: mg.constants.map((c) => (c.name === '--materials-relief-lifted-shadow' ? { ...c, default: 'none' } : c)) }, schema), '--materials-relief-lifted-shadow is none on the root'],
  ];
  const missed = cases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!real.length && !missed.length, `tokens/materials: each of the ${schema.MATERIALS.length} materials is one scope that stops at the next region naming one and sets every one of the ${mg.constants.filter((c) => c.name.startsWith('--materials-relief-')).length} relief roles and nothing else (no rung, fill or length; Flat unset), each role initial on the root; the rule bites (${cases.length} fixtures)`, [...real, ...missed].slice(0, 6).join(' | '));
}

// D90: a rim's shade never reads stronger than its light, over the materials' stops (L-128). Fixtures: a stop weakened or strengthened, through the constant, a scheme and a scope.
{
  const raw = await read('tokens/materials/materials.css'), color = await read('tokens/color/color.css');
  const real = shadeProblems(raw, color), swap = (from, to) => { const t = raw.replace(from, to); return t === raw ? { read: 0, problems: ['the fixture changes nothing'] } : shadeProblems(t, color); };
  const cases = [
    ['the shade before D90', swap('rgb(27 28 32 / 0.05), rgb(0 0 0 / 0.6)', 'rgb(27 28 32 / 0.16), rgb(0 0 0 / 0.6)'), 'physical, light: --materials-relief-lifted-shade reads stronger'],
    ['a dark light that is weaker than its shade', swap('--materials-paint-bevel-top: light-dark(rgb(255 255 255 / 0.9), rgb(255 255 255 / 0.25))', '--materials-paint-bevel-top: light-dark(rgb(255 255 255 / 0.9), rgb(255 255 255 / 0.03))'), 'physical, dark: --materials-relief-floating-shade reads stronger'],
    ['a frosted rim the wrong way round', swap(/(\[data-material="frosted-glass"\][\s\S]*?--materials-relief-lifted-lit: )var\(--materials-paint-rim-frosted-top\)(;\s*--materials-relief-lifted-shade: )var\(--materials-paint-rim-frosted-bottom\)/, '$1var(--materials-paint-rim-frosted-bottom)$2var(--materials-paint-rim-frosted-top)'), 'frosted-glass, light: --materials-relief-lifted-shade reads stronger'],
    ['a solid part\'s shade', swap('--materials-paint-solid-shade: rgb(0 0 0 / 0.3)', '--materials-paint-solid-shade: rgb(0 0 0 / 0.5)'), 'liquid-glass, dark: --materials-relief-lifted-solid-shade reads stronger'],
    ['a stop this does not read', swap('--materials-paint-solid-lit: rgb(255 255 255 / 0.6)', '--materials-paint-solid-lit: hsl(0 0% 100%)'), 'is not a colour this reads'],
    ['a shade in a comment', swap('--materials-paint-solid-shade: rgb(0 0 0 / 0.3);', '--materials-paint-solid-shade: rgb(0 0 0 / 0.3); /* --materials-paint-solid-shade: rgb(0 0 0 / 0.9); */'), null],
  ];
  const missed = cases.filter(([, r, want]) => (want === null ? r.problems.length : !r.problems.some((x) => x.includes(want)))).map(([what, r]) => `${what}: ${r.problems.slice(0, 2).join('; ') || 'nothing'}`);
  check(real.read > 0 && !real.problems.length && !missed.length, `tokens/materials: no rim's shade reads stronger than its light, in lightness over each ground a rim can have (D90; ${real.read} comparisons, ${cases.length} fixtures)`, [...(real.read ? [] : ['nothing was read']), ...real.problems, ...missed].slice(0, 6).join(' | '));
}

// Themes (L-063, D75, D76, D77, D81): each theme of tokens/themes/registry.ts holds only inputs that exist, with values of their kind and a reason, both schemes, Affine first with none;
// each built tokens/tokens.theme-<id>.css declares exactly its overrides, the colour read from the source's JSON here, not from themeCss. Fixtures: edits of the real themes and files, each way.
// The jig's change set becomes a theme through themeFromChangeSet, which these rules accept, and refuses a set that pins derived values.
// A theme file that does not load (L-067) is a FAIL naming it, and the theme lines after it do not run; build, check and serve go on (`loadThemes` in scripts/build/themes.mjs). Fixtures: data: modules, one that does not parse, one that throws.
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
    ['a scale step set directly', themeProblems(edit(() => k('--color-accent-9', 'red')), ctx), 'of the colour group'],
    ['a relief role set by a theme, not a material', themeProblems(edit(() => k('--materials-relief-lifted-ground', 'red')), ctx), 'a relief role'],
    ['a value of the wrong kind', themeProblems(edit(() => k('--control-slot-offset', '2')), ctx), '--control-slot-offset is 2, a number; its default -8px is a px'],
    ['an override equal to its default', themeProblems(edit(() => k('--control-slot-slope', '2')), ctx), 'is its default'],
    ['an override with no reason', themeProblems(edit(() => k('--control-slot-slope', '2.5', ' ')), ctx), 'has no reason'],
    ['a family the source lacks', themeProblems(edit((t) => ({ colour: { ...t.colour, accent: { light: 'heather', dark: 'violet', reason: 'x' } } })), ctx), '"heather", no family'],
    ['a scale with no dark family (D76)', themeProblems(edit((t) => ({ colour: { ...t.colour, accent: { light: 'violet', reason: 'x' } } })), ctx), 'missing: every theme has both schemes'],
    ['a role named as a scale', themeProblems(edit((t) => ({ colour: { ...t.colour, ink: { light: 'mauve', dark: 'mauve', reason: 'x' } } })), ctx), 'colour names ink, which is no role scale'],
    ['a material off the list', themeProblems(edit(() => ({ material: 'glass' })), ctx), 'material "glass" is none of'],
    ['a material with no reason', themeProblems(edit(() => ({ material: 'physical' })), ctx), 'has no materialReason'],
    ['an elevation key that is not an elevation constant', themeProblems(edit(() => ({ elevation: { '--control-slot-slope': { value: '2.5', reason: 'x' } } })), ctx), 'no constant of tokens/elevation'],
    ['an elevation constant under constants', themeProblems(edit(() => k('--elevation-ratio', '3')), ctx), 'goes in the elevation field'],
    ['faces that name no stylesheet', themeProblems(edit(() => ({ faces: { stylesheet: 'tokens/serif.css', reason: 'x' } })), ctx), 'faces names "tokens/serif.css"'],
    ['a key that is no input (a formula)', themeProblems(edit(() => ({ formulas: { '--control-slot': 'calc(3 * var(--F))' } })), ctx), 'holds formulas, which is no input'],
    ['Affine with an override', themeProblems(THEMES.map((t, i) => (i ? t : { ...t, ...k('--control-slot-slope', '2.5') })), ctx), 'affine overrides an input'],
    ['Affine not first', themeProblems([...THEMES.slice(1), THEMES[0]], ctx), 'Affine, today\'s inputs, comes first'],
    ['a theme file not in the registry', themeProblems(THEMES.filter((t) => t.id !== 'sage-teal'), ctx), 'sage-teal.theme.ts is not in tokens/themes/registry.ts'],
    ['a registry entry with no file', themeProblems([...THEMES, { ...mv, id: 'ghost' }], ctx), 'lists ghost, which has no file'],
    ['a built file with a role it does not override', themeBuiltProblems(mv, mvCss.replace(/\n\}\n/, '\n  --color-ink: red;\n}\n'), src), 'declares --color-ink, which mauve-violet does not override'],
    ['a built file with a step not the source\'s', themeBuiltProblems(mv, mvCss.replace(/(--color-accent-9: light-dark\(oklch\()0\./, '$11.'), src), '--color-accent-9 is'],
    ['a built file missing a step', themeBuiltProblems(mv, mvCss.replace(/\n  --color-neutral-a12:[^\n]*/, ''), src), '--color-neutral-a12 is not declared'],
    ['a built file with a rule elsewhere', themeBuiltProblems(mv, `${mvCss}\nui-button { padding: 0; }\n`, src), 'has a rule on ui-button'],
    ['Affine\'s built file with a declaration', themeBuiltProblems(THEMES[0], `${affCss}:root[data-affine-theme="affine"] { --control-slot-slope: 2.5; }\n`, src), 'which affine does not override'],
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
  // D101: a set made under a theme is that theme's file with the changes over it, never the changes alone; its from is the theme's value (Editorial's --control-end-empty-share is 1, Affine's 0.5)
  {
    const ed = THEMES.find((t) => t.id === 'editorial'), edBefore = JSON.stringify(ed);
    const home = (prop) => `tokens/themes/editorial.theme.ts ${prop}`;
    const under = (changes, theme = 'editorial', extra = {}) => ({ $schema: 'jig.changeset/1', note: 'wider empty ends', context: { theme }, changes, overrides: [], ...extra });
    const run = (set) => { try { return themeFromChangeSet(set, { id: 'ignored', name: 'Ignored', sentence: 'Ignored.' }, groups); } catch (e) { return e; } };
    const moved = run(under([{ path: '/end/empty-share', label: 'Empty', from: 1, to: 1.5, home: home('--control-end-empty-share') }]));
    const added = run(under([{ path: '/end/cell-share', label: 'Cell', from: 1, to: 1.5, home: home('--control-end-cell-share') }]));
    const back = run(under([{ path: '/end/empty-share', label: 'Empty', from: 1, to: 0.5, home: home('--control-end-empty-share') }]));
    const none = run(under([]));
    const elevated = run(under([{ path: '/elevation/ratio', label: 'Ratio', from: 0, to: 3, home: home('--elevation-ratio') }]));
    const fix = (name, ok) => { if (!ok) jigMissed.push(`a set made under Editorial: ${name}`); };
    fix('a moved constant replaces the theme\'s value', moved?.constants?.['--control-end-empty-share']?.value === '1.5' && moved.constants['--control-end-empty-share'].reason === 'wider empty ends');
    fix('it is Editorial: id, name, sentence, material, faces, colour and the constants it did not move', moved?.id === 'editorial' && moved.name === 'Editorial' && moved.sentence === ed.sentence && moved.material === ed.material && JSON.stringify(moved.faces) === JSON.stringify(ed.faces) && JSON.stringify(moved.colour) === JSON.stringify(ed.colour) && moved.constants['--radius-offset']?.value === '3px' && moved.constants['--type-label-case']?.value === 'uppercase');
    fix('a constant the theme lacks is added beside its own', added?.constants?.['--control-end-cell-share']?.value === '1.5' && added.constants['--control-end-empty-share']?.value === '1');
    fix('a constant moved back to its default drops its entry', back?.constants && !('--control-end-empty-share' in back.constants) && '--type-label-case' in back.constants);
    fix('with no change it is the theme itself', none?.id === 'editorial' && JSON.stringify(none) === edBefore);
    fix('the result is a theme the registry accepts', !(moved instanceof Error) && !themeProblems(THEMES.map((t) => (t.id === 'editorial' ? moved : t)), ctx).length && !(added instanceof Error) && !themeProblems(THEMES.map((t) => (t.id === 'editorial' ? added : t)), ctx).length && !(back instanceof Error) && !themeProblems(THEMES.map((t) => (t.id === 'editorial' ? back : t)), ctx).length);
    fix('themeSource is Editorial\'s file with the change: its faces and the moved value', !(moved instanceof Error) && themeSource(moved).includes('editorial-faces.css') && /"--control-end-empty-share": \{\s*"value": "1.5"/.test(themeSource(moved)) && themeSource(moved).includes('"--type-label-tracking"'));
    fix('an elevation constant goes to the elevation field', !(elevated instanceof Error) && elevated.elevation?.['--elevation-ratio']?.value === '3' && !('--elevation-ratio' in (elevated.constants ?? {})));
    fix('the registry\'s own theme is not changed', JSON.stringify(ed) === edBefore);
    const unknown = run(under([{ path: '/end/empty-share', from: 1, to: 1.5, home: home('--control-end-empty-share') }], 'no-such-theme'));
    fix('a theme that is none is refused, naming it', unknown instanceof Error && /no-such-theme/.test(unknown.message));
    const fixAffine = (name, ok) => { if (!ok) jigMissed.push(`a set made under Affine: ${name}`); };
    const aff = run({ $schema: 'jig.changeset/1', note: 'wider empty ends', context: { theme: 'affine' }, changes: [{ path: '/end/empty-share', from: 0.5, to: 1.5, home: 'tokens/control/control.css --control-end-empty-share' }], overrides: [] });
    fixAffine('a set made on Affine is as before: a theme of the given id with the changes alone', aff?.id === 'ignored' && Object.keys(aff.constants ?? {}).join() === '--control-end-empty-share');
    fixAffine('a set with no change made on Affine is still refused', run({ $schema: 'jig.changeset/1', note: 'x', context: { theme: 'affine' }, changes: [], overrides: [] }) instanceof Error);
    // D105: a change whose from equals its to writes nothing, under every theme. The entries are as the jig writes them: ArrowUp then ArrowDown on Affine's empty share ("was 0.5, now 0.5"), and Editorial's empty share typed to its own 1 ("was 1, now 1").
    const same = { path: '/end/empty-share', label: 'Empty end', from: 0.5, to: 0.5, home: 'tokens/control/control.css --control-end-empty-share' };
    const sameEd = { path: '/end/empty-share', label: 'Empty end', from: 1, to: 1, home: home('--control-end-empty-share') };
    const mk = (note, theme, changes) => ({ $schema: 'jig.changeset/1', ...(note === undefined ? {} : { note }), context: { theme }, changes, overrides: [] });
    const affMixed = run(mk('rounder', 'affine', [same, { path: '/radius/slope', label: 'Slope', from: 1, to: 2, home: 'tokens/radius/radius.css --radius-slope' }]));
    fixAffine('a change that did not move writes no constant, so the theme passes the registry\'s check', affMixed?.id === 'ignored' && Object.keys(affMixed.constants ?? {}).join() === '--radius-slope' && !themeProblems([...THEMES, affMixed], { ...ctx, files: [...ctx.files, 'ignored.theme.ts'] }).length);
    fixAffine('a set of such changes is refused as a set with no change, not written at its default', run(mk('x', 'affine', [same])) instanceof Error && /no changes/.test(run(mk('x', 'affine', [same])).message));
    const kept = run(mk('a note that must not replace Editorial\'s reason', 'editorial', [sameEd]));
    fix('under Editorial an unmoved change keeps the theme\'s value and its own reason, whatever the note says', JSON.stringify(kept) === edBefore);
    fix('under Editorial a set of unmoved changes needs no note', JSON.stringify(run(mk(undefined, 'editorial', [sameEd]))) === edBefore);
    const mixed = run(mk('wider cells', 'editorial', [sameEd, { path: '/end/cell-share', label: 'Cell', from: 1, to: 1.5, home: home('--control-end-cell-share') }]));
    fix('mixed with a real change only the real one is written, with the note', mixed?.constants?.['--control-end-cell-share']?.reason === 'wider cells' && mixed.constants['--control-end-empty-share']?.value === ed.constants['--control-end-empty-share'].value && mixed.constants['--control-end-empty-share'].reason === ed.constants['--control-end-empty-share'].reason);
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
    !themeBuiltProblems(elev, elevCss.replace(/(ui-tier \{\n)/, '$1  --control-slot: 3px;\n'), src).some((x) => x.includes('declares --control-slot, which is no cast')) && 'a non-cast in the casts rule is not caught',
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
  const css = stripComments(await read('tokens', file).catch(() => ''));
  const { bare, wrong } = tokenFileProblems(css, fallbackOf);
  check(css !== '' && !bare.length && !wrong.length, `tokens/${file} loads alone`, [bare.length ? `var() with no fallback names a property from another file: ${bare.join(', ')}; give it a fallback` : '', ...wrong].filter(Boolean).join('; '));
}
{
  const known = { '--color-ink': 'black' };
  const cases = [
    ['a bare read in upper case', 'a { color: VAR(--x-y); }', '--x-y', null],
    ['a bare read in mixed case, spaced', 'a { color: Var( --x-y ); }', '--x-y', null],
    ['a wrong colour fallback in upper case', 'a { color: VAR(--color-ink, red); }', null, '--color-ink falls back to red'],
    ['a sound file in upper case', 'a { --x-y: 1px; top: VAR(--x-y); color: VAR(--color-ink, black); }', null, null],
    ['a bare read only in a comment', 'a { /* VAR(--x-y) */ top: 0; }', null, null],
  ];
  const missed = cases.filter(([, css, bare, wrong]) => { const got = tokenFileProblems(stripComments(css), known); return (bare ? got.bare.join() !== bare : got.bare.length > 0) || (wrong ? !got.wrong.some((w) => w.includes(wrong)) : got.wrong.length > 0); }).map(([what]) => what);
  check(!missed.length, `tokens: a token file's var() is read in any case (${cases.length} fixtures)`, missed.join('; '));
}

// The token package's per-group files and all.css (D137): each group's file loads alone (a group that reads another's properties holds that group first; a combination of group files then resolves too, since each file holds what it needs, so no line tries pairs), and all.css is the system files and the page base concatenated, with no @import and its layers ordered.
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
  const needing = ids.filter((id) => sheets[id].needs.length);
  const stripped = needing.length ? bareReads(each[needing[0]].replace(sheets[sheets[needing[0]].needs[0]].css.trim(), '')) : [];
  const parts = { 'geometry.css': await pk('geometry.css'), 'color.css': await pk('color.css'), 'motion.css': await pk('motion.css'), 'reset.css': await pk('reset.css') };
  const all = await pk('all.css'), allReal = allCssProblems(all, parts);
  // The parts, held from outside the constant allCssProblems loops over: tokens/CONTEXT.md's order of the page's links, and each part's text in the built file (a part dropped from ALL_CSS_PARTS leaves it out of both the file and the loop).
  const WANT_PARTS = ['geometry.css', 'color.css', 'motion.css', 'reset.css'];
  const bodyOf = (t) => (t ?? '').trim().replace(/^\/\* GENERATED[^\n]*\*\/\n?/, '').trim();
  const partsBad = [...(JSON.stringify(ALL_CSS_PARTS) === JSON.stringify(WANT_PARTS) ? [] : [`ALL_CSS_PARTS is ${ALL_CSS_PARTS.join(', ')}, not ${WANT_PARTS.join(', ')}`]), ...WANT_PARTS.filter((p) => !bodyOf(parts[p]) || !all.includes(bodyOf(parts[p]))).map((p) => `all.css does not hold ${p}`)];
  const swapped = all.replace('@layer base, kit;', '@layer kit, base;');
  const withImport = `@import url("x.css");\n${all}`;
  const noPart = all.replace(parts['motion.css'].trim().replace(/^\/\* GENERATED[^\n]*\*\/\n?/, '').trim(), '');
  const blockFirst = `@layer kit { x { y: 1 } }\n${all}`;
  const allFix = [['an @import', allCssProblems(withImport, parts), /@import/], ['layers named in the wrong order', allCssProblems(swapped, parts), /@layer base, kit/], ['a part missing', allCssProblems(noPart, parts), /does not hold motion\.css/], ['a layer block before the statement', allCssProblems(blockFirst, parts), /@layer block comes before|first @layer statement/]];
  const allBad = allFix.filter(([, got, re]) => !got.some((x) => re.test(x))).map(([w]) => w);
  check(JSON.stringify(tokenGroupIds()) === JSON.stringify([...ids].sort()) && !loose.length && !partsBad.length && needing.length >= 5 && stripped.length > 0 && !allReal.length && !allBad.length, `tokens: each of the ${ids.length} groups/<id>.css loads alone (${needing.length} of them hold the groups they read first, in registry order), one with the group it needs cut out does not (a fixture), and all.css is ${ALL_CSS_PARTS.join(', ')} concatenated with no @import and \`@layer base, kit;\` its first layer statement (${allFix.length} fixtures)`, `${loose.slice(0, 3).join('; ')}${partsBad.length ? `; ${partsBad.join('; ')}` : ''}${allReal.length ? `; ${allReal.join('; ')}` : ''}${allBad.length ? `; not caught: ${allBad.join(', ')}` : ''}${stripped.length ? '' : '; the fixture with a needed group cut out still loads alone'}`);
}

// Colour is a pass-through (D74): the six semantic scales of color.css, their contrast colour and the roles that point at a step are what scripts/build/colour.mjs's colorDefaults says, in color.css and in the manifest.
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
// a scale from one color (tokens/scale.js): its Node tests, with color maths of their own
{
  const { spawnSync } = await import('node:child_process');
  const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/scale.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(t.stdout)?.[1] ?? '0';
  check(t.status === 0 && passed !== '0', `tokens/scale.js: step 9 is the color given, every step is inside Display P3, an alpha step lies on the ground as its step does, a family's own color gives that family back, and what is no color throws (${passed} Node tests)`, `node --test scripts/test/scale.test.mjs: ${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join('; ')}`);
}
// a design as JSON (tokens/design.js) and the command that writes its stylesheet
{
  const { spawnSync } = await import('node:child_process');
  const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/design.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(t.stdout)?.[1] ?? '0';
  check(t.status === 0 && passed !== '0', `tokens/design.js: a design's colours, spacing, curvature, constants, base theme and shadows become the stylesheet they should, what does not fit is named, and \`affine-ui-theme\` of the built package and \`themeCss\` of its theme.js write the same file or refuse with nothing written (${passed} Node tests)`, `node --test scripts/test/design.test.mjs: ${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join('; ')}`);
}
// every length as a number (tokens/values.js); kit/test/tokens.test.js holds the same numbers to the browser's
{
  const { spawnSync } = await import('node:child_process');
  const t = spawnSync(process.execPath, ['--test', '--test-reporter=tap', at('scripts/test/values.test.mjs')], { encoding: 'utf8' });
  const passed = /^# pass (\d+)/m.exec(t.stdout)?.[1] ?? '0';
  check(t.status === 0 && passed !== '0', `tokens/values.js: at any size each length is the line in F its manifest states, a constant, a theme and a tier move what derives from them, none is left out, and what is no size or no constant throws (${passed} Node tests)`, `node --test scripts/test/values.test.mjs: ${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join('; ')}`);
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
    ...Array.from({ length: 12 }, (_, i) => [`--color-${s}-${i + 1}`, src[l]?.steps?.[i + 1]?.light?.css, src[d]?.steps?.[i + 1]?.dark?.css]),
    ...Array.from({ length: 12 }, (_, i) => [`--color-${s}-a${i + 1}`, src[l]?.alpha?.[`a${i + 1}`]?.light?.css, src[d]?.alpha?.[`a${i + 1}`]?.dark?.css]),
  ]);
  // The sRGB companion (D78): steps 1 to 12 the source's srgb.css, the alpha steps the same as the default's; every other declaration of it equals the default file's.
  const srgbWant = Object.entries(SCALES).flatMap(([s, [l, d]]) => [
    ...Array.from({ length: 12 }, (_, i) => [`--color-${s}-${i + 1}`, src[l]?.steps?.[i + 1]?.light?.srgb?.css, src[d]?.steps?.[i + 1]?.dark?.srgb?.css]),
    ...roleWant.filter(([n]) => n.startsWith(`--color-${s}-a`)),
  ]);
  const palCss = await read('tokens/tokens.palettes.css').catch(() => ''), colCss = await read('tokens/color/color.css'), srgbCss = await read('tokens/tokens.color.srgb.css').catch(() => ''), defCss = await read('tokens/tokens.color.css').catch(() => '');
  const declsOf = (text) => new Map([...stripComments(text).matchAll(/(?:^|[;{\s])(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const companionRest = (text) => { const c = declsOf(text), d = declsOf(defCss), steps = new Set(srgbWant.map(([n]) => n)); return [...new Set([...c.keys(), ...d.keys()])].filter((n) => !steps.has(n) && c.get(n) !== d.get(n)).map((n) => `tokens.color.srgb.css: ${n} is ${c.get(n)}, tokens.color.css has ${d.get(n)}`); };
  const real = [...colourSourceProblems(palCss, palWant, 'tokens.palettes.css'), ...colourSourceProblems(colCss, roleWant, 'color.css'), ...colourSourceProblems(srgbCss, srgbWant, 'tokens.color.srgb.css'), ...companionRest(srgbCss)];
  check(fam.length === 31 && palWant.length === 31 * 43 && srgbWant.length === 144 && !real.length, `tokens/color: each of the ${palWant.length} values of tokens.palettes.css and the ${roleWant.length} steps of the six semantic scales in color.css is the source file's css (Display P3) for its step and mode, and each of the ${srgbWant.length} in tokens.color.srgb.css its srgb.css (alpha as the default), the rest of that file the default's, as written`, real.slice(0, 4).join('; ') || `${fam.length} families read from ${colorSourcePath}`);
  const bump = (text, name) => text.replace(new RegExp(`(${name}:\\s*light-dark\\(oklch\\()0\\.`), '$11.');
  const cases = [
    ['one changed step in tokens.palettes.css', colourSourceProblems(bump(palCss, '--violet-7'), palWant, 'tokens.palettes.css'), '--violet-7 is'],
    ['one changed step of a semantic scale in color.css', colourSourceProblems(bump(colCss, '--color-critical-11'), roleWant, 'color.css'), '--color-critical-11 is'],
    ['a hex in place of the source\'s css', colourSourceProblems(colCss.replace(/--color-neutral-12:[^;]+;/, '--color-neutral-12: light-dark(#101119, #e7e7e0);'), roleWant, 'color.css'), '--color-neutral-12 is'],
    ['one changed step in tokens.color.srgb.css', colourSourceProblems(bump(srgbCss, '--color-warning-3'), srgbWant, 'tokens.color.srgb.css'), '--color-warning-3 is'],
    ['the Display P3 value in the sRGB companion', colourSourceProblems(srgbCss.replace(/--color-accent-9:[^;]+;/, `--color-accent-9: ${declsOf(defCss).get('--color-accent-9')};`), srgbWant, 'tokens.color.srgb.css'), '--color-accent-9 is'],
    ['a role of the companion that is not the default\'s', companionRest(srgbCss.replace(/--color-ink:[^;]+;/, '--color-ink: var(--color-neutral-12);')), '--color-ink is'],
  ];
  const missed = cases.filter(([, ps, w]) => !ps.some((x) => x.includes(w))).map(([what, ps]) => `${what}: ${ps.slice(0, 2).join('; ') || 'nothing'}`);
  check(!missed.length, `tokens/color: the pass-through rule bites (${cases.length} fixtures)`, missed.join(' | '));
}
// fonts.css changes nothing unless loaded: no token file declares --font-mono (a page's own stays), --type-font-display defaults to the body face, and only fonts.css reads --type-font-display or wires a role to a face.
{
  const colorCss = await read('tokens/type/type.css');
  const fromCss = (name) => new RegExp('^\\s*' + name + ':\\s*([^;]+);', 'm').exec(colorCss)?.[1].trim();
  const def = (name) => { const m = groups.find((g) => g.id === 'type').constants.find((c) => c.name === name)?.default; return m === fromCss(name) ? m : `${m} in the manifest, ${fromCss(name)} in type.css`; };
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
      if (/var\(\s*--type-font-display/i.test(await read(dir, f))) reads.push(`${dir}/${f}`);
    }
  }
  const roles = stripComments(await read('tokens/type/type-roles.css').catch(() => ''));
  const problems = [
    declared.length && `--font-mono is declared in ${declared.join(', ')}: only tokens/fonts.css sets it, so a page's own --font-mono is not outranked`,
    def('--type-font-display') !== def('--type-font-body') && `--type-font-display defaults to ${def('--type-font-display')}, not the --type-font-body default`,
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
  const typeCss = { roles: await read('tokens/type/type-roles.css'), fonts: await read('tokens/fonts.css'), reset: await read('tokens/reset.css'), color: await read('tokens/color/color.css'), type: await read('tokens/type/type.css') };
  const body = typeGroup.constants.find((c) => c.name === '--type-font-body')?.default;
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
    const accepted = real.rows.filter((r) => r.accepted).map((r) => `${r.strength} on ${r.ground}${r.over ? ` over ${r.over}` : ''} (${r.scheme}) Lc ${r.lc.toFixed(1)}`);
    // The floor follows the manifest: every strength-on-ground pair its contrast list names is measured (two schemes at least), and an accepted entry that names no measured cell is refused.
    const pairCount = (r) => new Set(r.rows.map((x) => `${x.strength}|${x.ground}`)).size;
    const pairsOf = (g) => (g.strengths ?? []).reduce((n, st) => n + new Set((g.contrast ?? []).filter((p) => p.fg === st.role && ['body', 'text'].includes(p.kind)).map((p) => p.ground)).size, 0);
    const noCell = (g, r) => (g.strengthAccepted ?? []).filter((a) => !r.rows.some((x) => x.strength === a.strength && x.ground === a.ground && x.scheme === a.scheme && x.over === a.over)).map((a) => `${a.strength} on ${a.ground}${a.over ? ` over ${a.over}` : ''} (${a.scheme})`);
    check(real.rows.length >= 2 * pairCount(real) && pairCount(real) === pairsOf(colorGroup) && !noCell(colorGroup, real).length && !real.problems.length, `tokens/color: each of the ${colorGroup.strengths?.length} text strengths meets its APCA target (Lc 0.0.98G, sRGB) in each of ${real.rows.length} cells (${pairCount(real)} pairs, two schemes, an alpha ground over each rung it lies on), or its ground redefines it, or the manifest accepts the miss (${accepted.length} accepted)`, real.problems.slice(0, 4).join('; ') || (noCell(colorGroup, real).length ? `accepted entries that name no cell: ${JSON.stringify(noCell(colorGroup, real))}` : '') || (pairCount(real) !== pairsOf(colorGroup) ? `${pairCount(real)} pairs measured of ${pairsOf(colorGroup)} listed` : '') || `accepted, left for the user: ${accepted.join('; ')}`);
    const moved = (fam, mode, step, oklch) => { const c = structuredClone(src); c[fam].steps[step][mode].srgb.oklch = oklch; return c; };
    const mutate = (fn) => { const g = structuredClone(colorGroup); fn(g); return g; };
    const inkMiss = moved('slate', 'light', '11', [0.75, 0.01, 260]);
    const tintBad = mutate((g) => { g.constants.find((c) => c.name === '--color-tint').default = 'var(--color-accent-6)'; g.strengthAccepted = []; });
    const scoped = mutate((g) => { g.constants.find((c) => c.name === '--color-tint').default = 'var(--color-accent-6)'; g.strengthAccepted = []; g.strengths = g.strengths.filter((x) => x.role === '--color-muted'); g.strengthScopes = ['--color-muted'].map((strength) => ({ ground: '--color-tint', strength, step: '--color-neutral-12' })); });
    const scopedLow = mutate((g) => { g.strengthAccepted = []; g.strengthScopes = [{ ground: '--color-tint', strength: '--color-ink', step: '--color-neutral-8' }]; });
    const stale = mutate((g) => { g.strengthAccepted = [...g.strengthAccepted, { strength: '--color-ink', ground: '--color-mid', scheme: 'light', reason: 'x' }]; });
    const none = mutate((g) => { g.strengthAccepted = []; });
    const bad = (r, text) => r.problems.some((p) => p.includes(text));
    check(bad(strengthMeasure(none, inkMiss), '--color-ink on --color-mid (light)') && !bad(strengthMeasure(colorGroup, src), '--color-ink on --color-mid'), 'tokens/color: a palette value moved so ink misses on the mid rung makes the strength line red (fixture), and the real palette does not', strengthMeasure(none, inkMiss).problems.slice(0, 2).join('; '));
    check(bad(strengthMeasure(tintBad, src), '--color-muted on --color-tint') && bad(strengthMeasure(tintBad, src), 'the ground does not redefine it'), 'tokens/color: a ground moved so a strength misses on it, with no scope, makes the line red and names the ground (fixture)');
    check(!strengthMeasure(scoped, src).problems.some((p) => p.includes('--color-tint')) && strengthMeasure(scoped, src).rows.some((r) => r.scoped && r.ok), 'tokens/color: the same ground with a scope that redefines each missed strength at a step that meets its target is green (fixture)', strengthMeasure(scoped, src).problems.filter((p) => p.includes('--color-tint')).slice(0, 2).join('; '));
    check(bad(strengthMeasure(scopedLow, src), 'though the ground\'s scope redefines it as --color-neutral-8'), 'tokens/color: a scope whose step does not meet the target is still red (fixture)');
    const disabledUp = mutate((g) => { g.constants.find((c) => c.name === '--color-disabled').default = 'var(--color-neutral-9)'; g.strengthAccepted = []; });
    check(bad(strengthMeasure(disabledUp, src), '--color-disabled on --color-mid (light)') && bad(strengthMeasure(disabledUp, src), "not below --color-faint's") && !bad(strengthMeasure(none, src), '--color-disabled'), 'tokens/color: disabled moved to neutral 9, above faint (neutral 8), makes the strength line red, and the real palette does not (fixture)', strengthMeasure(disabledUp, src).problems.slice(0, 2).join('; '));
    check(bad(strengthMeasure(stale, src), 'meets its target'), 'tokens/color: an accepted miss that no longer misses is red (fixture)');
    // L-324: an alpha ground (--color-field) is composited over each rung its guidance lists, in sRGB with the source's alpha.
    const alphaRow = (r, strength, ground, over, scheme) => r.rows.find((x) => x.strength === strength && x.ground === ground && x.over === over && x.scheme === scheme);
    // A hand computation, apart from the code: slate 11 (oklch 0.3493 0.0161 277.3) on slate-a2 light (srgb 0.0018 0.1357 0.8656, alpha 0.049) over slate 1 (oklch 0.9399 0.0085 278.1186), blended in sRGB to (0.87096, 0.88168, 0.94084), APCA 0.0.98G: Lc 78.807.
    const handRow = alphaRow(strengthMeasure(colorGroup, src), '--color-ink', '--color-field', '--color-over-1', 'light');
    check(!!handRow && Math.abs(handRow.lc - 78.807) < 0.5, 'tokens/color: ink on the field ground over the over-1 rung in light is measured, equal to a hand computation (78.807) within 0.5 Lc (fixture)', handRow ? `Lc ${handRow.lc.toFixed(3)}` : 'no such row: an alpha ground is not measured');
    const unaccepted = mutate((g) => { g.strengthAccepted = g.strengthAccepted.filter((x) => x.ground !== '--color-field-hover'); });
    check(bad(strengthMeasure(unaccepted, src), '--color-faint on --color-field-hover over --color-under-2 (light)') && !bad(strengthMeasure(colorGroup, src), '--color-field'), 'tokens/color: an alpha pair that misses over a rung and is not accepted makes the strength line red, naming the rung (fixture), and the real manifest does not', strengthMeasure(unaccepted, src).problems.slice(0, 2).join('; '));
    const noOver = mutate((g) => { for (const x of g.strengthAccepted) delete x.over; });
    check(bad(strengthMeasure(noOver, src), '--color-faint on --color-field over --color-under-2 (light)'), 'tokens/color: an accepted miss that names no rung does not cover an alpha ground over a rung (fixture)');
    const nameless = mutate((g) => { g.strengthAccepted = [...g.strengthAccepted, { strength: '--color-ink', ground: '--color-no-such-ground', scheme: 'light', reason: 'x' }]; });
    check(noCell(nameless, strengthMeasure(nameless, src)).length === 1 && noCell(colorGroup, real).length === 0, 'tokens/color: an accepted entry that names no measured cell is refused (fixture), and the real manifest has none', JSON.stringify(noCell(nameless, strengthMeasure(nameless, src))));
    const unresolved = mutate((g) => { g.constants.find((c) => c.name === '--color-mid').default = 'var(--no-such-step)'; });
    const un = strengthMeasure(unresolved, src);
    check(pairCount(un) < pairsOf(unresolved) && un.rows.length < real.rows.length && un.problems.some((p) => p.includes('does not resolve')), 'tokens/color: a ground that resolves to no step leaves pairs unmeasured, which the pair count the line holds the rows to sees (fixture)', `${pairCount(un)} of ${pairsOf(unresolved)} pairs`);
    const staleAlpha = mutate((g) => { g.strengthAccepted = [...g.strengthAccepted, { strength: '--color-ink', ground: '--color-field', over: '--color-over-1', scheme: 'light', reason: 'x' }]; });
    check(bad(strengthMeasure(staleAlpha, src), 'ink on --color-field over --color-over-1 (light) meets its target'), 'tokens/color: an accepted alpha miss that no longer misses is red (fixture)');
  }
  check(!typeLines.length, 'tokens/type: the roles and modifiers are the classes of type-roles.css, both ways; sizes (and the token each class reads), lines, line heights, weights, tracking and faces equal type-roles.css, fonts.css, reset.css and the model; each face\'s stack, file, weights and users agree', typeLines.slice(0, 6).join('; '));
  const dirsSeen = ['kit/components/', 'kit/patterns/', 'kit/blocks/', 'kit/shells/'].filter((d) => !compCss.some(([f]) => f.startsWith(d)));
  check(!aliasLines.length && !dirsSeen.length, `kit stylesheets (${compCss.length}: components, patterns, blocks, shells): none reads or sets a colour alias or a scale step, even with a CSS escape in its name (they read roles); demo/ and site/ are pages and may read an alias`, [...aliasLines.map(([f, n, v]) => `${f} ${v} ${n}`), ...dirsSeen.map((d) => `no stylesheet found under ${d}`)].slice(0, 6).join('; '));
  check(!taxLines.length, `tokens: the taxonomy (D80, D81): every colour role, the ring and the fills name a family; the ${schema.SURFACE_RUNGS.length} rungs of the surface ladder are one role each, two neutral steps, over never darker than under in either scheme; an alias kept until a bump is exactly var() of the role it names; the fills are the page's rung and its neighbours; the levels manifest ties each container level to a rung and a line role`, taxLines.slice(0, 6).join('; '));
  check(!oldLines.length, `kit stylesheets: none reads ${oldNames.size ? [...oldNames].join(' or ') : 'a colour alias kept until a bump (none now)'}; each reads the role its alias names`, oldLines.slice(0, 6).map(([f, n, v]) => `${f} ${v} ${n}`).join('; '));
  // Retired names (D80, L-066): paper and bench went at the 0.34.0 bump (D71), each for the rung it named. No source under tokens, kit, site, demo, jig, scripts or prototypes names one,
  // in a stylesheet (a CSS escape decoded), a script, a test, a manifest or a page; generated files follow their sources, and this file holds the list and its fixtures.
  // A name built at run time (`--color-${n}`) is not seen. The labels stay in docs/vocabulary.json as hidden labels of the rungs.
  // The renamed tokens (D173, D185, D187): tokens/renames.json maps each old name to its new one, and the line refuses the old name wherever the sources above read it. `--F` is the one token that keeps a name without its group's id (D187).
  const RENAMES = JSON.parse(await read('tokens/renames.json'));
  const RETIRED = [['--color-paper', '--color-mid', 'paper and bench at 0.34.0, quiet in D113'], ['--color-bench', '--color-over-1', 'paper and bench at 0.34.0, quiet in D113'], ['--color-quiet', '--color-muted', 'paper and bench at 0.34.0, quiet in D113'], ...Object.entries(RENAMES).map(([o, n]) => [o, n, 'renamed in 0.43.0, D185'])];
  const retiredRx = new RegExp(`(?<![\\w-])(?:${RETIRED.map(([o]) => o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})(?![\\w-])`, 'g');
  const retiredReads = (files) => {
    const out = [];
    for (const [f, text] of files) {
      const plain = cssUnescape(text).toLowerCase();
      for (const m of new Set(plain.match(retiredRx) ?? [])) { const [, now, why] = RETIRED.find(([o]) => o.toLowerCase() === m); out.push(`${f} names ${m}, retired (${why}): read ${now}`); }
    }
    return out;
  };
  // The folders read, prototypes/ among them since L-068 (a prototype reading var(--color-bench) passed before). `fsys.list(dir)` lists a folder's files recursively, `fsys.read(path)` reads one. Not read: the map itself and the news, which say what a release said then.
  const RETIRED_DIRS = ['tokens', 'kit', 'site', 'demo', 'jig', 'scripts', 'prototypes', 'examples', 'packages', '.claude/agents', '.claude/rules', '.claude/skills'];
  // and the entry files and the geometry's documents beside them (not docs/decisions.md, docs/STATE.md or docs/loops/: they are the record, and say what a name was)
  const RETIRED_FILES = ['CLAUDE.md', 'AGENTS.md', '.claude/CONTEXT.md', 'README.md', 'llms.txt', 'docs/model.md', 'docs/lineage.md', 'docs/code-rubric.md', 'docs/language-rubric.md'];
  const retiredSources = async (fsys) => {
    const out = [];
    for (const dir of RETIRED_DIRS) for (const f of await fsys.list(dir)) {
      const path = `${dir}/${f}`;
      if (!/\.(css|m?js|ts|html|json|md)$/.test(f) || /(^|\/)(node_modules|dist)\//.test(path) || GENERATED.includes(path) || path === 'scripts/check.mjs' || path.startsWith('scripts/check/') || path.startsWith('tokens/color/source/') || path === 'tokens/renames.json' || path === 'site/news.mjs') continue;
      out.push([path, await fsys.read(path)]);
    }
    for (const f of RETIRED_FILES) { const text = await fsys.read(f).catch(() => null); if (text != null) out.push([f, text]); }
    return out;
  };
  const srcFiles = await retiredSources({ list: (d) => readdir(at(d), { recursive: true }).catch(() => []), read: (p) => read(p) });
  const retiredLines = retiredReads(srcFiles);
  const unread = RETIRED_DIRS.filter((d) => !srcFiles.some(([f]) => f.startsWith(`${d}/`)));
  check(srcFiles.length > 100 && !retiredLines.length && !unread.length, `tokens: no source under ${RETIRED_DIRS.join(', ')} (${srcFiles.length} files) names --color-paper, --color-bench or --color-quiet (retired at the 0.34.0 bump, D80, D113) or any of the ${Object.keys(RENAMES).length} names tokens/renames.json maps to a new one (D185)`, [...retiredLines.slice(0, 8), ...unread.map((d) => `no file was read under ${d}/`)].join('; '));
  {
    // The map and the tokens: an old name is no token any more, a new name is one, no two old names share a new one, and a name the map keeps (--F) is no key.
    const olds = Object.keys(RENAMES), news = Object.values(RENAMES);
    const stillTokens = olds.filter((o) => allTokens.has(o)), notTokens = news.filter((n) => !allTokens.has(n)), shared = news.filter((n, i) => news.indexOf(n) !== i);
    check(olds.length > 300 && !stillTokens.length && !notTokens.length && !shared.length && !olds.includes('--F'), `tokens/renames.json: ${olds.length} old names, none a token now; each new name is one, no two share it, and --F keeps its name (D185, D187)`, [stillTokens.length && `still tokens: ${stillTokens.slice(0, 5)}`, notTokens.length && `not tokens: ${notTokens.slice(0, 5)}`, shared.length && `shared: ${shared.slice(0, 5)}`].filter(Boolean).join('; '));
  }
  {
    // T1 (docs/code-rubric.md), D185, D187: every token of a group starts with `--<group id>-`, but --F, the registered root size; and no group's id is a component's or a shell's, so no token starts with an owned prefix (D173).
    const EXEMPT = ['--F'];
    const owned = new Set([...(await components()).map((c) => c.id), 'shell', 'pattern', 'block']);
    const prefixProblems = (gs) => [...gs.flatMap((x) => [...x.constants, ...x.derived].filter((t) => !EXEMPT.includes(t.name) && !t.name.startsWith(`--${x.id}-`)).map((t) => `${x.id}: ${t.name} does not start --${x.id}-`)), ...gs.filter((x) => owned.has(x.id)).map((x) => `${x.id}: a group id that a component or a shell owns`)];
    const real = prefixProblems(groups);
    const fx = (edit) => { const gs = structuredClone(groups); edit(gs); return prefixProblems(gs); };
    const cases = [
      ['a token without its group id', fx((gs) => gs[0].constants.push({ name: '--margin-x', default: '1' })), '--margin-x does not start --control-'],
      ['a token that is its group id alone', fx((gs) => gs[0].derived.push({ name: '--control', formula: '1' })), '--control does not start --control-'],
      ['a token with another group\'s id', fx((gs) => gs[0].derived.push({ name: '--type-x', formula: '1' })), '--type-x does not start --control-'],
      ['a group id a component owns', fx((gs) => { gs[0].id = 'grid'; }), 'a group id that a component or a shell owns'],
      ['--F in another group', fx((gs) => gs.find((x) => x.id === 'type').constants.push({ name: '--F', default: '1em' })), null],
      ['a token with its group id', fx((gs) => gs[0].constants.push({ name: '--control-x', default: '1' })), null],
    ];
    const wrong = cases.filter(([, got, want]) => (want === null ? got.length : !got.some((p) => p.includes(want)))).map((c) => c[0]);
    check(!real.length, `tokens: every token of the ${groups.length} groups starts with its group's id and a dash, but --F (D185, D187), and no group id is a component's or a shell's (D173, T1)`, real.slice(0, 6).join('; '));
    check(!wrong.length, `tokens: the T1 line refuses a token without its group's id, one that is the id alone, another group's, and a group id a component owns, and passes --F anywhere and a token with its id, on fixtures`, `not as expected: ${wrong.join(', ')}`);
  }
  const retiredCases = [
    ['a stylesheet reading paper', [['kit/components/x/x.css', '@layer kit { x { background: var(--color-paper, whitesmoke); } }']], 'names --color-paper'],
    ['a stylesheet reading bench through an escape', [['kit/patterns/x/x.css', '@layer kit { x { background: var(--color-\\62 ench); } }']], 'names --color-bench'],
    ['a token file declaring paper', [['tokens/color/color.css', ':root { --color-paper: var(--color-mid); }']], 'names --color-paper'],
    ['a test probing bench in a string, upper case', [['kit/test/x.test.js', "probe.style.color = 'VAR(--COLOR-BENCH)';"]], 'names --color-bench'],
    ['a page naming paper in a comment', [['demo/x.html', '<!-- the ground is --color-paper -->']], 'names --color-paper'],
    ['a stylesheet reading quiet', [['kit/components/x/x.css', '@layer kit { x { color: var(--color-quiet, gray); } }']], 'names --color-quiet'],
    ['a stylesheet reading a renamed token', [['kit/components/x/x.css', '@layer kit { x { font-size: var(--text-body, 1em); } }']], 'names --text-body, retired (renamed in 0.43.0, D185): read --type-body'],
    ['a renamed token in a comment of a prototype', [['prototypes/x/index.html', '<!-- the gap is --field-gap -->']], 'names --field-gap, retired (renamed in 0.43.0, D185): read --levels-field-gap'],
    ['a renamed token declared by a page', [['demo/x.css', ':root { --accent-9: red; }']], 'names --accent-9, retired (renamed in 0.43.0, D185): read --color-accent-9'],
    ['--F, which keeps its name', [['kit/components/x/x.css', '@layer kit { x { font-size: var(--F); } }']], null],
    ['a component property that starts like a renamed token', [['kit/components/x/x.css', '@layer kit { x { font-size: var(--text-heading-size, 1em); border: var(--button-border, 0); } }']], null],
    ['a longer name that only starts like it', [['site/x.css', 'a { color: var(--color-paperish); background: var(--color-bench-x); }']], null],
  ];
  const retiredMissed = retiredCases.filter(([, files, want]) => { const got = retiredReads(files); return want === null ? got.length : !got.some((p) => p.includes(want)); }).map(([what]) => what);
  // the folders, on a tree in memory: a prototype's page reading bench is gathered and named; a file under a folder the line does not read (docs/) is not
  const memTree = { 'CLAUDE.md': 'read --slot', 'AGENTS.md': 'read --slot', '.claude/rules/x.md': 'read --slot', 'prototypes/x/index.html': '<style>main { background: var(--color-bench); }</style>', 'docs/x.md': 'the old --color-paper' };
  const memSources = await retiredSources({ list: async (d) => Object.keys(memTree).filter((p) => p.startsWith(`${d}/`)).map((p) => p.slice(d.length + 1)), read: async (p) => memTree[p] });
  const memLines = retiredReads(memSources);
  if (!memLines.some((p) => p.startsWith('prototypes/x/index.html names --color-bench'))) retiredMissed.push('a prototype page reading bench (in memory) is not read');
  if (memLines.some((p) => p.startsWith('docs/'))) retiredMissed.push('a file under docs/ is read');
  if (!memLines.some((p) => p.startsWith('CLAUDE.md names --slot, retired'))) retiredMissed.push('the root CLAUDE.md is not read');
  if (!memLines.some((p) => p.startsWith('AGENTS.md names --slot, retired'))) retiredMissed.push('the root AGENTS.md is not read');
  if (!memLines.some((p) => p.startsWith('.claude/rules/x.md names --slot'))) retiredMissed.push('a rule under .claude/rules/ is not read');
  check(!retiredMissed.length, `tokens: the retired-name line bites (${retiredCases.length + 5} fixtures, a prototype's page, the root CLAUDE.md and AGENTS.md and a rule among them)`, retiredMissed.join(' | '));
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
    ['the layout group without its layers', edit((gs) => { delete g('layout', gs).layers; }), 'tokens/layout: declares no layers'],
    ['the small group with an empty layer list', edit((gs) => { g('small', gs).layers = []; }), 'tokens/small: declares no layers'],
    ['the tiers group without its layers', edit((gs) => { delete g('tiers', gs).layers; }), 'tokens/tiers: declares no layers'],
    ['the page group without its layers', edit((gs) => { delete g('page', gs).layers; }), 'tokens/page: declares no layers'],
    ['control without its primitive layer', dropLayer('control', 'primitive'), 'tokens/control: declares no primitive layer'],
    ['colour without its implementation layer', dropLayer('color', 'implementation'), 'tokens/color: declares no implementation layer'],
    ['colour without its primitive layer (the scales)', dropLayer('color', 'primitive'), 'tokens/color: declares no primitive layer'],
    ['motion without its semantic layer', edit((gs) => { const m = g('motion', gs); m.guidance = [{ tokens: m.constants.map((c) => c.name), layer: 'semantic', what: 'x', use: 'y' }]; m.layers = m.layers.filter((l) => l.id !== 'semantic'); }), 'tokens/motion: declares no semantic layer'],
    ['type without its semantic layer', dropLayer('type', 'semantic'), 'tokens/type: declares no semantic layer'],
    ['a layer out of stack order', edit((gs) => { g('control', gs).layers.reverse(); }), 'out of stack order'],
    ['a token in a layer its group does not declare', edit((gs) => { g('motion', gs).guidance = [{ tokens: [firstOf(gs, 'motion')], layer: 'primitive', what: 'x', use: 'y' }]; }), 'is not a token layer the group declares'],
    ['guidance on a token the group lacks', edit((gs) => { guideFor(gs, 'type', '--type-body').tokens.push('--text-huge'); }), 'which is not a token of the group'],
    ['a token with guidance twice', edit((gs) => { guideFor(gs, 'type', '--type-body').tokens.push('--type-label'); }), '--type-label has guidance twice'],
    ['a colour token with no guidance', edit((gs) => { guideFor(gs, 'color', '--color-ink').tokens = []; }), 'no guidance for --color-ink'],
    ['a semantic type token without use', edit((gs) => { guideFor(gs, 'type', '--type-leading').use = ' '; }), 'needs what and use'],
    ['avoid names no token', edit((gs) => { guideFor(gs, 'color', '--color-ink').avoid = [{ when: 'x', instead: '--color-paperish' }]; }), 'which is no token of the color system'],
    ['avoid names a token of another system', edit((gs) => { guideFor(gs, 'color', '--color-ink').avoid = [{ when: 'x', instead: '--control-slot' }]; }), 'which is no token of the color system'],
    ['an on that is no token of the group', edit((gs) => { guideFor(gs, 'color', '--color-ink').on = ['--color-nowhere']; }), 'on names --color-nowhere, which is not a token of the group'],
    ['a question that is not open', edit((gs) => { guideFor(gs, 'color', '--color-mid').question = 'Q0'; }), 'question Q0 is not open'],
    ['a decision not in docs/decisions.md', edit((gs) => { guideFor(gs, 'color', '--color-mid').decision = 'D999'; }), 'decision D999 is not in docs/decisions.md'],
    ['a kind outside TOKEN_KINDS', edit((gs) => { guideFor(gs, 'color', '--color-mid').kind = 'speed'; }), 'kind "speed" is not one of'],
    ['a layer id outside the stack', edit((gs) => { g('motion', gs).layers[0].id = 'raw'; }), 'layer "raw" is not one of'],
    ['control without its guidance (the first dozen)', edit((gs) => { g('control', gs).guidance = []; }), '--control-height needs a guidance entry with what and use'],
    ['a motion token with no use', edit((gs) => { guideFor(gs, 'motion', '--motion-easing').use = ''; }), '--motion-easing needs a guidance entry'],
    ['a geometry token in no guidance entry (L-052)', edit((gs) => { const x = guideFor(gs, 'page', '--page-inset'); x.tokens = x.tokens.filter((t) => t !== '--page-inset'); }), 'tokens/page: no guidance entry for --page-inset'],
    ['a geometry entry with no what (L-052)', edit((gs) => { delete guideFor(gs, 'popup', '--popup-cap').what; }), '--popup-cap: a geometry guidance entry needs what'],
    ['a motion entry with no scales (L-052)', edit((gs) => { delete guideFor(gs, 'motion', '--motion-busy-duration').scales; }), '--motion-busy-duration: a motion guidance entry needs scales'],
    ['a materials entry with no scales (L-067)', edit((gs) => { delete guideFor(gs, 'materials', '--materials-paint-outline-line').scales; }), '--materials-paint-outline-line: a color guidance entry needs scales'],
    ['a pair not in contrast', edit((gs) => { guideFor(gs, 'color', '--color-ink').pairs.push('--color-ink on --color-accent'); }), 'which is not an entry of contrast'],
    ['a contrast pair its fg does not list', edit((gs) => { const x = guideFor(gs, 'color', '--color-muted'); x.pairs = x.pairs.slice(1); }), 'the pairs of --color-muted do not list it'],
    ['a contrast fg that is not a role', edit((gs) => { g('color', gs).contrast.push({ fg: '--color-neutral-9', ground: '--color-mid', kind: 'text' }); }), 'its fg --color-neutral-9 is not a role or the ring'],
    ['a ground missing from on', edit((gs) => { guideFor(gs, 'color', '--color-edge').on = ['--color-mid']; }), 'which its on does not list'],
    ['an on ground with no pair', edit((gs) => { guideFor(gs, 'color', '--color-edge').on.push('--color-tint'); }), '--color-edge: its on lists --color-tint, and contrast has no pair'],
    ['a role with no pair', edit((gs) => { guideFor(gs, 'color', '--color-tint').pairs = []; }), '--color-tint: a role with no pair'],
    ['a pair that does not name its token', edit((gs) => { guideFor(gs, 'color', '--color-critical').pairs.push('--color-ink on --color-mid'); }), 'which does not name it'],
    ['a role given another kind', edit((gs) => { guideFor(gs, 'color', '--color-tint').kind = 'alias'; }), '--color-tint: color.css declares it as role (by its name), the manifest says kind alias'],
    ['an alias given the kind of a role', edit((gs) => { guideFor(gs, 'color', '--color-accent-9').kind = 'role'; }), '--color-accent-9: color.css declares it as alias'],
    ['a role color.css declares and the manifest lacks', edit(() => {}, { ...typeCss, color: typeCss.color + '\n:root { --color-ghost: red; }' }), '--color-ghost: color.css declares it and the manifest has no guidance'],
    ['a role the manifest has and color.css lacks', edit(() => {}, { ...typeCss, color: typeCss.color.replace(/--color-tint\s*:/, '--color-tinx:') }), '--color-tint: the manifest has it as a role; color.css does not declare it'],
    ['a role class missing from type-roles.css', run(groups, { ...typeCss, roles: typeCss.roles.replace(/\.t-title\b/g, '.t-titel') }), 'the manifest\'s t-title is not a class of type-roles.css'],
    ['a class in type-roles.css that no role names', run(groups, { ...typeCss, roles: typeCss.roles + '\n.t-caption { --_s: var(--type-label); }' }), 'has .t-caption, which is no role'],
    ['a size line that is not the derived entry\'s', edit((gs) => { roleFor(gs, 'heading').size.line = '2F - 6'; }), 'heading: its line is 2F - 6'],
    ['a size token that is not a derived entry', edit((gs) => { roleFor(gs, 'display').size.token = '--type-title-step'; }), 'is not a derived entry'],
    ['Title pointed at the body size, which is a derived entry', edit((gs) => { Object.assign(roleFor(gs, 'title').size, { token: '--type-body', line: 'F' }); }), 'title: its size token is --type-body, type-roles.css has .t-title read --type-title'],
    ['a line height the stylesheet does not make', edit((gs) => { roleFor(gs, 'body').lineHeight = 'size'; }), 'body: lineHeight "size", type-roles.css makes "size + leading"'],
    ['a role class that sets its own line height', run(groups, { ...typeCss, roles: typeCss.roles.replace('.t-body { --_s: var(--type-body); }', '.t-body { --_s: var(--type-body); line-height: 1; }') }), 'body: lineHeight "size + leading", type-roles.css makes null'],
    ['a weight the stylesheet does not set', run(groups, { ...typeCss, roles: typeCss.roles.replace('.t-title { --_s: var(--type-title); font-weight: 600; }', '.t-title { color: var(--color-strong, black); --_s: var(--type-title); font-weight: 700; }') }), 'title: weight'],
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
    ['a face declared in a file that does not declare it', edit((gs) => { faceFor(gs, 'inter').declaredIn = 'tokens/fonts.css'; }), 'face inter: tokens/fonts.css does not declare --type-font-body'],
    ['a face with no token whose family its file lacks', edit((gs) => { faceFor(gs, 'system-ui').family = 'cursive, serif'; }), 'face system-ui: tokens/reset.css does not declare cursive, serif'],
    ['a face declared in a file the check does not read', edit((gs) => { faceFor(gs, 'inter').declaredIn = 'tokens/nowhere.css'; }), 'face inter: declaredIn tokens/nowhere.css is not a file the check reads'],
    ['a component reading an alias', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { color: var(--color-accent-11); } }']]), 'kit/components/x/x.css reads --color-accent-11'],
    ['a component reading a scale step, upper case and spaced', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { color: VAR( --Violet-9, red); } }']]), 'reads --violet-9'],
    ['a pattern reading an alias through a CSS escape', run(groups, typeCss, [['kit/patterns/x/x.css', '@layer kit { x { color: var(--color-\\61 ccent-9); } }']]), 'kit/patterns/x/x.css reads --color-accent-9'],
    ['a block reading a neutral through an escaped dash', run(groups, typeCss, [['kit/blocks/x/x.css', '@layer kit { x { color: var(--color-neutral\\-3); } }']]), 'kit/blocks/x/x.css reads --color-neutral-3'],
    ['a shell setting an alias', run(groups, typeCss, [['kit/shells/x/x.css', '@layer kit { x { --color-accent-9: red; } }']]), 'kit/shells/x/x.css sets --color-accent-9'],
    ['a stylesheet setting a scale step through an escape', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { --color-\\6e eutral-2: red; } }']]), 'sets --color-neutral-2'],
    ['a component reading a step of a status scale', run(groups, typeCss, [['kit/components/x/x.css', '@layer kit { x { color: var(--color-critical-11); } }']]), 'kit/components/x/x.css reads --color-critical-11'],
    ['a pattern reading an alpha step', run(groups, typeCss, [['kit/patterns/x/x.css', '@layer kit { x { background: var(--color-neutral-a3); } }']]), 'kit/patterns/x/x.css reads --color-neutral-a3'],
    ['a block reading a contrast colour', run(groups, typeCss, [['kit/blocks/x/x.css', '@layer kit { x { color: var(--color-accent-contrast); } }']]), 'kit/blocks/x/x.css reads --color-accent-contrast'],
    ['a scale step color.css declares and the manifest lacks', edit(() => {}, { ...typeCss, color: typeCss.color + '\n:root { --success-a13: red; }' }), '--success-a13: color.css declares it and the manifest has no guidance'],
    ['a scale step only in a comment', run(groups, typeCss, [['kit/components/x/x.css', '/* var(--color-neutral-3) */ @layer kit { x { color: var(--color-ink); } }']]), null],
    ['a role with no family (L-065)', edit((gs) => { delete guideFor(gs, 'color', '--color-muted').family; }), '--color-muted: a role needs a family'],
    ['a family outside the list', edit((gs) => { guideFor(gs, 'color', '--color-line').family = 'border'; }), '--color-line: a role needs a family, one of'],
    ['a role with no pair that is not transparent on the root (D245)', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-surface-line').default = 'var(--color-neutral-6)'; }), '--color-surface-line: a role with no pair of contrast'],
    ['a family on a scale step', edit((gs) => { guideFor(gs, 'color', '--color-accent-9').family = 'accent'; }), 'only a role, the ring or a fill has a family'],
    ['the ring with no family', edit((gs) => { delete guideFor(gs, 'color', '--color-focus-ring').family; }), '--color-focus-ring: a ring needs a family'],
    ['a rung no role names', edit((gs) => { delete guideFor(gs, 'color', '--color-under-2').rung; }), 'rung under-2: 0 roles name it'],
    ['a rung on a role of another name', edit((gs) => { guideFor(gs, 'color', '--color-track').rung = 'under-2'; }), '--color-track: rung under-2 is a role of family ground named --color-<rung>'],
    ['over-2 darker than over-1 in dark', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-over-2').default = 'light-dark(var(--color-neutral-1), var(--color-neutral-1))'; }), '--color-over-2 (light 1, dark 1) is darker than over-1'],
    ['under-1 lighter than mid in light', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-under-1').default = 'light-dark(var(--color-neutral-1), var(--color-neutral-1))'; }), '--color-mid (light 2, dark 1) is darker than under-1'],
    ['a rung that is not two neutral steps', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-mid').default = 'light-dark(white, black)'; }), '--color-mid: a rung is light-dark'],
    ['an alias that is not var() of its role', edit((gs) => { oldAlias(gs).default = 'light-dark(var(--color-neutral-2), var(--color-neutral-1))'; }), '--color-old: an alias of --color-mid is exactly var(--color-mid)'],
    ['an alias of an alias', edit((gs) => { oldAlias(gs); oldAlias(gs, '--color-older', '--color-old'); }), 'aliasOf names --color-old, which is no role, or is an alias itself'],
    ['an alias with pairs of its own', edit((gs) => { oldAlias(gs); guideFor(gs, 'color', '--color-old').pairs = ['--color-ink on --color-mid']; }), 'an alias kept until a bump has no pairs'],
    ['a contrast pair on an alias', edit((gs) => { oldAlias(gs, '--color-old', '--color-over-1'); g('color', gs).contrast.push({ fg: '--color-ink', ground: '--color-old', kind: 'body' }); }), 'its ground --color-old is an old name of --color-over-1'],
    ['a fill that is not the page\'s neighbour', edit((gs) => { g('color', gs).constants.find((c) => c.name === '--color-fill-up').default = 'var(--color-over-2)'; }), '--color-fill-up is var(--color-over-2) on the root'],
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

// ---- component properties: the rules a stylesheet with `properties` keeps (kit/CONTEXT.md, docs/model.md "Fallbacks without the tokens") ----
const squash = (v) => v.replace(/\s+/g, ' ').trim();
/** Splits a selector list at its top-level commas. */
const selectorList = (sel) => { const parts = []; let d = 0, s = 0; for (let k = 0; k <= sel.length; k++) { const ch = sel[k]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if ((ch === ',' && !d) || k === sel.length) { parts.push(sel.slice(s, k).trim()); s = k + 1; } } return parts; };
/** True when every selector of the list ends at the tag itself (its last compound starts with the tag, any state or attribute after it): the rule sets a property of the element, not of a part inside it (L-374, code rubric L1). */
const onTag = (sel, tag) => selectorList(sel).every((s) => { let d = 0, at = 0; for (let k = 0; k < s.length; k++) { const ch = s[k]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (!d && /[\s>+~]/.test(ch)) at = k + 1; } const last = s.slice(at).trim(); return last.startsWith(tag) && !/^[\w-]/.test(last.slice(tag.length)); });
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
        else if (/^@(-\w+-)?keyframes\b/i.test(prelude)) { const from = out.length; walk(body, null, false); for (const r of out.slice(from)) r.frame = true; }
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
/** A text with its CSS escapes read, as the browser reads a name: `\62 ` is `b`. */
function cssUnescape(css) { return css.replace(/\\([0-9a-fA-F]{1,6})\s?|\\([^\n])/g, (_, hex, ch) => (hex ? String.fromCodePoint(Math.min(parseInt(hex, 16) || 0xfffd, 0x10ffff)) : ch)); }
/** The one reader of var(): every var() in a text, nested ones too, in any case, with white space or line breaks after `var(` and around the name (comments are stripped by the caller). Its name (CSS escapes read), its fallback (null when it has none) and its whole text. */
function varCalls(value) {
  const calls = [];
  for (const m of value.matchAll(/(?<![\w-])var\(/gi)) {
    let depth = 1, j = m.index + 4;
    while (j < value.length && depth) { if (value[j] === '(') depth++; else if (value[j] === ')') depth--; j++; }
    const inner = value.slice(m.index + 4, j - 1), comma = inner.indexOf(',');
    calls.push({ name: cssUnescape(comma < 0 ? inner : inner.slice(0, comma)).trim(), fallback: comma < 0 ? null : squash(inner.slice(comma + 1)), text: value.slice(m.index, j) });
  }
  return calls;
}
const constantDefault = new Map(groups.flatMap((g) => g.constants.map((c) => [c.name, c.default])));
// A derived token with a plain `line` (aF + b) in its manifest is that many px at the fallbacks' F of 16.
const derivedAt16 = new Map(groups.flatMap((g) => (g.derived ?? []).flatMap((d) => { const line = parseLine(d.line); return line ? [[d.name, line.a * 16 + line.b]] : []; })));
// The font sizes at that F: the body's (F itself, which `--type-body` is) and each token the type group calls a size. An `em` fallback resolves over the font size of the element that writes it, one of these.
const fontsAt16 = [...new Set([16, ...groups.flatMap((g) => (g.guidance ?? []).filter((x) => x.kind === 'size').flatMap((x) => x.tokens ?? []).flatMap((n) => derivedAt16.get(n) ?? []))])];
// A token read is a var() of a name a token group declares, or of --font-mono (no group declares it: tokens/fonts.css does, so it needs a fallback and no more).
const isTokenRead = (name) => allTokens.has(name) || name === '--font-mono';
/** What is wrong with the fallback of one token read, or null: a colour's is its note in the colour manifest, the focus ring's its default with named colours, a constant's its manifest default. */
function fallbackProblem(v) {
  // a rim's stops (L-118) and a lifted part's face (L-110): read bare, so that with no material the rim's private name is unset and the surface has no such layer
  if (v.fallback === null && /^--materials-relief-[a-z]+-((solid-)?(lit|shade|blend)|face(-dark)?)$/.test(v.name)) return null;
  if (v.fallback === null) return `${v.text} has no fallback`;
  // a fill (L-110) falls back to its page's role, itself with its named colour: var(--color-over-1, white), so it draws with no token file too
  if (FILLS.includes(v.name)) { const role = /^var\((--color-[\w-]+)\)$/.exec(squash(constantDefault.get(v.name) ?? ''))?.[1]; const want = `var(${role}, ${fallbackOf[role]})`; return v.fallback === want ? null : `${v.name} falls back to ${v.fallback}, not ${want}`; }
  if (v.name.startsWith('--color-')) return v.fallback !== fallbackOf[v.name] ? `${v.name} falls back to ${v.fallback}, the colour manifest's note says ${fallbackOf[v.name]}` : null;
  if (v.name === '--color-focus-ring') return v.fallback !== fallbackOf[v.name] ? `--color-focus-ring falls back to ${v.fallback}, the colour manifest's note says ${fallbackOf[v.name]}` : null;
  // a relief role (tokens/materials, L-062) is unset on the root (`initial`): a surface's fallback behind it is the surface's own value, not the token's
  const em = /^(-?(?:\d+\.?\d*|\.\d+))em$/i.exec(v.fallback)?.[1], px = derivedAt16.get(v.name);
  if (em !== undefined && px !== undefined && !fontsAt16.some((size) => Math.abs(Number(em) * size - px) <= 1e-9)) return `${v.name} falls back to ${v.fallback}, and it is ${px}px at 16px, which that is over no font size (${fontsAt16.join(', ')}px): write the exact ratio, ${px / 16}em over the body's (never rounded or cut short)`;
  if (constantDefault.has(v.name) && !v.name.startsWith('--type-font-') && constantDefault.get(v.name) !== 'initial' && v.fallback !== squash(constantDefault.get(v.name))) return `${v.name} falls back to ${v.fallback}, the manifest default is ${constantDefault.get(v.name)}`;
  return null;
}

// ---- the token block (kit/CONTEXT.md, Properties; docs/decisions.md D25): every stylesheet of a component with properties holds `/* tokens */` and keeps these rules ----
/** The states a property may carry between its id and its facet (D149). */
const STATES = ['hover', 'press', 'focus', 'active', 'selected', 'checked', 'open', 'invalid', 'disabled', 'current'];
const channels = new Set(['--pn', '--pl', '--rows', '--popup-x', '--popup-y', '--popup-shift', '--popup-room', '--popup-content', '--radius-start', '--radius-end', '--row-radius', '--tw', '--th', '--at']);
/**
 * The surfaces of the kit and their container levels (D80, tokens/levels `containers`): each paints its level's rung through `bg`, draws its border through `edge` (null: it draws none, or
 * another stylesheet draws it; `line`, last, is an edge role of its own: an empty's dashed line is what marks it, wherever it sits), and declares the three fills on itself (`selector`, its rule as written). The one place a styling rule declares a token: `--color-fill`, `--color-fill-up`, `--color-fill-down`.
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
  ['kit/patterns/empty/empty.css', 'div.empty', 'surface', '--_pattern-empty-bg', '--_pattern-empty-border-color', '--color-line'],
  ['kit/patterns/item/item.css', 'div.item', 'surface', '--_pattern-item-bg', '--_pattern-item-border-color'],
  ['kit/blocks/nav-menu/nav-menu.css', 'block-nav-menu ui-disclosure > [data-part="panel"]', 'dialog', '--_block-nav-menu-panel-bg', '--_block-nav-menu-panel-border-color'],
  ['kit/blocks/trigger/trigger.css', 'block-trigger > [data-part="panel"]', 'dialog', '--_block-trigger-panel-bg', '--_block-trigger-panel-border-color'],
  ['kit/blocks/index/index.css', 'block-index > [data-part="stage"]', 'region', '--_block-index-stage-bg', null],
  ['kit/shells/app/app.css', 'shell-app', 'page', '--_shell-app-bg', null],
  ['kit/shells/app/components/sidebar/sidebar.css', 'shell-app-sidebar', 'region', '--_shell-app-sidebar-bg', '--_shell-app-sidebar-border-color'],
].map(([file, selector, level, bg, edge, line]) => ({ file, selector, level, bg, edge, line }));
const FILLS = ['--color-fill', '--color-fill-up', '--color-fill-down'];
const SURFACE_SELECTORS = new Set(SURFACES.map((x) => x.selector));
/** The role a surface's line reads, and every ground that sets it on what sits on it (D245): each surface but the page, a card's own rule for both its levels, and a person's turn, a lifted body with no fills. */
const SURFACE_LINE = '--color-surface-line';
const LINE_HOSTS = [...SURFACES.filter((x) => x.level !== 'page' && x.selector !== 'ui-card[level="dialog"]').map((x) => ({ file: x.file, selector: x.selector })), { file: 'kit/patterns/turn/turn.css', selector: 'article.turn[data-from="person"] > [data-part="body"]' }];
const LINE_SELECTORS = new Set(LINE_HOSTS.map((x) => `${x.selector} > *`));
const lookProps = new Set(['color', 'background', 'background-color', 'border-color', 'outline', 'outline-offset', 'opacity', 'font-weight', 'font-size', 'font-family', 'line-height', 'letter-spacing', 'text-transform', 'border-radius']);
/** Every CSS named colour. */
const NAMED = new Set(('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen').split(' '));
/** A colour written out: a hex, a colour function or a named colour (`transparent` and `currentcolor` paint no look of their own). Custom property names, strings and url() are not read. */
const colourLiteral = (value) => {
  const v = value.replace(/"[^"]*"|'[^']*'/g, ' ').replace(/url\([^)]*\)/gi, ' ').replace(/--[\w-]+/g, ' ');
  return /#[0-9a-f]{3,8}(?![\w-])|(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i.test(v) || [...v.matchAll(/(?<![\w-])([a-z]+)(?![\w(-])/gi)].some((m) => NAMED.has(m[1].toLowerCase()));
};
/** A value with each var() taken out: a private name is the block's and leaves nothing, any other (a channel) leaves its fallback. */
const beyondTokens = (value) => {
  const [v] = varCalls(value);
  if (!v) return value;
  const at = value.indexOf(v.text), left = v.name.startsWith('--_') ? '' : v.fallback ?? '';
  return beyondTokens(`${value.slice(0, at)} ${left} ${value.slice(at + v.text.length)}`);
};
/** Whether a shorthand writes a look of its own: a border's colour, or anything of `font` but a var() and a CSS-wide keyword. */
const literalInShorthand = (name, value) => {
  if (/^border(-(top|right|bottom|left|(block|inline)(-(start|end))?))?$/.test(name)) return colourLiteral(beyondTokens(value));
  return name === 'font' && beyondTokens(value).replace(/!important|(?<![\w-])(inherit|initial|unset|revert|normal)(?![\w-])|\//gi, ' ').trim() !== '';
};
/** An em length in a value: any sign, case or exponent (`-1em`, `1EM`, `5e-1em`, `.5em`), not a name that holds the letters (`--gap-1em`) and not rem. */
const emIn = (value) => /(?<![\w.-])[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?em(?![\w-])/i.test(value);
/** The channels a styling rule may declare, by stylesheet: join.css sets the two radii its members read, the slider's own rule its three. */
const CHANNEL_HOMES = 'only the token block declares one; a styling rule may declare a channel only where it is set: --radius-start and --radius-end in join.css, --tw, --th and --at on ui-slider itself, --row-radius on the tag of a list (menu, listbox, select, combobox), and before the script, under :not(:defined) alone, --rows in textarea.css and --pn in splitter.css';
/** The channel a component's script writes, which its stylesheet reads from an attribute while the script is late: only where every selector of the rule holds :not(:defined …) on the tag. */
const CHANNEL_BEFORE = { textarea: '--rows', splitter: '--pn' };
const channelBefore = (c, selector, name) => CHANNEL_BEFORE[c.id] === name && selector.split(/,(?![^(]*\))/).every((s) => s.trim().startsWith(c.tag) && /^[^\s>+~]*:not\(:defined[,)][^\s>+~]*$/.test(s.trim()));
/**
 * `foreign` is `{ tag, names }` for each component a layer's stylesheet may set the public names of (L-374: a pattern, block or shell sets a listed public name of a component on a rule whose subject is that component's tag, and reaches into no part).
 * The problems of one component whose own stylesheet holds the marker. `own` and `base` are `{ file, raw }` (raw: comments kept); `all` is every component stylesheet in the same shape; `ids` every component id.
 * Rule letters are the plan's (docs/loops/token-blocks/plan.md, S2): first (a), one per line (b), public names (c), private names (d), what rules read (e) and declare (f), defaults (g), look literals (h), base files (i), manifest (j).
 */
function blockProblems({ c, ids, own, base, all, tokenNames = allTokens, foreign = [] }) {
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
    for (const v of calls.slice(1)) nested.push({ ...v, line: name, outer });
  }
  for (const v of nested) {
    if (isTok(v.name)) { const bad = fallbackProblem(v); if (bad) problems.push(`${file}: ${v.line}: ${bad}`); }
    else if (isMine(v.name)) { if (!privNames.has(v.name)) problems.push(`${file}: ${v.line} reads ${v.name}, which the block does not declare`); }
    else if ((c.properties ?? []).some((p) => p.name === v.name)) {
      // D149: the block's own listed public name is a fallback only where a state's property falls back to its base (var(--input-hover-bg, var(--input-bg, …)), a page's own value winning under a state); each rule of the line still applies.
      const own = `--${c.id}-`, rest = v.outer.name.slice(own.length), base = v.name.slice(own.length), state = rest.endsWith(`-${base}`) ? rest.slice(0, -(base.length + 1)) : '';
      if (v.name === v.outer.name) problems.push(`${file}: ${v.line}: ${v.text} is its own fallback`);
      else if (!STATES.includes(state)) problems.push(`${file}: ${v.line}: ${v.text} names ${v.name}, a public name of ${c.id} that is no base of ${v.outer.name}: a public name is a fallback only where a state's property (\`--${c.id}-<state>-<facet>\`) falls back to its base (\`--${c.id}-<facet>\`), D149`);
      else if (v.fallback === null) problems.push(`${file}: ${v.line}: ${v.text} has no fallback of its own`);
      else if (squash(v.text) !== v.outer.fallback) problems.push(`${file}: ${v.line}: ${v.text} is not the whole fallback of ${v.outer.name}: a base read may not nest in calc() or sit beside another value`);
    }
    else if (v.name.startsWith(`--${c.id}-`) && !longer.some((p) => v.name.startsWith(p.replace('--_', '--')))) problems.push(`${file}: ${v.line}: ${v.text} names a public name of ${c.id} its manifest does not list: a fallback may name only this component's own listed public names`);
    else if (ids.some((o) => o !== c.id && v.name.startsWith(`--${o}-`))) problems.push(`${file}: ${v.line}: ${v.text} names another component's public name: a fallback may name only this component's own listed public names`);
    else if (!channels.has(v.name)) problems.push(`${file}: ${v.line}: ${v.text} names no token, no private name of the block, no own listed public name and no channel`);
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
      if (!SURFACE_SELECTORS.has(squash(r.selector))) problems.push(`${at} declares ${name}: a fill is declared only on a surface's own rule, one of SURFACES in scripts/check/tokens.mjs`);
      continue;
    }
    if (name === SURFACE_LINE && !r.property) {
      // Its host sets a surface's line, on what sits on it (D245); the surface line check holds the hosts and the value.
      if (!LINE_SELECTORS.has(squash(r.selector))) problems.push(`${at} declares ${name}: only a surface sets it, on its children, one of LINE_HOSTS in scripts/check/tokens.mjs`);
      continue;
    }
    if (name.startsWith('--')) {
      const channel = (join && ['--radius-start', '--radius-end'].includes(name)) || (c.id === 'slider' && r.selector === c.tag && ['--tw', '--th', '--at'].includes(name)) || (['menu', 'listbox', 'select', 'combobox'].includes(c.id) && r.selector === c.tag && name === '--row-radius') || channelBefore(c, r.selector, name);
      if (foreign.some((f) => f.names.has(name) && onTag(r.selector, f.tag))) { /* a component's own public name, on that component: its manifest lists it */ }
      else if (publics.has(name)) problems.push(`${at} declares the public name ${name}: the kit never declares one, only the block reads it`);
      else if (name.startsWith(priv)) problems.push(`${at} declares ${name} outside the block`);
      else if (!channel || r.property) problems.push(`${at} declares a custom property: ${CHANNEL_HOMES}`);
      if (r.property) continue;
    }
    for (const v of varCalls(value)) if (!ok(v.name)) problems.push(`${at} reads ${isTok(v.name) ? 'the token ' : publics.has(v.name) ? 'the public name ' : ''}${v.name}${v.name.startsWith('--_') ? ', which the block does not declare' : ''}: a rule reads only the block's private names and the channels`);
    if (lookProps.has(name.toLowerCase()) && !/^(inherit|currentcolor|none|0)$/i.test(value) && !varCalls(value).some((v) => ok(v.name))) problems.push(`${at} is a look literal: give it a token in the block`);
    if (literalInShorthand(name.toLowerCase(), value)) problems.push(`${at} is a look literal in a shorthand: give it a token in the block`);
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
      if (publics.has(name)) { if (!(/^kit\/(patterns|blocks|shells)\//.test(f.file) && onTag(r.selector, c.tag))) problems.push(`${f.file} declares the public name ${name} of ${c.tag}: ${/^kit\/(patterns|blocks|shells)\//.test(f.file) ? `a pattern, block or shell sets it only on a rule whose subject is ${c.tag} itself` : 'the kit never declares one'}`); }
      else if (isMine(name)) problems.push(`${f.file} declares ${name}, a private name of ${c.tag}: only its block does`);
    }
  }
  const names = pub.map((p) => p.name), listed = (c.properties ?? []).map((p) => p.name);
  if (!same(names, listed)) problems.push(`properties: ${diff(names, listed)} (first: the block; second: the manifest)`);
  else if (names.join() !== listed.join()) problems.push(`properties are in a different order from the block: ${names.join(', ')} (the block's order is the manifest's)`);
  for (const p of c.properties ?? []) { const line = pub.find((q) => q.name === p.name); if (line && line.fallback !== squash(p.default)) problems.push(`${p.name} falls back to ${line.fallback} in the block, the manifest default is ${p.default} (npm run fix:manifests rewrites the manifest to the block)`); }
  return [...new Set(problems)];
}

const { line1, esb, diskFs, memoryFs, specifiersOf, stringsOf, minifiedOf, tagsWritten, entryFiles, entryLayoutProblems, budgetLines, negativeMarginProblems, layerLines, linkProblems, linkPages } = await layerHelpers({ allTokens, stripComments, squash, cssRules, varCalls, isTokenRead, blockProblems }); // scripts/check/helpers.mjs (L-323)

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
// and declares --color-fill, --color-fill-up and --color-fill-down on its own rule as its rung and the rungs one up and one down. Each layer manifest's level is a container level. Fixtures edit the real stylesheets.
{
  const schema = await import(at('tokens/manifest.ts'));
  const levels = groups.find((x) => x.id === 'levels');
  const texts = new Map();
  for (const { file } of [...SURFACES, ...LINE_HOSTS]) if (!texts.has(file)) texts.set(file, await read(file).catch(() => null));
  /** The role a private name's block line falls back to: `--_x: var(--x, var(--color-y, …))` gives --color-y, read through a relief role (L-062), whose fallback is the surface's own. */
  const roleOf = (text, priv) => new RegExp(`${priv}\\s*:\\s*var\\(\\s*--[\\w-]+\\s*,\\s*(?:var\\(\\s*--materials-relief-[\\w-]+\\s*,\\s*)?var\\(\\s*(--[\\w-]+)`).exec(text)?.[1] ?? null;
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
        if (edge !== (sf.line ?? tie.edge)) out.push(`${sf.selector}: ${sf.edge} defaults to ${edge ?? 'no role'}; ${sf.line ? `its own edge is ${sf.line}` : `the ${sf.level} level's edge is ${tie.edge}`}`);
      }
      for (const [n, want] of [['--color-fill', fills.fill], ['--color-fill-up', fills.up], ['--color-fill-down', fills.down]]) if (decls.get(n) !== `var(${want})`) out.push(`${sf.selector}: ${n} is ${decls.get(n) ?? 'unset'}, the ${sf.level} level's is var(${want})`);
    }
    for (const h of LINE_HOSTS) {
      const got = cssRules(stripComments(textOf(h.file) ?? '')).filter((r) => r.selector && squash(r.selector) === `${h.selector} > *`).flatMap((r) => r.decls).filter(([k]) => k === SURFACE_LINE).map(([, v]) => v);
      if (got.join() !== 'var(--color-line)') out.push(`${h.selector}: what sits on it has ${got.length ? `the line ${got.join(', ')}` : 'no line'}: \`${h.selector} > * { ${SURFACE_LINE}: var(--color-line); }\` draws a surface on it, whose fill can be its own (D245)`);
    }
    return out;
  };
  const real = tieProblems((f) => texts.get(f));
  check(!real.length, `kit: each of the ${SURFACES.length} surfaces (${[...new Set(SURFACES.map((x) => x.level))].join(', ')} levels) paints its level's rung, draws its level's edge, sets its fills on itself and the line of a surface on its children, as tokens/levels containers says (D80)`, real.slice(0, 6).join('; '));
  const swap = (file, from, to) => (f) => (f === file ? (texts.get(f) ?? '').replace(from, to) : texts.get(f));
  const cases = [
    ['a card on the page\'s rung', swap('kit/components/card/card.css', '--_card-bg: var(--card-bg, var(--materials-relief-lifted-ground, var(--color-over-1, white)))', '--_card-bg: var(--card-bg, var(--materials-relief-lifted-ground, var(--color-mid, whitesmoke)))'), 'ui-card: --_card-bg defaults to --color-mid; the surface level paints --color-over-1'],
    ['a popover on the page\'s rung (as before L-065)', swap('kit/components/popover/popover.css', 'var(--color-over-2, white)', 'var(--color-mid, whitesmoke)'), 'ui-popover: --_popover-bg defaults to --color-mid; the dialog level paints --color-over-2'],
    ['a dialog bordered by a line', swap('kit/patterns/dialog/dialog.css', 'var(--pattern-dialog-border-color, var(--materials-relief-floating-edge, var(--color-edge, lightgray)))', 'var(--pattern-dialog-border-color, var(--materials-relief-floating-edge, var(--color-line, gainsboro)))'), 'dialog.dialog: --_pattern-dialog-border-color defaults to --color-line; the dialog level\'s edge is --color-edge'],
    ['a menu without its fills', swap('kit/components/menu/menu.css', /--color-fill-up:[^;]+;/, ''), 'ui-menu: --color-fill-up is unset'],
    ['a card whose fill-down is the page\'s', swap('kit/components/card/card.css', '--color-fill-down: var(--color-mid);', '--color-fill-down: var(--color-under-1);'), 'ui-card: --color-fill-down is var(--color-under-1), the surface level\'s is var(--color-mid)'],
    ['the sidebar painting a literal', swap('kit/shells/app/components/sidebar/sidebar.css', 'background: var(--_shell-app-sidebar-rim,) var(--_shell-app-sidebar-bg)', 'background: white'), 'shell-app-sidebar: its ground is white'],
    ['a card with a line of its own on the page (as before D245)', swap('kit/components/card/card.css', 'var(--color-surface-line, gainsboro)', 'var(--color-line, gainsboro)'), 'ui-card: --_card-border-color defaults to --color-line; the surface level\'s edge is --color-surface-line'],
    ['an empty that loses its dashed line', swap('kit/patterns/empty/empty.css', 'var(--color-line, gainsboro)', 'var(--color-surface-line, gainsboro)'), 'div.empty: --_pattern-empty-border-color defaults to --color-surface-line; its own edge is --color-line'],
    ['a popover that draws no line round a card on it', swap('kit/components/popover/popover.css', /ui-popover > \* \{[^}]*\}/, ''), 'ui-popover: what sits on it has no line'],
    ['a person\'s turn that sets a clear line', swap('kit/patterns/turn/turn.css', '--color-surface-line: var(--color-line)', '--color-surface-line: transparent'), 'what sits on it has the line transparent'],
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
// `--materials-relief-<relief>-ground` and `-edge` before its own value, and it has a shadow (and, lifted or floating, a backdrop filter) of its own whose default is the relief's, drawn on the rule that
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
  /** The var() a private name's block line reads first behind its public name: `--_x: var(--x, var(--materials-relief-y, …))` gives --materials-relief-y. */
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
        // A lifted part that is no surface takes the rung above its host first (L-110): its up ground over --color-fill-up, then the relief's ground.
        if (aspect === 'ground' && got === priv.replace(/-bg$/, '-up-bg')) {
          const up = lineOf(text, got) ?? '';
          if (SURFACES.some((x) => x.bg === priv) || sf.relief !== 'lifted' || !/color-mix\(in oklab, var\(--color-fill-up, .*\) var\(--materials-relief-lifted-face\), transparent\), color-mix\(in oklab, var\(--color-fill-up, .*\) var\(--materials-relief-lifted-face-dark\), transparent\)/.test(up)) out.push(`${sf.file}: ${got} is not a lifted part's share of its host's --color-fill-up, in light and in dark`);
          got = new RegExp(`${priv}\\s*:\\s*var\\(\\s*--[\\w-]+\\s*,\\s*var\\(\\s*${got}\\s*,\\s*var\\(\\s*(--[\\w-]+)`).exec(text)?.[1] ?? null;
        }
        if (got !== `--materials-relief-${sf.relief}-${aspect}`) out.push(`${sf.file}: ${priv} reads ${got ?? 'nothing'} behind its public name, not --materials-relief-${sf.relief}-${aspect}, then its own value`);
      }
      const own = [['shadow', 'box-shadow'], ...(['lifted', 'floating'].includes(sf.relief) ? [['filter', 'backdrop-filter']] : [])];
      const rule = cssRules(text).find((r) => r.decls.some(([k, v]) => /^background(-color)?$/.test(k) && v.includes(`var(${sf.bg})`)));
      if (!rule) { out.push(`${sf.file}: no rule paints its ground from ${sf.bg}`); continue; }
      for (const [aspect, prop] of own) {
        const priv = sf.bg.replace(/-bg$/, `-${aspect}`), pub = priv.replace(/^--_/, '--');
        const want = `var(${pub}, var(--materials-relief-${sf.relief}-${aspect}, none))`;
        if (lineOf(text, priv) !== want) out.push(`${sf.file}: ${priv} is ${lineOf(text, priv) ?? 'not declared'}, not ${want}`);
        if (!rule.decls.some(([k, v]) => k === prop && v === `var(${priv})`)) out.push(`${sf.file}: \`${rule.selector}\` paints the ground and draws no ${prop}: var(${priv})`);
      }
    }
    // The rim (L-118, D90): a lifted or floating surface with a border has one, its relief's stops in the border's area over the ground, and no rule of the surface's own state or variant drops it with a shorthand.
    for (const sf of RELIEF_SURFACES) {
      const raw = textOf(sf.file);
      if (raw == null || !sf.edge || !['lifted', 'floating'].includes(sf.relief)) continue;
      const text = stripComments(raw), rim = sf.bg.replace(/-bg$/, '-rim'), line = lineOf(text, rim) ?? 'not declared', R = `--materials-relief-${sf.relief}`;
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
          const m = /^var\(\s*--[\w-]+-rim\s*,\s*linear-gradient\(\s*to bottom right\s*,\s*var\(--materials-relief-([a-z]+)-((?:solid-)?)lit\) calc\(50% - var\(--materials-relief-([a-z]+)-blend\) \* ([\s\S]+?)\), var\(--materials-relief-([a-z]+)-((?:solid-)?)shade\) calc\(50% \+ var\(--materials-relief-([a-z]+)-blend\) \* ([\s\S]+?)\)\) border-box border-area no-repeat,\)$/.exec(squash(v));
          if (!m || new Set([m[1], m[3], m[5], m[7]]).size !== 1 || m[2] !== m[6] || m[4] !== m[8]) out.push(`${f}: ${k} does not blend its light and its shade by its relief's blend: it is ${squash(v).slice(0, 160)}; where border-area is missing that role is unset and takes the layer away, else the ground goes with it`);
          else rims.add(`${f} ${k}`);
        } else if (/border-area/i.test(v)) out.push(`${f}: \`${r.selector}\` paints in border-area by ${k}: a rim is a private name --_…-rim that reads its relief's roles`);
      }
    }
    for (const [f] of texts) { const t = textOf(f); if (t != null && /data-material/i.test(f.endsWith('.css') ? stripComments(t) : t)) out.push(`${f} names a material (data-material): a component reads its relief's roles, and the page picks the material`); }
    return out;
  };
  // A popup left out of both lists declared nothing any line above could miss: each file that places a popup has a surface row and a floating row, but for the two that place another's.
  const IMPORTS_POPUP = /(?:from|import)\s*\(?\s*["'`][^"'`]*\/popup\.js["'`]/;
  const PLACES_ANOTHERS = { 'kit/components/menu-item/menu-item.js': 'its submenu is a ui-menu', 'kit/blocks/index/block-index.js': 'its preview is a div.preview' };
  const popupsUnlisted = (surfaces, reliefs) => [...texts].filter(([f, t]) => f.endsWith('.js') && !f.startsWith('kit/core/') && IMPORTS_POPUP.test(t) && !(f in PLACES_ANOTHERS)).flatMap(([f]) => {
    const dir = f.slice(0, f.lastIndexOf('/') + 1), has = (rows) => rows.some((x) => x.file.startsWith(dir));
    return [...(has(surfaces) ? [] : [`${f} places a popup and has no row in SURFACES`]), ...(has(reliefs.filter((x) => x.relief === 'floating')) ? [] : [`${f} places a popup and has no floating row in RELIEF_SURFACES`])];
  });
  {
    const POP = 'kit/components/popover/', drop = (rows) => rows.filter((x) => !x.file.startsWith(POP)), got = popupsUnlisted(SURFACES, RELIEF_SURFACES);
    const placed = [...texts].filter(([f, t]) => f.endsWith('.js') && !f.startsWith('kit/core/') && IMPORTS_POPUP.test(t)).map(([f]) => f), gone = Object.keys(PLACES_ANOTHERS).filter((f) => !placed.includes(f));
    const more = (surfaces, reliefs) => popupsUnlisted(surfaces, reliefs).filter((x) => !got.includes(x)).join(); // what a fixture adds to the real faults
    const forms = ["import { popup } from '../../core/popup.js'", 'import { popup } from "../../core/popup.js"', "await import('../../core/popup.js')"].every((t) => IMPORTS_POPUP.test(t)) && !IMPORTS_POPUP.test('// see core/popup.js');
    const bites = forms && more(drop(SURFACES), RELIEF_SURFACES) === `${POP}popover.js places a popup and has no row in SURFACES` && more(SURFACES, drop(RELIEF_SURFACES)) === `${POP}popover.js places a popup and has no floating row in RELIEF_SURFACES`;
    check(placed.length > 5 && !got.length && !gone.length && bites, `kit: each of the ${placed.length} files that place a popup has a surface row and a floating relief row, but for ${Object.keys(PLACES_ANOTHERS).length} that place another's (fixtures: a popover missing from either)`, [...got, ...gone.map((f) => `${f} places no popup: drop it from PLACES_ANOTHERS`), ...(bites ? [] : ['a fixture was not caught'])].join('; '));
  }
  const real = reliefProblems((f) => (texts.has(f) ? texts.get(f) : null)), rimCount = rims.size;
  const swap = (file, from, to) => (f) => (f === file ? (texts.get(f) ?? '').replace(from, to) : (texts.has(f) ? texts.get(f) : null));
  const cases = [
    ['a button that reads the floating ground', swap('kit/components/button/button.css', 'var(--materials-relief-lifted-ground', 'var(--materials-relief-floating-ground'), '--_button-bg reads --materials-relief-floating-ground'],
    ['a card that falls straight to its rung', swap('kit/components/card/card.css', 'var(--materials-relief-lifted-ground, var(--color-over-1, white))', 'var(--color-over-1, white)'), '--_card-bg reads --color-over-1'],
    ['a popover that draws no shadow', swap('kit/components/popover/popover.css', ' box-shadow: var(--_popover-shadow);', ''), 'draws no box-shadow: var(--_popover-shadow)'],
    ['a dialog whose filter is not the relief\'s', swap('kit/patterns/dialog/dialog.css', 'var(--materials-relief-floating-filter, none)', 'none'), '--_pattern-dialog-filter is var(--pattern-dialog-filter, none)'],
    ['a text box whose edge reads no relief', swap('kit/components/input/input.css', 'var(--materials-relief-flush-edge, ', 'var(--materials-relief-flush-x, '), '--_input-border-color reads --materials-relief-flush-x'],
    ['a button that stands on its own rung', swap('kit/components/button/button.css', /var\(--color-fill-up, var\(--color-over-1, white\)\)/g, 'var(--color-over-1, white)'), '--_button-up-bg is not a lifted part'],
    ['a card with no rim', swap('kit/components/card/card.css', 'background: var(--_card-rim,) var(--_card-bg)', 'background: var(--_card-bg)'), 'paints its ground with no rim'],
    ['a hover that drops the rim', swap('kit/components/button/button.css', ':hover { background-color: var(--_button-hover-bg)', ':hover { background: var(--_button-hover-bg)'), 'drops the rim'],
    ['a popover lit by another relief', swap('kit/components/popover/popover.css', 'var(--materials-relief-floating-lit)', 'var(--materials-relief-lifted-lit)'), '--_popover-rim is'],
    ['a rim over the whole ground', swap('kit/patterns/dialog/dialog.css', 'border-box border-area no-repeat', 'border-box no-repeat'), '--_pattern-dialog-rim is'],
    ['a rim with hard stops, no blend', swap('kit/patterns/drawer/drawer.css', /(--materials-relief-floating-(?:lit|shade)\)) calc\(50% [-+] var\(--materials-relief-floating-blend\) \* 0px\)/g, '$1 50%'), 'drawer.css: --_pattern-drawer-rim does not blend'],
    ['a rim whose shade alone has no blend', swap('kit/shells/app/components/sidebar/sidebar.css', /(--materials-relief-lifted-shade\)) calc\(50% \+ var\(--materials-relief-lifted-blend\) \* 0px\)/, '$1 50%'), 'sidebar.css: --_shell-app-sidebar-rim does not blend'],
    ['a variant\'s rim that blends by another relief', swap('kit/components/button/button.css', /(--_button-sm-primary-rim: [^;]*?)--materials-relief-lifted-blend/, '$1--relief-floating-blend'), 'button.css: --_button-sm-primary-rim does not blend'],
    ['a blend only in a comment', swap('kit/components/card/card.css', /(--_card-dialog-rim: [^;]*?)calc\(50% - (var\(--materials-relief-floating-blend\) \* calc\(var\(--_card-dialog-radius\) \+ var\(--control-height, 2\.375em\) \/ 2 \* \(1 - sign\(var\(--_card-dialog-radius\)\)\)\))\)/, '$1 50% /* $2 */'), 'card.css: --_card-dialog-rim does not blend'],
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
      const rs = it.css.flatMap((t) => cssRules(stripComments(t)));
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
  const MEDIUM = 'aquamarine cadetblue cornflowerblue darkcyan darkgoldenrod darkkhaki darkolivegreen darksalmon darkseagreen darkslateblue darkturquoise goldenrod indianred khaki lightcoral lightpink lightsalmon lightseagreen lightskyblue mediumaquamarine mediumseagreen mediumturquoise midnightblue olive olivedrab palegoldenrod paleturquoise palevioletred peru pink plum saddlebrown salmon sandybrown seagreen sienna skyblue steelblue teal turquoise'.split(' ');
  const NEUTRAL = 'black darkgray dimgray gainsboro gray lightgray seashell silver snow white whitesmoke'.split(' ');
  const allowed = new Set([...MEDIUM, ...NEUTRAL].flatMap((n) => (n.includes('gray') ? [n, n.replace('gray', 'grey')] : [n])));
  const named = (value) => {
    const v = value.replace(/"[^"]*"|'[^']*'/g, ' ').replace(/url\([^)]*\)/gi, ' ').replace(/--[\w-]+/g, ' ');
    return [...v.matchAll(/(?<![\w-])([a-z]+)(?![\w(-])/gi)].map((m) => m[1].toLowerCase()).filter((w) => NAMED.has(w));
  };
  const offList = (list) => {
    const found = []; let seen = 0;
    for (const it of list) for (const t of it.css) for (const r of cssRules(stripComments(t))) for (const [p, v] of r.decls) {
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
  const where = 'a named fallback colour is one of the 40 of the user\'s "Medium chroma" page or the 11 of "Neutral" (Named CSS Color Tonal Palettes, Medium.dc.html and Neutral.dc.html, copied into scripts/check/tokens.mjs; D23, D69)';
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
    ['a focus ring note naming deepskyblue', notes({ ...color, constants: [...color.constants, { name: '--y', default: '2px solid var(--color-accent-8)', note: 'fallback: 2px solid deepskyblue' }] }), 'deepskyblue'],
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
  {
    // L-321: a fallback inside a block line may name this component's own listed public name (var(--box-hover-bg, var(--box-bg, …)), a page's own value winning under a state); each other public name is refused by its own rule.
    const line = (fb) => `/* a fixture */\n@layer kit {\n  /* tokens */\n  ui-box {\n    --_box-bg: var(--box-bg, white);\n    --_box-hover-bg: var(--box-hover-bg, ${fb});\n    --_box-gap: var(--box-gap, 1px);\n  }\n  ui-box { background: var(--_box-bg); }\n  ui-box:hover { background: var(--_box-hover-bg); }\n}\n`;
    const props = (hover) => [['--box-bg', 'white'], ['--box-hover-bg', hover], ['--box-gap', '1px']].map(([name, d]) => ({ name, default: d }));
    const run = (fb, extra = {}) => blockProblems({ c: { id: 'box', tag: 'ui-box', properties: props(fb) }, ids: ['box', 'box-lid'], own: [{ file: 'box/box.css', raw: extra.raw ?? line(fb) }], base: [], all: [] });
    const own = 'var(--box-bg, var(--color-over-1, white))';
    const cases = [
      ['its own listed public name in a fallback is accepted', run(own).length === 0 ? null : run(own).join(' | '), null],
      ["another component's public name in a fallback", run('var(--box-lid-gap, white)'), "names another component's public name"],
      ['a public name of its own the manifest does not list', run('var(--box-nope, white)'), 'a public name of box its manifest does not list'],
      ['a public name outside the fallback, beside the var()', blockProblems({ c: { id: 'box', tag: 'ui-box', properties: props('white') }, ids: ['box'], own: [{ file: 'box/box.css', raw: line('white').replace('var(--box-hover-bg, white);', 'var(--box-hover-bg, white) var(--box-bg);') }], base: [], all: [] }), '--_box-hover-bg must be exactly var(--box-hover-bg'],
      ['a base with no fallback of its own', run('var(--box-bg)'), 'has no fallback of its own'],
      ['a base inside calc()', run('calc(var(--box-bg, white))'), 'is not the whole fallback'],
      ['a base beside another value in the fallback', run('var(--box-bg, white) 1px'), 'is not the whole fallback'],
      ['a name as its own fallback', run('var(--box-hover-bg, white)'), 'is its own fallback'],
      ['a base falling back to a state (D149: the other way round)', blockProblems({ c: { id: 'box', tag: 'ui-box', properties: props('white') }, ids: ['box'], own: [{ file: 'box/box.css', raw: line('white').replace('var(--box-bg, white);', 'var(--box-bg, var(--box-hover-bg, white));') }], base: [], all: [] }), 'no base of --box-bg'],
      ['an unrelated own name in a state\'s fallback', blockProblems({ c: { id: 'box', tag: 'ui-box', properties: props('white') }, ids: ['box'], own: [{ file: 'box/box.css', raw: line('white').replace('var(--box-hover-bg, white);', 'var(--box-hover-bg, var(--box-gap, 1px));') }], base: [], all: [] }), 'no base of --box-hover-bg'],
      ['an unlisted own name under a prefixed id reads as its own, not another component\'s', blockProblems({ c: { id: 'box-lid', tag: 'ui-box-lid', properties: [{ name: '--box-lid-bg', default: 'white' }] }, ids: ['box', 'box-lid'], own: [{ file: 'box-lid/box-lid.css', raw: '/* a fixture */\n@layer kit {\n  /* tokens */\n  ui-box-lid {\n    --_box-lid-bg: var(--box-lid-bg, var(--box-lid-nope, white));\n  }\n  ui-box-lid { background: var(--_box-lid-bg); }\n}\n' }], base: [], all: [] }), 'a public name of box-lid its manifest does not list'],
      ['an unlisted name that is no public name still reads as before', run('var(--nowhere, white)'), 'names no token, no private name of the block, no own listed public name and no channel'],
    ];
    const bad = cases.filter(([, got, want]) => (want === null ? got !== null : !(Array.isArray(got) ? got : []).some((p) => p.includes(want)))).map(([what, got, want]) => `${what}: ${want === null ? got : `wanted "${want}", got ${Array.isArray(got) ? got.join(' | ') || 'no problem' : got}`}`);
    check(!bad.length, `kit stylesheets: a token block's fallback may name the component's own listed public name and no other (${cases.length} fixtures, each refusal with its own message)`, bad.join(' ; '));
  }
  Object.assign(S, { selectorList, allTokens, blockProblems, emIn, esb, isTokenRead, line1, stripComments, varCalls, diskFs, groups, linkPages, linkProblems, negativeMarginProblems, budgetLines, layerLines, memoryFs, cssRules, stringsOf, minifiedOf, specifiersOf, tagsWritten, entryFiles, entryLayoutProblems, colorGroup });
}
