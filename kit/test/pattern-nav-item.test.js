// Tests of the nav row pattern (kit/patterns/nav-item), the chat plan's step 12 (L-345).
// A test loads its own CSS: kit/test/index.html links components only. The sidebar's CSS comes too, for the rail.
import { eq, test, mount } from './harness.js';

for (const href of ['../patterns/nav-item/nav-item.css', '../shells/app/components/sidebar/sidebar.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

const LONG = 'A very long name of a chat that cannot fit in the row at all, however wide, because it runs on and on and on and on';
const row = ({ current = false, label = 'Planning the launch', meta = '2h', icon = true, rail = false, attrs = '' } = {}) => `<a id="a" class="nav-item" href="#x"${current ? ' aria-current="page"' : ''} ${attrs}>`
  + `${icon ? '<ui-icon id="i" data-part="icon" name="file"></ui-icon>' : ''}<span id="l" data-part="label"${rail ? ' data-rail="hide"' : ''}>${label}</span>${meta ? `<span id="m" data-part="meta"${rail ? ' data-rail="hide"' : ''}>${meta}</span>` : ''}</a>`;
const markup = (f, inner, { scheme = 'light', width = 240 } = {}) => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme}"><div id="w" style="width:${width}px">${inner}</div></div>`;
const rail = (f, inner) => `<div class="scope" style="font-size:${f}px"><shell-app-sidebar id="s" style="width:6em"><div data-part="body"><nav>${inner}</nav></div></shell-app-sidebar></div>`;
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
// A text range ends on the engine's text advance, not on a box edge: WebKit lays glyphs out in 1/64px steps, so a range edge reads up to one layout unit (0.0137px measured) off the exact length.
const LAYOUT_UNIT = 1 / 64;
const nearText = (a, b, what) => { if (!(Math.abs(a - b) <= LAYOUT_UNIT)) throw new Error(`${what}: expected ${b}, got ${a} (to one layout unit, 1/64px)`); };
const textLeft = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().left; };
const textRight = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; };
const mid = (el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };

for (const f of [10, 14, 22]) {
  await test(`pattern nav-item at ${f}px: H tall; icon, label and meta centred on the row; the icon cell H square, the label starts at H, one margin at each end`, async () => {
    await mount(markup(f, row()));
    const scope = $('w').parentElement, H = token(scope, '--control-height'), M = token(scope, '--control-margin'), box = $('a').getBoundingClientRect();
    near(box.height, H, 'row height');
    near(box.width, 240, 'row fills the nav');
    for (const id of ['i', 'l', 'm']) near(mid($(id)), box.top + box.height / 2, `${id} centre (px ${mid($(id))} vs ${box.top + box.height / 2})`);
    const icon = $('i').getBoundingClientRect();
    near(icon.width, H, 'icon cell width');
    near(icon.left - box.left, 0, 'icon cell at the start edge');
    nearText(textLeft($('l')) - box.left, H, 'label text starts at H');
    nearText(box.right - textRight($('m')), M, 'meta text to the end edge: one margin');
    await mount(markup(f, row({ icon: false, meta: '' })));
    nearText(textLeft($('l')) - $('a').getBoundingClientRect().left, M, 'no icon: label text one margin from the start');
    near($('a').getBoundingClientRect().right - $('l').getBoundingClientRect().right, 0, 'no meta: label runs to the end');
    near(mid($('l')), mid($('a')), 'label alone centred');
    near(parseFloat(getComputedStyle($('a')).borderTopLeftRadius), token($('a').parentElement.parentElement, '--radius-control'), 'radius');
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern nav-item at ${f}px: a long label ellipsizes at one line and the meta keeps its whole width`, async () => {
    await mount(markup(f, row({ label: 'x', meta: '12 min ago' })));
    const short = $('m').getBoundingClientRect().width;
    await mount(markup(f, row({ label: LONG, meta: '12 min ago' })));
    const l = $('l'), m = $('m'), a = $('a').getBoundingClientRect();
    eq(getComputedStyle(l).textOverflow, 'ellipsis', 'ellipsis');
    eq(l.scrollWidth > l.clientWidth, true, 'the label is cut');
    near($('a').getBoundingClientRect().height, token($('w').parentElement, '--control-height'), 'still one line tall');
    near(m.getBoundingClientRect().width, short, 'meta width unchanged');
    eq(l.getBoundingClientRect().right <= m.getBoundingClientRect().left + 0.01, true, 'the label ends before the meta');
    nearText(a.right - textRight(m), token($('w').parentElement, '--control-margin'), 'meta text stays one margin from the end');
  });
}

await test('pattern nav-item: the current page takes the tint and hover changes the ground only, never a box', async () => {
  await mount(markup(14, row() + row({ current: true }).replace('id="a"', 'id="c"').replace('id="i"', 'id="ci"').replace('id="l"', 'id="cl"').replace('id="m"', 'id="cm"')));
  const probe = (v) => { const i = document.createElement('i'); i.style.color = v; $('w').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
  eq(getComputedStyle($('c')).backgroundColor, probe('var(--color-tint)'), 'current ground is the tint');
  eq(getComputedStyle($('a')).backgroundColor === getComputedStyle($('c')).backgroundColor, false, 'the other row is not tinted');
  eq(getComputedStyle($('a')).backgroundColor, 'rgba(0, 0, 0, 0)', 'resting ground is clear');
  const sheetRules = (list) => [...list].flatMap((r) => [r, ...(r.cssRules ? sheetRules(r.cssRules) : [])]);
  const all = [...document.styleSheets].flatMap((sh) => { try { return sheetRules(sh.cssRules); } catch { return []; } });
  const hoverRules = all.filter((r) => r.parentRule?.media?.mediaText === '(hover: hover)' && r.selectorText?.startsWith('a.nav-item'));
  eq(hoverRules.length, 2, 'hover and press are inside (hover: hover)');
  for (const r of hoverRules) eq([...r.style].every((p) => p.startsWith('background')), true, `${r.selectorText} sets only a ground`);
  // Where a pointer can hover, drive it over the row: the ground changes, no box does.
  if (window.drive && matchMedia('(hover: hover)').matches) {
    const boxes = () => ['a', 'i', 'l', 'm'].map((id) => { const b = $(id).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; });
    const before = boxes(), r = $('a').getBoundingClientRect();
    await window.drive([{ move: [r.left + r.width / 2, r.top + r.height / 2] }]).catch(() => {});
    if ($('a').matches(':hover')) {
      eq(getComputedStyle($('a')).backgroundColor, probe('var(--color-hover)'), 'hover ground');
      eq(boxes(), before, 'hover moves no box');
    }
    await window.drive([{ move: [1, 1] }]).catch(() => {});
  }
});

await test('pattern nav-item: focus-visible draws the ring of the kit and moves no box', async () => {
  await mount(markup(14, row()));
  const a = $('a'), st = getComputedStyle(a);
  a.focus({ focusVisible: true });
  const rect = a.getBoundingClientRect();
  if (a.matches(':focus-visible')) {
    eq(st.outlineStyle, 'solid', 'ring drawn');
    eq(st.outlineOffset, '0px', 'ring on the edge (D66)');
  }
  near(rect.height, token($('w').parentElement, '--control-height'), 'the ring changes no box');
});

for (const f of [10, 14, 22]) {
  await test(`pattern nav-item at ${f}px: in the rail the row is a square of H with the icon centred, and its name is the label`, async () => {
    await mount(rail(f, row({ rail: true })));
    const scope = $('s').parentElement, H = token(scope, '--control-height'), box = $('a').getBoundingClientRect();
    eq($('s').getBoundingClientRect().width < 8 * f, true, 'the sidebar is in its rail width');
    near(box.width, H, 'row width');
    near(box.height, H, 'row height');
    const icon = $('i').getBoundingClientRect();
    near(icon.left + icon.width / 2, box.left + box.width / 2, 'icon centre x');
    near(icon.top + icon.height / 2, box.top + box.height / 2, 'icon centre y');
    for (const id of ['l', 'm']) {
      const st = getComputedStyle($(id)), b = $(id).getBoundingClientRect();
      eq(st.display === 'none' || st.visibility === 'hidden', false, `${id} stays in the accessibility tree`);
      eq(b.width <= 1.01 && b.height <= 1.01, true, `${id} is hidden visually`);
    }
    eq($('l').textContent, 'Planning the launch', 'the name is the label');
  });
}

await test('pattern nav-item: a hidden root and a hidden part are display none and take no height', async () => {
  await mount(markup(14, row({ attrs: 'hidden' })));
  eq([getComputedStyle($('a')).display, $('a').getBoundingClientRect().height], ['none', 0], 'hidden root');
  await mount(markup(14, row()));
  for (const id of ['i', 'l', 'm']) {
    $(id).hidden = true;
    eq([getComputedStyle($(id)).display, $(id).getBoundingClientRect().height], ['none', 0], `hidden ${id}`);
  }
  near($('a').getBoundingClientRect().height, token($('w').parentElement, '--control-height'), 'the row stays H tall');
});

await test('pattern nav-item: a public property set on an ancestor reaches it', async () => {
  await mount(`<div class="scope" style="font-size:14px;--pattern-nav-item-height:50px;--pattern-nav-item-end-width:9px;--pattern-nav-item-current-bg:rgb(1, 2, 3)"><div id="w" style="width:240px">${row({ current: true, icon: false, meta: '' })}</div></div>`);
  eq([$('a').getBoundingClientRect().height, getComputedStyle($('a')).backgroundColor, textLeft($('l')) - $('a').getBoundingClientRect().left], [50, 'rgb(1, 2, 3)', 9], 'set properties');
});
