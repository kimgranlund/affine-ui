// @ts-check
// One element written each way a page can write it: a picked state is a node, and every form is generated from that one node, so no form can say another thing than the live element (site/pickers.mjs names the entries and their states).
// Pure, no dependency but format.mjs: site/pages.mjs and site/markdown.mjs print the first state with it, site/picker.js the picked one, and scripts/check/way-rules.mjs renders every form of every state with the framework the repo pins.
//   node: { tag, attrs: { name: string | true }, on, children: (string | node)[] }   `on` is the event a page listens for
//   waysOf(entry, state) → [{ id, label, lang, note, text, gap }]   `text` the form on one line, what Copy gives; null where the form has none, and `gap` then says why
//   printed(text) → the form as the page shows it
import { formatMarkup, isMarkup } from './format.mjs';

/** @typedef {{ tag: string, attrs: Record<string, string | true>, on?: string, children: (string | Node)[] }} Node */
/** @typedef {{ id: string, label: string, values: [string, string][], start: string, of?: string }} Pick */
/** @typedef {Record<string, string>} State */
/** @typedef {{ component: string, attrs: Record<string, Record<string, string>> }} A2ui */
/** @typedef {{ picks: Pick[], node: (state: State) => Node, a2ui: A2ui, compare?: Compare, drawing?: any }} Entry */
/** @typedef {{ id: string, title?: string, says?: string, of?: string, at?: State, columns: [string, string][] }} CompareTable */
/** @typedef {{ says: string, tables: CompareTable[], materials?: { title: string, says: string, of: string, values: string[] } }} Compare */

const esc = (/** @type {string} */ s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
/** An element as markup. `listen` writes its listener, `short` closes an empty element in its own tag. @param {Node} node @param {(event: string) => string} [listen] @param {boolean} [short] @returns {string} */
const write = (node, listen, short) => {
  const attrs = Object.entries(node.attrs).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('') + (listen && node.on ? ` ${listen(node.on)}` : '');
  if (short && !node.children.length) return `<${node.tag}${attrs} />`;
  return `<${node.tag}${attrs}>${node.children.map((c) => (typeof c === 'string' ? esc(c) : write(c, listen, short))).join('')}</${node.tag}>`;
};
const camel = (/** @type {string} */ event) => `on${event[0].toUpperCase()}${event.slice(1)}`;

/** What of a node A2UI's component has no word for, each as the page says it. @param {Node} node @param {A2ui} a2ui */
export const gapsOf = (node, a2ui) => [
  ...Object.entries(node.attrs).filter(([k, v]) => typeof v !== 'string' || !(a2ui.attrs[k] && v in a2ui.attrs[k])).map(([k, v]) => (v === true ? `\`${k}\`` : `\`${k}="${v}"\``)),
  ...(node.children.length > 1 ? ['icon beside the label'] : []),
];
/** A2UI's Button must hold an `action` (its v1.0 catalog's `required`), which the kit has no model for: an event the agent hears. @param {Node} node @param {A2ui} a2ui */
const writeA2ui = (node, a2ui) => JSON.stringify([
  { id: 'button', component: a2ui.component, ...Object.fromEntries(Object.entries(node.attrs).map(([k, v]) => [k, a2ui.attrs[k][/** @type {string} */ (v)]])), child: 'label', action: { event: { name: 'run' } } },
  { id: 'label', component: 'Text', text: node.children[0] },
], null, 2);

/** What a listener's `run` is, said once under each form that has one. */
const RUN = '`run` stands for a function of yours.';
/** The kit's tags in an element, each once, in order. @param {Node} node @returns {string[]} */
const tagsIn = (node) => [...new Set([node.tag, ...node.children.flatMap((c) => (typeof c === 'string' ? [] : tagsIn(c)))])].filter((t) => t.startsWith('ui-'));
/** The file that registers each of them, as a page imports it. @param {Node} node */
const imports = (node) => tagsIn(node).map((t) => `\`@affine-ui/kit/components/${t.slice(3)}/${t.slice(3)}.define.js\``).join(' and ');
/** The forms, in the order of their tabs. `note` is what a page needs besides the code: `files` the imports the element needs. */
const WAYS = [
  { id: 'html', label: 'HTML', lang: 'html', note: (/** @type {string} */ files, /** @type {Node} */ n) => `For any page with the kit's styles. Import ${files} once, and listen for \`${n.on}\` on the element.`, text: (/** @type {Node} */ n) => write(n) },
  { id: 'react', label: 'React', lang: 'jsx', note: (/** @type {string} */ files) => `For React 19 or later. Import ${files} once. ${RUN}`, text: (/** @type {Node} */ n) => write(n, (ev) => `${camel(ev)}={run}`, true) },
  { id: 'vue', label: 'Vue', lang: 'vue', note: (/** @type {string} */ files) => `For Vue 3. Import ${files} once, and set \`isCustomElement\` in the compiler's options to accept \`ui-\` tags. ${RUN}`, text: (/** @type {Node} */ n) => write(n, (ev) => `@${ev}="run"`) },
  { id: 'svelte', label: 'Svelte', lang: 'svelte', note: (/** @type {string} */ files) => `For Svelte 5. Import ${files} once. The compiler may warn of a listener on an element it does not know; the kit gives it its role and its keys. ${RUN}`, text: (/** @type {Node} */ n) => write(n, (ev) => `on${ev}={run}`) },
  { id: 'jsx', label: 'JSX', lang: 'jsx', note: (/** @type {string} */ files) => `For the kit's own JSX, with no framework. Set \`jsxImportSource\` to \`@affine-ui/kit\`, and import ${files} once. ${RUN}`, text: (/** @type {Node} */ n) => write(n, (ev) => `${camel(ev)}={run}`, true) },
  { id: 'a2ui', label: 'A2UI', lang: 'json', note: (/** @type {string} */ files) => `For an agent that answers in A2UI: \`@affine-ui/kit/core/a2ui.js\` turns its nodes into the kit's markup. Import ${files} once. The event's name is yours to choose.`, text: (/** @type {Node} */ n, /** @type {Entry} */ e) => (gapsOf(n, e.a2ui).length ? null : writeA2ui(n, e.a2ui)) },
];

/** The state an entry's picks start at. @param {{ id: string, start: string }[]} picks @returns {State} */
export const startOf = (picks) => Object.fromEntries(picks.map((p) => [p.id, p.start]));
/** @param {Entry} entry @param {State} state */
export function waysOf(entry, state) {
  const node = entry.node(state);
  return WAYS.map(({ id, label, lang, note, text }) => {
    const form = text(node, entry);
    return { id, label, lang, text: form, note: note(imports(node), node), gap: form === null ? `A2UI has no form for this one. Its ${entry.a2ui.component} has no ${gapsOf(node, entry.a2ui).join(', and no ')}.` : '' };
  });
}
/** An element as HTML. @param {Node} node */
export const htmlOf = (node) => write(node);
/** @param {string | null} text @param {{ exact?: boolean }} [options] */
export const printed = (text, options = {}) => (text === null ? '' : isMarkup(text) ? formatMarkup(text, options) : text);
