// The gate waits for the machine (D244): before browsers run, `loop.mjs gate` and `touched.mjs` wait until the 5-minute load average is under LOAD_FACTOR times the cores, polling every POLL_MS,
// for at most WAIT_CAP_MS, then run anyway and say so. Other sessions share the machine, and a browser line timed under a load of 40 on 18 cores fails where it passes at rest.
// AFFINE_NO_LOAD_WAIT=1 turns it off. `loadDecision` is the pure rule (scripts/test/load-wait.test.mjs); `waitForMachine` reads the clock and the load.
import { availableParallelism, loadavg } from 'node:os';

export const LOAD_FACTOR = 1.3, WAIT_CAP_MS = 30 * 60 * 1000, POLL_MS = 15000;

/** What to do now: 'off' (the env var), 'run' (the load is under the bound), 'cap' (waited WAIT_CAP_MS: run anyway) or 'wait'. `load` the 5-minute load average, `cores` the cores, `waitedMs` how long it has waited. */
export const loadDecision = ({ load, cores, waitedMs = 0, off = false, factor = LOAD_FACTOR, capMs = WAIT_CAP_MS }) =>
  off ? 'off' : load < factor * Math.max(1, cores) ? 'run' : waitedMs >= capMs ? 'cap' : 'wait';

const minutes = (ms) => `${Math.floor(ms / 60000)} min ${Math.round((ms % 60000) / 1000)} s`;

/**
 * Waits as `loadDecision` says, printing one line when it starts to wait and one when it stops (nothing when the machine is idle enough). Resolves to `{ decision, waitedMs }`.
 * Every argument is for the tests: the env, the load, the cores, the clock and the sleep.
 */
export async function waitForMachine({ log = console.log, env = process.env, load = () => loadavg()[1], cores = availableParallelism(), now = Date.now, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), pollMs = POLL_MS } = {}) {
  const t0 = now(), off = env.AFFINE_NO_LOAD_WAIT === '1', bound = (LOAD_FACTOR * Math.max(1, cores)).toFixed(1);
  let decision = loadDecision({ load: load(), cores, off });
  if (decision !== 'wait') return { decision, waitedMs: 0 };
  log(`load: the 5-minute load average is ${load().toFixed(1)} on ${cores} cores, over ${bound}: waiting for the machine before the browsers run (at most ${WAIT_CAP_MS / 60000} min; AFFINE_NO_LOAD_WAIT=1 runs at once)`);
  while (decision === 'wait') { await sleep(pollMs); decision = loadDecision({ load: load(), cores, waitedMs: now() - t0, off }); }
  const waitedMs = now() - t0;
  log(decision === 'cap' ? `load: waited ${minutes(waitedMs)}, the cap, and the load is still ${load().toFixed(1)} (over ${bound}): running anyway` : `load: waited ${minutes(waitedMs)}; the load is ${load().toFixed(1)}, under ${bound}: running`);
  return { decision, waitedMs };
}
