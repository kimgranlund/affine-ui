// tokens/design.js and the command over it: what a design may hold, what wins, and the stylesheet it makes. Expected values are typed here or made by the parts it is built from.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { STEPS, designConstants, designSystem, kindOf } from '../../tokens/design.js';
import { elevationCasts } from '../../tokens/elevation/casts.js';
import { colorScale, scaleCss } from '../../tokens/scale.js';
import { at, read } from '../fs.mjs';
import { tokenGroups } from '../build/tokens.mjs';
import { THEMES } from '../build/themes.mjs';

const groups = await tokenGroups();
const sys = designSystem({ constants: designConstants(groups), palettes: await read('tokens/tokens.palettes.css'), themes: await Promise.all(THEMES.map(async (t) => ({ id: t.id, css: await read(`tokens/tokens.theme-${t.id}.css`) }))) });
/** The declarations of the theme's root rule, by name, and the whole text. */
const made = (object) => {
  const { design, faults } = sys.read(object), css = sys.css(design, 'mine', 'made by a test');
  assert.deepEqual(faults, []);
  const root = css.slice(css.indexOf(':root[data-affine-theme="mine"] {'));
  return { css, root: new Map([...root.slice(0, root.indexOf('\n}')).matchAll(/^ {2}([\w-]+): (.+);$/gm)].map((m) => [m[1], m[2]])) };
};
const faultsOf = (object) => sys.read(object).faults;
const decls = (css) => [...css.matchAll(/^ {2}(--[\w-]+): (.+);$/gm)].map((m) => [m[1], m[2]]).sort();

test('only what was set is written, and the font size always', () => {
  assert.deepEqual([...made({ F: 16 }).root], [['font-size', '16px']]);
  assert.deepEqual([...made({ '--control-margin-offset': '-3px', '--control-border': '1px' }).root], [['font-size', '14px'], ['--control-margin-offset', '-3px']]);
});
test('a color is its whole scale, as colorScale and scaleCss give it; a family is its own steps', async () => {
  const own = (object, scale) => [...made(object).root].filter(([k]) => k.startsWith(`--color-${scale}-`)).sort();
  assert.deepEqual(own({ accent: '#07C' }, 'accent'), decls(scaleCss('accent', colorScale('#0077cc'))));
  assert.deepEqual(own({ neutral: '#a16207' }, 'neutral'), decls(scaleCss('neutral', colorScale('#a16207', { neutral: true }))));
  const palette = await read('tokens/tokens.palettes.css'), teal = own({ accent: 'teal' }, 'accent');
  assert.equal(teal.length, STEPS.length);
  for (const [k, v] of teal.filter(([k]) => !k.endsWith('contrast'))) assert.ok(palette.includes(`--teal-${k.slice(15)}: ${v};`), k);
});
test('spacing and curvature set their constants, and a constant wins over them, whatever the order', () => {
  const r = made({ spacing: 2, curvature: 0.5 }).root;
  assert.deepEqual(['--levels-surface-factor', '--page-factor', '--radius-slope', '--radius-offset'].map((k) => r.get(k)), ['2', '2', '0.5', '-3px']);
  assert.equal(made({ '--radius-offset': '-9px', curvature: 0.5 }).root.get('--radius-offset'), '-9px');
});
test('a base theme is written out whole: its values, faces and material; the design wins, and a value moved back to the default is no declaration', () => {
  for (const t of THEMES) {
    const { css, root } = made({ theme: t.id });
    for (const [k, o] of Object.entries(t.constants ?? {})) assert.equal(root.get(k), o.value, `${t.id} ${k}`);
    assert.equal(css.includes('--color-accent-9'), !!t.colour?.accent, t.id);
    assert.equal(css.includes(`data-material="${t.material}"`), t.material !== 'flat', t.id);
    assert.equal(/@import|font-family/.test(css), !!t.faces, t.id);
    assert.ok(!css.replace(/^\/\*[\s\S]*?\*\//, '').includes(`"${t.id}"`), `${t.id}: a rule keeps the base theme's name`);
  }
  const t = THEMES.find((x) => Object.keys(x.constants ?? {}).length), [name] = Object.keys(t.constants);
  assert.ok(!made({ theme: t.id, [name]: sys.defaults.get(name) }).root.has(name));
});
test('a moved shadow constant writes every cast again, as the build does, on each scope', () => {
  const eg = groups.find((g) => g.id === 'elevation').constants.map((c) => (c.name === '--elevation-ratio' ? { ...c, default: '3' } : c));
  const { css } = made({ '--elevation-ratio': 3 }), rule = css.slice(css.indexOf(':root[data-affine-theme="mine"], :root[data-affine-theme="mine"] .scope, :root[data-affine-theme="mine"] ui-tier {'));
  assert.deepEqual(decls(rule), elevationCasts(eg).filter((c) => c.name !== '--elevation-h0').map((c) => [c.name, c.formula]).sort());
  assert.ok(!made({ F: 20 }).css.includes('.scope'));
});
test('the header names the root\'s attributes and holds the design, which reads back as itself and cannot end the comment', () => {
  const name = [...sys.kinds.keys()].find((k) => sys.defaults.get(k).includes('sans-serif')); // whichever constant holds a font list
  const { css } = made({ F: '18px', scheme: 'dark', theme: 'glass', accent: '#0f766e', spacing: 1.5, [name]: '"A*/b", serif' });
  assert.match(css, /<html data-affine-theme="mine" data-material="[\w-]+" data-theme="dark">/);
  const header = css.slice(0, css.indexOf('*/')), line = header.split('\n').at(-1).trim();
  assert.equal(made(JSON.parse(line)).css, css);
});
test('what does not fit is named, each by its key, and the rest is read', () => {
  const bad = { F: '99px', scheme: 'dim', theme: 'none', accent: 'tealish', neutral: 'red', spacing: 0.7, curvature: '', '--color-accent-9': '#fff', '--control-height': '3px', '--control-border': '2em', '--elevation-h1-keys': 1.5, constructor: 1 };
  assert.deepEqual(faultsOf(bad).map((f) => f.split(' ')[0]), Object.keys(bad));
  assert.equal(sys.read({ ...bad, success: 'jade' }).design.colors.get('success'), 'jade');
  for (const no of [null, [], 'x', 3]) assert.throws(() => sys.read(no), /an object/);
});
test('every default and every theme\'s value is one its constant takes; text that could leave its declaration is not', () => {
  for (const [name, value] of sys.defaults) { assert.equal(kindOf(name, value).test(value), '', name); for (const t of sys.themes) if (t.values.has(name)) assert.equal(kindOf(name, value).test(t.values.get(name)), '', `${t.id} ${name}`); }
  const face = kindOf('--x-font', 'Inter, sans-serif'), ease = kindOf('--x-easing', 'ease');
  for (const v of ['Inter', '"IBM Plex Mono", ui-monospace, monospace', "'A', serif", 'IBM Plex Sans, system-ui']) assert.equal(face.test(v), '', v);
  for (const v of ['', 'a; b', 'a } b', 'var(--x)', '"open', 'a,,b', 'url(x)', 'a /* b', '"a{b"', '12px']) assert.notEqual(face.test(v), '', v);
  for (const v of ['ease-out', 'cubic-bezier(0.2, 0, 0, 1.4)', 'steps(4, jump-end)', 'linear(0, 0.5 20%, 1)']) assert.equal(ease.test(v), '', v);
  for (const v of ['', 'fast', 'cubic-bezier(2, 0, 0, 1)', 'cubic-bezier(0, 0, 1)', 'steps(0)', 'ease; x', 'var(--e)']) assert.notEqual(ease.test(v), '', v);
});
test('themeCss, in the repo and in the package, writes the same file with no page and no file read, and throws what the command says', async () => {
  const { version } = JSON.parse(await read('package.json'));
  const imports = async (f) => [...(await read(`dist/packages/tokens/${f}`)).matchAll(/^import .*from\s*["']([^"']+)["'];/gm)].map((m) => m[1]).sort();
  assert.deepEqual([await imports('theme.js'), await imports('design.js')], [['./design.js', './theme.data.js'], ['./scale.js']]);
  for (const file of ['tokens/theme.js', 'dist/packages/tokens/theme.js']) {
    const { themeCss, themeAttributes } = await import(at(file));
    for (const object of [{ F: 16, accent: '#0f766e', neutral: 'sage', curvature: 0.5, '--elevation-ratio': 3 }, { critical: 'ruby' }, ...THEMES.map((t) => ({ theme: t.id, spacing: 2, scheme: 'dark' }))]) {
      const css = themeCss(object);
      assert.equal(css.replace(`written by themeCss (@affine-ui/tokens ${version})`, 'made by a test'), made(object).css, file);
      assert.ok(css.includes(`<html ${Object.entries(themeAttributes(object)).map(([k, v]) => `${k}="${v}"`).join(' ')}>`), file);
    }
    assert.ok(themeCss({ F: 16 }, { id: 'ours' }).includes(':root[data-affine-theme="ours"] {'));
    assert.deepEqual(themeAttributes({ theme: 'glass', scheme: 'dark' }, { id: 'ours' }), { 'data-affine-theme': 'ours', 'data-material': THEMES.find((t) => t.id === 'glass').material, 'data-theme': 'dark' });
    for (const make of [themeCss, themeAttributes]) for (const [object, id, says] of [[{ accent: 'tealish', '--no': 1 }, 'mine', /accent \(use[\s\S]*--no \(no such/], [{}, 'mine', /empty/], [{ F: 16 }, 'glass', /has this name/], [{ F: 16 }, 'No Good', /small letters/], [{ F: 16 }, '', /small letters/], [null, 'mine', /an object/], [[{ F: 16 }], 'mine', /an object/], ['{"F":16}', 'mine', /an object/]]) assert.throws(() => make(object, { id }), says);
  }
});
test('the command in the package writes the same file, and refuses with nothing written', () => {
  const dir = mkdtempSync(join(tmpdir(), 'affine-design-')), file = join(dir, 'design.json');
  const run = (object, id = 'mine') => { writeFileSync(file, JSON.stringify(object)); const r = spawnSync(process.execPath, [at('dist/packages/tokens/bin/theme.mjs'), file, ...(id ? ['--id', id] : [])], { encoding: 'utf8' }); return { status: r.status, out: r.stdout, err: r.stderr }; };
  try {
    for (const object of [{ F: 16, accent: '#0f766e', neutral: 'sage', curvature: 0.5, '--elevation-ratio': 3 }, ...THEMES.map((t) => ({ theme: t.id, spacing: 2 }))]) {
      const r = run(object);
      assert.equal(r.status, 0, r.err);
      assert.equal(r.out.replace(/written by affine-ui-theme \(@affine-ui\/tokens [\d.]+\)/, 'made by a test'), made(object).css);
    }
    for (const [object, id, says] of [[{ accent: 'tealish', '--no': 1 }, 'mine', /accent \(use[\s\S]*--no \(no such/], [{}, 'mine', /empty/], [{ F: 16 }, 'glass', /has this name/], [{ F: 16 }, 'No Good', /small letters/], [{ F: 16 }, '', /give the theme an id/], [[{ F: 16 }], 'mine', /not a jig change set/], [{ $schema: 'jig.changeset/1' }, 'mine', /not a jig change set/]]) {
      const r = run(object, id);
      assert.ok(r.status === 1 && !r.out && says.test(r.err), `${JSON.stringify(object)} ${id}: exit ${r.status} ${r.err}`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('linked geometry: the design, its CSS header and linked jig exports round-trip through the package CLI', async () => {
  const { themeCss, themeAttributes } = await import(at('dist/packages/tokens/theme.js'));
  const { newDesign } = await import(at('dist/packages/tokens/theme.js'));
  const design = { F: '16px', profile: 'linked', heightSteps: 10, spacing: 1.25, curvature: 0.5, radiusUnits: 5, partGapUnits: 3, textPadding: 'thirds', toolbarGapUnits: 1 };
  assert.equal(themeAttributes(newDesign())['data-profile'], 'linked');
  assert.deepEqual(sys.json(sys.read({ F: 16 }).design), { F: '16px' });
  assert.deepEqual(themeAttributes(design), { 'data-affine-theme': 'mine', 'data-profile': 'linked' });
  const header = (css) => JSON.parse(css.split('*/')[0].split('\n').at(-1).trim());
  const css = themeCss(design);
  assert.deepEqual(header(css), design);
  assert.equal(themeCss(header(css)), css);
  assert.match(css, /--layout-factor: 1.25;/);
  assert.match(css, /--control-radius-units: 5;/);
  assert.match(css, /\.scope\[data-affine-spacing="toolbar"\] \{\s+--control-part-gap-units: 1;/);
  for (const bad of [{ heightSteps: 11 }, { spacing: 2 }, { layoutFactor: 0 }, { partGapUnits: -1 }, { toolbarGapUnits: '2px' }, { textPadding: 'auto' }, { corner: 'constructor' }, { profile: 'latest' }]) {
    assert.throws(() => themeCss({ profile: 'linked', ...bad }), /design holds/);
  }
  const dir = mkdtempSync(join(tmpdir(), 'affine-linked-')), file = join(dir, 'design.json');
  const { version } = JSON.parse(await read('package.json'));
  const linked = { $schema: 'jig.changeset/1', base: { version }, changes: [], overrides: [], context: { profile: 'linked', fontSize: 16, theme: 'affine', spacing: { heightSteps: 10, thirds: 1, toolbarGapUnits: 3 } } };
  try {
    for (const input of [design, linked]) {
      writeFileSync(file, JSON.stringify(input));
      const result = spawnSync(process.execPath, [at('dist/packages/tokens/bin/theme.mjs'), file, '--id', 'mine'], { encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(header(result.stdout).heightSteps, 10);
      assert.equal(header(result.stdout).toolbarGapUnits, input === linked ? 3 : 1);
      assert.equal(themeCss(header(result.stdout)), result.stdout.replace('written by affine-ui-theme', 'written by themeCss'));
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
