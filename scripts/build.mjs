// Writes every generated file: tokens/tokens.geometry.css, tokens/tokens.color.css, tokens/tokens.motion.css, tokens/tokens.palettes.css (optional), jig/dist/jig.html, demo/dist/demo.html, kit/catalog.json, kit/catalog.md, site/dist/site.html.
// node scripts/build.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { at, tokenFile, paletteFile, jigHtml, demoHtml, catalog, catalogJson, catalogText, siteHtml } from './lib.mjs';

for (const kind of ['geometry', 'color', 'motion']) await writeFile(at(`tokens/tokens.${kind}.css`), await tokenFile(kind));
await writeFile(at('tokens/tokens.palettes.css'), await paletteFile());
await mkdir(at('jig/dist'), { recursive: true });
await writeFile(at('jig/dist/jig.html'), await jigHtml());
await mkdir(at('demo/dist'), { recursive: true });
await writeFile(at('demo/dist/demo.html'), await demoHtml());
const kitCatalog = await catalog();
await writeFile(at('kit/catalog.json'), await catalogJson(kitCatalog));
await writeFile(at('kit/catalog.md'), await catalogText(kitCatalog));
await mkdir(at('site/dist'), { recursive: true });
await writeFile(at('site/dist/site.html'), await siteHtml());
console.log(`built  tokens/tokens.geometry.css  tokens/tokens.color.css  tokens/tokens.motion.css  tokens/tokens.palettes.css  jig/dist/jig.html  demo/dist/demo.html  kit/catalog.json  kit/catalog.md  site/dist/site.html`);
