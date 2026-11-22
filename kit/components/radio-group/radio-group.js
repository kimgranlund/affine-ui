// @ts-check
/**
 * <ui-radio-group name="plan" value="team"> <ui-radio value="free">Free</ui-radio> … </ui-radio-group>
 * The provider pattern between siblings: the group holds the value and provides it; each radio consumes it
 * and asks the group to select. Neither imports the other's class, and a radio can sit at any depth.
 */
import { UIFormElement } from '../../core/form.js';
import { signal } from '../../core/signals.js';
import { createContext } from '../../core/context.js';
import { commit } from '../shared.js';

/**
 * @typedef {{ value: import('../../core/signals.js').Signal<string>, disabled: { readonly value: boolean }, select: (value: string) => void }} RadioGroup
 * @type {import('../../core/context.js').Context<RadioGroup | null>}
 */
export const RadioContext = createContext('radio-group', null);

export class UIRadioGroup extends UIFormElement {
  static role = 'radiogroup';
  #children = signal(0);

  /** @returns {HTMLElement[]} */
  #radios() { return [...this.querySelectorAll('ui-radio')].filter((r) => !/** @type {any} */ (r).disabled); }

  connected() {
    const self = /** @type {any} */ (this);
    this.provide(RadioContext, {
      value: this.prop('value'),
      disabled: this.computed(() => this.isDisabled),
      select: (value) => {
        if (this.isDisabled || self.value === value) return;
        self.value = value;
        commit(this);
      },
    });
    // Radios may arrive or leave later: the tab stop follows.
    const observer = new MutationObserver(() => { this.#children.value++; });
    observer.observe(this, { childList: true, subtree: true });
    this.effect(() => () => observer.disconnect());
    // One tab stop for the group: the checked radio, or the first when none is checked.
    this.effect(() => {
      this.#children.value;
      const value = self.value, radios = this.#radios();
      const stop = radios.find((r) => /** @type {any} */ (r).value === value) ?? radios[0];
      for (const r of this.querySelectorAll('ui-radio')) /** @type {HTMLElement} */ (r).tabIndex = r === stop && !this.isDisabled ? 0 : -1;
    });
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const radios = this.#radios(), at = radios.indexOf(/** @type {HTMLElement} */ (e.target));
      if (at < 0) return;
      e.preventDefault();
      const next = radios[(at + step + radios.length) % radios.length];
      next.focus();
      next.click();
    });
  }
}
