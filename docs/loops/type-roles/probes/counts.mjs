// Counts of each rename's touch points, by folder, in a tree. The query lives in scripts/rename-counts.mjs, which `check` also runs.
// node counts.mjs <repo>  -> JSON { label: { pattern, total, files, byFolder } }
import { countRenames } from '../../../../scripts/rename-counts.mjs';
console.log(JSON.stringify(await countRenames(process.argv[2]), null, 1));
