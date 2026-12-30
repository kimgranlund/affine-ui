// Rules of the ids (D259): a decision's or a stack layer's id stands in a manifest's `decisions` field, never in a sentence a reader sees. Pure functions over data, run by check/ids.mjs on the tree and on fixtures.

/** An id in a text: `D` and a number, `L-` and a number, as a word of its own; not a hex colour (`#D50`), a longer code (`GLL-12`, `D3E`) or a custom property's tail (`--x-D5`). */
export const ID = /(?<![\w#-])(?:D|L-)\d+(?!\w)/g;
/** The ids a text holds, in order, repeats kept. @param {unknown} text @returns {string[]} */
export const idsIn = (text) => String(text).match(ID) ?? [];

/** What an entry of a list goes by: its token names (a guide), its pair (a miss the colour group accepts), else the first of its naming fields. `children`'s part "" is `unmarked`. */
const namesOf = (e) => {
  if (Array.isArray(e.tokens)) return e.tokens;
  if (e.strength && e.ground) return [`${e.strength} on ${e.ground}${e.over ? ` over ${e.over}` : ''} in ${e.scheme}`];
  if (e.part === '') return ['unmarked'];
  const key = ['name', 'part', 'title', 'id', 'key', 'level', 'role', 'host', 'says', 'on', 'when'].find((k) => typeof e[k] === 'string');
  return key ? [e[key]] : [];
};
/**
 * Every place of a manifest an id can be kept for, by name and never by index: `{ named, sentences }`. `named` is place → how many things go by it: a field (`use`), an entry of a list (`props.size`, `guidance.--color-mid`),
 * a field of either (`props.size.valueNotes.md`). `sentences` are the items of the lists of plain strings (`notes`, `behaviour`, a token group's `rules`), `{ list, text }`, which go by their opening words.
 */
export function placesOf(manifest) {
  const named = new Map(), sentences = [];
  const walk = (v, place) => {
    if (place) named.set(place, (named.get(place) ?? 0) + 1);
    if (Array.isArray(v)) for (const e of v) {
      if (typeof e === 'string') sentences.push({ list: place, text: e });
      else if (e && typeof e === 'object') for (const n of namesOf(e)) walk(e, `${place}.${n}`);
    }
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (place || k !== 'decisions') walk(x, place ? `${place}.${k}` : k);
  };
  walk(manifest, '');
  return { named, sentences };
}
/** The strings of a manifest outside `decisions`, each with where it is (an index is fine here: it is only said, never written). */
export function stringsOf(v, at = '') {
  if (typeof v === 'string') return [{ at, text: v }];
  if (!v || typeof v !== 'object') return [];
  return Object.entries(v).flatMap(([k, x]) => (!at && k === 'decisions' ? [] : stringsOf(x, at ? `${at}.${Array.isArray(v) ? namesOf(x)[0] ?? k : k}` : k)));
}
/** The sentences a key names by its opening words: `<list>.<at least three words, ending where a word ends, or the whole sentence>`. */
const opened = (key, sentences) => sentences.filter(({ list, text }) => {
  if (!key.startsWith(`${list}.`)) return false;
  const words = key.slice(list.length + 1), next = text.slice(words.length);
  return text.startsWith(words) && (next === '' || (words.split(' ').length >= 3 && !(/\w$/.test(words) && /^\w/.test(next))));
});
/** An entry of `decisions`: an id, and after a colon what the record says of it that a reader does not need (`L-038: a pick, not confirmed`). */
const ENTRY = /^(?:D|L-)\d+(?:: \S.*)?$/;

/**
 * What is wrong with a manifest's ids: one in a sentence; a `decisions` that is no map of places to lists of ids; a place that is nothing in the manifest, or more than one thing; an id no record holds.
 * @param {Record<string, unknown>} manifest @param {Set<string>} known the rows of docs/decisions.md and the stack layers of docs/loops/stack/queue.json @returns {string[]}
 */
export function manifestIdProblems(manifest, known) {
  const out = stringsOf(manifest).flatMap(({ at, text }) => idsIn(text).map((id) => `${at} holds ${id} in "…${text.slice(Math.max(0, text.indexOf(id) - 30), text.indexOf(id) + 20)}…": keep it in decisions`));
  const map = manifest.decisions;
  if (map === undefined) return out;
  if (!map || typeof map !== 'object' || Array.isArray(map)) return [...out, 'decisions is not a map of a place to its ids'];
  const { named, sentences } = placesOf(manifest);
  for (const [place, ids] of Object.entries(map)) {
    const n = named.get(place) ?? opened(place, sentences).length;
    if (n !== 1) out.push(`decisions["${place}"] names ${n ? `${n} things: say more of its words` : 'nothing in the manifest: a place is a field, <field>.<name>, <field>.<name>.<its field>, or <list>.<the sentence\'s first words, three or more>'}`);
    if (!Array.isArray(ids) || !ids.length) { out.push(`decisions["${place}"] is not a list of ids`); continue; }
    for (const e of ids) if (typeof e !== 'string' || !ENTRY.test(e)) out.push(`decisions["${place}"] has ${JSON.stringify(e)}, which is not an id, or an id, a colon and a few words`);
    for (const id of ids.flatMap(idsIn)) if (!known.has(id)) out.push(`decisions["${place}"] names ${id}, which is ${id.startsWith('D') ? 'no row of docs/decisions.md' : 'no stack layer of docs/loops/stack/queue.json'}`);
  }
  return out;
}

/** The attributes of a page a reader meets as words: read aloud, shown on hover, copied, or drawn by the kit element they are on. */
const READ = /\s(?:aria-label|aria-description|aria-valuetext|title|alt|placeholder|label|data-label|data-title|data-source|content|heading|description|help|value)="([^"]*)"/gi;
const decoded = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** The documents a page embeds (`srcdoc`, or `data-srcdoc` until it is opened), decoded. @param {string} html @returns {string[]} */
export const embeddedIn = (html) => [...html.matchAll(/\s(?:data-)?srcdoc="([^"]*)"/gi)].map((m) => decoded(m[1]));
/** The code of a page's own scripts, not its JSON ones. @param {string} html @returns {string[]} */
export const scriptsOf = (html) => [...html.matchAll(/<script\b(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script\s*>/gi)].map((m) => m[1]);
/** What a page's markup says to its reader: its text, each tag's readable attributes in the tag's place. Not comments, stylesheets, scripts of code (a JSON one is data the page shows) or any other attribute (a path's `d`, a style). */
export const wordsOf = (html) => html
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<style\b[\s\S]*?<\/style\s*>/gi, ' ')
  .replace(/<script\b(?![^>]*application\/json)[\s\S]*?<\/script\s*>/gi, ' ')
  .replace(/<\/?[a-z](?:"[^"]*"|'[^']*'|[^"'>])*>/gi, (tag) => ` ${[...tag.matchAll(READ)].map((m) => m[1]).join(' ')} `);
/** The ids a text shows, each with the words around it; `where` names the text. @param {string} where @param {string} text @returns {string[]} */
export const textIdProblems = (where, text) => [...text.matchAll(ID)].map((m) => `${where} shows ${m[0]} in "…${text.slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ').trim()}…"`);
/** The site's one file, page by page: the bar and what every page shares as `the frame`, then each `template[data-route]` by its route. @param {string} html @returns {string[]} */
export const siteIdProblems = (html) => html.split(/(?=<template data-route=")/).flatMap((part, i) => textIdProblems(i ? `#${/^<template data-route="([^"]*)"/.exec(part)?.[1]}` : 'the frame', wordsOf(part)));
