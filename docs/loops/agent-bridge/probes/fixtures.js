// Fixture elements for the reviewer's probes: built with proposeChange and static agent only (public core surface).
import { UIElement, define } from '/kit/core/element.js';
export { BEFORECHANGE } from '/kit/core/change.js';
export { createAgent, agentTools, registerTools } from '/kit/core/agent.js';
import { settled } from '/kit/core/signals.js';

class PField extends UIElement {
  static props = { value: String, placeholder: String, required: Boolean, disabled: Boolean, readonly: Boolean };
  static agent = { component: 'input', key: 'value', state: ['placeholder', 'required', 'errors'], actions: ['setValue', 'clear', 'check', 'echo'] };
  get errors() { return this.hasAttribute('show-errors') && this.value ? [`"${this.value}" is too short`] : undefined; }
  setValue(v) { return this.proposeChange('value', v, { reason: 'imperative' }); }
  clear() { return this.proposeChange('value', '', { reason: 'imperative' }); }
  check() { throw new Error(`"${this.value}" is not a valid value`); }
  echo() { return this.value; }
}
define('p-field', PField);
class PList extends UIElement {
  static props = { value: String, open: Boolean };
  static agent = { component: 'select', key: 'value', state: ['open'], actions: ['setValue', 'setOpen'], items: 'options' };
  options() { return (this.getAttribute('items') ?? '').split('|').filter(Boolean).map((t) => ({ value: t.toLowerCase(), label: t })); }
  setValue(v) { const item = this.options().find((i) => i.value === v || i.label.toLowerCase() === String(v).toLowerCase()); if (!item) throw new Error(`No item ${v}`); return this.proposeChange('value', item.value, { reason: 'imperative' }); }
  setOpen(open) { this.open = !!open; }
}
define('p-list', PList);
class PRange extends UIElement {
  static props = { value: Number };
  static agent = { component: 'slider', key: 'value', actions: ['setValue'], commits: ['value'] };
  setValue(v) { return this.proposeChange('value', v, { reason: 'imperative' }); }
  move(v, cancelable = true) { return this.proposeChange('value', v, { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'pen' }), announce: 'input', cancelable }); }
  release() { this.announce('change'); }
}
define('p-range', PRange);
class PToggle extends UIElement {
  static props = { checked: Boolean };
  static agent = { component: 'checkbox', key: 'checked', actions: ['toggle'] };
  connected() { this.listen(this, 'click', (event) => this.proposeChange('checked', !this.checked, { reason: 'press', event })); }
  toggle() { return this.proposeChange('checked', !this.checked, { reason: 'imperative' }); }
}
define('p-toggle', PToggle);
class PButton extends UIElement {
  static props = { disabled: Boolean };
  static agent = { component: 'button', actions: ['press'] };
  press() { this.presses = (this.presses ?? 0) + 1; }
}
define('p-button', PButton);
class PBox extends UIElement { static agent = { component: 'box', actions: [] }; }
define('p-box', PBox);

export const stage = document.getElementById('stage');
export const mount = async (markup) => { stage.innerHTML = markup; await settled(); await settled(); return stage; };
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const field = (label, attrs = '') => `<p-field aria-label="${label}" ${attrs}></p-field>`;
export const probe = {};
export const record = async (name, fn) => { try { probe[name] = await fn(); } catch (e) { probe[name] = `THREW ${e?.message ?? e}`; } };
export const done = () => { window.probe = probe; };
