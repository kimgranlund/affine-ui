// Where a repo file lands in the four npm packages (D123, D137, D224) and the address a page imports it by.

/** The packages, in the order they are built (D137), each by its folder under dist/packages/ and packages/: `tokens` the token CSS, `kit` the runtime that depends on it, `catalog` what agents and generators read, `compose` the command kernel that reads the catalog (D224). The npm name is `packageName(folder)`. */
export const PACKAGES = ['tokens', 'kit', 'catalog', 'compose'];
/** The npm scope (D136, D137): the package in folder `kit` is `@affine-ui/kit`. */
export const packageName = (folder) => `@affine-ui/${folder}`;
/** Where the build writes them. */
export const PACKAGES_DIR = 'dist/packages';
/**
 * Where a repo file lands in the packages (D137), `[folder, path]` or null: kit/**.js and .css (not kit/test) in `kit` with the `kit/` dropped, so every relative import keeps its target; in `tokens` tokens/reset.css and tokens/fonts.css
 * at the root, each built tokens/tokens.<name>.css as `<name>.css` (geometry, color, color.srgb, motion, palettes) and each tokens/tokens.theme-<id>.css as `themes/<id>.css`. The one mapping the plan, the catalog's `load` specifiers, the prose
 * of catalog.md and the loader table all take, so a path is renamed in one place.
 */
export function packageLanding(path) {
  let m;
  if (/^kit\/.+\.(js|css)$/.test(path) && !path.startsWith('kit/test/')) return ['kit', path.slice(4)];
  if (path === 'tokens/reset.css' || path === 'tokens/fonts.css') return ['tokens', path.slice(7)];
  if ((m = /^tokens\/tokens\.theme-([\w-]+)\.css$/.exec(path))) return ['tokens', `themes/${m[1]}.css`];
  if ((m = /^tokens\/tokens\.([\w.]+)\.css$/.exec(path))) return ['tokens', `${m[1]}.css`];
  // compose (D224): the kernel at the root and its doors, all but the repo's world.mjs, whose place the package's generated world takes; never a test
  if (/^compose\/[\w-]+\.js$/.test(path) || /^compose\/doors\/(cli|mcp|store)\.mjs$/.test(path)) return ['compose', path.slice(8)];
  return null;
}
/** A repo path of the kit or the tokens as the path inside its package: `kit/core/dialog.js` is `core/dialog.js`, `tokens/tokens.geometry.css` is `geometry.css`. */
export const runtimePath = (path) => packageLanding(path)?.[1] ?? path;
/** The same path as the specifier a page imports or links: `@affine-ui/kit/core/dialog.js`, `@affine-ui/tokens/reset.css`. One function for the packaged catalog, its Markdown, the index and the loader table. */
export const runtimeSpecifier = (path) => { const l = packageLanding(path); return l ? `${packageName(l[0])}/${l[1]}` : path; };
/** A catalog with every `load` as `@affine-ui/kit/...` and `@affine-ui/tokens/...` specifiers (the files of those packages), in a copy: what the catalog package ships, since a repo path names no file of an installed runtime. */
export function withSpecifiers(cat) {
  const walk = (v) => (Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'load' ? Object.fromEntries(Object.entries(x).map(([n, p]) => [n, Array.isArray(p) ? p.map(runtimeSpecifier) : runtimeSpecifier(p)])) : walk(x)])) : v);
  return walk(cat);
}
