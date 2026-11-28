// Tests of <block-command> (kit/blocks/command), lane L10 of docs/loops/parity/plan.md: a command palette, a dialog holding a combobox.
// Trusted keys and presses through drive(). Every fixture has a hidden command, a hidden group, a disabled command and two groups, so a
// path that lands on the wrong item shows. A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/command/command.define.js';
import { stage, eq, test, mount, drive, press, wait, mid, textOf, listOf, pageSheets, until, ringOf, ringCuts } from './harness.js';
import { settled } from '../core/signals.js';
import { dismissable } from '../core/dismiss.js';

for (const href of ['../components/combobox/combobox.css', '../components/option/option.css', '../components/button/button.css', '../components/toggle-group/toggle-group.css', '../components/icon/icon.css', '../patterns/dialog/dialog.css', '../patterns/drawer/drawer.css', '../patterns/kbd/kbd.css', '../blocks/command/command.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const CMDS = '<div role="group" aria-label="File"><ui-option value="new">New file</ui-option><ui-option value="open">Open file</ui-option><ui-option value="hid" hidden>Hidden file</ui-option></div>'
  + '<div role="group" aria-label="View"><ui-option value="zoom-in">Zoom in</ui-option><ui-option value="zoom-out" disabled>Zoom out</ui-option></div>'
  + '<div role="group" aria-label="Secret" hidden><ui-option value="secret">Secret thing</ui-option></div>'
  + '<ui-option value="quit">Quit</ui-option>';
const TRIGGER = '<button data-part="trigger" id="trg">Commands</button>';
const block = (trigger = TRIGGER, { inside = '', cmds = CMDS, field = '', attrs = '' } = {}) => `<block-command id="bc"${attrs}>${trigger}<dialog data-part="dialog" class="dialog" aria-label="Commands"><ui-combobox aria-label="Command">${field}<div data-part="list">${cmds}</div></ui-combobox>${inside}</dialog></block-command>`;
/** A form around the block, a button before and after it; every submit and every command is logged. */
const fixture = async ({ trigger, size = 14, dir = '', extra = '', inside = '', cmds = CMDS, field = '', attrs = '' } = {}) => {
  const w = await mount(`<div class="scope"${dir} style="font-size:${size}px"><form id="f"><button type="button" id="before">Before</button>${block(trigger, { inside, cmds, field, attrs })}<button type="button" id="after">After</button>${extra}</form></div>`);
  const f = { w, form: w.querySelector('#f'), bc: w.querySelector('#bc'), submits: [], commands: [] };
  f.form.addEventListener('submit', (e) => { e.preventDefault(); f.submits.push(1); });
  f.bc.addEventListener('command', (e) => f.commands.push(e.detail.value));
  f.dlg = f.bc.querySelector('dialog');
  f.cb = f.bc.querySelector('ui-combobox');
  f.text = textOf(f.cb);
  f.list = listOf(f.cb);
  f.trg = f.bc.querySelector('[data-part="trigger"]');
  return f;
};
const settle = async (f) => { await f.cb.settled; await wait(0); await settled(); await f.cb.settled; };
/** Whether the list is drawn: an embedded list is shown while the combobox is open. */
const drawn = (l) => !!l && l.ownerDocument.defaultView.getComputedStyle(l).display !== 'none';
const shown = (f) => [...f.cb.querySelectorAll('ui-option')].filter((o) => !o.closest('[hidden]')).map((o) => o.label ?? o.textContent);
const where = () => { const a = document.activeElement; return a?.id || (a?.matches?.('[data-part="text"]') ? 'text' : a?.localName); };
const state = (f) => [f.dlg.open, drawn(f.list), where()];
const open = async (f) => { f.trg.focus(); f.bc.open(); await settle(f); };
const type = async (f, s) => { await drive([{ type: s }]); await settle(f); };
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); };

const ICON = (n) => `<ui-icon name="${n}"></ui-icon>`;
const FILTERS = '<ui-toggle-group data-part="filters" aria-label="Show" value="all"><ui-button value="all" variant="quiet">All</ui-button><ui-button value="files" variant="quiet">Files</ui-button><ui-button value="view" variant="quiet">View</ui-button></ui-toggle-group>';
const FOOTER = '<div data-part="footer"><span><kbd class="kbd">↵</kbd> Run</span><span><kbd class="kbd">Esc</kbd> Close</span></div>';
const CLOSE = '<ui-button data-part="close" variant="quiet" aria-label="Close" id="close">X</ui-button>';
const FULL = CLOSE + FILTERS + FOOTER;
/** The commands with icons, filters on their groups, and end parts. */
const RICH = `<div role="group" aria-label="File" data-filter="files"><ui-option value="new">${ICON('plus')}New file<span data-part="end"><kbd class="kbd">Ctrl</kbd> <kbd class="kbd">N</kbd></span></ui-option><ui-option value="open">${ICON('file')}Open file<span data-part="end">Recent</span></ui-option></div>`
  + `<div role="group" aria-label="View" data-filter="view"><ui-option value="zoom-in">${ICON('plus')}Zoom in</ui-option><ui-option value="zoom-out" disabled>Zoom out</ui-option></div>`
  + '<ui-option value="quit">Quit</ui-option>';
const clearText = async (f) => { const n = f.cb.value.length; await drive([{ press: 'End' }, ...Array.from({ length: n }, () => ({ press: 'Backspace' }))]); await settle(f); };
const px = (el, prop, pseudo = null) => parseFloat(getComputedStyle(el, pseudo)[prop]);

await test('block-command: geometry at 10, 14 and 22px: the dialog is one measure wide with the surface radius; the field is a bare line H + 2S tall at the title size with a rule under it and no focus ring; rows are H + M tall and sit one slot in, their text where the field\'s is; a heading is a quiet label line one slot under the group above and one margin over its row; no shadow', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    await open(f);
    const measure = token(f.w, '--shell-measure'), inset = token(f.w, '--page-margin'), margin = token(f.w, '--margin'), line = token(f.w, '--line-label'), H = token(f.w, '--control-height'), B = token(f.w, '--border'), S = token(f.w, '--slot');
    const d = f.dlg.getBoundingClientRect(), box = f.cb.getBoundingClientRect();
    near(d.width, Math.min(measure, document.documentElement.clientWidth - 2 * inset), `${F}px: the dialog is the measure, or what the viewport leaves`);
    near(px(f.dlg, 'borderTopLeftRadius'), token(f.w, '--surface-radius'), `${F}px: the dialog's corner is the surface radius, one level out of a row's`);
    eq([px(f.dlg, 'paddingTop'), px(f.dlg, 'paddingLeft')], [0, 0], `${F}px: the dialog has no padding: its parts pad themselves`);
    near(box.height, H + 2 * S, `${F}px: the field is H + 2S tall`);
    eq([ringOf(f.cb), ringOf(f.text), document.activeElement === f.text], [null, null, true], `${F}px: focus in the field draws no ring: the caret and the open palette show it (the user's word)`);
    near(box.top, d.top + B, `${F}px: the field is at the dialog's top`);
    near(box.width, d.width - 2 * B, `${F}px: the field spans the dialog`);
    eq([px(f.cb, 'borderTopWidth'), px(f.cb, 'borderBottomWidth'), getComputedStyle(f.cb).backgroundColor], [0, 0, 'rgba(0, 0, 0, 0)'], `${F}px: the field has no border and no ground`);
    eq(getComputedStyle(f.cb.querySelector('[data-part="chevron"]')).display, 'none', `${F}px: no chevron`);
    near(px(f.text, 'fontSize'), token(f.w, '--text-title'), `${F}px: the field's text is the title size`);
    const rule = getComputedStyle(f.cb).boxShadow;
    eq(rule.includes(`0px ${B}px 0px 0px`), true, `${F}px: the field draws a rule one border under it (${rule})`);
    const group = f.cb.querySelector('[role="group"][aria-label="View"]');
    const before = getComputedStyle(group, '::before');
    near(parseFloat(before.lineHeight), line, `${F}px: the heading's line is the label line`);
    near(parseFloat(before.paddingLeft), margin, `${F}px: its text starts one margin in, where a command's does`);
    near(parseFloat(getComputedStyle(group).paddingTop), S, `${F}px: a group starts one slot down`);
    near(parseFloat(before.paddingBottom), margin, `${F}px: and its heading is one margin over its first command`);
    near(parseFloat(before.fontSize), token(f.w, '--text-label'), `${F}px: the heading is the label size`);
    const probe = document.createElement('i'); probe.style.color = 'var(--color-quiet)'; f.w.append(probe); const quiet = getComputedStyle(probe).color; probe.remove();
    eq(before.color, quiet, `${F}px: the heading is quiet`);
    const row = f.cb.querySelector('ui-option[value="new"]'), r = row.getBoundingClientRect();
    near(r.left - d.left - B, S, `${F}px: a row sits one slot in from the dialog's edge`);
    near(d.right - B - r.right, S, `${F}px: and one slot from its other edge`);
    near(r.height, H + margin, `${F}px: a row is H + M tall`);
    near(px(row, 'borderTopLeftRadius'), token(f.w, '--control-radius'), `${F}px: a row has the control radius`);
    near(f.text.getBoundingClientRect().left + px(f.text, 'paddingLeft'), r.left + px(row, 'paddingLeft'), `${F}px: the field's text starts where a command's does`);
    eq([getComputedStyle(f.dlg).boxShadow, getComputedStyle(f.bc).boxShadow, getComputedStyle(f.list).boxShadow], ['none', 'none', 'none'], `${F}px: no shadow`);
    eq([px(f.list, 'borderLeftWidth'), getComputedStyle(f.list).backgroundColor], [0, 'rgba(0, 0, 0, 0)'], `${F}px: the list has no border at its sides and no ground: it is flush in the dialog`);
    eq(f.list.hasAttribute('popover'), false, `${F}px: the list is no popover`);
    await press('ArrowDown');
    const probe2 = document.createElement('i'); probe2.style.color = 'var(--color-hover)'; f.w.append(probe2); const hover = getComputedStyle(probe2).color; probe2.remove();
    eq(getComputedStyle(row).backgroundColor, hover, `${F}px: the active row is filled with the hover ground`);
    f.bc.close();
  }
});

await test('block-command: with an icon in the field and in the rows, the field\'s icon and text sit where a row\'s do; the close part sits in the field\'s row, one slot from the top and the end', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F, cmds: RICH, inside: CLOSE, field: ICON('magnifying-glass') });
    await open(f);
    const margin = token(f.w, '--margin'), H = token(f.w, '--control-height'), B = token(f.w, '--border'), S = token(f.w, '--slot');
    const d = f.dlg.getBoundingClientRect(), row = f.cb.querySelector('ui-option[value="new"]'), r = row.getBoundingClientRect();
    const fieldIcon = f.cb.querySelector(':scope > ui-icon').getBoundingClientRect(), rowIcon = row.querySelector('ui-icon').getBoundingClientRect();
    near(fieldIcon.left, rowIcon.left, `${F}px: the field's icon is where a row's icon is`);
    near(fieldIcon.left - d.left - B, S + margin, `${F}px: a slot and a margin in`);
    near(f.text.getBoundingClientRect().left + px(f.text, 'paddingLeft'), r.left + px(row, 'paddingLeft'), `${F}px: the field's text starts where a row's text does, after its icon`);
    const close = f.bc.querySelector('#close').getBoundingClientRect();
    near(close.top - d.top - B, S, `${F}px: the close part is one slot from the top, centred in the field's row`);
    near(d.right - B - close.right, S, `${F}px: and one slot from the end edge`);
    near(close.height, H, `${F}px: a control tall`);
    const t = f.text.getBoundingClientRect();
    eq(t.right - px(f.text, 'paddingRight') <= close.left + 0.02, true, `${F}px: the field's text ends before the close part`);
    f.bc.close();
  }
});

await test('block-command: Tab goes from the field to the filters, to the list, to the close part and back; Shift+Tab the other way; a missing or undrawn stop is passed by; on the list Down, Up, Home and End move the active command, Enter runs it and a letter goes back to the field', async () => {
  const f = await fixture({ size: 14, cmds: RICH, inside: CLOSE + FILTERS });
  await open(f);
  const filters = f.dlg.querySelector('[data-part="filters"]'), close = f.bc.querySelector('#close'), at = () => document.activeElement === f.text ? 'text' : document.activeElement === f.list ? 'list' : filters.contains(document.activeElement) ? `filter ${document.activeElement.getAttribute('value')}` : where();
  const seq = [];
  for (let i = 0; i < 4; i++) { await press('Tab'); await settle(f); seq.push(at()); }
  eq(seq, ['filter all', 'list', 'close', 'text'], 'Tab: the field, the filters, the list, the close part, the field');
  const back = [];
  for (let i = 0; i < 4; i++) { await press('Shift+Tab'); await settle(f); back.push(at()); }
  eq(back, ['close', 'list', 'filter all', 'text'], 'Shift+Tab: the other way');
  await press('Tab');
  await press('ArrowRight');
  await press('Space');
  await settle(f);
  eq([at(), filters.value, f.cb.querySelector('[data-filter="view"]').hidden], ['filter files', 'files', true], 'on the filters the arrows and Space change the filter and focus stays there');
  await press('Tab');
  await settle(f);
  eq([at(), f.cb.querySelector('ui-option:state(active)')?.label, f.list.getAttribute('aria-activedescendant'), f.text.getAttribute('aria-activedescendant')], ['list', 'New file', f.cb.querySelector('ui-option[value="new"]').id, null], 'the list takes focus with its first command active, named by its own aria-activedescendant');
  await press('ArrowDown');
  eq(f.cb.querySelector('ui-option:state(active)')?.label, 'Open file', 'Down');
  await press('End');
  eq(f.cb.querySelector('ui-option:state(active)')?.label, 'Quit', 'End');
  await press('Home');
  eq(f.cb.querySelector('ui-option:state(active)')?.label, 'New file', 'Home');
  await press('ArrowUp');
  eq(f.cb.querySelector('ui-option:state(active)')?.label, 'Quit', 'Up from the first wraps');
  await drive([{ type: 'o' }]);
  await settle(f);
  eq([at(), f.cb.value, shown(f)], ['text', 'o', ['Open file']], 'a letter goes back to the field, typed there');
  await press('Tab'); await press('Tab');
  await settle(f);
  eq(at(), 'list', 'back on the list');
  await press('Enter');
  await settle(f);
  eq([f.commands, f.dlg.open, where()], [['open'], false, 'trg'], 'Enter on the list runs its active command');
  // With no match the list is not drawn: Tab passes it by.
  const g = await fixture({ size: 14, inside: FILTERS });
  await open(g);
  await type(g, 'zzz');
  await press('Tab');
  await press('Tab');
  eq(document.activeElement === g.text, true, 'no list drawn and no close part: the field, the filters, the field');
  g.bc.close();
});

await test('block-command: Escape on the list with text typed clears it and gives focus to the field; with none it closes the palette', async () => {
  const f = await fixture({ size: 14, cmds: RICH, inside: FILTERS });
  await open(f);
  await type(f, 'file');
  await press('Tab'); await press('Tab');
  eq(document.activeElement === f.list, true, 'on the list');
  await press('Escape');
  await settle(f);
  eq([f.cb.value, document.activeElement === f.text, f.dlg.open], ['', true, true], 'cleared, focus in the field');
  await press('Tab'); await press('Tab');
  await press('Escape');
  await settle(f);
  eq([f.dlg.open, where()], [false, 'trg'], 'from the list with no text: closed');
});

await test('block-command: in WebKit too, a press on a command after the list was scrolled by keys runs that command (rows with icons are positioned)', async () => {
  const many = Array.from({ length: 16 }, (_, i) => `<ui-option value="c${i}">${ICON('plus')}Command number ${i}</ui-option>`).join('');
  const f = await fixture({ size: 14, cmds: many });
  await open(f);
  await press('ArrowUp');
  await settle(f);
  eq(f.list.scrollTop > 0, true, 'Up wraps to the last and scrolls the list');
  const l = f.list.getBoundingClientRect();
  const target = [...f.cb.querySelectorAll('ui-option')].find((o) => { const b = o.getBoundingClientRect(); return b.top > l.top + 4 && b.bottom < l.bottom - 4; });
  await click(target);
  await settle(f);
  eq(f.commands, [target.value], `the press ran ${target.value}`);
});

await test('block-command: open() and a click on the trigger open it with the list showing every command and focus in the text; the click submits nothing', async () => {
  for (const trigger of [TRIGGER, '<ui-button data-part="trigger" id="trg">Commands</ui-button>']) {
    const f = await fixture({ trigger });
    eq(state(f).slice(0, 2), [false, false], 'closed first');
    eq(f.trg.getAttribute('aria-haspopup'), 'dialog', 'the trigger announces a dialog');
    f.trg.focus();
    await click(f.trg);
    await settle(f);
    eq(state(f), [true, true, 'text'], 'a click opens it, the list showing, focus in the text');
    eq(shown(f), ['New file', 'Open file', 'Zoom in', 'Zoom out', 'Quit'], 'every command not hidden by the author, the hidden group left out');
    eq([f.submits.length, f.bc.matches(':state(open)'), f.text.getAttribute('aria-expanded')], [0, true, 'true'], 'no submit; open state; expanded');
    f.bc.close();
    eq([f.dlg.open, where()], [false, 'trg'], 'close(): focus on the trigger');
    f.w.querySelector('#before').focus();
    f.bc.open();
    await settle(f);
    eq(state(f), [true, true, 'text'], 'open() from a script');
    f.bc.close();
    eq(where(), 'before', 'focus goes back to what had it when open() was called');
  }
});

await test('block-command: typing filters, a group with nothing shown is not drawn, Down then Enter runs the command: one command event, closed, focus on the trigger, nothing submitted', async () => {
  const f = await fixture();
  await open(f);
  const view = f.cb.querySelector('[role="group"][aria-label="View"]'), file = f.cb.querySelector('[role="group"][aria-label="File"]');
  eq([file.hasAttribute('data-empty'), view.hasAttribute('data-empty'), getComputedStyle(file).display], [false, false, 'block'], 'both groups drawn at first');
  await type(f, 'zo');
  eq(shown(f), ['Zoom in', 'Zoom out'], 'filtered');
  await wait(30);
  eq([file.hasAttribute('data-empty'), getComputedStyle(file).display, view.hasAttribute('data-empty')], [true, 'none', false], 'the File group has nothing shown: not drawn');
  await press('ArrowDown');
  eq(f.cb.querySelector('ui-option:state(active)')?.textContent, 'Zoom in', 'Down lands on the first enabled command (the disabled one is skipped later)');
  await press('Enter');
  await settle(f);
  eq([f.commands, state(f), f.submits.length], [['zoom-in'], [false, false, 'trg'], 0], 'ran once; closed; focus on the trigger; no submit');
  f.bc.open();
  await settle(f);
  eq([f.cb.value, shown(f).length], ['', 5], 'reopened: the text is empty and every command shown');
  f.bc.close();
});

await test('block-command: the command event carries the value, the label and the option, bubbles, and fires after focus is back', async () => {
  const f = await fixture();
  const seen = [];
  f.w.addEventListener('command', (e) => seen.push([e.detail.value, e.detail.label, e.detail.option === f.cb.querySelector('ui-option[value="open"]'), e.bubbles, e.cancelable, where()]));
  await open(f);
  await click(f.cb.querySelector('ui-option[value="open"]'));
  await settle(f);
  eq(seen, [['open', 'Open file', true, true, false, 'trg']], 'a click on a command: bubbled to the page with the trigger focused already');
  eq([f.dlg.open, f.cb.value, f.submits.length], [false, '', 0], 'closed, text untouched by the choice');
});

await test('block-command: Enter with no command active does nothing and submits nothing; typing makes the first match active, so typing then Enter runs it', async () => {
  const f = await fixture({ trigger: '<button type="button" data-part="trigger" id="trg">Commands</button>', extra: '<button type="submit" id="go">Go</button>' });
  await open(f);
  await press('Enter');
  await settle(f);
  eq([f.commands, f.submits.length, f.dlg.open], [[], 0, true], 'open, nothing typed and nothing active: Enter does nothing');
  await type(f, 'fil');
  eq([shown(f), f.cb.querySelector('ui-option:state(active)')?.textContent], [['New file', 'Open file'], 'New file'], 'fil, inside two commands: both shown, the first active');
  await press('Enter');
  await settle(f);
  eq([f.commands, f.submits.length, f.dlg.open], [['new'], 0, false], 'typed, then Enter: the first match ran, nothing submitted');
  await open(f);
  await type(f, 'qu');
  await press('ArrowUp', 'Enter');
  await settle(f);
  eq([f.commands, f.dlg.open], [['new', 'quit'], false], 'Up wraps from the first match, Enter runs');
  await open(f);
  await type(f, 'x');
  await press('Enter');
  await settle(f);
  eq([f.commands.length, f.submits.length, f.dlg.open], [2, 0, true], 'nothing matches: Enter does nothing');
  f.bc.close();
});

await test('block-command: a hidden command, a command in a hidden group and a disabled one are never active and never run', async () => {
  const f = await fixture();
  await open(f);
  for (const text of ['hid', 'secret', 'zoom o']) {
    await drive([{ press: 'Control+a' }, { press: 'Backspace' }]);
    await type(f, text);
    eq(shown(f).filter((l) => ['Hidden file', 'Secret thing'].includes(l)), [], `${text}: the hidden ones are not shown`);
    await press('ArrowDown', 'Enter');
    await settle(f);
    eq([f.commands, f.dlg.open, f.cb.querySelector('ui-option:state(active)')], [[], true, null], `${text}: nothing ran, nothing active`);
  }
  eq(f.cb.querySelector('[role="group"][aria-label="Secret"]').hasAttribute('data-empty'), true, 'the hidden group is empty');
  f.bc.close();
});

await test('block-command: a held Enter runs one command and does not press the trigger again; a held Enter on the trigger opens it and runs and submits nothing', async () => {
  const f = await fixture();
  await open(f);
  await press('ArrowDown');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }]);
  await settle(f);
  eq([f.commands, state(f), f.submits.length], [['new'], [false, false, 'trg'], 0], 'three keydowns, one command; the trigger was not pressed by the repeats');
  await drive([{ keyup: 'Enter' }]);
  await press('Enter');
  await settle(f);
  eq([f.dlg.open, f.commands.length], [true, 1], 'after the release a new Enter on the trigger opens it');
  f.bc.close();
  // Held on the trigger: it opens at the first keydown, the repeats land in the text, and run or submit nothing.
  f.trg.focus();
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]);
  await settle(f);
  eq([state(f), f.commands, f.submits.length], [[true, true, 'text'], ['new'], 0], 'opened, ran nothing, submitted nothing');
  f.bc.close();
});

await test('block-command: Escape first clears the typed text and lists every command again, none active; with the text empty it closes the palette, and focus goes back', async () => {
  const f = await fixture();
  const active = () => f.cb.querySelector('ui-option:state(active)')?.textContent ?? null;
  const heard = [];
  f.cb.addEventListener('input', () => heard.push('input'));
  await open(f);
  await type(f, 'zo');
  eq([state(f), f.cb.value, shown(f), active()], [[true, true, 'text'], 'zo', ['Zoom in', 'Zoom out'], 'Zoom in'], 'typed: open, filtered, the first active');
  heard.length = 0;
  await press('Escape');
  await settle(f);
  eq([state(f), f.cb.value, shown(f).length, active(), f.cb.matches(':state(empty)'), heard], [[true, true, 'text'], '', 5, null, true, []], 'the first Escape clears the text and lists every command again, none active, silently');
  await press('Enter');
  await settle(f);
  eq([f.commands, f.dlg.open], [[], true], 'Enter then runs nothing');
  await press('Escape');
  await settle(f);
  eq([state(f), f.commands.length], [[false, false, 'trg'], 0], 'the second, the text empty: closes the palette, focus on the trigger');
  await open(f);
  await press('Escape');
  await settle(f);
  eq(state(f), [false, false, 'trg'], 'opened, nothing typed: one Escape closes it, the list open or not');
  await open(f);
  await type(f, 'zz');
  eq([drawn(f.list), f.cb.value], [false, 'zz'], 'nothing matches: the list is shut, the text kept');
  await press('Escape');
  await settle(f);
  eq([state(f), f.cb.value, shown(f).length], [[true, true, 'text'], '', 5], 'the list shut, with text: Escape clears it and lists every command again');
  await press('Alt+ArrowUp');
  await press('Escape');
  await settle(f);
  eq(state(f), [false, false, 'trg'], 'the list closed by Alt+Up, the text empty: one Escape closes the palette');
});

await test('block-command: an Escape another layer in the dialog took (an author\'s popup anchored on a control there) neither clears the text nor closes the palette', async () => {
  const f = await fixture({ inside: '<button type="button" id="inner">Inner</button><div id="pop" tabindex="-1">pop</div>' });
  await open(f);
  await type(f, 'zo');
  const inner = f.dlg.querySelector('#inner'), pop = f.dlg.querySelector('#pop'), took = [];
  const undo = dismissable(pop, { anchor: inner, onDismiss: (reason) => took.push(reason) });
  inner.focus();
  await press('Escape');
  await settle(f);
  undo();
  eq([took, f.dlg.open, f.cb.value], [['escape'], true, 'zo'], 'the layer took it; the palette is open and the text kept');
  // The opposite: with no layer, the same Escape on that control is the palette's (the text is cleared).
  inner.focus();
  await press('Escape');
  await settle(f);
  eq([f.dlg.open, f.cb.value], [true, ''], 'with no layer: the palette clears the text');
  f.bc.close();
});

await test('block-command: a held Escape clears the text once and closes nothing until it is released', async () => {
  const f = await fixture();
  await open(f);
  await type(f, 'zo');
  await drive([{ keydown: 'Escape' }, { keydown: 'Escape' }, { keydown: 'Escape' }]);
  await settle(f);
  eq([state(f), f.cb.value], [[true, true, 'text'], ''], 'three keydowns, two repeats: cleared once, the palette still open');
  await drive([{ keyup: 'Escape' }]);
  await press('Escape');
  await settle(f);
  eq(state(f), [false, false, 'trg'], 'after the release, the next Escape closes it');
});

await test('block-command: inside another modal dialog Escape clears the text, then closes the palette, and the outer dialog stays open until the next', async () => {
  const w = await mount(`<dialog id="outer" class="dialog" aria-label="Outer"><button id="o-first" type="button">First</button>${block()}</dialog>`);
  const outer = w, bc = w.querySelector('#bc'), cb = bc.querySelector('ui-combobox'), dlg = bc.querySelector('dialog'), trg = bc.querySelector('#trg');
  outer.showModal();
  trg.focus();
  await click(trg);
  await cb.settled; await wait(0);
  await drive([{ type: 'zo' }]);
  await cb.settled; await wait(0);
  eq([outer.open, dlg.open, drawn(listOf(cb)), cb.value], [true, true, true, 'zo'], 'both open, the list showing, text typed');
  await press('Escape');
  await cb.settled; await wait(0); await cb.settled;
  eq([outer.open, dlg.open, drawn(listOf(cb)), cb.value], [true, true, true, ''], 'the first Escape: the text, the list open on every command');
  await press('Escape');
  await cb.settled; await wait(0);
  eq([outer.open, dlg.open, document.activeElement === trg], [true, false, true], 'the second: the palette, focus on the trigger inside the outer dialog');
  await press('Escape');
  eq(outer.open, false, 'the third: the outer dialog');
});

await test('block-command: a read-only palette runs nothing: its list never opens, and neither Enter nor a press nor a script\'s click runs a command', async () => {
  const f = await fixture({ extra: '<button type="submit" id="go">Go</button>' });
  // The opposite first: editable, a script's click on a command runs it.
  await open(f);
  f.cb.querySelector('ui-option[value="quit"]').click();
  await settle(f);
  eq([f.commands, f.dlg.open], [['quit'], false], 'editable: a click runs');
  f.cb.setAttribute('readonly', '');
  await open(f);
  eq([f.dlg.open, drawn(f.list), where()], [true, false, 'text'], 'readonly: the palette opens, its list does not');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq([f.commands, f.dlg.open, f.submits.length], [['quit'], true, 0], 'Down and Enter run nothing, submit nothing');
  // The combobox keeps its list shut; the block refuses on its own too: a script's click reaches the block without the list.
  f.cb.querySelector('ui-option[value="new"]').click();
  await settle(f);
  eq([f.commands, f.dlg.open], [['quit'], true], 'a script\'s click on a command runs nothing');
  await press('Escape');
  await settle(f);
  eq(state(f), [false, false, 'trg'], 'Escape closes it: the text cannot be cleared');
});

await test('block-command: the palette has a set height, 11H + 3S + 12M + 3B, at 10, 14 and 22px, whether it shows every command, two or none; the list runs from under the filters to the footer, or to the dialog\'s edges without them; with none shown the empty line is in its place', async () => {
  const many = Array.from({ length: 14 }, (_, i) => `<ui-option value="c${i}">Command number ${i}</ui-option>`).join('') + '<ui-option value="x1">Exit one</ui-option><ui-option value="x2">Exit two</ui-option>';
  for (const F of [10, 14, 22]) {
    for (const parts of [FILTERS + FOOTER, '']) {
      const f = await fixture({ size: F, cmds: many, inside: parts });
      const H = token(f.w, '--control-height'), M = token(f.w, '--margin'), B = token(f.w, '--border'), S = token(f.w, '--slot'), top = token(f.w, '--page-margin');
      const whole = 11 * H + 3 * S + 12 * M + 3 * B, room = document.documentElement.clientHeight - 2 * top, want = Math.min(whole, room);
      const at = `${F}px, ${parts ? 'with filters and footer' : 'bare'}`;
      await open(f);
      for (const typed of ['', 'exit', 'zzz']) {
        if (typed) { await clearText(f); await type(f, typed); }
        const d = f.dlg.getBoundingClientRect(), l = f.list.getBoundingClientRect(), b = f.cb.getBoundingClientRect();
        near(d.height, want, `${at}, "${typed}": the dialog is 11H + 3S + 12M + 3B${want < whole ? ', capped by the viewport' : ''}`);
        const listTop = b.bottom + (parts ? H + S : 0), listBottom = d.bottom - B - (parts ? H + 2 * M + B : 0);
        if (typed !== 'zzz') {
          near(l.top, listTop, `${at}, "${typed}": the list starts under the field${parts ? ' and the filters' : ''}`);
          near(l.bottom, listBottom, `${at}, "${typed}": and ends ${parts ? 'at the footer' : 'at the dialog\'s border'}`);
          if (parts && want === whole) near(l.height, 8 * (H + M) + 2 * M, `${at}, "${typed}": eight rows of H + M and a margin at each end`);
          eq(f.bc.matches(':state(empty)'), false, `${at}, "${typed}": not empty`);
        } else {
          eq([drawn(f.list), f.bc.matches(':state(empty)')], [false, true], `${at}: nothing matches, the list is shut and the block is empty`);
          const empty = f.dlg.querySelector('[data-part="empty"]'), e = empty.getBoundingClientRect();
          eq([empty.textContent, empty.hasAttribute('data-created'), drawn(empty)], ['No results', true, true], `${at}: the empty line it made is drawn`);
          near(e.top + px(empty, 'paddingTop'), listTop + M, `${at}: where the first row would be`);
          near(px(empty, 'lineHeight'), H + M, `${at}: one row tall`);
        }
        if (parts) {
          const foot = f.dlg.querySelector('[data-part="footer"]').getBoundingClientRect();
          near(foot.bottom, d.bottom - B, `${at}, "${typed}": the footer is at the dialog's bottom`);
          near(foot.height, H + 2 * M + B, `${at}, "${typed}": H + 2M and its rule tall`);
          const chips = [...f.dlg.querySelectorAll('[data-part="filters"] ui-button')].map((x) => Math.round(x.getBoundingClientRect().top));
          eq(new Set(chips).size, 1, `${at}, "${typed}": the filters are on one line`);
        }
      }
      eq(shown(f).length, 0, `${at}: zzz shows nothing`);
      await clearText(f); await type(f, 'e');
      eq([drawn(f.list), f.bc.matches(':state(empty)'), drawn(f.dlg.querySelector('[data-part="empty"]'))], [true, false, false], `${at}: a match again: the list, and no empty line`);
      f.bc.close();
    }
  }
});

await test('block-command: an empty part the author wrote is the one drawn, and none is made', async () => {
  const f = await fixture({ size: 14, inside: '<p data-part="empty" id="mine">Nothing here</p>' });
  await open(f);
  await type(f, 'zzz');
  eq([f.bc.matches(':state(empty)'), drawn(f.bc.querySelector('#mine')), f.dlg.querySelectorAll('[data-part="empty"]').length], [true, true, 1], 'the author\'s line, alone');
  f.bc.close();
});

await test('block-command: commands, groups and a dialog added after connect work; the trigger of a block with no dialog opens nothing', async () => {
  const w = await mount('<div class="scope" style="font-size:14px"><block-command id="bc"><button data-part="trigger" id="trg">Commands</button></block-command></div>');
  const bc = w.querySelector('#bc'), trg = bc.querySelector('#trg'), log = [];
  bc.addEventListener('command', (e) => log.push(e.detail.value));
  trg.focus();
  await click(trg);
  eq([bc.opened, bc.open(), trg.hasAttribute('aria-haspopup')], [false, false, false], 'no dialog: nothing opens');
  bc.insertAdjacentHTML('beforeend', '<dialog data-part="dialog" class="dialog" aria-label="Commands"><ui-combobox aria-label="Command"><div data-part="list"><ui-option value="a">Alpha</ui-option></div></ui-combobox></dialog>');
  await settled(); await wait(30);
  eq(trg.getAttribute('aria-haspopup'), 'dialog', 'the dialog arrived: the trigger announces it');
  trg.focus();
  await click(trg);
  const cb = bc.querySelector('ui-combobox');
  await cb.settled; await wait(0);
  eq([bc.opened, document.activeElement === textOf(cb), drawn(listOf(cb))], [true, true, true], 'opens');
  listOf(cb).insertAdjacentHTML('beforeend', '<div role="group" aria-label="More"><ui-option value="b">Beta</ui-option></div><ui-option value="c">Gamma</ui-option>');
  await settled(); await wait(30);
  await drive([{ type: 'b' }]);
  await cb.settled; await wait(30);
  const group = cb.querySelector('[role="group"]'), alpha = cb.querySelector('ui-option[value="a"]');
  eq([alpha.hidden, group.hasAttribute('data-empty')], [true, false], 'a later group is kept while it has a command shown');
  await drive([{ press: 'Backspace' }, { type: 'g' }]);
  await cb.settled; await wait(30);
  eq(group.hasAttribute('data-empty'), true, 'and hidden when it has none');
  await press('ArrowDown', 'Enter');
  await cb.settled; await wait(0);
  eq([log, bc.opened, document.activeElement === trg], [['c'], false, true], 'a command added later runs');
});

await test('block-command: it works when the block upgrades before its combobox (children read at use, by attribute)', async () => {
  const template = document.createElement('template');
  template.innerHTML = `<div class="scope" style="font-size:14px"><form>${block()}</form></div>`;
  stage.replaceChildren(template.content);
  await settled(); await settled();
  const bc = stage.querySelector('#bc'), cb = bc.querySelector('ui-combobox'), log = [];
  bc.addEventListener('command', (e) => log.push(e.detail.value));
  eq(bc.open(), true, 'opens');
  await cb.settled; await wait(0);
  eq([cb.embedded, Object.hasOwn(cb, 'embedded'), listOf(cb).hasAttribute('popover'), cb.matches(':state(embedded)')], [true, false, false, true], 'embedded through its accessor: no popover');
  await press('ArrowDown', 'Enter');
  await cb.settled; await wait(0);
  eq([log, bc.opened], [['new'], false], 'ran');
});

await test('block-command: right to left: opens, filters and runs, and the heading starts at the right', async () => {
  const f = await fixture({ dir: ' dir="rtl"' });
  await open(f);
  eq(state(f), [true, true, 'text'], 'open');
  const margin = token(f.w, '--margin');
  near(parseFloat(getComputedStyle(f.cb.querySelector('[role="group"][aria-label="View"]'), '::before').paddingRight), margin, 'the heading is one margin in from the right');
  await type(f, 'zoom i');
  eq(shown(f), ['Zoom in'], 'filtered');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq([f.commands, f.dlg.open, where()], [['zoom-in'], false, 'trg'], 'ran');
});

await test('block-command: a held Enter that ran a command does not press the button focus went back to (an opener of the page\'s own) until its keyup', async () => {
  const f = await fixture();
  const before = f.w.querySelector('#before');
  before.addEventListener('click', () => f.bc.open());
  before.focus();
  f.bc.open();
  await settle(f);
  await press('ArrowDown');
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }]);
  await settle(f);
  await wait(50);
  eq([f.commands, f.dlg.open, where()], [['new'], false, 'before'], 'one command; the repeats landed on the button and did not press it');
  await drive([{ keyup: 'Enter' }]);
  await press('Enter');
  await settle(f);
  eq(f.dlg.open, true, 'after the keyup an Enter presses it again');
  f.bc.close();
});

await test('block-command: Up and Down move the active command, wrapping, and skip the disabled and the hidden ones', async () => {
  const f = await fixture();
  await open(f);
  const active = () => f.cb.querySelector('ui-option:state(active)')?.textContent ?? null;
  await press('ArrowUp');
  eq(active(), 'Quit', 'Up from none: the last');
  await press('ArrowUp');
  eq(active(), 'Zoom in', 'Up: the disabled Zoom out is skipped');
  await press('ArrowDown', 'ArrowDown');
  eq(active(), 'New file', 'Down from the last wraps to the first');
  await press('ArrowDown', 'ArrowDown');
  eq(active(), 'Zoom in', 'the hidden command is not between Open file and Zoom in');
  f.bc.close();
});

// ---- the fix lane (docs/loops/blocks-2-fix/result.md) ----

const VALUES = '<ui-option value="new">New file</ui-option><ui-option value="">Blank</ui-option><ui-option>Plain</ui-option>'
  + '<ui-option value="dup">First twin</ui-option><ui-option value="dup">Second twin</ui-option><ui-option value="off" disabled>Off</ui-option>';
const ran = (f) => f.commands.slice();

await test('block-command: a command whose value is the text typed runs, by Enter and by a click; so does one with value="" and one with no value attribute; the text stays what was typed', async () => {
  const f = await fixture({ cmds: VALUES });
  const opt = (label) => [...f.cb.querySelectorAll('ui-option')].find((o) => o.textContent === label);
  await open(f);
  await type(f, 'new');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq([ran(f), f.dlg.open, f.cb.value, f.submits.length], [['new'], false, 'new', 0], 'typed the whole value, Enter: ran, text kept');
  await open(f);
  await type(f, 'new');
  await click(opt('New file'));
  await settle(f);
  eq([ran(f), f.dlg.open], [['new', 'new'], false], 'typed the whole value, click: ran');
  await open(f);
  await press('ArrowDown', 'ArrowDown', 'Enter');
  await settle(f);
  eq([ran(f), f.dlg.open], [['new', 'new', ''], false], 'value="" on empty text, Enter: ran with value ""');
  await open(f);
  await click(opt('Blank'));
  await settle(f);
  eq([ran(f), f.dlg.open], [['new', 'new', '', ''], false], 'value="" on empty text, click: ran');
  await open(f);
  await type(f, 'Plain');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq([ran(f), f.dlg.open, f.cb.value], [['new', 'new', '', '', 'Plain'], false, 'Plain'], 'no value attribute, typed exactly, Enter: the text is the value');
  await open(f);
  await type(f, 'Plain');
  await click(opt('Plain'));
  await settle(f);
  eq([ran(f).slice(5), f.dlg.open], [['Plain'], false], 'no value attribute, typed exactly, click');
});

await test('block-command: the text stays what was typed after a command, by Enter and by a click; an option in the dialog that is not the combobox\'s runs nothing', async () => {
  const f = await fixture({ cmds: VALUES, inside: '<ui-option id="stray" value="stray">Stray</ui-option>' });
  await open(f);
  await type(f, 'ne');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq([ran(f), f.cb.value], [['new'], 'ne'], 'Enter: the text is not rewritten to the value');
  await open(f);
  await type(f, 'ne');
  await click(f.cb.querySelector('ui-option[value="new"]'));
  await settle(f);
  eq([ran(f), f.cb.value], [['new', 'new'], 'ne'], 'a click: the same');
  await open(f);
  f.dlg.querySelector('#stray').click();
  await settle(f);
  eq([ran(f).length, f.dlg.open], [2, true], 'a stray option of the page\'s own: not a command');
  f.bc.close();
});

await test('block-command: two commands with one value: the one pressed, or the one active, is reported', async () => {
  const f = await fixture({ cmds: VALUES });
  const seen = [];
  f.bc.addEventListener('command', (e) => seen.push(e.detail.label));
  await open(f);
  await click([...f.cb.querySelectorAll('ui-option')].find((o) => o.textContent === 'Second twin'));
  await settle(f);
  eq(seen, ['Second twin'], 'a click on the second: the second');
  await open(f);
  await type(f, 'dup');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq(seen, ['Second twin', 'Second twin'], 'typed dup, the first twin active; Down, Enter: the second again');
});

await test('block-command: a click on a disabled command, or on the list\'s padding, runs nothing and leaves the palette open; Alt+Enter and Ctrl+Enter on an active command run nothing', async () => {
  const f = await fixture({ cmds: VALUES });
  await open(f);
  await click([...f.cb.querySelectorAll('ui-option')].find((o) => o.textContent === 'Off'));
  await settle(f);
  eq([ran(f), f.dlg.open], [[], true], 'a disabled command');
  const b = f.list.getBoundingClientRect();
  await drive([{ down: [Math.round(b.left + 2), Math.round(b.top + 2)] }, { up: [Math.round(b.left + 2), Math.round(b.top + 2)] }]);
  await settle(f);
  eq([ran(f), f.dlg.open], [[], true], 'the list\'s padding');
  await press('ArrowDown');
  for (const k of ['Alt+Enter', 'Control+Enter', 'Meta+Enter']) {
    await press(k);
    await settle(f);
    eq([ran(f), f.dlg.open], [[], true], `${k} with a command active: nothing`);
  }
  await press('Enter');
  await settle(f);
  eq(ran(f), ['new'], 'a plain Enter then runs it');
});

await test('block-command: Enter on another element in the dialog is that element\'s own: a button the author put there is pressed', async () => {
  const f = await fixture({ inside: '<button type="button" id="inner">Inner</button>' });
  const log = [];
  f.dlg.querySelector('#inner').addEventListener('click', () => log.push(1));
  await open(f);
  f.dlg.querySelector('#inner').focus();
  await press('Enter');
  eq([log.length, ran(f), f.dlg.open], [1, [], true], 'pressed, ran nothing, palette open');
  f.bc.close();
});

await test('block-command: focus goes back to the opener when the browser leaves it on an outer dialog; and to a trigger a click did not focus', async () => {
  const w = await mount(`<dialog id="outer" tabindex="-1" class="dialog" aria-label="Outer"><button id="o-first" type="button">First</button>${block()}</dialog>`);
  const bc = w.querySelector('#bc'), dlg = bc.querySelector('dialog'), first = w.querySelector('#o-first');
  w.showModal();
  // WebKit leaves focus on the outer dialog when the inner one closes: make every engine do it, as close() returns.
  const real = dlg.close.bind(dlg);
  dlg.close = (...a) => { real(...a); w.focus(); };
  first.focus();
  bc.open();
  await bc.querySelector('ui-combobox').settled; await wait(0);
  eq(dlg.open, true, 'open');
  bc.close();
  await wait(30);
  eq([dlg.open, document.activeElement === first], [false, true], 'open() with focus on a button of the outer dialog: back on it, not on the dialog');
  w.close();
  // A trigger whose press does not focus it (Safari's buttons): the block remembers the pressed trigger.
  const f = await fixture();
  f.trg.addEventListener('mousedown', (e) => e.preventDefault());
  document.activeElement?.blur();
  await click(f.trg);
  await settle(f);
  eq(f.dlg.open, true, 'opened by the click');
  f.bc.close();
  await wait(30);
  eq(where(), 'trg', 'focus is on the trigger it was pressed on');
});

await test('block-command: a click on the backdrop closes the palette, the list open or not (the list is part of the dialog, no layer of its own); the second click of a double click on the trigger does not', async () => {
  const f = await fixture();
  f.trg.focus();
  const at = mid(f.trg);
  await drive([{ down: at }, { up: at }]);
  await settle(f);
  eq([f.dlg.open, where()], [true, 'text'], 'a click: open, focus in the text');
  // The second click of a double click on the trigger lands on the backdrop, with detail 2 (drive cannot set a click count, so it is dispatched).
  f.dlg.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 2, clientY: 2 }));
  f.dlg.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2, clientX: 2, clientY: 2 }));
  await settle(f);
  eq([f.dlg.open, where()], [true, 'text'], 'the second click of a double click: open, focus in the text');
  await type(f, 'zo');
  eq([f.cb.value, f.dlg.open, drawn(f.list)], ['zo', true, true], 'typing lands in the text and the list shows');
  await drive([{ down: [2, 2] }, { up: [2, 2] }]);
  await settle(f);
  eq([f.dlg.open, where()], [false, 'trg'], 'a click on the backdrop with the list open: the palette closed, focus back on the trigger');
  await open(f);
  await press('Alt+ArrowUp');
  eq(drawn(f.list), false, 'Alt+Up: the list closed');
  await drive([{ down: [2, 2] }, { up: [2, 2] }]);
  await settle(f);
  eq(f.dlg.open, false, 'a click on the backdrop with the list closed: the palette closed');
});

await test('block-command: the dialog hangs one page margin from the top and the list fits under the box at 14, 16, 18 and 22px, in 1280x600 and 380x600: nothing covers the text', async () => {
  const kit = new URL('../blocks/command/command.define.js', import.meta.url).href;
  const many = Array.from({ length: 12 }, (_, i) => `<ui-option value="c${i}">Command number ${i}</ui-option>`).join('');
  for (const [width, height] of [[1280, 600], [380, 600]]) {
    const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${pageSheets()}<script type="module" src="${kit}"></script><body style="margin:0"><div class="scope" id="sc">${block(TRIGGER, { cmds: many })}</div>` });
    frame.style.cssText = `display:block;width:${width}px;height:${height}px;border:0`;
    stage.replaceChildren(frame);
    await until(() => frame.contentWindow?.customElements?.get('block-command') && frame.contentDocument.querySelector('#bc')?.querySelector('ui-combobox')?.settled, 8000);
    const doc = frame.contentDocument, bc = doc.querySelector('#bc'), cb = bc.querySelector('ui-combobox'), sc = doc.querySelector('#sc');
    for (const F of [14, 16, 18, 22]) {
      const at = `${F}px in ${width}x${height}`;
      sc.style.fontSize = `${F}px`;
      bc.open();
      await cb.settled; await new Promise((r) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(r)));
      const text = cb.querySelector('[data-part="text"]'), list = cb.querySelector('[data-part="list"]'), t = text.getBoundingClientRect(), box = cb.getBoundingClientRect(), l = list.getBoundingClientRect();
      const probe = doc.createElement('i'); probe.style.cssText = 'position:absolute;width:var(--page-margin)'; sc.append(probe); const top = probe.getBoundingClientRect().width; probe.remove();
      near(bc.querySelector('dialog').getBoundingClientRect().top, top, `${at}: the dialog is one page margin from the top`);
      const over = doc.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2);
      eq([drawn(list), cb.contains(over) && !list.contains(over)], [true, true], `${at}: the list shows and the text's centre is the text box, not the list (${over?.localName})`);
      eq(l.top >= box.bottom, true, `${at}: the list starts at or below the box (list ${Math.round(l.top)}, box ${Math.round(box.bottom)})`);
      eq(l.bottom <= height, true, `${at}: the list ends inside the viewport (${Math.round(l.bottom)} of ${height})`);
      bc.close();
      await new Promise((r) => frame.contentWindow.setTimeout(r, 30));
    }
    frame.remove();
  }
});

await test('block-command: a dialog the author wrote open has opened true and the state open; closing it clears the state', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px">${block().replace('<dialog ', '<dialog open ')}</div>`);
  const bc = w.querySelector('#bc');
  await settled(); await wait(30);
  eq([bc.opened, bc.matches(':state(open)')], [true, true], 'open from the markup');
  bc.close();
  await wait(30);
  eq([bc.opened, bc.matches(':state(open)')], [false, false], 'closed');
});

await test('block-command: an end part (a shortcut, a note) is not the label: the filter does not match it, `command` reports the label, the option\'s value is its label and the part is aria-hidden', async () => {
  const f = await fixture({ size: 14, cmds: RICH.replace('<span data-part="end">Recent</span>', '<span data-part="end" aria-hidden="false">Recent</span>') + '<ui-option>Save<span data-part="end"><kbd class="kbd">Ctrl</kbd> <kbd class="kbd">S</kbd></span></ui-option>' });
  await open(f);
  const save = [...f.cb.querySelectorAll('ui-option')].find((o) => o.label === 'Save');
  eq([save?.value, save?.label, f.cb.querySelector('ui-option[value="new"]').label], ['Save', 'Save', 'New file'], 'the label and the value taken from the text leave the end part out');
  eq([f.cb.querySelector('ui-option[value="new"] > [data-part="end"]').getAttribute('aria-hidden'), f.cb.querySelector('ui-option[value="open"] > [data-part="end"]').getAttribute('aria-hidden')], ['true', 'false'], 'aria-hidden is written, and the author\'s kept');
  await type(f, 'ctrl');
  eq([shown(f).length, f.bc.matches(':state(empty)')], [0, true], 'the filter does not match a shortcut\'s text');
  await clearText(f);
  await type(f, 'recent');
  eq(shown(f).length, 0, 'nor a note\'s');
  await clearText(f);
  await type(f, 'sav');
  const seen = [];
  f.bc.addEventListener('command', (e) => seen.push([e.detail.value, e.detail.label]));
  await press('Enter');
  eq(seen, [['Save', 'Save']], 'the command\'s label and value are the label, without the shortcut');
  const row = f.cb.querySelector('ui-option[value="new"]'), end = row.querySelector('[data-part="end"]');
  await open(f);
  eq(Math.abs(end.getBoundingClientRect().right - (row.getBoundingClientRect().right - px(row, 'paddingRight'))) < 0.02, true, 'the end part sits at the row\'s end, inside its padding');
  f.bc.close();
});

await test('block-command: a pointer moving over a command makes it active, so Enter runs it; a disabled one never is; a pointer event that says nothing moved does not', async () => {
  const f = await fixture({ size: 14 });
  await open(f);
  const zoom = f.cb.querySelector('ui-option[value="zoom-in"]'), off = f.cb.querySelector('ui-option[value="zoom-out"]'), open1 = f.cb.querySelector('ui-option[value="open"]');
  await drive([{ move: mid(zoom) }]);
  await settle(f);
  eq(f.cb.querySelector('ui-option:state(active)')?.textContent, 'Zoom in', 'moved over: active');
  await drive([{ move: mid(off) }]);
  await settle(f);
  eq(f.cb.querySelector('ui-option:state(active)')?.textContent, 'Zoom in', 'over a disabled command: the active one stays');
  open1.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', movementX: 0, movementY: 0, clientX: 1, clientY: 1 }));
  await settle(f);
  eq(f.cb.querySelector('ui-option:state(active)')?.textContent, 'Zoom in', 'a still mouse (a list scrolled under it) changes nothing');
  await drive([{ move: mid(open1) }]);
  await press('Enter');
  await settle(f);
  eq([f.commands, f.dlg.open], [['open'], false], 'Enter runs the command under the pointer');
});

await test('block-command: the filters: a press on a button (which takes focus) or Left and Right on empty text hide the groups another filter names, keep the rest, wrap, and follow rtl; with text typed Left and Right move the caret', async () => {
  for (const dir of ['', ' dir="rtl"']) {
    const f = await fixture({ size: 14, cmds: RICH, inside: FILTERS, dir });
    await open(f);
    const group = (v) => f.cb.querySelector(`[data-filter="${v}"]`);
    const hidden = () => ['files', 'view'].filter((v) => group(v).hidden);
    const filters = f.dlg.querySelector('[data-part="filters"]');
    eq([hidden(), shown(f)], [[], ['New file', 'Open file', 'Zoom in', 'Zoom out', 'Quit']], `${dir || 'ltr'}: all: every group`);
    const forward = dir ? 'ArrowLeft' : 'ArrowRight', back = dir ? 'ArrowRight' : 'ArrowLeft';
    await press(forward);
    await settle(f);
    eq([filters.value, hidden(), shown(f), where(), drawn(f.list)], ['files', ['view'], ['New file', 'Open file', 'Quit'], 'text', true], `${dir || 'ltr'}: forward: files, the view group hidden, the command outside a group kept, focus in the text`);
    await press(forward);
    await settle(f);
    eq([filters.value, hidden()], ['view', ['files']], `${dir || 'ltr'}: forward again: view`);
    await press(forward);
    await settle(f);
    eq([filters.value, hidden()], ['all', []], `${dir || 'ltr'}: forward from the last wraps to all`);
    await press(back);
    await settle(f);
    eq([filters.value, hidden()], ['view', ['files']], `${dir || 'ltr'}: back from the first wraps to the last`);
    await type(f, 'z');
    await press(back);
    await settle(f);
    eq([filters.value, f.cb.value], ['view', 'z'], `${dir || 'ltr'}: with text typed the key is the caret's`);
    await drive([{ press: 'Backspace' }]);
    await settle(f);
    await click(filters.querySelector('ui-button[value="files"]'));
    await settle(f);
    eq([filters.value, hidden(), document.activeElement === filters.querySelector('ui-button[value="files"]')], ['files', ['view'], true], `${dir || 'ltr'}: a press on a button: the filter, and focus on it`);
    f.bc.close();
  }
});

await test('block-command: a filter that leaves nothing shows the empty line; the next filter opens the list on what it leaves; an author\'s hidden group stays hidden under every filter', async () => {
  const f = await fixture({ size: 14, cmds: RICH + '<div role="group" aria-label="Gone" data-filter="files" hidden><ui-option value="gone">Gone</ui-option></div>', inside: FILTERS.replace('</ui-toggle-group>', '<ui-button value="none" variant="quiet">None</ui-button></ui-toggle-group>') });
  await open(f);
  const filters = f.dlg.querySelector('[data-part="filters"]');
  await click(filters.querySelector('ui-button[value="none"]'));
  await settle(f);
  eq([shown(f), f.bc.matches(':state(empty)'), drawn(f.list)], [['Quit'], false, true], 'a value no group names: only the command outside a group');
  await click(filters.querySelector('ui-button[value="files"]'));
  await settle(f);
  eq([shown(f), drawn(f.list), f.cb.querySelector('[aria-label="Gone"]').hidden], [['New file', 'Open file', 'Quit'], true, true], 'files: the author\'s hidden files group stays hidden');
  await click(filters.querySelector('ui-button[value="all"]'));
  await settle(f);
  eq(f.cb.querySelector('[aria-label="Gone"]').hidden, true, 'all: still hidden');
  f.bc.close();
});

await test('block-command: a click on the close part closes the palette and gives focus back; nothing runs and nothing is submitted', async () => {
  const f = await fixture({ size: 14, inside: CLOSE });
  await open(f);
  await click(f.bc.querySelector('#close'));
  await settle(f);
  eq([f.dlg.open, where(), f.commands, f.submits], [false, 'trg', [], []], 'closed, focus on the trigger');
  await open(f);
  await press('Tab');
  await press('Tab');
  eq(where(), 'close', 'Tab from the text reaches the close part after the list');
  await press('Enter');
  await settle(f);
  eq([f.dlg.open, where(), f.submits], [false, 'trg', []], 'Enter on it closes too');
});

await test('block-command: the shortcut opens the palette from anywhere, only with its modifiers exactly; a keydown the page prevented, or a repeat, does not', async () => {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), mod = mac ? 'Meta' : 'Control', other = mac ? 'Control' : 'Meta';
  const f = await fixture({ size: 14, attrs: ' shortcut="Mod+K"' });
  f.form.querySelector('#after').focus();
  await press(`${other}+k`);
  eq(f.dlg.open, false, `${other}+K is not Mod+K here`);
  await press(`${mod}+Shift+k`);
  eq(f.dlg.open, false, 'an extra modifier is not it');
  await press(`${mod}+k`);
  await settle(f);
  eq([f.dlg.open, where()], [true, 'text'], `${mod}+K opens it, focus in the text`);
  await press('Escape');
  await settle(f);
  eq([f.dlg.open, where()], [false, 'after'], 'Escape closes it and focus goes back to what had it');
  const stop = (e) => { if (e.key === 'k') e.preventDefault(); };
  f.form.addEventListener('keydown', stop);
  await press(`${mod}+k`);
  eq(f.dlg.open, false, 'a keydown the page prevented opens nothing');
  f.form.removeEventListener('keydown', stop);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: !mac, metaKey: mac, repeat: true, bubbles: true }));
  eq(f.dlg.open, false, 'a repeat opens nothing');
  f.bc.removeAttribute('shortcut');
  await press(`${mod}+k`);
  eq(f.dlg.open, false, 'with no shortcut, nothing');
});
