// @ts-check
/**
 * trigger.js: BlockTrigger, the class of <block-trigger>. Importing it registers nothing; trigger.define.js does.
 *
 *   <block-trigger place="bottom-right" storage-key="affine-ui-trigger">
 *     <block-trigger-handle data-part="handle" aria-label="Open the menu"><ui-icon name="dots-nine"></ui-icon></block-trigger-handle>
 *     <div data-part="panel" popover aria-label="Settings">…</div>   optional: what the handle opens
 *   </block-trigger>
 *
 * One floating square at one of eight places at the viewport's edges, one inset in (trigger.css places it by :state(<place>)).
 * It is a manual popover, shown at connect: it floats in the top layer, and a modal dialog makes it inert by the browser's rule.
 *
 * `place` is where the person put it. At connect a place stored under `storage-key` wins over the attribute (storage is read and
 * written inside try: a frame that throws on it keeps the attribute). A person's move writes `place` and stores it; a script's
 * write to `place` moves it and stores nothing.
 *
 * Pointer: a drag starts when the pointer leaves the handle's box at the press; a release inside it is a click. The released point
 * picks a cell of the viewport's 3×3 thirds; the centre cell goes to the nearest edge's centre. The click a drag would end with is
 * swallowed. Keys (with the handle focused): Space held and an arrow moves one cell, skipping the centre; Escape while Space is
 * held puts back the place it had when the first arrow moved it; the handle does not activate on that Space's release.
 *
 * Avoiding: when the trigger covers the focused element (outside it), it shows at the nearest place that covers nothing, is not
 * stored, and goes back when focus leaves. Its states then name where it shows; `place` keeps the person's place.
 *
 * `placed` (detail { place, previous, source: 'pointer' | 'keyboard' | 'avoid' }) fires each time where it shows changes by a
 * person's move or an avoidance. The class writes an inline translate while a drag is under way, and removes it at the release.
 *
 * The panel (the `panel` part, found at connect) is a manual popover anchored to the handle (core/popup.js), so a modal dialog's
 * showModal() does not close it; trigger.css places it by the place it shows at, on the side away from the nearest edge (under
 * rtl the top and bottom middles run to the left). The handle opens and closes it on click (Enter, a Space tap, a press that is
 * no drag), with aria-expanded and aria-controls (core/disclosure.js); role dialog unless the author wrote a role.
 * On open, focus goes to the first focusable element inside; with none it stays on the handle. It closes on a second click,
 * Escape that no one prevented and no open auto popover inside it takes first (an open ui-select's list inside takes the first
 * Escape, as the browser closes the topmost auto popover; heard on the document, so focus on nothing counts too, and not while a
 * modal dialog that does not hold the panel is open), a press outside, focus leaving it and its handle
 * (dismissable, `escape: false`), and at the first move of a drag. When it closes and focus was inside, focus goes back to the
 * handle unless it has moved to an element outside.
 * A modal dialog that opens while it is open (from inside it or not) leaves it open beneath, inert by the browser's rule: the
 * focus the dialog takes and the presses on it dismiss nothing. When that dialog closes, the panel's dismissal is back, and focus
 * goes back into the panel, to the element that last had focus there, if focus is nowhere, on the panel or still in the dialog.
 * A dialog removed from the document, or moved in it, while open counts as closed: it is modal no more, and fires no close event.
 * `:state(open)` is set while it is open.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { anchorPopup, showPopup, hidePopup, onToggle } from '../../core/popup.js';
import { disclosure } from '../../core/disclosure.js';
import { dismissable } from '../../core/dismiss.js';
import { topModal } from '../../core/modal.js';

/** @typedef {'top-left' | 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left'} Place */
const PLACES = /** @type {Place[]} */ (['top-left', 'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left']);
/** Each place's cell in the 3×3, [column, row]. */
const CELL = { 'top-left': [0, 0], top: [1, 0], 'top-right': [2, 0], right: [2, 1], 'bottom-right': [2, 2], bottom: [1, 2], 'bottom-left': [0, 2], left: [0, 1] };
const at = (c, r) => /** @type {Place | undefined} */ (PLACES.find((p) => CELL[p][0] === c && CELL[p][1] === r));
const clamp = (n) => Math.min(2, Math.max(0, n));

/** The place a point snaps to in a w × h viewport. @returns {Place} */
const snap = (x, y, w, h) => {
  const c = clamp(Math.floor((3 * x) / w)), r = clamp(Math.floor((3 * y) / h));
  if (c !== 1 || r !== 1) return /** @type {Place} */ (at(c, r));
  const d = { left: x, right: w - x, top: y, bottom: h - y };
  return /** @type {Place} */ (Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a)));
};
/** One cell from a place in a direction, over the centre. @param {Place} from @param {number[]} step @returns {Place} */
const stepFrom = (from, [dx, dy]) => {
  const [c, r] = CELL[from];
  let n = [clamp(c + dx), clamp(r + dy)];
  if (n[0] === 1 && n[1] === 1) n = [clamp(c + 2 * dx), clamp(r + 2 * dy)];
  return at(n[0], n[1]) ?? from;
};
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const overlaps = (a, b) => a.width > 0 && b.width > 0 && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];
/** What can take focus inside the panel: the first match that is shown and not inert gets it on open. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';
/** True when focus is nowhere a person would keep it: on body, or on an element no longer drawn. @param {Document} doc */
const lost = (doc) => { const a = doc.activeElement; return !a || a === doc.body || a === doc.documentElement || (typeof a.checkVisibility === 'function' && !a.checkVisibility()); };

/** @param {string} key @returns {Place | null} */
const stored = (key) => { if (!key) return null; try { const v = globalThis.localStorage.getItem(key); return PLACES.includes(/** @type {Place} */ (v)) ? /** @type {Place} */ (v) : null; } catch { return null; } };
/** @param {string} key @param {Place} place */
const store = (key, place) => { if (!key) return; try { globalThis.localStorage.setItem(key, place); } catch { /* storage refused: the place lasts for this page */ } };

export class BlockTrigger extends UIElement {
  static props = {
    place: { type: String, values: PLACES, default: 'bottom-right' },
    storageKey: { type: String, default: 'affine-ui-trigger' },
  };

  /** @type {Place | null} Where it shows instead of `place` while `place` would cover the focused element. */
  #avoid = null;
  /** @type {Place | null} The place before the first keyboard move of this Space hold. */
  #keyFrom = null;
  /** @type {{ down: PointerEvent, box: DOMRect, dragging: boolean } | null} The press on the handle in hand. */
  #press = null;
  #swallow = false;
  /** @type {Place | null} What the states name now. */
  #painted = null;
  /** True while a person's move writes `place`, so changed() leaves painting and dodging to #move. */
  #moving = false;
  /** Whether the panel is open: set by the kit's show and hide, and by the panel's toggle, by its live state. */
  #open = signal(false);
  /** Whether focus was inside the panel during this opening. */
  #held = false;
  /** @type {HTMLElement | null} The panel part found at connect. */
  #panelEl = null;
  /** Bumped when a modal dialog the panel stayed open under closes: the dismissal is mounted again. */
  #rest = signal(0);
  /** @type {HTMLElement | null} The element inside the panel that last had focus: it takes focus back when a modal dialog over the panel closes. */
  #lastIn = null;

  /** Where it shows: `place`, or the place it avoids to. @returns {Place} */
  get shown() { return this.#avoid ?? /** @type {Place} */ (this.place); }

  get #handle() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="handle"]')); }
  get #panel() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="panel"]')); }

  connected() {
    const kept = stored(this.storageKey);
    if (kept) this.place = kept;
    if (!this.hasAttribute('popover')) this.setAttribute('popover', 'manual');
    try { if (!this.matches(':popover-open')) this.showPopover(); } catch { /* not in a document that shows popovers */ }
    this.#avoid = null;
    this.#paint(this.shown);
    const doc = this.ownerDocument, win = /** @type {Window} */ (doc.defaultView);

    // A press on the handle: the window's pointer events are heard for the whole connection and read only while a press is held (#press).
    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ down) => {
      const handle = this.#handle;
      if (!handle || down.button !== 0 || !handle.contains(/** @type {Node} */ (down.target)) || this.#press) return;
      this.#press = { down, box: handle.getBoundingClientRect(), dragging: false };
    });
    const end = () => { this.#press = null; this.style.removeProperty('translate'); this.state('dragging', false); };
    this.listen(win, 'pointermove', (/** @type {PointerEvent} */ move) => {
      const press = this.#press;
      if (!press || move.pointerId !== press.down.pointerId) return;
      const { box, down } = press;
      if (!press.dragging && move.clientX >= box.left && move.clientX <= box.right && move.clientY >= box.top && move.clientY <= box.bottom) return;
      if (!press.dragging) { press.dragging = true; this.state('dragging', true); this.#open.value = false; }
      this.style.translate = `${move.clientX - down.clientX}px ${move.clientY - down.clientY}px`;
    });
    this.listen(win, 'pointerup', (/** @type {PointerEvent} */ up) => {
      const press = this.#press;
      if (!press || up.pointerId !== press.down.pointerId) return;
      const dragged = press.dragging;
      end();
      if (!dragged) { this.#dodge(); return; } // the press kept #dodge from running: the handle may have taken focus from what it covered
      this.#swallow = true;
      this.#later(() => { this.#swallow = false; });
      const root = doc.documentElement;
      this.#move(snap(up.clientX, up.clientY, root.clientWidth, root.clientHeight), 'pointer');
    });
    this.listen(win, 'pointercancel', (/** @type {PointerEvent} */ e) => { if (this.#press && e.pointerId === this.#press.down.pointerId) { end(); this.#dodge(); } });
    // The click a drag ends with is not an activation.
    this.listen(this, 'click', (/** @type {MouseEvent} */ e) => { if (!this.#swallow) return; this.#swallow = false; e.preventDefault(); e.stopImmediatePropagation(); }, { capture: true });

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      const handle = /** @type {any} */ (this.#handle);
      if (!handle || e.target !== handle || !handle.held) return;
      const step = KEYS[/** @type {keyof typeof KEYS} */ (e.key)];
      if (step) { e.preventDefault(); this.#keyFrom ??= this.shown; this.#move(stepFrom(this.shown, step), 'keyboard'); }
      else if (e.key === 'Escape' && this.#keyFrom) { e.preventDefault(); this.#move(this.#keyFrom, 'keyboard'); }
    });
    this.listen(this, 'keyup', (/** @type {KeyboardEvent} */ e) => { if (e.key === ' ') this.#keyFrom = null; });
    this.listen(this, 'focusout', () => { this.#keyFrom = null; });

    this.listen(doc, 'focusin', () => this.#dodge());
    // Focus that leaves to nothing fires no focusin: look again a task later, after any focusin of the same move.
    this.listen(doc, 'focusout', () => { this.#later(() => { if (this.isConnected) this.#dodge(); }); });

    this.#wirePanel();
    // The connection's end: the panel closes and a press in hand is dropped.
    this.effect(() => () => { this.#open.value = false; const panel = this.#panelEl; if (panel?.matches(':popover-open')) panel.hidePopover(); this.#press = null; this.style.removeProperty('translate'); this.state('dragging', false); });
  }

  /** Runs `run` a task later, and `settled` waits for it. @param {() => void} run */
  #later(run) {
    this.hold(new Promise((resolve) => { setTimeout(() => { try { run(); } finally { resolve(undefined); } }); }));
  }

  /** The panel: anchored to the handle, opened by it, closed by the browser and by dismissable. */
  #wirePanel() {
    const panel = this.#panel, handle = this.#handle;
    this.#panelEl = panel;
    if (!panel || !handle) return;
    // Manual, not auto: showModal() closes every auto popover that is not the dialog's ancestor, and the panel stays open under a modal.
    if (panel.getAttribute('popover') !== 'manual') panel.setAttribute('popover', 'manual');
    if (!panel.hasAttribute('role')) panel.setAttribute('role', 'dialog');
    const wroteHaspopup = !handle.hasAttribute('aria-haspopup');
    if (wroteHaspopup) handle.setAttribute('aria-haspopup', 'dialog');
    this.use(() => () => { if (wroteHaspopup && handle.getAttribute('aria-haspopup') === 'dialog') handle.removeAttribute('aria-haspopup'); });
    this.use(() => anchorPopup(panel, handle));
    this.use(() => disclosure(handle, { target: panel, open: () => this.#open.value, toggle: () => this.#flip() }));

    // #open drives the popover; the popover's toggle drives #open back.
    this.effect(() => {
      const want = this.#open.value;
      if (want === panel.matches(':popover-open')) {
        // Closed already, with no toggle to come (a move to another parent in one task hides it, and Firefox and WebKit fire none).
        if (!want) this.#refocus(panel, handle);
        return;
      }
      if (want) {
        this.#held = false;
        this.hold(showPopup(panel).catch(() => { this.#open.value = false; }));
        if (panel.matches(':popover-open')) this.#focusIn(panel); else this.#open.value = false;
      } else {
        this.#held ||= panel.contains(this.ownerDocument.activeElement);
        this.hold(hidePopup(panel).catch(() => {}));
      }
    });
    // The live state, not event.newState: a toggle is a task, and the state may have moved on since it was queued.
    this.use(() => onToggle(panel, () => {
      const open = panel.matches(':popover-open');
      if (this.#open.peek() !== open) this.#open.value = open;
      if (!open) this.#refocus(panel, handle);
    }));
    this.listen(panel, 'focusin', (/** @type {FocusEvent} */ e) => { this.#held = true; this.#lastIn = /** @type {HTMLElement} */ (e.target); });
    // Escape: the panel's own, since a manual popover has no light dismiss; heard on the document, as the browser's was, so it also
    // closes the panel when focus is on nothing (a press on its text). A key someone prevented (a menu inside, a held-Space move) is
    // theirs; an open auto popover inside (a ui-select's list) is the topmost layer: the browser closes it, and the next Escape is ours;
    // under an open modal dialog that does not hold the panel the key is the dialog's.
    this.listen(this.ownerDocument, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !this.#open.peek()) return;
      if (panel.querySelector(':popover-open:not([popover="manual"])')) return;
      const modal = topModal(this.ownerDocument);
      if (modal && !modal.contains(panel)) return;
      e.preventDefault();
      this.#open.value = false;
    });
    this.effect(() => { this.state('open', this.#open.value); });
    // A press outside, focus leaving: one layer of the document's stack while open. Escape is left to popover="auto", which closes
    // the topmost layer only and not when a control inside prevented the key (an open ui-select's list takes the first Escape).
    // While a modal dialog that does not hold the panel is open, the panel stays open beneath it: the focus the dialog takes is no dismissal.
    // The layer is mounted again when that dialog closes, and focus goes back into the panel.
    this.effect(() => {
      this.#rest.value;
      if (!this.#open.value) return;
      return dismissable(panel, { anchor: handle, escape: false, onDismiss: () => {
        const doc = this.ownerDocument, modal = topModal(doc);
        if (modal && !modal.contains(panel)) { this.#under(modal, panel); return; }
        this.#open.value = false;
      } });
    });
  }

  /**
   * Runs `run` once, when an open modal dialog closes, or when it is removed from the document or moved in it, which ends its being
   * modal with no close event. A close() is left to its event, which comes after the dialog's own focus return.
   * @param {HTMLDialogElement} modal @param {() => void} run
   */
  #whenShut(modal, run) {
    let over = false;
    const end = () => { if (over) return; over = true; gone.stop(); run(); };
    const gone = this.observe(this.ownerDocument, { childList: true, subtree: true }, () => { if (!modal.isConnected || (modal.open && !modal.matches(':modal'))) end(); });
    this.listen(modal, 'close', end, { once: true });
  }

  /** The panel stayed open under a modal dialog: when it closes, the dismissal comes back and focus goes back into the panel. @param {HTMLDialogElement} modal @param {HTMLElement} panel */
  #under(modal, panel) {
    const doc = this.ownerDocument;
    this.#whenShut(modal, () => {
      // After the dialog's own focus return (a task later in WebKit), so that a return into the panel stands and only a lost focus is mended.
      this.#later(() => {
        if (!this.isConnected || !this.#open.peek()) return;
        const now = doc.activeElement, back = this.#lastIn;
        if (lost(doc) || now === panel || modal.contains(now)) {
          if (back && panel.contains(back) && (typeof back.checkVisibility !== 'function' || back.checkVisibility())) back.focus(); else this.#focusIn(panel);
        }
        this.#rest.value++;
      });
    });
  }

  /** A click on the handle: open or close. #open, not :popover-open: a press on the handle light-dismisses the panel before this click (its toggle comes after). */
  #flip() {
    const was = this.#open.peek();
    this.#open.value = !was;
    if (was) { const panel = this.#panelEl, handle = this.#handle; if (panel && handle) this.#refocus(panel, handle); }
  }

  /** @param {HTMLElement} panel */
  #focusIn(panel) {
    const first = [...panel.querySelectorAll(FOCUSABLE)].find((el) => !el.closest('[inert]') && (typeof el.checkVisibility !== 'function' || el.checkVisibility()));
    /** @type {HTMLElement | undefined} */ (first)?.focus();
  }

  /** Closed: focus back on the handle if it was inside and is now nowhere or still on the panel; if it went into a modal dialog, when that closes. @param {HTMLElement} panel @param {HTMLElement} handle */
  #refocus(panel, handle) {
    if (!this.#held) return;
    this.#held = false;
    const doc = this.ownerDocument, a = doc.activeElement;
    if (!handle.isConnected) return;
    // Under an open modal dialog the handle is inert and cannot take focus: it takes it when the dialog closes. WebKit still has
    // focus on the hidden panel's control at the toggle, and on the dialog's at its close, so neither moment can be read by focus alone.
    const found = topModal(doc);
    const modal = found && !found.contains(handle) ? found : null;
    if (!modal) { if (lost(doc) || panel.contains(a)) handle.focus(); return; }
    // The dialog's own focus return aims at the element focused before it opened, which sat in the panel and is hidden now.
    // Waited for once, through this connection: a disconnect drops it.
    if (!this.isConnected) return;
    const owed = () => { const now = doc.activeElement; return handle.isConnected && now !== handle && (lost(doc) || panel.contains(now) || modal.contains(now)); };
    this.#whenShut(modal, () => { if (owed()) handle.focus(); });
  }

  connectedCallback() {
    super.connectedCallback();
    // A move to another parent in one task hides the popover and does not run connected() again: show it again.
    try { if (this.isConnected && this.hasAttribute('popover') && !this.matches(':popover-open')) this.showPopover(); } catch { /* not in a document that shows popovers */ }
    // The same move hid an open panel; Firefox and WebKit fire no toggle for it, so the record follows the live state here.
    if (this.isConnected && this.#open.peek() && !this.#panelEl?.matches(':popover-open')) this.#open.value = false;
  }


  /** @param {string} name */
  changed(name) { if (name === 'place' && this.isConnected && !this.#moving) { this.#paint(this.shown); this.#dodge(); } }

  /** Puts the states on one place. @param {Place} place */
  #paint(place) {
    if (this.#painted === place) return;
    for (const p of PLACES) this.state(p, p === place);
    this.#painted = place;
  }

  /** A person's move: written to `place`, stored, announced, then checked against the focused element. @param {Place} next @param {'pointer' | 'keyboard'} source */
  #move(next, source) {
    const previous = this.shown;
    this.#avoid = null;
    this.#moving = true;
    try { this.place = next; } finally { this.#moving = false; }
    this.#paint(next);
    store(this.storageKey, next);
    if (previous !== next) this.emit('placed', { place: next, previous, source });
    this.#dodge();
  }

  /** The trigger's box if it showed at a place: the states are set, read and set back in one go, so nothing is drawn between. @param {Place} place */
  #boxAt(place) {
    const now = this.#painted;
    this.#paint(place);
    const box = this.getBoundingClientRect();
    if (now) this.#paint(now);
    return box;
  }

  /** Shows at the nearest free place while `place` covers the focused element outside the trigger; else at `place`. */
  #dodge() {
    if (this.#press || !this.isConnected) return;
    const doc = this.ownerDocument, focused = doc.activeElement;
    const target = focused && focused !== doc.body && focused !== doc.documentElement && !this.contains(focused) ? focused.getBoundingClientRect() : null;
    const home = /** @type {Place} */ (this.place);
    let want = /** @type {Place | null} */ (null);
    if (target && overlaps(this.#boxAt(home), target)) {
      const [hx, hy] = centre(this.#boxAt(home));
      let best = Infinity;
      for (const p of PLACES) {
        if (p === home) continue;
        const box = this.#boxAt(p);
        if (overlaps(box, target)) continue;
        const [x, y] = centre(box), d = Math.hypot(x - hx, y - hy);
        if (d < best) { best = d; want = p; }
      }
    }
    if (want === this.#avoid) return;
    const previous = this.shown;
    this.#avoid = want;
    this.#paint(this.shown);
    if (previous !== this.shown) this.emit('placed', { place: this.shown, previous, source: 'avoid' });
  }
}
