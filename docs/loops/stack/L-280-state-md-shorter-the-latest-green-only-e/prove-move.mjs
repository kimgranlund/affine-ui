// L-280's move proof. node prove-move.mjs <the old STATE.md> : every line of the old STATE is in the new STATE byte for byte or an exact substring of a result.md under docs/loops/stack/;
// the batch line is its kept head + the moved middle (in L-280's result.md) + its kept tail; every new line is an old one, a stub (it names a result.md that holds the line it stands for) or the one changed batch line.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
const root = new URL('../../../../', import.meta.url).pathname;
const old = readFileSync(process.argv[2], 'utf8').split('\n'), now = readFileSync(`${root}docs/STATE.md`, 'utf8').split('\n');
const dir = `${root}docs/loops/stack/`;
const results = readdirSync(dir).filter((f) => existsSync(`${dir}${f}/result.md`)).map((f) => [f, readFileSync(`${dir}${f}/result.md`, 'utf8')]);
const newSet = new Set(now), oldSet = new Set(old);
let kept = 0, moved = 0; const lost = [];
for (const l of old) { if (newSet.has(l)) kept++; else if (l.length > 0 && results.some(([, t]) => t.includes(l))) moved++; else lost.push(l.slice(0, 100)); }
const bad = [];
for (const l of now) {
  if (oldSet.has(l)) continue;
  const m = /Full text: `docs\/loops\/stack\/([^`]+)\/result\.md`\.$/.exec(l);
  if (m) { const stand = old.find((o) => o.startsWith('- ') && l.startsWith('- ' + /^- (\*\*.*?\*\*)/.exec(o)?.[1] + ' ')); const t = results.find(([f]) => f === m[1])?.[1] ?? ''; if (!stand || !t.includes(stand)) bad.push(`stub without its line: ${l.slice(0, 80)}`); continue; }
  bad.push(`unexplained new line: ${l.slice(0, 80)}`);
}
// the batch line is the one new line not a stub and not old: check it
const oldBatch = old.find((l) => l.startsWith('- **`npm run check`.**'));
const sentence = /Before it, the batches from `green-127`.*?`greenCounts` holds the newest green's counts only\. /s;
const newBatch = now.find((l) => l.startsWith('- **`npm run check`.**'));
const a = oldBatch.indexOf('Before it the batch `green-127`'), b = oldBatch.indexOf('It holds every layer');
const self = results.find(([f]) => f.startsWith('L-280-'))[1];
const middle = oldBatch.slice(a, b).trimEnd();
const ok = newBatch.replace(sentence, '') === oldBatch.slice(0, a) + oldBatch.slice(b) && self.includes(middle);
const idx = bad.findIndex((x) => x.includes('npm run check')); if (ok && idx >= 0) bad.splice(idx, 1); if (!ok) bad.push('the batch line is not head + tail with its middle moved');
const li=lost.findIndex((x)=>x.startsWith('- **`npm run check`.**')); if (ok && li>=0) { lost.splice(li,1); kept++; }
console.log(`old lines ${old.length}: kept ${kept}, moved ${moved}, blank or equal ${old.length - kept - moved - lost.length}, lost ${lost.length}; new lines ${now.length}; problems ${bad.length}`);
for (const x of [...lost, ...bad]) console.log('  ' + x);
process.exit(lost.length || bad.length ? 1 : 0);
