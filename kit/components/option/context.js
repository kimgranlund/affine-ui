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
 *   groupNamer(owner)    → () => void: names each div role="group" of the owner's list from its label part, a direct child marked data-part="label" (aria-labelledby, an id written on a label that has none),
 *                        unless the author named the group with aria-label or aria-labelledby, and takes the name back when the label leaves. The owner calls it at connect and when its children change.
 */
import { createContext } from '../../core/context.js';

/**
 * @typedef {{ isSelected: (option: HTMLElement) => boolean, active: { readonly value: HTMLElement | null }, disabled: { readonly value: boolean }, pick: (option: HTMLElement) => void, activate: (option: HTMLElement, x: number, y: number, still: boolean) => void }} SelectApi
 * @type {import('../../core/context.js').Context<SelectApi | null>}
 */
export const SelectContext = createContext('select', null);

let serial = 0;
/** @param {HTMLElement} owner The list's element: a ui-select, a ui-combobox or a ui-listbox. @returns {() => void} */
export const groupNamer = (owner) => {
  /** The name this wrote on a group, so an author's is never overwritten. @type {WeakMap<Element, string>} */
  const named = new WeakMap();
  return () => {
    for (const group of owner.querySelectorAll('[role="group"]')) {
      if (group.closest('ui-listbox, ui-select, ui-combobox') !== owner) continue;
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
