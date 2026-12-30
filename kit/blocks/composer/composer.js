// @ts-check
/**
 * composer.js: BlockComposer, the class of <block-composer>. Importing it registers nothing; composer.define.js does.
 *
 *   <block-composer model="sonnet" effort="1" efforts="Low,Medium,High">
 *     <ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything"></ui-textarea>
 *     <div data-part="bar">
 *       <ui-button data-part="add" variant="quiet" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button>
 *       <ui-menu data-part="tools" aria-label="Tools"><ui-menu-item value="files"><ui-icon name="paperclip"></ui-icon>Add files<span>Upload from your computer</span></ui-menu-item>…</ui-menu>
 *       <ui-button data-part="model" variant="text">Model <ui-icon name="caret-down" size="sm"></ui-icon></ui-button>
 *       <ui-menu data-part="models" aria-label="Model"><div role="group"><span data-part="label">Claude</span><ui-menu-item type="radio" value="sonnet" data-label="Claude Sonnet 5.6">Sonnet 5.6</ui-menu-item>…</div></ui-menu>
 *       <ui-button data-part="effort" variant="text">Medium</ui-button>
 *       <ui-popover data-part="effort-panel" for="" aria-label="Effort"><div><span data-part="effort-name"></span><ui-button data-part="effort-reset" …>Reset</ui-button><ui-slider data-part="effort-slider" min="0" max="2" step="1" aria-label="Effort"></ui-slider></div></ui-popover>
 *       <ui-button data-part="dictate" variant="quiet" aria-label="Dictate"><ui-icon name="microphone"></ui-icon></ui-button>
 *       <ui-button data-part="voice" variant="primary" aria-label="Voice"><ui-icon name="waveform"></ui-icon></ui-button>
 *       <ui-button data-part="send" variant="primary" aria-label="Send" hidden><ui-icon name="arrow-up"></ui-icon></ui-button>
 *       <ui-button data-part="stop" variant="primary" aria-label="Stop" hidden><ui-icon name="stop"></ui-icon></ui-button>
 *     </div>
 *   </block-composer>
 *
 * A chat composer: a box holding a growing text area and a row of controls. The author writes every part; the block wires them and writes no markup of its own.
 *   `submit`    a plain event on the block (it does not bubble, so a form around it hears no submit), cancelable, detail { text, model, effort }:
 *               Enter in the text (not Shift+Enter, not during a composition, not a repeat) or the send button, with text typed. Unless it is
 *               cancelled the text is cleared and focus is on the text.
 *   `tool`      bubbles, detail { value }: a click on an item of the tools menu (not a disabled one).
 *   `dictate`   bubbles, composed, cancelable, detail { active }: the dictate button was pressed; the block toggles its aria-pressed.
 *   `voice`     bubbles, composed, cancelable: the voice button was pressed (shown while the text is empty; the send button is shown instead once there is text).
 *   `stop`      bubbles, no detail, not cancelable: the stop button was pressed (shown, in the place of send and voice, while `busy`).
 * `busy` (a reply is running): the stop button is shown and send and voice are hidden; Enter in the text queues it instead of sending (D159): the block takes
 * :state(queued), the text stays, "Message queued" is announced, and when `busy` ends `submit` fires once with that text (unless it was edited, which cancels the queue;
 * a press of stop leaves the queue). `disabled`: the text area and every button of the row are disabled (the ones the block disabled come back when it ends) and no event fires.
 * Focus on send or voice when `busy` turns on moves to stop; on stop when it turns off, to the button then shown, else to the text.
 * `model` is the value of the chosen item of the models menu; the block checks that item and writes its label as the model button's text
 * (the button's first text, which the block owns; the item's data-label when it has one, else its own text, so a menu under a CLAUDE kicker can list "Sonnet 5.6" while the button reads "Claude Sonnet 5.6"). `effort` is the index of a stop, `efforts` the comma-separated names of the stops: the
 * effort button shows the name; the panel's slider sets the index (its min is 0, its max the last stop, its step 1: the author writes them), its reset
 * button returns to the index the block had when it connected.
 * (ui-popover requires a for: write for="" and the block fills it.)
 * Ids: a part button or panel without an id gets one, and a menu or popover with no `for` gets its button's.
 * The model button gives way when the row has no room (D124): when its label would be clipped (D189), the block drops the label
 * and the button is its caret alone (the button's own :state(icon-only), so round), named by an aria-label holding the model's label (written only where the author
 * wrote none or an empty one; a leading icon goes with the label, and a button with no caret keeps its label); it gets the label back when room returns (a resize, a model pick, a text size change).
 * The decision is core/fit.js's: the label is put back, the model button settles, and the room is read; the verdict is written whether or not it changed, so there is no band
 * (whole while it fits, dropped when it is clipped). It is refitted at once when the page's label is adopted, and in the frame after the row or any of its
 * buttons, the model button included, changes size; `settled` covers that frame.
 * `matches` (optional, D257): the author's list of rows, in groups each marked with the character that opens it (data-trigger, "@"); matches.js wires it. A pick fires `pick`, detail { trigger, value }; a bar button marked data-trigger opens the same list.
 * The send button: with a voice part, shown once there is text, in voice's place; with none, always shown and disabled while there is no text (D257), so the row never moves. Its `disabled` is then the block's.
 * `attachments` (optional, D160): a div of `span.chip`s the page writes and removes, above the text; drawn only while it holds a chip (CSS, :has). The block moves focus
 * when the focused chip is removed: to the next chip's remove button, else the previous chip's, else the text, so focus never falls to the body. It watches the part with a MutationObserver
 * (a removal is the page's own handler's, and no event says it), and the part is read when the block connects. The block adds no file logic: the tools menu's `tool` event is the page's to answer with a hidden `ui-upload`'s `pick()`.
 * States: `empty` (no text), `multiline` (the text has a line break), `dictating`, `open` (the tools menu, the models menu, the effort panel or the list of matches is open), `compact` (the model button shows its caret alone), `busy`, `disabled`, `queued`.
 */
import { UIElement } from '../../core/element.js';
import { signal, untracked } from '../../core/signals.js';
import { fit, lengths } from '../../core/fit.js';
import { announce } from '../../core/live.js';
import { matchList } from './matches.js';

let counter = 0;
/** The first non-blank text node among an element's children, made if there is none; the node. @param {Element} el @param {string} text @returns {Text} */
const setLabel = (el, text) => {
  let node = /** @type {Text | undefined} */ ([...el.childNodes].find((n) => n.nodeType === 3 && (n.nodeValue ?? '').trim()));
  if (!node) { node = el.ownerDocument.createTextNode(text); el.prepend(node); }
  if (node.nodeValue !== text) node.nodeValue = text;
  return node;
};
/** An item's label: its data-label, else its own text, leaving out an icon and a description. @param {Element} item */
const labelOf = (item) => item.getAttribute('data-label')?.replace(/\s+/g, ' ').trim() || [...item.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').replace(/\s+/g, ' ').trim();

export class BlockComposer extends UIElement {
  static props = {
    model: String,
    effort: { type: Number, default: 0 },
    efforts: { type: String, default: 'Low,Medium,High' },
    busy: Boolean,
    disabled: Boolean,
  };

  /** The words the block says (locale.js). */
  static phrases = { queued: 'Message queued' };

  #uid = `composer-${++counter}`;
  /** The index `effort` had when it connected: what Reset returns to. */
  #effortAtStart = 0;
  /** The chosen model's label, the model button's text node, whether the label is dropped, and whether the aria-label on the button is the block's. */
  #label = '';
  /** @type {Text | null} */ #node = null;
  #dropped = false;
  #ownsName = false;
  /** Bumped when the page's label has been adopted: a refit at once. */
  #refit = signal(0);
  /** The observer on the model button's children and text, so the block's own writes can be taken back unseen. @type {MutationObserver | null} */
  #rewrite = null;
  /** The text queued by Enter while busy, or null. */
  /** @type {string | null} */ #queued = null;
  /** What `disabled` turned off: the text area and the row's buttons that were not disabled already. @type {Set<Element>} */
  #locked = new Set();
  /** The chip that holds focus, and the part's chips as last seen: where focus goes when that chip is removed. @type {Element | null} */ #chipFocus = null;
  /** @type {Element[]} */ #chips = [];
  /** The list of matches, when the author wrote one. @type {ReturnType<typeof matchList> | null} */
  #matches = null;
  /** Whether `busy` has been applied once: the first run moves no focus. */
  #seen = false;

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

  /** The stop button while busy, else the send or the voice button by whether there is text (with no voice part the send button, disabled while there is none); the states. */
  #sync() {
    const empty = !this.text.trim(), busy = this.busy;
    const voice = this.#part('voice'), send = this.#part('send'), stop = this.#part('stop');
    if (voice && voice.hidden !== (busy || !empty)) voice.hidden = busy || !empty;
    const away = busy || (!!voice && empty);
    if (send && send.hidden !== away) send.hidden = away;
    // The one writer of this button's disabled where there is no voice part: #lock leaves it out.
    if (send && !voice) send.toggleAttribute('disabled', empty || this.disabled);
    if (stop && stop.hidden !== !busy) stop.hidden = !busy;
    this.state('empty', empty);
    this.state('multiline', this.text.includes('\n'));
    const dictate = this.#part('dictate');
    this.state('dictating', dictate?.getAttribute('aria-pressed') === 'true');
    this.state('open', ['tools', 'models', 'effort-panel', 'matches'].some((n) => this.#part(n)?.matches(':popover-open')));
  }

  /** Busy turned on or off: stop in the place of send and voice, and focus kept on a button across the swap. @param {boolean} busy */
  #swap(busy) {
    const at = this.ownerDocument.activeElement, stop = this.#part('stop');
    const held = (/** @type {(HTMLElement | null)[]} */ list) => !!at && list.some((b) => b?.contains(at));
    const from = held(busy ? [this.#part('send'), this.#part('voice')] : [stop]);
    // Stop is shown before send and voice go, so focus has somewhere to land; the other way the buttons come back first, then stop goes.
    if (busy && stop) stop.hidden = false;
    if (busy && from) stop?.focus();
    this.#sync();
    if (!busy && from) {
      const to = [this.#part('send'), this.#part('voice')].find((b) => b && !b.hidden && !b.matches('[disabled]')) ?? this.#input;
      to?.focus();
    }
  }

  /** `disabled` on: the text area and each button of the row take the attribute unless they have it; off: only those the block disabled lose it. The send button of a row with no voice part is #sync's. @param {boolean} off */
  #lock(off) {
    const own = this.#part('voice') ? null : this.#part('send');
    const parts = [this.#input, ...(this.#part('bar')?.querySelectorAll(':scope > ui-button') ?? [])].filter((el) => el !== own);
    this.#sync();
    if (off) { for (const el of parts) if (el && !el.hasAttribute('disabled')) { el.setAttribute('disabled', ''); this.#locked.add(el); } return; }
    for (const el of this.#locked) el.removeAttribute('disabled');
    this.#locked.clear();
  }

  /** Enter in the text: sent, or while busy queued (once, with text). */
  #enter() {
    if (this.disabled) return;
    if (!this.busy) { this.#submit(); return; }
    if (this.#queued !== null || !this.text.trim()) return;
    this.#queued = this.text;
    this.state('queued', true);
    announce(this.phrase('queued'));
  }

  /** The queue is over: edited, or sent. */
  #unqueue() { if (this.#queued === null) return; this.#queued = null; this.state('queued', false); }

  /** Busy has ended: the queued text goes, if it is still the text. */
  #flush() {
    const text = this.#queued;
    this.#unqueue();
    if (text !== null && text === this.text) this.#submit(false);
  }

  /** The chosen model: the models menu's radio items follow `model`, and the button shows the chosen label. */
  #syncModel() {
    const items = [...this.querySelectorAll('[data-part="models"] ui-menu-item[type="radio"]')];
    if (!items.length) {
      // No models menu: the button's own first text is its label, which the block still drops and gives back.
      const own = this.#part('model');
      if (own) {
        // The page writes the label's text while it is dropped (node.data = …, or a text node prepended): that is the label now, and nothing of ours is written over it.
        const node = [...own.childNodes].find((n) => n.nodeType === 3 && (n.nodeValue ?? '').trim());
        this.#show(own, !(this.#dropped && node));
        this.#node = /** @type {Text | null} */ (node ?? null);
        this.#label = node?.nodeValue ?? '';
        this.#again();
      }
      return;
    }
    const value = (/** @type {any} */ i) => String(i.value ?? i.getAttribute('value') ?? '');
    let chosen = items.find((i) => value(i) === this.model) ?? items.find((i) => i.hasAttribute('checked')) ?? items[0];
    if (this.model !== value(chosen)) this.model = value(chosen);
    for (const i of items) { const on = i === chosen; if (/** @type {any} */ (i).checked !== on) /** @type {any} */ (i).checked = on; }
    const button = this.#part('model');
    this.#label = labelOf(chosen);
    if (button) { this.#show(button); this.#node = this.#ours(() => setLabel(button, this.#label)); this.#again(); }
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

  /** A refit at once. */
  #again() { this.#refit.value = this.#refit.peek() + 1; }

  /** What the fit does before each read: the label back, then the model button's own marks settled, so the read sees the button with its label. */
  #neutral() {
    const button = this.#part('model');
    if (!button || !this.#node) return undefined;
    this.#show(button);
    return /** @type {any} */ (button).settled;
  }

  /**
   * The label is dropped when it would be clipped (D189). True: drop it; false: keep it whole; undefined: no verdict (no box,
   * or a button not defined yet, whose marks are not set).
   */
  #read() {
    const button = this.#part('model');
    if (!button || !this.#node) return undefined;
    // A button with no caret has nothing to drop to: it keeps its label (a pick), cut by its ellipsis.
    if (!button.querySelector(':scope > ui-icon')) return false;
    if (!button.matches(':defined')) return undefined;
    // A button not drawn has no box: no verdict. Clipped is the browser's own measure (D189), the label put back whole by `neutral` before this read.
    if (!lengths(button)) return undefined;
    return button.scrollWidth > button.clientWidth + 0.5;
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

  /** Sends the text: `submit`, then the text is cleared and focus is on the text, unless it was cancelled. A send from the queue (`focus` false) moves no focus. @param {boolean} [focus] */
  #submit(focus = true) {
    const input = this.#input;
    if (!input || input.isDisabled || this.disabled || !this.text.trim()) return false;
    const event = new CustomEvent('submit', { cancelable: true, detail: { text: this.text, model: this.model, effort: this.effortName } });
    if (!this.dispatchEvent(event)) return true;
    input.value = '';
    this.#sync();
    if (focus) input.focus();
    return true;
  }

  /** The chips in the attachments part, in order. @returns {Element[]} */
  #chipList() { return [...(this.#part('attachments')?.querySelectorAll(':scope > .chip') ?? [])]; }

  /** The part's children changed: if the chip that held focus is gone and focus fell out of the page, it goes to the next chip's remove button, else the previous chip's, else the text. */
  #mended() {
    const gone = this.#chipFocus, before = this.#chips;
    this.#chips = this.#chipList();
    if (!gone || gone.isConnected) return;
    this.#chipFocus = null;
    const at = this.ownerDocument.activeElement;
    if (at && at !== this.ownerDocument.body && at !== this.ownerDocument.documentElement) return;
    const i = before.indexOf(gone);
    const alive = (/** @type {Element} */ c) => this.#chips.includes(c);
    const order = [...before.slice(i + 1).filter(alive), ...before.slice(0, Math.max(i, 0)).filter(alive).reverse()];
    // Next first, then the previous: the nearest first.
    const target = order.map((c) => /** @type {HTMLElement | null} */ (c.querySelector('[data-part="remove"]'))).find((b) => b && !b.matches('[disabled]'));
    (target ?? this.#input)?.focus();
  }

  /** A move in one task is a disconnect and a connect with nothing torn down between, and the browser hides the list with no event. */
  disconnectedCallback() { this.#matches?.close(); this.state('open', false); super.disconnectedCallback(); }

  connected() {
    this.#wire();
    this.#effortAtStart = this.effort;
    this.effect(() => { this.model; this.#syncModel(); });
    this.effect(() => { this.effort; this.efforts; this.#syncEffort(); });
    this.effect(() => { const busy = this.busy; this.state('busy', busy); untracked(() => { if (this.#seen) this.#swap(busy); else this.#sync(); }); this.#seen = true; });
    this.effect(() => { const off = this.disabled; this.state('disabled', off); untracked(() => this.#lock(off)); });
    // The queued text goes when busy has ended (and the block is enabled): a page that sets busy again in its submit handler starts the next reply.
    this.effect(() => { if (!this.busy && !this.disabled && this.#queued !== null) untracked(() => this.#flush()); });

    // The list of matches, read as the block connects.
    const matches = this.#part('matches');
    this.#matches = matches ? matchList(this, { list: matches, input: () => this.#input, edited: () => this.#sync() }) : null;

    // Enter sends; Shift+Enter is the text area's own line break. Not during a composition, and not a repeat.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest('ui-textarea') !== this.#input || event.isComposing || event.keyCode === 229) return;
      // The open list takes its keys first, so its Enter picks and nothing is sent.
      if (this.#matches?.key(event)) return;
      if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
      event.preventDefault();
      if (!event.repeat) this.#enter();
    }, { capture: true });

    this.listen(this, 'input', (/** @type {Event} */ event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target === this.#input) { this.#unqueue(); this.#sync(); this.#matches?.typed(/** @type {InputEvent} */ (event)); return; }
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
      if (!target || this.disabled) return;
      const item = target.closest('ui-menu-item');
      if (item && item.closest('[data-part="tools"]') && !item.matches('[disabled]')) {
        this.dispatchEvent(new CustomEvent('tool', { bubbles: true, detail: { value: String(/** @type {any} */ (item).value ?? item.getAttribute('value') ?? '') } }));
        return;
      }
      const button = target.closest('ui-button');
      if (!button || button.matches('[disabled], [aria-disabled="true"]')) return;
      const part = button.getAttribute('data-part');
      if (this.#matches && button.getAttribute('data-trigger') && button.parentElement === this.#part('bar')) this.#matches.press(/** @type {HTMLElement} */ (button), event);
      else if (part === 'send') { event.preventDefault(); this.#submit(); }
      else if (part === 'stop') this.dispatchEvent(new CustomEvent('stop', { bubbles: true }));
      else if (part === 'voice') this.emit('voice');
      else if (part === 'dictate') {
        const active = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(active));
        this.#sync();
        this.emit('dictate', { active });
      } else if (part === 'effort-reset') this.effort = this.#effortAtStart;
    });
    this.listen(this, 'toggle', () => this.#sync(), { capture: true });
    // The decision (core/fit.js): the row, its buttons and the model button are watched; the block's own observer is only for the page's rewrite of the model button's children,
    // which adopts the page's label and refits.
    this.use(fit, {
      mutations: null,
      observe: () => { const bar = this.#part('bar'); return bar ? [bar, ...bar.querySelectorAll(':scope > ui-button:not([data-part="stop"])')] : []; },
      when: () => this.#refit.value,
      neutral: () => this.#neutral(),
      read: () => this.#read(),
      write: (/** @type {boolean} */ drop) => { const button = this.#part('model'); if (drop && button) this.#drop(button); },
    });
    this.effect(() => {
      const model = this.#part('model');
      const rewrite = model ? this.observe(model, { childList: true, characterData: true, subtree: true }, () => { this.#syncModel(); }) : null;
      this.#rewrite = rewrite?.observer ?? null;
      return () => { rewrite?.stop(); this.#rewrite = null; };
    });
    // The attachments part: which chip holds focus, and its removal.
    this.#chips = this.#chipList();
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => {
      const chip = event.target instanceof Element ? event.target.closest('[data-part="attachments"] > .chip') : null;
      this.#chipFocus = chip;
      if (chip) this.#chips = this.#chipList();
    });
    this.listen(this, 'focusout', () => queueMicrotask(() => {
      const held = this.#chipFocus;
      if (held?.isConnected && !held.contains(this.ownerDocument.activeElement)) this.#chipFocus = null;
    }));
    this.effect(() => {
      const part = this.#part('attachments');
      if (!part) return undefined;
      return this.observe(part, { childList: true, subtree: true }, () => { this.#mended(); }).stop;
    });
    this.#sync();
    // A text the page writes (a suggestion put in the box) shows the send button too: no event says it. Read once the text area is upgraded, which may be after this block.
    this.hold(customElements.whenDefined('ui-textarea').then(() => { if (this.isConnected) this.effect(() => { this.text; untracked(() => this.#sync()); }); }));
  }
}
