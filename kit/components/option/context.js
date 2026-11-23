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
 *                          may make it active (the select) or ignore it (the listbox).
 */
import { createContext } from '../../core/context.js';

/**
 * @typedef {{ isSelected: (option: HTMLElement) => boolean, active: { readonly value: HTMLElement | null }, disabled: { readonly value: boolean }, pick: (option: HTMLElement) => void, activate: (option: HTMLElement, x: number, y: number, still: boolean) => void }} SelectApi
 * @type {import('../../core/context.js').Context<SelectApi | null>}
 */
export const SelectContext = createContext('select', null);
