// Every registry entry once: the components, patterns, blocks, shells and prototypes, and the index (`indexFrom`, `index()`) in cascade order, a function and no file. The catalog, the site and the checks start from it.
import { readdir, readFile } from 'node:fs/promises';
import { at } from '../fs.mjs';
import { tokenGroups, tokenKind } from './tokens.mjs';
import { work } from './work.mjs';

export const components = async () => (await import(at('kit/components/registry.ts'))).default;
/** Folders of a parent that hold a manifest. */
export async function manifestFolders(parent) {
  const out = [];
  for (const entry of await readdir(at(parent), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const files = await readdir(at(parent, entry.name));
    if (files.includes(`${entry.name}.manifest.ts`)) out.push(entry.name);
  }
  return out.sort();
}
/** The stylesheets one component brings, in order: what its base shares, then its own. */
export const cssFiles = (c) => [...(c.base === 'UIToggleElement' ? ['toggle/toggle.css'] : c.base === 'UITextElement' ? ['text-field/text-field.css'] : []), `${c.id}/${c.css}`];
/** A registry's list; [] when the file does not exist (a layer not made yet). */
const registry = async (path) => ((await readFile(at(path)).then(() => true, () => false)) ? (await import(at(path))).default ?? [] : []);
/** Whether a registry file that exists lacks a default export (a list exported only by name reads as empty, and check says why). */
export const registryLacksDefault = async (path) => (await readFile(at(path)).then(() => true, () => false)) && !('default' in (await import(at(path))));
export const patterns = () => registry('kit/patterns/registry.ts');
export const blocks = () => registry('kit/blocks/registry.ts');
export const shells = () => registry('kit/shells/registry.ts');
/** The one place outside check.mjs that names the folder: from the repo root, or, once it moves, wherever it is. */
export const PROTOTYPES = 'prototypes';
/** The registry's entries, each with the address its page is served at by `npm run serve` (its folder, with a trailing slash, which the server answers with its index.html); [] when the folder is not here. */
export const prototypes = async () => (await registry(`${PROTOTYPES}/registry.ts`)).map((p) => ({ ...p, href: `/${PROTOTYPES}/${p.id}/` }));
/** The private components of every block and shell folder that has a components/registry.ts: `{ layer, owner, dir, list }`, dir from the root (kit/shells/app/components). Folders, not manifests, so a folder its owner forgot is found. */
export async function privateComponents() {
  const out = [];
  for (const layer of ['blocks', 'shells']) {
    const entries = await readdir(at('kit', layer), { withFileTypes: true }).catch(() => []);
    for (const e of entries.filter((d) => d.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
      const dir = `kit/${layer}/${e.name}/components`;
      if (!(await readdir(at(dir)).catch(() => null))) continue;
      const list = (await readdir(at(dir))).includes('registry.ts') ? await registry(`${dir}/registry.ts`) : null; // null: a components folder with no registry
      out.push({ layer, owner: e.name, dir, list, ...(list !== null && await registryLacksDefault(`${dir}/registry.ts`) ? { noDefault: true } : {}) });
    }
  }
  return out;
}
/**
 * Every element of every layer, in cascade order: components (registry order), then per block and per shell its private components and itself. Patterns are not elements; see `patternItems`.
 * Each is `{ key, layer, owner, id, tag, dir, define, file, css, m }`: key is the tag (unique across layers), layer components, private, blocks or shells, owner `blocks/<id>` or `shells/<id>` for a private one,
 * dir the folder from the root, define and file the define and class files, css its stylesheets from the root (base files first), m the manifest.
 * `elementsFrom` builds the list from registries already read (check.mjs runs the rules on fixtures through it); `elements` reads them.
 */
export function elementsFrom({ components: comps, blocks: bs = [], shells: ss = [], private: priv = [] }) {
  const out = [];
  const one = (m, layer, dir, owner = null) => ({ key: m.tag, layer, owner, id: m.id, tag: m.tag, dir, define: `${dir}/${m.id}.define.js`, file: `${dir}/${m.file}`, css: cssFiles(m).map((f, i, all) => (i < all.length - 1 ? `kit/components/${f}` : `${dir}/${m.css}`)), m });
  for (const c of comps) out.push(one(c, 'components', `kit/components/${c.id}`));
  for (const [layer, list] of [['blocks', bs], ['shells', ss]]) {
    for (const b of list) {
      for (const c of priv.find((p) => p.layer === layer && p.owner === b.id)?.list ?? []) out.push(one(c, 'private', `kit/${layer}/${b.id}/components/${c.id}`, `${layer}/${b.id}`));
      out.push(one(b, layer, `kit/${layer}/${b.id}`));
    }
  }
  return out;
}
export const elements = async () => elementsFrom({ components: await components(), blocks: await blocks(), shells: await shells(), private: await privateComponents() });
/** Every pattern as `{ key: 'pattern-<id>', id, dir, css: [path], script, m }`, paths from the root. */
export const patternItemsFrom = (list) => list.map((m) => ({ key: `pattern-${m.id}`, id: m.id, dir: `kit/patterns/${m.id}`, css: [`kit/patterns/${m.id}/${m.css}`], script: m.script ?? null, m }));
export const patternItems = async () => patternItemsFrom(await patterns());
/**
 * The index (schema stage 5a, L-018): every registry entry once, as `{ items }`, in cascade and registry order: token groups, components, patterns, then each block and shell after its private components.
 * An item is `{ key, layer, owner, id, name, summary, status, load: { css, define?, script? }, m }`: key a tag, `pattern-<id>` or `tokens-<id>`; layer tokens, components, patterns, blocks, shells or private;
 * owner the key (tag) of the block or shell that owns a private component, else null; name a tag, a pattern's selector (`dialog.dialog`) or a group's title; status `m.status ?? null`;
 * load the files a page links, from the root (a group's is the generated `tokens/tokens.<kind>.css`); m the manifest. A function, not a file: `catalog()` takes its components from it.
 * `indexFrom` builds it from registries already read (`private` is `privateComponents()`'s shape); `index` reads them.
 */
export function indexFrom({ tokens = [], components: comps = [], patterns: ps = [], blocks: bs = [], shells: ss = [], private: priv = [] }) {
  const item = (key, layer, owner, m, name, load) => ({ key, layer, owner, id: m.id, name, summary: m.summary, status: m.status ?? null, load, m });
  const els = elementsFrom({ components: comps, blocks: bs, shells: ss, private: priv });
  const el = (e) => item(e.key, e.layer, e.layer === 'private' ? [...bs.map((b) => ['blocks', b]), ...ss.map((s) => ['shells', s])].find(([l, b]) => e.owner === `${l}/${b.id}`)?.[1].tag ?? null : null, e.m, e.tag, { css: e.css, define: e.define });
  return {
    items: [
      ...tokens.map((g) => item(`tokens-${g.id}`, 'tokens', null, g, g.title, { css: [`tokens/tokens.${tokenKind(g.id)}.css`] })),
      ...els.filter((e) => e.layer === 'components').map(el),
      ...patternItemsFrom(ps).map((r) => item(r.key, 'patterns', null, r.m, r.m.selector, { css: r.css, ...(r.script ? { script: r.script } : {}) })),
      ...els.filter((e) => e.layer !== 'components').map(el),
    ],
  };
}
export const index = async () => { work.index++; return indexFrom({ tokens: await tokenGroups(), components: await components(), patterns: await patterns(), blocks: await blocks(), shells: await shells(), private: await privateComponents() }) };
