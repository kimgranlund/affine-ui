// Tests of the chip pattern (kit/patterns/chip), the chat plan's step 11 (L-348).
// A test loads its own CSS: kit/test/index.html links components only. The container is always wider than the chip where a rule's width matters.
import { eq, test, mount } from './harness.js';

for (const href of ['../patterns/chip/chip.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

const LONG = 'A very long name of a file that cannot fit in the chip at all, however wide, because it runs on and on and on and on.pdf';
const chip = ({ media = 'icon', name = 'report.pdf', meta = '2 MB', remove = true, attrs = '' } = {}) => `<span id="c" class="chip" ${attrs}>`
  + (media === 'icon' ? '<ui-icon id="i" data-part="media" name="file"></ui-icon>' : media === 'img' ? '<img id="i" data-part="media" alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">' : '')
  + `<span id="n" data-part="name">${name}</span>${meta ? `<span id="m" data-part="meta">${meta}</span>` : ''}`
  + `${remove ? '<button id="r" type="button" data-part="remove" aria-label="Remove report.pdf"><ui-icon id="x" name="x"></ui-icon></button>' : ''}</span>`;
const markup = (f, inner, { width = 360, dir = 'ltr' } = {}) => `<div class="scope" dir="${dir}" style="font-size:${f}px"><div id="w" style="width:${width}px">${inner}</div></div>`;
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
// A text range ends on the engine's text advance, not on a box edge: WebKit lays glyphs out in 1/64px steps, so a range edge reads up to one layout unit (0.0137px measured) off the exact length.
const LAYOUT_UNIT = 1 / 64;
const nearText = (a, b, what) => { if (!(Math.abs(a - b) <= LAYOUT_UNIT)) throw new Error(`${what}: expected ${b}, got ${a} (to one layout unit, 1/64px)`); };
const textRange = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
const mid = (el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
const scopeOf = () => $('w').parentElement;

for (const f of [10, 14, 22]) {
  await test(`pattern chip at ${f}px: H tall; media, name, meta and remove centred on the chip's middle`, async () => {
    await mount(markup(f, chip()));
    const H = token(scopeOf(), '--control-height'), box = $('c').getBoundingClientRect();
    near(box.height, H, 'chip height');
    const centres = {};
    for (const id of ['i', 'n', 'm', 'r', 'x']) { centres[id] = mid($(id)); near(centres[id], box.top + box.height / 2, `${id} centre`); }
    near($('w').getBoundingClientRect().height, H, 'a line that holds the chip is H tall (vertical-align)');
    near(parseFloat(getComputedStyle($('c')).borderTopLeftRadius), token(scopeOf(), '--radius-control'), 'radius');
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern chip at ${f}px: the media and remove cells are H squares at their ends; an end without a cell is one margin`, async () => {
    await mount(markup(f, chip()));
    const H = token(scopeOf(), '--control-height'), M = token(scopeOf(), '--control-margin'), box = $('c').getBoundingClientRect();
    const media = $('i').getBoundingClientRect(), rm = $('r').getBoundingClientRect();
    near(media.width, H, 'media cell width'); near(media.height, H, 'media cell height'); near(media.left - box.left, 0, 'media at the start');
    near(rm.width, H, 'remove cell width'); near(rm.height, H, 'remove cell height'); near(box.right - rm.right, 0, 'remove at the end');
    nearText(textRange($('n')).left - box.left, H, 'name text starts at H after a media');
    nearText(rm.left - textRange($('m')).right, M, 'meta text one margin from the remove cell');
    const x = $('x').getBoundingClientRect();
    near(x.left + x.width / 2, rm.left + rm.width / 2, 'remove glyph centre x'); near(x.top + x.height / 2, rm.top + rm.height / 2, 'remove glyph centre y');
    await mount(markup(f, chip({ media: null, meta: '', remove: false })));
    const b = $('c').getBoundingClientRect();
    nearText(textRange($('n')).left - b.left, M, 'no media: name text one margin from the start');
    nearText(b.right - textRange($('n')).right, M, 'no meta, no remove: one margin at the end');
    await mount(markup(f, chip({ media: null, remove: false })));
    nearText($('c').getBoundingClientRect().right - textRange($('m')).right, M, 'meta last: one margin at the end');
    await mount(markup(f, chip({ media: 'img' })));
    const img = $('i'), ib = img.getBoundingClientRect(), S = token(scopeOf(), '--control-slot');
    near(ib.width, H, 'image cell width');
    near(img.clientWidth - parseFloat(getComputedStyle(img).paddingLeft) * 2, S, 'the image is one slot square');
  });
}

await test('pattern chip: under rtl the cells mirror', async () => {
  await mount(markup(14, chip(), { dir: 'rtl' }));
  const H = token(scopeOf(), '--control-height'), box = $('c').getBoundingClientRect(), media = $('i').getBoundingClientRect(), rm = $('r').getBoundingClientRect();
  near(box.right - media.right, 0, 'media at the right'); near(rm.left - box.left, 0, 'remove at the left'); near(rm.width, H, 'remove cell width');
  nearText(box.right - textRange($('n')).right, H, 'name text starts at H from the right');
  await mount(markup(14, chip({ media: null, meta: '', remove: false }), { dir: 'rtl' }));
  nearText($('c').getBoundingClientRect().right - textRange($('n')).right, token(scopeOf(), '--control-margin'), 'one margin at the inline start');
});

for (const f of [10, 14, 22]) {
  await test(`pattern chip at ${f}px: a long name ellipsizes in a narrow container; the chip stays inside it and the meta and remove keep their width`, async () => {
    await mount(markup(f, chip({ media: 'img', name: 'x' })));
    const metaW = $('m').getBoundingClientRect().width, rmW = $('r').getBoundingClientRect().width;
    await mount(markup(f, chip({ media: 'img', name: LONG }), { width: 12 * f }));
    const n = $('n'), box = $('c').getBoundingClientRect(), W = $('w').getBoundingClientRect();
    eq(getComputedStyle(n).textOverflow, 'ellipsis', 'ellipsis');
    eq(n.scrollWidth > n.clientWidth, true, 'the name is cut');
    eq(box.width <= W.width + 0.01, true, 'the chip stays inside its container');
    near(box.height, token(scopeOf(), '--control-height'), 'still one line tall');
    near($('m').getBoundingClientRect().width, metaW, 'meta width unchanged');
    near($('r').getBoundingClientRect().width, rmW, 'remove width unchanged');
    near($('i').getBoundingClientRect().width, rmW, 'media width unchanged');
    for (const id of ['i', 'm', 'r']) eq(getComputedStyle($(id)).flexShrink, '0', `${id} never shrinks`);
    // In a wide container the chip is only as wide as its parts.
    await mount(markup(f, chip({ name: 'x' }), { width: 40 * f }));
    eq($('c').getBoundingClientRect().width < 20 * f, true, 'a chip does not stretch to a wide container');
  });
}

await test('pattern chip: the ground is the neutral track; hover changes only the remove button\'s ground, and the ring sits inside the chip', async () => {
  await mount(markup(14, chip()));
  const probe = (v) => { const i = document.createElement('i'); i.style.color = v; $('w').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
  eq(getComputedStyle($('c')).backgroundColor, probe('var(--color-track)'), 'chip ground');
  eq(getComputedStyle($('m')).color, probe('var(--color-muted)'), 'meta colour');
  eq(getComputedStyle($('r')).backgroundColor, 'rgba(0, 0, 0, 0)', 'resting remove ground is clear');
  const sheetRules = (list) => [...list].flatMap((r) => [r, ...(r.cssRules ? sheetRules(r.cssRules) : [])]);
  const all = [...document.styleSheets].flatMap((sh) => { try { return sheetRules(sh.cssRules); } catch { return []; } });
  const hoverRules = all.filter((r) => r.parentRule?.media?.mediaText === '(hover: hover)' && r.selectorText?.startsWith('span.chip'));
  eq(hoverRules.length, 2, 'hover and press are inside (hover: hover)');
  for (const r of hoverRules) eq([...r.style].every((p) => p.startsWith('background')), true, `${r.selectorText} sets only a ground`);
  if (window.drive && matchMedia('(hover: hover)').matches) {
    const boxes = () => ['c', 'i', 'n', 'm', 'r'].map((id) => { const b = $(id).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
    const before = boxes(), r = $('r').getBoundingClientRect(), chipBg = getComputedStyle($('c')).backgroundColor;
    await window.drive([{ move: [r.left + r.width / 2, r.top + r.height / 2] }]).catch(() => {});
    if ($('r').matches(':hover')) {
      eq(getComputedStyle($('r')).backgroundColor, probe('var(--color-press)'), 'remove hover ground');
      eq(getComputedStyle($('c')).backgroundColor, chipBg, 'the chip keeps its ground');
      eq(boxes(), before, 'hover moves no box');
    }
    await window.drive([{ move: [1, 1] }]).catch(() => {});
  }
  const rm = $('r'), st = getComputedStyle(rm);
  rm.focus({ focusVisible: true });
  if (rm.matches(':focus-visible')) {
    eq(st.outlineStyle, 'solid', 'ring drawn');
    const ring = parseFloat(st.outlineWidth);
    eq(parseFloat(st.outlineOffset), 0, 'the ring on the button\'s edge (D66)');
    eq(ring > 0 && getComputedStyle($('c')).overflow === 'visible', true, 'the chip clips nothing, so the ring is whole');
  }
  near($('c').getBoundingClientRect().height, token(scopeOf(), '--control-height'), 'the ring changes no box');
});

await test('pattern chip: a hidden root and a hidden part are display none and take no height', async () => {
  await mount(markup(14, chip({ attrs: 'hidden' })));
  eq([getComputedStyle($('c')).display, $('c').getBoundingClientRect().height], ['none', 0], 'hidden root');
  await mount(markup(14, chip()));
  for (const id of ['i', 'n', 'm', 'r']) {
    $(id).hidden = true;
    eq([getComputedStyle($(id)).display, $(id).getBoundingClientRect().height], ['none', 0], `hidden ${id}`);
  }
  near($('c').getBoundingClientRect().height, token(scopeOf(), '--control-height'), 'the chip stays H tall');
  // With the media hidden the name's start is an empty end, one margin; with the remove hidden the end is one margin too.
  await mount(markup(14, chip()));
  $('i').hidden = true; $('r').hidden = true;
  nearText(textRange($('n')).left - $('c').getBoundingClientRect().left, token(scopeOf(), '--control-margin'), 'hidden media: name one margin from the start');
  nearText($('c').getBoundingClientRect().right - textRange($('m')).right, token(scopeOf(), '--control-margin'), 'hidden remove: meta one margin from the end');
});

await test('pattern chip: a public property set on an ancestor reaches it', async () => {
  await mount(`<div class="scope" style="font-size:14px;--pattern-chip-height:50px;--pattern-chip-end-width:9px;--pattern-chip-bg:rgb(1, 2, 3)"><div id="w" style="width:360px">${chip({ media: null, meta: '', remove: false })}</div></div>`);
  eq([$('c').getBoundingClientRect().height, getComputedStyle($('c')).backgroundColor, textRange($('n')).left - $('c').getBoundingClientRect().left], [50, 'rgb(1, 2, 3)', 9], 'set properties');
});
