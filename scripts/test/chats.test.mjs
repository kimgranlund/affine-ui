// The two trial chats (the token editor's, and the chat beside the canvas): what a failure, a cut answer and a reload do to a conversation. Run by check's prototypes section,
// `node --test scripts/test/chats.test.mjs` by hand. A stand-in plays the model. What needs a page (the box, the scroll) is read in the source: no browser test opens a trial.
import test from 'node:test';
import assert from 'node:assert/strict';
import { at, read } from '../fs.mjs';
import { PROTOTYPES } from '../build/registries.mjs';
import { tokenGroups } from '../build/tokens.mjs';
import { THEMES } from '../build/themes.mjs';
import { designConstants, designSystem, emptyDesign } from '../../tokens/design.js';
import { loadWorld } from '../../compose/doors/world.mjs';
import { faultIn, LIMITS } from '../proxy/worker.mjs';

const from = (file) => import(at(PROTOTYPES, file)), source = (file) => read(`${PROTOTYPES}/${file}`);
const design = await from('token-editor/chat-design.js'), editor = await from('token-editor/chat-turns.js');
const canvas = await from('chat-canvas/turns.js'), doc = await from('chat-canvas/doc.js'), model = await from('chat-canvas/model.js');
const sys = designSystem({ constants: designConstants(await tokenGroups()), palettes: await read('tokens/tokens.palettes.css'), themes: await Promise.all(THEMES.map(async (t) => ({ id: t.id, css: await read(`tokens/tokens.theme-${t.id}.css`) }))) });
const world = await loadWorld();

/** An exchange of the token editor that has been asked and not yet ended. */
const asked = (text, more = {}) => ({ text, say: '', note: '', bad: false, changes: new Map(), ...more });
const moved = (key, before, after) => new Map([[key, { before, after, was: String(before), now: String(after) }]]);
const lost = { outcome: 'failed', words: 'The model could not be reached.', before: null, now: {} };

// ---- 1: a failed message ----
test('token editor: a failed message goes back to the box and out of the conversation, so it is there once when sent again', () => {
  const failed = editor.settle(asked('Warmer'), { ...lost, box: ' ' });
  assert.equal(failed.draft, 'Warmer');
  assert.match(failed.turn.note, /could not be reached.*back in the box/);
  assert.ok(editor.spent(failed.turn), 'the next message takes its place');
  const again = editor.settle(asked('Warmer', { say: 'Done, warmer.' }), { outcome: 'done', box: '', before: null, now: {} });
  assert.equal(again.draft, null);
  assert.deepEqual(editor.historyOf([failed.turn, again.turn]).map((m) => m.content), ['Warmer', 'Done, warmer.']);
});
test('token editor: what was typed since is never replaced, and the message then stays in the conversation', () => {
  const { draft, turn } = editor.settle(asked('Warmer'), { ...lost, box: 'And tighter' });
  assert.equal(draft, null);
  assert.equal(turn.text, 'Warmer');
  assert.doesNotMatch(turn.note, /back in the box/);
});
test('token editor: a failure part way gives the message back and keeps its changes; the model is told only what the person moved', () => {
  const changes = moved('F', 14, 16);
  const { draft, turn, seen } = editor.settle(asked('Larger', { changes }), { ...lost, box: '', before: { F: 14, theme: 'glass' }, now: { F: 16, scheme: 'dark' } });
  assert.equal(draft, 'Larger');
  assert.equal(turn.changes, changes);
  assert.ok(!editor.spent(turn), 'its Undo stays');
  assert.deepEqual(design.moved(seen, { F: 16, scheme: 'dark' }), { theme: null, scheme: 'dark' });
});
test('token editor: a stop or a cut gives the message back only where nothing was said or changed', () => {
  for (const outcome of ['stopped', 'cut']) {
    const end = { outcome, words: 'Ended.', box: '', before: null, now: {} };
    assert.equal(editor.settle(asked('Warmer'), end).draft, 'Warmer', outcome);
    for (const left of [{ say: 'First' }, { changes: moved('F', 14, 16) }]) assert.equal(editor.settle(asked('Warmer', left), end).draft, null, outcome);
  }
});
test('canvas: a failed or stopped message goes back to the box, unless something was typed since', () => {
  assert.deepEqual(canvas.settle({ words: 'Stopped.', box: '\n' }), { back: true, note: 'Stopped. Your message is back in the box.' });
  assert.deepEqual(canvas.settle({ words: 'Stopped.', box: 'x' }), { back: false, note: 'Stopped.' });
});

// ---- 2: the reader's place ----
test('canvas: the kit follows the end of the chat, and the page never scrolls it', async () => {
  const app = await source('chat-canvas/app.js'), html = await source('chat-canvas/index.html');
  assert.doesNotMatch(app, /scrollTop|scrollTo\b|scrollBy|scrollIntoView/);
  assert.match(html, /<block-transcript>\s*<ui-list [^>]*data-part="feed" follow/);
  for (const file of ['components/list/list', 'blocks/transcript/transcript']) { assert.ok(app.includes(`kit/${file}.define.js`)); assert.ok(html.includes(`kit/${file}.css`)); }
});

// ---- 3: a cut answer ----
/** One answer beside the canvas, from a model that gives these replies in order. */
async function answer(replies, history = []) {
  const held = globalThis.fetch, sent = [];
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); const r = replies[Math.min(sent.length, replies.length) - 1]; if (r.gone) throw new TypeError('Failed to fetch'); return new Response(JSON.stringify(r.json ?? r), { status: r.status ?? 200 }); };
  try { return { r: await model.answer({ world, s: doc.makeSession(world), text: 'Add a note', ctx: { sel: [], extras: [] }, model: 'sonnet', thinking: 'low', history, live: true }), sent, history }; } finally { globalThis.fetch = held; }
}
const says = (text, stop_reason) => ({ content: text ? [{ type: 'text', text }] : [], stop_reason });
const edits = (lines, stop_reason = 'tool_use') => ({ content: [{ type: 'tool_use', id: 'a', name: 'edit', input: { lines, why: 'a note' } }], stop_reason });
const NOTE = ['add ui-text @note "Free returns" in @form'];

test('canvas: an answer cut at its length says so and how to go on, and its words are read again', async () => {
  const { r, history } = await answer([says('First I will', 'max_tokens')]);
  assert.match(r.cut, /cut off/);
  assert.ok(r.left);
  assert.match(canvas.settle({ words: r.cut, cut: true, left: r.left, box: '' }).note, /cut off.*\u201cgo on\u201d/);
  assert.deepEqual(history.map((m) => m.content), ['Add a note', 'First I will']);
  assert.equal((await answer([says('Added it.', 'end_turn')])).r.cut, '');
});
test('canvas: what a cut answer had already changed is kept, and "Done." is not said', async () => {
  const { r, history } = await answer([edits(NOTE), says('', 'max_tokens')]);
  assert.ok(r.left && r.cut && !r.say);
  assert.match(r.tail, /add ui-text @note/);
  assert.match(history[1].content, /cut off/);
  assert.match(canvas.settle({ words: r.cut, cut: true, left: true, changed: true, box: '' }).note, /What it changed is kept/);
});
test('canvas: an answer cut before it did anything leaves no exchange, and its message goes back', async () => {
  const { r, history } = await answer([says('', 'max_tokens')]);
  assert.ok(r.cut && !r.left);
  assert.deepEqual(history, []);
  assert.ok(canvas.settle({ words: r.cut, cut: true, left: r.left, box: '' }).back);
});
test('canvas: an answer out of requests, or ended for a reason the page does not know, is no finished one', async () => {
  const { r, sent } = await answer([{ content: [{ type: 'tool_use', id: 'a', name: 'read', input: { line: 'tree' } }], stop_reason: 'tool_use' }]);
  assert.match(r.cut, new RegExp(`stopped after ${sent.length} requests`));
  assert.match((await answer([says('So far', 'pause_turn')])).r.cut, /pause_turn/);
});
test('canvas: a refusal and an error of the route are failures, and nothing of them is read again', async () => {
  for (const [reply, words] of [[says('I', 'refusal'), /declined/], [{ status: 529, json: { error: { message: 'overloaded' } } }, /could not answer: overloaded/], [{ gone: true }, /could not be reached/]]) {
    const history = [];
    await assert.rejects(answer([edits(NOTE), reply], history), (e) => e instanceof model.ModelError && words.test(e.message));
    assert.deepEqual(history, []);
  }
});
test('token editor: each way a reply can end is told apart', () => {
  for (const fine of ['end_turn', 'tool_use', 'stop_sequence']) assert.equal(editor.ending(fine), null);
  assert.deepEqual(['max_tokens', 'pause_turn', undefined, 'refusal'].map((r) => editor.ending(r).outcome), ['cut', 'cut', 'cut', 'failed']);
  assert.match(editor.settle(asked('Warmer', { say: 'First' }), { ...editor.ending('max_tokens'), box: '', before: null, now: {} }).turn.note, /cut off.*\u201cgo on\u201d/);
});

// ---- 4: a reload ----
const reload = (value) => JSON.parse(JSON.stringify(value));
/** A tab's storage, or one that refuses. */
const storage = (full = false) => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem(k, v) { if (full) throw new Error('quota'); m.set(k, v); }, removeItem: (k) => m.delete(k) }; };

/** A design moved by two answers, one of each kind of key, and the conversation that did it. */
function chatted() {
  const d = emptyDesign(), turns = [];
  for (const [text, input] of [['Rounder and tealer', { accent: 'teal', curvature: 1.5, theme: 'glass' }], ['Larger', { F: 18, '--control-border': '2px' }]]) {
    const { applied, skipped } = design.applyInput(sys, d, input), changes = new Map();
    assert.deepEqual(skipped, []);
    design.record(changes, applied);
    turns.push(asked(text, { say: 'Done so.', changes }));
  }
  return { d, turns };
}
test('token editor: a reload brings back the words, the design they are about and its Undo', () => {
  const { d, turns } = chatted(), seen = design.snapshot(sys, d);
  const back = editor.unpack(sys, emptyDesign, reload(editor.pack(sys, { turns, design: d, seen, draft: 'And' })));
  assert.deepEqual(back.turns, turns);
  assert.deepEqual(design.snapshot(sys, back.design), seen);
  assert.deepEqual(sys.json(back.design), sys.json(d));
  assert.equal(back.draft, 'And');
  assert.deepEqual(design.moved(back.seen, design.snapshot(sys, back.design)), {});
  for (const t of back.turns.toReversed()) assert.deepEqual(design.undo(back.design, t.changes).left, []);
  assert.deepEqual(design.snapshot(sys, back.design), design.snapshot(sys, emptyDesign()));
});
test('token editor: a linked profile and its local exception survive reload and enforce linked spacing', () => {
  const input = { profile: 'linked', F: '16px', heightSteps: 10, textPadding: 'thirds', toolbarGapUnits: 3 };
  const { design: d, faults } = sys.read(input);
  assert.deepEqual(faults, []);
  assert.deepEqual(design.applyInput(sys, d, { spacing: 1.25 }).skipped, []);
  const saved = editor.pack(sys, { design: d, turns: [], seen: null, draft: '' });
  const back = editor.unpack(sys, emptyDesign, reload(saved));
  assert.deepEqual(sys.json(back.design), { ...input, spacing: 1.25 });
  assert.equal(design.applyInput(sys, back.design, { spacing: 2 }).skipped.length, 1);
  assert.equal(sys.effective(back.design, '--layout-factor'), '1.25');
});
test('token editor: a kept value that is broken, old or no longer fits is dropped whole', () => {
  const { d, turns } = chatted(), good = editor.pack(sys, { turns, design: d, seen: null, draft: '' });
  assert.ok(editor.unpack(sys, emptyDesign, reload(good)));
  const breaks = {
    'an older form': (k) => { k.form = 0; }, 'no exchanges': (k) => { delete k.turns; }, 'a constant that is gone': (k) => { k.design['--gone'] = '1px'; }, 'a value out of its limits': (k) => { k.design.F = 400; },
    'words that are no text': (k) => { k.turns[0].text = [{ type: 'image' }]; }, 'an Undo to a value out of its limits': (k) => { k.turns[1].changes[0][1].before = 'red'; }, 'no box': (k) => { delete k.draft; },
  };
  for (const [what, edit] of Object.entries(breaks)) { const k = reload(good); edit(k); assert.equal(editor.unpack(sys, emptyDesign, k), null, what); }
  for (const none of [null, 7, 'x', [], {}]) assert.equal(editor.unpack(sys, emptyDesign, none), null);
});
test('token editor: what a reload brings back passes the public server, however long the chat was and however it ended', () => {
  for (const n of [1, 30, 200]) for (const size of [1, 900]) {
    const turns = Array.from({ length: n }, (_, i) => asked(i % 7 === 3 ? '' : 'x'.repeat(size), { say: i % 5 ? 'y'.repeat(size) : '', note: i % 5 ? '' : 'Stopped.' }));
    const back = editor.unpack(sys, emptyDesign, reload(editor.pack(sys, { turns, design: emptyDesign(), seen: null, draft: '' })));
    const body = { model: 'sonnet', system: 'x', messages: [...design.latest(editor.historyOf(back.turns)), { role: 'user', content: 'Next' }] };
    assert.equal(faultIn(body), null);
    assert.ok(body.messages.every((m, i) => m.role === (i % 2 ? 'assistant' : 'user') && m.content));
    assert.ok(body.messages.length + 2 * (design.MAX_TURNS - 1) <= LIMITS.maxMessages);
    assert.ok(JSON.stringify(body).length < LIMITS.maxBytes / 2);
  }
});
/** A screen a person and an answer changed: an edit, one undone, and a proposal still open. */
function drawn() {
  const s = doc.makeSession(world), agent = doc.agentSession(world, s), start = agent.script().length;
  agent.dispatch('edit', { lines: NOTE, why: 'a note' });
  agent.dispatch('edit', { lines: ['screen remove @checkout'], why: 'no screen' });
  s.replay(agent.script().slice(start));
  s.run('set @pay variant=quiet -- quieter'); s.run('undo');
  assert.equal(s.proposals().length, 1);
  const log = [{ from: 'person', text: 'Add a note', with: ['Pay button'] }, { from: 'agent', say: 'Added.', lines: NOTE, refused: null, proposals: [{ id: s.proposals()[0].id, line: s.proposals()[0].line, done: '' }], bad: '', note: '', spent: false }, { from: 'gesture', line: 'x', words: 'moved Pay', how: 'tree', refused: null }];
  return { s, log, history: [{ role: 'user', content: 'Add a note' }, { role: 'assistant', content: 'Added.' }], extras: [{ value: 'ui-switch' }], draft: 'And' };
}
test('canvas: a reload brings back the chat and the screen it changed, with its Undo and its open proposal', () => {
  const now = drawn(), back = canvas.unpack(world, reload(canvas.pack(now)));
  assert.equal(back.s.digest(), now.s.digest());
  assert.deepEqual(back.s.doc, now.s.doc);
  assert.equal(back.s.base, now.s.base);
  assert.deepEqual(back.s.proposals().map((p) => p.id), now.s.proposals().map((p) => p.id));
  assert.deepEqual([back.log, back.history, back.extras, back.draft], [now.log, now.history, ['ui-switch'], 'And']);
  back.s.run('undo'); now.s.run('undo');
  assert.equal(back.s.digest(), now.s.digest());
  assert.equal(back.s.history().length, back.s.base, 'and stops at the screen it began with');
});
test('canvas: a kept value that is broken, old or comes to another screen is dropped whole', () => {
  const good = canvas.pack(drawn());
  const breaks = {
    'an older form': (k) => { k.form = 0; }, 'a script that comes to another screen': (k) => { k.script += 'undo\n'; }, 'a script that is none': (k) => { k.script = '<'; }, 'an unknown entry': (k) => { k.log[0].from = 'x'; },
    'an entry of the object\'s own names': (k) => { k.log[0].from = 'toString'; }, 'a question with no answer': (k) => { k.history.pop(); }, 'an empty answer': (k) => { k.history[1].content = ''; }, 'no chips': (k) => { delete k.extras; },
  };
  for (const [what, edit] of Object.entries(breaks)) { const k = reload(good); edit(k); assert.equal(canvas.unpack(world, k), null, what); }
  for (const none of [null, 7, 'x', [], {}]) assert.equal(canvas.unpack(world, none), null);
});
test('both: a tab that refuses the storage, or is full, keeps nothing and says so', () => {
  for (const { tabStore } of [editor, canvas]) {
    const s = storage(), kept = tabStore('k', () => s);
    assert.equal(kept.read(), null);
    assert.ok(kept.write({ a: 1 }));
    assert.deepEqual(kept.read(), { a: 1 });
    s.m.set('k', '{');
    assert.equal(kept.read(), null);
    const full = storage(true); full.m.set('k', '{"old":1}');
    assert.equal(tabStore('k', () => full).write({}), false);
    assert.equal(full.m.size, 0, 'an older chat does not pass for this one');
    const none = tabStore('k', () => { throw new Error('SecurityError'); });
    assert.deepEqual([none.read(), none.write({})], [null, false]);
  }
});
test('both pages use these: a failure is settled and written back, and the chat is read at the start and kept as the page is left', async () => {
  for (const file of ['token-editor/chat.js', 'chat-canvas/app.js']) {
    const js = await source(file);
    for (const call of [/\bsettle\((turn, )?\{ \.\.\.end/, /write\(ended\.draft\)|setText\(asking\.entry\.text\)/, /\bunpack\([^;]*store\.read\(\)\)/, /store\.write\(pack\(/, /addEventListener\('pagehide', \(\) => \{ keep/, /dispatchEvent\(new Event\('input'/]) assert.match(js, call, `${file}: ${call}`);
  }
});
