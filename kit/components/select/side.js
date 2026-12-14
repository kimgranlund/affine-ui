/**
 * side.js: which side of its box a select's or combobox's list opens on, in WebKit only (D186, D190).
 *
 * Chromium and Firefox place the list by CSS tries (select.css). WebKit re-lays a list from its base rule on every restyle, so a try shorter than the base clamps the
 * list's scroll to 0 at the next hover; there the script measures the room above and below once, as the list opens, and sets what the CSS then reads: `data-side="above"`
 * where the list fits only above, or fits neither side and has more room above, and an inline max-height (the room less the gap) where it fits neither.
 * The list is the same size in every layout, so nothing is clamped. Nothing is observed: the next opening measures again, and the close clears both.
 *
 *   sidePopup(list, box) -> () => void   measure now (the list is open, at its natural size); the function clears what it set. A no-op where the engine places by tries.
 */

/** The engine places by CSS tries (Chromium, Firefox) unless it has this property of WebCore's own: a capability, not a user-agent string. */
const BY_SCRIPT = typeof CSS !== 'undefined' && CSS.supports('-webkit-nbsp-mode', 'space');

/** @param {HTMLElement} list @param {Element} box @returns {() => void} */
export function sidePopup(list, box) {
  const clear = () => { list.removeAttribute('data-side'); list.style.removeProperty('max-height'); };
  if (!BY_SCRIPT) return clear;
  clear();
  const own = list.getBoundingClientRect().height, gap = parseFloat(getComputedStyle(list).marginTop) || 0;
  const rect = box.getBoundingClientRect(), view = document.documentElement.clientHeight;
  const below = view - rect.bottom - gap, above = rect.top - gap;
  if (own <= below) return clear;
  const side = own <= above || above > below ? 'above' : 'below', room = side === 'above' ? above : below;
  if (side === 'above') list.setAttribute('data-side', 'above');
  if (own > room) list.style.setProperty('max-height', `${room}px`);
  return clear;
}
