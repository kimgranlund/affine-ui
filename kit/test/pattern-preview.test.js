// Tests of the preview pattern (kit/patterns/preview), step L8 of docs/loops/pages/plan.md. A test loads its own CSS; every expected length
// is a probe of its token, not a literal. The placement is the pattern's CSS alone, anchored to a table row by anchorPopup (kit/core/popup.js).
import { eq, test, mount } from './harness.js';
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
  await test(`pattern preview at ${f}px: 9H wide, the grid inset with the border inside it, the surface radius, a 1px edge on the bench ground, no shadow`, async () => {
    const w = await mount(`<div class="scope" style="font-size:${f}px"><div class="preview" id="pv"><p style="margin:0">Specimen</p></div></div>`);
    const pv = w.querySelector('#pv'), cs = getComputedStyle(pv);
    near(box(pv).width, 9 * token(w, '--control-height'), 'width is 9H');
    near(box(pv).width, 9 * (4 * f - 26), 'width is 9 (4F - 26)');
    near(parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth), token(w, '--grid-inset'), 'padding and border are the grid inset');
    near(parseFloat(cs.borderTopWidth), token(w, '--border'), 'border width');
    near(parseFloat(cs.borderTopLeftRadius), token(w, '--surface-radius'), 'radius');
    eq([cs.backgroundColor, cs.borderTopColor, cs.color, cs.boxShadow], [role(w, '--color-bench'), role(w, '--color-edge'), role(w, '--color-ink'), 'none'], 'bench ground, edge line, ink, no shadow');
  });
}

const table = (rows = 4) => `<table class="index" id="t"><thead><tr><th scope="col">Name</th><th scope="col" data-figure>Props</th></tr></thead><tbody>${
  Array.from({ length: rows }, (_, i) => `<tr id="r${i}"><td><a href="#x${i}">row ${i}</a></td><td data-figure>${i}</td></tr>`).join('')}</tbody></table>`;

await test('pattern preview: a closed popover is not drawn; open and anchored to a row, it sits to the right of the row, one --margin away, its top at the row\'s', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;width:300px">${table()}<div class="preview" popover="manual" id="pv"><p style="margin:0">Specimen</p></div></div>`);
  const pv = w.querySelector('#pv'), row = w.querySelector('#r1'), gap = token(w, '--margin');
  eq([pv.matches(':popover-open'), getComputedStyle(pv).display, box(pv).width], [false, 'none', 0], 'closed: not drawn');
  const release = anchorPopup(pv, row);
  await showPopup(pv);
  await frames();
  const p = box(pv), r = box(row);
  near(p.left, r.right + gap, 'left is one --margin right of the row');
  near(p.top, r.top, 'top is the row\'s top');
  near(p.width, 9 * token(w, '--control-height'), 'still 9H wide');
  eq(getComputedStyle(pv).boxShadow, 'none', 'no shadow');
  await hidePopup(pv);
  release();
});

await test('pattern preview: where it does not fit to the right, it floats under the row, one --margin below, its end edge on the row\'s or one --margin inside the viewport, inside it', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${table()}<div class="preview" popover="manual" id="pv"><p style="margin:0">Specimen</p></div></div>`);
  const pv = w.querySelector('#pv'), row = w.querySelector('#r1'), gap = token(w, '--margin');
  const r = box(row);
  eq(document.documentElement.clientWidth - r.right < 9 * token(w, '--control-height'), true, 'the fixture leaves no room on the right');
  const release = anchorPopup(pv, row);
  await showPopup(pv);
  await frames();
  const p = box(pv);
  near(p.top, r.bottom + gap, 'top is one --margin under the row');
  near(p.right, Math.min(r.right, document.documentElement.clientWidth - gap), 'right is the row\'s right, or one --margin inside the viewport');
  near(p.width, 9 * token(w, '--control-height'), 'still 9H wide');
  eq(p.right <= document.documentElement.clientWidth, true, 'inside the viewport');
  await hidePopup(pv);
  release();
});

await test('pattern preview: with no room to the right or under the row, it sits above it, one --margin up, at its end edge', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;position:fixed;left:0;right:0;bottom:0">${table(2)}<div class="preview" popover="manual" id="pv"><p style="margin:0">Specimen</p><p style="margin:0">Two lines</p></div></div>`);
  const pv = w.querySelector('#pv'), row = w.querySelector('#r1'), gap = token(w, '--margin');
  const release = anchorPopup(pv, row);
  await showPopup(pv);
  await frames();
  const p = box(pv), r = box(row);
  eq(document.documentElement.clientHeight - r.bottom < p.height + gap, true, 'the fixture leaves no room under the row');
  near(p.bottom, r.top - gap, 'bottom is one --margin above the row');
  near(p.right, Math.min(r.right, document.documentElement.clientWidth - gap), 'right is the row\'s right, or one --margin inside the viewport');
  near(p.width, 9 * token(w, '--control-height'), 'still 9H wide');
  await hidePopup(pv);
  release();
  w.remove();
});
