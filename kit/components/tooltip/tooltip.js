// @ts-check
/**
 * <ui-button id="save">Save</ui-button>
 * <ui-tooltip for="save">Saves the draft; Ctrl+S</ui-tooltip>
 *
 * A sibling of ui-popover (docs/loops/parity/plan.md, F1): the pilot's trigger lookup, open effect, live-state sync and placement, changed as
 * the plan's line says. The element is the popup: it sets popover="manual" on itself, role tooltip, and is anchored to the element whose id
 * is `for` (anchorPopup, core/popup.js). The trigger gets the tooltip's id appended to its aria-describedby (a tooltip with no id gets
 * `ui-tooltip-<n>`); nothing else, no aria-expanded. It holds text only and takes no focus.
 *
 * `open` is state, a property only, not a change key: writing it shows or hides the tooltip and fires no beforechange. close() is the agent's action.
 * Opening, with no delay: the pointer entering the trigger, or focus on the trigger. Closing: the pointer leaving both the trigger and the
 * tooltip while the trigger does not hold focus, focus leaving the trigger while the pointer is over neither, Escape (dismissable,
 * core/dismiss.js: a manual popover has no Escape of its own, so it keeps dismissable's, which cancels the key and so leaves an open
 * modal dialog or ui-popover around it open), `open = false` or close(). The tooltip is hoverable: the pointer crosses the offset between the
 * two over the ring its CSS draws, so it stays open. After Escape it stays closed until the pointer enters the trigger again or the trigger
 * is focused again.
 * The browser can close a popover with no toggle event (WebKit on a modal dialog's showModal(), a same-task move): each hover and focus
 * reads the live :popover-open first, so `open` is never stale when it is asked to open. A modal dialog that opens elsewhere and takes
 * focus closes it, so its Escape layer does not take the dialog's first Escape.
 * The trigger is looked up by id in the element's root when `for` changes, at connection, and once more when the document finishes parsing.
 * A trigger whose id changes later is not followed, nor is a trigger added or replaced by script after connection: set `for` again.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { anchorPopup, showPopup, hidePopup, onToggle } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';

let made = 0;

/** @param {Element} el @param {string} id */
const tokensOf = (el, id) => (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean).includes(id);

export class UITooltip extends UIElement {
  static role = 'tooltip';
  static props = {
    for: String,
    open: { type: Boolean, attribute: false },
    side: { type: String, default: 'below', values: /** @type {const} */ (['below', 'above', 'start', 'end']) },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). `open` is state, not a change key. */
  static agent = Object.freeze({ component: 'tooltip', state: Object.freeze(['open']), actions: Object.freeze(['close']) });

  /** Bumped when the document finishes parsing, so the trigger is looked up again. */
  #parsed = signal(0);
  /** @type {HTMLElement | null} */
  #trigger = null;
  /** Whether the pointer is over the trigger or the tooltip. */
  #over = false;

  /** The element `for` names, while connected. */
  get trigger() { return this.#trigger; }

  /** An action: closes it. @returns {boolean} True if it was open. */
  close() { const was = this.open; this.open = false; return was; }

  connected() {
    if (this.getAttribute('popover') !== 'manual') this.setAttribute('popover', 'manual');
    if (!this.id) this.id = `ui-tooltip-${++made}`;
    if (this.ownerDocument.readyState === 'loading') this.listen(this.ownerDocument, 'DOMContentLoaded', () => { this.#parsed.value++; }, { once: true });

    // The trigger: anchored, described, and its hover and focus.
    this.effect(() => {
      this.#parsed.value;
      const root = /** @type {Document | ShadowRoot} */ (this.getRootNode());
      const t = this.for && typeof root.getElementById === 'function' ? /** @type {HTMLElement | null} */ (root.getElementById(this.for)) : null;
      this.#trigger = t;
      if (!t) return;
      const release = anchorPopup(this, t);
      const id = this.id;
      const wrote = !tokensOf(t, id);
      if (wrote) t.setAttribute('aria-describedby', [t.getAttribute('aria-describedby') ?? '', id].join(' ').trim());
      const off = new AbortController(), on = { signal: off.signal };
      /** @param {Event} e */
      const inside = (e) => { const to = /** @type {PointerEvent} */ (e).relatedTarget; return to instanceof Node && (this.contains(to) || t.contains(to)); };
      /** @param {Event} e */
      const leave = (e) => {
        if (inside(e)) return;
        this.#over = false;
        if (!t.contains(this.ownerDocument.activeElement)) this.open = false;
      };
      t.addEventListener('pointerenter', () => { this.#over = true; this.#show(); }, on);
      t.addEventListener('pointerleave', leave, on);
      this.addEventListener('pointerenter', () => { this.#over = true; }, on);
      this.addEventListener('pointerleave', leave, on);
      t.addEventListener('focusin', () => this.#show(), on);
      t.addEventListener('focusout', (e) => {
        const to = /** @type {FocusEvent} */ (e).relatedTarget;
        if (to instanceof Node && t.contains(to)) return;
        if (!this.#over) this.open = false;
      }, on);
      return () => {
        off.abort();
        release();
        if (wrote && tokensOf(t, id)) {
          const rest = (t.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((x) => x && x !== id).join(' ');
          if (rest) t.setAttribute('aria-describedby', rest); else t.removeAttribute('aria-describedby');
        }
        if (this.#trigger === t) this.#trigger = null;
      };
    });

    // `open` drives the popover; the popover's toggle drives `open` back.
    this.effect(() => {
      const want = this.open;
      if (want === this.matches(':popover-open')) return;
      if (want) {
        this.hold(showPopup(this).catch(() => { this.open = false; }));
        // Shown at once, or not at all: a cancelled beforetoggle fires no toggle, so `open` is put back here.
        if (!this.matches(':popover-open')) this.open = false;
      } else {
        this.hold(hidePopup(this).catch(() => {}));
      }
    });
    // The live state, not event.newState: a toggle is a task, and the state may have moved on since it was queued.
    this.use(() => onToggle(this, () => {
      const open = this.matches(':popover-open');
      if (this.open !== open) this.open = open;
    }));
    this.effect(() => { this.state('open', this.open); });

    // Escape: one layer of the document's stack while open. A manual popover has no Escape of its own, so it keeps dismissable's.
    this.effect(() => {
      if (!this.open) return;
      return dismissable(this, { anchor: this.#trigger ?? undefined, outside: false, focus: false, onDismiss: () => { this.open = false; } });
    });
    // A modal dialog that opens elsewhere takes focus into itself: the tooltip, outside it, is inert under it and closes, so the
    // dialog's first Escape is the dialog's and not this layer's.
    this.effect(() => {
      if (!this.open) return;
      const doc = this.ownerDocument;
      /** @param {Event} e */
      const check = (e) => {
        const modal = e.target instanceof Element ? e.target.closest('dialog') : null;
        if (modal?.matches(':modal') && !modal.contains(this)) this.open = false;
      };
      doc.addEventListener('focusin', check, true);
      return () => doc.removeEventListener('focusin', check, true);
    });
  }

  disconnectedCallback() { this.open = false; this.#over = false; super.disconnectedCallback(); }

  /** Opens it, after reading the live state: a popover the browser closed with no toggle left `open` true. */
  #show() {
    const live = this.matches(':popover-open');
    if (this.open !== live) this.open = live;
    this.open = true;
  }
}
