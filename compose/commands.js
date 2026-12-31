// @ts-check
/**
 * commands.js: the commands that change a document. Each is a row of the table spell.js reads, with `compile`: its arguments, on the
 * document as it stands, as primitive steps (ops.js). It imports document.js, ops.js, select.js and page.js. A command never makes a document itself.
 *
 *   EDITS                      the rows, in the order `describe` lists them
 *   lineFor(step) → string     a primitive step as the line that compiles to exactly it (history and the inverse are shown so)
 *
 * A row: `name`, `words`, `summary`, `effect: 'edit'`, the spelling (`params`, `preps`, `keys`, `rest`, `flags`: spell.js), `example`,
 * `compile(args, ctx) → Step[]`, and, on the row that mirrors a primitive step, `op` and `from(stepArgs) → args`.
 * `keeps: 'steps'`: the script keeps the line's steps, each as a line, in place of the line, for a line that reads what a replay may not find (`import`).
 * `ctx` is `{ doc, world, mint, handles, left, readFile? }`: `left` takes what a command left out, for the Result; `readFile(path)` is there where the door may read the disk; `mint()` gives an id nothing has (the session records it, so a replay makes the same ids);
 * `world.parse` reads markup (scripts/validate.mjs) and `world.a2ui` turns A2UI JSON into markup (kit/core/a2ui.js), where the door gives them.
 * Two kinds of row: one that mirrors a primitive step, widened to a set of targets (`remove`, `set`, `move`), and one that composes several
 * (`add`, `text`, `wrap`, `unwrap`, `duplicate`, `markup`, `a2ui`, `screen duplicate`). Both arrive as primitive steps a person can read.
 */
import { refuse, screenOf, holds, nextSibling, treeOf } from './document.js';
import { OPS } from './ops.js';
import { targets } from './select.js';
import { spell } from './spell.js';
import { readPage } from './page.js';

/** @typedef {import('./ops.js').Step} Step @typedef {import('./document.js').Doc} Doc @typedef {import('./document.js').Tree} Tree */
/** @typedef {{ doc: Doc, world: any, mint: () => string, handles: Record<string, string[]>, left: string[], readFile?: (path: string) => string }} Ctx */
/** @typedef {import('./spell.js').Row & { summary: string, effect: 'edit', op?: string, keeps?: 'steps', from?: (a: any) => Record<string, any>, compile: (a: any, ctx: Ctx) => Step[] }} Edit */

const PLACE = { in: { name: 'parent', kind: /** @type {const} */ ('id') }, before: { name: 'before', kind: /** @type {const} */ ('id') }, after: { name: 'after', kind: /** @type {const} */ ('id') } };
/** Where `in`, `before` and `after` say a node goes: `{ parent, before }`. @param {Ctx} ctx @param {any} a @param {string} example @param {string[]} [moving] nodes that are leaving their place */
function place({ doc }, a, example, moving = []) {
  if (a.before !== undefined && a.after !== undefined) refuse('place', 'before and after are two places: give one', example);
  const sibling = a.before ?? a.after;
  if (sibling !== undefined) {
    if (!Object.hasOwn(doc.nodes, sibling)) refuse('unknown-id', `@${sibling} is no node of this document, so nothing can go beside it; read the ids with: tree`);
    const parent = doc.nodes[sibling].parent;
    if (a.parent !== undefined && a.parent !== parent) refuse('place', `@${sibling} is in @${parent}, not in @${a.parent}`, example);
    if (a.before !== undefined) return { parent, before: sibling };
    let next = nextSibling(doc, sibling);
    while (next !== null && moving.includes(next)) next = nextSibling(doc, next);
    return { parent, before: next };
  }
  if (a.parent === undefined) refuse('place', 'say where it goes: in @parent, before @node or after @node', example);
  return { parent: a.parent, before: null };
}
/** A copy of a tree with new ids; `map` collects old → new. @param {Tree} tree @param {Ctx} ctx @param {Record<string, string>} map @param {string} [rootId] @returns {Tree} */
function clone(tree, ctx, map, rootId) {
  const id = rootId ?? ctx.mint();
  map[tree.id] = id;
  return 'text' in tree ? { id, text: tree.text } : { ...tree, id, ...(tree.children ? { children: tree.children.map((c) => clone(c, ctx, map)) } : {}) };
}
/** Parsed markup (the validator's nodes) as trees; an element's `data-node` is its id when nothing has it. @param {any[]} nodes @param {Ctx} ctx @param {Set<string>} used @param {boolean} [keep] inside pre: text as written @returns {Tree[]} */
function plantMarkup(nodes, ctx, used, keep = false) {
  /** @type {Tree[]} */ const out = [];
  for (const n of nodes) {
    if (n.type === 'text') {
      const text = keep ? n.text : n.text.replace(/\s+/g, ' ');
      if (text.trim() || (keep && text)) out.push({ id: ctx.mint(), text: keep ? text : out.length || !/^\s/.test(text) ? text : text.replace(/^\s+/, '') });
    } else if (n.type === 'element') {
      const given = n.attrs.find((/** @type {any} */ x) => x.name === 'data-node')?.value;
      const id = given && /^[A-Za-z][\w-]*$/.test(given) && !holds(ctx.doc, given) && !used.has(given) ? given : ctx.mint();
      used.add(id);
      const attrs = Object.fromEntries(n.attrs.filter((/** @type {any} */ x) => x.name !== 'data-node').map((/** @type {any} */ x) => [x.name, x.value === '' ? true : x.value]));
      const children = plantMarkup(n.children ?? [], ctx, used, keep || n.tag === 'pre' || n.tag === 'textarea');
      const last = children.at(-1);
      if (last && 'text' in last && !keep && n.tag !== 'pre') last.text = last.text.replace(/\s+$/, '');
      out.push({ id, tag: n.tag, ...(Object.keys(attrs).length ? { attrs } : {}), ...(children.length ? { children: children.filter((c) => !('text' in c) || c.text !== '') } : {}) });
    }
  }
  return out;
}
/** @param {Ctx} ctx @param {string} html @param {{ parent: string, before: string | null }} at @returns {Step[]} */
function markupSteps(ctx, html, at) {
  if (!ctx.world.parse) refuse('needs', 'this surface cannot read markup: it was given no parser');
  const parsed = ctx.world.parse(html);
  if (parsed.errors?.length) refuse('markup', `the markup does not parse: ${parsed.errors.map((/** @type {any} */ e) => e.message ?? e).slice(0, 3).join('; ')}`);
  const trees = plantMarkup(parsed.nodes, ctx, new Set()).filter((t) => !('text' in t) || t.text.trim());
  if (!trees.length) refuse('markup', 'the markup holds no element and no text');
  return trees.map((tree) => ({ op: 'insertTree', args: { ...at, tree } }));
}
/** @param {Ctx} ctx @param {any[]} parts */
const ids = (ctx, parts) => targets(ctx.doc, parts, ctx.handles);
/** The targets no other target holds, so a set with a node and its child acts once. @param {Ctx} ctx @param {any[]} parts */
const outermost = (ctx, parts) => { const set = ids(ctx, parts), has = new Set(set); return set.filter((id) => { for (let p = ctx.doc.nodes[id].parent; Object.hasOwn(ctx.doc.nodes, p); p = ctx.doc.nodes[p].parent) if (has.has(p)) return false; return true; }); };
/** @param {string} id */
const one = (id) => [{ id }];


/** The control `field add` makes for a type, and the input type it writes: one table, so describe and the refusal list the same words. */
const CONTROLS = {
  text: { tag: 'ui-input' }, email: { tag: 'ui-input', type: 'email' }, url: { tag: 'ui-input', type: 'url' }, tel: { tag: 'ui-input', type: 'tel' }, search: { tag: 'ui-input', type: 'search' },
  password: { tag: 'input', type: 'password', pattern: 'password' },
  number: { tag: 'ui-number' }, long: { tag: 'ui-textarea' }, date: { tag: 'ui-date-picker' }, code: { tag: 'ui-otp' }, file: { tag: 'ui-upload' },
  choice: { tag: 'ui-select', options: 'ui-option' }, 'one-of': { tag: 'ui-radio-group', options: 'ui-radio' },
  yes: { tag: 'ui-checkbox', inside: true }, toggle: { tag: 'ui-switch', inside: true },
};
/** An id for a part a composite command makes: `<id>-<part>` when nothing has it, else a minted one. @param {Ctx} ctx @param {string} want */
const own = (ctx, want) => (/^[A-Za-z][\w-]*$/.test(want) && !holds(ctx.doc, want) ? want : ctx.mint());
/** The value of an option written as its words: lower case, words (in any script) joined by dashes. @param {string} text */
const slug = (text) => text.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'option';
/** The options' values, each its slug, made unique with `-2`, `-3`, … where two would read alike (of two options with one value a select keeps the first). @param {string[]} options */
const values = (options) => { const used = new Set(); return options.map((o) => { let v = slug(o); for (let n = 2; used.has(v); n++) v = `${slug(o)}-${n}`; used.add(v); return v; }); };

/** @type {Edit[]} */
export const EDITS = [
  { name: 'add', words: ['add'], effect: 'edit', summary: 'Add one element, with text in it if given. The id is yours to give; without one it gets one.',
    params: [{ name: 'tag', kind: 'word' }, { name: 'id', kind: 'id', optional: true }, { name: 'text', kind: 'text', optional: true }], preps: PLACE, rest: 'attrs',
    example: 'add ui-button @save "Save" in @actions variant=primary -- the main action',
    compile(a, ctx) {
      const id = a.id ?? ctx.mint();
      return [{ op: 'insertTree', args: { ...place(ctx, a, this.example), tree: { id, tag: a.tag, ...(a.attrs ? { attrs: a.attrs } : {}), ...(a.text !== undefined ? { children: [{ id: ctx.mint(), text: a.text }] } : {}) } } }];
    } },
  { name: 'insert', words: ['insert'], effect: 'edit', op: 'insertTree', summary: 'Put a whole tree in, every id given: the form a removal\'s undo takes.',
    preps: { in: PLACE.in, before: PLACE.before }, keys: { tree: 'tree' },
    example: 'insert in @home tree={"id":"save","tag":"ui-button","children":[{"id":"save-text","text":"Save"}]}',
    from: (s) => ({ parent: s.parent, ...(s.before ? { before: s.before } : {}), tree: s.tree }),
    compile(a, ctx) { if (a.parent === undefined || a.tree === null || typeof a.tree !== 'object') refuse('parse', 'insert needs in @parent and tree={…}', this.example); return [{ op: 'insertTree', args: { parent: a.parent, before: a.before ?? null, tree: a.tree } }]; } },
  { name: 'markup', words: ['markup'], effect: 'edit', summary: 'Add markup as written: every element in it becomes a node with an id.',
    params: [{ name: 'html', kind: 'text' }], preps: PLACE,
    example: 'markup "<ui-field label=\\"Email\\"><ui-input name=\\"email\\" type=\\"email\\"></ui-input></ui-field>" in @form',
    compile(a, ctx) { return markupSteps(ctx, a.html, place(ctx, a, this.example)); } },
  { name: 'a2ui', words: ['a2ui'], effect: 'edit', summary: 'Add an A2UI component (its JSON, flat or nested) as Affine elements.',
    params: [{ name: 'component', kind: 'value' }], preps: PLACE,
    example: 'a2ui {"component":"Button","child":{"component":"Text","text":"Save"}} in @actions',
    compile(a, ctx) {
      if (!ctx.world.a2ui) refuse('needs', 'this surface cannot read A2UI: it was given no A2UI table');
      const list = Array.isArray(a.component) ? a.component : [a.component];
      const { markup } = ctx.world.a2ui.toMarkup(list[0], list);
      if (!markup) refuse('a2ui', 'the JSON names no component of the A2UI basic catalog');
      return markupSteps(ctx, markup, place(ctx, a, this.example));
    } },
  { name: 'remove', words: ['remove'], effect: 'edit', op: 'removeNode', summary: 'Take nodes out, with what is inside them.',
    params: [{ name: 'targets', kind: 'target' }], example: 'remove @promo -- not in the first version',
    from: (s) => ({ targets: one(s.id) }),
    compile: (a, ctx) => outermost(ctx, a.targets).map((id) => ({ op: 'removeNode', args: { id } })) },
  { name: 'move', words: ['move'], effect: 'edit', op: 'moveNode', summary: 'Move nodes to another parent or place, in their order.',
    params: [{ name: 'targets', kind: 'target' }], preps: PLACE, example: 'move @save before @cancel',
    from: (s) => ({ targets: one(s.id), parent: s.parent, ...(s.before ? { before: s.before } : {}) }),
    compile(a, ctx) { const set = outermost(ctx, a.targets), at = place(ctx, a, this.example, set); return set.filter((id) => id !== at.before).map((id) => ({ op: 'moveNode', args: { id, ...at } })); } },
  { name: 'set', words: ['set'], effect: 'edit', op: 'setAttrs', summary: 'Set attributes on elements: key=value, +name for a bare one, -name to take one away.',
    params: [{ name: 'targets', kind: 'target' }], rest: 'attrs', example: 'set @save variant=quiet +disabled -name',
    from: (s) => ({ targets: one(s.id), attrs: s.attrs }),
    compile(a, ctx) { if (!a.attrs) refuse('parse', 'set needs an attribute: key=value, +name or -name', this.example); return ids(ctx, a.targets).map((id) => ({ op: 'setAttrs', args: { id, attrs: a.attrs } })); } },
  { name: 'text', words: ['text'], effect: 'edit', op: 'setText', summary: 'Change what an element or a text node says.',
    params: [{ name: 'id', kind: 'id' }, { name: 'text', kind: 'text' }], example: 'text @save "Save changes"',
    from: (s) => ({ id: s.id, text: s.text }),
    compile(a, { doc, mint }) {
      const n = doc.nodes[a.id];
      if (!n || 'text' in n) return [{ op: 'setText', args: { id: a.id, text: a.text } }];
      if (!n.children.length) return [{ op: 'insertTree', args: { parent: a.id, before: null, tree: { id: mint(), text: a.text } } }];
      if (n.children.length === 1 && 'text' in doc.nodes[n.children[0]]) return [{ op: 'setText', args: { id: n.children[0], text: a.text } }];
      return refuse('text', `@${a.id} holds ${n.children.length} children, so which text is meant is not said: name the text node (tree @${a.id} lists them)`, `text @${n.children.find((c) => 'text' in doc.nodes[c]) ?? n.children[0]} "…"`);
    } },
  { name: 'retag', words: ['retag'], effect: 'edit', op: 'setTag', summary: 'Change an element\'s tag; its id, attributes and children stay.',
    params: [{ name: 'id', kind: 'id' }, { name: 'tag', kind: 'word' }], example: 'retag @title h2',
    from: (s) => ({ id: s.id, tag: s.tag }), compile: (a) => [{ op: 'setTag', args: { id: a.id, tag: a.tag } }] },
  { name: 'wrap', words: ['wrap'], effect: 'edit', summary: 'Put sibling nodes inside a new element, where the first of them was.',
    params: [{ name: 'targets', kind: 'target' }, { name: 'tag', kind: 'word' }, { name: 'id', kind: 'id', optional: true }], rest: 'attrs', example: 'wrap @save + @cancel ui-stack @actions direction=row',
    compile(a, ctx) {
      const set = outermost(ctx, a.targets), parent = ctx.doc.nodes[set[0]].parent;
      if (set.some((id) => ctx.doc.nodes[id].parent !== parent)) refuse('wrap', 'the nodes to wrap sit in different parents: wrap siblings, or move them together first', this.example);
      const id = a.id ?? ctx.mint();
      return [{ op: 'insertTree', args: { parent, before: set[0], tree: { id, tag: a.tag, ...(a.attrs ? { attrs: a.attrs } : {}) } } }, ...set.map((n) => ({ op: 'moveNode', args: { id: n, parent: id, before: null } }))];
    } },
  { name: 'unwrap', words: ['unwrap'], effect: 'edit', summary: 'Take an element away and leave its children where it was.',
    params: [{ name: 'id', kind: 'id' }], example: 'unwrap @actions',
    compile(a, { doc }) { const n = doc.nodes[a.id]; if (!n || 'text' in n) return [{ op: 'removeNode', args: { id: a.id } }]; return [...n.children.map((c) => ({ op: 'moveNode', args: { id: c, parent: n.parent, before: a.id } })), { op: 'removeNode', args: { id: a.id } }]; } },
  { name: 'duplicate', words: ['duplicate'], effect: 'edit', summary: 'Copy a node, with what is inside it, under new ids: after the original, or where said.',
    params: [{ name: 'id', kind: 'id' }, { name: 'as', kind: 'id', optional: true }], preps: PLACE, example: 'duplicate @plan-card @plan-card-2',
    compile(a, ctx) {
      if (!Object.hasOwn(ctx.doc.nodes, a.id)) refuse('unknown-id', `@${a.id} is no node of this document; read the ids with: tree`);
      const at = a.parent === undefined && a.before === undefined && a.after === undefined ? place(ctx, { after: a.id }, this.example) : place(ctx, a, this.example);
      return [{ op: 'insertTree', args: { ...at, tree: clone(treeOf(ctx.doc, a.id), ctx, {}, a.as) } }];
    } },
  { name: 'bind', words: ['bind'], effect: 'edit', op: 'setBind', summary: 'Bind an element to the data: text=path, each=path (one copy per item, read below as $item), any other key an attribute.',
    params: [{ name: 'id', kind: 'id' }], rest: 'paths', example: 'bind @row each=orders',
    from: (s) => ({ id: s.id, paths: { ...(s.bind.each !== undefined ? { each: s.bind.each } : {}), ...(s.bind.text !== undefined ? { text: s.bind.text } : {}), ...(s.bind.attrs ?? {}) } }),
    compile(a) {
      const { text, each, ...attrs } = a.paths ?? {};
      if ([text, each, ...Object.values(attrs)].some((v) => v !== undefined && typeof v !== 'string')) refuse('parse', 'a bind takes paths: text=user.name, each=orders, value=$item.total', this.example);
      return [{ op: 'setBind', args: { id: a.id, bind: { ...(each !== undefined ? { each } : {}), ...(text !== undefined ? { text } : {}), ...(Object.keys(attrs).length ? { attrs } : {}) } } }];
    } },
  { name: 'unbind', words: ['unbind'], effect: 'edit', summary: 'Take an element\'s bind away.',
    params: [{ name: 'id', kind: 'id' }], example: 'unbind @row', compile: (a) => [{ op: 'setBind', args: { id: a.id, bind: null } }] },

  { name: 'field add', words: ['field', 'add'], effect: 'edit', summary: `Add a labelled control for a kind of answer: ${Object.keys(CONTROLS).join(', ')}. The id is the control's; in a form, it goes before the actions.`,
    params: [{ name: 'type', kind: 'word' }, { name: 'id', kind: 'id' }, { name: 'label', kind: 'text' }], preps: PLACE, keys: { options: 'options', help: 'help' }, rest: 'attrs',
    example: 'field add email @email "Work email" in @signup +required help="We send the invite there"',
    compile(a, ctx) {
      const c = Object.hasOwn(CONTROLS, a.type) ? CONTROLS[/** @type {keyof typeof CONTROLS} */ (a.type)] : refuse('field', `${a.type} is no kind of field: the kinds are ${Object.keys(CONTROLS).join(', ')}`, this.example);
      if (holds(ctx.doc, a.id)) refuse('id-taken', `@${a.id} is already in this document: a field needs a new id`, this.example);
      const options = a.options === undefined ? [] : String(a.options).split(',').map((o) => o.trim()).filter(Boolean);
      if (c.options && !options.length) refuse('field', `a ${a.type} field needs its options: options="First,Second"`, `field add ${a.type} @${a.id} ${JSON.stringify(a.label)} in @form options="Small,Large"`);
      if (!c.options && options.length) refuse('field', `a ${a.type} field takes no options: a choice or one-of field does`);
      if (c.inside && a.help !== undefined) refuse('field', `a ${a.type} field is its own label and has no help: write it in the label, or use a field of another kind`);
      // An author's class joins the pattern's, which carries the look (the pattern's stylesheet selects by it).
      const { class: given, ...rest } = a.attrs ?? {};
      const classes = [...new Set([...(c.pattern ? [c.pattern] : []), ...(given === undefined ? [] : String(given).split(/\s+/).filter(Boolean))])].join(' ');
      const attrs = { ...(classes ? { class: classes } : {}), name: a.id, ...('type' in c ? { type: c.type } : {}), ...rest }, vals = values(options);
      /** @type {Tree[]} */ const children = c.inside ? [{ id: ctx.mint(), text: a.label }] : !c.options ? [] : c.options === 'ui-option'
        ? [{ id: own(ctx, `${a.id}-list`), tag: 'div', attrs: { 'data-part': 'list' }, children: options.map((o, i) => ({ id: ctx.mint(), tag: 'ui-option', attrs: { value: vals[i] }, children: [{ id: ctx.mint(), text: o }] })) }]
        : options.map((o, i) => ({ id: ctx.mint(), tag: c.options, attrs: { value: vals[i] }, children: [{ id: ctx.mint(), text: o }] }));
      /** @type {Tree} */ const control = { id: a.id, tag: c.tag, attrs, ...(children.length ? { children } : {}) };
      /** @type {Tree} */ const tree = c.inside ? control : { id: own(ctx, `${a.id}-field`), tag: 'ui-field', attrs: { label: a.label, ...(a.help !== undefined ? { help: String(a.help) } : {}) }, children: [control] };
      let at = place(ctx, a, this.example);
      const host = ctx.doc.nodes[at.parent];
      if (a.before === undefined && a.after === undefined && host && 'tag' in host && host.tag === 'form') {
        const actions = host.children.find((k) => { const n = ctx.doc.nodes[k]; return 'tag' in n && n.attrs['data-part'] === 'actions'; });
        if (actions) at = { parent: at.parent, before: actions };
      }
      return [{ op: 'insertTree', args: { ...at, tree } }];
    } },
  { name: 'form add', words: ['form', 'add'], effect: 'edit', summary: 'Add a form (the form pattern) named by its text, with its actions part and a submit button; field add puts fields before the actions. --narrow keeps it from stretching over a wide page.',
    params: [{ name: 'id', kind: 'id' }, { name: 'label', kind: 'text' }], preps: PLACE, keys: { submit: 'submit' }, flags: { narrow: 'boolean' },
    example: 'form add @signup "Create your account" in @home submit="Sign up"',
    compile(a, ctx) {
      if (holds(ctx.doc, a.id)) refuse('id-taken', `@${a.id} is already in this document: a form needs a new id`, this.example);
      const submit = a.submit === undefined ? a.label : String(a.submit);
      if (!String(a.label).trim()) refuse('form', 'a form needs words for its name: its label names it, and its submit button when no submit= is given', this.example);
      if (!submit.trim()) refuse('form', 'the submit button needs words: give submit="…", or leave it out to use the label', this.example);
      return [{ op: 'insertTree', args: { ...place(ctx, a, this.example), tree: { id: a.id, tag: 'form', attrs: { class: 'form', 'aria-label': a.label, ...(a.narrow ? { 'data-width': 'narrow' } : {}) }, children: [
        { id: own(ctx, `${a.id}-actions`), tag: 'div', attrs: { 'data-part': 'actions' }, children: [{ id: own(ctx, `${a.id}-submit`), tag: 'ui-button', attrs: { type: 'submit', variant: 'primary' }, children: [{ id: ctx.mint(), text: submit }] }] }] } } }];
    } },
  { name: 'layout app', words: ['layout', 'app'], effect: 'edit', summary: 'Frame a screen as an app: a shell-app with a header that holds its title, a main that takes what the screen held, and with --sidebar a sidebar.',
    params: [{ name: 'screen', kind: 'id' }], keys: { title: 'title' }, flags: { sidebar: 'boolean' },
    example: 'layout app @orders --sidebar -- the shop\'s frame',
    compile(a, ctx) {
      const s = screenOf(ctx.doc, a.screen) ?? refuse('unknown-id', `@${a.screen} is no screen of this document; screens lists them`, this.example);
      const shells = new Set((ctx.world.catalog?.shells ?? [{ tag: 'shell-app' }]).map((/** @type {any} */ e) => e.tag));
      const framed = s.children.find((k) => { const n = ctx.doc.nodes[k]; return 'tag' in n && shells.has(n.tag); });
      if (framed) refuse('layout', `@${a.screen} is already framed by @${framed}: change that frame, or unwrap it first`);
      const landmark = s.children.find((k) => { const n = ctx.doc.nodes[k]; return 'tag' in n && (n.tag === 'main' || n.tag === 'header'); });
      if (landmark) refuse('layout', `@${a.screen} already holds a ${/** @type {any} */ (ctx.doc.nodes[landmark]).tag} (@${landmark}), which would end up inside the frame's main: the frame makes its own header and main`, `unwrap @${landmark} ; layout app @${a.screen} -- the frame's own main`);
      const id = own(ctx, `${a.screen}-app`), main = own(ctx, `${a.screen}-main`), title = a.title === undefined ? s.name : String(a.title);
      if (!title.trim()) refuse('layout', 'the header\'s title needs words: give title="…", or leave it out to use the screen\'s name', this.example);
      /** @type {Tree[]} */ const parts = [
        ...(a.sidebar ? [{ id: own(ctx, `${a.screen}-sidebar`), tag: 'shell-app-sidebar', children: [{ id: ctx.mint(), tag: 'div', attrs: { 'data-part': 'head' }, children: [{ id: ctx.mint(), text: ctx.doc.name }] }, { id: own(ctx, `${a.screen}-nav`), tag: 'nav', attrs: { 'data-part': 'body', 'aria-label': 'Sections' } }] }] : []),
        { id: own(ctx, `${a.screen}-header`), tag: 'header', children: [{ id: own(ctx, `${a.screen}-title`), tag: 'h1', children: [{ id: ctx.mint(), text: title }] }] },
        { id: main, tag: 'main' }];
      return [{ op: 'insertTree', args: { parent: s.id, before: s.children[0] ?? null, tree: { id, tag: 'shell-app', children: parts } } }, ...s.children.map((k) => ({ op: 'moveNode', args: { id: k, parent: main, before: null } }))];
    } },

  { name: 'screen add', words: ['screen', 'add'], effect: 'edit', op: 'addScreen', summary: 'Add an empty screen.',
    params: [{ name: 'id', kind: 'id' }, { name: 'name', kind: 'text' }], preps: { before: PLACE.before }, example: 'screen add @checkout "Checkout" -- the purchase step',
    from: (s) => ({ id: s.id, name: s.name, ...(s.before ? { before: s.before } : {}) }),
    compile: (a) => [{ op: 'addScreen', args: { id: a.id, name: a.name, before: a.before ?? null } }] },
  { name: 'import', words: ['import'], effect: 'edit', keeps: 'steps', summary: 'Make a screen of a whole HTML page: a file\'s name at the CLI, or the page itself in quotes. Scripts, styles and what else a document may not hold are left out and listed.',
    params: [{ name: 'page', kind: 'value' }, { name: 'name', kind: 'text', optional: true }], preps: { as: { name: 'id', kind: 'id' }, before: PLACE.before },
    example: 'import "<title>Order history</title><main><h1>Orders</h1></main>" as @order-history -- the page we have today',
    compile(a, ctx) {
      if (!ctx.world.parse) refuse('needs', 'this surface cannot read markup: it was given no parser');
      const given = String(a.page), inline = given.includes('<');
      if (!inline && !ctx.readFile) refuse('needs', `${given} is no HTML, and this door reads no files: give the page itself, in quotes`, this.example);
      const parsed = ctx.world.parse(inline ? given : /** @type {(path: string) => string} */ (ctx.readFile)(given));
      if (parsed.errors?.length) refuse('markup', `the page does not parse: ${parsed.errors.slice(0, 3).map((/** @type {any} */ e) => `${e.at}: ${e.message}`).join('; ')}${parsed.errors.length > 3 ? `; and ${parsed.errors.length - 3} more` : ''}`);
      const page = readPage(parsed.nodes), name = a.name ?? (page.title || 'Untitled'), id = a.id ?? own(ctx, slug(name));
      const trees = plantMarkup(page.nodes, ctx, new Set([id])).filter((t) => !('text' in t) || t.text.trim());
      if (!trees.length) refuse('markup', `the page holds nothing a screen can: no element and no text${page.left.length ? `; left out: ${page.left.join(', ')}` : ''}`);
      ctx.left.push(...page.left);
      return [{ op: 'addScreen', args: { id, name, before: a.before ?? null } }, ...trees.map((tree) => ({ op: 'insertTree', args: { parent: id, before: null, tree } }))];
    } },
  { name: 'screen remove', words: ['screen', 'remove'], effect: 'edit', op: 'removeScreen', summary: 'Take a screen out, with its nodes, states and flows.',
    params: [{ name: 'id', kind: 'id' }], example: 'screen remove @checkout', from: (s) => ({ id: s.id }), compile: (a) => [{ op: 'removeScreen', args: { id: a.id } }] },
  { name: 'screen rename', words: ['screen', 'rename'], effect: 'edit', op: 'renameScreen', summary: 'Change a screen\'s name; its id stays.',
    params: [{ name: 'id', kind: 'id' }, { name: 'name', kind: 'text' }], example: 'screen rename @checkout "Pay"', from: (s) => ({ id: s.id, name: s.name }), compile: (a) => [{ op: 'renameScreen', args: { id: a.id, name: a.name } }] },
  { name: 'screen move', words: ['screen', 'move'], effect: 'edit', op: 'moveScreen', summary: 'Move a screen in the document\'s order: before another, or to the end.',
    params: [{ name: 'id', kind: 'id' }], preps: { before: PLACE.before }, example: 'screen move @checkout before @home',
    from: (s) => ({ id: s.id, ...(s.before ? { before: s.before } : {}) }), compile: (a) => [{ op: 'moveScreen', args: { id: a.id, before: a.before ?? null } }] },
  { name: 'screen duplicate', words: ['screen', 'duplicate'], effect: 'edit', summary: 'Copy a screen, with its nodes, states and the flows that start in it, under new ids: a variant to change.',
    params: [{ name: 'id', kind: 'id' }, { name: 'as', kind: 'id' }, { name: 'name', kind: 'text' }], example: 'screen duplicate @checkout @checkout-b "Checkout, one column"',
    compile(a, ctx) {
      const { doc } = ctx, s = screenOf(doc, a.id) ?? refuse('unknown-id', `@${a.id} is no screen of this document`);
      /** @type {Record<string, string>} */ const map = {};
      /** @type {Step[]} */ const steps = [{ op: 'addScreen', args: { id: a.as, name: a.name, before: doc.screens[doc.screens.indexOf(s) + 1]?.id ?? null } }];
      for (const c of s.children) steps.push({ op: 'insertTree', args: { parent: a.as, before: null, tree: clone(treeOf(doc, c), ctx, map) } });
      for (const [name, st] of Object.entries(s.states)) {
        steps.push({ op: 'addState', args: { screen: a.as, name } });
        for (const [node, patch] of Object.entries(st.patches)) steps.push({ op: 'setPatch', args: { screen: a.as, state: name, node: map[node], patch } });
        for (const [k, v] of Object.entries(st.data)) steps.push({ op: 'setStateData', args: { screen: a.as, state: name, path: k, value: v } });
      }
      for (const f of Object.values(doc.flows)) if (Object.hasOwn(map, f.from)) steps.push({ op: 'addFlow', args: { ...f, id: ctx.mint(), from: map[f.from], to: f.to === a.id ? a.as : f.to } });
      return steps;
    } },

  { name: 'state add', words: ['state', 'add'], effect: 'edit', op: 'addState', summary: 'Add a named state to a screen: empty, loading, error, …',
    params: [{ name: 'screen', kind: 'id' }, { name: 'name', kind: 'word' }], example: 'state add @orders empty', from: (s) => ({ screen: s.screen, name: s.name }), compile: (a) => [{ op: 'addState', args: { screen: a.screen, name: a.name } }] },
  { name: 'state remove', words: ['state', 'remove'], effect: 'edit', op: 'removeState', summary: 'Take a state off a screen.',
    params: [{ name: 'screen', kind: 'id' }, { name: 'name', kind: 'word' }], example: 'state remove @orders empty', from: (s) => ({ screen: s.screen, name: s.name }), compile: (a) => [{ op: 'removeState', args: { screen: a.screen, name: a.name } }] },
  { name: 'state set', words: ['state', 'set'], effect: 'edit', op: 'setPatch', summary: 'In one state, say how nodes differ: attributes, other text, --hide, or --show for a node the base hides. It replaces what the state said of them before.',
    params: [{ name: 'screen', kind: 'id' }, { name: 'name', kind: 'word' }, { name: 'targets', kind: 'target' }, { name: 'text', kind: 'text', optional: true }], rest: 'attrs', flags: { hide: 'boolean', show: 'boolean' },
    example: 'state set @checkout error @pay "Try again" variant=quiet -- the card was declined',
    from: (s) => ({ screen: s.screen, name: s.state, targets: one(s.node), ...(s.patch.text !== undefined ? { text: s.patch.text } : {}), ...(s.patch.attrs ? { attrs: s.patch.attrs } : {}), ...(s.patch.hidden === true ? { hide: true } : s.patch.hidden === false ? { show: true } : {}) }),
    compile(a, ctx) {
      if (a.hide && a.show) refuse('parse', '--hide and --show are two answers: give one', this.example);
      const patch = { ...(a.attrs ? { attrs: a.attrs } : {}), ...(a.text !== undefined ? { text: a.text } : {}), ...(a.hide ? { hidden: true } : a.show ? { hidden: false } : {}) };
      return ids(ctx, a.targets).map((node) => ({ op: 'setPatch', args: { screen: a.screen, state: a.name, node, patch } }));
    } },
  { name: 'state clear', words: ['state', 'clear'], effect: 'edit', summary: 'In one state, put nodes back to how the screen was built.',
    params: [{ name: 'screen', kind: 'id' }, { name: 'name', kind: 'word' }, { name: 'targets', kind: 'target' }], example: 'state clear @checkout error @email',
    compile: (a, ctx) => ids(ctx, a.targets).map((node) => ({ op: 'setPatch', args: { screen: a.screen, state: a.name, node, patch: null } })) },
  { name: 'state data', words: ['state', 'data'], effect: 'edit', op: 'setStateData', summary: 'In one state, put a value over the sample data; --unset takes it away.',
    params: [{ name: 'screen', kind: 'id' }, { name: 'name', kind: 'word' }, { name: 'path', kind: 'word' }, { name: 'value', kind: 'value', optional: true }], flags: { unset: 'boolean' }, example: 'state data @orders empty orders []',
    from: (s) => ({ screen: s.screen, name: s.state, path: s.path, ...(s.value === undefined ? { unset: true } : { value: s.value }) }),
    compile(a) { if ((a.value === undefined) === !a.unset) refuse('parse', 'state data takes a value, or --unset to take one away, not both and not neither', this.example); return [{ op: 'setStateData', args: { screen: a.screen, state: a.name, path: a.path, ...(a.unset ? {} : { value: a.value }) } }]; } },

  { name: 'flow add', words: ['flow', 'add'], effect: 'edit', op: 'addFlow', summary: 'Say where an event on a node leads: a screen, in one of its states if said. The event is click unless on= says another.',
    params: [{ name: 'id', kind: 'id', optional: true }], preps: { from: { name: 'from', kind: 'id' }, to: { name: 'to', kind: 'id' } }, keys: { on: 'on', state: 'state' }, example: 'flow add @to-done from @pay to @done -- paying ends the purchase',
    from: (s) => ({ id: s.id, from: s.from, to: s.to, on: s.on, ...(s.state !== undefined ? { state: s.state } : {}) }),
    compile(a, ctx) { if (a.from === undefined || a.to === undefined) refuse('parse', 'a flow needs from @node and to @screen', this.example); return [{ op: 'addFlow', args: { id: a.id ?? ctx.mint(), from: a.from, on: a.on ?? 'click', to: a.to, ...(a.state !== undefined ? { state: a.state } : {}) } }]; } },
  { name: 'flow remove', words: ['flow', 'remove'], effect: 'edit', op: 'removeFlow', summary: 'Take a flow away.',
    params: [{ name: 'id', kind: 'id' }], example: 'flow remove @to-done', from: (s) => ({ id: s.id }), compile: (a) => [{ op: 'removeFlow', args: { id: a.id } }] },

  { name: 'theme use', words: ['theme', 'use'], effect: 'edit', op: 'setTheme', summary: 'Choose the theme the document is drawn in.',
    params: [{ name: 'id', kind: 'word' }], example: 'theme use glass', from: (s) => ({ id: s.id }), compile: (a) => [{ op: 'setTheme', args: { id: a.id } }] },
  { name: 'token set', words: ['token', 'set'], effect: 'edit', op: 'setToken', summary: 'Change one constant of the token system, named without its two dashes and written as its default is.',
    params: [{ name: 'name', kind: 'word' }, { name: 'to', kind: 'value' }], example: 'token set control-slot-offset -6px -- a larger slot at every size',
    from: (s) => (s.to === null ? refuse('spell', 'a reset is spelt token reset') : { name: s.name.slice(2), to: s.to }),
    compile: (a) => [{ op: 'setToken', args: { name: `--${a.name.replace(/^--/, '')}`, to: String(a.to) } }] },
  { name: 'token reset', words: ['token', 'reset'], effect: 'edit', summary: 'Put one constant back to the theme\'s own value.',
    params: [{ name: 'name', kind: 'word' }], example: 'token reset control-slot-offset', compile: (a) => [{ op: 'setToken', args: { name: `--${a.name.replace(/^--/, '')}`, to: null } }] },
  { name: 'data set', words: ['data', 'set'], effect: 'edit', op: 'setData', summary: 'Put a value into the sample data: a word, "text", a number, or JSON.',
    params: [{ name: 'path', kind: 'word' }, { name: 'value', kind: 'value' }], example: 'data set orders [{"id":"A-1","total":"$40"},{"id":"A-2","total":"$12"}]',
    from: (s) => (s.value === undefined ? refuse('spell', 'an unset is spelt data unset') : { path: s.path, value: s.value }), compile: (a) => [{ op: 'setData', args: { path: a.path, value: a.value } }] },
  { name: 'data unset', words: ['data', 'unset'], effect: 'edit', summary: 'Take a value out of the sample data.',
    params: [{ name: 'path', kind: 'word' }], example: 'data unset orders', compile: (a) => [{ op: 'setData', args: { path: a.path } }] },
  { name: 'document rename', words: ['document', 'rename'], effect: 'edit', op: 'renameDocument', summary: 'Change the document\'s name.',
    params: [{ name: 'name', kind: 'text' }], example: 'document rename "Checkout redesign"', from: (s) => ({ name: s.name }), compile: (a) => [{ op: 'renameDocument', args: { name: a.name } }] },
];

/** The rows that spell what `from` of a mirror row cannot: a step with a null. @type {Record<string, (a: any) => [string, Record<string, any>] | null>} */
const OTHER = {
  setBind: (a) => (a.bind === null ? ['unbind', { id: a.id }] : null),
  setPatch: (a) => (a.patch === null ? ['state clear', { screen: a.screen, name: a.state, targets: one(a.node) }] : null),
  setToken: (a) => (a.to === null ? ['token reset', { name: a.name.slice(2) }] : null),
  setData: (a) => (a.value === undefined ? ['data unset', { path: a.path }] : null),
};
/** @param {Step} step @returns {string} */
export function lineFor(step) {
  if (!Object.hasOwn(OPS, step.op)) return refuse('unknown-op', `${JSON.stringify(step.op)} is no op`);
  const other = OTHER[step.op]?.(step.args);
  if (other) return spell(other[0], other[1], EDITS);
  const row = /** @type {Edit} */ (EDITS.find((r) => r.op === step.op));
  return spell(row.name, /** @type {any} */ (row.from)(step.args), EDITS);
}
