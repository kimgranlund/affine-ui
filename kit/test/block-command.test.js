// Tests of <block-command> (kit/blocks/command), lane L10 of docs/loops/parity/plan.md: a command palette, a dialog holding a combobox.
// Trusted keys and presses through drive(). Every fixture has a hidden command, a hidden group, a disabled command and two groups, so a
// path that lands on the wrong item shows. A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/command/command.define.js';
import { stage, eq, test, mount, drive, press, wait, mid, textOf, listOf } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/combobox/combobox.css', '../components/option/option.css', '../components/button/button.css', '../recipes/dialog/dialog.css', '../recipes/drawer/drawer.css', '../blocks/command/command.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const CMDS = '<div role="group" aria-label="File"><ui-option value="new">New file</ui-option><ui-option value="open">Open file</ui-option><ui-option value="hid" hidden>Hidden file</ui-option></div>'
  + '<div role="group" aria-label="View"><ui-option value="zoom-in">Zoom in</ui-option><ui-option value="zoom-out" disabled>Zoom out</ui-option></div>'
  + '<div role="group" aria-label="Secret" hidden><ui-option value="secret">Secret thing</ui-option></div>'
  + '<ui-option value="quit">Quit</ui-option>';
const TRIGGER = '<button data-part="trigger" id="trg">Commands</button>';
const block = (trigger = TRIGGER) => `<block-command id="bc">${trigger}<dialog data-part="dialog" class="dialog" aria-label="Commands"><ui-combobox aria-label="Command"><div data-part="list">${CMDS}</div></ui-combobox></dialog></block-command>`;
/** A form around the block, a button before and after it; every submit and every command is logged. */
const fixture = async ({ trigger, size = 14, dir = '', extra = '' } = {}) => {
  const w = await mount(`<div class="scope"${dir} style="font-size:${size}px"><form id="f"><button type="button" id="before">Before</button>${block(trigger)}<button type="button" id="after">After</button>${extra}</form></div>`);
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
const shown = (f) => [...f.cb.querySelectorAll('ui-option')].filter((o) => !o.closest('[hidden]')).map((o) => o.textContent);
const where = () => { const a = document.activeElement; return a?.id || (a?.matches?.('[data-part="text"]') ? 'text' : a?.localName); };
const state = (f) => [f.dlg.open, f.list.matches(':popover-open'), where()];
const open = async (f) => { f.trg.focus(); f.bc.open(); await settle(f); };
const type = async (f, s) => { await drive([{ type: s }]); await settle(f); };
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); };

await test('block-command: geometry at 10, 14 and 22px: the dialog is one measure wide, a heading is one label line, a group starts one margin down, no shadow', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    await open(f);
    const measure = token(f.w, '--shell-measure'), inset = token(f.w, '--page-margin'), margin = token(f.w, '--margin'), line = token(f.w, '--line-label');
    near(f.dlg.getBoundingClientRect().width, Math.min(measure, document.documentElement.clientWidth - 2 * inset), `${F}px: the dialog is the measure, or what the viewport leaves`);
    const group = f.cb.querySelector('[role="group"][aria-label="View"]');
    const before = getComputedStyle(group, '::before');
    near(parseFloat(before.lineHeight), line, `${F}px: the heading's line is the label line`);
    near(parseFloat(before.paddingLeft), margin, `${F}px: its text starts one margin in, where a command's does`);
    near(parseFloat(getComputedStyle(group).paddingTop), margin, `${F}px: a group starts one margin down`);
    eq([getComputedStyle(f.dlg).boxShadow, getComputedStyle(f.cb).boxShadow, getComputedStyle(f.bc).boxShadow], ['none', 'none', 'none'], `${F}px: no shadow`);
    const heading = parseFloat(before.fontSize);
    near(heading, token(f.w, '--text-label'), `${F}px: the heading is the label size`);
    f.bc.close();
  }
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

await test('block-command: Enter with no command active does nothing and submits nothing, typed or not; a command is run once one is active', async () => {
  const f = await fixture({ trigger: '<button type="button" data-part="trigger" id="trg">Commands</button>', extra: '<button type="submit" id="go">Go</button>' });
  await open(f);
  await press('Enter');
  await settle(f);
  eq([f.commands, f.submits.length, f.dlg.open], [[], 0, true], 'open, nothing active: Enter does nothing');
  await type(f, 'q');
  await press('Enter');
  await settle(f);
  eq([f.commands, f.submits.length, f.dlg.open, shown(f)], [[], 0, true, ['Quit']], 'typed, nothing active: still nothing');
  await press('ArrowDown', 'Enter');
  await settle(f);
  eq([f.commands, f.submits.length, f.dlg.open], [['quit'], 0, false], 'Down, Enter: runs');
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
  eq([state(f), f.commands.length, f.submits.length], [[true, true, 'text'], 1, 0], 'opened, ran nothing, submitted nothing');
  f.bc.close();
});

await test('block-command: Escape closes the list, then the palette, and focus goes back; typed text is kept by the first and emptied at the next open', async () => {
  const f = await fixture();
  await open(f);
  await press('Escape');
  await settle(f);
  eq(state(f), [true, false, 'text'], 'the first Escape closes the list only');
  await press('Escape');
  await settle(f);
  eq(state(f), [false, false, 'trg'], 'the second closes the palette, focus on the trigger');
  await open(f);
  await type(f, 'zo');
  await press('Escape');
  await settle(f);
  eq([state(f), f.cb.value], [[true, false, 'text'], 'zo'], 'typed: the first Escape closes the list and keeps the text');
  await press('Escape');
  await settle(f);
  eq([state(f), f.commands.length], [[false, false, 'trg'], 0], 'the second closes the palette');
  await open(f);
  eq([f.cb.value, shown(f).length], ['', 5], 'reopened empty');
  await press('Alt+ArrowUp');
  await press('Escape');
  await settle(f);
  eq(state(f), [false, false, 'trg'], 'the list closed by Alt+Up: one Escape closes the palette');
});

await test('block-command: inside another modal dialog Escape closes the list, then the palette, and the outer dialog stays open until the next', async () => {
  const w = await mount(`<dialog id="outer" class="dialog" aria-label="Outer"><button id="o-first" type="button">First</button>${block()}</dialog>`);
  const outer = w, bc = w.querySelector('#bc'), cb = bc.querySelector('ui-combobox'), dlg = bc.querySelector('dialog'), trg = bc.querySelector('#trg');
  outer.showModal();
  trg.focus();
  await click(trg);
  await cb.settled; await wait(0);
  eq([outer.open, dlg.open, listOf(cb).matches(':popover-open')], [true, true, true], 'both open, the list showing');
  await press('Escape');
  await cb.settled; await wait(0);
  eq([outer.open, dlg.open, listOf(cb).matches(':popover-open')], [true, true, false], 'the first Escape: the list');
  await press('Escape');
  await cb.settled; await wait(0);
  eq([outer.open, dlg.open, document.activeElement === trg], [true, false, true], 'the second: the palette, focus on the trigger inside the outer dialog');
  await press('Escape');
  eq(outer.open, false, 'the third: the outer dialog');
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
  eq([bc.opened, document.activeElement === textOf(cb), listOf(cb).matches(':popover-open')], [true, true, true], 'opens');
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
