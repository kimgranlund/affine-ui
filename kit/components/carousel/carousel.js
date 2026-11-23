// @ts-check
/**
 * <ui-carousel aria-label="Photos" value="b">
 *   <div data-part="slides"><figure value="a">…</figure><figure value="b">…</figure></div>
 * </ui-carousel>
 * The WAI-ARIA tabbed carousel (APG, Carousel) with no automatic rotation. The author's slides are the direct children of one
 * [data-part=slides] child, laid out by scroll-snap; the element creates three parts after it, in this order: `prev`, `picker`
 * (a tablist, one span with role tab per drawn slide; the picks are no parts) and `next`. The element is a group with aria-roledescription "carousel", named by
 * the author's aria-label; the slides part carries aria-live="polite" (unless the author wrote one) and tabindex -1, so a browser
 * does not make the scroller a tab stop of its own.
 *
 * A slide is named by its `value` attribute, else its 1-based position among the slides part's children (drawn or not). A slide
 * is drawn when neither it nor the slides part is `hidden` or display: none, and it is not visibility: hidden; only drawn slides
 * are shown, picked, reached by prev, next or a key, or scrolled to. The selected slide: the drawn slide whose value is `value`,
 * else the first drawn; `value` reads it, and what was written is kept for a slide that later matches. A slide added, removed,
 * hidden or revalued after connect moves the selection by the same rule, silently. A hide by a stylesheet changes no attribute
 * and is seen at the next change or key. A slide that is not selected is `inert` (the kit sets it, and takes it off again only
 * where it set it), so nothing inside it takes Tab; a selected one is the author's own.
 * Each slide gets role tabpanel and aria-roledescription "slide" where it has none, and the aria-label "Slide N" where it has no
 * aria-label or aria-labelledby of its own (N its place among the drawn; the kit rewrites only a label it wrote). A pick is named as its slide is.
 *
 * The change path, key `value` (UIElement.proposeChange): prev, next and a click on a pick, reason `item-press` (Enter and Space
 * on a focused part are a click: `press`); Left and Right on the picker, Home and End, reason `list-navigation` (roving, focus
 * mode, one tab stop: the selected pick; Left and Right swap under direction: rtl); a hand scroll that settles on another slide,
 * reason `drag`, with the scroll event that settled it; select(value) and setValue(value or label), reason `imperative`. A
 * refusal leaves the value, and a refused scroll is scrolled back. A property write fires nothing. Prev and next stop at the ends:
 * they read aria-disabled there, stay focusable and do nothing.
 * Scrolling: the selected slide is brought to the inline start of the slides part (by rects, so it holds under rtl), at once on
 * connect and on a resize, and by a smooth scroll after a change unless the page prefers reduced motion. While one is under way
 * `settled` waits for it (a hold, which a scroll end, a stop short of the target, or 1.5 s ends) and a settle that is not at the
 * target is ignored, so quick presses give one change each. A scroll that settles with no scroll of ours under way is the
 * person's: the nearest slide to the inline start becomes the value. A settle is the `scrollend` event, or, where an engine has
 * none, 120 ms after the last `scroll`.
 * While disabled it has no tab stop, nothing moves or selects, and the slides do not scroll by hand.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { roving } from '../../core/roving.js';
import { press, tabStop } from '../shared.js';
import { CARET_RIGHT } from '../icon/marks.js';

let made = 0;
/** How long a scroll of ours may stay unsettled (ms), and the quiet after the last scroll event in an engine with no scrollend. */
const CAP = 1500, QUIET = 120;
/** Parts and picks already given `press`. @type {WeakSet<Element>} */
const pressed = new WeakSet();

/** Sets or removes an attribute, only when it differs. @param {Element} el @param {string} name @param {string | null} value */
const attr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};
/** Whether the page prefers reduced motion: read at each scroll, the one line a test flips. */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export class UICarousel extends UIElement {
  static role = 'group';
  static props = { value: String, disabled: Boolean };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'carousel', key: 'value', state: Object.freeze(['disabled']), actions: Object.freeze(['setValue', 'select']), items: 'items' });
  static parts = {
    prev: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button', 'aria-label': 'Previous slide' } },
    picker: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'tablist', 'aria-label': 'Slides' } },
    next: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { role: 'button', 'aria-label': 'Next slide' } },
  };

  /** Bumped by the observers: slides added, removed, hidden, revalued, or the slides part replaced. */
  #tick = signal(0);
  /** A scroll of ours under way: the slide it goes to and what ends it. @type {{ target: HTMLElement, end: () => void } | null} */
  #moving = null;

  /** @returns {HTMLElement | null} */
  get slidesPart() { return this.querySelector(':scope > [data-part="slides"]'); }

  /** Every slide, drawn or not. @returns {HTMLElement[]} */
  #all() { this.#tick.value; return /** @type {HTMLElement[]} */ ([...(this.slidesPart?.children ?? [])]); }

  /** A slide's value: its attribute, else its 1-based place among the children. @param {HTMLElement} slide */
  #valueOf(slide) { return slide.getAttribute('value') ?? String(this.#all().indexOf(slide) + 1); }

  /** The slides a person can reach: not hidden, not display: none, not visibility: hidden, nor the slides part. @returns {HTMLElement[]} */
  #drawn() {
    return this.#all().filter((s) => {
      for (let e = /** @type {HTMLElement | null} */ (s); e && e !== this; e = e.parentElement) if (e.hasAttribute('hidden') || getComputedStyle(e).display === 'none') return false;
      return getComputedStyle(s).visibility === 'visible';
    });
  }

  /** The selected slide, by the rule in the header. Reads signals. @returns {HTMLElement | null} */
  #selected() {
    const raw = this.prop('value').value, on = this.#drawn();
    return on.find((s) => this.#valueOf(s) === raw) ?? on[0] ?? null;
  }

  get value() { const s = this.#selected(); return s ? this.#valueOf(s) : this.prop('value').value; }
  set value(value) { this._write('value', value); }

  /** The slides, for an agent: [{ value, label }], drawn ones only. */
  items() { return this.#drawn().map((s, i) => ({ value: this.#valueOf(s), label: s.hasAttribute('aria-label') ? /** @type {string} */ (s.getAttribute('aria-label')) : `Slide ${i + 1}` })); }

  /** An action: selects the drawn slide with this value, reason `imperative`. @param {string} value @returns {boolean} True if the value changed. */
  select(value) {
    if (/** @type {any} */ (this).disabled || !this.#drawn().some((s) => this.#valueOf(s) === String(value))) return false;
    return this.proposeChange('value', String(value), { reason: 'imperative' });
  }

  /** An action: selects the drawn slide whose value, or else whose label, is this. @param {string} valueOrLabel @returns {boolean} True if the value changed. */
  setValue(valueOrLabel) {
    const text = String(valueOrLabel), hit = this.items().find((i) => i.value === text) ?? this.items().find((i) => i.label === text);
    return hit ? this.select(hit.value) : false;
  }

  /** How far the slide's inline-start edge is from the slides part's, in pixels, by rects (under rtl too). @param {HTMLElement} part @param {HTMLElement} slide */
  #offset(part, slide) {
    const b = part.getBoundingClientRect(), r = slide.getBoundingClientRect(), left = b.left + part.clientLeft;
    return getComputedStyle(part).direction === 'rtl' ? r.right - (left + part.clientWidth) : r.left - left;
  }

  /** Ends the scroll of ours that is under way, if any. */
  #stop() { const m = this.#moving; this.#moving = null; m?.end(); }

  /** Brings a slide to the inline start of the slides part: at once, or smoothly unless reduced motion; `settled` waits for a smooth one. @param {HTMLElement | null} slide @param {boolean} [now] */
  #go(slide, now = false) {
    const part = this.slidesPart;
    this.#stop();
    if (!part || !slide) return;
    const dx = this.#offset(part, slide);
    if (Math.abs(dx) < 1) return;
    if (now || reduced()) { part.scrollBy({ left: dx, behavior: 'instant' }); return; }
    let end = () => {};
    const done = new Promise((resolve) => { end = () => { clearTimeout(timer); resolve(undefined); }; });
    const timer = setTimeout(() => { if (this.#moving?.end === end) { this.#moving = null; end(); this.#settle(null); } else end(); }, CAP);
    this.#moving = { target: slide, end };
    this.hold(done);
    part.scrollBy({ left: dx, behavior: 'smooth' });
  }

  /**
   * A scroll of the slides part has settled. One of ours ends when it is at its target (an earlier one cut short by a newer is not); otherwise it
   * is the person's, and the nearest slide proposes itself, or is scrolled back to the selected one when refused or disabled. @param {Event | null} event
   */
  #settle(event) {
    const part = this.slidesPart;
    if (!part) return;
    if (this.#moving) { if (Math.abs(this.#offset(part, this.#moving.target)) < 1) this.#stop(); return; }
    const on = this.#drawn(), now = this.#selected();
    let near = null, best = Infinity;
    for (const s of on) { const d = Math.abs(this.#offset(part, s)); if (d < best) { best = d; near = s; } }
    if (!near || near === now) return;
    const self = /** @type {any} */ (this);
    if (self.disabled || !this.proposeChange('value', this.#valueOf(near), { reason: 'drag', ...(event ? { event } : {}) })) this.#go(this.#selected());
  }

  connected() {
    const self = /** @type {any} */ (this);
    const first = { done: false };

    this.internals.ariaRoleDescription = 'carousel';
    const parts = {
      prev: /** @type {HTMLElement} */ (this.ensurePart('prev')), picker: /** @type {HTMLElement} */ (this.ensurePart('picker')), next: /** @type {HTMLElement} */ (this.ensurePart('next')),
    };
    // An author's own part keeps their words; it gets only the role it needs.
    attr(parts.prev, 'role', parts.prev.getAttribute('role') ?? 'button');
    attr(parts.next, 'role', parts.next.getAttribute('role') ?? 'button');
    attr(parts.picker, 'role', parts.picker.getAttribute('role') ?? 'tablist');
    for (const p of [parts.prev, parts.next]) {
      if (!p.querySelector('svg')) p.innerHTML = `<svg viewBox="0 0 256 256"><path d="${CARET_RIGHT}"></path></svg>`;
    }

    // The slides part may arrive after connect or be replaced: the observers bump the tick, the effects below follow it.
    this.use((/** @type {HTMLElement} */ root) => {
      const watch = new MutationObserver(() => { this.#tick.value++; });
      watch.observe(root, { childList: true });
      let part = this.slidesPart;
      const inner = new MutationObserver(() => { this.#tick.value++; });
      const attach = () => { inner.disconnect(); part = this.slidesPart; if (part) inner.observe(part, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'value', 'style', 'class', 'aria-label', 'data-part'] }); };
      attach();
      const swap = new MutationObserver(() => { if (this.slidesPart !== part) attach(); });
      swap.observe(root, { childList: true });
      return () => { watch.disconnect(); inner.disconnect(); swap.disconnect(); };
    });

    const selected = this.computed(() => this.#selected());
    const off = this.computed(() => !!self.disabled);
    this.effect(() => { this.state('disabled', off.value); });

    // The slides part: live, not a tab stop of its own.
    this.effect(() => {
      const part = (this.#tick.value, this.slidesPart);
      if (!part) return;
      if (!part.hasAttribute('aria-live')) part.setAttribute('aria-live', 'polite');
      if (!part.hasAttribute('tabindex')) part.setAttribute('tabindex', '-1');
    });

    /** The label the author gave a slide: its aria-label, unless the kit wrote it. @param {HTMLElement} slide */
    const authored = (slide) => (named.has(slide) ? null : slide.getAttribute('aria-label'));
    const named = new WeakSet();
    const picks = () => /** @type {HTMLElement[]} */ ([...parts.picker.querySelectorAll(':scope > [role="tab"]')]);
    // Every slide has an id, for the pick's aria-controls.
    this.effect(() => { for (const slide of this.#all()) if (!slide.id) slide.id = `ui-carousel-slide-${++made}`; });
    // The picker: one pick per drawn slide, reconciled in place so a focused pick keeps focus.
    this.effect(() => {
      const on = this.#drawn(), s = selected.value, now = picks();
      while (now.length < on.length) {
        const pick = document.createElement('span');
        pick.setAttribute('role', 'tab'); pick.id = `ui-carousel-pick-${++made}`;
        parts.picker.append(pick); now.push(pick);
      }
      while (now.length > on.length) now.pop()?.remove();
      now.forEach((pick, i) => {
        attr(pick, 'aria-controls', on[i].id || null);
        attr(pick, 'aria-label', authored(on[i]) ?? `Slide ${i + 1}`);
        attr(pick, 'aria-selected', String(on[i] === s));
        attr(pick, 'aria-disabled', off.value ? 'true' : null);
        if (!pressed.has(pick)) { pressed.add(pick); press(pick, { disabled: () => off.value }); }
      });
    });

    // Slides: ids, roles, names, and inert for every one that is not selected (only where the kit set it).
    const mine = new WeakSet();
    this.effect(() => {
      const on = this.#drawn(), s = selected.value;
      for (const slide of this.#all()) {
        if (!slide.hasAttribute('role')) slide.setAttribute('role', 'tabpanel');
        if (!slide.hasAttribute('aria-roledescription')) slide.setAttribute('aria-roledescription', 'slide');
        const want = slide !== s;
        if (want && !slide.inert) { slide.inert = true; mine.add(slide); }
        else if (!want && mine.has(slide)) { slide.inert = false; mine.delete(slide); }
        // A slide with no name of its own is named as its pick is: aria-label "Slide N", N its place among the drawn.
        const i = on.indexOf(slide);
        if (i >= 0 && !slide.hasAttribute('aria-labelledby') && (named.has(slide) || !slide.hasAttribute('aria-label'))) { attr(slide, 'aria-label', `Slide ${i + 1}`); named.add(slide); }
        else if (i < 0 && named.has(slide)) { slide.removeAttribute('aria-label'); named.delete(slide); }
      }
    });

    // The ends: prev and next read aria-disabled there, and stay focusable. Disabled: no tab stop.
    const index = () => this.#drawn().indexOf(/** @type {HTMLElement} */ (selected.value));
    this.effect(() => {
      const i = index(), n = this.#drawn().length;
      attr(parts.prev, 'aria-disabled', off.value || i <= 0 ? 'true' : null);
      attr(parts.next, 'aria-disabled', off.value || i < 0 || i >= n - 1 ? 'true' : null);
      tabStop(parts.prev, off.value); tabStop(parts.next, off.value);
    });
    for (const p of [parts.prev, parts.next]) if (!pressed.has(p)) { pressed.add(p); press(p, { disabled: () => off.value || p.getAttribute('aria-disabled') === 'true' }); }

    // Every way the selected slide changes brings it to the start of the slides part; the first time, and a resize, at once.
    this.effect(() => { const s = selected.value; this.#go(s, !first.done); first.done = true; });
    this.use((/** @type {HTMLElement} */ root) => {
      const resize = new ResizeObserver(() => { if (!this.#moving) this.#go(selected.value, true); });
      const watch = () => { resize.disconnect(); const part = this.slidesPart; if (part) resize.observe(part); };
      watch();
      const swap = new MutationObserver(watch);
      swap.observe(root, { childList: true });
      return () => { resize.disconnect(); swap.disconnect(); this.#stop(); };
    });

    // A scroll that settles: scrollend, or the quiet after the last scroll where an engine has none.
    let quiet = 0;
    this.listen(this, 'scrollend', (/** @type {Event} */ event) => { if (event.target === this.slidesPart) this.#settle(event); }, { capture: true });
    if (!('onscrollend' in window)) {
      this.listen(this, 'scroll', (/** @type {Event} */ event) => {
        if (event.target !== this.slidesPart) return;
        clearTimeout(quiet); quiet = window.setTimeout(() => this.#settle(event), QUIET);
      }, { capture: true });
      this.effect(() => () => clearTimeout(quiet));
    }

    /** Proposes the drawn slide `d` places from the selected one; false at an end. @param {number} d @param {Event} event */
    const step = (d, event) => {
      const on = this.#drawn(), target = on[on.indexOf(/** @type {HTMLElement} */ (selected.value)) + d];
      return !!target && !off.value && this.proposeChange('value', this.#valueOf(target), { reason: 'item-press', event });
    };
    /** The prev or next control, or the pick, an event is on, or null. @param {Event} event @returns {HTMLElement | null} */
    const hit = (event) => {
      const t = /** @type {HTMLElement | null} */ (/** @type {Element} */ (event.target).closest?.('[role="tab"], [data-part="prev"], [data-part="next"]') ?? null);
      return t && (t === parts.prev || t === parts.next || t.parentElement === parts.picker) ? t : null;
    };
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const t = hit(event);
      if (!t || off.value) return;
      if (t === parts.prev) step(-1, event);
      else if (t === parts.next) step(1, event);
      else {
        const slide = this.#drawn()[picks().indexOf(t)];
        if (slide) this.proposeChange('value', this.#valueOf(slide), { reason: 'item-press', event });
      }
    });
    // A press focuses a pick or a control without the browser's scroll, and never when disabled.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const t = hit(event);
      if (!t || event.button !== 0) return;
      event.preventDefault();
      if (!off.value) t.focus({ preventScroll: true });
    });

    this.use(roving, {
      items: () => picks().slice(0, this.#drawn().length),
      orientation: 'horizontal', wrap: false, page: 0,
      disabled: () => off.value,
      active: { get: () => picks()[this.#drawn().indexOf(/** @type {HTMLElement} */ (selected.value))] ?? null },
      onMove: (/** @type {HTMLElement} */ pick, /** @type {KeyboardEvent} */ event) => {
        const slide = this.#drawn()[picks().indexOf(pick)];
        if (slide) this.proposeChange('value', this.#valueOf(slide), { reason: 'list-navigation', event });
      },
    });
  }
}
