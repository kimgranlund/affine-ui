// The change path in kit/core: UIElement.proposeChange and announce (element.js), and the sources of change.js, on fixture elements.
import { stage, eq, test, mount, drive, mid, wait } from './harness.js';
import { UIElement, define } from '../core/element.js';
import { UIFormElement } from '../core/form.js';
import { BEFORECHANGE, withSource, sourceOf, resolveSource, lastPointerType, lastInputType, pressedIn, heldIn } from '../core/change.js';
import { press } from '../components/shared.js';

class TestChange extends UIElement {
  static props = { value: String, level: Number, checked: Boolean };
  connected() { if (!this.hasAttribute('tabindex')) this.tabIndex = 0; }
}
define('test-change', TestChange);

// A control in the kit's manner: press() makes Space and Enter a click, and the click proposes the change.
class TestChangePress extends TestChange {
  connected() {
    super.connected();
    this.use(press);
    this.listen(this, 'click', (event) => this.proposeChange('checked', !this.checked, { reason: 'press', event }));
    this.listen(this, 'keydown', (event) => {
      if (event.key !== 'ArrowUp') return;
      // During the trusted keydown, no event reads programmatic: a handler passes the event it handles.
      this.bare = [sourceOf(), resolveSource('step-key')];
      this.proposeChange('level', this.level + 1, { reason: 'step-key', event });
    });
  }
}
define('test-change-press', TestChangePress);
// A labelable control: form-associated, so a label forwards its click to it; the click proposes the change, as ui-checkbox's would.
class TestChangeFace extends UIFormElement {
  static props = { checked: Boolean };
  connected() {
    super.connected();
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this.listen(this, 'click', (event) => this.proposeChange('checked', !this.checked, { reason: 'press', event }));
  }
}
define('test-change-face', TestChangeFace);
document.head.append(Object.assign(document.createElement('style'), { textContent: 'test-change, test-change-press, test-change-face { display: inline-block; width: 60px; height: 30px; } .change-label { display: inline-block; padding: 6px; }' }));

/** Every event the path fires on the element, as [type, what the property read then, constructor, composed, inputType, data]. */
const record = (el, key = 'value') => {
  const log = [];
  for (const type of [BEFORECHANGE, 'input', 'change']) {
    el.addEventListener(type, (e) => log.push([e.type, el[key], e.constructor.name, e.composed, e.inputType ?? null, e.data ?? null]));
  }
  return log;
};

/** The sources of the beforechange events that reach the element. */
const sources = (el) => { const seen = []; el.addEventListener(BEFORECHANGE, (e) => seen.push(e.detail.source)); return seen; };

await test('change: beforechange comes first, then input, then change, and the property reads the previous value during it', async () => {
  const el = await mount('<test-change value="a"></test-change>');
  const log = record(el);
  eq([el.value, log], ['a', []], 'before');
  eq(el.proposeChange('value', 'b', { reason: 'input-change' }), true, 'it returns true');
  eq(log, [[BEFORECHANGE, 'a', 'CustomEvent', true, null, null], ['input', 'b', 'Event', false, null, null], ['change', 'b', 'Event', false, null, null]], 'the order and what the property read');
  eq(el.value, 'b', 'after');
});

await test('change: preventDefault() on beforechange refuses: nothing is written, no input or change, it returns false', async () => {
  const el = await mount('<test-change value="a"></test-change>');
  const log = record(el);
  el.addEventListener(BEFORECHANGE, (e) => e.preventDefault());
  eq(el.proposeChange('value', 'b', { reason: 'input-change' }), false, 'it returns false');
  eq([el.value, log.map((l) => l[0])], ['a', [BEFORECHANGE]], 'the value stays and only beforechange fired');
  let wrote = 0;
  eq(el.proposeChange('value', 'c', { reason: 'input-change', write: () => wrote++ }), false, 'refused with a write');
  eq([el.value, wrote], ['a', 0], 'the write was not called');
});

await test('change: with cancelable false, preventDefault() does not refuse', async () => {
  const el = await mount('<test-change value="a"></test-change>');
  const log = record(el);
  let cancelable = null;
  el.addEventListener(BEFORECHANGE, (e) => { cancelable = e.cancelable; e.preventDefault(); });
  eq(el.proposeChange('value', 'b', { reason: 'input-change', cancelable: false, announce: 'input' }), true, 'it returns true');
  eq([cancelable, el.value, log.map((l) => l[0])], [false, 'b', [BEFORECHANGE, 'input']], 'not cancelable, written and announced');
});

await test('change: an unchanged value fires nothing and returns false, a declared prop compared after coercion', async () => {
  const el = await mount('<test-change value="a" level="5"></test-change>');
  const log = record(el);
  const levels = record(el, 'level');
  eq(el.proposeChange('value', 'a', { reason: 'input-change' }), false, 'the same string');
  eq(el.proposeChange('level', '5', { reason: 'step-key' }), false, 'the text "5" for a Number prop holding 5');
  eq([log, levels], [[], []], 'nothing fired');
  eq(el.proposeChange('level', '6', { reason: 'step-key' }), true, 'the text "6"');
  eq([el.level, levels[0][0], levels[1][1]], [6, BEFORECHANGE, 6], 'written as a number, and input reads it');
});

await test('change: announce modes, with the exact constructors, composed, inputType and data; announce() fires no beforechange', async () => {
  const el = await mount('<test-change value="a"></test-change>');
  const log = record(el);
  el.proposeChange('value', 'b', { reason: 'input-change', announce: 'input', input: { inputType: 'insertText', data: 'b' } });
  eq(log.splice(0), [[BEFORECHANGE, 'a', 'CustomEvent', true, null, null], ['input', 'b', 'InputEvent', true, 'insertText', 'b']], "'input' with an init: one InputEvent, composed");
  el.proposeChange('value', 'c', { reason: 'step-key', input: { inputType: 'insertReplacementText', data: 'c' } });
  eq(log.splice(0).map((l) => l.slice(0, 5)), [[BEFORECHANGE, 'b', 'CustomEvent', true, null], ['input', 'c', 'InputEvent', true, 'insertReplacementText'], ['change', 'c', 'Event', false, null]], "'commit' with an init: an InputEvent, then a plain change");
  el.proposeChange('value', 'd', { reason: 'drag', announce: 'none' });
  eq([el.value, log.splice(0).map((l) => l[0])], ['d', [BEFORECHANGE]], "'none': written, nothing announced");
  const bubbles = [];
  stage.addEventListener('input', (e) => bubbles.push(['input', e.bubbles, e.cancelable]), { once: true });
  stage.addEventListener('change', (e) => bubbles.push(['change', e.bubbles, e.cancelable]), { once: true });
  el.announce('commit');
  eq([log.splice(0), bubbles], [[['input', 'd', 'Event', false, null, null], ['change', 'd', 'Event', false, null, null]], [['input', true, false], ['change', true, false]]], "announce('commit'): input then change, bubbling, no beforechange");
  el.announce('change');
  let composing = null;
  el.addEventListener('input', (e) => { composing = e.isComposing; }, { once: true });
  el.announce('input', { inputType: 'insertText', data: 'x', isComposing: true });
  eq([log.splice(0), composing], [[['change', 'd', 'Event', false, null, null], ['input', 'd', 'InputEvent', true, 'insertText', 'x']], true], "announce('change') and announce('input', init), isComposing carried");
});

await test('change: beforechange is a bubbling, composed, cancelable CustomEvent with a frozen detail', async () => {
  const el = await mount('<div><test-change value="a"></test-change></div>');
  const box = el.firstElementChild;
  let seen = null;
  el.addEventListener(BEFORECHANGE, (e) => { seen = e; });
  const cause = new KeyboardEvent('keydown', { key: 'ArrowUp' });
  box.proposeChange('value', 'b', { reason: 'step-key', event: cause });
  eq(!!seen, true, 'it reached the parent');
  eq([seen.type, seen.constructor.name, seen.bubbles, seen.composed, seen.cancelable, seen.target === box], ['beforechange', 'CustomEvent', true, true, true, true], 'the flags');
  const d = seen.detail;
  eq([Object.keys(d), d.key, d.value, d.previous, d.reason, d.source, d.event === cause, Object.isFrozen(d)], [['key', 'value', 'previous', 'reason', 'source', 'event'], 'value', 'b', 'a', 'step-key', 'programmatic', true, true], 'the detail');
  let threw = false;
  try { d.value = 'z'; } catch { threw = true; }
  eq([d.value, threw], ['b', true], 'a write to the detail throws (a module is strict) and changes nothing');
});

await test('change: sources with no event and in scopes: programmatic, agent wins, the innermost scope wins, and a throw restores the outer', async () => {
  const el = await mount('<test-change></test-change>');
  const seen = sources(el);
  el.proposeChange('value', '1', { reason: 'input-change' });
  el.proposeChange('value', '2', { reason: 'imperative' });
  eq(seen.splice(0), ['programmatic', 'programmatic'], 'no event, no scope');
  withSource('agent', () => {
    el.proposeChange('value', '3', { reason: 'imperative' });
    el.proposeChange('value', '4', { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'touch' }) });
  });
  eq(seen.splice(0), ['agent', 'agent'], "withSource('agent') wins over imperative and over an event");
  withSource('pen', () => {
    el.proposeChange('value', '5', { reason: 'drag' });
    el.proposeChange('value', '6', { reason: 'drag', event: new Event('x') });
    el.proposeChange('value', '7', { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'touch' }) });
    el.proposeChange('value', '8', { reason: 'imperative' });
    withSource('agent', () => el.proposeChange('value', '9', { reason: 'imperative' }));
    el.proposeChange('value', '10', { reason: 'drag' });
    withSource('agent', () => withSource('pen', () => el.proposeChange('value', '10b', { reason: 'drag' })));
    let thrown = '';
    try { withSource('agent', () => { throw new Error('inside'); }); } catch (e) { thrown = e.message; }
    eq(thrown, 'inside', 'the throw passes through');
    el.proposeChange('value', '11', { reason: 'drag' });
  });
  eq(seen.splice(0), ['pen', 'pen', 'touch', 'programmatic', 'agent', 'pen', 'pen', 'pen'], 'a scope: its source with no event or a programmatic one, the event wins otherwise, imperative is programmatic, the inner agent wins, the outer is back after it and after a throw');
  el.proposeChange('value', '12', { reason: 'drag' });
  eq(seen, ['programmatic'], 'outside every scope again');
  eq([withSource('mouse', () => resolveSource('drag')), resolveSource('drag'), sourceOf(), sourceOf(new Event('x'))], ['mouse', 'programmatic', 'programmatic', 'programmatic'], 'the functions alone');
});

await test('change: a synthetic touch or pen PointerEvent reads its pointerType', async () => {
  const el = await mount('<test-change></test-change>');
  const seen = sources(el);
  el.proposeChange('value', '1', { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'touch' }) });
  el.proposeChange('value', '2', { reason: 'track-press', event: new PointerEvent('pointerdown', { pointerType: 'pen' }) });
  eq(seen, ['touch', 'pen'], 'touch, then pen');
});

await test('change: a real mouse click reads mouse', async () => {
  const el = await mount('<test-change-press></test-change-press>');
  const seen = sources(el);
  eq([el.checked, seen], [false, []], 'before');
  await drive([{ click: mid(el) }]);
  eq([el.checked, seen], [true, ['mouse']], 'after one click');
});

await test('change: a real key reads keyboard, and so does the click() that press() makes from Space or Enter', async () => {
  const el = await mount('<test-change-press></test-change-press>');
  const seen = sources(el);
  el.focus();
  await drive([{ press: 'Space' }]);
  eq([el.checked, seen.splice(0)], [true, ['keyboard']], 'Space');
  await drive([{ press: 'Enter' }]);
  eq([el.checked, seen.splice(0)], [false, ['keyboard']], 'Enter');
  await drive([{ press: 'ArrowUp' }]);
  eq([el.level, seen.splice(0), el.bare], [1, ['keyboard'], ['programmatic', 'programmatic']], 'a trusted KeyboardEvent passed itself; no event reads programmatic during it');
  el.click();
  eq(seen.splice(0), ['virtual'], 'a script click() after the keys is virtual');
});

await test('change: a change made from a listener of the path, with no event of its own, reads the source of the change it follows', async () => {
  const el = await mount('<div><test-change-press></test-change-press><test-change></test-change></div>');
  const [box, other] = el.children;
  const seen = sources(other);
  box.addEventListener('input', () => {
    other.proposeChange('value', other.value + 'x', { reason: 'press' });
    other.proposeChange('value', other.value + 'y', { reason: 'imperative' });
  });
  box.focus();
  await drive([{ press: 'Space' }]);
  eq([box.checked, seen.splice(0)], [true, ['keyboard', 'programmatic']], 'from a keyboard change: keyboard, and imperative stays programmatic');
  withSource('agent', () => box.proposeChange('checked', false, { reason: 'imperative' }));
  eq(seen, ['agent', 'agent'], 'from an agent change: agent for both');
});

await test('change: a script click() reads virtual', async () => {
  const el = await mount('<test-change-press></test-change-press>');
  const seen = sources(el);
  el.click();
  eq([el.checked, seen], [true, ['virtual']], 'el.click()');
});

await test('change: the write option replaces the property write, gets the coerced value, and is announced', async () => {
  const el = await mount('<test-change level="1"></test-change>');
  const log = record(el, 'level');
  const written = [];
  eq(el.proposeChange('level', '3', { reason: 'step-key', write: (v) => written.push(v) }), true, 'it returns true');
  eq([written, el.level, log.map((l) => l[0])], [[3], 1, [BEFORECHANGE, 'input', 'change']], 'the write got 3, the property was not written, and both events fired');
  const plain = Object.assign(await mount('<test-change></test-change>'), { note: 'x' });
  eq(plain.proposeChange('note', 'y', { reason: 'imperative' }), true, 'a key that is not a prop');
  eq(plain.note, 'y', 'written as given');
});

await test('change: static agent is null on UIElement, and a descriptor is inherited by a subclass', async () => {
  const descriptor = { component: 'test', key: 'value', actions: ['setValue'] };
  class WithAgent extends TestChange { static agent = descriptor; }
  class Below extends WithAgent {}
  eq([UIElement.agent, TestChange.agent, TestChangePress.agent], [null, null, null], 'none by default');
  eq([WithAgent.agent === descriptor, Below.agent === descriptor, Object.hasOwn(Below, 'agent')], [true, true, false], 'inherited, not copied');
  eq(typeof TestChangePress.prototype.proposeChange === 'function' && TestChangePress.prototype.proposeChange === UIElement.prototype.proposeChange, true, 'proposeChange comes from UIElement');
});

await test('change: a real click on a label reads mouse on the control it names, a <label for>, a wrapping label and a ui-field label, in every engine', async () => {
  const el = await mount('<div><label class="change-label" for="cf1">For</label> <test-change-face id="cf1"></test-change-face> <label class="change-label"><span>Wrap</span> <test-change-face></test-change-face></label> <ui-field label="Field"><test-change-face></test-change-face></ui-field></div>');
  const [forLabel, wrap, field] = [el.querySelector('label[for]'), el.querySelector('label > span'), el.querySelector('ui-field > [data-part="label"]')];
  const controls = [...el.querySelectorAll('test-change-face')];
  const seen = controls.map(sources);
  // A point on the label's own text, never on the control: a click on the control reads mouse with or without the label.
  for (const at of [forLabel, wrap, field]) { const b = at.getBoundingClientRect(); await drive([{ click: [Math.round(b.left + 4), Math.round(b.top + b.height / 2)] }]); }
  eq([controls.map((c) => c.checked), seen], [[true, true, true], [['mouse'], ['mouse'], ['mouse']]], 'one change each, from the mouse');
  await wait(20);
  controls[0].click();
  forLabel.click();
  wrap.click();
  field.click();
  eq(seen, [['mouse', 'virtual', 'virtual'], ['mouse', 'virtual'], ['mouse', 'virtual']], "a script's el.click() and label.click() in a timer after the real clicks: virtual");
});

await test('change: an action inside a trusted pointerdown, pointerup, mousedown, mouseup or click listener reads mouse', async () => {
  const el = await mount('<test-change></test-change>');
  const got = {};
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click']) el.addEventListener(type, () => { got[type] = [sourceOf(new Event('x')), sourceOf(new MouseEvent('click'))]; });
  await drive([{ click: mid(el) }]);
  eq(got, { pointerdown: ['mouse', 'mouse'], mousedown: ['mouse', 'mouse'], pointerup: ['mouse', 'mouse'], mouseup: ['mouse', 'mouse'], click: ['mouse', 'mouse'] }, 'an event made during each reads the pointer it follows');
  eq(lastPointerType(), 'mouse', 'and the last trusted pointer is the mouse');
});

await test('change: typing reads keyboard, and a native button clicked by Enter or Space reads virtual', async () => {
  const el = await mount('<div><div contenteditable="true" style="width: 80px; height: 20px"></div> <button type="button">B</button></div>');
  const [editable, button] = el.children;
  const got = [];
  editable.addEventListener('input', (e) => got.push([e.constructor.name, e.isTrusted, sourceOf(e)]));
  button.addEventListener('click', (e) => got.push(['click', e.detail, sourceOf(e)]));
  editable.focus();
  await drive([{ type: 'a' }]);
  button.focus();
  await drive([{ press: 'Enter' }, { press: 'Space' }]);
  eq(got, [['InputEvent', true, 'keyboard'], ['click', 0, 'virtual'], ['click', 0, 'virtual']], 'a trusted InputEvent, then two clicks with no detail');
});

await test('change: an input with an init bubbles to the page, from proposeChange and from announce', async () => {
  const el = await mount('<test-change value="a"></test-change>');
  const up = [];
  const hear = (e) => up.push([e.constructor.name, e.bubbles, e.composed]);
  stage.addEventListener('input', hear);
  el.proposeChange('value', 'b', { reason: 'input-change', announce: 'input', input: { inputType: 'insertText', data: 'b' } });
  el.announce('input', { inputType: 'insertText', data: 'b' });
  stage.removeEventListener('input', hear);
  eq(up, [['InputEvent', true, true], ['InputEvent', true, true]], 'both reached the stage');
});

await test('change: a beforechange listener that proposes for the same key supersedes the call: one write, a true previous, one input and change', async () => {
  const run = async (inner) => {
    const el = await mount('<test-change value="a"></test-change>');
    const log = [];
    for (const t of [BEFORECHANGE, 'input', 'change']) el.addEventListener(t, (e) => log.push(t === BEFORECHANGE ? `before(${e.detail.previous}>${e.detail.value})@${el.value}` : `${t}@${el.value}`));
    let depth = 0, nested = null;
    el.addEventListener(BEFORECHANGE, () => { if (depth++ === 0) nested = el.proposeChange('value', inner, { reason: 'input-change' }); });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, nested, value: el.value, log };
  };
  eq(await run('b'), { outer: true, nested: true, value: 'b', log: ['before(a>b)@a', 'before(a>b)@a', 'input@b', 'change@b'] }, 'the same value: written once, announced once');
  eq(await run('c'), { outer: false, nested: true, value: 'c', log: ['before(a>b)@a', 'before(a>c)@a', 'input@c', 'change@c'] }, 'another value: the listener\'s stands, and the call writes nothing');
  const el = await mount('<test-change value="a"></test-change>');
  let count = 0;
  el.addEventListener(BEFORECHANGE, (e) => { if (e.detail.value === 'b') el.proposeChange('level', 1, { reason: 'imperative' }); });
  el.addEventListener('change', () => count++);
  eq([el.proposeChange('value', 'b', { reason: 'input-change' }), el.value, el.level, count], [true, 'b', 1, 2], 'a proposal for another key is not re-entry: both are written');
});

await test('change.js: the last input\'s type, a press in this task, and a pointer held, each read from the one capture listener', async () => {
  const el = await mount('<div id="in" style="width: 80px; height: 40px"><span id="inner" style="display: block; width: 40px; height: 40px"></span></div><div id="out" style="width: 80px; height: 40px"></div>');
  const inner = document.getElementById('inner'), out = document.getElementById('out');
  const seen = [];
  inner.addEventListener('pointerdown', () => seen.push(['down', pressedIn(el), heldIn(el), pressedIn(out), heldIn(out)]));
  await drive([{ down: mid(inner) }]);
  eq(seen, [['down', true, true, false, false]], 'during a trusted pointerdown on a child: the press and the hold are in the box that holds it, and in no other');
  eq([lastInputType(), heldIn(el), heldIn(inner)], ['mouse', true, true], 'the pointer is still down: held, and the last input is the mouse');
  await wait(20);
  eq([pressedIn(el), heldIn(el)], [false, true], 'a task later the press is over, the hold is not');
  await drive([{ up: mid(inner) }]);
  eq([heldIn(el), lastInputType()], [false, 'mouse'], 'released: no hold; the last input is still the mouse');
  await drive([{ press: 'KeyA' }]);
  eq([lastInputType(), lastPointerType()], ['keyboard', 'mouse'], 'a key makes the last input the keyboard and leaves the last pointer type alone');
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
  eq([lastInputType(), pressedIn(el), heldIn(el)], ['keyboard', false, false], 'an untrusted pointerdown moves none of the three');
});
