// mut.mjs <relative file> <search> <replace>: replaces exactly one occurrence in the review worktree, or exits 1.
import { readFileSync, writeFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/no-native-review-e';
const [file, search, replace] = process.argv.slice(2);
const text = readFileSync(`${WT}/${file}`, 'utf8');
const n = text.split(search).length - 1;
if (n !== 1) { console.error(`mut: ${n} occurrences of ${JSON.stringify(search)} in ${file}`); process.exit(1); }
writeFileSync(`${WT}/${file}`, text.replace(search, () => replace));
console.log(`mutated ${file}`);
