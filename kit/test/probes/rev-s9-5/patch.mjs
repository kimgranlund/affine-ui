import { readFileSync, writeFileSync } from 'node:fs';
for (const f of ['diff.mjs', 'extra.mjs']) {
  let t = readFileSync(f, 'utf8');
  const rep = (from, to, n) => { const c = t.split(from).length - 1; if (c !== n) throw new Error(`${f}: ${from} found ${c}`); t = t.split(from).join(to); };
  rep("const oldDist = readFileSync(`${HERE}/old-dist.js`, 'utf8');", "const olds = { '996d689': readFileSync(`${HERE}/dist-996d689.js`, 'utf8'), 'edd9d8e': readFileSync(`${HERE}/dist-edd9d8e.js`, 'utf8') };", 1);
  rep("[['tip', `${base}/kit/dist/affine-ui.min.js`], ['edd9d8e', `${base}/old-dist.js`]]", "[['tip', `${base}/kit/dist/affine-ui.min.js`], ['996d689', `${base}/dist-996d689.js`], ['edd9d8e', `${base}/dist-edd9d8e.js`]]", 1);
  t = t.replace(/await (page|p2)\.route\(`\$\{base\}\/old-dist\.js`, \(r\) => r\.fulfill\(\{ contentType: 'text\/javascript', body: oldDist \}\)\);/g, (m, p) => `for (const [k, body] of Object.entries(olds)) await ${p}.route(\`\${base}/dist-\${k}.js\`, (r) => r.fulfill({ contentType: 'text/javascript', body }));`);
  if (t.includes('oldDist') || t.includes('old-dist')) throw new Error(`${f}: leftovers`);
  writeFileSync(f, t);
}
