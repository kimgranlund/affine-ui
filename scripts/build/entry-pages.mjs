// The entries' Markdown files and the served llms.txt (D258), site/dist/<layer>/<id>.md and site/dist/llms.txt: what site/markdown.mjs writes them from, their paths, and the removal of a file whose entry is gone.
import { readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { entryMarkdown, llmsServed } from '../../site/markdown.mjs';
import { markdownPath } from '../../site/pages.mjs';
import { at, read } from '../fs.mjs';
import { runtimePath, withSpecifiers } from './package-paths.mjs';
import { catalogEntries, loaderTable, pageUses } from './package-schemas.mjs';
import { agentKeys } from './packages.mjs';

/** Where the build writes them, beside the built site; scripts/public-pages.mjs serves each at the path after it. */
export const ENTRY_DIR = 'site/dist';
const LAYER = { ui: 'components', pattern: 'patterns', block: 'blocks', shell: 'shells' };
const pathOf = (key) => { const [, prefix, id] = /^([a-z]+)-(.+)$/.exec(key); return markdownPath(LAYER[prefix], id); };
/** The served path of every entry's file, `components/button.md`, from the manifest folders at once: `outputs()` lists paths without waiting. */
export const entryPaths = () => agentKeys().map(({ key }) => ({ key, path: pathOf(key) }));

/**
 * The files an entry's example needs, `{ css, define }` as repo paths, from the loader's table: its own row, those it brings (`with`: its items, what its script makes, a block's components), and those of every element and pattern the example holds; `need` is their names.
 * A block's or shell's define file imports its components' own, so theirs are not named again. The stylesheets are in the catalog's order: components, patterns, then each block and shell after its private components.
 */
export function loadFrom(cat, table, name, example) {
  const all = catalogEntries(cat).map(({ kind, entry: e, key }) => ({ kind, key, name: e.tag ?? e.selector, ...(e.tag ? { tag: e.tag } : { selector: e.selector }) }));
  const need = new Set(), brought = new Set(), byKey = new Map(all.map((x) => [x.key, x]));
  const add = (n) => { if (need.has(n)) return; need.add(n); for (const w of table[n].with ?? []) { if (/^(?:block|shell)-/.test(n)) brought.add(w); add(w); } };
  add(name);
  for (const key of pageUses(example, all)) add(byKey.get(key).name);
  const rows = all.filter((x) => need.has(x.name)).map((x) => ({ name: x.name, ...table[x.name] }));
  const order = [...cat.components, ...cat.patterns, ...[...cat.blocks, ...cat.shells].flatMap((b) => [...b.private, b])].flatMap((x) => x.load.css.map((f) => runtimePath(f.replace(/^@affine-ui\/kit\//, 'kit/'))));
  const css = new Set(rows.flatMap((r) => r.css));
  return { need: [...need], css: [...new Set(order)].filter((f) => css.has(f)), define: rows.filter((r) => r.define && !brought.has(r.name)).map((r) => r.define) };
}
/** Every file's text by its served path, llms.txt too, from the site's data (`siteData()`) and the repo's llms.txt. */
export function entryPagesFrom({ data, llms }) {
  const cat = withSpecifiers(data.catalog), table = loaderTable(data.catalog), base = data.base;
  const manifests = new Map([...data.components, ...data.patterns, ...data.blocks, ...data.shells].map((m) => [m.selector ?? m.tag, m]));
  const entries = catalogEntries(cat), pages = entries.map(({ kind, entry: e, key }) => ({ kind, key, name: e.tag ?? e.selector, path: pathOf(key), summary: e.summary }));
  const kit = (f) => `@affine-ui/kit/${f}`, online = cat.components.filter((c) => c.requires?.network).map((c) => ({ tag: c.tag, host: c.requires.network.map((n) => n.host).join(', ') })); // a pattern, a block or a shell fetches nothing itself (`requires`)
  const samplesOf = (e, m) => [e.examples[0].markup, ...(m.counterExamples ?? []).flatMap((x) => [x.markup, x.fix])].join('\n');
  const out = new Map(entries.map(({ kind, entry }, i) => {
    const { need, css, define } = loadFrom(cat, table, pages[i].name, entry.examples[0].markup);
    return [pages[i].path, entryMarkdown({ kind, entry, manifest: manifests.get(pages[i].name), own: data.private.filter((x) => entry.private?.some((p) => p.tag === x.tag)), load: { css: css.map(kit), define: define.map(kit), online: online.filter(({ tag: x }) => need.includes(x) || samplesOf(entry, manifests.get(pages[i].name)).includes(`<${x}`)) }, choices: cat.choices, pages, version: cat.version, base })];
  }));
  return out.set('llms.txt', llmsServed({ llms, pages, base }));
}
/** The rows of `outputs()`: a file an entry and llms.txt, all made once from `data()`. */
export function entryRows(data) {
  let made;
  const all = () => (made ??= Promise.all([data(), read('llms.txt')]).then(([d, llms]) => entryPagesFrom({ data: d, llms })));
  return [...entryPaths().map((p) => p.path), 'llms.txt'].map((path) => [`${ENTRY_DIR}/${path}`, async () => { const t = (await all()).get(path); if (!t) throw new Error(`no entry for ${path}: its manifest folder is not in a registry`); return t; }]);
}
/** Removes the files of entries that are gone, so none stays to be read or served; `dir` is a fixture's. */
export async function pruneEntryPages(dir = at(ENTRY_DIR)) {
  const want = new Set(entryPaths().map((p) => p.path));
  for (const layer of Object.values(LAYER)) for (const f of await readdir(join(dir, layer)).catch(() => [])) if (f.endsWith('.md') && !want.has(`${layer}/${f}`)) await rm(join(dir, layer, f), { force: true });
}
