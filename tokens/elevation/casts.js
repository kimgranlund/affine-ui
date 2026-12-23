// The elevation casts, worked out from the group's constants: the build (scripts/theme.mjs) bakes them into the stylesheets, and tokens/design.js writes them for a design whose shadows moved.
// Not in the package: `affine-ui-theme` carries it.
/**
 * The elevation group's casts (L-061, D82), after massimo-v4's packages/ui/src/shadows.ts: generated from the group's constants (`constants`, the manifest's, which `check` holds to elevation.css), never typed.
 * q = unit-share x M. A cast at height h (scale s, N key layers) is a contact layer, drop contact-drop x q, blur contact-blur x q, alpha contact / (1 + s), then key layers k = 1 to N,
 * drop y_k = 2s x q x ratio^(k - N), blur blur x y_k, spread -spread x y_k, alpha budget x (1 - decay) x decay^(k - 1) / (1 - decay^N), so the key alphas sum to the budget at every height.
 * A recess (inset-1, inset-2) is N inset layers, drop s x q x ratio^(k - N), blur blur x y_k, no spread, from the inset budget and decay. Every alpha is a light-dark() pair over the scheme's shade.
 * A length is `calc(<coefficient> * var(--control-margin))`; a coefficient and an alpha are printed at CAST_DIGITS significant digits (L-064): a shadow is paint and may be fractional (D82), and a double's own shortest form prints float noise (0.39999999999999997 for 0.4).
 *  Seven is the least that leaves every length coefficient as the formula gives it (0.03515625, 9/256, has seven), so only the alphas lose digits.
 * Returns derived entries `{ name, formula, note, layers }`, h0 to h5 then the insets; `layers` is the layer count a browser reads back. Throws on a missing or malformed constant.
 */
/** The significant digits a cast prints each number at (L-064, D82). */
export const CAST_DIGITS = 7;
export function elevationCasts(constants) {
  const c = Object.fromEntries(constants.map((k) => [k.name.replace(/^--elevation-/, ''), k.default]));
  const num = (key) => { const v = Number(c[key]); if (c[key] === undefined || !Number.isFinite(v)) throw new Error(`the elevation group has no number --elevation-${key}`); return v; };
  const shade = (scheme) => { const m = /^rgb\((\d+) (\d+) (\d+)\)$/.exec(c[`${scheme}-shade`] ?? ''); if (!m) throw new Error(`--elevation-${scheme}-shade is not rgb(r g b)`); return `${m[1]} ${m[2]} ${m[3]}`; };
  const keysOf = (key) => { const n = num(key); if (!Number.isInteger(n) || n < 1) throw new Error(`--elevation-${key} is not a whole count of layers`); return n; };
  const share = num('unit-share'), ratio = num('ratio'), blur = num('blur'), spread = num('spread');
  const fig = (x) => Number(x.toPrecision(CAST_DIGITS));
  const len = (k) => (k === 0 ? '0' : `calc(${fig(k)} * var(--control-margin))`);
  const color = (a) => `light-dark(rgb(${shade('light')} / ${fig(a.light)}), rgb(${shade('dark')} / ${fig(a.dark)}))`;
  const layer = (inset, y, b, sp, a) => `${inset ? 'inset ' : ''}0 ${len(y)} ${len(b)} ${len(sp)} ${color(a)}`;
  const series = (scheme, budget, decay, n) => Array.from({ length: n }, (_, i) => (num(`${scheme}-${budget}`) * (1 - num(`${scheme}-${decay}`)) * num(`${scheme}-${decay}`) ** i) / (1 - num(`${scheme}-${decay}`) ** n));
  const out = [{ name: '--elevation-h0', formula: 'none', note: 'h0 casts no shadow', layers: 0 }];
  for (const h of ['h1', 'h2', 'h3', 'h4', 'h5']) {
    const s = num(`${h}-scale`), n = keysOf(`${h}-keys`);
    const light = series('light', 'budget', 'decay', n), dark = series('dark', 'budget', 'decay', n);
    const layers = [layer(false, share * num('contact-drop'), share * num('contact-blur'), 0, { light: num('light-contact') / (1 + s), dark: num('dark-contact') / (1 + s) })];
    for (let i = 0; i < n; i++) { const y = share * 2 * s * ratio ** (i + 1 - n); layers.push(layer(false, y, blur * y, -spread * y, { light: light[i], dark: dark[i] })); }
    out.push({ name: `--elevation-${h}`, formula: layers.join(', '), note: `generated: a contact layer and ${n} key layers at scale ${s}`, layers: n + 1 });
  }
  for (const r of ['inset-1', 'inset-2']) {
    const s = num(`${r}-scale`), n = keysOf(`${r}-keys`);
    const light = series('light', 'inset-budget', 'inset-decay', n), dark = series('dark', 'inset-budget', 'inset-decay', n);
    const layers = Array.from({ length: n }, (_, i) => { const y = share * s * ratio ** (i + 1 - n); return layer(true, y, blur * y, 0, { light: light[i], dark: dark[i] }); });
    out.push({ name: `--elevation-${r}`, formula: layers.join(', '), note: `generated: ${n} inset layers at scale ${s}`, layers: n });
  }
  return out;
}
