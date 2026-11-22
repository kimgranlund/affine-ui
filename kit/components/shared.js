// @ts-check
/** Small pieces several components share. They import nothing from the core, so anything can mount them. */

/** Dispatches bubbling input and change events, as a native control does when the user commits a value. @param {HTMLElement} el */
export const commit = (el) => {
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
};

/**
 * press: makes an element activate from the keyboard the way a native button does. A behaviour: mount it with
 * this.use(press, { disabled }). Enter activates at key down, Space at key up; activation is root.click(), so a
 * component listens for click and nothing else. A key pressed inside a child, such as an input, is left alone.
 * @param {HTMLElement} root @param {{ disabled?: () => boolean, enter?: boolean }} [options] enter: false leaves Enter alone.
 * @returns {() => void}
 */
export function press(root, options = {}) {
  const off = new AbortController();
  const disabled = () => options.disabled?.() ?? false;
  let held = '';
  const release = () => { held = ''; root.removeAttribute('data-active'); };
  root.addEventListener('keydown', (event) => {
    if (event.target !== root || (event.key !== ' ' && !(event.key === 'Enter' && options.enter !== false))) return;
    event.preventDefault();
    if (event.repeat || disabled()) return;
    held = event.key;
    root.setAttribute('data-active', '');
    if (held === 'Enter') root.click();
  }, off);
  root.addEventListener('keyup', (event) => {
    if (!held || event.key !== held) return;
    const space = held === ' ';
    release();
    if (space && !disabled()) root.click();
  }, off);
  root.addEventListener('blur', release, off);
  return () => { off.abort(); release(); };
}

/**
 * Gives an element a tab stop while it is enabled, unless the author wrote a tabindex of their own.
 * Call it from an effect: it reads `disabled()` each time.
 * @param {HTMLElement} el @param {boolean} disabled
 */
export const tabStop = (el, disabled) => {
  if (el.dataset.tabindex === undefined) el.dataset.tabindex = el.hasAttribute('tabindex') ? 'author' : 'kit';
  if (el.dataset.tabindex === 'kit') el.tabIndex = disabled ? -1 : 0;
};

/** The author's native control inside a wrapper: the child marked data-part="input". @param {Element} root @returns {any} */
export const inputOf = (root) => root.querySelector(':scope > [data-part="input"]');

/**
 * place: puts a popup under its anchor, or above it when it does not fit. Call it after popup.showPopover(): a closed
 * popup has no size. It writes --popup-x, --popup-y, --popup-width and --popup-space on the popup, and data-side
 * ("below" | "above"). It holds no length: the gap is the popup's own margin-block-start, the cap its CSS max-height.
 * The popup's CSS must carry (see the kit's test for a full example):
 *   position: fixed; inset: auto; inset-inline-start: var(--popup-x); top: var(--popup-y);
 *   margin: 0; margin-block-start: <the gap>; width: max-content; min-width: var(--popup-width);
 *   max-height: min(<the cap>, var(--popup-space));
 * Coordinates are viewport coordinates, as a popover in the top layer needs. --popup-y is the popup's CSS `top`, the
 * edge of its margin box, so its border box starts one margin lower. Below: border top = anchor bottom + the margin.
 * Above: border bottom = anchor top - the margin. It goes above when its height (under its max-height, with the
 * viewport as the only other cap) does not fit below and there is more room above. --popup-space is the room on the side
 * it opened, from the margin to the viewport edge, for max-height to cap with. --popup-width is the anchor's width.
 * --popup-x is the inline-start inset, so the popup lines up with the anchor's start edge in either direction (the
 * popup's own `direction`), held inside the viewport.
 * @param {HTMLElement} popup @param {Element} anchor
 */
export function place(popup, anchor) {
  const view = popup.ownerDocument.documentElement;
  const rtl = getComputedStyle(popup).direction === 'rtl';
  const gap = parseFloat(getComputedStyle(popup).marginBlockStart) || 0;
  const box = anchor.getBoundingClientRect();
  const set = (/** @type {string} */ name, /** @type {number} */ n) => popup.style.setProperty(name, `${n}px`);
  // Measure the popup as its CSS would draw it with all the room there is: the viewport caps it, nothing else.
  set('--popup-width', box.width);
  popup.style.setProperty('--popup-space', '100vh');
  const size = popup.getBoundingClientRect();
  const below = view.clientHeight - box.bottom - gap;
  const above = box.top - gap;
  const up = size.height > below && above > below;
  const space = up ? above : below;
  const height = Math.min(size.height, space);
  const start = rtl ? view.clientWidth - box.right : box.left;
  popup.dataset.side = up ? 'above' : 'below';
  set('--popup-x', Math.max(0, Math.min(start, view.clientWidth - size.width)));
  set('--popup-y', up ? box.top - gap - height - gap : box.bottom);
  set('--popup-space', space);
}

/**
 * anchored: keeps a popup placed and lets a press outside dismiss it. It places the popup again on every scroll (in the
 * capture phase, so a scrolled container counts; the popup's own scroll does not) and on window resize, and calls
 * close(event) on a pointerdown outside both the anchor and the popup. It does not place at the start: call place first.
 * Start it when the popup opens and stop it when it closes. From a component: this.effect(() => { if (!open) return;
 * return anchored(list, { anchor: this, close }); }). The returned function removes all three listeners; nothing else
 * runs, no timer, observer or frame.
 * @param {HTMLElement} popup @param {{ anchor: Element, close: (event: PointerEvent) => void }} options
 * @returns {() => void}
 */
export function anchored(popup, { anchor, close }) {
  const off = new AbortController();
  const again = (/** @type {Event} */ event) => { if (!(event.target instanceof Node && popup.contains(event.target))) place(popup, anchor); };
  window.addEventListener('scroll', again, { capture: true, signal: off.signal });
  window.addEventListener('resize', again, { signal: off.signal });
  popup.ownerDocument.addEventListener('pointerdown', (/** @type {PointerEvent} */ event) => {
    const path = event.composedPath();
    if (!path.includes(anchor) && !path.includes(popup)) close(event);
  }, { capture: true, signal: off.signal });
  return () => off.abort();
}
