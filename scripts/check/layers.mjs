// check.mjs's section "layers": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { stripJs } from '../strip.mjs';
import { section, check } from './shared.mjs';

export default async function run(S) {
  const { budgetLines, cssRules, diskFs, layerData, layerLines, line1, linkPages, linkProblems, list, memoryFs, stripComments } = S;
// ---- layers: patterns, blocks and shells (docs/loops/layers/plan.md, L1), from their registries; then each rule proved on a fixture ----
section('layers');
for (const l of await layerLines(diskFs, layerData)) check(l.ok, l.what, l.detail);
{
  // Each layer rule proved on a fixture world, in memory, through the same functions as the repo: a pattern with a script (note), a block that uses a component and the pattern (x), a shell with a private component (y, y-bar), a page that uses them.
  // The world passes as written; each fault below changes it and must print its own problem; each commented-out form of an import, and a skipped CONTEXT.md, must stay green.
  const lines = (n) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join('\n') + '\n';
  const files = {
    'kit/core/element.js': 'export class UIElement extends HTMLElement {}\nexport function define(tag, c) { customElements.define(tag, c); }\n',
    'kit/core/note.js': "export function openNote(el) { return el.localName; }\n// export function closeNote() {}\n",
    'kit/components/button/button.define.js': "globalThis.button = 1;\n",
    'kit/components/card/card.define.js': "globalThis.card = 1;\n",
    'kit/patterns/note/note.manifest.ts': 'export default {};\n',
    'kit/patterns/note/note.css': '/* a fixture */\n@layer kit {\n  /* tokens */\n  aside.note {\n    --_pattern-note-gap: var(--pattern-note-gap, var(--control-gutter, 0.4375em));\n  }\n  aside.note { display: grid; gap: var(--_pattern-note-gap); }\n  aside.note > [data-part="title"] { font-weight: inherit; }\n  :root:has(aside.note:modal) { overflow: hidden; }\n}\n',
    'kit/blocks/x/x.manifest.ts': 'export default {};\n',
    'kit/blocks/x/x.js': "import { UIElement } from '../../core/element.js';\nimport { openNote } from '../../core/note.js';\n// import '../../components/card/card.define.js';\nconst probe = 'var(--control-margin) 3px'; // a block may read and print token values\nconst sel = '#x ui-card, ui-card[open]'; const ok = '<ui-button>Go</ui-button>'; // '<ui-card>' in a comment writes nothing\nconst re = /<ui-card>/g;\nexport class BlockX extends UIElement { connected() { openNote(this); return probe; } }\n",
    'kit/blocks/x/x.define.js': "// @ts-check\n/** Registers <block-x>. */\nimport { define } from '../../core/element.js';\nimport '../../components/button/button.define.js';\nimport { BlockX } from './x.js';\ndefine('block-x', BlockX);\n",
    'kit/blocks/x/x.css': '@layer kit {\n  block-x { display: contents; } /* 3px */\n}\n',
    'kit/blocks/x/CONTEXT.md': lines(60),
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
    'node_modules/pkg/CONTEXT.md': lines(61),
    '.claude/worktrees/other/kit/CONTEXT.md': lines(61),
  };
  const base = { properties: [], tokens: [], colors: [], props: [], children: [], events: [], states: [], provides: [], consumes: [], a11y: { role: null, name: '', keys: [] }, example: '', notes: [], summary: '' };
  const button = list.find((c) => c.id === 'button'), card = list.find((c) => c.id === 'card');
  const world = () => ({
    components: [button, card],
    patterns: [{ ...base, id: 'note', element: 'aside', selector: 'aside.note', css: 'note.css', script: 'kit/core/note.js', exports: [{ name: 'openNote', signature: 'openNote(el) → string' }], tokens: ['--control-gutter'], properties: [{ name: '--pattern-note-gap', default: 'var(--control-gutter, 0.4375em)' }] }],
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
      .map(([how, lit]) => [`a block class writing a tag its uses lack, as ${how}`, edit('kit/blocks/x/x.js', "const probe = 'var(--control-margin) 3px';", `const probe = 'var(--control-margin) 3px'; const more = ${lit};`), null, 'x.js writes <ui-card>, which is not in uses.components']),
    ['uses naming a pattern whose script the define file does not bundle', edit('kit/blocks/x/x.js', "import { openNote } from '../../core/note.js';\n", "// import { openNote } from '../../core/note.js';\nconst openNote = (el) => el;\n"), null, 'uses names the pattern note and kit/blocks/x/x.define.js does not bundle its script kit/core/note.js'],
    ['private naming a component the define file does not bundle', edit('kit/shells/y/y.define.js', "import './components/bar/bar.define.js';\n", ''), null, 'private: only in the first: none; only in the second: bar (first: what kit/shells/y/y.define.js bundles'],
    ['private naming a component whose define file only a comment imports', edit('kit/shells/y/y.define.js', "import './components/bar/bar.define.js';\n", "// import './components/bar/bar.define.js';\n"), null, 'private: only in the first: none; only in the second: bar (first: what kit/shells/y/y.define.js bundles'],
    ['private not naming a private component its define file bundles', null, (d) => { d.shells[0].private = []; }, "the manifest's private and kit/shells/y/components/registry.ts differ"],
    ['a pattern script missing an export', null, (d) => { d.patterns[0].exports.push({ name: 'closeNote', signature: '' }); }, 'kit/core/note.js does not export closeNote'],
    ['a pattern selector that is not its element', null, (d) => { d.patterns[0].selector = 'div.note'; }, 'selector div.note does not start at its element aside'],
    ['a pattern rule that does not start at its selector', edit('kit/patterns/note/note.css', 'aside.note > [data-part', 'aside.notes > [data-part'), null, 'the selector `aside.notes > [data-part="title"]` does not start at aside.note'],
    ...['html:has(aside.note:modal)', ':root:has(aside.note)', ':root:has(aside.notes:modal)', ':root:has(aside.note:modal) p', ':root'].map((sel) => [`a pattern rule that starts at the root by another selector than its open modal's, ${sel}`, edit('kit/patterns/note/note.css', ':root:has(aside.note:modal)', sel), null, `the selector \`${sel}\` does not start at aside.note`]),
    ...[['a type selector', 'aside.note > ui-button { color: inherit; }'], ['an upper-case type selector', 'aside.note > UI-BUTTON { color: inherit; }'], ['a selector inside :is()', 'aside.note :is(ui-button, b) { color: inherit; }'], ['a second selector of a list', 'aside.note > b, aside.note > ui-button { color: inherit; }']]
      .map(([how, rule]) => [`a pattern stylesheet styling a component its uses lack, by ${how} (code rubric L4)`, edit('kit/patterns/note/note.css', '\n}\n', `\n  ${rule}\n}\n`), null, 'note.css styles <ui-button> and uses.components does not name button']),
    ['a pattern uses naming a component its stylesheet does not style', null, (d) => { d.patterns[0].uses = { components: ['card'] }; }, 'uses.components names card, which note.css styles in no selector'],
    ['a pattern stylesheet styling a tag no registry holds', edit('kit/patterns/note/note.css', '\n}\n', '\n  aside.note > ui-nope { color: inherit; }\n}\n'), null, 'note.css styles <ui-nope>, which kit/components/registry.ts does not hold'],
    ['a pattern uses with a patterns list', null, (d) => { d.patterns[0].uses = { components: [], patterns: ['note'] }; }, 'uses must be { components: [ids] }'],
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
    ['a token read with no properties listed', edit('kit/shells/y/y.css', 'flex: 1;', 'flex: 1; padding: var(--control-margin, 0.4375em);'), null, 'reads tokens (--control-margin) and the manifest lists no properties'],
    ['a token read with no properties listed, through a CSS escape in its name', edit('kit/shells/y/y.css', 'flex: 1;', 'flex: 1; padding: var(--\\63 ontrol-margin, 0.4375em);'), null, 'reads tokens (--control-margin) and the manifest lists no properties'],
    ['a shell class reading a token', edit('kit/shells/y/y.js', 'export class ShellY extends UIElement {}', "export class ShellY extends UIElement { connected() { this.style.gap = 'var(--control-margin)'; } }"), null, 'y.js reads a token in script'],
    ['a 4px in a private class', edit('kit/shells/y/components/bar/bar.js', '{}', "{ connected() { this.style.width = '4px'; } }"), null, 'a 4px literal in bar.js'],
    ['a shadow root in a block', edit('kit/blocks/x/x.js', 'connected() {', 'connected() { this.attachShadow({ mode: "open" });'), null, 'uses a shadow root or a slot'],
    ['a nested CONTEXT.md of 61 lines', add('kit/blocks/x/CONTEXT.md', lines(61)), null, 'kit/blocks/x/CONTEXT.md: 61 of 60 lines'],
    ['a nested INDEX.md of 61 lines', add('kit/blocks/x/INDEX.md', lines(61)), null, 'kit/blocks/x/INDEX.md: 61 of 60 lines'],
    ['a root AGENTS.md of 61 lines', add('AGENTS.md', lines(61)), null, 'AGENTS.md: 61 of 60 lines'],
    ['a skill\'s briefs.md of 61 lines', (m) => { m['.claude/skills/z/SKILL.md'] = 'x\n'; m['.claude/skills/z/briefs.md'] = lines(61); }, null, '.claude/skills/z/briefs.md: 61 of 60 lines'],
    ['a briefs.md line of 71 words', (m) => { m['.claude/skills/z/SKILL.md'] = 'x\n'; m['.claude/skills/z/briefs.md'] = 'w '.repeat(71) + '\n'; }, null, '.claude/skills/z/briefs.md: 1 of 60 lines: 1 line(s) over 70 words'],
    ['a docs/loops/README.md of 61 lines', add('docs/loops/README.md', lines(61)), null, 'docs/loops/README.md: 61 of 60 lines'],
    ['a page using shell-y without linking its private CSS', edit(html, '<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">\n', ''), null, 'demo/y.html uses shell-y and does not link kit/shells/y/components/bar/bar.css'],
    ['a page using block-x without linking a component it uses', edit(html, '<link rel="stylesheet" href="../kit/components/button/button.css">\n', ''), null, 'demo/y.html uses block-x and does not link kit/components/button/button.css'],
    ['a page linking a component it uses for print alone', edit(html, '<link rel="stylesheet" href="../kit/components/button/button.css">', '<link rel="stylesheet" href="../kit/components/button/button.css" media="print">'), null, 'demo/y.html uses block-x and does not link kit/components/button/button.css'],
    ['a page linking a shell before its private CSS', edit(html, '<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">\n<link rel="stylesheet" href="../kit/shells/y/y.css">', '<link rel="stylesheet" href="../kit/shells/y/y.css">\n<link rel="stylesheet" href="../kit/shells/y/components/bar/bar.css">'), null, 'demo/y.html links kit/shells/y/components/bar/bar.css after kit/shells/y/y.css'],
    ['a page using the pattern without linking it', edit(html, '<link rel="stylesheet" href="../kit/patterns/note/note.css">\n', ''), null, 'demo/y.html uses the pattern aside.note and does not link kit/patterns/note/note.css'],
  ];
  const problems = [];
  // What a page or stylesheet may write and stay green: a stylesheet link in single quotes, one only in an HTML comment (not a second link) and a @keyframes step (no selector).
  const single = { ...files }; single[html] = single[html].replaceAll(/<link rel="stylesheet" href="([^"]*)">/g, "<link rel='stylesheet' href='$1'>");
  const commented = { ...files }; commented[html] += '<!-- <link rel="stylesheet" href="../kit/blocks/x/x.css"> -->\n';
  const screen = { ...files }; screen[html] = screen[html].replace('<link rel="stylesheet" href="../kit/components/button/button.css">', '<link rel="stylesheet" href="../kit/components/button/button.css" media="screen">');
  const framed = { ...files }; framed['kit/blocks/x/x.css'] = framed['kit/blocks/x/x.css'].replace('\n}\n', '\n  @keyframes x-turn { from { opacity: 0; } 50% { opacity: 1; } to { opacity: 0; } }\n}\n');
  for (const [what, map] of [['single-quoted links', single], ['a link only in a comment', commented], ['a link for the screen (media="screen")', screen], ['@keyframes in a block stylesheet', framed]]) {
    const got = await run(map, world()).catch((e) => [`threw: ${line1(e)}`]);
    if (got.length || Object.keys(files).every((k) => map[k] === files[k])) problems.push(`${what}: expected a changed fixture and no problem, got ${got.join(' | ') || 'no change'}`);
  }
  const clean = await run({ ...files }, world()).catch((e) => [`threw: ${line1(e)}`]);
  if (clean.length) problems.push(`the fixture itself fails: ${clean.join(' | ')}`);
  for (const [what, change, data, want] of faults) {
    const map = { ...files }, d = world();
    try { change?.(map); data?.(d); } catch (e) { problems.push(`${what}: ${line1(e)}`); continue; }
    const got = await run(map, d).catch((e) => [`threw: ${line1(e)}`]);
    if (!got.some((p) => p.includes(want))) problems.push(`${what}: expected "${want}", got ${got.length ? got.join(' | ') : 'no problem'}`);
  }
  // D188: a block names a pattern for its CSS alone, with no import and no call of its script: green on both sides of the manifest.
  {
    const map = { ...files }; edit('kit/blocks/x/x.js', "import { openNote } from '../../core/note.js';\n", '')(map); edit('kit/blocks/x/x.js', 'openNote(this); ', '')(map);
    const cssOnly = await run(map, world()).catch((e) => [`threw: ${line1(e)}`]);
    if (cssOnly.length) problems.push(`a block that names a pattern for its CSS alone (no import, no call) is refused: ${cssOnly.join(' | ')}`);
    const named = world(); named.blocks[0].uses.patterns = [];
    const unnamed = await run(map, named).catch((e) => [`threw: ${line1(e)}`]);
    if (unnamed.length) problems.push(`a block that uses no pattern script and names none is refused: ${unnamed.join(' | ')}`);
  }
  // Code rubric L4: a ui- tag only in a comment or an attribute value is styled by no selector, so a pattern that declares none stays green; one that declares the tag it styles is green too.
  {
    const quiet = { ...files }; edit('kit/patterns/note/note.css', '\n}\n', '\n  /* aside.note > ui-button { color: inherit; } */\n  aside.note > [data-part="ui-button"] { font-weight: inherit; }\n}\n')(quiet);
    const got = await run(quiet, world()).catch((e) => [`threw: ${line1(e)}`]);
    if (got.length) problems.push(`a pattern naming ui- only in a comment or an attribute value is refused: ${got.join(' | ')}`);
    const styled = { ...files }; edit('kit/patterns/note/note.css', '\n}\n', '\n  aside.note > ui-button { color: inherit; }\n}\n')(styled);
    const d = world(); d.patterns[0].uses = { components: ['button'] };
    const ok = await run(styled, d).catch((e) => [`threw: ${line1(e)}`]);
    if (ok.length) problems.push(`a pattern that names the component it styles is refused: ${ok.join(' | ')}`);
  }
  // The line names no count: a fault added later does not rename it.
  check(!problems.length, 'layers: the block, shell and pattern rules catch each fault in their fixtures', problems.join('; '));
}
{
  // The architecture review's K3, L2, L3, K5 and K6 (docs/code-rubric.md; L-373), on the source of kit/blocks, kit/shells, kit/components and kit/patterns. Each rule is a function of { path: source }, so a fixture goes through it as the tree does.
  // A listed exception is a count and a reason; the grounding line fails when the tree holds fewer than listed, so a fixed site leaves the list.
  const HELD = 'the one timer or frame of the class: its promise is hold()-ed, so settled waits for it, and a cancel ends it';
  const K3_OPEN = {
    'kit/blocks/composer/composer.js': { count: 3, why: 'submit does not bubble, so a form around the block hears no submit, and tool and stop are not cancelable (their manifest events say so); this.emit bubbles, composes and is cancelable' },
    'kit/blocks/transcript/transcript.js': { count: 1, why: 'end is not cancelable (its manifest event says so); this.emit is cancelable' },
    'kit/blocks/command/command.js': { count: 1, why: 'command is not cancelable (its manifest event says so); this.emit is cancelable' },
  };
  const L2_OPEN = {
    'kit/blocks/index/block-index.js': { setTimeout: 1, requestAnimationFrame: 1, why: `#later, ${HELD}` },
    'kit/blocks/transcript/transcript.js': { setTimeout: 1, requestAnimationFrame: 1, why: `#later, ${HELD}` },
    'kit/blocks/trigger/trigger.js': { setTimeout: 1, why: `#later, ${HELD}` },
  };
  const K5_OPEN = {
    'kit/blocks/index/block-index.js': { 'checkVisibility({ visibilityProperty': 1, why: 'tabStops lists the Tab stops of the preview, not the items of a keyed container (its page-wide drawn is drawnOnPage since L-405)' },
    'kit/components/list/list.js': { 'checkVisibility({ visibilityProperty': 1, why: 'the list reads the boxes of its own rows to follow the end, not the items of a keyed container' },
    'kit/components/tabs/tabs.js': { 'disabledOf declared': 1, why: "a tab's disabled is read from the attribute, because a member the page has not defined yet has no property (the comment above it in tabs.js)" },
  };
  const OWN = { k3: K3_OPEN, l2: L2_OPEN, k5: K5_OPEN };
  const RE = { 'new CustomEvent': /\bnew CustomEvent\b/g, setTimeout: /\bsetTimeout\b/g, requestAnimationFrame: /\brequestAnimationFrame\b/g, 'getClientRects().length': /\.getClientRects\(\)\.length/g, 'checkVisibility({ visibilityProperty': /\bcheckVisibility\(\{\s*visibilityProperty/g, 'disabledOf declared': /\b(?:const|function)\s+disabledOf\b/g };
  const count = (src, re) => (src.match(re) ?? []).length;
  /** Every problem the rules find in `files` (path to source, comments still in: they are stripped here); `own` the exception lists. */
  const wiringProblems = (files, own = OWN) => {
    const out = [];
    for (const [path, raw] of Object.entries(files)) {
      const src = stripJs(raw), isClass = /^kit\/(blocks|shells)\//.test(path);
      const allowed = (table, key) => table[path]?.[key] ?? 0;
      // K3: a custom event goes through this.emit (composed, cancelable, bubbling as every kit event is).
      if (/^kit\/(blocks|shells|components)\//.test(path)) { const n = count(src, RE['new CustomEvent']); if (n > (own.k3[path]?.count ?? 0)) out.push(`[K3] ${path}: ${n} new CustomEvent where this.emit is the kit's one way to fire an event (K3)`); }
      // L2 and L3: a block or shell class wires through this.listen, this.effect, this.observe and hold(), and draws through a view.
      if (isClass) {
        for (const [what, re] of [['addEventListener', /\baddEventListener\b/g], ['new MutationObserver', /\bnew MutationObserver\b/g], ['a disconnected() method', /^\s*disconnected\s*\(/gm]]) if (count(src, re)) out.push(`[L2] ${path}: ${what}: wire through this.listen, this.effect or this.observe, and end with an effect's cleanup, not a disconnected() (L2)`);
        for (const what of ['setTimeout', 'requestAnimationFrame']) { const n = count(src, RE[what]); if (n > allowed(own.l2, what)) out.push(`[L2] ${path}: ${n} ${what}, ${allowed(own.l2, what)} listed: a timer or a frame escapes settled; hold() the promise it ends (L2)`); }
        if (count(src, /\bcreateElement\b/g)) out.push(`[L3] ${path}: createElement in the class: a block draws its markup through a view, h() mounted from <id>.view.js (L3)`);
      }
      // K5 and K6: the primitives of kit/core are not written again (drawnIn, itemsOf, disabledOf, reveal, topModal).
      if (!/^kit\/core\//.test(path)) {
        if (/\bdialog:modal\b/.test(src)) out.push(`[K5] ${path}: dialog:modal read by hand: topModal(doc) in kit/core/modal.js is the one reading (K5)`);
        if (/\binZone\b/.test(src)) out.push(`[K5] ${path}: its own inZone: core/popup.js owns the hover zone (K5)`);
        for (const what of ['getClientRects().length', 'checkVisibility({ visibilityProperty', 'disabledOf declared']) { const n = count(src, RE[what]); if (n > allowed(own.k5, what)) out.push(`[K5] ${path}: ${n} ${what}, ${allowed(own.k5, what)} listed: an item is drawn and enabled by drawnIn, itemsOf and disabledOf in kit/core/roving.js (K5, K6)`); }
        if (/^\s*#drawn\s*\(/m.test(src) && !/import\s*\{[^}]*\bdrawnIn\b[^}]*\}\s*from\s*'\.\.\/\.\.\/core\/roving\.js'/.test(raw)) out.push(`[K6] ${path}: a #drawn that does not call drawnIn from core/roving.js (K6)`);
        if (/^\s*#reveal\s*\(/m.test(src) && !/import\s*\{[^}]*\breveal\b[^}]*\}\s*from\s*'\.\.\/\.\.\/core\/fit\.js'/.test(raw)) out.push(`[K5] ${path}: a #reveal that does not call reveal from core/fit.js (K5)`);
      }
    }
    return out;
  };
  /** The exceptions the tree no longer needs, or that give no reason, one problem each. */
  const unusedExceptions = (files, own = OWN) => {
    const out = [];
    for (const [path, e] of Object.entries(own.k3)) { if (!e.why) out.push(`${path}: K3 gives no reason`); if (count(stripJs(files[path] ?? ''), RE['new CustomEvent']) < e.count) out.push(`${path}: K3 lists ${e.count} and the file holds fewer`); }
    for (const [name, table] of [['L2', own.l2], ['K5', own.k5]]) for (const [path, e] of Object.entries(table)) {
      if (!e.why) out.push(`${path}: ${name} gives no reason`);
      for (const [k, n] of Object.entries(e)) if (k !== 'why' && count(stripJs(files[path] ?? ''), RE[k]) < n) out.push(`${path}: ${name} lists ${n} ${k} and the file holds fewer`);
    }
    return out;
  };
  const tree = {};
  const walk = async (dir) => {
    for (const f of await diskFs.files(dir)) if (f.endsWith('.js') && !/\.(define|view)\.js$/.test(f)) tree[`${dir}/${f}`] = await diskFs.read(`${dir}/${f}`);
    for (const d of await diskFs.dirs(dir)) await walk(`${dir}/${d}`);
  };
  for (const top of ['kit/blocks', 'kit/shells', 'kit/components', 'kit/patterns']) await walk(top);
  const found = wiringProblems(tree);
  const of = (tags) => found.filter((p) => tags.some((t) => p.startsWith(`[${t}]`))).map((p) => p.replace(/^\[\w+\] /, ''));
  const rules = [['K3', ['K3'], 'no custom event is built by hand in kit/blocks, kit/shells or kit/components beyond its listed sites: this.emit is the one way to fire an event'], ['L2', ['L2'], 'no block or shell class wires an addEventListener, a MutationObserver, a disconnected(), a timer or a frame by hand beyond its listed, held sites: this.listen, this.effect, this.observe and hold()'], ['L3', ['L3'], 'no block or shell class draws with createElement: a view and h() draw'], ['K5/K6', ['K5', 'K6'], 'no dialog:modal read, own inZone, #reveal or #drawn that skips kit/core, and no hand-written drawn test beyond its listed sites, outside kit/core']];
  for (const [name, tags, what] of rules) check(!of(tags).length, `layers: ${name}: ${what}`, of(tags).join('; '));
  const stale = unusedExceptions(tree);
  check(!stale.length, 'layers: each site the K3, L2 and K5 lists leave open is still in the tree, with its reason (a fixed one leaves the list)', stale.join('; '));
  {
    const clean = { 'kit/blocks/x/x.js': "class X { connected() { this.listen(this, 'click', () => this.emit('x')); } }\n" };
    const fixtures = {
      K3: { faults: [['a raw CustomEvent in a block', { 'kit/blocks/x/x.js': "this.dispatchEvent(new CustomEvent('x'))" }], ['a raw CustomEvent in a component', { 'kit/components/y/y.js': "el.dispatchEvent(new CustomEvent('x'))" }]], passes: [['a CustomEvent only in a comment', { 'kit/components/y/y.js': "// new CustomEvent('x')" }]] },
      L2: { faults: [['an addEventListener in a block', { 'kit/blocks/x/x.js': "win.addEventListener('scroll', f)" }], ['an addEventListener in a shell', { 'kit/shells/z/z.js': "win.addEventListener('scroll', f)" }], ['a MutationObserver', { 'kit/blocks/x/x.js': 'new MutationObserver(f)' }], ['a disconnected()', { 'kit/blocks/x/x.js': 'class X {\n  disconnected() { this.a = 1; }\n}' }], ['a setTimeout', { 'kit/blocks/x/x.js': 'setTimeout(f)' }], ['a requestAnimationFrame', { 'kit/blocks/x/x.js': 'requestAnimationFrame(f)' }]], passes: [['listeners in a comment', { 'kit/blocks/x/x.js': '/* addEventListener setTimeout */' }], ['a listener in a component', { 'kit/components/y/y.js': "el.addEventListener('x', f)" }]] },
      L3: { faults: [['a createElement in a block class', { 'kit/blocks/x/x.js': "doc.createElement('p')" }], ['a createElement in a shell class', { 'kit/shells/z/z.js': "doc.createElement('p')" }]], passes: [['a createElement in a component', { 'kit/components/y/y.js': "document.createElement('p')" }]] },
      'K5/K6': { faults: [['a dialog:modal read', { 'kit/components/y/y.js': "doc.querySelector('dialog:modal')" }], ['a hand-written drawn test', { 'kit/components/y/y.js': '(el) => el.getClientRects().length > 0' }], ['a local disabledOf', { 'kit/components/y/y.js': 'const disabledOf = (el) => el.disabled' }], ['a #reveal that scrolls by hand', { 'kit/components/y/y.js': 'class Y {\n  #reveal(o) { o.scrollIntoView(); }\n}' }], ['a #drawn that skips core', { 'kit/components/y/y.js': 'class Y {\n  #drawn() { return []; }\n}' }]], passes: [['a #reveal that calls core', { 'kit/components/y/y.js': "import { reveal } from '../../core/fit.js';\nclass Y {\n  #reveal(o) { reveal(o, {}); }\n}" }], ['a #drawn that calls core', { 'kit/components/y/y.js': "import { roving, drawnIn } from '../../core/roving.js';\nclass Y {\n  #drawn() { return []; }\n}" }], ['a drawn test in kit/core', { 'kit/core/roving.js': 'el.getClientRects().length; dialog:modal' }]] },
    };
    for (const [name, { faults, passes }] of Object.entries(fixtures)) {
      const wrong = [];
      const tags = name.split('/');
      const mine = (f) => wiringProblems(f).filter((p) => tags.some((t) => p.startsWith(`[${t}]`)));
      if (mine(clean).length) wrong.push('a clean block');
      for (const [what, f] of faults) if (!mine(f).length) wrong.push(`${what} passed`);
      for (const [what, f] of passes) if (mine(f).length) wrong.push(`${what} refused`);
      if (name === 'K3') {
        const open = { k3: { 'kit/blocks/x/x.js': { count: 1, why: 'r' } }, l2: {}, k5: {} };
        if (wiringProblems({ 'kit/blocks/x/x.js': "new CustomEvent('a')" }, open).length) wrong.push('a listed CustomEvent refused');
        if (!wiringProblems({ 'kit/blocks/x/x.js': "new CustomEvent('a'); new CustomEvent('b')" }, open).length) wrong.push('a second CustomEvent beside a listed one passed');
        if (!unusedExceptions({ 'kit/blocks/x/x.js': 'class X {}' }, open).some((p) => /holds fewer/.test(p))) wrong.push('a listed site that is gone stayed on the list');
        if (!unusedExceptions({ 'kit/blocks/x/x.js': "new CustomEvent('a')" }, { k3: { 'kit/blocks/x/x.js': { count: 1 } }, l2: {}, k5: {} }).some((p) => /no reason/.test(p))) wrong.push('an exception with no reason passed');
      }
      check(!wrong.length, `layers: the ${name} rule refuses ${faults.map((x) => x[0]).join(', ')} and passes ${passes.map((x) => x[0]).join(', ')}, on fixtures`, 'not as expected: ' + wrong.join(', '));
    }
  }
}
{
  // The architecture review's L1 (docs/code-rubric.md; L-374): a pattern, block or shell sets a component's part only through the component's public custom properties, so no rule of its stylesheet that sets a property reaches inside a component (`ui-x > [data-part]`, `ui-x > span`, `ui-x svg`). A rule that declares only custom properties is the way in and is never flagged.
  // A site that stays is a count and a reason, as K3_OPEN's; the grounding line fails when the tree holds fewer than listed, so a replaced site leaves the list.
  const L1_OPEN = {
    'kit/patterns/trace/trace.css': { count: 3, why: "a step's row and detail are laid out by the pattern: the summary is a flex line of icon, name and time and the panel a column its own content fills, and the disclosure has no layout property to name (a display or a flex is a mode, not a length)" },
    'kit/blocks/command/command.css': { count: 5, why: "the palette turns the combobox's popover list into an inline list under the field (position, inset, margin and surface reset) and draws no chevron: a layout mode that no public custom property of the combobox names" },
    'kit/blocks/composer/composer.css': { count: 3, why: "the block's own markup inside a component's author children (a menu item's description, the effort popover's row and its slider): unmarked content of the component, not a part it draws" },
    'kit/blocks/nav-menu/nav-menu.css': { count: 5, why: "the bar turns the disclosure's panel into a dropdown (position, anchoring, the popup surface's box and look) and styles the links the block put in it: a layout mode, and the block's own content" },
  };
  /** Splits at the top level only: outside parentheses and brackets, at each character `re` matches. */
  const splitTop = (text, re) => { const out = []; let depth = 0, from = 0; for (let k = 0; k <= text.length; k++) { const ch = text[k]; if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--; if (k === text.length || (!depth && re.test(ch))) { out.push(text.slice(from, k)); from = k + 1; } } return out.map((x) => x.trim()).filter(Boolean); };
  /** The selectors, by path, of the rules in `sheets` (path to CSS) that set a property inside a component: a compound that is a component's tag with another compound after it. `tags` are the components' tags. */
  const reachSites = (sheets, tags) => {
    const out = {};
    for (const [path, css] of Object.entries(sheets)) for (const r of cssRules(stripComments(css))) {
      if (r.property || !r.decls.some(([name]) => !name.startsWith('--'))) continue;
      for (const sel of splitTop(r.selector, /,/)) {
        const compounds = splitTop(sel, /[\s>+~]/);
        const at = compounds.findIndex((c) => tags.some((t) => c.startsWith(t) && !/^[\w-]/.test(c.slice(t.length))));
        if (at >= 0 && at < compounds.length - 1) (out[path] ??= []).push(sel);
      }
    }
    return out;
  };
  const reachProblems = (sheets, tags, open = L1_OPEN) => {
    const sites = reachSites(sheets, tags), out = [];
    for (const [path, list] of Object.entries(sites)) if (list.length > (open[path]?.count ?? 0)) out.push(`${path}: ${list.length} selector(s) reach into a component, ${open[path]?.count ?? 0} listed: set the component's public custom property on its tag, or add a property to the component (L1). First: \`${list[0]}\``);
    return out;
  };
  const staleSites = (sheets, tags, open = L1_OPEN) => {
    const sites = reachSites(sheets, tags), out = [];
    for (const [path, e] of Object.entries(open)) { if (!e.why) out.push(`${path}: L1 gives no reason`); if ((sites[path]?.length ?? 0) < e.count) out.push(`${path}: L1 lists ${e.count} and the file holds ${sites[path]?.length ?? 0}`); }
    return out;
  };
  const sheets = {};
  for (const layer of ['patterns', 'blocks', 'shells']) for (const d of await diskFs.dirs(`kit/${layer}`)) { const path = `kit/${layer}/${d}/${d}.css`, css = await diskFs.read(path); if (css !== null) sheets[path] = css; }
  const tags = list.map((c) => c.tag);
  const reach = reachProblems(sheets, tags);
  check(!reach.length, 'layers: L1: no pattern, block or shell stylesheet sets a property on a part inside a component beyond its listed sites: a component is restyled through its public custom properties', reach.join('; '));
  const gone = staleSites(sheets, tags);
  check(!gone.length, 'layers: each site the L1 list leaves open is still in the tree, with its reason (a replaced one leaves the list)', gone.join('; '));
  {
    const T = ['ui-x'], f = (css, path = 'kit/patterns/p/p.css') => ({ [path]: css });
    const faults = [
      ['a part by data-part', f('@layer kit { div.p > ui-x > [data-part="y"] { padding: 0; } }')],
      ['a child by tag', f('@layer kit { ui-x > span { color: red; } }')],
      ['a descendant', f('@layer kit { ui-x svg { width: 1px; } }')],
      ['one of a list', f('@layer kit { div.p, ui-x > b { margin: 0; } }')],
      ['a multi-line list', f('@layer kit {\n  div.p,\n  div.p > ui-x > [data-part="y"] { margin: 0; }\n}')],
      ['a nested rule', f('@layer kit { ui-x { & > [data-part="y"] { width: 1px; } } }')],
      ['a rule in a media query', f('@layer kit { @media (hover: hover) { ui-x > i { color: red; } } }')],
      ['a shell', f('@layer kit { shell-s ui-x > i { color: red; } }', 'kit/shells/s/s.css')],
      ['a block, beside a custom property', f('@layer kit { ui-x > i { --x-gap: 1px; color: red; } }', 'kit/blocks/b/b.css')],
    ];
    const passes = [
      ['custom properties only, on a part', f('@layer kit { ui-x > [data-part="y"] { --x-gap: 1px; } }')],
      ['custom properties only, on the tag', f('@layer kit { div.p > ui-x { --x-gap: 1px; } }')],
      ['the tag as the subject', f('@layer kit { div.p > ui-x { margin: 0; } ui-x:hover { padding: 0; } ui-x[open]::before { content: ""; } }')],
      ['a component inside :has() or :not()', f('@layer kit { div.p:has(> ui-x > span) > b:not(ui-x i) { margin: 0; } }')],
      ['a tag that only starts with the component\'s', f('@layer kit { ui-xylophone > b { margin: 0; } }')],
      ['the selector in a comment', f('/* ui-x > i { margin: 0; } */\n@layer kit { div.p { margin: 0; } }')],
      ['a name that only holds the tag', f('@layer kit { div.ui-x > b { margin: 0; } }')],
    ];
    const wrong = [];
    for (const [what, sheet] of faults) if (!reachProblems(sheet, T, {}).length) wrong.push(`${what} passed`);
    for (const [what, sheet] of passes) if (reachProblems(sheet, T, {}).length) wrong.push(`${what} refused`);
    const one = f('@layer kit { ui-x > i { color: red; } }'), two = f('@layer kit { ui-x > i { color: red; } ui-x > b { color: red; } }'), p = 'kit/patterns/p/p.css';
    if (reachProblems(one, T, { [p]: { count: 1, why: 'r' } }).length) wrong.push('a listed site refused');
    if (!reachProblems(two, T, { [p]: { count: 1, why: 'r' } }).length) wrong.push('a second site beside a listed one passed');
    if (!staleSites(f('@layer kit { div.p { margin: 0; } }'), T, { [p]: { count: 1, why: 'r' } }).some((x) => /holds 0/.test(x))) wrong.push('a listed site that is gone stayed on the list');
    if (!staleSites(one, T, { [p]: { count: 1 } }).some((x) => /no reason/.test(x))) wrong.push('an exception with no reason passed');
    check(!wrong.length, `layers: the L1 rule refuses ${faults.map((x) => x[0]).join(', ')} and passes ${passes.map((x) => x[0]).join(', ')}, on fixtures`, 'not as expected: ' + wrong.join(', '));
  }
}
}
