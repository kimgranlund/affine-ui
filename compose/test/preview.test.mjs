// The preview door (preview.mjs): a page of every screen in every state of a document file, redrawn when the file changes. It reads through
// lines and writes nothing; it serves the checkout's /tokens/ and /kit/ only, and only under them; a change made through another door reaches it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cli } from '../doors/cli.mjs';
import { createPreview } from '../doors/preview.mjs';
import { loadWorld } from '../doors/world.mjs';

const world = await loadWorld();
const dir = mkdtempSync(join(tmpdir(), 'compose-preview-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const counter = () => { let n = 0; return () => (n++ % 1000) / 1000 + 0.0001; };
const run = async (argv, extra = {}) => { let out = '', err = ''; const code = await cli(argv, { world, out: (s) => { out += s; }, err: (s) => { err += s; }, random: counter(), ...extra }); return { code, out, err }; };
const CHECKOUT = readFileSync(new URL('./checkout.script.txt', import.meta.url), 'utf8');
const root = new URL('../../', import.meta.url);
const file = join(dir, 'checkout.compose.json');
assert.equal((await run([file, '-'], { stdin: () => CHECKOUT })).code, 0);
const get = (p, url) => p.handle({ method: 'GET', url });

test('the page and its state: every screen in every state, the last change with who made it and why, and what the validator says', () => {
  const p = createPreview({ file, world, root });
  const page = get(p, '/');
  assert.equal(page.status, 200); assert.ok(String(page.body).includes("new EventSource('/events')"), 'the page listens for changes');
  const s = JSON.parse(String(get(p, '/state.json').body));
  assert.deepEqual(s.screens, [{ id: 'checkout', name: 'Checkout', states: ['base', 'declined'] }, { id: 'done', name: 'Done', states: ['base'] }]);
  assert.deepEqual(s.last, { line: 'flow add @to-done from @pay to @done -- paying ends the purchase', why: 'paying ends the purchase', by: 'person' });
  assert.equal(s.digest, JSON.parse(readFileSync(file, 'utf8')).digest);
  assert.match(s.check, /^0 errors/); assert.equal(s.proposals, 0);
});

test('a screen in a state is the export line\'s page, byte for byte; a screen that cannot be exported is its refusal, with status 422', async () => {
  const p = createPreview({ file, world, root });
  for (const [screen, state] of [['checkout', 'base'], ['checkout', 'declined'], ['done', 'base']]) {
    const viaCli = await run([file, `export @${screen}${state === 'base' ? '' : ` state=${state}`} base=/`]);
    const r = get(p, `/screen/${screen}?state=${state}`);
    assert.equal(r.status, 200); assert.equal(String(r.body), viaCli.out.replace(/\n$/, ''));
  }
  assert.ok(String(get(p, '/screen/checkout?state=declined').body).includes('Your card was declined.'), 'the state is applied');
  const none = get(p, '/screen/nowhere');
  assert.equal(none.status, 422); assert.ok(String(none.body).includes('refused (unknown-id)'));
});

test('it serves the checkout\'s /tokens/ and /kit/ files and nothing else: not another folder, not a path that climbs out, not without a root', () => {
  const p = createPreview({ file, world, root });
  const sheet = get(p, '/kit/components/button/button.css');
  assert.equal(sheet.status, 200); assert.equal(sheet.type, 'text/css'); assert.deepEqual(sheet.body, readFileSync(new URL('kit/components/button/button.css', root)));
  assert.equal(get(p, '/tokens/tokens.geometry.css').status, 200);
  for (const bad of ['/kit/..%2Fpackage.json', '/tokens/..%2F..%2Fetc/passwd', '/scripts/validate.mjs', '/package.json', '/kit/components/button']) assert.equal(get(p, bad).status, 404, bad);
  assert.equal(get(createPreview({ file, world }), '/kit/components/button/button.css').status, 404, 'an installed package\'s world gives no root');
});

test('it writes nothing: the file is the same bytes after every route, and a request that is not GET is refused', () => {
  const p = createPreview({ file, world, root }), before = readFileSync(file, 'utf8');
  for (const url of ['/', '/state.json', '/screen/checkout', '/screen/checkout?state=declined', '/screen/nowhere', '/kit/core/base.js']) get(p, url);
  assert.equal(p.handle({ method: 'POST', url: '/state.json' }).status, 405);
  assert.equal(readFileSync(file, 'utf8'), before);
});

test('a document with no file yet is an empty one, and a broken file is a refusal on the page, never a crash', () => {
  const missing = createPreview({ file: join(dir, 'new.compose.json'), world, root });
  assert.deepEqual(JSON.parse(String(get(missing, '/state.json').body)).screens, []);
  const broken = join(dir, 'broken.compose.json'); writeFileSync(broken, '{ not json');
  const r = get(createPreview({ file: broken, world, root }), '/state.json');
  assert.equal(r.status, 500); assert.ok(String(r.body).includes('refused (file)'));
});

test('served: /events sends the digest at once, then each new digest when another door changes the file; the CLI starts it and refuses a broken file', async () => {
  const own = join(dir, 'live.compose.json'); writeFileSync(own, readFileSync(file));
  let code = -1;
  /** @type {{ url: string, close: () => Promise<void> } | undefined} */ let server;
  const started = await run([own, 'preview', '--port=0'], { served: (s) => { server = s; } });
  code = started.code;
  assert.equal(code, 0); assert.ok(server); assert.match(started.out, /^preview of .*: http:\/\/127\.0\.0\.1:\d+\//);
  try {
    const res = await fetch(new URL('events', server.url)), reader = res.body.getReader(), decoder = new TextDecoder();
    const next = () => Promise.race([(async () => { let text = ''; while (!text.includes('\n\n')) text += decoder.decode((await reader.read()).value); return text.trim().replace(/^data: /, ''); })(), new Promise((_, no) => setTimeout(() => no(new Error('no digest came in 5 seconds')), 5000).unref())]);
    assert.equal(await next(), JSON.parse(readFileSync(own, 'utf8')).digest);
    assert.equal((await run([own, 'add ui-button @back "Back" in @form variant=quiet -- a way back'])).code, 0);
    assert.equal(await next(), JSON.parse(readFileSync(own, 'utf8')).digest);
    const s = await (await fetch(new URL('state.json', server.url))).json();
    assert.equal(s.last.why, 'a way back');
    assert.ok((await (await fetch(new URL('screen/checkout', server.url))).text()).includes('Back'));
    await reader.cancel();
  } finally { await server.close(); }
  const broken = join(dir, 'broken2.compose.json'); writeFileSync(broken, '{"format":"nope"}');
  const r = await run([broken, 'preview']);
  assert.equal(r.code, 2); assert.ok(r.err.includes('refused (file)'));
});
