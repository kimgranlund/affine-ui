// Writes every generated file (outputs() in build/outputs.mjs): tokens/tokens.geometry.css, tokens/tokens.color.css, tokens/tokens.color.srgb.css (the sRGB companion), tokens/tokens.motion.css, tokens/tokens.palettes.css (optional), tokens/tokens.theme-<id>.css (one per theme of tokens/themes/registry.ts), jig/dist/jig.html, demo/dist/demo.html, kit/catalog.json, kit/catalog.md, site/dist/site.html, site/dist/<layer>/<id>.md and site/dist/llms.txt (scripts/build/entry-pages.mjs), docs/dist/roadmap.html and docs/dist/agent-system.html (scripts/build/record-pages.mjs).
// Then the npm packages of PACKAGES (scripts/build/package-paths.mjs) in dist/packages/<name>/ (D123; their files are rows of outputs() too, and buildPackages removes what a path left), published from there.
// None is in git (D63): a clone builds before anything opens. A file whose bytes would not change is not written, and one whose inputs have not changed since its last write is not made (`.cache/build/`, D244).
// node scripts/build.mjs --no-cache   makes every file
// node scripts/build.mjs
import { build, buildPackages } from './build/outputs.mjs';
import { pruneEntryPages } from './build/entry-pages.mjs';
import { buildCache } from './build/cache.mjs';
import { THEME_ERRORS } from './build/themes.mjs';

const built = await build({ cache: process.argv.includes('--no-cache') ? null : await buildCache() });
const failed = Object.entries(built).filter(([, r]) => r.error);
for (const [path, r] of failed) console.error(`${path} does not build: ${r.error.message}`);
// A theme file that does not load (L-067): every other file is built, its theme files are not, and the build says which file and exits 1.
for (const e of THEME_ERRORS) console.error(`${e.file} does not load, so no theme is built: ${e.message}`);
if (failed.length || THEME_ERRORS.length) process.exit(1);
await pruneEntryPages();
const packages = await buildPackages({ built }); // the rows build() just wrote (outputs() holds the packages' files): only the pruning is left
const cached = Object.values(built).filter((r) => r.cached).length;
console.log(`${cached ? `cached ${cached} of ${Object.keys(built).length} files (their inputs are unchanged; --no-cache makes them)\n` : ''}built  ${Object.keys(built).filter((p) => !/^(?:dist\/packages\/|site\/dist\/.+\/.+\.(?:md|html)$)/.test(p)).join('  ')}  site/dist/<layer>/ (${Object.keys(built).filter((p) => /^site\/dist\/.*\.md$/.test(p)).length} Markdown files and as many HTML pages)  ${Object.entries(packages).map(([n, f]) => `dist/packages/${n}/ (${f.length} files)`).join('  ')}`);
