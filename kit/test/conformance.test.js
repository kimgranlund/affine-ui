// The conformance gate's own parts proved on a fixture element (docs/loops/parity/plan.md, L1 and L2): a state's `drive` in kit/test/cases.js,
// and each judgement of kit/test/conformance.js, which scripts/check.mjs runs on every keymap. Each fault is made here, so a judgement that
// stops biting fails this file and not a component's line.
import { stage, eq, test, drive } from './harness.js';
import { runRow, roles, tabStops, focusShown } from './conformance.js';
import { cases, apply } from './cases.js';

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

await test('conformance: tab stops are counted, and focus that draws nothing is found', async () => {
  const host = hostIn();
  host.innerHTML = '<t-conf>A</t-conf><t-conf>B</t-conf>';
  eq(await tabStops(host, drive), 2, 'two stops');
  host.innerHTML = '<t-conf>A</t-conf>';
  eq(await tabStops(host, drive), 1, 'one stop');
  host.innerHTML = '<t-conf class="bare">A</t-conf>';
  host.previousElementSibling.focus();
  await drive([{ press: 'Tab' }]);
  eq(focusShown(host), 'focus is on <t-conf>, which draws no outline, and nothing is :state(active)', 'no outline');
  host.innerHTML = '<t-conf>A</t-conf>';
  host.previousElementSibling.focus();
  await drive([{ press: 'Tab' }]);
  eq(focusShown(host), null, 'an outline');
});
stage.replaceChildren();

// The caret-focus exemption (L-074): a focused element that is editable, inside an element with :state(caret-focus), draws its focus as the caret.
await test('conformance: focus shown by the caret passes only for an editable element inside :state(caret-focus)', async () => {
  if (!customElements.get('t-caret')) customElements.define('t-caret', class extends HTMLElement { constructor() { super(); this.attachInternals().states.add('caret-focus'); } });
  const host = hostIn();
  host.innerHTML = '<t-caret><span id="e" tabindex="0" contenteditable="plaintext-only" style="outline:none">text</span><span id="n" tabindex="0" style="outline:none">no caret</span></t-caret>';
  host.querySelector('#e').focus();
  eq(focusShown(host), null, 'an editable element inside the state draws focus as its caret');
  host.querySelector('#n').focus();
  eq(focusShown(host), 'focus is on <span>, which draws no outline, and nothing is :state(active)', 'a non-editable element inside the state is a fault');
  host.innerHTML = '<div><span id="e" tabindex="0" contenteditable="plaintext-only" style="outline:none">text</span></div>';
  host.querySelector('#e').focus();
  eq(focusShown(host), 'focus is on <span>, which draws no outline, and nothing is :state(active)', 'an editable element outside the state is a fault');
});
