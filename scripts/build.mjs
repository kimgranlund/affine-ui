// Writes every generated file: tokens/tokens.css, tokens/tokens.geometry.css, tokens/tokens.color.css, kit/kit.css, kit/dist/affine-ui.min.js, jig/dist/jig.html.
// node scripts/build.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { at, tokensCss, tokenFile, kitCss, kitBundle, jigHtml } from './lib.mjs';

await writeFile(at('tokens/tokens.css'), await tokensCss());
for (const kind of ['geometry', 'color']) await writeFile(at(`tokens/tokens.${kind}.css`), await tokenFile(kind));
await writeFile(at('kit/kit.css'), await kitCss());
const kit = await kitBundle();
await mkdir(at('kit/dist'), { recursive: true });
await writeFile(at('kit/dist/affine-ui.min.js'), kit + '\n');
await mkdir(at('jig/dist'), { recursive: true });
await writeFile(at('jig/dist/jig.html'), await jigHtml(kit));
console.log(`built  tokens/tokens.css  tokens/tokens.geometry.css  tokens/tokens.color.css  kit/kit.css  kit/dist/affine-ui.min.js (${(kit.length / 1024).toFixed(1)} kB)  jig/dist/jig.html`);
