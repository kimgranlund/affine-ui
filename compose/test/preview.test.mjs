// The preview door (preview.mjs): a page of every screen in every state of a document file, redrawn when the file changes. It reads through
// lines and writes nothing; it serves the checkout's /tokens/ and /kit/ only, and only under them; a change made through another door reaches it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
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
const bytes = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 16);
/** Every wait on a stream is raced against five seconds, the connection's too, so a server that sends nothing fails the test instead of hanging the check (Fable's review of L-491). */
const within = (p, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what}: nothing in 5 seconds`)), 5000).unref())]);
const events = async (url) => {
  const res = await within(fetch(new URL('events', url)), 'the connection to /events'), reader = res.body.getReader(), decoder = new TextDecoder();
  return { next: () => within((async () => { let text = ''; while (!text.includes('\n\n')) text += decoder.decode((await reader.read()).value); return text.trim().replace(/^data: /, ''); })(), 'an event'), close: () => reader.cancel() };
};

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

test('the frames are sandboxed without their own origin, so a script in an export cannot post as the person; the kit files they load answer CORS (the review of L-494)', () => {
  const p = createPreview({ file, world, root });
  const page = String(get(p, '/').body);
  assert.match(page, /frame\.sandbox = 'allow-scripts allow-forms'/, 'allow-forms, or a form in an export no longer validates (Fable\'s review of L-495)'); assert.ok(!page.includes('allow-same-origin'));
  assert.deepEqual(JSON.parse(String(get(p, '/chat').body)), { ready: false }, 'a preview without a chat says so, with no 404');
  assert.equal(get(p, '/kit/components/button/button.css').cors, '*', 'a module script from a frame of origin null needs it');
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

test('served: /events sends a hash of the file at once, then each new one when another door changes the file; the CLI starts it and refuses a broken file', async () => {
  const own = join(dir, 'live.compose.json'); writeFileSync(own, readFileSync(file));
  let code = -1;
  /** @type {{ url: string, close: () => Promise<void> } | undefined} */ let server;
  const started = await run([own, 'preview', '--port=0'], { served: (s) => { server = s; } });
  code = started.code;
  assert.equal(code, 0); assert.ok(server); assert.match(started.out, /^preview of .*: http:\/\/127\.0\.0\.1:\d+\//);
  try {
    const { next, close } = await events(server.url);
    assert.equal(await next(), bytes(own));
    assert.equal((await run([own, 'add ui-button @back "Back" in @form variant=quiet -- a way back'])).code, 0);
    assert.equal(await next(), bytes(own));
    const s = await (await fetch(new URL('state.json', server.url))).json();
    assert.equal(s.last.why, 'a way back');
    assert.ok((await (await fetch(new URL('screen/checkout', server.url))).text()).includes('Back'));
    assert.equal((await fetch(new URL('kit/components/button/button.css', server.url))).status, 200, 'from a checkout, the CLI serves its /kit/ (Fable\'s review of L-491)');
    await close();
  } finally { await server.close(); }
  const broken = join(dir, 'broken2.compose.json'); writeFileSync(broken, '{"format":"nope"}');
  const r = await run([broken, 'preview']);
  assert.equal(r.code, 2); assert.ok(r.err.includes('refused (file)'));
});

test('a state is one of the screen\'s states, or 404: a query cannot add words to the export line (the review of L-491)', () => {
  const p = createPreview({ file, world, root });
  for (const bad of ['declined base=https://evil.example/ --', 'declined%20base=https://evil.example/%20--', 'nope', 'Declined']) {
    const r = get(p, `/screen/checkout?state=${bad}`);
    assert.equal(r.status, 404, bad); assert.ok(!String(r.body).includes('evil.example'), bad);
  }
  assert.equal(get(p, '/screen/checkout?state=declined').status, 200);
});

test('a path with a malformed escape is a 400, not a throw (the review of L-491)', () => {
  const p = createPreview({ file, world, root });
  for (const bad of ['/kit/%', '/%E0%A4%A', '/screen/%zz']) assert.equal(p.handle({ method: 'GET', url: bad }).status, 400, bad);
});

test('served: a proposal, which leaves the document as it was, still redraws; a request for another Host is refused (the review of L-491)', async () => {
  const { open, save } = await import('../doors/store.mjs');
  const { request } = await import('node:http');
  const own = join(dir, 'proposal.compose.json'); writeFileSync(own, readFileSync(file));
  /** @type {{ url: string, close: () => Promise<void> } | undefined} */ let server;
  assert.equal((await run([own, 'preview', '--port=0'], { served: (s) => { server = s; } })).code, 0);
  try {
    const { next, close } = await events(server.url);
    await next();
    const { session } = open(own, { world, caller: 'agent', surface: 'mcp', random: counter() }), before = session.digest();
    assert.equal(session.run('screen remove @done -- not needed')[0].kind, 'proposed'); assert.equal(session.digest(), before);
    save(own, session);
    await next();
    assert.equal((await (await fetch(new URL('state.json', server.url))).json()).proposals, 1);
    await close();
    const port = new URL(server.url).port;
    const status = (host) => new Promise((done, no) => { const q = request({ host: '127.0.0.1', port, path: '/state.json', headers: { host } }, (r) => { r.resume(); done(r.statusCode); }); q.on('error', no); q.end(); });
    assert.equal(await status('evil.example'), 403); assert.equal(await status(`evil.example:${port}`), 403);
    assert.equal(await status(`127.0.0.1:${port}`), 200); assert.equal(await status(`localhost:${port}`), 200);
  } finally { await server.close(); }
});

test('a port in use, or one that is no port, is a refusal that names another, not a stack trace (Fable\'s review of L-491)', async () => {
  /** @type {{ url: string, close: () => Promise<void> } | undefined} */ let server;
  assert.equal((await run([file, 'preview', '--port=0'], { served: (s) => { server = s; } })).code, 0);
  try {
    const port = Number(new URL(server.url).port), busy = await run([file, 'preview', `--port=${port}`]);
    assert.equal(busy.code, 2); assert.ok(busy.err.includes(`refused (port): port ${port} is in use`) && busy.err.includes(`--port=${port + 1}`), busy.err);
  } finally { await server.close(); }
  const bad = await run([file, 'preview', '--port=99999']);
  assert.equal(bad.code, 2); assert.ok(bad.err.includes('refused (port)'), bad.err);
});
