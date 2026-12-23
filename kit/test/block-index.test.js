// Tests of <block-index> (kit/blocks/index), step L8 of docs/loops/pages/plan.md: rows as one Tab stop moved by the arrows, Enter,
// the search and its counts, the preview by focus (at once), by a press (at once), by a mouse (after the delay), by the button (touch), the live specimen,
// Tab into and out of the preview, Escape inside a modal dialog, and no shadow. L-036 (D72): where the block holds a stage the preview stands on it,
// centred, keeping the last row shown; where it does not, the preview floats over the rows (no row moves), and hover opens it in both.
// Trusted input through drive. Each fixture has four rows or more, one of them hidden by the author, so a wrong path lands elsewhere.
// A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/index/index.define.js';
import '../components/switch/switch.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import '../components/popover/popover.define.js';
import { openDialog } from '../core/dialog.js';
import { eq, test, mount, drive, press, wait, until, pageSheets, stage } from './harness.js';
import { settled } from '../core/signals.js';
import { signal } from '../core/signals.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale } from '../core/locale.js';

for (const href of ['../components/popover/popover.css', '../patterns/index/index.css', '../patterns/preview/preview.css', '../patterns/dialog/dialog.css', '../patterns/sheet/sheet.css', '../blocks/index/index.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const NAMES = ['button', 'secret', 'select', 'switch', 'slider'];
const row = (n, { hidden = false, tpl = `<p style="margin:0">The ${n}, live.</p>` } = {}) => `<tr id="bi-r-${n}"${hidden ? ' hidden' : ''}><td><a href="#bi-${n}">${n}</a>`
  + `${tpl === null ? '' : `<template data-part="preview">${tpl}</template>`}<ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button></td><td data-figure>${n.length}</td></tr>`;
/** button, secret (hidden by the author, and its text holds "se"), select, switch, slider. */
const ROWS = (tpl) => NAMES.map((n) => row(n, { hidden: n === 'secret', tpl: tpl?.(n) })).join('');
const block = (rows, { search = true, delay = '' } = {}) => `<block-index id="bi"${delay === '' ? '' : ` delay="${delay}"`}>${search ? '<ui-input data-part="search" type="search" aria-label="Filter"></ui-input>' : ''}`
  + `<table class="index" data-part="table" aria-label="Everything"><thead><tr><th scope="col">Name</th><th scope="col" data-figure>N</th></tr></thead><tbody>${rows}</tbody></table>`
  + '<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index>';
/** A 300px block at 14px text: past a list of a sidebar (240px) the rest (60px) holds no 9H (270px), so it has no stage and the preview floats; `width: 1000` gives it a 760px stage beside a 240px list. */
const fixture = async (opts = {}, tpl, width = 300) => {
  const w = await mount(`<div class="scope" style="font-size:14px"><ui-button id="bi-before">Before</ui-button><div style="width:${width}px">${block(ROWS(tpl), opts)}</div><ui-button id="bi-after">After</ui-button></div>`);
  const bi = w.querySelector('#bi');
  return { w, bi, pv: bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]'), stage: bi.querySelector(':scope > [data-part="stage"]'), search: bi.querySelector(':scope > [data-part="search"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`) };
};
const focused = () => { const a = document.activeElement; if (!a) return null; if (a.closest('[data-part="search"]')) return 'search'; return a.getAttribute('href') ?? (a.id || a.localName); };
/** [previewing, shown (a popover open, or in flow on the stage and drawn), the row, the text]. */
const onStage = (pv) => !pv.hasAttribute('popover') && pv.getClientRects().length > 0;
/** What the preview shows: on a stage its card's text (the caption is read apart), floating all of it. */
const cardOf = (pv) => pv.querySelector(':scope > [data-part="card"]') ?? pv;
const open = (f) => [f.bi.matches(':state(previewing)'), f.pv.matches(':popover-open') || onStage(f.pv), f.bi.previewRow?.id ?? null, cardOf(f.pv).textContent.trim()];
const CLOSED = [false, false, null, ''];
const shown = (f, n) => [true, true, `bi-r-${n}`, `The ${n}, live.`];
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (el) => el.getBoundingClientRect();
const mid = (el) => { const b = box(el); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; };
const away = () => [document.documentElement.clientWidth - 4, document.documentElement.clientHeight - 4];
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

await test('block-index: rows are one Tab stop: Tab from before goes to the search, then the first row, then past the block; Shift+Tab comes back to the row last focused', async () => {
  const f = await fixture();
  f.w.querySelector('#bi-before').focus();
  eq(focused(), 'bi-before', 'starts before the block');
  await press('Tab');
  eq(focused(), 'search', 'the search first');
  await press('Tab');
  eq(focused(), '#bi-button', 'then the first row');
  await press('Tab');
  eq(focused(), 'bi-after', 'then out: no other row, no preview button, nothing in the preview is a stop');
  f.link('select').focus();
  await press('Tab');
  await press('Shift+Tab');
  eq(focused(), '#bi-select', 'back on the row last focused');
  eq(NAMES.filter((n) => n !== 'secret').map((n) => f.link(n).tabIndex), [-1, 0, -1, -1], 'exactly the row last focused is the stop');
});

await test('block-index: Down and Up move over the rows shown, the author\'s hidden row skipped; End and Home; Up on the first row goes to the search, Down in the search to the first row', async () => {
  const f = await fixture();
  f.link('button').focus();
  eq(focused(), '#bi-button', 'on the first row');
  await press('ArrowDown');
  eq(focused(), '#bi-select', 'Down skips the hidden row');
  await press('ArrowDown');
  eq(focused(), '#bi-switch', 'Down again');
  await press('ArrowUp');
  eq(focused(), '#bi-select', 'Up');
  await press('End');
  eq(focused(), '#bi-slider', 'End');
  await press('Home');
  eq(focused(), '#bi-button', 'Home');
  await press('ArrowUp');
  eq(focused(), 'search', 'Up on the first row goes to the search');
  await press('ArrowDown');
  eq(focused(), '#bi-button', 'Down in the search goes to the first row');
});

await test('block-index: Enter on a focused row follows its link', async () => {
  const f = await fixture();
  history.replaceState(null, '', location.pathname + location.search);
  f.link('select').focus();
  eq(location.hash, '', 'no hash before');
  await press('Enter');
  await until(() => location.hash === '#bi-select', 1000);
  eq(location.hash, '#bi-select', 'Enter followed the select row\'s link');
  history.replaceState(null, '', location.pathname + location.search);
});

await test('block-index: the search filters by text, without the preview button\'s and never the author\'s hidden row; counts; Down lands on the first row shown', async () => {
  const f = await fixture();
  eq([f.bi.count, f.bi.matches(':state(filtered)')], [4, false], 'four rows shown, not filtered');
  f.search.focus();
  await drive([{ type: 'se' }]);
  await settled();
  eq([f.bi.count, f.bi.matches(':state(filtered)'), NAMES.map((n) => f.tr(n).hidden)], [1, true, [true, true, false, true, true]], '"se": only select; the author\'s secret stays hidden');
  await press('ArrowDown');
  eq(focused(), '#bi-select', 'Down from the search lands on the first row shown, not the first row');
  f.search.focus();
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }, { type: 'prev' }]);
  await settled();
  eq(f.bi.count, 0, '"prev" matches no row: the button\'s text is left out');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }, { press: 'Backspace' }, { press: 'Backspace' }, { type: 'SW' }]);
  await settled();
  eq([f.bi.count, f.tr('switch').hidden], [1, false], 'case-insensitive: "SW" is the switch');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }]);
  await settled();
  eq([f.bi.count, f.bi.matches(':state(filtered)'), f.tr('secret').hidden], [4, false, true], 'empty: all four again, the author\'s row still hidden');
});

await test('block-index: focus on a row opens its preview at once, and moving to another row moves it; it sits beside the row, 9H wide, no shadow', async () => {
  const f = await fixture();
  eq(open(f), CLOSED, 'closed before');
  f.link('button').focus();
  eq(open(f), shown(f, 'button'), 'open at once, with the button row\'s template');
  await press('ArrowDown');
  eq(open(f), shown(f, 'select'), 'the select row\'s now');
  await frames();
  const p = box(f.pv), r = box(f.tr('select'));
  near(p.left, r.right + token(f.w, '--control-margin'), 'beside the row, one --control-margin away');
  near(p.top, r.top, 'at the row\'s top');
  near(p.width, 9 * token(f.w, '--control-height'), '9H wide');
  eq([getComputedStyle(f.pv).boxShadow, getComputedStyle(f.bi).boxShadow, getComputedStyle(f.tr('select')).boxShadow], ['none', 'none', 'none'], 'no shadow');
  f.search.focus();
  eq(open(f), CLOSED, 'focus on the search closes it');
});

await test('block-index: a mouse opens it after the delay (not at 100 ms, open by 200), crosses the gap into it, and leaving both closes it', async () => {
  const f = await fixture();
  await drive([{ move: away() }]);
  eq(open(f), CLOSED, 'closed before');
  let t0 = 0;
  f.tr('switch').addEventListener('pointerover', () => { t0 ||= performance.now(); });
  await drive([{ move: mid(f.link('switch')) }]);
  eq(t0 > 0, true, 'the pointer is over the row');
  await wait(Math.max(0, 100 - (performance.now() - t0)));
  eq(open(f), CLOSED, 'not open at 100 ms');
  await wait(Math.max(0, 200 - (performance.now() - t0)));
  eq(open(f), shown(f, 'switch'), 'open by 200 ms');
  const r = box(f.tr('switch')), p = box(f.pv);
  await drive([{ move: [Math.round(r.right - 2), Math.round(r.top + 4)] }, { move: [Math.round((r.right + p.left) / 2), Math.round(r.top + 4)] }, { move: mid(f.pv) }]);
  await wait(300);
  eq(open(f), shown(f, 'switch'), 'still open with the pointer in the preview, after crossing the gap');
  await drive([{ move: away() }]);
  await wait(300);
  eq(open(f), CLOSED, 'closed after leaving both');
});

await test('block-index: a block put under a resting pointer opens nothing until the pointer moves, and keeps the focused row\'s preview', async () => {
  const before = await fixture(), rest = mid(before.link('button'));
  await drive([{ move: away() }, { move: rest }]);
  before.w.remove();
  await frames();
  const f = await fixture();
  eq(document.elementFromPoint(...rest)?.closest('tr')?.id, 'bi-r-button', 'the fixture: the new block\'s first row is under the pointer');
  await wait(400);
  eq(open(f), CLOSED, 'the page moved, not the person: nothing opens');
  f.link('switch').focus();
  f.w.style.paddingTop = '1px'; // the rows move under the pointer again
  await wait(400);
  eq(open(f), shown(f, 'switch'), 'the focused row keeps its preview');
  await drive([{ move: [rest[0] + 3, rest[1]] }]);
  await until(() => f.bi.previewRow?.id === 'bi-r-button', 1000);
  eq(open(f), shown(f, 'button'), 'the first move on the row it rested on is pointing: its preview opens');
  await drive([{ move: away() }]);
});

await test('block-index: a row hidden by visibility while a hover waits opens no preview (drawnOnPage, L-405)', async () => {
  const f = await fixture();
  await drive([{ move: away() }]);
  await drive([{ move: mid(f.link('switch')) }]);
  eq(open(f), CLOSED, 'nothing open while the delay runs');
  f.tr('switch').style.visibility = 'hidden';
  await wait(300);
  eq(open(f), CLOSED, 'a row made visibility: hidden before the delay ends opens nothing');
  f.tr('switch').style.visibility = '';
  await drive([{ move: away() }]);
});

await test('block-index: a touch over a row opens nothing; the preview button toggles it, and is drawn only where the pointer cannot hover', async () => {
  const f = await fixture();
  const b = f.tr('slider').querySelector('[data-part="preview-button"]');
  f.link('slider').dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'touch' }));
  await wait(250);
  eq(open(f), CLOSED, 'a touch hover opens nothing');
  b.click();
  await settled();
  eq(open(f), shown(f, 'slider'), 'the button opens it');
  b.click();
  await settled();
  eq(open(f), CLOSED, 'the button again closes it');
  eq(getComputedStyle(b).display === 'none', matchMedia('(hover: hover)').matches, 'the button is not drawn exactly where the pointer can hover');
  b.click();
  await settled();
  eq(open(f), shown(f, 'slider'), 'open again, focus left where it was');
  f.search.value = 'bu'; // a script's filter: focus on the search would close it by itself
  f.search.dispatchEvent(new Event('input', { bubbles: true }));
  await settled();
  eq([f.tr('slider').hidden, open(f)], [true, CLOSED], 'a row filtered out closes its preview');
});

await test('block-index: the specimen in the preview is live: a trusted click toggles a switch inside it; Tab from the row reaches it, and past it leaves and closes', async () => {
  const f = await fixture({}, (n) => `<p style="margin:0">The ${n}, live.</p><ui-switch id="bi-sw-${n}" aria-label="${n} on"></ui-switch>`);
  f.link('switch').focus();
  const sw = f.pv.querySelector('#bi-sw-switch');
  eq([!!sw, sw?.checked], [true, false], 'the switch was cloned in, off');
  await settled();
  await drive([{ click: mid(sw) }]);
  await settled();
  eq([sw.checked, f.pv.matches(':popover-open')], [true, true], 'clicked on, and the preview stayed open');
  f.link('switch').focus();
  await press('Tab');
  eq(document.activeElement, sw, 'Tab from the row is in the preview');
  await press('Tab');
  eq([focused(), open(f)[0]], ['bi-after', false], 'Tab past it leaves the block, and the preview closes');
});

await test('block-index: inside a modal dialog.dialog, the first Escape closes only the preview, the next the dialog; Escape from inside the preview puts focus on the row', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><dialog class="dialog" id="bi-d" aria-label="Everything"><div style="width:300px">${block(ROWS((n) => `<p style="margin:0">The ${n}, live.</p><ui-switch aria-label="${n} on"></ui-switch>`))}</div></dialog></div>`);
  const d = w.querySelector('#bi-d'), bi = w.querySelector('#bi'), pv = bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]');
  d.showModal();
  bi.querySelector('a[href="#bi-select"]').focus();
  eq([d.open, pv.matches(':popover-open')], [true, true], 'dialog and preview open');
  await press('Escape');
  eq([d.open, pv.matches(':popover-open'), focused()], [true, false, '#bi-select'], 'the first Escape closed the preview only');
  await press('ArrowDown');
  eq([pv.matches(':popover-open'), bi.previewRow?.id], [true, 'bi-r-switch'], 'the next row opens it again');
  await press('Tab');
  eq(pv.contains(document.activeElement), true, 'focus in the preview');
  await press('Escape');
  eq([d.open, pv.matches(':popover-open'), focused()], [true, false, '#bi-switch'], 'Escape from inside it closes it and puts focus on its row, without opening it again');
  await press('Escape');
  eq(d.open, false, 'the next Escape closes the dialog');
});

await test('block-index: in a narrow frame the preview floats over the rows under its row, its end edge on the row\'s, and no row moves', async () => {
  const kit = new URL('../blocks/index/index.define.js', import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" style="font-size:14px">${block(ROWS())}</div>` });
  frame.style.cssText = 'display:block;width:360px;height:400px;border:0';
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.customElements?.get('block-index') && frame.contentDocument.querySelector('#bi')?.count === 4, 5000);
  const doc = frame.contentDocument, bi = doc.querySelector('#bi'), pv = bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]'), tr = doc.querySelector('#bi-r-select'), next = doc.querySelector('#bi-r-switch');
  const before = [tr, next].map((x) => x.getBoundingClientRect().top);
  eq(pv.matches(':popover-open'), false, 'closed before');
  doc.querySelector('a[href="#bi-select"]').focus();
  await new Promise((r) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(r)));
  const p = pv.getBoundingClientRect(), r = tr.getBoundingClientRect(), n = next.getBoundingClientRect(), gap = token(doc.querySelector('.scope'), '--control-margin');
  const at = `preview ${[p.left, p.top, p.width, p.height].map(Math.round)}, row ${[r.left, r.top, r.right, r.bottom].map(Math.round)}, next ${Math.round(n.top)}, frame ${doc.documentElement.clientWidth}x${doc.documentElement.clientHeight}`;
  eq([bi.matches(':state(staged)'), pv.matches(':popover-open'), pv.parentElement.matches('[data-part="stage"]')], [false, true, true], `no stage: a popover, still in the stage part (${at})`);
  near(p.top, r.bottom + gap, `one margin under its row (${at})`);
  near(p.right, Math.min(r.right, doc.documentElement.clientWidth - gap), `its end edge on the row's (${at})`);
  near(p.width, 9 * (4 * 14 - 26), `9H wide (${at})`);
  eq([tr.getBoundingClientRect().top, next.getBoundingClientRect().top], before, 'no row moved');
  eq(p.top < n.bottom && p.bottom > n.top, true, `it floats over the next row (${at})`);
  doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  eq([pv.matches(':popover-open'), pv.getAttribute('popover'), pv.childNodes.length], [false, 'manual', 0], 'Escape closes it: an empty manual popover again');
  frame.remove();
});

await test('block-index: [hidden] on the block hides it (its own rule: it sets display); a hidden search or table is not drawn (the browser\'s rule) and leaves no row shown', async () => {
  const f = await fixture();
  eq([box(f.bi).height > 0, box(f.search).height > 0], [true, true], 'drawn before');
  f.bi.hidden = true;
  eq(box(f.bi).height, 0, 'a hidden block is not drawn, with its regions in it');
  f.bi.hidden = false;
  f.search.hidden = true;
  eq(box(f.search).height, 0, 'a hidden search is not drawn');
  f.bi.querySelector('table').hidden = true;
  eq([box(f.bi.querySelector('table')).height, f.bi.count], [0, 0], 'a hidden table is not drawn, and no row is shown');
  f.bi.hidden = true;
  eq(box(f.bi).height, 0, 'a hidden block is not drawn');
});

await test('block-index: Escape with a ui-select\'s list open inside the preview closes the list only; the next closes the preview and puts focus on the row', async () => {
  const f = await fixture({}, (n) => `<ui-select id="bi-sel-${n}" aria-label="${n} pick"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>`);
  f.link('select').focus();
  const sel = f.pv.querySelector('#bi-sel-select');
  await settled();
  await press('Tab');
  eq(document.activeElement, sel, 'the select in the preview has focus');
  await press('Enter');
  await sel.settled;
  eq([sel.open, f.pv.matches(':popover-open')], [true, true], 'its list is open, in the open preview');
  await press('Escape');
  await sel.settled;
  eq([sel.open, f.pv.matches(':popover-open'), document.activeElement === sel], [false, true, true], 'the first Escape closed the list only');
  await press('Escape');
  eq([open(f), focused()], [CLOSED, '#bi-select'], 'the next closed the preview, focus on its row');
});

await test('block-index: with no preview part written, it makes one at the end, a manual popover marked data-created, filled from the right row', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><div style="width:300px">${block(ROWS()).replace('<div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div>', '')}</div></div>`);
  const bi = w.querySelector('#bi');
  eq([bi.lastElementChild.matches('[data-part="stage"][data-created]'), bi.lastElementChild.childElementCount], [true, 0], 'the stage is made at once, last, empty');
  bi.querySelector('a[href="#bi-switch"]').focus();
  const pv = bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]');
  eq([pv?.parentElement === bi.lastElementChild, pv?.className, pv?.getAttribute('popover'), pv?.hasAttribute('data-created'), pv?.matches(':popover-open'), pv?.textContent.trim()],
    [true, 'preview', 'manual', true, true, 'The switch, live.'], 'made in the stage, a manual popover, open with the switch row\'s template');
  eq(bi.querySelectorAll('[data-part="preview"]:not(template)').length, 1, 'one, and no row\'s template was taken for it');
});


/** A frame on the test kit: `body` is its markup; resolves when block-index is defined and counts `rows`. */
const framed = async (body, w, h, rows) => {
  const kit = new URL('../blocks/index/index.define.js', import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0">${body}` });
  frame.style.cssText = `display:block;width:${w}px;height:${h}px;border:0`;
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.customElements?.get('block-index') && frame.contentDocument.querySelector('#bi')?.count === rows, 5000);
  return frame;
};
const overlap = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

for (const F of [14, 22]) {
  await test(`block-index at ${F}px in a 360px frame, the table indented: the preview never covers the row it belongs to, and stays in the frame`, async () => {
    const frame = await framed(`<div class="scope" style="font-size:${F}px;margin-left:100px">${block(ROWS((n) => `<p style="margin:0;height:380px">The ${n}, live, taller than the room above or below most rows.</p>`), { search: false })}</div>`, 360, 460, 4);
    const doc = frame.contentDocument, pv = doc.querySelector('#bi > [data-part="stage"] > [data-part="preview"]'), vw = doc.documentElement.clientWidth, vh = doc.documentElement.clientHeight;
    const seen = [];
    for (const n of NAMES.filter((x) => x !== 'secret')) {
      const tr = doc.querySelector(`#bi-r-${n}`);
      doc.querySelector(`a[href="#bi-${n}"]`).focus(); // the row before closes as this one opens, so a row's place is read after
      const r = tr.getBoundingClientRect();
      if (r.bottom > vh) continue;
      const p = pv.getBoundingClientRect();
      seen.push(n);
      eq([pv.matches(':popover-open') || onStage(pv), overlap(p, r), p.left >= -0.5 && p.right <= vw + 0.5], [true, false, true],
        `${n}: open, off its row, within the frame's width (preview ${[p.left, p.top, p.right, p.bottom].map(Math.round)}, row ${[r.left, r.top, r.right, r.bottom].map(Math.round)})`);
    }
    eq(seen.length >= 2, true, 'two rows or more were measured');
    frame.remove();
  });
}

await test('block-index: beside its row, the pointer travels into the preview over the next row and operates a control in it; no other row opens', async () => {
  const f = await fixture({}, (n) => `<p style="margin:0">The ${n}, live.</p><ui-switch id="bi-sw-${n}" aria-label="${n} on"></ui-switch>`);
  await drive([{ move: away() }]);
  await drive([{ move: mid(f.link('select')) }]);
  await until(() => f.bi.previewRow === f.tr('select'), 1000);
  const r = box(f.tr('select')), p = box(f.pv), sw = f.pv.querySelector('#bi-sw-select'), [sx, sy] = mid(sw), next = box(f.tr('switch'));
  eq([p.left >= r.right, sy > next.top], [true, true], 'beside its row, and the switch lies lower than the next row\'s top');
  // Down and right: across the next row, then into the preview.
  await drive([{ move: [Math.round(r.right - 20), Math.round(next.top + next.height / 2)] }, { move: [Math.round(r.right - 2), Math.round(next.top + next.height / 2)] }, { move: [Math.round(p.left + 4), sy] }, { move: [sx, sy] }]);
  await wait(300);
  eq(f.bi.previewRow?.id, 'bi-r-select', 'still the select row\'s preview: the grazed row opened nothing');
  await drive([{ click: [sx, sy] }]);
  await settled();
  eq([sw.checked, f.bi.previewRow?.id], [true, 'bi-r-select'], 'the switch in it toggled');
});

await test('block-index: with no stage and no room beside the rows, hover opens a floating preview under its row, the pointer moving down the names opens the next row\'s, and the links below stay clickable', async () => {
  // A 60 ms delay (L-028: the suite's time): every wait below is more than twice it. The block hugs the window's end, so nothing fits beside a row.
  const w = await mount(`<div class="scope" style="font-size:14px;position:fixed;top:0;right:0;width:300px">${block(ROWS(), { delay: 60 })}</div>`);
  const f = { w, bi: w.querySelector('#bi'), link: (n) => w.querySelector(`a[href="#bi-${n}"]`), tr: (n) => w.querySelector(`#bi-r-${n}`) };
  f.pv = f.bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]');
  const tops = NAMES.filter((n) => n !== 'secret').map((n) => box(f.tr(n)).top);
  await drive([{ move: away() }, { move: [Math.round(box(f.link('select')).left + 4), mid(f.link('select'))[1]] }]);
  await wait(150);
  eq([open(f), f.pv.matches(':popover-open'), f.bi.matches(':state(staged)')], [shown(f, 'select'), true, false], 'hover opens it, floating');
  eq(overlap(box(f.pv), box(f.tr('switch'))) && box(f.pv).top >= box(f.tr('select')).bottom, true, 'under its row, over the next one');
  eq(NAMES.filter((n) => n !== 'secret').map((n) => box(f.tr(n)).top), tops, 'no row moved');
  await drive([{ move: [Math.round(box(f.link('switch')).left + 4), mid(f.link('switch'))[1]] }]);
  await wait(150);
  eq(open(f), shown(f, 'switch'), 'down the names to the next row: its preview, the float at the end side left the names in reach');
  history.replaceState(null, '', location.pathname + location.search);
  await drive([{ click: [Math.round(box(f.link('slider')).left + 4), mid(f.link('slider'))[1]] }]);
  await until(() => location.hash === '#bi-slider', 1000);
  eq([location.hash, open(f)[2]], ['#bi-slider', 'bi-r-slider'], 'the link of a row below followed, and the press opened its preview');
  history.replaceState(null, '', location.pathname + location.search);
});

await test('block-index: a press on a row opens its preview at once, the link\'s click still followed; a pending hover gives way to it; the second click on Preview closes what the first opened, floating or on a stage', async () => {
  const f = await fixture();
  history.replaceState(null, '', location.pathname + location.search);
  await drive([{ move: away() }, { move: mid(f.tr('select').cells[1]) }, { down: mid(f.tr('select').cells[1]) }]);
  eq(open(f), shown(f, 'select'), 'a press on the row (not its link) opened it at once');
  await drive([{ release: true }, { move: away() }]);
  await drive([{ click: mid(f.link('switch')) }]);
  await until(() => location.hash === '#bi-switch', 1000);
  eq([location.hash, open(f)], ['#bi-switch', shown(f, 'switch')], 'a click on a link: followed, and its row\'s preview open');
  history.replaceState(null, '', location.pathname + location.search);
  for (const width of ['300px', '1000px']) {
    f.bi.parentElement.style.width = width;
    await frames();
    const b = f.tr('slider').querySelector('[data-part="preview-button"]');
    b.style.display = 'inline-flex'; // drawn, as where the pointer cannot hover
    await drive([{ move: away() }]);
    await drive([{ click: mid(b) }]);
    await settled();
    eq([open(f), f.bi.matches(':state(staged)')], [shown(f, 'slider'), width === '1000px'], `${width}: the first click on Preview opens it`);
    eq(overlap(box(f.pv), box(b)), false, `${width}: the preview does not cover the button`);
    await drive([{ click: mid(b) }]);
    await settled();
    eq(open(f), CLOSED, `${width}: the second click closes it`);
  }
});

const STAGED = (n) => `<p style="margin:0">The ${n}, live.</p><ui-switch id="bi-sw-${n}" aria-label="${n} on"></ui-switch>`;
const shownLive = (n) => [true, true, `bi-r-${n}`, `The ${n}, live.`];
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const centre = (b) => [b.left + b.width / 2, b.top + b.height / 2];

await test('block-index on a stage (1000px at 14px: the rest past a sidebar holds 9H): hover shows the row\'s preview in the stage at its top start, not tied to its row; the row is filled; leaving keeps it; grounds; no shadow', async () => {
  const f = await fixture({ delay: 60 }, STAGED, 1000);
  await frames();
  const st = box(f.stage), t = box(f.bi.querySelector('table'));
  eq(f.bi.matches(':state(staged)'), true, 'staged');
  const side = token(f.w, '--layout-sidebar-width');
  near(st.width, 1000 - side, 'the stage is the rest of the block');
  near(st.left, t.right, 'beside the table, on its end');
  near(t.width, side, 'the list is a sidebar wide');
  eq([open(f), getComputedStyle(f.pv).display], [CLOSED, 'none'], 'the stage starts empty');
  const places = [];
  for (const n of ['button', 'slider']) {
    await drive([{ move: away() }, { move: mid(f.link(n)) }]);
    await wait(150);
    eq([open(f), f.pv.hasAttribute('popover'), f.pv.parentElement === f.stage, f.pv.querySelector(':scope > [data-part="caption"]')?.textContent], [shownLive(n), false, true, String(n.length)], `${n}: on the stage, in flow, its other cell as the caption`);
    const p = box(f.pv), s2 = box(f.stage);
    const pad = token(f.w, '--control-margin');
    near(p.left, s2.left + pad, `${n}: at the stage's start, one stage padding in`);
    near(p.top, s2.top + pad, `${n}: at the stage's top, one stage padding in`);
    const cap = f.pv.querySelector(':scope > [data-part="caption"]'), cs = getComputedStyle(cardOf(f.pv));
    near(box(cap).left, p.left, `${n}: the caption on the start line`);
    eq([cs.backgroundColor, cs.borderTopWidth, cs.borderTopLeftRadius, cs.paddingTop, cs.boxShadow, cs.backdropFilter === 'none' || cs.backdropFilter === ''], ['rgba(0, 0, 0, 0)', '0px', '0px', '0px', 'none', true], `${n}: the specimen has no box of its own`);
    places.push([p.left, p.top]);
    eq(getComputedStyle(f.tr(n).cells[0]).backgroundColor, role(f.w, '--color-tint'), `${n}: its row is filled with the tint`);
  }
  eq(places[0], places[1], 'the first and the last row show their preview in one place: not tied to the row');
  eq(getComputedStyle(f.tr('button').cells[0]).backgroundColor === role(f.w, '--color-tint'), false, 'the row shown before is no longer filled');
  await drive([{ move: away() }]);
  await wait(200);
  eq(open(f), shownLive('slider'), 'the pointer left the rows: the stage keeps the last row shown');
  eq(getComputedStyle(f.stage).backgroundColor, role(f.w, '--color-over-1'), 'the stage on over-1 (the region level); the specimen has no ground of its own');
  eq([getComputedStyle(f.pv).boxShadow, getComputedStyle(f.stage).boxShadow, getComputedStyle(f.bi).boxShadow], ['none', 'none', 'none'], 'no shadow');
  const sw = f.pv.querySelector('#bi-sw-slider');
  await drive([{ click: mid(sw) }]);
  await settled();
  eq([sw.checked, open(f)[2]], [true, 'bi-r-slider'], 'the specimen on the stage is live');
  await press('Escape');
  eq(open(f), CLOSED, 'Escape empties the stage');
  await drive([{ move: mid(f.link('slider')) }, { move: mid(f.tr('slider').cells[0]) }]);
  await wait(150);
  eq(open(f), shownLive('slider'), 'and the next hover shows it again');
});

await test('block-index on a stage low in its scroller, and at the list\'s end: the caption at the stage\'s top start, the card centred in the rest of the stage, inside it', async () => {
  const names = Array.from({ length: 30 }, (_, i) => `r${i}`);
  const w = await mount(`<div class="scope" style="font-size:14px"><div id="bi-low" style="width:1000px;height:400px;overflow:auto"><div style="height:300px"></div>${block(names.map((n) => row(n)).join(''), { search: false, delay: 60 })}</div></div>`);
  const sc = w.querySelector('#bi-low'), bi = w.querySelector('#bi'), pv = bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]'), st = bi.querySelector(':scope > [data-part="stage"]');
  const pad = token(w, '--control-margin');
  await frames();
  eq(bi.matches(':state(staged)'), true, 'staged');
  const placed = (what) => {
    const s2 = box(st), p = box(pv), c = box(cardOf(pv)), cap = pv.querySelector(':scope > [data-part="caption"]');
    near(p.left, s2.left + pad, `${what}: the group one padding from the stage's start`);
    near(p.right, s2.right - pad, `${what}: and from its end`);
    if (cap) near(box(cap).left, p.left, `${what}: the caption at the start`);
    near((c.left + c.right) / 2, (p.left + p.right) / 2, `${what}: the card centred across the stage`);
    eq([c.top >= s2.top - 0.5, c.bottom <= s2.bottom + 0.5], [true, true], `${what}: the card inside the stage`);
  };
  await drive([{ move: away() }, { move: mid(bi.querySelector('a[href="#bi-r0"]')) }]);
  await until(() => bi.previewRow?.id === 'bi-r-r0', 1000);
  await frames();
  eq(box(st).top > box(sc).top + box(sc).height / 2, true, 'the fixture: the stage starts in the view\'s lower half');
  placed('the list low in the view');
  sc.scrollTop = sc.scrollHeight;
  await frames();
  eq(bi.previewRow?.id, 'bi-r-r0', 'a scroll keeps the stage');
  placed('at the list\'s end');
});

await test('block-index on a stage: a hide and a show of its container (display: none, then back) keep the preview on the stage and the row open (no verdict without a box); then a narrowing still floats it', async () => {
  const f = await fixture({}, STAGED, 1000);
  await frames();
  f.link('button').focus();
  eq([open(f), f.bi.matches(':state(staged)'), f.pv.hasAttribute('popover')], [shownLive('button'), true, false], 'focus shows it on the stage');
  f.bi.parentElement.style.display = 'none';
  await frames(); await frames();
  eq([f.bi.previewRow?.id, f.bi.matches(':state(staged)'), f.bi.matches(':state(previewing)'), f.pv.hasAttribute('popover')], ['bi-r-button', true, true, false], 'hidden: nothing moved, no popover written on the preview');
  f.bi.parentElement.style.display = '';
  await frames(); await frames();
  eq([open(f), f.bi.matches(':state(staged)'), f.pv.hasAttribute('popover'), f.pv.parentElement === f.stage], [shownLive('button'), true, false, true], 'shown again: the row still open, on the stage, no popover');
  f.bi.parentElement.style.width = '300px';
  await until(() => f.pv.matches(':popover-open'), 1000);
  eq([f.bi.matches(':state(staged)'), f.bi.previewRow?.id], [false, 'bi-r-button'], 'narrowed after the show: it floats, the same row');
});

await test('block-index on a stage: keys and Tab as floating; a scroll does not close it; a resize to no stage floats it, and back', async () => {
  const f = await fixture({}, STAGED, 1000);
  await frames();
  f.link('button').focus();
  eq([open(f), f.bi.matches(':state(staged)')], [shownLive('button'), true], 'focus shows it on the stage');
  await press('ArrowDown');
  eq(open(f), shownLive('select'), 'Down: the next row\'s');
  await press('Tab');
  eq(document.activeElement, f.pv.querySelector('#bi-sw-select'), 'Tab from the row is in the specimen on the stage');
  await press('Shift+Tab');
  eq(focused(), '#bi-select', 'Shift+Tab back on the row');
  window.dispatchEvent(new Event('scroll'));
  document.dispatchEvent(new Event('scroll'));
  await frames();
  eq(open(f), shownLive('select'), 'a scroll leaves the stage as it was');
  f.bi.parentElement.style.width = '300px';
  await until(() => f.pv.matches(':popover-open'), 1000);
  eq([open(f), f.bi.matches(':state(staged)')], [shownLive('select'), false], 'narrowed: the same row\'s preview floats');
  f.bi.parentElement.style.width = '1000px';
  await until(() => !f.pv.hasAttribute('popover'), 1000);
  eq([open(f), f.bi.matches(':state(staged)')], [shownLive('select'), true], 'widened: on the stage again');
  await press('Tab');
  await press('Tab');
  eq([focused(), open(f)[0]], ['bi-after', false], 'Tab past the specimen leaves the block, and the stage empties');
});

/** L-037: a table of three columns on the grid (whose pattern holds it to two sidebars at least): alpha has a template, a sentence and a status; beta a sentence only; gamma nothing but its name. */
const NAMED = (width, tpl = '<p style="margin:0">Alpha, live.</p>') => mount(`<div class="scope" style="font-size:14px"><div style="width:${width}px"><block-index id="bi">`
  + '<ui-input data-part="search" type="search" aria-label="Filter"></ui-input><table class="index" data-grid data-part="table" aria-label="Letters"><thead><tr><th scope="col" data-span="3">Name</th><th scope="col" data-span="6" data-prose>What it does</th><th scope="col" data-span="1">Status</th></tr></thead><tbody><tr id="bi-h"><th scope="rowgroup" colspan="3">Letters</th></tr>'
  + `<tr id="bi-r-alpha"><td><a href="#bi-alpha">alpha</a><template data-part="preview">${tpl}</template></td><td><span data-part="text">The first <code>letter</code>.</span></td><td>stable</td></tr>`
  + '<tr id="bi-r-beta"><td><a href="#bi-beta">beta</a></td><td><span data-part="text">The second letter.</span></td><td></td></tr>'
  + '<tr id="bi-r-gamma"><td><a href="#bi-gamma">gamma</a></td><td></td><td></td></tr>'
  + '</tbody></table><div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index></div></div>');
const named = (w) => { const bi = w.querySelector('#bi'); return { w, bi, pv: bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]'), stage: bi.querySelector(':scope > [data-part="stage"]'), table: bi.querySelector('table'), search: bi.querySelector('[data-part="search"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`) }; };
const drawnCells = (tr) => [...tr.children].map((c) => getComputedStyle(c).display !== 'none');
const captionOf = (pv) => [...(pv.querySelector(':scope > [data-part="caption"]')?.children ?? [])].map((p) => p.textContent.trim());

await test('block-index on a stage: the list is a column of names (each row and the head draw their first cell only, the table a sidebar wide), the search still matches the text not drawn; floating, every column is drawn', async () => {
  const f = named(await NAMED(1000));
  await frames();
  eq(f.bi.matches(':state(staged)'), true, 'staged');
  eq([drawnCells(f.table.tHead.rows[0]), drawnCells(f.tr('alpha')), drawnCells(f.tr('beta'))], [[true, false, false], [true, false, false], [true, false, false]], 'the head and each row draw the name only');
  near(box(f.table).width, token(f.w, '--layout-sidebar-width'), 'the table keeps to the list, not its pattern\'s least width');
  near(box(f.tr('alpha').cells[0]).width, box(f.table).width, 'the name cell is the list\'s whole width');
  near(box(f.bi.querySelector('#bi-h > th')).width, box(f.table).width, 'a group heading across every column is the list\'s width too');
  f.search.focus();
  await drive([{ type: 'second' }]);
  await settled();
  eq([f.bi.count, f.tr('beta').hidden, f.tr('alpha').hidden], [1, false, true], '"second", the text of a cell not drawn, still finds beta');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }, { press: 'Backspace' }, { press: 'Backspace' }, { press: 'Backspace' }, { press: 'Backspace' }]);
  await settled();
  f.bi.style.setProperty('--block-index-list-min', 'calc(var(--layout-sidebar-width) + 1em)');
  await until(() => !f.bi.matches(':state(staged)'), 1000);
  eq([box(f.stage).width, drawnCells(f.tr('alpha'))], [0, [true, true, true]], 'a list under its least width: no stage, every column drawn, though the rest holds 9H');
  f.bi.style.removeProperty('--block-index-list-min');
  await until(() => f.bi.matches(':state(staged)'), 1000);
  f.bi.parentElement.style.width = '300px';
  await until(() => !f.bi.matches(':state(staged)'), 1000);
  eq([drawnCells(f.table.tHead.rows[0]), drawnCells(f.tr('alpha'))], [[true, true, true], [true, true, true]], 'with no stage every column is drawn again');
});

await test('block-index on a stage: the current row shows its other cells as a caption over its card; a row with a sentence and no template its caption alone; a row with neither empties the stage; floating, a caption-only row opens nothing', async () => {
  const f = named(await NAMED(1000));
  await frames();
  f.link('alpha').focus();
  eq([f.bi.previewRow?.id, captionOf(f.pv), cardOf(f.pv).textContent.trim(), onStage(f.pv)], ['bi-r-alpha', ['The first letter.', 'stable'], 'Alpha, live.', true], 'alpha: its sentence and status over its card');
  eq([f.pv.querySelectorAll('[data-part="text"]').length, !!f.pv.querySelector('[data-part="caption"] code')], [0, true], 'the caption copies the cell\'s content, its marks dropped');
  const cap = f.pv.querySelector('[data-part="caption"]'), card = cardOf(f.pv);
  eq(box(cap).bottom <= box(card).top, true, 'the caption is over the card');
  eq([getComputedStyle(cap.children[0]).color, getComputedStyle(cap.children[1]).color, getComputedStyle(cap.children[1]).fontSize, getComputedStyle(cap.children[0]).fontSize], [role(f.w, '--color-muted'), role(f.w, '--color-muted'), `${token(f.w, '--type-label')}px`, '14px'], 'the sentence muted at the text\'s size, the status muted at the label size');
  await press('ArrowDown');
  eq([f.bi.previewRow?.id, captionOf(f.pv), f.pv.querySelector('[data-part="card"]'), onStage(f.pv), f.bi.matches(':state(previewing)')], ['bi-r-beta', ['The second letter.'], null, true, true], 'beta: its caption alone, on the stage');
  eq(getComputedStyle(f.tr('beta').cells[0]).backgroundColor, role(f.w, '--color-tint'), 'beta\'s row is filled');
  await press('ArrowDown');
  eq([f.bi.previewRow, f.pv.childElementCount, f.bi.matches(':state(previewing)')], [null, 0, false], 'gamma, with neither, shows nothing');
  f.bi.parentElement.style.width = '300px';
  await until(() => !f.bi.matches(':state(staged)'), 1000);
  f.link('beta').focus();
  eq([f.bi.previewRow, f.pv.matches(':popover-open')], [null, false], 'floating, beta opens nothing');
  f.link('alpha').focus();
  eq([f.bi.previewRow?.id, f.pv.matches(':popover-open'), f.pv.querySelector('[data-part="caption"]'), f.pv.textContent.trim()], ['bi-r-alpha', true, null, 'Alpha, live.'], 'floating, alpha holds its template alone');
});

await test('block-index on a stage: the group fills the stage less its padding, the caption at its top start, the card as wide as its specimen (at most the group) and centred in the rest, across and down', async () => {
  for (const [tpl, what] of [['<p style="margin:0">x</p>', 'short'], ['<div style="width:400px">wide</div>', 'wide'], ['<div style="width:2000px">wider than the stage</div>', 'wider']]) {
    const f = named(await NAMED(1000, tpl));
    await frames();
    f.link('alpha').focus();
    await frames();
    const at = f.w.firstElementChild, p = box(f.pv), s2 = box(f.stage), c = box(cardOf(f.pv)), cap = box(f.pv.querySelector('[data-part="caption"]')), M = token(at, '--control-margin');
    near(p.width, s2.width - 2 * M, `${what}: the group is the stage less its padding`);
    near(p.left, s2.left + M, `${what}: one padding in`);
    near(cap.left, p.left, `${what}: the caption at the start`);
    near(c.width, what === 'wider' ? p.width : what === 'wide' ? 400 : c.width, `${what}: the card is its specimen's width, at most the group's`);
    near((c.left + c.right) / 2, (p.left + p.right) / 2, `${what}: centred across`);
    { const gap = parseFloat(getComputedStyle(f.pv).rowGap) || 0; if (Math.abs((c.top + c.bottom) / 2 - (cap.bottom + gap + p.bottom) / 2) > 0.5) throw new Error(`${what}: not centred in the height under the caption`); }
  }
});

await test('block-index: a sheet body that holds a staged index does not scroll (its stage sticks to the window); another body still scrolls sideways', async () => {
  const w = await mount('<div class="scope" style="font-size:14px;width:1000px"><article class="sheet"><section data-part="part"><h2 data-part="label">One</h2><div data-part="body" id="bi-body-a">'
    + `${block(ROWS(), { search: false })}</div></section><section data-part="part"><h2 data-part="label">Two</h2><div data-part="body" id="bi-body-b"><p>Text.</p></div></section></article></div>`);
  await frames();
  eq(w.querySelector('#bi').matches(':state(staged)'), true, 'the fixture: staged');
  eq([getComputedStyle(w.querySelector('#bi-body-a')).overflowX, getComputedStyle(w.querySelector('#bi-body-b')).overflowX], ['visible', 'auto'], 'the index\'s body is visible, the other auto');
});

await test('block-index: Escape with a ui-popover or a modal dialog open inside the preview closes that layer only; the next closes the preview', async () => {
  const f = await fixture({}, (n) => `<p style="margin:0">The ${n}.</p><ui-button id="bi-pb-${n}">More</ui-button><ui-popover for="bi-pb-${n}" aria-label="More"><ui-button>Inside</ui-button></ui-popover><dialog class="dialog" id="bi-dd-${n}" aria-label="Sure"><ui-button>OK</ui-button></dialog>`);
  f.link('select').focus();
  const pop = f.pv.querySelector('ui-popover'), dlg = f.pv.querySelector('dialog');
  await settled();
  await press('Tab');
  await press('Enter');
  await pop.settled;
  eq([pop.matches(':popover-open'), open(f)[1]], [true, true], 'the popover is open inside the open preview');
  await press('Escape');
  await settled();
  eq([pop.matches(':popover-open'), open(f)[1]], [false, true], 'the first Escape closed the popover only');
  const done = openDialog(dlg);
  eq([dlg.open, dlg.matches(':modal')], [true, true], 'a modal dialog open from inside the preview');
  await press('Escape');
  await done;
  eq([dlg.open, dlg.isConnected, open(f)[1]], [false, true, true], 'Escape closed the dialog, which is still in the preview, and the preview stayed');
  await press('Escape');
  eq(open(f), CLOSED, 'the next Escape closed the preview');
});

await test('block-index: inside a closed dialog the first row is already the tab stop: after showModal Tab from the search and Shift+Tab from after the table reach it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><dialog class="dialog" id="bi-d2" aria-label="Everything"><div style="width:300px">${block(ROWS())}</div><ui-button id="bi-after2">After</ui-button></dialog></div>`);
  const d = w.querySelector('#bi-d2'), bi = w.querySelector('#bi'), first = bi.querySelector('a[href="#bi-button"]');
  eq([first.getAttribute('tabindex'), bi.querySelector('a[href="#bi-slider"]').getAttribute('tabindex')], ['0', '-1'], 'closed: the first row is the stop, the last is not');
  d.showModal();
  bi.querySelector('[data-part="search"]').focus();
  await press('Tab');
  eq(focused(), '#bi-button', 'Tab from the search lands on the first row');
  w.querySelector('#bi-after2').focus();
  await press('Shift+Tab');
  eq(focused(), '#bi-button', 'Shift+Tab from after the table lands on the first row, not the last');
  d.close();
});

const scroller = async () => {
  const names = Array.from({ length: 40 }, (_, i) => `r${i}`);
  const w = await mount(`<div class="scope" style="font-size:14px"><div id="bi-sc" style="width:300px;height:200px;overflow:auto">${block(names.map((n) => row(n)).join(''), { search: false })}</div></div>`);
  const bi = w.querySelector('#bi');
  return { w, bi, sc: w.querySelector('#bi-sc'), pv: bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`) };
};

await test('block-index: in a scroller, Down reveals the whole row (its ring is not cut), and a scroll under a resting pointer does not move the preview off the focused row', async () => {
  const s = await scroller();
  const rest = mid(s.link('r2'));
  await drive([{ move: away() }, { move: rest }]);
  await until(() => s.bi.previewRow === s.tr('r2'), 1000);
  s.link('r0').focus();
  eq(s.bi.previewRow?.id, 'bi-r-r0', 'focus on the first row opens its preview');
  for (let i = 0; i < 6; i++) await press('ArrowDown');
  eq(focused(), '#bi-r6', 'six Downs: focus on r6');
  await wait(300);
  eq(s.bi.previewRow?.id, 'bi-r-r6', 'the preview is on the focused row, not the row now under the resting pointer');
  // Now a row whose link is in view and whose box is cut by the scroller's bottom edge: the browser reveals nothing, the block reveals the row.
  const r7 = box(s.tr('r7')), l7 = box(s.link('r7')), c0 = box(s.sc);
  s.sc.scrollTop += (r7.bottom - c0.bottom) - (r7.bottom - l7.bottom) / 2;
  await wait(100);
  const cut = box(s.sc), b7 = box(s.tr('r7')), bl = box(s.link('r7'));
  eq([bl.bottom <= cut.bottom, b7.bottom > cut.bottom + 0.5], [true, true], 'the fixture: r7\'s link is in view, its row is cut');
  await press('ArrowDown');
  eq(focused(), '#bi-r7', 'Down: focus on r7');
  const r = box(s.tr('r7')), c = box(s.sc);
  eq([r.top >= c.top - 0.5, r.bottom <= c.bottom + 0.5], [true, true], `the whole focused row is in the scroller (row ${[r.top, r.bottom].map(Math.round)}, scroller ${[c.top, c.bottom].map(Math.round)})`);
});

await test('block-index: the preview closes when its row is scrolled out of view', async () => {
  const s = await scroller();
  s.link('r1').focus();
  eq(s.pv.matches(':popover-open'), true, 'open on r1');
  await wait(100); // WebKit reveals the focused link a moment after focus(): a scroll before that is undone
  s.sc.scrollTop = s.sc.scrollHeight;
  await until(() => !s.pv.matches(':popover-open'), 1000);
  eq([s.pv.matches(':popover-open'), s.bi.previewRow], [false, null], 'closed once r1 left the scroller\'s view ');
});

await test('block-index: a press outside the row and the preview closes it', async () => {
  const f = await fixture();
  f.link('switch').focus();
  eq(open(f), shown(f, 'switch'), 'open');
  await drive([{ click: away() }]);
  eq(open(f), CLOSED, 'closed by a press outside');
});

await test('block-index: after Escape, the next hover reopens it, on the same row too', async () => {
  // A 60 ms delay (L-028: the suite's time): every wait below is more than twice it.
  const f = await fixture({ delay: 60 });
  await drive([{ move: away() }, { move: mid(f.link('switch')) }]);
  await until(() => f.bi.previewRow === f.tr('switch'), 1000);
  await press('Escape');
  eq(open(f), CLOSED, 'Escape closed it');
  // Within the row, across its elements (the link, then its figure cell), so pointerover fires again.
  await drive([{ move: mid(f.tr('switch').cells[1]) }]);
  await wait(150);
  eq(open(f), shown(f, 'switch'), 'moving within the row after Escape opens it again');
});

// Groups: several tbody, each with a heading row (th[scope=rowgroup]) that holds a link. The heading is no data row.
const ask = async (f, q) => { f.search.value = q; f.search.dispatchEvent(new Event('input', { bubbles: true })); await settled(); };
const grouped = async () => {
  const group = (id, names) => `<tbody id="g-${id}"><tr id="gh-${id}"><th scope="rowgroup" colspan="2"><a href="#bi-group-${id}" tabindex="-1">${id}</a> <code>${names.length}</code></th></tr>${names.map((n) => row(n)).join('')}</tbody>`;
  const w = await mount(`<div class="scope" style="font-size:14px"><div style="width:700px"><block-index id="bi"><ui-input data-part="search" type="search" aria-label="Filter"></ui-input><table class="index" data-part="table" aria-label="Everything"><thead><tr><th scope="col">Name</th><th scope="col" data-figure>N</th></tr></thead>${group('one', ['button', 'select'])}${group('two', ['switch', 'slider'])}${group('three', ['tabs', 'toast'])}</table><div data-part="stage"><div class="preview" data-part="preview" popover="manual"></div></div></block-index></div></div>`);
  const bi = w.querySelector('#bi');
  return { w, bi, pv: bi.querySelector(':scope > [data-part="stage"] > [data-part="preview"]'), search: bi.querySelector(':scope > [data-part="search"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`), head: (id) => bi.querySelector(`#gh-${id}`) };
};
await test('block-index: groups: a heading row is no data row (not counted, not matched, skipped by the arrows), and a group with no match hides with its heading', async () => {
  const f = await grouped();
  eq([f.bi.count, ['one', 'two', 'three'].map((g) => f.head(g).hidden)], [6, [false, false, false]], 'six rows counted, three headings shown');
  // the arrows go from the last row of a group to the first of the next, over its heading
  f.link('select').focus();
  await press('ArrowDown');
  eq(focused(), '#bi-switch', 'Down from the last row of the first group lands on the first of the second, not on the heading');
  await press('ArrowUp');
  eq(focused(), '#bi-select', 'and Up goes back');
  // a heading's own text does not match: "two" is in the heading's link and in no row
  await ask(f, 'two');
  eq([f.bi.count, ['one', 'two', 'three'].map((g) => f.head(g).hidden)], [0, [true, true, true]], 'the heading text matches nothing: no row, no heading');
  await ask(f, 'sw');
  eq([f.bi.count, ['one', 'two', 'three'].map((g) => f.head(g).hidden), f.tr('switch').hidden, f.tr('slider').hidden], [1, [true, false, true], false, true], 'only the second group shows, with its heading, and only its matching row');
  f.search.focus();
  await press('ArrowDown');
  eq(focused(), '#bi-switch', 'Down from the search goes to the first row shown, past the heading');
  await ask(f, '');
  eq([f.bi.count, ['one', 'two', 'three'].map((g) => f.head(g).hidden)], [6, [false, false, false]], 'cleared: every group and heading is back');
  eq([f.head('one').querySelector('a').tabIndex], [-1], 'the heading link is no Tab stop');
});
await test('block-index: groups: a row in the second and in the last group opens its preview by focus and by the mouse, with and without a filter; a heading opens none', async () => {
  const f = await grouped();
  f.link('switch').focus();
  await until(() => f.bi.matches(':state(previewing)'));
  eq(open(f), shown(f, 'switch'), 'a row of the second group');
  f.link('toast').focus();
  await until(() => f.bi.previewRow?.id === 'bi-r-toast');
  eq(open(f), shown(f, 'toast'), 'a row of the last group');
  await ask(f, 'toa');
  eq([f.bi.count, f.head('three').hidden, f.head('one').hidden], [1, false, true], 'filtered to the last group (toast)');
  f.link('toast').focus();
  await until(() => f.bi.previewRow?.id === 'bi-r-toast');
  eq(open(f), shown(f, 'toast'), 'with a filter applied');
  await drive([{ move: mid(f.link('toast')) }]);
  await wait(250);
  eq(open(f)[2], 'bi-r-toast', 'the mouse on it keeps it open');
  f.head('three').querySelector('a').focus();
  await frames();
  eq(open(f), CLOSED, 'focus on a heading opens nothing (and closes the other)');
});

// A locale provider for the tests: its table is a signal a test writes.
class IndexLocale extends UIElement {
  /** @type {import('../core/signals.js').Signal<any>} */
  table = signal({});
  #stop = new AbortController();
  connected() { provideLocale(this, this.table, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('bi-locale', IndexLocale);

const said = async (want) => { await until(() => document.querySelector('[data-kit-live="polite"]')?.textContent === want, 2000).catch(() => {}); return document.querySelector('[data-kit-live="polite"]')?.textContent ?? ''; };
await test('block-index: the search says its count and its reset as phrases: English with no provider, a table\'s text, a plural count, live (L-233)', async () => {
  const none = await mount(`<div lang="fr" style="font-size:14px">${block(ROWS())}</div>`);
  none.querySelector('[data-part="search"]').focus();
  await drive([{ type: 'se' }]);
  await settled();
  eq(await said('1 shown'), '1 shown', 'no provider: today\'s text, whatever the lang');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }]);
  await settled();
  eq(await said('All shown'), 'All shown', 'no provider: the reset');
  const root = await mount(`<bi-locale><div lang="fr" style="font-size:14px">${block(ROWS())}</div></bi-locale>`);
  root.table.value = { phrases: { fr: { shownCount: { one: '{count} visible', other: '{count} visibles' }, allShown: 'Tout est visible' } } };
  await wait(30);
  root.querySelector('[data-part="search"]').focus();
  await drive([{ type: 'se' }]);
  await settled();
  eq(await said('1 visible'), '1 visible', 'a fr table: the plural one');
  await drive([{ press: 'Backspace' }, { press: 'Backspace' }, { type: 's' }]);
  await settled();
  eq([root.querySelector('block-index').count, root.querySelector('[data-part="search"]').value], [3, 's'], 'three rows hold "s"');
  eq(await said('3 visibles'), '3 visibles', 'the plural other (select, switch and slider hold an s)');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq(await said('Tout est visible'), 'Tout est visible', 'the reset in the table\'s words');
  root.table.value = { phrases: { fr: { shownCount: '{count} lignes', allShown: 'Toutes' } } };
  await wait(30);
  await drive([{ type: 'se' }]);
  await settled();
  eq(await said('1 lignes'), '1 lignes', 'a live change of the table');
});

await test('block-index on a stage: a stage that grows with nothing under the block written and the block itself the same size (a property on an ancestor) refits the group: its block size follows (observe(), the height in the verdict, #fit() after the write)', async () => {
  const f = await fixture({}, STAGED, 1000);
  f.w.style.setProperty('--block-index-stage-block-size', '60px');
  await frames(); await frames();
  f.link('button').focus();
  await frames();
  const pad = token(f.w, '--control-margin'), host = box(f.bi).height;
  near(box(f.stage).height, 60, 'the stage is 60px tall');
  near(box(f.pv).height, 60 - 2 * pad, 'the group fills the stage less one padding each side');
  f.w.style.setProperty('--block-index-stage-block-size', '90px');
  await until(() => Math.abs(box(f.pv).height - (90 - 2 * pad)) <= 0.02, 1500);
  near(box(f.stage).height, 90, 'the stage grew to 90px');
  near(box(f.bi).height, host, 'the block did not change size: only the stage did');
  near(box(f.pv).height, 90 - 2 * pad, 'the group follows it at once (a frame), with no scroll and no resize of the window');
  f.w.style.setProperty('--block-index-stage-block-size', '60px');
  await until(() => Math.abs(box(f.pv).height - (60 - 2 * pad)) <= 0.02, 1500);
  near(box(f.pv).height, 60 - 2 * pad, 'and shrinks with it');
});

await test('block-index on a stage under an ancestor scale of 0.0005 (one coordinate space: the stage\'s drawn width is its CSS width, not its rect): the preview still opens on the stage', async () => {
  const f = await fixture({}, STAGED, 1000);
  await frames();
  f.w.style.cssText += ';transform:scale(0.0005);transform-origin:0 0';
  await frames(); await frames();
  eq([f.bi.matches(':state(staged)'), box(f.stage).width < 0.5], [true, true], 'staged, and the stage\'s rect is under half a pixel');
  f.link('button').focus();
  await frames();
  eq([f.bi.previewRow?.id, f.bi.matches(':state(staged)'), f.pv.hasAttribute('popover'), f.pv.parentElement === f.stage], ['bi-r-button', true, false, true], 'the row opened on the stage, in flow, with no popover');
});

await test('block-index: a switch between the stage and the floating preview keeps focus on the control inside the specimen, and its state, both ways', async () => {
  const f = await fixture({}, (n) => `<p style="margin:0">The ${n}, live.</p><ui-switch id="bi-sw-${n}" aria-label="${n} on"></ui-switch><ui-switch id="bi-two-${n}" aria-label="${n} two"></ui-switch>`, 1000);
  const box2 = f.bi.parentElement, staged = () => f.bi.matches(':state(staged)');
  await frames();
  f.link('switch').focus();
  await press('Tab'); await press('Tab');
  const sw = f.pv.querySelector('#bi-two-switch');
  eq([staged(), document.activeElement === sw], [true, true], 'on the stage, focus on the specimen\'s second switch');
  sw.click();
  eq(sw.checked, true, 'turned on');
  for (const [width, want] of [[300, false], [1000, true], [300, false]]) {
    box2.style.width = `${width}px`;
    await until(() => staged() === want, 1500);
    await frames(); await settled();
    const now = f.pv.querySelector('#bi-two-switch');
    eq([open(f).slice(0, 3), document.activeElement === now, now?.checked, f.pv.hasAttribute('popover')], [[true, true, 'bi-r-switch'], true, true, !want], `at ${width}px`);
  }
});

await test('block-index: focus on a link in the stage\'s caption goes to its row when the stage goes, since the floating preview holds no caption', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><div style="width:1000px">${block(`${row('button')}<tr id="bi-r-select"><td><a href="#bi-select">select</a></td><td><a id="bi-more" href="#bi-more">more</a></td></tr>`)}</div></div>`);
  const bi = w.querySelector('#bi');
  await frames();
  bi.querySelector('a[href="#bi-select"]').focus();
  const more = () => bi.querySelector('[data-part="caption"] a');
  await until(() => !!more(), 1500);
  more().focus();
  bi.parentElement.style.width = '300px';
  await until(() => !bi.matches(':state(staged)'), 1500);
  await frames(); await settled();
  eq(focused(), '#bi-select', 'on the row');
});
