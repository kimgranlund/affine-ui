// Tests of <ui-popover> (kit/components/popover), the pilot of the overlays family (docs/loops/parity/plan.md, F1).
// A test loads its own CSS and define file. Every expected length is a probe of its token, not a literal. Input is trusted (drive).
import '../components/popover/popover.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import { stage, eq, test, mount, drive, mid, press, until, wait, listOf, selectKit, mirrored, MIRROR_CASES, frames } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../components/popover/popover.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('popover.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.05)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const token = (at, value) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;height:0;width:${value}`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const isOpen = (p) => p.matches(':popover-open');
/** The popover's shape: the property, the platform, the custom state, the trigger's aria-expanded. */
const shape = (p) => [p.open, isOpen(p), p.matches(':state(open)'), p.trigger?.getAttribute('aria-expanded') ?? null];
const OPEN = [true, true, true, 'true'], SHUT = [false, false, false, 'false'];
// `open` follows the browser's own close (Escape, a press outside) at its toggle, a task that may come after any number of frames
// (WebKit, 46ms after the hide in a serial full check: L-474), so calm also waits until `open` agrees with :popover-open.
const calm = async (p) => { await p.settled; await frames(); await p.settled; await until(() => p.open === isOpen(p), 1000); await p.settled; };
/** Holds each trusted `toggle` of `el` for `ms` and fires it then, as WebKit did in a serial full check, 46ms after its hide (L-474). Returns the undo. */
const lateToggle = (el, ms) => {
  const late = (/** @type {ToggleEvent} */ e) => { if (e.target !== el || !e.isTrusted) return; e.stopImmediatePropagation(); setTimeout(() => el.dispatchEvent(new ToggleEvent('toggle', { oldState: e.oldState, newState: e.newState })), ms); };
  window.addEventListener('toggle', late, true);
  return () => window.removeEventListener('toggle', late, true);
};
const click = async (el) => { await drive([{ click: mid(el) }]); };

const share = (f, extra = '', side = '') => `<div class="scope" id="w" style="font-size:${f}px"><ui-button id="t" style="position:fixed;top:60px;left:40px;${extra}">Share</ui-button>`
  + `<ui-popover id="p" for="t" aria-label="Share"${side ? ` side="${side}"` : ''}><p id="txt" style="margin:0">Anyone with the link can view.</p><ui-button id="copy">Copy link</ui-button></ui-popover>`
  + `<ui-button id="out" style="position:fixed;top:300px;left:400px">Elsewhere</ui-button></div>`;

for (const f of [10, 14, 22]) {
  await test(`ui-popover: geometry at 10, 14 and 22px (${f}px): one --control-margin under its trigger at its start edge; surface padding less the border, surface radius, --control-border edge, capped at the viewport less two page margins`, async () => {
    await mount(share(f));
    const p = $('p'), t = $('t'), w = $('w');
    eq([...shape(p), r(p).height], [...SHUT, 0], 'closed first: not open, nothing drawn');
    p.open = true;
    await calm(p);
    eq(shape(p), OPEN, 'open after open = true');
    const s = getComputedStyle(p), border = token(w, 'var(--control-border)');
    near(r(p).top, r(t).bottom + token(w, 'var(--control-margin)'), 'top: one --control-margin under the trigger');
    near(r(p).left, r(t).left, 'left: the trigger\'s start edge');
    near(parseFloat(s.paddingTop), token(w, 'var(--levels-surface-padding)') - border, 'padding');
    near(parseFloat(s.paddingLeft), token(w, 'var(--levels-surface-padding)') - border, 'padding left');
    near(parseFloat(s.borderTopWidth), border, 'border');
    near(parseFloat(s.borderTopLeftRadius), token(w, 'var(--radius-surface)'), 'radius');
    near(parseFloat(s.maxWidth), token(w, 'calc(100vw - 2 * var(--page-margin))'), 'max width');
    const paint = (v) => { const i = document.createElement('i'); i.style.color = v; w.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    eq([s.boxShadow, s.backgroundColor, s.borderTopColor, s.color], ['none', paint('var(--color-over-2)'), paint('var(--color-edge)'), paint('var(--color-ink)')], 'over-2, the dialog level rung; edge, ink, no shadow');
  });
}

await test('ui-popover: a long line is capped at the widest step (--popup-cap), or the viewport less two page margins, and wraps', async () => {
  await mount(share(14));
  const p = $('p'), w = $('w');
  $('txt').textContent = 'word '.repeat(600);
  p.open = true;
  await calm(p);
  near(r(p).width, Math.min(token(w, 'calc(100vw - 2 * var(--page-margin))'), token(w, 'var(--popup-cap)')), 'width at the cap: the widest step, or the viewport less two page margins where that is less');
  eq(r(p).height > 2 * token(w, 'var(--control-height)'), true, 'the line wraps');
});

await test('ui-popover: near the bottom of the viewport it flips above, the gap mirrored; side="above" opens above; side="end" opens right and flips left at the right edge', async () => {
  const view = document.documentElement;
  await mount(share(14, `top:${view.clientHeight - 50}px`));
  let p = $('p'), t = $('t'), gap = token($('w'), 'var(--control-margin)');
  p.open = true;
  await calm(p);
  eq(r(p).top > r(t).bottom, false, 'not below: no room');
  near(r(p).bottom, r(t).top - gap, 'flipped above, the gap mirrored');

  await mount(share(14, 'top:300px', 'above'));
  p = $('p'); t = $('t');
  p.open = true;
  await calm(p);
  near(r(p).bottom, r(t).top - gap, 'side above: over the trigger');

  await mount(share(14, '', 'end'));
  p = $('p'); t = $('t');
  p.open = true;
  await calm(p);
  eq(r(p).left > r(t).left, true, 'side end: to the right');
  near(r(p).left, r(t).right + gap, 'side end: one --control-margin right of the trigger');
  near(r(p).top, r(t).top, 'side end: tops aligned');

  await mount(share(14, `left:${view.clientWidth - 120}px`, 'end'));
  p = $('p'); t = $('t');
  p.open = true;
  await calm(p);
  near(r(p).right, r(t).left - gap, 'side end at the right edge: flipped to the left, the gap mirrored');
});

await test('ui-popover: the trigger gets aria-controls, aria-haspopup="dialog" and aria-expanded; the author\'s aria-haspopup stays; role dialog; disconnecting removes what it wrote', async () => {
  await mount('<ui-button id="t">Share</ui-button><ui-popover id="p" for="t" aria-label="Share"><ui-button>Copy</ui-button></ui-popover><ui-button id="t2" aria-haspopup="true">More</ui-button><ui-popover id="p2" for="t2" aria-label="More"></ui-popover>');
  const t = $('t'), p = $('p');
  eq([t.getAttribute('aria-controls'), t.getAttribute('aria-haspopup'), t.getAttribute('aria-expanded'), p.getAttribute('popover'), p.internals.role], ['p', 'dialog', 'false', 'auto', 'dialog'], 'the trigger\'s attributes, the popover\'s');
  eq($('t2').getAttribute('aria-haspopup'), 'true', 'the author\'s aria-haspopup');
  p.remove();
  await wait(0);
  eq([t.hasAttribute('aria-controls'), t.hasAttribute('aria-haspopup'), t.hasAttribute('aria-expanded')], [false, false, false], 'removed with the popover');
});

await test('ui-popover: keys: Enter on the trigger opens it with focus on the first focusable inside; Escape closes it and focus returns to the trigger; Space opens it; Tab out of it closes it', async () => {
  await mount(share(14));
  const p = $('p'), t = $('t');
  t.focus();
  eq(shape(p), SHUT, 'closed first');
  await press('Enter');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 'copy'], 'Enter: open, focus on the first focusable');
  await press('Escape');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...SHUT, 't'], 'Escape: closed, focus on the trigger');
  await press(' ');
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 'copy'], 'Space: open');
  await press('Tab');
  await calm(p);
  eq([...shape(p), document.activeElement?.id === 'copy'], [...SHUT, false], 'Tab out of it: closed, focus not inside');
});

await test('ui-popover: the pointer path: a click on the trigger opens it, a click inside keeps it, a click on the trigger closes it and does not open it again, a click outside closes it and focus returns to the trigger', async () => {
  await mount(share(14));
  const p = $('p'), t = $('t');
  eq(shape(p), SHUT, 'closed first');
  await click(t);
  await calm(p);
  eq(shape(p), OPEN, 'a click on the trigger opens it');
  await click($('txt'));
  await calm(p);
  eq(shape(p), OPEN, 'a click on its text keeps it open');
  // Held as a person holds it: the browser's light dismiss (and its toggle) may land between the press and the click.
  await drive([{ down: mid(t) }]);
  await wait(150);
  await drive([{ up: mid(t) }]);
  await calm(p);
  await wait(50);
  eq(shape(p), SHUT, 'a held press on the trigger while open closes it, and it stays closed');
  await click(t);
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...OPEN, 'copy'], 'open again, focus inside');
  const blank = r(stage);
  await drive([{ click: [Math.round(blank.right - 10), Math.round(document.documentElement.clientHeight - 10)] }]);
  await calm(p);
  await until(() => document.activeElement === t, 500);
  eq([...shape(p), document.activeElement?.id], [...SHUT, 't'], 'a click on nothing outside: closed, focus back on the trigger');
  await click(t);
  await calm(p);
  await click($('out'));
  await calm(p);
  eq([...shape(p), document.activeElement?.id], [...SHUT, 'out'], 'a click on another control outside: closed, focus stays there');
});

await test('ui-popover: two on one page: each anchored to its own trigger; opening the second closes the first', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="a" style="position:fixed;top:40px;left:40px">A</ui-button><ui-popover id="pa" for="a" aria-label="A"><ui-button>One</ui-button></ui-popover>'
    + '<ui-button id="b" style="position:fixed;top:200px;left:300px">B</ui-button><ui-popover id="pb" for="b" aria-label="B"><ui-button>Two</ui-button></ui-popover></div>');
  const pa = $('pa'), pb = $('pb');
  await click($('a'));
  await calm(pa);
  eq([shape(pa), shape(pb)], [OPEN, SHUT], 'A open, B closed');
  near(r(pa).left, r($('a')).left, 'A at its trigger');
  await click($('b'));
  await calm(pb);
  await calm(pa);
  eq([shape(pa), shape(pb)], [SHUT, OPEN], 'B open, A closed');
  near(r(pb).left, r($('b')).left, 'B at its trigger');
  eq(r(pb).top > r($('b')).bottom, true, 'B under its trigger');
});

await test('ui-popover: inside an open modal dialog: it opens over the dialog, Escape closes it and the dialog stays open; the next Escape closes the dialog', async () => {
  await mount('<dialog id="d"><ui-button id="t">Share</ui-button><ui-popover id="p" for="t" aria-label="Share"><ui-button id="copy">Copy link</ui-button></ui-popover></dialog>');
  const d = $('d'), p = $('p'), t = $('t');
  d.showModal();
  t.focus();
  eq([d.open, ...shape(p)], [true, ...SHUT], 'dialog open, popover closed');
  await press('Enter');
  await calm(p);
  eq([d.open, ...shape(p), document.activeElement?.id], [true, ...OPEN, 'copy'], 'popover open over the dialog, focus inside');
  const at = mid($('copy'));
  eq(document.elementFromPoint(...at)?.closest('ui-popover') === p, true, 'the popover is hit, not inert');
  await press('Escape');
  await calm(p);
  eq([d.open, ...shape(p), document.activeElement?.id], [true, ...SHUT, 't'], 'Escape: popover closed, dialog open, focus on the trigger');
  await press('Escape');
  await until(() => !d.open, 500);
  eq(d.open, false, 'the next Escape closes the dialog');
});

await test('ui-popover: a trigger with aria-disabled="true" opens nothing; a cancelled beforetoggle leaves open false; close() closes it and says whether it was open', async () => {
  await mount('<div class="scope" style="font-size:14px"><button id="t" aria-disabled="true" style="position:fixed;top:60px;left:40px">Share</button><ui-popover id="p" for="t" aria-label="Share"><ui-button id="copy">Copy link</ui-button></ui-popover></div>');
  const p = $('p'), t = $('t');
  let clicks = 0;
  t.addEventListener('click', () => clicks++);
  await click(t);
  await calm(p);
  eq([...shape(p), clicks], [...SHUT, 1], 'aria-disabled trigger: clicked, and closed');
  t.removeAttribute('aria-disabled');
  const no = (e) => { if (e.newState === 'open') e.preventDefault(); };
  p.addEventListener('beforetoggle', no);
  p.open = true;
  await calm(p);
  eq(shape(p), SHUT, 'cancelled: open reads false again');
  p.removeEventListener('beforetoggle', no);
  await click(t);
  await calm(p);
  eq(shape(p), OPEN, 'open');
  eq(p.close(), true, 'close() of an open one');
  await calm(p);
  eq([...shape(p), p.close()], [...SHUT, false], 'closed; close() again says false');
});

await test('ui-popover: a trigger written after its popover is found when parsing ends; for changed moves it to the new trigger', async () => {
  // A parser that is still running when the popover connects: document.write into a frame whose kit is already defined.
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:400px;height:300px;top:0;left:0;border:0';
  const kit = new URL('../components/popover/popover.define.js', import.meta.url).href;
  frame.srcdoc = `<script type="module" src="${kit}"></script>`;
  stage.append(frame);
  await until(() => frame.contentDocument?.readyState === 'complete' && frame.contentWindow.customElements?.get('ui-popover'), 3000);
  const fd = frame.contentDocument;
  fd.open();
  fd.write('<ui-popover id="p" for="t" aria-label="X"></ui-popover>');
  const during = [fd.readyState, fd.getElementById('p')?.trigger ?? null];
  fd.write('<button id="t">T</button>');
  fd.close();
  await until(() => fd.getElementById('t')?.hasAttribute('aria-controls'), 1000);
  eq([...during, fd.getElementById('t').getAttribute('aria-controls')], ['loading', null, 'p'], 'not found while parsing, found when parsing ends');
  frame.remove();
  await mount('<ui-button id="t">A</ui-button><ui-button id="u">B</ui-button><ui-popover id="p" for="t" aria-label="X"></ui-popover>');
  const p = $('p');
  eq([$('t').getAttribute('aria-controls'), $('u').hasAttribute('aria-controls')], ['p', false], 'on t first');
  p.for = 'u';
  await p.settled;
  eq([$('t').hasAttribute('aria-controls'), $('u').getAttribute('aria-controls'), p.trigger?.id], [false, 'p', 'u'], 'moved to u');
});

const pick = [['a', 'Alpha'], ['b', 'Beta'], ['c', 'Gamma']];
for (const modal of [false, true]) {
  await test(`ui-popover: a ui-select's list open inside it takes the first Escape${modal ? ' (inside a modal dialog, which stays open)' : ''}; the second closes the popover and focus returns to the trigger`, async () => {
    const inner = `<ui-button id="t" style="position:fixed;top:60px;left:40px">Share</ui-button><ui-popover id="p" for="t" aria-label="Share">${selectKit('pick', 'Plan', pick)}</ui-popover>`;
    await mount(`<div class="scope" style="font-size:14px">${modal ? `<dialog id="d">${inner}</dialog>` : inner}</div>`);
    const p = $('p'), t = $('t'), box = $('pick'), d = $('d');
    if (d) d.showModal();
    await click(t);
    await calm(p);
    eq(shape(p), OPEN, 'open');
    await click(box);
    await until(() => listOf(box).matches(':popover-open'));
    eq([document.activeElement === box, isOpen(p)], [true, true], 'list open, focus on the select');
    await press('Escape');
    await calm(p);
    eq([listOf(box).matches(':popover-open'), ...shape(p), document.activeElement === box, d ? d.open : null], [false, ...OPEN, true, d ? true : null], 'first Escape: the list closes only');
    // The browser's close: its toggle is a task, which may run after any number of frames; here it is held 150ms.
    const undo = lateToggle(p, 150);
    await press('Escape');
    await calm(p);
    undo();
    await until(() => document.activeElement === t, 500);
    eq([...shape(p), document.activeElement?.id, d ? d.open : null], [...SHUT, 't', d ? true : null], 'second Escape, its toggle 150ms late: the popover closes, focus on the trigger');
  });
}

await test('ui-popover: side="start" opens left of the trigger, one --control-margin away, tops aligned, and flips right at the left edge', async () => {
  await mount(share(14, 'left:300px', 'start'));
  let p = $('p'), t = $('t');
  const gap = token($('w'), 'var(--control-margin)');
  p.open = true;
  await calm(p);
  near(r(p).right, r(t).left - gap, 'side start: one --control-margin left of the trigger');
  near(r(p).top, r(t).top, 'side start: tops aligned');
  await mount(share(14, 'left:0px', 'start'));
  p = $('p'); t = $('t');
  p.open = true;
  await calm(p);
  near(r(p).left, r(t).right + gap, 'side start at the left edge: flipped to the right, the gap mirrored');
});

await test('ui-popover: open at a 16px scope, without the tokens its offset and caps equal those with them (the fallbacks are the tokens at 16px)', async () => {
  await mount(share(16));
  const p = $('p'), t = $('t'), w = $('w');
  p.open = true;
  await calm(p);
  const read = () => { const s = getComputedStyle(p); return [r(p).top - r(t).bottom, parseFloat(s.maxWidth), parseFloat(s.maxHeight), parseFloat(s.paddingTop), parseFloat(s.borderTopLeftRadius)]; };
  const withTokens = read();
  near(withTokens[0], token(w, 'var(--control-margin)'), 'the offset is --control-margin first');
  for (const n of ['--control-margin', '--page-margin', '--control-border', '--levels-surface-padding', '--radius-surface']) p.style.setProperty(n, 'initial'); // not cssText: it would drop position-anchor
  await frames();
  const without = read();
  withTokens.forEach((x, i) => near(without[i], x, `without the tokens, measure ${i} (offset, max width, max height, padding, radius)`));
});

await test('ui-popover: focus that was inside returns to the trigger on close even when the focused element was removed; focus that never was inside is not moved', async () => {
  await mount(share(14));
  let p = $('p'), t = $('t');
  p.open = true;
  await calm(p);
  eq(document.activeElement?.id, 'copy', 'focus inside');
  $('copy').remove();
  eq(document.activeElement === document.body, true, 'focus fell to the body');
  p.close();
  await calm(p);
  await until(() => document.activeElement === t, 500);
  eq(document.activeElement?.id, 't', 'back on the trigger: the focusin listener held it');

  await mount(`<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:60px;left:40px">Share</ui-button><ui-popover id="p" for="t" aria-label="Share"><p>Nothing to focus.</p></ui-popover></div>`);
  p = $('p'); t = $('t');
  document.activeElement?.blur();
  p.open = true;
  await calm(p);
  eq([isOpen(p), document.activeElement === document.body], [true, true], 'open, focus never went inside');
  p.close();
  await calm(p);
  await wait(50);
  eq([isOpen(p), document.activeElement === t], [false, false], 'closed: the trigger did not take focus');
});

await test('ui-popover: removing an open popover closes it (open reads false) and putting it back does not show it; for changed releases the old trigger\'s anchor', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="t" style="position:fixed;top:60px;left:40px">A</ui-button><ui-button id="u" style="position:fixed;top:60px;left:200px">B</ui-button><ui-popover id="p" for="t" aria-label="X"><ui-button>One</ui-button></ui-popover></div>');
  const p = $('p'), t = $('t'), u = $('u'), host = p.parentElement;
  const anchored = (el) => el.style.getPropertyValue('anchor-name') !== '';
  eq([anchored(t), anchored(u)], [true, false], 'anchored on t');
  p.for = 'u';
  await p.settled;
  eq([anchored(t), anchored(u), p.style.getPropertyValue('position-anchor') === u.style.getPropertyValue('anchor-name')], [false, true, true], 'for changed: t released, u anchored, the popover follows u');
  p.open = true;
  await calm(p);
  p.remove();
  eq(p.open, false, 'removed while open: open reads false');
  host.append(p);
  await calm(p);
  eq([p.open, isOpen(p)], [false, false], 'put back: still closed');
});

for (const f of [10, 14, 22]) {
  await test(`ui-popover: width at ${f}px: its content, measured at the open, rounded up to whole steps of the control height, at least its trigger's width below it`, async () => {
    await mount(share(f) + `<ui-button id="wide" style="position:fixed;top:200px;left:40px;width:40em">A trigger wider than the popover</ui-button><ui-popover id="q" for="wide" aria-label="Wide"><p style="margin:0">Short.</p></ui-popover>`);
    const p = $('p'), q = $('q'), w = $('w'), step = token(w, 'var(--popup-step)');
    const content = (el) => parseFloat(el.style.getPropertyValue('--popup-content'));
    p.open = true;
    await calm(p);
    const k = r(p).width / step;
    eq([content(p) > r($('t')).width, Math.abs(k - Math.round(k)) < 0.001], [true, true], `wider than its trigger, whole steps (${k})`);
    near(r(p).width, Math.min(token(w, 'var(--popup-cap)'), Math.ceil(content(p) / step - 0.001) * step), 'its content rounded up to the next step, at most the widest step');
    p.open = false;
    await calm(p);
    q.open = true;
    await calm(q);
    eq(content(q) < r($('wide')).width, true, 'its content is narrower than its trigger');
    near(r(q).width, r($('wide')).width, 'as wide as its trigger, exactly');
    q.open = false;
    await calm(q);
  });
}

// L-044: right to left, every side mirrors ltr's placement, by one anchor() inset per axis (under rtl Firefox put an area at or past the viewport's left edge;
// Chromium and WebKit drew it unmirrored): below and above from the trigger's right edge, flush with the viewport's left edge where it would run past it, flipped
// near the bottom; start is the right of the trigger and end the left, each flipped to the other side when it does not fit.
await test('ui-popover: under dir=rtl each side is the mirror of ltr\'s: below and above from the trigger\'s right edge, flush at the viewport\'s left, flipped near the bottom; start opens right of the trigger, end left of it', async () => {
  // The text ends in a letter: a trailing full stop is a neutral that rtl puts in a run of its own, which loses the kerning before it and makes the text about 1px
  // wider, enough to cross a whole step where a machine's font (Inter, installed) puts the width near one (L-410).
  for (const side of ['', 'above', 'start', 'end']) {
    // Beside the trigger, the bottom case is mid-row: at the start edge's bottom corner an ltr area slides over its trigger instead of flipping, which the
    // rtl insets do not copy (core/popup.js).
    const cases = side === 'start' || side === 'end' ? [MIRROR_CASES[0], MIRROR_CASES[1], ['bottom:20px;left:400px;', 'bottom:20px;right:400px;', 'near the bottom, mid-row']] : MIRROR_CASES;
    await mirrored(`side ${side || 'below'}`, (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Share</ui-button>`
      + `<ui-popover id="p" for="t" aria-label="Share"${side ? ` side="${side}"` : ''}><p style="margin:0">Anyone with the link can view</p></ui-popover></div>`, async () => { $('p').open = true; return $('p'); }, cases);
  }
});

await test('ui-popover: on open an [autofocus] inside takes the focus before the first focusable: a kit control\'s text too; not one hidden, inert, disabled, unfocusable or in a closed popup of its own', async () => {
  const pop = (inside) => `<div style="padding:20px"><ui-button id="t">Filter</ui-button><ui-popover id="p" for="t" aria-label="Filter">${inside}</ui-popover></div>`;
  const opened = async (inside) => { await mount(pop(inside)); $('t').focus(); await press('Enter'); await calm($('p')); const a = document.activeElement; return [a.id || a.parentElement.id, $('p').open]; };
  const first = '<ui-button id="first">Close</ui-button>', last = '<ui-button id="last">Apply</ui-button>';
  eq(await opened(`${first}<input id="q">${last}`), ['first', true], 'none: the first focusable, as before');
  eq(await opened(`${first}<input id="q" autofocus><input id="q2" autofocus>${last}`), ['q', true], 'a native input, the first of two');
  eq(await opened(`${first}<ui-input id="q" aria-label="Find" autofocus></ui-input>${last}`), ['q', true], 'a ui-input: its text part');
  eq(await opened(`${first}<ui-button id="q" autofocus>Go</ui-button>${last}`), ['q', true], 'a ui-button');
  eq(await opened(`${first}<p id="q" tabindex="-1" autofocus>Read this</p>${last}`), ['q', true], 'an element a script may focus');
  const off = ['<input hidden autofocus>', '<input style="visibility:hidden" autofocus>', '<div inert><input autofocus></div>', '<input disabled autofocus>', '<ui-button disabled autofocus>Off</ui-button>', '<fieldset disabled><ui-input aria-label="Off" autofocus></ui-input></fieldset>',
    '<ui-button aria-disabled="true" autofocus>Off</ui-button>', '<p autofocus>Text</p>', '<div popover style="display:block"><input id="nested" autofocus></div>'];
  for (const x of off) eq(await opened(`${first}${x}${last}`), ['first', true], `${x}: passed over, the first focusable`);
  eq(await opened(`${first}${off.join('')}<input id="q" autofocus>${last}`), ['q', true], 'and the next that can take it does');
});

const row = (extra = '', at = 'top:200px;left:60px;width:420px;height:50px', button = 'position:absolute;right:10px;top:5px') => `<div class="scope" style="font-size:14px"><div id="row" style="position:fixed;${at};"><span id="cell">Order 12</span><ui-button id="t" style="${button}">Edit</ui-button></div>`
  + `<div id="other" style="position:fixed;top:400px;left:200px;width:100px;height:30px"></div><ui-popover id="p" for="t" aria-label="Edit" ${extra}><p id="txt" style="margin:0">Item</p><ui-button id="in">Save</ui-button></ui-popover></div>`;
const named = (id) => $(id).style.getPropertyValue('anchor-name');

await test('ui-popover anchor: placed against the element it names, its width its content\'s; the trigger keeps the click, aria-expanded and the focus back; a press on the anchor beside the trigger closes it', async () => {
  await mount(row('anchor="row"'));
  const p = $('p'), t = $('t'), gap = token(document.querySelector('.scope'), 'var(--control-margin)');
  eq([named('row') !== '', named('t')], [true, ''], 'the row is named, the trigger is not');
  await click(t); await calm(p);
  eq([shape(p), document.activeElement.id, $('row').hasAttribute('aria-expanded'), $('row').hasAttribute('aria-controls')], [OPEN, 'in', false, false], 'a click on the trigger opens it, and the trigger alone says so');
  near(r(p).left, r($('row')).left, 'the row\'s start edge'); near(r(p).top, r($('row')).bottom + gap, 'one margin under the row');
  eq(r(p).width < r($('row')).width, true, 'not stretched to the row');
  await click(t); await calm(p);
  eq([shape(p), document.activeElement.id], [SHUT, 't'], 'a press on the trigger, inside the anchor, closes it and does not open it again; focus on the trigger');
  await click(t); await calm(p); eq(shape(p), OPEN, 'open again');
  await click($('cell')); await calm(p); eq(shape(p), SHUT, 'a press on the anchor off the trigger is outside');
  await press('Escape');
  t.focus(); await press('Enter'); await calm(p); await press('Escape'); await calm(p);
  eq([shape(p), document.activeElement.id], [SHUT, 't'], 'Escape gives the focus to the trigger');
});

await test('ui-popover anchor: set, changed and removed is followed, open or not, as `for` is; an unknown id and one inside it are the trigger; every name written is taken back', async () => {
  await mount(row());
  const p = $('p'), gap = token(document.querySelector('.scope'), 'var(--control-margin)');
  const under = (id, what) => { near(r(p).left, r($(id)).left, `${what}: left`); near(r(p).top, r($(id)).bottom + gap, `${what}: top`); };
  const names = () => ['t', 'row', 'other'].filter((id) => named(id) !== '');
  p.open = true; await calm(p);
  under('t', 'no anchor'); eq(names(), ['t'], 'no anchor: the trigger is named');
  p.anchor = 'row'; await calm(p); under('row', 'set while open'); eq([names(), p.getAttribute('anchor')], [['row'], 'row'], 'the trigger\'s name went');
  p.setAttribute('anchor', 'other'); await calm(p); under('other', 'changed'); eq(names(), ['other'], 'the row\'s name went');
  p.for = 'none'; await calm(p); under('other', 'a trigger that is gone leaves the anchor'); eq(names(), ['other'], 'still the anchor');
  p.for = 't'; await calm(p);
  $('t').style.width = '300px'; $('t').style.right = 'auto';
  p.anchor = 'row'; await calm(p); eq([p.matches(':state(anchored)'), r(p).width < 300], [true, true], 'against the row: narrower than the trigger');
  p.anchor = 'nobody'; await calm(p); under('t', 'an unknown id'); eq([names(), p.matches(':state(anchored)'), r(p).width >= 300], [['t'], false, true], 'the trigger again, and at least as wide as it');
  p.anchor = 'txt'; await calm(p); under('t', 'an id inside it'); eq([names(), named('txt')], [['t'], ''], 'the trigger again');
  p.anchor = 'row'; await calm(p);
  p.removeAttribute('anchor'); await calm(p); under('t', 'removed');
  p.anchor = 'row'; await calm(p); p.remove(); await wait(0);
  eq([names(), p.style.getPropertyValue('position-anchor')], [[], ''], 'gone from the page: no name is left');
});

await test('ui-popover anchor: its room is read against the anchor: with none below or above it, it is capped on the roomier side of the anchor, though the trigger has room under it', async () => {
  const h = document.documentElement.clientHeight;
  // The row leaves 150px above and 90px below; the trigger at its top has the row's height besides.
  await mount(row('anchor="row"', `top:150px;left:60px;width:420px;height:${h - 240}px`));
  const p = $('p'), gap = token(document.querySelector('.scope'), 'var(--control-margin)');
  $('txt').style.height = '200px';
  p.open = true; await calm(p);
  eq([p.matches(':state(capped)'), p.matches(':state(capped-above)')], [true, true], 'capped, above: the larger room');
  near(r(p).bottom, r($('row')).top - gap, 'one margin over the row');
  p.anchor = ''; await calm(p);
  eq(p.matches(':state(capped)'), false, 'against the trigger: it fits below');
  near(r(p).top, r($('t')).bottom + gap, 'under the trigger');
});

await test('ui-popover anchor: right to left it is placed at the mirror of left to right, against the anchor', async () => {
  await mirrored('ui-popover anchor', (dir, at) => `<div dir="${dir}" class="scope" style="font-size:14px"><div id="row" style="position:fixed;${at}width:200px;height:40px;display:flex;justify-content:flex-end"><ui-button id="t">Edit</ui-button></div><ui-popover id="p" for="t" anchor="row" aria-label="Edit"><p style="margin:0;width:260px">Item</p></ui-popover></div>`, async () => { $('p').open = true; await calm($('p')); return $('p'); });
  // The row's start edge, not the trigger's at its other end.
  for (const [dir, edge] of [['ltr', 'left'], ['rtl', 'right']]) {
    await mount(`<div dir="${dir}" class="scope" style="font-size:14px"><div id="row" style="position:fixed;top:100px;left:300px;width:400px;height:40px;display:flex;justify-content:flex-end"><ui-button id="t">Edit</ui-button></div><ui-popover id="p" for="t" anchor="row" aria-label="Edit"><p style="margin:0">Item</p></ui-popover></div>`);
    $('p').open = true; await calm($('p'));
    near(r($('p'))[edge], r($('row'))[edge], `${dir}: the row's ${edge} edge`);
  }
});

// align="end": the popup's inline end at its trigger's (its anchor's).
const ended = (dir, at, extra = '', w = 260) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-button id="t" style="position:fixed;${at}">Share</ui-button><ui-popover id="p" for="t" align="end" aria-label="Share"${extra}><p style="margin:0;width:${w}px">Anyone with the link</p></ui-popover></div>`;
const opened = async () => { const p = $('p'); p.open = true; await calm(p); await frames(); return p; };

await test('ui-popover align="end": its inline end is its trigger\'s, below and above, ltr and rtl; flipped above near the bottom; at the edge its end would leave, it stays in the viewport', async () => {
  const vw = document.documentElement.clientWidth;
  for (const dir of ['ltr', 'rtl']) {
    const end = (el) => (dir === 'rtl' ? r(el).left : r(el).right);
    for (const [at, extra, what] of [['top:60px;left:400px', '', 'below'], ['top:300px;left:400px', ' side="above"', 'above'], ['bottom:20px;left:400px', '', 'near the bottom']]) {
      await mount(ended(dir, at, extra));
      const p = await opened(), t = $('t');
      eq(r(p).width > r(t).width + 50, true, `${dir} ${what}: a popup wider than its trigger`);
      near(end(p), end(t), `${dir} ${what}: end at end`);
      if (what === 'below') eq(r(p).top > r(t).bottom, true, `${dir}: under it`);
      else eq(r(p).bottom < r(t).top, true, `${dir} ${what}: over it`);
    }
    // At the inline start corner the popup, ending at the trigger, would run off: it stays in.
    for (const at of [dir === 'rtl' ? 'top:60px;right:4px' : 'top:60px;left:4px', dir === 'rtl' ? 'bottom:8px;right:4px' : 'bottom:8px;left:4px']) {
      await mount(ended(dir, at));
      const p = await opened(), b = r(p), t = r($('t'));
      eq([b.left >= -0.05, b.right <= vw + 0.05, b.top >= -0.05, b.bottom <= document.documentElement.clientHeight + 0.05], [true, true, true, true], `${dir} at ${at}: inside the viewport (${b.left}, ${b.right})`);
      eq(b.bottom <= t.top + 0.05 || b.top >= t.bottom - 0.05, true, `${dir} at ${at}: not over the trigger`);
    }
    await mount(ended(dir, dir === 'rtl' ? 'top:60px;left:4px' : 'top:60px;right:4px'));
    near(end(await opened()), end($('t')), `${dir}: at the end edge, end at end`);
  }
});

await test('ui-popover align="end": against the anchor, capped where it fits neither way, and followed when align changes while open; side start and end ignore it', async () => {
  const h = document.documentElement.clientHeight;
  for (const dir of ['ltr', 'rtl']) {
    const end = (el) => (dir === 'rtl' ? r(el).left : r(el).right);
    await mount(`<div class="scope" dir="${dir}" style="font-size:14px"><div id="row" style="position:fixed;top:100px;left:300px;width:400px;height:40px;display:flex"><ui-button id="t">Edit</ui-button></div><ui-popover id="p" for="t" anchor="row" align="end" aria-label="Edit"><p style="margin:0;width:200px">Item</p></ui-popover></div>`);
    let p = await opened();
    near(end(p), end($('row')), `${dir} anchor: end at the anchor's end`);
    p.align = 'start'; await calm(p); await frames();
    near(dir === 'rtl' ? r(p).right : r(p).left, dir === 'rtl' ? r($('row')).right : r($('row')).left, `${dir}: start again while open`);
    p.align = 'end'; await calm(p); await frames();
    near(end(p), end($('row')), `${dir}: and end`);
    await mount(ended(dir, `top:${Math.round(h / 2) - 20}px;left:400px`));
    $('p').firstElementChild.style.height = `${h}px`;
    p = await opened();
    eq(p.matches(':state(capped)'), true, `${dir}: capped`);
    near(end(p), end($('t')), `${dir} capped: end at end`);
    eq(p.matches(':state(capped-flush)'), false, `${dir} capped: not flush`);
    if (dir === 'rtl') {
      // Capped by the right edge, where ending at the trigger's left would cross it: flush right.
      await mount(ended(dir, `top:${Math.round(h / 2) - 20}px;right:4px`));
      $('p').firstElementChild.style.height = `${h}px`;
      p = await opened();
      eq([p.matches(':state(capped)'), p.matches(':state(capped-flush)')], [true, true], 'rtl capped at the right edge: flush');
      near(r(p).right, document.documentElement.clientWidth, 'rtl: flush with the right edge');
      // Start again while open: the room is read again, or the flush mark would put it at the left edge.
      p.align = 'start'; await calm(p); await frames();
      near(r(p).right, r($('t')).right, 'rtl: start at start');
      eq(p.matches(':state(capped-flush)'), false, 'rtl: no longer flush');
    }
    // Moved while open: the end stays with the trigger's.
    await mount(ended(dir, 'top:100px;left:400px'));
    p = await opened();
    $('t').style.left = '500px';
    window.dispatchEvent(new Event('resize'));
    await frames(); await calm(p);
    near(end(p), end($('t')), `${dir}: the trigger moved while open: end at end`);
    await mount(ended(dir, 'top:200px;left:400px', ' side="end"'));
    const beside = await opened();
    near(r(beside).top, r($('t')).top, `${dir} side end: tops level, as without align`);
    eq(dir === 'rtl' ? r(beside).right < r($('t')).left : r(beside).left > r($('t')).right, true, `${dir} side end: beside it`);
  }
});

// `align` is also an old presentational attribute, which the browser turns into a text-align.
await test('ui-popover align: the attribute places the popover and leaves its text as the page has it', async () => {
  for (const dir of ['ltr', 'rtl']) {
    for (const align of ['start', 'end']) {
      for (const [around, want] of [['', 'start'], ['text-align:center', 'center']]) {
        await mount(`<div style="${around}">${ended(dir, 'top:60px;left:400px').replace('align="end"', `align="${align}"`)}</div>`);
        eq(getComputedStyle((await opened()).firstElementChild).textAlign, want, `${dir} align ${align} in ${around || 'a plain page'}`);
      }
    }
  }
});
