// @ts-check
/**
 * select.js: a target (spell.js) as the node ids it names in a document, in document order. It imports document.js. Reads only.
 *
 *   targets(doc, parts, handles) → string[]
 *
 * `@id` is that node. `$name` is the ids a handle holds that the document still has. `@scope >> tag[attr=value]` is every element below
 * the scope (a node or a screen; `*`: every screen) whose tag is `tag` (`*`: any) and that passes each test: `[attr]` it has the
 * attribute, `[attr=value]` it has that value. `+` joins two sets, `&` keeps what both hold, `-` takes the second from the first.
 * Refused, with what is there: an id the document lacks, a handle nobody set, and a selector or a whole target that matches nothing.
 * A set that silently matched nothing would make the step after it a step on nothing.
 */
import { refuse, screenOf, holds, subtree } from './document.js';

/** @typedef {import('./document.js').Doc} Doc */

/** Every node id of the document in document order. @param {Doc} doc */
const inOrder = (doc) => doc.screens.flatMap((s) => s.children.flatMap((c) => subtree(doc, c)));

/** @param {Doc} doc @param {any} term @param {Record<string, string[]>} handles @returns {string[]} */
function termIds(doc, term, handles) {
  if (term.id !== undefined) {
    if (!Object.hasOwn(doc.nodes, term.id)) refuse('unknown-id', `@${term.id} is ${holds(doc, term.id) ? `a ${holds(doc, term.id)}, not a node: name the nodes in it with @${term.id} >> *` : 'no node of this document; read the ids with: tree'}`);
    return [term.id];
  }
  if (term.handle !== undefined) {
    if (!Object.hasOwn(handles, term.handle)) refuse('unknown-handle', `$${term.handle} was never set${Object.keys(handles).length ? `: the handles are ${Object.keys(handles).map((h) => '$' + h).join(', ')}` : ''}; a find sets one`, 'find * >> ui-button --as=$buttons');
    return handles[term.handle].filter((id) => Object.hasOwn(doc.nodes, id));
  }
  const { scope, select } = term;
  /** @type {string[]} */ let pool;
  if (scope.all) pool = inOrder(doc);
  else if (scope.handle !== undefined) pool = termIds(doc, scope, handles).flatMap((id) => subtree(doc, id).slice(1));
  else { const s = screenOf(doc, scope.id); pool = s ? s.children.flatMap((c) => subtree(doc, c)) : Object.hasOwn(doc.nodes, scope.id) ? subtree(doc, scope.id).slice(1) : refuse('unknown-id', `@${scope.id} is no screen or node of this document`); }
  const hit = [...new Set(pool)].filter((id) => { const n = doc.nodes[id]; return 'tag' in n && (select.tag === '*' || n.tag === select.tag) && select.tests.every((/** @type {any} */ t) => Object.hasOwn(n.attrs, t.name) && (t.value === undefined || n.attrs[t.name] === t.value)); });
  if (!hit.length) {
    const tags = [...new Set(pool.map((id) => /** @type {any} */ (doc.nodes[id]).tag).filter(Boolean))];
    refuse('no-match', `${select.tag}${select.tests.map((/** @type {any} */ t) => `[${t.name}${t.value === undefined ? '' : '=' + t.value}]`).join('')} matches nothing ${scope.all ? 'in the document' : `in @${scope.id ?? '$' + scope.handle}`}${tags.length ? `, which holds ${tags.join(', ')}` : ', which is empty'}`);
  }
  return hit;
}

/** @param {Doc} doc @param {any[]} parts @param {Record<string, string[]>} [handles] @returns {string[]} */
export function targets(doc, parts, handles = {}) {
  let set = termIds(doc, parts[0], handles);
  for (let i = 1; i < parts.length; i += 2) {
    const other = termIds(doc, parts[i + 1], handles), has = new Set(other);
    set = parts[i] === '+' ? [...new Set([...set, ...other])] : parts[i] === '&' ? set.filter((id) => has.has(id)) : set.filter((id) => !has.has(id));
  }
  if (!set.length) refuse('no-match', 'the target names no node: the sets it joins leave nothing');
  const order = new Map(inOrder(doc).map((id, i) => [id, i]));
  return set.sort((a, b) => /** @type {number} */ (order.get(a)) - /** @type {number} */ (order.get(b)));
}
