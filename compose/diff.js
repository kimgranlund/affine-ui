// @ts-check
/**
 * diff.js: the one diff format: what differs between two documents, as data and as lines. It imports document.js. Reads only.
 *
 *   diff(before, after) → Diff
 *   diffLines(d, { cap = 40 }) → string[]   one line per entry: `+` added, `-` removed, `>` moved, `~` changed; at most `cap` of each kind of node
 *   size(d) → number              how many screens, nodes, states and flows it touches: what the policy gate counts
 *
 * Diff: `{ name?, screens: { added, removed, changed }, nodes: { added, removed, moved, changed }, flows: { added, removed, changed },
 * theme?, tokens, data }`. Everything is named by id. A pair `[before, after]` holds a value on both sides, null where there was none.
 * A node is `moved` when its parent differs, or when it left its order among the siblings that stayed (the fewest such nodes are named).
 * An id that is an element on one side and a text on the other is removed and added. Two documents with different digests differ here in at least one entry.
 * It is computed from the two documents, never from the steps, so a plan's diff and the applied one cannot disagree.
 */
import { canonical } from './document.js';

/** @typedef {import('./document.js').Doc} Doc */

/** The ids of `b` that are not in a longest common subsequence with `a`: the fewest that moved. @param {string[]} a @param {string[]} b */
function outOfOrder(a, b) {
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const kept = new Set();
  for (let i = 0, j = 0; i < n && j < m;) { if (a[i] === b[j]) { kept.add(a[i]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
  return b.filter((id) => !kept.has(id));
}
/** @param {Record<string, any>} a @param {Record<string, any>} b @returns {Record<string, [any, any]>} */
function pairs(a, b) {
  /** @type {Record<string, [any, any]>} */ const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = Object.hasOwn(a, k) ? a[k] : null, y = Object.hasOwn(b, k) ? b[k] : null; if (canonical(x) !== canonical(y)) out[k] = [x, y]; }
  return out;
}
/** @param {import('./document.js').Node} n */
const brief = (n) => ('text' in n ? { id: n.id, text: n.text, parent: n.parent } : { id: n.id, tag: n.tag, parent: n.parent });

/** @param {Doc} before @param {Doc} after */
export function diff(before, after) {
  const kept = (/** @type {Doc} */ from, /** @type {Doc} */ to, /** @type {string} */ id) => Object.hasOwn(to.nodes, id) && 'text' in from.nodes[id] === 'text' in to.nodes[id];
  const was = new Map(before.screens.map((s) => [s.id, s])), now = new Map(after.screens.map((s) => [s.id, s]));
  const screens = {
    added: after.screens.filter((s) => !was.has(s.id)).map((s) => ({ id: s.id, name: s.name })),
    removed: before.screens.filter((s) => !now.has(s.id)).map((s) => ({ id: s.id, name: s.name })),
    changed: /** @type {any[]} */ ([]),
  };
  const order = outOfOrder(before.screens.map((s) => s.id).filter((id) => now.has(id)), after.screens.map((s) => s.id).filter((id) => was.has(id)));
  for (const s of after.screens) {
    const o = was.get(s.id); if (!o) continue;
    const states = { added: Object.keys(s.states).filter((n) => !Object.hasOwn(o.states, n)), removed: Object.keys(o.states).filter((n) => !Object.hasOwn(s.states, n)), changed: Object.keys(s.states).filter((n) => Object.hasOwn(o.states, n) && canonical(o.states[n]) !== canonical(s.states[n])) };
    const entry = { id: s.id, ...(o.name !== s.name ? { name: [o.name, s.name] } : {}), ...(order.includes(s.id) ? { moved: true } : {}), ...(states.added.length + states.removed.length + states.changed.length ? { states } : {}) };
    if (Object.keys(entry).length > 1) screens.changed.push(entry);
  }
  const nodes = { added: /** @type {any[]} */ ([]), removed: /** @type {any[]} */ ([]), moved: /** @type {any[]} */ ([]), changed: /** @type {any[]} */ ([]) };
  if (before.nodes !== after.nodes || before.screens !== after.screens) {
    for (const id of Object.keys(after.nodes)) if (!kept(after, before, id)) nodes.added.push(brief(after.nodes[id]));
    for (const id of Object.keys(before.nodes)) if (!kept(before, after, id)) nodes.removed.push(brief(before.nodes[id]));
    /** @param {Doc} doc @returns {Map<string, string[]>} */
    const lists = (doc) => new Map([...doc.screens.map((s) => /** @type {[string, string[]]} */ ([s.id, s.children])), ...Object.values(doc.nodes).filter((n) => 'children' in n).map((n) => /** @type {[string, string[]]} */ ([n.id, /** @type {any} */ (n).children]))]);
    const oldLists = lists(before), reordered = new Set();
    for (const [holder, list] of lists(after)) { const old = oldLists.get(holder); if (old && old !== list) for (const id of outOfOrder(old.filter((id) => list.includes(id)), list.filter((id) => old.includes(id)))) reordered.add(id); }
    for (const [id, n] of Object.entries(after.nodes)) {
      if (!kept(after, before, id)) continue;
      const o = before.nodes[id];
      if (o.parent !== n.parent || reordered.has(id)) { const list = /** @type {string[]} */ (lists(after).get(n.parent)); nodes.moved.push({ id, from: o.parent, to: n.parent, before: list[list.indexOf(id) + 1] ?? null }); }
      if (o === n) continue;
      const entry = { id, ...('text' in n && 'text' in o ? (o.text !== n.text ? { text: [o.text, n.text] } : {}) : {}), ...('tag' in n && 'tag' in o ? { ...(o.tag !== n.tag ? { tag: [o.tag, n.tag] } : {}), ...(Object.keys(pairs(o.attrs, n.attrs)).length ? { attrs: pairs(o.attrs, n.attrs) } : {}), ...(canonical(o.bind ?? null) !== canonical(n.bind ?? null) ? { bind: [o.bind ?? null, n.bind ?? null] } : {}) } : {}) };
      if (Object.keys(entry).length > 1) nodes.changed.push(entry);
    }
  }
  const flows = { added: Object.values(after.flows).filter((f) => !Object.hasOwn(before.flows, f.id)), removed: Object.values(before.flows).filter((f) => !Object.hasOwn(after.flows, f.id)),
    changed: Object.values(after.flows).flatMap((f) => { const p = Object.hasOwn(before.flows, f.id) ? pairs(before.flows[f.id], f) : {}; return Object.keys(p).length ? [{ id: f.id, ...p }] : []; }) };
  return { ...(before.name !== after.name ? { name: [before.name, after.name] } : {}), screens, nodes, flows, ...(before.theme.id !== after.theme.id ? { theme: [before.theme.id, after.theme.id] } : {}), tokens: pairs(before.theme.tokens, after.theme.tokens), data: pairs(before.data, after.data) };
}

/** @param {ReturnType<typeof diff>} d */
export const size = (d) => d.screens.added.length + d.screens.removed.length + d.screens.changed.length + d.nodes.added.length + d.nodes.removed.length + d.nodes.moved.length + d.nodes.changed.length + d.flows.added.length + d.flows.removed.length + d.flows.changed.length;

/** @param {any} v */
const short = (v) => { const s = v === null ? 'none' : v === true ? 'on' : typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v); return s.length > 60 ? s.slice(0, 57) + '…' : s; };
/** @param {ReturnType<typeof diff>} d @param {{ cap?: number }} [options] @returns {string[]} */
export function diffLines(d, { cap = 40 } = {}) {
  /** @type {string[]} */ const out = [];
  if (d.name) out.push(`~ document ${short(d.name[0])} → ${short(d.name[1])}`);
  for (const s of d.screens.added) out.push(`+ screen @${s.id} ${short(s.name)}`);
  for (const s of d.screens.removed) out.push(`- screen @${s.id} ${short(s.name)}`);
  for (const s of d.screens.changed) out.push(`~ screen @${s.id}${s.name ? ` name ${short(s.name[0])} → ${short(s.name[1])}` : ''}${s.moved ? ' moved' : ''}${s.states ? ` states${s.states.added.map((/** @type {string} */ n) => ' +' + n).join('')}${s.states.removed.map((/** @type {string} */ n) => ' -' + n).join('')}${s.states.changed.map((/** @type {string} */ n) => ' ~' + n).join('')}` : ''}`);
  const some = (/** @type {any[]} */ list, /** @type {(x: any) => string} */ line) => { for (const x of list.slice(0, cap)) out.push(line(x)); if (list.length > cap) out.push(`  … and ${list.length - cap} more`); };
  some(d.nodes.added, (n) => `+ @${n.id} ${n.tag ?? short(n.text)} in @${n.parent}`);
  some(d.nodes.removed, (n) => `- @${n.id} ${n.tag ?? short(n.text)}`);
  some(d.nodes.moved, (n) => `> @${n.id} ${n.from === n.to ? `in @${n.to}` : `from @${n.from} to @${n.to}`}${n.before ? ` before @${n.before}` : ', last'}`);
  some(d.nodes.changed, (n) => `~ @${n.id}${n.tag ? ` tag ${n.tag[0]} → ${n.tag[1]}` : ''}${n.text ? ` text ${short(n.text[0])} → ${short(n.text[1])}` : ''}${Object.entries(n.attrs ?? {}).map(([k, v]) => ` ${k} ${short(/** @type {any} */ (v)[0])} → ${short(/** @type {any} */ (v)[1])}`).join(',')}${n.bind ? ` bind ${short(n.bind[0])} → ${short(n.bind[1])}` : ''}`);
  for (const f of d.flows.added) out.push(`+ flow @${f.id} @${f.from} ${f.on} → @${f.to}${f.state ? ` (${f.state})` : ''}`);
  for (const f of d.flows.removed) out.push(`- flow @${f.id} @${f.from} ${f.on} → @${f.to}`);
  for (const { id, ...f } of d.flows.changed) out.push(`~ flow @${id}${Object.entries(f).map(([k, v]) => ` ${k} ${short(/** @type {any} */ (v)[0])} → ${short(/** @type {any} */ (v)[1])}`).join(',')}`);
  if (d.theme) out.push(`~ theme ${d.theme[0]} → ${d.theme[1]}`);
  for (const [k, v] of Object.entries(d.tokens)) out.push(`~ token ${k} ${short(v[0])} → ${short(v[1])}`);
  for (const [k, v] of Object.entries(d.data)) out.push(`~ data ${k} ${short(v[0])} → ${short(v[1])}`);
  return out;
}
