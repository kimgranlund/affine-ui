// @ts-check
/**
 * <ui-join> <ui-input>…</ui-input> <ui-button>Invite</ui-button> </ui-join>
 * Joined controls: each but the last drops its end border, so neighbours share one border, and only the outer corners keep the control radius.
 * It is styled by join.css alone.
 */
import { UIElement } from '../../core/element.js';

export class UIJoin extends UIElement {}
