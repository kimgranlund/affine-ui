// When the kit suite part of a browser has hung, as a function of what was seen (L-397, D196): the check reads the clock and the page, this decides. It imports nothing but os, so fixtures drive it with no browser.
// The rule, in one place, for the check's message: a test must start within the longer of STALL_MS and GAP_FACTOR times the longest gap between two test starts seen in this run, both scaled by SCALE
// (BASE_CORES over the cores the process may use, at least 1); the checks after the suite have TAIL_MS, scaled; there is no bound on the whole part, because a suite that keeps starting tests ends, and one that
// starts over is caught by its page loading again. A slow machine passes (its gaps, its scale); a hang does not (no test starts).
import { availableParallelism } from 'node:os';

export const STALL_MS = 20000, TAIL_MS = 60000, GAP_FACTOR = 5, BASE_CORES = 8;

/** The factor a bound grows by on a machine with `cores` it may use: 1 from BASE_CORES up, and BASE_CORES / cores under it (8 / 4 = 2 on the four-core cloud machine). */
export const machineScale = (cores = availableParallelism()) => Math.max(1, BASE_CORES / Math.max(1, cores));

/** The longest quiet a running suite page may have before it is called hung, in ms: the stall bound, or GAP_FACTOR times the longest gap seen, whichever is longer. */
export const stallLimit = (scale, maxGapMs = 0) => Math.max(STALL_MS * scale, GAP_FACTOR * maxGapMs);

/** The sentence the timeout's message gives for the rule, with the numbers in force. */
export const ruleText = (scale, maxGapMs = 0) => `a slow suite does not trip this: a test must start within ${stallLimit(scale, maxGapMs) / 1000}s (the longer of ${STALL_MS / 1000}s and ${GAP_FACTOR} times the longest gap between two test starts seen so far, times ${scale} for this machine's cores), the checks after the suite have ${(TAIL_MS * scale) / 1000}s, and the whole part has no clock: a page that loads again has started over`;

/**
 * Why the suite part is over, or '' while it is sound.
 * `now` the clock (ms); `beats` the last test start of each shard page that has not finished; `suiteEnd` the clock when the suite pages finished, or null; `loads` the loads of every suite page and `pages` how many there are;
 * `maxGapMs` the longest gap between two test starts seen on any page (the first start of a page is not a gap: it follows the load and the imports); `scale` from machineScale().
 */
export const suiteStop = ({ now, beats, suiteEnd, loads = 0, pages = 1, maxGapMs = 0, scale = 1 }) => {
  if (suiteEnd === null && loads > pages) return `a suite page loaded ${loads} times for ${pages}: a test navigated it (a form that was submitted, for instance), and the suite started over`;
  if (suiteEnd === null) {
    const quiet = now - Math.min(...beats), limit = stallLimit(scale, maxGapMs);
    return quiet > limit ? `no test started for ${limit / 1000}s` : '';
  }
  return now - suiteEnd > TAIL_MS * scale ? `the checks after the suite took more than ${(TAIL_MS * scale) / 1000}s` : '';
};

/** Fixtures for the rule: [what, input, want], want the reason's start or ''. The check runs them (scripts/check/kit.mjs). */
export const suiteFixtures = () => {
  const run = { now: 1000000, beats: [999000], suiteEnd: null, loads: 1, pages: 1, maxGapMs: 4000, scale: 1 };
  return [
    ['a suite that has run 16 minutes and started a test a second ago', { ...run, now: 1000000 }, ''],
    ['no test for 21 s on a machine of scale 1', { ...run, beats: [979000] }, 'no test started for 20s'],
    ['no test for 21 s on a machine of scale 2 is still sound', { ...run, beats: [979000], scale: 2 }, ''],
    ['no test for 41 s on a machine of scale 2', { ...run, beats: [959000], scale: 2 }, 'no test started for 40s'],
    ['the oldest of several shards decides', { ...run, beats: [999500, 979000, 999900] }, 'no test started for 20s'],
    ['a slow run: a 10 s gap seen lets 45 s pass', { ...run, beats: [955000], maxGapMs: 10000 }, ''],
    ['a slow run: a 10 s gap seen and 51 s of quiet', { ...run, beats: [949000], maxGapMs: 10000 }, 'no test started for 50s'],
    ['a page that loaded twice', { ...run, loads: 2 }, 'loaded 2 times for 1'],
    ['two pages that loaded once each', { ...run, loads: 2, pages: 2 }, ''],
    ['the checks after the suite, 59 s in', { ...run, suiteEnd: 941000 }, ''],
    ['the checks after the suite, 61 s in', { ...run, suiteEnd: 939000 }, 'the checks after the suite took more than 60s'],
    ['the checks after the suite, 61 s in on a machine of scale 2', { ...run, suiteEnd: 939000, scale: 2 }, ''],
    ['a load after the suite ended is not a restart', { ...run, suiteEnd: 999000, loads: 3 }, ''],
  ];
};
