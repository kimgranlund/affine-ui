// @ts-check
/**
 * disclosure.js: disclosure, the trigger half of anything that shows and hides a target (a disclosure, a popover,
 * a menu button). It imports signals.js.
 *
 *   connected() {
 *     const summary = this.ensurePart('summary'), panel = this.ensurePart('panel');
 *     this.use(press, { disabled: () => this.disabled });           // shared.js: Enter and Space become a click
 *     this.use(() => disclosure(summary, { target: panel, open: () => this.open, toggle: (e) => this.#flip(e), disabled: () => this.disabled }));
 *   }
 *
 * disclosure(trigger, { target, open, toggle, disabled? }) → cleanup
 *   - aria-expanded: "true" or "false", from open(), written on the trigger when it is mounted and again whenever
 *     open() changes. open() is read in an effect, so it follows a signal it reads (a UIElement prop is one); it is read
 *     again at each `toggle` event of the target (a popover, a <details>, a <dialog>), for a state no signal holds.
 *     It is written only when it differs from what the trigger carries. It is the kit's: whatever the author wrote is
 *     replaced, since a stale aria-expanded is a false statement.
 *   - aria-controls: the author's wins. If the trigger has an aria-controls attribute at mount, of any value, it is
 *     never written or removed. Else it is set to target.id; a target with no id first gets one, `ui-disclosure-<n>`
 *     from a module counter. An id the author wrote on the target is never changed.
 *   - Activation: a click on the trigger calls toggle(event), unless disabled() is true then. It listens for click
 *     and nothing else: a native <button> clicks on Enter and Space by itself; any other trigger needs `press`
 *     (kit/components/shared.js) mounted beside it, which turns those keys into a click. It never prevents the click.
 *     It does not decide what opens: toggle does, and open() then reports it.
 *   - disabled() is read at each click only; it writes no aria-disabled and no tabindex (tabStop and the component do).
 *   - cleanup stops the effect and the listeners, removes aria-expanded, and removes the aria-controls and the target
 *     id it wrote (each only if it still holds the value written). Called a second time, it does nothing.
 * It holds no timer, no observer and no frame.
 */
import { effect, signal } from './signals.js';

let made = 0;

/**
 * @param {HTMLElement} trigger
 * @param {{ target: HTMLElement, open: () => boolean, toggle: (event: MouseEvent) => void, disabled?: () => boolean }} options
 * @returns {() => void}
 */
export function disclosure(trigger, { target, open, toggle, disabled }) {
  const off = new AbortController();
  const tick = signal(0);
  const authorControls = trigger.hasAttribute('aria-controls');
  /** @type {string | null} */
  let madeId = null;
  /** @type {string | null} */
  let wroteControls = null;
  if (!authorControls) {
    if (!target.id) target.id = madeId = `ui-disclosure-${++made}`;
    wroteControls = target.id;
    if (trigger.getAttribute('aria-controls') !== wroteControls) trigger.setAttribute('aria-controls', wroteControls);
  }
  const stop = effect(() => {
    tick.value;
    const expanded = open() ? 'true' : 'false';
    if (trigger.getAttribute('aria-expanded') !== expanded) trigger.setAttribute('aria-expanded', expanded);
  });
  target.addEventListener('toggle', () => { tick.value++; }, off);
  trigger.addEventListener('click', (event) => { if (!disabled?.()) toggle(event); }, off);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    stop();
    off.abort();
    trigger.removeAttribute('aria-expanded');
    if (wroteControls !== null && trigger.getAttribute('aria-controls') === wroteControls) trigger.removeAttribute('aria-controls');
    if (madeId !== null && target.id === madeId) target.removeAttribute('id');
  };
}
