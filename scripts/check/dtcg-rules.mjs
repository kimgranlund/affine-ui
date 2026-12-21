// The rules a DTCG file is held to (D172).
import { DTCG_STROKES, dtcgTokens } from '../build/dtcg.mjs';

const DTCG_SPACES = { srgb: 3, 'srgb-linear': 3, hsl: 3, hwb: 3, lab: 3, lch: 3, oklab: 3, oklch: 3, 'display-p3': 3, 'a98-rgb': 3, 'prophoto-rgb': 3, rec2020: 3, 'xyz-d65': 3, 'xyz-d50': 3 };
const dtcgRef = (v) => (typeof v === 'string' ? /^\{([^{}.$][^{}]*)\}$/.exec(v)?.[1] ?? null : null);
/** What a document breaks of the 2025.10 format, one sentence each: a name with a forbidden character or a leading $, a token with no or an unknown $type, a value that is not its type's shape (a unit other than px or rem for a dimension, ms or s for a duration, an OKLCH or sRGB component out of range, a cubicBezier x outside 0 to 1), a reference that names no token, that loops, or that reaches a token of another type, an unknown property of a token. */
export function dtcgProblems(doc) {
  const out = [], toks = dtcgTokens(doc), TYPES = ['color', 'dimension', 'duration', 'cubicBezier', 'number', 'fontFamily', 'border', 'strokeStyle'];
  const checkNames = (node, path) => { for (const [k, v] of Object.entries(node)) { if (k.startsWith('$')) continue; if (/[{}.]/.test(k)) out.push(`${[...path, k].join('.')}: a name has { } or a period`); if (v && typeof v === 'object' && !Array.isArray(v) && !('$value' in v)) checkNames(v, [...path, k]); } };
  checkNames(doc, []);
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  const dim = (v, unit, where) => (v && typeof v === 'object' && num(v.value) && unit.includes(v.unit) && Object.keys(v).length === 2 ? null : `${where}: ${JSON.stringify(v)} is not { value, unit } with unit ${unit.join(' or ')}`);
  const colour = (v, where) => {
    if (dtcgRef(v)) return null;
    if (!v || typeof v !== 'object' || !(v.colorSpace in DTCG_SPACES)) return `${where}: a colour needs a colorSpace of the format`;
    const c = v.components;
    if (!Array.isArray(c) || c.length !== 3 || !c.every((x) => x === 'none' || num(x))) return `${where}: a colour has three components`;
    if (v.alpha !== undefined && !(num(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) return `${where}: alpha is a number from 0 to 1`;
    if (v.colorSpace === 'oklch' && !((c[0] === 'none' || (c[0] >= 0 && c[0] <= 1)) && (c[1] === 'none' || c[1] >= 0) && (c[2] === 'none' || (c[2] >= 0 && c[2] < 360)))) return `${where}: OKLCH is L 0 to 1, chroma from 0, hue from 0 up to 360`;
    if (v.colorSpace === 'srgb' && !c.every((x) => x === 'none' || (x >= 0 && x <= 1))) return `${where}: sRGB components run 0 to 1`;
    if (Object.keys(v).some((k) => !['colorSpace', 'components', 'alpha', 'hex'].includes(k))) return `${where}: a colour holds colorSpace, components, alpha and hex only`;
    return null;
  };
  for (const [path, t] of toks) {
    for (const k of Object.keys(t)) if (!['$value', '$type', '$description', '$extensions', '$deprecated'].includes(k)) out.push(`${path}: ${k} is no property of a token`);
    const type = t.$type, v = t.$value, ref = dtcgRef(v);
    if (!TYPES.includes(type)) { out.push(`${path}: $type ${JSON.stringify(type)} is not a type this export uses`); continue; }
    let p = null;
    if (ref) {
      const seen = new Set([path]); let at = ref, last = null;
      while (at) {
        if (seen.has(at)) { p = `${path}: a reference loops through ${at}`; break; }
        seen.add(at); last = toks.get(at);
        if (!last) { p = `${path}: ${at} names no token`; break; }
        at = dtcgRef(last.$value);
      }
      if (!p && last.$type !== type) p = `${path}: it is ${type} and reaches ${[...seen].pop()}, a ${last.$type}`;
    } else if (type === 'color') p = colour(v, path);
    else if (type === 'dimension') p = dim(v, ['px', 'rem'], path);
    else if (type === 'duration') p = dim(v, ['ms', 's'], path);
    else if (type === 'number') p = num(v) ? null : `${path}: a number is a JSON number`;
    else if (type === 'cubicBezier') p = Array.isArray(v) && v.length === 4 && v.every(num) && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1 ? null : `${path}: a cubicBezier is four numbers, x from 0 to 1`;
    else if (type === 'fontFamily') p = (typeof v === 'string' && v) || (Array.isArray(v) && v.length && v.every((x) => typeof x === 'string' && x)) ? null : `${path}: a fontFamily is a name or a list of names`;
    else if (type === 'strokeStyle') p = DTCG_STROKES.includes(v) ? null : `${path}: a strokeStyle is one of ${DTCG_STROKES.join(', ')}`;
    else if (type === 'border') {
      p = !v || typeof v !== 'object' || Object.keys(v).sort().join() !== 'color,style,width' ? `${path}: a border is { color, width, style }` : (dtcgRef(v.color) ? null : colour(v.color, `${path}.color`)) || (dtcgRef(v.width) ? null : dim(v.width, ['px', 'rem'], `${path}.width`)) || (DTCG_STROKES.includes(v.style) ? null : `${path}.style: ${JSON.stringify(v.style)} is no stroke style`);
      for (const part of ['color', 'width']) { const r = dtcgRef(v?.[part]); if (!p && r && !toks.has(r)) p = `${path}.${part}: ${r} names no token`; }
    }
    if (p) out.push(p);
  }
  return out;
}
