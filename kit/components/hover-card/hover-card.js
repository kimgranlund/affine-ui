// @ts-check
/**
 * <a id="ada" href="/people/ada">Ada Lovelace</a>
 * <ui-hover-card for="ada"><strong>Ada Lovelace</strong><p>Analyst, Difference Engine team.</p></ui-hover-card>
 *
 * A sibling of ui-popover (docs/loops/parity/plan.md, F1), with ui-tooltip's hover path. The element is the popup: it sets popover="manual"
 * on itself (an auto one would close an open ui-popover when it opens) and is anchored to the element whose id is `for` (anchorPopup,
 * core/popup.js). It has no role: it is more about its trigger for whoever points at it, and the trigger's aria-details names it (unless the
 * author wrote one); a card with no id gets `ui-hover-card-<n>`. It takes no focus when it opens; Tab from the trigger reaches what is inside
 * when the card follows the trigger in the document.
 *
 * `open` is state, a property only, not a change key: writing it shows or hides the card and fires no beforechange. close() is the agent's action.
 * Opening, with no delay: the pointer entering the trigger, or focus on the trigger. Closing: the pointer leaving both the trigger and the
 * card while neither holds focus, and dismissable (core/dismiss.js) while open: Escape (a manual popover has none of its own, so it keeps
 * dismissable's), a press outside the trigger and the card, focus moving outside them; `open = false` or close(). When it closes with
 * focus inside it, focus goes back to the trigger (which does not open it again) unless it has already moved to an element outside.
 * The pointer crosses the offset between trigger and card over the ring its CSS draws, so it stays open.
 * The browser can close a popover with no toggle event: each hover and focus reads the live :popover-open first.
 * The trigger is looked up by id in the element's root when `for` changes, at connection, and once more when the document finishes parsing.
 * A trigger whose id changes later is not followed, nor is a trigger added or replaced by script after connection: set `for` again.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { anchorPopup, showPopup, hidePopup, onToggle } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';

let made = 0;

export class UIHoverCard extends UIElement {
  static props = {
    for: String,
    open: { type: Boolean, attribute: false },
    side: { type: String, default: 'below', values: /** @type {const} */ (['below', 'above', 'start', 'end']) },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). `open` is state, not a change key. */
  static agent = Object.freeze({ component: 'hover-card', state: Object.freeze(['open']), actions: Object.freeze(['close']) });

  /** Bumped when the document finishes parsing, so the trigger is looked up again. */
  #parsed = signal(0);
  /** @type {HTMLElement | null} */
  #trigger = null;
  /** Whether the pointer is over the trigger or the card. */
  #over = false;
  /** Whether focus was inside it during this opening. */
  #held = false;
  /** True while it puts focus back on the trigger, so that focus does not open it again. */
  #quiet = false;

  /** The element `for` names, while connected. */
  get trigger() { return this.#trigger; }

  /** An action: closes it. @returns {boolean} True if it was open. */
  close() { const was = this.open; this.open = false; return was; }

  connected() {
    if (this.getAttribute('popover') !== 'manual') this.setAttribute('popover', 'manual');
    if (!this.id) this.id = `ui-hover-card-${++made}`;
    if (this.ownerDocument.readyState === 'loading') this.listen(this.ownerDocument, 'DOMContentLoaded', () => { this.#parsed.value++; }, { once: true });

    // The trigger: anchored, named in its aria-details, and its hover and focus.
    this.effect(() => {
      this.#parsed.value;
      const root = /** @type {Document | ShadowRoot} */ (this.getRootNode());
      const t = this.for && typeof root.getElementById === 'function' ? /** @type {HTMLElement | null} */ (root.getElementById(this.for)) : null;
      this.#trigger = t;
      if (!t) return;
      const release = anchorPopup(this, t);
      const id = this.id;
      const wrote = !t.hasAttribute('aria-details');
      if (wrote) t.setAttribute('aria-details', id);
      const off = new AbortController(), on = { signal: off.signal };
      /** @param {Event} e */
      const leave = (e) => {
        const to = /** @type {PointerEvent} */ (e).relatedTarget;
        if (to instanceof Node && (this.contains(to) || t.contains(to))) return;
        this.#over = false;
        const a = this.ownerDocument.activeElement;
        if (!(a && (t.contains(a) || this.contains(a)))) this.open = false;
      };
      t.addEventListener('pointerenter', () => { this.#over = true; this.#show(); }, on);
      t.addEventListener('pointerleave', leave, on);
      this.addEventListener('pointerenter', () => { this.#over = true; }, on);
      this.addEventListener('pointerleave', leave, on);
      t.addEventListener('focusin', () => { if (!this.#quiet) this.#show(); }, on);
      return () => {
        off.abort();
        release();
        if (wrote && t.getAttribute('aria-details') === id) t.removeAttribute('aria-details');
        if (this.#trigger === t) this.#trigger = null;
      };
    });

    // `open` drives the popover; the popover's toggle drives `open` back.
    this.effect(() => {
      const want = this.open;
      if (want === this.matches(':popover-open')) return;
      if (want) {
        this.#held = false;
        this.hold(showPopup(this).catch(() => { this.open = false; }));
        // Shown at once, or not at all: a cancelled beforetoggle fires no toggle, so `open` is put back here.
        if (!this.matches(':popover-open')) this.open = false;
      } else {
        this.#held ||= this.contains(this.ownerDocument.activeElement);
        this.hold(hidePopup(this).catch(() => {}));
      }
    });
    // The live state, not event.newState: a toggle is a task, and the state may have moved on since it was queued.
    this.use(() => onToggle(this, () => {
      const open = this.matches(':popover-open');
      if (this.open !== open) this.open = open;
      if (!open) this.#refocus();
    }));
    this.listen(this, 'focusin', () => { this.#held = true; });
    this.effect(() => { this.state('open', this.open); });

    // Escape, a press outside, focus leaving: one layer of the document's stack while open. A manual popover has no Escape of its own.
    this.effect(() => {
      if (!this.open) return;
      return dismissable(this, { anchor: this.#trigger ?? undefined, onDismiss: () => { this.open = false; } });
    });
  }

  disconnectedCallback() { this.open = false; this.#over = false; super.disconnectedCallback(); }

  /** Opens it, after reading the live state: a popover the browser closed with no toggle left `open` true. */
  #show() {
    const live = this.matches(':popover-open');
    if (this.open !== live) this.open = live;
    this.open = true;
  }

  /** Closed: focus back on the trigger if it was inside and has not moved to an element outside. */
  #refocus() {
    if (!this.#held) return;
    this.#held = false;
    const doc = this.ownerDocument, a = doc.activeElement;
    if (!this.#trigger?.isConnected || !(!a || a === doc.body || this.contains(a))) return;
    this.#quiet = true;
    try { this.#trigger.focus(); } finally { this.#quiet = false; }
  }
}
