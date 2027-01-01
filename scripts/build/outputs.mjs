// The generated files, `outputs()`: the build writes each whose bytes change (none is in git, D63), keeps a green batch's pages and builds the packages of PACKAGES into dist/packages/.
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { index } from './registries.mjs';
import { catalog, catalogJson } from './catalog.mjs';
import { siteAssets, siteData, siteHtml, sitePages } from './site-data.mjs';
import { tokenFile } from './tokens.mjs';
import { colorSrgbFile, paletteFile, scaleDataFile } from './colour.mjs';
import { THEMES, themeFile } from './themes.mjs';
import { demoHtml, jigHtml } from './pages.mjs';
import { catalogText } from './catalog-text.mjs';
import { entryRows, ownRows } from './entry-pages.mjs';
import { designRows } from './design-pages.mjs';
import { packageRows, themeDataFile } from './packages.mjs';
import { at, read } from '../fs.mjs';
import { PACKAGES, PACKAGES_DIR } from './package-paths.mjs';
import { roadmapHtml, agentSystemHtml } from './record-pages.mjs';
import { composeRegistry, composeApiText } from './compose-api.mjs'; // Compose's command table as data (the Compose pure-function API spec) // the Roadmap and Agent System pages, from the records (L-476)

/** Every file the build writes, in the order it writes them, each with the function that makes its text. One index, one catalog and one set of site assets are made for every row (or taken from the caller: the check makes them once and hands them on). Nothing runs until a function is called. */
export function outputs({ idx: haveIdx, cat: haveCat, data: haveData, assets: haveAssets } = {}) {
  let ix, kit, sd, sa; // each made once for the rows below (S6); a caller that already holds one passes it
  const idx = () => (ix ??= haveIdx ?? index());
  const cat = () => (kit ??= haveCat ?? idx().then((i) => catalog({ idx: i })));
  const data = () => (sd ??= haveData ?? Promise.all([idx(), cat()]).then(([i, c]) => siteData({ idx: i, cat: c })));
  const assets = () => (sa ??= haveAssets ?? siteAssets());
  let sp; const pages = () => (sp ??= Promise.resolve(data()).then((d) => sitePages(d)));
  const base = [
    ['tokens/tokens.geometry.css', () => tokenFile('geometry')],
    ['tokens/tokens.color.css', () => tokenFile('color')],
    ['tokens/tokens.color.srgb.css', () => colorSrgbFile()],
    ['tokens/tokens.motion.css', () => tokenFile('motion')],
    ['tokens/tokens.palettes.css', () => paletteFile()],
    ['tokens/scale.data.js', () => scaleDataFile()],
    ['tokens/theme.data.js', () => themeDataFile()],
    ...THEMES.map((t) => [`tokens/tokens.theme-${t.id}.css`, () => themeFile(t)]),
    ['jig/dist/jig.html', () => jigHtml()],
    ['demo/dist/demo.html', () => demoHtml({ registered: true })],
    ['kit/catalog.json', async () => catalogJson(await cat())],
    ['kit/catalog.md', async () => catalogText(await cat())],
    ['site/dist/site.html', async () => siteHtml({ registered: true, pages: await pages(), assets: await assets() })],
    ...entryRows(data),
    ...ownRows(pages, assets),
    ...designRows(data),
    ['compose/registry.json', async () => JSON.stringify(composeRegistry(JSON.parse(await read('package.json')).version), null, 2) + '\n'],
    ['compose/api.js', async () => composeApiText(composeRegistry(JSON.parse(await read('package.json')).version))],
  ];
  const records = [
    ['docs/dist/roadmap.html', () => roadmapHtml()],
    ['docs/dist/agent-system.html', () => agentSystemHtml()],
  ];
  return [...base, ...packageRows(base.map(([path]) => path), cat), ...records];
}
/** The paths of every generated file: the list `.gitignore` must ignore and `check` reads. */
export const GENERATED = outputs().map(([path]) => path);
/** Writes a generated file only when its bytes differ, so a build that changes nothing leaves every file and its time alone. */
export async function writeIfChanged(path, text) {
  const { writeFile, mkdir } = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  if ((await read(path).catch(() => null)) === text) return false;
  await mkdir(dirname(at(path)), { recursive: true });
  await writeFile(at(path), text);
  return true;
}
/**
 * Builds every file of `make` (outputs() by default) through `write` (the disk by default). Returns `{ [path]: { text, cached? } | { error } }`: a generator that throws is reported and the others still run.
 * With `cache` (`buildCache()` of build/cache.mjs, D244), a file whose inputs and bytes on disk are those its last write recorded is read back, `cached: true`, and not made; only scripts/build.mjs and the check's
 * first build pass one. The determinism line never does: it makes every file and compares it with the disk, so a stale entry is a FAIL there.
 */
export async function build({ make = outputs(), write = writeIfChanged, cache = null } = {}) {
  const out = {};
  for (const [path, fn] of make) {
    try {
      const kept = cache ? await cache.fresh(path) : null;
      if (kept !== null) { out[path] = { text: kept, cached: true }; continue; }
      const text = await fn(); await write(path, text); if (cache) await cache.record(path, text); out[path] = { text };
    } catch (error) { cache?.forget(path); out[path] = { error }; }
  }
  if (cache) await cache.save();
  return out;
}
/** The paths of `again` (a second build, in memory) whose text is not what `left(path)` gives for the first (the file it wrote): a generator that reads the clock, a directory's order or a random number, or a write that was skipped. */
export async function buildDiffers(left, again) {
  const out = [];
  for (const [path, r] of Object.entries(again)) if (!('text' in r) || (await left(path)) !== r.text) out.push(path);
  return out;
}
/** The hash a published page is tracked by (docs/registry.ts `published`): the first 16 hex digits of the SHA-256 of its bytes. The records' `stale` line and the batch's kept pages both use it. */
export const pageHash = (bytes) => createHash('sha256').update(bytes).digest('hex').slice(0, 16);
/** Copies each generated page of `rows` (docs/registry.ts pages of kind generated) out of the tree `from` into the folder `to`, by file name, and returns `{ title, source, file, hash }` for each. Throws when a page is missing or two share a name. */
export async function keepPages(from, to, rows) {
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { basename } = await import('node:path');
  const out = [], names = new Set();
  await mkdir(to, { recursive: true });
  for (const p of rows.filter((r) => r.kind === 'generated')) {
    const name = basename(p.source);
    if (names.has(name)) throw new Error(`two published pages are named ${name}`);
    names.add(name);
    const bytes = await readFile(join(from, p.source)).catch(() => null);
    if (!bytes) throw new Error(`${p.source} was not built in ${from}`);
    const file = join(to, name);
    await writeFile(file, bytes);
    out.push({ title: p.title, source: p.source, file, hash: pageHash(bytes) });
  }
  return out;
}
/** Writes the packages of PACKAGES into dist/packages/ (the same rows `build()` writes, each file only when its bytes differ; with `built`, the result of a `build()` of these rows, it only prunes) and removes the files and folders a path left. Returns { [name]: the paths written or kept }. */
export async function buildPackages({ rows: given, built: have, shared } = {}) {
  const { rm } = await import('node:fs/promises');
  const rows = (given ?? outputs(shared)).filter(([p]) => p.startsWith(`${PACKAGES_DIR}/`));
  const built = have ?? await build({ make: rows }); // `have`: the result of a build that already wrote these rows, so only the pruning is left
  const failed = Object.entries(built).filter(([p, r]) => p.startsWith(`${PACKAGES_DIR}/`) && r.error);
  if (failed.length) throw new Error(`${failed[0][0]} does not build: ${failed[0][1].error.message}`);
  const out = {};
  // Whatever sits beside the packages in dist/packages/ goes (a link is removed, never followed).
  for (const e of await readdir(at(PACKAGES_DIR), { withFileTypes: true }).catch(() => [])) if (!PACKAGES.includes(e.name)) await rm(at(PACKAGES_DIR, e.name), { recursive: true, force: true });
  for (const name of PACKAGES) {
    const dir = at(PACKAGES_DIR, name), want = new Set(rows.filter(([p]) => p.startsWith(`${PACKAGES_DIR}/${name}/`)).map(([p]) => p.slice(`${PACKAGES_DIR}/${name}/`.length)));
    // Every file the plan does not name goes, whatever its name (a Makefile, a dotfile): one level at a time with lstat semantics, so a symbolic link
    // (to a file or a folder, even a link out of the package) is removed itself and its target is never read or deleted; a folder the walk empties goes too.
    const prune = async (d) => {
      let empty = true;
      for (const e of await readdir(d, { withFileTypes: true }).catch(() => [])) {
        const full = join(d, e.name), p = relative(dir, full).split('\\').join('/');
        if (e.isSymbolicLink()) await rm(full, { force: true });
        else if (e.isDirectory()) { if (await prune(full)) await rm(full, { recursive: true, force: true }); else empty = false; }
        else if (!want.has(p)) await rm(full, { force: true });
        else empty = false;
      }
      return empty;
    };
    await prune(dir);
    out[name] = [...want].sort();
  }
  return out;
}
