// The catalog a model reads (kit/catalog.json, schema 2, D54), derived from the manifests: `catalogFrom` is pure over what was read, `catalog()` reads and calls it. An optional context is no "Sits under" (D127).
import { OPTIONAL_CONTEXTS } from '../../kit/manifest.ts';
import { cssFiles, index, indexFrom } from './registries.mjs';
import { readItems, readsFrom, readsRadiusStart } from './reads.mjs';
import { work } from './work.mjs';
import { at, read } from '../fs.mjs';
import { tokenGroups } from './tokens.mjs';

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
/**
 * The catalog (schema 2, D54) from manifests already read: `{ index, components, patterns?, blocks?, shells?, private?, choices, kinds, version, css, tokens, reads }`, its components, patterns, blocks and shells the index's (`indexFrom`; `layerCatalog`), or, for a fixture, the lists given indexed alone; css a function from a manifest to its stylesheets' text, reads `readsFrom()`'s result (optional). Emitted from an allow-list, so
 * `behaviour`, `notes`, `tokens`, `colors`, `properties`, `file` and `class` never reach it; the token names a component reads reach it as the generated `reads` and `readBy`, never from the hand-written `tokens` field. check.mjs builds fixture catalogs through this too.
 */
/**
 * The type and colour parts of the catalog, from the token manifests: roles, modifiers and faces; the colour layers, roles and aliases. Keyed away from the leak list
 * (no `class`, `tokens` or `note`), and naming no size token, so a model reads what to write (`class="ty t-title"`, `var(--color-ink)`), not how the scale is built.
 */
export function tokenCatalog(groups) {
  const type = groups.find((g) => g.id === 'type'), color = groups.find((g) => g.id === 'color');
  if (!type?.roles || !color?.guidance) return {};
  const guides = (kinds) => color.guidance.filter((g) => kinds.includes(g.kind));
  return {
    type: {
      roles: type.roles.map((r) => ({ id: r.id, name: r.name, markup: `ty ${r.class}`, line: r.size.line, at14: r.sizes, lineHeight: r.lineHeight, weight: r.weight, face: r.face, ...pick(r, ['tracking']), tierMultiplied: r.tierMultiplied, elements: r.elements, what: r.what, use: r.use, ...pick(r, ['avoid']) })),
      modifiers: (type.modifiers ?? []).map((m) => ({ id: m.id, name: m.name, markup: m.class, on: m.on, sets: m.sets, elements: m.elements, what: m.what, use: m.use, ...pick(m, ['avoid']) })),
      faces: (type.faces ?? []).map((f) => pick(f, ['id', 'name', 'family', 'token', 'source', 'weights', 'usedBy', 'what', 'use'])),
    },
    color: {
      layers: (color.layers ?? []).map((l) => pick(l, ['id', 'name', 'what', 'setBy', 'readBy'])),
      roles: guides(['role', 'ring']).map((g) => ({ name: g.tokens[0], kind: g.kind, value: color.constants.find((c) => c.name === g.tokens[0])?.default, what: g.what, use: g.use, ...pick(g, ['avoid', 'on']) })),
      aliases: guides(['alias']).map((g) => ({ names: g.tokens, what: g.what, use: g.use, ...pick(g, ['avoid']) })),
    },
  };
}
/**
 * The geometry, motion and materials guidance of the catalog (L-052, L-067), from the token manifests: `{ geometry: [group], motion: [group], materials: [group] }`, each group `{ id, title, guidance }` in registry order and each entry
 * from an allow-list: `names` (the manifest's `tokens`, under the colour aliases' key, since `tokens` is a key the catalog never holds), `layer`, `kind`, `what`, `use`, `avoid` (when, instead, why), `scales`. No `question` or note, and no manifest's `decisions`.
 */
export function guideCatalog(groups) {
  const of = (system) => groups.filter((g) => (system === 'materials' ? g.id === 'materials' : g.system === system) && g.guidance?.length).map((g) => ({ id: g.id, title: g.title, guidance: g.guidance.map((e) => ({ names: [...e.tokens], ...pick(e, ['layer', 'kind', 'what', 'use']), ...(e.avoid ? { avoid: e.avoid.map((a) => pick(a, ['when', 'instead', 'why'])) } : {}), ...pick(e, ['scales']) })) }));
  return { geometry: of('geometry'), motion: of('motion'), materials: of('materials') }; // materials (L-067): the colour system's one group with what, use and scales, keyed by its id
}
/** What a guidance entry's `scales` says, in words: kit/catalog.md and the token sheets print it so. */
export const SCALES_SAID = { F: 'scales with F', viewport: 'scales with the viewport', fixed: 'fixed', none: 'not a length' };
/** A guidance entry's line in kit/catalog.md: its names, its layer and what it scales with, then what, use and each avoid as "Not for <when>: <instead>; <why>." */
export const guideLine = (e, code, cell) => `- ${e.names.map(code).join(', ')} (${e.layer}, ${SCALES_SAID[e.scales] ?? e.scales}): ${cell(e.what)} ${cell(e.use)}${(e.avoid ?? []).map((a) => ` Not for ${cell(a.when)}: ${code(a.instead)}${a.why ? `; ${cell(a.why)}` : ''}.`).join('')}`;
export const PHRASE_KEYS = ['key', 'default', 'params', 'plural', 'note'];
/** The `{name}` holes of every string a phrase's default holds. @param {unknown} d */
export const holesOf = (d) => [...new Set((typeof d === 'string' ? [d] : d && typeof d === 'object' ? Object.values(d) : []).flatMap((t) => [...String(t).matchAll(/\{(\w+)\}/g)].map((x) => x[1])))];
/** The param that picks a plural category: only a default of categories has one, `count` unless the phrase says. */
export const pluralOf = (p) => (p.default && typeof p.default === 'object' ? p.plural ?? 'count' : null);
/** A manifest's phrases as the catalog prints them, from an allow-list. */
const catalogPhrases = (list) => list.map((p) => pick(p, PHRASE_KEYS));
/** A phrase's English as a sentence of the catalog: the text, or each plural category. */
export const phraseSaid = (p, code, cell) => (typeof p.default === 'string' ? code(p.default) : Object.entries(p.default).map(([c, t]) => `${c} ${code(t)}`).join(', '));
/** The line of an entry's phrases in kit/catalog.md. */
export const phraseLine = (m, code, cell) => `Phrases: ${m.phrases.map((p) => `${code(p.key)} ${phraseSaid(p, code, cell)}${p.params?.length ? ` (params ${p.params.map(code).join(', ')}${typeof p.default === 'object' ? `; plural by ${p.plural ?? 'count'}` : ''})` : typeof p.default === 'object' ? ` (plural by ${p.plural ?? 'count'})` : ''}${p.note ? ` ${cell(p.note)}` : ''}`).join('; ')}.`;
/** The one line an entry that reads the locale prints. */
export const READS_LOCALE = '- Reads the page\'s locale (`LocaleContext`), which needs no provider: with none above it, it says the English below.';
/** What an entry carries for the locale: `readsLocale` when it consumes an optional context, `phrases` when it has any. */
const localeOf = (m) => ({ ...((m.consumes ?? []).some((c) => OPTIONAL_CONTEXTS.includes(c)) ? { readsLocale: true } : {}), ...(m.phrases?.length ? { phrases: catalogPhrases(m.phrases) } : {}) });
/** The kit's phrase keys, one row each, sorted: the key, its default, params, plural param and note (the first item's), and every item that says it. `null` when nothing does. */
const phraseTable = (items) => {
  const rows = new Map();
  for (const { m, name } of items) for (const p of m.phrases ?? []) { const r = rows.get(p.key) ?? { ...pick(p, PHRASE_KEYS), by: [] }; r.by.push(name); rows.set(p.key, r); }
  return rows.size ? [...rows.values()].sort((a, b) => (a.key < b.key ? -1 : 1)) : null;
};
export function catalogFrom({ index: idx, components: list, patterns: ps, blocks: bs, shells: ss, private: priv, choices, kinds, version, css, tokens, reads }) {
  const corrections = {};
  const all = idx ?? indexFrom({ components: list, patterns: ps, blocks: bs, shells: ss, private: priv }); // a fixture passes its manifests alone, indexed the same way
  const entries = all.items.filter((it) => it.layer === 'components');
  const comps = entries.map((it) => it.m);
  const out = entries.map(({ m, load }) => {
    for (const x of m.counterExamples ?? []) ((corrections[m.tag] ??= {})[x.breaks] ??= []).push(pick(x, ['title', 'markup', 'fix']));
    const props = m.props.map((p) => pick({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default }, ['name', 'attribute', 'type', 'values', 'valueNotes', 'default', 'purpose', 'required', 'note']));
    return {
      ...pick(m, ['tag']),
      kinds: m.kinds,
      ...pick(m, ['base', 'status', 'summary', 'use', 'avoid', 'requires', 'creates']),
      load: { css: load.css, define: load.define },
      props,
      children: m.children.map((c) => pick(c, ['part', 'by', 'what', 'accepts', 'count', 'order', 'repeats'])),
      ...pick(m, ['within', 'effects']),
      events: m.events.map((e) => pick(e, ['name', 'when', 'detail', 'value'])),
      states: m.states.map((s) => pick(s, ['name', 'means', 'reach'])),
      a11y: pick(m.a11y, ['role', 'name', 'keys', 'apgPattern', 'tabStops']), // not the keymap's rows: they are check's, and a model writes markup from keys
      rules: (m.rules ?? []).map((r) => pick(r, ['id', 'text'])),
      examples: [{ title: 'Example', markup: m.example }, ...(m.examples ?? []).map((e) => pick(e, ['title', 'markup']))],
      needs: m.consumes.filter((c) => !OPTIONAL_CONTEXTS.includes(c)).map((context) => ({ context, from: [...comps, ...all.items.filter((it) => it.layer === 'blocks').map((it) => it.m)].filter((o) => o.provides?.includes(context)).map((o) => o.tag) })),
      joinable: readsRadiusStart(css(m)),
      ...localeOf(m),
      ...(reads ? { reads: reads.reads.components[m.tag] ?? [] } : {}),
    };
  });
  // a layer's counter-examples (D55, L-046) are corrections too, by the name that owns the fault: a pattern's selector, a block's or shell's tag
  for (const { m } of all.items.filter((it) => ['patterns', 'blocks', 'shells'].includes(it.layer))) for (const x of m.counterExamples ?? []) ((corrections[m.selector ?? m.tag] ??= {})[x.breaks] ??= []).push(pick(x, ['title', 'markup', 'fix']));
  const layers = layerCatalog(all, reads);
  const phraseKeys = phraseTable(all.items.map((it) => ({ m: it.m, name: it.m.tag ?? it.m.selector })));
  return { schema: 2, version, kinds: [...kinds], choices, ...(tokens ? tokenCatalog(tokens) : {}), ...(tokens ? guideCatalog(tokens) : {}), components: out, ...layers, ...(reads ? { readBy: reads.readBy } : {}), ...(phraseKeys ? { phraseKeys } : {}), corrections };
}
/** The props of a catalog entry, from an allow-list: a prop's note stays, as on a component. */
const catalogProps = (props) => props.map((p) => pick({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default }, ['name', 'attribute', 'type', 'values', 'valueNotes', 'default', 'purpose', 'required', 'note']));
/** Every example of a manifest as `{ title, markup }`, its `example` first. */
const catalogExamples = (m) => [{ title: 'Example', markup: m.example }, ...(m.examples ?? []).map((e) => pick(e, ['title', 'markup']))];
/**
 * The patterns, blocks and shells of the catalog (schema 2, D54), from the index's items, each from an allow-list as a component is, so `notes`, `tokens`, `colors`, `properties`, `file`, `class` and a keymap's rows never reach it.
 * A block's or shell's `private` lists its private components (a page writes `shell-app-sidebar` but never imports it): tag, status, summary, use, the stylesheet to link and its children.
 */
export function layerCatalog(idx, reads) {
  const of = (layer) => idx.items.filter((it) => it.layer === layer);
  const read = (layer, name) => (reads ? { reads: reads.reads[layer][name] ?? [] } : {});
  const patterns = of('patterns').map(({ m, load }) => ({
    ...pick(m, ['id', 'selector', 'element', 'status', 'summary', 'use', 'avoid', 'creates']),
    load: pick(load, ['css', 'script']),
    exports: m.exports.map((e) => pick(e, ['name', 'signature', 'what'])),
    children: m.children.map((c) => pick(c, ['part', 'by', 'what'])),
    a11y: pick(m.a11y, ['role', 'name', 'keys']),
    rules: (m.rules ?? []).map((r) => pick(r, ['id', 'text'])),
    examples: catalogExamples(m),
    ...(m.phrases?.length ? { phrases: catalogPhrases(m.phrases) } : {}),
    ...read('patterns', m.id),
  }));
  const layer = (name) => of(name).map(({ key, m, load }) => ({
    ...pick(m, ['tag', 'level', 'status', 'summary', 'use', 'avoid']),
    load: pick(load, ['css', 'define']),
    uses: { components: [...m.uses.components], patterns: [...m.uses.patterns] },
    private: idx.items.filter((it) => it.layer === 'private' && it.owner === key).map((it) => ({ ...pick(it.m, ['tag', 'status', 'summary', 'use']), load: { css: it.load.css }, children: it.m.children.map((c) => pick(c, ['part', 'by', 'what'])), ...localeOf(it.m) })),
    props: catalogProps(m.props),
    children: m.children.map((c) => pick(c, ['part', 'tag', 'by', 'what'])),
    regions: m.regions.map((r) => pick(r, ['part', 'required', 'what'])),
    events: m.events.map((e) => pick(e, ['name', 'when', 'detail', 'value'])),
    states: m.states.map((st) => (typeof st === 'string' ? { name: st } : pick(st, ['name', 'means', 'reach']))),
    a11y: pick(m.a11y, ['role', 'name', 'keys', 'apgPattern', 'tabStops']),
    rules: (m.rules ?? []).map((r) => pick(r, ['id', 'text'])),
    examples: catalogExamples(m),
    ...localeOf(m),
    ...read(name, m.tag),
  }));
  return { patterns, blocks: layer('blocks'), shells: layer('shells') };
}
/** The catalog of the kit as it is on disk. `idx` is an index already made (`index()`), so a caller that holds one derives it once. */
export async function catalog({ idx: given } = {}) {
  work.catalog++;
  const idx = given ?? await index(), comps = idx.items.filter((it) => it.layer === 'components').map((it) => it.m);
  const { KINDS } = await import(at('kit/manifest.ts'));
  const choices = (await import(at('kit/choices.ts'))).default;
  const version = JSON.parse(await read('package.json')).version;
  const texts = new Map();
  for (const m of comps) { let t = ''; for (const f of cssFiles(m)) t += await read('kit/components', f).catch(() => ''); texts.set(m.id, t); }
  const groups = await tokenGroups();
  return catalogFrom({ index: idx, choices, kinds: KINDS, version, css: (m) => texts.get(m.id), tokens: groups, reads: readsFrom(await readItems(), groups) });
}
/** kit/catalog.json. */
export const catalogJson = async (cat) => JSON.stringify(cat ?? await catalog(), null, 2) + '\n';
