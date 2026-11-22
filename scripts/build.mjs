// Writes every generated file: tokens/tokens.geometry.css, tokens/tokens.color.css, tokens/tokens.motion.css, jig/dist/jig.html, demo/dist/demo.html.
// node scripts/build.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { at, tokenFile, jigHtml, demoHtml } from './lib.mjs';

for (const kind of ['geometry', 'color', 'motion']) await writeFile(at(`tokens/tokens.${kind}.css`), await tokenFile(kind));
await mkdir(at('jig/dist'), { recursive: true });
await writeFile(at('jig/dist/jig.html'), await jigHtml());
await mkdir(at('demo/dist'), { recursive: true });
await writeFile(at('demo/dist/demo.html'), await demoHtml());
console.log(`built  tokens/tokens.geometry.css  tokens/tokens.color.css  tokens/tokens.motion.css  jig/dist/jig.html  demo/dist/demo.html`);
