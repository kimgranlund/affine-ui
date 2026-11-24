// Tests of <block-index> (kit/blocks/index), step L8 of docs/loops/pages/plan.md: rows as one Tab stop moved by the arrows, Enter,
// the search and its counts, the preview by focus (at once), by a mouse (after the delay), by the button (touch), the live specimen,
// Tab into and out of the preview, Escape inside a modal dialog, the preview in flow in a row under its row where there is no room beside it (L-004), and no shadow.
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

for (const href of ['../components/popover/popover.css', '../patterns/index/index.css', '../patterns/preview/preview.css', '../patterns/dialog/dialog.css', '../blocks/index/index.css']) {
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
  + '<div class="preview" data-part="preview" popover="manual"></div></block-index>';
const fixture = async (opts = {}, tpl) => {
  const w = await mount(`<div class="scope" style="font-size:14px"><ui-button id="bi-before">Before</ui-button><div style="width:300px">${block(ROWS(tpl), opts)}</div><ui-button id="bi-after">After</ui-button></div>`);
  const bi = w.querySelector('#bi');
  return { w, bi, pv: bi.querySelector(':scope > [data-part="preview"]'), search: bi.querySelector(':scope > [data-part="search"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`) };
};
const focused = () => { const a = document.activeElement; if (!a) return null; if (a.closest('[data-part="search"]')) return 'search'; return a.getAttribute('href') ?? (a.id || a.localName); };
/** [previewing, shown (a popover open, or in flow in its row under the data row), the row, the text]. */
const inFlow = (pv) => !!pv.closest('[data-part="preview-row"]');
const open = (f) => [f.bi.matches(':state(previewing)'), f.pv.matches(':popover-open') || inFlow(f.pv), f.bi.previewRow?.id ?? null, f.pv.textContent.trim()];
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
  near(p.left, r.right + token(f.w, '--margin'), 'beside the row, one --margin away');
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
  const d = w.querySelector('#bi-d'), bi = w.querySelector('#bi'), pv = bi.querySelector(':scope > [data-part="preview"]');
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

await test('block-index: in a narrow frame the preview opens in flow, in a row under its row on the table\'s first column line, and pushes the rows below down', async () => {
  const kit = new URL('../blocks/index/index.define.js', import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" style="font-size:14px">${block(ROWS())}</div>` });
  frame.style.cssText = 'display:block;width:360px;height:400px;border:0';
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.customElements?.get('block-index') && frame.contentDocument.querySelector('#bi')?.count === 4, 5000);
  const doc = frame.contentDocument, bi = doc.querySelector('#bi'), pv = bi.querySelector(':scope > [data-part="preview"]'), tr = doc.querySelector('#bi-r-select'), next = doc.querySelector('#bi-r-switch');
  const below = next.getBoundingClientRect().top;
  eq(pv.matches(':popover-open'), false, 'closed before');
  doc.querySelector('a[href="#bi-select"]').focus();
  await new Promise((r) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(r)));
  const p = pv.getBoundingClientRect(), r = tr.getBoundingClientRect(), n = next.getBoundingClientRect();
  const at = `preview ${[p.left, p.top, p.width, p.height].map(Math.round)}, row ${[r.left, r.top, r.right, r.bottom].map(Math.round)}, next ${Math.round(n.top)}, frame ${doc.documentElement.clientWidth}x${doc.documentElement.clientHeight}`;
  eq([inFlow(pv), pv.hasAttribute('popover'), pv.parentElement.parentElement.previousElementSibling === tr], [true, false, true], `in flow in the row right after its row (${at})`);
  near(p.top, r.bottom, `at the row's end (${at})`);
  near(p.left, r.left, `at the row's start edge (${at})`);
  near(p.width, 9 * (4 * 14 - 26), `still 9H wide (${at})`);
  eq(n.top >= p.bottom - 0.5 && n.top > below, true, `the next row is pushed below the preview (${at}; it was at ${Math.round(below)})`);
  eq(p.right <= doc.documentElement.clientWidth, true, 'inside the frame');
  doc.querySelector('a[href="#bi-select"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  eq([inFlow(pv), pv.hasAttribute('popover'), pv.parentElement === bi, doc.querySelector('[data-part="preview-row"]')], [false, true, true, null], 'Escape puts the preview back as a closed popover and removes the row');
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
  const w = await mount(`<div class="scope" style="font-size:14px"><div style="width:300px">${block(ROWS()).replace('<div class="preview" data-part="preview" popover="manual"></div>', '')}</div></div>`);
  const bi = w.querySelector('#bi');
  eq(bi.querySelector(':scope > [data-part="preview"]'), null, 'none before');
  bi.querySelector('a[href="#bi-switch"]').focus();
  const pv = bi.querySelector(':scope > [data-part="preview"]');
  eq([pv === bi.lastElementChild, pv?.className, pv?.getAttribute('popover'), pv?.hasAttribute('data-created'), pv?.matches(':popover-open'), pv?.textContent.trim()],
    [true, 'preview', 'manual', true, true, 'The switch, live.'], 'made last, a manual popover, open with the switch row\'s template');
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
    const doc = frame.contentDocument, pv = doc.querySelector('#bi > [data-part="preview"]'), vw = doc.documentElement.clientWidth, vh = doc.documentElement.clientHeight;
    const seen = [];
    for (const n of NAMES.filter((x) => x !== 'secret')) {
      const tr = doc.querySelector(`#bi-r-${n}`);
      doc.querySelector(`a[href="#bi-${n}"]`).focus(); // the row before closes as this one opens, so a row's place is read after
      const r = tr.getBoundingClientRect();
      if (r.bottom > vh) continue;
      const p = pv.getBoundingClientRect();
      seen.push(n);
      eq([pv.matches(':popover-open') || inFlow(pv), overlap(p, r), p.left >= -0.5 && p.right <= vw + 0.5], [true, false, true],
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

await test('block-index: where the preview would fold, hover opens nothing and the rows below stay clickable; focus opens it, off the row', async () => {
  // A 60 ms delay (L-028: the suite's time): every wait below is more than twice it.
  const f = await fixture({ delay: 60 });
  f.w.querySelector('#bi').parentElement.style.width = '100%';
  await drive([{ move: away() }, { move: mid(f.link('select')) }]);
  await wait(150);
  eq(open(f), CLOSED, 'hover on a row with no room beside it opens nothing');
  history.replaceState(null, '', location.pathname + location.search);
  await drive([{ move: mid(f.link('switch')) }]);
  await wait(150);
  await drive([{ click: mid(f.link('switch')) }]);
  await until(() => location.hash === '#bi-switch', 1000);
  eq([location.hash, open(f)], ['#bi-switch', CLOSED], 'the link of the row below followed, and nothing opened');
  history.replaceState(null, '', location.pathname + location.search);
  await wait(50); // past the press's task: focus within it counts as the press's
  f.link('button').focus();
  eq([open(f)[1], overlap(box(f.pv), box(f.tr('button'))), box(f.pv).top > box(f.tr('button')).top], [true, false, true], 'focus opens it, folded under the row, off it');
});

await test('block-index: a press cancels a pending hover open; the second click on Preview closes what the first opened, folded or beside', async () => {
  const f = await fixture();
  await drive([{ move: away() }, { move: mid(f.link('select')) }, { down: mid(f.link('select')) }]);
  await wait(300);
  eq(open(f), CLOSED, 'held 300 ms after a press inside the delay: nothing opened');
  await drive([{ release: true }, { move: away() }]);
  history.replaceState(null, '', location.pathname + location.search);
  for (const width of ['300px', '100%']) {
    f.bi.parentElement.style.width = width;
    const b = f.tr('slider').querySelector('[data-part="preview-button"]');
    b.style.display = 'inline-flex'; // drawn, as where the pointer cannot hover
    await drive([{ move: away() }]);
    await drive([{ click: mid(b) }]);
    await settled();
    eq(open(f), shown(f, 'slider'), `${width}: the first click on Preview opens it`);
    eq(overlap(box(f.pv), box(b)), false, `${width}: the preview does not cover the button`);
    await drive([{ click: mid(b) }]);
    await settled();
    eq(open(f), CLOSED, `${width}: the second click closes it`);
  }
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
  return { w, bi, sc: w.querySelector('#bi-sc'), pv: bi.querySelector(':scope > [data-part="preview"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`) };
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

await test('block-index: after Escape, the pointer resting on the same row does not reopen it until it leaves and comes back', async () => {
  // A 60 ms delay (L-028: the suite's time): every wait below is more than twice it.
  const f = await fixture({ delay: 60 });
  await drive([{ move: away() }, { move: mid(f.link('switch')) }]);
  await until(() => f.bi.previewRow === f.tr('switch'), 1000);
  await press('Escape');
  const [x, y] = mid(f.link('switch'));
  // Within the row, across its elements (the link, then its figure cell), so pointerover fires again.
  await drive([{ move: mid(f.tr('switch').cells[1]) }, { move: [x + 3, y] }]);
  await wait(150);
  eq(open(f), CLOSED, 'moving within the row after Escape opens nothing');
  await drive([{ move: away() }, { move: [x, y] }]);
  await wait(150);
  eq(open(f), shown(f, 'switch'), 'left and came back: open again');
});

// Groups: several tbody, each with a heading row (th[scope=rowgroup]) that holds a link. The heading is no data row.
const ask = async (f, q) => { f.search.value = q; f.search.dispatchEvent(new Event('input', { bubbles: true })); await settled(); };
const grouped = async () => {
  const group = (id, names) => `<tbody id="g-${id}"><tr id="gh-${id}"><th scope="rowgroup" colspan="2"><a href="#bi-group-${id}" tabindex="-1">${id}</a> <code>${names.length}</code></th></tr>${names.map((n) => row(n)).join('')}</tbody>`;
  const w = await mount(`<div class="scope" style="font-size:14px"><div style="width:700px"><block-index id="bi"><ui-input data-part="search" type="search" aria-label="Filter"></ui-input><table class="index" data-part="table" aria-label="Everything"><thead><tr><th scope="col">Name</th><th scope="col" data-figure>N</th></tr></thead>${group('one', ['button', 'select'])}${group('two', ['switch', 'slider'])}${group('three', ['tabs', 'toast'])}</table><div class="preview" data-part="preview" popover="manual"></div></block-index></div></div>`);
  const bi = w.querySelector('#bi');
  return { w, bi, pv: bi.querySelector(':scope > [data-part="preview"]'), search: bi.querySelector(':scope > [data-part="search"]'), link: (n) => bi.querySelector(`a[href="#bi-${n}"]`), tr: (n) => bi.querySelector(`#bi-r-${n}`), head: (id) => bi.querySelector(`#gh-${id}`) };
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
