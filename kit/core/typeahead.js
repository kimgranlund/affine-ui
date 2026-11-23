// @ts-check
/**
 * typeahead.js: type a few letters to reach an item, the rule of ui-select (kit/components/select/select.js), for any
 * composite. It imports nothing. A behaviour: mount it with this.use(typeahead, options); it returns its cleanup.
 *
 *   typeahead(root, options) → cleanup
 *     items: () => HTMLElement[]   every item, in order. Read at each key.
 *     onMatch: (item, event) => void  called with the item a key reaches; the component moves there (focus, or set its active item).
 *     current?: () => HTMLElement | null  the item the component is on; default the focused element, if it is an item.
 *     label?: (item) => string     what an item's text is; default its trimmed textContent. Compared lowercased.
 *     disabled?: (item) => boolean an item never matched.
 *     timeout = 500                the string is cleared this many ms after its last key.
 *   The rule, per printable key (one character, no Alt, Ctrl or Meta, not prevented, not typed into an editable element, and whose target is root or
 *   one of items(): a key from a nested list, a button or a link inside root is left alone):
 *     1. The character joins the string, and the timer restarts.
 *     2. The first enabled item, from the start, whose label starts with the string is the match.
 *     3. Else, when the string is one character repeated ("aa"), the match is the next enabled item after current() that
 *        starts with that character, round to the first such item: the same character again steps through them.
 *     4. A match calls onMatch, even when it is current(); no match does nothing, and the string stays.
 *   Every printable key it reads is prevented. Space joins the string only while it is live (not empty); then it is
 *   prevented and stopped, so no listener below root, a press() on an item included, sees it. With no live string Space is
 *   left alone, for the component's own Space.
 *   Its listener is on root in the capture phase, so it runs before an item's own key listener.
 *   The string is also cleared when focus leaves root and at cleanup; the timer is stopped each time.
 */

/**
 * @typedef {object} TypeaheadOptions
 * @property {() => HTMLElement[]} items
 * @property {(item: HTMLElement, event: KeyboardEvent) => void} onMatch
 * @property {() => HTMLElement | null} [current]
 * @property {(item: HTMLElement) => string} [label]
 * @property {(item: HTMLElement) => boolean} [disabled]
 * @property {number} [timeout]
 */

/** @param {EventTarget | null} t */
const editable = (t) => t instanceof HTMLElement && (t.isContentEditable || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement);

/** @param {HTMLElement} root @param {TypeaheadOptions} options @returns {() => void} */
export function typeahead(root, options) {
  const { items, onMatch, timeout = 500 } = options;
  const label = options.label ?? ((/** @type {HTMLElement} */ el) => (el.textContent ?? '').trim());
  const off = (/** @type {HTMLElement} */ el) => options.disabled?.(el) ?? false;
  const current = options.current ?? (() => { const a = document.activeElement; return a instanceof HTMLElement && items().includes(a) ? a : null; });
  const abort = new AbortController();
  let typed = '';
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let timer = 0;
  const forget = () => { if (timer) clearTimeout(timer); timer = 0; typed = ''; };

  root.addEventListener('keydown', (event) => {
    const k = event.key;
    if (k.length !== 1 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || editable(event.target)) return;
    if (event.target !== root && !items().includes(/** @type {HTMLElement} */ (event.target))) return;
    if (k === ' ') {
      if (!typed) return;
      event.stopPropagation();
    }
    event.preventDefault();
    if (timer) clearTimeout(timer);
    typed += k.toLowerCase();
    timer = setTimeout(forget, timeout);
    const all = items(), on = all.filter((el) => !off(el));
    const starts = (/** @type {HTMLElement} */ el, /** @type {string} */ s) => label(el).toLowerCase().startsWith(s);
    let match = on.find((el) => starts(el, typed));
    if (!match && typed.length > 1 && [...typed].every((c) => c === typed[0])) {
      const same = on.filter((el) => starts(el, typed[0]));
      const here = all.indexOf(/** @type {HTMLElement} */ (current()));
      match = same.find((el) => all.indexOf(el) > here) ?? same[0];
    }
    if (match) onMatch(match, event);
  }, { capture: true, signal: abort.signal });
  root.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && root.contains(event.relatedTarget)) return;
    forget();
  }, abort);
  return () => { abort.abort(); forget(); };
}
