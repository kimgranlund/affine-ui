// The chat (D233): model.mjs's loop against a stand-in for the Messages API, and chat.mjs's two places to type, the terminal and the preview
// page. The model edits as the agent caller through the session's four tools, so the policy and the gate hold; the key stays in this process.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { cli } from '../doors/cli.mjs';
import { createChat, MODELS, UPSTREAM, ChatError } from '../doors/model.mjs';
import { loadWorld } from '../doors/world.mjs';
import { open } from '../doors/store.mjs';
import { TOOLS } from '../session.js';

const world = await loadWorld();
const dir = mkdtempSync(join(tmpdir(), 'compose-chat-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const KEY = 'sk-test-not-a-real-key-7f3a';
const counter = () => { let n = 0; return () => (n++ % 1000) / 1000 + 0.0001; };
let files = 0;
const fresh = () => join(dir, `d${files++}.compose.json`);
const use = (id, name, input) => ({ type: 'tool_use', id, name, input });
const turn = (content, stop_reason = 'tool_use') => ({ status: 200, json: { model: 'claude-sonnet-5-6', content, stop_reason } });
/** A stand-in for the Messages API: answers in order, and keeps every request it was sent. A `wait` promise holds one answer back. */
function upstream(answers) {
  const sent = [];
  const send = async (url, init) => {
    sent.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const a = answers.shift() ?? turn([{ type: 'text', text: 'nothing more' }], 'end_turn');
    if (a.wait) await a.wait;
    return { ok: a.status < 300, status: a.status, json: async () => a.json };
  };
  return Object.assign(send, { sent });
}
const SIGNUP = () => [
  turn([{ type: 'thinking', thinking: '', signature: 'sig' }, use('t1', 'describe', {})]),
  turn([use('t2', 'edit', { lines: ['screen add @signup "Sign up"', 'add ui-button @go "Create account" in @signup variant=primary'], why: 'a sign-up screen' })]),
  turn([{ type: 'text', text: 'I added a sign-up screen with one primary button.' }], 'end_turn'),
];
/** Every wait on the server is raced against ten seconds, so a guard that lets a request through to a held answer fails the test instead of hanging it. */
const within = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('no answer in 10 seconds')), 10000).unref())]);
const run = async (argv, extra = {}) => { let out = '', err = ''; const code = await cli(argv, { world, out: (s) => { out += s; }, err: (s) => { err += s; }, random: counter(), ...extra }); return { code, out, err }; };

test('one ask is the tool loop: the edit lands in the file as the agent\'s, with its why, and the answer comes back', async () => {
  const file = fresh(), send = upstream(SIGNUP()), chat = createChat({ file, world, key: KEY, fetch: send, random: counter() });
  const steps = [], r = await chat.ask('a sign-up screen', { onStep: (s) => steps.push(s) });
  assert.equal(r.say, 'I added a sign-up screen with one primary button.');
  assert.deepEqual(r.steps.map((s) => [s.tool, s.ok, s.kind]), [['describe', true, 'read'], ['edit', true, 'applied']]); assert.equal(steps.length, 2);
  const { session } = open(file, { world, caller: 'person', surface: 'cli' });
  assert.deepEqual(session.doc.screens.map((s) => s.id), ['signup']);
  assert.deepEqual(session.history().map((h) => [h.by, h.why]), [['agent', 'a sign-up screen']]);
  assert.equal(send.sent.length, 3);
  const [first, second] = send.sent;
  assert.equal(first.url, UPSTREAM); assert.equal(first.headers['x-api-key'], KEY); assert.equal(first.headers['anthropic-version'], '2023-06-01');
  assert.equal(first.body.model, MODELS.sonnet); assert.deepEqual(first.body.tools.map((t) => t.name), TOOLS.map((t) => t.name));
  assert.deepEqual(first.body.thinking, { type: 'adaptive' }); assert.deepEqual(first.body.output_config, { effort: 'medium' }); assert.deepEqual(first.body.tool_choice, { type: 'auto' });
  assert.equal(first.body.fallbacks, 'default'); assert.equal(first.headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.deepEqual(second.body.messages[1].content[0], { type: 'thinking', thinking: '', signature: 'sig' }, 'an answer goes back whole, its thinking block too');
  assert.equal(second.body.messages[2].content[0].tool_use_id, 't1');
  await chat.ask('thanks'); // the conversation is kept across asks: the next request carries the last turn whole
  assert.equal(send.sent[3].body.messages.length, 7);
});

test('the policy holds: a screen removal from the chat is a proposal, and a refused edit goes back to the model as an error with its teaching', async () => {
  const file = fresh();
  await createChat({ file, world, key: KEY, fetch: upstream(SIGNUP()), random: counter() }).ask('a sign-up screen');
  const send = upstream([turn([use('a', 'edit', { lines: ['add ui-button @x "X" in @signup variant=loud'], why: 'a loud button' }), use('b', 'edit', { lines: ['screen remove @signup'], why: 'start over' })]), turn([{ type: 'text', text: 'done' }], 'end_turn')]);
  const r = await createChat({ file, world, key: KEY, fetch: send, random: counter() }).ask('start over');
  assert.deepEqual(r.steps.map((s) => [s.ok, s.kind]), [[false, 'refused'], [true, 'proposed']]);
  const results = send.sent[1].body.messages.at(-1).content;
  assert.equal(results[0].is_error, true); assert.ok(results[0].content.includes('try: describe ui-button'));
  const { session } = open(file, { world, caller: 'person', surface: 'cli' });
  assert.deepEqual(session.doc.screens.map((s) => s.id), ['signup']); assert.equal(session.proposals().length, 1);
});

test('a refusal ends the turn in plain words; an API error is a ChatError and leaves no half turn; one message at a time; Haiku asks no fallback', async () => {
  const file = fresh();
  assert.equal((await createChat({ file, world, key: KEY, fetch: upstream([turn([], 'refusal')]) }).ask('x')).say, 'The model declined this request.');
  const failing = upstream([{ status: 401, json: { error: { message: 'invalid x-api-key' } } }, turn([{ type: 'text', text: 'hello' }], 'end_turn')]);
  const chat = createChat({ file, world, key: KEY, fetch: failing });
  await assert.rejects(chat.ask('one'), (e) => e instanceof ChatError && /401: invalid x-api-key/.test(e.message));
  await chat.ask('two');
  assert.deepEqual(failing.sent[1].body.messages, [{ role: 'user', content: 'two' }], 'the failed turn left nothing behind');
  let release; const held = upstream([{ ...turn([{ type: 'text', text: 'late' }], 'end_turn'), wait: new Promise((r) => { release = r; }) }]);
  const slow = createChat({ file, world, key: KEY, fetch: held }), first = slow.ask('first');
  assert.equal(slow.busy(), true); await assert.rejects(slow.ask('second'), /still answering/);
  release(); await first; assert.equal(slow.busy(), false);
  const haiku = upstream([turn([{ type: 'text', text: 'hi' }], 'end_turn')]);
  await createChat({ file, world, key: KEY, model: 'haiku', effort: 'low', fetch: haiku }).ask('x');
  assert.equal(haiku.sent[0].body.model, MODELS.haiku); assert.equal(haiku.sent[0].body.fallbacks, undefined); assert.equal(haiku.sent[0].headers['anthropic-beta'], undefined);
  for (const model of ['gpt', 'opus']) assert.throws(() => createChat({ file, world, key: KEY, model }), /none of sonnet, haiku/); // no Opus: D255
});

test('the CLI: no key is a refusal naming the two variables; a wrong model a refusal; the terminal runs words through the model and /lines as the person\'s', async () => {
  const file = fresh();
  const none = await run([file, 'chat'], { env: {} });
  assert.equal(none.code, 2); assert.ok(none.err.includes('AFFINE_ANTHROPIC_API_KEY or ANTHROPIC_API_KEY'));
  assert.equal((await run([file, 'chat', '--model=gpt'], { env: { ANTHROPIC_API_KEY: KEY } })).code, 2);
  const input = new PassThrough(), send = upstream(SIGNUP());
  const done = run([file, 'chat', '--port=0'], { env: { ANTHROPIC_API_KEY: KEY }, fetch: send, input, served: () => { input.end('a sign-up screen\n/undo\n'); } });
  const r = await done;
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /^preview and chat of .*: http:\/\/127\.0\.0\.1:\d+\//);
  assert.ok(r.out.includes('· edit: screen add @signup "Sign up" ; add ui-button @go'), r.out);
  assert.ok(r.out.includes('I added a sign-up screen with one primary button.'));
  assert.ok(r.out.includes('undone'), 'the /undo ran as the person\'s line');
  assert.ok(!r.out.includes(KEY) && !r.err.includes(KEY));
  assert.deepEqual(open(file, { world, caller: 'person', surface: 'cli' }).session.doc.screens, []);
});

test('the page\'s chat: POST /chat from the page edits and answers, /lines are the person\'s, another origin or a non-JSON body is refused, busy is a 409, the key is in no response', async () => {
  const file = fresh(), input = new PassThrough();
  let release; const send = upstream([...SIGNUP(), turn([use('r', 'edit', { lines: ['screen remove @signup'], why: 'remove it' })]), turn([{ type: 'text', text: 'That is a proposal for you to accept.' }], 'end_turn'), { ...turn([{ type: 'text', text: 'slow' }], 'end_turn'), wait: new Promise((r) => { release = r; }) }]);
  /** @type {any} */ let server;
  const done = run([file, 'chat', '--port=0'], { env: { AFFINE_ANTHROPIC_API_KEY: KEY }, fetch: send, input, served: (s) => { server = s; } });
  while (!server) await new Promise((r) => setTimeout(r, 10));
  const url = server.url, origin = url.replace(/\/$/, '');
  const post = (body, headers = {}) => within(fetch(new URL('chat', url), { method: 'POST', headers: { 'content-type': 'application/json', origin, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
  const texts = [];
  try {
    const ready = await fetch(new URL('chat', url)); assert.equal(ready.status, 200);
    const a = await post({ text: 'a sign-up screen' }), m = await a.json(); texts.push(JSON.stringify(m));
    assert.equal(a.status, 200); assert.equal(m.say, 'I added a sign-up screen with one primary button.'); assert.equal(m.steps.length, 2);
    assert.deepEqual(JSON.parse(texts.at(-1)).steps.map((s) => s.tool), ['describe', 'edit']);
    const tree = await post({ text: '/tree' }); texts.push(await tree.text()); assert.equal(tree.status, 200); assert.ok(texts.at(-1).includes('@go'));
    assert.equal((await (await post({ text: 'remove it' })).json()).say, 'That is a proposal for you to accept.');
    const accepted = await post({ text: '/accept p1' }); texts.push(await accepted.text());
    assert.equal(accepted.status, 200, texts.at(-1)); assert.deepEqual(open(file, { world, caller: 'person', surface: 'cli' }).session.doc.screens, [], 'only a person accepts, and /accept p1 is the person\'s');
    assert.equal((await post({ text: 'x' }, { origin: 'http://evil.example' })).status, 403);
    assert.equal((await post({ text: 'x' }, { origin: '' })).status, 403);
    assert.equal((await post('text=x', { 'content-type': 'application/x-www-form-urlencoded' })).status, 415);
    assert.equal((await post({ text: '  ' })).status, 400);
    const slow = post({ text: 'slow one' });
    while (!send.sent.some((s) => s.body.messages.at(-1)?.content === 'slow one')) await new Promise((r) => setTimeout(r, 10));
    assert.equal((await post({ text: 'meanwhile' })).status, 409);
    release(); assert.equal((await slow).status, 200);
    for (const p of ['/', '/state.json', '/screen/signup']) texts.push(await (await fetch(new URL(p, url))).text());
    assert.ok(texts.every((t) => !t.includes(KEY)), 'no response holds the key');
    const undo = await post({ text: '/undo' }); assert.equal(undo.status, 200);
    assert.deepEqual(open(file, { world, caller: 'person', surface: 'cli' }).session.doc.screens.map((x) => x.id), ['signup'], 'the person\'s /undo took the accepted removal back');
  } finally { release(); input.end(); }
  assert.equal((await done).code, 0);
});

test('a broken file is refused before the chat starts', async () => {
  const broken = fresh(); writeFileSync(broken, '{"format":"nope"}');
  const r = await run([broken, 'chat'], { env: { ANTHROPIC_API_KEY: KEY } });
  assert.equal(r.code, 2); assert.ok(r.err.includes('refused (file)'));
});

test('a reply with no content, or one cut off in a tool call, is not kept, so the next request is still valid (the review of L-494)', async () => {
  const file = fresh();
  const send = upstream([turn([], 'refusal'), turn([use('cut', 'edit', { lines: ['screen add @a "A"'] })], 'max_tokens'), turn([{ type: 'text', text: 'ok' }], 'end_turn')]);
  const chat = createChat({ file, world, key: KEY, fetch: send });
  await chat.ask('one'); await chat.ask('two'); await chat.ask('three');
  const last = send.sent[2].body.messages;
  assert.ok(last.every((m) => m.role !== 'assistant' || (Array.isArray(m.content) && m.content.length && m.content.every((b) => b.type !== 'tool_use'))), JSON.stringify(last));
  assert.deepEqual(open(file, { world, caller: 'person', surface: 'cli' }).session.doc.screens, [], 'a cut tool call is not run');
});

test('a conversation past its budget starts fresh, and the answer says so; the document keeps everything (the review of L-494)', async () => {
  const file = fresh(), big = 'x'.repeat(300000);
  const send = upstream([turn([{ type: 'text', text: big }], 'end_turn'), turn([{ type: 'text', text: big }], 'end_turn'), turn([{ type: 'text', text: 'fresh' }], 'end_turn')]);
  const chat = createChat({ file, world, key: KEY, fetch: send });
  await chat.ask('one'); await chat.ask('two');
  const r = await chat.ask('three');
  assert.deepEqual(send.sent[2].body.messages, [{ role: 'user', content: 'three' }]);
  assert.ok(r.say.includes('starts fresh'), r.say);
});

test('a /line on a file that no longer replays is a refusal in the terminal and on the page, and the chat goes on (the review of L-494)', async () => {
  const file = fresh(), input = new PassThrough();
  /** @type {any} */ let server;
  const done = run([file, 'chat', '--port=0'], { env: { ANTHROPIC_API_KEY: KEY }, fetch: upstream(SIGNUP()), input, served: (s) => { server = s; } });
  while (!server) await new Promise((r) => setTimeout(r, 10));
  writeFileSync(file, '{"format":"affine-ui.compose/1","script":"# x\\nnot a line","digest":"x"}');
  try {
    const r = await within(fetch(new URL('chat', server.url), { method: 'POST', headers: { 'content-type': 'application/json', origin: server.url.replace(/\/$/, '') }, body: JSON.stringify({ text: '/undo' }) }));
    assert.equal(r.status, 422); assert.ok((await r.json()).say.includes('refused (file)'));
    input.write('/undo\n'); input.end('/tree\n');
  } finally { input.end(); }
  const out = await done;
  assert.equal(out.code, 0); assert.equal(out.out.split('refused (file)').length - 1, 2, out.out);
});

test('a bad port for the chat is a refusal, as for the preview (the review of L-494)', async () => {
  for (const port of ['70000', 'abc', '-1']) {
    const r = await run([fresh(), 'chat', `--port=${port}`], { env: { ANTHROPIC_API_KEY: KEY } });
    assert.equal(r.code, 2, port); assert.ok(r.err.includes('refused (port)'), r.err);
  }
});

test('a reply cut off inside a tool call, after a thinking block, says so and keeps nothing; a reply with no content is a refusal (Fable\'s review of L-495)', async () => {
  const file = fresh();
  const send = upstream([turn([{ type: 'thinking', thinking: '', signature: 's' }, use('cut', 'edit', { lines: ['screen add @a "A"'] })], 'max_tokens'), turn([{ type: 'text', text: 'ok' }], 'end_turn'), { status: 200, json: { stop_reason: 'end_turn' } }]);
  const chat = createChat({ file, world, key: KEY, fetch: send });
  const r = await chat.ask('one');
  assert.match(r.say, /cut off/); assert.ok(!r.say.includes('Done.'), r.say);
  await chat.ask('two');
  assert.deepEqual(send.sent[1].body.messages, [{ role: 'user', content: 'one' }, { role: 'user', content: 'two' }], 'no assistant message of a lone thinking block');
  await assert.rejects(chat.ask('three'), (e) => e instanceof ChatError && /no content/.test(e.message));
});

test('a body over 64 KiB is a 413; a misspelt chat flag is named (Fable\'s review of L-495)', async () => {
  const file = fresh(), input = new PassThrough();
  /** @type {any} */ let server;
  const done = run([file, 'chat', '--port=0'], { env: { ANTHROPIC_API_KEY: KEY }, fetch: upstream([]), input, served: (s) => { server = s; } });
  while (!server) await new Promise((r) => setTimeout(r, 10));
  try {
    const r = await within(fetch(new URL('chat', server.url), { method: 'POST', headers: { 'content-type': 'application/json', origin: server.url.replace(/\/$/, '') }, body: JSON.stringify({ text: 'x'.repeat(70000) }) }));
    assert.equal(r.status, 413);
  } finally { input.end(); }
  assert.equal((await done).code, 0);
  const typo = await run([fresh(), 'chat', '--modle=haiku'], { env: { ANTHROPIC_API_KEY: KEY } });
  assert.equal(typo.code, 2); assert.ok(typo.err.includes('--modle=haiku') && typo.err.includes('--model='), typo.err);
});
