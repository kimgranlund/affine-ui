// @ts-check
/**
 * popup.js: the base of every popup the kit floats (popover, tooltip, menu, a row preview, a floating panel). The Popover
 * API puts it in the top layer, CSS anchor positioning places it, and no script places it: stepWidth measures it once, at the open; pinRoom (ui-menu's #pin) reads whether it covers its anchor and marks it, for its CSS to place, at the open and again while it is open
 * (followRoom, below). The one popup a script places is a select's and a combobox's list (D194): `kit/components/select/side.js` places it from the box's measured rectangle in every engine and keeps it placed while it is open (it
 * listens for a resize and a scroll, observes the list and the box, closes the list when the box moves by layout alone (D197), and stops when the list closes), and anchorPopup only names the box for the list's minimum width. It imports fit.js, modal.js and change.js.
 *
 *   const release = anchorPopup(panel, button);      // panel: an element with a popover attribute
 *   await showPopup(panel);                           // resolves at the panel's `toggle`
 *   const off = onToggle(panel, (open, event) => { … });
 *   this.use(() => relayToggle(this, () => this.list));   // a host whose popup is a part fires its `toggle` too
 *
 * anchorPopup(popup, anchor) → release
 *   - Names the anchor `--ui-anchor-<n>` (one name per anchor, from a module counter) and sets it as the popup's inline
 *     `position-anchor`. The anchor keeps any `anchor-name` the author gave it: the inline value becomes the computed
 *     names it had before, then the kit's. Several popups on one anchor share its name.
 *   - A popup has one anchor: anchoring it again moves it, and the earlier release then leaves its `position-anchor` alone.
 *   - release() puts back what was there: the popup's inline `position-anchor` (or none), and, when no popup uses the
 *     anchor any more, its inline `anchor-name` (or none). It never writes `none`. Calling it twice does nothing.
 *   - It does not open the popup or read layout, so it may run before or after showPopup.
 *   - The anchor must be connected when it is anchored: a disconnected one has no computed names to keep.
 * showPopup(popup) → Promise<void>, hidePopup(popup) → Promise<void>
 *   - Call showPopover() or hidePopover() and resolve at the next `toggle` of the popup. They resolve at once when there
 *     is nothing to wait for: it was already in that state, or a `beforetoggle` listener cancelled the show. A show and
 *     a hide in one task fire one coalesced `toggle`, which settles both. Read `:popover-open` for the state after.
 *   - If the popup has left the state by the next microtask (a hide right after a show, or its `popover` attribute
 *     removed in the same task), they resolve then to undefined with no toggle awaited: Firefox fires none.
 *   - showPopup rejects with the browser's error: a NotSupportedError when the element has no popover attribute, an
 *     InvalidStateError when it is not in a document. hidePopup resolves at once on both, since neither is open.
 * pinRoom(host, popup, anchor), pinRoom(host, null)   (popover, hover card, tooltip, the date picker's calendar; ui-menu does the same in #pin; D236)
 *   - At the open, after showPopup and stepWidth: when the popup covers its anchor, or runs past the viewport's top or bottom (no try fit, so the
 *     fallbacks slid it or left it at its base), marks the host :state(capped), :state(capped-above) where the room above the anchor is the larger,
 *     and, under rtl, :state(capped-flush) where it is not at its anchor's right edge or is wider than the room left of it (with align="end" on the
 *     popup: not at its left edge, or wider than the room right of it; it is then flush with the viewport's right edge). Else clears them; with no popup it only clears (call it at the close).
 *   - Not a position try: Chromium tries five fallbacks at most (an rtl family already has five), and WebKit places a box anchored inside a popup as
 *     if that popup stood where a tried place would put it, even where none fits.
 *   - Never marked while its anchor is wholly above or below the viewport.
 *   - Read again while it is open, through followRoom, until pinRoom(host, null) or the popup's close. Called again, it follows the anchor it is given
 *     (a host calls it when its `for` or `side` changes while it is open).
 * followRoom(popup, anchor, read) → stop   (D239)
 *   - Calls read() in the next frame, once however many causes, when the popup, its content or the anchor changes size, the window resizes, or anything scrolls but the popup's
 *     own content; never on a closed popup or a disconnected anchor. The popup, and each scroller inside it, keeps its scroll offset through a read. read() clears its marks, measures where
 *     the CSS then puts the popup and marks it again, in one task, so nothing between is painted. stop() removes the observers and the listeners.
 *   - The reads of one frame run outermost popup first, whoever asked first: one whose anchor is inside another waiting reader's popup runs after it, since that read may change where its own popup is placed from.
 *     The order is not carried through a popup between them that has no read waiting (one at side start or end is not followed).
 *   - Not heard: an anchor moved by layout alone, at one size (content inserted above it): the CSS moves the popup with it, and its room is read at the next cause.
 * stepWidth(popup) → number
 *   - The one measurement of its width a popup that lists items takes (D59): call it in the task that showed it, right after showPopup (or
 *     showPopover) and before anything that reads its size. It reads the popup's border box, through `lengths()` of `fit.js` (computed, in the popup's own CSS pixels: a zoom or scale on an ancestor changes none of it), at `width: max-content` with no
 *     `min-width` (two inline declarations, removed again, so the CSS caps still apply) and writes that width, in px, on the
 *     channel `--popup-content`, only when it differs. Its CSS turns that into whole steps of the control height, at least its
 *     opener's width and at most the cap (below). It is not placing: nothing follows it after the open, so content that changes
 *     while it is open keeps the width it opened with. Returns the width it wrote. A closed popup measures 0.
 * onToggle(popup, (open, event) => void) → off
 *   - Calls back at every `toggle` of the popup, with open = event.newState === 'open': the kit's own show and hide, and
 *     the browser's light dismiss of a popover="auto" (a press outside, Escape). off() stops it.
 * relayToggle(host, popupOf) → off
 *   - For a host whose popup is a part (select, combobox, date-picker): the part's `toggle` is fired again on the host as a ToggleEvent that
 *     does not bubble, same oldState and newState, once for each show and hide, a page's write or a person's. Nothing else the host hears is relayed.
 * triggerOf(el) → HTMLElement | null
 *   - The element whose id is el's `for`, looked up in el's root node; null with no `for`, no such id or a root with no lookup.
 * inZone(popup, trigger, x, y) → boolean
 *   - The hover bridge: whether the point is over the trigger's box (rounded corners included), or over the popup's box
 *     grown on every side by its largest margin (its offset), so the gap between the two belongs to the popup.
 * hoverIntent(popup, trigger, options) → { follow, reset, stop }   (tooltip and hover-card; L-382)
 *   - Opens after a resting pointer and closes by the bridge, wiring the trigger's and the popup's pointer events and the
 *     trigger's focus; it shows and hides nothing itself. options: delay() ms of rest; isOpen(); show(), hide();
 *     popupHoldsFocus (focus inside the popup keeps it open as the trigger's does); skipFocus() (a focus that opens nothing);
 *     blurCloses (focus leaving the trigger closes it while the pointer is over neither); pressCloses (a press in the document
 *     closes it once the trigger has left it); pressShuts (a press of the trigger, a pointer's or a key's click, drops a pending open, hides it and keeps it
 *     shut: under the pointer until the pointer is seen outside the trigger and enters it again, and for the focus it had or got by the press until focus has left
 *     and come back. That focus then holds nothing open either. A pointer that a modal dialog or another cover takes off the trigger and gives back in the same place has not left, nor has the
 *     focus of a window that lost its own; a touch shuts nothing). After a mouse's or a pen's press, focus that comes back by a script or a dialog opens nothing either, until a key moves it there or the pointer enters again. hide(left) is told whether the pointer or the focus left it (true), not a press or a trigger that is gone.
 *   - The pointer resting on the trigger for delay() starts a timer, and show() runs when it ends if the pointer is still
 *     over, the trigger and popup are connected, and no open modal dialog (topModal) lacks the popup. Focus on the trigger
 *     shows it at once, unless skipFocus() says no or a pointer press on the trigger gave it (pressedIn, change.js: it waits
 *     for the hover as the pointer does). Leaving the bridge hides it, unless focus is in the trigger (or the popup);
 *     a leave while no pointer is over does nothing. Wired while the popup is open under a resting pointer, that pointer is over from the start.
 *   - follow() starts the document's pointer moves while it is open, for the caller's effect to return as cleanup: a point in
 *     the zone is over; a pointer that was over and leaves hides it; a trigger gone from the document hides it at the next
 *     move. reset() drops a pending open and the pointer's state (the caller's disconnect). stop() removes every listener.
 *
 * What a popup's CSS carries (anchor features of Chrome 129, Firefox 147 and Safari 26 only; decision D29). One of two ways:
 * an area, as below (popover, tooltip, menu), and only under :dir(ltr); or anchor() insets alone with no position-area, as the
 * preview pattern does (kit/patterns/preview: left: anchor(right) and its @position-try fallbacks, each with inset: auto first),
 * because an area reaches as far as its anchor and WebKit misplaces a fallback that sets position-area: none. Never both in one
 * direction of one popup.
 * Right to left (L-044): a popup that must work under dir="rtl" places itself there by anchor() insets, one per axis, mirrored by
 * :dir() (right: anchor(right) where ltr has the area's span-right or left: anchor(left); right: anchor(left) for left: anchor(right)),
 * and no position-area: under rtl Firefox puts an area's box, and a box bound by two anchor() insets on one axis, at or past the
 * viewport's left edge, and Chromium and WebKit draw an area unmirrored. Its fallbacks are flip-block and flip-inline on such insets
 * (right in the three engines), and @position-try rules written the same way where the area slid it: flush with the viewport's
 * left edge (right: auto; left: 0), and ending at its bottom (top: auto; bottom: 0) when it fits neither below nor above. Unlike an
 * area, an inset popup is flipped above at the end edge's bottom corner too, where an ltr area slides over its anchor instead.
 * So each family writes its area rules under :dir(ltr) and its inset rules under :dir(rtl) (the static anchor line refuses
 * position-area: none). :dir() reads the dir attribute, not a `direction` set by CSS alone; a family that computes a side in
 * script reads the same :dir() (ui-menu's submenu keys and openAt). WebKit places a box anchored inside a popup that a fallback
 * moved against where that popup would be before the fallback: a gap of the engine's, in both directions. So a popup that holds an
 * anchored one must reach its place by its own rule: ui-menu under rtl reads where its fallbacks put it at the open and marks that as
 * states its CSS turns into the rule (flush, above, slide; L-049); block-nav-menu's nested panel is measured at its open. Left in the
 * gap: an ltr menu flipped above by flip-block, and a submenu moved by its own fallback, each with a submenu inside.
 * The area way:
 *   position-area: bottom span-right;         two physical keywords. Not `bottom` alone or with span-all: at the floor
 *                                             both let the popup overflow the viewport. No block-/inline- keywords.
 *   position-try-fallbacks: flip-block;       above when it overflows below. flip-block mirrors the margins too.
 *   inset: 0; margin: 0; margin-top: <gap>;   no `auto` inset or margin: position-area does not resolve the UA sheet's margin
 *                                             auto to 0 from Chrome 130 to 142, nor in Firefox 147 or Safari 26. The gap is a token.
 *   width: max-content; max-width: <cap>; max-height: min(<cap>, calc(100dvh - <gap>));   lengths from tokens. It flips only when its
 *                                             margin box overflows the area, so a cap of calc(100% - <gap>) never flips. It flips when
 *                                             the box does not fit below and does fit above; when it fits neither, an area with no further
 *                                             try slides back into the viewport and covers its anchor, so the host calls pinRoom at the
 *                                             open (which reads again while it is open) and its CSS turns the marks into the roomier side, capped (D236). A list that scrolls (select and
 *                                             combobox, D186) is not placed this way: side.js places it by script, from the box's rectangle (D194), in every engine.
 *   min-width: anchor-size(width);            allowed (to match the anchor's width); anchor-size() in an inset or a
 *                                             margin is not (Chrome 132).
 *   width: min(round(up, var(--popup-content, 0px), <step>), <cap>);   a popup that lists items, after stepWidth: whole steps
 *                                             of --popup-step up to --popup-cap (tokens/layout), with min-width its opener's and
 *                                             max-width the viewport's cap. The round() is the step the user asked for (D59),
 *                                             not a fix for a fraction: every step is a whole length at a whole F.
 * Not to be used, as later than the floor: anchor-scope, showPopover({ source }), popover="hint", position-visibility,
 * flip-x and flip-y, position-anchor: none or normal. Not used: position-try-order. Names are unique, so no anchor-scope is needed.
 * An anchor under a transform or zoom is placed as if untransformed in Firefox and below Chrome 144 and Safari 27: a popup
 * inside an ancestor that carries a transform lands by the transform's offset there (block-dialog is centred by margins for that reason; its sheet keeps a translate).
 * The popup must be a popover (in the top layer), so any element of the document may be its anchor; it need not be a
 * child of it. Under an open modal dialog the popup must be inside the dialog, or it is inert.
 * A popover="auto" closes on a press on its own anchor (no invoker at the floor); a component handles that.
 */
import { lengths } from './fit.js';
import { topModal } from './modal.js';
import { pressedIn } from './change.js';


let count = 0;

/** @type {WeakMap<Element, { name: string, users: number, inline: string, priority: string }>} */
const anchors = new WeakMap();
/** @type {WeakMap<HTMLElement, object>} the binding that last anchored each popup */
const owners = new WeakMap();

/** @param {Element} el @returns {CSSStyleDeclaration} */
const styleOf = (el) => /** @type {HTMLElement} */ (el).style;

/** @param {CSSStyleDeclaration} style @param {string} prop @param {string} value @param {string} priority */
const restore = (style, prop, value, priority) => { if (value) style.setProperty(prop, value, priority); else style.removeProperty(prop); };

/**
 * @param {HTMLElement} popup @param {Element} anchor
 * @returns {() => void}
 */
export function anchorPopup(popup, anchor) {
  let entry = anchors.get(anchor);
  if (!entry) {
    const style = styleOf(anchor);
    const inline = style.getPropertyValue('anchor-name'), priority = style.getPropertyPriority('anchor-name');
    const had = getComputedStyle(anchor).getPropertyValue('anchor-name').trim();
    entry = { name: `--ui-anchor-${++count}`, users: 0, inline, priority };
    style.setProperty('anchor-name', had && had !== 'none' ? `${had}, ${entry.name}` : entry.name, priority);
    anchors.set(anchor, entry);
  }
  entry.users++;
  const own = entry;
  const pstyle = popup.style;
  const before = { value: pstyle.getPropertyValue('position-anchor'), priority: pstyle.getPropertyPriority('position-anchor') };
  const prior = owners.get(popup);
  const binding = { before: prior ? /** @type {any} */ (prior).before : before };
  owners.set(popup, binding);
  pstyle.setProperty('position-anchor', own.name, before.priority);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (owners.get(popup) === binding) {
      owners.delete(popup);
      restore(pstyle, 'position-anchor', binding.before.value, binding.before.priority);
    }
    if (--own.users === 0) {
      anchors.delete(anchor);
      restore(styleOf(anchor), 'anchor-name', own.inline, own.priority);
    }
  };
}

/** @param {HTMLElement} popup @param {boolean} open */
async function toggleTo(popup, open) {
  if (popup.matches(':popover-open') === open) return;
  /** @type {() => void} */
  let stop = () => {};
  const toggled = new Promise((resolve) => {
    popup.addEventListener('toggle', resolve, { once: true });
    stop = () => { popup.removeEventListener('toggle', resolve); resolve(undefined); };
  });
  try { open ? popup.showPopover() : popup.hidePopover(); } catch (error) { stop(); throw error; }
  await null; // a cancelled beforetoggle, a hide after a show, a removed popover attribute: no toggle will come (Firefox fires none)
  if (popup.matches(':popover-open') !== open || !popup.hasAttribute('popover')) stop();
  await toggled;
}

/** @param {HTMLElement} popup @returns {Promise<void>} */
export const showPopup = (popup) => toggleTo(popup, true);

/** @param {HTMLElement} popup @returns {Promise<void>} */
export const hidePopup = (popup) => toggleTo(popup, false);

/** @param {HTMLElement} popup @returns {number} */
export function stepWidth(popup) {
  const style = popup.style;
  const keep = ['width', 'min-width'].map((p) => [p, style.getPropertyValue(p), style.getPropertyPriority(p)]);
  style.setProperty('width', 'max-content', 'important');
  style.setProperty('min-width', '0px', 'important');
  const width = lengths(popup)?.width ?? 0; // computed, so in the popup's own CSS pixels: a zoom or scale on an ancestor changes none of it
  for (const [p, value, priority] of keep) restore(style, p, value, priority);
  const text = `${width}px`;
  if (style.getPropertyValue('--popup-content') !== text) style.setProperty('--popup-content', text);
  return width;
}

/** @typedef {{ popup: HTMLElement, anchor: Element, live: boolean, run: () => void }} Reader One follower of followRoom; live until it is stopped. */
/** The readers whose next frame is asked for, per window: one frame runs them all. @type {WeakMap<Window, Set<Reader>>} */
const waiting = new WeakMap();

/** Runs a reader in the next frame, once however often it is asked for. @param {Window} win @param {Reader} reader */
const inFrame = (win, reader) => {
  const asked = waiting.get(win);
  if (asked) { asked.add(reader); return; }
  const readers = new Set([reader]);
  waiting.set(win, readers);
  win.requestAnimationFrame(() => {
    waiting.delete(win); // a cause heard from here on is the next frame's
    while (readers.size) {
      const left = [...readers];
      // The next: one whose anchor is inside no other popup still to be read (the first, if two popups hold each other's anchors).
      const next = left.find((r) => !left.some((o) => o.popup !== r.popup && o.popup.contains(r.anchor))) ?? left[0];
      readers.delete(next);
      if (next.live) { try { next.run(); } catch (error) { reportError(error); } } // one that throws keeps none from its own
    }
  });
};

/**
 * Reads a popup's room again while it is open (D239). @param {HTMLElement} popup @param {Element} anchor @param {() => void} read
 * @returns {() => void}
 */
export function followRoom(popup, anchor, read) {
  const doc = popup.ownerDocument, win = /** @type {Window & typeof globalThis} */ (doc.defaultView);
  /** @type {Reader} */
  const reader = { popup, anchor, live: true, run: () => {
    if (!popup.matches(':popover-open') || !anchor.isConnected) return;
    // Unmarked for the measure, the popup and a scroller inside it may be taller, and their offsets clamped: each is put back.
    const held = [popup, ...popup.querySelectorAll('*')].filter((el) => el.scrollTop !== 0).map((el) => /** @type {const} */ ([el, el.scrollTop]));
    read();
    for (const [el, top] of held) if (el.scrollTop !== top) el.scrollTop = top;
  } };
  const later = () => inFrame(win, reader);
  const size = new ResizeObserver(later), off = new AbortController();
  // Its children too: capped under rtl it fills its side (both insets), so content that shrinks inside changes no size of its own.
  const watch = () => { size.disconnect(); for (const el of [popup, anchor, ...popup.children]) size.observe(el); };
  const content = new MutationObserver((records) => { if (records.some((r) => r.target === popup && r.type === 'childList')) watch(); later(); });
  watch(); content.observe(popup, { childList: true, characterData: true, subtree: true });
  win.addEventListener('resize', later, { signal: off.signal });
  doc.addEventListener('scroll', (event) => { if (!(event.target instanceof Node && popup.contains(event.target))) later(); }, { capture: true, passive: true, signal: off.signal });
  return () => { size.disconnect(); content.disconnect(); off.abort(); reader.live = false; };
}

/** @type {WeakMap<object, () => void>} what stops following each host's popup */
const following = new WeakMap();

/** The states pinRoom writes on a host (L-516). */
export const ROOM = /** @type {const} */ (['capped', 'capped-above', 'capped-flush']);

/**
 * At the open, after showPopup (and stepWidth): a popup its fallbacks slid over its anchor, or left running past the viewport's top or bottom (taller
 * than the viewport, where no try fits), because it fits neither below nor above, is marked
 * :state(capped) on its host, with :state(capped-above) where the room above the anchor is the larger and, under rtl, :state(capped-flush) where its
 * fallbacks put it flush with the viewport's left edge. The host's CSS turns those into the place: on that side, one gap off the anchor, capped to the
 * viewport's edge, scrolling inside, with no fallback. Read again while it is open (followRoom, D239). pinRoom(host, null) stops that and clears them.
 * @param {{ state: (name: string, on: boolean) => void }} host @param {HTMLElement | null} popup @param {Element | null} [anchor]
 */
export function pinRoom(host, popup, anchor) {
  following.get(host)?.();
  following.delete(host);
  if (!popup || !anchor || !popup.matches(':popover-open')) { for (const s of ROOM) host.state(s, false); return; }
  readRoom(host, popup, anchor);
  following.set(host, followRoom(popup, anchor, () => readRoom(host, popup, anchor)));
}

/** One read: clears the marks, so the popup stands where its fallbacks put it, and marks it from there. @param {{ state: (name: string, on: boolean) => void }} host @param {HTMLElement} popup @param {Element} anchor */
function readRoom(host, popup, anchor) {
  for (const s of ROOM) host.state(s, false);
  const a = anchor.getBoundingClientRect(), m = popup.getBoundingClientRect(), h = popup.ownerDocument.documentElement.clientHeight;
  if (a.bottom <= 0 || a.top >= h) return; // scrolled out of view, it has no side to take: the popup goes with it, as the CSS has it
  if ((m.top >= a.bottom - 0.5 || m.bottom <= a.top + 0.5) && m.top >= -0.5 && m.bottom <= h + 0.5) return;
  host.state('capped', true);
  host.state('capped-above', a.top > h - a.bottom);
  // From its width, not only from where the fallbacks left it: taller than the viewport no try fits, and its base place runs past the left edge (L-519).
  // With align="end" the edge it keeps is the left one, and it is flush with the right.
  const end = popup.getAttribute('align') === 'end', w = popup.ownerDocument.documentElement.clientWidth;
  host.state('capped-flush', popup.matches(':dir(rtl)') && (end ? Math.abs(m.left - a.left) > 0.5 || m.width > w - a.left + 0.5 : Math.abs(m.right - a.right) > 0.5 || m.width > a.right + 0.5));
}

/**
 * @param {HTMLElement} popup @param {(open: boolean, event: ToggleEvent) => void} fn
 * @returns {() => void}
 */
export function onToggle(popup, fn) {
  const handler = (/** @type {Event} */ event) => fn(/** @type {ToggleEvent} */ (event).newState === 'open', /** @type {ToggleEvent} */ (event));
  popup.addEventListener('toggle', handler);
  return () => popup.removeEventListener('toggle', handler);
}

/**
 * A host whose popup is a part of it (select, combobox, date-picker) fires the part's `toggle` as its own: a non-bubbling ToggleEvent with
 * the same oldState and newState, so a page hears `toggle` on the element as it does on a popover. @param {HTMLElement} host
 * @param {() => HTMLElement | null} popupOf @returns {() => void}
 */
export function relayToggle(host, popupOf) {
  /** @param {Event} event */
  const on = (event) => {
    const popup = popupOf();
    if (!popup || popup === host || event.target !== popup) return;
    const { oldState, newState } = /** @type {ToggleEvent} */ (event);
    host.dispatchEvent(new ToggleEvent('toggle', { oldState, newState }));
  };
  host.addEventListener('toggle', on, { capture: true });
  return () => host.removeEventListener('toggle', on, { capture: true });
}

/** @param {Element} el @returns {HTMLElement | null} */
export function triggerOf(el) {
  const id = /** @type {any} */ (el).for, root = /** @type {Document | ShadowRoot} */ (el.getRootNode());
  return id && typeof root.getElementById === 'function' ? /** @type {HTMLElement | null} */ (root.getElementById(id)) : null;
}

/**
 * @param {HTMLElement} popup @param {Element} trigger @param {number} x @param {number} y
 * @returns {boolean}
 */
export const inZone = (popup, trigger, x, y) => {
  const a = trigger.getBoundingClientRect();
  if (x >= a.left && x <= a.right && y >= a.top && y <= a.bottom) return true;
  if (!popup.matches(':popover-open')) return false;
  const b = popup.getBoundingClientRect(), s = getComputedStyle(popup);
  const g = Math.max(0, ...[s.marginTop, s.marginRight, s.marginBottom, s.marginLeft].map((m) => parseFloat(m) || 0));
  return x >= b.left - g && x <= b.right + g && y >= b.top - g && y <= b.bottom + g;
};

/**
 * @typedef {object} HoverOptions
 * @property {() => number} delay Milliseconds of rest before it opens.
 * @property {() => boolean} isOpen
 * @property {() => void} show
 * @property {(left: boolean) => void} hide `left`: the pointer or the focus left it, not a press or a trigger gone from the document.
 * @property {boolean} [popupHoldsFocus] Focus inside the popup keeps it open, as focus inside the trigger does.
 * @property {() => boolean} [skipFocus] A focus on the trigger that opens nothing.
 * @property {boolean} [blurCloses] Focus leaving the trigger closes it while the pointer is over neither.
 * @property {boolean} [pressCloses] A press in the document closes it once the trigger has left the document.
 * @property {boolean} [pressShuts] A press of the trigger closes it and keeps it shut until the pointer, or the focus, has left and come back.
 */

/**
 * @param {HTMLElement} popup @param {HTMLElement} trigger @param {HoverOptions} options
 * @returns {{ follow: () => () => void, reset: () => void, stop: () => void }}
 */
export function hoverIntent(popup, trigger, { delay, isOpen, show, hide, popupHoldsFocus = false, skipFocus, blurCloses = false, pressCloses = false, pressShuts = false }) {
  const doc = popup.ownerDocument;
  // Wired again while it is open under a resting pointer, no pointerenter comes. Only while open: before its style sheet loads a popup lies in the page's flow, and
  // the browser may hold a mouse as over it that is nowhere near where it opens (its leave comes at the open).
  let over = popup.matches(':popover-open') && (trigger.matches(':hover') || popup.matches(':hover'));
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const cancel = () => { if (timer !== undefined) { clearTimeout(timer); timer = undefined; } };
  /** Shut by a press (pressShuts): for the pointer, while this listens for it outside the trigger; for the focus the press had or gave. @type {AbortController | null} */
  let pressed = null;
  let focusShut = false;
  /** Whether the trigger's last press was a finger's: pressShuts leaves a touch alone, since a tap is the only hover a touch screen has. */
  let touched = false;
  /** Shut by a mouse's or a pen's press: focus that comes back to the trigger opens nothing (a dialog the press opened gives it back), until a key moves the focus there or the pointer enters again. While it lasts
   *  this listens for the keys. @type {AbortController | null} */
  let byPointer = null;
  /** Whether a key that moves the focus is down: any but Escape, Enter and Space, which close and press things. */
  let moving = false;
  const forget = () => { byPointer?.abort(); byPointer = null; moving = false; };
  const holds = () => { const a = doc.activeElement; return !focusShut && !!a && (trigger.contains(a) || (popupHoldsFocus && popup.contains(a))); };
  const later = () => {
    cancel();
    if (isOpen() && popup.matches(':popover-open')) return;
    timer = setTimeout(() => {
      timer = undefined;
      if (!popup.isConnected || !over || !trigger.isConnected) return;
      const modal = topModal(doc);
      if (modal && !modal.contains(popup)) return;
      show();
    }, Math.max(0, Number(delay()) || 0));
  };
  /** @param {PointerEvent} e */
  const leave = (e) => {
    if (!over) return; // no pointer is over: none entered it as a popup (a leave from where it lay before its style sheet), or follow() saw it go
    if (inZone(popup, trigger, e.clientX, e.clientY)) return;
    over = false;
    cancel();
    if (!holds()) hide(true);
  };
  const off = new AbortController(), on = { signal: off.signal };
  /** The one follow() started. Each listener has one controller, never AbortSignal.any([...]): WebKit (27.2) forgets such a signal once garbage is collected, and its listener outlives the abort. @type {AbortController | null} */
  let following = null;
  if (pressShuts) {
    /** The pointer is outside the trigger's box: it has left, so its next entry opens again. @param {PointerEvent} e */
    const seen = (e) => {
      const b = trigger.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) { pressed?.abort(); pressed = null; } else return;
      if (!inZone(popup, trigger, e.clientX, e.clientY)) over = false; // a cover over the trigger took its leave while the pointer was still in the box
    };
    /** @param {Event} e A key's click with the pointer elsewhere leaves nothing for the pointer to leave. */
    const shut = (e) => {
      if (e.type === 'pointerdown') touched = /** @type {PointerEvent} */ (e).pointerType === 'touch';
      // A key's click, and a script's, has detail 0: no finger made it, whatever pressed last.
      if (touched && (e.type === 'pointerdown' || /** @type {MouseEvent} */ (e).detail > 0)) return;
      cancel();
      focusShut = trigger.contains(doc.activeElement);
      if (e.type === 'pointerdown' && !byPointer) {
        byPointer = new AbortController();
        const keys = { capture: true, signal: byPointer.signal };
        doc.addEventListener('keydown', (k) => { moving = !['Escape', 'Enter', ' '].includes(k.key); }, keys);
        doc.addEventListener('keyup', () => { moving = false; }, keys);
      } else if (e.type === 'click' && /** @type {MouseEvent} */ (e).detail === 0) forget(); // a key's press since: the focus is where the person works
      if (!pressed && (e.type === 'pointerdown' || trigger.matches(':hover'))) {
        pressed = new AbortController();
        const away = { capture: true, signal: pressed.signal };
        doc.addEventListener('pointermove', seen, away);
        trigger.addEventListener('pointerleave', seen, away);
      }
      hide(false);
    };
    // In capture, so a handler inside the trigger that stops the event does not keep it open, and a page that opens it in its own click handler does so after this.
    trigger.addEventListener('pointerdown', shut, { capture: true, signal: off.signal });
    trigger.addEventListener('click', shut, { capture: true, signal: off.signal });
    // A window that loses its focus leaves the trigger as its document's active element: that is no leave.
    trigger.addEventListener('focusout', (e) => {
      const to = e.relatedTarget;
      if (!(to instanceof Node && trigger.contains(to)) && !trigger.contains(doc.activeElement)) focusShut = false;
    }, on);
  }
  trigger.addEventListener('pointerenter', (e) => { over = true; if (!pressed || e.pointerType === 'touch') { forget(); later(); } }, on);
  trigger.addEventListener('pointerleave', leave, on);
  popup.addEventListener('pointerenter', () => { over = true; }, on);
  popup.addEventListener('pointerleave', leave, on);
  trigger.addEventListener('focusin', () => {
    if (pressShuts && !touched && pressedIn(trigger)) focusShut = true;
    if (byPointer) { if (moving) forget(); else focusShut = true; }
    if (focusShut || skipFocus?.() || pressedIn(trigger)) return;
    cancel();
    show();
  }, on);
  if (blurCloses) {
    trigger.addEventListener('focusout', (e) => {
      const to = /** @type {FocusEvent} */ (e).relatedTarget;
      if (to instanceof Node && trigger.contains(to)) return;
      if (!over) hide(true);
    }, on);
  }
  return {
    follow() {
      const away = following = new AbortController(), capture = { capture: true, signal: away.signal };
      doc.addEventListener('pointermove', (e) => {
        if (!trigger.isConnected) { hide(false); return; }
        if (inZone(popup, trigger, e.clientX, e.clientY)) { over = true; return; }
        if (!over) return;
        over = false;
        if (!holds()) hide(true);
      }, capture);
      if (pressCloses) doc.addEventListener('pointerdown', () => { if (!trigger.isConnected) hide(false); }, capture);
      return () => away.abort();
    },
    reset() { cancel(); over = false; },
    stop() { off.abort(); following?.abort(); pressed?.abort(); forget(); cancel(); },
  };
}
