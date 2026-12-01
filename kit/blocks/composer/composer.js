// @ts-check
/**
 * composer.js: BlockComposer, the class of <block-composer>. Importing it registers nothing; composer.define.js does.
 *
 *   <block-composer model="opus" effort="1" efforts="Low,Medium,High">
 *     <ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything"></ui-textarea>
 *     <div data-part="bar">
 *       <ui-button data-part="add" variant="quiet" size="sm" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button>
 *       <ui-menu data-part="tools" aria-label="Tools"><ui-menu-item value="files"><ui-icon name="paperclip"></ui-icon>Add files<span>Upload from your computer</span></ui-menu-item>…</ui-menu>
 *       <ui-button data-part="model" variant="quiet" size="sm">Model <ui-icon name="caret-down" size="sm"></ui-icon></ui-button>
 *       <ui-menu data-part="models" aria-label="Model"><div role="group" aria-label="Select model"><ui-menu-item type="radio" value="opus">Opus</ui-menu-item>…</div></ui-menu>
 *       <ui-button data-part="effort" variant="quiet" size="sm">Medium</ui-button>
 *       <ui-popover data-part="effort-panel" for="" aria-label="Effort"><div><span data-part="effort-name"></span><ui-button data-part="effort-reset" …>Reset</ui-button><ui-slider data-part="effort-slider" min="0" max="2" step="1" aria-label="Effort"></ui-slider></div></ui-popover>
 *       <ui-button data-part="dictate" variant="quiet" size="sm" aria-label="Dictate"><ui-icon name="microphone"></ui-icon></ui-button>
 *       <ui-button data-part="voice" variant="primary" size="sm" aria-label="Voice"><ui-icon name="waveform"></ui-icon></ui-button>
 *       <ui-button data-part="send" variant="primary" size="sm" aria-label="Send" hidden><ui-icon name="arrow-up"></ui-icon></ui-button>
 *     </div>
 *   </block-composer>
 *
 * A chat composer: a box holding a growing text area and a row of controls. The author writes every part; the block wires them and writes no markup of its own.
 *   `submit`    a plain event on the block (it does not bubble, so a form around it hears no submit), cancelable, detail { text, model, effort }:
 *               Enter in the text (not Shift+Enter, not during a composition, not a repeat) or the send button, with text typed. Unless it is
 *               cancelled the text is cleared and focus is on the text.
 *   `tool`      bubbles, detail { value }: a click on an item of the tools menu (not a disabled one).
 *   `dictate`   bubbles, detail { active }: the dictate button was pressed; the block toggles its aria-pressed.
 *   `voice`     bubbles: the voice button was pressed (shown while the text is empty; the send button is shown instead once there is text).
 * `model` is the value of the chosen item of the models menu; the block checks that item and writes its label as the model button's text
 * (the button's first text, which the block owns). `effort` is the index of a stop, `efforts` the comma-separated names of the stops: the
 * effort button shows the name; the panel's slider sets the index (its min is 0, its max the last stop, its step 1: the author writes them), its reset
 * button returns to the index the block had when it connected.
 * (ui-popover requires a for: write for="" and the block fills it.)
 * Ids: a part button or panel without an id gets one, and a menu or popover with no `for` gets its button's.
 * States: `empty` (no text), `multiline` (the text has a line break), `dictating`, `open` (the tools menu, the models menu or the effort panel is open).
 */
import { UIElement } from '../../core/element.js';

let counter = 0;
/** The first non-blank text node among an element's children, made if there is none. @param {Element} el @param {string} text */
const setLabel = (el, text) => {
  let node = [...el.childNodes].find((n) => n.nodeType === 3 && (n.nodeValue ?? '').trim());
  if (!node) { node = el.ownerDocument.createTextNode(text); el.prepend(node); }
  if (node.nodeValue !== text) node.nodeValue = text;
};
/** An item's own text, leaving out an icon and a description. @param {Element} item */
const labelOf = (item) => [...item.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').replace(/\s+/g, ' ').trim();

export class BlockComposer extends UIElement {
  static props = {
    model: String,
    effort: { type: Number, default: 0 },
    efforts: { type: String, default: 'Low,Medium,High' },
  };

  #uid = `composer-${++counter}`;
  /** The index `effort` had when it connected: what Reset returns to. */
  #effortAtStart = 0;

  /** @param {string} name @returns {HTMLElement | null} */
  #part(name) { return /** @type {HTMLElement | null} */ (this.querySelector(`[data-part="${name}"]`)); }
  get #input() { return /** @type {any} */ (this.#part('input')); }
  get #names() { return this.efforts.split(',').map((s) => s.trim()).filter(Boolean); }

  /** The name of the chosen stop. */
  get effortName() { const n = this.#names; return n[Math.min(Math.max(Math.round(this.effort), 0), n.length - 1)] ?? ''; }

  /** The text typed. */
  get text() { return String(this.#input?.value ?? ''); }

  /** An id on each part button, and a `for` on each popup that has none. */
  #wire() {
    for (const [trigger, popup] of [['add', 'tools'], ['model', 'models'], ['effort', 'effort-panel']]) {
      const button = this.#part(trigger), target = this.#part(popup);
      if (!button || !target) continue;
      if (!button.id) button.id = `${this.#uid}-${trigger}`;
      if (!target.getAttribute('for')) target.setAttribute('for', button.id);
    }
  }

  /** The send or the voice button by whether there is text; the states. */
  #sync() {
    const empty = !this.text.trim();
    const voice = this.#part('voice'), send = this.#part('send');
    if (voice && voice.hidden !== !empty) voice.hidden = !empty;
    if (send && send.hidden !== empty) send.hidden = empty;
    this.state('empty', empty);
    this.state('multiline', this.text.includes('\n'));
    const dictate = this.#part('dictate');
    this.state('dictating', dictate?.getAttribute('aria-pressed') === 'true');
    this.state('open', ['tools', 'models', 'effort-panel'].some((n) => this.#part(n)?.matches(':popover-open')));
  }

  /** The chosen model: the models menu's radio items follow `model`, and the button shows the chosen label. */
  #syncModel() {
    const items = [...this.querySelectorAll('[data-part="models"] ui-menu-item[type="radio"]')];
    if (!items.length) return;
    const value = (/** @type {any} */ i) => String(i.value ?? i.getAttribute('value') ?? '');
    let chosen = items.find((i) => value(i) === this.model) ?? items.find((i) => i.hasAttribute('checked')) ?? items[0];
    if (this.model !== value(chosen)) this.model = value(chosen);
    for (const i of items) { const on = i === chosen; if (/** @type {any} */ (i).checked !== on) /** @type {any} */ (i).checked = on; }
    const button = this.#part('model');
    if (button) setLabel(button, labelOf(chosen));
  }

  /** The effort: the button's name, the panel's name, the slider's place. */
  #syncEffort() {
    const max = Math.max(this.#names.length - 1, 0);
    const at = Math.min(Math.max(Math.round(this.effort), 0), max);
    if (this.effort !== at) { this.effort = at; return; }
    const button = this.#part('effort'), name = this.#part('effort-name'), slider = /** @type {any} */ (this.#part('effort-slider'));
    if (button) setLabel(button, this.effortName);
    if (name && name.textContent !== this.effortName) name.textContent = this.effortName;
    if (slider && Number(slider.value) !== at) slider.value = String(at);
  }

  /** Sends the text: `submit`, then the text is cleared and focus is on the text, unless it was cancelled. */
  #submit() {
    const input = this.#input;
    if (!input || input.isDisabled || !this.text.trim()) return false;
    const event = new CustomEvent('submit', { cancelable: true, detail: { text: this.text, model: this.model, effort: this.effortName } });
    if (!this.dispatchEvent(event)) return true;
    input.value = '';
    this.#sync();
    input.focus();
    return true;
  }

  connected() {
    this.#wire();
    this.#effortAtStart = this.effort;
    this.effect(() => { this.model; this.#syncModel(); });
    this.effect(() => { this.effort; this.efforts; this.#syncEffort(); });

    // Enter sends; Shift+Enter is the text area's own line break. Not during a composition, and not a repeat.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || !target || target.closest('ui-textarea') !== this.#input) return;
      if (event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      if (!event.repeat) this.#submit();
    }, { capture: true });

    this.listen(this, 'input', (/** @type {Event} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target === this.#input) { this.#sync(); return; }
      if (target === this.#part('effort-slider')) {
        const v = Math.round(Number(/** @type {any} */ (target).value));
        if (Number.isFinite(v) && v !== this.effort) this.effort = v;
      }
    });
    this.listen(this, 'change', (/** @type {Event} */ event) => {
      const item = event.target instanceof Element ? event.target.closest('ui-menu-item[type="radio"]') : null;
      if (!item || !item.closest('[data-part="models"]') || !(/** @type {any} */ (item).checked)) return;
      this.model = String(/** @type {any} */ (item).value ?? item.getAttribute('value') ?? '');
    });
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const item = target.closest('ui-menu-item');
      if (item && item.closest('[data-part="tools"]') && !item.matches('[disabled]')) {
        this.dispatchEvent(new CustomEvent('tool', { bubbles: true, detail: { value: String(/** @type {any} */ (item).value ?? item.getAttribute('value') ?? '') } }));
        return;
      }
      const button = target.closest('ui-button');
      if (!button || button.matches('[disabled], [aria-disabled="true"]')) return;
      const part = button.getAttribute('data-part');
      if (part === 'send') { event.preventDefault(); this.#submit(); }
      else if (part === 'voice') this.dispatchEvent(new CustomEvent('voice', { bubbles: true }));
      else if (part === 'dictate') {
        const active = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(active));
        this.#sync();
        this.dispatchEvent(new CustomEvent('dictate', { bubbles: true, detail: { active } }));
      } else if (part === 'effort-reset') this.effort = this.#effortAtStart;
    });
    this.listen(this, 'toggle', () => this.#sync(), { capture: true });
    this.#sync();
  }
}
