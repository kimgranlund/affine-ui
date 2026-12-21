// Tests of the preview pattern (kit/patterns/preview), step L8 of docs/loops/pages/plan.md. A test loads its own CSS; every expected length
// is a probe of its token, not a literal. The placement is the pattern's CSS alone, anchored to a table row by anchorPopup (kit/core/popup.js).
import { eq, test, mount, mirrored } from './harness.js';
import { anchorPopup, showPopup, hidePopup } from '../core/popup.js';

const load = (path) => new Promise((resolve, reject) => {
  const own = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(path, import.meta.url).href });
  own.addEventListener('load', resolve, { once: true });
  own.addEventListener('error', () => reject(new Error(`${path} did not load`)), { once: true });
  document.head.append(own);
});
for (const p of ['../patterns/index/index.css', '../patterns/preview/preview.css']) await load(p);

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const box = (el) => el.getBoundingClientRect();

for (const f of [10, 14, 22]) {
  await test(`pattern preview at ${f}px: 9H wide, the grid inset with the border inside it, the surface radius, a 1px edge on the over-2 ground (the dialog level), no shadow`, async () => {
    const w = await mount(`<div class="scope" style="font-size:${f}px"><div class="preview" id="pv"><p style="margin:0">Specimen</p></div></div>`);
    const pv = w.querySelector('#pv'), cs = getComputedStyle(pv);
    near(box(pv).width, 9 * token(w, '--control-height'), 'width is 9H');
    near(box(pv).width, 9 * (4 * f - 26), 'width is 9 (4F - 26)');
    near(parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth), token(w, '--page-inset'), 'padding and border are the grid inset');
    near(parseFloat(cs.borderTopWidth), token(w, '--control-border'), 'border width');
    near(parseFloat(cs.borderTopLeftRadius), token(w, '--radius-surface'), 'radius');
    eq([cs.backgroundColor, cs.borderTopColor, cs.color, cs.boxShadow], [role(w, '--color-over-2'), role(w, '--color-edge'), role(w, '--color-ink'), 'none'], 'over-2 ground, edge line, ink, no shadow');
  });
}

await test('pattern preview: in flow it is no wider than its line', async () => {
  const box = await mount('<div class="scope" style="font-size:22px;width:300px"><div class="preview"><p>Text</p></div></div>');
  near(box.firstElementChild.getBoundingClientRect().width, 300, 'nine controls are 558px');
});

await test('pattern preview: with a caption and a card it is a bare group, the caption over the card one gap apart, the card with the look; the sentence muted, the status muted at the label size; a long caption adds no width', async () => {
  const long = 'A sentence long enough to run past nine control heights on one line if it could set the width of the group it sits in.';
  const w = await mount(`<div class="scope" style="font-size:14px"><div class="preview" id="pv" style="width:max-content"><div data-part="caption"><p>${long}</p><p>stable</p></div><div data-part="card"><div style="width:200px">Specimen</div></div></div></div>`);
  const pv = w.querySelector('#pv'), cap = pv.querySelector('[data-part="caption"]'), card = pv.querySelector('[data-part="card"]');
  const cs = getComputedStyle(pv), cc = getComputedStyle(card);
  eq([cs.borderTopWidth, cs.paddingTop, cs.backgroundColor], ['0px', '0px', 'rgba(0, 0, 0, 0)'], 'the group draws no edge, padding or ground of its own');
  near(parseFloat(cc.paddingTop) + parseFloat(cc.borderTopWidth), token(w, '--page-inset'), 'the card pads by the grid inset, its border inside it');
  eq([cc.backgroundColor, cc.borderTopColor], [role(w, '--color-over-2'), role(w, '--color-edge')], 'the card: over-2 ground, edge line');
  near(parseFloat(cc.borderTopLeftRadius), token(w, '--radius-surface'), 'the card: the surface radius');
  near(box(card).top - box(cap).bottom, token(w, '--control-margin'), 'one gap between the caption and the card');
  near(box(pv).width, 200 + 2 * token(w, '--page-inset'), 'max-content: the card\'s content and its inset, not the caption\'s line');
  const [s, st] = cap.children;
  eq([getComputedStyle(s).color, getComputedStyle(st).color, getComputedStyle(st).fontSize, getComputedStyle(s).fontSize], [role(w, '--color-muted'), role(w, '--color-muted'), `${token(w, '--type-label')}px`, '14px'], 'sentence muted at the text size, status muted at the label size');
  near(parseFloat(getComputedStyle(st).lineHeight), token(w, '--type-line-label'), 'the status on the label\'s line');
});

const table = (rows = 4) => `<table class="index" id="t"><thead><tr><th scope="col">Name</th><th scope="col" data-figure>Props</th></tr></thead><tbody>${
  Array.from({ length: rows }, (_, i) => `<tr id="r${i}"><td><a href="#x${i}">row ${i}</a></td><td data-figure>${i}</td></tr>`).join('')}</tbody></table>`;

await test('pattern preview: a closed popover is not drawn; open and anchored to a row, it sits to the right of the row, one --control-margin away, its top at the row\'s', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;width:300px">${table()}<div class="preview" popover="manual" id="pv"><p style="margin:0">Specimen</p></div></div>`);
  const pv = w.querySelector('#pv'), row = w.querySelector('#r1'), gap = token(w, '--control-margin');
  eq([pv.matches(':popover-open'), getComputedStyle(pv).display, box(pv).width], [false, 'none', 0], 'closed: not drawn');
  const release = anchorPopup(pv, row);
  await showPopup(pv);
  await frames();
  const p = box(pv), r = box(row);
  near(p.left, r.right + gap, 'left is one --control-margin right of the row');
  near(p.top, r.top, 'top is the row\'s top');
  near(p.width, 9 * token(w, '--control-height'), 'still 9H wide');
  eq(getComputedStyle(pv).boxShadow, 'none', 'no shadow');
  await hidePopup(pv);
  release();
});

await test('pattern preview: where it does not fit to the right, it floats under the row, one --control-margin below, its end edge on the row\'s or one --control-margin inside the viewport, inside it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${table()}<div class="preview" popover="manual" id="pv"><p style="margin:0">Specimen</p></div></div>`);
  const pv = w.querySelector('#pv'), row = w.querySelector('#r1'), gap = token(w, '--control-margin');
  const r = box(row);
  eq(document.documentElement.clientWidth - r.right < 9 * token(w, '--control-height'), true, 'the fixture leaves no room on the right');
  const release = anchorPopup(pv, row);
  await showPopup(pv);
  await frames();
  const p = box(pv);
  near(p.top, r.bottom + gap, 'top is one --control-margin under the row');
  near(p.right, Math.min(r.right, document.documentElement.clientWidth - gap), 'right is the row\'s right, or one --control-margin inside the viewport');
  near(p.width, 9 * token(w, '--control-height'), 'still 9H wide');
  eq(p.right <= document.documentElement.clientWidth, true, 'inside the viewport');
  await hidePopup(pv);
  release();
});

await test('pattern preview: with no room to the right or under the row, it sits above it, one --control-margin up, at its end edge', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;position:fixed;left:0;right:0;bottom:0">${table(2)}<div class="preview" popover="manual" id="pv"><p style="margin:0">Specimen</p><p style="margin:0">Two lines</p></div></div>`);
  const pv = w.querySelector('#pv'), row = w.querySelector('#r1'), gap = token(w, '--control-margin');
  const release = anchorPopup(pv, row);
  await showPopup(pv);
  await frames();
  const p = box(pv), r = box(row);
  eq(document.documentElement.clientHeight - r.bottom < p.height + gap, true, 'the fixture leaves no room under the row');
  near(p.bottom, r.top - gap, 'bottom is one --control-margin above the row');
  near(p.right, Math.min(r.right, document.documentElement.clientWidth - gap), 'right is the row\'s right, or one --control-margin inside the viewport');
  near(p.width, 9 * token(w, '--control-height'), 'still 9H wide');
  await hidePopup(pv);
  release();
  w.remove();
});

// L-044: right to left, the popover mirrors: to the left of its anchor, else under or over it with its left edge on the anchor's (its end edge under rtl) or one
// gap inside the viewport's left edge. Before, it was drawn as in ltr in every engine.
await test('pattern preview: under dir=rtl the popover is the mirror of ltr\'s: left of its anchor; at the viewport\'s left edge under it with its left edge on the anchor\'s; near the bottom beside it, its bottom on the anchor\'s', async () => {
  await mirrored('the preview', (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><div id="row" style="position:fixed;width:100px;height:26px;${at}">Row</div><div class="preview" popover="manual" id="pv"><p style="margin:0">A live specimen of the row</p></div></div>`,
    async (stage) => { const pv = stage.querySelector('#pv'); anchorPopup(pv, stage.querySelector('#row')); await showPopup(pv); await frames(); return pv; });
});

await test('pattern preview: under dir=rtl content taller than the room beside its anchor is capped under it, its left edge on the anchor\'s, the mirror of ltr\'s', async () => {
  const vh = document.documentElement.clientHeight, top = Math.round(vh * 0.4);
  await mirrored('the capped preview', (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><div id="row" style="position:fixed;width:300px;height:26px;${at}">Row</div><div class="preview" popover="manual" id="pv"><div style="height:${Math.round(vh * 0.65)}px">Tall</div></div></div>`,
    async (stage) => { const pv = stage.querySelector('#pv'); anchorPopup(pv, stage.querySelector('#row')); await showPopup(pv); await frames(); return pv; },
    [[`top:${top}px;right:4px;`, `top:${top}px;left:4px;`, 'capped below, at the end edge'], [`top:${top}px;left:600px;`, `top:${top}px;right:600px;`, 'capped below, mid-row']]);
});
