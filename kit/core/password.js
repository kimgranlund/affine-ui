// @ts-check
/**
 * password.js: revealPassword, the script of the password pattern (kit/patterns/password). It imports nothing.
 *
 *   <input class="password" type="password" id="pw"> <ui-button id="show">Show password</ui-button>
 *   const release = revealPassword(input, button);       // the page wires the two, one call
 *
 * revealPassword(input, button) → release()
 *   - The button is a toggle: `aria-pressed` says whether the password is shown, and its label stays as written ("Show password"), as the kit's
 *     other toggle buttons do (a label that also changed would say the state twice). It may be a ui-button or a native button; a press by mouse,
 *     touch, Enter or Space is its click.
 *   - A press writes the input's type, `text` or `password`; the pattern's look is the class's, so it does not change. The selection is put back, and an
 *     input that has the focus keeps it: a mouse press on the button takes none from it. The value is never read or written.
 *   - While shown the input also carries autocapitalize="off" and spellcheck="false", which a password input has by its type, unless the author wrote them.
 *   - It is hidden again on the submit and the reset of the input's form (before any listener on the form, so a password manager and the browser meet a
 *     password field), when the page is put away (pagehide: a page kept for Back does not come back with it shown) and on release. A form.submit() call
 *     fires no submit event, so it hides nothing: a script that sends the form that way uses requestSubmit(), or releases first.
 *   - It starts hidden. release() hides it, takes its listeners off and puts the button's aria-pressed back as it was. A second call for the same input
 *     releases the first.
 *   - It throws a TypeError when `input` is no input or `button` no element.
 */

/** The release of each input now wired. @type {WeakMap<HTMLInputElement, () => void>} */
const wired = new WeakMap();
/** What a shown password carries and a hidden one has by its type. */
const WHILE_SHOWN = /** @type {const} */ ([['autocapitalize', 'off'], ['spellcheck', 'false']]);

/** @param {HTMLInputElement} input @param {HTMLElement} button @returns {() => void} */
export function revealPassword(input, button) {
  if (input?.localName !== 'input') throw new TypeError('revealPassword: the first argument is not an input element');
  if (!button?.addEventListener || button.nodeType !== 1) throw new TypeError('revealPassword: the second argument is not an element');
  wired.get(input)?.();
  const before = button.getAttribute('aria-pressed'), all = new AbortController(), view = input.ownerDocument.defaultView;
  /** Stops listening to the form the input was in when it was shown. */
  let shown = /** @type {AbortController | null} */ (null);
  /** The attributes this call wrote, to take back. @type {string[]} */
  let wrote = [];

  const focused = () => /** @type {Document | ShadowRoot} */ (input.getRootNode()).activeElement === input;
  /** @param {'text' | 'password'} type A change of type drops the selection in some engines, so it is put back. */
  const setType = (type) => {
    const { selectionStart: from, selectionEnd: to, selectionDirection: way } = input;
    input.type = type;
    // Setting a selection focuses an input in no engine, but it scrolls one that is not focused in some: only where the person is.
    if (from !== null && focused()) input.setSelectionRange(from, to, way ?? undefined);
  };
  const hide = () => {
    button.setAttribute('aria-pressed', 'false');
    if (!shown) return;
    shown.abort(); shown = null;
    for (const name of wrote) input.removeAttribute(name);
    wrote = [];
    setType('password');
  };
  const show = () => {
    shown = new AbortController();
    wrote = WHILE_SHOWN.filter(([name]) => !input.hasAttribute(name)).map(([name, value]) => { input.setAttribute(name, value); return name; });
    setType('text');
    button.setAttribute('aria-pressed', 'true');
    // The form is read at each show: an input may move, or take a `form` attribute, between two. In capture at the window, so it is a password again before any listener on the form.
    const own = (/** @type {Event} */ event) => { if (event.target === input.form) hide(); };
    for (const type of ['submit', 'reset']) view?.addEventListener(type, own, { capture: true, signal: shown.signal });
  };

  hide();
  // The press takes no focus from an input that has it: focus, caret and the on-screen keyboard stay.
  button.addEventListener('mousedown', (event) => { if (focused()) event.preventDefault(); }, { signal: all.signal });
  button.addEventListener('click', () => { if (shown) hide(); else show(); }, { signal: all.signal });
  view?.addEventListener('pagehide', hide, { signal: all.signal });

  const release = () => {
    if (all.signal.aborted) return;
    hide();
    all.abort();
    if (before === null) button.removeAttribute('aria-pressed'); else button.setAttribute('aria-pressed', before);
    if (wired.get(input) === release) wired.delete(input);
  };
  wired.set(input, release);
  return release;
}
