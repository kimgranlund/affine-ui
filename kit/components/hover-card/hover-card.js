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
 * Opening: the pointer resting on the trigger for `delay` ms (500; leaving first opens nothing), or focus on the trigger from a key or a script,
 * at once (the focus a pointer press gives waits for the delay, as the pointer does). Closing: the pointer leaving both the trigger and the
 * card while neither holds focus, and dismissable (core/dismiss.js) while open: Escape (a manual popover has none of its own, so it keeps
 * dismissable's), a press outside the trigger and the card, focus moving outside them; `open = false` or close(). When it closes with
 * focus inside it, focus goes back to the trigger (which does not open it again) unless it has already moved to an element outside.
 * It stays open while the pointer is over the trigger's box (rounded corners included) or within one offset of the card on any side
 * (inZone), so the pointer crosses the gap; nothing covers what is inside. A trigger that has left the document closes it at the next
 * pointer move or press.
 * The browser can close a popover with no toggle event: each hover and focus reads the live :popover-open first.
 * The trigger is looked up by id in the element's root when `for` changes, at connection, and once more when the document finishes parsing.
 * A trigger whose id changes later is not followed, nor is a trigger added or replaced by script after connection: set `for` again.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { anchorPopup, showPopup, hidePopup, onToggle } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { topModal } from '../../core/modal.js';

let made = 0;
/** Milliseconds a resting pointer waits before it opens: longer than a tooltip's, since a card is larger and covers more of the page, so a
 * pointer on its way past a name or a link opens nothing (an input, picked in L-042, not confirmed). */
const DELAY = 500;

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

export class UIHoverCard extends UIElement {
  static props = {
    for: String,
    open: { type: Boolean, attribute: false },
    delay: { type: Number, default: DELAY },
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
  /** The pending open of a resting pointer. @type {ReturnType<typeof setTimeout> | undefined} */
  #timer = undefined;
  /** True for the task of a pointer press on the trigger: the focus it gives waits for the hover's delay, as the pointer does. */
  #pressed = false;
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
      /** @param {PointerEvent} e */
      const leave = (e) => {
        if (inZone(this, t, e.clientX, e.clientY)) return;
        this.#over = false;
        this.#cancel();
        const a = this.ownerDocument.activeElement;
        if (!(a && (t.contains(a) || this.contains(a)))) this.open = false;
      };
      t.addEventListener('pointerenter', () => { this.#over = true; this.#later(t); }, on);
      t.addEventListener('pointerdown', () => { this.#pressed = true; setTimeout(() => { this.#pressed = false; }); }, on);
      t.addEventListener('pointerleave', leave, on);
      this.addEventListener('pointerenter', () => { this.#over = true; }, on);
      this.addEventListener('pointerleave', leave, on);
      t.addEventListener('focusin', () => { if (this.#quiet || this.#pressed) return; this.#cancel(); this.#show(); }, on);
      return () => {
        off.abort();
        release();
        this.#cancel();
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
        if (!(t.contains(doc.activeElement) || this.contains(doc.activeElement))) this.open = false;
      }, on);
      // A press: dismissable's outside rule closes it once the trigger is gone, since the press is then outside both.
      return () => off.abort();
    });

    // Escape, a press outside, focus leaving: one layer of the document's stack while open. A manual popover has no Escape of its own.
    this.effect(() => {
      if (!this.open) return;
      return dismissable(this, { anchor: this.#trigger ?? undefined, onDismiss: () => { this.open = false; } });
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
