// @ts-check
/**
 * ops.js: the primitive steps (each an op), the only code that makes a new document. It imports document.js.
 *
 *   OPS                       { [name]: Op }, in the order `describe` lists them
 *   apply(doc, step, world?) → { doc, inverse, warnings }     never writes its input; `inverse` is the steps that, applied in order, give `doc` back
 *   applyAll(doc, steps, world?) → { doc, inverse, warnings } the steps in order; the inverse of the whole, in the order to apply it
 *   tagOk(tag), attrOk(name, value, tag)                    throw a Refusal for a tag or an attribute a document may not hold (page.js asks them too)
 *   registryHash()            16 hex digits over each op's name and argument schema: a script made under another hash may replay differently
 *
 * A step is `{ op, args }`, plain data. An op is declared once: `summary`, `args` (a JSON Schema), `hints` (readOnly is always false here;
 * destructive: it takes something away; idempotent: twice is once), `inverse` (for an op that adds: the op that takes it back) and `run`.
 * An op mints nothing and reads no clock: every id is in its args, so a step replays to the same document (session.js mints and records).
 * A refused step throws a Refusal (document.js) and changes nothing. What markup is legal is not decided here: gate.js asks the validator.
 * `world` is what the document stands in: `{ themes?: string[], constants?: [{ name, default }] }`; an op checks a theme or a constant
 * against it only when the list is given.
 */
import { refuse, screenOf, holds, owner, childrenOf, subtree, nextSibling, treeOf, getPath, setPath, segments, canonical, hash } from './document.js';

/** @typedef {import('./document.js').Doc} Doc @typedef {import('./document.js').Tree} Tree @typedef {import('./document.js').Node} Node */
/** @typedef {{ op: string, args: Record<string, any> }} Step */
/** @typedef {{ themes?: string[], constants?: { name: string, default: string }[] }} World */
/** @typedef {{ summary: string, args: object, hints: { readOnly: false, destructive: boolean, idempotent: boolean }, inverse?: string, example: Step, run: (doc: Doc, args: any, world: World) => { doc: Doc, inverse: Step[], warnings?: string[] } }} Op */

export const ID = /^[A-Za-z][\w-]*$/;
const TAG = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$|^[a-z]+[A-Z][A-Za-z]*$/; // lower case, a custom element's hyphens, or an svg tag's camel case (linearGradient)
const ATTR = /^[A-Za-z_][\w:.-]*$/;
const EVENT = /^[a-z][a-z0-9-]*$/;
/** Tags that run or load code, restyle the page or are not content: refused in a document, whoever asks. */
export const REFUSED_TAGS = ['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'html', 'head', 'body', 'frame', 'frameset', 'noscript'];
const URL_ATTRS = ['href', 'src', 'action', 'formaction', 'poster', 'data', 'xlink:href'];

/** @param {string} name @param {unknown} value @param {string} tag */
export function attrOk(name, value, tag) {
  if (!ATTR.test(name)) refuse('attribute', `${JSON.stringify(name)} is not an attribute name`);
  const lower = name.toLowerCase();
  if (lower.startsWith('on')) refuse('attribute', `${name}: a document holds no event handler; say what the press leads to with a flow`, 'flow add @to-done from @pay to @done');
  if (lower === 'style' || lower === 'srcdoc') refuse('attribute', `${name}: a document holds no inline ${lower}; lay out with ui-stack, ui-grid and ui-tier and set looks with a token (token set) or a prop of ${tag}`);
  if (value !== true && typeof value !== 'string') refuse('attribute', `${name} takes a string, or true for a bare attribute, not ${JSON.stringify(value)}`);
  if (typeof value === 'string' && URL_ATTRS.includes(lower) && /^(?:javascript|vbscript|data:text\/html)/i.test(value.replace(/[\u0000- ]/g, ''))) refuse('attribute', `${name}=${JSON.stringify(value)}: a document holds no script URL`);
}
/** @param {string} tag */
export function tagOk(tag) {
  if (typeof tag !== 'string' || !TAG.test(tag)) refuse('tag', `${JSON.stringify(tag)} is not a tag name: write it in lower case, such as ui-button or section`);
  if (REFUSED_TAGS.includes(tag)) refuse('tag', `<${tag}> is not content: a document holds elements of the kit and native content elements`);
}
/** @param {any} bind */
function bindOk(bind) {
  if (bind === null || typeof bind !== 'object' || Array.isArray(bind)) refuse('bind', 'a bind is { text?, attrs?, each? }, each a data path');
  for (const k of Object.keys(bind)) if (!['text', 'attrs', 'each'].includes(k)) refuse('bind', `a bind has no ${k}: it has text, attrs and each`);
  if (bind.text !== undefined) segments(bind.text);
  if (bind.each !== undefined) segments(bind.each);
  if (bind.attrs !== undefined) { if (bind.attrs === null || typeof bind.attrs !== 'object') refuse('bind', 'a bind\'s attrs maps an attribute to a data path'); for (const [k, v] of Object.entries(bind.attrs)) { if (!ATTR.test(k) || k.toLowerCase().startsWith('on') || k.toLowerCase() === 'style') refuse('bind', `${k} is not an attribute a bind may write`); segments(/** @type {string} */ (v)); } }
  if (!Object.keys(bind).length || (bind.attrs && !Object.keys(bind.attrs).length && bind.text === undefined && bind.each === undefined)) refuse('bind', 'a bind with nothing in it binds nothing: pass null to take a bind away');
}
/** @param {Doc} doc @param {string} id @param {string} what */
const freshId = (doc, id, what) => { if (typeof id !== 'string' || !ID.test(id)) refuse('id', `${JSON.stringify(id)} is not an id: a letter, then letters, digits, - or _`); const h = holds(doc, id); if (h) refuse('id-taken', `@${id} is already a ${h}: ${what} needs an id nothing has`); };
/** @param {Doc} doc @param {string} id @returns {import('./document.js').Screen} */
const needScreen = (doc, id) => screenOf(doc, id) ?? refuse('unknown-id', `@${id} is ${holds(doc, id) ? `a ${holds(doc, id)}, not a screen` : 'no screen of this document'}${doc.screens.length ? `; the screens are ${doc.screens.map((s) => '@' + s.id).join(', ')}` : '; add one first'}`, 'screen add @home name="Home"');
/** @param {Doc} doc @param {string} id @returns {Node} */
const needNode = (doc, id) => (Object.hasOwn(doc.nodes, id) ? doc.nodes[id] : refuse('unknown-id', `@${id} is ${holds(doc, id) ? `a ${holds(doc, id)}, not a node` : 'no node of this document'}; read the ids with: tree`));
/** @param {Doc} doc @param {string} id @returns {import('./document.js').ElementNode} */
const needElement = (doc, id) => { const n = needNode(doc, id); if ('text' in n) refuse('not-element', `@${id} is text: only an element has attributes, a tag, a bind or children`); return /** @type {any} */ (n); };
/** The list an id holds, for a parent. @param {Doc} doc @param {string} id */
const needParent = (doc, id) => childrenOf(doc, id) ?? refuse('unknown-id', holds(doc, id) ? `@${id} holds no children: a parent is a screen or an element` : `@${id} is no screen or node of this document`);
/** @param {Doc} doc @param {string} screen @param {string} state */
const needState = (doc, screen, state) => { const s = needScreen(doc, screen); if (!Object.hasOwn(s.states, state)) refuse('unknown-state', `@${screen} has no state ${JSON.stringify(state)}${Object.keys(s.states).length ? `; it has ${Object.keys(s.states).join(', ')}` : ''}`, `state add @${screen} ${state}`); return s.states[state]; };
/** @param {string[]} list @param {string} id @param {string | null | undefined} before @param {string} parent */
function insertedAt(list, id, before, parent) {
  if (before === null || before === undefined) return [...list, id];
  const i = list.indexOf(before);
  if (i < 0) refuse('unknown-id', `@${before} is not a child of @${parent}, so nothing can go before it there`);
  return [...list.slice(0, i), id, ...list.slice(i)];
}
/** A copy of the document with one children list replaced. @param {Doc} doc @param {string} holder @param {string[]} children @returns {Doc} */
const withChildren = (doc, holder, children) => (screenOf(doc, holder)
  ? { ...doc, screens: doc.screens.map((s) => (s.id === holder ? { ...s, children } : s)) }
  : { ...doc, nodes: { ...doc.nodes, [holder]: { .../** @type {any} */ (doc.nodes[holder]), children } } });
/** @param {Doc} doc @param {string} id @param {(s: import('./document.js').Screen) => import('./document.js').Screen} f @returns {Doc} */
const withScreen = (doc, id, f) => ({ ...doc, screens: doc.screens.map((s) => (s.id === id ? f(s) : s)) });
/** @param {Record<string, any>} o @param {string[]} keys */
const without = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

/** Flattens a tree into node records under `parent`, refusing a bad or taken id on the way. @param {Doc} doc @param {Tree} tree @param {string} parent @param {Record<string, Node>} into */
function plant(doc, tree, parent, into) {
  if (tree === null || typeof tree !== 'object') refuse('tree', 'a tree is { id, tag, attrs?, children? } or { id, text }');
  freshId(doc, tree.id, 'a new node');
  if (Object.hasOwn(into, tree.id)) refuse('id-taken', `@${tree.id} is twice in the tree`);
  if ('text' in tree) {
    if (typeof tree.text !== 'string') refuse('tree', `@${tree.id}: text is a string`);
    for (const k of Object.keys(tree)) if (k !== 'id' && k !== 'text') refuse('tree', `@${tree.id} is text and has no ${k}`);
    into[tree.id] = { id: tree.id, parent, text: tree.text };
    return;
  }
  for (const k of Object.keys(tree)) if (!['id', 'tag', 'attrs', 'children', 'bind'].includes(k)) refuse('tree', `@${tree.id} has no ${k}: an element has tag, attrs, children and bind`);
  tagOk(tree.tag);
  const attrs = tree.attrs ?? {};
  if (attrs === null || typeof attrs !== 'object' || Array.isArray(attrs)) refuse('tree', `@${tree.id}: attrs maps names to values`);
  for (const [k, v] of Object.entries(attrs)) attrOk(k, v, tree.tag);
  if (tree.bind !== undefined) bindOk(tree.bind);
  const children = tree.children ?? [];
  if (!Array.isArray(children)) refuse('tree', `@${tree.id}: children is a list`);
  into[tree.id] = { id: tree.id, parent, tag: tree.tag, attrs: { ...attrs }, children: children.map((c) => c?.id), ...(tree.bind ? { bind: tree.bind } : {}) };
  for (const c of children) plant(doc, c, tree.id, into);
}
/** What leaves with a set of nodes or a state, as steps that put it back: the patches on those nodes and the flows from them. */
/** @param {Doc} doc @param {Set<string>} gone @param {import('./document.js').Screen | undefined} screen @returns {{ doc: Doc, back: Step[] }} */
function sweep(doc, gone, screen) {
  /** @type {Step[]} */ const back = [];
  let out = doc;
  if (screen) {
    for (const [name, st] of Object.entries(screen.states)) for (const node of Object.keys(st.patches)) if (gone.has(node)) back.push({ op: 'setPatch', args: { screen: screen.id, state: name, node, patch: st.patches[node] } });
    if (back.length) out = withScreen(out, screen.id, (s) => ({ ...s, states: Object.fromEntries(Object.entries(s.states).map(([n, st]) => [n, { ...st, patches: without(st.patches, [...gone]) }])) }));
  }
  const flows = Object.values(out.flows).filter((f) => gone.has(f.from));
  for (const f of flows) back.push({ op: 'addFlow', args: { ...f } });
  if (flows.length) out = { ...out, flows: without(out.flows, flows.map((f) => f.id)) };
  return { doc: out, back };
}
/** What puts the data back after a write at `path`: unset the first step of the path that was not there, or set back the outermost list on the way (a list is replaced whole, so an index never shifts under an undo), or set the old value. @param {any} data @param {string} path @returns {{ path: string, value?: unknown }} */
function dataBack(data, path) {
  const parts = segments(path);
  for (let i = 1; i <= parts.length; i++) {
    const prefix = parts.slice(0, i).join('.'), v = getPath(data, prefix);
    if (v === undefined) return { path: prefix };
    if (Array.isArray(v) && i < parts.length) return { path: prefix, value: v };
  }
  return { path, value: getPath(data, path) };
}
const idArg = { type: 'string', pattern: ID.source };
const attrsArg = { type: 'object', additionalProperties: { type: ['string', 'boolean', 'null'] } };
/** @param {Record<string, object>} properties @param {string[]} required */
const schema = (properties, required) => ({ type: 'object', properties, required, additionalProperties: false });

/** @type {Record<string, Op>} */
export const OPS = {
  insertTree: {
    summary: 'Put a new element or text, with what is inside it, into a screen or an element.',
    args: schema({ parent: idArg, before: { ...idArg, type: ['string', 'null'] }, tree: { type: 'object' } }, ['parent', 'tree']),
    hints: { readOnly: false, destructive: false, idempotent: false }, inverse: 'removeNode',
    example: { op: 'insertTree', args: { parent: 'home', before: null, tree: { id: 'save', tag: 'ui-button', attrs: { variant: 'primary' }, children: [{ id: 'save-text', text: 'Save' }] } } },
    run(doc, { parent, before = null, tree }) {
      const list = needParent(doc, parent);
      /** @type {Record<string, Node>} */ const fresh = {};
      plant(doc, tree, parent, fresh);
      const next = withChildren({ ...doc, nodes: { ...doc.nodes, ...fresh } }, parent, insertedAt(list, tree.id, before, parent));
      return { doc: next, inverse: [{ op: 'removeNode', args: { id: tree.id } }] };
    },
  },
  removeNode: {
    summary: 'Take a node out, with everything inside it, the state patches on those nodes and the flows that start at them.',
    args: schema({ id: idArg }, ['id']),
    hints: { readOnly: false, destructive: true, idempotent: false },
    example: { op: 'removeNode', args: { id: 'save' } },
    run(doc, { id }) {
      const node = needNode(doc, id), gone = new Set(subtree(doc, id)), screen = owner(doc, id);
      const put = { op: 'insertTree', args: { parent: node.parent, before: nextSibling(doc, id), tree: treeOf(doc, id) } };
      const swept = sweep(doc, gone, screen);
      const next = withChildren({ ...swept.doc, nodes: without(swept.doc.nodes, [...gone]) }, node.parent, /** @type {string[]} */ (childrenOf(swept.doc, node.parent)).filter((c) => c !== id));
      return { doc: next, inverse: [put, ...swept.back] };
    },
  },
  moveNode: {
    summary: 'Move a node, with everything inside it, to another parent or another place among its siblings.',
    args: schema({ id: idArg, parent: idArg, before: { ...idArg, type: ['string', 'null'] } }, ['id', 'parent']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'moveNode', args: { id: 'save', parent: 'actions', before: null } },
    run(doc, { id, parent, before = null }) {
      const node = needNode(doc, id);
      needParent(doc, parent);
      if (before === id) refuse('move', `@${id} cannot go before itself`);
      if (subtree(doc, id).includes(parent)) refuse('move', `@${parent} is @${id} or inside it: a node cannot move into itself`);
      const from = owner(doc, id), to = owner(doc, parent);
      if (from && to && from.id !== to.id) {
        const inside = new Set(subtree(doc, id));
        const held = Object.entries(from.states).filter(([, st]) => Object.keys(st.patches).some((n) => inside.has(n))).map(([n]) => n);
        if (held.length) refuse('move', `@${id} is patched by @${from.id}'s state ${held.join(', ')}, which does not follow it to @${to.id}: clear those patches first`, `state clear @${from.id} ${held[0]} @${id}`);
      }
      const back = { op: 'moveNode', args: { id, parent: node.parent, before: nextSibling(doc, id) } };
      const lifted = withChildren(doc, node.parent, /** @type {string[]} */ (childrenOf(doc, node.parent)).filter((c) => c !== id));
      const placed = withChildren(lifted, parent, insertedAt(/** @type {string[]} */ (childrenOf(lifted, parent)), id, before, parent));
      return { doc: { ...placed, nodes: { ...placed.nodes, [id]: { ...placed.nodes[id], parent } } }, inverse: [back] };
    },
  },
  setAttrs: {
    summary: 'Set attributes on an element: a string, true for a bare attribute, null to take one away.',
    args: schema({ id: idArg, attrs: attrsArg }, ['id', 'attrs']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setAttrs', args: { id: 'save', attrs: { variant: 'quiet', disabled: true, name: null } } },
    run(doc, { id, attrs }) {
      const node = needElement(doc, id), next = { ...node.attrs }, before = /** @type {Record<string, string | true | null>} */ ({});
      for (const [k, v] of Object.entries(attrs)) {
        before[k] = Object.hasOwn(node.attrs, k) ? node.attrs[k] : null;
        if (v === null || v === false) delete next[k]; else { attrOk(k, v, node.tag); next[k] = v; }
      }
      return { doc: { ...doc, nodes: { ...doc.nodes, [id]: { ...node, attrs: next } } }, inverse: [{ op: 'setAttrs', args: { id, attrs: before } }] };
    },
  },
  setText: {
    summary: 'Change what a text node says.',
    args: schema({ id: idArg, text: { type: 'string' } }, ['id', 'text']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setText', args: { id: 'save-text', text: 'Save changes' } },
    run(doc, { id, text }) {
      const node = needNode(doc, id);
      if (!('text' in node)) refuse('not-text', `@${id} is an element: setText changes a text node; the text command finds or makes one inside an element`, `text @${id} "…"`);
      return { doc: { ...doc, nodes: { ...doc.nodes, [id]: { ...node, text } } }, inverse: [{ op: 'setText', args: { id, text: /** @type {any} */ (node).text } }] };
    },
  },
  setTag: {
    summary: 'Change an element\'s tag and keep its id, attributes and children.',
    args: schema({ id: idArg, tag: { type: 'string' } }, ['id', 'tag']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setTag', args: { id: 'title', tag: 'h2' } },
    run(doc, { id, tag }) {
      const node = needElement(doc, id);
      tagOk(tag);
      return { doc: { ...doc, nodes: { ...doc.nodes, [id]: { ...node, tag } } }, inverse: [{ op: 'setTag', args: { id, tag: node.tag } }] };
    },
  },
  setBind: {
    summary: 'Bind an element to the data: its text, attributes, or one copy of it per item of a list; null takes the bind away.',
    args: schema({ id: idArg, bind: { type: ['object', 'null'] } }, ['id', 'bind']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setBind', args: { id: 'greeting', bind: { text: 'user.name' } } },
    run(doc, { id, bind }) {
      const node = needElement(doc, id);
      if (bind !== null) bindOk(bind);
      const next = bind === null ? without(node, ['bind']) : { ...node, bind };
      return { doc: { ...doc, nodes: { ...doc.nodes, [id]: /** @type {any} */ (next) } }, inverse: [{ op: 'setBind', args: { id, bind: node.bind ?? null } }] };
    },
  },
  addScreen: {
    summary: 'Add an empty screen.',
    args: schema({ id: idArg, name: { type: 'string' }, before: { ...idArg, type: ['string', 'null'] } }, ['id', 'name']),
    hints: { readOnly: false, destructive: false, idempotent: false }, inverse: 'removeScreen',
    example: { op: 'addScreen', args: { id: 'checkout', name: 'Checkout', before: null } },
    run(doc, { id, name, before = null }) {
      freshId(doc, id, 'a new screen');
      if (!name.trim()) refuse('name', 'a screen needs a name a person reads');
      if (before !== null) needScreen(doc, before);
      const ids = insertedAt(doc.screens.map((s) => s.id), id, before, 'the document');
      const all = [...doc.screens, { id, name, children: [], states: {} }];
      return { doc: { ...doc, screens: ids.map((i) => /** @type {any} */ (all.find((s) => s.id === i))) }, inverse: [{ op: 'removeScreen', args: { id } }] };
    },
  },
  removeScreen: {
    summary: 'Take a screen out, with its nodes, its states and every flow from or to it.',
    args: schema({ id: idArg }, ['id']),
    hints: { readOnly: false, destructive: true, idempotent: false },
    example: { op: 'removeScreen', args: { id: 'checkout' } },
    run(doc, { id }) {
      const screen = needScreen(doc, id), at = doc.screens.indexOf(screen);
      /** @type {Step[]} */ const back = [{ op: 'addScreen', args: { id, name: screen.name, before: doc.screens[at + 1]?.id ?? null } }];
      for (const c of screen.children) back.push({ op: 'insertTree', args: { parent: id, before: null, tree: treeOf(doc, c) } });
      for (const [name, st] of Object.entries(screen.states)) {
        back.push({ op: 'addState', args: { screen: id, name } });
        for (const [node, patch] of Object.entries(st.patches)) back.push({ op: 'setPatch', args: { screen: id, state: name, node, patch } });
        for (const [k, v] of Object.entries(st.data)) back.push({ op: 'setStateData', args: { screen: id, state: name, path: k, value: v } });
      }
      const gone = new Set(screen.children.flatMap((c) => subtree(doc, c)));
      const flows = Object.values(doc.flows).filter((f) => gone.has(f.from) || f.to === id);
      for (const f of flows) back.push({ op: 'addFlow', args: { ...f } });
      return { doc: { ...doc, screens: doc.screens.filter((s) => s.id !== id), nodes: without(doc.nodes, [...gone]), flows: without(doc.flows, flows.map((f) => f.id)) }, inverse: back };
    },
  },
  renameScreen: {
    summary: 'Change the name a person reads for a screen; its id stays.',
    args: schema({ id: idArg, name: { type: 'string' } }, ['id', 'name']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'renameScreen', args: { id: 'checkout', name: 'Pay' } },
    run(doc, { id, name }) {
      const screen = needScreen(doc, id);
      if (!name.trim()) refuse('name', 'a screen needs a name a person reads');
      return { doc: withScreen(doc, id, (s) => ({ ...s, name })), inverse: [{ op: 'renameScreen', args: { id, name: screen.name } }] };
    },
  },
  moveScreen: {
    summary: 'Move a screen in the document\'s order.',
    args: schema({ id: idArg, before: { ...idArg, type: ['string', 'null'] } }, ['id']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'moveScreen', args: { id: 'checkout', before: 'home' } },
    run(doc, { id, before = null }) {
      const screen = needScreen(doc, id), at = doc.screens.indexOf(screen);
      if (before === id) refuse('move', `@${id} cannot go before itself`);
      if (before !== null) needScreen(doc, before);
      const rest = doc.screens.filter((s) => s.id !== id), i = before === null ? rest.length : rest.findIndex((s) => s.id === before);
      return { doc: { ...doc, screens: [...rest.slice(0, i), screen, ...rest.slice(i)] }, inverse: [{ op: 'moveScreen', args: { id, before: doc.screens[at + 1]?.id ?? null } }] };
    },
  },
  addState: {
    summary: 'Add a named state to a screen: a set of patches and data over the screen as built.',
    args: schema({ screen: idArg, name: { type: 'string', pattern: '^[a-z][a-z0-9-]*$' } }, ['screen', 'name']),
    hints: { readOnly: false, destructive: false, idempotent: false }, inverse: 'removeState',
    example: { op: 'addState', args: { screen: 'checkout', name: 'error' } },
    run(doc, { screen, name }) {
      const s = needScreen(doc, screen);
      if (name === 'base') refuse('state', 'base is the screen as built: it has no patches, so it is not a state to add');
      if (Object.hasOwn(s.states, name)) refuse('state', `@${screen} already has the state ${name}`);
      return { doc: withScreen(doc, screen, (x) => ({ ...x, states: { ...x.states, [name]: { patches: {}, data: {} } } })), inverse: [{ op: 'removeState', args: { screen, name } }] };
    },
  },
  removeState: {
    summary: 'Take a state off a screen, with its patches, its data and the flows that lead to it.',
    args: schema({ screen: idArg, name: { type: 'string' } }, ['screen', 'name']),
    hints: { readOnly: false, destructive: true, idempotent: false },
    example: { op: 'removeState', args: { screen: 'checkout', name: 'error' } },
    run(doc, { screen, name }) {
      const st = needState(doc, screen, name);
      /** @type {Step[]} */ const back = [{ op: 'addState', args: { screen, name } }];
      for (const [node, patch] of Object.entries(st.patches)) back.push({ op: 'setPatch', args: { screen, state: name, node, patch } });
      for (const [k, v] of Object.entries(st.data)) back.push({ op: 'setStateData', args: { screen, state: name, path: k, value: v } });
      const flows = Object.values(doc.flows).filter((f) => f.to === screen && f.state === name);
      for (const f of flows) back.push({ op: 'addFlow', args: { ...f } });
      return { doc: { ...withScreen(doc, screen, (x) => ({ ...x, states: without(x.states, [name]) })), flows: without(doc.flows, flows.map((f) => f.id)) }, inverse: back };
    },
  },
  setPatch: {
    summary: 'In one state, change one node: attributes over its own, other text, or hidden; null clears the patch.',
    args: schema({ screen: idArg, state: { type: 'string' }, node: idArg, patch: { type: ['object', 'null'] } }, ['screen', 'state', 'node', 'patch']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setPatch', args: { screen: 'checkout', state: 'error', node: 'email-field', patch: { attrs: { error: 'That email is already taken.' } } } },
    run(doc, { screen, state, node, patch }) {
      const st = needState(doc, screen, state), target = needNode(doc, node);
      if (owner(doc, node)?.id !== screen) refuse('patch', `@${node} is not in @${screen}: a state patches the nodes of its own screen`);
      if (patch !== null) {
        for (const k of Object.keys(patch)) if (!['attrs', 'text', 'hidden'].includes(k)) refuse('patch', `a patch has no ${k}: it has attrs, text and hidden`);
        if (patch.attrs !== undefined) { if ('text' in target) refuse('patch', `@${node} is text and has no attributes`); for (const [k, v] of Object.entries(patch.attrs ?? {})) if (v !== null) attrOk(k, v, /** @type {any} */ (target).tag); else if (!ATTR.test(k)) refuse('attribute', `${JSON.stringify(k)} is not an attribute name`); }
        if (patch.text !== undefined && typeof patch.text !== 'string') refuse('patch', 'a patch\'s text is a string');
        if (patch.hidden !== undefined && typeof patch.hidden !== 'boolean') refuse('patch', 'a patch\'s hidden is true or false');
        if (!Object.keys(patch).length || (patch.attrs && !Object.keys(patch.attrs).length && patch.text === undefined && patch.hidden === undefined)) refuse('patch', 'a patch with nothing in it changes nothing: pass null to clear one');
      }
      const before = Object.hasOwn(st.patches, node) ? st.patches[node] : null;
      const patches = patch === null ? without(st.patches, [node]) : { ...st.patches, [node]: patch };
      return { doc: withScreen(doc, screen, (x) => ({ ...x, states: { ...x.states, [state]: { ...st, patches } } })), inverse: [{ op: 'setPatch', args: { screen, state, node, patch: before } }] };
    },
  },
  setStateData: {
    summary: 'In one state, put a value over the document\'s data at a path; no value takes it away.',
    args: schema({ screen: idArg, state: { type: 'string' }, path: { type: 'string' }, value: {} }, ['screen', 'state', 'path']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setStateData', args: { screen: 'orders', state: 'empty', path: 'orders', value: [] } },
    run(doc, { screen, state, path, value }) {
      const st = needState(doc, screen, state);
      return { doc: withScreen(doc, screen, (x) => ({ ...x, states: { ...x.states, [state]: { ...st, data: setPath(st.data, path, value) } } })), inverse: [{ op: 'setStateData', args: { screen, state, ...dataBack(st.data, path) } }] };
    },
  },
  addFlow: {
    summary: 'Say where an event on a node leads: to a screen, in a state of it.',
    args: schema({ id: idArg, from: idArg, on: { type: 'string', pattern: EVENT.source }, to: idArg, state: { type: 'string' } }, ['id', 'from', 'on', 'to']),
    hints: { readOnly: false, destructive: false, idempotent: false }, inverse: 'removeFlow',
    example: { op: 'addFlow', args: { id: 'to-done', from: 'pay', on: 'click', to: 'done' } },
    run(doc, { id, from, on, to, state }) {
      freshId(doc, id, 'a new flow');
      needElement(doc, from); needScreen(doc, to);
      if (state !== undefined) needState(doc, to, state);
      const twin = Object.values(doc.flows).find((f) => f.from === from && f.on === on);
      if (twin) refuse('flow', `@${from} already leads somewhere on ${on}: the flow @${twin.id}, to @${twin.to}; remove it first`, `flow remove @${twin.id}`);
      return { doc: { ...doc, flows: { ...doc.flows, [id]: { id, from, on, to, ...(state === undefined ? {} : { state }) } } }, inverse: [{ op: 'removeFlow', args: { id } }] };
    },
  },
  removeFlow: {
    summary: 'Take a flow away.',
    args: schema({ id: idArg }, ['id']),
    hints: { readOnly: false, destructive: true, idempotent: false },
    example: { op: 'removeFlow', args: { id: 'to-done' } },
    run(doc, { id }) {
      if (!Object.hasOwn(doc.flows, id)) refuse('unknown-id', `@${id} is no flow of this document; read them with: flows`);
      return { doc: { ...doc, flows: without(doc.flows, [id]) }, inverse: [{ op: 'addFlow', args: { ...doc.flows[id] } }] };
    },
  },
  setTheme: {
    summary: 'Choose the theme the document is drawn in; the changed constants stay.',
    args: schema({ id: { type: 'string' } }, ['id']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setTheme', args: { id: 'glass' } },
    run(doc, { id }, world) {
      if (world.themes && !world.themes.includes(id)) refuse('theme', `${JSON.stringify(id)} is no theme: the themes are ${world.themes.join(', ')}`, `theme use ${world.themes[0]}`);
      return { doc: { ...doc, theme: { ...doc.theme, id } }, inverse: [{ op: 'setTheme', args: { id: doc.theme.id } }] };
    },
  },
  setToken: {
    summary: 'Change one constant of the token system over the theme, written as its default is; null puts it back.',
    args: schema({ name: { type: 'string', pattern: '^--[a-z][a-z0-9-]*$' }, to: { type: ['string', 'null'] } }, ['name', 'to']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setToken', args: { name: '--control-slot-offset', to: '-6px' } },
    run(doc, { name, to }, world) {
      if (world.constants) {
        const c = world.constants.find((x) => x.name === name);
        if (!c) { const near = world.constants.filter((x) => x.name.includes(name.replace(/^--/, '').split('-')[0])).slice(0, 6).map((x) => x.name); refuse('token', `${name} is not a constant of the token system: a derived token follows its constants, and only a constant is an input${near.length ? `; near it: ${near.join(', ')}` : ''}; list them with: tokens`); }
        if (to !== null && kindOf(to) !== kindOf(c.default)) refuse('token', `${name} is written like ${c.default} (${kindOf(c.default)}), and ${JSON.stringify(to)} is ${kindOf(to)}`, `token set ${name.slice(2)} ${c.default}`);
      }
      const before = Object.hasOwn(doc.theme.tokens, name) ? doc.theme.tokens[name] : null;
      const tokens = to === null ? without(doc.theme.tokens, [name]) : { ...doc.theme.tokens, [name]: to };
      return { doc: { ...doc, theme: { ...doc.theme, tokens } }, inverse: [{ op: 'setToken', args: { name, to: before } }] };
    },
  },
  setData: {
    summary: 'Put a value into the document\'s sample data at a path; no value takes it away.',
    args: schema({ path: { type: 'string' }, value: {} }, ['path']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'setData', args: { path: 'user.name', value: 'Ada Lovelace' } },
    run(doc, { path, value }) {
      if (value !== undefined && canonical(JSON.parse(JSON.stringify(value))) !== canonical(value)) refuse('data', `${path}: sample data is JSON: strings, numbers, true, false, null, lists and objects`);
      return { doc: { ...doc, data: setPath(doc.data, path, value) }, inverse: [{ op: 'setData', args: dataBack(doc.data, path) }] };
    },
  },
  renameDocument: {
    summary: 'Change the document\'s name.',
    args: schema({ name: { type: 'string' } }, ['name']),
    hints: { readOnly: false, destructive: false, idempotent: true },
    example: { op: 'renameDocument', args: { name: 'Checkout redesign' } },
    run(doc, { name }) {
      if (!name.trim()) refuse('name', 'a document needs a name');
      return { doc: { ...doc, name }, inverse: [{ op: 'renameDocument', args: { name: doc.name } }] };
    },
  },
};

/** How a constant's value is written: a number, a px length, a time, a keyword or something else (scripts/token-schema.mjs's inputKind, word for word in its cases). @param {string} v */
export const kindOf = (v) => { const s = String(v ?? '').trim(); return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? 'a number' : /^-?(\d+\.?\d*|\.\d+)px$/.test(s) ? 'a px length' : /^-?(\d+\.?\d*|\.\d+)m?s$/.test(s) ? 'a time' : /^[a-z][\w-]*(\([^;{}]*\))?$/i.test(s) ? 'a keyword' : 'another form'; };

/** The faults of a value against the small part of JSON Schema the op declarations use. @param {any} s @param {any} v @param {string} at @returns {string[]} */
export function schemaFaults(s, v, at = 'args') {
  const type = (/** @type {any} */ x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
  if (s.type !== undefined && ![s.type].flat().includes(type(v))) return [`${at} is ${type(v)}, not ${[s.type].flat().join(' or ')}`];
  /** @type {string[]} */ const out = [];
  if (s.pattern !== undefined && typeof v === 'string' && !new RegExp(s.pattern).test(v)) out.push(`${at} ${JSON.stringify(v)} does not match ${s.pattern}`);
  if (s.enum !== undefined && !s.enum.includes(v)) out.push(`${at} is not one of ${s.enum.join(', ')}`);
  if (type(v) === 'object' && (s.properties || s.additionalProperties !== undefined)) {
    for (const r of s.required ?? []) if (!Object.hasOwn(v, r) || v[r] === undefined) out.push(`${at} lacks ${r}`);
    for (const [k, x] of Object.entries(v)) {
      if (x === undefined) continue;
      if (s.properties && Object.hasOwn(s.properties, k)) out.push(...schemaFaults(s.properties[k], x, `${at}.${k}`));
      else if (s.additionalProperties === false) out.push(`${at} has no ${k}${s.properties ? `: it has ${Object.keys(s.properties).join(', ')}` : ''}`);
      else if (s.additionalProperties && typeof s.additionalProperties === 'object') out.push(...schemaFaults(s.additionalProperties, x, `${at}.${k}`));
    }
  }
  return out;
}

/** @param {Doc} doc @param {Step} step @param {World} [world] @returns {{ doc: Doc, inverse: Step[], warnings: string[] }} */
export function apply(doc, step, world = {}) {
  if (step === null || typeof step !== 'object' || typeof step.op !== 'string') refuse('step', 'a step is { op, args }');
  if (!Object.hasOwn(OPS, step.op)) refuse('unknown-op', `${JSON.stringify(step.op)} is no op: the ops are ${Object.keys(OPS).join(', ')}`);
  const op = OPS[step.op], faults = schemaFaults(op.args, step.args ?? {});
  if (faults.length) refuse('args', `${step.op}: ${faults.join('; ')}`);
  const out = op.run(doc, step.args ?? {}, world);
  return { doc: out.doc, inverse: out.inverse, warnings: out.warnings ?? [] };
}
/** @param {Doc} doc @param {Step[]} steps @param {World} [world] */
export function applyAll(doc, steps, world = {}) {
  /** @type {Step[]} */ let inverse = [];
  /** @type {string[]} */ const warnings = [];
  for (const step of steps) { const r = apply(doc, step, world); doc = r.doc; inverse = [...r.inverse, ...inverse]; warnings.push(...r.warnings); }
  return { doc, inverse, warnings };
}
/** @returns {string} */
export const registryHash = () => hash(canonical(Object.entries(OPS).map(([name, op]) => [name, op.args])));
