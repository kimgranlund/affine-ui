// @ts-check
/**
 * <ui-context-menu>
 *   <div data-part="target">Canvas</div>
 *   <ui-menu><ui-menu-item value="cut">Cut</ui-menu-item><ui-menu-item value="copy">Copy</ui-menu-item></ui-menu>
 * </ui-context-menu>
 * A context menu, a sibling of ui-menu (docs/loops/parity/plan.md, F2): an author `[data-part=target]` and a child ui-menu with no
 * `for`. The element wires the two and draws nothing of its own but the target's focus ring; the menu is the pilot's, unchanged.
 *   - `contextmenu` on the target (a right click, the menu key) is prevented and calls the menu's openAt at the event's
 *     point; a point outside the target (a key's contextmenu) opens it at the target instead. When the event comes while a button
 *     is still held (macOS fires it at the press), the menu opens a task after that pointer's release, at the press's point: an
 *     auto popover shown before the release is closed by the browser's light dismiss at the release when the pointer is not on it.
 *   - Shift+F10 on the target, prevented, opens it at the target: its start edge and its bottom, inside the viewport. Under rtl the
 *     menu runs to the left of its point (ui-menu's openAt), so the start edge is the target's right. A contextmenu
 *     the browser makes from that key in the same task is ignored.
 *   - A long press: a touch or pen pointer resting on the target for HOLD_AFTER ms opens it at that point. It is called off by a move
 *     past HOLD_SLOP px, a scroll, a second pointer, the pointer lifting or being cancelled, a contextmenu (which opens it by its own
 *     path, so it opens once) and `disabled`. A finger's press that starts in something editable (EDITABLE) is left to the platform. While a finger is
 *     down no selection starts in the target; a pen selects and places its caret as a mouse does. In a nested pair the
 *     innermost enabled one takes the press.
 *   - A menu opened while the finger or pen is still down takes that pointer (setPointerCapture), so its release is not a press
 *     outside that would light-dismiss the menu, nor a release on what is underneath; the click and the mouse events that release
 *     makes are swallowed, until the next press or key; a contextmenu that follows is prevented and opens nothing.
 *   - Before opening, focus moves to the target (no scroll), so Escape, Tab and an item's click put focus back there (openAt's rule).
 *   - The target gets tabindex 0 unless the author wrote one, also a target added or replaced later. The target and the menu are
 *     looked up at each event, so a replaced one is used at once.
 * `disabled` gives the target back to the page and the browser: a contextmenu and Shift+F10 are neither prevented nor answered (the browser's own menu
 * opens), an open menu closes, one waiting for its button's release never opens, and the tabindex this element wrote on the target goes, once focus has left the target; an author's stays.
 * An event already prevented (a context menu nested inside this target) is left alone.
 */
import { UIElement } from '../../core/element.js';

/** How long a finger or pen rests on the target before the menu opens, in ms: past a tap, near the platforms' own long press. An input. */
const HOLD_AFTER = 700;
/** How far it may drift and still be that press, in px: a resting finger is not still. An input. */
const HOLD_SLOP = 10;
/** What a finger's long press belongs to the platform in (paste, a selection): what is typed or picked into, and the controls that hold one. */
const EDITABLE = 'input, textarea, select, [contenteditable]:not([contenteditable="false" i]), ui-input, ui-textarea, ui-number, ui-combobox, ui-date-picker, ui-otp';
/** Inputs with nothing to select or paste into, where a long press is the menu's. */
const PRESSED = ['checkbox', 'radio', 'button', 'submit', 'reset', 'image', 'range', 'color', 'file'].map((t) => `input[type="${t}" i]`).join(', ');
/** Whether the platform owns a finger's long press here: the nearest of a field and a part marked not editable (an island in an editor) says. @param {Element} at */
const editable = (at) => { const near = at.closest(`${EDITABLE}, [contenteditable="false" i]`); return !!near?.matches(EDITABLE) && !near.matches(PRESSED); };

export class UIContextMenu extends UIElement {
  static props = { disabled: Boolean };

  /** The targets whose tabindex this element wrote: it takes off no other. @type {WeakSet<HTMLElement>} */
  #stops = new WeakSet();

  /** Its target part, looked up at each use. @returns {HTMLElement | null} */
  get target() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="target"]')); }
  /** Its menu, looked up at each use. @returns {HTMLElement | null} */
  get menu() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > ui-menu')); }

  /** The target an event is on. @param {Event} event */
  #on(event) { const t = this.target; return t && event.target instanceof Node && t.contains(event.target) ? t : null; }

  /** The touch or pen pointer down on the target: its id, where it went down, the long press's timer and what stops listening for it. @type {{ id: number, touch: boolean, x: number, y: number, timer: ReturnType<typeof setTimeout> | undefined, off: AbortController } | null} */
  #press = null;
  /** Set once the menu opened under a pointer still down, until the next press or key: what stops swallowing that release's events. @type {AbortController | null} */
  #taken = null;

  /** Calls off the long press; the pointer is still followed until it lifts. */
  #still() { if (this.#press) { clearTimeout(this.#press.timer); this.#press.timer = undefined; } }
  /** The pointer is gone, or nothing follows it. */
  #lift() { this.#still(); this.#press?.off.abort(); this.#press = null; }

  /** The menu opened while a finger or pen is down: it takes the pointer, and what the release makes is swallowed. */
  #take() {
    const press = this.#press, menu = /** @type {any} */ (this.menu);
    if (press && menu) menu.settled.then(() => { if (this.#press === press && menu.matches(':popover-open')) this.#taking(menu, press.id); });
  }

  /** @param {HTMLElement} menu @param {number} id */
  #taking(menu, id) {
    // Captured by the menu, the release is on it, not outside it: no light dismiss. The suite's pointer needs this; a held CDP touch in Chromium stayed open without it too.
    // A pointer the browser does not hold refuses.
    try { menu.setPointerCapture(id); } catch {}
    this.#taken?.abort();
    const taken = this.#taken = new AbortController(), on = { capture: true, signal: taken.signal };
    const drop = () => { taken.abort(); if (this.#taken === taken) this.#taken = null; };
    const swallow = (/** @type {Event} */ e) => { e.preventDefault(); e.stopImmediatePropagation(); };
    // A click by script (detail 0) is not the finger's.
    window.addEventListener('click', (e) => { if (e.detail) swallow(e); }, on);
    window.addEventListener('mousedown', swallow, on);
    window.addEventListener('mouseup', swallow, on);
    window.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { ...on, passive: false });
    window.addEventListener('pointerdown', drop, on);
    window.addEventListener('keydown', drop, on);
  }

  /** Follows a touch or pen pointer down on the target and opens the menu if it rests there. @param {HTMLElement} target @param {PointerEvent} event */
  #hold(target, event) {
    this.#lift();
    const { pointerId: id, clientX: x, clientY: y } = event, off = new AbortController(), on = { capture: true, signal: off.signal };
    const press = this.#press = { id, touch: event.pointerType === 'touch', x, y, off, timer: /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined) };
    press.timer = setTimeout(() => { press.timer = undefined; this.#open(target, x, y); this.#take(); }, HOLD_AFTER);
    const gone = (/** @type {PointerEvent} */ e) => { if (e.pointerId === id) this.#lift(); };
    window.addEventListener('pointerup', gone, on);
    window.addEventListener('pointercancel', gone, on);
    window.addEventListener('pointerdown', (e) => { if (e.pointerId !== id) this.#still(); }, on);
    window.addEventListener('pointermove', (e) => { if (e.pointerId === id && Math.hypot(e.clientX - x, e.clientY - y) > HOLD_SLOP) this.#still(); }, on);
    document.addEventListener('scroll', () => this.#still(), on);
  }

  /** Focus to the target, then open the menu at a point. @param {HTMLElement} target @param {number} x @param {number} y */
  #open(target, x, y) {
    const menu = /** @type {any} */ (this.menu);
    if (!menu || !target.isConnected || this.disabled) return;
    if (document.activeElement !== target) target.focus({ preventScroll: true });
    menu.openAt(x, y);
  }

  connected() {
    let fromKey = false, waiting = new AbortController();
    // A tab stop on the target, unless the author gave it one; a target added or replaced later gets one too. None while disabled.
    const stop = () => { const t = this.target; if (t && !this.disabled && !t.hasAttribute('tabindex')) { t.tabIndex = 0; this.#stops.add(t); } };
    this.effect(() => {
      if (!this.disabled) { stop(); return; }
      waiting.abort();
      this.#lift();
      /** @type {any} */ (this.menu)?.close?.();
      const t = this.target;
      if (!t || !this.#stops.has(t)) return;
      const drop = () => { if (t.getAttribute('tabindex') === '0') t.removeAttribute('tabindex'); this.#stops.delete(t); };
      if (document.activeElement !== t) { drop(); return; }
      // The closed menu has just given focus back to it, or it had it: without a tabindex it would lose it to the body. It goes when focus does.
      t.addEventListener('blur', drop, { once: true });
      return () => t.removeEventListener('blur', drop);
    });
    this.observe(this, { childList: true }, stop);

    this.listen(this, 'contextmenu', (/** @type {MouseEvent} */ event) => {
      // The press that already opened it: the platform's own long press, or a pen's, following. Its point may be over the menu by now.
      if (this.#taken && !this.disabled) { event.preventDefault(); return; }
      // Any other takes the press over, whoever answers it.
      this.#still();
      const target = this.#on(event);
      if (!target || event.defaultPrevented || !this.menu || this.disabled) return;
      event.preventDefault();
      if (fromKey) return;
      const r = target.getBoundingClientRect();
      const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom && (event.clientX || event.clientY);
      const [x, y] = inside ? [event.clientX, event.clientY] : this.#at(target);
      waiting.abort();
      if (!event.buttons) { this.#open(target, x, y); this.#take(); return; }
      waiting = new AbortController();
      const go = () => { waiting.abort(); setTimeout(() => this.#open(target, x, y)); };
      window.addEventListener('pointerup', go, { capture: true, signal: waiting.signal });
      window.addEventListener('pointercancel', go, { capture: true, signal: waiting.signal });
    });
    this.effect(() => () => { waiting.abort(); this.#lift(); this.#taken?.abort(); this.#taken = null; });
    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ event) => {
      const target = this.#on(event);
      if (!target || event.pointerType === 'mouse' || !event.isPrimary || event.button !== 0 || !this.menu || this.disabled) return;
      // A finger in something editable is the platform's: no timer, and selection starts as it does anywhere. A pen there is as a mouse, and its long press opens.
      if (event.pointerType === 'touch' && editable(/** @type {Element} */ (event.target))) return;
      // A context menu nested inside the target takes its own press.
      for (let e = /** @type {any} */ (event.target); e && e !== this; e = e.parentElement) if (e.localName === 'ui-context-menu' && !e.disabled && e.target?.contains(event.target)) return;
      this.#hold(target, event);
    });
    this.listen(this, 'selectstart', (/** @type {Event} */ event) => { if (this.#press?.touch && this.#on(event)) event.preventDefault(); });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const target = this.target;
      if (!target || event.target !== target || event.defaultPrevented || !this.menu || this.disabled) return;
      if (event.key !== 'F10' || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (event.repeat) return;
      fromKey = true;
      setTimeout(() => { fromKey = false; });
      this.#open(target, ...this.#at(target));
    });
  }

  /** Where a key opens it: the target's start edge (its right under the menu's :dir(rtl), where openAt puts the menu's right edge) and its bottom,
   * clamped into the viewport (openAt then slides the menu inside). @param {HTMLElement} target @returns {[number, number]} */
  #at(target) {
    const r = target.getBoundingClientRect(), w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    const start = this.menu?.matches(':dir(rtl)') ? r.right : r.left;
    return [Math.min(Math.max(start, 0), w), Math.min(Math.max(r.bottom, 0), h)];
  }
}
