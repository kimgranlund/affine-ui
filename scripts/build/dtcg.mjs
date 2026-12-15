// The tokens package's DTCG 2025.10 files (D172): every token of each scheme with its length at F = 14.
import { tokenGroups } from './tokens.mjs';

/** The two files, one per scheme. A function declaration, not a constant: `outputs()` runs when this module loads, before a constant below it exists. */
export function dtcgFiles() { return ['light.tokens.json', 'dark.tokens.json']; }
/** The `$extensions` key (the format asks for a reverse domain): the repository's own address, github.com/kimgranlund/affine-ui, reversed. Its data: a derived token's `formula` and `line`; the root's `scheme`, `resolvedAt`, `css` and `excludes`. */
export const DTCG_KEY = 'io.github.kimgranlund.affine-ui';
/** The font size every derived length is resolved at (D172: the root default, 14px). */
export const DTCG_F = 14;
/** Properties of the system files that no token carries, by prefix, each with its reason. A partition with the tokens and the `css` entries: no name is in two of them, none is in none. */
export const DTCG_EXCLUDES = [
  { prefix: '--materials-relief-', reason: 'a material\'s relief role: unset ("initial") by default and set only by a data-material scope, so it has no value to carry' },
  { prefix: '--_', reason: 'a private working name of a stylesheet\'s rule, never read outside it' },
];
const DTCG_EASINGS = { ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] };
export const DTCG_STROKES = ['solid', 'dashed', 'dotted', 'double', 'groove', 'ridge', 'outset', 'inset'];
/** `css` with each `light-dark(a, b)` (at any depth) replaced by `a` in the light scheme, `b` in the dark. */
export function pickScheme(css, scheme) {
  let out = '', i = 0;
  for (;;) {
    const j = css.indexOf('light-dark(', i);
    if (j < 0) return out + css.slice(i);
    out += css.slice(i, j);
    const parts = []; let d = 0, k = j + 11, from = k;
    for (; k < css.length; k++) {
      const c = css[k];
      if (c === '(') d++;
      else if (c === ')') { if (!d) break; d--; } else if (c === ',' && !d) { parts.push(css.slice(from, k)); from = k + 1; }
    }
    parts.push(css.slice(from, k));
    if (parts.length !== 2 || k >= css.length) throw new Error(`light-dark( takes two values: ${css.slice(j, j + 60)}`);
    out += pickScheme(parts[scheme === 'dark' ? 1 : 0].trim(), scheme);
    i = k + 1;
  }
}
/** A length formula of the token files at F, by a small typed evaluator: `calc`, `max`, `min`, `clamp`, `var()` (with its fallback) over numbers and `px`, `s` and `ms`. `{ n, u }`; throws `Unsupported` for anything else (a keyword, a colour, `em`, `%`). */
class Unsupported extends Error {}
function cssNumber(text, vars) {
  const toks = []; const re = /\s*(?:(\d*\.?\d+(?:e[+-]?\d+)?)(%|[a-z]+)?|(--[\w-]+|[a-z][\w-]*)|([()+\-*/,]))/iy;
  let m, pos = 0; const s = text.trim();
  while (pos < s.length) {
    re.lastIndex = pos; m = re.exec(s);
    if (!m) throw new Unsupported(`cannot read ${s.slice(pos, pos + 20)} in ${text}`);
    toks.push(m[1] !== undefined ? { num: Number(m[1]), unit: m[2] ?? '' } : m[3] !== undefined ? { id: m[3] } : { p: m[4] }); pos = re.lastIndex;
  }
  let i = 0;
  const peek = () => toks[i], eat = (p) => { const t = toks[i]; if (t?.p === p) { i++; return true; } return false; };
  const same = (a, b) => { if (a.u !== b.u) throw new Unsupported(`${a.u || 'a number'} and ${b.u || 'a number'} in ${text}`); };
  const list = () => { const out = [expr()]; while (eat(',')) out.push(expr()); if (!eat(')')) throw new Unsupported(`no ) in ${text}`); return out; };
  const pick = (args, more) => { for (const a of args) same(args[0], a); return args.reduce((a, b) => (more ? (b.n > a.n ? b : a) : (b.n < a.n ? b : a))); };
  function primary() {
    const t = toks[i++];
    if (!t) throw new Unsupported(`ends early: ${text}`);
    if (t.num !== undefined) { if (!['', 'px', 's', 'ms'].includes(t.unit.toLowerCase())) throw new Unsupported(`unit ${t.unit} in ${text}`); return { n: t.num, u: t.unit.toLowerCase() }; }
    if (t.p === '(') { const v = expr(); if (!eat(')')) throw new Unsupported(`no ) in ${text}`); return v; }
    if (t.id && eat('(')) {
      const f = t.id.toLowerCase();
      if (f === 'calc') { const v = expr(); if (!eat(')')) throw new Unsupported(`no ) in ${text}`); return v; }
      if (f === 'max' || f === 'min') return pick(list(), f === 'max');
      if (f === 'clamp') { const [lo, mid, hi] = list(); return pick([lo, pick([mid, hi], false)], true); }
      if (f === 'var') {
        const name = toks[i++]?.id;
        if (eat(',')) { let d = 1; while (i < toks.length && d) { if (toks[i].p === '(') d++; else if (toks[i].p === ')') d--; i++; } i--; } // a fallback is never read: every property a formula names is declared
        if (!eat(')')) throw new Unsupported(`no ) in ${text}`);
        const v = vars(name);
        if (v === undefined) throw new Unsupported(`${name} is not declared`);
        return cssNumber(v, vars);
      }
      throw new Unsupported(`${f}() in ${text}`);
    }
    throw new Unsupported(`${t.id ?? t.p} in ${text}`);
  }
  function unary() { return eat('-') ? (({ n, u }) => ({ n: -n, u }))(unary()) : primary(); }
  function term() {
    let a = unary();
    for (;;) {
      if (eat('*')) { const b = unary(); if (a.u && b.u) throw new Unsupported(`${a.u} times ${b.u}`); a = { n: a.n * b.n, u: a.u || b.u }; }
      else if (eat('/')) { const b = unary(); if (b.u) throw new Unsupported(`division by ${b.u}`); a = { n: a.n / b.n, u: a.u }; }
      else return a;
    }
  }
  function expr() {
    let a = term();
    for (;;) {
      if (eat('+')) { const b = term(); same(a, b); a = { n: a.n + b.n, u: a.u }; }
      else if (eat('-')) { const b = term(); same(a, b); a = { n: a.n - b.n, u: a.u }; }
      else return a;
    }
  }
  const v = expr();
  if (i < toks.length) throw new Unsupported(`${JSON.stringify(peek())} after the value in ${text}`);
  return v;
}
/** One scheme's DTCG file as an object. `groups` is `tokenGroups()` (elevation's casts included). */
/** A token's key in its group (D185 prefixes every name with its group's id, so the path does not say it twice): `--color-accent-4` is `color.accent-4`, `--F` is `control.F`. The CSS name stays in the root's `$extensions` for a token held as CSS. */
export const dtcgKey = (name, group) => (name === '--F' ? 'F' : name.slice(2 + group.length + 1));
export function dtcgDocument(groups, scheme) {
  const entries = new Map(); // name -> { group, text, derived, def }
  for (const g of groups) {
    for (const c of g.constants) entries.set(c.name, { group: g.id, text: c.default, derived: false });
    for (const d of g.derived) entries.set(d.name, { group: g.id, text: d.formula, derived: true, def: d });
  }
  const textOf = (name) => (entries.has(name) ? pickScheme(entries.get(name).text, scheme) : undefined);
  const vars = (name) => (name === '--F' ? `${DTCG_F}px` : textOf(name));
  const literal = /^-?\d*\.?\d+(?:e[+-]?\d+)?(px|s|ms)?$/i;
  const canonical = (s) => { if (String(Number(s)) !== s) throw new Error(`the colour component ${s} is not written as a JSON number reads it`); return Number(s); };
  const kept = new Map(); // name -> classified
  const classify = (name) => {
    if (kept.has(name)) return kept.get(name);
    const e = entries.get(name), t = textOf(name).trim();
    const out = (v) => { kept.set(name, v); return v; };
    if (DTCG_EXCLUDES.some((x) => name.startsWith(x.prefix))) return out({ excluded: true });
    if (e.group === 'elevation' && e.derived) return out({ css: t });
    let m;
    if ((m = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(t))) return out({ type: 'color', value: { colorSpace: 'oklch', components: [canonical(m[1]), canonical(m[2]), canonical(m[3])] } });
    if ((m = /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\/\s*([\d.]+)\s*\)$/.exec(t))) return out({ type: 'color', value: { colorSpace: 'srgb', components: [canonical(m[1]), canonical(m[2]), canonical(m[3])], alpha: canonical(m[4]) } });
    if (t === 'white') return out({ type: 'color', value: { colorSpace: 'srgb', components: [1, 1, 1] } });
    if ((m = /^var\(\s*(--[\w-]+)\s*\)$/.exec(t)) && entries.has(m[1]) && classify(m[1]).type === 'color') return out({ type: 'color', value: `{${entries.get(m[1]).group}.${dtcgKey(m[1], entries.get(m[1]).group)}}` });
    if ((m = /^(\d+)px\s+(\w+)\s+var\(\s*(--[\w-]+)\s*\)$/.exec(t)) && DTCG_STROKES.includes(m[2]) && entries.has(m[3]) && classify(m[3]).type === 'color') return out({ type: 'border', value: { color: `{${entries.get(m[3]).group}.${dtcgKey(m[3], entries.get(m[3]).group)}}`, width: { value: Number(m[1]), unit: 'px' }, style: m[2] } });
    if (name.startsWith('--type-font-') && /^(?:"[^"]+"|[\w-]+)(?:\s*,\s*(?:"[^"]+"|[\w-]+))*$/.test(t)) return out({ type: 'fontFamily', value: t.split(',').map((x) => x.trim().replace(/^"|"$/g, '')) });
    if (DTCG_EASINGS[t]) return out({ type: 'cubicBezier', value: DTCG_EASINGS[t] });
    // a number or a length: a constant only when it is written as a literal (calc(1 / 3) is not a digit string); a derived token by its evaluation
    let v = null;
    if (name === '--F') v = { n: DTCG_F, u: 'px' }; // 1em on the root, whose font size is F
    else if (!e.derived && literal.test(t)) v = cssNumber(t, vars);
    else if (e.derived) { try { v = cssNumber(t, vars); } catch (x) { if (!(x instanceof Unsupported)) throw x; } }
    if (v && Number.isFinite(v.n)) {
      if (v.u === 'px') {
        if (!Number.isInteger(v.n * 4)) throw new Error(`${name} is ${v.n}px at F = ${DTCG_F}px, not a multiple of 0.25: a coefficient is wrong`);
        return out({ type: 'dimension', value: { value: v.n, unit: 'px' } });
      }
      if (v.u === 's' || v.u === 'ms') return out({ type: 'duration', value: { value: v.n, unit: v.u } });
      if (v.u === '') return out({ type: 'number', value: v.n });
    }
    return out({ css: t });
  };
  const doc = {
    $description: `Affine UI tokens, ${scheme} scheme, in the Design Tokens Format Module 2025.10: every derived length resolved at F = ${DTCG_F}px, exact; colour scale steps keep their OKLCH components; a role is a reference. What the format cannot hold exactly stays CSS under the root's $extensions.`,
    $extensions: { [DTCG_KEY]: { scheme, resolvedAt: { F: { value: DTCG_F, unit: 'px' }, tier: 'product', theme: 'none', material: 'flat' }, css: {}, excludes: Object.fromEntries(DTCG_EXCLUDES.map((x) => [`${x.prefix}*`, x.reason])) } },
  };
  const css = doc.$extensions[DTCG_KEY].css;
  for (const g of groups) {
    const node = {}, guides = new Map((g.guidance ?? []).flatMap((e) => e.tokens.map((t) => [t, e]))); // what a token is for (D220): its guide's `what`, the registry's words
    for (const name of [...g.constants, ...g.derived].map((x) => x.name)) {
      const c = classify(name), e = entries.get(name);
      if (c.excluded) continue;
      if (c.css !== undefined) { css[name] = c.css; continue; }
      const ext = e.derived ? { formula: e.def.formula, ...(e.def.line ? { line: e.def.line } : {}) } : null;
      node[dtcgKey(name, g.id)] = { $type: c.type, $value: c.value, ...(guides.get(name)?.what ? { $description: guides.get(name).what } : {}), ...(ext ? { $extensions: { [DTCG_KEY]: ext } } : {}) };
    }
    if (Object.keys(node).length) doc[g.id] = node;
  }
  return doc;
}
/** The text of a scheme's file: the document, two-space indented, one newline at the end. */
export const dtcgText = async (scheme) => JSON.stringify(dtcgDocument(await tokenGroups(), scheme), null, 2) + '\n';
/** The tokens of a DTCG document by path (`group.name`): every object with a `$value`, any depth. A group is any other object not starting with `$`. */
export function dtcgTokens(doc) {
  const out = new Map();
  const walk = (node, path) => { for (const [k, v] of Object.entries(node)) { if (k.startsWith('$') || !v || typeof v !== 'object' || Array.isArray(v)) continue; if ('$value' in v) out.set([...path, k].join('.'), v); else walk(v, [...path, k]); } };
  walk(doc, []);
  return out;
}
