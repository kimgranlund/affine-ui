// How often the check derived the index, the catalog and the site's assets (code rubric S6): the counters the derivations bump and the floor the check holds them to.

/** What a run derived, by name: the check holds each expensive derivation to its floor (code rubric S6; `check/entry-files.mjs`). */
export const work = { index: 0, catalog: 0, siteAssets: 0 };
/** The most a whole check run derives each: the build section's own, and the determinism line's second, apart on purpose. */
export const WORK_FLOOR = { index: 2, catalog: 2, siteAssets: 2 };
/** The derivations of `done` that went over their floor, as `name n (floor f)`. */
export const workOver = (done, floor = WORK_FLOOR) => Object.entries(floor).filter(([k, n]) => done[k] > n).map(([k, n]) => `${k} ${done[k]} (floor ${n})`);
