// @ts-check
/**
 * <ui-avatar aria-label="Kim Ba"><img data-part="image" src="kim.jpg" alt=""><span data-part="fallback">KB</span></ui-avatar>
 * A picture of a person or a thing, with fallback text, in a box one control tall (size sm: one slot), cut to a circle.
 * Parts, both the author's: an <img data-part="image"> and a <span data-part="fallback"> (initials, a short word). The element
 * creates nothing and never moves either.
 * :state(fallback) is on while there is no image part, or it is not an img, or it has not loaded: before its load event, after
 * its error event, or, when the element connects, an image that is complete and has no natural width (no src, or a failed one).
 * The fallback is shown in that state and the image otherwise. The state follows the image's load and error events, heard in the
 * capture phase on the element (they do not bubble); a load counts only when the image then has a natural width. A change of src is
 * seen when its load or error arrives. A load still pending at connect is also awaited through img.decode().
 * The element has role img, so its name is its aria-label (or aria-labelledby): the image's alt and the fallback's text are not read.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';

export class UIAvatar extends UIElement {
  static role = 'img';
  static props = {
    size: { type: String, values: ['sm', 'md'], default: 'md' },
  };

  /** The author's image part, if it is an img. @returns {HTMLImageElement | null} */
  get image() {
    const img = this.querySelector(':scope > [data-part="image"]');
    return img instanceof HTMLImageElement ? img : null;
  }

  connected() {
    const img = this.image;
    // Whether the image is drawn: read once now (an image may have loaded or failed before the element was defined), then at each event.
    const loaded = signal(!!img && img.complete && img.naturalWidth > 0);
    if (img) {
      // A load counts only if the image is drawn now: Firefox can deliver an earlier src's load after the src changed.
      this.listen(this, 'load', (/** @type {Event} */ event) => { if (event.target === img) loaded.value = img.complete && img.naturalWidth > 0; }, { capture: true });
      this.listen(this, 'error', (/** @type {Event} */ event) => { if (event.target === img) loaded.value = false; }, { capture: true });
      // Firefox can deliver a cached image's load before the element connects, so a load still pending now is also awaited through decode(),
      // which only turns the image on if it is drawn when it resolves (a src changed since then decides by its own events).
      if (!loaded.peek() && img.getAttribute('src')) img.decode().then(() => { if (this.isConnected && img.complete && img.naturalWidth > 0) loaded.value = true; }, () => {});
    }
    this.effect(() => this.state('fallback', !loaded.value));
  }
}
