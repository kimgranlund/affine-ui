import { settled } from '../core/signals.js';
import { eq, test, form, data, key, mount, px, iconSizes, r2, drive, mid } from './harness.js';

await test('ui-checkbox and ui-switch: one base, click and keyboard, value only when on', async () => {
  const f = await form('<ui-checkbox name="updates" required>Email me</ui-checkbox><ui-switch name="public" value="yes" checked>Public</ui-switch>');
  const box = f.querySelector('ui-checkbox'), sw = f.querySelector('ui-switch');
  eq([data(f), f.checkValidity(), box.internals.role, sw.internals.role, box.tabIndex], [{ public: 'yes' }, false, 'checkbox', 'switch', 0], 'first');
  eq([box.firstElementChild.getAttribute('data-part'), box.lastChild.textContent, sw.firstElementChild.getAttribute('data-part'), box.shadowRoot], ['mark', 'Email me', 'track', null], 'the mark is created before the author\'s label');
  let changes = 0; f.addEventListener('change', () => changes++);
  box.click();
  key(sw, 'Enter');
  await settled();
  eq([data(f), f.checkValidity(), box.matches(':state(checked)'), sw.internals.ariaChecked, changes], [{ updates: 'on' }, true, true, 'false', 2], 'toggled');
  key(box, 'Enter'); key(sw, ' ');
  await settled();
  eq([box.checked, sw.checked, changes], [true, true, 3], 'Enter leaves a checkbox alone; Space toggles');
  f.reset();
  eq([box.checked, sw.checked], [false, true], 'reset');
  box.disabled = true; await settled(); box.click();
  eq([box.checked, box.tabIndex, box.internals.ariaDisabled], [false, -1, 'true'], 'disabled');
});

// ---- size: the mark is an icon's drawing (tokens/small: --small-mark-sm, --small-mark-md, --mark are --control-icon-sm, --control-icon-md, --control-icon-lg) ----

await test('ui-checkbox: size sm, md and lg draw the mark at the icon sizes at 10, 14 and 22px; md, the button\'s md icon, is what no attribute gives; the row stays one slot', async () => {
  for (const F of [10, 14, 22]) {
    const icon = await iconSizes(F);
    eq([icon.sm, icon.md, icon.lg, icon.slot], [F, 1.5 * F - 4, 2 * F - 8, 2 * F - 8], `${F}px: the icon tokens are F, 1.5F − 4 and 2F − 8`);
    const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-checkbox size="sm" checked aria-label="x"></ui-checkbox><ui-checkbox checked aria-label="x"></ui-checkbox><ui-checkbox size="md" checked aria-label="x"></ui-checkbox><ui-checkbox size="lg" checked aria-label="x"></ui-checkbox></div>`);
    const got = [...row.children].map((el) => {
      const mark = el.querySelector('[data-part="mark"]'), r = mark.getBoundingClientRect();
      return [r2(r.width), r2(r.height), px(mark, 'marginTop'), px(mark, 'borderTopLeftRadius'), r2(mark.querySelector('svg').getBoundingClientRect().width), r2(el.getBoundingClientRect().height)];
    });
    const want = (m) => [m, m, r2((icon.slot - m) / 2), r2(m / 4), m - 4, icon.slot];
    eq(got, [want(icon.sm), want(icon.md), want(icon.md), want(icon.lg)], `${F}px: box, margin, corner (a quarter of the mark), tick (mark − 4 borders) and row, for sm, none, md and lg`);
  }
});

await test('ui-checkbox: the tick is Phosphor\'s bold check, as the select\'s chevron is its bold caret-up-down', async () => {
  const box = await mount('<ui-checkbox checked aria-label="x"></ui-checkbox>');
  const d = box.querySelector('[data-part="mark"] path').getAttribute('d');
  eq([d.startsWith('M232.49,80.49l-128,128a12,12'), d.includes('8,8,0')], [true, false], 'the bold drawing (12-unit corners), not the regular one (8-unit): ' + d);
});

// L-025: a click whose target is a link, a button or another control inside the label is that element's, not the toggle's.
await test('ui-checkbox and ui-switch: a click on a link, a button or a kit control inside does not toggle and is not prevented; a click on the label text or the mark still toggles', async () => {
  const f = await form('<ui-checkbox name="t" id="box">I agree to the <a href="#l025-terms" id="ln"><span id="deep">terms</span></a> <button type="button" id="bt">?</button> <ui-button id="ub">More</ui-button> <ui-input id="ui" aria-label="Note" value="x"></ui-input></ui-checkbox>'
    + '<ui-switch name="s" id="sw">Sync <a href="#l025-sync" id="ln2">help</a></ui-switch>');
  const $ = (id) => f.querySelector('#' + id), box = $('box'), sw = $('sw');
  /** Each click as it reached the document: its target and whether anyone prevented it. The link's own navigation is prevented here, after. */
  const heard = [];
  const hear = (e) => { heard.push([e.target.id, e.defaultPrevented]); e.preventDefault(); };
  document.addEventListener('click', hear);
  let changes = 0; f.addEventListener('change', () => changes++);
  try {
    for (const id of ['ln', 'deep', 'bt', 'ub', 'ui', 'ln2']) $(id).click();
    await settled();
    eq([box.checked, sw.checked, changes, heard], [false, false, 0, [['ln', false], ['deep', false], ['bt', false], ['ub', false], ['ui', false], ['ln2', false]]], 'a link, the text in it, a native button, a ui-button, a ui-input\'s own box: each its own click, unprevented, and nothing toggles');
    box.click(); sw.click();
    await settled();
    eq([box.checked, sw.checked, changes], [true, true, 2], 'a click on the element itself (its text) toggles');
    box.querySelector(':scope > [data-part="mark"]').click(); sw.querySelector(':scope > [data-part="track"]').click();
    await settled();
    eq([box.checked, sw.checked, changes], [false, false, 4], 'a click on the mark or the track toggles');
  } finally { document.removeEventListener('click', hear); }
});

// L-027: each entry of the click filter, held alone by a trusted click on an element only it matches (none is a kit form control or
// inside another match); a plain span and contenteditable="false" are the label's own text and toggle.
await test('ui-checkbox: a trusted click on each kind of interactive element inside does not toggle; on a plain span or contenteditable="false" it does', async () => {
  const gif = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const inner = {
    'a[href]': '<a href="#l027-a" id="x">link</a>',
    'area[href]': `<img src="${gif}" width="24" height="24" alt="" usemap="#l027-map"><map name="l027-map"><area id="x" shape="rect" coords="0,0,24,24" href="#l027-area" alt="area"></map>`,
    button: '<button type="button" id="x">b</button>',
    input: '<input id="x" aria-label="i" size="4">',
    select: '<select id="x" size="2" aria-label="s"><option>1</option><option>2</option></select>',
    textarea: '<textarea id="x" aria-label="t" rows="1" cols="4"></textarea>',
    summary: '<details><summary id="x">more</summary></details>',
    '[tabindex]': '<span tabindex="-1" id="x">tab</span>',
    '[contenteditable]': '<span contenteditable="true" id="x">edit</span>',
    plain: '<span id="x">plain</span>',
    'contenteditable="false"': '<span contenteditable="false" id="x">fixed</span>',
  };
  const names = Object.keys(inner);
  const f = await form(names.map((n, i) => `<div><ui-checkbox name="c${i}">Agree ${inner[n].replace(/id="x"/, `id="x${i}"`).replace(/l027-map/g, `l027-map${i}`)}</ui-checkbox></div>`).join(''));
  const hear = (e) => e.preventDefault();
  document.addEventListener('click', hear);
  try {
    const target = (i) => (names[i] === 'area[href]' ? f.querySelector(`[usemap="#l027-map${i}"]`) : f.querySelector(`#x${i}`));
    for (let i = 0; i < names.length; i++) { await drive([{ click: mid(target(i)) }]); await settled(); }
    const boxes = [...f.querySelectorAll('ui-checkbox')];
    eq(Object.fromEntries(names.map((n, i) => [n, boxes[i].checked])), Object.fromEntries(names.map((n) => [n, n === 'plain' || n === 'contenteditable="false"'])), 'each interactive kind keeps its click, the label text toggles');
  } finally { document.removeEventListener('click', hear); }
});

// L-515: a link in the label is the page's own link: a tab stop after the box, followed by a click or Enter, and the box neither toggles nor looks as if it would.
await test('ui-checkbox: a link in its label is a tab stop after the box; a trusted click or Enter follows it, Space leaves the box alone, and a disabled box still lets it be clicked', async () => {
  const f = await form('<button type="button" id="l513-before">before</button><ui-checkbox name="terms" id="box">I agree to the <a href="#l513-terms" id="ln">terms</a></ui-checkbox>');
  const box = f.querySelector('#box'), ln = f.querySelector('#ln'), start = location.href;
  let changes = 0; f.addEventListener('change', () => changes++);
  try {
    const tab = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Firefox/.test(navigator.userAgent) ? 'Alt+Tab' : 'Tab'; // Safari's default on macOS: plain Tab skips links, Option+Tab reaches them
    f.querySelector('#l513-before').focus();
    await drive([{ press: tab }]);
    const first = document.activeElement?.id;
    await drive([{ press: tab }]);
    eq([first, document.activeElement?.id], ['box', 'ln'], 'Tab reaches the box, then the link in its label');
    await drive([{ press: 'Enter' }]); await settled();
    eq([location.hash, box.checked, changes], ['#l513-terms', false, 0], 'Enter on the link follows it and does not toggle');
    history.replaceState(null, '', start);
    ln.focus(); await drive([{ press: ' ' }]); await settled();
    eq([box.checked, changes], [false, 0], 'Space on the link does not toggle the box');
    await drive([{ click: mid(ln) }]); await settled();
    eq([location.hash, box.checked, changes], ['#l513-terms', false, 0], 'a click on the link follows it and does not toggle');
    history.replaceState(null, '', start);
    box.focus(); await drive([{ press: ' ' }]); await settled();
    eq([box.checked, changes], [true, 1], 'Space on the box still toggles it');
    box.disabled = true; await settled();
    await drive([{ click: mid(ln) }]); await settled();
    eq([location.hash, box.checked, changes], ['#l513-terms', true, 1], 'disabled, the box takes no click but the link in it is still followed by one');
  } finally { history.replaceState(null, '', start); }
});

await test('ui-checkbox: under the pointer or held on a link in its label the mark keeps its rest ground; on the label text it takes the hover and press grounds', async () => {
  const f = await form('<ui-checkbox name="terms" id="box">I agree to the <a href="#l513-look" id="ln">terms</a></ui-checkbox><ui-checkbox name="on" id="on" checked>Keep <a href="#l513-look2" id="ln2">this</a></ui-checkbox>');
  const hear = (e) => e.preventDefault();
  document.addEventListener('click', hear);
  try {
    const ground = (id) => getComputedStyle(f.querySelector(`#${id} > [data-part="mark"]`)).backgroundColor;
    await drive([{ move: [0, 0] }]); await settled();
    const rest = [ground('box'), ground('on')];
    const text = (id) => { const b = f.querySelector(`#${id} > [data-part="mark"]`).getBoundingClientRect(); return [Math.round(b.right + 4), Math.round(b.top + b.height / 2)]; };
    const looks = {};
    for (const [id, link] of [['box', 'ln'], ['on', 'ln2']]) {
      await drive([{ move: mid(f.querySelector(`#${link}`)) }]); await settled();
      const overLink = ground(id);
      await drive([{ down: mid(f.querySelector(`#${link}`)) }]); await settled();
      const heldLink = ground(id);
      await drive([{ release: true }, { move: text(id) }]); await settled();
      const overText = ground(id);
      await drive([{ move: [0, 0] }]); await settled();
      looks[id] = [overLink, heldLink, overText !== ground(id)];
    }
    eq(looks, { box: [rest[0], rest[0], true], on: [rest[1], rest[1], true] }, 'on the link the mark is at rest, unchecked and checked; on the text it changes');
  } finally { document.removeEventListener('click', hear); await drive([{ move: [0, 0] }]); }
});

// ---- indeterminate: some of what the box stands for is on ----

const ICON = (box) => box.querySelector('[data-part="mark"] path').getAttribute('d').slice(0, 8);
const mixed = (box) => [box.checked, box.indeterminate, box.internals.ariaChecked, box.matches(':state(indeterminate)')];

await test('ui-checkbox indeterminate: it reads as mixed and draws a dash on the accent ground, and the value and validity stay those of checked', async () => {
  const f = await form('<ui-checkbox name="all" indeterminate>All</ui-checkbox><ui-checkbox name="both" checked indeterminate>Both</ui-checkbox><ui-checkbox name="on" checked>On</ui-checkbox><ui-checkbox name="must" indeterminate required>Must</ui-checkbox>');
  await settled();
  const [all, both, on, must] = f.querySelectorAll('ui-checkbox');
  const ground = (box) => getComputedStyle(box.querySelector('[data-part="mark"]')).backgroundColor;
  eq([mixed(all), mixed(both), mixed(on)], [[false, true, 'mixed', true], [true, true, 'mixed', true], [true, false, 'true', false]], 'checked, indeterminate, aria-checked and the state');
  eq([ICON(all) === ICON(both), ICON(all) === ICON(on), ground(all) === ground(on), ground(both) === ground(on)], [true, false, true, true], 'a dash, not a tick, on the ground of a checked box');
  eq([data(f), must.validity.valueMissing], [{ both: 'on', on: 'on' }, true], 'the form reads checked alone, as a native check box does');
  all.indeterminate = false; on.indeterminate = true;
  await settled();
  eq([mixed(all), mixed(on), ICON(all) === ICON(on)], [[false, false, 'false', false], [true, true, 'mixed', true], false], 'a script sets and clears it');
  f.remove();
});

await test('ui-checkbox indeterminate: a press or an action ends it and flips checked, with one input and one change; a refused one leaves it; a reset brings it back', async () => {
  const f = await form('<ui-checkbox name="a" indeterminate>A</ui-checkbox><ui-checkbox name="b" checked indeterminate>B</ui-checkbox>');
  await settled();
  const [a, b] = f.querySelectorAll('ui-checkbox');
  const heard = [];
  for (const type of ['beforechange', 'input', 'change']) f.addEventListener(type, (e) => heard.push([type, e.target.checked, e.target.indeterminate]));
  const refuse = (e) => e.preventDefault();
  a.addEventListener('beforechange', refuse);
  a.click(); a.setChecked(true);
  await settled();
  eq([mixed(a), heard.filter(([type]) => type !== 'beforechange')], [[false, true, 'mixed', true], []], 'refused: still mixed, nothing announced');
  a.removeEventListener('beforechange', refuse); heard.length = 0;
  await drive([{ click: mid(a) }]);
  key(b, ' ');
  await settled();
  eq([mixed(a), mixed(b)], [[true, false, 'true', false], [false, false, 'false', false]], 'a click checks the one, Space clears the other');
  eq(heard, [['beforechange', false, true], ['input', true, false], ['change', true, false], ['beforechange', true, true], ['input', false, false], ['change', false, false]], 'a listener reads both as they are then');
  f.reset();
  await settled();
  eq([mixed(a), mixed(b)], [[false, true, 'mixed', true], [true, true, 'mixed', true]], 'reset: as the page wrote them');
  heard.length = 0;
  eq([a.setChecked(false), mixed(a).slice(0, 2), b.toggle(), mixed(b).slice(0, 2), a.setChecked(false)], [true, [false, false], true, [false, false], false], 'setChecked to the value it has ends the mixed state; a second call changes nothing');
  eq(heard.map(([type]) => type), ['beforechange', 'input', 'change'], 'only the toggle changed a value');
  a.indeterminate = true; a.disabled = true;
  await settled();
  eq([a.setChecked(false), a.indeterminate], [false, true], 'disabled: an action leaves it');
});
