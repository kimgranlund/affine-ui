// @ts-check
/**
 * <ui-stack gap="group"> … </ui-stack>
 * A column, or with `row` a row, with one of the system's gaps.
 */
import { UIElement, css, define, html } from '../../core/index.js';

export class UIStack extends UIElement {
  static props = {
    gap: { type: String, values: ['field', 'group', 'row', 'surface', 'section', 'page'], default: 'group' },
    row: Boolean,
  };
  static styles = css`
    :host { display: flex; flex-direction: column; gap: var(--group-gap); min-width: 0; }
    :host([row]) { flex-direction: row; flex-wrap: wrap; align-items: center; gap: var(--row-gap); }
    :host([gap="field"]) { gap: var(--field-gap); }
    :host([gap="row"]) { gap: var(--row-gap); }
    :host([gap="surface"]) { gap: var(--surface-padding); }
    :host([gap="section"]) { gap: var(--section-gap); }
    :host([gap="page"]) { gap: var(--page-margin); }
  `;
  render() { return html`<slot></slot>`; }
}
define('ui-stack', UIStack);
