// Rules of the schema section: a locale's phrases against the manifests, and a block's view rendered as markup.
import { isLive, read as bindRead, attributeText } from '../../kit/core/bind.js';
import { Fragment, For } from '../../kit/core/jsx.js';
import { signal } from '../../kit/core/signals.js';
import { stripJs } from '../strip.mjs';
import { PHRASE_KEYS, holesOf, pluralOf } from '../build/catalog.mjs';

/**
 * What is wrong with a manifest's `phrases`: each a key and a default, the `{x}` holes of the text exactly its `params` (the plural param needs no hole), a plural param among them, a key once, and, where the manifest has a `consumes`
 * (`needsContext`, a component, block, shell or private component; a pattern has none), `LocaleContext` in it.
 * @param {{ phrases?: unknown, consumes?: string[] }} m @param {{ needsContext?: boolean }} [opts] @returns {string[]}
 */
export function phraseProblems(m, { needsContext = true } = {}) {
  if (m.phrases === undefined) return [];
  if (!Array.isArray(m.phrases)) return ['phrases is not a list of { key, default, params?, plural?, note? }'];
  const out = [], seen = new Set(), isStr = (x) => typeof x === 'string' && x.trim() !== '';
  for (const p of m.phrases) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) { out.push('a phrase is not { key, default, params?, plural?, note? }'); continue; }
    const k = p.key, at = `phrase ${k}`;
    for (const x of Object.keys(p)) if (!PHRASE_KEYS.includes(x)) out.push(`${at} has the unknown key ${x}`);
    if (!isStr(k)) { out.push('a phrase has no key'); continue; }
    if (seen.has(k)) out.push(`${at} is listed twice: a key has one default`); seen.add(k);
    const d = p.default;
    if (isStr(d)) { /* a string */ }
    else if (d && typeof d === 'object' && !Array.isArray(d) && Object.keys(d).length && Object.entries(d).every(([c, t]) => ['zero', 'one', 'two', 'few', 'many', 'other'].includes(c) && isStr(t)) && isStr(d.other)) { /* plural categories with an other */ }
    else out.push(`${at}: default is not a sentence, or an object of plural categories with an \`other\``);
    if (p.params !== undefined && (!Array.isArray(p.params) || !p.params.every(isStr))) { out.push(`${at}: params is not a list of names`); continue; }
    if (p.note !== undefined && !isStr(p.note)) out.push(`${at}: note is not a sentence`);
    const params = p.params ?? [], plural = pluralOf(p);
    if (p.plural !== undefined && plural === null) out.push(`${at}: plural names a param, and the default is one sentence, not plural categories`);
    for (const h of holesOf(d)) if (!params.includes(h)) out.push(`${at}: {${h}} is not in params`);
    for (const x of params) if (!holesOf(d).includes(x) && x !== plural) out.push(`${at}: the param ${x} is never used`);
    if (plural !== null && !params.includes(plural)) out.push(`${at}: plural ${plural} is not in params`);
  }
  if (needsContext && m.phrases.length && !(m.consumes ?? []).includes('LocaleContext')) out.push('phrases are the words the element reads from the page\'s locale, so consumes must hold LocaleContext');
  return out;
}
/**
 * A key means one phrase across the kit: a page's table is keyed by key alone, so two items saying one key must say it the same way (default, params, plural param).
 * @param {{ name: string, phrases?: { key: string, default: unknown, params?: string[], plural?: string }[] }[]} items @returns {string[]}
 */
export function phraseKeyProblems(items) {
  const first = new Map(), out = [];
  const sig = (p) => ({ d: JSON.stringify(p.default), params: JSON.stringify([...(p.params ?? [])].sort()), plural: pluralOf(p) });
  for (const it of items) for (const p of it.phrases ?? []) {
    if (!first.has(p.key)) { first.set(p.key, { name: it.name, p }); continue; }
    const f = first.get(p.key);
    if (f.name === it.name) continue;
    const a = sig(f.p), b = sig(p), say = (x) => (typeof x === 'string' ? JSON.stringify(x) : JSON.stringify(x));
    if (a.d !== b.d) out.push(`phrase ${p.key}: ${f.name} says ${say(f.p.default)}, ${it.name} says ${say(p.default)}`);
    else if (a.params !== b.params) out.push(`phrase ${p.key}: ${f.name} and ${it.name} name different params`);
    else if (a.plural !== b.plural) out.push(`phrase ${p.key}: ${f.name} and ${it.name} name different plural params`);
  }
  return out;
}
/**
 * The live class against the manifest's phrases. `got` is what the page read from the class chain: `{ [key]: { default, plural?, fn? } }`, `fn` for a default that is a function (it has no text to compare).
 * @param {{ key: string, default: unknown, plural?: string }[]} manifest @param {Record<string, { default: unknown, plural?: string, fn?: boolean }>} got @returns {string[]}
 */
export function phraseLiveProblems(manifest, got) {
  const out = [], want = new Map((manifest ?? []).map((p) => [p.key, p]));
  for (const k of want.keys()) if (!Object.hasOwn(got, k)) out.push(`the manifest lists the phrase ${k}, which the class lacks`);
  for (const [k, g] of Object.entries(got)) {
    const p = want.get(k);
    if (!p) { out.push(`the class has the phrase ${k}, which the manifest lacks`); continue; }
    if (!g.fn && JSON.stringify(p.default) !== JSON.stringify(g.default)) out.push(`phrase ${k}: the manifest says ${JSON.stringify(p.default)}, the class ${JSON.stringify(g.default)}`);
    if (!g.fn && g.default && typeof g.default === 'object' && (pluralOf(p) ?? 'count') !== (g.plural ?? 'count')) out.push(`phrase ${k}: plural is ${pluralOf(p) ?? 'count'} in the manifest, ${g.plural ?? 'count'} in the class`);
  }
  return out;
}
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW_TEXT_TAGS = new Set(['script', 'style']);
/** An attribute name the HTML parser reads as one name: no white space, quote, `<`, `>`, `/`, `=` or control character. */
const VALID_TAG_NAME = /^[A-Za-z][A-Za-z0-9-]*$/;
const SAFE_ATTRIBUTE_NAME = /^[^\s"'<>\/=\u0000-\u001f\u007f-\u009f]+$/;
const escapeText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
/**
 * A description of kit/core/jsx.js as markup text, with no DOM, so the validator can read what a block draws (J6). A live value (a signal, or a function in a text,
 * attribute or boolean hole) is read once; `For` is built, its row given a signal for its index; a component function is called; `prop:`, `on…`, `on:` and `ref` are skipped
 * (they write no attribute); `bool:x` is the attribute `x` when truthy; an attribute is written as bind.js's `attributeText` says. A Node cannot be written and is an error.
 */
export function toMarkup(v) {
  const text = (x) => (isLive(x, 'text') ? bindRead(x) : x);
  const raw = (x) => {
    x = text(x);
    if (x == null || typeof x === 'boolean') return '';
    if (typeof x === 'object' && x._jsx !== true && Symbol.iterator in x) return [...x].map(raw).join('');
    if (typeof x === 'object') throw new Error('an element inside a <script> or <style>');
    return String(x);
  };
  const one = (x) => {
    x = text(x);
    if (x == null || typeof x === 'boolean') return '';
    if (typeof x === 'object' && x._jsx !== true && Symbol.iterator in x) return [...x].map(one).join('');
    if (typeof x !== 'object' || x._jsx !== true) return escapeText(x);
    const { tag, props, children } = x;
    if (tag === Fragment) return one(children);
    if (tag === For) { const rows = bindRead(props.each) ?? []; return rows.map((item, i) => one(children[0](item, signal(i)))).join(''); }
    if (typeof tag === 'function') return one(tag({ ...props, children }));
    if (typeof tag !== 'string') throw new Error(`a tag that is neither a name, Fragment nor a function: ${String(tag)}`);
    let attrs = '';
    for (const [name, value] of Object.entries(props)) {
      if (name === 'ref' || name.startsWith('on:') || /^on[A-Z]/.test(name) || name.startsWith('prop:')) continue;
      const bool = name.startsWith('bool:'), bare = bool ? name.slice(5) : name;
      const got = bindRead(value), s = bool ? (got ? '' : null) : attributeText(bare, got);
      if (s !== null && !SAFE_ATTRIBUTE_NAME.test(bare)) throw new Error(`an attribute name that cannot be written as markup: ${JSON.stringify(bare)}`);
      if (s !== null) attrs += ` ${bare}="${escapeAttr(s)}"`;
    }
    if (!VALID_TAG_NAME.test(tag)) throw new Error(`a tag name that cannot be written as markup: ${JSON.stringify(tag)}`);
    const lower = tag.toLowerCase();
    if (RAW_TEXT_TAGS.has(lower)) { // its text is not entity-decoded: written as it is, and it may not hold its own end tag, nor `<!--` in a script (the double-escaped state swallows the end tag after `<!--<script`)
      const body = raw(children);
      if (new RegExp(`</${lower}`, 'i').test(body)) throw new Error(`a <${tag}> whose text holds </${lower}`);
      if (lower === 'script' && /<!--/.test(body)) throw new Error('a <script> whose text holds <!--');
      return `<${tag}${attrs}>${body}</${tag}>`;
    }
    return VOID_TAGS.has(lower) ? `<${tag}${attrs}>` : `<${tag}${attrs}>${one(children)}</${tag}>`;
  };
  return one(v);
}
/** The core modules a view may import, by the specifier it writes from kit/blocks/<id>/ (the layer rule of kit/CONTEXT.md: a view is DOM-free). */
export const VIEW_IMPORTS = ['../../core/jsx.js', '../../core/signals.js', '../../core/bind.js'];
/** A block's class or view may not build markup from a string (J6). `outerHTML` only as an assignment: reading it writes nothing. */
export const MARKUP_FROM_STRING = /\binnerHTML\b|\bouterHTML\s*=(?!=)|\binsertAdjacentHTML\b|\bcreateContextualFragment\b|\bDOMParser\b/;
/**
 * What is wrong with a block's `view` (J6); [] when it has none.
 * `m` the manifest; `files` { cls: the class's source, view: the view's source or null when the file is missing }; `load(source)` imports the view and returns its module;
 * `cat` the catalog and `check(markup, cat)` the validator's `validate(markup, cat, { fragment: true })`.
 * The view imports only jsx.js, signals.js and bind.js (no `import()`), writes no markup from a string, exports `examples`, a list of { title, build }, not empty,
 * and each `build()` goes through `toMarkup` and the validator with no error. The view is no part of the catalog.
 */
export async function viewProblems(m, files, load, cat, check) {
  if (m.view === undefined) return [];
  const p = [];
  if (typeof m.view !== 'string' || !/^[\w-]+\.view\.js$/.test(m.view)) return [`view ${JSON.stringify(m.view)} is not a file name of the form <name>.view.js beside the manifest`];
  for (const [what, src] of [['its class', files.cls], ['its view', files.view]]) if (src != null && MARKUP_FROM_STRING.test(stripJs(src))) p.push(`${what} writes markup from a string (${stripJs(src).match(MARKUP_FROM_STRING)[0]}): a block with a view draws through h(), never innerHTML, outerHTML=, insertAdjacentHTML, createContextualFragment or DOMParser`);
  if (files.view == null) return [...p, `view ${m.view} is not a file beside the manifest`];
  const src = stripJs(files.view);
  const specs = [...src.matchAll(/^\s*import\s*(['"])([^'"]+)\1|^\s*(?:import|export)\b[^;'"]*?\bfrom\s*(['"])([^'"]+)\3/gm)].map((x) => x[2] ?? x[4]);
  for (const s of specs) if (!VIEW_IMPORTS.includes(s)) p.push(`the view imports ${s}: it may import only ${VIEW_IMPORTS.join(', ')}, so that it runs with no DOM`);
  if (/\bimport\s*\(/.test(src)) p.push('the view calls import(): its imports are static, and only core/jsx.js, signals.js and bind.js');
  if (p.length) return p;
  let mod;
  try { mod = await load(files.view); } catch (e) { return [`the view does not load in Node: ${e?.message ?? e}`]; }
  const ex = mod.examples;
  if (!Array.isArray(ex) || !ex.length) return ['the view exports no `examples`: a non-empty list of { title, build }'];
  const titles = new Set();
  for (const e of ex) {
    const title = e?.title;
    if (typeof title !== 'string' || !title.trim() || typeof e.build !== 'function') { p.push('an example of the view is not { title, build: () => description }'); continue; }
    if (titles.has(title)) p.push(`two examples of the view are titled "${title}"`);
    titles.add(title);
    let markup;
    try { markup = toMarkup(e.build()); } catch (x) { p.push(`view example "${title}" does not build without a DOM: ${x?.message ?? x}`); continue; }
    const r = check(markup, cat);
    if (r.errors.length) p.push(`view example "${title}" fails the validator: ${r.errors.map((x) => `${x.id} (${x.at}: ${x.message})`).join('; ')}`);
  }
  return p;
}
/** The external hosts a script's text names in an `https://` address, comments stripped (`stripJs`), any case, sorted. */
export const hostsNamed = (js) => [...new Set([...stripJs(js).matchAll(/https:\/\/([a-z0-9][a-z0-9.-]*[a-z0-9])/gi)].map((x) => x[1].toLowerCase()))].sort();
/**
 * What is wrong with a manifest's `requires` (D217) against the scripts its folder ships (`files`: `[{ file, text }]`): the shape `{ network: [{ host, what }] }`, each host once, and the hosts both ways:
 * each one a shipped file names is declared, and each declared one is named by a file (a host only a comment names is not fetched).
 * @param {{ requires?: unknown }} m @param {{ file: string, text: string }[]} files @returns {string[]}
 */
export function requiresProblems(m, files) {
  const p = [], r = /** @type {any} */ (m.requires);
  const named = new Map();
  for (const f of files) for (const h of hostsNamed(f.text)) if (!named.has(h)) named.set(h, f.file);
  const declared = [];
  if (r !== undefined) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || !Array.isArray(r.network) || Object.keys(r).some((k) => k !== 'network')) p.push('requires is not { network: [{ host, what }] }');
    else for (const n of r.network) {
      if (!n || typeof n.host !== 'string' || !/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(n.host) || typeof n.what !== 'string' || !n.what.trim() || Object.keys(n).some((k) => !['host', 'what'].includes(k))) { p.push(`requires.network has an entry that is not { host, what } with a host name in lower case: ${JSON.stringify(n)}`); continue; }
      if (declared.includes(n.host)) p.push(`requires.network names ${n.host} twice`);
      declared.push(n.host);
    }
  }
  for (const [h, file] of named) if (!declared.includes(h)) p.push(`${file} fetches from https://${h}, which requires.network does not declare: add { host: '${h}', what } so an agent knows before it uses the part`);
  for (const h of declared) if (!named.has(h)) p.push(`requires.network declares ${h}, which no shipped script of the folder names: drop it`);
  return p;
}
/** The kit elements a script makes, by tag, sorted: `createElement('ui-x')`, the helpers `el` and `h`, and a tag in markup it writes; comments stripped, so an element only looked up is none. */
export const elementsMade = (js) => { const code = stripJs(js); return [...new Set([...code.matchAll(/(?:\bcreateElement|\bel|\bh)\(\s*['"`]((?:ui|block|shell)-[\w-]+)['"`]|['"`>][^'"`\n]*<((?:ui|block|shell)-[\w-]+)(?=[\s>])|^\s*<((?:ui|block|shell)-[\w-]+)(?=[\s>])/gm)].map((m) => m[1] ?? m[2] ?? m[3]))].sort(); };
/** What is wrong with a manifest's `creates` against the scripts it ships: one made and not named, one named and not made. */
export function createsProblems(creates, files) {
  if (creates !== undefined && (!Array.isArray(creates) || !creates.length)) return ['creates is not a list of tags'];
  const made = [...new Set(files.flatMap((f) => elementsMade(f.text)))], missing = made.filter((t) => !creates?.includes(t)), gone = (creates ?? []).filter((t) => !made.includes(t));
  return [...(missing.length ? [`its script makes ${missing.join(', ')}: name each in \`creates\`, so a page loads its files`] : []), ...(gone.length ? [`creates names ${gone.join(', ')}, which no script makes`] : [])];
}
