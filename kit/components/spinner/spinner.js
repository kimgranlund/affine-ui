// @ts-check
/**
 * <ui-spinner aria-label="Saving"></ui-spinner>
 * A busy mark: a ring that turns, for work going on whose length is not known, where a bar does not fit (beside a word, in a row, in a card).
 * The element is one slot square, as an icon's box; the ring is its ::before, the mark size of `size` (sm F, md between F and S, the default, lg S),
 * drawn in the track colour one range track thick, with a quarter in the accent. The box never moves: only the ring turns.
 *
 * Role progressbar through ElementInternals, with no value: an indeterminate progress bar (so an author's own role or aria attribute wins).
 * It holds no value and takes no focus. Its name is the author's aria-label or aria-labelledby: what is going on.
 * The period of one turn is the property --spinner-turn-duration (spinner.css), an interim input. Under prefers-reduced-motion: reduce the ring
 * turns slower, a turn per --spinner-reduced-turn-duration.
 */
import { UIElement } from '../../core/element.js';

export class UISpinner extends UIElement {
  static role = 'progressbar';
  static props = {
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
  };
}
