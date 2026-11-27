// Writes every generated file (outputs() in lib.mjs): tokens/tokens.geometry.css, tokens/tokens.color.css, tokens/tokens.color.srgb.css (the sRGB companion), tokens/tokens.motion.css, tokens/tokens.palettes.css (optional), tokens/tokens.theme-<id>.css (one per theme of tokens/themes/registry.ts), jig/dist/jig.html, demo/dist/demo.html, kit/catalog.json, kit/catalog.md, site/dist/site.html.
// None is in git (D63): a clone builds before anything opens. A file whose bytes would not change is not written.
// node scripts/build.mjs
import { build } from './lib.mjs';

const built = await build();
const failed = Object.entries(built).filter(([, r]) => r.error);
for (const [path, r] of failed) console.error(`${path} does not build: ${r.error.message}`);
if (failed.length) process.exit(1);
console.log(`built  ${Object.keys(built).join('  ')}`);
