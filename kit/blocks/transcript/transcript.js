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
 *   `busy`     a reply is being written: the last direct child of the feed has aria-busy="true", the log has none (a busy log is not read). It moves to a turn added meanwhile; the block
 *              clears the mark it wrote, and one the page wrote on that turn too.
 *   `end(outcome)`  "done", "stopped" or "failed": busy is cleared; on stopped or failed a visually hidden status ("Stopped", "Failed") ends the turn that was busy; `end` fires, bubbling, detail { outcome }.
 *   Jump       shown (its `hidden` removed) only while the feed is not following and the box it follows has content past its view; a press scrolls that box to its end at once, which
 *              the list sees as the reader's return, so it follows again. The box is the list's rule (list.manifest.ts): its own, else the nearest ancestor that scrolls, else the page.
 *   Focus      the block never moves it, except that a press of the jump button by key (a click with no pointer: detail 0), which hides the button that holds focus, moves it to the first control after the block that a Tab reaches
 *              (the page's composer), where the person can continue; a press by pointer leaves it where the pointer put it. Never into the feed: focus there stops the list following.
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
  /** The turn this block gave aria-busy, and the one `end` marks. @type {Element | null} */ #marked = null;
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

  /** aria-busy on the last child of the feed while busy, and on no other; only this block's own write is taken back. @param {boolean} busy */
  #markBusy(busy) {
    const feed = this.#feed;
    const last = busy ? feed?.lastElementChild ?? null : null;
    if (this.#marked && this.#marked !== last) { this.#marked.removeAttribute('aria-busy'); this.#marked = null; }
    if (last && last.getAttribute('aria-busy') !== 'true') last.setAttribute('aria-busy', 'true');
    if (last) this.#marked = last;
  }

  /** Ends the reply: busy is cleared, a stopped or failed one gets its status, `end` fires. @param {'done' | 'stopped' | 'failed'} outcome */
  end(outcome) {
    if (!OUTCOMES.includes(outcome)) throw new TypeError(`block-transcript: end() takes "done", "stopped" or "failed", not ${JSON.stringify(outcome)}`);
    const turn = this.#marked ?? this.#feed?.lastElementChild ?? null;
    this.busy = false;
    this.#markBusy(false);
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
    this.use(() => () => { for (const stop of this.#stops.values()) stop(); this.#stops.clear(); });
    this.effect(() => { const busy = this.busy; this.state('busy', busy); untracked(() => this.#markBusy(busy)); });
    // A turn added while busy takes aria-busy from the one before.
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
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const jump = this.#jump, target = event.target instanceof Element ? event.target : null;
      if (!jump || !target || !jump.contains(target) || jump.matches('[disabled], [aria-disabled="true"]')) return;
      const f = this.#feed;
      if (!f) return;
      const box = this.#box(f);
      // A press by key hides the button that holds focus: focus goes on to the first control after the block (the page's composer), where the person can continue.
      const next = event.detail === 0 && this.ownerDocument.activeElement === jump ? this.#next() : null;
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
