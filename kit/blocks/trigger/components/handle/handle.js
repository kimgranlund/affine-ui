// @ts-check
/**
 * <block-trigger-handle data-part="handle" aria-label="…">…</block-trigger-handle>
 * The square of <block-trigger>, private to it (level control): a button with a tab stop, named by the author's aria-label.
 * Enter activates at key down; a Space tap (down, then up with no other key between) activates at key up. While Space is held,
 * `held` is true and any other key makes the press a chord, so the Space key up does not activate: <block-trigger> moves on
 * Space and an arrow, and puts the place back on Space and Escape. Activation is this.click(), so a page listens for click.
 * Its look is handle.css; its size is the trigger's (trigger.css).
 */
import { UIElement } from '../../../../core/element.js';
import { tabStop } from '../../../../components/shared.js';

export class BlockTriggerHandle extends UIElement {
  static role = 'button';

  #space = false;
  #chord = false;

  /** True while Space is held down on the handle. */
  get held() { return this.#space; }

  connected() {
    tabStop(this, false);
    const release = () => { this.#space = this.#chord = false; this.state('held', false); };
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.target !== this) return;
      if (event.key === ' ') {
        event.preventDefault();
        if (event.repeat || this.#space) return;
        this.#space = true; this.#chord = false; this.state('held', true);
        return;
      }
      if (this.#space) { this.#chord = true; return; }
      if (event.key === 'Enter') { event.preventDefault(); if (!event.repeat) this.click(); }
    });
    this.listen(this, 'keyup', (/** @type {KeyboardEvent} */ event) => {
      if (event.key !== ' ' || !this.#space) return;
      const tap = !this.#chord;
      release();
      if (tap) this.click();
    });
    this.listen(this, 'blur', release);
  }
}
