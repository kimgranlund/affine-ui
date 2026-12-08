// @ts-check
/**
 * popup.js: the base of every popup the kit floats (popover, tooltip, menu, a row preview, a floating panel). The Popover
 * API puts it in the top layer, CSS anchor positioning places it, and no script places or follows it (stepWidth measures it once, at the open; ui-menu under rtl reads its place once then, below): no listener on
 * scroll or resize, no frame, no observer. It imports nothing.
 *
 *   const release = anchorPopup(panel, button);      // panel: an element with a popover attribute
 *   await showPopup(panel);                           // resolves at the panel's `toggle`
 *   const off = onToggle(panel, (open, event) => { … });
 *
 * anchorPopup(popup, anchor) → release
 *   - Names the anchor `--ui-anchor-<n>` (one name per anchor, from a module counter) and sets it as the popup's inline
 *     `position-anchor`. The anchor keeps any `anchor-name` the author gave it: the inline value becomes the computed
 *     names it had before, then the kit's. Several popups on one anchor share its name.
 *   - A popup has one anchor: anchoring it again moves it, and the earlier release then leaves its `position-anchor` alone.
 *   - release() puts back what was there: the popup's inline `position-anchor` (or none), and, when no popup uses the
 *     anchor any more, its inline `anchor-name` (or none). It never writes `none`. Calling it twice does nothing.
 *   - It does not open the popup or read layout, so it may run before or after showPopup.
  - The anchor must be connected when it is anchored: a disconnected one has no computed names to keep.
 * showPopup(popup) → Promise<void>, hidePopup(popup) → Promise<void>
 *   - Call showPopover() or hidePopover() and resolve at the next `toggle` of the popup. They resolve at once when there
 *     is nothing to wait for: it was already in that state, or a `beforetoggle` listener cancelled the show. A show and
 *     a hide in one task fire one coalesced `toggle`, which settles both. Read `:popover-open` for the state after.
 *   - If the popup has left the state by the next microtask (a hide right after a show, or its `popover` attribute
 *     removed in the same task), they resolve then to undefined with no toggle awaited: Firefox fires none.
 *   - showPopup rejects with the browser's error: a NotSupportedError when the element has no popover attribute, an
 *     InvalidStateError when it is not in a document. hidePopup resolves at once on both, since neither is open.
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
 *   inset: 0; margin: 0; margin-top: <gap>;   no `auto` inset or margin: the UA sheet's margin auto is resolved to 0 by
 *                                             position-area not from Chrome 130 to 142, nor in Firefox 147 or Safari 26.
 *                                             The gap is a token.
 *   width: max-content; max-width: <cap>; max-height: <cap>;   lengths from tokens. It flips only when its margin box
 *                                             overflows the area: a cap of calc(100% - <gap>) never does, so never flips.
 *                                             It is not `place`'s "more room above": it flips when the box does not fit
 *                                             below and does fit above; when it fits neither it is not flipped: it slides
 *                                             back into the viewport and covers its anchor, and taller than the viewport
 *                                             the engines differ.
 *   min-width: anchor-size(width);            allowed (to match the anchor's width); anchor-size() in an inset or a
 *                                             margin is not (Chrome 132).
 *   width: min(round(up, var(--popup-content, 0px), <step>), <cap>);   a popup that lists items, after stepWidth: whole steps
 *                                             of --popup-step up to --popup-cap (tokens/shell), with min-width its opener's and
 *                                             max-width the viewport's cap. The round() is the step the user asked for (D59),
 *                                             not a fix for a fraction: every step is a whole length at a whole F.
 * Not to be used, as later than the floor: anchor-scope, showPopover({ source }), popover="hint", position-visibility,
 * position-try-order, flip-x and flip-y, position-anchor: none or normal. Names are unique, so no anchor-scope is needed.
 * An anchor under a transform or zoom is placed as if untransformed in Firefox and below Chrome 144 and Safari 27.
 * The popup must be a popover (in the top layer), so any element of the document may be its anchor; it need not be a
 * child of it. Under an open modal dialog the popup must be inside the dialog, or it is inert.
 * A popover="auto" closes on a press on its own anchor (no invoker at the floor); a component handles that.
 */
import { lengths } from './fit.js';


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

/**
 * @param {HTMLElement} popup @param {(open: boolean, event: ToggleEvent) => void} fn
 * @returns {() => void}
 */
export function onToggle(popup, fn) {
  const handler = (/** @type {Event} */ event) => fn(/** @type {ToggleEvent} */ (event).newState === 'open', /** @type {ToggleEvent} */ (event));
  popup.addEventListener('toggle', handler);
  return () => popup.removeEventListener('toggle', handler);
}
