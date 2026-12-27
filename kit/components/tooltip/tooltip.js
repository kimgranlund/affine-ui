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
 * at once (the focus a pointer press gives opens nothing). A pointer that comes from another trigger whose tooltip is open, or closed no more than SKIP ms ago because the pointer or
 * the focus left it, waits for no delay: the person is reading them one after the other. Closing: a press of the trigger, by a pointer or a key (Enter, Space), which keeps it shut until the pointer, or the focus, has left the
 * trigger and come back (what it says is known once the control is used, and it would cover what the press opens); the pointer leaving both the trigger and the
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
import { anchorPopup, showPopup, hidePopup, onToggle, triggerOf, hoverIntent, pinRoom } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';

let made = 0;
/** Milliseconds a resting pointer waits before it opens: long enough that a pointer passing over a toolbar opens nothing, short enough to feel
 * at once when it stops (an input, picked in L-042, not confirmed). */
const DELAY = 300;
/** Milliseconds after a tooltip closed in which the next trigger's opens with no delay: about what a pointer takes to cross from one control to the next, a gap between two groups of a toolbar
 * included, and too short to be a new thought (an input; Radix's skipDelayDuration has the same value). */
const SKIP = 300;
/** Per document: the tooltips open now, and the last one the pointer or the focus left, with when. A press, Escape, a script, a modal dialog or a removal closes one without a mark here: the person was not moving on to
 * the next. @type {WeakMap<Document, { open: Set<Element>, last: Element | null, at: number }>} */
const SHOWN = new WeakMap();
/** @param {Document} doc */
const shownIn = (doc) => { let s = SHOWN.get(doc); if (!s) SHOWN.set(doc, s = { open: new Set(), last: null, at: 0 }); return s; };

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
  /** The hover and focus wiring of the current trigger (core/popup.js, hoverIntent). @type {ReturnType<typeof hoverIntent> | null} */
  #hover = null;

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
      const t = triggerOf(this);
      this.#trigger = t;
      if (!t) return;
      const release = anchorPopup(this, t);
      const id = this.id;
      const wrote = !tokensOf(t, id);
      if (wrote) t.setAttribute('aria-describedby', [t.getAttribute('aria-describedby') ?? '', id].join(' ').trim());
      const hover = this.#hover = hoverIntent(this, t, { delay: () => (this.#next() ? 0 : this.delay), isOpen: () => this.open, show: () => this.#show(), hide: (left) => this.#hide(left), blurCloses: true, pressCloses: true, pressShuts: true });
      return () => {
        hover.stop();
        if (this.#hover === hover) this.#hover = null;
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
        else this.#room();
      } else {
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
    }));
    this.effect(() => { this.state('open', this.open); });
    this.effect(() => {
      if (!this.open) return;
      const { open } = shownIn(this.ownerDocument);
      open.add(this);
      return () => open.delete(this);
    });

    // While open: the pointer's moves decide the bridge (it stays open while the pointer is in the zone, and closes when the pointer it
    // held leaves it); a trigger that has left the document closes it at the next move or press.
    this.effect(() => {
      this.#parsed.value; this.for; // a trigger looked up again has a new wiring to follow
      if (!this.open) return;
      return this.#hover?.follow();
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

  /** Its room read against its trigger, and followed while it is open (core/popup.js, D239); at side start or end there is no cap, so neither. */
  #room() { pinRoom(this, ['start', 'end'].includes(this.getAttribute('side') ?? '') ? null : this, this.#trigger); }

  /** Whether another tooltip is open, or the person left one less than SKIP ms ago. */
  #next() {
    const { open, last, at } = shownIn(this.ownerDocument);
    return [...open].some((t) => t !== this) || (last !== null && last !== this && performance.now() - at < SKIP);
  }

  /** @param {boolean} left The pointer or the focus left it: the next one opens with no delay. A press (false) ends that. */
  #hide(left) {
    const s = shownIn(this.ownerDocument);
    if (!left) s.last = null; else if (this.matches(':popover-open')) { s.last = this; s.at = performance.now(); }
    this.open = false;
  }

  disconnectedCallback() { const s = shownIn(this.ownerDocument); if (s.last === this) s.last = null; pinRoom(this, null); this.#hover?.reset(); this.open = false; super.disconnectedCallback(); }

  /** Opens it, after reading the live state: a popover the browser closed with no toggle left `open` true. */
  #show() {
    const live = this.matches(':popover-open');
    if (this.open !== live) this.open = live;
    this.open = true;
  }
}
