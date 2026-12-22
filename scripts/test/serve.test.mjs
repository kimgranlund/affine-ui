// The dev server's kit and the check's report of it (scripts/serve.mjs, build/bundles.mjs, check/browser.mjs), with no browser: run by check's browser section before the engines (and by check:static), `node --test scripts/test/serve.test.mjs` by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from '../serve.mjs';
import { bundleRuns, jigBundle, keptUntilChanged, testKit } from '../build/bundles.mjs';
import { shardResults, testKitAnswer } from '../check/browser.mjs';

const at = (server) => `http://127.0.0.1:${server.address().port}`;
const kitOf = async (server) => (await fetch(`${at(server)}/kit/test/kit.iife.js`)).text();

test('the next request for the test kit after an edit to a source serves the new one; with no edit it is not rebuilt', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'affine-kit-')), source = join(dir, 'a.js');
  let runs = 0;
  const bundle = keptUntilChanged(async () => { runs++; return { value: await readFile(source, 'utf8'), inputs: [source] }; });
  await writeFile(source, 'one');
  await utimes(source, new Date(2020, 0, 1), new Date(2020, 0, 1));
  const server = await serve(0, { bundle });
  try {
    assert.equal(await kitOf(server), 'one');
    assert.equal(await kitOf(server), 'one');
    assert.equal(runs, 1, 'an unchanged source was bundled again');
    await writeFile(source, 'two');
    await utimes(source, new Date(2021, 0, 1), new Date(2021, 0, 1));
    assert.equal(await kitOf(server), 'two');
    assert.equal(runs, 2);
  } finally { server.close(); await rm(dir, { recursive: true, force: true }); }
});

test('a bundle that fails is not kept, and requests at once share one build', async () => {
  let runs = 0;
  const bundle = keptUntilChanged(async () => { if (!runs++) throw new Error('first'); return { value: 'ok', inputs: [] }; });
  await assert.rejects(bundle(), /first/);
  assert.deepEqual(await Promise.all([bundle(), bundle()]), ['ok', 'ok']);
  assert.equal(runs, 2);
});

test('the real test kit is built once while no source changes', async () => {
  const before = bundleRuns.testKit;
  assert.equal(await testKit(), await testKit());
  assert.equal(bundleRuns.testKit - before, 1, 'test kit builds');
});

test('the jig bundle is built once while no source changes', async () => {
  const before = bundleRuns.jig;
  assert.deepEqual(await jigBundle(), await jigBundle());
  assert.equal(bundleRuns.jig - before, 1, 'jig bundle builds');
  jigBundle.forget();
  await jigBundle();
  assert.equal(bundleRuns.jig - before, 2, 'a forgotten jig bundle is built again');
});

test('a test kit that does not build fails the check with the build\'s text', async () => {
  const server = await serve(0, { bundle: () => Promise.reject(new Error('Could not resolve "./gone.js"')) });
  try {
    const got = await testKitAnswer(at(server));
    assert.equal(got.ok, false);
    assert.match(got.detail, /500.*Could not resolve "\.\/gone\.js"/s);
  } finally { server.close(); }
});

test('a throw on a suite page reaches the caller with its text, after every page has settled', async () => {
  let late = false;
  const slow = new Promise((done) => setTimeout(() => { late = true; done(['b']); }, 30));
  await assert.rejects(shardResults([Promise.reject(new Error('page.goto: net::ERR')), slow]), /page\.goto: net::ERR/);
  assert.equal(late, true, 'it threw while a page was still being made');
  assert.deepEqual(await shardResults([Promise.resolve(['a']), Promise.resolve(['b'])]), ['a', 'b']);
});
