// Tests of the `flush` list (D115, L-195): a ui-listbox, an open ui-select list, an open ui-combobox list and an open ui-menu with `flush` have no padding,
// their square rows run from border to border, and a row's text sits 2M from the list's outer edge, as in the default list under D112; the list's own corner clips.
// Measured from the formulas (S = 2F − 8, H = 4F − 26, M = (H − S) / 2), at 10, 14 and 22px, left to right and right to left. Without the attribute nothing changes.
import '../components/listbox/listbox.define.js';
import '../components/select/select.define.js';
import '../components/combobox/combobox.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/option/option.define.js';
import { eq, test, mount, drive, mid, listOf } from './harness.js';

const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** The rect of an element's first non-blank text. */
const textRect = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.trim()) { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); } return null; };
const opts = (n, tag = 'ui-option') => Array.from({ length: n }, (_, i) => `<${tag} value="v${i}">Option ${i}</${tag}>`).join('');

/** What a flush list must be, whatever opened it: `list` the box, `rows` its rows, `F` the text size, `rtl` the direction. */
const holds = (list, rows, F, rtl, what) => {
  const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, cs = getComputedStyle(list), B = parseFloat(cs.borderTopWidth), box = list.getBoundingClientRect();
  if (!(box.width > 0)) throw new Error(`${what} ${F}px: the list is not drawn`);
  eq([cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft], ['0px', '0px', '0px', '0px'], `${what} ${F}px: no padding`);
  const inner = box.width - 2 * B;
  for (const row of rows) {
    const r = row.getBoundingClientRect(), t = textRect(row);
    near(r.width, inner, `${what} ${F}px: a row is the list's inner width`);
    near(rtl ? box.right - r.right : r.left - box.left, B, `${what} ${F}px: a row starts at the border`);
    near(rtl ? box.right - t.right : t.left - box.left, 2 * M, `${what} ${F}px: a row's text sits 2M from the list's outer edge`);
    eq(getComputedStyle(row).borderTopLeftRadius, '0px', `${what} ${F}px: a row is square`);
  }
  near(rows[0].getBoundingClientRect().top - box.top, B, `${what} ${F}px: the first row starts at the border`);
  // The first row's ground is clipped to the list's corner: the list has a corner and clips what it holds, and nothing rounds the row itself.
  eq([parseFloat(cs.borderTopLeftRadius) > 0, cs.overflowY !== 'visible' && cs.overflowX !== 'visible'], [true, true], `${what} ${F}px: the list's own corner clips its rows`);
  return { H, M, B, box };
};

for (const rtl of [false, true]) {
  const dir = rtl ? ' dir="rtl"' : '';
  await test(`flush: a ui-listbox at 10, 14 and 22px (${rtl ? 'rtl' : 'ltr'}): no padding, rows border to border, text 2M in, n rows and the border tall, the active row marked inside it`, async () => {
    for (const F of [10, 14, 22]) {
      const root = await mount(`<div class="scope"${dir} style="font-size:${F}px"><ui-listbox id="a" flush aria-label="A">${opts(3)}</ui-listbox><ui-listbox id="b" flush aria-label="B">${opts(12)}</ui-listbox><ui-listbox id="c" aria-label="C">${opts(3)}</ui-listbox></div>`);
      const a = root.querySelector('#a'), b = root.querySelector('#b'), c = root.querySelector('#c');
      const { H, B } = holds(a, [...a.querySelectorAll('ui-option')], F, rtl, 'listbox');
      near(a.getBoundingClientRect().height, 3 * H + 2 * B, `${F}px: three rows and the border`);
      near(b.getBoundingClientRect().height, 8 * H + 2 * B, `${F}px: twelve rows are capped at eight and the border`);
      // Without the attribute it is the default list: padded, so its rows are inside it.
      eq(parseFloat(getComputedStyle(c).paddingTop) > 0, true, `${F}px: no attribute, a padded list`);
      // The active option is marked by an inset line inside its row, not an outside ring (the list would cut that at its sides).
      a.focus(); await a.settled;
      const row = a.querySelector('ui-option:state(active)'), ring = getComputedStyle(row);
      eq([ring.outlineStyle, ring.boxShadow.includes('inset'), ring.boxShadow.includes(`${parseFloat(getComputedStyle(a).getPropertyValue('--_listbox-ring-room'))}px`)], ['none', true, true], `${F}px: the active row takes an inset line the ring's width`);
    }
  });

  await test(`flush: a ui-select's open list at 10, 14 and 22px (${rtl ? 'rtl' : 'ltr'}): no padding, rows border to border, text 2M in and on the box's text line`, async () => {
    for (const F of [10, 14, 22]) {
      const root = await mount(`<div class="scope"${dir} style="font-size:${F}px;width:300px;margin:20px"><ui-select id="s" flush aria-label="S"><div data-part="list">${opts(3)}</div></ui-select></div>`);
      const s = root.querySelector('#s');
      await drive([{ click: mid(s) }]);
      const list = listOf(s);
      eq(list.matches(':popover-open'), true, `${F}px: open`);
      const { box } = holds(list, [...list.querySelectorAll('ui-option')], F, rtl, 'select');
      const value = textRect(s.querySelector('[data-part="value"]')), row = textRect(list.querySelector('ui-option'));
      near(rtl ? box.right - row.right : row.left - box.left, rtl ? s.getBoundingClientRect().right - value.right : value.left - s.getBoundingClientRect().left, `${F}px: the list's text is on the box's text line`);
    }
  });
}

await test('flush: a ui-combobox list and a ui-menu at 10, 14 and 22px: no padding, rows border to border, text 2M in', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:300px;margin:20px"><ui-combobox id="c" flush aria-label="C"><div data-part="list">${opts(3)}</div></ui-combobox><ui-button id="t">Menu</ui-button><ui-menu id="m" for="t" flush aria-label="M">${opts(3, 'ui-menu-item')}</ui-menu></div>`);
    const c = root.querySelector('#c'), m = root.querySelector('#m');
    c.setOpen?.(true); if (!listOf(c).matches(':popover-open')) await drive([{ click: mid(c) }]);
    eq(listOf(c).matches(':popover-open'), true, `${F}px: the combobox is open`);
    holds(listOf(c), [...listOf(c).querySelectorAll('ui-option')], F, false, 'combobox');
    m.setOpen(true); await m.settled;
    holds(m, [...m.querySelectorAll('ui-menu-item')], F, false, 'menu');
  }
});
