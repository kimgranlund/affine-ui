// Tests of <ui-tooltip> (kit/components/tooltip), a sibling of ui-popover in the overlays family (docs/loops/parity/plan.md, F1).
// A test loads its own CSS and define file. Every expected length is a probe of its token, not a literal. Input is trusted (drive).
import '../components/tooltip/tooltip.define.js';
import '../components/popover/popover.define.js';
import { stage, eq, test, mount as mountAs, drive, mid, press, until, wait, mirrored, MIRROR_CASES, frames } from './harness.js';

for (const href of ['../components/tooltip/tooltip.css', '../components/popover/popover.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

/** Mounts with a short `delay` on every ui-tooltip, so a test that only needs the card open does not wait out the default; `mountAs` keeps the default for the test that reads it. */
const QUICK = 100;
const mount = async (markup) => { const root = await mountAs(markup); for (const p of stage.querySelectorAll('ui-tooltip')) p.delay = QUICK; return root; };

const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.05)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const token = (at, value) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;height:0;width:${value}`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const isOpen = (p) => p.matches(':popover-open');
/** The tooltip's shape: the property, the platform, the custom state. */
const shape = (p) => [p.open, isOpen(p), p.matches(':state(open)')];
const OPEN = [true, true, true], SHUT = [false, false, false];
const calm = async (p) => { await p.settled; await frames(); await p.settled; };
/** A resting pointer opens it after its own `delay`, read from the element. */
const rest = async (p) => { await wait(p.delay); await calm(p); };
const move = async (x, y) => { await drive([{ move: [Math.round(x), Math.round(y)] }]); };
/** The pointer away from everything the fixtures put on the page. */
const away = async () => { await move(document.documentElement.clientWidth - 5, document.documentElement.clientHeight - 5); };

const save = (f, extra = '', side = 'below') => `<div class="scope" id="w" style="font-size:${f}px"><ui-button id="t" style="position:fixed;top:60px;left:40px;${extra}">Save</ui-button>`
  + `<ui-tooltip id="p" for="t"${side !== 'default' ? ` side="${side}"` : ''}>Saves the draft</ui-tooltip>`
  + `<ui-button id="out" style="position:fixed;top:300px;left:400px">Elsewhere</ui-button></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-tooltip: geometry at 10, 14 and 22px (${f}px): by default one --control-margin over its trigger at its start edge, in the label role's size and line; --control-margin and --control-text-edge less the border inside, the control radius, a --control-border edge, capped at the viewport less two page margins`, async () => {
    await mount(save(f, 'top:200px', 'default'));
    const p = $('p'), t = $('t'), w = $('w');
    eq([...shape(p), r(p).height], [...SHUT, 0], 'closed first: not open, nothing drawn');
    p.open = true;
    await calm(p);
    eq(shape(p), OPEN, 'open after open = true');
    const s = getComputedStyle(p), border = token(w, 'var(--control-border)');
    near(r(p).bottom, r(t).top - token(w, 'var(--control-margin)'), 'bottom: one --control-margin over the trigger');
    near(parseFloat(s.fontSize), token(w, 'var(--type-label)'), 'font size: the label role');
    near(parseFloat(s.lineHeight), token(w, 'var(--type-line-label)'), 'line height: the label role\'s');
    eq(parseFloat(s.fontSize) < parseFloat(getComputedStyle(t).fontSize), true, 'smaller than the text around it');
    near(r(p).left, r(t).left, 'left: the trigger\'s start edge');
    near(parseFloat(s.paddingTop), token(w, 'var(--control-margin)') - border, 'padding block');
    near(parseFloat(s.paddingLeft), token(w, 'var(--control-text-edge)') - border, 'padding inline');
    near(parseFloat(s.borderTopWidth), border, 'border');
    near(parseFloat(s.borderTopLeftRadius), token(w, 'var(--radius-control)'), 'radius');
    near(parseFloat(s.maxWidth), token(w, 'calc(100vw - 2 * var(--page-margin))'), 'max width');
    const paint = (v) => { const i = document.createElement('i'); i.style.color = v; w.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    eq([s.boxShadow, s.backgroundColor, s.borderTopColor, s.color], ['none', paint('var(--color-over-2)'), paint('var(--color-edge)'), paint('var(--color-ink)')], 'over-2, the dialog level rung; edge, ink, no shadow');
  });
}

await test('ui-tooltip: role tooltip, popover manual; it appends its id to the author\'s aria-describedby, a second tooltip on the trigger appends its own, and each removes only its own; one with no id gets one', async () => {
  await mount('<p id="hint">Hint</p><ui-button id="t" aria-describedby="hint">Save</ui-button><ui-tooltip id="p" for="t">Saves</ui-tooltip><ui-tooltip id="q" for="t">Ctrl+S</ui-tooltip><ui-button id="u">Undo</ui-button><ui-tooltip for="u">Undoes</ui-tooltip>');
  const t = $('t'), p = $('p'), q = $('q');
  eq([p.internals.role, p.getAttribute('popover'), t.getAttribute('aria-describedby'), t.hasAttribute('aria-expanded')], ['tooltip', 'manual', 'hint p q', false], 'role, popover, the trigger\'s description, no aria-expanded');
  const made = $('u').getAttribute('aria-describedby');
  eq([/^ui-tooltip-\d+$/.test(made ?? ''), document.getElementById(made ?? '')?.localName], [true, 'ui-tooltip'], 'a made id names the tooltip');
  p.remove();
  await wait(0);
  eq(t.getAttribute('aria-describedby'), 'hint q', 'p removed: its id only');
  q.remove();
  await wait(0);
  eq(t.getAttribute('aria-describedby'), 'hint', 'q removed: the author\'s stays');
});

await test('ui-tooltip: the pointer on the trigger opens it and focus does not move; across the offset into the tooltip it stays open; away from both it closes', async () => {
  await mount(save(14));
  const p = $('p'), t = $('t');
  await away();
  document.activeElement?.blur();
  eq(shape(p), SHUT, 'closed first');
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq([...shape(p), document.activeElement === document.body], [...OPEN, true], 'hover: open, focus not moved');
  await move(tb.left + 10, tb.bottom - 2);
  const pb = r(p);
  const gap = (tb.bottom + pb.top) / 2;
  eq(pb.top - tb.bottom > 2, true, 'there is a gap to cross');
  await move(tb.left + 10, gap);
  await calm(p);
  eq(shape(p), OPEN, 'in the gap between them: still open');
  await move(pb.left + 10, pb.top + pb.height / 2);
  await calm(p);
  eq(shape(p), OPEN, 'on the tooltip: still open');
  await away();
  await calm(p);
  eq(shape(p), SHUT, 'away from both: closed');
});

await test('ui-tooltip: flipped above near the bottom edge, the pointer still crosses the gap above the trigger without closing it', async () => {
  const view = document.documentElement;
  await mount(save(14, `top:${view.clientHeight - 50}px`));
  const p = $('p'), t = $('t');
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'hover: open');
  const pb = r(p);
  near(pb.bottom, tb.top - token($('w'), 'var(--control-margin)'), 'flipped above, the gap mirrored');
  await move(tb.left + 10, tb.top + 2);
  await move(tb.left + 10, (pb.bottom + tb.top) / 2);
  await calm(p);
  eq(shape(p), OPEN, 'in the gap above the trigger: still open');
  await move(pb.left + 10, pb.top + pb.height / 2);
  await calm(p);
  eq(shape(p), OPEN, 'on the tooltip: still open');
  await away();
  await calm(p);
  eq(shape(p), SHUT, 'away: closed');
});

await test('ui-tooltip: Tab onto the trigger opens it with focus left on the trigger; Tab away closes it; focus with the pointer over the tooltip keeps it until the pointer leaves', async () => {
  await mount(`<ui-button id="b">Before</ui-button>${save(14)}`);
  const p = $('p'), t = $('t');
  await away();
  $('b').focus();
  eq(shape(p), SHUT, 'closed first');
  await press('Tab');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 't'], 'Tab onto the trigger: open, focus on the trigger');
  await press('Tab');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...SHUT, 'out'], 'Tab away: closed');
  // Hovered, then focused, then blurred: the pointer still holds it open.
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  t.focus();
  await calm(p);
  $('out').focus();
  await calm(p);
  eq(shape(p), OPEN, 'focus left while the pointer is on the trigger: still open');
  await away();
  await calm(p);
  eq(shape(p), SHUT, 'and the pointer left: closed');
});

await test('ui-tooltip: Escape closes it alone: inside an open modal dialog the dialog stays open, and the next Escape closes the dialog', async () => {
  await mount('<dialog id="d"><ui-button id="t">Save</ui-button><ui-tooltip id="p" for="t">Saves the draft</ui-tooltip></dialog>');
  const d = $('d'), p = $('p'), t = $('t');
  await away();
  d.showModal();
  t.focus();
  await calm(p);
  eq([d.open, ...shape(p)], [true, ...OPEN], 'dialog open, tooltip open on focus');
  await press('Escape');
  await calm(p);
  eq([d.open, ...shape(p), document.activeElement?.id], [true, ...SHUT, 't'], 'Escape: tooltip closed, dialog open, focus on the trigger');
  await press('Escape');
  await until(() => !d.open, 500);
  eq(d.open, false, 'the next Escape closes the dialog');
});

await test('ui-tooltip: Escape closes it alone inside an open ui-popover, which stays open; the next Escape closes the popover', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="s" style="position:fixed;top:60px;left:40px">Share</ui-button><ui-popover id="pop" for="s" aria-label="Share"><ui-button id="t">Copy link</ui-button><ui-tooltip id="p" for="t">Copies the address</ui-tooltip></ui-popover></div>');
  const pop = $('pop'), p = $('p');
  await away();
  await drive([{ click: mid($('s')) }]);
  await calm(pop);
  await calm(p);
  eq([pop.open, document.activeElement?.id, ...shape(p)], [true, 't', ...OPEN], 'popover open, focus on the copy button, its tooltip open');
  await away();
  await calm(p);
  eq(shape(p), OPEN, 'focus holds it while the pointer is away');
  await press('Escape');
  await calm(p);
  await calm(pop);
  eq([pop.open, isOpen(pop), ...shape(p)], [true, true, ...SHUT], 'Escape: the tooltip closed, the popover open');
  await press('Escape');
  await calm(pop);
  eq([pop.open, isOpen(pop)], [false, false], 'the next Escape closes the popover');
});

await test('ui-tooltip: after the browser closes it with no toggle event, the next hover opens it again (open is read from the live state)', async () => {
  await mount(save(14));
  const p = $('p'), t = $('t');
  await away();
  p.open = true;
  await calm(p);
  eq(shape(p), OPEN, 'open');
  // A close the component never hears of, as WebKit's showModal() and a same-task move in Firefox and WebKit give.
  stage.addEventListener('toggle', (e) => e.stopPropagation(), { capture: true, once: true });
  p.hidePopover();
  await wait(50);
  eq([p.open, isOpen(p)], [true, false], 'stale: open reads true, nothing is shown');
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'the hover opened it again');
});

await test('ui-tooltip: two on one page: the pointer on one trigger opens its own tooltip only', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="a" style="position:fixed;top:40px;left:40px">A</ui-button><ui-tooltip id="pa" for="a">About A</ui-tooltip>'
    + '<ui-button id="b" style="position:fixed;top:200px;left:300px">B</ui-button><ui-tooltip id="pb" for="b">About B</ui-tooltip></div>');
  const pa = $('pa'), pb = $('pb');
  await away();
  const bb = r($('b'));
  await move(bb.left + 5, bb.top + bb.height / 2);
  await rest(pb);
  eq([shape(pa), shape(pb)], [SHUT, OPEN], 'B open, A closed');
  near(r(pb).left, bb.left, 'B at its own trigger');
  await away();
  await calm(pb);
  eq(shape(pb), SHUT, 'away: closed');
});

await test('ui-tooltip: an open tooltip with hidden is not drawn', async () => {
  await mount(save(14));
  const p = $('p');
  p.open = true;
  await calm(p);
  eq([isOpen(p), r(p).height > 0], [true, true], 'open and drawn');
  p.hidden = true;
  await frames();
  eq([getComputedStyle(p).display, r(p).height], ['none', 0], 'hidden: display none, no height');
});

await test('ui-tooltip: a trigger replaced by script after connection is not found until for is set again', async () => {
  await mount('<ui-button id="t">A</ui-button><ui-tooltip id="p" for="t">About</ui-tooltip>');
  const p = $('p');
  eq([$('t').getAttribute('aria-describedby'), p.trigger?.id], ['p', 't'], 'on the first t');
  const fresh = Object.assign(document.createElement('ui-button'), { id: 't', textContent: 'B' });
  $('t').replaceWith(fresh);
  await p.settled;
  eq([fresh.hasAttribute('aria-describedby'), p.trigger === fresh], [false, false], 'the new t is not found');
  p.for = '';
  await p.settled;
  p.for = 't';
  await p.settled;
  eq([fresh.getAttribute('aria-describedby'), p.trigger === fresh], ['p', true], 'for set again: found');
});

await test('ui-tooltip: open at a 16px scope, without the tokens its offset, cap, padding and radius equal those with them (the fallbacks are the tokens at 16px)', async () => {
  await mount(save(16));
  const p = $('p'), t = $('t'), w = $('w');
  p.open = true;
  await calm(p);
  const read = () => { const s = getComputedStyle(p); return [r(p).top - r(t).bottom, parseFloat(s.maxWidth), parseFloat(s.paddingTop), parseFloat(s.paddingLeft), parseFloat(s.borderTopLeftRadius), parseFloat(s.fontSize), parseFloat(s.lineHeight)]; };
  const withTokens = read();
  near(withTokens[0], token(w, 'var(--control-margin)'), 'the offset is --control-margin first');
  for (const n of ['--control-margin', '--page-margin', '--control-border', '--control-text-edge', '--radius-control', '--type-label', '--type-line-label']) p.style.setProperty(n, 'initial'); // not cssText: it would drop position-anchor
  await frames();
  const without = read();
  withTokens.forEach((x, i) => near(without[i], x, `without the tokens, measure ${i} (offset, max width, padding block, padding inline, radius, font size, line height)`));
});

await test('ui-tooltip: open under the pointer, a modal dialog opened elsewhere closes it, and the first Escape closes the dialog', async () => {
  await mount(`${save(14)}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
  const p = $('p'), t = $('t'), d = $('d');
  await away();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  eq(shape(p), OPEN, 'hover: open, the pointer stays on the trigger');
  d.showModal();
  await calm(p);
  eq([d.open, p.open], [true, false], 'the dialog took focus: the tooltip closed');
  await press('Escape');
  await until(() => !d.open, 500);
  eq(d.open, false, 'one Escape closed the dialog');
});

await test('ui-tooltip: side="above" opens over the trigger, side="end" to its right and side="start" to its left, one --control-margin away', async () => {
  for (const [side, at] of [['above', (p, t, g) => near(r(p).bottom, r(t).top - g, 'above: one --control-margin over')], ['end', (p, t, g) => { near(r(p).left, r(t).right + g, 'end: one --control-margin right'); near(r(p).top, r(t).top, 'end: tops aligned'); }], ['start', (p, t, g) => { near(r(p).right, r(t).left - g, 'start: one --control-margin left'); near(r(p).top, r(t).top, 'start: tops aligned'); }]]) {
    await mount(save(14, 'top:200px;left:300px', side));
    const p = $('p'), t = $('t');
    p.open = true;
    await calm(p);
    at(p, t, token($('w'), 'var(--control-margin)'));
  }
});

await test('ui-tooltip: removed while open it reads closed and is not shown when put back; for changed moves the anchor and the description; a cancelled beforetoggle leaves open false', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:60px;left:40px">A</ui-button><ui-button id="u" style="position:fixed;top:60px;left:200px">B</ui-button><ui-tooltip id="p" for="t">About</ui-tooltip></div>');
  const p = $('p'), t = $('t'), u = $('u'), host = p.parentElement;
  const anchored = (el) => el.style.getPropertyValue('anchor-name') !== '';
  eq([anchored(t), t.getAttribute('aria-describedby'), anchored(u), u.hasAttribute('aria-describedby')], [true, 'p', false, false], 'on t');
  p.for = 'u';
  await p.settled;
  eq([anchored(t), t.hasAttribute('aria-describedby'), anchored(u), u.getAttribute('aria-describedby')], [false, false, true, 'p'], 'moved to u, t released');
  p.open = true;
  await calm(p);
  p.remove();
  eq(p.open, false, 'removed while open: open reads false');
  host.append(p);
  await calm(p);
  eq([p.open, isOpen(p)], [false, false], 'put back: closed');
  const no = (e) => { if (e.newState === 'open') e.preventDefault(); };
  p.addEventListener('beforetoggle', no);
  p.open = true;
  await calm(p);
  eq(shape(p), SHUT, 'cancelled: open reads false again');
});

await test('ui-tooltip: its text is what the pointer hits: a trusted drag across it selects it, and it stays open', async () => {
  await mount(save(14));
  const p = $('p'), t = $('t');
  await away();
  getSelection()?.removeAllRanges();
  const tb = r(t);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await rest(p);
  const pb = r(p), s = getComputedStyle(p), y = Math.round(pb.top + pb.height / 2);
  const x0 = pb.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth) + 1, x1 = pb.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth) - 1;
  eq(getSelection()?.toString() ?? '', '', 'nothing selected first');
  await move(pb.left + 4, y);
  await drive([{ down: [Math.round(x0), y] }, { move: [Math.round((x0 + x1) / 2), y] }, { up: [Math.round(x1), y] }]);
  await calm(p);
  eq([(getSelection()?.toString() ?? '').trim().length > 4, p.contains(getSelection()?.anchorNode ?? null), isOpen(p)], [true, true, true], `a drag selected its text (${JSON.stringify(getSelection()?.toString())})`);
  getSelection()?.removeAllRanges();
});

for (const side of ['end', 'below']) {
  await test(`ui-tooltip: side="${side || 'below'}" at 15px, the pointer walks from the trigger out through its rounded corner and across the gap, and it stays open at every step`, async () => {
    await mount(`<div class="scope" id="w" style="font-size:15px"><ui-button id="t" style="position:fixed;top:200.5px;left:300.3px">Save</ui-button><ui-tooltip id="p" for="t" side="${side}">Saves the draft</ui-tooltip></div>`);
    const p = $('p'), t = $('t');
    await away();
    const tb = r(t);
    await move(tb.left + tb.width / 2, tb.top + tb.height / 2);
    await rest(p);
    eq(shape(p), OPEN, 'open on the trigger');
    const pb = r(p), radius = parseFloat(getComputedStyle(t).borderTopRightRadius);
    eq(radius > 2, true, `the trigger's corner is rounded (${radius}px)`);
    // Along the trigger's top edge (end) or right edge (below), 1.5px in: through the corner, outside its curve, then the gap.
    const path = side === 'end'
      ? Array.from({ length: Math.ceil(pb.left + 4 - (tb.right - radius)) }, (_, i) => [tb.right - radius + i, tb.top + 1.5])
      : Array.from({ length: Math.ceil(pb.top + 4 - (tb.bottom - radius)) }, (_, i) => [tb.right - 1.5, tb.bottom - radius + i]);
    const closedAt = [];
    for (const [x, y] of path) { await drive([{ move: [x, y] }]); await p.settled; if (!isOpen(p)) { closedAt.push([x, y]); break; } }
    eq(closedAt, [], 'open at every step of the walk');
  });
}

await test('ui-tooltip: a tooltip whose trigger leaves the document while it is open closes: after a hover, when the pointer moves; opened by script, at a press elsewhere', async () => {
  await mount(save(14));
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
  await mount(save(14));
  p = $('p');
  p.open = true;
  await calm(p);
  $('t').remove();
  // A press with no move before it, as a touch gives (a trusted mouse press moves first, which closes it by the move).
  document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  await calm(p);
  eq([p.open, isOpen(p)], [false, false], 'trigger gone, a press elsewhere: closed');
});

await test('ui-tooltip: a resting pointer opens it after its delay, not before; a pointer that leaves first opens nothing; focus from a key opens at once; a press opens nothing, then or after the delay', async () => {
  await mountAs(`<ui-button id="b0" style="position:fixed;top:300px;left:40px">Before</ui-button>${save(14, 'top:200px')}`);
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
  $('b0').focus();
  await press('Tab');
  await calm(p);
  eq([document.activeElement === t, ...shape(p)], [true, ...OPEN], 'Tab onto the trigger: open at once, with no wait');
  await press('Tab');
  await calm(p);
  eq(shape(p), SHUT, 'Tab away: closed');
  // A press on the trigger: in Chromium and Firefox it focuses the trigger, which must not open it at once; WebKit gives a button no focus on a click.
  await drive([{ down: [Math.round(tb.left + 10), Math.round(tb.top + tb.height / 2)] }]);
  await calm(p);
  eq(shape(p), SHUT, 'pressed: still closed before the delay');
  await drive([{ up: [Math.round(tb.left + 10), Math.round(tb.top + tb.height / 2)] }]);
  await wait(p.delay);
  await calm(p);
  eq(shape(p), SHUT, 'resting there after the press: still closed after the delay');
  p.delay = 0;
  await away();
  await calm(p);
  await move(tb.left + 10, tb.top + tb.height / 2);
  await wait(0);
  await calm(p);
  eq(shape(p), OPEN, 'delay 0: open on the next task');
});

await test('ui-tooltip: a pending open is dropped when the tooltip is removed or a modal dialog opens', async () => {
  await mount(`${save(14, 'top:200px')}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
  let p = $('p');
  const tb = r($('t'));
  await away();
  await move(tb.left + 10, tb.top + tb.height / 2);
  $('d').showModal();
  await wait(p.delay);
  await calm(p);
  eq(shape(p), SHUT, 'a modal dialog opened during the wait: not opened under it');
  $('d').close();
  await away();
  await mount(save(14, 'top:200px'));
  p = $('p');
  await move(tb.left + 10, tb.top + tb.height / 2);
  p.remove();
  await wait(p.delay);
  eq([p.open, isOpen(p)], [false, false], 'removed during the wait: not opened');
  await away();
});

// L-044: right to left, every side mirrors ltr's placement, by one anchor() inset per axis (under rtl Firefox put an area at or past the viewport's left edge).
await test('ui-tooltip: under dir=rtl each side is the mirror of ltr\'s: above and below from the trigger\'s right edge, flush at the viewport\'s left; start opens right of the trigger, end left of it', async () => {
  for (const side of ['', 'below', 'start', 'end']) {
    // Beside the trigger, the bottom case is mid-row: at the start edge's bottom corner an ltr area slides over its trigger instead of flipping, which the
    // rtl insets do not copy (core/popup.js).
    const cases = side === 'start' || side === 'end' ? [MIRROR_CASES[0], MIRROR_CASES[1], ['bottom:20px;left:400px;', 'bottom:20px;right:400px;', 'near the bottom, mid-row']] : MIRROR_CASES;
    await mirrored(`side ${side || 'above'}`, (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Save</ui-button>`
      + `<ui-tooltip id="p" for="t"${side ? ` side="${side}"` : ''}>Saves the draft now</ui-tooltip></div>`, async () => { $('p').open = true; return $('p'); }, cases);
  }
});

// The wiring is made again when `for` changes: the pointer that rests on the open popup sends the new one no pointerenter.
await test('ui-tooltip: its trigger changed while the pointer rests on it, the pointer leaving still closes it, at once or by way of the gap', async () => {
  for (const gap of [false, true]) {
    const at = 'style="position:fixed;top:60px;left:40px"';
    await mount(`<div class="scope" style="font-size:14px"><ui-button id="t" ${at}>Same</ui-button><ui-button id="t2" ${at}>Same</ui-button><ui-tooltip id="p" for="t2">Some text to rest on</ui-tooltip></div>`);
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

// A press closes it, and the next trigger's opens with no delay (Kim, 2026-12-27: close the gaps to Radix).
const over = (el) => { const b = r(el); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; };
const pair = (extra = '') => '<div class="scope" style="font-size:14px"><ui-button id="b0" style="position:fixed;top:300px;left:40px">Before</ui-button><ui-button id="a" style="position:fixed;top:140px;left:40px">Bold</ui-button><ui-tooltip id="pa" for="a">Bold text</ui-tooltip>'
  + `<ui-button id="b" style="position:fixed;top:140px;left:240px">Italic</ui-button><ui-tooltip id="pb" for="b">Slanted text</ui-tooltip>${extra}</div>`;

await test('ui-tooltip: a press of its trigger closes it, on the way down, and it stays closed under the resting pointer; a press before the delay drops the open; the pointer leaves and comes back: it opens, and closes when the pointer leaves though the trigger has the focus', async () => {
  await mount(pair());
  const p = $('pa'), at = over($('a'));
  await away(); document.activeElement?.blur();
  await move(...at); await rest(p);
  eq(shape(p), OPEN, 'hovered: open');
  await drive([{ down: at }]); await calm(p);
  eq(shape(p), SHUT, 'pressed, not yet released: closed');
  await drive([{ up: at }]); await rest(p);
  eq(shape(p), SHUT, 'resting there after the click, past the delay: closed');
  await move(at[0] + 3, at[1]); await rest(p);
  eq(shape(p), SHUT, 'moving within the trigger: closed');
  $('a').focus(); await calm(p);
  await away(); await move(...at); await rest(p);
  eq(shape(p), OPEN, 'left and back: open');
  await away(); await calm(p);
  eq(shape(p), SHUT, 'left again: closed, the focus of the press holds nothing open');
  await move(...at); await wait(p.delay / 6);
  await drive([{ click: at }]); await rest(p);
  eq(shape(p), SHUT, 'pressed before the delay: never opened');
  await away();
});

await test('ui-tooltip: Enter and Space on its trigger close it and it stays closed until focus leaves and comes back; a press that gave the focus, then Tab away and back: it opens', async () => {
  await mount(pair());
  const p = $('pa'); await away(); $('b0').focus();
  for (const key of ['Enter', ' ']) {
    await press('Tab'); await calm(p);
    eq([...shape(p), document.activeElement?.id], [...OPEN, 'a'], 'Tab onto the trigger: open');
    await press(key); await rest(p);
    eq([...shape(p), document.activeElement?.id], [...SHUT, 'a'], `${key === ' ' ? 'Space' : key}: closed, focus on the trigger`);
    await press('Shift+Tab'); await calm(p);
  }
  await drive([{ click: over($('a')) }]); $('a').focus(); await away(); await calm(p);
  eq(shape(p), SHUT, 'pressed by the mouse: closed');
  $('b0').focus(); await press('Tab'); await calm(p);
  eq(shape(p), OPEN, 'focus left and came back: open');
});

const OVER_ALL = '<dialog id="d" style="position:fixed;inset:0;margin:0;width:100%;height:100%"><form method="dialog"><button id="in" style="position:fixed;top:400px;left:400px">Close</button></form></dialog>';
for (const how of ['its button', 'Enter on its button', 'Escape']) for (const rests of how === 'Escape' ? [false, true] : [false]) await test(`ui-tooltip: a dialog a click on its trigger opened, closed by ${how}, gives the focus back and the tooltip stays shut, the pointer ${rests ? 'still where it pressed' : 'elsewhere'}; a key that moves the focus there opens it, and so does the pointer`, async () => {
  await mount(pair(OVER_ALL)); const p = $('pa'), a = $('a'), d = $('d'), at = over(a); await away();
  a.addEventListener('click', () => { a.focus(); d.showModal(); }); // focused here: WebKit gives a button none on a click, and the dialog gives back what had it
  const round = async () => {
    await drive([{ click: at }]); await calm(p); eq([d.open, shape(p)], [true, SHUT], 'pressed, the dialog open');
    if (!rests) await away();
    await press('Tab'); // a key that moves the focus inside the dialog is none that brings it back
    if (how === 'Escape') await press('Escape'); else if (how === 'Enter on its button') { $('in').focus(); await press('Enter'); } else await drive([{ click: over($('in')) }]);
    await until(() => !d.open); await rest(p); eq([d.open, document.activeElement === a, shape(p)], [false, true, SHUT], 'closed: the focus is back, the tooltip shut');
  };
  await round();
  if (rests) await move(at[0] + 1, at[1]), await rest(p), eq(shape(p), SHUT, 'the resting pointer moves a little: shut');
  await away(); await press('Tab'); await press('Shift+Tab'); await calm(p);
  eq([document.activeElement === a, shape(p)], [true, OPEN], 'Tab away and back: open');
  document.activeElement.blur(); await calm(p); eq(shape(p), SHUT, 'left');
  await round(); await away(); await move(...at); await rest(p); eq(shape(p), OPEN, 'the pointer over it again: open');
  document.activeElement.blur(); await away(); await calm(p); eq(shape(p), SHUT, 'left again'); a.focus(); await calm(p);
  eq(shape(p), OPEN, 'after that a script\'s focus opens it, as ever'); a.blur(); await away();
});
await test('ui-tooltip: a dialog Enter on its trigger opened gives the focus back and the tooltip opens, after a click there too; focus given by a script to another trigger opens that one, whatever was pressed', async () => {
  await mount(pair(OVER_ALL)); const p = $('pa'), a = $('a'), d = $('d'); await away(); a.addEventListener('click', () => d.showModal());
  $('b0').focus(); await press('Tab'); eq([document.activeElement === a, shape(p)], [true, OPEN], 'Tab');
  await drive([{ click: over(a) }]); await away(); await press('Escape'); await until(() => !d.open); a.focus(); await calm(p); eq([document.activeElement === a, shape(p)], [true, SHUT], 'after a click: shut');
  await press('Enter'); await calm(p); eq([d.open, shape(p)], [true, SHUT], 'Enter'); await press('Escape'); await until(() => !d.open); await calm(p);
  eq([document.activeElement === a, shape(p)], [true, OPEN], 'given back: open'); a.blur(); await calm(p);
  await drive([{ click: over(a) }]); await away(); d.close(); a.blur(); $('b').focus(); await calm($('pb')); eq(shape($('pb')), OPEN, 'another trigger'); $('b').blur();
});

await test('ui-tooltip: from one trigger to the next within 300 ms the next opens with no delay, in both directions; later, or back on the same one, it waits', async () => {
  await mount(pair()); const pa = $('pa'), pb = $('pb'), A = over($('a')), B = over($('b'));
  pa.delay = 500; pb.delay = 500; await away(); document.activeElement?.blur();
  await move(...A); await calm(pa);
  eq(shape(pa), SHUT, 'the first waits'); await rest(pa); eq(shape(pa), OPEN, 'and opens');
  await move(...B); await wait(20); await calm(pb);
  eq([shape(pa), shape(pb)], [SHUT, OPEN], 'the next opens at once, the first closed');
  // On a loaded machine the driver's two moves may land more than 300 ms apart: the time between the leave and the entry is read, and such a try is made again.
  let left = 0, gap = Infinity;
  $('b').addEventListener('pointerleave', () => { left = performance.now(); }); $('a').addEventListener('pointerenter', () => { gap = performance.now() - left; });
  for (let n = 0; n < 8; n++) {
    if (n) { await away(); await wait(320); await move(...B); await rest(pb); }
    await away(); await wait(40); await move(...A); await wait(20); await calm(pa);
    if (gap < 280) break;
  }
  eq([gap < 280, shape(pa), shape(pb)], [true, OPEN, SHUT], 'over a gap between them: at once');
  await away(); await move(...A); await wait(20); await calm(pa);
  eq(shape(pa), SHUT, 'back on the same one: it waits'); await away();
  await move(...B); await rest(pb); await away(); await wait(320); await move(...A); await wait(20); await calm(pa);
  eq(shape(pa), SHUT, 'after more than 300 ms: it waits'); await away();
});

await test('ui-tooltip: tooltips removed while open leave nothing on the document: after thirty of them, and a garbage collection, the next still opens with no delay', async () => {
  // WebKit: a listener whose signal is AbortSignal.any([...]) outlives its abort once garbage is collected, and each one left here told the document's record that a trigger is gone.
  for (let n = 0; n < 30; n++) { await mount(pair()); await away(); $('a').focus(); await calm($('pa')); }
  for (let k = 0; k < 40; k++) { const junk = []; for (let i = 0; i < 40000; i++) junk.push({ i, a: [i] }); await wait(5); }
  await mount(pair()); const pa = $('pa'), pb = $('pb'); pa.delay = 40; pb.delay = 5000; await away(); document.activeElement?.blur();
  let left = 0, gap = Infinity; $('a').addEventListener('pointerleave', () => { left = performance.now(); }); $('b').addEventListener('pointerenter', () => { gap = performance.now() - left; });
  for (let n = 0; n < 8 && gap >= 280; n++) { // a loaded machine's moves may land too far apart: tried again, as above
    await away(); await wait(320); await move(...over($('a'))); await rest(pa); eq(shape(pa), OPEN, 'the first');
    await away(); await move(...over($('b'))); await wait(20); await calm(pb);
  }
  eq([gap < 280, shape(pb)], [true, OPEN], 'the next, over a gap'); await away();
});

await test('ui-tooltip: one closed by a press, Escape, a script or its removal does not spare the next its delay; one held open by the focus does', async () => {
  for (const how of ['press', 'Escape', 'script', 'removal', 'focus']) {
    await mount(pair()); const pa = $('pa'), pb = $('pb'), A = over($('a')), B = over($('b'));
    pa.delay = 40; pb.delay = 500; await away(); document.activeElement?.blur();
    if (how === 'focus') $('a').focus(); else await move(...A);
    await rest(pa); eq(shape(pa), OPEN, `${how}: the first is open`);
    if (how === 'press') await drive([{ click: A }]); else if (how === 'Escape') await press('Escape'); else if (how === 'script') pa.open = false; else if (how === 'removal') pa.remove();
    await move(...B); await wait(20); await calm(pb);
    eq(shape(pb), how === 'focus' ? OPEN : SHUT, `${how}: the next`);
    await away();
  }
});
