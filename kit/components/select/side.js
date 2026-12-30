// @ts-check
/**
 * side.js: where a select's, a combobox's or a composer's (blocks/composer/matches.js, D257) list sits, placed by one script in every engine (D186, D194), and what closes it when its box moves by layout alone (D197). It imports fit.js.
 *
 *   sidePopup(list, box, onMove, options?) -> () => void   places the open list now, keeps it placed while it is open, calls `onMove` once when the box has moved by layout alone, and returns what stops it and gives the list back its inline style.
 *     the result's place()   places the list now, for a caller that has just changed what it holds: left to the observer, a list above its box stands off it for a frame or two.
 *     options.above          the sides change places: above when the whole list fits there, else below when it fits there, else the roomier side (a chat's composer, whose list goes over it).
 *     options.wide           the list is as wide as the box is drawn: written only where the stylesheet's own width (anchor-size()) is another, which in Firefox leaves an ancestor's transform out.
 *     options.within()       an element whose box bounds the room above and below, besides the viewport (the area a page clips the box in), or null for the viewport alone. Asked at every placement.
 *
 * The list is a popover (the top layer, `position: fixed`), so its box is placed from the box's measured rectangle, in px, and no CSS tries or anchor() insets are involved: nothing differs by engine, direction or an ancestor's transform
 * (a top-layer element escapes it). The rule is D186's. Below when the whole list (to its row cap) fits below the box, one margin off it; else above when it fits there; else the side with more room, capped to that room and scrolling inside, so
 * it never covers the box. The gap is the list's offset token (--select-list-offset, --combobox-list-offset), which the script reads to choose the side and never writes: the list's stylesheet adds it to the top and takes it from the cap
 * (the channels --popup-y, --popup-shift, --popup-room), so a change of the token moves an open list in the next frame with no observer (a change that makes the list cross its room is chosen again at the next cause). Across, the list's start edge is the box's start edge (its end edge under right to left, read from the list's computed `direction`), held inside the visible part of the viewport.
 * Lengths are measured in the layout viewport's px (what a rectangle and a fixed inset are in) and written in the list's own CSS px: the ratio of its rectangle to its computed width (`lengths()`) is the zoom in force on it (a `zoom` on the page
 * or an ancestor), so it is divided out. The room is the visual viewport's band: its size, at its offset in the layout viewport (a pinch zoom shrinks and pans it); the root margin of the move watch is the layout viewport's own size.
 *
 * Re-measured, in the frame after, when the list or the box changes size (ResizeObserver: a box that shrinks moves nothing else) and on a window or visual viewport resize or scroll, and on any scroll that is not the list's own. The options need no
 * observer of their own: a list whose rows come or go changes size, and one that does not (it is capped) has nothing to re-place. The list keeps its own scroll through a re-placement.
 * A box that moves with none of those (content inserted above it, its margin, an ancestor's transform or zoom set, a sideways move) takes its list with it nowhere: an IntersectionObserver whose root margin hugs the box's rectangle (threshold from 0 to 1,
 * rebuilt after each placement, as Floating UI's observeMove) wakes the script, which compares the box's rectangle with the one placed against: the same size and another origin, or another zoom, is a move and calls `onMove` (the owner closes the list);
 * another size alone is a resize, re-placed. The same comparison runs before every placement, so a placement another cause asked for never absorbs a move. Nothing is left after the returned function runs: the observers and listeners are gone,
 * the channels are gone, and the inline `position`, `inset`, `margin`, `min-height` and `max-height` (and `width`, with `wide`) are what they were (a list the script finds already placed is placed again, not stacked).
 */
import { lengths } from '../../core/fit.js';

const PROPS = ['position', 'inset', 'margin', 'min-height', 'max-height'];
/** What the list's stylesheet turns into its top and its cap, with its offset token added there (so a change of the token moves an open list in the next frame): the top before the offset, how many offsets it moves by, and the raw room on its side. */
const CHANNELS = ['--popup-y', '--popup-shift', '--popup-room'];

/** @param {HTMLElement} list @param {Element} box @param {() => void} onMove Called once when the box has moved by layout alone. @param {{ above?: boolean, wide?: boolean, within?: () => Element | null }} [options] @returns {(() => void) & { place: () => void }} */
export function sidePopup(list, box, onMove, { above: first = false, wide = false, within } = {}) {
  const doc = list.ownerDocument, win = /** @type {Window} */ (doc.defaultView), style = list.style;
  const before = (wide ? [...PROPS, 'width'] : PROPS).map((p) => /** @type {const} */ ([p, style.getPropertyValue(p), style.getPropertyPriority(p)]));
  const restore = () => { for (const p of ['top', 'right', 'bottom', 'left', ...CHANNELS]) style.removeProperty(p); for (const [p, value, priority] of before) { if (value) style.setProperty(p, value, priority); else style.removeProperty(p); } };
  let frame = 0, stopped = false, scrolled = false, placements = 0, placed = /** @type {{ left: number, top: number, width: number, height: number, zoom: number } | null} */ (null), watch = /** @type {IntersectionObserver | null} */ (null);

  /** The box's rectangle and the zoom in force on it (its rectangle's width over its own width in CSS px). */
  const boxNow = () => { const r = box.getBoundingClientRect(), own = lengths(box)?.width ?? 0; return { left: r.left, top: r.top, width: r.width, height: r.height, zoom: own > 0 && r.width > 0 ? r.width / own : 1 }; };
  /** What the box did since the last placement: `moved` (a layout move: the same size at another origin, or another zoom), `resized` (another size alone) or `same`. A scroll or a window resize since then is the page's own move, never a layout one. */
  const judge = () => {
    if (!placed || scrolled) return 'same';
    const now = boxNow(), differs = (a, b) => Math.abs(a - b) > 0.5;
    if (Math.abs(now.zoom - placed.zoom) > 0.001) return 'moved';
    if (differs(now.width, placed.width) || differs(now.height, placed.height)) return 'resized';
    return differs(now.left, placed.left) || differs(now.top, placed.top) ? 'moved' : 'same';
  };

  /** Watches the box's rectangle from the root margin that hugs it (a floor on each inset, so the root is the rectangle or a hair more): any move out of it crosses a threshold. @param {{ left: number, top: number, width: number, height: number }} r */
  const hug = (r) => {
    watch?.disconnect();
    const lw = doc.documentElement.clientWidth, lh = doc.documentElement.clientHeight;
    const margin = `${-Math.floor(r.top)}px ${-Math.floor(lw - r.left - r.width)}px ${-Math.floor(lh - r.top - r.height)}px ${-Math.floor(r.left)}px`;
    const options = { rootMargin: margin, threshold: Array.from({ length: 21 }, (_, i) => i / 20) };
    /** @type {IntersectionObserver} */ let self;
    const react = () => {
      if (stopped || frame || watch !== self) return;
      const did = judge();
      if (did === 'resized') later(); else if (did === 'moved') verify();
    };
    // The document is the root where the engine takes it, so the margin is the frame's own viewport's, not the top page's.
    try { self = new IntersectionObserver(react, { root: doc, ...options }); } catch { self = new IntersectionObserver(react, options); }
    watch = self; self.observe(box);
  };

  /** A scroll event can come a frame after the layout it follows, so a move is judged again two frames on: by then its scroll has been heard, and has re-placed the list (a placement since drops the check: what moved after it has its own), or it was a layout move, and the list closes. */
  const verify = () => {
    const was = placements;
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => { if (!stopped && !frame && was === placements && judge() === 'moved') onMove(); }));
  };

  const place = () => {
    frame = 0;
    if (stopped || !list.matches(':popover-open') || !box.isConnected) return;
    // A placement some other cause asked for (the options, a size) still places, but it does not absorb a move: the rectangle placed against stays the old one until the move is judged.
    const moved = judge() === 'moved';
    if (moved) verify(); else scrolled = false;
    const keep = list.scrollTop;
    restore();
    const gapLocal = parseFloat(win.getComputedStyle(list).marginTop) || 0, rtl = win.getComputedStyle(list).direction === 'rtl';
    style.setProperty('position', 'fixed'); style.setProperty('right', 'auto'); style.setProperty('bottom', 'auto'); style.setProperty('margin', '0');
    let own = list.getBoundingClientRect();
    const now = boxNow(), rect = { left: now.left, top: now.top, right: now.left + now.width, bottom: now.top + now.height }, local = lengths(list)?.width ?? 0, zoom = local > 0 && own.width > 0 ? own.width / local : 1;
    if (wide && now.width > 0 && Math.abs(own.width - now.width) > 0.5) { style.setProperty('width', `${now.width / zoom}px`); own = list.getBoundingClientRect(); }
    if (!moved) { placed = now; placements++; }
    // The visible band, in the layout viewport's px (what the rectangle and a fixed inset are in): the visual viewport's size at its offset (a pinch zoom shrinks and pans it).
    const view = win.visualViewport, vw = view?.width ?? doc.documentElement.clientWidth, vh = view?.height ?? doc.documentElement.clientHeight, ox = view?.offsetLeft ?? 0, oy = view?.offsetTop ?? 0;
    const gap = gapLocal * zoom, clip = within?.()?.getBoundingClientRect();
    let top = oy, bottom = oy + vh;
    if (clip) { top = Math.max(top, clip.top); bottom = Math.min(bottom, clip.bottom); }
    const below = bottom - rect.bottom - gap, above = rect.top - top - gap;
    const fitsBelow = own.height <= below, fitsAbove = own.height <= above;
    const side = first && fitsAbove ? 'above' : fitsBelow ? 'below' : fitsAbove ? 'above' : below >= above ? 'below' : 'above', room = Math.max(0, side === 'below' ? below : above);
    const left = Math.max(ox, Math.min(rtl ? rect.right - own.width : rect.left, ox + vw - own.width));
    style.setProperty('left', `${left / zoom}px`);
    // The gap is not written: the stylesheet adds its offset token to --popup-y, --popup-shift times, and takes it from --popup-room, so an open list follows a change of the token without a placement.
    // Below, the top is the box's bottom, one offset down. Above, the box's top less the list's height, one offset up; no inset from the bottom, whose edge is the layout viewport's. Above and capped, the top is the band's and the room ends one offset above the box.
    const capped = own.height > room, raw = side === 'below' ? bottom - rect.bottom : rect.top - top;
    const y = side === 'below' ? rect.bottom : capped ? top : rect.top - own.height, shift = side === 'below' ? 1 : capped ? 0 : -1;
    style.setProperty('--popup-y', `${y / zoom}px`); style.setProperty('--popup-shift', String(shift));
    if (capped) { style.setProperty('--popup-room', `${Math.max(0, raw) / zoom}px`); style.setProperty('min-height', '0px'); } // a room under one row still holds the list inside the viewport
    list.scrollTop = keep;
    hug(now);
  };
  const later = () => { if (!frame && !stopped) frame = win.requestAnimationFrame(place); };
  const page = () => { scrolled = true; later(); };

  place();
  const resize = new ResizeObserver(later); resize.observe(list); resize.observe(box);
  const abort = new AbortController(), on = { signal: abort.signal };
  win.addEventListener('resize', page, on);
  win.visualViewport?.addEventListener('resize', page, on);
  win.visualViewport?.addEventListener('scroll', page, on);
  doc.addEventListener('scroll', (event) => { if (!(event.target instanceof Node && list.contains(event.target))) page(); }, { capture: true, passive: true, signal: abort.signal });
  return Object.assign(() => {
    stopped = true;
    resize.disconnect(); watch?.disconnect(); abort.abort();
    if (frame) win.cancelAnimationFrame(frame);
    restore();
  }, { place });
}
