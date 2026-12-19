// The compose pages' route that rewrites a served file (scripts/check/compose-pages.mjs `rewrite`), with a stand-in route: run by check's compose section,
// `node --test scripts/test/compose-route.test.mjs` by hand. A dropped socket once ended the whole check (PR 34's notes: `route.fetch: read ECONNRESET`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rewrite } from '../check/compose-pages.mjs';

/** A stand-in for Playwright's Route whose fetch fails `drops` times with ECONNRESET, then answers `text`. */
const route = (drops, text = 'export function validate(') => {
  const seen = { fetches: 0, fulfilled: /** @type {any} */ (null), aborted: false };
  return {
    seen,
    fetch: async () => { seen.fetches++; if (seen.fetches <= drops) throw new Error('route.fetch: read ECONNRESET\n=========================== logs ==========================='); return { text: async () => text }; },
    fulfill: async (o) => { seen.fulfilled = o; },
    abort: async () => { seen.aborted = true; },
    request: () => ({ url: () => 'http://127.0.0.1:4000/dist/packages/catalog/bin/validate.mjs' }),
  };
};
const upper = (t) => t.toUpperCase();

test('a connection dropped once is fetched again, and the page gets the rewritten file', async () => {
  const r = route(1), errs = [];
  await rewrite(r, upper, errs);
  assert.deepEqual(errs, []);
  assert.equal(r.seen.fetches, 2);
  assert.equal(r.seen.fulfilled?.body, 'EXPORT FUNCTION VALIDATE(');
});

test('a connection that stays dropped is a fault of the page, never a throw, and the request is aborted', async () => {
  const r = route(Infinity), errs = [];
  await assert.doesNotReject(rewrite(r, upper, errs));
  assert.equal(r.seen.fetches, 3);
  assert.equal(r.seen.aborted, true);
  assert.equal(r.seen.fulfilled, null);
  assert.deepEqual(errs, ['/dist/packages/catalog/bin/validate.mjs not served after 3 tries: route.fetch: read ECONNRESET']);
});

test('a file served at once is fetched once', async () => {
  const r = route(0), errs = [];
  await rewrite(r, upper, errs);
  assert.deepEqual([errs, r.seen.fetches, r.seen.aborted], [[], 1, false]);
});
