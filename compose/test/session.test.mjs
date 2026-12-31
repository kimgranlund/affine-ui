// The text spelling (A3), transactions with a reason (B2), the policy gate (B3), dry runs (B4), the script and its replay (C1, C2),
// outcomes (C3), self-description (D3) and composition (E1). Each test has a negative control: a line or a fixture the rule must refuse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPS, applyAll } from '../ops.js';
import { parse, spell, split, tokens } from '../spell.js';
import { EDITS, lineFor } from '../commands.js';
import { createSession, TABLE, TOOLS, render } from '../session.js';
import { POLICY, CALLERS, ACTS, decide, SURFACES, CAPABILITIES } from '../policy.js';
import { rowFaults, budgetFaults, freeze } from './rules.mjs';
import { fixture } from './fixture.mjs';
import { loadWorld } from '../doors/world.mjs';

const world = await loadWorld();
/** A source of ids that is the same on every run. */
const counter = () => { let n = 0; return () => (n++ % 1000) / 1000 + 0.0001; };
const session = (caller = 'person', extra = {}) => createSession({ world, caller, surface: caller === 'ci' ? 'ci' : caller === 'agent' ? 'mcp' : 'cli', random: counter(), ...extra });
const CHECKOUT = readFileSync(new URL('./checkout.script.txt', import.meta.url), 'utf8');
const ok = (results) => { for (const r of results) assert.ok(r.ok, `${r.line}: ${r.error?.message}`); return results; };

test('A2, A3 every row is declared whole and every op has a row that spells it; a row with no summary, or an op with no row, is named', () => {
  assert.deepEqual(rowFaults(TABLE, OPS), []);
  const broken = rowFaults([{ name: 'zap', words: ['zap'], effect: 'edit', example: 'zap @x' }], { setAttrs: OPS.setAttrs });
  for (const want of ['zap has no summary', 'zap edits and has no compile', 'no row mirrors the op setAttrs, so it has no text spelling']) assert.ok(broken.includes(want), want);
});
test('A3 round trip: every op\'s example prints as a line that compiles back to exactly that step', () => {
  const ctx = (doc) => ({ doc, world, mint: () => assert.fail('a mirrored line mints nothing'), handles: {} });
  const all = [...Object.values(OPS).map((o) => o.example), { op: 'setBind', args: { id: 'greeting', bind: null } }, { op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'pay', patch: null } }, { op: 'setToken', args: { name: '--control-slot-offset', to: null } }, { op: 'setData', args: { path: 'user' } },
    { op: 'setPatch', args: { screen: 'checkout', state: 'busy', node: 'pay', patch: { attrs: { disabled: true, name: null, 'aria-label': 'Pay now, "please"' }, text: 'a | b ; c -- d', hidden: false } } }, { op: 'setStateData', args: { screen: 'orders', state: 'empty', path: 'orders' } },
    { op: 'setBind', args: { id: 'greeting', bind: { each: 'orders', text: '$item.id', attrs: { value: '$item.total' } } } }, { op: 'setData', args: { path: 'n', value: '36' } }, { op: 'setData', args: { path: 'n', value: 36 } }, { op: 'addFlow', args: { id: 'f', from: 'pay', on: 'change', to: 'checkout', state: 'busy' } }];
  const rich = applyAll(fixture(), [OPS.insertTree.example, OPS.addState.example], world).doc;
  for (const step of all) {
    const line = lineFor(step), p = parse(line, TABLE), row = EDITS.find((r) => r.name === p.command);
    const norm = (s) => JSON.parse(JSON.stringify({ ...s, args: { ...s.args, ...(s.args.before === null ? { before: undefined } : {}) } }));
    assert.deepEqual(row.compile(p.args, ctx(rich)).map(norm), [norm(step)], line);
    assert.equal(spell(p.command, p.args, TABLE), line, 'the line is not canonical');
  }
});
test('A3 negative control: an undeclared flag, key, command or value is refused before anything runs, with a line that works', () => {
  const s = session(); ok(s.run('screen add @home "Home"'));
  const start = s.digest();
  for (const [line, code] of [['add ui-button in @home --force', 'unknown-flag'], ['screen add @x "X" colour=red', 'unknown-key'], ['sett @home a=b', 'unknown-command'], ['screen delete @home', 'unknown-command'], ['add ui-button "Go" in home', 'parse'], ['remove', 'parse'], ['text @home "unclosed', 'parse'], ['add ui-button @b "Go" in @home --caller=person', 'unknown-flag'], ['find @home >> ui-nope', 'no-match']]) {
    const [r] = s.run(line);
    assert.equal(r.ok, false, line); assert.equal(r.error.code, code, `${line}: ${r.error.message}`);
  }
  assert.equal(s.digest(), start); assert.equal(s.history().length, 1);
  assert.ok(s.run('find @home >> ui-nope')[0].error.message.includes('matches nothing in @home, which is empty'), 'an empty match says what the scope holds');
  assert.ok(s.run('add ui-button in @home --force')[0].error.teach.startsWith('add ui-button'));
  assert.deepEqual(tokens('set @a b="c d" +e -f g=1').map((t) => t.kind), ['word', 'id', 'pair', 'on', 'off', 'pair']);
});
test('A4 a set is named by selector and kept in a handle; a handle follows a rename and forgets what was removed', () => {
  const s = session(); ok(s.run(CHECKOUT));
  ok(s.run('find @checkout >> ui-input --as=$inputs'));
  assert.deepEqual(s.handles.inputs, ['email', 'card']);
  ok(s.run('screen rename @checkout "Pay" ; remove @card-field'));
  assert.deepEqual(ok(s.run('find $inputs'))[0].ids, ['email']);
  assert.deepEqual(ok(s.run('find @checkout >> ui-button + @checkout >> ui-input - @email'))[0].ids, ['pay']);
  assert.equal(s.run('set $nobody a=b')[0].error.code, 'unknown-handle');
});
test('B2 a line is one transaction with its reason: many targets are one undo, and a line that fails at its last stage changes nothing', () => {
  const s = session(); ok(s.run(CHECKOUT));
  const before = s.digest(), entries = s.history().length;
  const [r] = ok(s.run('find * >> ui-input | set $_ +readonly -- the review step locks every field'));
  assert.equal(r.diff.nodes.changed.length, 2);
  assert.equal(s.history().length, entries + 1); assert.equal(s.history().at(-1).why, 'the review step locks every field');
  ok(s.run('undo')); assert.equal(s.digest(), before);
  const [bad] = s.run('add ui-button @later "Later" in @form ; set @pay variant=quiet ; set @ghost a=b -- three stages, the last on nothing');
  assert.equal(bad.error.code, 'unknown-id'); assert.equal(s.digest(), before); assert.equal(s.history().length, entries);
  const [invalid] = s.run('set @pay variant=quiet ; set @email colour=red -- the second is no prop');
  assert.equal(invalid.error.code, 'invalid'); assert.equal(invalid.findings[0].node, 'email'); assert.equal(s.digest(), before);
  assert.ok(s.script().includes('# refused (invalid): set @pay variant=quiet ; set @email colour=red'));
});
test('B3 the policy table, cell by cell, and what no caller can talk its way past', () => {
  const want = { person: ['direct', 'direct', 'direct', 'direct', 'direct', 'direct', 'direct'], agent: ['direct', 'direct', 'propose', 'propose', 'refuse', 'refuse', 'direct'], ci: ['direct', 'direct', 'direct', 'direct', 'refuse', 'refuse', 'refuse'] };
  for (const c of CALLERS) assert.deepEqual(ACTS.map((a) => decide(c, a).verdict), want[c], c);
  assert.deepEqual(Object.keys(POLICY), [...CALLERS]);
  assert.equal(decide('root', 'edit').verdict, 'refuse');
  assert.equal(decide('agent', 'edit', { policy: { agent: { edit: 'propose' } } }).verdict, 'propose', 'the table is a setting');
  const s = session('agent');
  ok(s.run(CHECKOUT.split('\n').filter((l) => l.trim() && !l.startsWith('#')).map((l) => (l.includes(' -- ') ? l : `${l} -- from the brief`)).join('\n')));
  const before = s.digest();
  assert.equal(s.run('set @pay variant=quiet')[0].error.code, 'why', 'an agent gives a reason');
  const [p] = s.run('screen remove @done -- tidy');
  assert.equal(p.kind, 'proposed'); assert.equal(s.digest(), before, 'a proposal changes nothing');
  assert.equal(s.run('accept p1')[0].error.code, 'policy'); assert.ok(s.run('accept p1')[0].error.message.includes('ask a person to run: accept p1'));
  assert.equal(s.run('screen remove @done --caller=person -- tidy')[0].error.code, 'unknown-flag');
  assert.equal(s.dispatch('edit', { lines: ['screen remove @done'], why: 'tidy', caller: 'person' }).kind, 'proposed', 'a caller named in the input is not the caller');
  const big = session('agent', { settings: { largeEdit: 1 } }); ok(big.run('screen add @a "A" -- one'));
  assert.equal(big.run('add p @x in @a ; add p @y in @a ; add p @z in @a -- three')[0].kind, 'proposed');
  // a person, on the same script, accepts it
  const person = createSession({ world, caller: 'person', surface: 'cli', script: s.script() });
  assert.equal(person.proposals().length, 2); assert.equal(person.proposals()[0].by, 'agent');
  ok(person.run('accept p1')); assert.equal(person.doc.screens.some((x) => x.id === 'done'), false);
  assert.equal(person.history().at(-1).by, 'agent'); assert.equal(person.run('accept p1')[0].error.code, 'proposal');
  ok(person.run('reject p2')); assert.equal(person.proposals().length, 0);
});
test('B3 undo and redo are a person\'s: an agent\'s is refused by every way in and takes nothing back, and a script that holds an older one still replays (D211)', () => {
  const s = session('agent');
  ok(s.run('screen add @home "Home" -- a page')); ok(s.run('add h1 @t "Hi" in @home -- its title'));
  const before = s.digest();
  for (const r of [s.run('undo')[0], s.run('undo -- my own change')[0], s.run('undo --plan')[0], s.run('redo')[0], s.run('tree ; undo')[0], s.dispatch('edit', { lines: ['undo'], why: 'take it back' }), s.dispatch('plan', { lines: ['undo'] })]) { assert.equal(r.error?.code, 'policy'); assert.match(r.error.message, /a person's to do; make an edit that reverses it, or ask a person to run: (undo|redo)$/); }
  assert.match(s.dispatch('read', { line: 'undo' }).error.message, /for a person to run/);
  for (const topic of ['x\nscreen add @b "B" -- w', 'add ; screen add @b "B" -- w', 'add | undo']) assert.equal(s.dispatch('describe', { topic }).error?.code, 'parse', 'describe reads: a topic runs no line');
  assert.equal(s.digest(), before);
  const person = session('person', { script: s.script() }); ok(person.run('undo')); assert.notEqual(person.digest(), before);
  const old = session('agent', { script: person.script() }); assert.equal(old.digest(), person.digest(), 'the script\'s undo replays');
});

test('B4 a plan keeps nothing and says what the real run does: same diff, no history, no script line, no handle', () => {
  const s = session(); ok(s.run(CHECKOUT));
  const before = { digest: s.digest(), script: s.script(), history: s.history().length, handles: JSON.stringify(s.handles) };
  const line = 'wrap @pay ui-stack @actions ; set @pay variant=quiet -- an actions row';
  const [plan] = ok(s.run(`${line.replace(' -- ', ' --plan -- ')}`)), [viaOption] = ok(s.run(line, { plan: true })), viaTool = s.dispatch('plan', { lines: ['wrap @pay ui-stack @actions', 'set @pay variant=quiet'], why: 'an actions row' });
  ok(s.run('find @checkout >> ui-input --as=$kept', { plan: true }));
  assert.deepEqual({ digest: s.digest(), script: s.script(), history: s.history().length, handles: JSON.stringify(s.handles) }, before);
  assert.equal(plan.kind, 'plan'); assert.equal(plan.would, 'apply');
  const [real] = ok(s.run(line));
  assert.deepEqual(plan.diff, real.diff); assert.deepEqual(viaOption.diff, real.diff); assert.deepEqual(viaTool.diff, real.diff);
  assert.equal(session('agent').run('screen add @a "A" ; screen remove @a --plan -- try')[0].would, 'propose');
});
test('C1, C2 the script replays to the same document on a fresh session, ids and all; one edited line, or a dropped ids line, does not', () => {
  const agent = session('agent');
  ok(agent.run('screen add @home "Home" -- start ; here\nadd ui-stack in @home -- a stack with a minted id\nfind @home >> ui-stack --as=$s\nadd ui-button "Go" in $s -- a button in it'.replace('in $s', `in @${'x'}`)).slice(0, 2));
  const s = session('agent', { settings: { policy: { agent: { history: 'direct' } } } }); // as a script written while an agent could undo
  ok(s.run('screen add @home "Home" -- start\nadd ui-stack in @home -- a stack with a minted id'));
  const stack = s.doc.screens[0].children[0];
  ok(s.run(`add ui-button "Go" in @${stack} variant=primary -- a button in it\nadd ui-button "No" in @${stack} -- another`));
  s.run(`set @${stack} colour=red -- refused, and recorded as a comment`);
  ok(s.run('undo')); ok(s.run('redo')); ok(s.run(`find @home >> ui-button --as=$b`)); ok(s.run('set $b +disabled -- by handle'));
  const script = s.script();
  assert.match(script, /^# affine-ui compose script 1 ops=[0-9a-f]{16} commands=[0-9a-f]{16}\n/);
  assert.ok(script.includes('# by agent') && script.includes('# ids ') && script.includes('# refused (invalid)'));
  const fresh = createSession({ world, caller: 'ci', surface: 'ci', script });
  assert.equal(fresh.digest(), s.digest()); assert.deepEqual(fresh.doc, s.doc); assert.equal(fresh.script(), script, 'a replayed script is the script');
  assert.deepEqual(fresh.history().map((h) => h.by), s.history().map((h) => h.by));
  assert.notEqual(createSession({ world, script: script.replace('variant=primary', 'variant=quiet') }).digest(), s.digest(), 'an edited line replayed to the same document');
  assert.notEqual(createSession({ world, script: script.split('\n').filter((l) => !l.startsWith('# ids')).join('\n') }).digest(), s.digest(), 'the ids lines are not what makes the ids');
  assert.equal(createSession({ world, script: script.replace(/ops=\w+/, 'ops=0000000000000000') }).notes.length, 1, 'a script made under other ops says so');
});
test('C3 outcomes: the checkout script is judged on the document it leaves, and a wrong script fails the same assertions', () => {
  /** What a checkout must have, whatever lines made it. */
  const faults = (s) => {
    const out = [], doc = s.doc, tags = (screen) => Object.values(doc.nodes).filter((n) => n.tag && ok(s.run(`find @${screen} >> *`))[0].ids.includes(n.id));
    if (doc.screens.map((x) => x.id).join() !== 'checkout,done') out.push('screens');
    if (tags('checkout').filter((n) => n.tag === 'ui-button' && n.attrs.variant === 'primary').length !== 1) out.push('one primary action');
    if (tags('checkout').filter((n) => n.tag === 'ui-field').some((f) => !f.attrs.label)) out.push('every field labelled');
    if (!Object.values(doc.flows).some((f) => f.from === 'pay' && f.to === 'done')) out.push('paying leads to done');
    if (!Object.hasOwn(doc.screens[0].states, 'declined')) out.push('a declined state');
    if (s.findings().some((f) => f.severity === 'error')) out.push('valid in every state');
    if (!ok(s.run('show @checkout state=declined'))[0].text.includes('Your card was declined')) out.push('the declined state says so');
    return out;
  };
  const good = session(); ok(good.run(CHECKOUT)); assert.deepEqual(faults(good), []);
  const other = session(); ok(other.run(CHECKOUT.replace('add ui-button @pay "Pay $40" in @form variant=primary type=submit', 'markup "<ui-button data-node=\\"pay\\" variant=\\"primary\\" type=\\"submit\\">Pay now</ui-button>" in @form'))); assert.deepEqual(faults(other), [], 'another way to the same outcome passes');
  const wrong = session(); wrong.run(CHECKOUT.replace('variant=primary type=submit', 'type=submit').replace(/^flow add .*$/m, ''));
  assert.deepEqual(faults(wrong), ['one primary action', 'paying leads to done']);
  const used = new Set(good.history().flatMap((h) => h.steps.map((l) => parse(l, TABLE).command)));
  for (const need of ['screen add', 'insert', 'set', 'state add', 'state set', 'flow add', 'data set', 'bind']) assert.ok(used.has(need), `the script runs no ${need}`);
});
test('reads read: every read row\'s example leaves the digest as it was, and the tools mark reads safe', () => {
  const s = session(); ok(s.run(CHECKOUT)); ok(s.run('token set control-slot-offset -6px ; find @checkout >> ui-button --as=$main'));
  freeze(s.doc);
  const before = s.digest();
  for (const row of TABLE.filter((r) => r.effect === 'read')) { const [r] = s.run(row.example.replace('state=error', 'state=declined').replace('orders.0', 'cart')); assert.ok(r.ok, `${row.example}: ${r.error?.message}`); assert.equal(s.digest(), before, row.name); assert.ok(r.text.length > 0, row.name); }
  assert.deepEqual(TOOLS.map((t) => [t.name, t.annotations.readOnlyHint]), [['describe', true], ['read', true], ['plan', true], ['edit', false]]);
  assert.equal(s.dispatch('read', { line: 'set @pay variant=quiet' }).error.code, 'read-only');
  assert.equal(s.dispatch('read', { line: 'tree ; undo' }).error.code, 'read-only');
  assert.equal(s.dispatch('edit', { lines: ['set @pay variant=quiet -- sneaked'], why: 'x' }).error.code, 'parse');
  assert.equal(s.digest(), before);
});
test('D1 every surface gives every capability a value, and a command that needs what the surface lacks is refused before it starts', () => {
  for (const [name, caps] of Object.entries(SURFACES)) assert.deepEqual(Object.keys(caps), [...CAPABILITIES], name);
  const bare = createSession({});
  const [r] = bare.run('check');
  assert.equal(r.error.code, 'needs'); assert.ok(r.error.message.includes('cli') && r.error.message.includes('catalog'));
  assert.ok(bare.run('screen add @a "A"')[0].ok, 'the bare kernel still edits');
});
test('D3 the model\'s prompt stays small: the index and each tool description are inside their budgets and hold no example', () => {
  const s = session(), index = s.dispatch('describe', {}).text;
  assert.deepEqual(budgetFaults(TOOLS, index), []);
  assert.equal(budgetFaults([{ name: 'x', description: 'Do it, as in: add @save "Save"' }], 'y'.repeat(7000)).length, 2);
  for (const row of TABLE) assert.ok(index.includes(`${row.words.join(' ')}: `), row.name);
  assert.ok(s.dispatch('describe', { topic: 'state set' }).text.includes('example: state set'));
  assert.ok(s.dispatch('describe', { topic: 'state' }).text.includes('state clear'));
  assert.ok(s.dispatch('describe', { topic: 'ui-button' }).text.includes('variant: default | primary | quiet | text'));
  assert.ok(s.dispatch('describe', { topic: 'dialog.dialog' }).text.startsWith('dialog.dialog: '));
  assert.equal(s.dispatch('describe', { topic: 'ui-nope' }).error.code, 'describe');
});
test('E1 composition: a why holding | and ; stays whole, a pipe hands ids not text, and two writes in one pipeline are refused first', () => {
  assert.deepEqual(split('find @a >> p | set $_ a="x | y ; z" ; text @t "p -- q" -- because a | b ; c'), { stages: [{ text: 'find @a >> p', pipe: false }, { text: 'set $_ a="x | y ; z"', pipe: true }, { text: 'text @t "p -- q"', pipe: false }], why: 'because a | b ; c' });
  const s = session(); ok(s.run(CHECKOUT));
  const before = s.digest();
  assert.equal(s.run('set @pay variant=quiet | set $_ +disabled')[0].error.code, 'pipe');
  assert.equal(s.run('tree | set $_ +disabled')[0].error.code, 'pipe');
  assert.equal(s.digest(), before);
  const [r] = ok(s.run('find @checkout >> ui-field | wrap $_ ui-stack @fields -- the fields as one group'));
  assert.deepEqual(s.doc.nodes.fields.children, ['email-field', 'card-field']); assert.equal(r.kind, 'applied');
});
test('the compound commands arrive as primitive steps: markup, wrap, unwrap, duplicate, text, a2ui, screen duplicate', () => {
  const s = session(); ok(s.run(CHECKOUT));
  const start = s.digest();
  const lines = ['duplicate @email-field @email-2 ; set @email-2 label="Confirm email"', 'wrap @email-field + @email-2 ui-stack @emails', 'unwrap @emails', 'text @pay "Pay"', 'a2ui {"component":"Button","child":{"component":"Text","text":"Back"}} before @pay', 'screen duplicate @checkout @checkout-b "Checkout B"', 'move @email-2 before @email-field', 'retag @thanks h2'];
  for (const line of lines) { const [r] = ok(s.run(line)); for (const step of r.steps) assert.ok(Object.hasOwn(OPS, step.op), step.op); }
  assert.equal(s.doc.screens.find((x) => x.id === 'checkout-b').children.length, s.doc.screens.find((x) => x.id === 'checkout').children.length);
  assert.ok(Object.hasOwn(s.doc.screens.find((x) => x.id === 'checkout-b').states, 'declined'));
  assert.equal(Object.values(s.doc.flows).filter((f) => f.to === 'done').length, 2, 'the copy\'s pay button leads to done too');
  for (let i = 0; i < lines.length; i++) ok(s.run('undo'));
  assert.equal(s.digest(), start, 'eight undos give the document back');
  const round = session(); ok(round.run('screen add @copy "Copy"')); ok(round.run(`markup ${JSON.stringify(s.run('show @checkout --ids')[0].text)} in @copy`));
  assert.equal(round.run('show @copy --ids')[0].text, s.run('show @checkout --ids')[0].text, 'a printed screen imports to the same ids and prints the same');
  assert.equal(render(s.run('text @form "x"')[0]).includes('try: text @'), true);
});

test('state set\'s example, the one describe teaches, is a line the kit accepts on a screen in that state (L-507: an agent copied +invalid and the kit refused it)', () => {
  const row = TABLE.find((r) => r.name === 'state set'), s = createSession({ world, caller: 'agent', doc: fixture() });
  const [, , , state] = row.example.split(' ');
  assert.ok(s.run(`state add @checkout ${state} -- the example's state`)[0].ok);
  const [r] = s.run(`${row.example.split(' -- ')[0]} -- the example as taught`);
  assert.ok(r.ok, `${row.example}: ${r.error?.message}`);
});

test('field add: a kind of answer makes its control in a labelled field, inside a form before its actions; the kinds, options and help are held (L-510, Kim\'s pick 2026-12-18)', () => {
  const s = createSession({ world, caller: 'person', surface: 'ci' }), ok = (line) => { const [r] = s.run(line); assert.ok(r.ok, `${line}: ${r.error?.message}`); };
  ok('screen add @home "Home"'); ok('form add @signup "Create your account" in @home submit="Sign up"');
  const kinds = { text: 'ui-input', email: 'ui-input', url: 'ui-input', tel: 'ui-input', search: 'ui-input', password: 'input', number: 'ui-number', long: 'ui-textarea', date: 'ui-date-picker', code: 'ui-otp', file: 'ui-upload', choice: 'ui-select', 'one-of': 'ui-radio-group', yes: 'ui-checkbox', toggle: 'ui-switch' };
  for (const [kind, tag] of Object.entries(kinds)) {
    ok(`field add ${kind} @f-${kind} "A ${kind}" in @signup${['choice', 'one-of'].includes(kind) ? ' options="Small,Team plan"' : ''}`);
    const n = s.doc.nodes[`f-${kind}`], host = s.doc.nodes[n.parent];
    assert.equal(n.tag, tag, kind); assert.equal(n.attrs.name, `f-${kind}`);
    if (['yes', 'toggle'].includes(kind)) assert.equal(n.parent, 'signup', `${kind} is its own label`); else assert.deepEqual([host.tag, host.attrs.label], ['ui-field', `A ${kind}`]);
  }
  assert.equal(s.doc.nodes['f-email'].attrs.type, 'email'); assert.equal(s.doc.nodes['f-text'].attrs.type, undefined);
  assert.deepEqual([s.doc.nodes['f-password'].attrs.class, s.doc.nodes['f-password'].attrs.type], ['password', 'password'], 'a password is the pattern: a native input');
  assert.deepEqual(s.doc.nodes.signup.children.at(-1), 'signup-actions', 'every field went before the actions');
  assert.match(s.run('show @f-choice')[0].text, /<ui-option value="team-plan">Team plan<\/ui-option>/);
  assert.match(s.run('show @f-one-of')[0].text, /<ui-radio value="small">Small<\/ui-radio>/);
  assert.match(s.run('show @signup-actions')[0].text, /<ui-button type="submit" variant="primary">Sign up<\/ui-button>/);
  const code = (line) => s.run(line)[0].error?.code;
  assert.equal(code('field add colour @c "Colour" in @signup'), 'field');
  assert.match(s.run('field add colour @c "Colour" in @signup')[0].error.message, /the kinds are text, email/);
  assert.equal(code('field add choice @c "C" in @signup'), 'field', 'a choice needs options');
  assert.equal(code('field add text @t "T" in @signup options="A,B"'), 'field', 'a text field takes none');
  assert.equal(code('field add yes @y "Y" in @signup help="no"'), 'field', 'a checkbox has no help');
  assert.equal(code('field add text @f-text "Again" in @signup'), 'id-taken');
  assert.equal(code('form add @signup "Again" in @home'), 'id-taken');
  assert.equal(code('form add @blank "  " in @home'), 'form', 'a form with no name, and a submit with no words (the review of L-510)');
  assert.equal(code('form add @blank "Blank" in @home submit=" "'), 'form', 'a submit with no words');
  ok('field add text @last "Last" after @signup-actions'); assert.equal(s.doc.nodes.signup.children.at(-1), 'last-field', 'a place said is kept');
  ok('field add choice @season "Season" in @signup options="Été,Hiver,夏,冬,C++,C#"');
  const vals = [...s.run('show @season')[0].text.matchAll(/value="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(vals, ['été', 'hiver', '夏', '冬', 'c', 'c-2'], 'an option keeps its words in any script, and no two share a value (the review of L-510)');
});

test('form add --narrow marks the form narrow and the script keeps it; without the flag a line makes the document it always made', () => {
  const start = () => createSession({ world, caller: 'person', surface: 'ci' }), all = (s, text) => { for (const r of s.run(text)) assert.ok(r.ok, `${r.line}: ${r.error?.message}`); };
  const s = start(); all(s, 'screen add @in "Sign in"\nform add @f "Sign in" in @in --narrow -- a few short answers\nfield add email @mail "Email" in @f');
  assert.equal(s.doc.nodes.f.attrs['data-width'], 'narrow');
  assert.match(s.script(), /form add @f .*--narrow/);
  const again = createSession({ world, caller: 'person', surface: 'ci', script: s.script() });
  assert.deepEqual([again.digest(), again.doc.nodes.f.attrs['data-width']], [s.digest(), 'narrow'], 'the script replays to the same document');
  const plain = start(); all(plain, 'screen add @in "Sign in"\nform add @f "Sign in" in @in');
  assert.deepEqual(plain.doc.nodes.f.attrs, { class: 'form', 'aria-label': 'Sign in' }, 'a design saved before the flag must replay to its own digest');
  all(plain, 'set @f data-width=narrow'); assert.equal(plain.doc.nodes.f.attrs['data-width'], 'narrow', 'a form that exists is made narrow by set');
});

test('field add: an author\'s class joins the pattern\'s, so a password field keeps its look; a kind with no pattern keeps the class as given (the after-merge audit of PR 54)', () => {
  const s = createSession({ world, caller: 'person', surface: 'ci' }), ok = (line) => { const [r] = s.run(line); assert.ok(r.ok, `${line}: ${r.error?.message}`); };
  ok('screen add @home "Home"'); ok('form add @signup "Create your account" in @home');
  ok('field add password @pw2 "Again" in @signup class="wide"');
  assert.equal(s.doc.nodes.pw2.attrs.class, 'password wide');
  assert.match(s.run('show @pw2')[0].text, /<input class="password wide"/);
  ok('field add password @pw3 "Third" in @signup class="password"');
  assert.equal(s.doc.nodes.pw3.attrs.class, 'password', 'the pattern\'s class once');
  ok('field add text @t "Text" in @signup class="wide"');
  assert.equal(s.doc.nodes.t.attrs.class, 'wide');
});

test('layout app: a screen framed as an app keeps what it held in main, one undo takes the frame away, and a framed screen is refused (L-510)', () => {
  const s = createSession({ world, caller: 'person', surface: 'ci' }), ok = (line) => { const [r] = s.run(line); assert.ok(r.ok, `${line}: ${r.error?.message}`); };
  ok('screen add @orders "Orders"'); ok('add p @hello "Hello" in @orders'); ok('add ui-button @go "Go" in @orders');
  const before = s.digest();
  ok('layout app @orders --sidebar -- the frame');
  assert.deepEqual(s.doc.screens[0].children, ['orders-app']);
  assert.deepEqual(s.doc.nodes['orders-app'].children, ['orders-sidebar', 'orders-header', 'orders-main']);
  assert.deepEqual(s.doc.nodes['orders-main'].children, ['hello', 'go']);
  assert.match(s.run('show @orders-header')[0].text, /<h1>Orders<\/h1>/);
  assert.equal(s.run('layout app @orders')[0].error?.code, 'layout');
  ok('undo'); assert.equal(s.digest(), before);
  ok('layout app @orders title="All orders"');
  assert.deepEqual(s.doc.nodes['orders-app'].children, ['orders-header', 'orders-main'], 'no sidebar unless asked');
  assert.match(s.run('show @orders-header')[0].text, /All orders/);
  assert.match(s.run('export @orders base=/')[0].text, /<style>body \{ margin: 0; \}<\/style>/, 'the frame is a page\'s');
  ok('screen add @plain "Plain"'); ok('add main @own in @plain'); ok('add header @top in @plain');
  const nested = s.run('layout app @plain')[0];
  assert.deepEqual([nested.error?.code, nested.error?.teach], ['layout', 'unwrap @own ; layout app @plain -- the frame\'s own main'], 'a screen\'s own main would sit inside the frame\'s (the review of L-510)');
  ok('remove @own'); assert.equal(s.run('layout app @plain')[0].error?.code, 'layout', 'a header of its own too');
  ok('screen remove @plain');
  const replay = createSession({ world, caller: 'person', surface: 'ci', script: s.script() });
  assert.equal(replay.digest(), s.digest(), 'the script replays to the same document');
});

test('field add and layout app: a part id an earlier stage of the same line took is minted, recorded in the script, and replays to the same document; a blank label or title is refused (L-512)', () => {
  const s = createSession({ world, caller: 'person', surface: 'ci' }), ok = (line) => { const [r] = s.run(line); assert.ok(r.ok, `${line}: ${r.error?.message}`); };
  ok('screen add @home "Home"');
  ok('add div @e-field in @home ; field add text @e "E" in @home');
  const field = s.doc.nodes.e.parent;
  assert.notEqual(field, 'e-field', 'the wanted id was taken by the first stage'); assert.equal(s.doc.nodes[field].tag, 'ui-field');
  ok('screen add @h "H"'); ok('add div @h-app in @h ; add div @h-main in @h ; layout app @h');
  assert.ok(!['h-app', 'h-main'].includes(s.doc.screens.find((x) => x.id === 'h').children[0]), 'the frame took minted ids');
  let n = 0; const replay = createSession({ world, caller: 'person', surface: 'ci', script: s.script(), random: () => (n++ % 97) / 97 });
  assert.equal(replay.digest(), s.digest(), 'the script records the minted ids');
  assert.equal(s.run('form add @x "  " in @home submit="Go"')[0].error?.code, 'form');
  assert.equal(s.run('layout app @home title="  "')[0].error?.code, 'layout');
});
