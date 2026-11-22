// Review probe, S2 of the token-blocks loop: the wiring in scripts/check.mjs (the `marked` switch, the own/base split, `every`) on a real stylesheet.
// node s4-dry-run.mjs <worktree>
// It writes ui-button's stylesheet and manifest `properties` as the plan's S4 describes them, runs `node scripts/check.mjs --static`, then applies one variation at a time.
// Every run ends with `git checkout -- kit` in the worktree. The generated pages inline the kit's CSS, so their "is current" lines go red in every run here: they are filtered out.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const tree = process.argv[2];
if (!tree) { console.error('usage: node s4-dry-run.mjs <worktree>'); process.exit(2); }
const P = (f) => join(tree, f);
const get = (f) => readFileSync(P(f), 'utf8');
const put = (f, t) => writeFileSync(P(f), t);
const restore = () => spawnSync('git', ['checkout', '--', 'kit'], { cwd: tree });

const tokens = [
  ['height', 'var(--control-height, 2.375em)'],
  ['padding-inline', 'calc(var(--text-edge, 0.875em) - var(--border, 1px))'],
  ['gap', 'calc(var(--gutter, 0.4375em) + var(--margin, 0.4375em))'],
  ['icon-margin', 'calc(-1 * var(--margin, 0.4375em))'],
  ['radius', 'var(--control-radius, 0.625em)'],
  ['border-width', 'var(--border, 1px)'],
  ['border-color', 'var(--color-edge, lightslategray)'],
  ['bg', 'var(--color-bench, white)'],
  ['fg', 'var(--color-ink, black)'],
  ['focus-ring', 'var(--focus-ring, 2px solid teal)'],
  ['sm-min-width', 'var(--nested-height, calc(24em / 14))'],
  ['sm-font-size', 'var(--text-label, 0.875em)'],
  ['primary-bg', 'var(--color-accent, teal)'],
  ['primary-border-color', 'var(--color-accent, teal)'],
  ['primary-fg', 'var(--color-on-accent, white)'],
  ['quiet-bg', 'transparent'],
  ['quiet-border-color', 'transparent'],
  ['pressed-bg', 'var(--color-tint, gainsboro)'],
  ['pressed-border-color', 'var(--color-ink, black)'],
  ['quiet-pressed-bg', 'transparent'],
  ['quiet-pressed-fg', 'var(--color-ink, black)'],
  ['sm-height', 'var(--nested-height, calc(24em / 14))'],
  ['sm-padding-inline', 'var(--margin, 0.5em)'],
  ['sm-gap', 'calc(var(--gutter, 0.5em) / 2 + var(--margin, 0.5em))'],
  ['sm-radius', 'var(--nested-radius, calc(3em / 14))'],
  ['sm-icon-margin', 'calc(-1 * var(--margin, 0.5em))'],
  ['sm-icon-box-size', 'var(--nested-height, calc(24em / 14))'],
  ['sm-icon-glyph-size', 'var(--text-label, 1em)'],
  ['font-weight', '500'],
  ['line-height', '1'],
  ['focus-offset', '2px'],
  ['disabled-opacity', '0.45'],
];
const css = `/* <ui-button>: H tall; text two margins from an edge, an icon box one.
   Source of this component's look. Contract: button.manifest.ts. A page links this file, after its base's; see kit/CLAUDE.md. */

/* CSS cannot see a text node, so the button never learns which child is at an edge. */
@layer kit {
  /* tokens */
  ui-button {
${tokens.map(([r, d]) => `    --_button-${r}: var(--button-${r}, ${d});`).join('\n')}
  }
  ui-button { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; vertical-align: middle;
    gap: var(--_button-gap); height: var(--_button-height); padding-inline: var(--_button-padding-inline);
    border: var(--_button-border-width) solid var(--_button-border-color);
    border-radius: var(--radius-start, var(--_button-radius)) var(--radius-end, var(--_button-radius)) var(--radius-end, var(--_button-radius)) var(--radius-start, var(--_button-radius));
    background: var(--_button-bg); color: var(--_button-fg); font-weight: var(--_button-font-weight); line-height: var(--_button-line-height); white-space: nowrap; cursor: pointer;
    -webkit-user-select: none; user-select: none; flex-shrink: 0; }
  ui-button[hidden], ui-button > [data-part="submit"] { display: none !important; }
  ui-button > ui-icon { margin-inline: var(--_button-icon-margin); }
  ui-button[variant="primary"] { background: var(--_button-primary-bg); border-color: var(--_button-primary-border-color); color: var(--_button-primary-fg); }
  ui-button[variant="quiet"] { background: var(--_button-quiet-bg); border-color: var(--_button-quiet-border-color); }
  ui-button[aria-pressed="true"] { background: var(--_button-pressed-bg); border-color: var(--_button-pressed-border-color); }
  ui-button[variant="quiet"][aria-pressed="true"] { background: var(--_button-quiet-pressed-bg); color: var(--_button-quiet-pressed-fg); }
  ui-button[size="sm"] { height: var(--_button-sm-height); padding-inline: var(--_button-sm-padding-inline); gap: var(--_button-sm-gap);
    min-width: var(--_button-sm-min-width); font-size: var(--_button-sm-font-size); border-radius: var(--_button-sm-radius); }
  ui-button[size="sm"] > ui-icon { margin-inline: var(--_button-sm-icon-margin); width: var(--_button-sm-icon-box-size); height: var(--_button-sm-icon-box-size); }
  ui-button[size="sm"] > ui-icon > svg { width: var(--_button-sm-icon-glyph-size); height: var(--_button-sm-icon-glyph-size); }
  ui-button:focus-visible { outline: var(--_button-focus-ring); outline-offset: var(--_button-focus-offset); }
  ui-button:state(disabled) { opacity: var(--_button-disabled-opacity); cursor: default; }
}
`;
const BUTTON = 'kit/components/button/button.css', MANIFEST = 'kit/components/button/button.manifest.ts';
const manifest0 = get(MANIFEST);
const manifest = manifest0.replace(/  properties: \[[\s\S]*?\n  \],\n/, `  properties: [\n${tokens.map(([r, d]) => `    { name: "--button-${r}", default: ${JSON.stringify(d)} },`).join('\n')}\n  ],\n`);
if (manifest === manifest0) throw new Error('could not rewrite the manifest properties');
const edit = (f, from, to) => { const t = get(f), out = t.replace(from, to); if (out === t) throw new Error(`edit changed nothing in ${f}: ${from}`); put(f, out); };
const s4 = () => { put(BUTTON, css); put(MANIFEST, manifest); };

// [what, set-up after S4's files are written (or instead of them), what the reviewer predicted for the lines shown]
const runs = [
  ['S4 as the plan describes it', () => {}, 'both kit/button lines pass; 69 static lines'],
  ["S4's own break: `--button-bg` declared in a styling rule", () => edit(BUTTON, 'ui-button[variant="quiet"] { background', 'ui-button[variant="quiet"] { --button-bg: red; background'), 'block line FAIL, rule (c)'],
  ['the marker written `/* Tokens */`', () => edit(BUTTON, '/* tokens */', '/* Tokens */'), 'no block line at all; kit/button passes on the old rules'],
  ['the marker written `/* Tokens */`, and `opacity: 0.45; color: red` in a styling rule', () => { edit(BUTTON, '/* tokens */', '/* Tokens */'); edit(BUTTON, 'opacity: var(--_button-disabled-opacity)', 'opacity: 0.45; color: red'); }, 'passes: no token-block rule runs'],
  ["card.css (another component's own sheet) declares --button-bg", () => edit('kit/components/card/card.css', 'ui-card[hidden]', 'ui-card > ui-button { --button-bg: red; }\n  ui-card[hidden]'), 'block line FAIL, rule (c)'],
  ["card.css declares --_button-bg", () => edit('kit/components/card/card.css', 'ui-card[hidden]', 'ui-card > ui-button { --_button-bg: red; }\n  ui-card[hidden]'), 'block line FAIL, rule (d)'],
  ["text/text.css (a base file, not the button's) declares --button-bg", () => edit('kit/components/text/text.css', '@layer kit {', '@layer kit {\n  ui-input ui-button { --button-bg: red; }'), 'PASSES: `every` holds own sheets only'],
  ["toggle/toggle.css (a base file, not the button's) declares --_button-bg and --button-bg", () => edit('kit/components/toggle/toggle.css', '@layer kit {', '@layer kit {\n  ui-checkbox ui-button { --_button-bg: red; --button-bg: red; }'), 'PASSES: `every` holds own sheets only'],
  ['`margin-inline: -1em` and `padding: 0.5EM` in a button styling rule', () => edit(BUTTON, 'ui-button > ui-icon { margin-inline: var(--_button-icon-margin); }', 'ui-button > ui-icon { margin-inline: -1em; padding: 0.5EM; }'), 'PASSES: emIn misses a minus sign and upper case'],
  ['`margin-inline: -0.5em` in a button styling rule', () => edit(BUTTON, 'ui-button > ui-icon { margin-inline: var(--_button-icon-margin); }', 'ui-button > ui-icon { margin-inline: -0.5em; }'), 'block line FAIL (the regexp finds "5em")'],
  ['`border: 1px solid red` in a button styling rule', () => edit(BUTTON, 'border: var(--_button-border-width) solid var(--_button-border-color);', 'border: 1px solid red;'), 'PASSES: `border` is not on the look list'],
  ['a manifest default changed (--button-font-weight 600)', () => edit(MANIFEST, '{ name: "--button-font-weight", default: "500" }', '{ name: "--button-font-weight", default: "600" }'), 'block line FAIL, rule (j)'],
  ['a block line removed (--_button-line-height), its styling read kept', () => edit(BUTTON, /\n    --_button-line-height:[^\n]*/, ''), 'block line FAIL, rules (e) and (j)'],
  ['a token read in a button styling rule', () => edit(BUTTON, 'gap: var(--_button-gap);', 'gap: var(--gutter, 0.4375em);'), 'block line FAIL, rule (e)'],
  ['a 3px literal in a button styling rule (the manifest line on a marked sheet)', () => edit(BUTTON, 'white-space: nowrap;', 'white-space: nowrap; margin: 3px;'), 'kit/button manifest line FAIL (px), block line pass'],
  ['a block default reads a token the manifest does not list (--slot)', () => { edit(BUTTON, '--_button-line-height: var(--button-line-height, 1);', '--_button-line-height: var(--button-line-height, var(--slot, 1.5em));'); edit(MANIFEST, '{ name: "--button-line-height", default: "1" }', '{ name: "--button-line-height", default: "var(--slot, 1.5em)" }'); }, 'kit/button manifest line FAIL (tokens), block line pass'],
  ['the base slice: checkbox.css given the marker (not converted), toggle.css given `--x: 1px`', () => { edit('kit/components/checkbox/checkbox.css', '@layer kit {\n  ui-checkbox {', '@layer kit {\n  /* tokens */\n  ui-checkbox {'); edit('kit/components/toggle/toggle.css', 'cursor: pointer;', 'cursor: pointer; --x: 1px;'); }, 'kit/checkbox block line FAIL and names toggle/toggle.css'],
];

try {
  for (const [what, setUp, predicted] of runs) {
    restore(); s4(); setUp();
    const run = spawnSync(process.execPath, ['scripts/check.mjs', '--static'], { cwd: tree, encoding: 'utf8' });
    const lines = (run.stdout + run.stderr).split('\n');
    const passes = lines.filter((l) => l.startsWith('pass')).length;
    const fails = lines.filter((l) => l.startsWith('FAIL') && !/is current/.test(l));
    console.log(`\n== ${what}\n   predicted: ${predicted}\n   static: ${passes} pass, ${fails.length} FAIL besides the stale generated pages (exit ${run.status})`);
    lines.forEach((l, i) => { if (/kit\/(button|checkbox|card)[:]/.test(l) || (l.startsWith('FAIL') && !/is current/.test(l))) console.log('   ' + l + (l.startsWith('FAIL') ? '\n      ' + lines[i + 1].trim().slice(0, 600) : '')); });
  }
} finally { restore(); }
