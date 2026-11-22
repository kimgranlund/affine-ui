// @ts-check
/**
 * <ui-join> <ui-input>…</ui-input> <ui-button>Invite</ui-button> </ui-join>
 * Joined controls: they overlap by the border, and only the outer corners keep the control radius.
 * It is styled by join.css alone.
 */
import { UIElement, define } from '../../core/index.js';

export class UIJoin extends UIElement {}
define('ui-join', UIJoin);
