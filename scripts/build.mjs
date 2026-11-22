// Writes every generated file: tokens/tokens.css, tokens/tokens.geometry.css, tokens/tokens.color.css, tokens/tokens.motion.css, jig/dist/jig.html.
// node scripts/build.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { at, tokensCss, tokenFile, jigHtml } from './lib.mjs';

await writeFile(at('tokens/tokens.css'), await tokensCss());
for (const kind of ['geometry', 'color', 'motion']) await writeFile(at(`tokens/tokens.${kind}.css`), await tokenFile(kind));
await mkdir(at('jig/dist'), { recursive: true });
await writeFile(at('jig/dist/jig.html'), await jigHtml());
console.log(`built  tokens/tokens.css  tokens/tokens.geometry.css  tokens/tokens.color.css  tokens/tokens.motion.css  jig/dist/jig.html`);
