// Groups probe lines by engine and scenario and prints where the bundles differ.
import { readFileSync } from 'node:fs';
const by = new Map();
for (const line of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const m = line.match(/^(.*) \| (tip|996d689|edd9d8e): (.*)$/s);
  if (!m) { if (line.trim()) console.log('UNPARSED', line.slice(0, 200)); continue; }
  const [, key, which, val] = m;
  if (!by.has(key)) by.set(key, {});
  by.get(key)[which] = val;
}
let same = 0, d1 = 0, d2 = 0;
const mode = process.argv[3] ?? 'both';
for (const [key, v] of by) {
  const a = v.tip === v['996d689'], b = v.tip === v['edd9d8e'];
  if (a && b) { same++; continue; }
  if (!a) d1++; if (!b) d2++;
  if (mode === '996' && a) continue;
  if (mode === 'edd' && b) continue;
  console.log(`\n## ${key}${a ? '  [tip == 996d689]' : ''}${b ? '  [tip == edd9d8e]' : ''}`);
  console.log(`   tip:     ${v.tip}`);
  if (!a) console.log(`   996d689: ${v['996d689']}`);
  if (!b) console.log(`   edd9d8e: ${v['edd9d8e']}`);
}
console.log(`\n${by.size} scenarios; ${same} same in all three; ${d1} differ from 996d689; ${d2} differ from edd9d8e`);
