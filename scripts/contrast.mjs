// Colour contrast for `npm run check`: the APCA Lc and the WCAG 2 ratio as pure functions, and the colour manifest's pairs measured in both schemes.
// The Lc function is apca-w3 0.1.9 (W3 constants, sRGB), rewritten without the package; `selfTest` holds the values its own test file asserts.

const K = { trc: 2.4, r: 0.2126729, g: 0.7151522, b: 0.072175, normBG: 0.56, normTXT: 0.57, revTXT: 0.62, revBG: 0.65, blkThrs: 0.022, blkClmp: 1.414, scale: 1.14, offset: 0.027, deltaYmin: 0.0005, loClip: 0.1 };

/** '#rgb', '#rrggbb', 'white' or 'black' into [r, g, b] on 0 to 255. */
export function rgb(color) {
  const c = color.trim().toLowerCase();
  if (c === 'white') return [255, 255, 255];
  if (c === 'black') return [0, 0, 0];
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(c);
  if (!m) throw new Error(`not a colour this check can read: ${color}`);
  const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** APCA luminance Y of a colour. */
export const apcaY = (color) => { const [r, g, b] = rgb(color); return K.r * (r / 255) ** K.trc + K.g * (g / 255) ** K.trc + K.b * (b / 255) ** K.trc; };

/** APCA Lc of text on a ground: positive for dark on light, negative for light on dark, as the reference. Unrounded. */
export function lc(text, ground) {
  let t = apcaY(text), b = apcaY(ground);
  t = t > K.blkThrs ? t : t + (K.blkThrs - t) ** K.blkClmp;
  b = b > K.blkThrs ? b : b + (K.blkThrs - b) ** K.blkClmp;
  if (Math.abs(b - t) < K.deltaYmin) return 0;
  if (b > t) { const s = (b ** K.normBG - t ** K.normTXT) * K.scale; return (s < K.loClip ? 0 : s - K.offset) * 100; }
  const s = (b ** K.revBG - t ** K.revTXT) * K.scale;
  return (s > -K.loClip ? 0 : s + K.offset) * 100;
}

/** WCAG 2 relative luminance. */
export function wcagY(color) {
  const [r, g, b] = rgb(color).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2 contrast ratio, 1 to 21, either order. */
export function ratio(a, b) { const [x, y] = [wcagY(a), wcagY(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

/** The Lc a kind of pair must reach (decided 2026-11-22, STATE Q3 and "Contrast"; APCA's bronze levels). */
export const threshold = { body: 75, text: 60, large: 45, border: 30, focus: 30 };

/** apca-w3 0.1.9 test/index.js: [text, ground, Lc]. Returns the pairs that differ by more than 1e-9, as text. */
export function selfTest() {
  const cases = [['#888', '#fff', 63.056469930209424], ['#fff', '#888', -68.54146436644962], ['#000', '#aaa', 58.146262578561334], ['#aaa', '#000', -56.24113336839742],
    ['#123', '#def', 91.66830811481631], ['#def', '#123', -93.06770049484275], ['#123', '#444', 8.32326136957393], ['#444', '#123', -7.526878460278154]];
  const bad = cases.filter(([t, g, want]) => !(Math.abs(lc(t, g) - want) < 1e-9)).map(([t, g, want]) => `${t} on ${g}: ${lc(t, g)}, the reference says ${want}`);
  if (Math.abs(ratio('#000', '#fff') - 21) > 1e-9) bad.push('WCAG black on white is not 21');
  return { count: cases.length, bad };
}

/** One colour of a role in a mode, read from the manifest's constants: light-dark(a, b), var(--x), a hex or a name; the last colour of a `2px solid var(--x)`. */
export function resolve(constants, name, mode, seen = []) {
  if (seen.includes(name)) throw new Error(`${name} refers to itself`);
  const value = constants.find((c) => c.name === name)?.default;
  if (value === undefined) throw new Error(`${name} is not a constant of the colour group`);
  return resolveValue(constants, value, mode, [...seen, name]);
}
function resolveValue(constants, value, mode, seen) {
  const v = value.trim();
  const ld = /^light-dark\(([\s\S]*)\)$/.exec(v);
  if (ld) {
    let depth = 0, cut = -1;
    for (let i = 0; i < ld[1].length && cut < 0; i++) { const ch = ld[1][i]; if (ch === '(') depth++; else if (ch === ')') depth--; else if (ch === ',' && !depth) cut = i; }
    return resolveValue(constants, mode === 'light' ? ld[1].slice(0, cut) : ld[1].slice(cut + 1), mode, seen);
  }
  const vr = /^var\(\s*(--[\w-]+)\s*\)$/.exec(v) ?? /^[\w\s.]*?\bsolid\s+var\(\s*(--[\w-]+)\s*\)$/.exec(v);
  if (vr) return resolve(constants, vr[1], mode, seen);
  return v;
}

/**
 * Every pair of the colour group's `contrast` list in both schemes, as lines for check: { ok, what, detail }.
 * A pair names fg and ground (constants), a kind, and optionally `known: { question, modes }`: a measure under the threshold that a question of the user's holds open, or `known: { decision, modes }`: one the user accepted, by the decision named.
 * A known mode must measure under (else the list has rotted); any other mode must reach the threshold.
 */
export function contrastLines(group, openQuestions = []) {
  const lines = [];
  const st = selfTest();
  lines.push({ ok: !st.bad.length, what: `contrast: the Lc function reproduces the ${st.count} values of apca-w3 0.1.9's own tests`, detail: st.bad.join('; ') + ' (scripts/contrast.mjs)' });
  const pairs = group.contrast ?? [];
  lines.push({ ok: pairs.length > 0, what: `contrast: the colour manifest lists ${pairs.length} pairs`, detail: 'add `contrast` pairs to tokens/color/color.manifest.ts' });
  for (const p of pairs) {
    const label = `${p.fg.replace(/^--(color-)?/, '')} on ${p.ground.replace(/^--(color-)?/, '')}`;
    const need = threshold[p.kind];
    if (need === undefined) { lines.push({ ok: false, what: `contrast: ${label}: kind "${p.kind}"`, detail: `kind is one of ${Object.keys(threshold).join(', ')}` }); continue; }
    if (p.known?.decision && !/^D\d+$/.test(p.known.decision)) lines.push({ ok: false, what: `contrast: ${label} names ${p.known.decision}`, detail: 'an accepted measure names the decision that accepted it, as D<n> (docs/decisions.md)' });
    if (p.known && !p.known.decision && !openQuestions.includes(p.known.question)) lines.push({ ok: false, what: `contrast: ${label} names ${p.known.question}`, detail: `${p.known.question} is not an entry of the "Open decisions" register in docs/STATE.md: drop the exception or restore the question` });
    for (const mode of ['light', 'dark']) {
      let fg, bg;
      try { fg = resolve(group.constants, p.fg, mode); bg = resolve(group.constants, p.ground, mode); } catch (e) { lines.push({ ok: false, what: `contrast: ${label}, ${mode}`, detail: e.message }); continue; }
      const l = Math.abs(lc(fg, bg)), r = ratio(fg, bg);
      const shown = `Lc ${l.toFixed(1)} (WCAG ${r.toFixed(1)}), ${p.kind} needs ${need}`;
      const known = p.known?.modes.includes(mode);
      if (known) lines.push({ ok: l < need, what: `contrast: ${label}, ${mode}: ${shown}; ${p.known.decision ? `accepted under, ${p.known.decision}` : `known under, ${p.known.question}`}`, detail: `it now reaches ${need}: remove ${mode} from this pair's \`known.modes\` in the colour manifest (${p.known.question} may be answered)` });
      else lines.push({ ok: l >= need, what: `contrast: ${label}, ${mode}: ${shown}`, detail: `under ${need}: change the colour, or decide it with the user and list it as known under a question in the colour manifest` });
    }
  }
  return lines;
}
