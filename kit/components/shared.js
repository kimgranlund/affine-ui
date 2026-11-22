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
