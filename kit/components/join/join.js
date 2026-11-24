// @ts-check
/**
 * <ui-join> <ui-input>…</ui-input> <ui-button>Invite</ui-button> </ui-join>
 * Joined controls: each drawn one but the last drops its border on the side of the next one, so neighbours share one border, and only the outer corners keep the control radius.
 * It is styled by join.css alone.
 */
import { UIElement } from '../../core/element.js';

export class UIJoin extends UIElement {}
