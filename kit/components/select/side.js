// @ts-check
/**
 * side.js: where a select's or combobox's list sits, placed by one script in every engine (D186, D194), and what closes it when its box moves by layout alone (D197). It imports fit.js.
 *
 *   sidePopup(list, box, onMove) -> () => void   places the open list now, keeps it placed while it is open, calls `onMove` once when the box has moved by layout alone, and returns what stops it and gives the list back its inline style.
 *
 * The list is a popover (the top layer, `position: fixed`), so its box is placed from the box's measured rectangle, in px, and no CSS tries or anchor() insets are involved: nothing differs by engine, direction or an ancestor's transform
 * (a top-layer element escapes it). The rule is D186's. Below when the whole list (to its row cap) fits below the box, one margin off it; else above when it fits there; else the side with more room, capped to that room and scrolling inside, so
 * it never covers the box. Across, the list's start edge is the box's start edge (its end edge under right to left, read from the list's computed `direction`), held inside the visible part of the viewport.
 * Lengths are measured in the layout viewport's px (what a rectangle and a fixed inset are in) and written in the list's own CSS px: the ratio of its rectangle to its computed width (`lengths()`) is the zoom in force on it (a `zoom` on the page
 * or an ancestor), so it is divided out. The room is the visual viewport's band: its size, at its offset in the layout viewport (a pinch zoom shrinks and pans it); the root margin of the move watch is the layout viewport's own size.
 *
 * Re-measured, in the frame after, when the list or the box changes size (ResizeObserver: a box that shrinks moves nothing else) and on a window or visual viewport resize or scroll, and on any scroll that is not the list's own. The options need no
 * observer of their own: a list whose rows come or go changes size, and one that does not (it is capped) has nothing to re-place. The list keeps its own scroll through a re-placement.
 * A box that moves with none of those (content inserted above it, its margin, an ancestor's transform or zoom set, a sideways move) takes its list with it nowhere: an IntersectionObserver whose root margin hugs the box's rectangle (threshold from 0 to 1,
 * rebuilt after each placement, as Floating UI's observeMove) wakes the script, which compares the box's rectangle with the one placed against: the same size and another origin, or another zoom, is a move and calls `onMove` (the owner closes the list);
 * another size alone is a resize, re-placed. The same comparison runs before every placement, so a placement another cause asked for never absorbs a move. Nothing is left after the returned function runs: the observers and listeners are gone,
 * and the inline `position`, `inset`, `margin`, `min-height` and `max-height` are what they were (a list the script finds already placed is placed again, not stacked).
 */
import { lengths } from '../../core/fit.js';

const PROPS = ['position', 'inset', 'margin', 'min-height', 'max-height'];

/** @param {HTMLElement} list @param {Element} box @param {() => void} onMove Called once when the box has moved by layout alone. @returns {() => void} */
export function sidePopup(list, box, onMove) {
  const doc = list.ownerDocument, win = /** @type {Window} */ (doc.defaultView), style = list.style;
  const before = PROPS.map((p) => /** @type {const} */ ([p, style.getPropertyValue(p), style.getPropertyPriority(p)]));
  const restore = () => { for (const p of ['top', 'right', 'bottom', 'left']) style.removeProperty(p); for (const [p, value, priority] of before) { if (value) style.setProperty(p, value, priority); else style.removeProperty(p); } };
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
    style.setProperty('position', 'fixed'); style.setProperty('inset', 'auto'); style.setProperty('margin', '0');
    const own = list.getBoundingClientRect(), now = boxNow(), rect = { left: now.left, top: now.top, right: now.left + now.width, bottom: now.top + now.height }, local = lengths(list)?.width ?? 0, zoom = local > 0 && own.width > 0 ? own.width / local : 1;
    if (!moved) { placed = now; placements++; }
    // The visible band, in the layout viewport's px (what the rectangle and a fixed inset are in): the visual viewport's size at its offset (a pinch zoom shrinks and pans it).
    const view = win.visualViewport, vw = view?.width ?? doc.documentElement.clientWidth, vh = view?.height ?? doc.documentElement.clientHeight, ox = view?.offsetLeft ?? 0, oy = view?.offsetTop ?? 0;
    const gap = gapLocal * zoom, below = oy + vh - rect.bottom - gap, above = rect.top - oy - gap;
    const side = own.height <= below ? 'below' : own.height <= above ? 'above' : below >= above ? 'below' : 'above', room = Math.max(0, side === 'below' ? below : above);
    const left = Math.max(ox, Math.min(rtl ? rect.right - own.width : rect.left, ox + vw - own.width));
    style.setProperty('left', `${left / zoom}px`);
    // Above, the list's top is its box's top less the gap and its own height (the room, when capped): no inset from the bottom, whose edge is the layout viewport's.
    style.setProperty('top', `${(side === 'below' ? rect.bottom + gap : rect.top - gap - Math.min(own.height, room)) / zoom}px`);
    if (own.height > room) { style.setProperty('max-height', `${room / zoom}px`); style.setProperty('min-height', '0px'); } // a room under one row still holds the list inside the viewport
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
  return () => {
    stopped = true;
    resize.disconnect(); watch?.disconnect(); abort.abort();
    if (frame) win.cancelAnimationFrame(frame);
    restore();
  };
}
