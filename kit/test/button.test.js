import { settled } from '../core/signals.js';
import { stage, eq, test, mount, form, key, color, drive, ringOf, ringOverlaps, near } from './harness.js';

await test('ui-button: the element is the button; it submits and resets its form, and a disabled one is silent', async () => {
  const f = await form('<ui-input name="q" value="x"></ui-input><ui-button type="submit" variant="primary">Go</ui-button><ui-button type="reset">Clear</ui-button>');
  let submits = 0, by = null; f.addEventListener('submit', (e) => { e.preventDefault(); submits++; by = e.submitter; });
  const [go, clear] = f.querySelectorAll('ui-button'), q = f.querySelector('ui-input');
  const part = go.querySelector('button[data-part="submit"]');
  eq([go.internals.role, go.tabIndex, go.firstChild.textContent, part.type, part.hidden, getComputedStyle(part).display, clear.querySelector('button'), go.shadowRoot], ['button', 0, 'Go', 'submit', true, 'none', null, null], 'a button by role, with a hidden native submit part only while it submits');
  go.click();
  q.value = 'changed';
  clear.click();
  eq([submits, by === part, q.value], [1, true, 'x'], 'submit and reset');
  key(go, 'Enter'); key(go, ' ');
  eq(submits, 3, 'Enter and Space activate');
  let heard = 0; go.addEventListener('click', () => heard++);
  go.disabled = true;
  await settled();
  go.click(); key(go, 'Enter');
  eq([submits, heard, go.tabIndex, go.internals.ariaDisabled, part.disabled], [3, 0, -1, 'true', true], 'disabled');
});

await test('ui-button: a public button name set on an ancestor, on the tag or inline reaches its own state only', async () => {
  const gold = color('gold'), accent = color('var(--color-accent)'), tint = color('var(--color-tint)');
  const bg = (el) => getComputedStyle(el).backgroundColor;
  const row = '<ui-button id="d">Plain</ui-button><ui-button id="p" variant="primary">Main</ui-button><ui-button id="q" aria-pressed="true">Held</ui-button>';
  const read = (root) => ['d', 'p', 'q'].map((id) => bg(root.querySelector('#' + id)));
  await mount(`<style>.toolbar { --button-bg: gold }</style><div class="toolbar">${row}</div>`);
  eq(read(stage.querySelector('.toolbar')), [gold, accent, tint], 'an ancestor sets the default button, and a primary or pressed one keeps its own colour');
  await mount(`<style>.toolbar { --button-primary-bg: gold }</style><div class="toolbar">${row}</div>`);
  eq(read(stage.querySelector('.toolbar')), [color('var(--color-over-1)'), gold, tint], 'an ancestor sets the primary alone');
  await mount(`<style>ui-button { --button-bg: gold }</style><div>${row}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'a rule on the tag sets the default and leaves the others');
  await mount(`<div>${row.replace(/<ui-button /g, '<ui-button style="--button-bg: gold" ')}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'inline sets the default and leaves the others');
});

// D85: an icon's end is a cell, H square from the outer edge; an end with text is the corner's width (D42 before it: one margin less). The class marks the edges by the children in the row: text, an element in flow; not the
// submit part, a hidden element or one placed out of flow (a label a sidebar's rail hides), which a style can change with no change to the tree.
// Its width is set, as a stretched button's is in a sidebar, so taking a label out does not resize the button. Each style change comes two frames
// after mount and 400 ms on, when the element's first ResizeObserver delivery is long past: that delivery re-marks by itself (L-012).
const frames = (n) => new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
await test('ui-button: icon-start and icon-end follow the children in its row, the submit part aside, also when a style takes a label out of flow', async () => {
  const el = await mount('<div class="scope" id="w" style="font-size:14px"><style>#w.out #l { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) } #w.gone #l, #b[aria-busy="true"] > #l, #w.lone #m { display: none }</style>'
    + '<form><ui-button id="b" type="submit" style="width:12em"><ui-icon name="plus"></ui-icon><span id="l">Label</span></ui-button></form></div>');
  const b = el.querySelector('#b'), l = el.querySelector('#l'), w = el.querySelector('#w') ?? el;
  const states = () => [b.matches(':state(icon-start)'), b.matches(':state(icon-end)')];
  await settled();
  await frames(2);
  await pause(120);
  eq(states(), [true, false], 'an icon then a label, with the submit part last: the start holds an icon, the end does not');
  // L-093: the label is inline content now, not a grid column, so the two ends are read from boxes: the icon's cell and the end pseudo-element.
  const iconSide = b.querySelector('ui-icon').getBoundingClientRect().width, textSide = parseFloat(getComputedStyle(b, '::after').paddingInlineEnd);
  eq([iconSide, textSide, parseFloat(getComputedStyle(b).paddingLeft)], [28, 9, 0], 'at 14px the icon end is a square cell, H − 2B (28), the text end two margins less the border (9, D256); no padding');
  const loops = [], onError = (event) => { if (/ResizeObserver/.test(event.message)) loops.push(event.message); };
  window.addEventListener('error', onError);
  const width = b.getBoundingClientRect().width;
  w.classList.add('out'); // a rule outside the button takes the label out of flow: no change inside it, as a sidebar's rail does
  await frames(3);
  eq(states(), [true, true], 'the label placed out of flow by an ancestor\'s class: the icon is at both edges (marked a frame after the resize)');
  const icon = b.querySelector('ui-icon'), ib = icon.getBoundingClientRect(), bb = b.getBoundingClientRect();
  eq([Math.round(ib.width * 100) / 100, Math.round((ib.left + ib.width / 2 - bb.left - bb.width / 2) * 100) / 100, bb.width], [28, 0, width], 'the icon alone is a square across the three columns (H − 2B), centred, and the button kept its width');
  w.classList.remove('out');
  await frames(3);
  eq(states(), [true, false], 'back in flow: the end holds text again');
  await pause(120);
  w.classList.add('gone');
  await frames(3);
  eq(states(), [true, true], 'the label not displayed by an ancestor\'s class: the icon is at both edges');
  w.classList.remove('gone');
  await frames(3);
  eq(states(), [true, false], 'displayed again: the end holds text');
  await pause(120);
  b.setAttribute('aria-busy', 'true');
  await frames(3);
  eq(states(), [true, true], 'aria-busy hides the label by a rule on the button: the icon is at both edges');
  b.removeAttribute('aria-busy');
  await frames(3);
  eq(states(), [true, false], 'not busy: the end holds text');
  window.removeEventListener('error', onError);
  eq(loops, [], 'no ResizeObserver loop error: the mark is written a frame after the resize, not inside it');
  b.prepend('Before ');
  await settled();
  eq(states(), [false, false], 'text written before the icon: neither edge holds an icon');
  b.firstChild.data = '\u00a0';
  await settled();
  eq(states(), [false, false], 'a non-breaking space before the icon is content, not white space: the start holds text');
  b.firstChild.remove();
  l.hidden = true;
  await settled();
  eq(states(), [true, true], 'the label hidden: the icon is the only child in the row');
  b.append(Object.assign(document.createElement('span'), { id: 'm', textContent: 'More' }));
  await settled();
  eq(states(), [true, false], 'a label appended after mount: the end holds text');
  await pause(120);
  w.classList.add('lone');
  await frames(3);
  eq(states(), [true, true], 'the appended label not displayed by an ancestor\'s class: watched since it was added, the icon is at both edges');
});

// L-014: a button that hugs its content. An ancestor's class makes its label absolute at its own size: the label keeps its size, the button shrinks,
// so only the button's own resize tells the mark. The style change comes after the first ResizeObserver delivery is past.
await test('ui-button: a hug-width button whose label an ancestor\'s class places out of flow marks the icon at both edges, by its own resize', async () => {
  const el = await mount('<div class="scope" id="w" style="font-size:14px"><style>#w.abs #l { position: absolute }</style>'
    + '<ui-button id="b"><ui-icon name="plus"></ui-icon><span id="l">Label</span></ui-button></div>');
  const b = el.querySelector('#b'), l = el.querySelector('#l'), w = el.querySelector('#w') ?? el;
  const states = () => [b.matches(':state(icon-start)'), b.matches(':state(icon-end)')];
  await settled();
  await frames(2);
  await pause(120);
  eq(states(), [true, false], 'an icon then a label: the start holds an icon, the end does not');
  const [bw, lw] = [b.getBoundingClientRect().width, l.getBoundingClientRect().width];
  w.classList.add('abs');
  await frames(3);
  eq([b.getBoundingClientRect().width < bw, Math.abs(l.getBoundingClientRect().width - lw) < 0.02], [true, true], 'the button shrank and the label kept its width');
  eq(states(), [true, true], 'the label absolute by an ancestor\'s class: the icon is at both edges (marked a frame after the button\'s resize)');
});

// L-093: the label is inline content between the end cells. Text and inline elements share one line with the spaces between them, as the
// same markup in a plain span does; the first piece starts 2M in (D256; H − B after an icon) and the last ends 2M (H − B before an icon) from its
// edge, in ltr and rtl. White space beside an end, an icon's included, is not drawn. Red on L-087's grid: each inline element took a column
// of its own past the end cell, and the spaces beside it were dropped.
await test('ui-button: geometry at 10, 14 and 22px: a label that mixes text and inline elements is one line in flow, its spaces kept, between the end cells', async () => {
  const B = 1;
  const labels = [
    ['<b>Save</b> draft'], ['Agree to <em>all</em> terms'], ['Inbox <span class="badge">3</span>'], ['Save <kbd>S</kbd>'], ['\n  Save\n'],
    ['<ui-icon name="plus"></ui-icon>\n New <span class="badge">3</span>', 'icon-start'], ['Next <ui-icon name="plus"></ui-icon>\n', 'icon-end'],
    ['Agree to <em>all</em> terms', '', 'rtl'], ['<ui-icon name="plus"></ui-icon>New <b>file</b>', 'icon-start', 'rtl'],
  ];
  const r1 = (v) => Math.round(v * 10) / 10;
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26, E = 2 * (F - 9);
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start">${labels.map(([m, , dir = 'ltr'], i) => `<div dir="${dir}"><ui-button id="m${i}">${m}</ui-button></div><div dir="${dir}"><span id="r${i}" style="white-space:nowrap;font-weight:500">${m.replace(/<ui-icon[^>]*><\/ui-icon>/g, '')}</span></div>`).join('')}</div>`);
    await frames(2);
    const got = [], want = [];
    labels.forEach(([m, icon = '', dir = 'ltr'], i) => {
      const b = el.querySelector(`#m${i}`), ref = el.querySelector(`#r${i}`), bb = b.getBoundingClientRect();
      const pieces = [...b.childNodes].filter((n) => (n.nodeType === 3 ? /[^ \t\n\r\f]/.test(n.data) : n.localName !== 'ui-icon' && n.dataset.part !== 'submit'));
      const range = document.createRange(); range.setStartBefore(pieces[0]); range.setEndAfter(pieces.at(-1));
      const lr = range.getBoundingClientRect(), rr = ref.getBoundingClientRect();
      const [start, end] = dir === 'rtl' ? [bb.right - lr.right, lr.left - bb.left] : [lr.left - bb.left, bb.right - lr.right];
      const tops = pieces.map((n) => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); });
      got.push([m, dir, r1(bb.height), r1(lr.width - rr.width), r1(start), r1(end), tops.every((r) => r.top >= bb.top && r.bottom <= bb.bottom && Math.abs((r.top + r.bottom) / 2 - (lr.top + lr.bottom) / 2) < 1.5)]);
      want.push([m, dir, H, 0, icon === 'icon-start' ? H - B : E, icon === 'icon-end' ? H - B : E, true]);
    });
    eq(got, want, `${F}px: each label as wide as the same markup in a span, one line, H tall, starting 2M in (H − B after an icon) and ending 2M (H − B before one) from its edge`);
    // The line in the block axis, and a set width in the inline axis: a text label's line and a glyph centred on H / 2 (a line's content box
    // is the font's, so its centre reads up to half a pixel off); at 12em a text-only label centred, one icon in its cell at its edge and the
    // label beside it (H − B after a start icon, 2M in before an end icon), one icon alone centred.
    const set = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start">${['Save', '<ui-icon name="plus"></ui-icon>New', 'Next<ui-icon name="plus"></ui-icon>', '<ui-icon name="plus"></ui-icon>'].map((m, i) => { const name = i === 3 ? ' aria-label="Add"' : ''; return `<ui-button id="h${i}"${name}>${m}</ui-button><ui-button id="w${i}" style="width:12em"${name}>${m}</ui-button>`; }).join('')}</div>`);
    await frames(2);
    const axis = [], axisWant = [];
    for (const [i, kind] of [[0, 'text'], [1, 'start'], [2, 'end'], [3, 'alone']]) for (const w of ['h', 'w']) {
      const b = set.querySelector(`#${w}${i}`), bb = b.getBoundingClientRect(), text = [...b.childNodes].find((n) => n.nodeType === 3), svg = b.querySelector('ui-icon > svg');
      const tr = text && (() => { const r = document.createRange(); r.selectNodeContents(text); return r.getBoundingClientRect(); })();
      const row = [kind, w];
      const rowWant = [kind, w];
      if (tr) { row.push(Math.abs((tr.top + tr.bottom) / 2 - bb.top - H / 2) <= 0.5); rowWant.push(true); }
      if (svg) { const g = svg.getBoundingClientRect(); row.push(r1((g.top + g.bottom) / 2 - bb.top)); rowWant.push(H / 2); }
      if (w === 'w') {
        if (kind === 'text') { row.push(r1((tr.left - bb.left) - (bb.right - tr.right))); rowWant.push(0); }
        if (kind === 'start') { const g = svg.getBoundingClientRect(); row.push(r1(tr.left - bb.left), r1((g.left + g.right) / 2 - bb.left)); rowWant.push(H - B, H / 2); }
        if (kind === 'end') { row.push(r1(tr.left - bb.left)); rowWant.push(E); }
        if (kind === 'alone') { const ib = b.querySelector('ui-icon').getBoundingClientRect(); row.push(r1((ib.left + ib.right) / 2 - (bb.left + bb.right) / 2)); rowWant.push(0); }
      }
      axis.push(row); axisWant.push(rowWant);
    }
    const startIcon = set.querySelector('#h1 > ui-icon').getBoundingClientRect(), wideIcon = set.querySelector('#w1 > ui-icon').getBoundingClientRect();
    eq([r1(startIcon.width - startIcon.height), r1(wideIcon.width - wideIcon.height), r1(startIcon.width)], [0, 0, H - 2 * B], `${F}px: the start icon's box is square (width equals height), H − 2B`);
    eq(axis, axisWant, `${F}px: the label's line and each glyph centred on H / 2; at a set width a text label centred, one icon end at its edge with the label beside it, one icon alone centred`);
  }
});

// D256: a button's text starts where a field's does, 2M in, and a label of one letter still makes a box as wide as it is tall, the letter centred; a page's own width, the variant text and a tall button.
await test('ui-button: at 10, 14, 16 and 22px a text button beside an input starts its label where the input\'s text starts, and is never narrower than it is tall', async () => {
  for (const F of [10, 14, 16, 22]) {
    const H = 4 * F - 26, E = 2 * (F - 9);
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start"><ui-button id="w">Send invite</ui-button><ui-input id="f" value="Send"></ui-input><ui-button id="i">I</ui-button><ui-button id="t" variant="text">I</ui-button><ui-button id="h" style="--button-height:${2 * H}px">Send invite</ui-button></div>`);
    await frames(2);
    const at = (id) => { const b = el.querySelector(id), r = document.createRange(); r.selectNodeContents([...b.childNodes].find((n) => n.nodeType === 3)); const t = r.getBoundingClientRect(), bb = b.getBoundingClientRect(); return { l: t.left - bb.left, r: bb.right - t.right, w: bb.width, h: bb.height }; };
    const near = (a, b, what) => { if (Math.abs(a - b) > 0.05) throw new Error(`${F}px: ${what}: ${a}, expected ${b}`); };
    const w = at('#w'), i = at('#i'), h = at('#h'), part = el.querySelector('#f [data-part="text"]');
    near(w.l, E, 'the label starts 2M in'); near(w.r, E, 'and ends 2M in');
    near(part.getBoundingClientRect().left + parseFloat(getComputedStyle(part).paddingLeft) - el.querySelector('#f').getBoundingClientRect().left, E, 'the input\'s text starts there too');
    near(h.l, E, 'a button twice as tall keeps the end'); near(h.h, 2 * H, 'a button twice as tall');
    if (i.w < H - 0.05) throw new Error(`${F}px: a one-letter button is ${i.w}px wide and ${H}px tall`);
    near(i.l, i.r, 'one letter is centred');
    if (at('#t').w >= H) throw new Error(`${F}px: the variant text takes no least width`);
  }
});

// The review of D256: the least width must not reach one icon alone. In a join a child has no border on its joint side, so its box is H − B wide with the cell at its border.
await test('ui-button: an icon-only button in a join is its cell and the borders it has, the icon on whole pixels, at 10, 14 and 22px', async () => {
  if (![...document.styleSheets].some((x) => /join\.css/.test(x.href ?? ''))) throw new Error('join.css is not linked');
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26, one = '<ui-button aria-label="A"><ui-icon name="plus"></ui-icon></ui-button>';
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex"><ui-join>${one}${one}${one}</ui-join></div>`);
    await frames(2);
    const got = [...el.querySelectorAll('ui-button')].map((b) => { const r = b.getBoundingClientRect(), i = b.querySelector('ui-icon').getBoundingClientRect(), l = parseFloat(getComputedStyle(b).borderLeftWidth), e = parseFloat(getComputedStyle(b).borderRightWidth); return [Math.round((r.width - l - e) * 100) / 100, Math.round((i.left - r.left - l) * 100) / 100]; });
    eq(got, [[H - 2, 0], [H - 2, 0], [H - 2, 0]], `${F}px: each is its cell inside its borders, the cell at the border`);
  }
});

// Kim, 2026-12-29: "Never wider than normal". Under 14px text half a small button's height is more than two margins.
await test('ui-button: a small button\'s end is half its height and never wider than a normal button\'s, at 10, 12, 14, 16 and 22px', async () => {
  const SM = { 10: 2, 12: 6, 14: 10, 16: 12, 22: 18 };
  for (const F of [10, 12, 14, 16, 22]) {
    const el = await mount(`<div class="scope" style="font-size:${F}px"><ui-button id="m">Send invite</ui-button><ui-button id="s" size="sm">Send invite</ui-button></div>`);
    await frames(2);
    const [m, s] = ['#m', '#s'].map((id) => { const b = el.querySelector(id), r = document.createRange(); r.selectNodeContents([...b.childNodes].find((n) => n.nodeType === 3)); return Math.round((r.getBoundingClientRect().left - b.getBoundingClientRect().left) * 10) / 10; });
    eq([m, s, s <= m], [2 * (F - 9), SM[F], true], `${F}px: the normal and the small button's label, from the edge`);
  }
});

// L-114: size sm is the same layout at its own height, one slot S = 2F − 8: a cell S − 2B, an empty end S / 2 − B, or 2M − B when that is less (D256; label at S / 2, or S − B beside an icon),
// no padding. Red on the padded layout, where a text-only label started one margin (M) in and an icon end was a box with no cell.
await test('ui-button: geometry at 10, 14 and 22px: size sm lays out its ends as cells of one slot, in ltr and rtl', async () => {
  const B = 1, r1 = (v) => Math.round(v * 10) / 10;
  const cases = [['Go', 'ltr'], ['Go', 'rtl'], ['<ui-icon name="plus"></ui-icon>Go', 'ltr'], ['Go<ui-icon name="plus"></ui-icon>', 'ltr'], ['Go<ui-icon name="plus"></ui-icon>', 'rtl'], ['<ui-icon name="plus"></ui-icon>', 'ltr']];
  for (const F of [10, 14, 22]) {
    const S = 2 * F - 8;
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start">${cases.map(([m, dir], i) => `<div dir="${dir}"><ui-button size="sm" id="s${i}"${i === 5 ? ' aria-label="Add"' : ''}>${m}</ui-button></div>`).join('')}</div>`);
    await frames(2);
    const got = [], want = [];
    cases.forEach(([m, dir], i) => {
      const b = el.querySelector(`#s${i}`), bb = b.getBoundingClientRect(), icon = b.querySelector('ui-icon'), ib = icon?.getBoundingClientRect();
      const text = [...b.childNodes].find((n) => n.nodeType === 3 && /\S/.test(n.data)), range = text && document.createRange();
      if (range) range.selectNodeContents(text);
      const tr = range?.getBoundingClientRect();
      const row = [i, r1(bb.height)], rowWant = [i, S];
      if (tr) { const a = dir === 'rtl' ? bb.right - tr.right : tr.left - bb.left, z = dir === 'rtl' ? tr.left - bb.left : bb.right - tr.right;
        row.push(r1(a), r1(z), Math.abs((tr.top + tr.bottom) / 2 - bb.top - S / 2) <= 0.6);
        const afterIcon = b.matches(':state(icon-start)'), beforeIcon = b.matches(':state(icon-end)');
        rowWant.push(afterIcon ? S - B : Math.min(S / 2, 2 * (F - 9)), beforeIcon ? S - B : Math.min(S / 2, 2 * (F - 9)), true); }
      if (icon) { const g = icon.querySelector('svg').getBoundingClientRect();
        row.push(r1(ib.width), r1(ib.height), r1((g.top + g.bottom) / 2 - bb.top), r1((g.left + g.right) / 2 - bb.left));
        const alone = i === 5, left = (b.matches(':state(icon-start)') && dir === 'ltr') || (b.matches(':state(icon-end)') && dir === 'rtl'), center = alone ? bb.width / 2 : (left ? S / 2 : bb.width - S / 2);
        rowWant.push(S - 2 * B, S - 2 * B, S / 2, r1(center)); }
      if (i === 0 || i === 1) { row.push(r1(bb.width)); rowWant.push(r1(text ? tr.width + 2 * Math.min(S / 2, 2 * (F - 9)) : 0)); }
      got.push(row); want.push(rowWant);
    });
    eq(got, want, `${F}px: sm is one slot tall, its label S / 2 (2M when less) from an empty end and S − B from an end icon, its icon a cell S − 2B square with its glyph on S / 2, a text-only button the label and its two ends wide`);
  }
});

// L-094: an end icon stays in its cell on the label's line when the label is wider than a set width. Red on L-093's float: a float after
// the line's content had no room beside it and dropped below the line. The label overflows toward the end, under the icon's cell, and the
// icon keeps its state (the element still counts it in the row).
await test('ui-button: geometry at 10, 14 and 22px: an end icon stays in its cell on the line when the label is wider than a set width, in ltr and rtl', async () => {
  const r1 = (v) => Math.round(v * 10) / 10;
  const cases = [['Save every change now<ui-icon name="plus"></ui-icon>', 'ltr'], ['Save every change now<ui-icon name="plus"></ui-icon>', 'rtl'],
    ['<ui-icon name="plus"></ui-icon>Save every change now<ui-icon name="plus"></ui-icon>', 'ltr'], ['Next<ui-icon name="plus"></ui-icon>', 'ltr']];
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26, B = 1;
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start">${cases.map(([m, dir], i) => `<div dir="${dir}"><ui-button id="o${i}" style="width:${i === 3 ? '12em' : '4em'}">${m}</ui-button></div>`).join('')}</div>`);
    await frames(2);
    const got = [], want = [];
    cases.forEach(([m, dir], i) => {
      const b = el.querySelector(`#o${i}`), bb = b.getBoundingClientRect(), icons = b.querySelectorAll('ui-icon'), ib = icons[icons.length - 1].getBoundingClientRect();
      const g = icons[icons.length - 1].querySelector('svg').getBoundingClientRect();
      const edge = dir === 'rtl' ? ib.left - bb.left : bb.right - ib.right;
      got.push([i, dir, b.matches(':state(icon-end)'), r1(bb.height), r1(edge), r1(ib.right - ib.left), r1((g.top + g.bottom) / 2 - bb.top)]);
      want.push([i, dir, true, H, B, H - 2 * B, H / 2]);
    });
    eq(got, want, `${F}px: the end icon is marked, the button H tall, the icon's cell H − 2B wide, a square, at its end inside the border, its glyph on H / 2`);
  }
});

// L-095: a real kit badge, key or spinner in the label (the patterns' own stylesheets linked in the mounted markup, so the test sees what a page
// sees; the suite page links none, and a bare span.badge is plain text) keeps the text and each icon's glyph on H / 2. Red on L-094: each is a
// box taller than a line-height 1 line, so the line grew below the text and the text and a start icon rode high (3.5px at 14px, 7px at 22px).
// The pieces keep the spaces between them (as wide as the same markup in a span), and a plain text label sits where it did on L-094.
await test('ui-button: geometry at 10, 14 and 22px: a badge, a key or a spinner in the label keeps the text, each glyph and itself on H / 2', async () => {
  await import('../components/spinner/spinner.define.js');
  await import('../components/avatar/avatar.define.js');
  const sheets = ['badge', 'kbd'].map((p) => `<link rel="stylesheet" href="../patterns/${p}/${p}.css">`).join('');
  const I = '<ui-icon name="plus"></ui-icon>';
  const labels = ['Inbox <span class="badge">3</span>', 'Save <kbd class="kbd">S</kbd>', `${I}New <span class="badge" data-tone="accent">3</span>`,
    `Save <kbd class="kbd">S</kbd>${I}`, `${I}Save <kbd class="kbd">S</kbd>${I}`, '<ui-spinner></ui-spinner> Saving', '<span class="badge">3</span> left',
    '<ui-avatar size="sm"><span data-part="fallback">K</span></ui-avatar> Kim', `Kim <ui-avatar size="sm"><span data-part="fallback">K</span></ui-avatar>${I}`, 'Save'];
  const r1 = (v) => Math.round(v * 10) / 10, mid = (r) => (r.top + r.bottom) / 2;
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26;
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start">${sheets}${labels.map((m, i) => `<div><ui-button id="k${i}">${m}</ui-button></div><div><span id="s${i}" style="white-space:nowrap;font-weight:500">${m.replace(/<ui-icon[^>]*><\/ui-icon>/g, '')}</span></div>`).join('')}<div><ui-button id="old" style="line-height:1">Save</ui-button></div><div><ui-button id="hid">Inbox <span class="badge" hidden>3</span><kbd class="kbd" hidden>S</kbd></ui-button></div></div>`);
    await Promise.all([...el.querySelectorAll('link')].map((l) => (l.sheet ? null : new Promise((r) => { l.onload = r; l.onerror = r; }))));
    await frames(2);
    const badge = el.querySelector('#k0 > .badge'), kbd = el.querySelector('#k1 > .kbd');
    eq([getComputedStyle(badge).display, getComputedStyle(kbd).display], ['inline-flex', 'inline-flex'], `${F}px: the badge and kbd patterns' stylesheets apply`);
    eq([...el.querySelectorAll('#hid > [hidden]')].map((n) => getComputedStyle(n).display), ['none', 'none'], `${F}px: a hidden badge or key in the label is not displayed`);
    const got = [], want = [];
    labels.forEach((m, i) => {
      const b = el.querySelector(`#k${i}`), bb = b.getBoundingClientRect(), ref = el.querySelector(`#s${i}`).getBoundingClientRect();
      const nodes = [...b.childNodes].filter((n) => (n.nodeType === 3 ? /[^ \t\n\r\f]/.test(n.data) : n.dataset.part !== 'submit'));
      const pieces = nodes.filter((n) => n.localName !== 'ui-icon');
      const range = document.createRange(); range.setStartBefore(pieces[0]); range.setEndAfter(pieces.at(-1));
      // Each text run's line, each glyph and each badge, key or spinner box, from the button's centre: none more than half a pixel off.
      const off = nodes.map((n) => { let q; if (n.nodeType === 3) { const r = document.createRange(); r.selectNodeContents(n); q = r.getBoundingClientRect(); } else q = (n.querySelector('svg') ?? n).getBoundingClientRect(); return Math.abs(mid(q) - bb.top - H / 2) <= 0.5; });
      got.push([m, r1(bb.height), r1(range.getBoundingClientRect().width - ref.width), off]);
      want.push([m, H, 0, off.map(() => true)]);
    });
    eq(got, want, `${F}px: H tall, the pieces as wide as in a span (their spaces kept), each text run, glyph and box centred on H / 2 within half a pixel`);
    const text = (b) => { const r = document.createRange(); r.selectNodeContents(b.firstChild); const q = r.getBoundingClientRect(), bb = b.getBoundingClientRect(); return [q.left - bb.left, q.top - bb.top, q.width, q.height, bb.width, bb.height]; };
    eq(text(el.querySelector(`#k${labels.length - 1}`)).map(r1), text(el.querySelector('#old')).map(r1), `${F}px: a plain text label sits exactly where it did in L-094's line-height 1 line`);
  }
});

// L-095: a focused button's ring is drawn over a neighbour that holds an end icon. Red on L-094: such a button is position: relative while it
// holds the icon, so it painted over the ring of a focused, unpositioned neighbour. The paint is read by the engine's own hit test, since the
// harness has no pixel read: a probe over the ring's band is a child of the focused button, fixed at z-index -1, so it paints above a neighbour
// only when the focused button is a stacking context raised over its neighbours, and under any neighbour otherwise (an unpositioned float
// would model the ring's own layer better, but Chromium and Firefox do not hit-test a float outside its block). Only a positioned neighbour is
// read: an unpositioned one does not cover the ring, which is drawn after it. Raised only beside a button with an end icon, so that a sticky
// bar is not painted over.
await test('ui-button: a focused button\'s ring is drawn over a neighbour with an end icon, in a join and a flex row, in ltr and rtl', async () => {
  const I = '<ui-icon name="plus"></ui-icon>';
  const both = `<ui-button>Next${I}</ui-button><ui-button id="f">Save</ui-button><ui-button>Next${I}</ui-button>`;
  const rows = [['join', 'ltr', both], ['join', 'rtl', both], ['div style="display:flex"', 'ltr', both],
    ['join', 'ltr', `<ui-button>Next${I}</ui-button><ui-button id="f">Save</ui-button><ui-button>Save</ui-button>`],
    ['join', 'ltr', `<ui-button>Save</ui-button><ui-button id="f">Save</ui-button><ui-button>Next${I}</ui-button>`],
    ['join', 'rtl', `<ui-button>Next${I}</ui-button><ui-button id="f">Save</ui-button><ui-button>Save</ui-button>`],
    ['join', 'ltr', `<ui-button>${I}Prev</ui-button><ui-button id="f">Save</ui-button><ui-button>${I}Prev</ui-button>`],
    ['join', 'ltr', `<ui-button>Save</ui-button><ui-button id="f">Next${I}</ui-button><ui-button>Save</ui-button>`]];
  await import('../components/join/join.define.js');
  for (const F of [14, 22]) for (const [tag, dir, inner] of rows) {
    const outer = tag === 'join' ? 'ui-join' : tag;
    const el = await mount(`<div class="scope" style="font-size:${F}px;padding:8px" dir="${dir}"><${outer}>${inner}</${outer.split(' ')[0]}></div>`);
    await frames(2);
    const f = el.querySelector('#f'), before = f.getBoundingClientRect();
    f.previousElementSibling.focus();
    await drive([{ press: 'Tab' }]);
    const box = f.getBoundingClientRect(), ring = ringOf(f);
    const what = `${F}px, ${outer} ${dir}, ${inner.replace(/<ui-icon[^>]*><\/ui-icon>/g, '+')}`;
    eq([document.activeElement === f, f.matches(':focus-visible'), ring !== null, [box.left, box.top, box.width, box.height].map((v, i) => Math.abs(v - [before.left, before.top, before.width, before.height][i]) < 0.01)],
      [true, true, true, [true, true, true, true]], `${what}: focused by Tab, the ring drawn, the box where it was`);
    const hits = [];
    for (const nb of [f.previousElementSibling, f.nextElementSibling]) {
      const nr = nb.getBoundingClientRect();
      if (!ringOverlaps(ring, nr)) { hits.push('apart'); continue; }
      if (getComputedStyle(nb).position === 'static') { hits.push('unpositioned'); continue; }
      const side = nr.left < box.left ? 'left' : 'right';
      const x = side === 'left' ? (ring.left + box.left) / 2 : (ring.right + box.right) / 2, y = (box.top + box.bottom) / 2;
      const probe = f.appendChild(document.createElement('i'));
      probe.style.cssText = `position:fixed;z-index:-1;display:block;left:${side === 'left' ? ring.left : box.right}px;top:${ring.top}px;width:${side === 'left' ? box.left - ring.left : ring.right - box.right}px;height:${ring.bottom - ring.top}px`;
      const hit = document.elementFromPoint(x, y);
      probe.remove();
      hits.push(hit === probe ? `${side}: the ring` : `${side}: ${hit?.closest('ui-button') === nb ? 'the neighbour' : hit?.localName}`);
    }
    const read = hits.filter((h) => h !== 'apart' && h !== 'unpositioned');
    eq([read.length > 0 === /Next\+.*id="f">Save|id="f">Save.*Next\+/.test(what.replace(/<ui-icon[^>]*><\/ui-icon>/g, '+')), read.every((h) => / the ring$/.test(h))], [true, true], `${what}: the ring's band over each positioned neighbour paints above it (${hits.join(', ')})`);
    f.blur();
    await settled();
  }
});

// L-025: a submit button outside its form, joined to it by the form attribute.
await test('ui-button: type="submit" with a form attribute, outside that form, submits it with its part as the submitter and its name and value in the data', async () => {
  const el = await mount('<div><form id="l025-far"><ui-input name="q" value="x"></ui-input></form><form id="l025-other"></form><ui-button type="submit" form="l025-far" name="act" value="save" id="go">Save</ui-button></div>');
  const [far, other] = el.querySelectorAll('form'), go = el.querySelector('#go'), part = go.querySelector(':scope > [data-part="submit"]');
  const log = [];
  for (const f of [far, other]) f.addEventListener('submit', (e) => { e.preventDefault(); log.push([f.id, e.submitter === part, Object.fromEntries(new FormData(f, e.submitter))]); });
  const errors = [];
  const caught = (e) => { errors.push(e.message); e.preventDefault(); };
  window.addEventListener('error', caught);
  try {
    go.click(); key(go, 'Enter');
    eq([errors, log], [[], [['l025-far', true, { q: 'x', act: 'save' }], ['l025-far', true, { q: 'x', act: 'save' }]]], 'a click and Enter submit it, the part the submitter, its name and value in the data');
    eq([go.form === far, part.form === far], [true, true], 'the element and its part are owned by the form the attribute names');
    go.setAttribute('form', 'l025-other');
    await settled();
    go.click();
    eq([errors, part.form === other, log.at(-1)], [[], true, ['l025-other', true, { act: 'save' }]], 'the attribute changed: the part follows it');
    go.removeAttribute('form');
    await settled();
    go.click();
    eq([errors, go.form, part.form, part.hasAttribute('form'), log.length], [[], null, null, false, 3], 'the attribute removed: no form, nothing submitted');
  } finally { window.removeEventListener('error', caught); }
});

// L-027: Enter in a field of the far form makes the outside button its default button, as a native <button form> is: the part must be
// owned from the start (the type effect's sync), since no click on the element comes first to sync it.
await test('ui-button: Enter in a field of the far form submits it with the outside ui-button type="submit" form="x" as the submitter, as a native button form="x" does', async () => {
  const el = await mount('<div><form id="l027-kit"><input name="q" value="x" id="kq"><input name="r" value="y"></form><ui-button type="submit" form="l027-kit" name="act" value="save" id="go">Save</ui-button>'
    + '<form id="l027-nat"><input name="q" value="x" id="nq"><input name="r" value="y"></form><button type="submit" form="l027-nat" name="act" value="save" id="nb">Save</button>'
    + '<form id="l027-ui"><ui-input name="q" value="x" id="uq" aria-label="q"></ui-input><ui-input name="r" value="y" aria-label="r"></ui-input></form><ui-button type="submit" form="l027-ui" name="act" value="save" id="go2">Save</ui-button></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  const part = (b) => b.querySelector(':scope > [data-part="submit"]');
  const log = {};
  for (const f of el.querySelectorAll('form')) f.addEventListener('submit', (e) => {
    e.preventDefault();
    const outside = { 'l027-nat': $('nb'), 'l027-kit': part($('go')), 'l027-ui': part($('go2')) }[f.id];
    const who = e.submitter === null ? null : e.submitter === outside ? 'outside' : 'another';
    log[f.id] = [who, Object.fromEntries(new FormData(f, e.submitter))];
  });
  for (const id of ['nq', 'kq', 'uq']) { ($(id).querySelector(':scope > [data-part="text"]') ?? $(id)).focus(); await drive([{ press: 'Enter' }]); await settled(); }
  const want = ['outside', { q: 'x', r: 'y', act: 'save' }];
  eq(log['l027-nat'], want, 'native: the outside button is the default button, the submitter, its name and value in the data');
  eq([log['l027-kit'], log['l027-ui']], [want, want], 'kit: the outside ui-button\'s part is the submitter, by Enter in a native field and in a ui-input, as the native one');
});

await test('ui-button: a filled button has no visible border under Flat and with no material: the edge takes the ground, at rest, under the pointer, held, pressed and disabled, and when a page sets the ground (L-119)', async () => {
  for (const region of ['', ' data-material="flat"']) {
    await mount(`<div${region} style="display:flex;gap:10px"><ui-button id="p" variant="primary">Go</ui-button><ui-button id="s" variant="primary" size="sm">Go</ui-button><ui-button id="x" variant="primary" disabled>Go</ui-button><ui-button id="own" variant="primary" style="--button-primary-bg: rgb(1, 2, 3); --button-primary-hover-bg: rgb(4, 5, 6); --button-primary-press-bg: rgb(7, 8, 9)">Go</ui-button>`
      + '<ui-button id="t" aria-pressed="true">Go</ui-button><ui-button id="pt" variant="primary" aria-pressed="true">Go</ui-button><ui-button id="q" variant="quiet" aria-pressed="true">Go</ui-button><ui-button id="d">Go</ui-button></div>');
    const $ = (id) => stage.querySelector(`#${id}`), look = (id) => { const st = getComputedStyle($(id)); return [st.backgroundColor, st.borderTopColor, st.borderRightColor, st.borderBottomColor, st.borderLeftColor, st.borderTopWidth]; };
    const same = (id, what) => { const [ground, ...edge] = look(id); eq(edge, [ground, ground, ground, ground, '1px'], `${region || 'no material'}: ${what}: the edge is the ground, one border wide`); };
    for (const id of ['p', 's', 'x', 'own', 't', 'pt']) same(id, `#${id}`);
    eq(look('own')[0], 'rgb(1, 2, 3)', 'a page\'s ground is the edge\'s too');
    eq([look('q')[1], look('d')[1]], [color('var(--color-ink)'), color('var(--color-edge)')], 'a quiet toggle that is on keeps its ink edge and a default button its own: neither is filled');
    for (const [id, hover, press] of [['p', color('var(--color-accent-hover)'), color('var(--color-accent-hover)')], ['own', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)']]) {
      const b = $(id).getBoundingClientRect(), c = [b.left + b.width / 2, b.top + b.height / 2];
      await window.drive([{ move: c }]);
      eq([$(id).matches(':hover'), look(id)[0]], [true, hover], `#${id} under the pointer`); same(id, `#${id} under the pointer`);
      await window.drive([{ down: c }]);
      eq([$(id).matches(':active'), look(id)[0]], [true, press], `#${id} held`); same(id, `#${id} held`);
      await window.drive([{ up: c }, { move: [0, 0] }]);
    }
  }
});

await test('ui-button: a pressed primary button is ink on the tint, as a pressed default one, at both sizes and in both schemes, its icon with it, and takes the colour a page sets', async () => {
  for (const scheme of ['light', 'dark']) {
    await mount(`<div class="scope" style="color-scheme:${scheme};color:var(--color-ink)"><ui-button id="d" aria-pressed="true">Go</ui-button><ui-button id="p" variant="primary" aria-pressed="true"><ui-icon name="star"></ui-icon>Go</ui-button><ui-button id="s" variant="primary" size="sm" aria-pressed="true">Go</ui-button>`
      + '<ui-button id="own" variant="primary" aria-pressed="true" style="--button-primary-pressed-fg: rgb(1, 2, 3)">Go</ui-button><ui-button id="off" variant="primary" aria-pressed="false">Go</ui-button></div>');
    const st = (q) => { const c = getComputedStyle(stage.querySelector(q)); return [c.color, c.backgroundColor]; };
    const ink = getComputedStyle(stage.querySelector('.scope')).color, [, tint] = st('#d');
    eq([st('#d'), st('#p'), st('#s')], [[ink, tint], [ink, tint], [ink, tint]], `${scheme}: ink on the tint`);
    eq([st('#p ui-icon')[0], st('#own')[0], st('#off')[0] !== ink], [ink, 'rgb(1, 2, 3)', true], `${scheme}: the icon, the colour a page sets, and one that is off keeps its own`);
  }
});

// L-213: :state(icon-only) is the class's own reading of its row (no selector sees a hidden icon, as button.js does). A second icon a page hides by any rule is out of the row,
// so the one drawn icon is a square, centred, whichever of the two is hidden and however it is hidden, when the page loads and after a live change.
const VH = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
const HIDERS = {
  'the hidden attribute': { hide: (i) => i.setAttribute('hidden', ''), show: (i) => i.removeAttribute('hidden') },
  'a style display: none': { hide: (i) => { i.style.display = 'none'; }, show: (i) => { i.style.display = ''; } },
  'a class': { hide: (i) => i.classList.add('gone'), show: (i) => i.classList.remove('gone') },
  'an ancestor rule on aria-pressed': { hide: (i, b) => b.setAttribute('aria-pressed', i.classList.contains('on') ? 'false' : 'true'), show: (i, b) => b.removeAttribute('aria-pressed') },
  'position: absolute, visually hidden': { hide: (i) => { i.style.cssText = VH; }, show: (i) => { i.style.cssText = ''; } },
  'position: fixed': { hide: (i) => { i.style.position = 'fixed'; }, show: (i) => { i.style.position = ''; } },
};
await test('ui-button: a button whose row holds one drawn icon is icon-only, a square and centred, however a second icon is hidden, in either order, at load and after a live change, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const rows = [];
    let html = `<style>.gone{display:none} ui-button[aria-pressed="false"] > .on, ui-button[aria-pressed="true"] > .off { display: none }</style><ui-button id="ref" aria-label="ref"><ui-icon name="star"></ui-icon></ui-button>`;
    for (const [name] of Object.entries(HIDERS)) for (const order of ['second', 'first']) {
      const id = `c${rows.length}`; rows.push({ id, name, order });
      html += `<ui-button id="${id}" aria-label="x"><ui-icon class="on" name="microphone"></ui-icon><ui-icon class="off" name="microphone-slash"></ui-icon></ui-button>`;
    }
    let w = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start">${html}</div>`);
    await settled(); await frames(3); await pause(120);
    const ref = w.querySelector('#ref').getBoundingClientRect();
    const read = (r) => { const b = w.querySelector('#' + r.id), bb = b.getBoundingClientRect(), icons = [...b.querySelectorAll('ui-icon')]; return { b, bb, icons }; };
    const hidden = (r) => { const { icons, b } = read(r); const target = icons[r.order === 'second' ? 1 : 0]; return [target, b]; };
    const square = (r, what) => {
      const { b, bb } = read(r), cs = getComputedStyle(b);
      const shown = [...b.querySelectorAll('ui-icon')].filter((i) => { const s = getComputedStyle(i); return s.display !== 'none' && s.position !== 'absolute' && s.position !== 'fixed'; });
      eq([b.matches(':state(icon-only)'), shown.length], [true, 1], `${F}: ${r.name}, the ${r.order} icon hidden, ${what}: the row is one icon`);
      near(bb.width, ref.width, `${F}: ${r.name}, ${r.order}, ${what}: as wide as a button with one icon`);
      near(bb.height, ref.height, `${F}: ${r.name}, ${r.order}, ${what}: as tall`);
      const ib = shown[0].getBoundingClientRect();
      near(ib.left + ib.width / 2, bb.left + bb.width / 2, `${F}: ${r.name}, ${r.order}, ${what}: the icon is centred`);
      eq(cs.paddingRight, '0px', `${F}: ${r.name}, ${r.order}, ${what}: no end padding`);
    };
    const wide = (r, what) => {
      const { b, bb } = read(r);
      eq([b.matches(':state(icon-only)'), bb.width > bb.height + 1], [false, true], `${F}: ${r.name}, ${r.order}, ${what}: two drawn icons are wider than tall and not icon-only`);
    };
    for (const r of rows) wide(r, 'both drawn');
    for (const r of rows) { const [i, b] = hidden(r); HIDERS[r.name].hide(i, b); }
    await frames(3); await pause(120);
    for (const r of rows) square(r, 'hidden live');
    for (const r of rows) { const [i, b] = hidden(r); HIDERS[r.name].show(i, b); }
    await frames(3); await pause(120);
    for (const r of rows) wide(r, 'shown again');
    for (const r of rows) { const [i, b] = hidden(r); HIDERS[r.name].hide(i, b); }
    await frames(3); await pause(120);
    for (const r of rows) square(r, 'hidden again');
    // At load: a fresh mount whose second icon is hidden from the first paint.
    const atLoad = (r) => {
      const second = r.order === 'second', own = { 'the hidden attribute': ' hidden', 'a style display: none': ' style="display:none"', 'a class': ' class="gone"', 'position: absolute, visually hidden': ` style="${VH}"`, 'position: fixed': ' style="position:fixed"' }[r.name] ?? '';
      const pressed = r.name === 'an ancestor rule on aria-pressed' ? ` aria-pressed="${second ? 'true' : 'false'}"` : '';
      const icon = (k) => `<ui-icon class="${k ? 'off' : 'on'}${own.includes('class="gone"') && k === (second ? 1 : 0) ? ' gone' : ''}" name="${k ? 'microphone-slash' : 'microphone'}"${k === (second ? 1 : 0) ? own.replace(' class="gone"', '') : ''}></ui-icon>`;
      return `<ui-button id="${r.id}" aria-label="x"${pressed}>${icon(0)}${icon(1)}</ui-button>`;
    };
    w = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start"><style>.gone{display:none} ui-button[aria-pressed="false"] > .on, ui-button[aria-pressed="true"] > .off { display: none }</style><ui-button id="ref" aria-label="ref"><ui-icon name="star"></ui-icon></ui-button>${rows.map(atLoad).join('')}</div>`);
    await settled(); await frames(3); await pause(120);
    for (const r of rows) square(r, 'hidden at load');
    w.remove();
  }
});

await test('ui-button: a label, a key or a badge in the row keeps the button\'s shape: not icon-only, wider than tall, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const A = '<ui-icon name="star"></ui-icon>', B = '<ui-icon name="caret-down" size="sm"></ui-icon>', G = '<ui-icon name="plus" hidden></ui-icon>';
    const shapes = { 'a label between two drawn icons': `${A}Label${B}`, 'a label with one drawn icon and one hidden': `${A}Label${G}`, 'a hidden icon, a label and a drawn icon': `${G}Label${B}`, 'an icon and a label': `${A}Label`, 'an icon and a key': `${A}<kbd class="kbd">K</kbd>`, 'an icon and a badge': `${A}<span class="badge">3</span>`, 'text only': 'Label' };
    const w = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-wrap:wrap;gap:4px;align-items:flex-start">${Object.values(shapes).map((h) => `<ui-button aria-label="x">${h}</ui-button>`).join('')}</div>`);
    await settled(); await frames(3); await pause(120);
    [...w.querySelectorAll('ui-button')].forEach((b, k) => {
      const bb = b.getBoundingClientRect();
      eq([b.matches(':state(icon-only)'), bb.width > bb.height + 1], [false, true], `${F}: ${Object.keys(shapes)[k]} is not icon-only and is wider than tall (${bb.width} x ${bb.height})`);
    });
    w.remove();
  }
});

// L-215: the pinned end icon is judged in the layout's own coordinates and not while the button has no box (the review of L-213).
const CARET = '<ui-icon name="caret-down" size="sm"></ui-icon>';
const stateOf = (b) => `${+b.matches(':state(icon-start)')}${+b.matches(':state(icon-end)')}${+b.matches(':state(icon-only)')}`;
await test('ui-button: a label with an end icon keeps its end icon and its width under an ancestor\'s scale and zoom, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const base = await mount(`<div class="scope" style="font-size:${F}px"><ui-button id="t">Label${CARET}</ui-button></div>`);
    await frames(6);
    const plain = base.querySelector('#t').offsetWidth;
    eq(stateOf(base.querySelector('#t')), '010', `${F}: plain`);
    for (const [name, css] of [['scale .8', 'transform:scale(.8);transform-origin:0 0'], ['scale 1.25', 'transform:scale(1.25);transform-origin:0 0'], ['zoom 1.5', 'zoom:1.5'], ['zoom .75', 'zoom:.75'], ['rotate', 'transform:rotate(90deg);transform-origin:100px 100px']]) {
      const w = await mount(`<div class="scope" style="font-size:${F}px;${css}"><ui-button id="t">Label${CARET}</ui-button></div>`);
      const b = w.querySelector('#t');
      await frames(6);
      // A zoom changes the lengths a page measures in (its own rounding of the text), so the width is held only where the layout's pixels are the plain ones.
      const same = () => name.startsWith('zoom') || b.offsetWidth === plain;
      const icon = b.querySelector('ui-icon');
      eq([stateOf(b), same(), icon.offsetLeft + icon.offsetWidth <= b.clientWidth + 1], ['010', true, true], `${F}: ${name}: the end icon stays pinned and inside the button, the width the plain one (${b.offsetWidth} against ${plain})`);
      b.append(' '); await frames(6);
      eq([stateOf(b), same()], ['010', true], `${F}: ${name}: and after another mark`);
    }
  }
});

await test('ui-button: a button shown later (a hidden parent, a closed dialog) or entering with a scale animation keeps its end icon and width, at 14 and 22px', async () => {
  for (const F of [14, 22]) {
    const plain = (await mount(`<div class="scope" style="font-size:${F}px"><ui-button id="t">Label${CARET}</ui-button></div>`)).querySelector('#t');
    await frames(6);
    const width = plain.offsetWidth;
    const w = await mount(`<div class="scope" style="font-size:${F}px"><div id="p" hidden><ui-button id="t">Label${CARET}</ui-button></div><dialog id="d"><ui-button id="u">Label${CARET}</ui-button></dialog></div>`);
    await frames(6);
    const t = w.querySelector('#t'), u = w.querySelector('#u');
    w.querySelector('#p').hidden = false; w.querySelector('#d').showModal();
    for (const k of [1, 2, 3, 20]) { await frames(k === 20 ? 20 : 1); eq([stateOf(t), t.offsetWidth, stateOf(u), u.offsetWidth], ['010', width, '010', width], `${F}: shown later, frame ${k}`); }
    w.querySelector('#d').close();
    // A container entering with a scale animation: the button's box is scaled while the states are read.
    const a = await mount(`<div class="scope" style="font-size:${F}px"><style>@keyframes enter { from { transform: scale(.5) } to { transform: scale(1) } }</style><div id="p" style="animation:enter 400ms linear both;transform-origin:0 0"><ui-button id="t">Label${CARET}</ui-button></div></div>`);
    const e = a.querySelector('#t');
    for (let k = 0; k < 40; k++) { await frames(1); if (stateOf(e) !== '010' || e.offsetWidth !== width) throw new Error(`${F}: entering with a scale: ${stateOf(e)} ${e.offsetWidth} against ${width} at frame ${k}`); }
  }
});

await test('ui-button: an end icon pinned at another height, off the button or one pixel wide, or inset from the end, is not the pinned cell (the pin is read from the used insets and the width), at 14px', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${['a', 'b', 'c', 'd'].map((id) => `<ui-button id="${id}">Label${CARET}</ui-button>`).join('')}</div>`);
  await frames(6);
  for (const id of ['a', 'b', 'c', 'd']) eq(stateOf(w.querySelector(`#${id}`)), '010', `${id}: pinned`);
  // The page's own absolute box, once the end cell holds the stylesheet's: the same position, another box.
  const set = { a: 'position:absolute;height:3px;inset-block-start:0', b: 'position:absolute;inset-inline:auto;inset-inline-start:300px', c: 'position:absolute;width:1px;overflow:hidden', d: 'position:absolute;inset-inline-end:3px' };
  for (const id of ['a', 'b', 'c', 'd']) w.querySelector(`#${id} ui-icon`).setAttribute('style', set[id]);
  await frames(8);
  for (const id of ['a', 'b', 'c', 'd']) eq(stateOf(w.querySelector(`#${id}`)), '000', `${id}: not counted in the row`);
});

await test('ui-button: size sm: an icon alone is a square cell and an icon beside a label is a cell at its end, as md (the sm rules by state, not by element order)', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px"><ui-button size="sm" id="a"><ui-icon name="plus"></ui-icon><ui-icon name="x" hidden></ui-icon></ui-button><ui-button size="sm" id="b"><ui-icon name="x" hidden></ui-icon><ui-icon name="plus"></ui-icon></ui-button><ui-button size="sm" id="c"><ui-icon name="plus"></ui-icon></ui-button><ui-button size="sm" id="d">Label${CARET}</ui-button></div>`);
  await frames(6);
  const H = (el) => el.getBoundingClientRect();
  for (const id of ['a', 'b', 'c']) {
    const b = w.querySelector(`#${id}`);
    eq([stateOf(b), Math.abs(H(b).width - H(b).height) < 0.02], ['111', true], `${id}: sm icon alone is a square`);
    const i = [...b.children].find((c) => !c.hidden).getBoundingClientRect();
    eq(Math.abs((i.left + i.right) / 2 - (H(b).left + H(b).right) / 2) < 0.02, true, `${id}: its icon is centred`);
  }
  const d = w.querySelector('#d'), di = d.querySelector('ui-icon').getBoundingClientRect();
  eq([stateOf(d), di.right <= H(d).right + 0.02, H(d).width > H(d).height], ['010', true, true], 'd: sm label and end icon');
});

// The review of L-229 to L-257 (L-260): the sm pin rule is held by its own state. A set-width button with a label and an end icon keeps the icon in its cell at the end edge,
// pinned (position: absolute) as md's is, at 10, 14 and 22px, ltr and rtl; without :state(pinned) in the sm rule the icon floats in the line and the position is static.
for (const size of ['sm', 'md']) await test(`ui-button: ${size}: a label and an end icon in a set width pin the icon at the end edge, in ltr and rtl, at 10, 14 and 22px`, async () => {
  for (const F of [10, 14, 22]) for (const dir of ['ltr', 'rtl']) {
    const w = await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px"><ui-button size="${size}" style="width:${F * 12}px">Label<ui-icon name="caret-down" size="sm"></ui-icon></ui-button></div>`);
    await frames(3);
    const b = w.querySelector('ui-button'), i = b.querySelector('ui-icon'), br = b.getBoundingClientRect(), ir = i.getBoundingClientRect();
    eq([b.matches(':state(icon-end)'), b.matches(':state(pinned)'), getComputedStyle(i).position], [true, true, 'absolute'], `${size} ${F}px ${dir}: the end icon is pinned`);
    const edge = dir === 'ltr' ? br.right - ir.right : ir.left - br.left;
    eq(Math.abs(edge - 1) < 0.5 && ir.width > ir.height * 0.5, true, `${size} ${F}px ${dir}: the icon's cell is at the end edge, a border in (${edge})`);
    w.remove();
  }
});

// L-216: the pinned end icon is told by its used insets and width, so a zoom's rounding of the box moves nothing (WebKit's offset* under zoom are off by 2).
const SWEEP = { 'label + caret': `Label${CARET}`, 'icon + label + caret': `<ui-icon name="star"></ui-icon>Label${CARET}` };
for (const where of ['ancestor', 'root']) for (const zoom of [0.5, 0.75, 0.8, 1.5]) {
  await test(`ui-button: an end icon stays pinned (icon-end kept, the width steady) from 10 to 24px, sm and md, under zoom ${zoom} on ${where === 'root' ? 'the root' : 'an ancestor'}, and after a mutation, frame by frame`, async () => {
    const root = document.documentElement, saved = root.style.zoom;
    try {
      root.style.zoom = where === 'root' ? String(zoom) : saved;
      // Every size and text size on one page, so the frames each of them needs are watched once, not once a case.
      const cases = ['sm', 'md'].flatMap((size) => [10, 11, 12, 14, 18, 22, 24].map((F) => ({ size, F, label: `${size} ${F}px` })));
      const w = await mount(`<div>${cases.map(({ size, F }) => `<div class="scope" style="font-size:${F}px;${where === 'ancestor' ? `zoom:${zoom}` : ''}">${Object.values(SWEEP).map((h) => `<ui-button size="${size}">${h}</ui-button>`).join('')}</div>`).join('')}</div>`);
      await frames(3);
      for (const [i, c] of cases.entries()) { c.bs = [...w.children[i].querySelectorAll('ui-button')]; c.seen = c.bs.map(() => new Set()); }
      for (const { bs, label } of cases) eq(bs.map((b) => stateOf(b)[1]), ['1', '1'], `${label}: icon-end kept`);
      // A mutation, then frames: the state and width must not flip between two values.
      for (const { bs } of cases) { bs[0].append(' '); bs[1].classList.add('x'); }
      for (let k = 0; k < 6; k++) { await frames(1); for (const { bs, seen } of cases) bs.forEach((b, i) => seen[i].add(`${stateOf(b)}/${Math.round(b.getBoundingClientRect().width * 100)}`)); }
      for (const { seen, label } of cases) eq(seen.map((x) => x.size), [1, 1], `${label}: after a mutation the state and width do not flip (${seen.map((x) => [...x]).join(' | ')})`);
      w.remove();
    } finally { root.style.zoom = saved; }
  });
}

// L-223 (fit, D129): the marks are decided by core/fit.js and `settled` covers its frame. The ancestor's class takes the label out of the row with no change to the tree
// and no change to the button's own size (its width is set), so only the label's own resize tells; one frame later the mark is not yet written, but `settled` waits for it.
await test('ui-button: after an ancestor\'s class hides the label, two frames and then `await settled` read icon-only (the frame is held)', async () => {
  for (const F of [14, 22]) {
    const el = await mount(`<div class="scope" id="w" style="font-size:${F}px"><style>#w.gone #l { display: none }</style><ui-button id="b" aria-label="x" style="width:12em"><ui-icon name="plus"></ui-icon><span id="l">Label</span></ui-button></div>`);
    const b = el.querySelector('#b');
    await settled(); await frames(2); await pause(120);
    eq(stateOf(b), '100', `${F}: an icon then a label`);
    el.classList.add('gone');
    await frames(2);
    await b.settled;
    eq(stateOf(b), '111', `${F}: the label hidden by the class: icon-only after settled`);
    el.classList.remove('gone');
    await frames(2);
    await b.settled;
    eq(stateOf(b), '100', `${F}: shown again`);
  }
});

// The review of L-216: the pin was told by comparing the icon's width with the end padding that :state(icon-end) itself sets, so where a page changes either (a transition,
// its own padding or icon width, an input's rule on a small button) the state flipped on every frame. The row is now read with the pin off, so no length the state sets is read.
// Each case is held to a twin of the same markup that is never touched, frame by frame after a mutation: no flip, and the twin's width, not only a steady one.
const GA = '<ui-icon name="star"></ui-icon>', GB = '<ui-icon name="caret-down" size="sm"></ui-icon>';
const FLIPS = {
  'a transition on everything': ['ui-button { transition: all .2s }', `<ui-button>Label${GB}</ui-button>`, '010'],
  'a transition on the padding': ['ui-button { transition: padding .2s }', `<ui-button>Label${GB}</ui-button>`, '010'],
  'a page padding': ['ui-button { padding-inline: 12px }', `<ui-button>Label${GB}</ui-button>`, '010'],
  'a page icon width': ['ui-button > ui-icon { width: 20px }', `<ui-button>Label${GB}</ui-button>`, '010'],
  'a small icon, label, icon in an input': ['', `<ui-input aria-label="x"><span data-part="text"></span><ui-button size="sm">${GA}Go${GB}</ui-button></ui-input>`, '110'],
  'a small label and icon in an input': ['', `<ui-input aria-label="x"><span data-part="text"></span><ui-button size="sm">Go${GB}</ui-button></ui-input>`, '010'],
};
for (const [name, [css, markup, want]] of Object.entries(FLIPS)) {
  await test(`ui-button: ${name}: after a mutation the states and the width do not flip and are the untouched twin's, frame by frame, at 14 and 22px`, async () => {
    for (const F of [14, 22]) {
      const w = await mount(`<div class="scope" style="font-size:${F}px"><style>${css}</style><div id="t">${markup}</div><div id="s">${markup}</div></div>`);
      const twin = w.querySelector('#t ui-button'), subject = w.querySelector('#s ui-button');
      await settled(); await frames(3); await pause(450);
      const read = (b) => `${stateOf(b)}/${b.getBoundingClientRect().width}`;
      const at = read(twin);
      eq([read(subject), stateOf(twin)], [at, want], `${F}: at rest the subject is the twin, and the end icon is marked`);
      subject.append(' '); subject.classList.add('x');
      const seen = new Set();
      for (let k = 0; k < 30; k++) {
        await frames(1);
        const [ts, tw] = read(twin).split('/'), [ss, sw] = read(subject).split('/');
        seen.add(read(subject));
        if (ss !== ts || Math.abs(sw - tw) > 0.02 || Math.abs(tw - at.split('/')[1]) > 0.02) throw new Error(`${F}: frame ${k}: subject ${ss} ${sw}, twin ${ts} ${tw}, at rest ${at}`);
      }
      eq(seen.size, 1, `${F}: one state and width over 30 frames (${[...seen]})`);
      await settled();
      eq([read(subject), stateOf(subject)], [at, want], `${F}: settled`);
    }
  });
}

// The review of L-215 (q3c): a label the page writes in place (no childList change) under a root zoom: the states and the width settle once and stay.
await test('ui-button: a label written in place under a root zoom of .75 or 1.5 changes the width once and the states never, six frames, sm and md at 22px', async () => {
  const root = document.documentElement, saved = root.style.zoom;
  try {
    for (const zoom of [0.75, 1.5]) {
      root.style.zoom = String(zoom);
      for (const size of ['sm', 'md']) {
        const w = await mount(`<div class="scope" style="font-size:22px"><ui-button size="${size}" id="a">${GA}Label${CARET}</ui-button><ui-button size="${size}" id="b">Label${CARET}</ui-button></div>`);
        await frames(3);
        const bs = [...w.querySelectorAll('ui-button')];
        const before = bs.map(stateOf);
        bs.forEach((b) => { [...b.childNodes].find((n) => n.nodeType === 3).data = 'Label!'; });
        await frames(1);
        const first = bs.map((b) => b.getBoundingClientRect().width);
        for (let k = 0; k < 6; k++) { await frames(1); eq([bs.map(stateOf), bs.map((b) => b.getBoundingClientRect().width)], [before, first], `${zoom} ${size}: frame ${k} after writing the label in place`); }
      }
    }
  } finally { root.style.zoom = saved; }
});

// The review of L-223: a re-mark took :state(icon-end) off and on around its read, which cancelled and restarted any animation a page keys to it
// (a spinning end icon never completed a turn in Firefox). The public state is written only when the verdict changes.
await test('ui-button: a re-mark at rest or on a label write never touches :state(icon-end), so an animation keyed to it runs on (icon end, 14px)', async () => {
  const calls = [];
  const proto = CustomStateSet.prototype, add = proto.add, del = proto.delete;
  const spy = (name, orig) => function (v) { if (v === 'icon-end') calls.push(name); return orig.call(this, v); };
  const w = await mount('<div class="scope" style="font-size:14px"><style>@keyframes spin { to { rotate: 360deg } } #sp:state(icon-end) > ui-icon { animation: spin 4s linear infinite }</style>'
    + `<ui-button id="sp">Loading${CARET}</ui-button></div>`);
  await frames(8);
  const b = w.querySelector('#sp'), icon = b.querySelector('ui-icon');
  eq(stateOf(b), '010', 'the end icon is marked');
  const anim = icon.getAnimations()[0];
  eq(Boolean(anim), true, 'the page\'s animation runs on the marked icon');
  proto.add = spy('add', add); proto.delete = spy('delete', del);
  try {
    const t0 = anim.currentTime;
    await new Promise((r) => setTimeout(r, 700));
    eq(calls, [], 'at rest: no write of icon-end');
    for (let k = 1; k <= 4; k++) { b.firstChild.data = `Count ${k}`; await frames(2); }
    eq(calls, [], 'four label writes, the verdict the same: no write of icon-end');
    eq([icon.getAnimations()[0] === anim, anim.currentTime > t0 + 600], [true, true], 'the animation is the same object and has not restarted');
  } finally { proto.add = add; proto.delete = del; }
});

// D165, L-358: variant="text" is the label and its icons as text in a row of text: no ground, border, radius or end padding, H tall, its first glyph on its box's start; muted at rest and ink under
// the pointer and while held; the ground never changes; the ring is the kit's. Each rule is held by a clause here: a rule taken out turns one of them red.
await test('ui-button: variant="text" geometry at 10, 14 and 22px: H tall, a text-only label on the box\'s start, an icon alone a square, no ground, border or radius, a caret in its cell', async () => {
  const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26;
    const el = await mount(`<div class="scope" style="font-size:${F}px;display:flex;flex-direction:column;align-items:flex-start"><ui-button id="t" variant="text">Sort by</ui-button><ui-button id="c" variant="text">Sort by<ui-icon name="caret-down" size="sm"></ui-icon></ui-button><ui-button id="i" variant="text" aria-label="More"><ui-icon name="plus"></ui-icon></ui-button><ui-button id="s" variant="text" size="sm">Sort by</ui-button><ui-button id="w" variant="text" style="width:12em">Sort by</ui-button><ui-button id="k" variant="text" style="--button-letter-spacing:1px">Sort by</ui-button><ui-button id="d">Sort by</ui-button></div>`);
    await frames(2);
    const $ = (id) => el.querySelector('#' + id), box = (id) => $(id).getBoundingClientRect();
    const textStart = (id) => { const node = [...$(id).childNodes].find((n) => n.nodeType === 3 && n.data.trim()); const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect().left - box(id).left; };
    for (const id of ['t', 'c', 'i']) near(box(id).height, H, `${F}px #${id}: H tall`);
    near(textStart('t'), 0, `${F}px: a text-only label starts on its box's start`);
    near(textStart('c'), 0, `${F}px: a label before a caret starts on its box's start`);
    near(textStart('s'), 0, `${F}px: size sm starts on its box's start`);
    near(textStart('w'), 0, `${F}px: in a set width it is set at the start, not centred`);
    near(textStart('k'), 0, `${F}px: a tracked label has no indent, as there is no far end to balance`);
    // The text-only box is as wide as its text; the caret sits in its own end cell (a square H less two, as under any border), after the label.
    const c = $('c').querySelector('ui-icon').getBoundingClientRect(), cb = box('c');
    near(cb.right - c.right, 0, `${F}px: the caret's cell ends at the box's end`);
    near(c.width, H - 2, `${F}px: the caret's cell is H less two borders wide`);
    near(box('i').width, H, `${F}px: an icon alone is a square, H wide`);
    for (const id of ['t', 'c', 'i', 's']) {
      const st = getComputedStyle($(id));
      eq([st.borderTopWidth, st.borderLeftWidth, st.borderTopLeftRadius, st.backgroundColor, st.backgroundImage, st.boxShadow, st.paddingLeft],
        ['0px', '0px', '0px', 'rgba(0, 0, 0, 0)', 'none', 'none', '0px'], `${F}px #${id}: no border, radius, ground, shadow or padding`);
    }
    eq([getComputedStyle($('d')).borderTopWidth, getComputedStyle($('d')).backgroundColor === 'rgba(0, 0, 0, 0)'], ['1px', false], `${F}px: a default button beside it keeps its border and ground`);
  }
});

await test('ui-button: variant="text" is muted at rest and ink under the pointer and while held, its ground never changes, and a disabled one draws neither', async () => {
  const muted = color('var(--color-muted)'), ink = color('var(--color-ink)'), clear = 'rgba(0, 0, 0, 0)';
  await mount('<div class="scope" style="font-size:14px;display:flex;gap:20px;padding:20px"><ui-button id="t" variant="text">Sort by</ui-button><ui-button id="x" variant="text" disabled>Sort by</ui-button><ui-button id="p" variant="text" aria-pressed="true">Sort by</ui-button></div>');
  const $ = (id) => stage.querySelector('#' + id), look = (id) => [getComputedStyle($(id)).color, getComputedStyle($(id)).backgroundColor];
  eq(look('t'), [muted, clear], 'at rest: muted, no ground');
  eq(look('p'), [ink, clear], 'a text button that is on is at ink, with no tint');
  const at = (id) => { const b = $(id).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  await drive([{ move: at('t') }]);
  eq([$('t').matches(':hover'), ...look('t')], [true, ink, clear], 'under the pointer: ink, the ground still clear');
  await drive([{ down: at('t') }]);
  eq([$('t').matches(':active'), ...look('t')], [true, ink, clear], 'held: ink, the ground still clear');
  await drive([{ up: at('t') }, { move: at('x') }]);
  eq([$('x').matches(':hover'), getComputedStyle($('x')).color, getComputedStyle($('x')).backgroundColor], [true, muted, clear], 'disabled under the pointer: still muted, no ground');
  await drive([{ move: [0, 0] }]);
  eq(look('t'), [muted, clear], 'the pointer gone: muted again');
});

await test('ui-button: variant="text" draws the kit\'s focus ring around its box on focus-visible, and the box does not move', async () => {
  for (const F of [10, 14, 22]) {
    const el = await mount(`<div class="scope" style="font-size:${F}px;padding:8px"><button id="a">a</button><ui-button id="t" variant="text">Sort by</ui-button></div>`);
    await frames(2);
    const t = el.querySelector('#t'), before = t.getBoundingClientRect();
    eq(ringOf(t), null, `${F}px: no ring at rest`);
    el.querySelector('#a').focus();
    await drive([{ press: 'Tab' }]);
    const ring = ringOf(t), box = t.getBoundingClientRect();
    eq([document.activeElement === t, t.matches(':focus-visible'), ring !== null, box.left === before.left && box.width === before.width && box.height === before.height], [true, true, true, true], `${F}px: the ring is drawn on Tab and the box stays`);
    const w = parseFloat(getComputedStyle(t).outlineWidth);
    eq([ring.left < box.left, ring.right > box.right, ring.top < box.top, ring.bottom > box.bottom, w > 0], [true, true, true, true, true], `${F}px: the ring is outside the box on every side`);
  }
});

await test('ui-button: variant="text" draws no rim, shadow or backdrop filter under a lit or a glass material, where a default button beside it draws them', async () => {
  for (const material of ['physical', 'frosted-glass']) {
    await mount(`<div data-material="${material}" style="font-size:14px;display:flex;gap:10px;padding:10px"><ui-button id="d">Sort by</ui-button><ui-button id="t" variant="text">Sort by</ui-button></div>`);
    const look = (id) => { const st = getComputedStyle(stage.querySelector('#' + id)); return [st.backgroundImage !== 'none', st.boxShadow !== 'none', st.backdropFilter !== 'none']; };
    eq(look('t'), [false, false, false], `${material}: the text button has no rim, shadow or backdrop filter`);
    eq(look('d').some(Boolean), true, `${material}: the default button beside it is drawn by the material (the fixture holds)`);
  }
});
