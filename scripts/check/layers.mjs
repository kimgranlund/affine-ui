// check.mjs's section "layers": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { at, read, root } from '../fs.mjs';
import { components, patterns, blocks, shells } from '../build/registries.mjs';
import { fails, section, check, same } from './shared.mjs';

export default async function run(S) {
  const { budgetLines, diskFs, layerData, layerLines, line1, linkPages, linkProblems, list, memoryFs } = S;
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
}
