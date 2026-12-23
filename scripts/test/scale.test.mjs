// tokens/scale.js: a scale from one color. The color maths here is the test's own (CSS Color 4's matrices through XYZ), so a slip in the module's is seen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { colorScale, hexOf, scaleCss } from '../../tokens/scale.js';
import { colorSource } from '../build/colour.mjs';

const mul = (m, v) => m.map((r) => r.reduce((s, x, i) => s + x * v[i], 0));
const parse = (css) => /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(css).slice(1).map(Number);
const xyz = ([L, C, h]) => {
  const t = (h * Math.PI) / 180;
  const lms = mul([[1, 0.3963377773761749, 0.2158037573099136], [1, -0.1055613458156586, -0.0638541728258133], [1, -0.0894841775298119, -1.2914855480194092]], [L, C * Math.cos(t), C * Math.sin(t)]);
  return mul([[1.2268798758459243, -0.5578149944602171, 0.2813910456659647], [-0.0405757452148008, 1.112286803280317, -0.0717110580655164], [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816]], lms.map((x) => x ** 3));
};
const p3 = (lch) => mul([[2.493496911941425, -0.9313836179191239, -0.40271078445071684], [-0.8294889695615747, 1.7626640603183463, 0.023624685841943577], [0.03584583024378447, -0.07617238926804182, 0.9568845240076872]], xyz(lch));
const srgb = (lch) => mul([[3.2409699419045226, -1.537383177570094, -0.4986107602930034], [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559], [0.05563007969699366, -0.20397695888897652, 1.0569715142428786]], xyz(lch)).map((x) => Math.min(1, Math.max(0, x))).map((x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
const hex = (lch) => `#${srgb(lch).map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
/** Too dark to stand on the dark ground, so the dark scheme lightens it. */
const DEEP = '#0b5563';
const COLORS = ['#0f766e', '#e5484d', '#7c3aed', '#16a34a', '#d97706', '#2563eb', '#db2777', DEEP, '#6b7280'];
const STEPS = Array.from({ length: 12 }, (_, i) => i + 1);

test('step 9 is the color itself, in both schemes', () => {
  for (const c of COLORS) for (const scheme of c === DEEP ? ['light'] : ['light', 'dark']) assert.equal(hex(parse(colorScale(c)[scheme][9])), c, `${c} ${scheme}`);
});
test('a color that would vanish into the page keeps its hue and takes another lightness, in that scheme alone', () => {
  assert.ok(parse(colorScale(DEEP).dark[9])[0] > 0.48, colorScale(DEEP).dark[9]);
  const pale = colorScale('#fef9c3'), night = colorScale('#0b1020');
  assert.ok(parse(pale.light[9])[0] < 0.92 && hex(parse(pale.dark[9])) === '#fef9c3', JSON.stringify([pale.light[9], pale.dark[9]]));
  assert.ok(parse(night.dark[9])[0] > 0.4 && hex(parse(night.light[9])) === '#0b1020', JSON.stringify([night.light[9], night.dark[9]]));
});
test('every step is inside Display P3 and has its alpha, and nothing else is given', () => {
  for (const c of [...COLORS, '#00ff00', '#ff00ff', '#ffff00', '#000000', '#ffffff']) for (const neutral of [false, true]) for (const [scheme, s] of Object.entries(colorScale(c, { neutral }))) {
    assert.deepEqual(Object.keys(s).sort(), [...STEPS.map(String), ...STEPS.map((i) => `a${i}`), 'contrast'].sort());
    for (const i of STEPS) assert.ok(p3(parse(s[i])).every((x) => x > -0.002 && x < 1.002), `${c} ${scheme} ${i}: ${p3(parse(s[i]))}`);
    assert.match(s.contrast, /^(white|black)$/);
  }
});
test('an alpha step laid on the scheme\'s ground is its step', () => {
  const ground = { light: 235 / 255, dark: 29.5 / 255 };
  for (const c of COLORS) for (const [scheme, s] of Object.entries(colorScale(c))) for (const i of STEPS) {
    const [r, g, b, a] = /^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+) \/ ([\d.]+)\)$/.exec(s[`a${i}`]).slice(1).map(Number), want = srgb(parse(s[i]));
    [r, g, b].forEach((x, k) => assert.ok(Math.abs(x * a + ground[scheme] * (1 - a) - want[k]) < 1.5 / 255, `${c} ${scheme} a${i}`));
  }
});
test('text steps stand off the ground: 1 to 8 move one way, 12 is past 11', () => {
  for (const c of COLORS) { const { light, dark } = colorScale(c), L = (s, i) => parse(s[i])[0]; for (let i = 2; i <= 8; i++) { assert.ok(L(light, i) < L(light, i - 1), `${c} light ${i}`); assert.ok(L(dark, i) > L(dark, i - 1), `${c} dark ${i}`); } assert.ok(L(light, 12) < L(light, 11) && L(dark, 12) > L(dark, 11), c); }
});
test('a source family\'s own step 9 gives that family back', async () => {
  const src = await colorSource();
  for (const id of ['blue', 'violet', 'red', 'green']) {
    const own = (i, m) => parse(src[id].steps[i][m].css), from = hexOf(own(9, 'light'));
    const s = colorScale(from).light;
    for (const i of STEPS) assert.ok(Math.abs(parse(s[i])[0] - own(i, 'light')[0]) < 0.02, `${id} ${i}: ${s[i]} against ${own(i, 'light')}`);
  }
});
test('a neutral stays grey whatever color tints it', () => {
  for (const c of COLORS) for (const s of Object.values(colorScale(c, { neutral: true }))) for (const i of STEPS) assert.ok(parse(s[i])[1] <= 0.06, `${c} ${i}: ${s[i]}`);
});
test('#rgb is #rrggbb; anything else throws, and so does a name that is no scale\'s', () => {
  assert.deepEqual(colorScale('#07c'), colorScale('#0077cc'));
  for (const bad of ['teal', '0f766e', '#0f766', '#0f766eff', '', null, undefined, 5]) assert.throws(() => colorScale(/** @type {any} */ (bad)), TypeError, String(bad));
  assert.throws(() => scaleCss('a;} body{', colorScale('#07c')), TypeError);
});
test('scaleCss sets every name the system reads of a scale', async () => {
  const css = scaleCss('accent', colorScale('#0f766e'));
  const names = [...css.matchAll(/^ {2}(--[\w-]+): light-dark\(/gm)].map((m) => m[1]).sort();
  const { colorDefaults } = await import('../build/colour.mjs');
  assert.deepEqual(names, Object.keys(colorDefaults(await colorSource())).filter((n) => n.startsWith('--color-accent-')).sort());
});
