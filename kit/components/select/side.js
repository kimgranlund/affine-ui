// @ts-check
/**
 * side.js: where a select's or combobox's list sits, placed by one script in every engine (D186, D194). It imports fit.js.
 *
 *   sidePopup(list, box) -> () => void   places the open list now, keeps it placed while it is open, and returns what stops it and gives the list back its inline style.
 *
 * The list is a popover (the top layer, `position: fixed`), so its box is placed from the box's measured rectangle, in px, and no CSS tries or anchor() insets are involved: nothing differs by engine, direction or an ancestor's transform
 * (a top-layer element escapes it). The rule is D186's. Below when the whole list (to its row cap) fits below the box, one margin off it; else above when it fits there; else the side with more room, capped to that room and scrolling inside, so
 * it never covers the box. Across, the list's start edge is the box's start edge (its end edge under right to left, read from the list's computed `direction`), held inside the viewport.
 * Lengths are measured in the viewport's px and written in the list's own CSS px: the ratio of its rectangle to its computed width (`lengths()`) is the zoom in force on it (a `zoom` on the page or an ancestor), so it is divided out.
 * The viewport is the visual viewport's size (it excludes a scrollbar and does not take a CSS zoom).
 *
 * Re-measured, in the frame after, when the list or the box changes size (ResizeObserver), when an option is added, removed, hidden or changed (MutationObserver), on a window or visual viewport resize and on any scroll
 * that is not the list's own. The list keeps its own scroll through a re-placement. Nothing is left after the returned function runs: the observers and listeners are gone, and the inline `position`, `inset`, `margin`, `min-height` and `max-height`
 * are what they were (a list the script finds already placed is placed again, not stacked).
 */
import { lengths } from '../../core/fit.js';

const PROPS = ['position', 'inset', 'margin', 'min-height', 'max-height'];

/** @param {HTMLElement} list @param {Element} box @returns {() => void} */
export function sidePopup(list, box) {
  const doc = list.ownerDocument, win = /** @type {Window} */ (doc.defaultView), style = list.style;
  const before = PROPS.map((p) => /** @type {const} */ ([p, style.getPropertyValue(p), style.getPropertyPriority(p)]));
  const restore = () => { for (const p of ['top', 'right', 'bottom', 'left']) style.removeProperty(p); for (const [p, value, priority] of before) { if (value) style.setProperty(p, value, priority); else style.removeProperty(p); } };
  let frame = 0, stopped = false;

  const place = () => {
    frame = 0;
    if (stopped || !list.matches(':popover-open') || !box.isConnected) return;
    const keep = list.scrollTop;
    restore();
    const gapLocal = parseFloat(win.getComputedStyle(list).marginTop) || 0, rtl = win.getComputedStyle(list).direction === 'rtl';
    style.setProperty('position', 'fixed'); style.setProperty('inset', 'auto'); style.setProperty('margin', '0');
    const own = list.getBoundingClientRect(), rect = box.getBoundingClientRect(), local = lengths(list)?.width ?? 0, zoom = local > 0 && own.width > 0 ? own.width / local : 1;
    const view = win.visualViewport, vw = view?.width ?? doc.documentElement.clientWidth, vh = view?.height ?? doc.documentElement.clientHeight;
    const gap = gapLocal * zoom, below = vh - rect.bottom - gap, above = rect.top - gap;
    const side = own.height <= below ? 'below' : own.height <= above ? 'above' : below >= above ? 'below' : 'above', room = Math.max(0, side === 'below' ? below : above);
    const left = Math.max(0, Math.min(rtl ? rect.right - own.width : rect.left, vw - own.width));
    style.setProperty('left', `${left / zoom}px`);
    if (side === 'below') style.setProperty('top', `${(rect.bottom + gap) / zoom}px`); else style.setProperty('bottom', `${(vh - rect.top + gap) / zoom}px`);
    if (own.height > room) { style.setProperty('max-height', `${room / zoom}px`); style.setProperty('min-height', '0px'); } // a room under one row still holds the list inside the viewport
    list.scrollTop = keep;
  };
  const later = () => { if (!frame && !stopped) frame = win.requestAnimationFrame(place); };

  place();
  const resize = new ResizeObserver(later); resize.observe(list); resize.observe(box);
  // The options: what is added, removed, hidden, reclassed or reworded. The list's own attributes are the script's writes.
  const mutations = new MutationObserver((records) => { if (records.some((r) => r.target !== list)) later(); });
  mutations.observe(list, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'disabled'] });
  const abort = new AbortController(), on = { signal: abort.signal };
  win.addEventListener('resize', later, on);
  win.visualViewport?.addEventListener('resize', later, on);
  doc.addEventListener('scroll', (event) => { if (!(event.target instanceof Node && list.contains(event.target))) later(); }, { capture: true, passive: true, signal: abort.signal });
  return () => {
    stopped = true;
    resize.disconnect(); mutations.disconnect(); abort.abort();
    if (frame) win.cancelAnimationFrame(frame);
    restore();
  };
}
