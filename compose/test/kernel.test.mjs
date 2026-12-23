// The kernel: action as data (A1), one declaration per action (A2), stable addressing (A4), names (A5), primitive steps alone write (B1), the gate.
// Each `test` names the part of the app-as-cli audit it holds, and each has a negative control: a fixture the same rule must refuse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { empty, digest, Refusal, setPath } from '../document.js';
import { OPS, apply, applyAll, registryHash, schemaFaults } from '../ops.js';
import { print, resolve } from '../print.js';
import { findings, added } from '../gate.js';
import { diff, diffLines, size } from '../diff.js';
import { freeze, opFaults, nameFaults, writeFaults } from './rules.mjs';
import { loadWorld } from '../doors/world.mjs';
import { fixture } from './fixture.mjs';
import { page } from '../reads.js';

const world = await loadWorld();
/** What an example needs that the fixture must not hold yet, or must hold first. */
const before = { insertTree: [], removeNode: ['insertTree'], moveNode: ['insertTree'], setAttrs: ['insertTree'], setText: ['insertTree'], addScreen: [{ op: 'removeScreen', args: { id: 'checkout' } }], addState: [], removeState: ['addState'], setPatch: ['addState'], removeFlow: ['addFlow'], addFlow: [] };

test('A1 every op returns a new document, leaves its input alone, and its inverse gives the first document back', () => {
  for (const [name, op] of Object.entries(OPS)) {
    let doc = fixture();
    for (const pre of before[name] ?? []) doc = apply(doc, typeof pre === 'string' ? OPS[pre].example : pre, world).doc;
    freeze(doc);
    const start = digest(doc), r = apply(doc, op.example, world);
    assert.equal(digest(doc), start, `${name} wrote its input`);
    assert.notEqual(digest(r.doc), start, `${name}'s example changes nothing`);
    assert.equal(digest(applyAll(freeze(r.doc), r.inverse, world).doc), start, `${name}'s inverse does not give the document back`);
  }
});
test('A1 negative control: a direct write to a frozen document throws, so the test above can fail', () => {
  const doc = freeze(fixture());
  assert.throws(() => { doc.nodes.pay.attrs.variant = 'quiet'; }, TypeError);
  assert.throws(() => { doc.screens.push({ id: 'x', name: 'X', children: [], states: {} }); }, TypeError);
});
test('A1 a step is plain data: it survives JSON, and what is not a declared op or argument is refused before it runs', () => {
  const doc = fixture();
  for (const op of Object.values(OPS)) assert.deepEqual(JSON.parse(JSON.stringify(op.example)), op.example);
  assert.throws(() => apply(doc, { op: 'eval', args: {} }, world), (e) => e instanceof Refusal && e.code === 'unknown-op');
  assert.throws(() => apply(doc, { op: 'setAttrs', args: { id: 'pay', attrs: {}, also: 1 } }, world), (e) => e.code === 'args');
  assert.throws(() => apply(doc, { op: 'setAttrs', args: { id: 7, attrs: {} } }, world), (e) => e.code === 'args');
  assert.deepEqual(schemaFaults({ type: 'object', properties: { a: { type: 'string' } }, required: ['a'], additionalProperties: false }, { a: 'x' }), []);
});
test('A2 every op is declared whole; a fixture without a schema, hints or an inverse is named', () => {
  assert.deepEqual(opFaults(OPS), []);
  const broken = opFaults({ addThing: { summary: 'x', args: { type: 'object', properties: {}, additionalProperties: false }, hints: { readOnly: false, destructive: false, idempotent: false }, example: { op: 'addThing' } }, setThing: { summary: '', args: {}, example: { op: 'other' } } });
  for (const want of ['addThing adds and names no inverse op', 'setThing has no summary', 'setThing has no closed argument schema', 'setThing has no effect hints', 'setThing has no example of itself']) assert.ok(broken.includes(want), want);
  assert.match(registryHash(), /^[0-9a-f]{16}$/);
});
test('A4 a step on an id the document lacks is refused whole, with the id named; ids are never positions', () => {
  const doc = fixture(), start = digest(doc);
  assert.throws(() => apply(doc, { op: 'removeNode', args: { id: 'ghost' } }, world), (e) => e.code === 'unknown-id' && e.message.includes('@ghost'));
  assert.throws(() => applyAll(doc, [{ op: 'setAttrs', args: { id: 'pay', attrs: { variant: 'quiet' } } }, { op: 'setAttrs', args: { id: 'ghost', attrs: { a: 'b' } } }], world), (e) => e.code === 'unknown-id');
  assert.equal(digest(doc), start, 'a batch with one unknown id changed the document');
  assert.throws(() => apply(doc, { op: 'insertTree', args: { parent: 'home', tree: { id: 'pay', tag: 'p' } } }, world), (e) => e.code === 'id-taken');
  assert.throws(() => apply(doc, { op: 'moveNode', args: { id: 'actions', parent: 'pay' } }, world), (e) => e.code === 'move');
  const renamed = apply(doc, { op: 'renameScreen', args: { id: 'checkout', name: 'Pay' } }, world).doc;
  assert.equal(renamed.nodes.pay.parent, 'actions'); assert.equal(renamed.screens.find((s) => s.id === 'checkout').name, 'Pay');
});
test('A5 op names are verbNoun from one verb list; another shape is named', () => {
  assert.deepEqual(nameFaults(OPS), []);
  assert.equal(nameFaults({ nodeRemove: {}, deleteNode: {}, setAttrs: {} }).length, 2);
});
test('B1 only ops.js makes a document; a module that spreads one is named', () => {
  const dir = new URL('../', import.meta.url), files = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => [`compose/${f}`, readFileSync(new URL(f, dir), 'utf8')]));
  assert.ok(Object.keys(files).length >= 9);
  assert.deepEqual(writeFaults(files), []);
  assert.deepEqual(writeFaults({ 'compose/reads.js': 'export const bad = (doc) => ({ ...doc, name: "x" });', 'compose/ops.js': 'const ok = (doc) => ({ ...doc, name: "x" });' }), ['compose/reads.js makes a document: only ops.js may']);
});
test('removal takes the patches and flows that hang on a node, and the inverse puts them back', () => {
  let doc = fixture();
  doc = applyAll(doc, [{ op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'pay', patch: { attrs: { disabled: true }, text: 'Paying…' } } }, { op: 'addFlow', args: { id: 'f1', from: 'pay', on: 'click', to: 'done' } }, { op: 'setStateData', args: { screen: 'checkout', state: 'busy', path: 'cart.total', value: 12 } }], world).doc;
  const start = digest(doc);
  for (const step of [{ op: 'removeNode', args: { id: 'actions' } }, { op: 'removeScreen', args: { id: 'checkout' } }, { op: 'removeScreen', args: { id: 'done' } }, { op: 'removeState', args: { screen: 'checkout', name: 'busy' } }]) {
    const r = apply(doc, step, world);
    if (step.op !== 'removeState') assert.equal(Object.keys(r.doc.flows).length, 0, `${step.op} left a flow that leads nowhere`);
    assert.equal(digest(applyAll(r.doc, r.inverse, world).doc), start, `${step.op} is not undone whole`);
  }
  assert.throws(() => apply(doc, { op: 'moveNode', args: { id: 'pay', parent: 'home' } }, world), (e) => e.code === 'move' && e.teach.startsWith('state clear'));
});
test('a document holds no handler, inline style, script or script URL, whoever asks', () => {
  const doc = fixture();
  for (const [attrs, tag] of [[{ onclick: 'x()' }, 'p'], [{ style: 'color:red' }, 'p'], [{ href: ' javascript:alert(1)' }, 'a'], [{ srcdoc: '<p>' }, 'p']]) assert.throws(() => apply(doc, { op: 'insertTree', args: { parent: 'home', tree: { id: 'x', tag, attrs } } }, world), (e) => e.code === 'attribute');
  for (const tag of ['script', 'style', 'iframe', 'Div']) assert.throws(() => apply(doc, { op: 'insertTree', args: { parent: 'home', tree: { id: 'x', tag } } }, world), (e) => e.code === 'tag');
  assert.throws(() => apply(doc, { op: 'setAttrs', args: { id: 'pay', attrs: { onClick: 'x' } } }, world), (e) => e.code === 'attribute');
  assert.throws(() => apply(doc, { op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'pay', patch: { attrs: { style: 'x' } } } }, world), (e) => e.code === 'attribute');
  assert.throws(() => setPath({}, '__proto__.x', 1), (e) => e.code === 'path');
});
test('the gate reads the kit: an unknown tag, prop, value or a missing label is an error on the node at fault, with a fix', () => {
  const doc = fixture();
  assert.deepEqual(findings(doc, world).filter((f) => f.severity === 'error'), []);
  const cases = [[{ op: 'setAttrs', args: { id: 'pay', attrs: { variant: 'huge' } } }, 'enum-value', 'pay'], [{ op: 'setAttrs', args: { id: 'pay', attrs: { colour: 'red' } } }, 'unknown-attribute', 'pay'], [{ op: 'setTag', args: { id: 'pay', tag: 'ui-nope' } }, 'unknown-tag', 'pay'], [{ op: 'setAttrs', args: { id: 'email-field', attrs: { label: null } } }, 'field-needs-label', 'email-field']];
  for (const [step, code, node] of cases) { const bad = added(doc, apply(doc, step, world).doc, world); assert.equal(bad[0]?.code, code); assert.equal(bad[0]?.node, node); }
  assert.ok(added(doc, apply(doc, cases[3][0], world).doc, world)[0].fixes[0].fix.includes('label='));
  // judged on what a step adds: an error already there does not refuse a later, unrelated step, and mending it is allowed
  const broken = apply(doc, cases[0][0], world).doc;
  assert.equal(added(broken, apply(broken, { op: 'setText', args: { id: 'title-text', text: 'Pay' } }, world).doc, world).length, 0);
  assert.equal(added(broken, apply(broken, { op: 'setAttrs', args: { id: 'pay', attrs: { variant: 'quiet' } } }, world).doc, world).length, 0);
  // a state is validated as well as the screen as built
  const inState = apply(doc, { op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'pay', patch: { attrs: { variant: 'huge' } } } }, world).doc;
  assert.deepEqual(added(doc, inState, world).map((f) => f.state), ['busy']);
});
test('print: a state patches, a bind reads the data, each repeats; a path that leads nowhere is a problem, not a blank', () => {
  let doc = applyAll(fixture(), [
    { op: 'setData', args: { path: 'orders', value: [{ id: 'A-1', paid: true }, { id: 'A-2', paid: false }] } }, { op: 'setData', args: { path: 'user.name', value: 'Ada <b>' } },
    { op: 'insertTree', args: { parent: 'orders', tree: { id: 'list', tag: 'ul', children: [{ id: 'row', tag: 'li', bind: { each: 'orders', text: '$item.id', attrs: { 'data-paid': '$item.paid' } } }] } } },
    { op: 'setBind', args: { id: 'greeting', bind: { text: 'user.name' } } },
    { op: 'setStateData', args: { screen: 'orders', state: 'empty', path: 'orders', value: [] } },
    { op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'pay', patch: { attrs: { disabled: true, variant: null }, text: 'Paying…' } } },
    { op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'title', patch: { hidden: true } } },
  ], world).doc;
  assert.equal(print(doc, 'orders').markup, '<ul>\n  <li data-paid>A-1</li>\n  <li>A-2</li>\n</ul>');
  assert.equal(print(doc, 'orders', { state: 'empty' }).markup, '<ul></ul>');
  assert.ok(print(doc, 'checkout').markup.includes('<p>Ada &lt;b&gt;</p>'));
  const busy = print(doc, 'checkout', { state: 'busy' }).markup;
  assert.ok(busy.includes('<ui-button disabled>Paying…</ui-button>') && !busy.includes('<h1>'));
  assert.ok(print(doc, 'checkout', { ids: true }).markup.includes('<ui-button data-node="pay" variant="primary">Pay</ui-button>'));
  doc = apply(doc, { op: 'setBind', args: { id: 'greeting', bind: { text: 'user.nme' } } }, world).doc;
  assert.equal(resolve(doc, 'checkout').problems[0].code, 'binding');
  assert.equal(findings(doc, world).filter((f) => f.code === 'binding' && f.node === 'greeting').length, 2, 'the missing path is an error in the base and in the state');
});
test('B4 one diff format, computed from the two documents: added, removed, moved and changed, by id', () => {
  const a = fixture(), b = applyAll(a, [{ op: 'moveNode', args: { id: 'title', parent: 'checkout', before: 'actions' } }, { op: 'setAttrs', args: { id: 'pay', attrs: { variant: 'quiet' } } }, { op: 'removeNode', args: { id: 'greeting' } }, { op: 'insertTree', args: { parent: 'home', tree: { id: 'new', tag: 'p' } } }, { op: 'setToken', args: { name: '--control-slot-offset', to: '-6px' } }], world).doc, d = diff(a, b);
  assert.deepEqual(d.nodes.moved.map((n) => n.id), ['title']);
  assert.deepEqual(d.nodes.changed, [{ id: 'pay', attrs: { variant: ['primary', 'quiet'] } }]);
  assert.deepEqual([d.nodes.added.map((n) => n.id), d.nodes.removed.map((n) => n.id)], [['new'], ['greeting']]);
  assert.deepEqual(d.tokens, { '--control-slot-offset': [null, '-6px'] });
  assert.equal(size(d), 4); assert.equal(size(diff(a, a)), 0);
});
test('two documents that differ by any one op differ in the diff, both ways: none is silent', () => {
  let ran = 0;
  for (const [name, op] of Object.entries(OPS)) {
    let doc = fixture(); for (const pre of before[name] ?? []) doc = apply(doc, typeof pre === 'string' ? OPS[pre].example : pre, world).doc;
    const next = apply(doc, op.example, world).doc; ran++;
    assert.notDeepEqual(diffLines(diff(doc, next)), [], name); assert.notDeepEqual(diffLines(diff(next, doc)), [], `${name}, back`);
  }
  assert.equal(ran, Object.keys(OPS).length);
});
test('an id both documents hold: a flow that leads elsewhere is changed, an element that is now a text is removed and added; the lines are capped only where asked', () => {
  const flow = (to) => apply(fixture(), { op: 'addFlow', args: { id: 'f', from: 'pay', on: 'click', to } }, world).doc, d = diff(flow('done'), flow('home'));
  assert.deepEqual(d.flows, { added: [], removed: [], changed: [{ id: 'f', to: ['done', 'home'] }] }); assert.deepEqual(diffLines(d), ['~ flow @f to "done" → "home"']); assert.equal(size(d), 1);
  const put = (tree) => apply(fixture(), { op: 'insertTree', args: { parent: 'home', tree } }, world).doc, k = diff(put({ id: 'x', tag: 'p' }), put({ id: 'x', text: 'Hi' }));
  assert.deepEqual([k.nodes.added, k.nodes.removed, k.nodes.changed], [[{ id: 'x', text: 'Hi', parent: 'home' }], [{ id: 'x', tag: 'p', parent: 'home' }], []]);
  const many = diff(fixture(), applyAll(fixture(), Array.from({ length: 50 }, (_, i) => ({ op: 'insertTree', args: { parent: 'home', tree: { id: `n${i}`, tag: 'p' } } })), world).doc);
  assert.equal(diffLines(many).length, 41); assert.equal(diffLines(many, { cap: Infinity }).length, 50);
});
test('tokens and themes: only a constant is an input, written as its default is; a theme is one of the registry', () => {
  const doc = fixture();
  assert.throws(() => apply(doc, { op: 'setToken', args: { name: '--control-height', to: '40px' } }, world), (e) => e.code === 'token' && e.message.includes('derived'));
  assert.throws(() => apply(doc, { op: 'setToken', args: { name: '--control-slot-offset', to: 'big' } }, world), (e) => e.code === 'token');
  assert.throws(() => apply(doc, { op: 'setTheme', args: { id: 'neon' } }, world), (e) => e.code === 'theme' && e.message.includes('glass'));
  assert.equal(apply(doc, { op: 'setTheme', args: { id: 'glass' } }, world).doc.theme.id, 'glass');
});

test('export: a world that names its files (an installed @affine-ui/compose, D225) has the page link those; a world that names none links the repo paths under base', () => {
  const doc = fixture(), links = (html) => [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  const repo = links(page(doc, 'checkout', { base: '/' }, world));
  assert.ok(repo.includes('/tokens/tokens.geometry.css') && repo.includes('/kit/components/button/button.css'), `the repo page links ${repo.join(' ')}`);
  const cdn = 'https://cdn.example/';
  const files = { tokens: (theme) => ['@affine-ui/tokens/geometry.css', ...(theme === 'affine' ? [] : [`@affine-ui/tokens/themes/${theme}.css`])], href: (path) => cdn + path.replace(/^@affine-ui\//, '') };
  const packed = { ...world, files, catalog: { ...world.catalog, components: world.catalog.components.map((e) => ({ ...e, load: e.load && { ...e.load, css: (e.load.css ?? []).map((f) => f.replace(/^kit\//, '@affine-ui/kit/')), define: e.load.define?.replace(/^kit\//, '@affine-ui/kit/') } })) } };
  const got = links(page(doc, 'checkout', { base: '/' }, packed));
  assert.deepEqual(got.filter((h) => !h.startsWith(cdn)), [], 'every address is the world\'s');
  assert.ok(got.includes(`${cdn}tokens/geometry.css`) && got.includes(`${cdn}kit/components/button/button.css`) && got.includes(`${cdn}kit/components/button/button.define.js`), `the packaged page links ${got.join(' ')}`);
  assert.ok(!got.some((h) => h.includes('tokens/tokens.')), 'no repo token file name');
});

test('a state that shows a node takes away the hidden attribute its base gives it, so state set --show is no empty patch (L-506)', () => {
  const doc = applyAll(fixture(), [
    { op: 'insertTree', args: { parent: 'orders', tree: { id: 'none', tag: 'p', attrs: { hidden: true, class: 'note' }, children: [{ id: 'none-text', text: 'No orders yet' }] } } },
    { op: 'setPatch', args: { screen: 'orders', state: 'empty', node: 'none', patch: { hidden: false } } },
  ], world).doc;
  assert.equal(print(doc, 'orders').markup, '<p hidden class="note">No orders yet</p>', 'the base keeps its hidden attribute');
  assert.equal(print(doc, 'orders', { state: 'empty' }).markup, '<p class="note">No orders yet</p>', 'the state that shows it draws it');
  const hiddenAgain = applyAll(doc, [{ op: 'setPatch', args: { screen: 'orders', state: 'empty', node: 'none', patch: { hidden: false, attrs: { hidden: true } } } }], world).doc;
  assert.equal(print(hiddenAgain, 'orders', { state: 'empty' }).markup, '<p class="note" hidden>No orders yet</p>', 'an attribute the patch itself sets is the patch\'s word');
});

test('export: a screen framed by a shell takes the whole page, with no margin on the body; a screen without one keeps the body as it is (L-506)', () => {
  const shell = applyAll(fixture(), [{ op: 'insertTree', args: { parent: 'home', tree: { id: 'app', tag: 'shell-app', children: [{ id: 'main', tag: 'main', children: [{ id: 'hi', tag: 'p', children: [{ id: 'hi-text', text: 'Hi' }] }] }] } } }], world).doc;
  const margin = /<style>body \{ margin: 0; \}<\/style>/;
  assert.match(page(shell, 'home', { base: '/' }, world), margin);
  assert.doesNotMatch(page(shell, 'checkout', { base: '/' }, world), margin);
});

test('export: a pattern\'s script is named for the page\'s own code wherever the pattern is, inside a block too: a block lists patterns it does not wire (L-508, Fable\'s review of L-506)', () => {
  const note = /<!-- pattern scripts a page's own code imports: ([^>]*) -->/;
  const inTranscript = applyAll(fixture(), [{ op: 'insertTree', args: { parent: 'home', tree: { id: 'chat', tag: 'block-transcript', children: [{ id: 'feed', tag: 'ui-list', attrs: { 'data-part': 'feed', 'aria-label': 'Conversation' }, children: [{ id: 'turn', tag: 'article', attrs: { class: 'turn', 'data-from': 'agent', 'aria-label': 'Assistant said' }, children: [{ id: 'turn-body', tag: 'div', attrs: { 'data-part': 'body' }, children: [{ id: 'words', tag: 'div', attrs: { class: 'prose' }, children: [{ id: 'words-p', tag: 'p', children: [{ id: 'words-t', text: 'Hello' }] }] }] }] }] }] } } }], world).doc;
  assert.equal(note.exec(page(inTranscript, 'home', { base: '/' }, world))?.[1], 'kit/core/prose.js', 'block-transcript lists prose and bundles no script of it');
  const inDialog = applyAll(fixture(), [{ op: 'insertTree', args: { parent: 'home', tree: { id: 'share', tag: 'block-dialog', children: [{ id: 'trigger', tag: 'ui-button', attrs: { 'data-part': 'trigger' }, children: [{ id: 'trigger-t', text: 'Share' }] }, { id: 'box', tag: 'dialog', attrs: { class: 'dialog', 'data-part': 'dialog', 'aria-label': 'Share' } }] } } }], world).doc;
  assert.equal(note.exec(page(inDialog, 'home', { base: '/' }, world))?.[1], 'kit/core/dialog.js');
});

test('export: only a shell at the top of the screen frames the page; a shell inside another element is a specimen and the body keeps its margin (L-508)', () => {
  const nested = applyAll(fixture(), [{ op: 'insertTree', args: { parent: 'home', tree: { id: 'box', tag: 'div', children: [{ id: 'app', tag: 'shell-app', children: [{ id: 'main', tag: 'main', children: [{ id: 'hi', tag: 'p', children: [{ id: 'hi-text', text: 'Hi' }] }] }] }] } } }], world).doc;
  assert.doesNotMatch(page(nested, 'home', { base: '/' }, world), /<style>body \{ margin: 0; \}<\/style>/);
});

test('states: a patch that shows a node reads as shown, so the listing says what the state changes (L-508)', async () => {
  const { createSession } = await import('../session.js');
  const s = createSession({ world, caller: 'person', doc: fixture() });
  assert.ok(s.run('state set @checkout busy @title --show -- the heading the base hides')[0].ok);
  assert.match(s.run('states @checkout')[0].text, /@title shown/);
});
