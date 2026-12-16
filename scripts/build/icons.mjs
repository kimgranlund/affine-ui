// The icons package's source (D223): Phosphor's path data read from the installed @phosphor-icons/core, one module of two lines per icon and weight, and the package's registry.json and LICENSE.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { at } from '../fs.mjs';
import { cdnFolder } from './package-schemas.mjs';
import { packageName } from './package-paths.mjs';

/** The npm package the path data comes from: a pinned devDependency, so the build reads it from node_modules and never from the network. */
export const SOURCE_PACKAGE = '@phosphor-icons/core';
/** The one file that names the pinned version (its CDN folder) and the weight of each size: the icon component. The build reads both from it, so neither is written a second time. */
const ICON_JS = 'kit/components/icon/icon.js';
/** The one line between the repo's licence text and Phosphor's: it says what the second notice covers. */
export const LICENCE_INTRO = "The icon path data in this package is from Phosphor Icons, under Phosphor's MIT licence:";

const iconSource = () => readFileSync(at(ICON_JS), 'utf8');
/** The version of @phosphor-icons/core that icon.js's CDN folder names. */
export function sourceVersion(text = iconSource()) {
  const v = /@phosphor-icons\/core@(\d+\.\d+\.\d+)\//.exec(text)?.[1];
  if (!v) throw new Error(`${ICON_JS} names no @phosphor-icons/core@<version>/ folder`);
  return v;
}
/** The size to weight table of icon.js (`WEIGHTS`), as `{ sm: 'bold', md: 'regular', lg: 'light' }`. */
export function iconWeights(text = iconSource()) {
  const body = /export const WEIGHTS = Object\.freeze\(\{([^}]*)\}\)/.exec(text)?.[1];
  const out = Object.fromEntries([...(body ?? '').matchAll(/(\w+):\s*'([a-z]+)'/g)].map((m) => [m[1], m[2]]));
  if (!Object.keys(out).length) throw new Error(`${ICON_JS} has no WEIGHTS table`);
  return out;
}
/** The weights, once each, in size order. */
export const weightList = (weights = iconWeights()) => [...new Set(Object.values(weights))];
/** The file of an icon in the source package: assets/<weight>/<name>.svg for regular, <name>-<weight>.svg for the others (icon.js's PHOSPHOR names the same). */
export const assetFile = (name, weight) => (weight === 'regular' ? `${name}.svg` : `${name}-${weight}.svg`);
const sourceDir = () => at('node_modules', ...SOURCE_PACKAGE.split('/'));
/** The installed source package's folder, after it is known to be there and at the pinned version. Throws a sentence that says what to run. */
function installed() {
  const dir = sourceDir(), manifest = `${dir}/package.json`, want = sourceVersion();
  if (!existsSync(manifest)) throw new Error(`${SOURCE_PACKAGE} is not installed, and the icons package is built from it: run npm ci`);
  const have = JSON.parse(readFileSync(manifest, 'utf8')).version;
  if (have !== want) throw new Error(`${SOURCE_PACKAGE} ${have} is installed, and icon.js pins ${want}: run npm ci`);
  return dir;
}
/** The name of each icon, sorted, read from assets/<weight>/ of the installed package for every weight; throws if the weights hold different names, or a file is not named for its weight. */
export function iconNames() {
  const dir = installed(), weights = weightList(), sets = new Map();
  for (const w of weights) {
    const suffix = assetFile('', w), names = [];
    for (const f of readdirSync(`${dir}/assets/${w}`)) {
      if (!f.endsWith('.svg')) continue;
      if (!f.endsWith(suffix)) throw new Error(`assets/${w}/${f} is not named <name>${suffix}`);
      names.push(f.slice(0, f.length - suffix.length));
    }
    sets.set(w, names.sort());
  }
  const [first, ...rest] = weights, base = new Set(sets.get(first));
  for (const w of rest) {
    const other = new Set(sets.get(w)), lost = [...base].find((n) => !other.has(n)) ?? [...other].find((n) => !base.has(n));
    if (lost !== undefined || other.size !== base.size) throw new Error(`the weights ${first} and ${w} of ${SOURCE_PACKAGE} do not hold the same icons (${lost ?? 'a count'} differs)`);
  }
  return sets.get(first);
}
/** The path data of an icon's SVG text: the `d` of each `<path>`, joined by a space (the way icon.js reads a fetched file). */
export const pathData = (svg) => [...svg.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((m) => m[1]).join(' ');
/** The installed LICENSE of the source package, as written (its line endings kept). */
export const sourceLicence = () => readFileSync(`${installed()}/LICENSE`, 'utf8');
/** The copyright line of a licence text. */
export const copyrightLine = (licence) => /^Copyright \(c\) .+$/m.exec(licence)?.[0] ?? '';
/** The package's LICENSE: the repo's MIT text under its author (D135), a blank line, the one line that says what the next notice covers, a blank line, and Phosphor's notice byte for byte. `repo` and `theirs` are the two texts. */
export const licenceText = (repo, theirs) => `${repo.replace(/\n*$/, '\n')}\n${LICENCE_INTRO}\n\n${theirs}`;
/** One module's text: a GENERATED line that names the source file and the licence, then the path data as the module's one export. `svg` is the source file's text. */
export function moduleText(svg, name, weight, { version = sourceVersion(), licence = sourceLicence() } = {}) {
  const d = pathData(svg);
  if (!d) throw new Error(`assets/${weight}/${assetFile(name, weight)} holds no path data`);
  return `// GENERATED by the affine-ui build from ${SOURCE_PACKAGE} ${version}, assets/${weight}/${assetFile(name, weight)}. MIT, ${copyrightLine(licence)} (LICENSE). Do not edit.\nexport const d = ${JSON.stringify(d)};\n`;
}
/** The paths of every module, from the package root: `<weight>/<name>.js`, by weight in size order and name. */
export const modulePaths = (names = iconNames(), weights = weightList()) => weights.flatMap((w) => names.map((n) => `${w}/${n}.js`));
/** The text of the module at `path` (`bold/user.js`), read from the installed source package. */
export function moduleAt(path) {
  const [weight, file] = path.split('/'), name = file.slice(0, -3);
  return moduleText(readFileSync(`${installed()}/assets/${weight}/${assetFile(name, weight)}`, 'utf8'), name, weight);
}
/** The icons package's registry.json (D223): where to start, what the modules are made from, which weight each size draws, the module path and export, the grid, the import map entry a page adds, and every name. */
export function iconsRegistry(version, names = iconNames()) {
  return {
    schema: 1, package: packageName('icons'), version,
    start: { file: '@affine-ui/catalog/index.json', cdn: `${cdnFolder('@affine-ui/catalog', version)}index.json`, why: 'what each part is for, its props, parts and example, and a page that loads it' },
    source: { package: SOURCE_PACKAGE, version: sourceVersion(), licence: 'MIT' },
    weights: iconWeights(), module: '<weight>/<name>.js', export: 'd', grid: 256,
    importMap: { '@affine-ui/icons/': cdnFolder('@affine-ui/icons', version) },
    names,
  };
}
