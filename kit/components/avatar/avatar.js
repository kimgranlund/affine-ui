// @ts-check
/**
 * <ui-avatar aria-label="Kim Ba"><img data-part="image" src="kim.jpg" alt=""><span data-part="fallback">KB</span></ui-avatar>
 * A picture of a person or a thing, with fallback text, in a box one control tall (size sm: one slot; lg: H + S), cut to a circle.
 * Parts, both the author's: an <img data-part="image"> and a <span data-part="fallback"> (initials, a short word). The element
 * creates nothing and never moves either.
 * :state(fallback) is on while there is no image part, or it is not an img, or it has not loaded: before its load event, after
 * its error event, or, when the element connects, an image that is complete and has no natural width (no src, or a failed one).
 * The fallback is shown in that state and the image otherwise. The state follows the image's load and error events, heard in the
 * capture phase on the element (they do not bubble); a load counts once img.decode() resolves for the same src. A change of src is
 * seen when its load or error arrives. An image not drawn at connect is also asked through decode().
 * In the fallback state the image is unseen (opacity 0) but keeps its box over the fallback, so a loading="lazy" one is still fetched.
 * The element has role img, so its name is its aria-label (or aria-labelledby): the image's alt and the fallback's text are not read.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';

export class UIAvatar extends UIElement {
  static role = 'img';
  static props = {
    size: { type: String, values: ['sm', 'md', 'lg'], default: 'md' },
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
      // Whether the src the image holds now is drawn: decode() resolves for a drawn image (an svg with no size has no natural width,
      // so that cannot tell) and rejects for a broken one. Only the src it was asked about counts, and a rejection changes nothing:
      // the error event turns the image off. Firefox can deliver an earlier src's load after the src changed, or before the element connects.
      // `settled` waits for the answer once the image has arrived (a load, or complete at connect), never for one still to be fetched.
      const check = () => {
        const at = img.src, answer = img.decode().then(() => { if (img.src === at) loaded.value = true; }, () => {});
        if (img.complete) this.hold(answer);
      };
      this.listen(this, 'load', (/** @type {Event} */ event) => { if (event.target === img) check(); }, { capture: true });
      this.listen(this, 'error', (/** @type {Event} */ event) => { if (event.target === img) loaded.value = false; }, { capture: true });
      if (!loaded.peek() && img.getAttribute('src')) check();
    }
    this.effect(() => this.state('fallback', !loaded.value));
  }
}
