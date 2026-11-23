// The beforechange rows of ui-input, ui-number and ui-textarea (UITextElement): the shape every rows file copies is in ../beforechange.test.js.
import { drive, textOf } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-input': { component: 'input', key: 'value', state: ['placeholder', 'required'], actions: ['setValue', 'clear'] },
  'ui-textarea': { component: 'textarea', key: 'value', state: ['placeholder', 'required'], actions: ['setValue', 'clear'] },
  'ui-number': { component: 'number-input', key: 'value', state: ['min', 'max', 'step', 'required'], actions: ['setValue', 'increment', 'decrement', 'clear'] },
};

// What refusing must leave as it was: the value, the text in the part and whether the field is marked.
const state = (el) => [el.value, textOf(el).textContent, el.matches(':state(user-invalid)')];
// An edit: focus, then type through the browser, or paste a text, or press a key; the part is edited first, then the control proposes.
const typeIn = (text) => async (el) => { el.focus(); await drive([{ type: text }]); };
const keyIn = (k) => async (el) => { el.focus(); await drive([{ press: k }]); };
const paste = (text) => (el) => {
  const part = textOf(el);
  part.focus();
  const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(e, 'clipboardData', { value: { getData: (t) => (t === 'text/plain' ? text : '') } });
  part.dispatchEvent(e);
};
// A composition is synthetic: the part holds what was composed, then the `input` of that step. Its beforechange cannot be refused.
const composing = (text, { late = false } = {}) => (el) => {
  const part = textOf(el);
  part.focus();
  part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  part.textContent = text;
  const step = () => part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: text, isComposing: !late }));
  if (!late) step();
  part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  if (late) step(); // Firefox: the last input comes after compositionend, with no new value
};
const blurred = (gesture) => async (el) => { await gesture(el); textOf(el).blur(); };

const typing = { ctor: 'InputEvent', composed: true, inputType: 'insertText', data: 'a' };
const edit = (value, previous, source = 'keyboard') => ({ value, previous, reason: 'input-change', source });
const action = (value, previous, source = 'agent') => ({ value, previous, reason: 'imperative', source });
const replaced = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertReplacementText', data });
const cleared = { ctor: 'InputEvent', composed: true, inputType: 'deleteContentBackward', data: null };
const heard = ['beforeinput', 'beforechange', 'input'];
const composed = (data) => ({ ctor: 'InputEvent', composed: true, inputType: 'insertCompositionText', data });

const rows = [];
for (const tag of ['ui-input', 'ui-textarea']) {
  const markup = `<${tag} aria-label="Note"></${tag}>`;
  const filled = `<${tag} aria-label="Note" value="ab"></${tag}>`;
  rows.push(
    { name: `${tag}: typing, beforeinput comes first`, markup, key: 'value', state, log: ['beforeinput'], gesture: typeIn('a'), changes: [edit('a', '')], input: typing, events: heard },
    { name: `${tag}: a refused edit leaves blur silent and the field unmarked`, markup: `<form><${tag} aria-label="Note" required minlength="3"></${tag}></form>`, pick: (r) => r.firstElementChild, key: 'value', state, log: ['beforeinput'], gesture: blurred(typeIn('a')), changes: [edit('a', '')], input: typing, events: [...heard, 'change'] },
    { name: `${tag}: a paste`, markup, key: 'value', state, gesture: paste('xyz'), changes: [{ ...edit('xyz', ''), source: 'keyboard' }], input: { ...typing, data: 'xyz' }, events: ['beforechange', 'input'] },
    { name: `${tag}: a paste cut to maxlength`, markup: `<${tag} aria-label="Note" maxlength="3"></${tag}>`, key: 'value', state, gesture: paste('abcdef'), changes: [{ ...edit('abc', ''), source: 'keyboard' }], input: { ...typing, data: 'abc' }, events: ['beforechange', 'input'] },
    { name: `${tag}: a composition step cannot be refused`, markup, key: 'value', state, gesture: composing('ab'), changes: [{ ...edit('ab', '', 'programmatic'), cancelable: false }], input: { ctor: 'InputEvent', composed: true, inputType: 'insertCompositionText', data: 'ab' }, events: ['beforechange', 'input'], refusedEvents: ['beforechange', 'input'], refused: ['ab', 'ab', false] },
    { name: `${tag}: Firefox's input after compositionend has no new value: no beforechange`, markup: filled, key: 'value', state, gesture: composing('ab', { late: true }), changes: [], input: { ctor: 'InputEvent', composed: true, inputType: 'insertCompositionText', data: 'ab' }, events: ['input'] },
    // Firefox: the composed text first lands at compositionend, and its input comes after. That value is proposed once, at compositionend.
    { name: `${tag}: a composition whose new text lands at compositionend is proposed there, once`, markup, key: 'value', state, gesture: composing('ab', { late: true }), changes: [{ ...edit('ab', '', 'programmatic'), cancelable: false }], input: composed('ab'), events: ['beforechange', 'input'], refusedEvents: ['beforechange', 'input'], refused: ['ab', 'ab', false] },
    { name: `${tag}: a late composition cut to maxlength at compositionend is proposed once, cut`, markup: `<${tag} aria-label="Note" maxlength="3"></${tag}>`, key: 'value', state, gesture: composing('abcdef', { late: true }), changes: [{ ...edit('abc', '', 'programmatic'), cancelable: false }], input: composed('abcdef'), events: ['beforechange', 'input'], refusedEvents: ['beforechange', 'input'], refused: ['abc', 'abc', false] },
    // Chromium and WebKit: the step's input announced the long text; the cut at compositionend is proposed, and blur's change announces it.
    { name: `${tag}: a composition cut to maxlength at compositionend is proposed, and blur's change announces it`, markup: `<${tag} aria-label="Note" maxlength="3"></${tag}>`, key: 'value', state, gesture: blurred(composing('abcdef')), changes: [{ ...edit('abcdef', '', 'programmatic'), cancelable: false }, { ...edit('abc', 'abcdef', 'programmatic'), cancelable: false }], input: composed('abcdef'), events: ['beforechange', 'input', 'beforechange', 'change'], refusedEvents: ['beforechange', 'input', 'beforechange', 'change'], refused: ['abc', 'abc', false] },
    { name: `${tag}: an agent's setValue`, markup, key: 'value', state, action: ['setValue', 'q'], changes: [action('q', '')], input: replaced('q') },
    { name: `${tag}: a script's setValue`, markup, key: 'value', state, action: ['setValue', 'q'], as: null, changes: [action('q', '', 'programmatic')], input: replaced('q') },
    { name: `${tag}: an agent's clear`, markup: filled, key: 'value', state, action: ['clear'], changes: [action('', 'ab')], input: cleared },
    { name: `${tag}: setValue to the value it has is no change`, markup: filled, key: 'value', state, action: ['setValue', 'ab'], changes: [] },
    { name: `${tag}: disabled, setValue changes nothing`, markup: `<${tag} aria-label="Note" disabled></${tag}>`, key: 'value', state, action: ['setValue', 'q'], returns: false, changes: [] },
    { name: `${tag}: readonly, setValue changes nothing`, markup: `<${tag} aria-label="Note" readonly></${tag}>`, key: 'value', state, action: ['setValue', 'q'], returns: false, changes: [] },
    { name: `${tag}: a property write fires nothing`, markup, key: 'value', state, gesture: (el) => { el.value = 'q'; }, changes: [] },
    { name: `${tag}: a form reset fires nothing`, markup: `<form><${tag} aria-label="Note" value="ab"></${tag}></form>`, pick: (r) => r.firstElementChild, key: 'value', state, gesture: (el) => { el.value = 'q'; el.closest('form').reset(); }, changes: [] },
  );
}
rows.push(
  // The proposed value is what the property reads: the line break is gone from a one-line control, kept as "\n" in a textarea.
  { name: 'ui-input: a pasted line break is a space, and detail.value is what the property reads', markup: '<ui-input aria-label="Note"></ui-input>', key: 'value', state, gesture: paste('one\ntwo'), changes: [{ ...edit('one two', ''), source: 'keyboard' }], input: { ...typing, data: 'one two' }, events: ['beforechange', 'input'] },
  { name: 'ui-input: setValue drops line breaks, and detail.value is what the property reads', markup: '<ui-input aria-label="Note"></ui-input>', key: 'value', state, action: ['setValue', 'a\nb'], changes: [action('ab', '')], input: replaced('ab') },
  // A refused paste of several lines: one beforechange, the text put back, and no input from the browser's further inputs of that paste
  // (Chromium and WebKit make four, Firefox none, so the allowed run is not a row, and one more is dispatched in the same task).
  { name: 'ui-textarea: a refused multi-line paste fires one beforechange, restores the text and fires no input', only: 'refused', markup: '<ui-textarea aria-label="Note"></ui-textarea>', key: 'value', state, gesture: (el) => { paste('a\nb\nc')(el); textOf(el).dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '' })); }, changes: [edit('a\nb\nc', '')] },
  { name: 'ui-textarea: setValue keeps a line break as "\\n"', markup: '<ui-textarea aria-label="Note"></ui-textarea>', key: 'value', state, action: ['setValue', 'a\r\nb'], changes: [action('a\nb', '')], input: replaced('a\nb') },
);

// ui-number: a step is proposed after its own `step` event; refusing `step` proposes nothing.
const number = (attrs = '') => `<ui-number aria-label="Slope" ${attrs}></ui-number>`;
const step = (value, previous, reason = 'step-key', source = 'keyboard') => ({ value, previous, reason, source });
const validity = (el) => [el.validity.tooShort, el.validity.valid, el.matches(':state(user-invalid)')];
rows.push(
  { name: 'ui-number: typing', markup: number(), key: 'value', state, log: ['beforeinput'], gesture: typeIn('1'), changes: [edit('1', '')], input: { ...typing, data: '1' }, events: heard },
  { name: 'ui-number: ArrowUp, step comes before beforechange', markup: number('value="2"'), key: 'value', state, log: ['step'], gesture: keyIn('ArrowUp'), changes: [step('3', '2')], input: replaced('3'), events: ['step', 'beforechange', 'input', 'change'] },
  { name: 'ui-number: ArrowDown', markup: number('value="2"'), key: 'value', state, gesture: keyIn('ArrowDown'), changes: [step('1', '2')], input: replaced('1') },
  { name: 'ui-number: Shift+ArrowUp steps by ten', markup: number('value="2"'), key: 'value', state, gesture: keyIn('Shift+ArrowUp'), changes: [step('12', '2')], input: replaced('12') },
  { name: 'ui-number: a step at max fires step alone', markup: number('value="2" max="2"'), key: 'value', state, log: ['step'], gesture: keyIn('ArrowUp'), changes: [], events: ['step'] },
  { name: 'ui-number: a cancelled step proposes nothing', markup: number('value="2"'), key: 'value', state, log: ['step'], gesture: async (el) => { el.addEventListener('step', (e) => e.preventDefault()); await keyIn('ArrowUp')(el); }, changes: [], events: ['step'] },
  { name: "ui-number: an agent's increment", markup: number('value="2"'), key: 'value', state, action: ['increment'], changes: [action('3', '2')], input: replaced('3') },
  { name: "ui-number: an agent's decrement", markup: number('value="2"'), key: 'value', state, action: ['decrement'], changes: [action('1', '2')], input: replaced('1') },
  { name: "ui-number: a script's stepBy", markup: number('value="2"'), key: 'value', state, action: ['stepBy', 1], as: null, changes: [action('3', '2', 'programmatic')], input: replaced('3') },
  { name: "ui-number: an agent's setValue", markup: number(), key: 'value', state, action: ['setValue', 7], changes: [action('7', '')], input: replaced('7') },
  { name: "ui-number: an agent's clear", markup: number('value="2"'), key: 'value', state, action: ['clear'], changes: [action('', '2')], input: cleared },
  { name: 'ui-number: increment at max is no change', markup: number('value="2" max="2"'), key: 'value', state, action: ['increment'], changes: [] },
  { name: 'ui-number: disabled, increment and setValue change nothing', markup: number('value="2" disabled'), key: 'value', state, action: ['increment'], returns: false, changes: [] },
  { name: 'ui-number: a composition whose new text lands at compositionend is proposed there, once', markup: number(), key: 'value', state, gesture: composing('12', { late: true }), changes: [{ ...edit('12', '', 'programmatic'), cancelable: false }], input: composed('12'), events: ['beforechange', 'input'], refusedEvents: ['beforechange', 'input'], refused: ['12', '12', false] },
  // A step is no user edit for minlength, as before the change path: it does not make the box too short (the review's before-and-after replay),
  // and it clears what typing made (inferred: number.js could not set the base's private #edited, so its step was a page write).
  { name: 'ui-number: ArrowUp with minlength is not too short', markup: `<form>${number('minlength="3" value="5"')}</form>`, pick: (r) => r.firstElementChild, key: 'value', state, gesture: keyIn('ArrowUp'), changes: [step('6', '5')], input: replaced('6'), after: { of: validity, is: [false, true, false] } },
  { name: 'ui-number: stepBy with minlength is not too short', markup: `<form>${number('minlength="3" value="5"')}</form>`, pick: (r) => r.firstElementChild, key: 'value', state, action: ['stepBy', 1], as: null, changes: [action('6', '5', 'programmatic')], input: replaced('6'), after: { of: validity, is: [false, true, false] } },
  { name: 'ui-number: a step after typing clears too short, as a page write does', markup: `<form>${number('minlength="3" value="5"')}</form>`, pick: (r) => r.firstElementChild, key: 'value', state, setup: async (el) => { el.focus(); await drive([{ type: '1' }]); }, gesture: keyIn('ArrowUp'), changes: [step('52', '51')], input: replaced('52'), after: { of: validity, is: [false, true, false] } },
  { name: 'ui-number: a composition step cannot be refused', markup: number(), key: 'value', state, gesture: composing('12'), changes: [{ ...edit('12', '', 'programmatic'), cancelable: false }], input: { ctor: 'InputEvent', composed: true, inputType: 'insertCompositionText', data: '12' }, events: ['beforechange', 'input'], refusedEvents: ['beforechange', 'input'], refused: ['12', '12', false] },
);

export default rows;
