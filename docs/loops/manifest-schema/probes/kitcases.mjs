// usage: node kitcases.mjs <worktree> — every `html: '…'` string in kit/test/cases.js (the kit's own extra reach cases) and every '<ui-…>' string literal in kit/blocks/jig/jig.js
// through the migrated catalog, as a fragment. Prints the errors.
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { migrated } from './migrated.mjs';
const wt = process.argv[2];
const { validate } = await import(pathToFileURL(join(wt, 'scripts/validate.mjs')).href);
const cat = await migrated(wt);
const src = await readFile(join(wt, 'kit/test/cases.js'), 'utf8');
let n = 0, bad = 0;
for (const m of src.matchAll(/html: '((?:[^'\\]|\\.)*)'/g)) {
  const o = m[1].replace(/\\'/g, "'");
  n++;
  const r = validate(o, cat, { fragment: true });
  if (r.errors.length) { bad++; console.log(o.slice(0, 260)); for (const e of r.errors) console.log(`   ! ${e.id} ${e.at}: ${e.message}`); }
}
console.log(`${n} markups, ${bad} with errors`);
