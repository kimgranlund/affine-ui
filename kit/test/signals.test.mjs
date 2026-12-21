// The kernel runs anywhere: node --test test/signals.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signal, computed, effect, scope, untracked, settled, isSignal } from '../core/signals.js';

test('a computed is lazy, cached and never stale in a diamond', async () => {
  const a = signal(1);
  let runs = 0;
  const b = computed(() => a.value * 2), c = computed(() => a.value + 1);
  const d = computed(() => { runs++; return b.value + c.value; });
  assert.equal(runs, 0);
  assert.equal(d.value, 4);
  assert.equal(d.value, 4);
  assert.equal(runs, 1);
  const seen = [];
  effect(() => { seen.push(d.value); });
  a.value = 2; a.value = 3;
  await settled();
  assert.deepEqual(seen, [4, 10]);
});

test('an effect runs once per flush, skips equal writes and cleans up', async () => {
  const a = signal(0);
  const log = [];
  const stop = effect(() => { const v = a.value; log.push('run ' + v); return () => log.push('clean ' + v); });
  a.value = 0;
  await settled();
  a.value = 1; a.value = 2;
  await settled();
  stop();
  a.value = 3;
  await settled();
  assert.deepEqual(log, ['run 0', 'clean 0', 'run 2', 'clean 2']);
});

test('a scope disposes what it owns, and untracked reads do not subscribe', async () => {
  const a = signal(0), b = signal(0);
  let runs = 0;
  const s = scope('test');
  s.run(() => effect(() => { a.value; untracked(() => b.value); runs++; }));
  b.value = 1;
  await settled();
  assert.equal(runs, 1);
  s.dispose();
  a.value = 1;
  await settled();
  assert.equal(runs, 1);
  assert.equal(isSignal(a), true);
  assert.equal(isSignal({ value: 1 }), false);
});

test('a scope disposes every node even when a cleanup throws, and reports each error once', async () => {
  const a = signal(0);
  const heard = [];
  const saved = globalThis.reportError;
  globalThis.reportError = (e) => heard.push(e);
  try {
    let two = 0, three = 0;
    const s = scope('throws');
    s.run(() => {
      effect(() => { a.value; return () => { throw new Error('cleanup'); }; });
      effect(() => { a.value; two++; });
      effect(() => { a.value; three++; });
    });
    assert.doesNotThrow(() => s.dispose());
    a.value = 1;
    await settled();
    assert.deepEqual([two, three], [1, 1], 'effects 2 and 3 stopped');
    assert.equal(heard.length, 1);
    assert.equal(heard[0].message, 'cleanup');
  } finally { globalThis.reportError = saved; }
});
