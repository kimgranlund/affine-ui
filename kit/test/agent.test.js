// The agent bridge in kit/core/agent.js, on fixture elements built with proposeChange and static agent (no kit control needs it yet).
import { stage, eq, test, mount, wait } from './harness.js';
import { UIElement, define } from '../core/element.js';
import { BEFORECHANGE } from '../core/change.js';
import { createAgent, agentTools, registerTools } from '../core/agent.js';

class TestAgentField extends UIElement {
  static props = { value: String, placeholder: String, required: Boolean, disabled: Boolean, readonly: Boolean };
  static agent = { component: 'input', key: 'value', state: ['placeholder', 'required'], actions: ['setValue', 'clear'] };
  connected() { this.effect(() => { this.dataset.echo = this.value; }); }
  setValue(v) { return this.proposeChange('value', v, { reason: 'imperative' }); }
  clear() { return this.proposeChange('value', '', { reason: 'imperative' }); }
}
define('test-agent-field', TestAgentField);

class TestAgentList extends UIElement {
  static props = { value: String, open: Boolean, required: Boolean };
  static agent = { component: 'select', key: 'value', state: ['open', 'required'], actions: ['setValue', 'setOpen'], items: 'options' };
  options() { return (this.getAttribute('items') ?? '').split('|').filter(Boolean).map((t) => ({ value: t.toLowerCase().replace(/\W+/g, '-'), label: t })); }
  setValue(v) {
    const item = this.options().find((i) => i.value === v || i.label.toLowerCase() === String(v).toLowerCase());
    if (!item) throw new Error(`No item ${v}`);
    return this.proposeChange('value', item.value, { reason: 'imperative' });
  }
  setOpen(open) { this.open = !!open; }
}
define('test-agent-list', TestAgentList);

class TestAgentRange extends UIElement {
  static props = { value: Number };
  static agent = { component: 'slider', key: 'value', actions: ['setValue'], commits: ['value'] };
  setValue(v) { return this.proposeChange('value', v, { reason: 'imperative' }); }
  /** A drag as the slider does one: each move a change announced as input, then change at release. */
  drag(values) {
    for (const v of values) this.proposeChange('value', v, { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'pen' }), announce: 'input' });
    this.announce('change');
  }
}
define('test-agent-range', TestAgentRange);

class TestAgentToggle extends UIElement {
  static props = { checked: Boolean };
  static agent = { component: 'checkbox', key: 'checked', actions: ['toggle'] };
  connected() { this.listen(this, 'click', (event) => this.proposeChange('checked', !this.checked, { reason: 'press', event })); }
  toggle() { return this.proposeChange('checked', !this.checked, { reason: 'imperative' }); }
}
define('test-agent-toggle', TestAgentToggle);

class TestAgentButton extends UIElement {
  static props = { disabled: Boolean };
  static agent = { component: 'button', actions: ['press'] };
  press() { this.presses = (this.presses ?? 0) + 1; this.dispatchEvent(new CustomEvent('pressed', { bubbles: true })); }
}
define('test-agent-button', TestAgentButton);

class TestAgentBox extends UIElement {
  static agent = { component: 'box', actions: [] };
}
define('test-agent-box', TestAgentBox);

class TestAgentSecretField extends UIElement {
  static props = { value: String };
  static agent = { component: 'input', key: 'value', state: ['errors'], actions: ['setValue', 'check', 'echo'] };
  get errors() { return this.value ? [`"${this.value}" is too short`] : undefined; }
  setValue(v) { return this.proposeChange('value', v, { reason: 'imperative' }); }
  check() { throw new Error(`"${this.value}" is not a valid value`); }
  echo() { return this.value; }
}
define('test-agent-secret', TestAgentSecretField);

/** An action whose work ends later: a hold of 40 ms that writes a marker. */
class TestAgentHeld extends UIElement {
  static props = { value: String };
  static agent = { component: 'input', key: 'value', actions: ['setValue'] };
  setValue(v) {
    const ok = this.proposeChange('value', v, { reason: 'imperative' });
    this.hold(new Promise((r) => setTimeout(r, 40)).then(() => { this.dataset.late = v; }));
    return ok;
  }
}
define('test-agent-held', TestAgentHeld);

class TestAgentLeaky extends UIElement {
  static agent = { component: 'button', actions: ['press'] };
  press() { throw new Error('leaked hunter2'); }
}
define('test-agent-leaky', TestAgentLeaky);

const field = (label, attrs = '') => `<test-agent-field aria-label="${label}" ${attrs}></test-agent-field>`;
const refRe = /^c\d+$/;
const thrown = async (fn) => { try { await fn(); return null; } catch (e) { return e.message; } };

await test('agent: agentTools has UI SDK\'s tool names and input schemas (vercel-labs/ui 8060d16, page/agent/agent.ts), with descriptions of its own', async () => {
  // A literal copy of their schemas: never derived from agent.js.
  const theirs = [
    { name: 'snapshot', inputSchema: { type: 'object', properties: {} } },
    { name: 'act', inputSchema: { type: 'object', properties: { steps: { type: 'array', items: { type: 'object', properties: { ref: { type: 'string' }, action: { type: 'string' }, args: { type: 'array', items: {} } }, required: ['ref', 'action'] } } }, required: ['steps'] } },
    { name: 'query', inputSchema: { type: 'object', properties: { text: { type: 'string' }, within: { type: 'string' }, kind: { type: 'string' } } } },
  ];
  eq(agentTools.map(({ name, inputSchema }) => ({ name, inputSchema })), theirs, 'names and schemas');
  eq(agentTools.map((t) => Object.keys(t)), [['name', 'description', 'inputSchema'], ['name', 'description', 'inputSchema'], ['name', 'description', 'inputSchema']], 'keys');
  eq(agentTools.every((t) => typeof t.description === 'string' && t.description.length > 80 && !t.description.includes('accordion')), true, 'own descriptions');
});

await test('agent: snapshot lists listed elements in document order, with UI SDK\'s keys in its order; disabled or read-only take no action', async () => {
  await mount(`<div>${field('Email', 'value="a@b.c" placeholder="you@here" required')}<span></span>
    <test-agent-list aria-label="Plan" items="Free|Pro|Team"></test-agent-list>
    <test-agent-list aria-label="Big" items="${Array.from({ length: 11 }, (_, i) => `I${i}`).join('|')}"></test-agent-list>
    ${field('Off', 'disabled')}${field('Fixed', 'readonly value="x"')}<span id="lab">Labelled</span><test-agent-toggle aria-labelledby="lab"></test-agent-toggle></div>`);
  const agent = createAgent();
  const s = agent.snapshot();
  eq(s.map((c) => c.label), ['Email', 'Plan', 'Big', 'Off', 'Fixed', 'Labelled'], 'order and labels (aria-label, aria-labelledby)');
  eq(s.every((c) => refRe.test(c.ref)), true, 'refs');
  const strip = ({ ref, ...rest }) => rest;
  eq(strip(s[0]), { component: 'input', actions: ['setValue', 'clear'], label: 'Email', value: 'a@b.c', placeholder: 'you@here', required: true }, 'a field');
  eq(Object.keys(s[0]), ['ref', 'component', 'actions', 'label', 'value', 'placeholder', 'required'], 'key order');
  eq(strip(s[1]), { component: 'select', actions: ['setValue', 'setOpen'], label: 'Plan', value: '', open: false, items: [{ value: 'free', label: 'Free' }, { value: 'pro', label: 'Pro' }, { value: 'team', label: 'Team' }] }, 'a list: open always, items when few');
  eq('items' in s[2], false, 'eleven items are not listed');
  eq([s[3].actions, s[3].disabled, s[4].actions, s[4].disabled], [[], true, [], true], 'disabled and read-only');
  eq(strip(s[5]), { component: 'checkbox', actions: ['toggle'], label: 'Labelled', checked: false }, 'a toggle');
});

await test('agent: past 100 components snapshot keeps the open ones, fills up in order and ends with the more entry', async () => {
  await mount(`<div>${Array.from({ length: 105 }, (_, i) => field(`F${i}`)).join('')}<test-agent-list aria-label="Late" open items="A"></test-agent-list></div>`);
  const s = createAgent().snapshot();
  eq(s.length, 101, 'length');
  eq(s.at(-1), { ref: 'more', component: 'more', more: 6, use: 'query', actions: [] }, 'the more entry');
  eq([s[98].label, s[99].label], ['F98', 'Late'], 'the open list kept, in its place');
});

await test('agent: a limit option bounds snapshot, query and act\'s values; Infinity lists all; a bad one throws a TypeError naming it', async () => {
  const host = await mount(`<div>${Array.from({ length: 5 }, (_, i) => field(`G${i}`)).join('')}<test-agent-list aria-label="Open" open items="A"></test-agent-list></div>`);
  const agent = createAgent({ limit: 3 });
  const s = agent.snapshot();
  eq(s.map((c) => c.label ?? c.component), ['G0', 'G1', 'Open', 'more'], 'the open one kept, the rest in order');
  eq(s.at(-1), { ref: 'more', component: 'more', more: 3, use: 'query', actions: [] }, 'the more entry counts the rest');
  const q = await agent.query({ kind: 'input' });
  eq([q.length, q.at(-1).component, q.at(-1).more], [4, 'more', 2], 'query: three and the more entry');
  const r = await agent.act({ steps: [{ ref: 'G0', action: 'setValue', args: ['x'] }] });
  eq([Object.keys(r.values).length, r.values.more], [4, 2], 'values: three and more');
  const all = createAgent({ limit: Infinity });
  eq([all.snapshot().length, (await all.query({ kind: 'input' })).length], [6, 5], 'Infinity lists all');
  eq(createAgent().snapshot().length, 6, 'the default is unchanged');
  for (const bad of [0, -1, 1.5, NaN, '3', null, 'Infinity']) {
    let thrown;
    try { createAgent({ limit: bad }); } catch (e) { thrown = e; }
    eq([thrown instanceof TypeError, String(thrown?.message).includes('limit')], [true, true], `limit ${String(bad)} throws`);
  }
  host.remove();
});

await test('agent: data-agent-hidden is never listed, queried, acted on or reported', async () => {
  const host = await mount(`<div>${field('Shown')}<section data-agent-hidden>${field('Secret plan')}<test-agent-list aria-label="Inner" items="Zed"></test-agent-list></section></div>`);
  const inner = host.querySelector('section test-agent-field');
  const agent = createAgent();
  eq(agent.snapshot().map((c) => c.label), ['Shown'], 'snapshot');
  eq(await agent.query({ text: 'plan' }), [], 'query by label');
  eq(await agent.query({ text: 'zed' }), [], 'query by item');
  eq(await agent.query({ kind: 'select' }), [], 'query by kind');
  const r = await agent.act({ steps: [{ ref: 'Secret plan', action: 'setValue', args: ['x'] }] });
  eq([r.ok, r.error.message, inner.value], [false, '"Secret plan" isn\'t open to agents here. Ask the person.', ''], 'act by label');
  const heard = [];
  const off = agent.subscribe((c) => heard.push(c));
  inner.setValue('y');
  await wait(0);
  off();
  eq(heard, [], 'subscribe');
  host.querySelector('section').removeAttribute('data-agent-hidden');
  const ref = agent.snapshot()[1].ref;
  host.querySelector('section').setAttribute('data-agent-hidden', '');
  const byRef = await agent.act({ steps: [{ ref, action: 'setValue', args: ['z'] }] });
  eq([byRef.ok, byRef.error.message, inner.value], [false, `"${ref}" isn't open to agents here. Ask the person.`, 'y'], 'act by a ref seen before it was hidden');
});

await test('agent: data-agent-secret and a password or one-time-code autocomplete read "[redacted]"; acting is still allowed', async () => {
  const host = await mount(`<div>${field('Token', 'data-agent-secret value="abc"')}${field('Pass', 'autocomplete="current-password"')}${field('Code', 'type="one-time-code" value="1"')}
    <div data-agent-secret><test-agent-list aria-label="Card" items="Visa|Amex" value="visa"></test-agent-list></div></div>`);
  const agent = createAgent();
  const s = agent.snapshot();
  eq(s.map((c) => c.value), ['[redacted]', '', '[redacted]', '[redacted]'], 'values: an empty one stays empty');
  eq(s[3].items.map((i) => i.label), ['[redacted]', '[redacted]'], 'item labels');
  const heard = [];
  const off = agent.subscribe((c) => heard.push([c.value, c.previous]));
  const r = await agent.act({ steps: [{ ref: s[1].ref, action: 'setValue', args: ['hunter2'] }] });
  off();
  eq([r.ok, host.children[1].value], [true, 'hunter2'], 'acted');
  eq(r.steps[0].changes, [{ component: 'input', label: 'Pass', key: 'value', value: '[redacted]' }], 'changes');
  eq(r.values[`${s[1].ref} Pass`], '[redacted]', 'values');
  eq(heard, [['[redacted]', '[redacted]']], 'subscribe');
});

await test('agent: data-agent-confirm needs allow; a no, an app refusal, a yes', async () => {
  const host = await mount(`<div data-agent-confirm="Deletes the project">${field('Name')}<test-agent-box aria-label="Danger"><test-agent-button>Delete</test-agent-button></test-agent-box></div>${field('Plain')}`);
  const el = host.firstElementChild;
  const box = host.querySelector('test-agent-box');
  eq(createAgent().snapshot()[0].confirm, 'Deletes the project', 'snapshot shows it');
  let r = await createAgent().act({ steps: [{ ref: 'Name', action: 'setValue', args: ['x'] }] });
  eq([r.ok, r.error, el.value], [false, { step: 0, message: 'Needs a person: "Deletes the project". Ask them to make this change themselves.' }, ''], 'no allow');
  r = await createAgent().act({ steps: [{ ref: 'Danger', action: 'press', args: ['Delete'] }] });
  eq(r.error.message, 'Needs a person: "Deletes the project". Ask them to press "Delete" themselves.', 'a press');
  const asked = [];
  r = await createAgent({ allow: (step) => { asked.push(step); return false; } }).act({ steps: [{ ref: 'Name', action: 'setValue', args: ['x'] }] });
  eq([r.error.message, el.value], ['The person said no to "Deletes the project".', ''], 'a no');
  eq(Object.keys(asked[0]), ['ref', 'component', 'label', 'action', 'args', 'confirm'], 'allow gets the step');
  eq([asked[0].component, asked[0].label, asked[0].action, asked[0].args, asked[0].confirm], ['input', 'Name', 'setValue', ['x'], 'Deletes the project'], 'its fields');
  r = await createAgent({ allow: () => false }).act({ steps: [{ ref: 'Plain', action: 'setValue', args: ['x'] }] });
  eq(r.error.message, `The app refused setValue on ${createAgent().snapshot()[2].ref}.`, 'allow is asked for every step: a no without confirm');
  r = await createAgent({ allow: async () => true }).act({ steps: [{ ref: 'Name', action: 'setValue', args: ['x'] }, { ref: 'Danger', action: 'press', args: ['Delete'] }] });
  eq([r.ok, el.value, box.firstElementChild.presses], [true, 'x', 1], 'a yes');
});

await test('agent: no answer within timeout fails the step; aborting act\'s signal cancels it', async () => {
  const el = await mount(field('Slow'));
  const never = () => new Promise(() => {});
  let r = await createAgent({ allow: never, timeout: 50 }).act({ steps: [{ ref: 'Slow', action: 'setValue', args: ['x'] }] });
  eq([r.ok, /^No answer to setValue on c\d+ in 0 seconds\.$/.test(r.error.message), el.value], [false, true, ''], 'timeout');
  let signalled = null;
  const controller = new AbortController();
  const running = createAgent({ allow: (_, { signal }) => { signalled = signal; return never(); } }).act({ steps: [{ ref: 'Slow', action: 'setValue', args: ['x'] }, { ref: 'Slow', action: 'clear' }] }, { signal: controller.signal });
  await wait(10);
  controller.abort();
  r = await running;
  eq([r.ok, /^setValue on c\d+ was cancelled\.$/.test(r.error.message), r.error.step, r.steps, el.value, signalled.aborted], [false, true, 0, [], '', true], 'aborted while waiting: allow\'s signal aborts too');
  r = await createAgent().act({ steps: [{ ref: 'Slow', action: 'setValue', args: ['x'] }] }, { signal: AbortSignal.abort() });
  eq([r.error, el.value], [{ step: 0, message: 'setValue on Slow was cancelled.' }, ''], 'aborted before');
});

await test('agent: a ref is minted once per element, shared, kept across moves and re-adding, never reused; a removed one is gone', async () => {
  const host = await mount(`<div>${field('A')}${field('B')}</div><div></div>`);
  const [a, b] = host.children;
  const one = createAgent(), two = createAgent();
  const first = one.snapshot().map((c) => c.ref);
  eq(two.snapshot().map((c) => c.ref), first, 'two agents');
  eq(one.snapshot().map((c) => c.ref), first, 'again');
  host.nextElementSibling.append(a);
  eq(one.snapshot().map((c) => c.ref), [first[1], first[0]], 'moved: document order, same refs');
  a.remove();
  const r = await one.act({ steps: [{ ref: first[0], action: 'setValue', args: ['x'] }, { ref: first[1], action: 'setValue', args: ['y'] }] });
  eq([r.ok, r.error, r.steps, b.value], [false, { step: 0, message: `${first[0]} has left the page.` }, [{ step: 0, ref: first[0], gone: [first[0]] }], ''], 'removed: the step fails and lists it gone');
  host.prepend(a);
  eq(one.snapshot().map((c) => c.ref), first, 're-added');
  host.insertAdjacentHTML('beforeend', field('C'));
  const c = one.snapshot()[2].ref;
  eq([c !== first[0] && c !== first[1], +c.slice(1) > +first[1].slice(1)], [true, true], 'a new element: a new ref');
});

await test('agent: a step names by label (whole words, folded), item or kind; an ambiguous name is refused with every ref', async () => {
  const host = await mount(`<div>${field('Łódź')}${field('Straße')}${field('Username')}${field('Display name')}${field('Ship to')}${field('Ship from')}
    <test-agent-range aria-label="Volume" value="1"></test-agent-range><test-agent-list aria-label="Region" items="Germany|France"></test-agent-list></div>`);
  const [lodz, strasse, user, display] = host.children;
  const agent = createAgent();
  let r = await agent.act({ steps: [{ ref: 'lodz', action: 'setValue', args: ['1'] }, { ref: 'STRASSE', action: 'setValue', args: ['2'] }, { ref: 'name', action: 'setValue', args: ['3'] }, { ref: 'slider', action: 'setValue', args: [5] }, { ref: 'germany', action: 'setValue', args: ['France'] }] });
  eq([r.ok, lodz.value, strasse.value, user.value, display.value, host.children[6].value, host.children[7].value], [true, '1', '2', '', '3', 5, 'france'], 'lodz, strasse, name not in Username, kind, an item');
  r = await agent.act({ steps: [{ ref: 'ship', action: 'setValue', args: ['x'] }] });
  const refs = agent.snapshot().slice(4, 6).map((c) => c.ref);
  eq(r.error.message, `"ship" names 2 components: ${refs[0]} Ship to, ${refs[1]} Ship from. Use a ref.`, 'ambiguous');
  r = await agent.act({ steps: [{ ref: 'Nowhere', action: 'setValue', args: ['x'] }] });
  eq(r.error.message.startsWith('No component "Nowhere" on the page. Its labels: Łódź, Straße, Username'), true, 'none');
  r = await agent.act({ steps: [{ ref: 'Volume', action: 'explode' }] });
  eq(/^c\d+ takes no action "explode"\. Its actions: setValue\.$/.test(r.error.message), true, 'an action it does not take');
});

await test('agent: query by text, kind and within (50 at most, then more); no input is an error', async () => {
  await mount(`<div>${field('Ship to')}<test-agent-list aria-label="Country" items="${Array.from({ length: 60 }, (_, i) => `Land ${i}`).join('|')}|Germany"></test-agent-list>${field('Notes')}</div>`);
  const agent = createAgent();
  eq(await agent.query({}), { error: 'query needs text, within or kind; snapshot lists every component.' }, 'no input');
  eq(await agent.query(), { error: 'query needs text, within or kind; snapshot lists every component.' }, 'nothing at all');
  eq((await agent.query({ text: 'ship' })).map((c) => c.label), ['Ship to'], 'text by label words');
  const byItem = await agent.query({ text: 'germ' });
  eq([byItem.length, byItem[0].label, byItem[0].items], [1, 'Country', [{ value: 'germany', label: 'Germany' }]], 'text by items: only those');
  eq((await agent.query({ kind: 'input' })).map((c) => c.label), ['Ship to', 'Notes'], 'kind');
  const within = await agent.query({ within: 'Country' });
  eq([within.length, within[0].items.length, within[0].more, within[0].items[0].label], [1, 50, 11, 'Land 0'], 'within');
  eq((await agent.query({ within: 'Country', text: 'land 5' }))[0].items.map((i) => i.label), ['Land 5', 'Land 50', 'Land 51', 'Land 52', 'Land 53', 'Land 54', 'Land 55', 'Land 56', 'Land 57', 'Land 58', 'Land 59'], 'within and text');
  eq(await agent.query({ within: 'Nope' }), { error: 'No component "Nope" on the page. Its labels: Ship to, Country, Notes.' }, 'within nothing');
});

await test('agent: act runs in order, stops at a refused beforechange, and returns UI SDK\'s shape', async () => {
  const host = await mount(`<div>${field('A')}${field('B')}${field('C')}<test-agent-list aria-label="Menu" items="X"></test-agent-list>
    <test-agent-box aria-label="Tools"><test-agent-button>Add row</test-agent-button><test-agent-button>Remove A</test-agent-button></test-agent-box></div>`);
  const [a, b, c, menu, box] = host.children;
  const order = [];
  host.addEventListener(BEFORECHANGE, (e) => { order.push([e.target.getAttribute('aria-label'), e.detail.source, e.detail.reason]); if (e.target === b) e.preventDefault(); });
  const agent = createAgent();
  const [ra, rb, rc, rm, rt] = agent.snapshot().map((x) => x.ref);
  eq(agent.snapshot()[4].buttons, ['Add row', 'Remove A'], 'a box shows its buttons; they are not listed alone');
  eq(agent.snapshot().length, 5, 'five listed');
  let r = await agent.act({ steps: [{ ref: 'A', action: 'setValue', args: ['1'] }, { ref: 'B', action: 'setValue', args: ['2'] }, { ref: 'C', action: 'setValue', args: ['3'] }] });
  eq(order, [['A', 'agent', 'imperative'], ['B', 'agent', 'imperative']], 'in order, as the agent; C never ran');
  eq([r.ok, r.error, a.value, b.value, c.value], [false, { step: 1, message: `The app refused setValue on ${rb}.` }, '1', '', ''], 'stopped at the refusal');
  eq(r.steps, [{ step: 0, ref: ra, changes: [{ component: 'input', label: 'A', key: 'value', value: '1' }] }], 'steps');
  eq(Object.keys(r), ['ok', 'error', 'steps', 'appeared', 'values'], 'keys');
  eq(r.values, { [`${ra} A`]: '1', [`${rb} B`]: '', [`${rc} C`]: '', [`${rm} Menu`]: '' }, 'values: the boxes have no key');
  box.addEventListener('pressed', (e) => {
    if (e.target.textContent === 'Add row') box.insertAdjacentHTML('afterend', field('D'));
    else a.remove();
  });
  r = await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Add row'] }, { ref: 'Tools', action: 'press', args: ['remove a'] }, { ref: 'Menu', action: 'setOpen', args: [true] }] });
  const rd = agent.snapshot().find((x) => x.label === 'D').ref;
  eq(r.ok, true, 'ok');
  eq(r.steps, [{ step: 0, ref: rt }, { step: 1, ref: rt, gone: [`${ra} A`] }, { step: 2, ref: rm, changes: [{ component: 'select', label: 'Menu', key: 'open', value: true }] }], 'steps: gone, changes');
  eq(r.appeared, [{ ref: rd, component: 'input', actions: ['setValue', 'clear'], label: 'D', value: '' }], 'appeared');
  eq(r.open.map((x) => [x.ref, x.open]), [[rm, true]], 'open');
  eq(Object.keys(r.values), [`${rb} B`, `${rc} C`, `${rd} D`], 'values: closed ones only');
  eq(Object.keys(r), ['ok', 'steps', 'open', 'appeared', 'values'], 'keys when ok');
});

await test('agent: a value read once act resolves is final, and act\'s values hold more past 100', async () => {
  const el = await mount(`<div>${field('Echo')}${Array.from({ length: 101 }, (_, i) => field(`F${i}`)).join('')}</div>`);
  const echo = el.firstElementChild;
  const r = await createAgent().act({ steps: [{ ref: 'Echo', action: 'setValue', args: ['done'] }] });
  eq(echo.dataset.echo, 'done', 'the effect has run');
  const held = await mount('<test-agent-held aria-label="Held"></test-agent-held>');
  await createAgent().act({ steps: [{ ref: 'Held', action: 'setValue', args: ['v'] }] });
  eq(held.dataset.late ?? null, 'v', 'a hold the action made has ended');
  const keys = Object.keys(r.values);
  eq([keys.length, r.values.more, keys[0].endsWith(' Echo')], [101, 2, true], 'values: 100 plus more, the touched one first');
});

await test('agent: subscribe reports one change per gesture, a drag once at its change, nothing refused, and stops when unsubscribed', async () => {
  const host = await mount(`<div><test-agent-toggle id="t" aria-label="Notify"></test-agent-toggle><test-agent-range aria-label="Level" value="1"></test-agent-range>${field('Name')}</div>`);
  const [toggle, range, name] = host.children;
  const agent = createAgent();
  const heard = [];
  const off = agent.subscribe((c) => heard.push(c));
  toggle.click();
  await wait(0);
  eq(heard.splice(0), [{ ref: agent.snapshot()[0].ref, component: 'checkbox', id: 't', key: 'checked', value: true, previous: false, reason: 'press', source: 'virtual', label: 'Notify' }], 'a click: one change, UI SDK\'s keys');
  const refuse = (e) => e.preventDefault();
  host.addEventListener(BEFORECHANGE, refuse);
  toggle.click();
  await wait(0);
  host.removeEventListener(BEFORECHANGE, refuse);
  eq([heard.splice(0), toggle.checked], [[], true], 'refused: nothing');
  range.drag([2, 3, 4]);
  await wait(0);
  eq(heard.splice(0).map((c) => [c.key, c.value, c.previous, c.reason, c.source, c.id === c.ref]), [['value', 4, 1, 'drag', 'pen', true]], 'a drag: once, previous from before it');
  range.drag([5, 4]);
  await wait(0);
  eq(heard.splice(0), [], 'a drag that ends where it began');
  await agent.act({ steps: [{ ref: 'Level', action: 'setValue', args: [9] }, { ref: 'Name', action: 'setValue', args: ['Ada'] }] });
  eq(heard.splice(0).map((c) => [c.label, c.value, c.reason, c.source]), [['Level', 9, 'imperative', 'agent'], ['Name', 'Ada', 'imperative', 'agent']], 'an agent\'s steps');
  name.value = 'quiet';
  await wait(0);
  eq(heard.splice(0), [], 'a property write is not heard');
  off();
  toggle.click();
  name.setValue('later');
  await wait(0);
  eq(heard, [], 'unsubscribed');
});

await test('agent: registerTools needs allow, does nothing without WebMCP, registers three tools with hints and unregisters', async () => {
  await mount(`<div data-agent-confirm="Sends it">${field('To')}</div>`);
  const agent = createAgent({ allow: () => true });
  eq(await thrown(() => registerTools(agent, {})), 'registerTools needs an allow function that decides each step the browser\'s agent asks for.', 'no allow');
  eq(typeof registerTools(agent, { allow: () => true }), 'function', 'no modelContext: an unregister that does nothing');
  const tools = [];
  Object.defineProperty(document, 'modelContext', { configurable: true, value: { registerTool: (tool, options) => { tools.push([tool, options]); return Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })); } } });
  try {
    const asked = [];
    const unregister = registerTools(agent, { allow: (step) => { asked.push(step.confirm); return false; } });
    eq(tools.map(([t]) => [t.name, t.annotations]), [
      ['snapshot', { readOnlyHint: true, untrustedContentHint: true, consequentialHint: false }],
      ['act', { readOnlyHint: false, untrustedContentHint: true, consequentialHint: true }],
      ['query', { readOnlyHint: true, untrustedContentHint: true, consequentialHint: false }],
    ], 'three tools and their hints');
    eq(tools.map(([t]) => t.inputSchema), agentTools.map((t) => t.inputSchema), 'their schemas');
    eq((await tools[0][0].execute({})).map((c) => c.label), ['To'], 'snapshot through it');
    const r = await tools[1][0].execute({ steps: [{ ref: 'To', action: 'setValue', args: ['x'] }] }, {});
    eq([r.error.message, asked], [`The app refused setValue on ${agent.snapshot()[0].ref}.`, ['Sends it']], 'act asks both allows: the second said no');
    eq((await tools[2][0].execute({ text: 'to' })).length, 1, 'query through it');
    eq(tools.every(([, o]) => o.signal === tools[0][1].signal && !o.signal.aborted), true, 'one live signal');
    unregister();
    eq(tools[0][1].signal.aborted, true, 'unregister aborts it');
  } finally {
    delete document.modelContext;
  }
  eq('modelContext' in document, false, 'the stub is gone');
});

await test('agent: a data-agent-confirm with no text is a mark; its text is trimmed and cut at 200 (UI SDK marks.ts)', async () => {
  const long = 'x'.repeat(250);
  const host = await mount(`<div><div data-agent-confirm>${field('A')}</div><div data-agent-confirm="">${field('B')}</div><div data-agent-confirm="  ">${field('C')}</div>
    <div data-agent-confirm="${long}">${field('D')}</div><div data-agent-confirm="  Sends it  ">${field('E')}</div></div>`);
  const agent = createAgent();
  eq(agent.snapshot().map((c) => c.confirm), ['This needs a person.', 'This needs a person.', 'This needs a person.', 'x'.repeat(200), 'Sends it'], 'snapshot');
  const messages = [];
  for (const ref of ['A', 'B', 'C', 'E']) messages.push((await agent.act({ steps: [{ ref, action: 'setValue', args: ['v'] }] })).error?.message);
  eq(messages, [...Array(3).fill('Needs a person: "This needs a person.". Ask them to make this change themselves.'), 'Needs a person: "Sends it". Ask them to make this change themselves.'], 'no allow: every one fails');
  eq([...host.querySelectorAll('test-agent-field')].map((f) => f.value), ['', '', '', '', ''], 'nothing ran');
  const asked = [];
  await createAgent({ allow: (step) => { asked.push(step.confirm); return true; } }).act({ steps: [{ ref: 'A', action: 'setValue', args: ['v'] }] });
  eq(asked, ['This needs a person.'], 'allow is told');
});

await test('agent: a press reads the confirm on its button, or between it and its owner; snapshot shows it on the owner', async () => {
  const host = await mount(`<div><test-agent-box aria-label="One"><test-agent-button>Save</test-agent-button><test-agent-button data-agent-confirm="Deletes the project">Delete</test-agent-button></test-agent-box>
    <test-agent-box aria-label="Two"><div data-agent-confirm="Wipes it"><test-agent-button>Wipe</test-agent-button></div></test-agent-box></div>`);
  const [, del, wipe] = host.querySelectorAll('test-agent-button');
  const agent = createAgent();
  eq(agent.snapshot().map((c) => c.confirm), ['Deletes the project', 'Wipes it'], 'snapshot');
  let r = await agent.act({ steps: [{ ref: 'One', action: 'press', args: ['Delete'] }] });
  eq([r.error?.message, del.presses ?? 0], ['Needs a person: "Deletes the project". Ask them to press "Delete" themselves.', 0], 'on the button');
  r = await agent.act({ steps: [{ ref: 'Two', action: 'press', args: ['Wipe'] }] });
  eq([r.error?.message, wipe.presses ?? 0], ['Needs a person: "Wipes it". Ask them to press "Wipe" themselves.', 0], 'between');
  r = await agent.act({ steps: [{ ref: 'One', action: 'press', args: ['Save'] }] });
  eq(r.ok, true, 'an unmarked button beside it presses');
  const asked = [];
  r = await createAgent({ allow: (step) => { asked.push(step.confirm); return true; } }).act({ steps: [{ ref: 'Two', action: 'press', args: ['Wipe'] }, { ref: 'One', action: 'press', args: ['Save'] }] });
  eq([r.ok, asked, wipe.presses], [true, ['Wipes it', undefined], 1], 'allow is told the button\'s confirm');
});

await test('agent: no value of a secret element leaves through an error, a state key, a result, changes or subscribe', async () => {
  const host = await mount(`<div><div data-agent-secret><test-agent-secret aria-label="Token" value="hunter2"></test-agent-secret></div>${field('Pass', 'autocomplete="current-password" value="old1"')}</div>`);
  const token = host.querySelector('test-agent-secret');
  const agent = createAgent();
  const heard = [];
  const off = agent.subscribe((c) => heard.push(c));
  const s = agent.snapshot();
  eq([s[0].value, s[0].errors], ['[redacted]', ['[redacted]']], 'snapshot: the key and errors');
  const check = await agent.act({ steps: [{ ref: 'Token', action: 'check' }] });
  eq(check.error, { step: 0, message: `check on Token (${s[0].ref}) failed: [redacted]` }, 'an error');
  const echo = await agent.act({ steps: [{ ref: 'Token', action: 'echo' }] });
  eq(echo.steps, [{ step: 0, ref: s[0].ref, result: '[redacted]' }], 'a result');
  const set = await agent.act({ steps: [{ ref: 'Token', action: 'setValue', args: ['newsecret'] }, { ref: 'Pass', action: 'setValue', args: ['new2'] }] });
  eq([token.value, host.lastElementChild.value], ['newsecret', 'new2'], 'acted');
  eq(set.steps.map((st) => st.changes), [
    [{ component: 'input', label: 'Token', key: 'value', value: '[redacted]' }, { component: 'input', label: 'Token', key: 'errors', value: ['[redacted]'] }],
    [{ component: 'input', label: 'Pass', key: 'value', value: '[redacted]' }],
  ], 'changes: a filled value changed to another is listed');
  eq(await agent.query({ text: 'token' }), [agent.snapshot()[0]], 'query');
  off();
  const all = JSON.stringify([s, check, echo, set, heard, agent.snapshot(), await agent.query({ kind: 'input' })]);
  eq(['hunter2', 'newsecret', 'old1', 'new2'].filter((v) => all.includes(v)), [], 'nowhere');
  const vault = await mount('<div><test-agent-box aria-label="Vault" autocomplete="current-password"><test-agent-leaky>Reveal</test-agent-leaky></test-agent-box></div>');
  const leak = await agent.act({ steps: [{ ref: 'Vault', action: 'press', args: ['Reveal'] }] });
  eq(leak.error.message, `press on Vault (${agent.snapshot()[0].ref}) failed: [redacted]`, 'a press on a button inside an owner secret by autocomplete');
  vault.remove();
});

await test('agent: no text inside data-agent-hidden is in a name, a label or a button, or matched by act or query', async () => {
  const host = await mount(`<div><section data-agent-hidden><span id="hid">Salary 90000</span></section><test-agent-field aria-labelledby="hid"></test-agent-field>
    <span id="lab">Notes <span data-agent-hidden>internal: fire Bob</span></span><test-agent-field aria-labelledby="lab"></test-agent-field>
    <test-agent-box aria-label="Tools"><test-agent-button>Send <span data-agent-hidden>to legal</span></test-agent-button></test-agent-box>
    <test-agent-button>Alone <span data-agent-hidden>hidden words</span></test-agent-button></div>`);
  const agent = createAgent();
  const s = agent.snapshot();
  eq(s.map((c) => [c.label ?? null, c.buttons ?? null]), [[null, null], ['Notes', null], ['Tools', ['Send']], ['Alone', null]], 'names and buttons');
  eq(JSON.stringify(s).match(/Salary|fire|legal|hidden words/g), null, 'nowhere in snapshot');
  eq((await agent.act({ steps: [{ ref: 'fire Bob', action: 'setValue', args: ['x'] }] })).error.message.startsWith('No component "fire Bob"'), true, 'act by hidden words');
  eq((await agent.act({ steps: [{ ref: 'Salary', action: 'setValue', args: ['x'] }] })).error.message.startsWith('No component "Salary"'), true, 'act by a hidden labelledby target');
  eq((await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Send to legal'] }] })).ok, false, 'press by the hidden words');
  eq([await agent.query({ text: 'legal' }), await agent.query({ text: 'salary' }), await agent.query({ text: 'bob' })], [[], [], []], 'query');
  eq((await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Send'] }] })).ok, true, 'press by the shown text');
  eq(host.querySelector('test-agent-box test-agent-button').presses, 1, 'pressed once');
});

await test('agent: subscribe on a commits key starts anew after an interaction that ended with no change event', async () => {
  const range = await mount('<test-agent-range aria-label="Level" value="1"></test-agent-range>');
  const heard = [];
  const off = createAgent().subscribe((c) => heard.push([c.previous, c.value]));
  const move = (v) => range.proposeChange('value', v, { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'pen' }), announce: 'input' });
  move(2); move(1);
  await wait(0);
  range.value = 50;
  move(60); range.announce('change');
  await wait(0);
  off();
  eq(heard, [[50, 60]], 'previous is the value the drag started from');
});

// Reach: what a person cannot reach, an agent cannot either. Not shown follows UI SDK's isShown (agent.ts at 8060d16);
// inert follows its isInert (listed, no actions); outside an open modal dialog is the kit's own rule, read as inert.
const tucked = '<test-agent-list aria-label="Tucked" items="Alpha|Beta"></test-agent-list>';
const WAYS = [
  ['a closed dialog', '<dialog id="w" open>', '</dialog>', (w) => w.close()],
  ['a popover that is not open', '<div id="w" popover>', '</div>', (w) => w.hidePopover(), (w) => w.showPopover()],
  ['the hidden attribute', '<div id="w">', '</div>', (w) => { w.hidden = true; }],
  ['display: none', '<div id="w">', '</div>', (w) => { w.style.display = 'none'; }],
  ['visibility: hidden', '<div id="w">', '</div>', (w) => { w.style.visibility = 'hidden'; }],
  ['content-visibility: hidden', '<div id="w">', '</div>', (w) => { w.style.contentVisibility = 'hidden'; }],
  ['aria-hidden="true" (UI SDK)', '<div id="w">', '</div>', (w) => w.setAttribute('aria-hidden', 'true')],
];
for (const [way, open, close, hide, show] of WAYS) {
  await test(`agent: a control under ${way} is not listed, queried or acted on by ref, label, item or kind`, async () => {
    await mount(`<div>${field('Seen')}${open}${tucked}${close}</div>`);
    const w = stage.querySelector('#w'), el = stage.querySelector('test-agent-list');
    show?.(w);
    const agent = createAgent();
    const ref = agent.snapshot().find((c) => c.label === 'Tucked')?.ref;
    eq(refRe.test(ref ?? ''), true, 'listed while shown');
    hide(w);
    eq(el.checkVisibility({ visibilityProperty: true }) && !el.closest('[aria-hidden="true"]'), false, 'the browser says it is not shown');
    eq(agent.snapshot().map((c) => c.label), ['Seen'], 'snapshot');
    eq([await agent.query({ text: 'Tucked' }), await agent.query({ kind: 'select' }), await agent.query({ text: 'Beta' })], [[], [], []], 'query by text, kind and item');
    eq(typeof (await agent.query({ within: ref })).error, 'string', 'query within its ref');
    for (const name of [ref, 'Tucked', 'Beta', 'select']) {
      const out = await agent.act({ steps: [{ ref: name, action: 'setValue', args: ['beta'] }] });
      eq([out.ok, out.error?.message.startsWith(`No component "${name}" on the page.`), out.error?.message.split('Its labels:')[1]?.includes('Tucked') ?? true], [false, true, false], `act by ${name === ref ? 'ref' : name}: ${out.error?.message}`);
    }
    eq(el.value, '', 'the value is as it was');
  });
}

await test('agent: under inert, or outside an open modal dialog, a control is listed as disabled and takes no step; inside the modal it does', async () => {
  await mount(`<div><div inert>${field('Asleep')}</div>${field('Outside')}<dialog id="m">${field('Inside')}</dialog></div>`);
  const agent = createAgent();
  const shape = () => agent.snapshot().map((c) => [c.label, c.actions.join(','), !!c.disabled]);
  eq(shape(), [['Asleep', '', true], ['Outside', 'setValue,clear', false]], 'inert: disabled; the closed dialog\'s field is not listed');
  const asleep = await agent.act({ steps: [{ ref: 'Asleep', action: 'setValue', args: ['x'] }] });
  eq([asleep.ok, /takes no action now/.test(asleep.error?.message)], [false, true], 'a step on the inert one fails');
  stage.querySelector('#m').showModal();
  eq(shape(), [['Asleep', '', true], ['Outside', '', true], ['Inside', 'setValue,clear', false]], 'a modal is open: outside is disabled, inside acts');
  const outside = await agent.act({ steps: [{ ref: 'Outside', action: 'setValue', args: ['x'] }] });
  const inside = await agent.act({ steps: [{ ref: 'Inside', action: 'setValue', args: ['y'] }] });
  eq([outside.ok, inside.ok, ...[...stage.querySelectorAll('test-agent-field')].map((f) => f.value)], [false, true, '', '', 'y'], 'only the one inside changed');
  stage.querySelector('#m').close();
  eq(shape(), [['Asleep', '', true], ['Outside', 'setValue,clear', false]], 'closed again: inside is gone, outside is back');
});

await test('agent: an open dialog, an open popover and a control scrolled out of view are listed and take steps', async () => {
  await mount(`<div><dialog id="d">${field('In dialog')}</dialog><div id="p" popover>${field('In popover')}</div><div style="height:40px;overflow:auto"><div style="height:2000px"></div>${field('Far down')}</div></div>`);
  stage.querySelector('#d').show();
  stage.querySelector('#p').showPopover();
  const agent = createAgent();
  eq(agent.snapshot().map((c) => [c.label, c.actions.join(',')]), [['In dialog', 'setValue,clear'], ['In popover', 'setValue,clear'], ['Far down', 'setValue,clear']], 'all three');
  const out = await agent.act({ steps: ['In dialog', 'In popover', 'Far down'].map((ref) => ({ ref, action: 'setValue', args: ['v'] })) });
  eq([out.ok, ...[...stage.querySelectorAll('test-agent-field')].map((f) => f.value)], [true, 'v', 'v', 'v'], 'each changed');
  stage.querySelector('#p').hidePopover();
  stage.querySelector('#d').close();
});

// Two modal dialogs that are not nested: the one on top of the other takes the actions, whatever their DOM order.
for (const [order, first] of [['the later-opened one earlier in the DOM', 'b'], ['the later-opened one later in the DOM', 'a']]) {
  await test(`agent: with two separate modals, ${order}, the top one's control acts and the lower one's and the page's read disabled`, async () => {
    const dlg = (id) => `<dialog id="${id}"><button autofocus>${id}</button>${field('In ' + id)}</dialog>`;
    await mount(`<div>${field('Page')}${first === 'b' ? dlg('b') + dlg('a') : dlg('a') + dlg('b')}</div>`);
    const agent = createAgent();
    const shape = () => agent.snapshot().map((c) => [c.label, !!c.disabled]).filter(([l]) => l.startsWith('In ') || l === 'Page');
    stage.querySelector('#a').showModal();
    stage.querySelector('#b').showModal();
    eq(document.activeElement?.closest('dialog')?.id, 'b', 'focus is in the top modal');
    eq(shape().sort().join('|'), [['In a', true], ['In b', false], ['Page', true]].join('|'), 'only the top modal acts');
    const top = await agent.act({ steps: [{ ref: 'In b', action: 'setValue', args: ['y'] }] });
    const low = await agent.act({ steps: [{ ref: 'In a', action: 'setValue', args: ['x'] }] });
    eq([top.ok, low.ok, stage.querySelector('#b test-agent-field').value, stage.querySelector('#a test-agent-field').value], [true, false, 'y', ''], 'act');
    stage.querySelector('#b').close();
    eq(shape().sort().join('|'), [['In a', false], ['Page', true]].join('|'), 'the lower modal is the top one again');
    stage.querySelector('#a').close();
  });
}

await test('agent: with two modals open and focus on the body, every control reads disabled', async () => {
  await mount(`<div>${field('Page')}<dialog id="a">${field('In a')}</dialog><dialog id="b">${field('In b')}</dialog></div>`);
  stage.querySelector('#a').showModal();
  stage.querySelector('#b').showModal();
  document.activeElement?.blur();
  eq(document.activeElement, document.body, 'focus is on the body');
  eq(createAgent().snapshot().map((c) => [c.label, !!c.disabled]), [['Page', true], ['In a', true], ['In b', true]], 'all disabled');
  stage.querySelector('#b').close();
  stage.querySelector('#a').close();
});

// subscribe hears a listed element: shown, read when the beforechange is dispatched.
await test('agent: subscribe does not hear a control in a closed dialog or under hidden, and hears one behind a modal', async () => {
  await mount(`<div><dialog id="c">${field('Closed')}</dialog><div hidden>${field('Hid')}</div>${field('Page')}<dialog id="m"><button autofocus>x</button></dialog></div>`);
  const heard = [];
  const off = createAgent().subscribe((c) => heard.push(c.label));
  const [closed, hid, page] = stage.querySelectorAll('test-agent-field');
  await closed.setValue('a'); await hid.setValue('b');
  await wait(20);
  eq(heard, [], 'not shown, not heard');
  stage.querySelector('#m').showModal();
  await page.setValue('c');
  await wait(20);
  eq(heard, ['Page'], 'behind a modal it is inert, listed as disabled, and heard');
  stage.querySelector('#m').close();
  off();
});

await test('agent: subscribe reads reachability when the beforechange is dispatched, not at the microtask', async () => {
  await mount(`<div><dialog id="d" open>${field('Inside')}</dialog></div>`);
  const d = stage.querySelector('#d'), f = d.querySelector('test-agent-field');
  f.addEventListener('input', () => d.close());
  const heard = [];
  const off = createAgent().subscribe((c) => heard.push(c.label));
  await f.setValue('v');
  await wait(20);
  eq([d.open, heard], [false, ['Inside']], 'the dialog closed on input and the change was still heard');
  off();
});

stage.replaceChildren();
