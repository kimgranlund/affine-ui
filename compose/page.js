// @ts-check
/**
 * page.js: a whole HTML page, parsed, as what a screen can hold. It imports ops.js for its rules: what an op refuses is left out here, and named.
 *
 *   readPage(nodes) → { title, nodes, left }
 *
 * `nodes` are the validator's (scripts/validate.mjs, parse). `title` is the page's <title>, else its first h1, else ''. The answer's `nodes` are
 * new ones: `html` and `body` give way to their children, and an element or an attribute a document may not hold (ops.js: tagOk, attrOk) is gone,
 * an element with what is inside it. `left` says each thing that went, once, with the lines it was on: `<script> (lines 9, 30)`.
 */
import { Refusal } from './document.js';
import { tagOk, attrOk } from './ops.js';

const PASS = new Set(['html', 'body']); // their children are the page
const SAID = 8; // the lines named for one thing before the rest are counted

/** @param {() => void} rule */
const allowed = (rule) => { try { rule(); return true; } catch (e) { if (e instanceof Refusal) return false; throw e; } };
/** @param {any} n @returns {string} */
const textOf = (n) => (n.type === 'text' ? n.text : (n.children ?? []).map(textOf).join(''));
/** The first element of a tag, in the page's own order. @param {any[]} nodes @param {string} tag @returns {any} */
function first(nodes, tag) {
  for (const n of nodes) { if (n.type !== 'element' || n.tag === 'svg') continue; const hit = n.tag === tag ? n : first(n.children ?? [], tag); if (hit) return hit; }
  return null;
}

/** @param {any[]} nodes @returns {{ title: string, nodes: any[], left: string[] }} */
export function readPage(nodes) {
  /** @type {Map<string, number[]>} */ const gone = new Map();
  const leave = (/** @type {string} */ what, /** @type {number} */ line) => { gone.set(what, [...(gone.get(what) ?? []), line]); };
  /** @param {any[]} list @returns {any[]} */
  const keep = (list) => list.flatMap((n) => {
    if (n.type === 'text') return [n];
    if (n.type !== 'element') { if (n.type === 'comment') leave('comment', n.line); return []; }
    const attrs = [];
    if (n.tag === 'head') { for (const c of n.children) if (c.type === 'element' && c.tag !== 'title') leave(`<${c.tag}>`, c.line); return []; }
    if (n.tag === 'title' && n.ns === 'html') return []; // its text is the screen's name
    if (!PASS.has(n.tag) && !allowed(() => tagOk(n.tag))) { leave(`<${n.tag}>`, n.line); return []; }
    for (const a of n.attrs) { if (!PASS.has(n.tag) && allowed(() => attrOk(a.name, a.value, n.tag))) attrs.push(a); else leave(`${a.name}${PASS.has(n.tag) ? `=${JSON.stringify(a.value)}` : ''} on <${n.tag}>`, n.line); }
    const children = keep(n.children ?? []);
    return PASS.has(n.tag) ? children : [{ ...n, attrs, children }];
  });
  const kept = keep(nodes), name = first(nodes, 'title') ?? first(kept, 'h1');
  const left = [...gone].map(([what, lines]) => { const at = [...new Set(lines)], more = at.length - SAID; return `${what}${lines.length > at.length ? ` ×${lines.length}` : ''} (line${at.length > 1 ? 's' : ''} ${at.slice(0, SAID).join(', ')}${more > 0 ? ` and ${more} more` : ''})`; });
  return { title: name ? textOf(name).replace(/\s+/g, ' ').trim() : '', nodes: kept, left };
}
