// Tests of ui-list (kit/components/list, L-078): A2UI's List, a list that scrolls in one direction.
// Every expected length is a probe of its token, not a literal. Keys are trusted, through drive.
import '../components/list/list.define.js';
import '../components/button/button.define.js';
import { eq, test, mount, press, until, wait, near, token } from './harness.js';

const st = (el, name) => el.matches(`:state(${name})`);
const states = (el) => ['overflow', 'at-start', 'at-end'].map((n) => st(el, n));
const frames = async () => { for (let n = 0; n < 2; n++) await new Promise((r) => requestAnimationFrame(r)); await wait(20); };
const rows = (n, tag = 'div', style = '') => Array.from({ length: n }, (_, i) => `<${tag} style="${style}">Row ${i + 1}</${tag}>`).join('');
/** A vertical list 100px tall in 14px type, its rows 40px each. */
const tall = async (attrs = '', inner = rows(10, 'div', 'height:40px')) => {
  const root = await mount(`<form class="scope" style="font-size:14px;width:300px"><ui-list ${attrs} style="--list-max-size:100px">${inner}</ui-list></form>`);
  const el = root.firstElementChild;
  await el.settled;
  return el;
};

await test('ui-list geometry at 10, 14 and 22px: a column with the group gap and a row with the row gap, padded by the ring\'s room, a row\'s children no wider than the measure and the list', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:2000px"><ui-list style="--list-max-size:var(--control-height)">${rows(3)}</ui-list><ui-list orientation="horizontal"><div style="width:5000px">Wide</div><div>Short</div></ui-list><ui-list orientation="horizontal" style="width:200px"><div style="width:5000px">Wide</div></ui-list></div>`);
    const [col, row, narrow] = wrap.children;
    await Promise.all([col.settled, row.settled, narrow.settled]);
    const G = token(wrap, '--levels-group-gap'), R = token(wrap, '--control-row-gap'), M = token(wrap, '--layout-measure'), H = token(wrap, '--control-height');
    const room = parseFloat(getComputedStyle(col).paddingTop);
    eq([room > 0, getComputedStyle(col).paddingLeft === getComputedStyle(col).paddingTop], [true, true], `${f}px: it pads by the ring's room on every side`);
    const [a, b] = col.children;
    near(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom, G, `${f}px: a column's children one group gap apart`);
    near(col.getBoundingClientRect().height, H, `${f}px: a column is capped by --list-max-size`);
    eq(getComputedStyle(col).overflowY, 'auto', `${f}px: and scrolls down`);
    eq(states(col), [true, true, false], `${f}px: so it overflows, at its start`);
    const [w, s] = row.children;
    near(s.getBoundingClientRect().left - w.getBoundingClientRect().right, R, `${f}px: a row's children one row gap apart`);
    near(w.getBoundingClientRect().width, M, `${f}px: a wide child is capped at the measure`);
    eq([s.getBoundingClientRect().width < M, getComputedStyle(row).overflowX, getComputedStyle(row).scrollbarWidth], [true, 'auto', 'none'], `${f}px: a short child keeps its width; the row scrolls sideways with its scrollbar hidden`);
    eq([getComputedStyle(row).scrollSnapType, getComputedStyle(w).scrollSnapAlign, getComputedStyle(col).scrollSnapType], ['x', 'start', 'none'], `${f}px: a row settles a hand scroll near a child's start; a column does not snap`);
    near(narrow.firstElementChild.getBoundingClientRect().width, 200 - 2 * room, `${f}px: in a list narrower than the measure a child is no wider than the list`);
    near(row.getBoundingClientRect().height, s.getBoundingClientRect().height + 2 * room, `${f}px: no scrollbar takes room under a row`);
  }
});

await test('ui-list: children keep their size along the axis, do not shrink to fit, and none is moved, wrapped or given a role', async () => {
  const el = await tall();
  eq([...el.children].map((c) => c.getBoundingClientRect().height), Array(10).fill(40), 'each row keeps its 40px in a list 100px tall');
  eq([el.children.length, [...el.children].every((c) => c.parentElement === el && !c.hasAttribute('role')), el.internals.role ?? null, el.getAttribute('role')], [10, true, null, null], 'the children are the author\'s, the list has no role');
  const row = await mount(`<ui-list orientation="horizontal" style="width:200px">${rows(6, 'div', 'width:80px')}</ui-list>`);
  eq([...row.children].map((c) => c.getBoundingClientRect().width), Array(6).fill(80), 'a row\'s children keep their width');
});

await test('ui-list: a Tab stop only while it overflows; an author\'s tabindex stays; the one it wrote goes when it fits and on disconnect', async () => {
  const el = await tall();
  eq([el.getAttribute('tabindex'), st(el, 'overflow')], ['0', true], 'it overflows: a Tab stop at once');
  const short = await mount(`<ui-list>${rows(2)}</ui-list>`);
  await short.settled;
  eq([short.hasAttribute('tabindex'), states(short)], [false, [false, true, true]], 'one that fits: no Tab stop, at its start and its end');
  const grow = await tall();
  await frames();
  grow.style.setProperty('--list-max-size', '1000px');
  eq(await until(() => !grow.hasAttribute('tabindex')), true, 'given room for all, it stops being a Tab stop');
  eq(states(grow), [false, true, true], 'and no longer overflows');
  grow.style.setProperty('--list-max-size', '100px');
  eq(await until(() => grow.getAttribute('tabindex') === '0'), true, 'made short again, a Tab stop again');
  const more = await mount(`<ui-list style="--list-max-size:100px">${rows(1, 'div', 'height:40px')}</ui-list>`);
  await frames();
  eq(more.hasAttribute('tabindex'), false, 'one row: no stop');
  more.insertAdjacentHTML('beforeend', rows(5, 'div', 'height:40px'));
  eq(await until(() => more.getAttribute('tabindex') === '0'), true, 'children added: it overflows and takes a stop');
  more.firstElementChild.style.height = '400px';
  more.replaceChildren(...[...more.children].slice(0, 1));
  eq(await until(() => more.getAttribute('tabindex') === '0' && st(more, 'overflow')), true, 'a child that grows makes it overflow');
  more.firstElementChild.style.height = '40px';
  eq(await until(() => !more.hasAttribute('tabindex')), true, 'and shrinks back: no stop (a child\'s own resize is watched)');
  const own = await tall('tabindex="-1"');
  eq(own.getAttribute('tabindex'), '-1', 'an author\'s tabindex is never changed');
  const gone = await tall();
  gone.remove();
  await wait(0);
  eq([gone.hasAttribute('tabindex'), gone.hasAttribute('data-tabindex')], [false, false], 'disconnected, what it wrote is gone');
  const nested = await mount(`<ui-list style="--list-max-size:100px"><ui-list orientation="horizontal" style="width:100px">${rows(5, 'div', 'width:60px')}</ui-list>${rows(5, 'div', 'height:40px')}</ui-list>`);
  await frames();
  await nested.settled;
  eq([nested.getAttribute('tabindex'), nested.firstElementChild.getAttribute('tabindex')], ['0', '0'], 'a list in a list: each its own stop, and the page settles');
});

await test('ui-list: Down and Up scroll by one child, Home and End to the ends, a child longer than the room in pieces of the room; keys inside a child are the child\'s', async () => {
  const el = await tall();
  const G = parseFloat(getComputedStyle(el).rowGap);
  el.focus();
  await press('ArrowDown');
  near(el.scrollTop, 40 + G, 'Down: the second row\'s start meets the room\'s start');
  eq(states(el), [true, false, false], 'off the start');
  await press('ArrowDown', 'ArrowDown');
  near(el.scrollTop, 3 * (40 + G), 'two more: the fourth row');
  await press('ArrowUp');
  near(el.scrollTop, 2 * (40 + G), 'Up: back one row');
  await press('End');
  near(el.scrollTop, el.scrollHeight - el.clientHeight, 'End: the end');
  eq(states(el), [true, false, true], 'at the end');
  await press('ArrowDown');
  near(el.scrollTop, el.scrollHeight - el.clientHeight, 'Down at the end stays');
  await press('Home');
  eq([el.scrollTop, ...states(el)], [0, true, true, false], 'Home: the start');
  await press('ArrowUp');
  eq(el.scrollTop, 0, 'Up at the start stays');
  await press('ArrowRight', 'ArrowLeft');
  eq(el.scrollTop, 0, 'Right and Left do nothing on a column');
  const big = await tall('', `<div style="height:400px">Long</div>${rows(2, 'div', 'height:40px')}`);
  big.focus();
  await press('ArrowDown');
  near(big.scrollTop, big.clientHeight, 'a child taller than the room: Down moves one room, not past it');
  const skip = await tall('', `${rows(1, 'div', 'height:40px')}<div style="height:40px;display:none">Gone</div><div style="height:10px;visibility:hidden">Unseen</div>${rows(6, 'div', 'height:40px')}`);
  skip.focus();
  await press('ArrowDown');
  near(skip.scrollTop, 50 + 2 * G, 'an undrawn child is no stop: Down passes the display none one and the invisible one to the next drawn row');
  const inside = await tall('', `<ui-button>Act</ui-button>${rows(8, 'div', 'height:40px')}`);
  inside.firstElementChild.focus();
  // The list handles a key by preventing its default and scrolling by a row at once, inside the key's dispatch. The browser's own arrow scroll of the box under a focused button is its default action, run after
  // the dispatch and animated: Chromium and Firefox scroll it by their own step (on Linux, L-397, D196, and on macOS, measured 2026-12-21) over the next frames, and WebKit scrolls it for as long as the key is down, so a later read of scrollTop races them
  // (WebKit, loaded, read 2px). Both are read in the dispatch, from document, after the list's own listener: no default prevented and the scroll still where it was.
  let handled = null, at = null;
  const heard = (e) => { handled = e.defaultPrevented; at = inside.scrollTop; };
  document.addEventListener('keydown', heard, { once: true });
  await press('ArrowDown');
  eq(handled, false, 'Down on a child inside: the list did not handle the key (no default prevented)');
  eq(at, 0, 'Down on a child inside is the child\'s, not the list\'s: the list scrolled nothing in the key\'s dispatch');
});

await test('ui-list: Right and Left scroll a horizontal list by one child, mirrored right to left, and a child\'s own dir does not turn it', async () => {
  for (const dir of ['ltr', 'rtl']) {
    const el = await mount(`<div dir="${dir}" style="font-size:14px"><ui-list orientation="horizontal" style="width:200px">${rows(8, 'div', 'width:80px')}<div dir="${dir === 'rtl' ? 'ltr' : 'rtl'}" style="width:80px">Own</div></ui-list></div>`).then((w) => w.firstElementChild);
    await el.settled;
    const G = parseFloat(getComputedStyle(el).columnGap);
    const fwd = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight', back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    el.focus();
    await press(fwd);
    near(Math.abs(el.scrollLeft), 80 + G, `${dir}: ${fwd} scrolls one child on`);
    eq(dir === 'rtl' ? el.scrollLeft < 0 : el.scrollLeft > 0, true, `${dir}: towards the end of the line`);
    await press(back);
    near(el.scrollLeft, 0, `${dir}: ${back} back`);
    await press('ArrowDown', 'ArrowUp');
    near(el.scrollLeft, 0, `${dir}: Down and Up do nothing on a row`);
    await press('End');
    eq(st(el, 'at-end'), true, `${dir}: End`);
  }
});

await test('ui-list: its states follow a hand scroll, and orientation changes the axis', async () => {
  const el = await tall();
  el.scrollTop = el.scrollHeight;
  eq(await until(() => st(el, 'at-end') && !st(el, 'at-start')), true, 'a scroll by the page to the end: at the end');
  el.scrollTop = 0;
  eq(await until(() => st(el, 'at-start') && !st(el, 'at-end')), true, 'and back');
  el.orientation = 'horizontal';
  await el.settled;
  eq([getComputedStyle(el).overflowX, getComputedStyle(el).overflowY, st(el, 'overflow') === el.scrollWidth > el.clientWidth, st(el, 'at-start')], ['auto', 'hidden', true, true], 'turned horizontal, it scrolls across and its states read the inline axis');
});

await test('ui-list: hidden draws nothing', async () => {
  const el = await mount(`<ui-list hidden>${rows(3)}</ui-list>`);
  eq(getComputedStyle(el).display, 'none', 'hidden');
});

await test('ui-list: text written in place in a nested inline element is seen at once (fit.js watches the subtree, not only the children)', async () => {
  const el = await tall('', `<div>Row <span>one</span></div>`);
  eq([st(el, 'overflow'), el.hasAttribute('tabindex')], [false, false], 'one short row: no overflow, no stop');
  const span = el.querySelector('span');
  span.firstChild.data = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');
  await el.settled;
  eq([st(el, 'overflow'), el.getAttribute('tabindex'), states(el)], [true, '0', [true, true, false]], 'its text grew in place (no child added, none resized by the page): it overflows and is a Tab stop when `settled` resolves');
  span.firstChild.data = 'one';
  await el.settled;
  eq([st(el, 'overflow'), el.hasAttribute('tabindex')], [false, false], 'and shrinks back at once');
});

await test('ui-list: put in a hidden parent it keeps its states and its Tab stop, and is right again when the parent is shown', async () => {
  const wrap = await mount(`<div class="scope" style="font-size:14px;width:300px"><div id="p"><ui-list style="--list-max-size:100px">${rows(10, 'div', 'height:40px')}</ui-list></div></div>`);
  const el = wrap.querySelector('ui-list'), parent = wrap.querySelector('#p');
  await el.settled;
  eq([st(el, 'overflow'), el.getAttribute('tabindex')], [true, '0'], 'it overflows, shown');
  parent.hidden = true;
  await frames();
  eq([st(el, 'overflow'), el.getAttribute('tabindex'), states(el)], [true, '0', [true, true, false]], 'hidden by its parent (no box): the states and the stop stay');
  el.replaceChildren(...[...el.children].slice(0, 1));
  await frames();
  eq([st(el, 'overflow'), el.getAttribute('tabindex')], [true, '0'], 'a child removed while hidden: still no verdict');
  parent.hidden = false;
  await frames();
  await el.settled;
  eq([st(el, 'overflow'), el.hasAttribute('tabindex'), states(el)], [false, false, [false, true, true]], 'shown: it reads what it holds now, one row that fits');
  el.insertAdjacentHTML('beforeend', rows(9, 'div', 'height:40px'));
  parent.hidden = true;
  await frames();
  parent.hidden = false;
  await until(() => st(el, 'overflow'));
  eq([st(el, 'overflow'), el.getAttribute('tabindex')], [true, '0'], 'hidden and shown again with ten rows: a Tab stop again');
});

await test('ui-list: a child resized by something the list cannot see (a custom property on an ancestor, no mutation under the list) refits it (observe() watches the children)', async () => {
  const wrap = await mount(`<div class="scope" style="font-size:14px;width:300px;--row-h:20px"><ui-list style="--list-max-size:100px;height:100px">${rows(3, 'div', 'height:var(--row-h)')}</ui-list></div>`);
  const el = wrap.querySelector('ui-list');
  await el.settled;
  await frames();
  eq([st(el, 'overflow'), el.hasAttribute('tabindex')], [false, false], 'three 20px rows in 100px: it fits');
  wrap.style.setProperty('--row-h', '60px');
  await until(() => st(el, 'overflow'), 2000);
  near(el.getBoundingClientRect().height, 100, 'the list itself is still 100px tall');
  eq([st(el, 'overflow'), el.getAttribute('tabindex'), states(el)], [true, '0', [true, true, false]], 'the rows grew to 60px with no mutation under the list and no size change of its own: it overflows, a Tab stop');
  wrap.style.setProperty('--row-h', '20px');
  await until(() => !st(el, 'overflow'), 2000);
  eq([st(el, 'overflow'), el.hasAttribute('tabindex')], [false, false], 'and fits again when they shrink');
});

// ---- follow (L-332): a list at its end stays there while content grows; the reader's scroll and focus stop it ----
const atEnd = (el) => el.scrollTop >= el.scrollHeight - el.clientHeight - 1;
const append = (el, n = 1, h = 40) => { for (let i = 0; i < n; i++) { const d = document.createElement('div'); d.style.height = `${h}px`; d.textContent = `New ${el.children.length + 1}`; el.append(d); } };
const follower = async (attrs = 'follow', inner = rows(10, 'div', 'height:40px'), wrapStyle = 'font-size:14px;width:300px') => {
  const root = await mount(`<div class="scope" style="${wrapStyle}"><ui-list ${attrs} style="--list-max-size:100px">${inner}</ui-list></div>`);
  const el = root.firstElementChild;
  await el.settled;
  return el;
};
/** Following lists side by side, one per case (`style` its scope's), so a sweep watches the frames all of them need once, not once a case. */
const followers = async (cases, inner) => {
  const root = await mount(`<div>${cases.map((c) => `<div class="scope" style="${c.style}"><ui-list follow style="--list-max-size:100px">${inner}</ui-list></div>`).join('')}</div>`);
  const all = cases.map((c, i) => ({ ...c, el: root.children[i].firstElementChild }));
  for (const { el } of all) await el.settled;
  return all;
};
const task = () => new Promise((r) => setTimeout(r, 0));

await test('ui-list: a vertical list does not cap its children at the measure (only a horizontal one does)', async () => {
  const wrap = await mount(`<div class="scope" style="font-size:14px;width:2000px"><ui-list>${rows(2, 'div', 'height:20px')}</ui-list></div>`);
  const el = wrap.firstElementChild;
  await el.settled;
  const M = token(wrap, '--layout-measure'), room = parseFloat(getComputedStyle(el).paddingLeft);
  near(el.firstElementChild.getBoundingClientRect().width, 2000 - 2 * room, 'a child is as wide as the list inside its padding');
  eq(el.firstElementChild.getBoundingClientRect().width > M, true, 'wider than the measure');
});

await test('ui-list follow: it starts at its end, and 50 children added one task apart leave it at the end after each; the state says following', async () => {
  const el = await follower();
  eq([atEnd(el), st(el, 'following'), st(el, 'at-end'), el.scrollTop > 0], [true, true, true, true], 'at mount: at its end, following');
  for (let i = 0; i < 50; i++) { append(el); await task(); if (!atEnd(el)) throw new Error(`after append ${i + 1}: scrollTop ${el.scrollTop} of ${el.scrollHeight - el.clientHeight}`); }
  await el.settled;
  eq([atEnd(el), st(el, 'following'), st(el, 'at-end')], [true, true, true], 'still at the end and following');
  const plain = await follower('');
  append(plain, 5);
  await plain.settled;
  eq([plain.scrollTop, st(plain, 'following')], [0, false], 'without follow it stays where it is and is not following');
});

await test('ui-list follow: a scroll up of one child stops it with following off, an append leaves the scroll where it was, End brings it back', async () => {
  const el = await follower();
  el.scrollTop -= 50;
  await until(() => !st(el, 'following'));
  const kept = el.scrollTop;
  append(el, 3);
  await el.settled; await frames();
  eq([el.scrollTop, st(el, 'following'), st(el, 'at-end')], [kept, false, false], 'an append leaves the scroll where the reader put it');
  el.focus();
  await press('End');
  await until(() => st(el, 'following'));
  append(el, 3);
  await el.settled;
  eq([atEnd(el), st(el, 'following')], [true, true], 'End: at the end and following again');
  el.scrollTop -= 50;
  await until(() => !st(el, 'following'));
  el.scrollTop = el.scrollHeight;
  await until(() => st(el, 'following'));
  append(el, 3);
  await el.settled;
  eq(atEnd(el), true, 'a scroll back to the end starts it again');
  await press('ArrowUp');
  const up = el.scrollTop;
  append(el, 2);
  await el.settled; await frames();
  eq([el.scrollTop, st(el, 'following')], [up, false], 'Up by the key stops it too');
});

await test('ui-list follow: a reader\'s scroll and an append in one frame (before the scroll event) is the reader\'s', async () => {
  const el = await follower();
  el.scrollTop -= 60;
  append(el, 2);
  await el.settled; await frames();
  eq([atEnd(el), st(el, 'following')], [false, false], 'the unseen scroll counts, the append does not pull it back');
});

await test('ui-list follow: under scroll-behavior: smooth it still follows at once', async () => {
  const el = await follower();
  el.style.scrollBehavior = 'smooth';
  for (let i = 0; i < 5; i++) { append(el); await el.settled; if (!atEnd(el)) throw new Error(`append ${i + 1}: not at the end at once (${el.scrollTop} of ${el.scrollHeight - el.clientHeight})`); }
  await frames();
  eq([atEnd(el), st(el, 'following')], [true, true], 'following, not read as the reader leaving');
  const page = await follower();
  document.documentElement.style.scrollBehavior = 'smooth';
  try { for (let i = 0; i < 5; i++) { append(page); await page.settled; if (!atEnd(page)) throw new Error('page smooth: not at the end'); } } finally { document.documentElement.style.scrollBehavior = ''; }
  await frames();
  eq(st(page, 'following'), true, 'also when the page sets it');
});

await test('ui-list follow: with focus on a child an append neither scrolls nor moves focus; when focus leaves it catches up', async () => {
  const el = await follower('follow', `${rows(10, 'div', 'height:40px')}<ui-button>Act</ui-button>`);
  const button = el.lastElementChild;
  eq([atEnd(el), st(el, 'following')], [true, true], 'at its end, following');
  button.focus();
  await frames();
  eq([document.activeElement === button, st(el, 'following'), atEnd(el)], [true, false, true], 'focus inside: not following');
  const top = el.scrollTop;
  append(el, 3);
  await el.settled; await frames();
  eq([el.scrollTop, document.activeElement === button, st(el, 'following')], [top, true, false], 'no scroll, focus unmoved');
  button.blur();
  await until(() => atEnd(el));
  await el.settled;
  eq([atEnd(el), st(el, 'following')], [true, true], 'focus out: it catches up to the end');
  button.focus();
  await frames();
  const kept = el.scrollTop;
  append(el, 2);
  await el.settled; await frames();
  eq([el.scrollTop, document.activeElement === button], [kept, true], 'focus back inside: no follow, focus kept');
});

await test('ui-list follow: horizontal lists follow too, in both directions, and the list shown later starts at its end', async () => {
  for (const dir of ['ltr', 'rtl']) {
    const wrap = await mount(`<div dir="${dir}" style="font-size:14px"><ui-list follow orientation="horizontal" style="width:200px">${rows(8, 'div', 'width:80px')}</ui-list></div>`);
    const el = wrap.firstElementChild;
    await el.settled;
    const end = () => Math.abs(el.scrollLeft) >= el.scrollWidth - el.clientWidth - 1;
    eq([end(), st(el, 'following'), el.scrollLeft !== 0], [true, true, true], `${dir}: at its end at mount`);
    el.insertAdjacentHTML('beforeend', rows(2, 'div', 'width:80px'));
    await el.settled;
    eq(end(), true, `${dir}: an append`);
  }
});

await test('ui-list follow: hidden while 20 children arrive, then shown: at the end, and no verdict while it has no box', async () => {
  const wrap = await mount(`<div class="scope" style="font-size:14px;width:300px"><div id="p" hidden><ui-list follow style="--list-max-size:100px">${rows(3, 'div', 'height:40px')}</ui-list></div></div>`);
  const el = wrap.querySelector('ui-list'), parent = wrap.querySelector('#p');
  await frames();
  eq(st(el, 'following'), false, 'no box at mount: no verdict, the state stays off');
  append(el, 20);
  await frames();
  parent.hidden = false;
  await until(() => atEnd(el) && el.scrollTop > 0);
  await el.settled;
  eq([atEnd(el), st(el, 'following'), st(el, 'overflow')], [true, true, true], 'shown: at the end, following');
  parent.hidden = true;
  await frames();
  append(el, 5);
  await frames();
  eq(st(el, 'following'), true, 'hidden again: the state stays');
  parent.hidden = false;
  await until(() => atEnd(el));
  eq(atEnd(el), true, 'and at the end once shown');
});

await test('ui-list follow: under an ancestor transform and zoom 0.75 and 1.5 it stays at the end and never flips, frame by frame', async () => {
  const cases = [['transform:scale(0.5)', 'scale .5'], ['transform:rotate(7deg) scale(1.3)', 'rotate'], ['zoom:0.75', 'zoom .75'], ['zoom:1.5', 'zoom 1.5']];
  const all = await followers(cases.flatMap(([css, name]) => [10, 14, 22].map((f) => ({ f, name, style: `font-size:${f}px;width:300px;${css}`, seen: [] }))), rows(10, 'div', 'height:40px'));
  const probe = () => { for (const { el, seen } of all) seen.push([st(el, 'following'), atEnd(el)]); };
  for (let i = 0; i < 12; i++) {
    for (const { el, f } of all) append(el, 1 + (i % 3), 20 + f);
    for (let k = 0; k < 3; k++) { await new Promise((r) => requestAnimationFrame(r)); probe(); }
  }
  for (const { el } of all) await el.settled;
  probe();
  for (const { el, name, f, seen } of all) {
    const bad = seen.filter(([s, e]) => !s || !e);
    if (bad.length) throw new Error(`${name} at ${f}px: ${bad.length} of ${seen.length} frames not following at the end (scrollTop ${el.scrollTop} of ${el.scrollHeight - el.clientHeight})`);
  }
});

await test('ui-list follow: a sweep of sizes and zooms holds steady with no flip, frame by frame (WebKit rounds scroll metrics under zoom)', async () => {
  const all = await followers([0.5, 0.75, 0.8, 1, 1.25, 1.5, 2].flatMap((zoom) => [10, 11, 13, 14, 17, 22, 24].map((f) => ({ zoom, f, style: `font-size:${f}px;width:300px;zoom:${zoom}` }))), rows(8, 'div', 'height:3em'));
  for (let i = 0; i < 8; i++) {
    for (const { el, f } of all) append(el, 1, f * 3);
    for (let k = 0; k < 2; k++) {
      await new Promise((r) => requestAnimationFrame(r));
      for (const { el, zoom, f } of all) if (!st(el, 'following') || !atEnd(el)) throw new Error(`zoom ${zoom} at ${f}px: not following at the end (frame ${i}.${k}, scrollTop ${el.scrollTop} of ${el.scrollHeight - el.clientHeight})`);
    }
  }
  eq(all.length, 49, 'every zoom at every size');
});

// ---- follow in the nearest scrolling box (L-341, D164): a list that does not scroll itself follows its ancestor, the page by default ----
const pageEl = () => document.scrollingElement;
const pageEnd = () => pageEl().scrollTop >= pageEl().scrollHeight - pageEl().clientHeight - 1;
const pageMax = () => pageEl().scrollHeight - pageEl().clientHeight;
/** A following list with no max size in the page, tall enough that the page scrolls; `after` follows it in the flow. */
const pager = async (attrs = 'follow', n = 60, after = '') => {
  window.scrollTo(0, 0);
  const root = await mount(`<div class="scope" style="font-size:14px;width:300px"><ui-list ${attrs}>${rows(n, 'div', 'height:40px')}</ui-list>${after}</div>`);
  const el = root.firstElementChild;
  await el.settled; await frames();
  return el;
};
const resetPage = () => { document.documentElement.style.scrollBehavior = ''; document.documentElement.style.scrollPaddingBlockEnd = ''; document.body.style.paddingBottom = ''; window.scrollTo(0, 0); };

await test('ui-list follow in the page: 50 children added one task apart keep the document at its end; a scroll up stops it, End starts it, and the list never scrolled itself', async () => {
  try {
    const el = await pager();
    eq([pageMax() > 0, pageEnd(), st(el, 'following'), el.scrollTop, st(el, 'overflow')], [true, true, true, 0, false], 'at mount the page is at its end, the list does not scroll itself');
    document.documentElement.style.scrollBehavior = 'smooth';
    for (let i = 0; i < 50; i++) { append(el); await task(); if (!pageEnd()) throw new Error(`after append ${i + 1}: page scrollTop ${pageEl().scrollTop} of ${pageMax()}`); }
    await el.settled;
    eq([pageEnd(), st(el, 'following'), el.scrollTop], [true, true, 0], 'still at the end, following, under scroll-behavior: smooth too');
    document.documentElement.style.scrollBehavior = '';
    window.scrollBy(0, -200);
    await until(() => !st(el, 'following'));
    const kept = pageEl().scrollTop;
    append(el, 3);
    await el.settled; await frames();
    eq([pageEl().scrollTop, st(el, 'following')], [kept, false], 'a reader\'s scroll up: an append leaves the page where it is');
    window.focus(); document.body.focus();
    await press('End');
    await until(() => st(el, 'following'));
    append(el, 3);
    await el.settled; await frames();
    eq([pageEnd(), st(el, 'following')], [true, true], 'End: following again, at the end');
    window.scrollBy(0, -100);
    await until(() => !st(el, 'following'));
    window.scrollTo(0, pageMax());
    await until(() => st(el, 'following'));
    append(el, 2);
    await el.settled; await frames();
    eq(pageEnd(), true, 'a scroll back to the end starts it again');
    const plain = await pager('');
    const top = pageEl().scrollTop;
    append(plain, 5);
    await plain.settled; await frames();
    eq([pageEl().scrollTop, st(plain, 'following')], [top, false], 'without follow the page is left alone');
  } finally { resetPage(); }
});

await test('ui-list follow in the page: a one-frame reader\'s scroll and append is the reader\'s; focus inside stops it and it catches up when focus leaves', async () => {
  try {
    const el = await pager('follow', 60);
    window.scrollBy(0, -150);
    append(el, 2);
    await el.settled; await frames();
    eq([pageEnd(), st(el, 'following')], [false, false], 'the unseen scroll counts, the append does not pull it back');
    resetPage();
    const f = await pager('follow', 60);
    const button = document.createElement('ui-button'); button.textContent = 'Act'; f.append(button);
    await f.settled; await frames();
    eq(pageEnd(), true, 'at the end');
    button.focus({ preventScroll: true });
    await until(() => !st(f, 'following'));
    const top = pageEl().scrollTop;
    append(f, 4);
    await f.settled; await frames();
    eq([pageEl().scrollTop, document.activeElement === button, st(f, 'following')], [top, true, false], 'focus inside: no scroll, focus unmoved');
    button.blur();
    await until(() => pageEnd() && st(f, 'following'));
    eq([pageEnd(), st(f, 'following')], [true, true], 'focus out: it catches up');
  } finally { resetPage(); }
});

await test('ui-list follow in the page: with a sticky dock 120px tall after it and scroll-padding-block-end set, the last child ends above the dock after each append; a fixed dock with room in the page does too', async () => {
  try {
    document.documentElement.style.scrollPaddingBlockEnd = '120px';
    const dock = '<div id="dock" style="position:sticky;bottom:0;height:120px;background:gray">Dock</div>';
    const el = await pager('follow', 40, dock);
    const above = (what) => { const d = document.getElementById('dock').getBoundingClientRect().top, b = el.lastElementChild.getBoundingClientRect().bottom; if (!(b <= d + 0.5)) throw new Error(`${what}: the last child's bottom ${b} is below the dock's top ${d}`); };
    above('mount');
    for (let i = 0; i < 20; i++) { append(el); await task(); await el.settled; above(`sticky, after append ${i + 1}`); if (!pageEnd()) throw new Error('not at the end'); }
    resetPage();
    document.body.style.paddingBottom = '120px';
    const fixed = await pager('follow', 40, '<div id="dock" style="position:fixed;inset-inline:0;bottom:0;height:120px;background:gray">Dock</div>');
    const last = () => fixed.lastElementChild.getBoundingClientRect().bottom, top = () => document.getElementById('dock').getBoundingClientRect().top;
    for (let i = 0; i < 20; i++) { append(fixed); await task(); await fixed.settled; if (!(last() <= top() + 0.5)) throw new Error(`fixed, after append ${i + 1}: ${last()} below ${top()}`); }
  } finally { resetPage(); }
});

await test('ui-list follow in a scrolling ancestor: it follows that box, not the page, with the same guards; a list that scrolls itself keeps its own box', async () => {
  try {
    const root = await mount(`<div class="scope" style="font-size:14px;width:300px"><div id="box" style="overflow-y:auto;height:200px"><ui-list follow>${rows(10, 'div', 'height:40px')}</ui-list></div></div>`);
    const box = root.firstElementChild, el = box.firstElementChild;
    await el.settled; await frames();
    const end = () => box.scrollTop >= box.scrollHeight - box.clientHeight - 1;
    eq([end(), st(el, 'following'), el.scrollTop, pageEl().scrollTop], [true, true, 0, 0], 'at its end, the page untouched');
    for (let i = 0; i < 20; i++) { append(el); await task(); if (!end()) throw new Error(`after append ${i + 1}: the box is not at its end`); }
    box.scrollTop -= 80;
    await until(() => !st(el, 'following'));
    const kept = box.scrollTop;
    append(el, 2); await el.settled; await frames();
    eq([box.scrollTop, st(el, 'following')], [kept, false], 'a scroll away stops it');
    box.scrollTop = box.scrollHeight;
    await until(() => st(el, 'following'));
    append(el, 2); await el.settled; await frames();
    eq(end(), true, 'a scroll back starts it');
    const own = await follower();
    const outer = own.parentElement; outer.style.cssText += ';overflow-y:auto;height:500px';
    append(own, 5); await own.settled; await frames();
    eq([atEnd(own), outer.scrollTop], [true, 0], 'a list with its own max size scrolls itself and leaves its ancestor');
  } finally { resetPage(); }
});

await test('ui-list follow: two lists in one scrolling box each decide alone, from the one scroll', async () => {
  try {
    window.scrollTo(0, 0);
    const root = await mount(`<div class="scope" style="font-size:14px;width:300px"><ui-list follow>${rows(30, 'div', 'height:40px')}</ui-list><ui-list follow>${rows(10, 'div', 'height:40px')}<ui-button>Act</ui-button></ui-list></div>`);
    const [a, b] = root.children;
    await Promise.all([a.settled, b.settled]); await frames();
    eq([pageEnd(), st(a, 'following'), st(b, 'following')], [true, true, true], 'both following at the end');
    append(a, 3); append(b, 3);
    await a.settled; await b.settled; await frames();
    eq(pageEnd(), true, 'both appending: at the end');
    window.scrollBy(0, -200);
    await until(() => !st(a, 'following') && !st(b, 'following'));
    eq([st(a, 'following'), st(b, 'following')], [false, false], 'a reader\'s scroll away stops both');
    window.scrollTo(0, pageMax());
    await until(() => st(a, 'following') && st(b, 'following'));
    eq([st(a, 'following'), st(b, 'following')], [true, true], 'a scroll back starts both');
    b.lastElementChild.focus({ preventScroll: true });
    await until(() => !st(b, 'following'));
    eq(st(a, 'following'), true, 'focus inside one stops only that one');
    append(a, 3); await a.settled; await frames();
    eq(pageEnd(), true, 'the other still scrolls the shared box');
  } finally { resetPage(); }
});

await test('ui-list: --list-scrollbar-width, on the list or above it, is its scrollbar\'s width; auto by default; a horizontal list keeps its own hidden, and it still scrolls', async () => {
  const wrap = await mount(`<div class="scope"><ui-list id="a">${rows(2)}</ui-list><ui-list id="b" style="--list-scrollbar-width:thin;--list-max-size:60px">${rows(9)}</ui-list><ui-list orientation="horizontal" style="--list-scrollbar-width:thin">${rows(2)}</ui-list><i id="bar" style="scrollbar-width:thin"></i></div>`); // #bar: Playwright's Firefox hides every scrollbar by its own sheet, and reads none whatever is set
  const bars = () => [...wrap.querySelectorAll('ui-list')].map((l) => getComputedStyle(l).scrollbarWidth);
  const read = (id) => getComputedStyle(wrap.querySelector(id)).getPropertyValue('--_list-scrollbar-width').trim(); eq([read('#a'), read('#b')], ['auto', 'thin'], 'the value the rule reads, in every engine');
  const hides = getComputedStyle(wrap.querySelector('#bar')).scrollbarWidth === 'none', want = (list) => (hides ? list.map(() => 'none') : list);
  eq(bars(), want(['auto', 'thin', 'none']), 'default, thin, horizontal');
  wrap.style.setProperty('--list-scrollbar-width', 'thin'); eq(bars(), want(['thin', 'thin', 'none']), 'from an ancestor');
  const b = wrap.querySelector('#b'); await b.settled; b.focus(); await press('End'); eq(await until(() => b.scrollTop > 0), true, 'a thin list scrolls');
});
