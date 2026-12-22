// The gate's wait for the machine (scripts/load-wait.mjs, D244): under the bound it runs at once, over it waits, past the cap it runs anyway, and the env var turns it off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecision, waitForMachine, LOAD_FACTOR, WAIT_CAP_MS } from '../load-wait.mjs';

test('the bound is LOAD_FACTOR times the cores: under it runs, over it waits', () => {
  assert.equal(LOAD_FACTOR, 1.3);
  assert.equal(loadDecision({ load: 23.3, cores: 18 }), 'run');
  assert.equal(loadDecision({ load: 23.5, cores: 18 }), 'wait');
  assert.equal(loadDecision({ load: 41, cores: 18, waitedMs: 60000 }), 'wait');
  assert.equal(loadDecision({ load: 1.2, cores: 0 }), 'run'); // no cores read is one core
});
test('past the cap it runs anyway; the env var turns the wait off whatever the load', () => {
  assert.equal(loadDecision({ load: 41, cores: 18, waitedMs: WAIT_CAP_MS - 1 }), 'wait');
  assert.equal(loadDecision({ load: 41, cores: 18, waitedMs: WAIT_CAP_MS }), 'cap');
  assert.equal(loadDecision({ load: 41, cores: 18, off: true }), 'off');
});

/** A clock that the sleep moves, and a load that falls as given. */
const rig = (loads, env = {}) => {
  let t = 0, i = 0;
  const lines = [];
  return { lines, args: { log: (l) => lines.push(l), env, cores: 18, now: () => t, sleep: async (ms) => { t += ms; i = Math.min(i + 1, loads.length - 1); }, load: () => loads[i], pollMs: 15000 } };
};
test('an idle machine runs at once and prints nothing', async () => {
  const r = rig([5]);
  assert.deepEqual(await waitForMachine(r.args), { decision: 'run', waitedMs: 0 });
  assert.deepEqual(r.lines, []);
});
test('a loaded machine waits until the load falls, with one line as it starts and one saying how long', async () => {
  const r = rig([41, 35, 30, 20]);
  assert.deepEqual(await waitForMachine(r.args), { decision: 'run', waitedMs: 45000 });
  assert.equal(r.lines.length, 2);
  assert.match(r.lines[0], /^load: the 5-minute load average is 41\.0 on 18 cores, over 23\.4: waiting/);
  assert.match(r.lines[1], /^load: waited 0 min 45 s; the load is 20\.0, under 23\.4: running$/);
});
test('a machine that stays loaded runs at the cap and says so', async () => {
  const r = rig([41]);
  assert.deepEqual(await waitForMachine(r.args), { decision: 'cap', waitedMs: WAIT_CAP_MS });
  assert.match(r.lines[1], /^load: waited 30 min 0 s, the cap, and the load is still 41\.0 \(over 23\.4\): running anyway$/);
});
test('AFFINE_NO_LOAD_WAIT=1 runs at once on a loaded machine', async () => {
  const r = rig([41], { AFFINE_NO_LOAD_WAIT: '1' });
  assert.deepEqual(await waitForMachine(r.args), { decision: 'off', waitedMs: 0 });
  assert.deepEqual(r.lines, []);
});
