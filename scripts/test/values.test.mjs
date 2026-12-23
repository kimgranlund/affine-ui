// tokens/values.js: every length at a font size. Expected values are typed here, or are the line in F each manifest states apart from its formula; the browser's own are kit/test/tokens.test.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenValues } from '../../tokens/values.js';
import { at } from '../fs.mjs';
import { tokenGroups } from '../build/tokens.mjs';

const groups = await tokenGroups();

test('the system\'s own lines, at any size', () => {
  for (const F of [10, 14, 16, 22, 13.5]) {
    const v = tokenValues(F);
    assert.deepEqual([v['--F'], v['--control-slot'], v['--control-height']], [F, 2 * F - 8, 4 * F - 26]);
  }
  assert.equal(tokenValues(14)['--control-margin-offset'], -1);
});
test('every token with a line in F stands on it above the floors, and no length is left out', () => {
  let held = 0;
  const lines = groups.flatMap((g) => g.derived).filter((d) => d.line && /^-?[\d.]*F?(?: [+-] [\d.]+)?$/.test(d.line));
  for (const F of [14, 17, 22]) {
    const v = tokenValues(F);
    for (const d of lines) {
      const [, a, f, sign, b] = /^(-?[\d.]*)(F?)(?: ([+-]) ([\d.]+))?$/.exec(d.line), want = (f ? (a === '' ? 1 : Number(a)) * F : Number(a)) + (b ? Number(`${sign}${b}`) : 0);
      assert.ok(Math.abs(v[d.name] - want) < 1e-9, `${d.name} at ${F}px: ${v[d.name]}, its line ${d.line} is ${want}`); held++;
    }
  }
  assert.ok(held > 150, `${held} read`);
  const v = tokenValues(14);
  for (const g of groups.filter((x) => !['color', 'materials', 'elevation', 'motion'].includes(x.id))) for (const d of g.derived) assert.ok(d.name in v || d.name === '--tiers-inner', `${d.name} is missing`);
  assert.ok(Object.values(v).every(Number.isFinite));
  assert.ok(!Object.keys(v).some((k) => /^--(color|materials|elevation|motion)-|-font-|-factor$/.test(k)));
});
test('a constant moves what derives from it; a design\'s theme, spacing and curvature do too, and its size and colours do not', () => {
  assert.equal(tokenValues(14, { '--control-mg': 1.2 })['--control-height'], 32);
  assert.equal(tokenValues(16, { '--control-slot-offset': '-6px' })['--control-slot'], 26);
  const plain = tokenValues(16), wide = tokenValues(16, { spacing: 2 });
  assert.equal(wide['--levels-surface-base'], 2 * plain['--levels-surface-base']);
  assert.equal(tokenValues(16, { curvature: 0 })['--radius-control'], 0);
  assert.equal(tokenValues(16, { '--tiers-base': 2 })['--page-margin'], 2 * plain['--page-margin']);
  assert.notDeepEqual(tokenValues(16, { theme: 'square-dense' }), plain);
  assert.deepEqual(tokenValues(16, { F: '20px', accent: '#0f766e', scheme: 'dark' }), plain);
  assert.deepEqual(tokenValues(16), plain, 'a call keeps nothing for the next');
});
test('what is no size or no constant throws, each fault named', () => {
  for (const size of ['14px', '14', 0, -1, NaN, Infinity, undefined, null]) assert.throws(() => tokenValues(size), TypeError);
  for (const c of [null, [], 'x']) assert.throws(() => tokenValues(14, c), TypeError);
  assert.throws(() => tokenValues(14, { '--control-height': '3px', '--control-border': '2em' }), /--control-height \(no such constant\)\n {2}--control-border \(/);
});
test('the package\'s copy gives the same', async () => {
  const { tokenValues: packed } = await import(at('dist/packages/tokens/values.js'));
  assert.deepEqual(packed(16, { theme: 'glass', curvature: 0.5 }), tokenValues(16, { theme: 'glass', curvature: 0.5 }));
});
