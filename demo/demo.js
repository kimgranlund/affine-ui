// The demo's own code: two components grown from the foundation, and the page wiring.
import './icons.js';
import { UIElement, define } from '../kit/core/element.js';
import { UIFormElement } from '../kit/core/form.js';
import { html, repeat } from '../kit/core/html.js';
import { openDialog } from '../kit/core/dialog.js';
import { revealPassword } from '../kit/core/password.js';
import { startLens } from '../kit/core/lens.js';
import '../kit/components/icon/icon.define.js';
import '../kit/components/button/button.define.js';
import '../kit/components/field/field.define.js';
import '../kit/components/field-group/field-group.define.js';
import '../kit/components/input/input.define.js';
import '../kit/components/select/select.define.js';
import '../kit/components/option/option.define.js';
import '../kit/components/number/number.define.js';
import '../kit/components/textarea/textarea.define.js';
import '../kit/components/slider/slider.define.js';
import '../kit/components/checkbox/checkbox.define.js';
import '../kit/components/switch/switch.define.js';
import '../kit/components/radio-group/radio-group.define.js';
import '../kit/components/checkbox-group/checkbox-group.define.js';
import '../kit/components/radio/radio.define.js';
import '../kit/components/stack/stack.define.js';
import '../kit/components/card/card.define.js';
import '../kit/components/join/join.define.js';
import '../kit/components/tier/tier.define.js';
import '../kit/components/locale/locale.define.js';
import '../kit/components/popover/popover.define.js';
import '../kit/components/tooltip/tooltip.define.js';
import '../kit/components/hover-card/hover-card.define.js';
import '../kit/components/menu/menu.define.js';
import '../kit/components/menu-item/menu-item.define.js';
import '../kit/components/context-menu/context-menu.define.js';
import '../kit/components/menubar/menubar.define.js';
import '../kit/components/disclosure/disclosure.define.js';
import '../kit/components/accordion/accordion.define.js';
import '../kit/components/tabs/tabs.define.js';
import '../kit/components/tab/tab.define.js';
import '../kit/components/tab-panel/tab-panel.define.js';
import '../kit/components/carousel/carousel.define.js';
import '../kit/components/listbox/listbox.define.js';
import '../kit/components/combobox/combobox.define.js';
import '../kit/components/toggle-group/toggle-group.define.js';
import '../kit/components/toolbar/toolbar.define.js';
import '../kit/components/calendar/calendar.define.js';
import '../kit/components/otp/otp.define.js';
import '../kit/components/date-picker/date-picker.define.js';
import '../kit/components/tree/tree.define.js';
import '../kit/components/tree-item/tree-item.define.js';
import '../kit/components/grid/grid.define.js';
import '../kit/components/treegrid/treegrid.define.js';
import '../kit/components/avatar/avatar.define.js';
import '../kit/components/progress/progress.define.js';
import '../kit/components/spinner/spinner.define.js';
import '../kit/components/splitter/splitter.define.js';
import '../kit/components/upload/upload.define.js';
import '../kit/components/list/list.define.js';
import '../kit/components/text/text.define.js';
import '../kit/components/image/image.define.js';
import '../kit/blocks/command/command.define.js';
import '../kit/blocks/composer/composer.define.js';
import '../kit/blocks/nav-menu/nav-menu.define.js';
import '../kit/blocks/dialog/dialog.define.js';
import { toast } from '../kit/core/toast.js';
import { TierContext } from '../kit/components/tier/tier.js';

/* A component from UIElement: a template and a consumed context. Its look is in index.html: plain CSS on the tag. */
class DemoTierNote extends UIElement {
  connected() { this.tier = this.consume(TierContext); }
  render() { return html`This block sits in the <strong>${this.tier}</strong> tier. It found that out from the nearest &lt;ui-tier&gt;, through context.`; }
}
define('demo-tier-note', DemoTierNote);

/* A component from UIFormElement: a 1 to 5 rating that submits, validates and resets like a native control. */
class DemoRating extends UIFormElement {
  static role = 'slider';
  static props = { max: { type: Number, default: 5 } };
  connected() {
    this.tabIndex = 0;
    this.effect(() => { this.internals.ariaValueNow = this.value || '0'; this.internals.ariaValueMax = String(this.max); this.internals.ariaValueMin = '0'; });
    this.listen(this, 'keydown', (e) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (step) { e.preventDefault(); this.pick(Math.min(this.max, Math.max(0, Number(this.value || 0) + step))); }
    });
  }
  pick(n) {
    this.value = n ? String(n) : '';
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
  problem() { return this.required && !this.value ? { flags: { valueMissing: true }, message: 'Please pick a rating.' } : null; }
  render() {
    const stars = Array.from({ length: this.max }, (_, i) => i + 1);
    return html`${repeat(stars, (n) => n, (n) => html`<button type="button" tabindex="-1" aria-hidden="true" class=${() => (Number(this.value) >= n ? 'on' : '')} @click=${() => this.pick(n)}></button>`)}`;
  }
}
define('demo-rating', DemoRating);

/* Page wiring: plain DOM, since the components are plain elements. */
const form = document.querySelector('#signup');
const out = document.querySelector('#out');
/* A file is shown by its name; several under one name make a list. */
const shown = (f) => { const o = {}; for (const [k, v] of new FormData(f)) { const x = v instanceof File ? v.name : v; o[k] = k in o ? [].concat(o[k], x) : x; } return o; };
const show = (note) => { out.textContent = `${note}\n${JSON.stringify(shown(form), null, 2)}`; };
form.addEventListener('submit', (e) => { e.preventDefault(); show('Submitted:'); });
form.addEventListener('change', () => show('Form data now:'));
form.addEventListener('reset', () => queueMicrotask(() => show('Reset to:')));
customElements.whenDefined('ui-input').then(() => queueMicrotask(() => show('Form data now:')));

const scope = document.querySelector('#scope'), size = document.querySelector('#size'), sizeOut = document.querySelector('#size-out');
const measure = () => {
  scope.style.fontSize = size.value + "px";
  const b = scope.querySelector('ui-button').getBoundingClientRect().height;
  sizeOut.textContent = `${size.value}px text, ${b}px controls`;
};
size.addEventListener('input', () => { scope.style.fontSize = size.value + 'px'; requestAnimationFrame(measure); });
customElements.whenDefined('ui-button').then(() => requestAnimationFrame(measure));

const tier = document.querySelector('#tier');
document.querySelector('#tier-pick').addEventListener('change', (e) => { tier.tier = e.target.value; });

/* The scheme select: System follows the OS, Light and Dark force a scheme with data-theme on the root. */
document.querySelector('#scheme').addEventListener('change', (e) => {
  const mode = e.target.value;
  if (mode === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', mode);
});

/* The password pattern: the button shows the password and hides it again. */
revealPassword(document.querySelector('input.password'), document.querySelector('#show-password'));

/* The dialog pattern: openDialog resolves to the button pressed, or '' on Escape. */
document.querySelector('#open-dialog').addEventListener('click', async () => {
  const answer = await openDialog(document.querySelector('#demo-dialog'));
  document.querySelector('#dialog-answer').textContent = `Answer: ${answer || 'Escape'}`;
});

/* A form's data, with a key that repeats (a listbox with many chosen) read as a list. */
const dataOf = (f) => { const o = {}; for (const [k, v] of new FormData(f)) o[k] = k in o ? [].concat(o[k], v) : v; return o; };
const wire = (form, pre, ...events) => {
  const show = (note) => { pre.textContent = `${note}\n${JSON.stringify(dataOf(form), null, 2)}`; };
  for (const e of events) form.addEventListener(e, () => show('Form data now:'));
  form.addEventListener('submit', () => show('Submitted:'));
  form.addEventListener('reset', () => queueMicrotask(() => show('Reset to:')));
  Promise.all(['ui-listbox', 'ui-combobox', 'ui-date-picker', 'ui-otp'].map((t) => customElements.whenDefined(t))).then(() => queueMicrotask(() => show('Form data now:')));
};
wire(document.querySelector('#issues'), document.querySelector('#issues-out'), 'change');
wire(document.querySelector('#book'), document.querySelector('#book-out'), 'input', 'change');

/* Menus: a click on an item says what was chosen. */
document.querySelector('#file-menu').addEventListener('click', (e) => {
  const item = e.target.closest('ui-menu-item[value]');
  if (item) document.querySelector('#menu-out').textContent = `Chose: ${item.getAttribute('value')}`;
});

/* Overlays: toast() resolves to how the toast ended; the drawer opens as the dialog does. */
const overlayOut = document.querySelector('#overlay-out');
document.querySelector('#toast-btn').addEventListener('click', async () => {
  const how = await toast('Draft saved.', { action: 'Undo', timeout: 8000 });
  overlayOut.textContent = `The toast ended by: ${how}`;
});
/* Status: a toast in each tone; only the critical one is announced assertively (kit/core/toast.js). */
document.querySelector('#tones-btn').addEventListener('click', () => {
  for (const [tone, text] of [['critical', 'Upload failed.'], ['warning', 'Storage nearly full.'], ['success', 'Published.'], ['information', 'A new version is ready.']]) toast(text, { tone, timeout: 8000 });
});
document.querySelector('#open-drawer').addEventListener('click', async () => {
  const answer = await openDialog(document.querySelector('#demo-drawer'));
  overlayOut.textContent = `The drawer answered: ${answer || 'Escape'}`;
});

/* Pickers, dates: the tree and the calendar report what they hold. */
document.querySelector('#files').addEventListener('change', (e) => { if (e.target.localName === 'ui-tree') document.querySelector('#tree-out').textContent = `Selected: ${e.target.value}`; });
document.querySelector('#cal').addEventListener('change', (e) => { document.querySelector('#cal-out').textContent = `Chosen: ${e.target.value}`; });

/* The composer: what it fires is written under it. */
const composerOut = document.querySelector('#composer-out');
for (const type of ['submit', 'tool', 'dictate', 'voice']) document.querySelector('#composer-demo').addEventListener(type, (e) => { composerOut.textContent = `${type}: ${JSON.stringify(e.detail ?? {})}`; });

/* The command palette: Ctrl+K or Cmd+K opens it, and `command` says which was run. */
const palette = document.querySelector('#palette');
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); palette.open(); }
});
palette.addEventListener('command', (e) => {
  const { value, label } = e.detail;
  document.querySelector('#command-out').textContent = `Ran: ${label}`;
  if (value === 'dark' || value === 'light') { document.documentElement.setAttribute('data-theme', value); document.querySelector('#scheme').value = value; }
  else if (document.getElementById(value)) location.hash = value;
});

/* Liquid Glass's lens (kit/core/lens.js): where a region of the page names data-material="liquid-glass", its glass bends what is behind it at the rim, in Chromium. */
startLens({ attribute: 'data-material', value: 'liquid-glass' });
