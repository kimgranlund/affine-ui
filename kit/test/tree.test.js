// Tests of ui-tree with ui-tree-item (kit/components/tree, kit/components/tree-item): the pilot of the structures family in
// docs/loops/parity/plan.md. Keys and clicks are trusted, through drive(). Each assertion states the opposite first where there is one.
// The beforechange rows are ./beforechange/tree.js and tree-item.js, run by beforechange.test.js.
import '../components/tree/tree.define.js';
import '../components/tree-item/tree-item.define.js';
import { stage, eq, test, mount, drive, mid, ringOf, ringCuts, ringOverlaps, groundOf, fastTypeahead, typeaheadExpired } from './harness.js';
import { BEFORECHANGE } from '../core/change.js';

const FILES = '<ui-tree aria-label="Files" value="docs" id="t"><ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide<div data-part="group"><ui-tree-item value="deep">Deep</ui-tree-item></div></ui-tree-item><ui-tree-item value="api">API</ui-tree-item></div></ui-tree-item><ui-tree-item value="readme">Readme</ui-tree-item><ui-tree-item value="license">License</ui-tree-item></ui-tree>';
const around = (inner) => `<div><span tabindex="0" id="before">Before</span>${inner}<span tabindex="0" id="after">After</span></div>`;
const $ = (sel) => /** @type {any} */ (stage.querySelector(sel));
const item = (v) => $(`ui-tree-item[value="${v}"]`);
/** The value of the active item: what :state(active) is on, and what aria-activedescendant names. */
const active = () => { const on = [...stage.querySelectorAll('ui-tree-item')].filter((i) => i.matches(':state(active)')); const id = $('ui-tree').getAttribute('aria-activedescendant'); return [on.map((i) => i.getAttribute('value')).join(','), !!id && document.getElementById(id) === on[0]]; };
const at = (v) => [v, true];
const into = async () => { $('#before').focus(); await drive([{ press: 'Tab' }]); await $('ui-tree').settled; };
const keys = async (...ks) => { await drive(ks.map((k) => ({ press: k }))); await $('ui-tree').settled; };
const changes = (el) => { const log = []; el.addEventListener('change', (e) => log.push(e.target.localName === 'ui-tree' ? 't' : e.target.getAttribute('value'))); return log; };

await test('ui-tree: one tab stop, on the tree; the items have none', async () => {
  await mount(around(FILES));
  eq(document.activeElement === $('ui-tree'), false, 'not focused before Tab');
  await into();
  eq([document.activeElement === $('ui-tree'), $('ui-tree').tabIndex, [...stage.querySelectorAll('ui-tree-item')].map((i) => i.hasAttribute('tabindex'))], [true, 0, [false, false, false, false, false, false]], 'Tab lands on the tree, and no item is a tab stop');
  await keys('ArrowDown');
  await drive([{ press: 'Tab' }]);
  eq(document.activeElement?.id, 'after', 'the next Tab leaves the tree');
  await drive([{ press: 'Shift+Tab' }]);
  eq([document.activeElement === $('ui-tree'), active()], [true, at('readme')], 'Shift+Tab comes back to the tree, its active item kept');
});

await test('ui-tree: aria-level, aria-setsize and aria-posinset, and role group on each group part', async () => {
  await mount(FILES);
  const read = (v) => ['aria-level', 'aria-setsize', 'aria-posinset'].map((a) => item(v).getAttribute(a));
  eq([read('docs'), read('guide'), read('deep'), read('api'), read('readme'), read('license')],
    [['1', '3', '1'], ['2', '2', '1'], ['3', '1', '1'], ['2', '2', '2'], ['1', '3', '2'], ['1', '3', '3']], 'each item\'s level, set size and position');
  eq([...stage.querySelectorAll('[data-part="group"]')].map((g) => g.getAttribute('role')), ['group', 'group'], 'the group parts are groups');
  eq([item('docs').getAttribute('aria-expanded'), item('readme').hasAttribute('aria-expanded'), item('docs').getAttribute('aria-selected'), item('readme').getAttribute('aria-selected')], ['false', false, 'true', 'false'], 'a parent says expanded, a leaf does not; the selected item says so');
});

await test('ui-tree: Down and Up over the visible items, without wrapping; Home and End', async () => {
  await mount(around(FILES));
  await into();
  eq(active(), at('docs'), 'the selected item is active at first');
  await keys('ArrowDown');
  eq(active(), at('readme'), 'Down passes over the children of a closed item');
  await keys('ArrowDown', 'ArrowDown');
  eq(active(), at('license'), 'Down stops at the last item: no wrap');
  await keys('ArrowUp');
  eq(active(), at('readme'), 'Up');
  await keys('Home');
  eq(active(), at('docs'), 'Home');
  await keys('ArrowUp');
  eq(active(), at('docs'), 'Up stops at the first item: no wrap');
  await keys('End');
  eq(active(), at('license'), 'End');
});

await test('ui-tree: Right opens a closed item, then moves to its first child; a leaf does nothing', async () => {
  await mount(around(FILES));
  const heard = changes($('ui-tree'));
  await into();
  eq([item('docs').getAttribute('aria-expanded'), item('docs').matches(':state(expanded)'), getComputedStyle(item('docs').querySelector('[data-part="group"]')).display], ['false', false, 'none'], 'closed: its group is not shown');
  await keys('ArrowRight');
  eq([item('docs').getAttribute('aria-expanded'), item('docs').matches(':state(expanded)'), getComputedStyle(item('docs').querySelector('[data-part="group"]')).display !== 'none', active(), heard], ['true', true, true, at('docs'), ['docs']], 'Right opens it, and the active item stays');
  await keys('ArrowRight');
  eq(active(), at('guide'), 'Right again moves to its first child');
  await keys('ArrowDown', 'ArrowRight');
  eq([active(), item('api').hasAttribute('aria-expanded'), heard], [at('api'), false, ['docs']], 'Down passes over closed guide\'s child; Right on a leaf does nothing');
});

await test('ui-tree: Left closes an open item, else moves to its parent; at the top it does nothing', async () => {
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>')));
  const heard = changes($('ui-tree'));
  await into();
  await keys('ArrowDown', 'ArrowDown');
  eq(active(), at('api'), 'on a child');
  await keys('ArrowLeft');
  eq([active(), item('docs').getAttribute('aria-expanded')], [at('docs'), 'true'], 'Left on a child moves to its parent');
  await keys('ArrowLeft');
  eq([active(), item('docs').getAttribute('aria-expanded'), heard], [at('docs'), 'false', ['docs']], 'Left on an open item closes it');
  await keys('ArrowLeft');
  eq([active(), item('docs').getAttribute('aria-expanded'), heard], [at('docs'), 'false', ['docs']], 'Left on a closed top-level item does nothing');
});

await test('ui-tree: Enter and Space select the active item; the arrows do not', async () => {
  await mount(around(FILES));
  const t = $('ui-tree'), heard = changes(t);
  await into();
  await keys('ArrowDown');
  eq([t.value, item('readme').getAttribute('aria-selected'), item('readme').matches(':state(selected)'), heard], ['docs', 'false', false, []], 'an arrow moves and selects nothing');
  await keys('Enter');
  eq([t.value, item('readme').getAttribute('aria-selected'), item('readme').matches(':state(selected)'), item('docs').getAttribute('aria-selected'), heard], ['readme', 'true', true, 'false', ['t']], 'Enter selects it');
  await keys('End', 'Space');
  eq([t.value, heard], ['license', ['t', 't']], 'Space selects it');
});

await test('ui-tree: typeahead reaches a visible item by its own label', async () => {
  fastTypeahead();
  // Docs, open, holds Guide: its text is "DocsGuide…", its own label "Docs". Only the own label lets "docsg" reach Docsguard.
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>').replace('<ui-tree-item value="readme">', '<ui-tree-item value="docsguard">Docsguard</ui-tree-item><ui-tree-item value="readme">')));
  await into();
  await keys('l');
  eq(active(), at('license'), 'l reaches License');
  await typeaheadExpired();
  await keys('d', 'o', 'c', 's', 'g');
  eq(active(), at('docsguard'), '"docsg" reaches Docsguard: Docs\' own label does not hold its children\'s text');
  await typeaheadExpired();
  await keys('Home', 'ArrowLeft');
  await typeaheadExpired();
  await keys('g');
  eq(active(), at('docs'), 'with Docs closed, g reaches nothing: Guide is under a closed item');
  await typeaheadExpired();
  await keys('d', 'd');
  eq(active(), at('docsguard'), 'd twice steps from Docs to the next item starting with d, passing over closed Deep');
});

await test('ui-tree: a refused beforechange leaves the value and expanded as they were', async () => {
  await mount(around(FILES));
  const t = $('ui-tree'), heard = changes(t);
  t.addEventListener(BEFORECHANGE, (e) => e.preventDefault());
  await into();
  await keys('ArrowRight');
  eq([item('docs').expanded, item('docs').getAttribute('aria-expanded'), active()], [false, 'false', at('docs')], 'Right refused: still closed');
  await keys('ArrowDown', 'Enter');
  eq([t.value, item('readme').getAttribute('aria-selected'), active(), heard], ['docs', 'false', at('readme'), []], 'Enter refused: the value stays; the active item stays where the key moved it');
});

await test('ui-tree: a disabled item is skipped, never selected and never opened; a disabled tree has no tab stop', async () => {
  await mount(around(FILES.replace('value="readme">', 'value="readme" disabled>').replace('value="docs">', 'value="docs" disabled>')));
  const t = $('ui-tree'), heard = changes(t);
  eq([item('readme').getAttribute('aria-disabled'), item('readme').matches(':state(disabled)'), item('license').hasAttribute('aria-disabled')], ['true', true, false], 'disabled items say so');
  await into();
  eq(active(), at('license'), 'the selected item is disabled: the first enabled one is active');
  await keys('ArrowUp', 'Home');
  eq(active(), at('license'), 'Up and Home pass over the disabled items');
  await drive([{ click: mid(item('readme')) }]);
  await drive([{ click: mid(item('docs').querySelector('[data-part="toggle"]')) }]);
  await t.settled;
  eq([t.value, item('docs').expanded, heard, active()], ['docs', false, [], at('license')], 'a click on a disabled item selects and opens nothing');
  t.disabled = true;
  await t.settled;
  eq([t.tabIndex, t.matches(':state(disabled)'), item('license').getAttribute('aria-disabled')], [-1, true, 'true'], 'a disabled tree has no tab stop, and its items read as disabled');
  $('#before').focus();
  await drive([{ press: 'Tab' }]);
  eq(document.activeElement?.id, 'after', 'Tab passes over a disabled tree');
  t.focus();
  await keys('ArrowDown', 'Enter', 'l');
  eq([t.value, heard], ['docs', []], 'keys on a disabled tree change nothing');
});

await test('ui-tree: items added and removed after connect take their place in the structure and the keys', async () => {
  await mount(around(FILES));
  const t = $('ui-tree');
  eq(item('license').getAttribute('aria-setsize'), '3', 'three at the top');
  t.insertAdjacentHTML('beforeend', '<ui-tree-item value="later">Later</ui-tree-item>');
  await t.settled;
  eq([item('license').getAttribute('aria-setsize'), item('later').getAttribute('aria-posinset'), item('later').getAttribute('aria-level')], ['4', '4', '1'], 'an added item counts');
  await into();
  await keys('End');
  eq(active(), at('later'), 'End reaches the added item');
  item('later').remove();
  await t.settled;
  eq([item('license').getAttribute('aria-setsize'), active()], ['3', at('docs')], 'removing the active item: the selected item is active');
  item('api').insertAdjacentHTML('afterend', '<ui-tree-item value="extra">Extra</ui-tree-item>');
  await t.settled;
  eq([item('extra').getAttribute('aria-level'), item('extra').getAttribute('aria-posinset'), item('api').getAttribute('aria-setsize')], ['2', '3', '3'], 'an item added to a group');
  item('readme').insertAdjacentHTML('beforeend', '<div data-part="group"><ui-tree-item value="new">New</ui-tree-item></div>');
  await t.settled;
  eq([item('readme').getAttribute('aria-expanded'), item('new').getAttribute('aria-level')], ['false', '2'], 'a group added to a leaf makes it a parent');
});

await test('ui-tree: a click selects its row and makes it active; a click on the toggle part opens and closes instead', async () => {
  await mount(around(FILES));
  const t = $('ui-tree');
  await drive([{ click: mid(item('readme')) }]);
  await t.settled;
  eq([t.value, active(), document.activeElement === t], ['readme', at('readme'), true], 'a click on a row');
  await drive([{ click: mid(item('docs').querySelector('[data-part="toggle"]')) }]);
  await t.settled;
  eq([t.value, item('docs').expanded, active()], ['readme', true, at('docs')], 'a click on the toggle part opens, and selects nothing');
  await drive([{ click: mid(item('guide')) }]);
  await t.settled;
  eq([t.value, item('docs').expanded], ['guide', true], 'a click on a child row selects the child, not its parent');
});

await test('ui-tree: when the active item is hidden or an item above it closes, its nearest visible ancestor is active; with none, the selected item, else the first enabled visible item', async () => {
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>').replace('value="docs" id="t"', 'value="license" id="t"')));
  await into();
  await keys('Home', 'ArrowDown');
  eq(active(), at('guide'), 'on a child (the selected item is License)');
  item('docs').expanded = false;
  await $('ui-tree').settled;
  eq(active(), at('docs'), 'its parent closed by a script: the parent is active');
  item('readme').hidden = true;
  await $('ui-tree').settled;
  await keys('ArrowDown');
  eq(active(), at('license'), 'a hidden item is skipped');
});

/** The indent of one level, and the row, read from probes of the tokens. */
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const textLeft = (el) => { const n = [...el.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().left; };
await test('ui-tree: geometry at 10, 14 and 22px: a control-height row, the toggle a slot one margin in, one slot and a gutter per level', async () => {
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:30em">${FILES.replace(/value="(docs|guide)">/g, 'value="$1" expanded>')}</div>`);
    const w = stage.firstElementChild, H = token(w, '--control-height'), S = token(w, '--control-slot'), M = token(w, '--control-margin'), G = token(w, '--control-gutter');
    const box = (el) => el.getBoundingClientRect(), tog = (v) => box(item(v).querySelector(':scope > [data-part="toggle"]'));
    for (const v of ['docs', 'guide', 'deep', 'readme']) {
      near(tog(v).height + 2 * M, H, `${f}px: ${v}'s row is the control height`);
      near(tog(v).width, S, `${f}px: ${v}'s toggle is a slot wide`);
      near(parseFloat(getComputedStyle(item(v).querySelector(':scope > [data-part="toggle"]'), '::before').width), token(w, '--control-icon-sm'), `${f}px: ${v}'s caret is the small icon size (L-117)`);
      near(tog(v).left - box(item(v)).left, M, `${f}px: ${v}'s toggle is one margin from its start edge`);
      near(textLeft(item(v)) - box(item(v)).left, M + S + G, `${f}px: ${v}'s label sits a gutter after the toggle`);
      const inset = parseFloat(getComputedStyle(item(v)).getPropertyValue('--_tree-item-ground-inset'));
      near(parseFloat(getComputedStyle(item(v), '::before').height), H - 2 * inset, `${f}px: ${v}'s row ground is the control height less its inset each side (room for the ring, D66)`);
    }
    near(box(item('guide')).top - box(item('docs')).top, H, `${f}px: a child row starts one row below its parent's`);
    near(box(item('guide')).left - box(item('docs')).left, S + G, `${f}px: level 2 is one slot and a gutter in`);
    near(box(item('deep')).left - box(item('guide')).left, S + G, `${f}px: level 3 is one more slot and gutter in`);
    near(textLeft(item('deep')) - textLeft(item('docs')), 2 * (S + G), `${f}px: two levels move the label by two indents`);
    near(box(item('readme')).left, box(item('docs')).left, `${f}px: a top-level sibling is not indented`);
  }
});


// ---- the review's findings (docs/loops/structures-fix/result.md) ----
const many = (n) => `<ui-tree aria-label="Many" value="i0">${Array.from({ length: n }, (_, k) => k === 3 ? `<ui-tree-item value="i3">Parent<div data-part="group">${Array.from({ length: 30 }, (_, c) => `<ui-tree-item value="c${c}">Child ${c}</ui-tree-item>`).join('')}</div></ui-tree-item>` : `<ui-tree-item value="i${k}">${k === n - 1 ? 'Zulu' : `Item ${k}`}</ui-tree-item>`).join('')}</ui-tree>`;
const inBox = (el) => { const box = el.closest('#box').getBoundingClientRect(), r = el.getBoundingClientRect(), h = parseFloat(getComputedStyle(el, '::before').height); return r.top >= box.top - 0.5 && r.top + h <= box.bottom + 0.5; };
await test('ui-tree: every way the active item changes scrolls its row into view inside a scrolling box', async () => {
  await mount(around(`<div id="box" tabindex="-1" style="height:120px;overflow:auto">${many(40)}</div>`));
  const t = $('ui-tree'), last = item('i39'), box = $('#box');
  eq([inBox(last), box.scrollTop], [false, 0], 'the last row starts out of view');
  await into();
  await keys('End');
  eq([active(), inBox(last)], [at('i39'), true], 'End');
  await keys('Home');
  eq([active(), inBox(item('i0'))], [at('i0'), true], 'Home');
  await keys('z');
  eq([active(), inBox(last)], [at('i39'), true], 'a letter');
  box.scrollTop = 0;
  await keys('ArrowUp');
  eq([active(), inBox(item('i38'))], [at('i38'), true], 'Up, after the box was scrolled away');
  t.select('i3'); item('i3').expanded = true; await t.settled;
  box.scrollTop = 0;
  await keys('ArrowRight');
  eq([active(), inBox(item('c0'))], [at('c0'), true], 'Right, to the first child');
  box.scrollTop = box.scrollHeight;
  await keys('ArrowLeft');
  eq([active(), inBox(item('i3'))], [at('i3'), true], 'Left, to the parent');
  box.scrollTop = 0;
  t.select('i39'); await t.settled;
  eq([active(), inBox(last)], [at('i39'), true], 'select()');
});

await test('ui-tree: a label wider than its row stays on one line beside the toggle, cut with an ellipsis, at level 1 and 2', async () => {
  const long = 'A label far too long to sit on one line of this narrow tree';
  await mount(`<div class="scope" style="font-size:14px;width:10em"><ui-tree aria-label="Files" value="a"><ui-tree-item value="a">${long}<div data-part="group"><ui-tree-item value="b">${long}</ui-tree-item></div></ui-tree-item></ui-tree></div>`);
  item('a').expanded = true; await $('ui-tree').settled;
  const w = stage.firstElementChild, H = token(w, '--control-height');
  for (const v of ['a', 'b']) {
    const el = item(v), tog = el.querySelector(':scope > [data-part="toggle"]').getBoundingClientRect(), r = document.createRange();
    r.selectNodeContents([...el.childNodes].find((x) => x.nodeType === 3));
    const rects = [...r.getClientRects()], top = el.getBoundingClientRect().top;
    eq([rects.every((q) => Math.abs(q.top - rects[0].top) < 0.5), rects[0].left >= tog.right - 0.5], [true, true], `level ${v === 'a' ? 1 : 2}: one line, after the toggle`);
    eq([rects[0].top >= top, rects[0].bottom <= top + H, Math.abs(rects[0].top + rects[0].height / 2 - top - H / 2) <= 1], [true, true, true], `level ${v === 'a' ? 1 : 2}: the label sits inside the row, centred to a pixel (the face's ascent and descent differ)`);
    eq([getComputedStyle(el).textOverflow, el.scrollWidth > el.clientWidth], ['ellipsis', true], `level ${v === 'a' ? 1 : 2}: cut with an ellipsis`);
  }
  near(item('b').getBoundingClientRect().top - item('a').getBoundingClientRect().top, H, 'the child row is one row below');
});

await test('ui-tree: a pointer\'s click is placed by its height: beside a child in the indent selects the child; a leaf\'s empty toggle selects the leaf', async () => {
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>')));
  const t = $('ui-tree'), g = item('guide').getBoundingClientRect(), d = item('docs').getBoundingClientRect();
  const x = Math.round((d.left + g.left) / 2), y = Math.round(g.top + parseFloat(getComputedStyle(item('guide'), '::before').height) / 2);
  eq(document.elementFromPoint(x, y)?.closest('ui-tree-item') === item('docs'), true, 'the point in the indent is inside Docs\' box, not Guide\'s');
  await drive([{ click: [x, y] }]); await t.settled;
  eq([t.value, active()], ['guide', at('guide')], 'a click in the indent beside Guide selects Guide');
  await drive([{ click: mid(item('readme').querySelector('[data-part="toggle"]')) }]); await t.settled;
  eq([t.value, active()], ['readme', at('readme')], 'a click on a leaf\'s empty toggle box selects the leaf');
});

await test('ui-tree: an item in a hidden group part is not reached', async () => {
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>')));
  await into();
  await keys('ArrowDown');
  eq(active(), at('guide'), 'with the group shown, Down reaches Guide');
  item('docs').querySelector('[data-part="group"]').hidden = true;
  await $('ui-tree').settled;
  await keys('Home', 'ArrowDown');
  eq([active(), getComputedStyle(item('docs').querySelector('[data-part="group"]')).display], [at('readme'), 'none'], 'with the group hidden, Down passes over it, and the group is not drawn');
});

await test('ui-tree: under direction rtl, Left opens and Right closes, the indent and the closed caret are mirrored', async () => {
  await mount(around(`<div dir="rtl" style="width:20em">${FILES}</div>`));
  const caret = (v) => getComputedStyle(item(v).querySelector('[data-part="toggle"]'), '::before').transform;
  eq(caret('docs').startsWith('matrix(-1'), true, 'the closed caret points at the end edge: left');
  await into();
  await keys('ArrowRight');
  eq(item('docs').expanded, false, 'Right does not open under rtl');
  await keys('ArrowLeft');
  eq([item('docs').expanded, caret('docs').startsWith('matrix(-1')], [true, false], 'Left opens it; the open caret points down');
  const g = item('guide').getBoundingClientRect(), d = item('docs').getBoundingClientRect();
  eq([g.right < d.right - 1, Math.abs(g.left - d.left) < 0.5], [true, true], 'the child is indented from the right');
  await keys('ArrowRight');
  eq(item('docs').expanded, false, 'Right closes it under rtl');
});

await test('ui-tree: a focused tree with no enabled item draws its focus ring on itself', async () => {
  await mount(around('<ui-tree aria-label="Files"><ui-tree-item value="a" disabled>A</ui-tree-item></ui-tree>'));
  const t = $('ui-tree');
  eq([t.matches(':state(empty)'), getComputedStyle(t).outlineStyle], [true, 'none'], 'no ring before focus');
  await into();
  eq([document.activeElement === t, getComputedStyle(t).outlineStyle !== 'none'], [true, true], 'a ring on the tree');
  item('a').disabled = false; await t.settled;
  eq([t.matches(':state(empty)'), getComputedStyle(t).outlineStyle, active()], [false, 'none', at('a')], 'with an enabled item, the ring moves to its row');
});

await test('ui-tree: hidden items, groups and trees are not drawn, and a hidden item is not counted', async () => {
  await mount(FILES.replace('value="docs">', 'value="docs" expanded>'));
  const t = $('ui-tree'), group = item('docs').querySelector('[data-part="group"]');
  eq([getComputedStyle(item('readme')).display, getComputedStyle(group).display, getComputedStyle(t).display, item('license').getAttribute('aria-setsize')], ['block', 'block', 'block', '3'], 'shown, and counted');
  item('readme').hidden = true; group.hidden = true;
  await t.settled;
  eq([getComputedStyle(item('readme')).display, getComputedStyle(group).display, item('license').getAttribute('aria-setsize'), item('license').getAttribute('aria-posinset')], ['none', 'none', '2', '2'], 'a hidden item is not drawn or counted (the attribute alone, no child added or removed), and a hidden group is not drawn');
  t.hidden = true;
  eq(getComputedStyle(t).display, 'none', 'a hidden tree is not drawn');
});

await test('ui-tree: Left does not move to a disabled parent; Right moves to the first enabled child', async () => {
  // License is selected, so a fallback for a disabled active item would land there, not on API.
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>').replace('value="guide">', 'value="guide" disabled>').replace('value="docs" id="t"', 'value="license" id="t"')));
  await into();
  await keys('Home', 'ArrowRight');
  eq(active(), at('api'), 'Right on open Docs passes over its disabled first child');
  item('docs').disabled = true; await $('ui-tree').settled;
  await keys('ArrowLeft');
  eq(active(), at('api'), 'Left does not move to a disabled parent');
});

await test('ui-tree: keys with Ctrl, Alt or Meta, or from an element inside the tree, are not the tree\'s', async () => {
  await mount(around(FILES.replace('>Readme<', '>Readme <span tabindex="0" id="inner">i</span><')));
  await into();
  await keys('Control+ArrowRight');
  eq(item('docs').expanded, false, 'Ctrl+Right opens nothing');
  $('#inner').focus();
  await keys('ArrowRight', 'Enter');
  eq([item('docs').expanded, $('ui-tree').value], [false, 'docs'], 'Right and Enter on a focused element inside open and select nothing');
});

await test('ui-tree: a click in a tree inside an item is the inner tree\'s alone', async () => {
  await mount('<ui-tree aria-label="Outer" value="o" id="outer"><ui-tree-item value="o">Outer <ui-tree aria-label="Inner" id="inner" value="x"><ui-tree-item value="x">X</ui-tree-item><ui-tree-item value="y">Y</ui-tree-item></ui-tree></ui-tree-item><ui-tree-item value="p">P</ui-tree-item></ui-tree>');
  const outer = $('#outer'), inner = $('#inner');
  await drive([{ click: mid(inner.querySelector('ui-tree-item[value="y"]')) }]); await outer.settled;
  eq([outer.value, inner.value], ['o', 'y'], 'the inner tree selects; the outer one keeps its value');
  inner.querySelector('ui-tree-item[value="x"]').click(); await outer.settled;
  eq([outer.value, inner.value], ['o', 'x'], 'a script\'s click() on an inner item too');
});

await test('ui-tree: select() moves the active item', async () => {
  await mount(around(FILES));
  await into();
  eq(active(), at('docs'), 'docs at first');
  $('ui-tree').select('license'); await $('ui-tree').settled;
  await keys('ArrowUp');
  eq(active(), at('readme'), 'select() made License active: Up goes on from it');
});
stage.replaceChildren();

// D66: the ring is drawn at no offset on the active row's ground. It must be whole: inside the row's own clip (the item clips its label) and over no neighbour's
// ground, which paints after it. Read as drawn: the outline's box from the ::before's used box, each clipping box, and every tinted row's ground.
for (const [what, markup, from] of [
  ['above a selected row', '<ui-tree aria-label="Files" value="b"><ui-tree-item value="a">Alpha</ui-tree-item><ui-tree-item value="b">Beta</ui-tree-item><ui-tree-item value="c">Gamma</ui-tree-item></ui-tree>', 'ArrowUp'],
  ['below a selected row', '<ui-tree aria-label="Files" value="a"><ui-tree-item value="a">Alpha</ui-tree-item><ui-tree-item value="b">Beta</ui-tree-item></ui-tree>', 'ArrowDown'],
  ['an open parent above its selected child', '<ui-tree aria-label="Files" value="g"><ui-tree-item value="p" expanded>Docs<div data-part="group"><ui-tree-item value="g">Guide</ui-tree-item></div></ui-tree-item></ui-tree>', 'ArrowUp'],
]) {
  await test(`ui-tree: the active row's focus ring, at no offset, is whole ${what}: inside every clip and over no other row's ground, at 10, 14 and 22px`, async () => {
    for (const f of [10, 14, 22]) {
      await mount(`<div class="scope" style="font-size:${f}px;width:20em">${around(markup)}</div>`);
      await into();
      eq(active()[0].length, 1, `${f}px: one active row`);
      const before = active()[0][0];
      await keys(from);
      const v = active()[0][0], row = item(v), ring = ringOf(row, '::before');
      eq([v !== before, ring !== null], [true, true], `${f}px: the key moved the active row, and its ring is drawn`);
      eq(ringCuts(row, '::before'), [], `${f}px: no clip cuts the ring of ${v}`);
      const over = [...stage.querySelectorAll('ui-tree-item')].filter((o) => o !== row && getComputedStyle(o, '::before').backgroundColor !== 'rgba(0, 0, 0, 0)' && ringOverlaps(ring, groundOf(o, '::before'))).map((o) => o.getAttribute('value'));
      eq(over, [], `${f}px: no tinted row's ground lies over the ring of ${v}`);
    }
  });
}
