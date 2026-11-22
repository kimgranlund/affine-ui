// Review probe, S2 of the token-blocks loop: can a stylesheet that breaks a rule pass blockProblems?
// node bypass.mjs <worktree>
// Each case edits the check's own passing fixture (copied below) so that it breaks one of the plan's rules (a) to (j), and prints what blockProblems says.
// "caught" = at least one problem; "PASSES" = the rule is broken and the line would be green.
import { load } from './harness.mjs';
const tree = process.argv[2];
if (!tree) { console.error('usage: node bypass.mjs <worktree>'); process.exit(2); }
const { blockProblems, allTokens } = await load(tree);

const css = `/* <ui-box>: a fixture. */
/* Source of this component's look. */

@layer kit {
  /* tokens */
  ui-box {
    --_box-gap: var(--box-gap, var(--gutter, 0.4375em));
    --_box-pad: var(--box-pad, calc(var(--margin, 0.4375em) + var(--_box-gap)));
    --_box-radius: var(--box-radius, var(--control-radius, 0.625em));
    --_box-bg: var(--box-bg, var(--color-bench, white));
    --_box-ring: var(--box-ring, var(--focus-ring, 2px solid teal));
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
const props = [['--box-gap', 'var(--gutter, 0.4375em)'], ['--box-pad', 'calc(var(--margin, 0.4375em) + var(--_box-gap))'], ['--box-radius', 'var(--control-radius, 0.625em)'], ['--box-bg', 'var(--color-bench, white)'], ['--box-ring', 'var(--focus-ring, 2px solid teal)'],
  ['--box-weight', '500'], ['--box-dot-bg', 'transparent'], ['--box-dot-radius', '50%'], ['--box-rows', 'calc(var(--rows, 2) * 1.5em)'], ['--box-opacity', '0.45']].map(([name, def]) => ({ name, default: def }));
const baseCss = '@layer kit { :is(ui-box, ui-crate) { box-sizing: border-box; display: inline-flex; cursor: pointer; } }';
const sibling = { file: 'box-lid/box-lid.css', raw: '@layer kit {\n  /* tokens */\n  ui-box-lid {\n    --_box-lid-gap: var(--box-lid-gap, 1em);\n  }\n  ui-box-lid { gap: var(--_box-lid-gap); }\n}\n' };
const make = (m = {}) => ({ c: { id: m.id ?? 'box', tag: m.tag ?? 'ui-box', properties: m.properties ?? props }, ids: ['box', 'box-lid'], own: [{ file: m.file ?? 'box/box.css', raw: (m.edit ?? ((t) => t))(css) }], base: m.base ?? [{ file: 'text/text.css', raw: baseCss }], all: m.all ?? [sibling] });
const swap = (from, to) => (t) => { const out = t.replace(from, to); if (out === t) throw new Error('edit changed nothing: ' + from); return out; };
const after = (rule) => swap('ui-box[hidden]', `${rule}\n  ui-box[hidden]`);
const withProp = (name, def) => [...props, { name, default: def }];

if (blockProblems(make()).length) { console.log('the fixture itself fails:', blockProblems(make())); process.exit(1); }

// [rule, what, mutation, what the reviewer predicted: 'caught' or 'PASSES']
const cases = [
  // (a)
  ['a', 'a rule inside @layer kit before the marker', { edit: swap('@layer kit {\n  /* tokens */', '@layer kit {\n  ui-box { margin: 0; }\n  /* tokens */') }, 'caught'],
  ['a', '@import before @layer', { edit: swap('@layer kit {', '@import "x.css";\n@layer kit {') }, 'caught'],
  ['a', 'the marker as /*tokens*/', { edit: swap('/* tokens */', '/*tokens*/') }, 'caught'],
  ['a', 'a comment between the marker and the selector', { edit: swap('/* tokens */\n  ui-box {', '/* tokens */ /* note */\n  ui-box {') }, 'caught'],
  ['a', 'the block on `ui-box, ui-crate`', { edit: swap('/* tokens */\n  ui-box {', '/* tokens */\n  ui-box, ui-crate {') }, 'caught'],
  ['a', '@layer other, not kit', { edit: swap('@layer kit {', '@layer other {') }, 'caught'],
  // (b)
  ['b', 'the whole block on one line (two tokens)', { edit: swap('--_box-weight: var(--box-weight, 500);\n    --_box-dot-bg', '--_box-weight: var(--box-weight, 500); --_box-dot-bg') }, 'caught'],
  ['b', 'a token line with !important', { edit: swap('var(--box-weight, 500);', 'var(--box-weight, 500) !important;') }, 'caught'],
  ['b', 'a private name declared twice in the block', { edit: swap('--_box-weight: var(--box-weight, 500);', '--_box-weight: var(--box-weight, 500);\n    --_box-weight: var(--box-weight, 500);') }, 'caught'],
  ['b', 'a block line with no fallback', { edit: swap('var(--box-weight, 500);', 'var(--box-weight);') }, 'caught'],
  ['b', 'a block line with an empty fallback, manifest default ""', { edit: swap('var(--box-weight, 500);', 'var(--box-weight,);'), properties: props.map((p) => (p.name === '--box-weight' ? { ...p, default: '' } : p)) }, 'PASSES'],
  ['b', 'a last block line without its semicolon', { edit: swap('--_box-opacity: var(--box-opacity, 0.45);\n  }', '--_box-opacity: var(--box-opacity, 0.45)\n  }') }, 'caught'],
  ['b', 'a nested rule in the block (CSS nesting)', { edit: swap('--_box-opacity: var(--box-opacity, 0.45);\n  }', '--_box-opacity: var(--box-opacity, 0.45);\n    &:hover { display: none; }\n  }') }, 'caught'],
  // (c)
  ['c', 'a public name declared in a nested rule (CSS nesting)', { edit: after('ui-box:hover { & { --box-gap: 1px; } }') }, 'PASSES'],
  ['c', 'a public name declared with upper case (--BOX-GAP is another property in CSS)', { edit: after('ui-box:hover { --BOX-GAP: 1px; }') }, 'caught'],
  // (c), (d) and base files of other components: not a case here, because `all` is the caller's list. See the text.css and toggle.css rows of s4-dry-run.mjs, which run the real wiring.
  // (d)
  ['d', 'a private name declared in a nested rule', { edit: after('ui-box:hover { & { --_box-gap: 1px; } }') }, 'PASSES'],
  ['d', 'a private name declared in @media', { edit: after('@media (min-width: 1px) { ui-box { --_box-gap: 1px; } }') }, 'caught'],
  ['d', 'a second bare-tag rule declares a private name', { edit: after('ui-box { --_box-extra: var(--box-extra, 1px); }') }, 'caught'],
  // (e)
  ['e', "a styling rule reads another component's private name", { edit: swap('gap: var(--_box-gap); padding', 'gap: var(--_box-lid-gap); padding') }, 'caught'],
  ['e', 'a styling rule reads a token inside a channel fallback', { edit: swap('var(--radius-start, var(--_box-radius))', 'var(--radius-start, var(--control-radius, 0.625em))') }, 'caught'],
  ['e', 'a styling rule reads a token in a nested rule', { edit: after('ui-box:hover { & { gap: var(--margin, 1px); } }') }, 'caught'],
  ['e', 'a styling rule reads an unknown custom property', { edit: swap('gap: var(--_box-gap); padding', 'gap: var(--whatever, 1px); padding') }, 'caught'],
  ['e', 'a styling rule in @media reads a token', { edit: after('@media (min-width: 1px) { ui-box { gap: var(--margin, 1px); } }') }, 'caught'],
  ['e', 'a rule outside @layer kit, after it, reads a token', { edit: (t) => t + 'ui-box { gap: var(--margin, 1px); }\n' }, 'caught'],
  // (f)
  ['f', 'a styling rule declares --pn', { edit: after('ui-box:hover { --pn: 1; }') }, 'caught'],
  ['f', 'a styling rule declares --radius-start (not join.css)', { edit: after('ui-box > * { --radius-start: 0px; }') }, 'caught'],
  ['f', 'a file named join.css declares --tw', { file: 'join/join.css', edit: after('ui-box > * { --tw: 1px; }') }, 'caught'],
  ['f', 'slider declares --tw off the bare tag', { id: 'slider', tag: 'ui-box', edit: after('ui-box:hover { --tw: 1px; }'), note: 'id slider, but its names are --_box-: expect other problems too' }, 'caught'],
  ['f', 'a custom property declared in a nested rule', { edit: after('ui-box:hover { & { --x: 1px; } }') }, 'PASSES'],
  ['f', 'a custom property registered with @property', { edit: after('@property --box-gap { syntax: "<length>"; inherits: true; initial-value: 0px; }') }, 'PASSES'],
  // (g)
  ['g', 'a wrong constant fallback in a block line (--border, 2px)', { edit: swap('var(--box-weight, 500);', 'var(--box-weight, var(--border, 2px));'), properties: props.map((p) => (p.name === '--box-weight' ? { ...p, default: 'var(--border, 2px)' } : p)) }, 'caught'],
  ['g', 'a wrong focus-ring fallback in a block line', { edit: swap('var(--focus-ring, 2px solid teal)', 'var(--focus-ring, 2px solid red)'), properties: props.map((p) => (p.name === '--box-ring' ? { ...p, default: 'var(--focus-ring, 2px solid red)' } : p)) }, 'caught'],
  ['g', 'a token read with no fallback in a block line', { edit: swap('var(--gutter, 0.4375em)', 'var(--gutter)'), properties: props.map((p) => (p.name === '--box-gap' ? { ...p, default: 'var(--gutter)' } : p)) }, 'caught'],
  ['g', "a block default reads another component's public name", { edit: swap('var(--box-weight, 500);', 'var(--box-weight, var(--button-bg, 500));'), properties: props.map((p) => (p.name === '--box-weight' ? { ...p, default: 'var(--button-bg, 500)' } : p)) }, 'caught'],
  ['g', 'a block default reads its own public name of another line', { edit: swap('var(--box-weight, 500);', 'var(--box-weight, var(--box-gap, 500));'), properties: props.map((p) => (p.name === '--box-weight' ? { ...p, default: 'var(--box-gap, 500)' } : p)) }, 'caught'],
  ['g', 'an em in upper case in a styling rule (0.5EM)', { edit: swap('padding: var(--_box-pad)', 'padding: 0.5EM') }, 'PASSES'],
  ['g', 'an em with an exponent in a styling rule (5e-1em)', { edit: swap('padding: var(--_box-pad)', 'padding: 5e-1em') }, 'caught'],
  ['g', 'a rem, an ex and a ch in a styling rule (not em: allowed by the letter)', { edit: swap('padding: var(--_box-pad)', 'padding: 1rem 1ex 1ch') }, 'PASSES'],
  ['g', 'an em in a base file', { base: [{ file: 'text/text.css', raw: baseCss.replace('cursor: pointer', 'padding: 0.5em') }] }, 'caught'],
  ['g', 'an em in a nested rule', { edit: after('ui-box:hover { & { padding: 0.5em; } }') }, 'caught'],
  // (h)
  ['h', 'opacity: .45 in a nested rule', { edit: after('ui-box:hover { & { opacity: 0.45; } }') }, 'PASSES'],
  ['h', 'OPACITY: 0.45 (upper-case property)', { edit: swap('opacity: var(--_box-opacity)', 'OPACITY: 0.45') }, 'caught'],
  ['h', 'opacity: 0.45 !important', { edit: swap('opacity: var(--_box-opacity)', 'opacity: 0.45 !important') }, 'caught'],
  ['h', 'a literal beside a private var: background: red var(--_box-dot-bg)… as color-mix', { edit: swap('background: var(--_box-dot-bg)', 'background: color-mix(in srgb, red 99%, var(--_box-dot-bg))') }, 'PASSES'],
  ['h', 'a literal with a channel fallback: opacity: var(--pn, 0.45)', { edit: swap('opacity: var(--_box-opacity)', 'opacity: var(--pn, 0.45)') }, 'PASSES'],
  ['h', 'border-top-left-radius: 50% (longhand, not on the list)', { edit: swap('border-radius: var(--_box-dot-radius)', 'border-top-left-radius: 50%') }, 'PASSES'],
  ['h', 'border: 1px solid red (shorthand, not on the list)', { edit: after('ui-box:hover { border: 1px solid red; }') }, 'PASSES'],
  ['h', 'font: 700 1px serif (shorthand, not on the list)', { edit: after('ui-box:hover { font: 700 1px serif; }') }, 'PASSES'],
  ['h', 'outline-color: red; fill: red; box-shadow (not on the list)', { edit: after('ui-box:hover { outline-color: red; fill: red; box-shadow: 0 0 0 2px red; }') }, 'PASSES'],
  ['h', 'color: red', { edit: swap('color: inherit', 'color: red') }, 'caught'],
  ['h', 'background: transparent', { edit: swap('background: var(--_box-dot-bg)', 'background: transparent') }, 'caught'],
  ['h', 'line-height: 1', { edit: after('ui-box:hover { line-height: 1; }') }, 'caught'],
  ['h', 'font-size: 0', { edit: after('ui-box:hover { font-size: 0; }') }, 'PASSES'],
  ['h', 'a look literal in the base file (rule h reads the own file only)', { base: [{ file: 'text/text.css', raw: baseCss.replace('cursor: pointer', 'opacity: 0.45') }] }, 'PASSES'],
  // (i)
  ['i', 'a base file reads VAR( --x )', { base: [{ file: 'text/text.css', raw: baseCss.replace('cursor: pointer', 'gap: VAR( --x )') }] }, 'caught'],
  ['i', 'a base file declares a custom property in a nested rule', { base: [{ file: 'text/text.css', raw: baseCss.replace('cursor: pointer', 'cursor: pointer; & { --x: 1px; }') }] }, 'PASSES'],
  // (j)
  ['j', 'manifest default differs only in white space', { properties: props.map((p) => (p.name === '--box-pad' ? { ...p, default: 'calc(var(--margin,  0.4375em)\n + var(--_box-gap))' } : p)) }, 'PASSES'],
  ['j', 'manifest default differs in case', { properties: props.map((p) => (p.name === '--box-bg' ? { ...p, default: 'var(--color-bench, White)' } : p)) }, 'caught'],
  ['j', 'manifest lists a name twice', { properties: [...props, props[0]] }, 'caught'],
  ['j', 'no properties in the manifest and an empty block', { properties: [], edit: (t) => t.replace(/\n    --_box-[^\n]*/g, '').replace(/\n  ui-box \{ display[\s\S]*?\n\}/, '\n  ui-box { display: flex; }\n}') }, 'PASSES'],
];

let off = 0;
for (const [rule, what, m, predicted] of cases) {
  let got;
  try { got = blockProblems(make(m)); } catch (e) { got = [`THROWS ${e.message}`]; }
  const verdict = got.length ? 'caught' : 'PASSES';
  if (verdict !== predicted) off++;
  console.log(`(${rule}) ${verdict.padEnd(6)} ${verdict === predicted ? ' ' : '!'} ${what}${got.length ? '\n             ' + got.map((p) => p.slice(0, 190)).join('\n             ') : ''}`);
}
console.log(`\n${cases.length} cases, ${off} not as predicted (marked !)`);
