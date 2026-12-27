// @ts-check
/**
 * toast.js: toast, the script of the toast pattern (kit/patterns/toast). It imports live.js, locale.js and modal.js.
 *
 *   <section class="toasts" aria-label="Notifications"></section>      // the author writes it once, empty
 *   const how = await toast('Draft saved', { action: 'Undo' });       // 'action' | 'dismiss' | 'swipe' | 'timeout'
 *   await toast('Upload failed', { tone: 'critical', timeout: 8000 });
 *
 * toast(content, { action?, actionHint?, timeout?, tone?, dismiss } = {}) → Promise<'action' | 'dismiss' | 'swipe' | 'timeout'>
 *   - Rejects with a TypeError for a timeout that is not a number of 0 or more, a tone other than 'critical', 'warning', 'success' or
 *     'information' (left out, the toast is neutral), or an action, actionHint or dismiss
 *     that is not a non-empty string; with an Error when the document holds no section.toasts.
 *   - Appends one toast to the first section.toasts of the document: a <div data-part="toast"> (data-tone="<tone>" with a tone) of
 *     a <div data-part="content"> (the content: a string as text, a Node as itself), a <button type="button" data-part="action">
 *     when `action` is given, and a <button type="button" data-part="dismiss"> labelled `dismiss`. Each button has tabindex="0", as a
 *     ui-button has: WebKit's Tab passes over a native button without one (macOS keeps buttons for Option+Tab). Newest last. The script makes
 *     these; the author makes only the section.
 *   - Announces the content's text through announce() (kit/core/live.js): assertive with tone 'critical', and polite otherwise:
 *     neutral, 'warning', 'success' and 'information' wait for a pause. The toast itself is no live region, so it is spoken once.
 *     `actionHint`, another way to do what the action does ("Undo in Trash"), is said after it as a sentence of its own and is not
 *     drawn: a reader who hears the message may not reach the button before the toast goes. It is said with or without an `action`.
 *   - Resolves, and removes the toast, at the first of: a click on the action ('action'); a click on the dismiss button, or
 *     Escape with focus in the toast ('dismiss'; the key is cancelled, so an open modal dialog stays open); a swipe by touch or
 *     pen towards the inline end ('swipe'); the end of `timeout` milliseconds ('timeout'). With no timeout it stays until a
 *     person answers it. The time stands still while the pointer is over the toast, a finger or pen holds it, focus is in it
 *     or the window is not focused, and runs on with what was left only when none of these holds. In a frame the window
 *     holds nothing until this module has seen it have focus: a frame never focused may have none coming.
 *   - A swipe: past SWIPE_SLOP px towards the inline end (left under :dir(rtl)), and more across than down, the toast follows
 *     (inline `translate`); let go past SWIPE_DISMISS px it resolves, short of it it goes back. A mouse does not swipe. A
 *     finger is held by the element it went down on, so a short drag on a button presses it where the browser sends a click;
 *     a pen is captured by the toast, and the click its drag ends with is not the button's. The stylesheet's `touch-action`
 *     leaves vertical pans to the browser.
 *   - The hotkey: `data-hotkey="F8"` on the section names a KeyboardEvent.key that, with no modifier and while it holds a
 *     toast, moves focus to the first toast's first button; the element that had focus is the one given back. No attribute,
 *     no key.
 *   - When the removed toast held focus, focus goes back to the element that had it before it entered the region, if that
 *     still takes it; else to the next toast's first button; else it is left on body.
 *   - The region: it is given popover="manual" and is shown while it holds a toast, hidden when the last one goes, so it is in
 *     the top layer over the page. Outside an open modal <dialog> everything is inert, so while one is open the region is moved
 *     to the end of the topmost (the one that holds focus, else the last), and shown again over it; it goes back to where the
 *     author wrote it, or into the next modal still open, when that dialog closes. It is placed at each call, at the `close` of
 *     the dialog it is in, and while it holds a toast at each focus change and when a modal opens, whoever opens it and
 *     whether or not focus moves (modal.js, onModalOpen). While it is in a dialog, a
 *     MutationObserver on the document brings it back where it was written if it leaves the document (the dialog removed, with or
 *     without a close, or its content rendered again: then into the dialog again while it is still open), with its toasts, whose
 *     promises settle when they are answered or time out. When the place it was written has left the document too, the page
 *     removed it: it stays out, and its toasts' promises do not settle.
 *   - It holds a timer per toast with a timeout, a window `blur` and `focus` listener per toast, a `keydown` listener on the
 *     document per region while it holds a toast, a `close` listener per dialog it was moved into, and one focusin listener on the
 *     document and one MutationObserver for a modal that opens per region while it holds a toast, and one MutationObserver while
 *     the region is in a dialog; no frame. Importing it in a browser adds one `focus` and one `blur` listener to the window,
 *     for the page's life: whether the window has had focus.
 */
import { announce } from './live.js';
import { phraseAt } from './locale.js';
import { onModalOpen, topModal } from './modal.js';

/** The toast's words (locale.js): the page's table for the nearest lang, else this English. */
const PHRASES = { dismiss: 'Dismiss' };

/** @typedef {'action' | 'dismiss' | 'swipe' | 'timeout'} Outcome */
/** How far a finger travels across before the toast follows it, in px: under it a press on a button is a press. An input. */
const SWIPE_SLOP = 10;
/** How far towards the inline end a toast is let go to be dismissed, in px: Radix's default swipe threshold. An input. */
const SWIPE_DISMISS = 50;
/** @typedef {'critical' | 'warning' | 'success' | 'information'} Tone */
/** The tones a toast takes, each a status role of the colour group; only 'critical' is announced assertively. */
const TONES = /** @type {const} */ (['critical', 'warning', 'success', 'information']);

/** @type {WeakMap<HTMLElement, Comment>} where the author wrote the region, while it is moved into a dialog */
const homes = new WeakMap();
/** @type {WeakSet<HTMLDialogElement>} */
const watched = new WeakSet();
/** @type {WeakMap<HTMLElement, AbortController>} the focusin listener and the modal observer of each region that holds a toast */
const watching = new WeakMap();
/** @type {WeakMap<HTMLElement, Element>} the element that had focus before focus entered the region */
const before = new WeakMap();
/** @type {WeakSet<HTMLElement>} */
const tracked = new WeakSet();

/** Whether this window has had focus. A frame that never had it has no focus coming to end a wait, so its toasts run their time. */
let focused = false;
if (typeof window !== 'undefined') {
  focused = document.hasFocus();
  for (const type of ['focus', 'blur']) window.addEventListener(type, () => { focused = true; });
}

/** @param {HTMLElement} region */
const toastsOf = (region) => region.querySelectorAll(':scope > [data-part="toast"]');

/** @type {WeakMap<HTMLElement, MutationObserver>} while the region is moved into a dialog: what brings it back if it leaves the document */
const lost = new WeakMap();
/** @type {WeakMap<Document, HTMLElement>} the region toast() last used, found again after a dialog took it out of the document */
const regions = new WeakMap();

/** Back where the author wrote it. When that place has left the document too, the page removed the region: it stays out. @param {HTMLElement} region */
function goHome(region) {
  const mark = homes.get(region);
  homes.delete(region);
  if (mark?.isConnected) mark.replaceWith(region); else mark?.remove();
}

/** @param {HTMLElement} region */
function place(region) {
  // Taken out of the document with the dialog it was moved into (removed with no close, or its content rendered again): back home first.
  const doc = region.ownerDocument;
  if (!region.isConnected) {
    if (!homes.has(region)) return;
    goHome(region);
    if (!region.isConnected) { lost.get(region)?.disconnect(); lost.delete(region); watching.get(region)?.abort(); watching.delete(region); return; }
  }
  const modal = topModal(doc);
  if (modal && !modal.contains(region)) {
    if (!homes.has(region)) { const mark = doc.createComment('section.toasts'); region.before(mark); homes.set(region, mark); }
    modal.append(region);
  } else if (!modal && homes.has(region)) goHome(region);
  if (modal && !watched.has(modal)) {
    watched.add(modal);
    modal.addEventListener('close', () => { watched.delete(modal); place(region); }, { once: true });
  }
  let seen = lost.get(region);
  if (homes.has(region) && !seen) {
    seen = new MutationObserver(() => { if (!region.isConnected) place(region); });
    seen.observe(doc, { childList: true, subtree: true });
    lost.set(region, seen);
  } else if (!homes.has(region) && seen) { seen.disconnect(); lost.delete(region); }
  const any = toastsOf(region).length > 0;
  // The live state, read at each call: a browser can hide a popover with no toggle (a move, WebKit's showModal()).
  const open = region.matches(':popover-open');
  if (any && !open) region.showPopover();
  else if (!any && open) region.hidePopover();
  // While it holds a toast: each focus change, and each modal that opens (its focus event may not arrive), places it again.
  let off = watching.get(region);
  if (any && !off) {
    const stop = off = new AbortController();
    watching.set(region, stop);
    const follow = () => {
      if (!region.isConnected && !homes.has(region)) { stop.abort(); watching.delete(region); return; }
      const modal = topModal(doc);
      if ((modal ? !modal.contains(region) : homes.has(region)) || !region.matches(':popover-open')) place(region);
    };
    doc.addEventListener('focusin', follow, { capture: true, signal: stop.signal });
    // The hotkey, read at each press, so one written or taken off later counts.
    doc.addEventListener('keydown', (e) => {
      const key = region.getAttribute('data-hotkey');
      if (!key || e.key !== key || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || e.defaultPrevented) return;
      const button = /** @type {HTMLElement | null} */ (region.querySelector(':scope > [data-part="toast"] > button'));
      if (!button) return;
      e.preventDefault();
      const from = doc.activeElement;
      // The place to give back, also when it is nothing: focusin's relatedTarget is null then, and an older one would stand.
      if (!from || !region.contains(from)) { if (from && from !== doc.body) before.set(region, from); else before.delete(region); }
      button.focus();
    }, { signal: stop.signal });
    stop.signal.addEventListener('abort', onModalOpen(doc, follow), { once: true });
  } else if (!any && off) { off.abort(); watching.delete(region); }
}

/** @param {HTMLElement} region */
function track(region) {
  if (tracked.has(region)) return;
  tracked.add(region);
  region.addEventListener('focusin', (e) => {
    const from = /** @type {FocusEvent} */ (e).relatedTarget;
    if (from instanceof Element && !region.contains(from)) before.set(region, from);
  });
}

/** What is announced: the message, then the hint as a sentence of its own (a full stop between them where the message ends in no mark). @param {string} text @param {string} [hint] */
const spoken = (text, hint) => { const said = text.trim(); return hint === undefined ? text : `${said}${!said ? '' : /[.!?…。！？؟]["'\p{Pe}\p{Pf}]*$/u.test(said) ? ' ' : '. '}${hint.trim()}`; };

/** @param {unknown} label @param {string} what */
const checkLabel = (label, what) => { if (typeof label !== 'string' || !label.trim()) throw new TypeError(`toast: ${what} must be a non-empty string`); };

/**
 * @param {string | Node} content
 * @param {{ action?: string, actionHint?: string, timeout?: number, tone?: Tone, dismiss?: string }} [options]
 * @returns {Promise<Outcome>}
 */
export async function toast(content, { action, actionHint, timeout, tone, dismiss } = {}) {
  if (timeout !== undefined && !(typeof timeout === 'number' && timeout >= 0 && Number.isFinite(timeout))) throw new TypeError('toast: timeout must be a number of milliseconds, 0 or more');
  if (tone !== undefined && !TONES.includes(/** @type {Tone} */ (tone))) throw new TypeError(`toast: tone must be one of ${TONES.map((t) => `'${t}'`).join(', ')} or left out, not ${String(tone)}`);
  if (action !== undefined) checkLabel(action, 'action');
  if (actionHint !== undefined) checkLabel(actionHint, 'actionHint');
  if (dismiss !== undefined) checkLabel(dismiss, 'dismiss');
  const doc = document;
  let region = /** @type {HTMLElement | null} */ (doc.querySelector('section.toasts'));
  const known = regions.get(doc);
  if (!region && known && homes.has(known)) { place(known); region = known; }
  if (!region) throw new Error('toast: the document holds no <section class="toasts">');
  regions.set(doc, region);
  if (region.getAttribute('popover') !== 'manual') region.setAttribute('popover', 'manual');
  track(region);

  const item = doc.createElement('div');
  item.dataset.part = 'toast';
  if (tone) item.dataset.tone = tone;
  const body = doc.createElement('div');
  body.dataset.part = 'content';
  if (content instanceof Node) body.append(content); else body.textContent = String(content);
  item.append(body);
  /** @param {string} part @param {string} label */
  const button = (part, label) => { const b = doc.createElement('button'); b.type = 'button'; b.tabIndex = 0; b.dataset.part = part; b.textContent = label; item.append(b); return b; };
  const act = action !== undefined ? button('action', action) : null;
  // The dismiss label: the option, else the page's phrase for the nearest lang at the section (a one-time read), else "Dismiss".
  const shut = button('dismiss', dismiss ?? phraseAt(region, 'dismiss', undefined, PHRASES));
  region.append(item);
  place(region);
  announce(spoken(body.textContent ?? '', actionHint), { politeness: tone === 'critical' ? 'assertive' : 'polite' });

  return new Promise((resolve) => {
    const off = new AbortController(), on = { signal: off.signal };
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    let left = timeout ?? 0, since = 0, over = false, inside = false;
    const win = doc.defaultView;
    // Made while the window is not focused, it waits; in a frame, only once that frame has had focus.
    let away = !doc.hasFocus() && (focused || win?.parent === win);
    /** The finger or pen on it: where it went down, and whether it swipes yet. @type {{ id: number, x: number, y: number, along: 1 | -1, swiping: boolean } | null} */
    let grip = null;
    const run = () => { if (timeout === undefined || timer !== undefined || over || inside || away || grip) return; since = performance.now(); timer = setTimeout(() => finish('timeout'), left); };
    const pause = () => { if (timer === undefined) return; clearTimeout(timer); timer = undefined; left = Math.max(0, left - (performance.now() - since)); };
    /** @param {Outcome} how */
    const finish = (how) => {
      off.abort();
      clearTimeout(timer);
      grip = null;
      const held = item.contains(doc.activeElement);
      const next = /** @type {HTMLElement | null} */ (item.nextElementSibling?.querySelector('button') ?? item.previousElementSibling?.querySelector('button') ?? null);
      item.remove();
      if (held) {
        const back = before.get(region);
        if (back && back.isConnected && !region.contains(back) && 'focus' in back) /** @type {HTMLElement} */ (back).focus();
        // Connected is not focusable (in a popup that has closed, or hidden): where focus did not land, the next toast.
        if (!doc.activeElement || doc.activeElement === doc.body) next?.focus();
      }
      if (region.isConnected) place(region);
      resolve(how);
    };
    act?.addEventListener('click', () => finish('action'), on);
    shut.addEventListener('click', () => finish('dismiss'), on);
    item.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); finish('dismiss'); } }, on);
    item.addEventListener('pointerenter', () => { over = true; pause(); }, on);
    // A pen has no implicit capture: one that drifts off before it swipes would lift unheard and hold the time for good.
    item.addEventListener('pointerleave', (e) => { over = false; if (grip && !grip.swiping && e.pointerId === grip.id) rest(); else run(); }, on);
    item.addEventListener('focusin', () => { inside = true; pause(); }, on);
    item.addEventListener('focusout', (e) => { const to = /** @type {FocusEvent} */ (e).relatedTarget; if (to instanceof Node && item.contains(to)) return; inside = false; run(); }, on);
    win?.addEventListener('blur', () => { away = true; pause(); }, on);
    win?.addEventListener('focus', () => { away = false; run(); }, on);

    // A swipe towards the inline end, by touch or pen.
    let swiped = false;
    const rest = () => { grip = null; item.removeAttribute('data-swiping'); item.style.removeProperty('translate'); run(); };
    item.addEventListener('pointerdown', (e) => {
      swiped = false;
      if (e.pointerType === 'mouse' || !e.isPrimary || e.button !== 0) return;
      grip = { id: e.pointerId, x: e.clientX, y: e.clientY, along: item.matches(':dir(rtl)') ? -1 : 1, swiping: false };
      pause();
    }, on);
    item.addEventListener('pointermove', (e) => {
      if (!grip || e.pointerId !== grip.id) return;
      const dx = (e.clientX - grip.x) * grip.along, dy = Math.abs(e.clientY - grip.y);
      if (!grip.swiping) {
        if (dy > SWIPE_SLOP && dy >= Math.abs(dx)) { rest(); return; } // down the page: a scroll, not ours
        if (dx <= SWIPE_SLOP || dx <= dy) return;
        grip.swiping = true;
        item.setAttribute('data-swiping', '');
        // A finger is already held by what it went down on, which leaves a short drag the browser's click; a pen is captured, and a
        // pointer the browser does not hold refuses.
        if (e.pointerType === 'pen') try { item.setPointerCapture(e.pointerId); } catch {}
      }
      item.style.translate = `${Math.max(0, dx) * grip.along}px`;
    }, on);
    item.addEventListener('pointerup', (e) => {
      if (!grip || e.pointerId !== grip.id) return;
      const gone = grip.swiping && (e.clientX - grip.x) * grip.along >= SWIPE_DISMISS;
      // A finger's short drag is still a press where the browser sends its click; a pen's, past the slop, is not.
      swiped = grip.swiping && e.pointerType === 'pen';
      if (gone) finish('swipe'); else rest();
      // The click a swipe ends with comes in this task or not at all.
      if (swiped) setTimeout(() => { swiped = false; });
    }, on);
    item.addEventListener('pointercancel', (e) => { if (grip && e.pointerId === grip.id) rest(); }, on);
    item.addEventListener('click', (e) => { if (swiped) { swiped = false; e.preventDefault(); e.stopPropagation(); } }, { ...on, capture: true });
    run();
  });
}
