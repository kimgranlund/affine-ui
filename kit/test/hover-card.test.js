// Tests of <ui-hover-card> (kit/components/hover-card), a sibling of ui-popover in the overlays family (docs/loops/parity/plan.md, F1).
// A test loads its own CSS and define file. Every expected length is a probe of its token, not a literal. Input is trusted (drive).
import '../components/hover-card/hover-card.define.js';
import '../components/popover/popover.define.js';
import { stage, eq, test, mount as mountAs, drive, mid, press, until, wait, mirrored, MIRROR_CASES } from './harness.js';

for (const href of ['../components/hover-card/hover-card.css', '../components/popover/popover.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

/** Mounts with a short `delay` on every ui-hover-card, so a test that only needs the card open does not wait out the default; `mountAs` keeps the default for the test that reads it. */
const QUICK = 100;
const mount = async (markup) => { const root = await mountAs(markup); for (const p of stage.querySelectorAll('ui-hover-card')) p.delay = QUICK; return root; };

const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const frames = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.05)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const token = (at, value) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;height:0;width:${value}`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const isOpen = (p) => p.matches(':popover-open');
const shape = (p) => [p.open, isOpen(p), p.matches(':state(open)')];
const OPEN = [true, true, true], SHUT = [false, false, false];
const calm = async (p) => { await p.settled; await frames(); await p.settled; };
/** A resting pointer opens it after its own `delay`, read from the element. */
const rest = async (p) => { await wait(p.delay); await calm(p); };
const move = async (x, y) => { await drive([{ move: [Math.round(x), Math.round(y)] }]); };
const away = async () => { await move(document.documentElement.clientWidth - 5, document.documentElement.clientHeight - 5); };

const ada = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px"><ui-button id="b" style="position:fixed;top:10px;left:300px">Before</ui-button>`
  + `<ui-button id="t" style="position:fixed;top:60px;left:40px;${extra}">Ada Lovelace</ui-button>`
  + `<ui-hover-card id="p" for="t"><p id="txt" style="margin:0">Analyst.</p><ui-button id="more">Profile</ui-button></ui-hover-card>`
  + `<ui-button id="out" style="position:fixed;top:300px;left:400px">Elsewhere</ui-button></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-hover-card: geometry at 10, 14 and 22px (${f}px): one --control-margin under its trigger at its start edge; surface padding less the border, surface radius, --control-border edge, capped at the viewport less two page margins`, async () => {
    await mount(ada(f));
    const p = $('p'), t = $('t'), w = $('w');
    eq([...shape(p), r(p).height], [...SHUT, 0], 'closed first: not open, nothing drawn');
    p.open = true;
    await calm(p);
    eq(shape(p), OPEN, 'open after open = true');
    const s = getComputedStyle(p), border = token(w, 'var(--control-border)');
    near(r(p).top, r(t).bottom + token(w, 'var(--control-margin)'), 'top: one --control-margin under the trigger');
    near(r(p).left, r(t).left, 'left: the trigger\'s start edge');
    near(parseFloat(s.paddingTop), token(w, 'var(--levels-surface-padding)') - border, 'padding');
    near(parseFloat(s.borderTopWidth), border, 'border');
    near(parseFloat(s.borderTopLeftRadius), token(w, 'var(--radius-surface)'), 'radius');
    near(parseFloat(s.maxWidth), token(w, 'calc(100vw - 2 * var(--page-margin))'), 'max width');
    const paint = (v) => { const i = document.createElement('i'); i.style.color = v; w.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    eq([s.boxShadow, s.backgroundColor, s.borderTopColor, s.color], ['none', paint('var(--color-over-2)'), paint('var(--color-edge)'), paint('var(--color-ink)')], 'over-2, the dialog level rung; edge, ink, no shadow');
  });
}

await test('ui-hover-card: no role, popover manual; the trigger\'s aria-details names it, the author\'s aria-details stays, and removing it removes only what it wrote', async () => {
  await mount('<ui-button id="t">Ada</ui-button><ui-hover-card id="p" for="t">Analyst.</ui-hover-card><ui-button id="u" aria-details="mine">Grace</ui-button><ui-hover-card id="q" for="u">Admiral.</ui-hover-card><p id="mine">Mine</p>');
  const t = $('t'), p = $('p');
  eq([p.internals.role ?? null, p.getAttribute('popover'), t.getAttribute('aria-details'), $('u').getAttribute('aria-details'), t.hasAttribute('aria-expanded')], [null, 'manual', 'p', 'mine', false], 'role, popover, aria-details');
  p.remove();
  $('q').remove();
  await wait(0);
  eq([t.hasAttribute('aria-details'), $('u').getAttribute('aria-details')], [false, 'mine'], 'removed: its own gone, the author\'s kept');
});

await test('ui-hover-card: the pointer on the trigger opens it and focus does not move; across the offset into the card it stays open; away from both it closes', async () => {
  await mount(ada(14));
  const p = $('p'), t = $('t');
  await away();
  document.activeElement?.blur();
  eq(shape(p), SHUT, 'closed first');
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq([...shape(p), document.activeElement === document.body], [...OPEN, true], 'hover: open, focus not moved');
  const pb = r(p);
  await move(tb.left + 10, tb.bottom - 2);
  await move(tb.left + 10, (tb.bottom + pb.top) / 2);
  await calm(p);
  eq(shape(p), OPEN, 'in the gap: still open');
  await move(pb.left + 10, pb.top + 10);
  await calm(p);
  eq(shape(p), OPEN, 'on the card: still open');
  await away();
  await calm(p);
  eq(shape(p), SHUT, 'away from both: closed');
});

await test('ui-hover-card: flipped above near the bottom edge, the pointer crosses the gap above the trigger without closing it', async () => {
  const view = document.documentElement;
  await mount(ada(14, `top:${view.clientHeight - 50}px`));
  const p = $('p'), t = $('t');
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  const pb = r(p);
  near(pb.bottom, tb.top - token($('w'), 'var(--control-margin)'), 'flipped above');
  await move(tb.left + 10, tb.top + 2);
  await move(tb.left + 10, (pb.bottom + tb.top) / 2);
  await calm(p);
  eq(shape(p), OPEN, 'in the gap above: still open');
  await away();
  await calm(p);
  eq(shape(p), SHUT, 'away: closed');
});

await test('ui-hover-card: focus on the trigger opens it; Tab moves into it; with focus inside, the pointer leaving keeps it; Tab out of it closes it', async () => {
  await mount(ada(14));
  const p = $('p');
  await away();
  $('b').focus();
  eq(shape(p), SHUT, 'closed first');
  $('t').focus();
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 't'], 'focus on the trigger: open, focus stays');
  await press('Tab');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 'more'], 'Tab: into the card');
  const pb = r(p);
  await move(pb.left + 10, pb.top + 10);
  await away();
  await calm(p);
  eq(shape(p), OPEN, 'the pointer passed over and left: focus inside holds it');
  await press('Tab');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...SHUT, 'out'], 'Tab out: closed');
});

await test('ui-hover-card: Escape with focus inside closes it, focus returns to the trigger and does not open it again', async () => {
  await mount(ada(14));
  const p = $('p'), t = $('t');
  await away();
  t.focus();
  await press('Tab');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 'more'], 'open, focus inside');
  await press('Escape');
  await calm(p);
  await until(() => document.activeElement === t, 500);
  await wait(50);
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...SHUT, 't'], 'closed, focus on the trigger, still closed');
});

await test('ui-hover-card: inside an open modal dialog, Escape closes it and the dialog stays open', async () => {
  await mount('<dialog id="d"><ui-button id="t">Ada</ui-button><ui-hover-card id="p" for="t">Analyst.</ui-hover-card></dialog>');
  const d = $('d'), p = $('p'), t = $('t');
  await away();
  d.showModal();
  t.focus();
  await calm(p);
  eq([d.open, ...shape(p)], [true, ...OPEN], 'open in the dialog');
  await press('Escape');
  await calm(p);
  eq([d.open, ...shape(p)], [true, ...SHUT], 'Escape: closed, the dialog open');
  d.close();
});

await test('ui-hover-card: opening it leaves an open ui-popover open; a press outside both closes it', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="s" style="position:fixed;top:60px;left:40px">Share</ui-button><ui-popover id="pop" for="s" aria-label="Share"><ui-button id="copy">Copy</ui-button></ui-popover>'
    + '<ui-button id="t" style="position:fixed;top:300px;left:40px">Ada</ui-button><ui-hover-card id="p" for="t">Analyst.</ui-hover-card></div>');
  const pop = $('pop'), p = $('p'), t = $('t');
  await away();
  pop.open = true;
  await calm(pop);
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  await calm(pop);
  eq([isOpen(pop), ...shape(p)], [true, ...OPEN], 'the popover open and the card open');
  pop.open = false;
  await calm(pop);
  await away();
  t.focus();
  await calm(p);
  eq(shape(p), OPEN, 'held open by focus on the trigger, the pointer away');
  const blank = [document.documentElement.clientWidth - 20, document.documentElement.clientHeight - 20];
  await drive([{ down: blank }, { up: blank }]);
  await calm(p);
  eq(shape(p), SHUT, 'a press outside: closed');
});

await test('ui-hover-card: after the browser closes it with no toggle event, the next hover opens it again', async () => {
  await mount(ada(14));
  const p = $('p'), t = $('t');
  await away();
  p.open = true;
  await calm(p);
  stage.addEventListener('toggle', (e) => e.stopPropagation(), { capture: true, once: true });
  p.hidePopover();
  await wait(50);
  eq([p.open, isOpen(p)], [true, false], 'stale');
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'the hover opened it again');
});

await test('ui-hover-card: an open card with hidden is not drawn', async () => {
  await mount(ada(14));
  const p = $('p');
  p.open = true;
  await calm(p);
  eq([isOpen(p), r(p).height > 0], [true, true], 'open and drawn');
  p.hidden = true;
  await frames();
  eq([getComputedStyle(p).display, r(p).height], ['none', 0], 'hidden: display none, no height');
});

await test('ui-hover-card: open at a 16px scope, without the tokens its offset, cap, padding and radius equal those with them', async () => {
  await mount(ada(16));
  const p = $('p'), t = $('t'), w = $('w');
  p.open = true;
  await calm(p);
  const read = () => { const s = getComputedStyle(p); return [r(p).top - r(t).bottom, parseFloat(s.maxWidth), parseFloat(s.paddingTop), parseFloat(s.borderTopLeftRadius)]; };
  const withTokens = read();
  near(withTokens[0], token(w, 'var(--control-margin)'), 'the offset is --control-margin first');
  for (const n of ['--control-margin', '--page-margin', '--control-border', '--levels-surface-padding', '--radius-surface']) p.style.setProperty(n, 'initial');
  await frames();
  const without = read();
  withTokens.forEach((x, i) => near(without[i], x, `without the tokens, measure ${i} (offset, max width, padding, radius)`));
});

await test('ui-hover-card: a trigger replaced by script after connection is not found until for is set again', async () => {
  await mount('<ui-button id="t">A</ui-button><ui-hover-card id="p" for="t">About</ui-hover-card>');
  const p = $('p');
  const fresh = Object.assign(document.createElement('ui-button'), { id: 't', textContent: 'B' });
  $('t').replaceWith(fresh);
  await p.settled;
  eq([fresh.hasAttribute('aria-details'), p.trigger === fresh], [false, false], 'not found');
  p.for = '';
  await p.settled;
  p.for = 't';
  await p.settled;
  eq([fresh.getAttribute('aria-details'), p.trigger === fresh], ['p', true], 'found');
});

await test('ui-hover-card: open under the pointer, a modal dialog opened elsewhere closes it, and the first Escape closes the dialog', async () => {
  await mount(`${ada(14)}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
  const p = $('p'), t = $('t'), d = $('d');
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'hover: open');
  d.showModal();
  await calm(p);
  eq([d.open, p.open], [true, false], 'the dialog took focus: the card closed');
  await press('Escape');
  await until(() => !d.open, 500);
  eq(d.open, false, 'one Escape closed the dialog');
});

await test('ui-hover-card: a card that fits neither below nor above takes the side with more room, capped, never over its trigger, and stays open with the pointer there (L-516)', async () => {
  const vh = document.documentElement.clientHeight;
  await mount(`<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:${Math.round(vh / 2 - 15)}px;left:40px">Ada</ui-button><ui-hover-card id="p" for="t"><div style="height:${Math.round(vh * 0.7)}px">Tall.</div></ui-hover-card></div>`);
  const p = $('p'), t = $('t');
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  await wait(50);
  await calm(p);
  const pb = r(p);
  eq([isOpen(p), pb.top >= -0.5, pb.bottom <= vh + 0.5, pb.top >= tb.bottom || pb.bottom <= tb.top], [true, true, true, true], `inside the viewport and off the trigger (${pb.top}..${pb.bottom})`);
  eq(shape(p), OPEN, 'still open with the pointer where the trigger was');
});

await test('ui-hover-card: removed while open it reads closed; for changed moves aria-details; a cancelled beforetoggle leaves open false; closed with focus never inside, the trigger takes no focus', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:60px;left:40px">A</ui-button><ui-button id="u" style="position:fixed;top:60px;left:200px">B</ui-button><ui-hover-card id="p" for="t">About</ui-hover-card></div>');
  const p = $('p'), t = $('t'), u = $('u'), host = p.parentElement;
  p.for = 'u';
  await p.settled;
  eq([t.hasAttribute('aria-details'), u.getAttribute('aria-details'), t.style.getPropertyValue('anchor-name')], [false, 'p', ''], 'moved to u, t released');
  document.activeElement?.blur();
  p.open = true;
  await calm(p);
  p.close();
  await calm(p);
  await wait(50);
  eq([isOpen(p), document.activeElement === u], [false, false], 'closed: the trigger took no focus');
  p.open = true;
  await calm(p);
  p.remove();
  eq(p.open, false, 'removed while open: open reads false');
  host.append(p);
  await calm(p);
  eq([p.open, isOpen(p)], [false, false], 'put back: closed');
  p.addEventListener('beforetoggle', (e) => { if (e.newState === 'open') e.preventDefault(); });
  p.open = true;
  await calm(p);
  eq(shape(p), SHUT, 'cancelled: open reads false again');
});

await test('ui-hover-card: a trusted press reaches a link and a ui-button inside the open card, and it stays open', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:60px;left:40px">Ada</ui-button><ui-hover-card id="p" for="t"><p id="txt" style="margin:0">Analyst.</p><a id="link" href="#ada">Profile</a> <ui-button id="more">Follow</ui-button></ui-hover-card></div>');
  const p = $('p'), t = $('t'), hits = [];
  $('link').addEventListener('click', (e) => { e.preventDefault(); hits.push('link'); });
  $('more').addEventListener('click', () => hits.push('button'));
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq([shape(p), hits], [OPEN, []], 'open, nothing pressed yet');
  const lb = r($('link'));
  await move(tb.left + 10, r(p).top + 2);
  eq(document.elementFromPoint(lb.left + 3, lb.top + lb.height / 2) === $('link'), true, 'the link is what the pointer hits');
  await drive([{ click: [Math.round(lb.left + 3), Math.round(lb.top + lb.height / 2)] }]);
  await calm(p);
  await drive([{ click: mid($('more')) }]);
  await calm(p);
  eq([hits, ...shape(p)], [['link', 'button'], ...OPEN], 'both pressed, the card open');
});

await test('ui-hover-card: side="end" at 15px, the pointer walks from the trigger out through its rounded corner and across the gap, and it stays open at every step', async () => {
  await mount('<div class="scope" style="font-size:15px"><ui-button id="t" style="position:fixed;top:200.5px;left:300.3px">Ada</ui-button><ui-hover-card id="p" for="t" side="end">Analyst.</ui-hover-card></div>');
  const p = $('p'), t = $('t');
  await away();
  const tb = r(t);
  await move(tb.left + tb.width / 2, tb.top + tb.height / 2);
  await rest(p);
  const pb = r(p), radius = parseFloat(getComputedStyle(t).borderTopRightRadius);
  const path = Array.from({ length: Math.ceil(pb.left + 4 - (tb.right - radius)) }, (_, i) => [tb.right - radius + i, tb.top + 1.5]);
  const closedAt = [];
  for (const [x, y] of path) { await drive([{ move: [x, y] }]); await p.settled; if (!isOpen(p)) { closedAt.push([x, y]); break; } }
  eq([radius > 2, closedAt], [true, []], 'a rounded corner, and open at every step');
});

await test('ui-hover-card: a press on the trigger while it is open leaves it open (a trigger that takes no focus, so focus cannot open it again)', async () => {
  await mount('<div class="scope" style="font-size:14px"><span id="t" style="position:fixed;top:60px;left:40px;padding:8px">Ada Lovelace</span><ui-hover-card id="p" for="t">Analyst.</ui-hover-card></div>');
  const p = $('p'), t = $('t');
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'open on hover');
  await drive([{ down: [Math.round(tb.left + 10), Math.round(tb.top + tb.height / 2)] }, { up: [Math.round(tb.left + 10), Math.round(tb.top + tb.height / 2)] }]);
  await calm(p);
  eq(shape(p), OPEN, 'pressed: still open');
});

await test('ui-hover-card: a card whose trigger leaves the document while it is open closes: after a hover, when the pointer moves; opened by script, at a press elsewhere', async () => {
  await mount(ada(14));
  let p = $('p');
  await away();
  const tb = r($('t'));
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'open on hover');
  $('t').remove();
  await away();
  await calm(p);
  eq([p.open, isOpen(p)], [false, false], 'trigger gone, the pointer moved: closed');
  await mount(ada(14));
  p = $('p');
  document.activeElement?.blur();
  p.open = true;
  await calm(p);
  $('t').remove();
  // A press with no move before it, as a touch gives (a trusted mouse press moves first, which closes it by the move).
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  await calm(p);
  eq([p.open, isOpen(p)], [false, false], 'trigger gone, a press elsewhere: closed');
});

await test('ui-hover-card: content taller than the viewport is capped at the viewport less two page margins and scrolls inside the card', async () => {
  const tall = Array.from({ length: 80 }, (_, i) => `<p style="margin:0">Line ${i + 1} of the card.</p>`).join('');
  await mount(`<div class="scope" id="w" style="font-size:14px"><ui-button id="t" style="position:fixed;top:20px;left:40px">Ada</ui-button><ui-hover-card id="p" for="t">${tall}</ui-hover-card></div>`);
  const p = $('p'), w = $('w');
  p.open = true;
  await calm(p);
  const cap = token(w, 'calc(100vh - 2 * var(--page-margin))');
  near(r(p).height, cap, 'its height is the cap');
  eq(p.scrollHeight > p.clientHeight, true, `its content is taller than the card (${p.scrollHeight} > ${p.clientHeight})`);
  p.scrollTop = 40;
  eq(p.scrollTop > 0, true, 'it scrolls inside');
  p.open = false;
  await calm(p);
});

await test('ui-hover-card: a resting pointer opens it after its delay, not before; a pointer that leaves first opens nothing; focus from a key opens at once', async () => {
  await mountAs(ada(14));
  const p = $('p'), t = $('t');
  eq(p.delay > 0, true, `a delay (${p.delay} ms)`);
  await away();
  document.activeElement?.blur();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await calm(p);
  eq(shape(p), SHUT, 'on the trigger, before the delay: closed');
  await wait(p.delay);
  await calm(p);
  eq(shape(p), OPEN, 'after the delay: open');
  await away();
  await calm(p);
  eq(shape(p), SHUT, 'away: closed');
  await move(tb.left + 10, tb.top + tb.height / 2);
  await wait(p.delay / 3);
  await away();
  await wait(p.delay);
  await calm(p);
  eq(shape(p), SHUT, 'left before the delay: never opened');
  $('b').focus();
  await press('Tab');
  await calm(p);
  eq([document.activeElement === t, ...shape(p)], [true, ...OPEN], 'focus on the trigger: open at once, with no wait');
});

await test('ui-hover-card: the focus a pointer press on the trigger gives waits for the delay, as the pointer does; a modal dialog opened during the wait keeps it closed', async () => {
  await mount(`${ada(14)}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
  const p = $('p'), t = $('t');
  await away();
  document.activeElement?.blur();
  const at = [Math.round(r(t).left + 10), Math.round(r(t).top + r(t).height / 2)];
  await drive([{ down: at }]);
  await calm(p);
  eq(shape(p), SHUT, 'pressed: still closed before the delay');
  await drive([{ up: at }]);
  await wait(p.delay);
  await calm(p);
  eq(shape(p), OPEN, 'resting there: open after the delay');
  p.open = false;
  await away();
  await calm(p);
  await move(...at);
  $('d').showModal();
  await wait(p.delay);
  await calm(p);
  eq(shape(p), SHUT, 'a modal dialog opened during the wait: not opened under it');
  $('d').close();
  await away();
});

// L-044: right to left, every side mirrors ltr's placement, by one anchor() inset per axis (under rtl Firefox put an area at or past the viewport's left edge).
await test('ui-hover-card: under dir=rtl each side is the mirror of ltr\'s: below and above from the trigger\'s right edge, flush at the viewport\'s left, flipped near the bottom; start opens right of the trigger, end left of it', async () => {
  for (const side of ['', 'above', 'start', 'end']) {
    // Beside the trigger, the bottom case is mid-row: at the start edge's bottom corner an ltr area slides over its trigger instead of flipping, which the
    // rtl insets do not copy (core/popup.js).
    const cases = side === 'start' || side === 'end' ? [MIRROR_CASES[0], MIRROR_CASES[1], ['bottom:20px;left:400px;', 'bottom:20px;right:400px;', 'near the bottom, mid-row']] : MIRROR_CASES;
    await mirrored(`side ${side || 'below'}`, (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Ada</ui-button>`
      + `<ui-hover-card id="p" for="t"${side ? ` side="${side}"` : ''}><p style="margin:0">Ada Lovelace the analyst</p></ui-hover-card></div>`, async () => { $('p').open = true; return $('p'); }, cases);
  }
});

await test('ui-hover-card: under dir=rtl a card that fits neither below nor above takes the side with more room, capped, never over its trigger, as in ltr (L-516)', async () => {
  const vh = document.documentElement.clientHeight;
  await mount(`<div class="scope" dir="rtl" style="font-size:14px"><ui-button id="t" style="position:fixed;top:${Math.round(vh / 2 - 15)}px;right:40px">Ada</ui-button><ui-hover-card id="p" for="t"><div style="height:${Math.round(vh * 0.7)}px">Tall.</div></ui-hover-card></div>`);
  const p = $('p'), t = $('t');
  p.open = true;
  await calm(p);
  const pb = r(p), tb = r(t);
  eq([isOpen(p), pb.top >= -0.5, pb.bottom <= vh + 0.5, pb.top >= tb.bottom || pb.bottom <= tb.top], [true, true, true, true], `inside the viewport and off the trigger (${pb.top}..${pb.bottom})`);
  near(pb.right, tb.right, 'from the trigger\'s right edge');
});

// The wiring is made again when `for` changes: the pointer that rests on the open popup sends the new one no pointerenter.
await test('ui-hover-card: its trigger changed while the pointer rests on it, the pointer leaving still closes it, at once or by way of the gap', async () => {
  for (const gap of [false, true]) {
    const at = 'style="position:fixed;top:60px;left:40px"';
    await mount(`<div class="scope" style="font-size:14px"><ui-button id="t" ${at}>Same</ui-button><ui-button id="t2" ${at}>Same</ui-button><ui-hover-card id="p" for="t2">Some text to rest on</ui-hover-card></div>`);
    const p = $('p'), tb = r($('t2'));
    await away(); document.activeElement?.blur();
    await move(tb.left + 10, tb.top + tb.height / 2); await rest(p);
    const pb = r(p);
    await move(pb.left + 10, pb.top + pb.height / 2); await calm(p);
    eq(shape(p), OPEN, 'the pointer rests on it');
    p.for = 't'; await calm(p);
    eq([...shape(p), p.trigger === $('t')], [...OPEN, true], 'the other trigger, at the same place: still open');
    if (gap) { await move(pb.left + 10, (tb.bottom + pb.top) / 2); await calm(p); eq(shape(p), OPEN, 'in the gap: still open'); }
    await away(); await calm(p);
    eq(shape(p), SHUT, `away${gap ? ' from the gap' : ''}: closed`);
  }
});
