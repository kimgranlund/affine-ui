// The model route (scripts/model-route.mjs, D215), with a fake upstream: run by check's prototypes section, `node --test scripts/test/model-route.test.mjs` by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { handleModel, requestFor, localHost, MODELS, UPSTREAM } from '../model-route.mjs';

const KEY = 'sk-test-not-a-real-key';
/** A fake fetch that records what it was sent and answers `reply`. */
const fake = (reply = { id: 'msg_1', content: [{ type: 'text', text: 'hi' }] }, status = 200) => {
  const seen = [];
  const f = async (url, init) => { seen.push({ url, init, body: JSON.parse(init.body) }); return { status, text: async () => JSON.stringify(reply) }; };
  return { f, seen };
};
const post = (body, headers = { host: '127.0.0.1:8080', origin: 'http://127.0.0.1:8080' }) => ({ method: 'POST', headers, body: JSON.stringify(body) });
const ask = { model: 'sonnet', thinking: 'medium', messages: [{ role: 'user', content: 'hello' }] };

test('the key goes upstream from the environment and never back to the page', async () => {
  const { f, seen } = fake();
  const r = await handleModel(post(ask), { env: { AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(r.status, 200);
  assert.equal(seen[0].url, UPSTREAM);
  assert.equal(seen[0].init.headers['x-api-key'], KEY);
  assert.ok(!JSON.stringify(r.json).includes(KEY));
});

test('with no key the route answers 503 and calls nothing', async () => {
  const { f, seen } = fake();
  const r = await handleModel(post(ask), { env: {}, fetch: f });
  assert.equal(r.status, 503);
  assert.match(r.json.error.message, /neither AFFINE_ANTHROPIC_API_KEY nor ANTHROPIC_API_KEY is set/);
  assert.equal(seen.length, 0);
});

test('a model off the list, Fable among them, is refused before anything is sent', async () => {
  for (const model of ['fable', 'claude-fable-5-2', 'claude-opus-5-5', undefined]) {
    const { f, seen } = fake();
    const r = await handleModel(post({ ...ask, model }), { env: { AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: f });
    assert.equal(r.status, 400, String(model));
    assert.equal(seen.length, 0);
  }
  assert.ok(!Object.values(MODELS).some((id) => id.includes('fable')));
});

test('another origin is refused; a request with no origin (a same-origin GET-less tool) passes', async () => {
  const { f, seen } = fake();
  const r = await handleModel(post(ask, { host: '127.0.0.1:8080', origin: 'https://evil.example' }), { env: { AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(r.status, 403);
  assert.equal(seen.length, 0);
  const ok = await handleModel(post(ask, { host: '127.0.0.1:8080' }), { env: { AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(ok.status, 200);
});

test('a GET says whether a key is set and nothing of it', async () => {
  const { f, seen } = fake();
  const on = await handleModel({ method: 'GET', headers: { host: '127.0.0.1:8080' }, body: '' }, { env: { AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: f });
  const off = await handleModel({ method: 'GET', headers: { host: '127.0.0.1:8080' }, body: '' }, { env: {}, fetch: f });
  assert.deepEqual([on.status, on.json.ready, off.json.ready], [200, true, false]);
  assert.ok(!JSON.stringify(on.json).includes(KEY));
  assert.equal(seen.length, 0);
});

test('a PUT, a body that is not JSON and a thinking level off the list are refused', async () => {
  const env = { AFFINE_ANTHROPIC_API_KEY: KEY }, { f } = fake();
  assert.equal((await handleModel({ method: 'PUT', headers: { host: '127.0.0.1:8080' }, body: '' }, { env, fetch: f })).status, 405);
  assert.equal((await handleModel({ method: 'POST', headers: { host: '127.0.0.1:8080' }, body: '{' }, { env, fetch: f })).status, 400);
  assert.equal((await handleModel(post({ ...ask, thinking: 'max' }), { env, fetch: f })).status, 400);
});

test('thinking None turns thinking off where the model allows it, and is the lowest effort on Opus', () => {
  const h = requestFor({ ...ask, model: 'haiku', thinking: 'none' });
  assert.deepEqual([h.body.model, h.body.thinking, h.body.output_config], ['claude-haiku-5-5', { type: 'disabled' }, { effort: 'low' }]);
  assert.equal(h.beta, null);
  const s = requestFor({ ...ask, model: 'sonnet', thinking: 'none' });
  assert.deepEqual([s.body.thinking, s.body.output_config, s.body.fallbacks], [{ type: 'between_tools' }, { effort: 'low' }, undefined]);
  const o = requestFor({ ...ask, model: 'opus', thinking: 'none' });
  assert.deepEqual([o.body.thinking, o.body.output_config, o.body.fallbacks], [undefined, { effort: 'low' }, 'default']);
});

test('Low, Medium and High are adaptive thinking at that effort, with the server-side fallback on Opus and Sonnet', () => {
  for (const level of ['low', 'medium', 'high']) for (const model of ['opus', 'sonnet', 'haiku']) {
    const { body, beta } = requestFor({ ...ask, model, thinking: level });
    assert.deepEqual([body.thinking, body.output_config], [{ type: 'adaptive' }, { effort: level }]);
    assert.equal(beta, model === 'haiku' ? null : 'server-side-fallback-2026-07-01');
  }
});

test('tools are passed with tool_choice auto, never a forced choice', () => {
  const { body } = requestFor({ ...ask, tools: [{ name: 'read', description: 'x', input_schema: { type: 'object' } }] });
  assert.deepEqual(body.tool_choice, { type: 'auto' });
});

test('ANTHROPIC_API_KEY is read when AFFINE_ANTHROPIC_API_KEY is not set, and AFFINE_ANTHROPIC_API_KEY wins when both are (D242)', async () => {
  const { f, seen } = fake();
  const plain = await handleModel(post(ask), { env: { ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(plain.status, 200);
  assert.equal(seen[0].init.headers['x-api-key'], KEY);
  const ready = await handleModel({ method: 'GET', headers: { host: '127.0.0.1:8080' }, body: '' }, { env: { ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(ready.json.ready, true);
  await handleModel(post(ask), { env: { ANTHROPIC_API_KEY: 'other', AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(seen[1].init.headers['x-api-key'], KEY);
});

test('a request whose Host is not this machine is refused before anything is called (DNS rebinding sets Origin and Host alike)', async () => {
  const { f, seen } = fake();
  const evil = await handleModel(post(ask, { host: 'evil.example:8080', origin: 'http://evil.example:8080' }), { env: { ANTHROPIC_API_KEY: KEY }, fetch: f });
  assert.equal(evil.status, 403);
  assert.equal(seen.length, 0);
  for (const host of ['127.0.0.1:8080', 'localhost:8080', '[::1]:8080', '127.0.0.1']) {
    const ok = await handleModel(post(ask, { host, origin: `http://${host}` }), { env: { ANTHROPIC_API_KEY: KEY }, fetch: f });
    assert.equal(ok.status, 200, host);
  }
  for (const host of ['127.0.0.1.evil.example', 'localhost.evil.example:80', '', undefined]) assert.equal(localHost(host), false, String(host));
});

test('the server answers no dotfile and no request for another host (the key file sits in the root it serves)', async () => {
  const { serve } = await import('../serve.mjs');
  const server = await serve(0, { fresh: async () => '<!doctype html>' });
  const port = server.address().port;
  const get = (path, host = `127.0.0.1:${port}`) => new Promise((resolve, reject) => {
    const r = request({ host: '127.0.0.1', port, path, headers: { host } }, (res) => { res.resume(); resolve(res.statusCode); });
    r.on('error', reject); r.end();
  });
  try {
    assert.equal(await get('/package.json'), 200);
    for (const path of ['/.gitignore', '/.git/HEAD', '/.claude/settings.json', '/%2Egitignore', '/demo/../.gitignore', '/kit/.%2e/.gitignore']) assert.equal(await get(path), 404, path);
    assert.equal(await get('/package.json', 'evil.example'), 403);
    assert.equal(await get('/api/model', `evil.example:${port}`), 403);
  } finally { server.close(); }
});
