// check.mjs's section "conformance": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { at, read, components, patterns } from '../lib.mjs';
import { fails, section, check, same } from './shared.mjs';

export default async function run(S) {
  const { FROZEN, diskFs, esb, list, memoryFs, minified, stringsOf, stripComments } = S;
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
}
