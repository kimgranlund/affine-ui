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
 * Opening: the pointer resting on the trigger for `delay` ms (300; leaving first opens nothing), or focus on the trigger from a key or a script,
 * at once (the focus a pointer press gives waits for the delay, as the pointer does). Closing: the pointer leaving both the trigger and the
 * tooltip while the trigger does not hold focus, focus leaving the trigger while the pointer is over neither, Escape (dismissable,
 * core/dismiss.js: a manual popover has no Escape of its own, so it keeps dismissable's, which cancels the key and so leaves an open
 * modal dialog or ui-popover around it open), `open = false` or close(). The tooltip is hoverable: it stays open while the pointer is over the
 * trigger's box (rounded corners included) or within one offset of the tooltip on any side (inZone), so the pointer crosses the gap;
 * nothing covers its text. A trigger that has left the document closes it at the next pointer move or press. After Escape it stays closed until the pointer enters the trigger again or the trigger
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
import { topModal } from '../../core/modal.js';

let made = 0;
/** Milliseconds a resting pointer waits before it opens: long enough that a pointer passing over a toolbar opens nothing, short enough to feel
 * at once when it stops (an input, picked in L-042, not confirmed). */
const DELAY = 300;

/**
 * The hover bridge: whether the point is over the trigger's box (its corners too, rounded or not), or over the popup's box grown on every
 * side by its offset, read as its largest margin, so the gap between the two belongs to the popup on whichever side it opened.
 * @param {HTMLElement} popup @param {Element} trigger @param {number} x @param {number} y
 */
const inZone = (popup, trigger, x, y) => {
  const a = trigger.getBoundingClientRect();
  if (x >= a.left && x <= a.right && y >= a.top && y <= a.bottom) return true;
  if (!popup.matches(':popover-open')) return false;
  const b = popup.getBoundingClientRect(), s = getComputedStyle(popup);
  const g = Math.max(0, ...[s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].map((m) => parseFloat(m) || 0));
  return x >= b.left - g && x <= b.right + g && y >= b.top - g && y <= b.bottom + g;
};

/** @param {Element} el @param {string} id */
const tokensOf = (el, id) => (el.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean).includes(id);

export class UITooltip extends UIElement {
  static role = 'tooltip';
  static props = {
    for: String,
    open: { type: Boolean, attribute: false },
    delay: { type: Number, default: DELAY },
    side: { type: String, default: 'above', values: /** @type {const} */ (['below', 'above', 'start', 'end']) },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). `open` is state, not a change key. */
  static agent = Object.freeze({ component: 'tooltip', state: Object.freeze(['open']), actions: Object.freeze(['close']) });

  /** Bumped when the document finishes parsing, so the trigger is looked up again. */
  #parsed = signal(0);
  /** @type {HTMLElement | null} */
  #trigger = null;
  /** Whether the pointer is over the trigger or the tooltip. */
  #over = false;
  /** The pending open of a resting pointer. @type {ReturnType<typeof setTimeout> | undefined} */
  #timer = undefined;
  /** True for the task of a pointer press on the trigger: the focus it gives waits for the hover's delay, as the pointer does. */
  #pressed = false;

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
      /** @param {PointerEvent} e */
      const leave = (e) => {
        if (inZone(this, t, e.clientX, e.clientY)) return;
        this.#over = false;
        this.#cancel();
        if (!t.contains(this.ownerDocument.activeElement)) this.open = false;
      };
      t.addEventListener('pointerenter', () => { this.#over = true; this.#later(t); }, on);
      t.addEventListener('pointerdown', () => { this.#pressed = true; setTimeout(() => { this.#pressed = false; }); }, on);
      t.addEventListener('pointerleave', leave, on);
      this.addEventListener('pointerenter', () => { this.#over = true; }, on);
      this.addEventListener('pointerleave', leave, on);
      t.addEventListener('focusin', () => { if (this.#pressed) return; this.#cancel(); this.#show(); }, on);
      t.addEventListener('focusout', (e) => {
        const to = /** @type {FocusEvent} */ (e).relatedTarget;
        if (to instanceof Node && t.contains(to)) return;
        if (!this.#over) this.open = false;
      }, on);
      return () => {
        off.abort();
        release();
        this.#cancel();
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

    // While open: the pointer's moves decide the bridge (it stays open while the pointer is in the zone, and closes when the pointer it
    // held leaves it); a trigger that has left the document closes it at the next move or press.
    this.effect(() => {
      if (!this.open) return;
      const doc = this.ownerDocument, t = this.#trigger, off = new AbortController(), on = { capture: true, signal: off.signal };
      doc.addEventListener('pointermove', (e) => {
        if (!t) return;
        if (!t.isConnected) { this.open = false; return; }
        if (inZone(this, t, e.clientX, e.clientY)) { this.#over = true; return; }
        if (!this.#over) return;
        this.#over = false;
        if (!t.contains(doc.activeElement)) this.open = false;
      }, on);
      doc.addEventListener('pointerdown', () => { if (t && !t.isConnected) this.open = false; }, on);
      return () => off.abort();
    });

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

  disconnectedCallback() { this.#cancel(); this.open = false; this.#over = false; super.disconnectedCallback(); }

  /** The pointer rests on the trigger: it opens after `delay` ms, if the pointer is still over it and nothing modal covers it. @param {HTMLElement} t */
  #later(t) {
    this.#cancel();
    if (this.open && this.matches(':popover-open')) return;
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      if (!this.isConnected || !this.#over || this.#trigger !== t || !t.isConnected) return;
      const modal = topModal(this.ownerDocument);
      if (modal && !modal.contains(this)) return;
      this.#show();
    }, Math.max(0, Number(this.delay) || 0));
  }

  /** Drops a pending open. */
  #cancel() { if (this.#timer !== undefined) { clearTimeout(this.#timer); this.#timer = undefined; } }

  /** Opens it, after reading the live state: a popover the browser closed with no toggle left `open` true. */
  #show() {
    const live = this.matches(':popover-open');
    if (this.open !== live) this.open = live;
    this.open = true;
  }
}
