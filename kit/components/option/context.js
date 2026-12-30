// @ts-check
/**
 * context.js: SelectContext, what a ui-option reads from the list it sits in: a ui-select (kit/components/select/select.js)
 * or a ui-listbox (kit/components/listbox/listbox.js). It imports context. select.js re-exports it, so older imports keep working.
 *
 *   SelectContext      a context whose value is a SelectApi, or null outside any list.
 *   SelectApi
 *     isSelected(option)   whether this option is selected. Reactive: an option's effect that calls it re-runs when it changes.
 *     active               a signal: the option the list names as active (aria-activedescendant), or null.
 *     disabled             { value }: whether the whole list is disabled. Reactive.
 *     pick(option)         a click on the option: the list picks it (a select) or selects or toggles it (a listbox). It refuses a disabled one.
 *     activate(option, x, y, still)  the pointer moved over the option at (x, y); `still` is the event's word that nothing moved. A list
 *                          may make it active (the select, an embedded combobox) or ignore it (the listbox, a combobox's popup).
 *
 *   optionLabel(option)  an option's label: the text of a direct child marked data-part="label" when there is one, else its text less a direct child marked data-part="end" (a shortcut, a note), whitespace
 *                        collapsed and trimmed. Read on any element, upgraded or not; a list's filter and an option's value read it.
 *
 *   optionValue(option)  an option's value: its property, else, before it is upgraded, its value attribute or its label.
 *   optionMatches(option, query)  whether its label or its value contains `query` (lower case) anywhere, ignoring case; an empty query matches every option. A combobox's filter and a composer's.
 *
 *   groupNamer(owner)    → () => void: names each div role="group" of the owner's list from its label part, a direct child marked data-part="label" (aria-labelledby, an id written on a label that has none),
 *                        unless the author named the group with aria-label or aria-labelledby, and takes the name back when the label leaves. The owner calls it at connect and when its children change.
 *
 *   markGroups(owner)    data-empty on each such group with no option drawn (each hidden by its attribute, or it or what holds it display: none by any rule), which the stylesheet does not draw, its label with
 *                        it; off a group that has one. Read whether or not the list is shown. The owner calls it when an option's hidden, class or style changes and as its list opens.
 *   labelOver(option)    the label part of the option's group when the option is the first drawn in it, else null: a list that moves to the option scrolls the label into view first, then the option, so
 *                        both show where both fit and the option does where they do not.
 */
import { createContext } from '../../core/context.js';

/**
 * @typedef {{ isSelected: (option: HTMLElement) => boolean, active: { readonly value: HTMLElement | null }, disabled: { readonly value: boolean }, pick: (option: HTMLElement) => void, activate: (option: HTMLElement, x: number, y: number, still: boolean) => void }} SelectApi
 * @type {import('../../core/context.js').Context<SelectApi | null>}
 */
export const SelectContext = createContext('select', null);

let serial = 0;
/** The groups of its own list, none of a nested one's. @param {HTMLElement} owner The list's element, or a list part that no such element holds (a composer's). */
const groupsOf = (owner) => [...owner.querySelectorAll('[role="group"]')].filter((g) => { const list = g.closest('ui-listbox, ui-select, ui-combobox'); return list === owner || !owner.contains(list); });
/** Whether an option is drawn in its group when the group is. @param {Element} option @param {Element} group */
const drawnIn = (option, group) => {
  for (let el = /** @type {Element | null} */ (option); el && el !== group; el = el.parentElement) if (el.hasAttribute('hidden') || getComputedStyle(el).display === 'none') return false;
  return true;
};
/** @param {HTMLElement} owner */
export const markGroups = (owner) => {
  for (const group of groupsOf(owner)) {
    // The mark off first: WebKit keeps an option's old display while nothing round it is drawn.
    group.removeAttribute('data-empty');
    const empty = ![...group.querySelectorAll('ui-option')].some((o) => drawnIn(o, group));
    if (empty) group.setAttribute('data-empty', '');
  }
};
/** @param {HTMLElement} option @returns {HTMLElement | null} */
export const labelOver = (option) => {
  const group = option.closest('[role="group"]'), label = /** @type {HTMLElement | null | undefined} */ (group?.querySelector(':scope > [data-part="label"]'));
  return label && group && [...group.querySelectorAll('ui-option')].find((o) => drawnIn(o, group)) === option ? label : null;
};
/** @param {HTMLElement} owner The list's element: a ui-select, a ui-combobox or a ui-listbox, or a list part (a composer's). @returns {() => void} */
export const groupNamer = (owner) => {
  /** The name this wrote on a group, so an author's is never overwritten. @type {WeakMap<Element, string>} */
  const named = new WeakMap();
  return () => {
    for (const group of groupsOf(owner)) {
      const label = group.querySelector(':scope > [data-part="label"]'), ours = named.get(group), by = group.getAttribute('aria-labelledby');
      if (label && !group.hasAttribute('aria-label') && (by === null || by === ours)) {
        if (!label.id) label.id = `${owner.localName}-group-${++serial}`;
        if (by !== label.id) group.setAttribute('aria-labelledby', label.id);
        named.set(group, label.id);
      } else if (ours) { if (by === ours) group.removeAttribute('aria-labelledby'); named.delete(group); }
    }
  };
};

/** @param {Element} option @returns {string} */
export const optionLabel = (option) => {
  const part = option.querySelector(':scope > [data-part="label"]');
  if (part) return (part.textContent ?? '').replace(/\s+/g, ' ').trim();
  let text = '';
  for (const node of option.childNodes) {
    if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) text += node.textContent ?? '';
    else if (node instanceof Element && node.getAttribute('data-part') !== 'end') text += node.textContent ?? '';
  }
  return text.replace(/\s+/g, ' ').trim();
};

/** @param {HTMLElement} option @returns {string} */
export const optionValue = (option) => { const own = /** @type {any} */ (option).value; return own !== undefined ? own : option.getAttribute('value') ?? optionLabel(option); };
/** @param {HTMLElement} option @param {string} query In lower case. */
export const optionMatches = (option, query) => !query || optionLabel(option).toLowerCase().includes(query) || optionValue(option).toLowerCase().includes(query);
