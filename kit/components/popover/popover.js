// @ts-check
/**
 * <ui-button id="share">Share</ui-button>
 * <ui-popover for="share" aria-label="Share"><p>Anyone with the link can view.</p><ui-button>Copy link</ui-button></ui-popover>
 *
 * The pilot of the overlays family (docs/loops/parity/plan.md, F1): a sibling copies this file and changes what its line in the plan says.
 * The element is the popup: it sets popover="auto" on itself, role dialog (not modal), and is anchored to the element whose id is `for`
 * (anchorPopup, core/popup.js); its CSS places it, no script does. The trigger gets aria-expanded and aria-controls (disclosure,
 * core/disclosure.js) and aria-haspopup="dialog" unless the author wrote one. Under an open modal dialog it must sit inside the dialog.
 *
 * `open` is state, a property only, not a change key: writing it shows or hides the popover and fires no beforechange. It follows the
 * browser: its own light dismiss, a cancelled beforetoggle, another auto popover opening. close() is the agent's action.
 * Opening: a click on the trigger (Enter and Space on a button are clicks), `open = true`. On open, focus goes to the first focusable
 * element inside; with none it stays where it was. Closing: a click on the trigger again, Escape (the browser's, not dismissable's, so a select's list open inside takes the first one), a press outside, focus leaving it, its
 * trigger and the layers opened from inside it (dismissable, core/dismiss.js), `open = false` or close(). When it closes and focus was
 * inside it, focus goes back to the trigger, unless it has already moved to an element outside (a Tab out, a press on another field).
 * A press on the trigger while open closes it and does not open it again: the browser light-dismisses a popover="auto" on that press,
 * before the click and fires its `toggle` after it (measured in three engines, with a press held 150 ms), so the click reads `open`, which
 * the toggle has not yet changed, and not :popover-open. `open` follows the toggle by the live state, never event.newState. A trigger that is disabled (its `disabled`, or aria-disabled="true") opens nothing.
 * The trigger is looked up by id in the element's root when `for` changes, at connection, and once more when the document finishes
 * parsing, so a trigger written after its popover is found then. Changing a trigger's id later is not followed, nor is a trigger added or replaced by script after connection: set `for` again.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { anchorPopup, showPopup, hidePopup, onToggle, stepWidth, triggerOf, pinRoom } from '../../core/popup.js';
import { disclosure } from '../../core/disclosure.js';
import { dismissable } from '../../core/dismiss.js';

/** What can take focus inside: the first match that is shown and not inert gets it on open. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

/** @param {Element} t */
const isOff = (t) => /** @type {any} */ (t).disabled === true || t.getAttribute('aria-disabled') === 'true';

export class UIPopover extends UIElement {
  static role = 'dialog';
  static props = {
    for: String,
    open: { type: Boolean, attribute: false },
    side: { type: String, default: 'below', values: /** @type {const} */ (['below', 'above', 'start', 'end']) },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). `open` is state, not a change key. */
  static agent = Object.freeze({ component: 'popover', state: Object.freeze(['open']), actions: Object.freeze(['close']) });

  /** Bumped when the document finishes parsing, so the trigger is looked up again. */
  #parsed = signal(0);
  /** @type {HTMLElement | null} */
  #trigger = null;
  /** Whether focus was inside it during this opening. */
  #held = false;

  /** The element `for` names, while connected. */
  get trigger() { return this.#trigger; }

  /** An action: closes it. @returns {boolean} True if it was open. */
  close() { const was = this.open; this.open = false; return was; }

  connected() {
    if (this.getAttribute('popover') !== 'auto') this.setAttribute('popover', 'auto');
    if (this.ownerDocument.readyState === 'loading') this.listen(this.ownerDocument, 'DOMContentLoaded', () => { this.#parsed.value++; }, { once: true });

    // The trigger: anchored and disclosed.
    this.effect(() => {
      this.#parsed.value;
      const t = triggerOf(this);
      this.#trigger = t;
      if (!t) return;
      const release = anchorPopup(this, t);
      const undisclose = disclosure(t, { target: this, open: () => this.open, toggle: () => this.#flip(), disabled: () => isOff(t) });
      const wroteHaspopup = !t.hasAttribute('aria-haspopup');
      if (wroteHaspopup) t.setAttribute('aria-haspopup', 'dialog');
      return () => {
        undisclose();
        release();
        if (wroteHaspopup && t.getAttribute('aria-haspopup') === 'dialog') t.removeAttribute('aria-haspopup');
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
        if (this.matches(':popover-open')) { stepWidth(this); this.#room(); this.#focusIn(); } else this.open = false;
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
      if (!open) { pinRoom(this, null); this.#refocus(); }
    }));
    this.listen(this, 'focusin', () => { this.#held = true; });
    this.effect(() => { this.state('open', this.open); });

    // A press outside, focus leaving: one layer of the document's stack while open.
    this.effect(() => {
      if (!this.open) return;
      // escape: false: Escape is left to popover="auto", which closes the topmost layer only, so a ui-select's list open inside takes the first Escape.
      return dismissable(this, { anchor: this.#trigger ?? undefined, escape: false, onDismiss: () => { this.open = false; } });
    });
  }

  /** Its room read against its trigger, and followed while it is open (core/popup.js, D239); at side start or end there is no cap, so neither. */
  #room() { pinRoom(this, ['start', 'end'].includes(this.getAttribute('side') ?? '') ? null : this, this.#trigger); }

  disconnectedCallback() { pinRoom(this, null); this.open = false; super.disconnectedCallback(); }

  #flip() {
    const was = this.open;
    this.open = !was;
    if (was) this.#refocus();
  }

  #focusIn() {
    const first = [...this.querySelectorAll(FOCUSABLE)].find((el) => !el.closest('[inert]') && (typeof el.checkVisibility !== 'function' || el.checkVisibility()));
    /** @type {HTMLElement | undefined} */ (first)?.focus();
  }

  /** Closed: focus back on the trigger if it was inside and has not moved to an element outside. */
  #refocus() {
    if (!this.#held) return;
    this.#held = false;
    const doc = this.ownerDocument, a = doc.activeElement;
    if (this.#trigger?.isConnected && (!a || a === doc.body || this.contains(a))) this.#trigger.focus();
  }
}
