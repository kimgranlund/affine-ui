// The conformance gate's own parts proved on a fixture element (docs/loops/parity/plan.md, L1 and L2): a state's `drive` in kit/test/cases.js,
// and each judgement of kit/test/conformance.js, which scripts/check.mjs runs on every keymap. Each fault is made here, so a judgement that
// stops biting fails this file and not a component's line.
import { stage, eq, test, drive } from './harness.js';
import { runRow, roles, tabStops, focusShown } from './conformance.js';
import { cases, apply, snapshot } from './cases.js';

/** A button-like fixture: Enter toggles :state(on) and fires change, unless disabled; the data-lit attribute gives :state(lit). */
class TConf extends HTMLElement {
  static observedAttributes = ['data-lit'];
  static leaky = false;
  internals = this.attachInternals();
  connectedCallback() {
    this.internals.role = 'button';
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this.addEventListener('keydown', (e) => {
      if (this.hasAttribute('disabled') && !this.constructor.leaky) return;
      if (e.key === 'Enter') { e.preventDefault(); this.toggle(); }
    });
  }
  attributeChangedCallback() { if (this.hasAttribute('data-lit')) this.internals.states.add('lit'); else this.internals.states.delete('lit'); }
  toggle() { if (this.internals.states.has('on')) this.internals.states.delete('on'); else this.internals.states.add('on'); this.dispatchEvent(new Event('change', { bubbles: true })); }
}
class TConfLeaky extends TConf { static leaky = true; }
customElements.define('t-conf', TConf);
customElements.define('t-conf-leaky', TConfLeaky);
document.head.append(Object.assign(document.createElement('style'), { textContent: 't-conf, t-conf-leaky { display: inline-block; } t-conf:focus-visible, t-conf-leaky:focus-visible { outline: 2px solid blue; } t-conf.bare:focus-visible { outline: none; }' }));

const fixture = (tag = 't-conf') => ({
  id: 'conf', tag, props: [], example: `<${tag}>Go</${tag}>`,
  states: [
    { name: 'on', means: 'on', reach: 'Enter', drive: { keys: ['Enter'] } },
    { name: 'lit', means: 'lit', reach: 'data-lit', drive: { attrs: { 'data-lit': '' } } },
    { name: 'never', means: 'never', reach: 'nothing', drive: { keys: ['a'] } },
  ],
});
const hostIn = () => stage.appendChild(document.createElement('div'));
const row = (expect, more = {}) => ({ says: 'Enter toggles', start: 'tab', keys: ['Enter'], expect, ...more });

await test('conformance: cases() drives a state from its manifest, by keys and by attributes, and a driver that does nothing throws', async () => {
  const all = cases(fixture());
  eq(all.filter((c) => c.drive).map((c) => c.state), ['on', 'lit', 'never'], 'the driven cases');
  const reached = [];
  for (const c of all.filter((x) => x.drive)) {
    const host = hostIn();
    host.innerHTML = c.html;
    const root = host.querySelector(c.root);
    eq(root.matches(`:state(${c.state})`), false, `${c.state} before the driver`);
    try { await apply(c, root, { drive, host }); reached.push(c.state); } catch (e) { reached.push(`${c.state}: ${/did not produce/.test(e.message) ? 'threw' : e.message}`); }
    host.remove();
  }
  eq(reached, ['on', 'lit', 'never: threw'], 'what each driver reached');
});

await test('conformance: a right row passes; a wrong one fails saying what it expected', async () => {
  const good = await runRow(fixture(), row({ states: { on: true }, changes: 1, focus: 't-conf' }), { host: hostIn(), drive });
  eq([good.keys, good.roles, good.focus], [[], [], []], 'the right row');
  const wrong = await runRow(fixture(), row({ states: { on: false }, changes: 2 }), { host: hostIn(), drive });
  eq(wrong.keys, [':state(on) is true, not false', '1 change events, not 2'], 'the wrong row');
  const elsewhere = await runRow(fixture(), row({ focus: 'next' }), { host: hostIn(), drive });
  eq(elsewhere.keys, ['focus is on <t-conf>, not past the mount'], 'focus expected past the mount');
});

await test('conformance: a row whose expect holds before its keys fails', async () => {
  const r = await runRow(fixture(), row({ states: { on: false } }, { keys: ['a'] }), { host: hostIn(), drive });
  eq(r.keys, ['its expect already holds before the keys, so the row proves nothing'], 'the vacuous row');
});

await test('conformance: disabled, a row changes nothing; a fixture that ignores disabled fails', async () => {
  const held = await runRow(fixture(), row({ states: { on: true } }), { host: hostIn(), drive, disabled: true });
  eq(held.keys, [], 'a fixture that honours disabled');
  const leaky = await runRow(fixture('t-conf-leaky'), row({ states: { on: true } }), { host: hostIn(), drive, disabled: true });
  eq(leaky.keys, ['disabled, the keys fired change', 'disabled, the keys changed the mount (its markup, value, states or open popovers)'], 'a fixture that ignores disabled');
});

await test('conformance: roles are named and owned, and id references resolve', async () => {
  const faults = (html) => { const host = hostIn(); host.innerHTML = html; const f = roles(host); host.remove(); return f; };
  eq(faults('<t-conf>Go</t-conf><div role="listbox" aria-label="L"><div role="group"><div role="option">A</div></div></div>'), [], 'a named button and an owned option');
  eq(faults('<t-conf></t-conf>'), ['<t-conf> (button) has no name'], 'no name');
  eq(faults('<t-conf title="Go"></t-conf>'), ['<t-conf> (button) has no name'], 'a title is no name');
  eq(faults('<div role="option">A</div>'), ['<div> (option) is not owned by listbox'], 'an option outside a listbox');
  eq(faults('<div role="listbox" aria-label="L"><div role="option">A</div></div><div role="option">B</div>').length, 1, 'an option with no id beside a listbox is not owned by it');
  eq(faults('<div role="tree" aria-label="T"><div role="treeitem">A<div role="group"><div role="treeitem">B<div role="group"><div role="treeitem">C</div></div></div></div></div></div>'), [], 'a treeitem in a group in a treeitem is owned by the tree');
  eq(faults('<div role="tree" aria-label="T"><div role="treeitem">A<div role="treeitem">B</div></div></div>').length, 1, 'a treeitem directly inside a treeitem, with no group, is not owned');
  eq(faults('<div role="treeitem">A<div role="group"><div role="treeitem">B</div></div></div>').length, 2, 'nested treeitems outside a tree are not owned');
  eq(faults('<div role="listbox" aria-label="L"></div>'), ['<div> (listbox) owns no option'], 'a listbox with no option');
  eq(faults('<t-conf aria-controls="nope">Go</t-conf>'), ["<t-conf> (button)'s aria-controls names nope, which is not in the document"], 'a dangling aria-controls');
});

await test('conformance: what is inert is not shown to the gate: a nameless element inside [inert] is not reported, one outside it is, and an owner fault is reported either way', async () => {
  const faults = (html) => { const host = hostIn(); host.innerHTML = html; const f = roles(host); host.remove(); return f; };
  eq(faults('<div inert><t-conf></t-conf></div>'), [], 'a nameless button under an inert ancestor is not in the accessibility tree: not reported');
  eq(faults('<div><t-conf></t-conf></div>'), ['<t-conf> (button) has no name'], 'the same button with no inert above it is reported');
  eq(faults('<div inert><div role="tab" aria-label="T">T</div></div>'), ['<div> (tab) is not owned by tablist'], 'an inert tab outside a tablist is still reported for its owner');
});

await test('conformance: what an open modal dialog hides is not shown to the gate: a nameless element outside it is not reported, one inside it is (L-092)', async () => {
  const host = hostIn();
  host.innerHTML = '<t-conf id="behind"></t-conf><dialog id="m" aria-label="Modal"><t-conf id="within"></t-conf></dialog>';
  host.querySelector('#m').showModal();
  eq(roles(host), ['<t-conf#within> (button) has no name'], 'only the nameless button inside the modal is reported; the one behind it is out of the tree');
  host.querySelector('#m').close();
  eq(roles(host).length, 1, 'closed: the button outside is reported, the one in the closed dialog is not drawn');
  host.remove();
});

// Two stacked modals (gap: the exemption took the first open modal in document order, not the top one): the lower is inert under the upper.
await test('conformance: of two stacked modal dialogs only the top one is shown to the gate, opened in document order or against it', async () => {
  const host = hostIn();
  try {
    host.innerHTML = '<dialog id="first" aria-label="First"><t-conf id="in-first"></t-conf></dialog><dialog id="second" aria-label="Second"><t-conf id="in-second"></t-conf></dialog>';
    const [first, second] = host.querySelectorAll('dialog');
    first.showModal(); second.showModal();
    eq(roles(host), ['<t-conf#in-second> (button) has no name'], 'the second opened last, on top: its fault is reported, the first\'s, under it, is not');
    second.close(); first.close();
    second.showModal(); first.showModal();
    eq(roles(host), ['<t-conf#in-first> (button) has no name'], 'the first opened last, on top: its fault is reported, the second\'s, under it, is not');
  } finally { host.querySelectorAll('dialog').forEach((d) => d.close()); host.remove(); }
});

// With focus in no open modal (on the body), document order is not the stacking order: the top one is the one shown last (gap: the fallback took the last in document order).
await test('conformance: with focus in no open modal, the top modal is the one shown last, not the last in document order', async () => {
  const host = hostIn();
  try {
    host.innerHTML = '<dialog id="first" aria-label="First"><t-conf id="in-first"></t-conf></dialog><dialog id="second" aria-label="Second"><t-conf id="in-second"></t-conf></dialog>';
    const [first, second] = host.querySelectorAll('dialog');
    const blur = () => { document.activeElement?.blur(); eq([first.contains(document.activeElement), second.contains(document.activeElement)], [false, false], 'focus is in neither dialog'); };
    second.showModal(); first.showModal(); blur();
    eq(roles(host), ['<t-conf#in-first> (button) has no name'], 'the first shown last, against document order, is on top: its fault is reported');
    first.close(); second.close();
    first.showModal(); second.showModal(); blur();
    eq(roles(host), ['<t-conf#in-second> (button) has no name'], 'the second shown last, in document order, is on top: its fault is reported');
    second.close();
    blur();
    eq(roles(host), ['<t-conf#in-first> (button) has no name'], 'the top one closed: the one under it is on top again');
  } finally { host.querySelectorAll('dialog').forEach((d) => d.close()); host.remove(); }
});

await test('conformance: tab stops are counted, and focus that draws nothing is found', async () => {
  const host = hostIn();
  host.innerHTML = '<t-conf>A</t-conf><t-conf>B</t-conf>';
  eq(await tabStops(host, drive), 2, 'two stops');
  host.innerHTML = '<t-conf>A</t-conf>';
  eq(await tabStops(host, drive), 1, 'one stop');
  host.innerHTML = '<t-conf class="bare">A</t-conf>';
  host.previousElementSibling.focus();
  await drive([{ press: 'Tab' }]);
  eq(focusShown(host), 'focus is on <t-conf>, which draws no outline, and no :state(active) element is where focus is', 'no outline');
  host.innerHTML = '<t-conf>A</t-conf>';
  host.previousElementSibling.focus();
  await drive([{ press: 'Tab' }]);
  eq(focusShown(host), null, 'an outline');
});
stage.replaceChildren();

// The caret-focus exemption (L-074): the field of an element with :state(caret-focus), its first text part, editable, draws its focus as the caret.
const CARET_FAULT = (tag) => `focus is on <${tag}>, which draws no outline, and no :state(active) element is where focus is`;
await test('conformance: focus shown by the caret passes only for the field of :state(caret-focus): its first text part, editable; another editable inside it is a fault', async () => {
  if (!customElements.get('t-caret')) customElements.define('t-caret', class extends HTMLElement { constructor() { super(); this.attachInternals().states.add('caret-focus'); } });
  const host = hostIn();
  host.innerHTML = '<t-caret><span><span id="e" data-part="text" tabindex="0" contenteditable="plaintext-only" style="outline:none">text</span></span><span id="s" tabindex="0" contenteditable="plaintext-only" style="outline:none">stray</span><span id="n" tabindex="0" style="outline:none">no caret</span></t-caret>';
  host.querySelector('#e').focus();
  eq(focusShown(host), null, 'the field, the first text part, editable, inside the state draws focus as its caret');
  host.querySelector('#s').focus();
  eq(focusShown(host), CARET_FAULT('span'), 'an editable element inside the state that is not its field is a fault');
  host.querySelector('#n').focus();
  eq(focusShown(host), CARET_FAULT('span'), 'a non-editable element inside the state is a fault');
  host.innerHTML = '<div><span id="e" data-part="text" tabindex="0" contenteditable="plaintext-only" style="outline:none">text</span></div>';
  host.querySelector('#e').focus();
  eq(focusShown(host), CARET_FAULT('span'), 'an editable element outside the state is a fault');
  host.remove();
});

// The active exemption: an item with :state(active) draws focus only where focus is (gap: any :state(active) in the host passed, wherever focus was).
await test('conformance: :state(active) shows focus only on the focused element, an ancestor of it, or what its aria-activedescendant names', async () => {
  if (!customElements.get('t-act')) customElements.define('t-act', class extends HTMLElement { static observedAttributes = ['data-active']; #i = this.attachInternals(); attributeChangedCallback() { if (this.hasAttribute('data-active')) this.#i.states.add('active'); else this.#i.states.delete('active'); } });
  const host = hostIn();
  const at = (html, focus) => { host.innerHTML = html; host.querySelector(focus).focus(); return focusShown(host); };
  const bare = 'tabindex="0" style="outline:none"';
  eq(at(`<span id="f" ${bare}>here</span><t-act data-active>elsewhere</t-act>`, '#f'), CARET_FAULT('span'), 'an active item beside focus, not named by it, is a fault');
  eq(at(`<span id="f" ${bare} aria-activedescendant="other">here</span><t-act id="x" data-active>elsewhere</t-act><span id="other">o</span>`, '#f'), CARET_FAULT('span'), 'an aria-activedescendant that names another element is a fault');
  eq(at(`<t-act id="f" data-active ${bare}>here</t-act>`, '#f'), null, 'the focused element is the active one');
  eq(at(`<t-act data-active><span id="f" ${bare}>cell</span></t-act>`, '#f'), null, 'focus is inside the active one (a row whose cell has focus)');
  eq(at(`<div aria-activedescendant="x"><span id="f" ${bare}>text</span></div><t-act id="x" data-active>row</t-act>`, '#f'), null, 'an ancestor of focus names the active one by aria-activedescendant');
  eq(at(`<span id="f" ${bare} aria-activedescendant="x">text</span><t-act id="x" data-active>row</t-act>`, '#f'), null, 'the focused element names the active one by aria-activedescendant');
  host.remove();
});

// The popup cases (gap: no driver opened a popover, so a reach case measured it closed): an `open` case is reached only when its popup is drawn.
class TPop extends HTMLElement {
  static shows = true;
  internals = this.attachInternals();
  connectedCallback() {
    this.internals.role = 'button';
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); this.internals.states.add('open'); if (this.constructor.shows) this.querySelector('[popover]').showPopover(); });
  }
}
customElements.define('t-pop', TPop);
customElements.define('t-pop-shut', class extends TPop { static shows = false; });
await test('conformance: an open case whose state is set but whose popup is not drawn throws; one whose popup is drawn is reached', async () => {
  const reach = async (tag) => {
    const m = { id: 'pop', tag, props: [], example: `<${tag}>Go<div popover="manual">Panel</div></${tag}>`, states: [{ name: 'open', means: 'open', reach: 'Enter', drive: { keys: ['Enter'] } }] };
    const c = cases(m).find((x) => x.state === 'open');
    const host = hostIn();
    host.innerHTML = c.html;
    const root = host.querySelector(c.root);
    try { await apply(c, root, { drive, host }); return [root.matches(':state(open)'), 'reached']; } catch (e) { return [root.matches(':state(open)'), /did not produce/.test(e.message) ? 'threw' : e.message]; } finally { host.querySelectorAll(':popover-open').forEach((p) => p.hidePopover()); host.remove(); document.querySelectorAll('span[data-paint]').forEach((s) => s.remove()); }
  };
  eq(await reach('t-pop'), [true, 'reached'], 'the state set and the popover drawn: reached');
  eq(await reach('t-pop-shut'), [true, 'threw'], 'the state set and the popover closed: the driver did not produce it');
});

// Reach reads what is drawn (gap: snapshot() read a closed popup's computed longhands, so a property of the popup "reached" while nothing showed). With { drawn: true },
// the reach lines' mode, an element in a closed popover or dialog is left out; the default, docs/loops/token-blocks/paint.mjs's, still reads every element.
await test('conformance: a reach snapshot leaves out a closed popover or dialog, and reads it once it shows', async () => {
  const host = hostIn();
  try {
    host.innerHTML = '<div id="pop" popover="manual" style="background-color:var(--t-face, red)"><span style="color:var(--t-face, red)">p</span></div><dialog id="dlg" style="background-color:var(--t-face, red)">d</dialog><span>x</span>';
    const pop = host.querySelector('#pop'), dlg = host.querySelector('#dlg');
    const moves = (opts) => { const a = JSON.stringify(snapshot(host, opts)); host.style.setProperty('--t-face', 'blue'); const b = JSON.stringify(snapshot(host, opts)); host.style.removeProperty('--t-face'); return a !== b; };
    eq([moves(), moves({ drawn: true })], [true, false], 'closed: the default snapshot reads the popups\' styles, the reach one does not');
    pop.showPopover();
    eq(moves({ drawn: true }), true, 'the popover shown: the reach snapshot reads it');
    pop.hidePopover(); dlg.show();
    eq(moves({ drawn: true }), true, 'the dialog open: the reach snapshot reads it');
  } finally { host.querySelectorAll('dialog').forEach((d) => d.close()); host.querySelectorAll(':popover-open').forEach((p) => p.hidePopover()); host.remove(); }
});
