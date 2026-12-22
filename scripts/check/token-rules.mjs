// Rules of the tokens section: the stylesheets `all.css` joins, and the contrast a text strength measures (D113).
import { stripCss } from '../strip.mjs';
import { colorScales } from '../build/colour.mjs';
import { ALL_CSS_PARTS } from '../build/tokens.mjs';

/** APCA Lc, 0.0.98G (sRGB), of text `fg` on ground `bg`, each [r, g, b] in 0 to 1: signed (positive dark on light, negative light on dark). Not rounded. */
export function apcaLc(fg, bg) {
  const y = ([r, g, b]) => { const v = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.0721750 * b ** 2.4; return v >= 0.022 ? v : v + (0.022 - v) ** 1.414; };
  const yt = y(fg), yb = y(bg);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) { const s = (yb ** 0.56 - yt ** 0.57) * 1.14; return (s < 0.1 ? 0 : s - 0.027) * 100; }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return (s > -0.1 ? 0 : s + 0.027) * 100;
}
/** An OKLCH colour [L, C, h in degrees] as sRGB [r, g, b] in 0 to 1, clamped to the gamut and not rounded. */
export function oklchToSrgb([L, C, h]) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const lin = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return lin.map((c) => { c = Math.min(1, Math.max(0, c)); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; });
}
/** The sRGB colour and alpha of a colour role in a scheme, `{ rgb, alpha }`, followed through the colour group's constants to a step of a scale (1 to 12) or an alpha step (a1 to a12) and read from the source's sRGB boards (`srgb.oklch`, an alpha step's own `srgb` and `alpha`; the page's measure, D113). Null where a role does not end in a step. */
export function roleSrgba(group, src, role, scheme, depth = 0) {
  const def = (group.constants ?? []).find((c) => c.name === role)?.default;
  if (def === undefined || depth > 6) return null;
  const pick = (expr) => {
    expr = expr.trim();
    const ld = expr.match(/^light-dark\((.*)\)$/s);
    if (ld) { let d = 0, at = -1; for (let i = 0; i < ld[1].length; i++) { const ch = ld[1][i]; if (ch === '(') d++; else if (ch === ')') d--; else if (ch === ',' && !d) { at = i; break; } } return pick(scheme === 'light' ? ld[1].slice(0, at) : ld[1].slice(at + 1)); }
    const v = expr.match(/^var\((--[\w-]+)\)$/);
    if (!v) return null;
    const step = v[1].match(/^--color-(neutral|accent|critical|warning|success|information)-(a?\d+)$/);
    if (step) {
      const fam = colorScales[step[1]][scheme === 'light' ? 0 : 1];
      if (step[2][0] === 'a') { const a = src?.[fam]?.alpha?.[step[2]]?.[scheme]; return a?.srgb ? { rgb: a.srgb, alpha: a.alpha } : null; }
      const o = src?.[fam]?.steps?.[step[2]]?.[scheme]?.srgb?.oklch; return o ? { rgb: oklchToSrgb(o), alpha: 1 } : null;
    }
    return roleSrgba(group, src, v[1], scheme, depth + 1);
  };
  return pick(def);
}
/** The opaque sRGB colour [r, g, b] of a role (`roleSrgba` with alpha 1), null where it does not end in an opaque step. */
export function roleSrgb(group, src, role, scheme) {
  const c = roleSrgba(group, src, role, scheme);
  return c && c.alpha === 1 ? c.rgb : null;
}
/** `fg` with `alpha` over the opaque `bg`, each [r, g, b] in 0 to 1, blended in sRGB as the browser does. Not rounded. */
export const compositeSrgb = (fg, alpha, bg) => fg.map((c, i) => alpha * c + (1 - alpha) * bg[i]);
/** D113: every text strength of the colour manifest's `strengths` at its step on every ground its `contrast` list pairs it with (kind body or text), in both schemes, as APCA Lc.
 * A strength's `target` is a Lc, or `{ below: <strength> }` (weaker than that strength on the same ground). `strengthScopes` ({ ground, strength, step }) is a ground that redefines a strength in its own scope, as a surface sets `--color-fill`; there the strength is measured at that step.
 * A ground that is an alpha step (`--color-field`) is composited over each rung its guidance's `on` lists, in sRGB with the source's alpha, and measured over each (L-324); a pair is met only over every rung, and a miss names `over`.
 * `strengthAccepted` ({ strength, ground, over?, scheme, reason }; `over` for an alpha ground) is a miss left to the user, named with its reason; it stops passing when the strength meets its target there.
 * Returns { rows: [{ strength, ground, scheme, lc, target, scoped, ok }], problems }. A miss is a problem unless its ground's scope redefines it to a step that meets the target; a miss with no scope names the ground. */
export function strengthMeasure(group, src) {
  const rows = [], problems = [];
  const strengths = group.strengths ?? [], scopes = group.strengthScopes ?? [];
  const names = new Set(strengths.map((s) => s.role));
  const lcOf = (fgRole, ground, scheme, step, over) => {
    const fg = step ? roleSrgb({ constants: [{ name: '--scoped', default: `var(${step})` }] }, src, '--scoped', scheme) : roleSrgb(group, src, fgRole, scheme);
    let bg = roleSrgb(group, src, ground, scheme);
    if (!bg && over) { const a = roleSrgba(group, src, ground, scheme), under = roleSrgb(group, src, over, scheme); bg = a && under ? compositeSrgb(a.rgb, a.alpha, under) : null; }
    return fg && bg ? Math.abs(apcaLc(fg, bg)) : null;
  };
  /** The rungs a ground that is an alpha step lies over: its guidance's `on` list. An opaque ground has none (`[undefined]`, one cell). */
  const rungsOf = (ground, scheme) => {
    if (roleSrgb(group, src, ground, scheme) || !roleSrgba(group, src, ground, scheme)) return [undefined];
    return (group.guidance ?? []).find((g) => g.tokens?.includes(ground))?.on ?? [];
  };
  for (const s of strengths) {
    const grounds = [...new Set((group.contrast ?? []).filter((p) => p.fg === s.role && ['body', 'text'].includes(p.kind)).map((p) => p.ground))];
    if (!grounds.length) problems.push(`${s.role}: the contrast list pairs it with no ground`);
    for (const ground of grounds) for (const scheme of ['light', 'dark']) for (const over of rungsOf(ground, scheme)) {
      const scope = scopes.find((x) => x.ground === ground && x.strength === s.role);
      const where = `${ground}${over ? ` over ${over}` : ''}`;
      const lc = lcOf(s.role, ground, scheme, scope?.step, over);
      if (lc === null) { problems.push(`${s.role} on ${where} (${scheme}): a colour does not resolve to a step of the source`); continue; }
      let ok, want;
      if (typeof s.target === 'number') { want = s.target; ok = lc >= want; }
      else { const other = lcOf(s.target.below, ground, scheme, scopes.find((x) => x.ground === ground && x.strength === s.target.below)?.step, over); want = other; ok = other !== null && lc < other; }
      const acc = (group.strengthAccepted ?? []).find((x) => x.strength === s.role && x.ground === ground && x.scheme === scheme && x.over === over);
      rows.push({ strength: s.role, ground, over, scheme, lc, target: s.target, scoped: !!scope, ok, accepted: !!(acc && !ok) });
      if (acc && ok) problems.push(`strengthAccepted: ${s.role} on ${where} (${scheme}) meets its target (Lc ${lc.toFixed(1)}): delete the entry`);
      else if (!ok && !acc) problems.push(`${s.role} on ${where} (${scheme}): Lc ${lc.toFixed(1)}, ${typeof s.target === 'number' ? `target ${want}` : `not below ${s.target.below}'s ${want?.toFixed(1)}`}${scope ? `, though the ground's scope redefines it as ${scope.step}` : ', and the ground does not redefine it: name a scope step that meets it, or change the ground'}`);
    }
  }
  for (const x of scopes) if (!names.has(x.strength)) problems.push(`strengthScopes: ${x.strength} is not a strength`);
  return { rows, problems };
}
/** What is wrong with a token file's var() reads (comments already stripped): `bare`, the names read with no fallback that the file does not declare, and `wrong`, each colour fallback that is not `fallbackOf`'s. */
export function tokenFileProblems(css, fallbackOf) {
  const own = new Set([...css.matchAll(/(--[\w-]+)\s*:/g), ...css.matchAll(/@property\s+(--[\w-]+)/g)].map((m) => m[1]));
  const bare = [...new Set([...css.matchAll(/var\(\s*(--[\w-]+)\s*\)/gi)].map((m) => m[1]))].filter((n) => !own.has(n));
  const wrong = [...css.matchAll(/var\(\s*(--color-[\w-]+)\s*,\s*([^()]*)\)/gi)].filter((m) => fallbackOf[m[1]] !== m[2].trim()).map((m) => `${m[1]} falls back to ${m[2].trim()}, the manifest says ${fallbackOf[m[1]]}`);
  return { bare, wrong };
}
/**
 * What is wrong with an all.css text (D137): it has no @import, holds each part's own text in order, and the first `@layer` statement names `base, kit` before any layer block (the order the kit's rules rely on: base below kit).
 * `parts` maps a part name to its text.
 */
export function allCssProblems(text, parts) {
  const out = [], bare = stripCss(text);
  if (/@import\b/i.test(bare)) out.push('all.css holds an @import: it is built by concatenation, and an @import after a rule is dropped');
  let at0 = -1;
  for (const f of ALL_CSS_PARTS) { const body = (parts[f] ?? '').trim().replace(/^\/\* GENERATED[^\n]*\*\/\n?/, '').trim(); const k = text.indexOf(body, at0 + 1); if (!body || k < at0 || k < 0) { out.push(`all.css does not hold ${f} in order after the part before it`); break; } at0 = k; }
  const first = /@layer\s+[^;{}]+;/.exec(bare), block = /@layer\s+[^;{}]*\{/.exec(bare);
  if (!first) out.push('all.css has no @layer statement naming the order');
  else { if (first[0].replace(/\s+/g, ' ') !== '@layer base, kit;') out.push(`the first @layer statement is "${first[0]}", not "@layer base, kit;"`); if (block && block.index < first.index) out.push('a @layer block comes before the statement that orders the layers'); }
  return out;
}
