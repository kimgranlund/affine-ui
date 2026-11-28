// @ts-check
/**
 * <ui-image src="team.jpg" alt="The team at the summer party" variant="header"></ui-image>
 * An image from a URL in a box of one of six sizes, the picture scaled into it by `fit`. A2UI's Image.
 * It is styled by image.css; the class only checks the URL and keeps its own <img>.
 *
 * It creates one part, <img data-part="image" data-created>, at its end, and writes onto it:
 *   src     the element's src after mediaUrl() (kit/core/media.js): trimmed, and only http: or https: with a host, data:, or a
 *           relative path that does not start with two slashes. Any other value, or an empty one, is refused: the image then has
 *           no src attribute and is hidden, so nothing is fetched or drawn, and the element is in :state(refused). Its box stays.
 *   alt     the element's alt attribute as written: alt="" (decorative) is kept as "", and no alt attribute leaves the image with
 *           none (the validator refuses that: needs-alt). Presence is read from the attribute, since a property write of "" (the
 *           prop's default) removes it.
 *   hidden  while the URL is refused.
 * The element takes the URL rather than an author's <img>: a parsed <img src> is fetched before any script runs, so only an
 * element that holds the URL itself can refuse one before it is requested.
 */
import { UIElement } from '../../core/element.js';
import { computed, signal } from '../../core/signals.js';
import { mediaUrl } from '../../core/media.js';

export class UIImage extends UIElement {
  static props = {
    src: { type: String, default: '' },
    alt: { type: String, default: '' },
    fit: { type: String, values: ['auto', 'fill', 'contain', 'cover', 'none', 'scale-down'], default: 'auto' },
    variant: { type: String, values: ['icon', 'avatar', 'small-feature', 'medium-feature', 'large-feature', 'header'], default: 'medium-feature' },
  };
  static parts = { image: { tag: 'img', at: /** @type {const} */ ('end') } };

  /** The alt attribute as written, null when there is none. */
  #alt = signal(/** @type {string | null} */ (null));

  /** @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    super.attributeChangedCallback(attribute, before, text);
    if (attribute === 'alt') this.#alt.value = text;
  }

  connected() {
    const self = /** @type {any} */ (this);
    this.#alt.value = this.getAttribute('alt');
    const url = computed(() => mediaUrl(self.src));
    const img = () => /** @type {HTMLImageElement} */ (this.ensurePart('image'));
    this.effect(() => {
      const u = url.value, el = img();
      if (u === null) { if (el.hasAttribute('src')) el.removeAttribute('src'); }
      else if (el.getAttribute('src') !== u) el.setAttribute('src', u);
    });
    this.effect(() => { const el = img(), hide = url.value === null; if (el.hidden !== hide) el.hidden = hide; });
    this.effect(() => {
      void self.alt;
      const a = this.#alt.value, el = img();
      if (a === null) { if (el.hasAttribute('alt')) el.removeAttribute('alt'); }
      else if (el.getAttribute('alt') !== a) el.setAttribute('alt', a);
    });
    this.effect(() => this.state('refused', url.value === null));
  }
}
