// @ts-check
/**
 * <ui-toolbar aria-label="Formatting">
 *   <ui-toggle-group aria-label="Text style" multiple>…</ui-toggle-group>
 *   <hr class="separator" aria-orientation="vertical">
 *   <ui-button>Link</ui-button>
 * </ui-toolbar>
 * The APG toolbar: a row of controls that is one Tab stop. The element has role toolbar and holds the controls the author writes; nothing
 * is moved, copied or given a value, and each control keeps its own press, events and look.
 *   Its controls   ui-button, ui-select, ui-checkbox, ui-switch and a native button or link, at any depth, in document order. A
 *                  control inside another kit element is that element's (a button in a ui-input, an item of a popup), except in a
 *                  ui-toggle-group, ui-join, ui-stack or ui-tier, which only hold them (toolbarOf, ../../core/roving.js).
 *   The Tab stop   the control last focused, else the first enabled one (roving, focus mode, ../../core/roving.js). Right and Left move,
 *                  wrapping, swapped under rtl; Home and End go to the ends; a disabled or undrawn control is skipped. Roving writes tabindex, and gives
 *                  a control that leaves the bar its own Tab stop back. The arrows follow the bar's direction, whatever `dir` a control's holder has.
 *   A ui-toggle-group inside leaves its buttons' keys to the toolbar: its own roving would take the arrows first and wrap inside the group, and both would write the buttons' tabindex.
 *   A text field, a slider or a number needs the arrows itself: it is not one of the controls and keeps a Tab stop of its own.
 */
import { UIElement } from '../../core/element.js';
import { roving, drawnIn, disabledOf, toolbarOf } from '../../core/roving.js';

const CONTROLS = 'ui-button, ui-select, ui-checkbox, ui-switch, button, a[href]';

export class UIToolbar extends UIElement {
  static role = 'toolbar';
  static props = {};

  /** Its controls, in order, disabled and undrawn ones included: no move lands on those and their tabindex is -1. @returns {HTMLElement[]} */
  #controls() { return /** @type {HTMLElement[]} */ ([...this.querySelectorAll(CONTROLS)]).filter((el) => toolbarOf(el) === this); }

  connected() {
    this.use(roving, {
      items: () => this.#controls(), orientation: 'horizontal', wrap: true, page: 0, dir: this, release: true,
      // isDisabled counts a fieldset around a kit control; :disabled does for a native one.
      disabled: (/** @type {HTMLElement} */ el) => disabledOf(el) || /** @type {any} */ (el).isDisabled === true || el.matches(':disabled') || !drawnIn(this, el),
    });
  }
}
