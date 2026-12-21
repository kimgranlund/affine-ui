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
    // The end: a row with nothing at its end pads it 2M less the border (a row with a submenu or an end part is held apart).
    if (!row.querySelector(':scope > [data-part="end"]') && !row.matches(':state(submenu)')) near(parseFloat(getComputedStyle(row).paddingInlineEnd), 2 * M - B, `${what} ${F}px: a row's empty end is 2M less the border`);
  }
  near(rows[0].getBoundingClientRect().top - box.top, B, `${what} ${F}px: the first row starts at the border`);
  // The first row's ground is clipped to the list's corner: the list has a corner and clips what it holds, and nothing rounds the row itself.
  if (!what.includes('menu')) eq(cs.scrollPaddingTop, '0px', `${what} ${F}px: no scroll padding`);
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

// L-198: rows inside a role="group" take the same padding and square corner as direct children, ltr and rtl.
for (const rtl of [false, true]) {
  await test(`flush: a ui-menu with rows in a role="group" at 10, 14 and 22px (${rtl ? 'rtl' : 'ltr'}): the grouped rows are flush like the others`, async () => {
    for (const F of [10, 14, 22]) {
      const root = await mount(`<div class="scope"${rtl ? ' dir="rtl"' : ''} style="font-size:${F}px;width:300px;margin:20px"><ui-button id="t">Menu</ui-button><ui-menu id="m" for="t" flush aria-label="M">${opts(1, 'ui-menu-item')}<div role="group" aria-label="G">${opts(2, 'ui-menu-item')}</div></ui-menu></div>`);
      const m = root.querySelector('#m');
      m.setOpen(true); await m.settled;
      const rows = [...m.querySelectorAll('ui-menu-item')];
      eq(rows.length, 3, 'three rows');
      holds(m, rows, F, rtl, 'grouped menu');
    }
  });
}

// L-198: what the list holds besides a plain row: an icon start keeps its cell, an end part pads its outer side, the select's and combobox's cap, no scroll padding.
await test('flush: a row with an icon or an end part, and the lists\' caps, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const rich = `<ui-option value="a"><ui-icon name="x"></ui-icon>Icon</ui-option><ui-option value="b">Plain<span data-part="end">K</span></ui-option>`;
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:300px;margin:20px"><ui-listbox id="f" flush aria-label="F">${rich}</ui-listbox><ui-listbox id="p" aria-label="P">${rich}</ui-listbox><ui-select id="s" flush aria-label="S"><div data-part="list">${opts(12)}</div></ui-select><ui-combobox id="c" flush aria-label="C"><div data-part="list">${opts(12)}</div></ui-combobox></div>`);
    const H = 4 * F - 26, f = root.querySelector('#f'), p = root.querySelector('#p');
    const B = parseFloat(getComputedStyle(f).borderTopWidth), M = (H - (2 * F - 8)) / 2;
    const [fi, fe] = f.querySelectorAll('ui-option'), [pi] = p.querySelectorAll('ui-option');
    eq(getComputedStyle(fi).paddingInlineStart, getComputedStyle(pi).paddingInlineStart, `${F}px: an option with an icon keeps its icon cell`);
    near(parseFloat(getComputedStyle(fe.querySelector('[data-part="end"]')).paddingInlineEnd), 2 * M - B, `${F}px: an end part pads its outer side 2M less the border`);
    near(parseFloat(getComputedStyle(fe).paddingInlineEnd), 0, `${F}px: the option itself pads nothing at its end`);
    eq([getComputedStyle(f).scrollPaddingTop, parseFloat(getComputedStyle(p).scrollPaddingTop) > 0], ['0px', true], `${F}px: a flush listbox has no scroll padding, a default one has`);
    const s = root.querySelector('#s'), c = root.querySelector('#c');
    await drive([{ click: mid(s) }]);
    const sl = listOf(s);
    // The stage's height may leave less room than eight rows at 22px, where the list is capped by the room instead.
    const cap = (el, what) => { const h = el.getBoundingClientRect().height; if (F < 22) near(h, 8 * H + 2 * B, what); else if (!(h <= 8 * H + 2 * B + 0.02)) throw new Error(`${what}: ${h}`); };
    cap(sl, `${F}px: the select's flush list is capped at eight rows and the border`);
    eq(getComputedStyle(sl).scrollPaddingTop, '0px', `${F}px: the select's list has no scroll padding`);
    await drive([{ press: 'Escape' }]);
    c.setOpen?.(true); if (!listOf(c).matches(':popover-open')) await drive([{ click: mid(c) }]);
    cap(listOf(c), `${F}px: the combobox's flush list is capped at eight rows and the border`);
    eq(getComputedStyle(listOf(c)).scrollPaddingTop, '0px', `${F}px: the combobox's list has no scroll padding`);
  }
});

// L-198: a submenu steps off its item by its parent menu's own padding and border, whatever its own: no gap under a plain parent, no overlap under a flush one; its first row is level with its item.
for (const rtl of [false, true]) {
  await test(`flush: a submenu against its parent, flush or plain each (${rtl ? 'rtl' : 'ltr'}), at 10, 14 and 22px`, async () => {
    for (const F of [10, 14, 22]) for (const [pf, sf] of [[true, true], [true, false], [false, true], [false, false]]) {
      const root = await mount(`<div class="scope"${rtl ? ' dir="rtl"' : ''} style="font-size:${F}px;width:400px;margin:20px 40px"><ui-button id="t">Menu</ui-button><ui-menu id="m" for="t"${pf ? ' flush' : ''} aria-label="M"><ui-menu-item id="send">Send<ui-menu id="s"${sf ? ' flush' : ''}><ui-menu-item id="mail">Mail</ui-menu-item><ui-menu-item>Chat</ui-menu-item></ui-menu></ui-menu-item><ui-menu-item>Other</ui-menu-item></ui-menu></div>`);
      const m = root.querySelector('#m'), s = root.querySelector('#s'), what = `${F}px, parent ${pf ? 'flush' : 'plain'}, submenu ${sf ? 'flush' : 'plain'}`;
      m.setOpen(true); await m.settled;
      root.querySelector('#send').click(); await s.settled; await new Promise((r) => setTimeout(r, 50));
      eq(s.matches(':popover-open'), true, `${what}: the submenu is open`);
      const mr = m.getBoundingClientRect(), sr = s.getBoundingClientRect();
      near(rtl ? mr.left - sr.right : sr.left - mr.right, 0, `${what}: the submenu starts at the parent's outer edge, no gap and no overlap`);
      near(root.querySelector('#mail').getBoundingClientRect().top, root.querySelector('#send').getBoundingClientRect().top, `${what}: its first row is level with its item`);
      m.setOpen(false);
    }
  });
}

// L-199: a flush menu with side="end" and no parent menu stands off its trigger by its own border alone (its padding is zero), a plain one by its padding and border.
for (const rtl of [false, true]) {
  await test(`flush: a menu with side="end" and no parent steps off its trigger by its own border (${rtl ? 'rtl' : 'ltr'}), at 10, 14 and 22px`, async () => {
    for (const F of [10, 14, 22]) for (const flush of [true, false]) {
      const root = await mount(`<div class="scope"${rtl ? ' dir="rtl"' : ''} style="font-size:${F}px;width:400px;margin:20px 120px"><ui-button id="t">Menu</ui-button><ui-menu id="m" for="t" side="end"${flush ? ' flush' : ''} aria-label="M"><ui-menu-item>One</ui-menu-item><ui-menu-item>Two</ui-menu-item></ui-menu></div>`);
      const m = root.querySelector('#m'), t = root.querySelector('#t'), what = `${F}px, ${flush ? 'flush' : 'plain'}`;
      m.setOpen(true); await m.settled; await new Promise((r) => setTimeout(r, 50));
      eq(m.matches(':popover-open'), true, `${what}: it is open`);
      const cs = getComputedStyle(m), B = parseFloat(cs.borderLeftWidth), P = parseFloat(cs.paddingLeft), mr = m.getBoundingClientRect(), tr = t.getBoundingClientRect();
      near(rtl ? tr.left - mr.right : mr.left - tr.right, flush ? B : B + P, `${what}: the gap to its trigger is ${flush ? 'the border' : 'the padding and border'}`);
      m.setOpen(false);
    }
  });
}

// L-198: under forced colours a browser blanks a box-shadow, so a flush listbox's active row would have no mark. The suite page cannot emulate forced colours, so this reads the rule:
// a forced-colors media rule gives that row `forced-color-adjust: none` and an inset box-shadow, and no outline offset (D66). The painted mark was probed under emulation in Chromium and
// Firefox (L-198's result.md): with the rule the computed shadow stays, without it it is none. The painted line is in scripts/check.mjs (L-199).
await test('flush: a ui-listbox\'s active row has a forced-colours rule: forced-color-adjust none, then preserve-parent-color, and an inset line, no outline offset', async () => {
  const found = [];
  const walk = (rules, forced) => { for (const r of rules) { if (r.selectorText !== undefined) { if (forced && r.selectorText.includes('ui-listbox[flush]') && r.selectorText.includes(':state(active)')) found.push(r.style); } else if (r.cssRules) walk(r.cssRules, forced || (!!r.media && /forced-colors:\s*active/.test(r.media.mediaText))); } };
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules, false); } catch { /* cross-origin */ } }
  eq(found.length > 0, true, 'a forced-colors rule for the flush active option exists');
  const st = found[0];
  // WebKit does not parse forced-color-adjust, so its rule cannot hold it: the property is read where the engine supports it.
  // `none` first, then `preserve-parent-color` (L-199): the engine that parses both reads the last, the one that does not the first.
  eq([st.getPropertyValue('forced-color-adjust'), st.getPropertyValue('box-shadow').includes('inset'), st.getPropertyValue('outline-offset')], [CSS.supports('forced-color-adjust', 'preserve-parent-color') ? 'preserve-parent-color' : CSS.supports('forced-color-adjust', 'none') ? 'none' : '', true, ''], 'it takes forced-color-adjust none, then preserve-parent-color (the last one the engine parses), draws an inset line and sets no outline offset');
});

// L-201: a menu opened at a point (openAt) sits at that point on both axes, whatever its side and whether it is flush: the end rules, flush or not, leave a point menu alone.
for (const rtl of [false, true]) {
  await test(`flush: a side="end" menu opened at a point sits at the point, flush or plain (${rtl ? 'rtl' : 'ltr'}), at 10, 14 and 22px`, async () => {
    for (const F of [10, 14, 22]) for (const flush of [true, false]) for (const withFor of [true, false]) {
      const root = await mount(`<div class="scope"${rtl ? ' dir="rtl"' : ''} style="font-size:${F}px;width:400px;margin:20px 120px"><ui-button id="t">Menu</ui-button><ui-menu id="m"${withFor ? ' for="t"' : ''} side="end"${flush ? ' flush' : ''} aria-label="M"><ui-menu-item>One</ui-menu-item><ui-menu-item>Two</ui-menu-item></ui-menu></div>`);
      const m = root.querySelector('#m'), what = `${F}px, ${flush ? 'flush' : 'plain'}, ${withFor ? 'with' : 'no'} trigger`;
      m.openAt(420, 200); await m.settled; await new Promise((r) => setTimeout(r, 50));
      eq(m.matches(':popover-open'), true, `${what}: it is open`);
      const r = m.getBoundingClientRect();
      near(rtl ? r.right : r.left, 420, `${what}: its ${rtl ? 'right' : 'left'} edge is at the point's x`);
      near(r.top, 200, `${what}: its top is at the point's y`);
      m.setOpen(false);
    }
  });
}
