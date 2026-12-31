// The chat's floating window: open or minimized, where it stands, and what its button says while it is minimized. It knows nothing of the chat itself.
// Where it stands is kept as a share of the free room on each axis, so it stays in its corner when the browser's window changes size.
const KEY = 'affine-token-editor-chat';
const $ = (id) => document.getElementById(id);
const phone = matchMedia('(width < 48em)');

function load() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; }
}
const share = (v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1);

/** Sets the window up. @returns {{ status(state: '' | 'working' | 'done' | 'failed'): void }} */
export function chatWindow() {
  const win = $('chat'), bar = $('chat-bar'), move = $('chat-move'), opener = $('chat-open'), label = $('chat-open-label');
  const kept = load(), at = { x: share(kept.x), y: share(kept.y) };
  let state = '';

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...at, open: !win.hidden })); } catch { /* a page with no storage keeps nothing */ } };
  /** The room the window may move in: the browser's window less the window's own size and one margin at each side. */
  const room = () => {
    const edge = parseFloat(getComputedStyle(win).getPropertyValue('scroll-margin-top')) || 0;
    return { edge, w: Math.max(0, innerWidth - win.offsetWidth - 2 * edge), h: Math.max(0, innerHeight - win.offsetHeight - 2 * edge) };
  };
  function place() {
    if (win.hidden) return;
    if (phone.matches) { win.style.removeProperty('left'); win.style.removeProperty('top'); return; } // the stylesheet docks it
    const r = room();
    win.style.left = `${r.edge + at.x * r.w}px`;
    win.style.top = `${r.edge + at.y * r.h}px`;
  }
  /** Moves its corner to a point of the browser's window, held inside it. */
  function moveTo(left, top) {
    const r = room();
    at.x = r.w ? share((left - r.edge) / r.w) : at.x;
    at.y = r.h ? share((top - r.edge) / r.h) : at.y;
    place();
  }

  function say() {
    label.textContent = state === 'working' ? 'Chat: working\u2026' : state === 'done' ? 'Chat: answered' : state === 'failed' ? 'Chat: stopped' : 'Chat';
  }
  function show(open, focus) {
    win.hidden = !open;
    opener.hidden = open;
    if (open) { if (state !== 'working') state = ''; place(); }
    say();
    if (focus) requestAnimationFrame(() => {
      const input = $('chat-composer').hidden ? null : $('chat-composer').querySelector('[data-part="input"]');
      (open ? input ?? $('chat-min') : opener).focus();
    });
  }
  opener.addEventListener('click', () => { show(true, true); save(); });
  $('chat-min').addEventListener('click', () => { show(false, true); save(); });

  let grab = null;
  bar.addEventListener('pointerdown', (e) => {
    if (phone.matches || e.button !== 0 || e.target.closest('#chat-min')) return;
    const r = win.getBoundingClientRect();
    grab = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top };
    bar.setPointerCapture(e.pointerId);
    bar.dataset.moving = '';
  });
  bar.addEventListener('pointermove', (e) => { if (grab?.id === e.pointerId) moveTo(e.clientX - grab.x, e.clientY - grab.y); });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) bar.addEventListener(end, () => { if (!grab) return; grab = null; delete bar.dataset.moving; save(); });

  // the same move by keyboard, from the handle: one control's height a press, a pixel with Shift
  move.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    const r = win.getBoundingClientRect(), step = e.shiftKey ? 1 : move.offsetHeight;
    moveTo(r.left + way[0] * step, r.top + way[1] * step);
    save();
  });

  addEventListener('resize', place);
  new ResizeObserver(() => requestAnimationFrame(place)).observe(win); // WebKit applies no rule until every stylesheet has loaded, so the first place is worked out from an unstyled box
  phone.addEventListener('change', place);
  // the first visit: open where there is room beside the kit, minimized on a phone
  show(typeof kept.open === 'boolean' ? kept.open : !phone.matches, false);
  return { status(next) { state = next !== 'working' && !win.hidden ? '' : next; say(); } };
}
