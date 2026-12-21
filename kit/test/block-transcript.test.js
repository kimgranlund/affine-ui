// Tests of <block-transcript> (kit/blocks/transcript): a following live log of turns and a jump to the latest. The document is the scrolling box (D164).
// Trusted presses through drive(). Every fixture sits in a scope with a button before and one after it, so a focus that lands elsewhere shows. A test loads its own CSS.
import '../blocks/transcript/transcript.define.js';
import { eq, test, mount, drive, wait, mid, until } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/list/list.css', '../components/button/button.css', '../components/icon/icon.css', '../components/avatar/avatar.css', '../components/spinner/spinner.css', '../patterns/turn/turn.css', '../patterns/prose/prose.css', '../patterns/trace/trace.css', '../blocks/transcript/transcript.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const page = () => /** @type {HTMLElement} */ (document.scrollingElement);
const pageMax = () => page().scrollHeight - page().clientHeight;
const pageEnd = () => page().scrollTop >= pageMax() - 1;
const task = () => new Promise((r) => setTimeout(r));
const near = (a, b, what, tol = 0.02) => { if (!(Math.abs(a - b) <= tol)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const turn = (i, from = i % 2 ? 'agent' : 'person', inner = '') => `<article class="turn" data-from="${from}" aria-label="${from === 'agent' ? 'Assistant said' : 'You said'}" style="min-block-size:60px"><div data-part="body"><p>Message ${i}</p>${inner}</div></article>`;
const OLD = '<ui-button id="old" variant="quiet" size="sm">Copy</ui-button>';
const JUMP = '<ui-button data-part="jump" id="jump" hidden><ui-icon name="arrow-down"></ui-icon>Jump to latest</ui-button>';
/** A block of `n` turns (the first holds a button) between two buttons; the page is scrolled to its end, and the log is followed. */
const fixture = async ({ n = 40, size = 14, attrs = '', feedAttrs = ' follow aria-label="Conversation"', jump = JUMP, style = '' } = {}) => {
  const flips = [];
  const watch = new MutationObserver((records) => { for (const r of records) if (r.target.getAttribute?.('data-part') === 'jump') flips.push(r.target.hidden); });
  watch.observe(document.getElementById('stage'), { attributes: true, attributeFilter: ['hidden'], subtree: true });
  const w = await mount(`<div class="scope" style="font-size:${size}px;${style}"><button type="button" id="before">Before</button><block-transcript id="bt"${attrs}><ui-list data-part="feed" id="feed"${feedAttrs}>${Array.from({ length: n }, (_, i) => turn(i, undefined, i === 0 ? OLD : '')).join('')}</ui-list>${jump}</block-transcript><button type="button" id="after">After</button></div>`);
  const f = { w, bt: w.querySelector('#bt'), feed: w.querySelector('#feed'), jump: w.querySelector('#jump'), ends: [], flips, watch };
  f.bt.addEventListener('end', (e) => f.ends.push(e.detail.outcome));
  await settled(); await wait(0); await f.feed?.settled; await settled();
  return f;
};
const add = async (f, k = 1, from = 'agent') => { for (let i = 0; i < k; i++) { f.feed.insertAdjacentHTML('beforeend', turn(f.feed.children.length, from)); await task(); await f.feed.settled; } await f.bt.settled; };
const following = (f) => f.feed.matches(':state(following)');
const turns = (f) => [...f.feed.children];
const busyOf = (f) => turns(f).map((t, i) => (t.getAttribute('aria-busy') === 'true' ? i : -1)).filter((i) => i >= 0);
const reset = () => { window.scrollTo(0, 0); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settled(); };
const statusOf = (turnEl) => [...turnEl.querySelectorAll('[data-part="status"]')];
const jumpShown = (f) => !f.jump.hidden && f.jump.checkVisibility();

await test('block-transcript: following: a feed at its end that gets a new turn stays at the end, the document is the scrolling box', async () => {
  const f = await fixture();
  eq(await until(() => pageEnd() && following(f) && !jumpShown(f)), true, 'at mount: the page is at its end, the list follows, no jump');
  eq([pageMax() > 0, f.feed.scrollTop], [true, 0], 'the page scrolls, the list does not');
  for (let i = 0; i < 5; i++) {
    const before = page().scrollTop;
    await add(f);
    if (!pageEnd() || page().scrollTop <= before) throw new Error(`after turn ${i + 1}: the page's scrollTop is ${before} -> ${page().scrollTop} of ${pageMax()}`);
  }
  eq([pageEnd(), following(f), jumpShown(f), f.bt.matches(':state(away)'), f.flips], [true, true, false, false, []], 'still at the end, following, no jump, and its `hidden` never changed from mount on: it never flickered on');
  // Room after the view while the list follows (content after the feed grew: a composer; two frames and more after the last turn, so the first observer deliveries are over), then a one pixel scroll up,
  // within the list's two pixels of the end: the list still follows and scrolls back, and the button, with room after the view for a moment, is never shown: its `hidden` is not written.
  await wait(300); await f.bt.settled;
  f.w.style.paddingBottom = '600px';
  await wait(300); await f.bt.settled;
  window.scrollBy(0, -1);
  await wait(300); await f.bt.settled;
  eq([pageEnd(), following(f), jumpShown(f), f.flips], [true, true, false, []], `room after the view while the list follows: the list is back at the end and the button never shown (top ${page().scrollTop} of ${pageMax()})`);
  reset();
});

await test('block-transcript: the jump: after a scroll up it shows and is named; a press reaches the end, following resumes, and the button leaves the tree', async () => {
  const f = await fixture();
  window.scrollTo(0, 0);
  eq(await until(() => jumpShown(f)), true, 'after a scroll up the jump button is shown');
  eq([f.jump.hidden, f.bt.matches(':state(away)'), following(f), f.jump.textContent.trim(), f.jump.getAttribute('aria-hidden')], [false, true, false, 'Jump to latest', null], 'shown, named by its text, not hidden from the tree');
  await add(f, 2);
  eq([jumpShown(f), pageEnd(), following(f)], [true, false, false], 'a turn added while away: still shown, the page not moved to the end');
  await click(f.jump);
  eq(await until(() => pageEnd() && !jumpShown(f) && following(f)), true, 'a press reaches the end, hides the button and the list follows again');
  eq(document.activeElement?.id !== 'after' && !f.feed.contains(document.activeElement), true, 'a press by pointer moves no focus to the control after the block, nor into the feed');
  eq([f.jump.hidden, f.jump.checkVisibility(), getComputedStyle(f.jump).display], [true, false, 'none'], 'the button is out of the tree');
  await add(f, 3);
  eq([pageEnd(), jumpShown(f)], [true, false], 'following resumed: three turns later the page is at the end');
  // By keyboard: Enter on the focused button hides it, and focus goes on to what follows the block.
  f.w.querySelector('#after').insertAdjacentHTML('beforebegin', '<button type="button" id="d1" disabled>Disabled</button><button type="button" id="d2" hidden>Hidden</button><div id="d3" tabindex="-1">Not a stop</div>');
  window.scrollTo(0, 0);
  await until(() => jumpShown(f));
  f.jump.focus();
  await drive([{ press: 'Enter' }]);
  eq(await until(() => pageEnd() && !jumpShown(f) && following(f)), true, 'Enter on the jump button does the same');
  eq(document.activeElement?.id, 'after', 'focus is not lost: a press by key moves it to the first control after the block, outside the feed');
  reset();
});

await test('block-transcript: the jump: a press by pointer returns focus to where it was before the press; one that was in the feed goes to the control after the block', async () => {
  const f = await fixture();
  const before = f.w.querySelector('#before');
  window.scrollTo(0, 0);
  await until(() => jumpShown(f));
  before.focus();
  await click(f.jump);
  eq(await until(() => pageEnd() && !jumpShown(f) && following(f)), true, 'the press reaches the end and the button leaves');
  eq(document.activeElement?.id, 'before', 'focus is back where it was before the press, not on the body');
  window.scrollTo(0, 0);
  await until(() => jumpShown(f));
  f.w.querySelector('#old').focus();
  await click(f.jump);
  await until(() => pageEnd() && !jumpShown(f));
  eq([document.activeElement?.id, f.feed.contains(document.activeElement)], ['after', false], 'focus that was in the feed goes to the first control after the block, never into the feed');
  reset();
});

await test('block-transcript: end(\'stopped\') or end(\'failed\') with no busy turn marks no turn, a person\'s included', async () => {
  const f = await fixture({ n: 5 });
  eq(f.feed.lastElementChild.dataset.from, 'person', 'the last turn is a person\'s');
  f.bt.end('stopped'); f.bt.end('failed');
  await settled();
  eq([f.feed.querySelectorAll('[data-part="status"]').length, f.ends], [0, ['stopped', 'failed']], 'no status anywhere; the events still fire');
  f.bt.busy = true; await settled(); f.bt.busy = false; await settled();
  f.bt.end('stopped');
  eq(statusOf(f.feed.lastElementChild).map((s) => s.textContent), ['Stopped'], 'a turn that was busy, cleared by the page, is still the one `end` marks');
  f.bt.end('stopped');
  eq(f.feed.querySelectorAll('[data-part="status"]').length, 1, 'and a second end with none busy adds none (the one is kept)');
  reset();
});

await test('block-transcript: the live region: the feed is a polite log, busy marks the last turn only, end writes the status and fires once', async () => {
  const f = await fixture({ n: 6 });
  eq([f.feed.getAttribute('role'), f.feed.getAttribute('aria-live'), f.feed.getAttribute('aria-relevant'), f.feed.hasAttribute('aria-busy'), f.bt.hasAttribute('role')], ['log', 'polite', 'additions text', false, false], 'a log, polite, additions and text, no busy of its own');
  // Busy.
  f.feed.lastElementChild.querySelector('[data-part="body"]').insertAdjacentHTML('beforeend', '<ol class="trace"><li data-progress="running" aria-busy="true"><div data-part="row"><span data-part="name">run</span></div></li></ol>');
  f.bt.busy = true;
  await settled();
  eq([busyOf(f), f.feed.hasAttribute('aria-busy'), f.bt.matches(':state(busy)')], [[], false, true], 'busy (D158): no aria-busy on any turn or the log, so the streamed words are read');
  await add(f);
  eq([busyOf(f), f.feed.hasAttribute('aria-busy')], [[], false], 'a turn added while busy takes none');
  eq(f.feed.querySelectorAll('li[aria-busy="true"]').length, 1, 'a trace step\'s own aria-busy is not the block\'s to clear');
  eq(f.feed.querySelectorAll('[aria-busy]:not(li)').length, 0, 'the block wrote aria-busy nowhere');
  f.bt.end('stopped');
  await settled();
  eq([f.bt.busy, busyOf(f), f.ends, f.bt.matches(':state(busy)')], [false, [], ['stopped'], false], 'end(stopped): busy cleared, no aria-busy, one end event');
  const last = f.feed.lastElementChild;
  eq([statusOf(last).map((s) => s.textContent), statusOf(f.feed.children[5]).length], [['Stopped'], 0], 'the status ends the turn that was busy (the last when busy was set; the turn added while busy), in its body');
  const box = statusOf(last)[0].getBoundingClientRect(), cs = getComputedStyle(statusOf(last)[0]);
  eq([box.width, box.height, cs.position, cs.clipPath], [1, 1, 'absolute', 'inset(50%)'], 'visually hidden: a 1px clipped box');
  eq(last.textContent.includes('Stopped'), true, 'and in the turn\'s text');
  f.bt.busy = true; await settled();
  f.bt.end('failed');
  await settled();
  eq([statusOf(last).map((s) => s.textContent), f.ends], [['Failed'], ['stopped', 'failed']], 'end(failed) replaces the status: one, "Failed"');
  f.bt.busy = true; await settled();
  f.bt.end('done');
  await settled();
  eq([statusOf(last).length, busyOf(f), f.ends, f.bt.busy], [0, [], ['stopped', 'failed', 'done'], false], 'end(done): no status, an event');
  let thrown = null;
  try { f.bt.end('finished'); } catch (e) { thrown = e.name; }
  eq([thrown, f.ends.length], ['TypeError', 3], 'an outcome that is none of the three throws and fires nothing');
  // A turn added after busy ends takes no mark.
  await add(f);
  eq(busyOf(f), [], 'not busy: a turn added takes no aria-busy');
  reset();
});

await test('block-transcript: the live region: what the page wrote on the feed is kept, and follow is added where it wrote none', async () => {
  const own = await fixture({ n: 2, feedAttrs: ' role="log" aria-live="assertive" aria-relevant="additions" aria-label="Chat"' });
  eq([own.feed.getAttribute('aria-live'), own.feed.getAttribute('aria-relevant'), own.feed.getAttribute('aria-label')], ['assertive', 'additions', 'Chat'], 'what the page wrote is kept');
  const bare = await fixture({ n: 2, feedAttrs: ' aria-label="Conversation"' });
  eq(bare.feed.hasAttribute('follow'), true, 'the block adds follow where the page wrote none');
});

await test('block-transcript: focus: five turns added while focus is on a button in an older turn leave focus where it was; the jump button is the way back', async () => {
  const f = await fixture();
  // Focus on a control in the last turn, at the end: the list does not follow while focus is inside, yet there is nothing after the view, so no button.
  f.feed.insertAdjacentHTML('beforeend', turn(99, 'agent', '<ui-button id="tail" size="sm">Copy</ui-button>'));
  await task(); await f.feed.settled;
  await until(() => pageEnd());
  f.w.querySelector('#tail').focus();
  await add(f);
  eq(await until(() => jumpShown(f)), true, 'focus inside, a turn added past the view: the button is shown');
  window.scrollTo(0, pageMax());
  await until(() => pageEnd()); await wait(300); await f.bt.settled;
  eq([document.activeElement?.id, following(f), pageEnd(), jumpShown(f)], ['tail', false, true, false], 'focus inside, back at the end by hand: not following, nothing after the view, no button');
  const old = f.w.querySelector('#old');
  old.focus();
  await settled(); await f.feed.settled; await wait(150);
  const top = page().scrollTop;
  for (let i = 0; i < 5; i++) { await add(f); if (document.activeElement !== old) throw new Error(`after turn ${i + 1}: focus moved to ${document.activeElement?.id || document.activeElement?.localName}`); }
  eq([document.activeElement === old, following(f), page().scrollTop, pageEnd()], [true, false, top, false], 'focus kept, the list does not follow while focus is on a child, the page did not move');
  eq(await until(() => jumpShown(f)), true, 'the jump button is shown: content after the view');
  await click(f.jump);
  eq(await until(() => pageEnd() && following(f) && !jumpShown(f)), true, 'a press: at the end, following, the button gone');
  eq(document.activeElement === old, false, 'focus left the older turn with the press');
  await add(f, 2);
  eq(pageEnd(), true, 'following again');
  reset();
});

await test('block-transcript: hidden: a hidden block and a block with no feed or no jump button throw nothing and show no jump', async () => {
  const f = await fixture({ attrs: ' hidden' });
  window.scrollTo(0, 0);
  await add(f, 2);
  eq([f.jump.hidden, f.bt.matches(':state(away)')], [true, false], 'a hidden block: the jump stays hidden');
  f.bt.hidden = false;
  await until(() => pageEnd() && following(f));
  window.scrollTo(0, 0);
  eq(await until(() => jumpShown(f)), true, 'shown again: the jump is decided once the block has a box');
  const bare = await mount('<block-transcript id="bare"></block-transcript>');
  bare.busy = true; bare.end('failed');
  eq([bare.busy, bare.matches(':state(away)')], [false, false], 'headless: no feed, no jump: busy and end work, nothing is shown');
  const nojump = await fixture({ jump: '' });
  window.scrollTo(0, 0);
  await add(nojump);
  eq(nojump.bt.matches(':state(away)'), true, 'without a jump part the state still says away');
  reset();
});

await test('block-transcript: geometry at 10, 14 and 22px: the jump sticks the offset above the bottom of the view, at the middle of the block, over the feed, and showing it moves no scroll', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    const M = token(f.w, '--control-margin');
    const tall = page().scrollHeight;
    window.scrollTo(0, 0);
    await until(() => jumpShown(f));
    const j = f.jump.getBoundingClientRect(), b = f.bt.getBoundingClientRect(), vh = document.documentElement.clientHeight;
    near(vh - j.bottom, M, `${F}px: the button's bottom edge is one margin above the bottom of the view`);
    near(j.left + j.width / 2, b.left + b.width / 2, `${F}px: at the middle of the block`);
    eq(page().scrollHeight, tall, `${F}px: showing the button changed no height`);
    eq(getComputedStyle(f.jump).position, 'sticky', `${F}px: sticky`);
    f.w.style.setProperty('--block-transcript-jump-offset', `${5 * F}px`);
    await wait(0);
    near(vh - f.jump.getBoundingClientRect().bottom, 5 * F, `${F}px: a page's own offset (its dock's height) lifts it`);
    reset();
  }
});

await test('block-transcript: demo/chat.html: removing a focused chip by Enter moves focus to the next chip\'s remove, and the last to the text, never the body', async () => {
  const stage = await mount(`<iframe style="width:900px;height:700px;border:0" src="${new URL('../../demo/chat.html', import.meta.url).href}"></iframe>`);
  await new Promise((resolve) => { if (stage.contentDocument?.readyState === 'complete' && stage.contentDocument.querySelector('block-composer')) resolve(); else stage.onload = resolve; });
  const doc = stage.contentDocument, win = stage.contentWindow;
  await win.customElements.whenDefined('block-composer');
  await win.customElements.whenDefined('ui-textarea');
  const composer = doc.getElementById('composer');
  await composer.settled;
  for (let i = 0; i < 2; i++) composer.dispatchEvent(new win.CustomEvent('tool', { detail: { value: 'files' } }));
  await new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(() => r())));
  const removes = () => [...doc.querySelectorAll('[data-part="attachments"] > .chip [data-part="remove"]')];
  eq(removes().length, 2, 'two chips');
  stage.focus(); removes()[0].focus();
  eq([document.activeElement === stage, doc.activeElement?.dataset.part, doc.hasFocus()], [true, 'remove', true], 'the frame holds focus, on the first chip\'s remove');
  const second = removes()[1];
  const press = async () => { await drive([{ press: 'Enter' }]); await new Promise((r) => setTimeout(r, 100)); };
  await press();
  eq([removes().length, doc.activeElement === second], [1, true], 'the first chip removed: focus is on the next chip\'s remove');
  await press();
  eq([removes().length, doc.activeElement?.closest('[data-part="input"]') !== null], [0, true], 'the last chip removed: focus is in the text');
  eq(doc.activeElement === doc.body, false, 'never the body');
  eq(!!doc.querySelector('block-composer > [data-part="attachments"]'), true, 'the attachments part stays in the markup');
});

await test('block-transcript: the statuses end() wrote survive the block leaving the page and coming back (L-370)', async () => {
  const f = await fixture({ n: 5 });
  f.bt.busy = true; await settled();
  f.bt.end('failed');
  await settled();
  eq(statusOf(f.feed.lastElementChild).map((s) => s.textContent), ['Failed'], 'written');
  const parent = f.bt.parentElement;
  f.bt.remove(); await settled(); await wait(0);
  parent.append(f.bt); await settled(); await wait(0);
  eq(statusOf(f.bt.querySelector('[data-part="feed"]').lastElementChild).map((s) => s.textContent), ['Failed'], 'still there after remove and append');
  f.bt.busy = true; await settled(); f.bt.end('stopped'); await settled();
  eq(statusOf(f.bt.querySelector('[data-part="feed"]').lastElementChild).map((s) => s.textContent), ['Stopped'], 'and a later end replaces it');
  reset();
});
