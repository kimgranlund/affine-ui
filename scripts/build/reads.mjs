// Which token each stylesheet reads: the `var()` scanner and the `reads` and `readBy` tables the catalog carries (L-013).
import { stripCss } from '../strip.mjs';
import { elements, patternItems } from './registries.mjs';
import { read } from '../fs.mjs';

/**
 * The custom-property names a stylesheet reads by `var()`, in the order first read. A scanner, not a pattern: a comment and a quoted string are skipped whole (an escape inside a string too),
 * `var(` is taken in any case, after white space, line breaks or a comment, and nested in another's fallback; the name keeps its case (custom properties are case-sensitive), and a declaration (`--x: …`) is no read.
 * It does not see: a name written with a CSS escape (`var(--\62 utton-gap)`, left out), a read in a script (a block's class reading a value), a class in markup (`.ty t-label` reads the type tokens through `type-roles.css`), an `@import`, or a token a page reads.
 */
export function cssReads(css) {
  const out = new Set(), n = css.length;
  const comment = (k) => { const e = css.indexOf('*/', k + 2); return e < 0 ? n : e + 2; };
  let k = 0;
  while (k < n) {
    const ch = css[k];
    if (ch === '/' && css[k + 1] === '*') { k = comment(k); continue; }
    if (ch === '"' || ch === "'") { k++; while (k < n && css[k] !== ch && css[k] !== '\n') k += css[k] === '\\' ? 2 : 1; k++; continue; }
    if (ch === '\\') { k += 2; continue; }
    if ((ch === 'v' || ch === 'V') && css.slice(k, k + 4).toLowerCase() === 'var(' && !/[\w-]/.test(css[k - 1] ?? '')) {
      let j = k + 4;
      while (j < n) { if (/\s/.test(css[j])) j++; else if (css[j] === '/' && css[j + 1] === '*') j = comment(j); else break; }
      const name = /^--[\w-]+/.exec(css.slice(j, j + 200))?.[0];
      if (name && css[j + name.length] !== '\\') out.add(name);
      k = j;
      continue;
    }
    k++;
  }
  return [...out];
}
/** The system's token names, in manifest order: each group's constants and derived, then `--font-mono`, which `tokens/fonts.css` declares and no group does. */
export const systemTokens = (groups) => [...new Set([...groups.flatMap((g) => [...g.constants.map((c) => c.name), ...g.derived.map((d) => d.name)]), '--font-mono'])];
/** The tokens a group's guidance covers, in its entries' order. */
export const guidedTokens = (groups) => groups.flatMap((g) => (g.guidance ?? []).flatMap((e) => e.tokens));
export const READ_LAYERS = ['components', 'patterns', 'blocks', 'shells'];
/**
 * `reads` and `readBy` from items already read: `items` is `[{ layer, name, css: [text] }]`, layer one of READ_LAYERS, name a tag (a pattern's id), in registry order.
 * `reads[layer][name]` lists the system tokens its stylesheets read, in system order; `readBy[token]` lists, per layer, who reads it, for every token read and every token with guidance, in system order.
 */
export function readsFrom(items, groups) {
  const names = systemTokens(groups), known = new Set(names), guided = new Set(guidedTokens(groups));
  const reads = Object.fromEntries(READ_LAYERS.map((l) => [l, {}]));
  for (const it of items) {
    const got = new Set(it.css.flatMap(cssReads).filter((x) => known.has(x)));
    const list = reads[it.layer][it.name] ??= [];
    for (const x of got) if (!list.includes(x)) list.push(x);
  }
  for (const l of READ_LAYERS) for (const k of Object.keys(reads[l])) reads[l][k].sort((a, b) => names.indexOf(a) - names.indexOf(b));
  const readBy = {};
  for (const t of names) {
    const by = Object.fromEntries(READ_LAYERS.map((l) => [l, Object.keys(reads[l]).filter((k) => reads[l][k].includes(t))]));
    if (guided.has(t) || READ_LAYERS.some((l) => by[l].length)) readBy[t] = by;
  }
  return { reads, readBy };
}
/** The items the reads are taken from, with their stylesheets' text: every component (its base's file first), every pattern, and every block and shell, each with its private components' stylesheets, which have no page of their own. */
export async function readItems() {
  const els = await elements(), out = [];
  for (const e of els) {
    const css = await Promise.all(e.css.map((f) => read(f).catch(() => '')));
    if (e.layer === 'private') { const [layer, id] = e.owner.split('/'); out.push({ layer, name: els.find((o) => o.layer === layer && o.id === id).tag, css }); }
    else out.push({ layer: e.layer, name: e.tag, css });
  }
  for (const r of await patternItems()) out.push({ layer: 'patterns', name: r.id, css: await Promise.all(r.css.map((f) => read(f).catch(() => ''))) });
  return out;
}
/** Whether a stylesheet's text (any case, any space after `var(`, comments ignored) reads --radius-start, which ui-join sets: then the component is joinable. */
export const readsRadiusStart = (css) => /(?<![\w-])var\(\s*--radius-start(?![\w-])/i.test(stripCss(css));
