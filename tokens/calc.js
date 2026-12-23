// calc.js: a token's formula as a number, with no browser. For values.js and the DTCG files (scripts/build/dtcg.mjs); it imports nothing.

/** What `cssNumber` throws for a value that is no number, time or length in px. */
export class Unsupported extends Error {}

/** A length formula of the token files at F, by a small typed evaluator: `calc`, `max`, `min`, `clamp`, `var()` (with its fallback) over numbers and `px`, `s` and `ms`. `{ n, u }`; throws `Unsupported` for anything else (a keyword, a colour, `em`, `%`). */
export function cssNumber(text, vars) {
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
