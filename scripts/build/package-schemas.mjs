// The catalog package's schemas, index and loader table: a JSON Schema per entry, from the catalog.
import { runtimePath } from './package-paths.mjs';
import { CDN_BASE } from './readme.mjs';
import { at } from '../fs.mjs';

// The attributes the validator allows on any element: a copy of scripts/validate.mjs's GLOBAL and FORM_GLOBAL, since the build cannot import it (validate.mjs imports scripts/lib.mjs, which re-exports the build's catalog, for --fresh, and the two would wait on each other); check holds the copies equal.
export const GLOBAL_ATTRS = ['id', 'class', 'style', 'title', 'lang', 'dir', 'hidden', 'tabindex', 'inert', 'accesskey', 'translate', 'draggable', 'popover', 'popovertarget', 'part', 'inputmode', 'enterkeyhint', 'autocapitalize', 'autocorrect', 'spellcheck', 'autofocus', 'role'];
export const FORM_GLOBAL_ATTRS = ['form'];
const kebabName = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
/** The attribute a prop is written as in markup (the validator's rule): its `attribute` when a string, none when `attribute: false`, else its name in kebab-case. */
export const propAttribute = (p) => (p.attribute === false ? null : p.attribute || kebabName(p.name));
/**
 * The JSON Schema (draft 2020-12) of one manifest prop, as its attribute is written: a boolean is a boolean, a number a number, an enum a string of its values. A files prop (a list of File) has no attribute and no schema: it is never passed. The one mapping from a prop to a schema:
 * the catalog's entry schemas call it, and the JSX element types will (docs/loops/jsx-core/plan.md, J5). Keywords used: type, enum, default, description.
 */
export function propSchema(p) {
  const s = p.type === 'enum' ? { type: 'string', enum: [...p.values] } : { type: p.type };
  const d = p.default;
  if ((p.type === 'boolean' && typeof d === 'boolean') || (p.type === 'number' && typeof d === 'number' && Number.isFinite(d)) || ((p.type === 'string' || p.type === 'enum') && typeof d === 'string')) s.default = d;
  if (p.note) s.description = p.note;
  return s;
}
/** The schemas' key for a catalog entry: its tag, or `pattern-<id>`. */
export const entryKey = (e) => e.tag ?? `pattern-${e.id}`;
/**
 * A JSON Schema for one component, block or shell, from its catalog entry: `{ tag, attributes, children }`, the attributes by name with their type and values, the required ones, any `aria-*` or `data-*`, the global attributes the
 * validator allows and no other; `children` items name a part (`part`, one of the declared names). A model's constrained output or a tool's input schema; the validator is the full check (it also reads the rules and the nesting).
 */
export function entrySchema(entry) {
  const props = {}, required = [], parts = entry.children.map((c) => c.part).filter(Boolean);
  for (const p of entry.props) { const a = propAttribute(p); if (a) { props[a] = propSchema(p); if (p.required) required.push(a); } }
  for (const g of GLOBAL_ATTRS) props[g] ??= {};
  if ((entry.kinds ?? []).includes('form-control')) for (const g of FORM_GLOBAL_ATTRS) props[g] ??= {};
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `@affine-ui/catalog/schemas/${entry.tag}.schema.json`,
    title: entry.tag,
    description: entry.summary,
    type: 'object',
    properties: {
      tag: { const: entry.tag },
      attributes: { type: 'object', properties: props, ...(required.length ? { required } : {}), patternProperties: { '^(aria|data)-[a-z0-9-]+$': { type: 'string' } }, additionalProperties: false },
      children: { type: 'array', items: { type: 'object', properties: parts.length ? { part: { type: 'string', enum: parts } } : {} } },
    },
    required: ['tag'],
  };
}
/**
 * The instance an element of markup is for `entry`'s schema: `{ tag, attributes, children }`, an attribute read by its prop's type (a boolean present as "" or its own name is true, a number a number when it reads as one, else the text
 * as written, so the schema refuses it), a child that carries `data-part` as `{ part }`. `node` is a parsed element (scripts/validate.mjs `parse`).
 */
export function schemaInstance(entry, node) {
  const attributes = {};
  for (const a of node.attrs) {
    const p = entry.props.find((q) => propAttribute(q) === a.name);
    attributes[a.name] = !p ? a.value : p.type === 'boolean' ? (a.value === '' || a.value.toLowerCase() === a.name ? true : a.value) : p.type === 'number' ? (a.value.trim() !== '' && Number.isFinite(Number(a.value)) ? Number(a.value) : a.value) : a.value;
  }
  const children = node.children.filter((n) => n.type === 'element' && n.attrs.some((a) => a.name === 'data-part')).map((n) => ({ part: n.attrs.find((a) => a.name === 'data-part').value }));
  return { tag: node.tag, attributes, children };
}
/** The validator's ids a per-element schema can refuse: an attribute that is not a prop, a value off its type or its values, a required one missing. Every other id is about nesting, names or text, which only the validator reads. */
export const SCHEMA_IDS = ['unknown-attribute', 'enum-value', 'number-value', 'boolean-value', 'missing-prop'];
/** The layers of a catalog as a list of `{ kind, entry, key }`, the components, patterns, blocks and shells. */
export const catalogEntries = (cat) => [...cat.components.map((e) => ({ kind: 'component', entry: e })), ...cat.patterns.map((e) => ({ kind: 'pattern', entry: e })), ...cat.blocks.map((e) => ({ kind: 'block', entry: e })), ...cat.shells.map((e) => ({ kind: 'shell', entry: e }))].map((x) => ({ ...x, key: entryKey(x.entry) }));
/** The shortest example of an entry: the one that fits a prompt. */
const shortExample = (e) => e.examples.map((x) => x.markup).sort((a, b) => a.length - b.length)[0] ?? '';
/** A package's folder on the CDN at a version: `https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.45.0/`. */
export const cdnFolder = (pkg, version) => `${CDN_BASE}${pkg}@${version}/`;
/** What index.json says it is (D217): the one sentence an agent reads first. */
export const INDEX_START = 'This file is the entry point to Affine UI: every component, pattern, block and shell, one item each. An item says when to use the part (use), its props, parts and shortest example, what it needs at run time (requires), and the files to load (load: stylesheets in order, then the define module; paths from load.root, the @affine-ui/kit package, or load.cdn; each tag in with is loaded by its own row too: an item that goes inside, or an element the part\'s script makes, which its entry lists in creates). page is a whole page with no bundler that loads any part through the loader, patterns included. examples is whole pages by kind (a form, a settings page, a dashboard, a report, an app frame), each with the parts it uses (uses, keys of items); a file is in this package, and its cdn is the source text to read or paste, never a page that opens. For a part\'s full contract read its entry; the packages\' own registries are in registries.';
/** The registries index.json links (D217): each package's list of what it ships. */
export const indexRegistries = (version) => ({
  tokens: { file: '@affine-ui/tokens/registry.json', cdn: `${cdnFolder('@affine-ui/tokens', version)}registry.json` },
  icons: { file: '@affine-ui/icons/registry.json', cdn: `${cdnFolder('@affine-ui/icons', version)}registry.json` },
  kit: { file: '@affine-ui/kit/registry.json', cdn: `${cdnFolder('@affine-ui/kit', version)}registry.json` },
  catalog: { file: '@affine-ui/catalog/index.json', cdn: `${cdnFolder('@affine-ui/catalog', version)}index.json` },
  compose: { file: '@affine-ui/compose/registry.json', cdn: `${cdnFolder('@affine-ui/compose', version)}registry.json` },
});
/**
 * The kit's registry.json (D217): every part the kit package ships, private components too, each `{ key, kind, tag | selector, owner?, status, load, requires? }`, load the loader's row (paths from the
 * package root), and where to start. `table` is `loaderTable` of the same catalog, so the registry, the index and core/loader.data.js are one derivation.
 */
export function kitRegistry(cat, table) {
  const items = [];
  for (const { kind, entry: e, key } of catalogEntries(cat)) {
    items.push({ key, kind, ...(kind === 'pattern' ? { selector: e.selector } : { tag: e.tag }), status: e.status, load: table[e.tag ?? e.selector], ...(e.requires ? { requires: e.requires } : {}) });
    for (const x of e.private ?? []) items.push({ key: x.tag, kind: 'private', tag: x.tag, owner: e.tag, status: x.status, load: table[x.tag] });
  }
  return {
    schema: 1, package: '@affine-ui/kit', version: cat.version,
    start: { file: '@affine-ui/catalog/index.json', cdn: `${cdnFolder('@affine-ui/catalog', cat.version)}index.json`, why: 'what each part is for, its props, parts and example, and a page that loads it' },
    loader: { module: 'core/loader.js', table: 'core/loader.data.js' },
    items,
  };
}
/** An example page's `<title>`, its text as written (the page file is the one home of it). Empty when it has none. */
export const pageTitle = (html) => /<title>([\s\S]*?)<\/title>/i.exec(html)?.[1].trim() ?? '';
/**
 * The keys of the index items a page uses (L-442), in the items' order: an item whose tag is opened in the page's markup, or whose selector (`element.class`) is an element with that class. A pure scan of the open tags of the markup
 * outside its scripts, styles and comments, names in any case; a private component is no item, so it is left out. check derives it a second time with the validator's own parse and holds the two equal.
 */
export function pageUses(html, items) {
  const markup = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  const opened = [];
  for (const m of markup.matchAll(/<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) opened.push({ tag: m[1].toLowerCase(), classes: (/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(m[2]) ?? []).slice(1).filter((x) => x !== undefined).join(' ').split(/\s+/).filter(Boolean) });
  return items.filter((i) => {
    if (i.tag) return opened.some((o) => o.tag === i.tag);
    const [el, cls] = i.selector.split('.');
    return opened.some((o) => o.tag === el && o.classes.includes(cls));
  }).map((i) => i.key);
}
/** index.json's `examples` (L-442): `{ kind, title, file, cdn, uses }` per whole page, by kind. `list` is `{ kind, html }`, `html` the page's text as the package holds it; `file` is its path in the package. */
export const indexExamples = (version, list, items) => [...list].sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0)).map(({ kind, html }) => ({ kind, title: pageTitle(html), file: `examples/${kind}.html`, cdn: `${cdnFolder('@affine-ui/catalog', version)}examples/${kind}.html`, uses: pageUses(html, items) }));
/**
 * The prompt-sized index (schema 1): one row per component, pattern, block and shell with its tag (or selector), `use`, props (attribute, type, values, a default unless it is empty or false), part names, its run-time needs,
 * its load (the loader's row: `table`, `loaderTable` of the repo catalog), its shortest example, and the files of its full entry and schema; at its head `start`, `load`'s root and CDN folder, the packages' registries and `page` (D217).
 * A model reads this, then fetches one entry by its file.
 */
export function packageIndex(cat, { table = {}, page = null, examples = [] } = {}) {
  const items = catalogEntries(cat).map(({ kind, entry: e, key }) => ({
    key, kind, [kind === 'pattern' ? 'selector' : 'tag']: kind === 'pattern' ? e.selector : e.tag, status: e.status, use: e.use,
    ...(e.props ? { props: e.props.filter((p) => propAttribute(p)).map((p) => ({ name: propAttribute(p), type: p.type, ...(p.values ? { values: p.values } : {}), ...(p.default !== '' && p.default !== false && p.default !== undefined ? { default: p.default } : {}), ...(p.required ? { required: true } : {}) })) } : {}),
    parts: e.children.filter((c) => !c.tag).map((c) => c.part).filter(Boolean),
    ...(e.requires ? { requires: e.requires } : {}),
    ...(table[e.tag ?? e.selector] ? { load: table[e.tag ?? e.selector] } : {}),
    example: shortExample(e),
    entry: `entries/${key}.json`,
    ...(kind === 'pattern' ? {} : { schema: `schemas/${key}.schema.json` }),
  }));
  return { schema: 1, version: cat.version, start: INDEX_START, load: { root: '@affine-ui/kit/', cdn: cdnFolder('@affine-ui/kit', cat.version) }, registries: indexRegistries(cat.version), ...(page ? { page } : {}), ...(examples.length ? { examples: indexExamples(cat.version, examples, items) } : {}), items };
}
/** Each entry's own file text, by key: the entry with its kind and the corrections its tag owns. */
export function packageEntries(cat) {
  return new Map(catalogEntries(cat).map(({ kind, entry, key }) => [key, { kind, ...entry, ...(cat.corrections[entry.selector ?? entry.tag] ? { corrections: cat.corrections[entry.selector ?? entry.tag] } : {}) }]));
}
/** Each component's, block's and shell's schema, by key. */
export const packageSchemas = (cat) => new Map(catalogEntries(cat).filter((x) => x.kind !== 'pattern').map(({ entry, key }) => [key, entrySchema(entry)]));
/**
 * The loader's table (kit/core/loader.js) from the catalog (repo paths): by tag, or by selector for a pattern (D218), `{ css, define?, with? }` with paths from the runtime root. A block's or shell's sheets are its used components' and patterns' first, then its private components', then its own;
 * `with` is a container's items (the components that sit within it or take a context from it), the elements a component's or pattern's script makes (`creates`) and a block's or shell's used components, so their files are ready before the first one appears. Private components are rows of their own.
 */
export function loaderTable(cat) {
  const comps = new Map(cat.components.map((c) => [c.tag, c])), pats = new Map(cat.patterns.map((p) => [p.id, p]));
  const rel = (list) => list.map(runtimePath);
  const unique = (list) => [...new Set(list)];
  const withOf = (tags) => (tags.length ? { with: unique(tags) } : {});
  const table = {};
  for (const c of cat.components) {
    const items = cat.components.filter((o) => o.tag !== c.tag && ((o.within ?? []).some((w) => w.split(/[\s>]/)[0] === c.tag) || o.needs.some((n) => n.from.includes(c.tag)))).map((o) => o.tag);
    table[c.tag] = { css: rel(c.load.css), define: runtimePath(c.load.define), ...withOf([...items, ...(c.creates ?? [])]) };
  }
  for (const layer of [cat.blocks, cat.shells]) for (const b of layer) {
    const used = b.uses.components.map((id) => comps.get(`ui-${id}`)).filter(Boolean);
    table[b.tag] = {
      css: unique(rel([...used.flatMap((u) => u.load.css), ...b.uses.patterns.flatMap((id) => pats.get(id)?.load.css ?? []), ...b.private.flatMap((x) => x.load.css), ...b.load.css])),
      define: runtimePath(b.load.define),
      ...withOf(used.map((u) => u.tag)),
    };
    for (const x of b.private) table[x.tag] = { css: rel(x.load.css) };
  }
  // Patterns (D218): a row by selector with its stylesheets, and the elements its script makes; a pattern's script is functions a page calls (openDialog, copyCode), not a side effect to load
  for (const p of cat.patterns) table[p.selector] = { css: rel(p.load.css), ...withOf(p.creates ?? []) };
  return table;
}
/** The adapter's table (kit/core/a2ui.js `createA2ui`) as the catalog package's `a2ui.json`: kit/a2ui.ts's components and its icon names. */
export async function a2uiJson() {
  const m = await import(at('kit/a2ui.ts'));
  return { schema: 1, components: m.a2uiBasicCatalog, icons: m.materialToPhosphor };
}
