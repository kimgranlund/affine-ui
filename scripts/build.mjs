// Writes every generated file (outputs() in build/outputs.mjs): tokens/tokens.geometry.css, tokens/tokens.color.css, tokens/tokens.color.srgb.css (the sRGB companion), tokens/tokens.motion.css, tokens/tokens.palettes.css (optional), tokens/tokens.theme-<id>.css (one per theme of tokens/themes/registry.ts), jig/dist/jig.html, demo/dist/demo.html, kit/catalog.json, kit/catalog.md, site/dist/site.html, icons/<weight>/<name>.js (the icon modules, from @phosphor-icons/core).
// Then the four npm packages in dist/packages/tokens/, kit/ and catalog/ (D123; their files are rows of outputs() too, and buildPackages removes what a path left), published from there.
// None is in git (D63): a clone builds before anything opens. A file whose bytes would not change is not written.
// node scripts/build.mjs
import { build, buildPackages } from './build/outputs.mjs';
import { THEME_ERRORS } from './build/themes.mjs';

const built = await build();
const failed = Object.entries(built).filter(([, r]) => r.error);
for (const [path, r] of failed) console.error(`${path} does not build: ${r.error.message}`);
// A theme file that does not load (L-067): every other file is built, its theme files are not, and the build says which file and exits 1.
for (const e of THEME_ERRORS) console.error(`${e.file} does not load, so no theme is built: ${e.message}`);
if (failed.length || THEME_ERRORS.length) process.exit(1);
const packages = await buildPackages();
const icons = Object.keys(built).filter((p) => p.startsWith('icons/')).length; // the icon modules (issue #1), counted, not named
console.log(`built  ${Object.keys(built).filter((p) => !p.startsWith('dist/packages/') && !p.startsWith('icons/')).join('  ')}  icons/ (${icons} files)  ${Object.entries(packages).map(([n, f]) => `dist/packages/${n}/ (${f.length} files)`).join('  ')}`);
