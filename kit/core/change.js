// @ts-check
/**
 * change.js: the change path's event name and where a change came from. It imports nothing.
 * The names follow UI SDK's `@stable` types (vercel-labs/ui, foundation/kernel/details.ts); the code is the kit's own.
 *
 *   BEFORECHANGE              'beforechange': the event a control fires before each new value (UIElement.proposeChange).
 *   withSource(source, run)   runs run() as an interaction made with `source` and returns what it returns. Scopes nest:
 *                             the innermost wins (a pen scope inside an agent scope reads pen), and the outer one is back
 *                             once run() returns or throws. It covers only
 *                             what run() does synchronously: wrap again what an action changes after an `await`.
 *   sourceOf(event?)          the source an event reads as, by itself (no scope):
 *                             - a trusted pointer or mouse event: its pointerType. A trusted click with none reads, in order:
 *                               the source of a trusted click on a label with the same timeStamp (the click a label forwards
 *                               to its control: WebKit gives it detail 0 and no pointerType), the last trusted pointer's type
 *                               when it has a detail, else `virtual` (assistive technology, Enter or Space on a native button);
 *                             - a trusted KeyboardEvent: `keyboard`; a trusted InputEvent: `keyboard`, except a drop
 *                               (`insertFromDrop`, `deleteByDrag`), which reads the last trusted pointer's type (`mouse` if none);
 *                             - an untrusted PointerEvent other than a click, with a pointerType: that type (a script's touch or pen);
 *                             - an event fired while a trusted key or pointer event is still being dispatched: that event's
 *                               source, so the click() that press() makes from Space reads `keyboard`, and a script's click()
 *                               inside a real click's listener reads `mouse`;
 *                             - any other click: `virtual`. That is a script's el.click() or label.click() outside a trusted
 *                               dispatch (in a timer after a real click, too), and a trusted click with no source of its own;
 *                             - anything else: `programmatic`. No event is always `programmatic`, even during a dispatch:
 *                               a handler passes the event it handles.
 *   resolveSource(reason, event?)  the source a change reports: `agent` when the innermost scope is withSource('agent'), whatever else holds;
 *                             else `programmatic` for the reason `imperative`; else the event's source, where a
 *                             `programmatic` one gives way to an enclosing scope; else the scope's source, or `programmatic`.
 *
 * Trusted events are watched by capture listeners on the window, added when this module first runs. "Still being
 * dispatched" is the event's own eventPhase, which the browser sets back to NONE when its dispatch ends.
 *   lastPointerType()         the type of the last trusted pointerdown, as a ChangeSource, or null before any: read-only,
 *                             for a test (a drop reads it, and a mouse-only driver cannot tell it from the fallback).
 * The one place the kit asks what the last input was (L-382); the same capture listeners answer all three:
 *   lastInputType()           the last trusted pointerdown's type (`mouse`, `touch`, `pen`) or the last trusted keydown's (`keyboard`),
 *                             whichever came later; null before either. A script's focus after a press reads the press: ask pressedIn.
 *   pressedIn(el)             true while the task of a trusted pointerdown whose target is `el` or inside it: the focus that press gives
 *                             arrives in the task (a script's focus a task later does not read it).
 *   heldIn(el)                true from a trusted pointerdown on `el` or inside it until that pointer's pointerup or pointercancel.
 */

export const BEFORECHANGE = 'beforechange';

/**
 * How the user caused a change: UI SDK's seven values.
 * @typedef {'mouse' | 'touch' | 'pen' | 'keyboard' | 'virtual' | 'programmatic' | 'agent'} ChangeSource
 */

/**
 * Why a value changed: the words of UI SDK's reason vocabulary that the kit's controls report. The kit has none of its own.
 *   press            a checkbox or a switch pressed
 *   item-press       a radio clicked or Space on it, a select's option picked
 *   list-navigation  a radio group's arrow keys
 *   input-change     typing, paste, drop, composition
 *   step-key         a number's arrow keys, a slider's keys
 *   track-press      a press on a slider's track
 *   drag             a slider dragged
 *   imperative       an action method called by a script or an agent
 * @typedef {'press' | 'item-press' | 'list-navigation' | 'input-change' | 'step-key' | 'track-press' | 'drag' | 'imperative'} ChangeReason
 */

/** @type {ChangeSource | undefined} The source of the enclosing withSource scope. */
let cause;

/** @type {WeakRef<Event> | null} The last trusted key or pointer event seen; it counts only while it is being dispatched. Weak, so it keeps no removed tree alive. */
let active = null;

/** @type {ChangeSource | null} The type of the last trusted pointer press. */
let lastPointer = null;

/** @type {{ timeStamp: number, source: ChangeSource } | null} The last trusted click on a label that had a source of its own. */
let labelClick = null;

/** @type {ChangeSource | null} The type of the last trusted pointer press or key: `keyboard` after a keydown. */
let lastInput = null;

/** @type {Node | null} The target of the trusted pointerdown whose task is still running. */
let pressing = null;

/** @type {Node | null} The target of the trusted pointerdown whose pointer is still down. */
let held = null;

/** @type {WeakMap<Event, ChangeSource>} A click a label forwarded, with the source of the label's click. */
const forwarded = new WeakMap();

/** @returns {ChangeSource | null} */
export const lastPointerType = () => lastPointer;

/** @returns {ChangeSource | null} */
export const lastInputType = () => lastInput;

/** Whether `el` or something in it took a trusted pointerdown in this task. @param {Node} el */
export const pressedIn = (el) => !!pressing && el.contains(pressing);

/** Whether `el` or something in it took a trusted pointerdown whose pointer has not been released. @param {Node} el */
export const heldIn = (el) => !!held && el.contains(held);

/** @param {string} type @returns {ChangeSource} */
const pointerSource = (type) => (type === 'touch' || type === 'pen' || type === 'mouse' ? type : 'mouse');

if (typeof window !== 'undefined') {
  /** @param {Event} event */
  const seen = (event) => {
    if (!event.isTrusted) return;
    if (event.type === 'click') {
      // Read before `active` moves: a forwarded click is told by the stamp of the label's click, whose dispatch has ended.
      if (labelClick && labelClick.timeStamp === event.timeStamp && !trustedSource(event)) forwarded.set(event, labelClick.source);
      const target = /** @type {Element | null} */ (event.target instanceof Element ? event.target : null);
      const own = target?.closest('label') ? trustedSource(event) : null;
      labelClick = own ? { timeStamp: event.timeStamp, source: own } : null;
    }
    active = new WeakRef(event);
    if (event.type === 'pointerdown') {
      if ('pointerType' in event && /** @type {PointerEvent} */ (event).pointerType) lastInput = lastPointer = pointerSource(/** @type {PointerEvent} */ (event).pointerType);
      const target = /** @type {Node | null} */ (event.target instanceof Node ? event.target : null);
      held = pressing = target;
      setTimeout(() => { if (pressing === target) pressing = null; });
    } else if (event.type === 'keydown') lastInput = 'keyboard';
    else if (event.type === 'pointerup' || event.type === 'pointercancel') held = null;
  };
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend']) {
    window.addEventListener(type, seen, { capture: true });
  }
}

/**
 * The source a trusted event reads as, or null if it is not an input event. @param {Event} event @returns {ChangeSource | null}
 */
const trustedSource = (event) => {
  if (typeof KeyboardEvent !== 'undefined' && event instanceof KeyboardEvent) return 'keyboard';
  if (typeof InputEvent !== 'undefined' && event instanceof InputEvent) {
    return event.inputType === 'insertFromDrop' || event.inputType === 'deleteByDrag' ? lastPointer ?? 'mouse' : 'keyboard';
  }
  if (typeof TouchEvent !== 'undefined' && event instanceof TouchEvent) return 'touch';
  if (event instanceof MouseEvent) {
    const type = /** @type {PointerEvent} */ (event).pointerType;
    if (type) return pointerSource(type);
    if (event.type !== 'click') return lastPointer ?? 'mouse';
    const label = forwarded.get(event);
    if (label) return label;
    return event.detail > 0 ? lastPointer ?? 'mouse' : null;
  }
  return null;
};

/** @param {Event} [event] @returns {ChangeSource} */
export function sourceOf(event) {
  if (event?.isTrusted) {
    const own = trustedSource(event);
    if (own) return own;
  } else if (event && event.type !== 'click' && typeof PointerEvent !== 'undefined' && event instanceof PointerEvent && event.pointerType) {
    return pointerSource(event.pointerType);
  }
  if (!event) return 'programmatic';
  const outer = active?.deref();
  if (outer && outer !== event && outer.eventPhase !== Event.NONE) return trustedSource(outer) ?? 'virtual';
  if (event.type === 'click') return 'virtual';
  return 'programmatic';
}

/** @param {string} reason @param {Event} [event] @returns {ChangeSource} */
export function resolveSource(reason, event) {
  if (cause === 'agent') return cause;
  if (reason === 'imperative') return 'programmatic';
  if (event) {
    const source = sourceOf(event);
    return source === 'programmatic' && cause ? cause : source;
  }
  return cause ?? 'programmatic';
}

/** @template T @param {ChangeSource | undefined} source @param {() => T} run @returns {T} */
export function withSource(source, run) {
  const outer = cause;
  cause = source;
  try {
    return run();
  } finally {
    cause = outer;
  }
}
