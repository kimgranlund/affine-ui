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
import { anchorPopup, showPopup, hidePopup, onToggle, triggerOf, hoverIntent, pinRoom } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';

let made = 0;
/** Milliseconds a resting pointer waits before it opens: longer than a tooltip's, since a card is larger and covers more of the page, so a
 * pointer on its way past a name or a link opens nothing (an input, picked in L-042, not confirmed). */
const DELAY = 500;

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
  /** The hover and focus wiring of the current trigger (core/popup.js, hoverIntent). @type {ReturnType<typeof hoverIntent> | null} */
  #hover = null;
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
      const t = triggerOf(this);
      this.#trigger = t;
      if (!t) return;
      const release = anchorPopup(this, t);
      const id = this.id;
      const wrote = !t.hasAttribute('aria-details');
      if (wrote) t.setAttribute('aria-details', id);
      const hover = this.#hover = hoverIntent(this, t, { delay: () => this.delay, isOpen: () => this.open, show: () => this.#show(), hide: () => { this.open = false; }, popupHoldsFocus: true, skipFocus: () => this.#quiet });
      return () => {
        hover.stop();
        if (this.#hover === hover) this.#hover = null;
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
        else this.#room();
      } else {
        this.#held ||= this.contains(this.ownerDocument.activeElement);
        this.hold(hidePopup(this).catch(() => {}));
      }
    });
    // `for` or `side` changed while it is open: its room is read against the trigger, and at the side, it has now.
    this.effect(() => { this.#parsed.value; this.for; this.side; if (this.matches(':popover-open')) this.#room(); });
    // The live state, not event.newState: a toggle is a task, and the state may have moved on since it was queued.
    this.use(() => onToggle(this, () => {
      const open = this.matches(':popover-open');
      if (this.open !== open) this.open = open;
      if (!open) pinRoom(this, null);
      if (!open) this.#refocus();
    }));
    this.listen(this, 'focusin', () => { this.#held = true; });
    this.effect(() => { this.state('open', this.open); });

    // While open: the pointer's moves decide the bridge (it stays open while the pointer is in the zone, and closes when the pointer it
    // held leaves it); a trigger that has left the document closes it at the next move. A press: dismissable's outside rule closes it
    // once the trigger is gone, since the press is then outside both.
    this.effect(() => {
      this.#parsed.value; this.for; // a trigger looked up again has a new wiring to follow
      if (!this.open) return;
      return this.#hover?.follow();
    });

    // Escape, a press outside, focus leaving: one layer of the document's stack while open. A manual popover has no Escape of its own.
    this.effect(() => {
      if (!this.open) return;
      return dismissable(this, { anchor: this.#trigger ?? undefined, onDismiss: () => { this.open = false; } });
    });
  }

  /** Its room read against its trigger, and followed while it is open (core/popup.js, D239); at side start or end there is no cap, so neither. */
  #room() { pinRoom(this, ['start', 'end'].includes(this.getAttribute('side') ?? '') ? null : this, this.#trigger); }

  disconnectedCallback() { pinRoom(this, null); this.#hover?.reset(); this.open = false; super.disconnectedCallback(); }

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
