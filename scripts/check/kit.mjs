// check.mjs's section "kit": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir, mkdtemp, realpath } from 'node:fs/promises';
import { rmSync, readFileSync, mkdirSync, existsSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { at, read, root } from '../fs.mjs';
import { components, manifestFolders, cssFiles, patterns, blocks, shells, privateComponents, elementsFrom, patternItemsFrom, registryLacksDefault, index } from '../build/registries.mjs';
import { esbuild } from '../build/bundles.mjs';
import { OWED, OWED_FLAG, owedLine, skipLine, skipsIn, astroLine, siteFormLine, engineGapsOk, CHROMIUM_ONLY, WEBKIT_ABSENT, countsOf, withCounts, endText, ranProblems, passCounts, fewerThan, endsPassed, exitDrained } from '../gate.mjs'; // what this check's output means to stack.mjs
import { stripJs } from '../strip.mjs';
import { fails, section, check, same, diff, checkSources } from './shared.mjs';
import { worktreeProblems } from '../stack-worktree-fixtures.mjs';
import { suiteStop, suiteFixtures, machineScale } from './suite-bound.mjs'; // when the kit suite part has hung (L-397, D196)

export default async function run(S) {
  const { allTokens, blockProblems, cssRules, selectorList, emIn, esb, isTokenRead, line1, specifiersOf, stripComments, varCalls } = S;
  let emptyDir = null; // the kit section's own, made when it first needs one (tokens' is the tokens section's: each removes its own at exit)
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
  const isFill = (n) => /^--color-fill(-up|-down)?$/.test(n); // a fill and the ring are tokens of the manifest's tokens list, as before D185 (they were not named --color-*)
  const geometry = used.filter((n) => allTokens.has(n) && (!n.startsWith('--color-') || isFill(n)) && !n.startsWith('--type-font-') && n !== '--color-focus-ring');
  const colors = used.filter((n) => n.startsWith('--color-') && !isFill(n) && n !== '--color-focus-ring');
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
  if (Array.isArray(c.properties) && c.properties.length && !marked) problems.push(`${c.css} has no \`/* tokens */\` block: a component that lists properties opens its stylesheet with one (kit/CONTEXT.md, Properties)`);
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
    --_box-gap: var(--box-gap, var(--control-gutter, 0.4375em));
    --_box-pad: var(--box-pad, calc(var(--control-margin, 0.4375em) + var(--_box-gap)));
    --_box-radius: var(--box-radius, var(--radius-control, 0.625em));
    --_box-bg: var(--box-bg, var(--color-over-1, white));
    --_box-ring: var(--box-ring, var(--color-focus-ring, 2px solid steelblue));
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
  const props = [['--box-gap', 'var(--control-gutter, 0.4375em)'], ['--box-pad', 'calc(var(--control-margin, 0.4375em) + var(--_box-gap))'], ['--box-radius', 'var(--radius-control, 0.625em)'], ['--box-bg', 'var(--color-over-1, white)'], ['--box-ring', 'var(--color-focus-ring, 2px solid steelblue)'],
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
    ...['var(--control-margin, 0.4375em)', 'VAR(--control-margin, 0.4375em)', 'var( --control-margin, 0.4375em)', 'var(\n--control-margin, 0.4375em)'].map((v) => [`a styling rule reads a token as ${JSON.stringify(v)}`, { edit: reads(v) }, 'reads the token --control-margin']),
    ['a styling rule reads a public name', { edit: reads('var(--box-gap)') }, 'reads the public name --box-gap'],
    ['a styling rule reads an undeclared private name', { edit: reads('var(--_box-nope)') }, '--_box-nope, which the block does not declare'],
    ['a block default reads an undeclared private name', { edit: swap('+ var(--_box-gap))', '+ var(--_box-nope))') }, 'reads --_box-nope, which the block does not declare'],
    ['a public name declared in a styling rule', { edit: swap('ui-box[hidden]', 'ui-box:hover { --box-gap: 1px; }\n  ui-box[hidden]') }, 'declares the public name --box-gap'],
    ['a private name declared outside the block', { edit: swap('ui-box[hidden]', 'ui-box:hover { --_box-gap: 1px; }\n  ui-box[hidden]') }, 'declares --_box-gap outside the block'],
    ['another stylesheet declares its private name', { all: [sibling, { file: 'x/x.css', raw: '@layer kit { ui-x { --_box-extra: 1px; } }' }] }, 'a private name of ui-box'],
    ['another stylesheet declares its public name', { all: [sibling, { file: 'x/x.css', raw: '@layer kit { ui-x { --box-gap: 1px; } }' }] }, 'declares the public name --box-gap of ui-box'],
    ['a fill declared off a surface (L-065)', { edit: swap('ui-box[hidden]', 'ui-box:hover { --color-fill: var(--color-over-2); }\n  ui-box[hidden]') }, 'declares --color-fill: a fill is declared only on a surface\'s own rule'],
    ['a surface\'s line set off a surface (D245)', { edit: swap('ui-box[hidden]', 'ui-box > * { --color-surface-line: transparent; }\n  ui-box[hidden]') }, 'declares --color-surface-line: only a surface sets it'],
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
    ['a nested rule reads a token', { edit: swap('ui-box[hidden] {', 'ui-box:hover { & > span { color: var(--control-margin, 0.4375em); } }\n  ui-box[hidden] {') }, '`ui-box:hover > span { color: var(--control-margin, 0.4375em) }` reads the token --control-margin'],
    ['a nested rule without & holds a look literal', { edit: swap('ui-box[hidden] {', 'ui-box { span { opacity: 0.3; } }\n  ui-box[hidden] {') }, '`ui-box span { opacity: 0.3 }` is a look literal'],
    ['a nested @media in a styling rule reads a token', { edit: swap('ui-box[hidden] {', 'ui-box:hover { @media (min-width: 1px) { gap: var(--control-margin, 0.4375em); } }\n  ui-box[hidden] {') }, '`ui-box:hover { gap: var(--control-margin, 0.4375em) }` reads the token --control-margin'],
    ['@property registers a private name outside the block', { edit: swap('ui-box[hidden] {', "@property --_box-gap { syntax: '<length>'; inherits: true; initial-value: 0px; }\n  ui-box[hidden] {") }, 'declares --_box-gap outside the block'],
    ['@property registers a public name', { edit: swap('ui-box[hidden] {', "@property --box-gap { syntax: '<length>'; inherits: true; initial-value: 0px; }\n  ui-box[hidden] {") }, 'declares the public name --box-gap'],
    ['@property registers a channel', { edit: swap('ui-box[hidden] {', "@property --tw { syntax: '<length>'; inherits: true; initial-value: 0px; }\n  ui-box[hidden] {") }, 'declares a custom property: only the token block declares one; a styling rule may declare a channel only where it is set: --radius-start and --radius-end in join.css'],
    ['another stylesheet registers its public name by @property', { all: [sibling, { file: 'x/x.css', raw: "@layer kit { @property --box-gap { syntax: '*'; inherits: true; } }" }] }, 'declares the public name --box-gap of ui-box'],
  ];
  const inRule = (decl) => ({ edit: swap('ui-box[hidden] {', `ui-box:hover { ${decl}; }\n  ui-box[hidden] {`) });
  mutations.push(
    // a shorthand holds a look literal as much as its longhand does
    ...['border: 1px solid red', 'border-top: 1px solid #f00', 'BORDER: 1px solid RED', 'border-inline-start: 2px solid rgb(0 0 0)', 'border: var(--_box-pad) solid tomato', 'border: 1px solid var(--pn, red)', 'border: 1px solid light-dark(black, white)', 'font: 700 1px serif', 'font: var(--_box-weight) 1px serif', 'font: italic var(--_box-pad) var(--_box-bg)']
      .map((d) => [`a look literal in a shorthand: ${d}`, inRule(d), 'is a look literal']),
  );
  // an em fallback of a derived token is exact over a font size of the kit, to the last digit; the manifest says the same, so only this rule can refuse it
  const retyped = (from, to) => ({ edit: swap(from, to), properties: props.map((p) => ({ ...p, default: p.default.replace(from, to) })) });
  mutations.push(
    ['a derived token\'s em fallback a ten-thousandth off', retyped('var(--control-gutter, 0.4375em)', 'var(--control-gutter, 0.4376em)'), '--control-gutter falls back to 0.4376em'],
    ['a derived token\'s truncated em fallback inside calc()', retyped('var(--control-margin, 0.4375em)', 'var(--control-margin, 0.4374em)'), '--control-margin falls back to 0.4374em'],
  );
  const faults = [];
  for (const d of ['border: 0', 'border: 1px solid transparent', 'border: 1px solid currentColor', 'border-bottom: 1px solid var(--_box-bg)', 'border: var(--_box-ring)', 'font: inherit', 'font: var(--_box-weight) var(--_box-pad) / var(--_box-gap) var(--_box-bg)', 'border-radius: var(--_box-radius)']) {
    const got = blockProblems(make(inRule(d))); if (got.length) faults.push(`${d}: expected no problem, got ${got.join(' | ')}`);
  }
  // exact over the element's own font size: 7px is 0.5em of the 14px label
  const over14 = blockProblems(make(retyped('var(--control-gutter, 0.4375em)', 'var(--control-gutter, 0.5em)')));
  if (over14.length) faults.push(`0.5em of a 14px part: expected no problem, got ${over14.join(' | ')}`);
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
// A component's own stylesheet styles the component alone: every selector starts at its tag (kit/CONTEXT.md, CSS), and a base stylesheet's at a tag of a component that shares it.
const selectorProblems = (css, tags) => {
  const atTag = (sel) => tags.some((t) => sel.startsWith(t) && !/^[\w-]/.test(sel.slice(t.length)));
  // the subject of a selector: its last compound, combinators inside brackets aside
  const subject = (sel) => { let d = 0, at = 0; for (let k = 0; k < sel.length; k++) { const ch = sel[k]; if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (!d && /[\s>+~]/.test(ch)) at = k + 1; } return sel.slice(at); };
  // or it opens with an :is() or :where() whose every alternative is such an element
  const startsHere = (sel) => {
    if (atTag(sel)) return true;
    const head = /^:(?:is|where)\(/i.exec(sel)?.[0];
    if (!head) return false;
    let d = 1, k = head.length;
    while (k < sel.length && d) { if (sel[k] === '(') d++; else if (sel[k] === ')') d--; k++; }
    return selectorList(sel.slice(head.length, k - 1)).every((s) => startsHere(subject(s)));
  };
  return cssRules(css).filter((r) => r.selector && !r.property && !r.frame).flatMap((r) => selectorList(r.selector).filter((sel) => !startsHere(sel)));
};
{
  const sheets = new Map(); // file -> the tags of the components that link it
  for (const c of list) for (const file of cssFiles(c)) sheets.set(file, [...(sheets.get(file) ?? []), c.tag]);
  const problems = [];
  for (const [file, tags] of sheets) for (const sel of selectorProblems(stripComments(await read('kit/components', file).catch(() => '')), tags)) problems.push(`${file}: \`${sel}\``);
  check(sheets.size > 0 && !problems.length, `kit: every selector of a component's stylesheet starts at its tag (${sheets.size} stylesheets)`, `a component styles itself and its parts alone: ${problems.slice(0, 6).join('; ')}`);
  const cases = [
    ['a bare element', 'div { top: 0; }', ['ui-box'], 'div'],
    ['a longer tag', 'ui-box-lid { top: 0; }', ['ui-box'], 'ui-box-lid'],
    ['the tag second', 'main ui-box { top: 0; }', ['ui-box'], 'main ui-box'],
    ['one of a list', 'ui-box, p { top: 0; }', ['ui-box'], 'p'],
    ['one of an :is()', ':is(ui-box, div) { top: 0; }', ['ui-box'], ':is(ui-box, div)'],
    ['inside @layer and @media', '@layer kit { @media print { .x { top: 0; } } }', ['ui-box'], '.x'],
    ['`to` outside @keyframes', 'to { top: 0; }', ['ui-box'], 'to'],
    ['keyframes', '@layer kit { @keyframes turn { from { top: 0; } 50% { top: 1px; } to { top: 0; } } }', ['ui-box'], null],
    ['states, parts and nesting', 'ui-box:hover > [data-part="x"] { top: 0; & + p { top: 0; } } :where(ui-box) { top: 0; }', ['ui-box'], null],
    ['an ancestor of the tag inside :is()', ':is(ui-box[a], ui-crate[a] ui-box:is([b], [c])):not([d]) > p { top: 0; }', ['ui-box', 'ui-crate'], null],
    ['a base file\'s two tags', ':is(ui-box, ui-crate):hover { top: 0; } ui-crate > p { top: 0; }', ['ui-box', 'ui-crate'], null],
    ['a selector only in a comment', '/* div { top: 0; } */ ui-box { top: 0; }', ['ui-box'], null],
  ];
  const missed = cases.filter(([, css, tags, want]) => { const got = selectorProblems(stripComments(css), tags); return want === null ? got.length : got.join() !== want; }).map(([what]) => what);
  check(!missed.length, `kit: the component selector rule bites (${cases.length} fixtures)`, missed.join('; '));
}
// A native control a component makes comes through `this.ensurePart`, which marks it data-created: the browser's native-element line tells a component's element from a page's by that mark alone.
const nativeMade = (source) => {
  const code = stripJs(source);
  return [...code.matchAll(/createElement(?:NS)?\s*\(\s*(?:[^,()'"`]*,\s*)?(['"`])(?:input|select|textarea|button)\1|<(?:input|select|textarea|button)(?![\w-])/gi)].map((m) => m[0]);
};
{
  const problems = [];
  for (const c of list) for (const made of nativeMade(await read('kit/components', c.id, c.file))) problems.push(`${c.id}/${c.file}: ${made}`);
  check(!problems.length, 'kit: no component makes a native control but through ensurePart', `declare it in static parts and take it from this.ensurePart(name): ${problems.join('; ')}`);
  const cases = [
    ['createElement', "const i = document.createElement('input');", true],
    ['createElement in upper case, double quotes, spaced', 'doc.createElement ( "SELECT" )', true],
    ['createElementNS', 'document.createElementNS(XHTML, `textarea`)', true],
    ['markup', 'this.innerHTML = \'<span><button type="button">x</button></span>\';', true],
    ['ensurePart', "const file = this.ensurePart('file'); static parts = { file: { element: 'input' } };", false],
    ['another element', "document.createElement('span'); document.createElement('ui-calendar'); x.innerHTML = '<svg></svg>';", false],
    ['only in comments', "// document.createElement('input')\n/* <button> */\nconst a = 1; // <select>", false],
  ];
  const missed = cases.filter(([, js, bad]) => (nativeMade(js).length > 0) !== bad).map(([what]) => what);
  check(!missed.length, `kit: the made-native rule bites (${cases.length} fixtures)`, missed.join('; '));
}
// A CSS escape in a name is the name (`var(--\62 order)` reads --border), so every rule that filters names by the tokens reads it so.
{
  const cases = [['var(--\\62 order, 1px)', '--border'], ['var(--\\63 olor-ink, black)', '--color-ink'], ['var(--\\000063olor-ink, black)', '--color-ink'], ['var(--colo\\r-ink, black)', '--color-ink'], ['var(--color-in\\6B , black)', '--color-ink']];
  const missed = cases.filter(([v, want]) => varCalls(v)[0].name !== want).map(([v]) => `${v} reads as ${varCalls(v)[0].name}`);
  check(!missed.length, `kit: a CSS escape in a var() name is read as the browser reads it (${cases.length} fixtures)`, missed.join('; '));
}
// The gate (scripts/gate.mjs, L-128): what stack.mjs reads from this check's output, and that a test page ran what it was given. `done`, `test` and `batch` are run in a throwaway repo (STACK_ROOT) whose
// npm and check are stand-ins: a skip line of an engine that did not run is refused, WebKit's owed line is let through by `done` and `test` and marks the stack layer, and a failed git add commits nothing.
{
  const bad = [];
  const said = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${what}: ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  said('skips: none', skipsIn('pass  a\n  skip in a detail\nskipped'), { owed: false, stated: [], refused: [] });
  said('skips: the owed line', skipsIn(`pass  a\n${owedLine()}\n`), { owed: true, stated: [], refused: [] });
  said('skips: another engine', skipsIn(`${owedLine()}\n${skipLine('firefox', 'not installed')}`), { owed: true, stated: [], refused: ['skip  firefox: not installed'] });
  said('skips: a reworded owed line', skipsIn('skip  webkit: owed').owed, false);
  // L-401: a stated Linux skip (L-397) is accepted on Linux only, and only word for word; the counts are kept per platform and a flat record is macOS's.
  const stated = [astroLine(), astroLine('browser'), siteFormLine()], gone2 = skipLine('firefox', 'not installed');
  said('skips: the stated lines on linux', skipsIn(`${stated.join('\n')}\n`, 'linux'), { owed: false, stated, refused: [] });
  said('skips: the same lines on darwin', skipsIn(stated.join('\n'), 'darwin'), { owed: false, stated: [], refused: stated });
  said('skips: an engine not installed on linux', skipsIn(`${siteFormLine()}\n${gone2}`, 'linux'), { owed: false, stated: [siteFormLine()], refused: [gone2] });
  said('skips: a reworded stated line on linux', skipsIn(siteFormLine().replace('D196', 'D197'), 'linux').stated, []);
  said('skips: the owed line on linux beside a stated one', skipsIn(`${owedLine()}\n${astroLine()}`, 'linux'), { owed: true, stated: [astroLine()], refused: [] });
  said('gaps: a full run', engineGapsOk([6, 4, 2], ''), true);
  said('gaps: Chromium one over Firefox, the rule before the reduced-transparency line', engineGapsOk([5, 4, 2], ''), false);
  said('gaps: Chromium and Firefox equal', engineGapsOk([4, 4, 2], ''), false);
  said('gaps: Firefox one over WebKit, the rule before L-417', engineGapsOk([5, 3, 2], ''), false);
  said('gaps: WebKit short with no stated skip', engineGapsOk([6, 4, 1], '', 'linux'), false);
  said('gaps: WebKit short by its stated skips', engineGapsOk([7, 5, 2], stated.join('\n'), 'linux'), true);
  said('gaps: WebKit short by more than its stated skips', engineGapsOk([7, 5, 1], siteFormLine(), 'linux'), false);
  const flat = { total: 5, chromium: 2, firefox: 2, webkit: 1 }, both = { ...flat, linux: { total: 3, chromium: 1, firefox: 1, webkit: 1 } };
  said('counts: a flat record is darwin\'s', countsOf(flat, 'darwin'), flat);
  said('counts: a flat record is not linux\'s', countsOf(flat, 'linux'), null);
  said('counts: linux\'s own', countsOf(both, 'linux'), both.linux);
  said('counts: darwin\'s beside linux\'s', countsOf(both, 'darwin'), both);
  said('counts: none stored', countsOf(undefined, 'linux'), null);
  said('counts: a linux green keeps darwin\'s', withCounts(flat, both.linux, 'linux'), both);
  said('counts: a darwin green keeps linux\'s', withCounts(both, flat, 'darwin'), both);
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
  for (const f of [...(await checkSources()), 'scripts/stack.mjs']) { const code = (await esb?.transform(await read(f), { loader: 'js', legalComments: 'none' }))?.code ?? ''; if (!code || code.includes(OWED) || code.includes(`'${OWED_FLAG}'`) || code.includes(`"${OWED_FLAG}"`)) bad.push(`${f} holds ${code ? `"${OWED}" or "${OWED_FLAG}" itself` : 'nothing'}: import it from scripts/gate.mjs`); }
  // L-158: after the check's last `await exitDrained(` there is no `process.exit(` or `console.log(`, and there is an `endText(`: a bare console.log then process.exit loses the end line on a slow pipe (macOS), and a batch then refuses a sound check or tags a cut one.
  const tail = (code) => { const at = code.lastIndexOf('await exitDrained('); return at >= 0 && !/process\.exit\(|console\.log\(/.test(code.slice(at)) && code.slice(at).includes('endText('); };
  const checkCode = (await esb?.transform(await read('scripts/check.mjs'), { loader: 'js', legalComments: 'none' }))?.code ?? '';
  if (!tail(checkCode)) bad.push('scripts/check.mjs: after its last `await exitDrained(` there is a `process.exit(` or a `console.log(`, or no `endText(` (or it has no `await exitDrained(`): a bare process.exit after console.log loses the end line when the reader is slow (gate.mjs exitDrained)');
  const tailFixtures = [['the end line by console.log and process.exit', 'x();\nconsole.log(endText({}));\nprocess.exit(0);\n', false], ['exitDrained last', 'x();\nawait exitDrained(0, endText({}));\n', true], ['a bare exit after exitDrained', 'x();\nawait exitDrained(0, endText({}));\nprocess.exit(0);\n', false], ['exitDrained without the end text', 'x();\nawait exitDrained(0, "");\n', false]];
  for (const [what, text, want] of tailFixtures) { const code = (await esb?.transform(text, { loader: 'js' }))?.code ?? ''; if (tail(code) !== want) bad.push(`the end-of-check line, fixture "${what}": expected ${want ? 'accepted' : 'refused'}`); }
  const repo = await realpath(await mkdtemp(join(tmpdir(), 'affine-gate-'))), out = join(repo, '..', `${repo.split('/').at(-1)}-out.json`), bin = `${repo}-bin`;
  try {
    const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'CLAUDE_CODE_REMOTE')), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.com', STACK_ROOT: repo, GATE_OUT: out, TMPDIR: bin }; // stack.mjs's own logs and copies go there too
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
      if (more.counts) { const qf = join(repo, 'docs/loops/stack/queue.json'), qq = JSON.parse(await readFile(qf, 'utf8')); qq.greenCounts = more.counts; await put(qf, JSON.stringify(qq)); }
      if (more.noCounts) { const qf = join(repo, 'docs/loops/stack/queue.json'), qq = JSON.parse(await readFile(qf, 'utf8')); delete qq.greenCounts; await put(qf, JSON.stringify(qq)); }
      const before = sh('git', ['rev-parse', 'HEAD']).stdout, r = sh('node', [at('scripts/stack.mjs'), ...args], { PATH: path, STACK_PLATFORM: more.platform ?? 'darwin' }), queue = JSON.parse(await readFile(join(repo, 'docs/loops/stack/queue.json'), 'utf8')), q = queue.layers[0], tags = sh('git', ['tag', '--list', 'green-*']).stdout.split('\n').filter(Boolean), packages = await readFile(join(repo, '.green', `green-${tags.length}`, 'packages/kit/package.json'), 'utf8').catch(() => null), kept = await readFile(join(repo, '.green', `green-${tags.length}`, 'check.log'), 'utf8').catch(() => null);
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
    // L-401: on Linux a batch takes L-397's stated skips and compares its counts with Linux's last green, never macOS's; on macOS the same lines are a refusal, and an engine not installed is one everywhere.
    {
      const lin = { platform: 'linux' }, said2 = (what, r, exit, text) => { if (r.exit !== exit || (text && !text.test(r.text))) bad.push(`batch, ${what}: exit ${r.exit}, ${r.text.slice(0, 200)}`); };
      said2('a stated skip on linux', await stack(['batch'], `${enough}\n${stated.join('\n')}${END}`, PATH, false, lin), 0);
      said2('a stated skip on darwin', await stack(['batch'], `${enough}\n${siteFormLine()}${END}`), 1, /did not run/);
      said2('an engine not installed on linux', await stack(['batch'], `${enough}\n${siteFormLine()}\n${gone}${END}`, PATH, false, lin), 1, /did not run/);
      const darwinBig = { total: 9, chromium: 4, firefox: 3, webkit: 2 };
      const fewerLinux = await stack(['batch'], `pass  a${END}`, PATH, false, { ...lin, counts: { ...darwinBig, linux: { total: 3, chromium: 0, firefox: 0, webkit: 0 } } });
      said2('fewer than linux\'s last green', fewerLinux, 1, /fewer lines passed/);
      const moreLinux = await stack(['batch'], `${enough}${END}`, PATH, false, { ...lin, counts: { ...darwinBig, linux: { total: 2, chromium: 1, firefox: 0, webkit: 0 } } });
      said2('fewer than darwin\'s but not linux\'s last green', moreLinux, 0);
      if (moreLinux.counts?.total !== 9 || moreLinux.counts?.linux?.total !== 2 || moreLinux.counts?.linux?.chromium !== 1) bad.push(`batch, a linux green keeps darwin's counts and stores its own: ${JSON.stringify(moreLinux.counts)}`);
      said2('a flat record read as darwin\'s', await stack(['batch'], `pass  a${END}`, PATH, false, { counts: { total: 2, chromium: 1, firefox: 0, webkit: 0 } }), 1, /fewer lines passed/);
    }
    // L-307: `snapshot --remove` and `--sweep` (L-291) touch only a copy this script made: `affine-snap-<id>-*` directly in the temp folder (here `bin`, the TMPDIR of these runs, so no real copy is in reach), listed by this repo's `git worktree list`.
    {
      const snapQueue = (...rows) => put(join(repo, 'docs/loops/stack/queue.json'), JSON.stringify({ next: 9, green: 0, layers: rows.map(([id, state, finished]) => ({ id, slug: 'a', title: id, files: ['a'], after: [], state, before: [], ...(finished ? { finished } : {}) })) }));
      const run = (...args) => sh('node', [at('scripts/stack.mjs'), ...args], { PATH });
      const listed = (p) => sh('git', ['worktree', 'list', '--porcelain']).stdout.includes(p);
      const copy = (id) => { const r = run('snapshot', id), tree = r.stdout.trim(); return { tree, base: tree.replace(/\/tree$/, ''), text: r.stderr }; };
      const alive = (c) => existsSync(c.tree) && listed(c.tree);
      sh('git', ['reset', '-q', '--hard']); sh('git', ['clean', '-fdq']);
      // 1: a path that is not a copy is refused, and nothing is removed.
      const outside = `${repo}-outside`, other = `${repo}-other`, plain = join(bin, 'plain-folder');
      mkdirSync(plain, { recursive: true }); mkdirSync(outside, { recursive: true }); mkdirSync(other, { recursive: true });
      const stray = [];
      const worktree = (cwd, tree) => spawnSync('git', ['worktree', 'add', '-q', '--detach', tree, 'HEAD'], { cwd, encoding: 'utf8', env });
      const strayCopy = (what, cwd, tree) => { const r = worktree(cwd, tree); if (r.status !== 0) bad.push(`remove, setup of ${what}: ${r.stderr.slice(0, 160)}`); else stray.push([what, tree]); };
      strayCopy('a worktree of this repo outside the temp folder', repo, join(outside, 'affine-snap-L-001-x/tree'));
      strayCopy('a worktree of this repo in the temp folder under another name', repo, join(bin, 'other-name-L-001-x/tree'));
      spawnSync('git', ['init', '-q'], { cwd: other, env }); spawnSync('git', ['commit', '-q', '--allow-empty', '-m', 'x'], { cwd: other, env });
      strayCopy('a copy of another repo, in the temp folder', other, join(bin, 'affine-snap-L-001-y/tree'));
      for (const [what, path] of [['a plain folder', plain], ['a path outside the temp folder', repo], ...stray.flatMap(([w, tree]) => [[w, tree], [`${w} (its folder)`, tree.replace(/\/tree$/, '')]])]) {
        const r = run('snapshot', '--remove', path);
        if (r.status !== 1 || !/not a snapshot copy/.test(r.stderr) || !existsSync(path)) bad.push(`snapshot --remove of ${what}: exit ${r.status}, still there ${existsSync(path)}, ${r.stderr.slice(0, 160)}`);
      }
      for (const [what, tree] of stray) if (!existsSync(tree) || !(spawnSync('git', ['worktree', 'list', '--porcelain'], { cwd: what.startsWith('a copy of another repo') ? other : repo, encoding: 'utf8', env }).stdout.includes(tree))) bad.push(`snapshot --remove of ${what} removed it or its record`);
      if (!existsSync(join(repo, 'a/x'))) bad.push('snapshot --remove of the repo itself removed files');
      const gone = run('snapshot', '--remove', join(bin, 'no-such-copy')); if (gone.status !== 1) bad.push(`snapshot --remove of a path that does not exist: exit ${gone.status}`);
      // 2: a real copy is removed, by its tree and by its folder, with its worktree record.
      await snapQueue(['L-001', 'active']);
      for (const by of ['tree', 'base']) {
        const c = copy('L-001'); if (!alive(c)) { bad.push(`snapshot L-001: no copy at ${c.tree}`); continue; }
        const r = run('snapshot', '--remove', by === 'tree' ? c.tree : c.base);
        if (r.status !== 0 || existsSync(c.base) || listed(c.tree) || !/removed L-001's copy/.test(r.stdout)) bad.push(`snapshot --remove of a copy by its ${by}: exit ${r.status}, folder ${existsSync(c.base)}, record ${listed(c.tree)}, ${r.stdout.slice(0, 120)} ${r.stderr.slice(0, 120)}`);
      }
      // 3: --sweep keeps an active layer's copy and removes a done one's and an unknown one's; --all removes the active one's too.
      await snapQueue(['L-001', 'active'], ['L-002', 'done'], ['L-003', 'done']);
      const [active, done, unknown] = ['L-001', 'L-002', 'L-003'].map(copy);
      await snapQueue(['L-001', 'active'], ['L-002', 'done']); // L-003 is now no layer of the queue
      const swept = run('snapshot', '--sweep');
      if (swept.status !== 0 || !alive(active) || alive(done) || alive(unknown) || existsSync(done.base) || existsSync(unknown.base) || !/2 copies removed/.test(swept.stdout)) bad.push(`snapshot --sweep: exit ${swept.status}, the active one's copy kept ${alive(active)}, the done one's gone ${!alive(done)}, the unknown one's gone ${!alive(unknown)}, ${swept.stdout.slice(0, 200)}`);
      const sweptAll = run('snapshot', '--sweep', '--all');
      if (sweptAll.status !== 0 || alive(active) || existsSync(active.base) || !/1 copies removed/.test(sweptAll.stdout)) bad.push(`snapshot --sweep --all: exit ${sweptAll.status}, the active one's copy kept ${alive(active)}, ${sweptAll.stdout.slice(0, 200)}`);
      // 3b (L-326): a done layer's copy made after the layer was done is in use and stays; one made before it (its `finished` is ahead of the copy) goes.
      const iso = (ms) => new Date(Date.now() + ms).toISOString().replace(/\.\d+Z$/, 'Z');
      await snapQueue(['L-002', 'done', iso(-3600e3)], ['L-003', 'done', iso(3600e3)]);
      const [young, older] = ['L-002', 'L-003'].map(copy);
      const kept = run('snapshot', '--sweep');
      if (kept.status !== 0 || !alive(young) || alive(older) || !/1 copies removed/.test(kept.stdout)) bad.push(`snapshot --sweep, a done layer's copy made after it was done: exit ${kept.status}, kept ${alive(young)}, the older one's gone ${!alive(older)}, ${kept.stdout.slice(0, 160)}`);
      run('snapshot', '--sweep', '--all');
      // 3d (L-351): a done layer's copy whose folder is gone, while git still lists its worktree, is not in use: --sweep exits 0 and the record goes (inUse stat'd the folder outside any try).
      await snapQueue(['L-002', 'done', iso(-3600e3)]);
      const vanished = copy('L-002'); rmSync(vanished.base, { recursive: true, force: true });
      const gs = run('snapshot', '--sweep');
      if (gs.status !== 0 || listed(vanished.tree) || /ENOENT/.test(gs.stderr)) bad.push(`snapshot --sweep, a done layer's copy whose folder is gone: exit ${gs.status}, record still listed ${listed(vanished.tree)}, ${gs.stderr.slice(0, 160)}`);
      run('snapshot', '--sweep', '--all');
      // 3c (L-326): an unknown flag is refused, by every command, and removes nothing.
      await snapQueue(['L-001', 'active']);
      const guarded = copy('L-001');
      for (const args of [['status', '--bogus'], ['snapshot', '--sweep', '--all', '--bogus'], ['snapshot', '--remove', guarded.tree, '--forse']]) {
        const r = run(...args);
        if (r.status !== 1 || !/unknown flag/.test(r.stderr) || !alive(guarded)) bad.push(`${args.join(' ')}: exit ${r.status}, copy kept ${alive(guarded)}, ${r.stderr.slice(0, 120)}`);
      }
      run('snapshot', '--sweep', '--all');
      // 4: `done` ends by sweeping the copies of the layer it finished, and only those: another active layer's copy stays.
      await snapQueue(['L-001', 'active'], ['L-002', 'active']); sh('git', ['add', '-A']); sh('git', ['commit', '-qm', 'queue']);
      const mine = copy('L-001'), theirs = copy('L-002');
      rmSync(mine.base, { recursive: true, force: true }); // L-351: the folder of the finished layer's own copy is gone while git still lists it: done still exits 0
      const finished = await stack(DONE, 'pass  a');
      if (finished.exit !== 0 || finished.state !== 'done') bad.push(`done, with a copy of its layer: exit ${finished.exit}, ${finished.text.slice(0, 600)}`);
      else if (listed(mine.tree) || existsSync(mine.base)) bad.push('done does not sweep the copies of the layer it finished');
      if (!alive(theirs)) bad.push("done swept another active layer's copy");
      run('snapshot', '--sweep', '--all');
      // 5 (L-326): `batch` sweeps the copies of layers no longer active, after its report lines, and a copy it cannot remove is named without costing the tag or the report.
      await snapQueue(['L-001', 'done'], ['L-002', 'done']); await put(join(repo, 'docs/loops/stack/L-002-a/log.md'), '| When | What |\n'); sh('git', ['add', '-A']); sh('git', ['commit', '-qm', 'queue done']);
      const swept5 = copy('L-001'), stuck = copy('L-002');
      // A read-only folder stops nobody who is root (a container, a cloud session: L-397, D196): there the copy is removed like the first and the sweep has nothing to name, so the fixture expects what it can see.
      const asRoot = process.getuid?.() === 0;
      if (!asRoot) chmodSync(stuck.base, 0o555);
      const b = await stack(['batch'], `${enough}${END}`);
      if (!asRoot) chmodSync(stuck.base, 0o755);
      const report = b.text.search(/green-\d+ at /), named = b.text.search(/could not remove L-002's copy/);
      if (b.exit !== 0 || !b.tags) bad.push(`batch, a copy that cannot be removed: exit ${b.exit}, ${b.tags} tags, ${JSON.stringify(b.text.slice(-500))}`);
      else if (report < 0 || (named < 0 && !asRoot)) bad.push(`batch, a copy that cannot be removed: the report (${report}) or the name of the copy (${named}) is missing: ${b.text.slice(0, 300)}`);
      if (alive(swept5) || existsSync(swept5.base)) bad.push("batch does not sweep a done layer's copy");
      if (!asRoot) run('snapshot', '--remove', stuck.base);
    }
    // L-343: the digest is the stack's own file and a commit never holds one its own sources disagree with. A throwaway repo with a STATE.md and a package.json (the gate's has neither): add A, add B, start A, done A, start B, done B,
    // twice from a clean tree, then the same with an uncommitted edit of STATE.md made before `start` (it stays out of the commits and the digest committed is built from HEAD's STATE.md), then `test`'s copy of a stack layer whose scope holds package.json.
    {
      const { digestFrom, writeDigest, DIGEST } = await import('../state-digest.mjs');
      const dr = `${repo}-digest`, sd = (c, args, more = {}) => spawnSync(c, args, { cwd: dr, encoding: 'utf8', env: { ...env, STACK_ROOT: dr, PATH, ...more } });
      const stk = (...args) => sd('node', [at('scripts/stack.mjs'), ...args]), gitOut = (...args) => sd('git', args).stdout;
      const shown = (commit) => (p) => { const r = sd('git', ['show', `${commit}:${p}`]); return r.status ? null : r.stdout; };
      const consistent = (commit) => { const got = shown(commit), now = digestFrom(got); return now !== null && got(DIGEST) === now; }; // the commit's digest is what its own sources give
      const state = '# S\n\n## Open decisions (r)\n\n- none\n\n## Known gaps\n\n### Tracked (t)\n\n- a\n';
      const dbad = [];
      try {
        mkdirSync(join(dr, 'scripts'), { recursive: true });
        await put(join(dr, 'scripts/state-digest.mjs'), await readFile(at('scripts/state-digest.mjs'), 'utf8')); await put(join(dr, 'scripts/check.mjs'), 'process.exit(0);\n');
        await put(join(dr, 'package.json'), '{"version":"1.0.0"}\n'); await put(join(dr, 'docs/STATE.md'), state); await put(join(dr, 'docs/loops/stack/queue.json'), '{"next":1,"green":0,"layers":[]}\n');
        await put(join(dr, 'a.txt'), '0\n'); await put(join(dr, 'b.txt'), '0\n');
        writeDigest(dr); sd('git', ['init', '-q']); sd('git', ['add', '-A']); sd('git', ['commit', '-qm', 'base']);
        const base = gitOut('rev-parse', 'HEAD').trim(), clean = () => { sd('git', ['reset', '-q', '--hard', base]); sd('git', ['clean', '-fdq']); };
        const route = async (what, edit) => {
          clean(); if (edit) await put(join(dr, 'docs/STATE.md'), state.replace('- a\n', '- a, edited and not committed\n'));
          const ids = ['A', 'B'].map((n) => stk('add', `Probe ${n}`, '--files', `${n.toLowerCase()}.txt`).stdout.split(' ')[0]);
          for (const [i, id] of ids.entries()) {
            const f = `${'ab'[i]}.txt`; stk('start', id); await put(join(dr, f), `${i + 1}\n`);
            const r = stk('done', id); const head = gitOut('rev-parse', 'HEAD').trim();
            if (r.status !== 0) { dbad.push(`${what}: done ${id} exit ${r.status}: ${(r.stdout + r.stderr).slice(-200)}`); break; }
            if (!consistent(head)) dbad.push(`${what}: the digest of ${id}'s commit disagrees with that commit's own sources`);
            if (edit && gitOut('show', '--stat', '--format=', head).includes('docs/STATE.md')) dbad.push(`${what}: ${id}'s commit holds STATE.md, an edit that is the orchestrator's`);
          }
          if (edit && /edited and not committed/.test(gitOut('show', 'HEAD:docs/STATE.digest.md'))) dbad.push(`${what}: the committed digest holds the uncommitted edit`);
          if (edit && !/edited and not committed/.test(readFileSync(join(dr, DIGEST), 'utf8'))) dbad.push(`${what}: the tree's digest does not follow the tree's STATE.md`);
        };
        await route('the route, first time', false); await route('the route, again from a clean tree', false); await route('the route with an uncommitted STATE.md edit', true);
        // `undo` with the same uncommitted edit: the tree's digest is put back first, and the commit holds a digest of HEAD's sources.
        clean(); await put(join(dr, 'docs/STATE.md'), state.replace('- a\n', '- a, edited and not committed\n'));
        const uid = stk('add', 'Probe undo', '--files', 'a.txt').stdout.split(' ')[0]; sd('git', ['add', 'docs/loops/stack', DIGEST]); sd('git', ['commit', '-qm', 'queued', '--', 'docs/loops/stack', DIGEST]); stk('start', uid); await put(join(dr, 'a.txt'), '9\n');
        if (stk('done', uid).status !== 0) dbad.push('undo: the stack layer to undo was not finished');
        else { const un = stk('undo', uid), head = gitOut('rev-parse', 'HEAD').trim(); if (un.status !== 0 || !consistent(head) || gitOut('show', '--stat', '--format=', head).includes('docs/STATE.md')) dbad.push(`undo: exit ${un.status}, consistent ${consistent(head)}: ${(un.stdout + un.stderr).slice(-160)}`); }
        // `test`'s copy of a stack layer whose scope holds package.json but not the digest: its digest is written from the copy's own sources.
        clean(); const id = stk('add', 'Probe version', '--files', 'package.json').stdout.split(' ')[0]; stk('start', id);
        await put(join(dr, 'package.json'), '{"version":"1.0.1"}\n');
        const snap = stk('snapshot', id), at2 = snap.stdout.trim();
        if (!existsSync(at2) || readFileSync(join(at2, DIGEST), 'utf8') !== digestFrom((p) => (existsSync(join(at2, p)) ? readFileSync(join(at2, p), 'utf8') : null)) || !readFileSync(join(at2, DIGEST), 'utf8').includes('1.0.1')) dbad.push("snapshot: the copy's digest is not written from the copy's own package.json");
        stk('snapshot', '--remove', at2);
      } finally { rmSync(dr, { recursive: true, force: true }); }
      for (const m of dbad) bad.push(`digest route, ${m}`);
    }
    // The check's tail reaches a reader that is slow: a child writes a megabyte to a pipe nobody reads for a moment, then ends by exitDrained; on macOS a bare process.exit leaves the end line behind (Linux pipes are synchronous, so only the first holds there).
    for (const [what, call] of [['exitDrained', 'exitDrained(0, "the end line")']]) {
      const child = spawn(process.execPath, ['--input-type=module', '-e', `import { exitDrained } from ${JSON.stringify(at('scripts/gate.mjs'))}; process.stdout.write('x'.repeat(1 << 20) + '\\n'); ${call}`], { stdio: ['ignore', 'pipe', 'inherit'] });
      let got = ''; child.stdout.setEncoding('utf8'); await new Promise((r) => setTimeout(r, 400)); child.stdout.on('data', (d) => { got += d; }); await new Promise((r) => child.on('close', r));
      const whole = got.trimEnd().endsWith('the end line');
      if (!whole) bad.push(`${what}: the reader lost the end line of a megabyte it was slow to read (${got.length} bytes)`);
    }
  } catch (error) { bad.push(`the throwaway repo: ${line1(error)}`); }
  finally { for (const p of [repo, out, bin, `${repo}-outside`, `${repo}-other`]) rmSync(p, { recursive: true, force: true }); }
  check(!bad.length, 'the gate: `done`, `test` and `batch` refuse a check in which an engine did not run, but WebKit owed on a locked screen (never `batch`); `batch` refuses fewer pass lines than the last green, in all or in one engine, unless --fewer gives a reason, and keeps its whole output; a failed git add commits nothing; the last line names an engine that did not run; a test page ran what it was given (fixtures, run in a throwaway repo)', bad.slice(0, 8).join(' | '));
  // L-417: the last green's counts, as the queue stores them, are a full run to the lane gate, for the platform that ran the newest green: another platform's are of an older green, which may lack a line added since (the rule once expected a gap of one while two lines were WebKit's by design).
  {
    const { greenCounts: stored, greenPlatform: newest = 'darwin' } = JSON.parse(await read('docs/loops/stack/queue.json')), refused = [];
    for (const platform of [newest]) { const c = countsOf(stored, platform); if (c && !engineGapsOk([c.chromium, c.firefox, c.webkit], '', platform)) refused.push(`${platform}: Chromium ${c.chromium}, Firefox ${c.firefox}, WebKit ${c.webkit}`); }
    check(!refused.length && countsOf(stored, newest), 'the lane gate takes the last green batch\'s pass counts (queue.json greenCounts) for a full run, on the platform that ran it', refused.join('; ') || `no counts for ${newest}`);
  }
  { const gone = []; for (const { line, find, file } of CHROMIUM_ONLY) if (!(await read(file)).includes(find)) gone.push(`${file}: ${line}`); check(!gone.length, `the gate's Chromium-only lines (${CHROMIUM_ONLY.length}) are each in the file that holds them`, gone.join('; ')); }
  // L-417: each test line WebKit lacks by design is in the file that holds it, so the expected gap names real lines.
  { const gone = []; for (const { line, find, file } of WEBKIT_ABSENT) if (!(await read(file)).includes(find)) gone.push(`${file}: ${line}`);
    check(!gone.length, `the gate's WebKit-absent lines (${WEBKIT_ABSENT.length}) are each in the file that holds them`, gone.join('; ')); }
  // L-294: a stack layer started with --worktree is built, gated and landed in a tree of its own (scripts/stack-worktree-fixtures.mjs).
  const wtBad = await worktreeProblems({ stack: at('scripts/stack.mjs'), digest: at('scripts/state-digest.mjs'), env: process.env });
  check(!wtBad.length, 'stack.mjs worktree stack layers: `start --worktree`, `done` (one commit, the gate run in the worktree, a rebase on HEAD, a conflict, a dirty main tree and a red gate refused with the work kept), `test`, `drop`, `status` and `snapshot --sweep` (fixtures, run in a throwaway repo)', wtBad.slice(0, 6).join(' | '));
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
// ---- the architecture review's criteria K8, K9 and K11 (docs/code-rubric.md; L-371): what a base gives its subclasses is in their manifests, a gradient or mask has its forced-colours rule, a core header names its imports ----
{
  // K8. What each base's own code gives every subclass, read from the base's source below (the table's names must be written there): the events and states a manifest of a component on that base declares,
  // through its base's chain (UITextElement and UIToggleElement are UIFormElements). A state only some subclasses take has a `when`, read from the subclass's own class source (L-404):
  // `invalid` and `user-invalid` (form.js) unless the class's problem() is a bare `return null` (ui-button, which no value makes invalid; a page's setCustomValidity still can, as a native submit button's);
  // the affix states (text-field.js) where the class sets `static ends = true`.
  const NO_PROBLEM = /\bproblem\(\)\s*\{\s*return null;?\s*\}/, ENDS = /\bstatic ends = true\b/;
  const INHERITED = {
    UITextElement: { file: 'kit/components/text-field/text-field.js', parent: 'UIFormElement', events: { beforeinput: /\.listen\(part, 'beforeinput'/ }, states: { empty: /this\.state\('empty'/, 'affix-start': /this\.state\('affix-start'/, 'affix-end': /this\.state\('affix-end'/ }, when: { 'affix-start': (src) => ENDS.test(src), 'affix-end': (src) => ENDS.test(src) } },
    UIFormElement: { file: 'kit/core/form.js', events: {}, states: { disabled: /this\.state\('disabled'/, invalid: /this\.state\('invalid'/, 'user-invalid': /this\.state\('user-invalid'/ }, when: { invalid: (src) => !NO_PROBLEM.test(src), 'user-invalid': (src) => !NO_PROBLEM.test(src) } },
    UIToggleElement: { file: 'kit/components/toggle/toggle.js', parent: 'UIFormElement', events: {}, states: { checked: /this\.state\('checked'/ } },
  };
  /** What `m` (a manifest) lacks of its base chain's events and states; `src` is its class's source, comments stripped, which each `when` reads. */
  const inheritedProblems = (m, src = '') => {
    const events = new Set((m.events ?? []).map((e) => e.name)), states = new Set((m.states ?? []).map((s) => (typeof s === 'string' ? s : s.name))), out = [];
    for (let base = m.base; INHERITED[base]; base = INHERITED[base].parent) {
      const want = INHERITED[base], owed = (n) => !want.when?.[n] || want.when[n](src);
      out.push(...[...Object.keys(want.events).filter((n) => owed(n) && !events.has(n)).map((n) => `events lacks ${n}`), ...Object.keys(want.states).filter((n) => owed(n) && !states.has(n)).map((n) => `states lacks ${n}`)].map((x) => `${x}, which ${base} gives it (${want.file})`));
    }
    return out;
  };
  const k8 = [];
  for (const m of list) k8.push(...inheritedProblems(m, stripComments((await read(`kit/components/${m.id}/${m.file}`)) ?? '')).map((p) => `${m.tag}: ${p}`));
  check(!k8.length, 'kit: each component declares the events and states its base chain gives it (K8: UITextElement beforeinput, empty and, with static ends, the affix states; UIFormElement disabled and, unless problem() is null, invalid and user-invalid; UIToggleElement checked)', k8.join('; '));
  {
    const grounding = [];
    for (const [base, t] of Object.entries(INHERITED)) {
      const code = stripComments(await read(t.file));
      for (const [n, re] of [...Object.entries(t.events), ...Object.entries(t.states)]) if (!re.test(code)) grounding.push(`${base}'s table names ${n}, which ${t.file} does not write`);
    }
    check(!grounding.length && Object.keys(INHERITED).every((b) => list.some((m) => m.base === b)), 'kit: each name the K8 table gives a base is written by that base\'s source, and each base has a component', grounding.join('; '));
    const form = ['disabled', 'invalid', 'user-invalid'].map((name) => ({ name }));
    const probe = { base: 'UITextElement', events: [{ name: 'beforeinput' }], states: [{ name: 'empty' }, ...form] };
    const ends = 'class X extends UITextElement { static ends = true; }', none = 'class B extends UIFormElement { problem() { return null; } }';
    const affixed = { ...probe, states: [...probe.states, { name: 'affix-start' }, { name: 'affix-end' }] };
    const cases = [['an event missing', { ...probe, events: [] }, '', /events lacks beforeinput/], ['a state missing', { ...probe, states: form }, '', /states lacks empty/], ['a string state is read', { ...probe, states: ['empty', 'disabled', 'invalid', 'user-invalid'] }, '', null],
      ['the toggle base', { base: 'UIToggleElement', events: [], states: [{ name: 'checked' }] }, '', /states lacks disabled, which UIFormElement/], ['the toggle base\'s own', { base: 'UIToggleElement', events: [], states: form }, '', /states lacks checked/],
      ['the form base', { base: 'UIFormElement', events: [], states: [] }, '', /states lacks invalid/], ['a form class whose problem() is null', { base: 'UIFormElement', events: [], states: [{ name: 'disabled' }] }, none, null],
      ['the same class without its null problem()', { base: 'UIFormElement', events: [], states: [{ name: 'disabled' }] }, 'class B extends UIFormElement { problem() { return this.x; } }', /states lacks user-invalid/],
      ['an ends class without its affix states', probe, ends, /states lacks affix-start/], ['an ends class with them', affixed, ends, null], ['a class without ends', probe, 'class Y extends UITextElement { static ends = false; }', null]];
    const bad = cases.filter(([, m, src, want]) => (want ? !inheritedProblems(m, src).some((p) => want.test(p)) : inheritedProblems(m, src).length));
    check(!inheritedProblems(probe).length && !bad.length, 'kit: the K8 rule passes a manifest that holds what its base chain gives and refuses each one that lacks an event or a state, a conditional state read from its class (affix states with static ends, invalid unless problem() is null), on fixtures', 'not as expected: ' + bad.map((b) => b[0]).join(', '));
  }

  // K9. A stylesheet that paints a box with a gradient, a mask or an image in `background`, `background-image`, `mask` or `mask-image` has a forced-colours rule that keeps its colours, as spinner.css has: the browser drops
  // such a ground and the painted part would vanish. A custom property that holds a gradient (a rim's `--_x-rim`) paints nothing by itself and is not read.
  const forcedProblems = (css) => {
    const code = stripComments(css);
    const paints = [...code.matchAll(/(?<![\w-])(?:-webkit-)?(?:background|background-image|mask|mask-image)\s*:\s*([^;{}]*)/gi)].filter((x) => /(?:gradient|url)\s*\(/i.test(x[1]));
    if (!paints.length) return [];
    const kept = /@media\s*\(\s*forced-colors\s*:\s*active\s*\)\s*\{[^@]*?forced-color-adjust\s*:\s*none/i.test(code);
    return kept ? [] : [`paints with a gradient, a mask or an image (${paints[0][0].trim().slice(0, 40)}…) and has no @media (forced-colors: active) rule with forced-color-adjust: none`];
  };
  const k9 = [];
  for (const m of list) for (const f of cssFiles(m)) { const css = await read('kit/components', f).catch(() => ''); for (const p of forcedProblems(css)) k9.push(`kit/components/${f} ${p}`); }
  check(!k9.length, 'kit: every component stylesheet that paints with a gradient, a mask or an image in background or mask has a forced-colours rule with forced-color-adjust: none (K9)', k9.join('; '));
  {
    const paint = 'ui-x > [data-part="fill"] { background: linear-gradient(to right, red 50%, blue 50%); }';
    const rule = '@media (forced-colors: active) { ui-x > [data-part="fill"] { forced-color-adjust: none; } }';
    const cases = [['a gradient with its rule', paint + rule, false], ['a gradient with no rule', paint, true], ['a rule only inside a comment', paint + `/* ${rule} */`, true], ['a spaced, upper-case rule', paint + '@MEDIA ( FORCED-COLORS : ACTIVE ) { ui-x { FORCED-COLOR-ADJUST : NONE; } }', false],
      ['a mask', 'ui-x::before { mask: radial-gradient(closest-side, transparent 50%, black 50%); }', true], ['a url image', 'ui-x { background-image: url(a.svg); }', true], ['a rim in a custom property only', 'ui-x { --_x-rim: linear-gradient(red, blue); background: var(--_x-rim) red; }', false],
      ['a rule with no forced-color-adjust', paint + '@media (forced-colors: active) { ui-x { color: red; } }', true], ['a plain background', 'ui-x { background: red; }', false]];
    const wrong = cases.filter(([, css, red]) => (forcedProblems(css).length > 0) !== red).map((c) => c[0]);
    check(!wrong.length, 'kit: the K9 rule refuses a gradient, a mask and an image with no forced-colours rule (a commented one, or one without forced-color-adjust, included) and passes a rim held in a custom property, on fixtures', 'not as expected: ' + wrong.join(', '));
  }

  // K9, widened (L-385). A forced palette also replaces `background-color` and drops `box-shadow` where the browser adjusts colours, so a part with no text that is drawn only by one of them goes the colour of the page. Each such part
  // (a `[data-part]` or a pseudo-element of the host; a part whose rules set a colour or a font holds text and is skipped) needs a rule inside @media (forced-colors: active) that names it.
  const ruleList = (css) => {
    const out = []; const stack = []; let buf = '';
    for (const ch of stripComments(css)) {
      if (ch === '{') { stack.push({ head: buf.trim(), decl: '' }); buf = ''; }
      else if (ch === '}') { const top = stack.pop(); top.decl += buf; buf = ''; if (!top.head.startsWith('@')) out.push({ sel: top.head, decl: top.decl, forced: stack.some((e) => /forced-colors/i.test(e.head)) }); }
      else if (ch === ';' && stack.length) { stack[stack.length - 1].decl += buf + ';'; buf = ''; }
      else buf += ch;
    }
    return out;
  };
  const partKeys = (sel) => sel.split(',').map((k) => /\[data-part="([\w-]+)"\]|(::[\w-]+)/.exec(k.trim().split(/\s*[>+~]\s*|\s+/).pop())).filter(Boolean).map((m) => m[1] ?? m[2]);
  const PAINTED = /(?<![\w-])(?:background(?:-color|-image)?|box-shadow|(?:-webkit-)?mask(?:-image)?)\s*:\s*([^;]*)/gi;
  const TEXTY = /(?<![\w-])(?:color|font[\w-]*|text-[\w-]+)\s*:/;
  const forcedPartProblems = (css) => {
    const rs = ruleList(css);
    const named = rs.filter((r) => r.forced).map((r) => r.sel).join(' ');
    const texty = new Set(rs.filter((r) => TEXTY.test(r.decl)).flatMap((r) => partKeys(r.sel)));
    const painted = new Set(rs.filter((r) => !r.forced && [...r.decl.matchAll(PAINTED)].some((m) => !/^\s*(?:none|transparent)?\s*$/i.test(m[1]))).flatMap((r) => partKeys(r.sel)));
    return [...painted].filter((k) => !texty.has(k) && !named.includes(k));
  };
  const k9b = [];
  for (const m of list) for (const f of cssFiles(m)) for (const k of forcedPartProblems(await read('kit/components', f).catch(() => ''))) k9b.push(`kit/components/${f} draws ${k} by a background or a box-shadow and no @media (forced-colors: active) rule names it`);
  check(!k9b.length, 'kit: every part with no text that a background-color, background, box-shadow or mask draws is named by a forced-colours rule (K9)', k9b.join('; '));
  {
    const base = 'ui-x > [data-part="thumb"] { background: red; }';
    const forced = '@media (forced-colors: active) { ui-x > [data-part="thumb"] { forced-color-adjust: none; background: Highlight; } }';
    const cases = [['a background with no rule', base, true], ['a background and its rule', base + forced, false], ['a rule for another part', base + forced.replace('thumb', 'fill'), true], ['a box-shadow only', 'ui-x > [data-part="thumb"] { box-shadow: 0 0 0 1px red; }', true],
      ['a part with text', 'ui-x > [data-part="label"] { background: red; color: blue; }', false], ['a transparent ground', 'ui-x > [data-part="thumb"] { background: transparent; }', false], ['a host pseudo-element', 'ui-x::before { background: red; }', true], ['a rule only in a comment', base + `/* ${forced} */`, true]];
    const wrong = cases.filter(([, css, red]) => (forcedPartProblems(css).length > 0) !== red).map((c) => c[0]);
    check(!wrong.length, 'kit: the widened K9 rule refuses a part drawn by a background or box-shadow with no forced-colours rule naming it and passes a part with text, a transparent ground and a named part, on fixtures', 'not as expected: ' + wrong.join(', '));
  }

  // K11. A core module's header is "<file>.js: <what>. It imports <a.js, b.js and c.js | nothing>", and names exactly the files the module imports (esbuild reads them: a type import in a comment is none).
  const headerProblems = (file, text, specs) => {
    const name = file.split('/').pop();
    const head = /^(?:\/\/[^\n]*\n)*\s*\/\*\*([\s\S]*?)\*\//.exec(text)?.[1]?.replace(/\n\s*\* ?/g, ' ').replace(/^\s*\* ?/, '').trim();
    if (head === undefined) return [`${file} has no header comment`];
    const out = [];
    if (!head.startsWith(`${name}: `)) out.push(`${file}: the header starts "${head.slice(0, 30)}…", not "${name}: <what it is>."`);
    const said = /\bIt imports (nothing|[\w-]+(?:\.[\w-]+)*(?:(?:,\s*|,?\s+and\s+)(?!which\b)[\w-]+(?:\.[\w-]+)*)*)/.exec(head);
    if (!said) { out.push(`${file}: the header has no sentence "It imports …" (a.js, b.js and c.js, or nothing)`); return out; }
    const named = said[1] === 'nothing' ? [] : said[1].split(/,\s*|,?\s+and\s+/).filter(Boolean);
    for (const n of named) if (!n.endsWith('.js')) out.push(`${file}: the header writes "${n}", a file is written with its extension (${n}.js)`);
    const real = [...new Set(specs.map((s) => s.replace(/^\.\//, '')))].sort(), said2 = [...new Set(named)].sort();
    if (JSON.stringify(real) !== JSON.stringify(said2)) out.push(`${file}: the header says it imports ${said2.join(', ') || 'nothing'}, the code imports ${real.join(', ') || 'nothing'}`);
    return out;
  };
  const coreFiles = (await readdir(at('kit/core'))).filter((f) => f.endsWith('.js')).sort();
  const k11 = [];
  for (const f of coreFiles) { const text = await read(`kit/core/${f}`); k11.push(...headerProblems(`kit/core/${f}`, text, await specifiersOf(text, f))); }
  check(!k11.length, `kit: each of the ${coreFiles.length} kit/core modules has a header "<file>.js: <what>. It imports …" that names exactly the files it imports (K11)`, k11.join('; '));
  {
    const hdr = (s) => `// @ts-check\n/**\n * x.js: a thing. ${s}\n */\n`;
    const cases = [['a true list', hdr('It imports a.js and b.js, which draws.') + "import './a.js';\nimport { y } from './b.js';\n", ['./a.js', './b.js'], false], ['nothing, true', hdr('It imports nothing.'), [], false], ['an import the header omits', hdr('It imports a.js only.'), ['./a.js', './b.js'], true],
      ['a name the code does not import', hdr('It imports a.js and b.js.'), ['./a.js'], true], ['imports nothing but imports', hdr('It imports nothing.'), ['./a.js'], true], ['no sentence', hdr('Another sentence.'), [], true], ['a name with no extension', hdr('It imports a.'), ['./a.js'], true],
      ['a header that does not start with the file', '/**\n * A thing. It imports nothing.\n */\n', [], true], ['no header', 'export const x = 1;\n', [], true]];
    const wrong = cases.filter(([, text, specs, red]) => (headerProblems('kit/core/x.js', text, specs).length > 0) !== red).map((c) => c[0]);
    check(!wrong.length, 'kit: the K11 rule passes a header that names its imports and refuses one that omits or adds a file, names none, has no sentence or does not start with its file name, on fixtures', 'not as expected: ' + wrong.join(', '));
    const real = await specifiersOf("import { a } from './a.js';\n/** @type {import('./c.js').T} */\nconst z = import('./d.js'); const u = import(v);\nexport { q } from './e.js';\n", 'x.js');
    check(JSON.stringify(real.sort()) === JSON.stringify(['./a.js', './d.js', './e.js']), 'kit: the imports K11 compares are read by esbuild: a static import, a literal import() and an export-from count; a type import in a comment and a computed import() do not', `read ${real.join(', ')}`);
  }
}
  // L-397 (D196): the kit suite's bounds are a rule over what was seen, not a clock over the whole part: a slow machine that keeps starting tests passes, a hang, a restart and a stuck tail do not.
  const wrongBound = suiteFixtures().filter(([, input, want]) => { const got = suiteStop(input); return want === '' ? got !== '' : !got.includes(want); }).map(([what, input]) => `${what}: ${suiteStop(input) || 'sound'}`);
  check(!wrongBound.length, `kit: the suite's bound stops a page with no test starting, one that loaded again and a tail quiet past its bound, and lets a slow run that keeps starting tests, a tail that keeps printing lines, a longer gap and a smaller machine through (${suiteFixtures().length} fixtures)`, wrongBound.join('; '));
  const browserSrc = await read('scripts/check/browser.mjs');
  check(/suiteStop\(/.test(browserSrc) && !/SUITE_CAP_MS|SUITE_STALL_MS|SUITE_BOUND_MS/.test(browserSrc) && machineScale(4) === 2 && machineScale(8) === 1 && machineScale(32) === 1, 'kit: the browser section decides a hung suite by suiteStop and holds no clock of its own over the whole part; a machine of 4 cores has twice the bounds of one of 8 or more', 'scripts/check/browser.mjs must call suiteStop (scripts/check/suite-bound.mjs) and not name SUITE_CAP_MS, SUITE_STALL_MS or SUITE_BOUND_MS; machineScale is 8 / cores, at least 1');
  Object.assign(S, { layerData, list, layerSheets });
}
