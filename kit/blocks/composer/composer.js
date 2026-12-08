// @ts-check
/**
 * composer.js: BlockComposer, the class of <block-composer>. Importing it registers nothing; composer.define.js does.
 *
 *   <block-composer model="opus" effort="1" efforts="Low,Medium,High">
 *     <ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything"></ui-textarea>
 *     <div data-part="bar">
 *       <ui-button data-part="add" variant="quiet" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button>
 *       <ui-menu data-part="tools" aria-label="Tools"><ui-menu-item value="files"><ui-icon name="paperclip"></ui-icon>Add files<span>Upload from your computer</span></ui-menu-item>…</ui-menu>
 *       <ui-button data-part="model" variant="quiet">Model <ui-icon name="caret-down" size="sm"></ui-icon></ui-button>
 *       <ui-menu data-part="models" aria-label="Model"><div role="group" aria-label="Select model"><ui-menu-item type="radio" value="opus">Opus</ui-menu-item>…</div></ui-menu>
 *       <ui-button data-part="effort" variant="quiet">Medium</ui-button>
 *       <ui-popover data-part="effort-panel" for="" aria-label="Effort"><div><span data-part="effort-name"></span><ui-button data-part="effort-reset" …>Reset</ui-button><ui-slider data-part="effort-slider" min="0" max="2" step="1" aria-label="Effort"></ui-slider></div></ui-popover>
 *       <ui-button data-part="dictate" variant="quiet" aria-label="Dictate"><ui-icon name="microphone"></ui-icon></ui-button>
 *       <ui-button data-part="voice" variant="primary" aria-label="Voice"><ui-icon name="waveform"></ui-icon></ui-button>
 *       <ui-button data-part="send" variant="primary" aria-label="Send" hidden><ui-icon name="arrow-up"></ui-icon></ui-button>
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
 * The model button gives way when the row has no room (D124): when its label is clipped to less than one control height, the block drops the label
 * and the button is its caret alone (the button's own :state(icon-only), so round), named by an aria-label holding the model's label (written only where the author
 * wrote none or an empty one; a leading icon goes with the label, and a button with no caret keeps its label); it gets the label back when room returns (a resize, a model pick, a text size change). The row is measured in the frame after a resize.
 * States: `empty` (no text), `multiline` (the text has a line break), `dictating`, `open` (the tools menu, the models menu or the effort panel is open), `compact` (the model button shows its caret alone).
 */
import { UIElement } from '../../core/element.js';

let counter = 0;
/** The first non-blank text node among an element's children, made if there is none; the node. @param {Element} el @param {string} text @returns {Text} */
const setLabel = (el, text) => {
  let node = [...el.childNodes].find((n) => n.nodeType === 3 && (n.nodeValue ?? '').trim());
  if (!node) { node = el.ownerDocument.createTextNode(text); el.prepend(node); }
  if (node.nodeValue !== text) node.nodeValue = text;
  return node;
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
  /** The chosen model's label, the model button's text node, whether the label is dropped, and whether the aria-label on the button is the block's. */
  #label = '';
  /** @type {Text | null} */ #node = null;
  #dropped = false;
  #ownsName = false;
  #fitRun = 0;
  /** The observer on the model button's children and text, so the block's own writes can be taken back unseen. @type {MutationObserver | null} */
  #rewrite = null;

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
    if (!items.length) {
      // No models menu: the button's own first text is its label, which the block still drops and gives back.
      const own = this.#part('model');
      if (own) {
        // The page writes the label's text in place (node.data = …) while it is dropped: that is the label now, and nothing of ours is written over it.
        const written = this.#dropped && this.#node?.isConnected && this.#node.nodeValue ? this.#node.nodeValue : null;
        if (written !== null) this.#label = written;
        this.#show(own, written === null);
        const node = [...own.childNodes].find((n) => n.nodeType === 3 && (n.nodeValue ?? '').trim());
        this.#node = /** @type {Text | null} */ (node ?? null);
        this.#label = node?.nodeValue ?? '';
        this.#schedule();
      }
      return;
    }
    const value = (/** @type {any} */ i) => String(i.value ?? i.getAttribute('value') ?? '');
    let chosen = items.find((i) => value(i) === this.model) ?? items.find((i) => i.hasAttribute('checked')) ?? items[0];
    if (this.model !== value(chosen)) this.model = value(chosen);
    for (const i of items) { const on = i === chosen; if (/** @type {any} */ (i).checked !== on) /** @type {any} */ (i).checked = on; }
    const button = this.#part('model');
    this.#label = labelOf(chosen);
    if (button) { this.#show(button); this.#node = this.#ours(() => setLabel(button, this.#label)); this.#schedule(); }
  }

  /** A write of the block's own to the model button, which the page's observer is not told of. @template T @param {() => T} write @returns {T} */
  #ours(write) {
    const result = write();
    this.#rewrite?.takeRecords();
    return result;
  }

  /** The label back on the model button, the name written for it gone. @param {HTMLElement} button @param {boolean} [write] false when the page's text stands in its place */
  #show(button, write = true) {
    if (!this.#dropped) return;
    this.#dropped = false;
    if (this.#node && write) { const node = this.#node; this.#ours(() => { node.nodeValue = this.#label; }); }
    if (this.#ownsName) { button.removeAttribute('aria-label'); this.#ownsName = false; }
    this.state('compact', false);
  }

  /** The label out of the model button, which keeps its name. @param {HTMLElement} button */
  #drop(button) {
    if (this.#dropped || !this.#node) return;
    this.#dropped = true;
    const node = this.#node;
    this.#ours(() => { node.nodeValue = ''; });
    if (!button.getAttribute('aria-label')?.trim()) { button.setAttribute('aria-label', this.#label); this.#ownsName = true; }
    this.state('compact', true);
  }

  #raf = 0;
  /** A fit in the next frame. */
  #schedule() {
    cancelAnimationFrame(this.#raf);
    this.#raf = requestAnimationFrame(() => { if (this.isConnected) this.hold(this.#fit()); });
  }

  /**
   * The label is dropped when, cut with an ellipsis, it would be narrower than one control height. A dropped label is put back first and
   * measured after the button's own mark has run (its observer is a microtask), so what is read is the button with its label.
   */
  async #fit() {
    const button = this.#part('model');
    if (!button || !this.#node) return;
    const run = ++this.#fitRun;
    if (this.#dropped) { this.#show(button); await Promise.resolve(); if (run !== this.#fitRun) return; }
    // A button with no caret has nothing to drop to: it keeps its label (a pick), cut by its ellipsis.
    if (!button.querySelector(':scope > ui-icon')) return;
    // One coordinate space, the layout's, in fractions of a pixel: computed lengths (offset* and client* are whole pixels, which dropped a label a fraction short of a control at 10px, and a viewport rect is scaled by
    // an ancestor's transform or zoom). A button not drawn has none: nothing is read.
    if (!button.offsetHeight) return;
    const len = (/** @type {string} */ v) => parseFloat(v) || 0;
    const borderBox = (/** @type {CSSStyleDeclaration} */ c, /** @type {'width' | 'height'} */ axis) => {
      const [a, b] = axis === 'width' ? ['Left', 'Right'] : ['Top', 'Bottom'];
      return c.boxSizing === 'border-box' ? len(c[axis]) : len(c[axis]) + len(c[`padding${a}`]) + len(c[`padding${b}`]) + len(c[`border${a}Width`]) + len(c[`border${b}Width`]);
    };
    const bs = getComputedStyle(button);
    const height = borderBox(bs, 'height');
    // The room is the button's inside less its end cells (a leading icon's too: the label is what is left between them).
    const icons = [...button.children].filter((c) => c.localName === 'ui-icon');
    const cell = (/** @type {Element | undefined} */ i, /** @type {string} */ state) => (i && button.matches(`:state(${state})`) ? len(getComputedStyle(i).width) : 0);
    const room = borderBox(bs, 'width') - len(bs.borderLeftWidth) - len(bs.borderRightWidth) - cell(icons.at(-1), 'icon-end') - (icons.length > 1 ? cell(icons[0], 'icon-start') : 0);
    if (button.scrollWidth > button.clientWidth + 0.5 && room < height) this.#drop(button);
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
    // The row's size, and the other buttons' (a text size or an effort name changes theirs), refit the model button; a composer shown late gets its box with the row. The model
    // button's own size is not watched, since dropping its label changes it; its children are, so a page's rewrite is read again.
    this.effect(() => {
      if (typeof ResizeObserver !== 'function') return undefined;
      const ro = new ResizeObserver(() => this.#schedule());
      const bar = this.#part('bar');
      if (bar) { ro.observe(bar); for (const b of bar.querySelectorAll(':scope > ui-button')) if (b.getAttribute('data-part') !== 'model') ro.observe(b); }
      const model = this.#part('model');
      // The page rewrites the model button's children: the label and the name are read again.
      const rewrite = this.#rewrite = new MutationObserver(() => this.#syncModel());
      if (model) rewrite.observe(model, { childList: true, characterData: true, subtree: true });
      this.#schedule();
      return () => { cancelAnimationFrame(this.#raf); ro.disconnect(); rewrite.disconnect(); this.#rewrite = null; };
    });
    this.#sync();
  }
}
