// @ts-check
/**
 * print.js: a screen of a document as markup, in one of its states. It imports document.js. Reads only: nothing here makes a document.
 *
 *   resolve(doc, screen, state?) → { tree, problems }   the screen in that state ('base': as built): patches applied, binds read from the data
 *   print(doc, screen, { state?, ids?, only? }) → { markup, lines, problems }   `only`: a node's id, to print that node alone (every copy an `each` made)
 *   dataFor(doc, screen, state?) → the data that state reads: the document's, with the state's own over it (objects merged, lists replaced)
 *
 * A state's patch on a node: `hidden` true leaves it out, false takes away the `hidden` attribute the base gives it (`state set --show`), `attrs` go over
 * its own (null takes one away; one the patch sets is its own word, `hidden` too), `text` replaces its text, or an element's children.
 * A bind on an element: `each` writes one copy per item of a list, and below it `$item` and `$index` are paths; `attrs` writes a value per
 * attribute (false and null leave it out, true writes it bare); `text` replaces its children with the value. A patch is applied after a bind.
 * A path that leads nowhere, or an `each` that is no list, is a problem `{ node, code: 'binding', message }` and writes nothing.
 * The markup: an element with text directly in it is one line, exactly as its children say; any other element opens and closes on lines of
 * its own, its children indented. `lines[n]` lists the nodes whose start tag is on line n + 1 (the validator names a fault by line and tag).
 * A form that holds a password field and names no `method` is written with `method="post"` (`attrsOf`, which module.js uses too): without one the browser puts the password in the address
 * when no script takes the submit. It is the printers' and not `form add`'s, since a saved design's lines replay to the document it was saved with (doors/store.mjs refuses another).
 * `ids: true` writes each element's id as `data-node`, which `markup` (commands.js) reads back, so a printed screen imports to the same ids.
 */
import { refuse, screenOf, getPath } from './document.js';

/** @typedef {import('./document.js').Doc} Doc */
/** @typedef {{ id: string, tag: string, attrs: Record<string, string | true>, children: Resolved[] } | { id: string, text: string }} Resolved */

export const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
export const KEEPS_SPACE = new Set(['pre', 'textarea']);
/** @param {unknown} s */
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** @param {unknown} s */
export const escAttr = (s) => esc(s).replace(/"/g, '&quot;');

/** @param {any} under @param {any} over @returns {any} */
const merge = (under, over) => (over !== null && typeof over === 'object' && !Array.isArray(over) && under !== null && typeof under === 'object' && !Array.isArray(under)
  ? Object.fromEntries([...new Set([...Object.keys(under), ...Object.keys(over)])].map((k) => [k, Object.hasOwn(over, k) ? merge(under[k], over[k]) : under[k]]))
  : over);

/** @param {Doc} doc @param {string} screen @param {string} state */
function stateOf(doc, screen, state) {
  const s = screenOf(doc, screen) ?? refuse('unknown-id', `@${screen} is no screen of this document`);
  if (state === 'base') return { s, st: { patches: {}, data: {} } };
  if (!Object.hasOwn(s.states, state)) refuse('unknown-state', `@${screen} has no state ${JSON.stringify(state)}: it has base${Object.keys(s.states).map((n) => ', ' + n).join('')}`);
  return { s, st: s.states[state] };
}
/** What a node's start tag says before a bind or a state: its own attributes, and the method a form with a password needs. @param {Doc} doc @param {import('./document.js').ElementNode} node @returns {Record<string, string | true>} */
export function attrsOf(doc, node) {
  /** @param {string} id @returns {boolean} */
  const secret = (id) => { const n = doc.nodes[id]; return 'tag' in n && (String(n.attrs.type).toLowerCase() === 'password' || n.children.some(secret)); };
  return node.tag !== 'form' || 'method' in node.attrs || node.bind?.attrs?.method !== undefined || !node.children.some(secret) ? { ...node.attrs } : { ...node.attrs, method: 'post' };
}
/** @param {Doc} doc @param {string} screen @param {string} [state] */
export const dataFor = (doc, screen, state = 'base') => merge(doc.data, stateOf(doc, screen, state).st.data);

/** @param {Doc} doc @param {string} screen @param {string} [state] @returns {{ tree: Resolved[], problems: { node: string, code: string, message: string }[] }} */
export function resolve(doc, screen, state = 'base') {
  const { s, st } = stateOf(doc, screen, state), data = merge(doc.data, st.data);
  /** @type {{ node: string, code: string, message: string }[]} */ const problems = [];
  /** @param {string} id @param {Record<string, unknown>} scope @returns {Resolved[]} */
  const one = (id, scope) => {
    const node = doc.nodes[id], patch = Object.hasOwn(st.patches, id) ? st.patches[id] : {};
    if (patch.hidden) return [];
    if ('text' in node) return [{ id, text: patch.text ?? node.text }];
    const read = (/** @type {string} */ path, /** @type {Record<string, unknown>} */ sc) => getPath({ ...data, ...sc }, path);
    const miss = (/** @type {string} */ path, /** @type {string} */ what) => { problems.push({ node: id, code: 'binding', message: `@${id} binds ${what} to ${path}, which is not in the data${state === 'base' ? '' : ` of the state ${state}`}: set it (data set ${path} …) or bind another path` }); };
    /** @param {Record<string, unknown>} sc @returns {Resolved} */
    const build = (sc) => {
      /** @type {Record<string, string | true>} */ const attrs = attrsOf(doc, node);
      for (const [name, path] of Object.entries(node.bind?.attrs ?? {})) {
        const v = read(path, sc);
        if (v === undefined) miss(path, name); else if (v === false || v === null) delete attrs[name]; else attrs[name] = v === true ? true : typeof v === 'object' ? JSON.stringify(v) : String(v);
      }
      if (patch.hidden === false) delete attrs.hidden;
      for (const [name, v] of Object.entries(patch.attrs ?? {})) { if (v === null) delete attrs[name]; else attrs[name] = v; }
      /** @type {Resolved[]} */ let children;
      if (patch.text !== undefined) children = [{ id: `${id}:text`, text: patch.text }];
      else if (node.bind?.text !== undefined) { const v = read(node.bind.text, sc); if (v === undefined) { miss(node.bind.text, 'its text'); children = []; } else children = [{ id: `${id}:text`, text: v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v) }]; }
      else children = node.children.flatMap((c) => one(c, sc));
      return { id, tag: node.tag, attrs, children };
    };
    if (node.bind?.each === undefined) return [build(scope)];
    const list = read(node.bind.each, scope);
    if (!Array.isArray(list)) { problems.push({ node: id, code: 'binding', message: `@${id} repeats over ${node.bind.each}, which is ${list === undefined ? 'not in the data' : 'not a list'}${state === 'base' ? '' : ` in the state ${state}`}: set a list there (data set ${node.bind.each} […])` }); return []; }
    return list.map((item, i) => build({ ...scope, $item: item, $index: i }));
  };
  return { tree: s.children.flatMap((c) => one(c, {})), problems };
}

/** @param {Doc} doc @param {string} screen @param {{ state?: string, ids?: boolean, only?: string }} [options] */
export function print(doc, screen, { state = 'base', ids = false, only } = {}) {
  const whole = resolve(doc, screen, state), problems = whole.problems;
  /** @param {Resolved[]} list @returns {Resolved[]} */
  const pick = (list) => list.flatMap((n) => (n.id === only ? [n] : 'children' in n ? pick(n.children) : []));
  const tree = only === undefined ? whole.tree : pick(whole.tree);
  /** @type {string[]} */ const out = [];
  /** @type {string[][]} */ const lines = [];
  /** @param {Extract<Resolved, { tag: string }>} n */
  const open = (n) => `<${n.tag}${ids ? ` data-node="${escAttr(n.id)}"` : ''}${Object.entries(n.attrs).filter(([k]) => !(ids && k === 'data-node')).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escAttr(v)}"`)).join('')}>`;
  /** One line's worth: the element and everything in it, as written. @param {Resolved} n @param {string[]} started @returns {string} */
  const inline = (n, started) => {
    if ('text' in n) return esc(n.text);
    started.push(n.id);
    return VOID.has(n.tag) ? open(n) : `${open(n)}${n.children.map((c) => inline(c, started)).join('')}</${n.tag}>`;
  };
  /** @param {Resolved} n @param {number} depth */
  const block = (n, depth) => {
    const pad = '  '.repeat(depth);
    if ('text' in n || VOID.has(n.tag) || KEEPS_SPACE.has(n.tag) || !n.children.length || n.children.some((c) => 'text' in c)) { /** @type {string[]} */ const started = []; out.push(pad + inline(n, started)); lines.push(started); return; }
    out.push(pad + open(n)); lines.push([n.id]);
    for (const c of n.children) block(c, depth + 1);
    out.push(`${pad}</${n.tag}>`); lines.push([]);
  };
  for (const n of tree) block(n, 0);
  return { markup: out.join('\n'), lines, problems };
}
