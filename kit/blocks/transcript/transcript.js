// @ts-check
/**
 * transcript.js: BlockTranscript, the class of <block-transcript>. Importing it registers nothing; transcript.define.js does.
 *
 *   <block-transcript>
 *     <ui-list data-part="feed" follow aria-label="Conversation">
 *       <article class="turn" data-from="person" aria-label="You said"><div data-part="body"><p>…</p></div></article>
 *       <article class="turn" data-from="agent" aria-label="Assistant said">…</article>
 *     </ui-list>
 *     <ui-button data-part="jump" hidden><ui-icon name="arrow-down"></ui-icon>Jump to latest</ui-button>
 *   </block-transcript>
 *
 * The page writes the feed (a `ui-list follow` of `article.turn`s) and the jump button; the block wires them and draws one thing, the status that ends a stopped or failed reply.
 *   Feed       the block gives it role="log", aria-live="polite" and aria-relevant="additions text" and `follow`, each only where the page wrote none: a turn added is read, and so is
 *              text written into a turn (D158). The name is the page's, an aria-label on the feed (the log is the feed, not the block).
 *   `busy`     a reply is being written: the block remembers the last direct child of the feed as the turn being written, and moves it to a turn added meanwhile. It writes no aria-busy
 *              (D158: a busy turn or log can make a screen reader hold its changes until the end, and the streamed words are to be read); a page tells a person or a script that a reply runs
 *              by the `busy` attribute, the `:state(busy)` state and the `end` event.
 *   `end(outcome)`  "done", "stopped" or "failed": busy is cleared; on stopped or failed a visually hidden status ("Stopped", "Failed") ends the turn that was busy, and none when no turn was
 *              (a call with nothing being written marks nothing); `end` fires, bubbling, detail { outcome }.
 *   Jump       shown (its `hidden` removed) only while the feed is not following and the box it follows has content past its view; a press scrolls that box to its end at once, which
 *              the list sees as the reader's return, so it follows again. The box is the list's rule (list.manifest.ts): its own, else the nearest ancestor that scrolls, else the page.
 *   Focus      the block never moves it, except that a press of the jump button, which hides the button that holds focus, returns it: a press by key (a click with no pointer: detail 0) moves it to the
 *              first control after the block that a Tab reaches (the page's composer); a press by pointer returns it to the control that had it before the press (none, when none had it), or, when that was in the
 *              block or is gone, to the same control after the block. Never into the feed: focus there stops the list following.
 * States: `busy`, `away` (the jump button is shown).
 */
import { UIElement } from '../../core/element.js';
import { signal, untracked } from '../../core/signals.js';
import { fit } from '../../core/fit.js';
import { mount } from '../../core/jsx.js';
import { Status } from './transcript.view.js';

const OUTCOMES = ['done', 'stopped', 'failed'];

export class BlockTranscript extends UIElement {
  static props = { busy: Boolean };
  static phrases = { stopped: 'Stopped', failed: 'Failed' };

  /** Bumped by a scroll or a focus move: the fit reads again. */
  #tick = signal(0);
  /** The turn being written, the one `end` marks: the last turn while busy, kept when the page clears busy until `end` takes it. Nothing is written on it. @type {Element | null} */ #marked = null;
  /** The control that held focus when a pointer press began on the jump button, or null. @type {Element | null} */ #before = null;
  /** The frame a read is waiting for, or null. @type {Promise<undefined> | null} */ #waiting = null;
  /** Stops of the statuses mounted, by turn. @type {Map<Element, () => void>} */ #stops = new Map();

  get #feed() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="feed"]')); }
  get #jump() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="jump"]')); }

  /** The first control after the block in document order that a Tab reaches, drawn and enabled, or null. @returns {HTMLElement | null} */
  #next() {
    const found = this.ownerDocument.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]');
    for (const el of found) {
      if (!(this.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) || this.contains(el)) continue;
      const e = /** @type {HTMLElement} */ (el);
      if (e.tabIndex < 0 || e.matches(':disabled, [disabled], [aria-disabled="true"], [inert], [inert] *') || !e.checkVisibility()) continue;
      return e;
    }
    return null;
  }

  /** Bumps the tick in the next frame (on a task while the document is hidden), once for all the triggers heard before it; `settled` waits for it. */
  #later() {
    if (this.#waiting) return;
    this.#waiting = new Promise((resolve) => {
      const run = () => { this.#waiting = null; this.#tick.value++; resolve(undefined); };
      if (this.ownerDocument.hidden) setTimeout(run); else requestAnimationFrame(run);
    });
    this.hold(this.#waiting);
  }

  /** The box the feed follows (the list's own rule, kit/components/list/list.manifest.ts). @param {HTMLElement} feed @returns {Element} */
  #box(feed) {
    const st = getComputedStyle(feed);
    const own = feed.scrollHeight - feed.clientHeight > 0 || st.maxBlockSize !== 'none';
    if (own) return feed;
    for (let p = feed.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (/^(auto|scroll|overlay)$/.test(getComputedStyle(p).overflowY)) return p;
    }
    return document.scrollingElement ?? document.documentElement;
  }

  /** While busy, the turn being written is the last child of the feed; a page that clears busy leaves it for `end`. @param {boolean} busy */
  #markBusy(busy) {
    if (busy) this.#marked = this.#feed?.lastElementChild ?? null;
  }

  /** Ends the reply: busy is cleared, a stopped or failed one gets its status, `end` fires. @param {'done' | 'stopped' | 'failed'} outcome */
  end(outcome) {
    if (!OUTCOMES.includes(outcome)) throw new TypeError(`block-transcript: end() takes "done", "stopped" or "failed", not ${JSON.stringify(outcome)}`);
    const turn = this.#marked?.isConnected && this.#feed?.contains(this.#marked) ? this.#marked : null;
    this.busy = false;
    this.#marked = null;
    if (turn) {
      this.#stops.get(turn)?.();
      this.#stops.delete(turn);
      if (outcome !== 'done') {
        const from = this.ownerDocument.createDocumentFragment();
        const stop = mount(Status({ text: this.phrase(outcome) }), from);
        (turn.querySelector(':scope > [data-part="body"]') ?? turn).append(from);
        this.#stops.set(turn, stop);
      }
    }
    this.dispatchEvent(new CustomEvent('end', { bubbles: true, detail: { outcome } }));
  }

  connected() {
    const feed = this.#feed;
    if (feed) {
      if (!feed.hasAttribute('role')) feed.setAttribute('role', 'log');
      if (!feed.hasAttribute('aria-live')) feed.setAttribute('aria-live', 'polite');
      if (!feed.hasAttribute('aria-relevant')) feed.setAttribute('aria-relevant', 'additions text');
      if (!feed.hasAttribute('follow')) feed.setAttribute('follow', '');
    }
    // The statuses are static nodes in the turns: they stay in the DOM across a disconnect, and nothing of theirs runs to stop (the map holds each one's stop for the next `end`).
    this.effect(() => { const busy = this.busy; this.state('busy', busy); untracked(() => this.#markBusy(busy)); });
    // A turn added while busy is the one being written.
    this.effect(() => {
      const f = this.#feed;
      if (!f) return undefined;
      const watch = new MutationObserver(() => this.#markBusy(this.busy));
      watch.observe(f, { childList: true });
      return () => watch.disconnect();
    });
    // Each scroll in the page (a scroll does not bubble: captured), and focus into or out of the feed, which stops or resumes the list's following.
    // Read in the frame after, not at once: the list takes the same scroll or focus move in a listener of its own, and its `following` is final only after it.
    const bump = () => this.#later();
    this.listen(document, 'scroll', bump, { capture: true, passive: true });
    this.listen(this, 'focusin', bump);
    this.listen(this, 'focusout', bump);
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const jump = this.#jump, target = event.target instanceof Element ? event.target : null;
      const held = this.ownerDocument.activeElement;
      this.#before = jump && target && jump.contains(target) && held && held !== jump ? held : null;
    }, { capture: true });
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const jump = this.#jump, target = event.target instanceof Element ? event.target : null;
      if (!jump || !target || !jump.contains(target) || jump.matches('[disabled], [aria-disabled="true"]')) return;
      const f = this.#feed;
      if (!f) return;
      const box = this.#box(f);
      // A press hides the button that holds focus: focus goes back to the control that had it before a press by pointer (not one in the feed), else on to the first control after the block
      // (the page's composer), where the person can continue.
      const held = this.#before; this.#before = null;
      const nothing = event.detail !== 0 && (!held || held === this.ownerDocument.body || held === this.ownerDocument.documentElement);
      const back = event.detail !== 0 && held instanceof HTMLElement && !nothing && held.isConnected && !this.contains(held) && !held.matches(':disabled, [inert], [inert] *') && held.checkVisibility() ? held : null;
      const next = this.ownerDocument.activeElement !== jump || nothing ? null : back ?? this.#next();
      box.scrollTo({ top: box.scrollHeight, behavior: 'instant' });
      next?.focus({ preventScroll: true });
      bump();
    });
    this.use(fit, {
      observe: () => { const f = this.#feed; return f ? [f] : []; },
      when: () => this.#tick.value,
      // The list decides `following` in its own fit: this one reads it once the list is defined and has settled (a feed not yet upgraded has no `settled`, and its states are not yet written).
      neutral: async () => {
        const f = this.#feed;
        if (f?.localName.includes('-')) await customElements.whenDefined(f.localName);
        await /** @type {any} */ (f)?.settled;
      },
      read: () => {
        const f = this.#feed;
        if (!f) return undefined;
        const box = this.#box(f);
        const room = box.scrollHeight - box.clientHeight - box.scrollTop;
        return !f.matches(':state(following)') && room > 0.5;
      },
      write: (/** @type {boolean} */ away) => {
        const jump = this.#jump;
        if (jump && jump.hidden !== !away) jump.hidden = !away;
        this.state('away', away);
      },
    });
  }
}
