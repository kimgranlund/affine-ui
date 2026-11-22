// @ts-check
/**
 * <ui-stack gap="group"> … </ui-stack>
 * A column, or with `row` a row, with one of the system's gaps. It is styled by stack.css alone.
 */
import { UIElement, define } from '../../core/index.js';

export class UIStack extends UIElement {
  static props = {
    gap: { type: String, values: ['field', 'group', 'row', 'surface', 'section', 'page'], default: 'group' },
    row: Boolean,
  };
}
define('ui-stack', UIStack);
