import { signal, settled } from '../core/signals.js';
import { html, render, repeat } from '../core/html.js';
import { icons } from './icons.js';
import { stage, pageSheets, eq, test, mount, px, soon, drive, form, data, key, color, mid, listOf, press, selectKit, wait, until, shape, typed, task, mirrored, fastTypeahead, typeaheadExpired } from './harness.js';

const frames2 = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

const optionsOf = (box) => [...box.querySelectorAll('ui-option')];

const isOpen = (box) => listOf(box).matches(':popover-open');

const textLeft = (el) => { const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = walker.nextNode())) if (n.nodeValue.trim()) { const r = document.createRange(); r.selectNodeContents(n); return Math.round(r.getBoundingClientRect().left * 100) / 100; } return null; };

await test('ui-select: the element is the combobox; a pick submits, fires input and change, and a reset, a fieldset and the first-option rule follow', async () => {
  const f = await form('<fieldset><ui-select name="env" required placeholder="Choose"><div data-part="list"><ui-option value="dev">Dev</ui-option><ui-option value="prod">Prod</ui-option></div></ui-select></fieldset>');
  const box = f.querySelector('ui-select'), list = listOf(box), valuePart = box.querySelector(':scope > [data-part="value"]'), chevron = box.querySelector(':scope > [data-part="chevron"]');
  const [dev, prod] = optionsOf(box);
  const border = () => getComputedStyle(box).borderTopColor;
  box.scrollIntoView();
  await settled();
  eq([box.internals.role, box.tabIndex, box.children.length, box.lastElementChild === chevron, box.querySelector('select')], ['combobox', 0, 3, true, null], 'first: the element is the combobox with a tab stop; a list, a value and a chevron; no native select');
  eq([box.getAttribute('aria-haspopup'), box.getAttribute('aria-expanded'), box.getAttribute('aria-controls') === list.id && list.id !== '', list.getAttribute('role'), list.getAttribute('popover'), isOpen(box), getComputedStyle(list).display], ['listbox', 'false', true, 'listbox', 'manual', false, 'none'], 'closed: the pointers to the list, and the list hidden');
  eq([chevron.hasAttribute('data-created'), chevron.getAttribute('aria-hidden'), chevron.querySelector('path').getAttribute('d') === icons['caret-up-down']], [true, 'true', true], 'a created chevron with the caret-up-down glyph');
  eq([dev.internals.role, dev.id !== '', dev.internals.ariaSelected, prod.internals.ariaSelected], ['option', true, 'false', 'false'], 'options: role, an id, nothing selected');
  eq([data(f), box.value, valuePart.textContent, box.matches(':state(placeholder)'), box.validity.valueMissing, f.checkValidity(), getComputedStyle(valuePart).color === color('var(--color-faint)')], [{ env: '' }, '', 'Choose', true, true, false, true], 'the placeholder is shown, faint, and the value is missing');
  f.requestSubmit();
  await settled();
  eq([box.matches(':state(user-invalid)'), border() === color('var(--color-critical)')], [true, true], 'shown after a failed submit');
  const log = [];
  for (const type of ['input', 'change']) box.addEventListener(type, (e) => log.push(`${type}:${e.target === box}:${box.value}:${data(f).env}`));
  await drive([{ click: mid(box) }]);
  await settled();
  eq([isOpen(box), box.matches(':state(open)'), box.getAttribute('aria-expanded'), log], [true, true, 'true', []], 'a press opens the list and picks nothing');
  eq([prod.matches(':state(selected)')], [false], 'nothing selected before the pick');
  await drive([{ click: mid(prod) }]);
  await settled();
  await drive([{ move: [0, 0] }]); // the pointer off the box, which draws the hovered border under it (L-058)
  eq([log, isOpen(box), box.getAttribute('aria-expanded'), data(f), box.value, valuePart.textContent, box.matches(':state(placeholder)'), f.checkValidity(), border() === 'rgba(0, 0, 0, 0)', document.activeElement === box], [['input:true:prod:prod', 'change:true:prod:prod'], false, 'false', { env: 'prod' }, 'prod', 'Prod', false, true, true, true], 'a click on an option picks it, closes the list, fires input then change on the element, and the form follows');
  eq([prod.internals.ariaSelected, dev.internals.ariaSelected, prod.matches(':state(selected)'), dev.matches(':state(selected)'), getComputedStyle(valuePart).color === color('var(--color-ink)')], [ 'true', 'false', true, false, true], 'the option is selected, the text is ink');
  await drive([{ click: mid(box) }]);
  await drive([{ click: mid(prod) }]);
  await settled();
  eq([log.length, isOpen(box), box.value], [2, false, 'prod'], 'picking the chosen option again closes and fires nothing');
  f.reset();
  await soon();
  eq([data(f), valuePart.textContent, box.matches(':state(placeholder)'), box.matches(':state(user-invalid)')], [{ env: '' }, 'Choose', true, false], 'a reset returns to the placeholder');
  box.value = 'dev';
  await soon();
  eq([data(f), valuePart.textContent, log.length], [{ env: 'dev' }, 'Dev', 2], 'a script write sets the value and fires nothing');
  // The fieldset: the opposite state first.
  box.blur();
  eq([box.matches(':state(disabled)'), box.tabIndex, isOpen(box)], [false, 0, false], 'enabled and closed first');
  f.querySelector('fieldset').disabled = true;
  await soon();
  eq([box.matches(':state(disabled)'), box.tabIndex, getComputedStyle(box).opacity, data(f)], [true, -1, '0.45', {}], 'fieldset disabled: not submitted, out of the tab order');
  log.length = 0;
  await drive([{ click: mid(box) }]);
  await settled();
  eq([isOpen(box), document.activeElement === box, log], [false, false, []], 'a press on a disabled select neither opens it nor takes focus');
  box.focus();
  await drive([{ press: 'Enter' }, { press: ' ' }]);
  await settled();
  eq([isOpen(box), box.open], [false, false], 'a key does nothing');
  box.open = true;
  eq(isOpen(box), false, 'nor does the open property');
  f.querySelector('fieldset').disabled = false;
  await soon();
  eq([box.tabIndex, data(f)], [0, { env: 'dev' }], 'enabled again');
  // A disabled select ignores events a page sends it: it keeps focus away from a press, and opens on no key or pointer.
  box.disabled = true;
  await soon();
  const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  box.dispatchEvent(down);
  box.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, isPrimary: true }));
  const kept = ['Enter', ' ', 'Escape'].map((k) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }); box.dispatchEvent(e); return e.defaultPrevented; });
  eq([down.defaultPrevented, isOpen(box), kept], [true, false, [false, false, false]], 'disabled: a press keeps focus away and opens nothing, and nor does a key');
  box.disabled = false;
  await soon();
  eq([box.matches(':state(disabled)'), isOpen(box)], [false, false], 'enabled and closed again');
  // Disabled while open closes it.
  await drive([{ click: mid(box) }]);
  eq(isOpen(box), true, 'open before it is disabled');
  box.disabled = true;
  await soon();
  eq([isOpen(box), box.getAttribute('aria-expanded')], [false, 'false'], 'disabling closes the list');
  box.disabled = false;
  await soon();
  eq(isOpen(box), false, 'enabling does not open it again');
});

await test('ui-select: the value rule: the first enabled option, the value attribute, the placeholder; options that come, go or change', async () => {
  const f = await form('<ui-select id="a" name="a"><div data-part="list"><ui-option value="x" disabled>X</ui-option><ui-option value="y">Why</ui-option><ui-option value="z">Zed</ui-option></div></ui-select><ui-select id="b" name="b" value="z"><div data-part="list"><ui-option value="y">Why</ui-option><ui-option value="z">Zed</ui-option></div></ui-select><ui-select id="c" name="c" placeholder="None"><div data-part="list"><ui-option value="y">Why</ui-option></div></ui-select><ui-select id="d" name="d" required><div data-part="list"></div></ui-select>');
  const q = (id) => f.querySelector('#' + id), text = (id) => q(id).querySelector(':scope > [data-part="value"]').textContent;
  eq([data(f), text('a'), text('b'), text('c'), q('d').validity.valueMissing], [{ a: 'y', b: 'z', c: '', d: '' }, 'Why', 'Zed', 'None', true], 'first: no attribute and no placeholder takes the first enabled option; an attribute and a placeholder win');
  q('a').querySelector('ui-option[disabled]').disabled = false;
  await soon();
  eq([q('a').value, text('a'), data(f).a], ['y', 'Why', 'y'], 'enabling an option before the chosen one changes nothing: the first-option default was settled on y');
  q('a').querySelector('ui-option').disabled = true;
  q('a').value = 'z'; await soon();
  q('a').querySelector('ui-option:nth-child(3)').textContent = 'Zed 2';
  await soon();
  eq([text('a'), q('a').value], ['Zed 2', 'z'], 'relabelling the chosen option changes the text');
  q('a').querySelector('ui-option:nth-child(3)').remove();
  await soon();
  eq([text('a'), q('a').value], ['Why', 'y'], 'removing the chosen option: the value names an option again, the first enabled one (x is disabled)');
  // an option that arrives later, and one made by script
  const late = document.createElement('ui-option'); late.value = 'q'; late.textContent = 'Queue';
  q('d').querySelector('[data-part="list"]').append(late);
  await soon();
  eq([q('d').value, text('d'), q('d').validity.valueMissing, data(f).d], ['q', 'Queue', false, 'q'], 'an option added later becomes the first enabled one, and the missing value is met');
  const g = document.createElement('ui-select');
  g.innerHTML = '<div data-part="list"><ui-option value="m">Em</ui-option></div>';
  f.append(g);
  await soon();
  eq([g.value, g.querySelector('[data-part="value"]').textContent], ['m', 'Em'], 'a select made by script reads its options');
});

await test('ui-select: named and described by its ui-field in every layout, and the field shows its error', async () => {
  const f = await form('<ui-field-group layout="hidden"><ui-field label="Region" id="r"><ui-select name="region"><div data-part="list"><ui-option value="x">X</ui-option><ui-option value="y">Y</ui-option></div></ui-select></ui-field></ui-field-group><ui-field label="Zone" help="Where it runs." layout="stacked" id="z"><ui-select name="zone" required placeholder="Choose"><div data-part="list"><ui-option value="a">A</ui-option></div></ui-select></ui-field><label for="own">Own</label><ui-select id="own" name="own"><div data-part="list"><ui-option value="o">O</ui-option></div></ui-select>');
  await soon();
  const r = f.querySelector('#r'), z = f.querySelector('#z');
  const part = (field, name) => field.querySelector(`:scope > [data-part="${name}"]`);
  const rs = r.querySelector('ui-select'), zs = z.querySelector('ui-select');
  eq([rs.getAttribute('aria-labelledby') === part(r, 'label').id, zs.getAttribute('aria-labelledby') === part(z, 'label').id, rs.labels[0] === part(r, 'label'), zs.labels[0] === part(z, 'label')], [true, true, true, true], 'the field names each select');
  eq([part(r, 'label').getBoundingClientRect().width <= 1, zs.getAttribute('aria-describedby') === part(z, 'help').id], [true, true], 'hidden: clipped but still naming; stacked: described by the help');
  eq([f.querySelector('#own').labels[0].textContent, f.querySelector('#own').labels.length], ['Own', 1], 'a label for the id names it: the element is labelable');
  f.requestSubmit();
  await soon();
  eq([z.matches(':state(invalid)'), part(z, 'help').textContent.length > 0, part(z, 'help').textContent !== 'Where it runs.'], [true, true, true], 'after a failed submit the help shows the message');
  zs.value = 'a';
  await soon();
  eq([part(z, 'help').textContent, z.matches(':state(invalid)')], ['Where it runs.', false], 'fixed');
});

await test('ui-select: the list opens under the box one margin away, with control-height rows, one margin of padding and the control\'s corner; a click picks, Escape closes, a press outside closes and picks nothing; fieldset disabled', async () => {
  const opts = (n) => Array.from({ length: n }, (_, i) => `<ui-option value="v${i}">Option ${i}</ui-option>`).join('');
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:20px"><form id="f"><fieldset id="fs"><ui-select id="s" name="s" aria-label="S"><div data-part="list">${opts(3)}</div></ui-select><ui-select id="long" name="long" aria-label="L"><ui-icon name="house"></ui-icon><div data-part="list">${opts(12)}<ui-option value="w" disabled>Wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide wide</ui-option></div></ui-select></fieldset></form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s'), long = row.querySelector('#long'), fs = row.querySelector('#fs');
  const r2 = (v) => Math.round(v * 100) / 100, rect = (el) => el.getBoundingClientRect();
  const submits = []; f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
  const keys = []; stage.addEventListener('keydown', (e) => keys.push([e.key, e.defaultPrevented]));
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.id}:${e.target.value}`));
  s.scrollIntoView(); await settled();
  eq([isOpen(s), getComputedStyle(listOf(s)).display], [false, 'none'], 'first: closed, and the list takes no room');
  await drive([{ click: mid(s) }]);
  await settled();
  const list = listOf(s), [o0, o1, o2] = optionsOf(s), box = rect(s), l = rect(list), cs = getComputedStyle(list);
  eq([isOpen(s), list.getBoundingClientRect().top >= s.getBoundingClientRect().bottom], [true, true], 'open below the box');
  eq(r2(l.top - box.bottom), 5, 'the gap from box to list is one margin');
  eq([r2(l.left - box.left), r2(l.width), r2(l.height)], [0, r2(box.width), 100], 'as wide as the box and aligned to it; three rows and the paddings and borders: 90 + 8 + 2');
  eq([rect(o0).height, rect(o1).height, rect(o2).height, r2(rect(o0).top - l.top), r2(rect(o0).left - l.left), r2(l.right - rect(o0).right)], [30, 30, 30, 5, 5, 5], 'rows are a control tall inside the border and one margin of padding');
  eq([cs.borderTopWidth, cs.borderTopStyle, cs.borderTopColor === color('var(--color-edge)'), cs.boxShadow, cs.borderTopLeftRadius, getComputedStyle(o0).borderTopLeftRadius], ['1px', 'solid', true, 'none', '8px', '5px'], 'a border, no shadow, the control\'s corner, rows at the nested radius');
  eq(r2(textLeft(o0) - textLeft(s.querySelector('[data-part="value"]'))), 0, 'option text sits on the box\'s text line: 2M from the list\'s edge less its inset and border, the row\'s end one margin (D112)');
  eq([s.getAttribute('aria-activedescendant') === o0.id, o0.matches(':state(active)'), o0.matches(':state(selected)')], [true, true, true], 'the list opens with the chosen option active, and named by aria-activedescendant');
  await drive([{ move: mid(o2) }]);
  await settled();
  eq([s.getAttribute('aria-activedescendant') === o2.id, o2.matches(':state(active)'), o0.matches(':state(active)'), getComputedStyle(o2).backgroundColor === color('var(--color-tint)'), getComputedStyle(o0).fontWeight, getComputedStyle(o2).fontWeight], [true, true, false, true, '500', '400'], 'the pointer makes an option active (tint, named by aria-activedescendant); the selected one is weight 500');
  // Escape: closes without a pick, and is stopped only when the list was open.
  s.focus();
  keys.length = 0;
  await press('Escape');
  eq([isOpen(s), keys, s.value, log, s.getAttribute('aria-activedescendant')], [false, [], 'v0', [], null], 'Escape closes without a pick, and is kept from the page (it never reaches the stage)');
  keys.length = 0;
  await press('Escape');
  eq(keys, [['Escape', false]], 'Escape on a closed select goes on to the page');
  // Enter and Space open the closed box and do not submit.
  keys.length = 0;
  await press('Enter');
  eq([isOpen(s), submits.length, keys], [true, 0, [['Enter', true]]], 'Enter on the closed box opens the list, is kept from the form and does not submit');
  keys.length = 0;
  await press('Escape', ' ');
  eq([isOpen(s), submits.length, keys], [true, 0, [[' ', true]]], 'Space opens it too, and does not scroll the page');
  // Enter with the list open picks the active option.
  await drive([{ move: mid(o1) }]);
  await press('Enter');
  eq([isOpen(s), s.value, log, submits.length], [false, 'v1', ['input:s:v1', 'change:s:v1'], 0], 'Enter on the open list picks the active option');
  // A press outside closes and picks nothing.
  await drive([{ click: mid(s) }]);
  eq(isOpen(s), true, 'open before the outside press');
  log.length = 0;
  await drive([{ click: [3, 3] }]);
  await settled();
  eq([isOpen(s), s.value, log], [false, 'v1', []], 'a press outside closes it and picks nothing');
  // A press on the box closes it again; a click on a disabled option does nothing.
  await drive([{ click: mid(s) }, { click: mid(s) }]);
  await settled();
  eq(isOpen(s), false, 'a second press on the box closes the list');
  // The long list: 8 rows and a scroll, the widest option, a disabled option.
  long.scrollIntoView(); await settled();
  await drive([{ click: mid(long) }]);
  await settled();
  const ll = listOf(long), lr = rect(ll), lbox = rect(long);
  eq([r2(lr.height), ll.scrollHeight > ll.clientHeight, getComputedStyle(ll).overflowY], [250, true, 'auto'], 'eight rows plus the paddings, then it scrolls');
  eq([lr.width > lbox.width, lr.width <= document.documentElement.clientWidth], [true, true], 'it grows to the widest option, within the viewport');
  const wide = optionsOf(long).at(-1);
  eq([getComputedStyle(wide).color === color('var(--color-disabled)'), wide.internals.ariaDisabled, wide.matches(':state(disabled)')], [true, 'true', true], 'a disabled option is disabled-coloured');
  wide.scrollIntoView({ block: 'nearest' });
  await drive([{ click: mid(wide) }]);
  await settled();
  eq([isOpen(long), long.value], [true, 'v0'], 'a click on a disabled option picks nothing and keeps the list open');
  await drive([{ click: [3, 3] }]);
  await settled();
  eq(isOpen(long), false, 'closed');
  // fieldset disabled while open closes it; a press then does nothing.
  await drive([{ click: mid(s) }]);
  eq(isOpen(s), true, 'open before the fieldset is disabled');
  fs.disabled = true;
  await soon();
  eq([isOpen(s), s.matches(':state(disabled)')], [false, true], 'a disabled fieldset closes it');
  log.length = 0;
  await drive([{ click: mid(s) }]);
  await settled();
  eq([isOpen(s), log], [false, []], 'a press does nothing');
  fs.disabled = false;
  await soon();
});

await test('ui-select: the open list stays with the box in a scrolled container, and everything it started stops when it closes', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><div id="box" style="height:200px;width:300px;overflow:auto"><div style="height:600px;padding-top:50px"><ui-select id="s" aria-label="S"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></div></div>');
  const box = row.querySelector('#box'), s = row.querySelector('#s'), list = listOf(s);
  box.scrollIntoView(); await settled();
  await drive([{ click: mid(s) }]);
  await settled();
  const gap = () => Math.round(list.getBoundingClientRect().top - s.getBoundingClientRect().bottom);
  eq([isOpen(s), gap()], [true, 5], 'open under the box');
  box.scrollTop = 20;
  await frames2();
  eq([gap(), Math.round(list.getBoundingClientRect().left - s.getBoundingClientRect().left)], [5, 0], 'a scroll in the container moves the list with the box');
  await drive([{ click: [3, 3] }]);
  await settled();
  eq(isOpen(s), false, 'closed by an outside press');
  box.scrollTop = 0;
  await frames2();
  window.dispatchEvent(new Event('resize'));
  eq([isOpen(s), list.style.getPropertyValue('position-anchor'), s.style.getPropertyValue('anchor-name')], [false, '', ''], 'closed: a scroll and a resize leave it closed, and the anchor is released');
  // disconnect while open: the browser hides the list; that nothing is left listening is measured in "ui-select: open is whether the list is showing"
  await drive([{ click: mid(s) }]);
  eq(isOpen(s), true, 'open again');
  const parent = s.parentElement;
  s.remove();
  await soon();
  eq(list.matches(':popover-open'), false, 'removing the select while open hides the list');
  parent.append(s);
  await soon();
  eq([isOpen(s), s.getAttribute('aria-expanded')], [false, 'false'], 'reconnected closed');
});

const activeOf = (box) => optionsOf(box).find((o) => o.id === box.getAttribute('aria-activedescendant'))?.value ?? null;

await test('ui-select keys: open, move, skip a disabled option, pick, cancel', async () => {
  const errors = []; const onError = (e) => errors.push(e.message); window.addEventListener('error', onError);
  try {
    const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f"><fieldset id="fs">${selectKit('s', 'S', [['a', 'Alpha'], ['b', 'Bravo'], ['c', 'Charlie', 1], ['d', 'Delta'], ['e', 'Echo'], ['f', 'Foxtrot', 1]], 'value="b"')}${selectKit('edge', 'Edge', [['x', 'X', 1], ['y', 'Y'], ['z', 'Z'], ['w', 'W', 1]], 'value="z"')}${selectKit('none', 'None', [['p', 'P', 1], ['q', 'Q', 1]], 'placeholder="Nothing"')}${selectKit('off', 'Off', [['a', 'A'], ['b', 'B']], 'disabled')}</fieldset></form></div>`);
    const f = row.querySelector('#f'), s = row.querySelector('#s'), edge = row.querySelector('#edge'), none = row.querySelector('#none'), off = row.querySelector('#off'), fs = row.querySelector('#fs');
    const submits = []; f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
    const keys = []; stage.addEventListener('keydown', (e) => keys.push([e.key, e.defaultPrevented]));
    const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.id}:${e.target.value}`));
    s.scrollIntoView(); await settled();
    await drive([{ move: [3, 3] }]);
    const state = (box = s) => [isOpen(box), activeOf(box), box.value];
    // press from the closed state, read, and close with Escape (and see it closed: the opposite state for the next key)
    const closedKey = async (k, want, box = s) => {
      const was = keys.length;
      await press(k);
      eq([state(box), keys.slice(was).filter((x) => x[0] !== 'Alt')], [want, [[k.split('+').at(-1), true]]], `closed, ${k}`);
      await press('Escape');
      eq(isOpen(box), false, `closed again after ${k}`);
    };
    s.focus();
    eq([document.activeElement === s, state()], [true, [false, null, 'b']], 'first: focused, closed, no active option, the value b');
    await closedKey('ArrowDown', [true, 'b', 'b']);
    await closedKey('Enter', [true, 'b', 'b']);
    await closedKey(' ', [true, 'b', 'b']);
    await closedKey('ArrowUp', [true, 'a', 'b']);
    await closedKey('Home', [true, 'a', 'b']);
    await closedKey('End', [true, 'e', 'b']);
    await closedKey('Alt+ArrowDown', [true, 'b', 'b']);
    eq([submits.length, log], [0, []], 'opening submits nothing and changes nothing');
    // Page keys and Alt+Up are not the closed box's.
    keys.length = 0;
    await press('PageDown', 'PageUp', 'Alt+ArrowUp');
    eq([state(), keys.filter((k) => ['PageDown', 'PageUp', 'ArrowUp'].includes(k[0])).map((k) => k[1])], [[false, null, 'b'], [false, false, false]], 'a closed box leaves Page Up, Page Down and Alt+Up alone');
    // Moving: skips disabled, no wrap, no value change.
    await press('ArrowDown');
    eq(state(), [true, 'b', 'b'], 'open on b');
    const walk = async (k, want, what) => { const was = keys.length; await press(k); eq([activeOf(s), s.value, isOpen(s), keys.slice(was).map((x) => x[1]), optionsOf(s).filter((o) => o.matches(':state(active)')).map((o) => o.value)], [want, 'b', true, [true], [want]], what); };
    await walk('ArrowDown', 'd', 'Down skips the disabled c');
    await walk('ArrowDown', 'e', 'Down to e');
    await walk('ArrowDown', 'e', 'Down at the last enabled option stays put (f is disabled, no wrap)');
    await walk('ArrowUp', 'd', 'Up skips c');
    await walk('ArrowUp', 'b', 'Up to b');
    await walk('ArrowUp', 'a', 'Up to a');
    await walk('ArrowUp', 'a', 'Up at the first stays put');
    await walk('End', 'e', 'End goes to the last enabled option, not the disabled f');
    await walk('Home', 'a', 'Home');
    await walk('PageDown', 'e', 'Page Down clamps at the last enabled option');
    await walk('PageUp', 'a', 'Page Up clamps at the first');
    eq(log, [], 'moving changed no value');
    // Escape after moving restores nothing: nothing changed.
    await press('ArrowDown', 'ArrowDown');
    eq(state(), [true, 'd', 'b'], 'moved to d, the value still b');
    await press('Escape');
    eq([state(), log], [[false, null, 'b'], []], 'Escape closes without a pick');
    // Picks. Each starts closed, on b.
    await press('ArrowDown', 'ArrowDown', 'Enter');
    eq([state(), log], [[false, null, 'd'], ['input:s:d', 'change:s:d']], 'Enter picks the active option, closes, and fires input and change');
    log.length = 0;
    await press('Enter');
    eq(state(), [true, 'd', 'd'], 'open on the picked option');
    await press('Enter');
    eq([state(), log], [[false, null, 'd'], []], 'picking the value it already has fires nothing');
    await press('Enter', 'ArrowUp', ' ');
    eq([state(), log], [[false, null, 'b'], ['input:s:b', 'change:s:b']], 'Space picks');
    log.length = 0;
    await press('Enter', 'ArrowDown', 'Alt+ArrowUp');
    eq([state(), log], [[false, null, 'd'], ['input:s:d', 'change:s:d']], 'Alt+Up picks and closes');
    await press('Alt+ArrowDown');
    eq(state(), [true, 'd', 'd'], 'Alt+Down opens on the selected option');
    await press('ArrowUp', 'Alt+ArrowDown');
    eq(state(), [true, 'b', 'd'], 'Alt+Down on the open list moves nothing');
    await press('Escape');
    eq([submits.length, log.length], [0, 2], 'no key submitted the form');
    // Disabled options at the ends: Home and End and the closed keys skip them too.
    log.length = 0;
    edge.focus();
    await closedKey('Home', [true, 'y', 'z'], edge);
    await closedKey('End', [true, 'z', 'z'], edge);
    await closedKey('ArrowUp', [true, 'y', 'z'], edge);
    await press('Enter', 'Home');
    eq(activeOf(edge), 'y', 'Home on the open list skips the disabled first option');
    await press('End');
    eq(activeOf(edge), 'z', 'End skips the disabled last option');
    await press('PageUp');
    eq(activeOf(edge), 'y', 'Page Up skips the disabled first option');
    await press('PageDown');
    eq(activeOf(edge), 'z', 'Page Down skips the disabled last option');
    await press('Escape');
    // Nothing to land on: no active option, no throw.
    none.focus();
    eq(state(none), [false, null, ''], 'all disabled: empty value');
    for (const k of ['ArrowDown', 'Enter', 'Escape', 'ArrowUp', 'Home', 'End', 'Enter', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'a', 'Alt+ArrowUp', 'Escape']) {
      await press(k);
      eq([activeOf(none), none.value, none.getAttribute('aria-activedescendant')], [null, '', null], `all disabled: ${k} leaves no active option`);
    }
    await press('Enter');
    eq(isOpen(none), true, 'all disabled: the list still opens');
    await press('Enter');
    eq([isOpen(none), none.value, log], [false, '', []], 'all disabled: Enter closes, picks nothing');
    eq(errors, [], 'no key threw');
    // A disabled select handles no key: its own attribute, and a fieldset's.
    const ev = (box, k, o = {}) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }); box.dispatchEvent(e); return e.defaultPrevented; };
    const tried = (box) => ['ArrowDown', 'ArrowUp', 'Enter', ' ', 'Home', 'End', 'a', 'Tab'].map((k) => ev(box, k));
    eq([tried(off), isOpen(off)], [[false, false, false, false, false, false, false, false], false], 'a disabled select handles no key');
    fs.disabled = true;
    await soon();
    eq([tried(s), isOpen(s), s.matches(':state(disabled)')], [[false, false, false, false, false, false, false, false], false, true], 'a select in a disabled fieldset handles no key');
    fs.disabled = false;
    await soon();
    // Modifiers: Control and Meta keys are the browser's.
    eq([ev(s, 'ArrowDown', { ctrlKey: true }), ev(s, 'ArrowDown', { metaKey: true }), isOpen(s)], [false, false, false], 'Ctrl and Meta with a key are left alone');
  } finally { window.removeEventListener('error', onError); }
});

await test('ui-select typeahead and Tab', async () => {
  fastTypeahead();
  const fruit = [['apple', 'Apple'], ['apricot', 'Apricot'], ['banana', 'Banana'], ['black', 'Blackberry', 1], ['blue', 'Blueberry'], ['cherry', 'Cherry'], ['ny', 'New York'], ['nw', 'Newark']];
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f">${selectKit('s', 'S', fruit, 'value="banana"')}<div id="after" tabindex="0">after</div></form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s'), after = row.querySelector('#after');
  const keys = []; stage.addEventListener('keydown', (e) => keys.push([e.key, e.defaultPrevented]));
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.value}`));
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  const state = () => [isOpen(s), activeOf(s), s.value];
  const fresh = async () => { s.blur(); await settled(); s.focus(); await settled(); eq([state(), document.activeElement === s], [[false, null, 'banana'], true], 'a fresh, closed select'); };
  await fresh();
  // A key from the closed box opens on the first match; the value stays.
  keys.length = 0;
  await drive([{ type: 'c' }]);
  await settled();
  eq([state(), keys, log], [[true, 'cherry', 'banana'], [['c', true]], []], 'c opens on Cherry; the key is kept from the page; the value is untouched');
  await drive([{ type: 'a' }]);
  eq(state(), [true, 'cherry', 'banana'], 'no option starts with "ca": the active option stays');
  // Focus leaving by a script closes the list and picks nothing.
  after.focus(); await settled();
  eq([state(), log], [[false, null, 'banana'], []], 'a script moving focus away closes the list without a pick');
  await fresh();
  await drive([{ type: 'ap' }]);
  eq(state(), [true, 'apple', 'banana'], 'ap: the first option that starts with it');
  await drive([{ type: 'r' }]);
  eq(state(), [true, 'apricot', 'banana'], 'apr: the string grows');
  await press('Escape');
  await fresh();
  await drive([{ type: 'B' }]);
  eq(state(), [true, 'banana', 'banana'], 'B matches banana: case does not matter');
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'blue', 'the same letter again goes to the next option that starts with it, skipping the disabled Blackberry');
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'banana', 'and round to the first');
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'blue', 'and on');
  eq(s.value, 'banana', 'typing changed no value');
  await press('Escape');
  await fresh();
  // Space belongs to the string while one is in progress.
  await drive([{ type: 'new y' }]);
  eq([state(), log], [[true, 'ny', 'banana'], []], '"new y": a space inside the string neither picks nor closes');
  await press('Escape');
  await fresh();
  await drive([{ type: 'newa' }]);
  eq(activeOf(s), 'nw', 'newa: Newark');
  await press('Escape');
  await fresh();
  // The string starts again after 500 ms.
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'banana', 'b: Banana');
  await typeaheadExpired();
  await drive([{ type: 'b' }]);
  eq(activeOf(s), 'banana', 'a second b after the reset starts a new string: Banana again, not the cycle');
  await press('Escape');
  // Control, Meta and Alt with a character are not typeahead.
  await fresh();
  const ev = (k, o) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }); s.dispatchEvent(e); return e.defaultPrevented; };
  eq([ev('c', { ctrlKey: true }), ev('c', { metaKey: true }), ev('c', { altKey: true }), state()], [false, false, false, [false, null, 'banana']], 'a shortcut is not a typed letter');
  // Tab picks, closes and moves on.
  await fresh();
  keys.length = 0;
  await press('ArrowDown', 'ArrowDown');
  eq(state(), [true, 'blue', 'banana'], 'open on blue');
  await press('Tab');
  eq([state(), log, keys.at(-1), document.activeElement === after], [[false, null, 'blue'], ['input:blue', 'change:blue'], ['Tab', false], true], 'Tab picks, closes, is not cancelled, and focus moved on');
  log.length = 0;
  s.focus(); await settled();
  await press('ArrowDown', 'Tab');
  eq([state(), log, document.activeElement === after], [[false, null, 'blue'], [], true], 'Tab on the chosen option fires nothing');
  s.focus(); await settled();
  keys.length = 0;
  await press('Tab');
  eq([state(), log, keys, document.activeElement === after], [[false, null, 'blue'], [], [['Tab', false]], true], 'Tab on the closed box does nothing special');
  // The timer: one is pending after a key, and none after the select is disabled or removed.
  const real = { set: window.setTimeout, clear: window.clearTimeout }, live = new Set();
  window.setTimeout = (fn, ms, ...rest) => { const id = real.set.call(window, (...a) => { live.delete(id); fn(...a); }, ms, ...rest); if (ms === 500) live.add(id); return id; };
  window.clearTimeout = (id) => { live.delete(id); real.clear.call(window, id); };
  try {
    const type = (k) => s.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    eq(live.size, 0, 'no timer before a key');
    type('b');
    eq(live.size, 1, 'a key starts one 500 ms timer');
    type('b');
    eq(live.size, 1, 'the next key replaces it');
    s.disabled = true;
    await soon();
    eq(live.size, 0, 'disabling stops the timer');
    s.disabled = false;
    await soon();
    s.open = false;
    type('b');
    eq(live.size, 1, 'a timer again');
    s.remove();
    await soon();
    eq(live.size, 0, 'removing the select stops the timer');
  } finally { window.setTimeout = real.set; window.clearTimeout = real.clear; }
});

await test('ui-select: the active option stays in view in a long list', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div style="height:1500px"><ui-select id="s" name="s" aria-label="S"><div data-part="list">${many.map(([v, t]) => `<ui-option value="${v}">${t}</ui-option>`).join('')}</div></ui-select></div></div>`);
  const s = row.querySelector('#s'), list = listOf(s);
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.focus();
  const scrolls = () => [window.scrollX, window.scrollY, document.scrollingElement.scrollTop, stage.scrollTop];
  const before = scrolls();
  await press('ArrowDown');
  const at = list.getBoundingClientRect(), place0 = [at.top, at.left, at.height];
  eq([isOpen(s), activeOf(s), list.scrollTop, list.scrollHeight > list.clientHeight], [true, 'v0', 0, true], 'open on the first option, list not scrolled; the list is longer than its box');
  const inside = (what) => {
    const o = optionsOf(s).find((x) => x.matches(':state(active)')), r = o.getBoundingClientRect(), l = list.getBoundingClientRect();
    const top = l.top + list.clientTop, bottom = top + list.clientHeight;
    eq([r.top >= top, r.bottom <= bottom, scrolls(), [l.top, l.left, l.height], isOpen(s), s.getAttribute('aria-activedescendant') === o.id], [true, true, before, place0, true, true], `${what}: the active option (${o.value}) is inside the list, the page did not scroll, the list did not move`);
    return o.value;
  };
  await press(...Array(7).fill('ArrowDown'));
  eq([inside('Down to the 8th row'), list.scrollTop], ['v7', 0], 'the 8th row fits without scrolling');
  await press('ArrowDown');
  eq([inside('Down past the fold'), list.scrollTop > 0], ['v8', true], 'the 9th row scrolls the list');
  await press('End');
  eq([inside('End'), list.scrollTop], ['v19', list.scrollHeight - list.clientHeight], 'End: the last option, the list scrolled to its end');
  await press(...Array(8).fill('ArrowUp'));
  eq(inside('Up past the top fold'), 'v11', 'Up past the fold scrolls back');
  await press('Home');
  eq([inside('Home'), list.scrollTop], ['v0', 0], 'Home: the first option, the list at its top');
  await press('PageDown');
  eq(inside('Page Down'), 'v10', 'Page Down moves ten');
  await press('PageDown');
  eq(inside('Page Down again'), 'v19', 'Page Down clamps at the end');
  await press('PageUp');
  eq(inside('Page Up'), 'v9', 'Page Up moves ten');
  await press('PageUp');
  eq(inside('Page Up again'), 'v0', 'Page Up clamps at the start');
  eq(s.value, 'v0', 'no value changed');
  // A typed string also brings its option into view, and a list opened on the chosen option shows it.
  await press('Escape');
  await drive([{ type: 'option 15' }]);
  eq([inside('typeahead'), list.scrollTop > 0], ['v15', true], 'a typed string scrolls to its match');
  await press('Enter');
  await press('ArrowDown');
  eq([inside('reopened'), s.value], ['v15', 'v15'], 'the list opens on the chosen option, in view');
});

// Counts the listeners added to window and document that are still live: a removeEventListener removes one, and so does an aborted signal.
const watchListeners = () => {
  const entries = [], targets = [window, document];
  for (const target of targets) {
    const add = target.addEventListener, remove = target.removeEventListener;
    target.addEventListener = function (type, listener, options) { entries.push({ target, type, listener, options }); return add.call(this, type, listener, options); };
    target.removeEventListener = function (type, listener, options) { const i = entries.findIndex((e) => e.target === target && e.type === type && e.listener === listener); if (i >= 0) entries.splice(i, 1); return remove.call(this, type, listener, options); };
  }
  return {
    live: () => entries.filter((e) => !(e.options && typeof e.options === 'object' && e.options.signal?.aborted)).length,
    stop: () => { for (const target of targets) { delete target.addEventListener; delete target.removeEventListener; } },
  };
};

const CLOSED = [false, false, 'false', false], OPEN = [true, true, 'true', true];

await test('ui-select: open is whether the list is showing: a move, the page hiding it, a list that goes or is replaced and a removal all close it, and nothing is left listening', async () => {
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div id="a">${selectKit('s', 'S', [['a', 'A'], ['b', 'B'], ['c', 'C']])}</div><div id="b"></div></div>`);
  const s = row.querySelector('#s'), a = row.querySelector('#a'), b = row.querySelector('#b');
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  const watch = watchListeners();
  try {
    const base = watch.live();
    const delta = () => watch.live() - base;
    // Opened by property, not focus: a browser that blurs a removed select must not be what closes it.
    const openIt = async () => { s.blur(); s.open = true; await soon(); eq([shape(s), delta()], [OPEN, 5], 'opened: the list shows, and the document stack\'s window key, document press and document focus listeners and side.js\'s window resize and document scroll (D194) are the five'); };
    eq([shape(s), delta()], [CLOSED, 0], 'first: closed and nothing listening');
    await openIt();
    s.open = false; await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'closed by the property: no listener left');
    // A move within one task: disconnect and connect with no disposal between, and the browser hides the list.
    await openIt();
    b.append(s);
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'moved while open: closed, and no listener left');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta()], [OPEN, 5], 'one press opens it again');
    s.open = false; await soon();
    a.append(s);
    await soon();
    // The page hides the popover itself.
    await openIt();
    listOf(s).hidePopover();
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'the page called hidePopover(): closed, and no listener left');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta()], [OPEN, 5], 'one press opens it again');
    s.open = false; await soon();
    // The list part is taken out and put back, or swapped for another.
    await openIt();
    const list = listOf(s);
    list.remove();
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'the list part was removed: closed, and no listener left');
    s.append(list);
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'put back: still closed');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta()], [OPEN, 5], 'one press opens it again');
    s.open = false; await soon();
    await openIt();
    const next = document.createElement('div');
    next.dataset.part = 'list';
    next.innerHTML = '<ui-option value="n">N</ui-option><ui-option value="m">M</ui-option>';
    list.replaceWith(next);
    await soon();
    eq([shape(s), delta(), list.matches(':popover-open'), s.getAttribute('aria-controls') === next.id && next.id !== '', next.getAttribute('role')], [CLOSED, 0, false, true, 'listbox'], 'the list part was replaced: closed, no listener left, and the new list is the box\'s');
    await drive([{ click: mid(s) }]); await settled();
    eq([shape(s), delta(), next.matches(':popover-open')], [OPEN, 5, true], 'one press opens the new list');
    s.open = false; await soon();
    // Removing the select while open.
    await openIt();
    const parent = s.parentElement;
    s.remove();
    await soon();
    eq([next.matches(':popover-open'), s.open, delta()], [false, false, 0], 'removed while open: the list is hidden and no listener is left');
    parent.append(s);
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'put back: closed');
    // Disabled while open, with no focus to lose: a disabled select is closed.
    await openIt();
    s.disabled = true;
    await soon();
    eq([shape(s), delta()], [CLOSED, 0], 'disabled while open: closed, and no listener left');
    s.disabled = false;
    await soon();
    eq(shape(s), CLOSED, 'enabled again: still closed');
  } finally { watch.stop(); }
});

await test('ui-select: the value is a native select\'s: an option without a value is its text, a value no option has is not kept, and a settled value is not changed by a new option', async () => {
  const f = await form(`<ui-select id="t" name="t" aria-label="T"><div data-part="list"><ui-option>One</ui-option><ui-option>Two</ui-option></div></ui-select>
    <ui-select id="z" name="z" aria-label="Z" value="zzz" required placeholder="Pick"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="n" name="n" aria-label="N"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="p" name="p" aria-label="P"><div data-part="list"><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select>`);
  const q = (id) => f.querySelector('#' + id), text = (id) => q(id).querySelector(':scope > [data-part="value"]').textContent;
  const opt = (id, i) => optionsOf(q(id))[i], sel = (id) => optionsOf(q(id)).map((o) => o.matches(':state(selected)'));
  q('t').scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // 6. An option without a value attribute has its text as its value.
  eq([optionsOf(q('t')).map((o) => o.value), q('t').value, sel('t'), data(f).t], [['One', 'Two'], 'One', [true, false], 'One'], 'first: an option without a value has its text, and the first one is chosen, alone');
  await drive([{ click: mid(q('t')) }]);
  await drive([{ click: mid(opt('t', 1)) }]);
  await settled();
  eq([q('t').value, sel('t'), data(f).t, text('t'), isOpen(q('t'))], ['Two', [false, true], 'Two', 'Two', false], 'a click on Two gives the value "Two" and only Two is selected');
  opt('t', 0).textContent = 'Uno';
  await soon();
  eq([opt('t', 0).value, q('t').value, sel('t')], ['Uno', 'Two', [false, true]], 'a value that is text follows the text, and the chosen value stays on Two');
  opt('t', 0).value = '';
  eq([opt('t', 0).value, opt('t', 0).hasAttribute('value')], ['', true], 'writing an empty value to the property gives an empty value, not the text');
  opt('t', 0).removeAttribute('value');
  eq(opt('t', 0).value, 'Uno', 'without the attribute it is the text again');
  // 7. A value no option has.
  const z = q('z');
  eq([z.value, text('z'), z.validity.valueMissing, z.checkValidity(), data(f).z, z.matches(':state(placeholder)')], ['', 'Pick', true, false, '', true], 'a value attribute that no option has: empty, the placeholder, required fails, and "" is submitted');
  z.value = 'b'; await soon();
  eq([z.value, z.checkValidity(), data(f).z], ['b', true, 'b'], 'a value an option has is kept');
  z.value = 'nope'; await soon();
  eq([z.value, text('z'), z.checkValidity(), data(f).z], ['', 'Pick', false, ''], 'a script write of a value no option has: empty, and required fails');
  z.value = 'b'; await soon();
  optionsOf(z)[1].remove(); await soon();
  eq([z.value, text('z'), z.checkValidity(), data(f).z], ['', 'Pick', false, ''], 'the chosen option removed: empty, not the old value behind an empty box');
  z.querySelector('[data-part="list"]').append(Object.assign(document.createElement('ui-option'), { value: 'b', textContent: 'B' })); await soon();
  eq([z.value, data(f).z], ['', ''], 'the option coming back does not bring the value back');
  z.value = 'a'; await soon();
  optionsOf(z)[0].value = 'aa'; await soon();
  eq([z.value, text('z'), data(f).z], ['', 'Pick', ''], 'the chosen option\'s value changed: empty');
  const n = q('n');
  eq([n.value, text('n')], ['a', 'A'], 'no placeholder: the first enabled option');
  n.value = 'zzz'; await soon();
  eq([n.value, text('n'), data(f).n], ['a', 'A', 'a'], 'a write of a value no option has: the first enabled option');
  n.value = 'b'; await soon();
  optionsOf(n)[1].remove(); await soon();
  eq([n.value, text('n'), data(f).n], ['a', 'A', 'a'], 'the chosen option removed: the first enabled option');
  // Options that are not there yet: the written value waits for them.
  const g = document.createElement('ui-select');
  g.name = 'g'; g.setAttribute('aria-label', 'G');
  f.append(g); await soon();
  g.value = 'm'; await soon();
  eq([g.value, data(f).g], ['m', 'm'], 'with no options a written value is kept and submitted');
  g.insertAdjacentHTML('afterbegin', '<div data-part="list"><ui-option value="k">K</ui-option><ui-option value="m">M</ui-option></div>'); await soon();
  eq([g.value, g.querySelector('[data-part="value"]').textContent, data(f).g], ['m', 'M', 'm'], 'the options arrive: the value that was written names one of them');
  const h = document.createElement('ui-select');
  h.name = 'h'; h.setAttribute('aria-label', 'H'); h.setAttribute('placeholder', 'None');
  f.append(h); await soon();
  h.value = 'nope'; await soon();
  h.insertAdjacentHTML('afterbegin', '<div data-part="list"><ui-option value="k">K</ui-option></div>'); await soon();
  eq([h.value, data(f).h], ['', ''], 'options arrive that do not have the written value: empty');
  // A settled value is not changed by an option that comes before it.
  const p = q('p');
  eq([p.value, data(f).p], ['b', 'b'], 'p: the first option, settled');
  p.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq([p.value, text('p'), data(f).p], ['b', 'B', 'b'], 'an option added before it does not change the value');
  p.querySelector('ui-option[value="b"]').remove(); await soon();
  eq([p.value, text('p')], ['n', 'N'], 'its option going away does: the first enabled option');
  p.value = 'c'; await soon();
  p.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'x', textContent: 'X' })); await soon();
  eq(p.value, 'c', 'a written value is not changed by an option added before it either');
  f.reset(); await soon();
  eq([p.value, data(f).p], ['x', 'x'], 'a reset goes back to the first enabled option as it is now');
  // A value attribute that names a real option, then written "" and a value no option has: the write wins over the attribute.
  f.insertAdjacentHTML('beforeend', `<ui-select id="w1" name="w1" aria-label="W1" value="b" placeholder="Pick" required><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="w2" name="w2" aria-label="W2" value="zzz"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
    <ui-select id="w3" name="w3" aria-label="W3" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>`);
  await soon();
  const w1 = q('w1'), w2 = q('w2'), w3 = q('w3');
  eq([w1.value, w1.validity.valueMissing], ['b', false], 'w1: the attribute names option b');
  w1.value = ''; await soon();
  eq([w1.value, text('w1'), data(f).w1, w1.validity.valueMissing, w1.matches(':state(placeholder)')], ['', 'Pick', '', true, true], 'an empty write over an attribute that names an option: empty, the placeholder, valueMissing, "" submitted');
  w1.value = 'a'; await soon();
  w1.value = 'nope'; await soon();
  eq([w1.value, text('w1'), data(f).w1, w1.validity.valueMissing], ['', 'Pick', '', true], 'a write of a value no option has, over the attribute: empty, not the attribute\'s b');
  // An attribute that names no option, then an option before the first: the value had settled on the first option.
  eq([w2.value, text('w2'), data(f).w2], ['a', 'A', 'a'], 'w2: an attribute no option has reads as never given: the first option');
  w2.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq([w2.value, text('w2'), data(f).w2], ['a', 'A', 'a'], 'an option added before it does not change a value that has settled on an option');
  // The chosen option removed, then an option before the first.
  eq(w3.value, 'b', 'w3: the attribute names option b');
  optionsOf(w3)[1].remove(); await soon();
  eq([w3.value, data(f).w3], ['a', 'a'], 'its option going away: the first enabled option');
  w3.querySelector('[data-part="list"]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq([w3.value, text('w3'), data(f).w3], ['a', 'A', 'a'], 'then an option added before it does not change that');
});

await test('ui-select: the value model, as a table: one chosen option, which changes only at a first option, a pick, a write, a reset or the attribute, and its option going away', async () => {
  // An option is its value, upper-cased as its text; a trailing "!" is a disabled one. An action is [what, argument]; after each, the value is expected.
  const make = (v) => { const o = document.createElement('ui-option'); o.value = v.replace('!', ''); o.textContent = o.value.toUpperCase(); if (v.endsWith('!')) o.disabled = true; return o; };
  const acts = {
    prepend: (s, v) => listOf(s).prepend(make(v)),
    append: (s, v) => listOf(s).append(make(v)),
    remove: (s, v) => optionsOf(s).find((o) => o.value === v).remove(),
    disable: (s, v) => { optionsOf(s).find((o) => o.value === v).disabled = true; },
    enable: (s, v) => { optionsOf(s).find((o) => o.value === v).disabled = false; },
    revalue: (s, v) => { const [from, to] = v.split('>'); optionsOf(s).find((o) => o.value === from).value = to; },
    write: (s, v) => { s.value = v; },
    pick: (s, v) => { s.open = true; optionsOf(s).find((o) => o.value === v).click(); },
    attr: (s, v) => { s.setAttribute('value', v); },
    // Several actions in one task: the later one wins over the earlier.
    attrwrite: (s, v) => { const [a, w] = v.split('>'); s.setAttribute('value', a); s.value = w; },
    attrpick: (s, v) => { const [a, p] = v.split('>'); s.setAttribute('value', a); s.open = true; optionsOf(s).find((o) => o.value === p).click(); },
    // The attribute, then the list rebuilt in the same task: the choice is made against the list as it is when the task is settled.
    attrreplace: (s, v) => { const [a, l] = v.split('>'); s.setAttribute('value', a); listOf(s).replaceChildren(...l.split(',').map(make)); },
    attrempty: (s, v) => { const [a, l] = v.split('>'); s.setAttribute('value', a); listOf(s).replaceChildren(); listOf(s).append(...l.split(',').map(make)); },
    attrhtml: (s, v) => { const [a, l] = v.split('>'); s.setAttribute('value', a); listOf(s).innerHTML = l.split(',').map((x) => `<ui-option value="${x}">${x.toUpperCase()}</ui-option>`).join(''); },
    attrappend: (s, v) => { const [a, n] = v.split('>'); s.setAttribute('value', a); listOf(s).append(make(n)); },
    reset: (s) => { s.closest('form').reset(); },
    fill: (s, v) => listOf(s).append(...v.split(',').map(make)),
  };
  const rows = [
    // first options
    ['no attribute, no placeholder: the first option', '', ['a', 'b'], [['start', '', 'a']]],
    ['no attribute, a placeholder: none', 'placeholder="Pick"', ['a', 'b'], [['start', '', '']]],
    ['the attribute names an option', 'value="b"', ['a', 'b'], [['start', '', 'b']]],
    ['the attribute names an option, a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['start', '', 'b']]],
    ['the attribute names a disabled option: it is chosen', 'value="a"', ['a!', 'b'], [['start', '', 'a']]],
    ['the attribute names no option: the first enabled one', 'value="zzz"', ['a!', 'b'], [['start', '', 'b']]],
    ['the attribute names no option, a placeholder: none', 'value="zzz" placeholder="Pick"', ['a', 'b'], [['start', '', '']]],
    ['all disabled: none', '', ['a!', 'b!'], [['start', '', '']]],
    ['options arrive for a select that had none', 'value="b"', [], [['fill', 'a,b', 'b']]],
    ['options arrive, the attribute names none', 'value="zzz"', [], [['fill', 'a,b', 'a'], ['append', 'zzz', 'a']]],
    ['a value written before the options arrive is met by them', '', [], [['write', 'b', 'b'], ['fill', 'a,b', 'b']]],
    // a pick
    ['a pick', 'value="b"', ['a', 'b', 'c'], [['pick', 'c', 'c'], ['pick', 'a', 'a']]],
    // a write
    ['a write names an option', 'value="b"', ['a', 'b', 'c'], [['write', 'c', 'c']]],
    ['a write of a value no option has: the first enabled option', 'value="b"', ['a!', 'b', 'c'], [['write', 'nope', 'b'], ['write', 'c', 'c'], ['write', '', 'b']]],
    ['a write of a value no option has: none with a placeholder', 'value="b" placeholder="Pick" required', ['a', 'b'], [['write', 'nope', ''], ['write', 'b', 'b'], ['write', '', '']]],
    // a reset and the attribute
    ['a reset resolves as at first', 'value="b"', ['a', 'b', 'c'], [['write', 'c', 'c'], ['reset', '', 'b']]],
    ['a reset against the list as it is now', '', ['b', 'c'], [['pick', 'c', 'c'], ['prepend', 'x', 'c'], ['reset', '', 'x']]],
    ['a reset with a placeholder', 'placeholder="Pick"', ['a', 'b'], [['write', 'b', 'b'], ['reset', '', '']]],
    ['the attribute changing', 'value="b"', ['a', 'b', 'c'], [['write', 'a', 'a'], ['attr', 'c', 'c'], ['attr', 'zzz', 'a']]],
    ['the attribute changing, a placeholder', 'value="b" placeholder="Pick"', ['a', 'b', 'c'], [['attr', 'zzz', ''], ['attr', 'c', 'c']]],
    ['finding: an attribute set and then a value written in one task: the write wins', 'value="b"', ['a', 'b', 'c'], [['attrwrite', 'c>a', 'a']]],
    ['finding: an attribute set and then a pick in one task: the pick wins', 'value="b"', ['a', 'b', 'c'], [['attrpick', 'c>a', 'a']]],
    ['finding: the attribute set, then the list replaced in one task: the attribute\'s option', 'value="x"', ['x', 'y'], [['attrreplace', 'y>x,y,z', 'y'], ['attrreplace', 'c>a,b,c', 'c']]],
    ['finding: the attribute set, then the list set by innerHTML', 'value="x"', ['x', 'y'], [['attrhtml', 'y>x,y,z', 'y']]],
    ['finding: the attribute set, the list emptied and filled', 'value="x"', ['x', 'y'], [['attrempty', 'y>x,y,z', 'y']]],
    ['finding: the attribute names no option, then it is appended in one task', 'value="b"', ['a', 'b'], [['attrappend', 'zzz>zzz', 'zzz']]],
    ['finding: the attribute set to the text it has is no change', 'value="b"', ['a', 'b', 'c'], [['pick', 'c', 'c'], ['attr', 'b', 'c'], ['write', 'a', 'a'], ['attr', 'b', 'a'], ['attr', 'c', 'c']]],
    // the chosen option going away
    ['the chosen option goes: the first enabled one', 'value="b"', ['a!', 'b', 'c'], [['remove', 'b', 'c']]],
    ['the chosen option goes: none with a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['remove', 'b', '']]],
    ['the chosen option goes, all others disabled: none', 'value="b"', ['a!', 'b', 'c!'], [['remove', 'b', '']]],
    ['the chosen option\'s own value changes', 'value="b"', ['a', 'b', 'c'], [['revalue', 'b>bb', 'a']]],
    ['the chosen option\'s own value changes, a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['revalue', 'b>bb', '']]],
    // at no other moment
    ['an option before or after the chosen one changes nothing', 'value="b"', ['a', 'b'], [['prepend', 'n', 'b'], ['append', 'z', 'b'], ['prepend', 'm', 'b']]],
    ['enabling or disabling another option changes nothing', '', ['a!', 'b', 'c'], [['enable', 'a', 'b'], ['disable', 'c', 'b'], ['disable', 'a', 'b']]],
    ['disabling the chosen option changes nothing', 'value="b"', ['a', 'b'], [['disable', 'b', 'b'], ['enable', 'b', 'b']]],
    // the findings
    ['finding 1: a disabled later, b removed: the first enabled option, not a disabled one', 'value="b"', ['a', 'b', 'c'], [['disable', 'a', 'b'], ['remove', 'b', 'c'], ['write', 'nope', 'c']]],
    ['finding 2: n prepended, b removed: the first option as it is now', 'value="b"', ['a', 'b'], [['prepend', 'n', 'b'], ['remove', 'b', 'n']]],
    ['finding 2: the same with b written', '', ['a', 'b'], [['write', 'b', 'b'], ['prepend', 'n', 'b'], ['remove', 'b', 'n']]],
    ['finding 2: the same with b picked', '', ['a', 'b'], [['pick', 'b', 'b'], ['prepend', 'n', 'b'], ['remove', 'b', 'n']]],
    ['finding 3: n prepended, then a value no option has is written', 'value="b"', ['a', 'b'], [['prepend', 'n', 'b'], ['write', 'nope', 'n']]],
    ['finding 4: an option with the attribute\'s value arrives later', 'value="zzz"', ['a', 'b'], [['append', 'zzz', 'a']]],
    ['finding 4: with an earlier written value', 'value="b"', ['a', 'b'], [['write', 'zzz', 'a'], ['append', 'zzz', 'a']]],
    ['finding 5: b removed, a new b arrives', 'value="b"', ['a', 'b'], [['remove', 'b', 'a'], ['append', 'b', 'a']]],
    ['finding 5: the same with a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['remove', 'b', ''], ['append', 'b', '']]],
  ];
  // One form for each row, so that a reset reaches one select. Every mismatch is collected, so that one run names every row that fails.
  const bad = [];
  for (const [name, attrs, opts, steps] of rows) {
    const f = await form(`<ui-select name="s" aria-label="S" ${attrs}><div data-part="list">${opts.map((v) => `<ui-option value="${v.replace('!', '')}"${v.endsWith('!') ? ' disabled' : ''}>${v.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`);
    const s = f.querySelector('ui-select'), placeholder = (attrs.match(/placeholder="([^"]*)"/) ?? [])[1] ?? '';
    for (const [what, arg, want] of steps) {
      if (what !== 'start') { acts[what](s, arg); await soon(); }
      const got = [s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s], expect = [want, want && optionsOf(s).length ? want.toUpperCase() : placeholder, want];
      if (JSON.stringify(got) !== JSON.stringify(expect)) bad.push(`${name}: after ${what}${arg ? ' ' + arg : ''}: the value, the shown text and the submitted value: expected ${JSON.stringify(expect)}, got ${JSON.stringify(got)}`);
    }
  }
  eq(bad, [], 'every row');
});

await test('ui-select: a select taken out of the document makes its choice when the value attribute changes, and a data-part="value" above it hides nothing', async () => {
  const f = await form(`<ui-select name="s" aria-label="S" value="b"><div data-part="list">${['a', 'b', 'c'].map((v) => `<ui-option value="${v}">${v.toUpperCase()}</ui-option>`).join('')}</div></ui-select>`);
  const s = f.querySelector('ui-select'), list = s.querySelector('[data-part="list"]');
  s.remove(); await soon();
  s.setAttribute('value', 'zzz'); await soon();
  list.prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
  eq(s.value, 'a', 'out of the document: the attribute chose the first enabled option, and an option prepended a task later moves nothing');
  list.querySelector('ui-option').disabled = true; await soon();
  // Disabling the chosen option is what tells a made choice from a live read: read live, the first enabled option would now be n.
  const a = list.querySelector('ui-option[value=a]'), n = list.querySelector('ui-option[value=n]');
  n.disabled = false; a.disabled = true; await soon();
  eq(s.value, 'a', 'and nor does disabling the chosen option, with an enabled option before it: the choice made out of the document holds');
  a.disabled = false; n.disabled = true; await soon();
  f.append(s); await soon();
  eq([s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s], ['a', 'A', 'a'], 'after connecting again');
  // An ancestor marked data-part="value" does not make the select ignore its own mutations.
  const outer = document.createElement('div'); outer.dataset.part = 'value'; f.append(outer); outer.append(s); await soon();
  s.querySelector('ui-option[value=c]').remove(); s.querySelector('ui-option[value=a]').remove(); await soon();
  eq([s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s], ['b', 'B', 'b'], 'under a data-part="value" ancestor: the chosen option left, the first enabled one is chosen and shown');
});

const freshOptions = (values) => values.map((v) => Object.assign(document.createElement('ui-option'), { value: v, textContent: v.toUpperCase() }));
const shownOf = (s) => s.querySelector(':scope > [data-part="value"]').textContent;
const selectedOf = (s) => optionsOf(s).map((o) => o.matches(':state(selected)'));

await test('ui-select: a select never connected reads live after a change of the value attribute: an option with the value that arrives after it is chosen when it connects', async () => {
  const s = document.createElement('ui-select');
  s.name = 's'; s.setAttribute('aria-label', 'S');
  s.innerHTML = '<div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div>';
  s.setAttribute('value', 'zzz');
  eq(s.value, 'a', 'never connected, no option has the attribute\'s value: read live, the first enabled option');
  listOf(s).append(...freshOptions(['zzz']));
  eq(s.value, 'zzz', 'an option with it arrives: still read live, so it names that option (no choice was made at the attribute)');
  const f = await form('');
  f.append(s); await soon();
  eq([s.value, shownOf(s), data(f).s], ['zzz', 'ZZZ', 'zzz'], 'connected: the choice is made then, on the attribute\'s option');
});

await test('ui-select: an await between a change of the value attribute and a list rebuild splits them: the choice is made against the old list, and the rebuild is then its option leaving', async () => {
  const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']], 'value="b"'));
  const s = f.querySelector('ui-select');
  s.setAttribute('value', 'y');
  await null;
  listOf(s).replaceChildren(...freshOptions(['x', 'y', 'z']));
  await soon();
  eq([s.value, shownOf(s), data(f).s], ['x', 'X', 'x'], 'after the await the observer had chosen a (no option had y); the rebuild took a away: the first enabled option, not the attribute\'s y');
});

await test('ui-select: a pick of a later duplicate whose first twin is disabled chooses the first enabled twin and never marks the disabled one; with the first twin enabled, the first is chosen', async () => {
  const f = await form(`<ui-select id="d" name="d" aria-label="D"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="x" disabled>X1</ui-option><ui-option value="x">X2</ui-option><ui-option value="x">X3</ui-option></div></ui-select>
    <ui-select id="e" name="e" aria-label="E" value="x"><div data-part="list"><ui-option value="x" disabled>X1</ui-option><ui-option value="x">X2</ui-option></div></ui-select>
    <ui-select id="g" name="g" aria-label="G"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="x">X1</ui-option><ui-option value="x">X2</ui-option></div></ui-select>
    <ui-select id="k" name="k" aria-label="K"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="x" disabled>X1</ui-option><ui-option value="x">X2</ui-option></div></ui-select>`);
  const q = (id) => f.querySelector('#' + id);
  const d = q('d'), log = [];
  d.addEventListener('change', () => log.push(d.value));
  d.open = true; optionsOf(d)[3].click(); await soon();
  eq([d.value, selectedOf(d), shownOf(d), data(f).d, log], ['x', [false, false, true, false], 'X2', 'x', ['x']], 'a click on the third twin: the first enabled twin is chosen, not the disabled first one');
  const e = q('e');
  eq([e.value, selectedOf(e)], ['x', [true, false]], 'e: the attribute names the disabled twin: it is chosen (held)');
  e.addEventListener('change', () => log.push('e'));
  e.open = true; optionsOf(e)[1].click(); await soon();
  eq([e.value, selectedOf(e), shownOf(e), data(f).e, log.includes('e'), e.open], ['x', [false, true], 'X2', 'x', false, false], 'a click on the enabled twin, the value already x: the mark moves to it, no event, the list closes');
  const g = q('g');
  g.open = true; optionsOf(g)[2].click(); await soon();
  eq([g.value, selectedOf(g), shownOf(g)], ['x', [false, true, false], 'X1'], 'g: both twins enabled: a pick of the later one chooses the first (held)');
  // The keys take the same path: Down to the enabled twin and Enter.
  const k = q('k');
  k.focus();
  await drive([{ press: 'Home' }, { press: 'ArrowDown' }, { press: 'Enter' }]); await soon();
  eq([k.value, selectedOf(k), shownOf(k)], ['x', [false, false, true], 'X2'], 'k: Enter on the enabled twin: it is chosen, not the disabled first one');
});

await test('ui-select: a chosen option with no value attribute keeps the choice when it is relabelled, and its value follows its text; a value written to it or an attribute removed still counts as gone', async () => {
  const f = await form(`<ui-select id="t" name="t" aria-label="T"><div data-part="list"><ui-option>One</ui-option><ui-option>Two</ui-option><ui-option>Three</ui-option></div></ui-select>
    <ui-select id="v" name="v" aria-label="V" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>`);
  const t = f.querySelector('#t'), v = f.querySelector('#v'), [, two, three] = optionsOf(t);
  t.open = true; two.click(); await soon();
  eq([t.value, data(f).t], ['Two', 'Two'], 'first: Two picked');
  two.textContent = 'Deux'; await soon();
  eq([t.value, selectedOf(t), shownOf(t), data(f).t], ['Deux', [false, true, false], 'Deux', 'Deux'], 'relabelled: still chosen, and the value, the shown text and the form follow the text');
  two.firstChild.data = 'Zwei'; await soon();
  eq([t.value, selectedOf(t), shownOf(t), data(f).t], ['Zwei', [false, true, false], 'Zwei', 'Zwei'], 'its text node changed: the same');
  t.value = 'Three'; await soon();
  three.textContent = 'Drei'; await soon();
  eq([t.value, selectedOf(t), data(f).t], ['Drei', [false, false, true], 'Drei'], 'a written choice too');
  three.value = 'drei'; await soon();
  eq([t.value, selectedOf(t), data(f).t], ['One', [true, false, false], 'One'], 'a value written to the chosen option is its own value changing: the first enabled option');
  optionsOf(v)[1].removeAttribute('value'); await soon();
  eq([v.value, data(f).v], ['a', 'a'], 'v: the chosen option\'s value attribute removed (its value is now its text): gone, the first enabled option');
});

await test('ui-select: a list rebuilt with fresh elements in one task keeps a chosen value its new options have; across tasks, or a twin that stays, it is the option leaving', async () => {
  const ways = {
    replaceChildren: (s) => listOf(s).replaceChildren(...freshOptions(['a', 'b', 'c'])),
    innerHTML: (s) => { listOf(s).innerHTML = ['a', 'b', 'c'].map((x) => `<ui-option value="${x}">${x.toUpperCase()}</ui-option>`).join(''); },
    'a replaced list part': (s) => { const list = document.createElement('div'); list.dataset.part = 'list'; list.append(...freshOptions(['a', 'b', 'c'])); listOf(s).replaceWith(list); },
  };
  const bad = [];
  for (const [way, rebuild] of Object.entries(ways)) for (const attrs of ['', 'placeholder="Pick"']) {
    for (const how of ['pick', 'write']) {
      const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B'], ['c', 'C']], attrs)), s = f.querySelector('ui-select');
      if (how === 'pick') { s.open = true; optionsOf(s)[1].click(); } else s.value = 'b';
      await soon();
      s.open = false; await soon();
      rebuild(s); await soon();
      const got = [s.value, shownOf(s), data(f).s, selectedOf(s)];
      if (JSON.stringify(got) !== JSON.stringify(['b', 'B', 'b', [false, true, false]])) bad.push(`${way}, ${attrs || 'no placeholder'}, ${how}: got ${JSON.stringify(got)}`);
    }
  }
  eq(bad, [], 'every way of rebuilding, with and without a placeholder, after a pick or a write: b is kept, on the fresh b');
  // Across tasks: b removed, a new b a task later: the option left (held, finding 5).
  for (const [attrs, want] of [['', 'a'], ['placeholder="Pick"', '']]) {
    const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']], attrs)), s = f.querySelector('ui-select');
    s.value = 'b'; await soon();
    optionsOf(s)[1].remove(); await soon();
    listOf(s).append(...freshOptions(['b'])); await soon();
    eq([s.value, data(f).s], [want, want], `across tasks (${attrs || 'no placeholder'}): the chosen option left, and a new b does not bring it back`);
  }
  // The chosen option removed while an older twin with its value stays: the option leaving, as the manifest says (no option was added with it).
  const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B1'], ['b', 'B2']])), s = f.querySelector('ui-select');
  s.value = 'b'; await soon();
  eq(selectedOf(s), [false, true, false], 'twin: the first b chosen');
  optionsOf(s)[1].remove(); await soon();
  eq([s.value, shownOf(s), data(f).s], ['a', 'A', 'a'], 'twin: the chosen b removed, the other b stays: the first enabled option');
});

await test('ui-select: with every option disabled and no placeholder nothing is chosen until an option can be: one enabled, or an enabled one added, is chosen; with a placeholder none stays', async () => {
  const f = await form(`${selectKit('n', 'N', [['a', 'A', 1], ['b', 'B', 1]])}${selectKit('m', 'M', [['a', 'A', 1], ['b', 'B', 1]])}${selectKit('p', 'P', [['a', 'A', 1], ['b', 'B', 1]], 'placeholder="Pick"')}${selectKit('r', 'R', [['a', 'A'], ['b', 'B']], 'placeholder="Pick"')}${selectKit('w', 'W', [['a', 'A', 1], ['b', 'B']])}`);
  const q = (id) => f.querySelector('#' + id);
  eq([q('n').value, q('m').value, q('p').value], ['', '', ''], 'first: all disabled, nothing chosen');
  optionsOf(q('n'))[1].disabled = false; await soon();
  eq([q('n').value, shownOf(q('n')), data(f).n, selectedOf(q('n'))], ['b', 'B', 'b', [false, true]], 'no placeholder: b enabled is chosen');
  optionsOf(q('n'))[0].disabled = false; await soon();
  eq(q('n').value, 'b', 'then enabling a changes nothing: a choice is made');
  listOf(q('m')).append(...freshOptions(['c'])); await soon();
  eq([q('m').value, data(f).m], ['c', 'c'], 'no placeholder: an enabled option added is chosen');
  optionsOf(q('p'))[1].disabled = false; await soon();
  eq([q('p').value, shownOf(q('p'))], ['', 'Pick'], 'a placeholder: none stays');
  // A choice of none with a placeholder is not a want of options: the placeholder removed changes nothing, as before.
  const r = q('r');
  eq(r.value, '', 'r: a placeholder, nothing chosen');
  r.removeAttribute('placeholder'); await soon();
  eq([r.value, data(f).r], ['', ''], 'r: the placeholder removed: still none');
  // The chosen option goes and every other is disabled: none; then one is enabled: it is chosen.
  const w = q('w');
  eq(w.value, 'b', 'w: the first enabled option');
  optionsOf(w)[1].remove(); await soon();
  eq(w.value, '', 'w: it goes, the rest disabled: none');
  optionsOf(w)[0].disabled = false; await soon();
  eq([w.value, data(f).w], ['a', 'a'], 'w: a enabled: chosen');
});

await test('ui-select: after a change of the value attribute .value and the form\'s value agree in the same task: in the document, in a form out of it, and with multiple', async () => {
  const f = await form(`${selectKit('s', 'S', [['a', 'A'], ['b', 'B'], ['c', 'C']], 'value="b"')}${selectKit('m', 'M', [['a', 'A'], ['b', 'B'], ['c', 'C']], 'multiple value="a"')}`);
  const s = f.querySelector('#s'), m = f.querySelector('#m');
  s.setAttribute('value', 'c');
  eq([s.value, new FormData(f).get('s')], ['c', 'c'], 'no await: the value and the form agree');
  s.setAttribute('value', 'zzz');
  eq([s.value, new FormData(f).get('s')], ['a', 'a'], 'an attribute no option has: the first enabled option in both');
  m.setAttribute('value', 'b');
  eq([m.values, new FormData(f).getAll('m')], [['b'], ['b']], 'multiple: the values and the form agree');
  await soon();
  f.remove(); await soon();
  s.setAttribute('value', 'b');
  eq([s.value, new FormData(f).get('s')], ['b', 'b'], 'a form out of the document: the same');
});

await test('ui-select: the list hidden with no beforetoggle the select hears closes it: open follows the toggle event', async () => {
  const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']])), s = f.querySelector('ui-select'), list = listOf(s);
  // A page listener that stops beforetoggle above the select, in capture: only the toggle event reaches the select.
  const stop = (e) => { if (e.target === list) e.stopPropagation(); };
  document.addEventListener('beforetoggle', stop, true);
  try {
    s.open = true; await soon();
    eq([s.open, isOpen(s)], [true, true], 'open');
    list.hidePopover(); await soon();
    eq([isOpen(s), s.open, s.getAttribute('aria-expanded'), s.matches(':state(open)')], [false, false, 'false', false], 'hidden by the page: open follows the toggle event');
    s.open = true; await soon();
    eq([s.open, isOpen(s)], [true, true], 'and it opens again at once');
  } finally { document.removeEventListener('beforetoggle', stop, true); }
});

await test('ui-select: an option\'s own text observer: an end part or an icon added to an option later is marked', async () => {
  const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']])), s = f.querySelector('ui-select'), [a] = optionsOf(s);
  await soon();
  eq([a.matches(':state(end)'), a.matches(':state(icon-start)')], [false, false], 'first: neither');
  const end = Object.assign(document.createElement('span'), { textContent: 'note' });
  end.dataset.part = 'end';
  a.append(end);
  a.prepend(document.createElement('ui-icon'));
  await soon();
  eq([a.matches(':state(end)'), end.getAttribute('aria-hidden'), a.matches(':state(icon-start)')], [true, 'true', true], 'added after connect: the option marks its end, hides it, and marks its icon');
});

await test('ui-select: markup parsed after the kit is defined (the bundle as a classic script in head) waits for its later options', async () => {
  const frame = document.createElement('iframe');
  frame.src = new URL('./parse.html', import.meta.url).href;
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  document.body.append(frame);
  try {
    await loaded; await soon();
    const d = frame.contentDocument, at = (id) => d.getElementById(id);
    const read = (id) => [at(id).value, at(id).querySelector(':scope > [data-part="value"]').textContent, new FormData(d.getElementById('f')).get(id)];
    eq([read('p1'), read('p2'), read('p3')], [['b', 'B', 'b'], ['c', 'C', 'c'], ['b', 'B', 'b']], 'value="b"; value="c" with a placeholder; the first option disabled: each names an option that is parsed after the first');
    // Parsing is done: the choice was made then, so an option prepended now changes nothing (p3 had no attribute: the first enabled option).
    at('p3').querySelector('[data-part="list"]').prepend(Object.assign(d.createElement('ui-option'), { value: 'n', textContent: 'N' })); await soon();
    eq(read('p3'), ['b', 'B', 'b'], 'an option prepended after the page loaded does not move a choice made when parsing ended');
  } finally { frame.remove(); }
});

await test('ui-select: a kit template that writes the value attribute before its options, rendered again, ends on the attribute\'s option', async () => {
  const f = await form('<div id="host"></div>'), host = f.querySelector('#host');
  const view = (v, opts) => html`<ui-select name="s" aria-label="S" value=${v}><div data-part="list">${opts.map((o) => html`<ui-option value=${o}>${o.toUpperCase()}</ui-option>`)}</div></ui-select>`;
  const read = (s) => [s.value, s.querySelector(':scope > [data-part="value"]').textContent, data(f).s];
  const v = signal('x'), o = signal(['x']);
  render(html`<ui-select name="s" aria-label="S" value=${() => v.value}><div data-part="list">${() => o.value.map((x) => html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`, host);
  await soon();
  const s = host.querySelector('ui-select');
  v.value = 'y'; o.value = ['x', 'y', 'z']; await soon();
  eq(read(s), ['y', 'Y', 'y'], 'signals in the holes, both written in one task');
  v.value = 'c'; o.value = ['a', 'b', 'c']; await soon();
  eq(read(s), ['c', 'C', 'c'], 'again, with fresh options');
  host.replaceChildren();
  render(view('x', ['x']), host); await soon();
  render(view('y', ['x', 'y', 'z']), host); await soon();
  eq(read(host.querySelector('ui-select')), ['y', 'Y', 'y'], 'the same template rendered again with value y and options x y z');
  render(view('c', ['a', 'b', 'c']), host); await soon();
  eq(read(host.querySelector('ui-select')), ['c', 'C', 'c'], 'and with value c and options a b c');
});

await test('ui-select: a touch scroll that starts on the box opens nothing, a tap opens it, a mouse opens on the press, a right press does not, and a release over an option picks it', async () => {
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f">${selectKit('s', 'S', [['a', 'A'], ['b', 'B'], ['c', 'C', 1], ['d', 'D']])}</form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s'), [oa, ob, oc, od] = optionsOf(s);
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.value}`));
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // Synthetic: the suite cannot send real touch. The sequence is what a touch scroll produces: pointerdown, then pointercancel.
  const send = (type, o = {}) => s.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'touch', pointerId: 7, ...o }));
  for (const pointerType of ['touch', 'pen']) {
    eq(isOpen(s), false, `${pointerType}: first closed`);
    send('pointerdown', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: the press alone opens nothing`);
    send('pointercancel', { pointerType });
    send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: a press that was cancelled (a scroll) leaves it closed, even if an up arrives`);
    send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: an up with no press opens nothing`);
    send('pointerdown', { pointerType }); send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), true, `${pointerType}: a tap (down and up, no cancel) opens it`);
    send('pointerdown', { pointerType }); send('pointerup', { pointerType });
    await settled();
    eq(isOpen(s), false, `${pointerType}: a tap on the open box closes it`);
  }
  send('pointerdown', { pointerType: 'touch', isPrimary: false, pointerId: 8 }); send('pointerup', { pointerType: 'touch', isPrimary: false, pointerId: 8 });
  await settled();
  eq(isOpen(s), false, 'a second finger does nothing');
  // The mouse: on the press. A right press does not.
  const mouse = (type, o = {}) => s.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, isPrimary: true, pointerType: 'mouse', pointerId: 1, ...o }));
  mouse('pointerdown', { button: 2 });
  await settled();
  eq(isOpen(s), false, 'a right press does not open it');
  mouse('pointerdown');
  await settled();
  eq(isOpen(s), true, 'a left press opens it');
  mouse('pointerup');
  s.open = false; await settled();
  await drive([{ down: mid(s) }]);
  await settled();
  eq(isOpen(s), true, 'a real mouse press opens it before the release');
  await drive([{ up: mid(s) }]);
  await settled();
  eq([isOpen(s), s.value, log], [true, 'a', []], 'released back on the box: the list stays open, nothing is picked');
  await drive([{ click: [3, 3] }]);
  await settled();
  eq(isOpen(s), false, 'closed');
  // Press on the box, move, release over an option: it picks. Over a disabled one it does not.
  await drive([{ down: mid(s) }]);
  await settled();
  await drive([{ move: mid(oc) }]);
  await settled();
  eq([isOpen(s), activeOf(s)], [true, 'a'], 'opened by the press on the chosen option; moving over the disabled option does not make it active');
  await drive([{ up: mid(oc) }]);
  await settled();
  eq([isOpen(s), s.value, log], [true, 'a', []], 'released over a disabled option: nothing is picked and the list stays open');
  await drive([{ click: [3, 3] }]);
  await settled();
  await drive([{ down: mid(s) }]);
  await settled();
  await drive([{ move: mid(od) }]);
  await settled();
  eq([isOpen(s), activeOf(s), s.value], [true, 'd', 'a'], 'moving over an option makes it active and picks nothing');
  await drive([{ up: mid(od) }]);
  await settled();
  eq([isOpen(s), s.value, log, data(f).s, document.activeElement === s], [false, 'd', ['input:d', 'change:d'], 'd', true], 'released over an enabled option: it is picked, the list closes, input and change fire once, focus stays on the select');
  // A release over an option after a press that did not open the list (it closed it) picks nothing.
  await drive([{ click: mid(s) }]);
  log.length = 0;
  await drive([{ down: mid(s) }]);
  await settled();
  await drive([{ move: mid(ob) }, { up: mid(ob) }]);
  await settled();
  eq([isOpen(s), s.value, log], [false, 'd', []], 'a press that closed the list is not one whose release picks: it stays closed');
  await drive([{ click: mid(s) }]);
  await settled();
  await drive([{ click: mid(ob) }]);
  await settled();
  eq([isOpen(s), s.value], [false, 'b'], 'a later click on an option picks it as before');
});

await test('ui-select: a pointer resting on the list does not take the active option from the keys, and a list that scrolls under it is not a move', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div style="height:1500px">${selectKit('s', 'S', many)}${selectKit('p', 'P', many)}</div></div>`);
  const s = row.querySelector('#s'), [r0, , , r3] = optionsOf(s);
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // A pointer parked where a row will appear, on a select that has seen no pointer event over an option: opened by a key and
  // scrolled by more keys, the row that arrives under the parked pointer is not a move, and Enter picks what the keys chose.
  const p = row.querySelector('#p'), p3 = await (async () => { p.open = true; await soon(); const at = mid(optionsOf(p)[3]); p.open = false; await soon(); return at; })();
  await drive([{ move: p3 }]);
  p.focus();
  await press('ArrowDown');
  await frames2(); await wait(250);
  eq([isOpen(p), activeOf(p)], [true, 'v0'], 'a pointer parked where row 3 appears: the list opens on the chosen option, not on the row under the pointer');
  for (let i = 0; i < 12; i++) { await press('ArrowDown'); await frames2(); }
  await wait(300);
  eq(activeOf(p), 'v12', 'twelve Downs scroll the list under the parked pointer: the active option is still v12 after the list settled');
  await press('Enter');
  await settled();
  eq([isOpen(p), p.value], [false, 'v12'], 'Enter picks what the keys chose, not the row under the parked pointer');
  await drive([{ move: [3, 3] }]);
  await drive([{ click: mid(s) }]);
  await settled();
  const at = mid(r3);
  await press('Escape');
  await drive([{ move: [3, 3] }]);
  // The pointer really moves onto row 3.
  await drive([{ click: mid(s) }]);
  await settled();
  await drive([{ move: at }]);
  await settled();
  eq(activeOf(s), 'v3', 'a pointer that moved onto row 3 makes it the active option');
  // Then it rests, and the keys have the list.
  // WebKit sends its move for a list that scrolled under a still pointer about 100 ms after the scroll: read late, not at once.
  const seen = [];
  for (let i = 0; i < 9; i++) { await press('ArrowDown'); await frames2(); seen.push(activeOf(s)); }
  await wait(250);
  eq([seen, activeOf(s)], [['v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v12'], 'v12'], 'Down nine times past the fold, the pointer resting on row 3: one row at a time, and still on v12 after the list has settled, never back to the row under the pointer');
  await press('End'); await frames2(); await wait(250);
  eq(activeOf(s), 'v19', 'End goes to the last option');
  await press('Home'); await frames2(); await wait(250);
  eq(activeOf(s), 'v0', 'Home goes to the first');
  await drive([{ type: 'option 15' }]);
  await frames2(); await wait(250);
  eq(activeOf(s), 'v15', 'typing a string goes to its match');
  await press('Home', ...Array(12).fill('ArrowDown'));
  await frames2(); await wait(250);
  eq(activeOf(s), 'v12', 'twelve Downs from the top');
  await press('Enter');
  eq([s.value, isOpen(s)], ['v12', false], 'Enter picks what the keys chose, not the row under the pointer');
});

await test('ui-select: a touch or pen event over an option is a move only when its coordinates changed', async () => {
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px">${selectKit('s', 'S', Array.from({ length: 8 }, (_, i) => [`v${i}`, `Option ${i}`]))}</div>`);
  const s = row.querySelector('#s'), o3 = optionsOf(s)[3];
  s.scrollIntoView(); await settled();
  s.focus(); await press('ArrowDown'); await settled();
  const [x, y] = mid(o3), over = (dx) => o3.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'pen', clientX: x + dx, clientY: y }));
  eq([isOpen(s), activeOf(s)], [true, 'v0'], 'first: open on the chosen option');
  over(0); await settled();
  eq(activeOf(s), 'v3', 'a pen event at a new position makes the option active');
  await press('ArrowDown'); await settled();
  eq(activeOf(s), 'v4', 'a key moves on');
  over(0); await settled();
  eq(activeOf(s), 'v4', 'a pen event at the same position is no move');
  over(1); await settled();
  eq(activeOf(s), 'v3', 'a pen event at another position is');
});

await test('ui-select: a held key repeats arrows, Page keys and letters, and does nothing for Enter and Space', async () => {
  const fruit = [['apple', 'Apple'], ['apricot', 'Apricot'], ['banana', 'Banana'], ['blue', 'Blueberry'], ['cherry', 'Cherry']];
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f">${selectKit('s', 'S', fruit, 'value="banana"')}</form></div>`);
  const f = row.querySelector('#f'), s = row.querySelector('#s');
  const log = []; for (const type of ['input', 'change']) f.addEventListener(type, (e) => log.push(`${type}:${e.target.value}`));
  const submits = []; f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(1); });
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.focus();
  // A repeat is a keydown with repeat: true. Synthetic: the harness cannot hold a key; the first press of each is real.
  const again = (k) => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, repeat: true }); s.dispatchEvent(e); return e.defaultPrevented; };
  const state = () => [isOpen(s), activeOf(s), s.value, log.length];
  eq(state(), [false, null, 'banana', 0], 'first: closed');
  // Space held: it opens, and the repeat does not close it.
  await press(' ');
  eq(state(), [true, 'banana', 'banana', 0], 'Space opens');
  eq([again(' '), state()], [true, [true, 'banana', 'banana', 0]], 'a repeated Space does not pick or close, and is kept from the page');
  await press('Escape');
  // Enter held: it opens, and the repeats neither pick nor reopen.
  await press('Enter');
  eq(state(), [true, 'banana', 'banana', 0], 'Enter opens');
  eq([again('Enter'), again('Enter'), state()], [true, true, [true, 'banana', 'banana', 0]], 'repeated Enter does not pick: the list is still open and nothing fired');
  // Open on another option: a repeated Enter picks nothing; the press picks.
  await press('ArrowDown');
  eq(state(), [true, 'blue', 'banana', 0], 'moved to blue');
  eq([again('Enter'), again(' '), state()], [true, true, [true, 'blue', 'banana', 0]], 'repeated Enter and Space on the open list pick nothing');
  await press('Enter');
  eq([state(), log], [[false, null, 'blue', 2], ['input:blue', 'change:blue']], 'a real Enter picks it, once');
  // After the pick: the held key's repeats do not open it again.
  eq([again('Enter'), again(' '), state()], [true, true, [false, null, 'blue', 2]], 'repeats after the pick do not open the list again');
  eq(submits.length, 0, 'nothing submitted');
  // The keys that may repeat do.
  await press('ArrowDown');
  eq(state()[0], true, 'opened');
  const repeated = async (k) => { const prevented = again(k); await settled(); return [prevented, activeOf(s)]; };
  eq(await repeated('ArrowDown'), [true, 'cherry'], 'a repeated Down moves');
  eq(await repeated('ArrowUp'), [true, 'blue'], 'a repeated Up moves');
  eq(await repeated('PageUp'), [true, 'apple'], 'a repeated Page Up moves');
  eq(await repeated('End'), [true, 'cherry'], 'a repeated End moves');
  await press('Escape');
  eq([...await repeated('b'), isOpen(s)], [true, 'banana', true], 'a repeated letter is typeahead: it opens on the first match');
  await press('Escape');
});

await test('ui-select: Tab from an open list that scrolls picks the option and focus goes to the next control, not to the list', async () => {
  const many = Array.from({ length: 29 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><form id="f"><ui-input id="before" name="before" aria-label="Before"></ui-input>${selectKit('s', 'S', many)}<ui-input id="after" name="after" aria-label="After"></ui-input></form></div>`);
  const s = row.querySelector('#s'), before = row.querySelector('#before'), after = row.querySelector('#after'), list = listOf(s);
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.focus();
  await press('ArrowDown', 'ArrowDown', 'ArrowDown');
  eq([isOpen(s), activeOf(s), list.scrollHeight > list.clientHeight, after.contains(document.activeElement)], [true, 'v2', true, false], 'first: open on a list longer than its cap, focus on the select');
  await press('Tab');
  await settled();
  eq([isOpen(s), s.value, after.contains(document.activeElement), document.activeElement === document.body, list.contains(document.activeElement)], [false, 'v2', true, false, false], 'Tab picked, closed, and focus is inside the next control');
  s.focus(); await settled();
  await press('ArrowDown', 'ArrowDown');
  await drive([{ press: 'Shift+Tab' }]);
  await settled();
  eq([isOpen(s), s.value, before.contains(document.activeElement), list.contains(document.activeElement)], [false, 'v3', true, false], 'Shift+Tab picks and closes too, and focus goes to the control before, not to the list');
});

await test('ui-select: the combobox has the chosen text as its value, is required when it is, and names its list', async () => {
  const opts = '<ui-option value="a">Alpha</ui-option><ui-option value="b">Bravo</ui-option>';
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><ui-select id="a" name="a" aria-label="A" value="b"><div data-part="list">${opts}</div></ui-select><ui-select id="p" name="p" aria-label="P" placeholder="Pick"><div data-part="list">${opts}</div></ui-select><ui-field label="Region" id="fld"><ui-select id="r" name="r"><div data-part="list">${opts}</div></ui-select></ui-field><label for="own" id="ownl">Own</label><ui-select id="own" name="own"><div data-part="list">${opts}</div></ui-select><ui-select id="mine" aria-label="Sel"><div data-part="list" aria-label="Mine">${opts}</div></ui-select></div>`);
  const q = (id) => row.querySelector('#' + id), part = (id) => q(id).querySelector(':scope > [data-part="value"]');
  q('a').scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  // The value: the chosen text is not hidden from the accessibility tree, the placeholder is.
  eq([part('a').textContent, part('a').getAttribute('aria-hidden'), part('p').textContent, part('p').getAttribute('aria-hidden')], ['Bravo', null, 'Pick', 'true'], 'closed: the chosen text is exposed as the value, the placeholder is not');
  q('a').open = true; await soon();
  eq(part('a').getAttribute('aria-hidden'), 'true', 'open: the listbox\'s selected option is read as the value, so the box\'s copy is hidden');
  q('a').open = false; await soon();
  eq(part('a').getAttribute('aria-hidden'), null, 'closed again: exposed');
  q('p').value = 'a'; await soon();
  eq([part('p').textContent, part('p').getAttribute('aria-hidden')], ['Alpha', null], 'a placeholder select with a value: exposed');
  q('p').value = ''; await soon();
  eq(part('p').getAttribute('aria-hidden'), 'true', 'and hidden again when the value is empty');
  // Required follows the property.
  eq([q('a').internals.ariaRequired, q('p').internals.ariaRequired], [null, null], 'not required: no aria-required');
  q('p').required = true; await soon();
  eq(q('p').internals.ariaRequired, 'true', 'required: aria-required true');
  q('p').required = false; await soon();
  eq(q('p').internals.ariaRequired, null, 'not required again');
  // The list is named from the select.
  const name = (id) => [listOf(q(id)).getAttribute('aria-label'), listOf(q(id)).getAttribute('aria-labelledby')];
  eq(name('a'), ['A', null], 'the select\'s aria-label is copied to the list');
  q('a').setAttribute('aria-label', 'A2'); await soon();
  eq(name('a'), ['A2', null], 'and follows a change');
  q('a').setAttribute('aria-labelledby', 'ownl'); await soon();
  eq(name('a'), [null, 'ownl'], 'an aria-labelledby wins and is copied');
  q('a').removeAttribute('aria-labelledby'); await soon();
  eq(name('a'), ['A2', null], 'and back');
  eq([listOf(q('r')).getAttribute('aria-labelledby') === q('fld').querySelector('[data-part="label"]').id, listOf(q('r')).getAttribute('aria-label')], [true, null], 'a ui-field\'s label, which it writes after the select has connected, names the list');
  eq([name('own'), listOf(q('own')).getAttribute('aria-labelledby') === q('ownl').id], [[null, 'ownl'], true], 'a label for the select names the list');
  q('mine').setAttribute('aria-label', 'Other'); await soon();
  eq(name('mine'), ['Mine', null], 'a name the author wrote on the list is kept');
});

await test('ui-select: the open list sets overscroll-behavior contain, is as wide as the widest step or the viewport at most, is capped by the room, follows its options, and drops an active option that goes', async () => {
  const many = Array.from({ length: 20 }, (_, i) => [`v${i}`, `Option ${i}`]);
  const wideText = 'W'.repeat(400);
  const row = await mount(`<div class="scope" style="font-size:14px;width:300px;margin:40px"><div style="height:1500px">${selectKit('s', 'S', many)}${selectKit('w', 'W', [['w1', wideText], ['w2', 'Short']])}${selectKit('d', 'D', [['a', 'Alpha'], ['b', 'Bravo'], ['c', 'Charlie', 1], ['e', 'Echo']], 'value="c"')}${selectKit('g', 'G', [['a', 'A'], ['b', 'B'], ['c', 'C']])}${selectKit('fresh', 'Fresh', many)}</div></div>`);
  const q = (id) => row.querySelector('#' + id);
  const s = q('s'), r2 = (v) => Math.round(v * 100) / 100;
  s.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  s.open = true; await soon();
  eq([getComputedStyle(listOf(s)).overscrollBehaviorY], ['contain'], 'the list sets overscroll-behavior: contain (the browser then keeps a wheel at its end off the page; only the style is asserted)');
  s.open = false; await soon();
  // An option wider than the viewport.
  const w = q('w');
  w.open = true; await soon();
  const wl = listOf(w).getBoundingClientRect();
  const capOf = (at) => { const i = document.createElement('i'); i.style.cssText = 'position:absolute;display:block;height:0;width:var(--popup-cap)'; at.append(i); const x = i.getBoundingClientRect().width; i.remove(); return x; };
  const cap = Math.min(window.innerWidth, capOf(w.parentElement));
  eq([r2(wl.width), r2(wl.left), optionsOf(w)[0].scrollWidth > wl.width], [r2(cap), r2(Math.min(w.getBoundingClientRect().left, window.innerWidth - cap)), true], 'an option wider than the cap: the list is the widest step (--popup-cap) or the viewport, whichever is less, at the box\'s start edge, and the option is cut');
  w.open = false; await soon();
  // A disabled chosen option is not made active on open.
  const d = q('d');
  d.focus();
  await press('ArrowDown');
  eq([isOpen(d), activeOf(d), optionsOf(d).filter((o) => o.matches(':state(active)')).length, optionsOf(d)[2].matches(':state(selected)')], [true, null, 0, true], 'a chosen option that is disabled: it is selected but not active when the list opens');
  await press('Escape');
  // Re-placed when options come and go while open; an active option that is removed or disabled is dropped.
  const g = q('g');
  g.focus();
  await press('ArrowDown');
  const gl = listOf(g), h = () => r2(gl.getBoundingClientRect().height);
  eq([h(), activeOf(g)], [100, 'a'], 'open on three options');
  gl.append(Object.assign(document.createElement('ui-option'), { value: 'd', textContent: 'D' }), Object.assign(document.createElement('ui-option'), { value: 'e', textContent: 'E' }));
  await soon();
  eq(h(), 160, 'two options added while open: the list is taller');
  await press('ArrowDown', 'ArrowDown');
  eq(activeOf(g), 'c', 'moved to c');
  optionsOf(g)[2].remove();
  await soon();
  eq([activeOf(g), g.getAttribute('aria-activedescendant'), h(), isOpen(g)], [null, null, 130, true], 'the active option was removed: none is active, and the list is shorter');
  await press('ArrowDown');
  eq(activeOf(g), 'a', 'the keys go on from the top');
  await press('ArrowDown', 'ArrowDown');
  eq(activeOf(g), 'd', 'moved to d');
  optionsOf(g)[2].disabled = true;
  await soon();
  eq([activeOf(g), g.getAttribute('aria-activedescendant')], [null, null], 'the active option became disabled: none is active');
  await press('Escape');
  // The list opens on a chosen option that is out of its first view, and shows it. A fresh select: its list has never scrolled.
  const fresh = q('fresh');
  fresh.value = 'v17';
  await soon();
  eq(listOf(fresh).scrollTop, 0, 'first: the list has not scrolled');
  fresh.open = true; await soon();
  const list = listOf(fresh), lb = list.getBoundingClientRect(), ob = optionsOf(fresh)[17].getBoundingClientRect();
  eq([activeOf(fresh), list.scrollTop > 0, ob.top >= lb.top && ob.bottom <= lb.bottom], ['v17', true, true], 'opened on the chosen option, scrolled to it, in view');
  fresh.open = false; await soon();
});

await test('ui-select: a list that fits neither below nor above stays inside a short viewport, and a box that scrolls out of its container takes its list with it', async () => {
  const frame = document.createElement('iframe');
  const css = (path) => new URL(path, import.meta.url).href;
  frame.style.cssText = 'width:600px;height:300px;border:0;display:block';
  const many = Array.from({ length: 12 }, (_, i) => `<ui-option value="v${i}">Option ${i}</ui-option>`).join('');
  frame.srcdoc = `<!doctype html>${pageSheets()}<body style="margin:0;font-size:14px"><div style="height:120px"></div><div style="width:300px"><ui-select id="s" aria-label="S"><div data-part="list">${many}</div></ui-select></div><div style="height:90px"></div><div style="width:300px"><ui-select id="t" aria-label="T"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select></div>`;
  stage.append(frame);
  await new Promise((r) => frame.addEventListener('load', r, { once: true }));
  const win = frame.contentWindow, doc = frame.contentDocument;
  for (const file of ['select/select.define.js', 'option/option.define.js']) await new Promise((resolve, reject) => { const sc = doc.createElement('script'); sc.type = 'module'; sc.src = css('../components/' + file); sc.onload = resolve; sc.onerror = reject; doc.head.append(sc); });
  await win.customElements.whenDefined('ui-select');
  await wait(100);
  const s = doc.getElementById('s'), list = s.querySelector('[data-part="list"]'), view = doc.documentElement.clientHeight;
  eq([view, s.getBoundingClientRect().bottom], [300, 150], 'first: a 300px viewport, the box ends at 150');
  s.open = true; await wait(100);
  // L-388: the list takes the side with more room (below: 300 less the box's end at 150) less one margin, scrolls inside it and never covers the box.
  const lb = list.getBoundingClientRect();
  eq([Math.round(lb.height * 100) / 100, lb.top >= 150 - 0.5, lb.bottom <= view + 0.5, list.scrollHeight > list.clientHeight], [145, true, true, true], 'the room below less one margin, off the box, scrolling');
  s.open = false; await wait(50);
  // Near the bottom the list opens above the box, so its place depends on its height: when options come while it is open it stays against the box.
  const t = doc.getElementById('t'), tl = t.querySelector('[data-part="list"]');
  const gapAbove = () => Math.round((t.getBoundingClientRect().top - tl.getBoundingClientRect().bottom) * 100) / 100;
  t.open = true; await wait(100);
  eq([gapAbove(), Math.round(tl.getBoundingClientRect().height)], [5, 100], 'near the bottom the list opens above the box, one margin away');
  for (const v of ['d', 'e']) { const o = doc.createElement('ui-option'); o.value = v; o.textContent = v.toUpperCase(); tl.append(o); }
  await wait(100);
  eq([gapAbove(), Math.round(tl.getBoundingClientRect().height)], [5, 160], 'two options added while it is open: the list grows upwards and stays one margin from the box');
  t.open = false; await wait(50);
  frame.remove();
  // The box scrolls out of its container: the list does not stay drawn where it was.
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><div id="box" style="height:200px;width:300px;overflow:auto"><div style="height:900px;padding-top:50px"><ui-select id="s" aria-label="S"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div></div></div>');
  const box = row.querySelector('#box'), u = row.querySelector('#s');
  box.scrollIntoView(); await settled();
  await drive([{ move: [3, 3] }]);
  u.open = true; await soon();
  eq([u.open, isOpen(u)], [true, true], 'first: open, the box in view');
  box.scrollTop = 30; await frames2(); await wait(100);
  eq([u.open, isOpen(u)], [true, true], 'a box that is partly out of view keeps its list');
  box.scrollTop = 400;
  eq(await until(() => !u.open), true, 'a box scrolled out of its container closes the list');
  eq([isOpen(u), u.getAttribute('aria-expanded')], [false, 'false'], 'hidden, and the box says so');
  box.scrollTop = 0; await frames2(); await soon();
  eq(u.open, false, 'scrolled back: it stays closed');
});

await test('ui-select: options defined after the select are read as they will be, and the upgrade changes nothing', async () => {
  // One page defines a tag once, so this runs in a frame that has the select and not yet the option.
  const frame = document.createElement('iframe');
  const url = (path) => new URL(path, import.meta.url).href;
  frame.style.cssText = 'width:600px;height:300px;border:0;display:block';
  frame.srcdoc = `<!doctype html>${pageSheets()}<body style="font-size:14px"><form id="f"><ui-select id="a" name="a" aria-label="A"><div data-part="list"><ui-option value="x" disabled>X</ui-option><ui-option>Two</ui-option><ui-option id="late">Three</ui-option></div></ui-select></form>`;
  stage.append(frame);
  await new Promise((r) => frame.addEventListener('load', r, { once: true }));
  const win = frame.contentWindow, doc = frame.contentDocument;
  const load = (file) => new Promise((resolve, reject) => { const sc = doc.createElement('script'); sc.type = 'module'; sc.src = url(`../components/${file}`); sc.onload = resolve; sc.onerror = reject; doc.head.append(sc); });
  await load('select/select.define.js');
  await win.customElements.whenDefined('ui-select');
  await wait(100);
  const a = doc.getElementById('a'), late = doc.getElementById('late'), shown = () => a.querySelector('[data-part="value"]').textContent;
  const f = doc.getElementById('f');
  eq([win.customElements.get('ui-option'), a.value, shown(), Object.fromEntries(new win.FormData(f))], [undefined, 'Two', 'Two', { a: 'Two' }], 'first: no option class; the first option that is not disabled, its text as its value');
  late.value = 'q';
  a.value = 'q'; await wait(50);
  eq([a.value, shown()], ['q', 'Three'], 'a value property written on an option that is not defined yet is read');
  a.value = 'Two'; await wait(50);
  eq([a.value, shown()], ['Two', 'Two'], 'and a text value is found');
  await load('option/option.define.js');
  await win.customElements.whenDefined('ui-option');
  await wait(100);
  const options = [...a.querySelectorAll('ui-option')];
  eq([options.map((o) => o.value), options.map((o) => o.matches(':state(selected)')), options.map((o) => o.disabled), late.getAttribute('value'), a.value, shown(), Object.fromEntries(new win.FormData(f))], [['x', 'Two', 'q'], [false, true, false], [true, false, false], 'q', 'Two', 'Two', { a: 'Two' }], 'defined: the same values, the same choice, the property is now an attribute, the chosen option is selected');
  a.value = 'q'; await wait(50);
  eq([a.value, shown(), options.map((o) => o.matches(':state(selected)'))], ['q', 'Three', [false, false, true]], 'and it can be picked by value');
  frame.remove();
});

await test('geometry: ui-select at 14px and 22px: a control\'s box, its ends cells (D85): text two margins in, the chevron and an icon in H-square cells inside the border, and the whole box opens the list', async () => {
  const opts = '<div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div>';
  const row = await mount(`<div class="scope" style="font-size:14px;width:400px"><ui-input id="n"></ui-input><ui-select id="s" aria-label="s">${opts}</ui-select><ui-select id="w" aria-label="w"><ui-icon name="house"></ui-icon>${opts}</ui-select><ui-field-group layout="inline"><ui-field label="One" id="a"><ui-select name="a">${opts}</ui-select></ui-field><ui-field label="Two" id="b"><ui-input name="b"></ui-input></ui-field></ui-field-group></div><div class="scope" style="font-size:22px;width:400px"><ui-select id="big" aria-label="big">${opts}</ui-select></div>`);
  stage.scrollIntoView();
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const r2 = (v) => Math.round(v * 100) / 100;
  const rect = (el) => el.getBoundingClientRect();
  const val = (box) => box.querySelector(':scope > [data-part="value"]');
  const startOf = (box) => r2(rect(val(box)).left - rect(box).left + px(val(box), 'paddingLeft'));
  const endOf = (box) => r2(rect(box).right - rect(val(box)).right + px(val(box), 'paddingRight'));
  const fromEnd = (box, el) => r2(rect(box).right - rect(el).right);
  const q = (sel) => stage.querySelector(sel);
  const n = q('#n'), s = q('#s'), w = q('#w'), big = q('#big');
  eq([rect(s).height, px(s, 'borderTopLeftRadius') === px(n, 'borderTopLeftRadius'), px(s, 'borderTopLeftRadius')], [30, true, 8], '14px: a control tall, with a control\'s corner');
  eq([startOf(s), endOf(s), px(val(s), 'paddingLeft'), px(val(s), 'paddingRight')], [10, 29, 0, 0], 'text two margins (D112) from the start, no padding; it stops at H − B, the chevron\'s cell and the border, from the end');
  const chevron = s.querySelector('[data-part="chevron"]');
  const glyphFromEnd = (box, el) => r2(rect(box).right - (rect(el.querySelector('svg')).left + rect(el.querySelector('svg')).width / 2));
  eq([rect(chevron).width, fromEnd(s, chevron), rect(chevron.querySelector('svg')).width, glyphFromEnd(s, chevron), getComputedStyle(chevron).pointerEvents], [28, 1, 14, 15, 'none'], 'the chevron: a square cell H − 2B inside the border, an sm glyph (F, L-117) centred in it, on H / 2');
  const icon = w.querySelector('ui-icon');
  eq([r2(rect(icon).left - rect(w).left), rect(icon).width, startOf(w)], [1, 28, 29], 'with an icon: its square cell inside the border, H − 2B, text at H − B');
  const a = q('#a ui-select'), b = q('#b ui-input');
  eq([rect(a).left === rect(b).left, rect(a).width === rect(b).width, rect(a).height === rect(b).height], [true, true, true], 'in an inline group a select and an input line up');
  const bigChevron = big.querySelector('[data-part="chevron"]');
  eq([rect(big).height, startOf(big), rect(bigChevron).width, fromEnd(big, bigChevron), rect(bigChevron.querySelector('svg')).width, glyphFromEnd(big, bigChevron)], [62, 26, 60, 1, 22, 31], '22px: text at 2M = 26 (D112), the chevron a 60 cell (H − 2B), its glyph on 31 = H / 2');
  // A trusted press on the chevron, then on the icon, then on the text opens the list; a press on the open box closes it.
  const list = listOf(s), wlist = listOf(w);
  s.scrollIntoView(); await settled();
  eq([list.matches(':popover-open'), wlist.matches(':popover-open')], [false, false], 'closed first');
  await drive([{ click: mid(chevron) }]);
  await settled();
  eq(list.matches(':popover-open'), true, 'a press on the chevron opens the list');
  await drive([{ click: mid(chevron) }]);
  await settled();
  eq(list.matches(':popover-open'), false, 'and a press on the chevron again closes it');
  w.scrollIntoView(); await settled();
  await drive([{ click: mid(icon) }]);
  await settled();
  eq([wlist.matches(':popover-open'), document.activeElement === w], [true, true], 'a press on the icon opens the list and focuses the box');
  await press('Escape');
  await drive([{ click: mid(val(w)) }]);
  await settled();
  eq(wlist.matches(':popover-open'), true, 'a press on the text opens it');
  await press('Escape');
});

await test('ui-select: the value attribute and a list rebuild in one task, then the chosen option leaving: the shown text is old before the await and new after, whether settled was read before the mutations (0 to 6 microtasks before) or after', async () => {
  for (const at of [null, 0, 1, 2, 3, 4, 5, 6]) {
    const f = await form(selectKit('s', 'S', [['a', 'A'], ['b', 'B']], 'value="b"'));
    const s = f.querySelector('ui-select'), shown = () => s.querySelector(':scope > [data-part="value"]').textContent;
    eq([s.value, shown()], ['b', 'B'], 'first (' + at + ')');
    const early = at === null ? null : s.settled;
    for (let i = 0; i < at; i++) await null;
    s.setAttribute('value', 'y');
    const list = s.querySelector('[data-part="list"]');
    list.replaceChildren(...['x', 'y', 'z'].map((v) => Object.assign(document.createElement('ui-option'), { value: v, textContent: v.toUpperCase() })));
    const late = s.settled;
    if (at === 0) eq(early === late, true, 'one period: the read before and the read after are the same promise');
    eq(shown(), 'B', 'before the await the part still shows the old text (' + at + ')');
    eq(await late, undefined, 'resolves to undefined');
    eq([s.value, shown(), data(f).s], ['y', 'Y', 'y'], 'after the await: the new option is chosen, shown and submitted (' + at + ')');
    // The chosen option leaves, one task later (so that no hop of the first period is left to cover it): the select's observer makes the new choice, and an effect shows it.
    await task();
    const leaving = at === null ? null : s.settled;
    for (let i = 0; i < at; i++) await null;
    s.querySelector('ui-option[value="y"]').remove();
    const after = s.settled;
    eq(shown(), 'Y', 'before the await the part still shows the option that left (' + at + ')');
    await after;
    eq([s.value, shown(), data(f).s], ['x', 'X', 'x'], 'after the await the first enabled option is chosen, shown and submitted (' + at + ', read ' + (leaving ? 'before' : 'only after') + ')');
  }
});

await test('ui-select: markup parsed after the kit is defined: settled resolves only once parsing has ended', async () => {
  const frame = document.createElement('iframe');
  frame.src = new URL('./parse.html', import.meta.url).href;
  const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
  document.body.append(frame);
  try {
    await loaded; await soon();
    const [state, value] = frame.contentWindow.settledAt ?? [null, null];
    eq([state === 'loading', state === null, value], [false, false, undefined], 'p1.settled, read by a script at the end of the body, resolved after parsing and to undefined (the readyState then is ' + state + ')');
  } finally { frame.remove(); }
});

for (const f of [10, 14, 22]) {
  await test(`ui-select: the list's width at ${f}px: at least the box's, else its widest option rounded up to a whole number of control heights, at most the widest step, where an option is cut with an ellipsis; an option's icon sits one margin in and its text a slot and a gap further, as before`, async () => {
    const long = 'Europe, the Middle East, Africa and every territory overseas that reports to the regional office';
    const row = await mount(`<div class="scope" id="w" style="font-size:${f}px;margin:40px">${selectKit('narrow', 'Narrow', [['a', 'Alpha'], ['b', 'Bravo and Charlie together']], 'style="width:4em"')}`
      + `${selectKit('wide', 'Wide', [['a', 'A'], ['b', 'B']], 'style="width:30em"')}${selectKit('long', 'Long', [['l', long], ['s', 'Short']], 'style="width:4em"')}`
      + `<ui-select id="ic" aria-label="Icon" style="width:4em"><div data-part="list"><ui-option value="g"><ui-icon name="globe"></ui-icon>Globe</ui-option><ui-option value="p">Plain</ui-option></div></ui-select></div>`);
    const len = (v) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;height:0;width:${v}`; row.append(i); const x = i.getBoundingClientRect().width; i.remove(); return x; };
    const step = len('var(--popup-step)'), cap = Math.min(len('var(--popup-cap)'), window.innerWidth);
    const content = (s) => parseFloat(listOf(s).style.getPropertyValue('--popup-content'));
    const q = (id) => row.querySelector('#' + id);
    for (const [id, want] of [
      ['narrow', (s) => Math.ceil(content(s) / step - 0.001) * step],
      ['wide', (s) => s.getBoundingClientRect().width],
      ['long', () => cap],
    ]) {
      const s = q(id);
      s.open = true; await soon();
      const w = listOf(s).getBoundingClientRect().width;
      if (id === 'narrow') eq([content(s) > s.getBoundingClientRect().width, Math.abs(w / step - Math.round(w / step)) < 0.001], [true, true], `narrow: wider than its box, in whole steps (${w / step})`);
      if (id === 'wide') eq(content(s) < s.getBoundingClientRect().width, true, 'wide: its options are narrower than its box');
      if (Math.abs(w - want(s)) > 0.02) throw new Error(`${id}: the list is ${w} wide, expected ${want(s)}`);
      if (id === 'long') {
        const o = optionsOf(s)[0], st = getComputedStyle(o);
        eq([o.scrollWidth > o.clientWidth, st.textOverflow, st.whiteSpace, o.value, o.textContent], [true, 'ellipsis', 'nowrap', 'l', long], 'long: the option is cut with an ellipsis on one line, its text whole');
      }
      s.open = false; await soon();
    }
    const ic = q('ic');
    ic.open = true; await soon();
    // D85: the icon fills the start cell, H square (a row has no border); the text starts at H after it, and at the row's empty end, its radius
    // (half its height; the user, 2026-11-28), without.
    const [g, p] = optionsOf(ic), icon = g.querySelector('ui-icon'), h = len('var(--control-height)'), E = len('var(--control-margin)');
    const gr = g.getBoundingClientRect(), ir = icon.getBoundingClientRect();
    if (Math.abs(ir.left - gr.left) > 0.02 || Math.abs(ir.width - h) > 0.02 || Math.abs(ir.height - gr.height) > 0.02) throw new Error(`the icon fills its cell: at ${ir.left - gr.left}, ${ir.width} by ${ir.height}`);
    if (Math.abs(textLeft(g) - gr.left - h) > 0.6 || Math.abs(textLeft(p) - p.getBoundingClientRect().left - E) > 0.6) throw new Error(`text: ${textLeft(g) - gr.left} after an icon, ${textLeft(p) - p.getBoundingClientRect().left} without`);
    ic.open = false; await soon();
  });
}

// L-044: right to left, the list is the mirror of ltr's (since L-383 by the :dir(rtl) insets of select.css, as the other popups'); it stands beside their rtl tests.
await test('ui-select: under dir=rtl the list is the mirror of ltr\'s: under the box from its right edge, slid inside the viewport at the left edge, flipped above near the bottom', async () => {
  await mirrored('the list', (dir, at) => `<div class="scope" dir="${dir}" style="font-size:14px"><ui-select id="s" aria-label="Region" style="position:fixed;width:120px;${at}"><div data-part="list"><ui-option value="a">Europe and the rest</ui-option><ui-option value="b">Asia</ui-option></div></ui-select></div>`,
    async () => { document.getElementById('s').open = true; return listOf(document.getElementById('s')); });
});

await test('ui-select: an option\'s end part is not its label: the box shows the label alone, items() and setValue read it, and typeahead matches the label and never the end part', async () => {
  fastTypeahead();
  const w = await mount('<div class="scope" style="font-size:14px;width:300px;margin:40px"><ui-select id="s" aria-label="Command" value="save"><div data-part="list"><ui-option value="new"><span data-part="label">New file</span><span data-part="end">Ctrl N</span></ui-option><ui-option value="save"><span data-part="label">Save</span><span data-part="end">Ctrl S</span></ui-option><ui-option value="open"><span data-part="label">Open</span><span data-part="end">Zed</span></ui-option></div></ui-select></div>');
  const s = w.querySelector('#s');
  await settled();
  eq(s.querySelector('[data-part="value"]').textContent, 'Save', 'the box shows the label, without the end part');
  eq(s.items().map((i) => i.label), ['New file', 'Save', 'Open'], 'items() names the labels');
  eq(s.setValue('Open'), true, 'a label names its option, ignoring the end part');
  eq(s.setValue('Open Zed'), false, 'the label and the end part together name nothing');
  s.focus(); await settled();
  await drive([{ type: 'z' }]);
  await settled();
  eq([s.open, s.value], [false, 'open'], 'z, an end part\'s first letter, matches nothing: the list stays closed');
  await typeaheadExpired();
  await drive([{ type: 'n' }]);
  await settled();
  eq(s.querySelector('ui-option:state(active)')?.getAttribute('value'), 'new', 'n matches the label New file');
});

// L-117: the chevron is the small icon size (F), a square, centred in its cell both ways. Fails on the md glyph (the small icon F, 10, 14 and 22px, against md: 11 at 10, 17 at 14, 29 at 22).
await test('ui-select: the chevron at the small icon size, 10, 14 and 22px: the glyph is F square and centred in its cell and on the box\'s line', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:400px"><ui-select aria-label="s"><div data-part="list"><ui-option value="a">Alpha</ui-option></div></ui-select><ui-select aria-label="w"><ui-icon name="house"></ui-icon><div data-part="list"><ui-option value="a">Alpha</ui-option></div></ui-select></div>`);
    await settled(); await frames2();
    const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;width:var(--control-icon-sm)'; w.append(probe); const sm = probe.getBoundingClientRect().width; probe.remove();
    for (const s of w.querySelectorAll('ui-select')) {
      const ch = s.querySelector(':scope > [data-part="chevron"]'), c = ch.getBoundingClientRect(), g = ch.querySelector('svg').getBoundingClientRect(), b = s.getBoundingClientRect();
      const near = (a, e, what) => { if (!(Math.abs(a - e) <= 0.02)) throw new Error(`${F}px: ${what}: expected ${e}, got ${a}`); };
      near(sm, F, 'the small icon is F'); near(g.width, sm, 'glyph width'); near(g.height, sm, 'glyph height');
      near(g.left + g.width / 2, c.left + c.width / 2, 'centred in its cell, across'); near(g.top + g.height / 2, c.top + c.height / 2, 'centred in its cell, down');
      near(g.top + g.height / 2, b.top + b.height / 2, 'centred on the box\'s line');
    }
  }
});

// D112 (the user, 2026-12-06, "Option D"): text sits two margins from the outer edge of what it sits in, so an open list's first row's text is on the box's own text line,
// whatever the size. Red on the old H / 2 row end (text M + H / 2 from the list, 12.5 off the box's at 14px).
await test('ui-select: an open list\'s first row text is on the box\'s text line, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:400px"><ui-select id="s" value="a" aria-label="s"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div></ui-select></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const s = root.querySelector('#s');
    s.scrollIntoView(); await settled();
    await drive([{ click: mid(s) }]); await settled();
    const [o0] = optionsOf(s), v = s.querySelector(':scope > [data-part="value"]');
    const off = textLeft(o0) - textLeft(v);
    if (Math.abs(off) > 0.5) throw new Error(`${F}px: the first row's text is ${off}px off the box's text line`);
    s.open = false; await soon();
  }
});

await test('ui-select: geometry at 10, 14 and 22px: the box is H tall, its text starts two margins in (D112), the chevron is a square cell H − 2B wide against the border holding a glyph F across', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, B = 1;
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:30em"><ui-select aria-label="s" style="width:20em"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div></ui-select></div>`);
    const box = root.firstElementChild, val = box.querySelector(':scope > [data-part="value"]'), chevron = box.querySelector(':scope > [data-part="chevron"]');
    const near = (a, e, what) => { if (!(Math.abs(a - e) <= 0.02)) throw new Error(`${F}px: ${what}: expected ${e}, got ${a}`); };
    const b = box.getBoundingClientRect(), v = val.getBoundingClientRect(), c = chevron.getBoundingClientRect(), g = chevron.querySelector('svg').getBoundingClientRect();
    near(b.height, H, 'the box is H tall');
    near(v.left + px(val, 'paddingLeft') - b.left, 2 * M, 'the text starts two margins from the outer edge');
    near(c.width, H - 2 * B, 'the chevron cell is H − 2B wide');
    near(c.height, H - 2 * B, 'and as tall');
    near(b.right - c.right, B, 'its cell meets the border');
    near(g.width, F, 'the glyph is F across');
    near(b.right - (g.left + g.width / 2), H / 2, 'and centred on H / 2 from the end edge');
  }
});

const days = (attrs = '') => `<ui-select name="day" aria-label="Days"${attrs} multiple><div data-part="list"><ui-option value="mon">Monday</ui-option><ui-option value="tue">Tuesday</ui-option><ui-option value="wed" disabled>Wednesday</ui-option><ui-option value="thu">Thursday</ui-option></div></ui-select>`;
const boxText = (box) => box.querySelector(':scope > [data-part="value"]').textContent;
const entries = (f, name) => new FormData(f).getAll(name);

await test('ui-select multiple: a press toggles an option and the list stays open; the box names them in option order; the form gets an entry each; a reset returns to the attribute', async () => {
  const f = await form(days(' placeholder="Any day" required'));
  const box = f.querySelector('ui-select'), [mon, tue, wed, thu] = optionsOf(box), log = [];
  box.addEventListener('beforechange', (e) => log.push([e.detail.key, [...e.detail.value], e.detail.reason]));
  box.addEventListener('change', () => log.push(['change', entries(f, 'day')]));
  eq([box.values, box.value, boxText(box), entries(f, 'day'), box.validity.valueMissing, box.validationMessage, listOf(box).getAttribute('aria-multiselectable')], [[], '', 'Any day', [], true, 'Please select an item in the list.', 'true'], 'nothing chosen at first');
  await drive([{ click: mid(box) }]); await settled();
  await drive([{ click: mid(thu) }]); await settled();
  eq([isOpen(box), box.values, boxText(box), thu.internals.ariaSelected, box.checkValidity()], [true, ['thu'], 'Thursday', 'true', true], 'one chosen, the list open');
  await drive([{ click: mid(mon) }, { click: mid(wed) }]); await settled();
  eq([isOpen(box), box.values, box.value, boxText(box), entries(f, 'day')], [true, ['mon', 'thu'], 'mon', 'Monday, Thursday', ['mon', 'thu']], 'in option order, whatever order they were chosen in; a disabled one is not taken');
  await drive([{ move: mid(tue) }]); await settled();
  eq([getComputedStyle(mon).backgroundColor === color('var(--color-track)'), getComputedStyle(tue).backgroundColor === color('var(--color-track)')], [true, false], 'a chosen row keeps its own ground, the row under the pointer its tint');
  await drive([{ click: mid(thu) }]); await settled();
  eq([isOpen(box), box.values, thu.internals.ariaSelected], [true, ['mon'], 'false'], 'a second press takes it out');
  eq(log, [['values', ['thu'], 'item-press'], ['change', ['thu']], ['values', ['mon', 'thu'], 'item-press'], ['change', ['mon', 'thu']], ['values', ['mon'], 'item-press'], ['change', ['mon']]], 'one change each');
  await drive([{ click: mid(box) }]); await settled();
  eq([isOpen(box), box.values], [false, ['mon']], 'a press on the box closes it and keeps the choice');
  f.reset(); await soon();
  eq([box.values, boxText(box), entries(f, 'day')], [[], 'Any day', []], 'a reset empties it');
  box.setAttribute('value', 'tue'); await soon();
  eq([box.values, boxText(box)], [['tue'], 'Tuesday'], 'the value attribute is its start');
  box.values = ['mon']; f.reset(); await soon();
  eq(box.values, ['tue'], 'and what a reset returns to');
});

await test('ui-select multiple: the keys: Enter and Space toggle, Alt+Up, Tab and Escape close and toggle nothing; a refused toggle changes nothing and the list stays; a release after the opening press toggles', async () => {
  const f = await form(`${days()}<span id="after" tabindex="0">after</span>`), box = f.querySelector('ui-select'), [mon, tue] = optionsOf(box);
  eq([box.values, boxText(box)], [[], ''], 'no placeholder: still nothing is chosen for the person');
  box.focus();
  await press('ArrowDown', 'ArrowDown', 'Enter'); await settled();
  eq([isOpen(box), box.values], [true, ['mon']], 'Enter toggles the active option');
  await press('ArrowDown', 'Space', 'Space', 'Space'); await settled();
  eq([isOpen(box), box.values], [true, ['mon', 'tue']], 'Space three times: in, out, in');
  await press('End', 'Alt+ArrowUp'); await settled();
  eq([isOpen(box), box.values], [false, ['mon', 'tue']], 'Alt+Up closes and toggles nothing');
  await press('ArrowDown'); await settled();
  eq([isOpen(box), box.getAttribute('aria-activedescendant') === mon.id], [true, true], 'it opens on the first chosen option');
  await press('End', 'Escape'); await settled();
  eq([isOpen(box), box.values], [false, ['mon', 'tue']], 'Escape');
  await press('ArrowDown', 'End', 'Tab'); await settled();
  eq([isOpen(box), box.values, document.activeElement?.id], [false, ['mon', 'tue'], 'after'], 'Tab closes it, toggles nothing and moves on');
  box.addEventListener('beforechange', (e) => e.preventDefault(), { once: true });
  await drive([{ click: mid(box) }]); await settled();
  await drive([{ click: mid(tue) }]); await settled();
  eq([isOpen(box), box.values], [true, ['mon', 'tue']], 'refused: as it was, the list open');
  await press('Escape'); await settled();
  const at = mid(box); await drive([{ down: at }]); await settled();
  await drive([{ move: mid(tue) }, { up: mid(tue) }]); await settled();
  eq([isOpen(box), box.values], [true, ['mon']], 'a press on the box released over an option toggles it once');
  await press('Escape');
});

await test('ui-select multiple: written values, setValues and setValue, options that come and go, what the browser restores, and multiple turned off', async () => {
  const f = await form(days()), box = f.querySelector('ui-select'), log = [];
  box.addEventListener('beforechange', (e) => log.push([e.detail.key, e.detail.reason])); box.addEventListener('change', () => log.push('change'));
  box.values = ['thu', 'fri', 'mon', 'mon']; await soon();
  eq([box.values, Object.isFrozen(box.values), log], [['mon', 'thu'], true, []], 'a write: option order, each once, an unknown one not read, no event');
  listOf(box).insertAdjacentHTML('beforeend', '<ui-option value="fri">Friday</ui-option>'); await soon();
  eq([box.values, boxText(box), entries(f, 'day')], [['mon', 'thu', 'fri'], 'Monday, Thursday, Friday', ['mon', 'thu', 'fri']], 'an option that arrives with a kept value is chosen');
  optionsOf(box)[0].remove(); await soon();
  eq([box.values, entries(f, 'day')], [['thu', 'fri'], ['thu', 'fri']], 'one that leaves takes its value out');
  eq([box.setValues(['friday', 'tue', 'wed', 'none']), box.values], [true, ['tue', 'fri']], 'setValues: by value or label, without the disabled and the unknown');
  eq([box.setValues(['none']), box.setValues(['tue', 'fri']), box.values], [false, false, ['tue', 'fri']], 'naming nothing, or the same: no change');
  eq([box.setValue('Thursday'), box.values, box.setValues([]), box.values], [true, ['thu'], true, []], 'setValue chooses that one alone; an empty list empties it');
  eq(log.filter((l) => l !== 'change'), [['values', 'imperative'], ['values', 'imperative'], ['values', 'imperative']], 'each an action');
  const kept = new FormData(); kept.append('day', 'tue'); kept.append('day', 'fri');
  box.formStateRestoreCallback(kept, 'restore'); await soon();
  eq(box.values, ['tue', 'fri'], 'restored');
  const other = await mount('<ui-select aria-label="One" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>');
  eq([other.values, other.setValues(['a']), listOf(other).hasAttribute('aria-multiselectable')], [['b'], false, false], 'single: values holds the one, setValues does nothing');
  other.multiple = true; await soon(); other.values = ['a', 'b']; await soon();
  eq(boxText(other), 'A, B', 'multiple turned on');
  other.multiple = false; await soon();
  eq([other.values, boxText(other), listOf(other).hasAttribute('aria-multiselectable')], [['b'], 'B', false], 'and off: the one choice again');
});

await test('ui-select multiple: a disabled twin of a chosen value is never marked; the enabled twin is, and the box, the selected option and the list open on it; a lone disabled option an attribute names is marked', async () => {
  const twins = (id, attrs = '', first = ' disabled') => `<ui-select id="${id}" name="${id}" aria-label="${id}" multiple${attrs}><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="x"${first}>X1</ui-option><ui-option value="x">X2</ui-option></div></ui-select>`;
  const f = await form(`${twins('m')}${twins('k')}${twins('t', ' value="x"')}${twins('g', '', '')}
    <ui-select id="l" name="l" aria-label="l" multiple value="x"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="x" disabled>X</ui-option></div></ui-select>`);
  const q = (id) => f.querySelector('#' + id), entries = (id) => new FormData(f).getAll(id);
  const m = q('m');
  m.open = true; optionsOf(m)[2].click(); await soon();
  eq([m.values, selectedOf(m), shownOf(m), entries('m'), m.selected === optionsOf(m)[2]], [['x'], [false, false, true], 'X2', ['x'], true], 'a click on the enabled twin: it alone is marked, not the disabled first twin');
  m.open = false; await soon();
  m.focus(); await press('ArrowDown'); await settled();
  eq([isOpen(m), m.getAttribute('aria-activedescendant') === optionsOf(m)[2].id], [true, true], 'the list opens on the chosen enabled twin');
  await press('Escape');
  const k = q('k');
  k.focus(); await press('ArrowDown', 'End', 'Enter'); await settled();
  eq([k.values, selectedOf(k), shownOf(k)], [['x'], [false, false, true], 'X2'], 'Enter on the enabled twin: the same');
  await press('Escape');
  const t = q('t');
  eq([t.values, selectedOf(t), shownOf(t), t.selected === optionsOf(t)[2]], [['x'], [false, false, true], 'X2', true], 'the attribute names x: the enabled twin is marked, not the disabled one');
  optionsOf(t)[2].disabled = true; await soon();
  eq([t.values, selectedOf(t), shownOf(t)], [['x'], [false, true, false], 'X1'], 'both twins disabled: the first is marked again, as an option the attribute names');
  optionsOf(t)[1].disabled = false; await soon();
  eq(selectedOf(t), [false, true, false], 'the first twin enabled: it is marked, the disabled second is not');
  const g = q('g');
  g.open = true; optionsOf(g)[2].click(); await soon();
  eq([g.values, selectedOf(g), shownOf(g)], [['x'], [false, true, true], 'X1'], 'both twins enabled: both are marked, as the choice is kept by value (held)');
  g.open = false;
  const l = q('l');
  eq([l.values, selectedOf(l), shownOf(l)], [['x'], [false, true], 'X'], 'a lone disabled option the attribute names is marked (held)');
});
