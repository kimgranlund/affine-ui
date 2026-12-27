// How the kit suite is split over its pages (scripts/check/browser.mjs, SUITE_SHARDS), and what tells that the split has gone stale. The split costs time, never a result, so a stale one is a `time` line, not a FAIL.

/** Seconds a slow test file takes, the mean of the three engines on a full check (2026-12-26); the rest average REST. The suite page measures each file (`window.suiteSeconds`), so nobody times one by hand: when a split is uneven the check prints the figures to put here. */
export const FILE_SECONDS = { 'select-popup': 60, 'block-composer': 30, 'block-jig': 37, 'date-picker': 20, 'popup-room': 17, carousel: 16, button: 20, list: 15, menu: 10, 'block-index': 8, fit: 8, select: 7, 'hover-card': 7, tooltip: 6, 'caret-placeholder': 6, 'validation-messages': 6, beforechange: 5, flush: 4, 'block-command': 4, 'text-field': 3, 'block-trigger': 3, typeahead: 3, listbox: 3, combobox: 3, 'prose-render': 3, popover: 3, 'pattern-toast': 3, 'hover-press': 3 };
const REST = 0.4;
/** The longest page may take this many times the mean before the split is called uneven. */
const UNEVEN = 1.35;

/** `files` in `n` contiguous runs of near equal cost: concatenating the runs' results gives the one page's order. Each cut falls after the file whose running cost is nearest its share of the total. @param {string[]} files @param {number} n @param {Record<string, number>} [seconds] */
export const shardsOf = (files, n, seconds = FILE_SECONDS) => {
  const sums = []; files.reduce((run, f) => { sums.push(run + (seconds[f] ?? REST)); return sums.at(-1); }, 0);
  const cuts = [];
  for (let k = 1; k < Math.min(n, files.length); k++) {
    const lo = (cuts.at(-1) ?? -1) + 1, hi = files.length - 1 - (Math.min(n, files.length) - k); // the last file of run k: one past the last cut at least, and room for the runs after it
    let best = lo; for (let j = lo; j <= hi; j++) if (Math.abs(sums[j] - sums.at(-1) * k / n) < Math.abs(sums[best] - sums.at(-1) * k / n)) best = j;
    cuts.push(best);
  }
  return [...cuts, files.length - 1].map((end, i) => files.slice(i ? cuts[i - 1] + 1 : 0, end + 1));
};
const longest = (/** @type {number[]} */ list) => Math.max(...list) / (list.reduce((a, b) => a + b, 0) / list.length);
/**
 * What to say of a split that ran: null while the pages took near the same time, or while no split of these files could do better (one file longer than a page's share); else the line, with the measured seconds of every file of 3 or more.
 * @param {string[][]} pages the files each page ran @param {Record<string, number>} took seconds per file, as measured @returns {string | null}
 */
export const unevenSplit = (pages, took) => {
  const cost = (/** @type {string[]} */ files) => files.reduce((sum, f) => sum + (took[f] ?? 0), 0), now = pages.map(cost);
  if (pages.length < 2 || longest(now) <= UNEVEN) return null;
  const better = shardsOf(pages.flat(), pages.length, took).map(cost);
  if (Math.max(...better) > Math.max(...now) * 0.9) return null;
  const slow = Object.entries(took).filter(([, s]) => s >= 3).sort((a, b) => b[1] - a[1]).map(([f, s]) => `${f} ${Math.round(s)}`).join(', ');
  return `the suite's pages took ${now.map((s) => Math.round(s)).join(', ')}s, and ${better.map((s) => Math.round(s)).join(', ')}s with the seconds measured here: put them in FILE_SECONDS (scripts/check/suite-costs.mjs): ${slow}`;
};
