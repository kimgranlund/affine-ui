// What every section of scripts/check.mjs shares: the failure list, the --only names and the line printers.
import { readdir } from 'node:fs/promises';
import { at } from '../fs.mjs';

export const fails = [], notRun = []; // notRun: the engines a skip line stands for
// --only a,b | --only=a,b: component ids, layer tags, pattern-<id>, kit/test file names (kit/test/<name>.test.js) and `pages`. Anything else is exit 2, so a typo cannot pass for a run.
export const onlyArg = (() => { const i = process.argv.findIndex((a) => a === '--only' || a.startsWith('--only=')); return i < 0 ? null : (process.argv[i].startsWith('--only=') ? process.argv[i].slice(7) : process.argv[i + 1] ?? '').split(',').filter(Boolean); })();
export const section = (name) => console.log(`\n${name}`);
export const checkLine = (ok, what, detail = '') => `${ok ? 'pass' : 'FAIL'}  ${what}${ok || !detail ? '' : '\n        ' + detail}`;
export const check = (ok, what, detail = '') => { console.log(checkLine(ok, what, detail)); if (!ok) fails.push(what); };
/** The one printer of the lines that are no pass or FAIL (S7): `stale` (a page behind its source), `note` (something not tested here) and `time` (how long a part took). `out` is a console, or an engine's sink in browser.mjs, so its lines stay with its engine's. gate.mjs reads them. */
export const say = (kind, text, out = console) => out.log(`${kind}  ${text}`);
const launched = new Map();
/** One browser per engine for the whole run (S6): the examples section drives the framework pages in it, the browser section the suite after. A launch that failed fails the same way for both. Whoever finishes with an engine's browser for good closes it (`closeShared` does the rest). */
export const launchShared = (name, engines) => { if (!launched.has(name)) launched.set(name, engines[name].launch()); return launched.get(name); };
export const closeShared = async () => {
  const all = [...launched.values()]; launched.clear();
  await Promise.all(all.map(async (b) => {
    const x = await b.catch(() => null);
    if (!x?.isConnected()) return;
    let timer; // a browser that does not close is left behind: the check ends with process.exit
    await Promise.race([x.close().catch(() => {}), new Promise((r) => { timer = setTimeout(r, 10000); })]);
    clearTimeout(timer);
  }));
};
export const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
export const diff = (a, b) => `only in the first: ${[...a].filter((x) => !b.includes(x)).join(', ') || 'none'}; only in the second: ${[...b].filter((x) => !a.includes(x)).join(', ') || 'none'}`;
/** The check's own source: scripts/check.mjs and every section module under scripts/check/ (L-293). A line that reads the check as text reads these. */
export const checkSources = async () => ['scripts/check.mjs', ...(await readdir(at('scripts/check'))).filter((f) => f.endsWith('.mjs')).sort().map((f) => `scripts/check/${f}`)];
/** The generators' own source: every module under scripts/build/ (the build, once scripts/lib.mjs was split). A line that reads the generators as text reads these. */
export const buildSources = async () => (await readdir(at('scripts/build'))).filter((f) => f.endsWith('.mjs')).sort().map((f) => `scripts/build/${f}`);
