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
 * Opening: a click on the trigger (Enter and Space on a button are clicks), `open = true`. On open, focus goes to the first element inside marked
 * autofocus that is drawn, enabled and takes it (a kit control, a search box after a close button), else to the first focusable
 * element inside; with none it stays where it was. Closing: a click on the trigger again, Escape (the browser's, not dismissable's, so a select's list open inside takes the first one), a press outside, focus leaving it, its
 * trigger and the layers opened from inside it (dismissable, core/dismiss.js), `open = false` or close(). When it closes and focus was
 * inside it, focus goes back to the trigger, unless it has already moved to an element outside (a Tab out, a press on another field).
 * A press on the trigger while open closes it and does not open it again: the browser light-dismisses a popover="auto" on that press,
 * before the click and fires its `toggle` after it (measured in three engines, with a press held 150 ms), so the click reads `open`, which
 * the toggle has not yet changed, and not :popover-open. `open` follows the toggle by the live state, never event.newState. A trigger that is disabled (its `disabled`, or aria-disabled="true") opens nothing.
 * `anchor`: the id of the element it is placed against in the trigger's place (the row an Edit button sits in): its side, its flips and its room are read
 * from that one, and its width is its content's alone. The trigger keeps the rest: the click, aria-expanded, the focus given back; a press on the anchor
 * that is not on the trigger is a press outside. An id that names nothing, or something inside the popover, falls back to the trigger. It is looked up as
 * the trigger is (below).
 * `align`: below or above, which edge it shares with what it is placed against: the start edges (the default), or with `end` the end edges (popover.css).
 * The trigger is looked up by id in the element's root when `for` changes, at connection, and once more when the document finishes
 * parsing, so a trigger written after its popover is found then. Changing a trigger's id later is not followed, nor is a trigger added or replaced by script after connection: set `for` again.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { anchorPopup, showPopup, hidePopup, onToggle, stepWidth, triggerOf, pinRoom } from '../../core/popup.js';
import { disclosure } from '../../core/disclosure.js';
import { dismissable } from '../../core/dismiss.js';
import { drawnOnPage } from '../../core/roving.js';

/** What can take focus inside: the first match that is shown and not inert gets it on open. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';

/** What a kit control or a native one is disabled by: its attribute, a fieldset, or aria-disabled. @param {Element} el */
const inert = (el) => el.matches(':disabled, [disabled], [aria-disabled="true"]') || !!el.closest('[inert]');

/** @param {Element} t */
const isOff = (t) => /** @type {any} */ (t).disabled === true || t.getAttribute('aria-disabled') === 'true';

export class UIPopover extends UIElement {
  static role = 'dialog';
  static props = {
    for: String,
    anchor: String,
    open: { type: Boolean, attribute: false },
    side: { type: String, default: 'below', values: /** @type {const} */ (['below', 'above', 'start', 'end']) },
    align: { type: String, default: 'start', values: /** @type {const} */ (['start', 'end']) },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). `open` is state, not a change key. */
  static agent = Object.freeze({ component: 'popover', state: Object.freeze(['open']), actions: Object.freeze(['close']) });

  /** Bumped when the document finishes parsing, so the trigger is looked up again. */
  #parsed = signal(0);
  /** @type {HTMLElement | null} */
  #trigger = null;
  /** What it is placed against: the element `anchor` names, else the trigger. @type {HTMLElement | null} */
  #place = null;
  /** Whether focus was inside it during this opening. */
  #held = false;

  /** The element `for` names, while connected. */
  get trigger() { return this.#trigger; }

  /** An action: closes it. @returns {boolean} True if it was open. */
  close() { const was = this.open; this.open = false; return was; }

  connected() {
    if (this.getAttribute('popover') !== 'auto') this.setAttribute('popover', 'auto');
    if (this.ownerDocument.readyState === 'loading') this.listen(this.ownerDocument, 'DOMContentLoaded', () => { this.#parsed.value++; }, { once: true });

    // The trigger: disclosed.
    this.effect(() => {
      this.#parsed.value;
      const t = triggerOf(this);
      this.#trigger = t;
      if (!t) return;
      const undisclose = disclosure(t, { target: this, open: () => this.open, toggle: () => this.#flip(), disabled: () => isOff(t) });
      const wroteHaspopup = !t.hasAttribute('aria-haspopup');
      if (wroteHaspopup) t.setAttribute('aria-haspopup', 'dialog');
      return () => {
        undisclose();
        if (wroteHaspopup && t.getAttribute('aria-haspopup') === 'dialog') t.removeAttribute('aria-haspopup');
        if (this.#trigger === t) this.#trigger = null;
      };
    });

    // Its place: the anchor, else the trigger. The name written on the one it leaves is taken back.
    this.effect(() => {
      this.#parsed.value;
      const other = this.#anchored(), to = other ?? triggerOf(this);
      this.state('anchored', !!other);
      this.#place = to;
      if (!to) return;
      const release = anchorPopup(this, to);
      return () => { release(); if (this.#place === to) this.#place = null; };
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
    // `for`, `anchor`, `side` or `align` changed while it is open: its room is read against what it is placed by, and at the side, it has now.
    this.effect(() => { this.#parsed.value; this.for; this.anchor; this.side; this.align; if (this.matches(':popover-open')) this.#room(); });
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

  /** The element `anchor` names, in the same root; null with none, with no such id, and for one inside the popover itself. @returns {HTMLElement | null} */
  #anchored() {
    const id = this.anchor, root = /** @type {Document | ShadowRoot} */ (this.getRootNode());
    const el = id && typeof root.getElementById === 'function' ? root.getElementById(id) : null;
    return el && !this.contains(el) ? el : null;
  }

  /** Its room read against its anchor (its trigger, unless `anchor` names another), and followed while it is open (core/popup.js, D239); at side start or end there is no cap, so neither. */
  #room() { pinRoom(this, ['start', 'end'].includes(this.getAttribute('side') ?? '') ? null : this, this.#place); }

  disconnectedCallback() { pinRoom(this, null); this.open = false; super.disconnectedCallback(); }

  #flip() {
    const was = this.open;
    this.open = !was;
    if (was) this.#refocus();
  }

  /** Focus to the first autofocus element that takes it: asked, not guessed, since a ui-input passes focus on to its text part. Else the first focusable. */
  #focusIn() {
    const doc = this.ownerDocument;
    for (const el of /** @type {NodeListOf<HTMLElement>} */ (this.querySelectorAll('[autofocus]'))) {
      const popup = el.closest('[popover]');
      if (inert(el) || !drawnOnPage(el) || (popup !== this && !popup?.matches(':popover-open'))) continue;
      el.focus();
      if (el.contains(doc.activeElement)) return;
    }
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
