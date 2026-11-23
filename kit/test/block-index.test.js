// Tests of <block-index> (kit/blocks/index), step L8 of docs/loops/pages/plan.md: rows as one Tab stop moved by the arrows, Enter,
// the search and its counts, the preview by focus (at once), by a mouse (after the delay), by the button (touch), the live specimen,
// Tab into and out of the preview, Escape inside a modal dialog, the fold under the row in a narrow frame, and no shadow.
// Trusted input through drive. Each fixture has four rows or more, one of them hidden by the author, so a wrong path lands elsewhere.
// A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/index/index.define.js';
import '../components/switch/switch.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import { eq, test, mount, drive, press, wait, until, pageSheets, stage } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../recipes/index/index.css', '../recipes/preview/preview.css', '../recipes/dialog/dialog.css', '../blocks/index/index.css']) {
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
const open = (f) => [f.bi.matches(':state(previewing)'), f.pv.matches(':popover-open'), f.bi.previewRow?.id ?? null, f.pv.textContent.trim()];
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

await test('block-index: in a narrow frame the preview folds under the row, at its start edge, inside the frame', async () => {
  const kit = new URL('../blocks/index/index.define.js', import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" style="font-size:14px">${block(ROWS())}</div>` });
  frame.style.cssText = 'display:block;width:360px;height:400px;border:0';
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.customElements?.get('block-index') && frame.contentDocument.querySelector('#bi')?.count === 4, 5000);
  const doc = frame.contentDocument, bi = doc.querySelector('#bi'), pv = bi.querySelector(':scope > [data-part="preview"]'), tr = doc.querySelector('#bi-r-select');
  eq(pv.matches(':popover-open'), false, 'closed before');
  doc.querySelector('a[href="#bi-select"]').focus();
  await new Promise((r) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(r)));
  const p = pv.getBoundingClientRect(), r = tr.getBoundingClientRect();
  const probe = doc.createElement('i'); probe.style.cssText = 'position:absolute;width:var(--margin)'; bi.append(probe); const gap = probe.getBoundingClientRect().width; probe.remove();
  eq(pv.matches(':popover-open'), true, 'open');
  const at = `preview ${[p.left, p.top, p.width, p.height].map(Math.round)}, row ${[r.left, r.top, r.right, r.bottom].map(Math.round)}, frame ${doc.documentElement.clientWidth}x${doc.documentElement.clientHeight}`;
  near(p.top, r.bottom + gap, `one --margin under the row (${at})`);
  near(p.left, r.left, `at the row's start edge (${at})`);
  near(p.width, 9 * (4 * 14 - 26), `still 9H wide (${at})`);
  eq(p.right <= doc.documentElement.clientWidth, true, 'inside the frame');
  frame.remove();
});

await test('block-index: [hidden] hides the block and each region; a row the block hid is not drawn', async () => {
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

await test('block-index: a press on a row\'s link where the preview fits nowhere and would cover it still follows the link: a press opens nothing', async () => {
  const kit = new URL('../blocks/index/index.define.js', import.meta.url).href;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" style="font-size:14px">${block(ROWS((n) => `<p style="margin:0;height:400px">The ${n}, tall.</p>`), { search: false })}</div>` });
  frame.style.cssText = 'display:block;width:280px;height:160px;border:0';
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.customElements?.get('block-index') && frame.contentDocument.querySelector('#bi')?.count === 4, 5000);
  const doc = frame.contentDocument, link = doc.querySelector('a[href="#bi-switch"]'), pv = doc.querySelector('#bi > [data-part="preview"]');
  link.focus();
  const lb = link.getBoundingClientRect(), hit = [Math.round(lb.right - 4), Math.round(lb.top + lb.height / 2)];
  const covers = () => { const a = pv.getBoundingClientRect(); return a.left < hit[0] && hit[0] < a.right && a.top < hit[1] && hit[1] < a.bottom; };
  eq([pv.matches(':popover-open'), covers()], [true, true], 'the fixture: opened by script focus, the preview covers the point pressed');
  await press('Escape');
  link.blur();
  eq([pv.matches(':popover-open'), doc.activeElement === link, frame.contentWindow.location.hash], [false, false, ''], 'closed, the link not focused, no hash before');
  const fr = frame.getBoundingClientRect();
  await drive([{ click: [Math.round(fr.left + hit[0]), Math.round(fr.top + hit[1])] }]);
  await until(() => frame.contentWindow.location.hash === '#bi-switch', 1000);
  eq(frame.contentWindow.location.hash, '#bi-switch', 'the click reached the link');
  frame.remove();
});
