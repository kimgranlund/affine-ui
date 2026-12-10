// What every section of scripts/check.mjs shares: the failure list, the --only names and the line printers.
import { readdir } from 'node:fs/promises';
import { at } from '../lib.mjs';

export const fails = [], notRun = []; // notRun: the engines a skip line stands for
// --only a,b | --only=a,b: component ids, layer tags, pattern-<id>, kit/test file names (kit/test/<name>.test.js) and `pages`. Anything else is exit 2, so a typo cannot pass for a run.
export const onlyArg = (() => { const i = process.argv.findIndex((a) => a === '--only' || a.startsWith('--only=')); return i < 0 ? null : (process.argv[i].startsWith('--only=') ? process.argv[i].slice(7) : process.argv[i + 1] ?? '').split(',').filter(Boolean); })();
export const section = (name) => console.log(`\n${name}`);
export const checkLine = (ok, what, detail = '') => `${ok ? 'pass' : 'FAIL'}  ${what}${ok || !detail ? '' : '\n        ' + detail}`;
export const check = (ok, what, detail = '') => { console.log(checkLine(ok, what, detail)); if (!ok) fails.push(what); };
export const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
export const diff = (a, b) => `only in the first: ${[...a].filter((x) => !b.includes(x)).join(', ') || 'none'}; only in the second: ${[...b].filter((x) => !a.includes(x)).join(', ') || 'none'}`;
/** The check's own source: scripts/check.mjs and every section module under scripts/check/ (L-293). A line that reads the check as text reads these. */
export const checkSources = async () => ['scripts/check.mjs', ...(await readdir(at('scripts/check'))).filter((f) => f.endsWith('.mjs')).sort().map((f) => `scripts/check/${f}`)];
