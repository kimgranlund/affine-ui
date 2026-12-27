import { settled } from '../core/signals.js';
/** A length to the nearest sixteenth of a pixel: engines lay out in 1/64, so a third of a pixel reads 26.33 in one and 26.34 in another. */
const q16 = (v) => Math.round(v * 16) / 16;
import { stage, eq, test, mount, px, soon, drive, form, data, key } from './harness.js';

await test('ui-slider: the element is the slider; keys step, snap and clamp; the form submits, resets and is disabled by a fieldset', async () => {
  const f = await form('<fieldset><ui-slider id="a" name="size" min="10" max="22" value="14" aria-label="Font size"></ui-slider><ui-slider id="s" name="snap" min="0" max="10" step="3" value="4" aria-label="Snap"></ui-slider></fieldset>');
  const a = f.querySelector('#a'), s = f.querySelector('#s'), fieldset = f.querySelector('fieldset');
  const track = a.querySelector(':scope > [data-part="track"]'), thumb = a.querySelector(':scope > [data-part="thumb"]');
  const aria = () => [a.internals.ariaValueNow, a.internals.ariaValueMin, a.internals.ariaValueMax];
  eq([data(f), a.internals.role, aria(), a.tabIndex, a.children.length, [track, thumb].map((p) => p.getAttribute('aria-hidden')), a.style.getPropertyValue('--pn'), a.getBoundingClientRect().height], [{ size: '14', snap: '3' }, 'slider', ['14', '10', '22'], 0, 2, ['true', 'true'], String(4 / 12), 30], 'first: the element is the slider, snapped to its step');
  const log = [], keydowns = [];
  for (const type of ['input', 'change']) a.addEventListener(type, (e) => log.push([type, e.target === a, a.value]));
  stage.addEventListener('keydown', (e) => keydowns.push([e.key, e.defaultPrevented]));
  const press = async (...keys) => { log.length = 0; await drive(keys.map((press) => ({ press }))); await settled(); return log.map((l) => l.join(':')); };
  a.focus();
  eq(document.activeElement === a, true, 'the element takes focus');
  eq(await press('ArrowRight', 'ArrowUp'), ['input:true:15', 'change:true:15', 'input:true:16', 'change:true:16'], 'Right and Up one step more, input then change');
  eq(await press('ArrowLeft', 'ArrowDown'), ['input:true:15', 'change:true:15', 'input:true:14', 'change:true:14'], 'Left and Down one step less');
  eq([data(f).size, aria()[0], a.style.getPropertyValue('--pn'), a.getAttribute('value')], ['14', '14', String(4 / 12), '14'], 'the form, aria and the track follow; the value attribute does not');
  eq(await press('PageUp'), ['input:true:22', 'change:true:22'], 'Page Up is ten steps, held at the max');
  eq(await press('PageDown'), ['input:true:12', 'change:true:12'], 'Page Down is ten steps');
  eq(await press('Home'), ['input:true:10', 'change:true:10'], 'Home is the min');
  eq(await press('ArrowLeft', 'PageDown'), [], 'below the min nothing changes and nothing fires');
  eq(await press('End'), ['input:true:22', 'change:true:22'], 'End is the max');
  eq(await press('ArrowRight'), [], 'above the max nothing changes');
  eq(keydowns.filter((k) => !k[1]).length, 0, 'every one of these keys is kept from scrolling the page');
  keydowns.length = 0;
  await drive([{ press: 'a' }]);
  eq(keydowns, [['a', false]], 'a key the slider does not use is left alone');
  // snapping and clamping on a script write
  const write = (v) => { s.value = v; return s.value; };
  eq([write('5'), write('10'), write('99'), write('-5'), write('abc'), write('2')], ['6', '9', '9', '0', '6', '3'], 'snapped to a step from the min, held inside the range, junk is the middle');
  s.step = 0.1; s.min = 0; s.max = 1; s.value = '0.3';
  eq([s.value, data(f).snap], ['0.3', '0.3'], 'a fractional step keeps its digits');
  s.setAttribute('value', '7');
  eq([s.value, s.getAttribute('value')], ['0.3', '7'], 'a written value outranks the value attribute');
  // reset and fieldset disabled: the opposite state first
  s.step = 3; s.min = 0; s.max = 10; s.value = '9';
  a.value = '20';
  await soon();
  eq([data(f), a.matches(':state(disabled)'), a.tabIndex], [{ size: '20', snap: '9' }, false, 0], 'written, enabled, submitted');
  f.reset();
  await soon();
  eq([data(f), a.value, s.value], [{ size: '14', snap: '6' }, '14', '6'], 'reset returns each to its value attribute');
  fieldset.disabled = true;
  await soon();
  eq([data(f), a.matches(':state(disabled)'), a.tabIndex, a.internals.ariaDisabled], [{}, true, -1, 'true'], 'a disabled fieldset');
  log.length = 0;
  a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
  eq([a.value, log.length], ['14', 0], 'a disabled slider ignores a key');
  fieldset.disabled = false;
  await soon();
  eq([data(f), a.tabIndex], [{ size: '14', snap: '6' }, 0], 'enabled again');
});

await test('ui-slider: a drag moves the thumb to the pointer and fires input while moving, change once on release', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Drag"></ui-slider></div>');
  const a = row.querySelector('#a'), thumb = a.querySelector('[data-part="thumb"]');
  a.scrollIntoView();
  await settled();
  const log = [];
  for (const type of ['input', 'change']) a.addEventListener(type, () => log.push(type + ':' + a.value));
  const box = a.getBoundingClientRect(), tw = thumb.getBoundingClientRect().width, y = Math.round(box.top + box.height / 2);
  const at = (x) => Math.round(Math.min(1, Math.max(0, (x - box.left - tw / 2) / (box.width - tw))) * 100);
  const centre = () => { const t = thumb.getBoundingClientRect(); return t.left + t.width / 2; };
  const x1 = Math.round(box.left + 30), x2 = Math.round(box.left + 100), x3 = Math.round(box.left + 140);
  eq([a.value, tw, log], ['50', 4, []], 'first: the middle, a thumb 4 wide (the inset), nothing fired');
  await drive([{ move: [x1, y] }]);
  eq([a.value, log], ['50', []], 'a move with no press does nothing');
  await drive([{ down: [x1, y] }]);
  eq([a.value, log, document.activeElement === a, Math.abs(centre() - x1) <= box.width / 200 * 1], [String(at(x1)), ['input:' + at(x1)], true, true], 'a press jumps the thumb under the pointer, fires input, takes focus; change waits for release');
  await drive([{ move: [x2, y] }]);
  eq([a.value, log, Math.abs(centre() - x2) <= 1], [String(at(x2)), ['input:' + at(x1), 'input:' + at(x2)], true], 'a move while pressed drags it, input again');
  await drive([{ up: [x3, y] }]);
  eq([a.value, log], [String(at(x3)), ['input:' + at(x1), 'input:' + at(x2), 'input:' + at(x3), 'change:' + at(x3)]], 'drive moves to the release point first, so the last input is there; then change fires once');
  await drive([{ move: [x1, y] }]);
  eq(a.value, String(at(x3)), 'a move after release does nothing');
  log.length = 0;
  await drive([{ down: [x3, y] }, { up: [x3, y] }]);
  eq([a.value, log], [String(at(x3)), []], 'a press on the thumb where it is changes nothing and fires nothing');
  await drive([{ down: [x2, y] }, { move: [Math.round(box.right + 40), y] }, { up: [Math.round(box.right + 40), y] }]);
  eq([a.value, log.at(-1)], ['100', 'change:100'], 'dragged past the end it is held at the max');
  await drive([{ down: [Math.round(box.left), y] }, { up: [Math.round(box.left), y] }]);
  eq(a.value, '0', 'a press on the very start is the min');
  a.disabled = true;
  await settled();
  log.length = 0;
  await drive([{ down: [x1, y] }, { move: [x2, y] }, { up: [x2, y] }]);
  eq([a.value, log], ['0', []], 'disabled: a press does nothing');
});

await test('geometry: ui-slider at 14px and 22px: the element, thumb and track sizes, the break around the thumb, and the thumb\'s centre on the value', async () => {
  await mount('<div class="scope" style="font-size:14px;width:400px"><ui-slider id="a" aria-label="a"></ui-slider></div><div class="scope" style="font-size:22px;width:400px"><ui-slider id="b" aria-label="b"></ui-slider></div>');
  await settled();
  const r2 = (v) => Math.round(v * 100) / 100;
  const q = (sel) => stage.querySelector(sel);
  const dims = (el) => { const r = el.getBoundingClientRect(); return [r2(r.width), r2(r.height)]; };
  const part = (s, n) => s.querySelector(`:scope > [data-part="${n}"]`);
  const centreOf = (s) => { const t = part(s, 'thumb').getBoundingClientRect(), b = s.getBoundingClientRect(); return r2(t.left + t.width / 2 - b.left); };
  // the edge of the ink and the start of the rail, as the stylesheet resolves them against the track
  const breaks = (s) => {
    const probe = s.appendChild(document.createElement('i'));
    probe.style.cssText = 'position:absolute;left:0;top:0;height:1px';
    const read = (expr) => { probe.style.width = `calc(${expr})`; return r2(probe.getBoundingClientRect().width); };
    const out = [read('var(--at) - var(--tw)'), read('var(--at) + var(--tw)')];
    probe.remove();
    return out;
  };
  const a = q('#a'), b = q('#b');
  // The default size is md (L-039): the mark 1.5F − 4, 17 at 14px and 29 at 22px.
  eq([dims(a)[1], dims(part(a, 'thumb')), dims(part(a, 'track'))[1]], [30, [4, 8.5], 3], '14px: 30 tall, thumb 4 (the inset) by 8.5 (half the md mark, 17), track 3 ((17 - 8) / 3) thick');
  eq([dims(b)[1], dims(part(b, 'thumb')), q16(dims(part(b, 'track'))[1])], [62, [12, 14.5], 7], '22px: 62 tall, thumb 12 by 14.5 (half of 29), track 7 ((29 - 8) / 3) thick');
  const place = (s, p) => { const t = part(s, 'thumb').getBoundingClientRect(), k = part(s, 'track').getBoundingClientRect(), e = s.getBoundingClientRect(); return [r2(t.top - e.top), r2(e.bottom - t.bottom), r2(k.top - e.top), r2(e.bottom - k.bottom)]; };
  eq([place(a), place(b)].map((p) => p.map(q16)), [[10.75, 10.75, 13.5, 13.5], [23.75, 23.75, 27.5, 27.5]].map((p) => p.map(q16)), 'thumb and track sit in the middle of the height (to a sixteenth of a pixel: engines lay out in 1/64)');
  const wa = dims(a)[0], wb = dims(b)[0];
  eq([wa, wb], [168, 264], 'a slider is 12em wide');
  eq([centreOf(a), centreOf(b)], [wa / 2, wb / 2], 'unset, the thumb centre sits on the middle');
  eq([breaks(a), breaks(b)], [[wa / 2 - 4, wa / 2 + 4], [wb / 2 - 12, wb / 2 + 12]], 'the track breaks one thumb-width each side of the thumb centre');
  const paint = (s) => getComputedStyle(part(s, 'track')).backgroundImage;
  eq([paint(a), paint(b)].map((t, i) => [`calc(50% - ${[4, 12][i]}px)`, `calc(50% + ${[4, 12][i]}px)`].map((n) => t.split(n).length - 1)), [[2, 2], [2, 2]], 'the track is painted with the ink ending, and the rail starting, one thumb-width from the thumb centre (here the middle): ' + paint(a));
  a.value = '0'; b.value = '0';
  await settled();
  eq([centreOf(a), centreOf(b)], [2, 6], 'at the min the thumb is flush with the start');
  a.value = '100'; b.value = '100';
  await settled();
  eq([centreOf(a), centreOf(b)], [wa - 2, wb - 6], 'at the max it is flush with the end');
  a.value = '25'; b.min = 10; b.max = 22; b.value = '16';
  await settled();
  eq([centreOf(a), centreOf(b)], [r2(2 + 0.25 * (wa - 4)), r2(6 + 0.5 * (wb - 12))], 'the centre follows the value as a share of the range');
});

// A slider in a scope, with a log of its input and change events and the pixel for each share of its range.
const sliderRig = async (attrs = '') => {
  const row = await mount(`<div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig" ${attrs}></ui-slider></div>`);
  const a = row.querySelector('#a'), thumb = a.querySelector('[data-part="thumb"]');
  a.scrollIntoView();
  await settled();
  const log = [];
  for (const type of ['input', 'change']) a.addEventListener(type, () => log.push(type + ':' + a.value));
  const box = a.getBoundingClientRect(), tw = thumb.getBoundingClientRect().width, y = Math.round(box.top + box.height / 2);
  const at = (x) => Math.round(Math.min(1, Math.max(0, (x - box.left - tw / 2) / (box.width - tw))) * 100);
  return { a, log, box, y, at, x: (n) => Math.round(box.left + n) };
};

await test('ui-slider: a mouse press focuses the slider and draws no focus ring; a Tab onto it draws the ring', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><button id="b">before</button><ui-slider id="a" aria-label="Ring"></ui-slider></div>');
  const a = row.querySelector('#a'), b = row.querySelector('#b');
  a.scrollIntoView();
  await settled();
  const r = a.getBoundingClientRect();
  eq([document.activeElement === a, a.matches(':focus-visible'), getComputedStyle(a).outlineStyle], [false, false, 'none'], 'first: not focused, no ring');
  await drive([{ click: [Math.round(r.left + 40), Math.round(r.top + r.height / 2)] }]);
  eq([document.activeElement === a, a.matches(':focus-visible'), getComputedStyle(a).outlineStyle], [true, false, 'none'], 'a mouse press focuses it and draws no ring (a script focus() in the press handler would draw one)');
  b.focus();
  await drive([{ press: 'Tab' }]);
  eq([document.activeElement === a, a.matches(':focus-visible'), getComputedStyle(a).outlineStyle], [true, true, 'solid'], 'a Tab onto it draws the ring');
});

await test('ui-slider: text that is not a plain decimal number reads as the middle; a value between two steps rounds up, without float noise', async () => {
  const { a } = await sliderRig();
  const write = (v) => { a.value = v; return a.value; };
  eq([write('12'), write('.5'), write('-5')], ['12', '1', '0'], 'first: plain decimal numbers are read');
  eq([write(' '), write('   '), write('0x10'), write('abc'), write(' 5'), write('5 '), write('1e999')], ['50', '50', '50', '50', '50', '50', '50'], 'spaces, hex, words and padded numbers are not numbers: the middle');
  a.value = '';
  a.setAttribute('value', ' ');
  eq(a.value, '50', 'a value attribute of spaces is the middle');
  a.setAttribute('value', '0x10');
  eq(a.value, '50', 'a hex value attribute is the middle');
  a.setAttribute('value', '30');
  eq(a.value, '30', 'a plain value attribute is read');
  eq(write('7'), '7', 'first: a written number wins over the attribute');
  eq([write('abc'), write(' 7 '), write('0x10')], ['50', '50', '50'], 'written text that is not a number is the middle, not the attribute (30)');
  eq(write(''), '30', 'and writing nothing returns to the attribute');
  a.removeAttribute('value');
  eq([a.value, write('abc')], ['50', '50'], 'no attribute: the middle');
  a.setAttribute('value', '30');
  a.min = 1; a.max = 2; a.step = 0.1;
  eq([write('1.15'), write('1.14'), write('1.25')], ['1.2', '1.1', '1.3'], 'a value exactly between two steps rounds up, as a native range does');
  a.min = 0; a.max = 10; a.step = 1;
  eq([write('2.5'), write('2.4')], ['3', '2'], 'and a plain one');
});

await test('ui-slider: stepping 0 to 1 by a tenth with keys reads 0.1 to 1, with no float noise', async () => {
  const { a } = await sliderRig('min="0" max="1" step="0.1" value="0"');
  const seen = [];
  for (let i = 0; i < 10; i++) { key(a, 'ArrowRight'); seen.push(a.value); }
  eq(seen, ['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1'], 'each step');
});

await test('ui-slider: a slider disabled during a drag stops following and fires nothing more', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }]);
  eq(log, ['input:' + at(x(30))], 'first: enabled, the press fired input');
  await drive([{ move: [x(60), y] }]);
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60))], 'enabled, a move follows');
  a.disabled = true;
  await settled();
  await drive([{ move: [x(100), y] }, { move: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 2], 'disabled mid-drag: moves are not followed');
  await drive([{ up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 2], 'and the release fires no change');
});

await test('ui-slider: a drag ends the moment the slider is disabled, even if it is enabled again before the next pointer event', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60))], 'first: the press and a move fired input');
  a.disabled = true;
  a.disabled = false;
  await settled();
  await drive([{ move: [x(100), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 2], 'the drag ended at the disable: the move and the release fire nothing and change nothing');
  // A new press works, and its `heard` starts false: a cancel of a press that moved nothing fires no input.
  await drive([{ down: [x(60), y] }]);
  a.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, isPrimary: true, bubbles: true }));
  eq([a.value, log.length], [String(at(x(60))), 2], 'a press on the thumb where it is, then a cancel: nothing fires');
  await drive([{ up: [x(60), y] }]);
  await drive([{ down: [x(30), y] }, { up: [x(30), y] }]);
  eq([a.value, log.slice(2)], [String(at(x(30))), ['input:' + at(x(30)), 'change:' + at(x(30))]], 'a fresh press after re-enabling moves it and commits');
});

await test('ui-slider: a release after the slider was disabled mid-drag fires no change, even with no move between', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }]);
  eq(log, ['input:' + at(x(30))], 'first: the press fired input');
  a.disabled = true;
  await settled();
  // A synthetic pointerup, so that no pointermove comes first (a real release always moves to its point first).
  a.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, bubbles: true }));
  eq(log, ['input:' + at(x(30))], 'no change');
});

await test('ui-slider: disabled mid-drag, a cancel, a move then a cancel, or a lost capture fires nothing and the dragged value stays', async () => {
  const synth = (a, type, init = {}) => a.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch', ...init }));
  {
    const { a, log, y, x, at } = await sliderRig();
    synth(a, 'pointerdown', { button: 0, buttons: 1, clientX: x(30), clientY: y });
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'cancel: first, the press fired input');
    a.disabled = true;
    await settled();
    synth(a, 'pointercancel');
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'disabled then cancel: nothing fires, the dragged value stays');
  }
  {
    const { a, log, y, x, at } = await sliderRig();
    await drive([{ down: [x(30), y] }]);
    a.disabled = true;
    await settled();
    await drive([{ move: [x(60), y] }]);
    synth(a, 'pointercancel');
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'disabled, a move, then a cancel: nothing fires, the same dragged value stays');
  }
  {
    const { a, log, y, x, at } = await sliderRig();
    synth(a, 'pointerdown', { button: 0, buttons: 1, clientX: x(30), clientY: y });
    a.disabled = true;
    await settled();
    synth(a, 'pointerup');
    synth(a, 'lostpointercapture');
    synth(a, 'pointercancel');
    eq([log, a.value], [['input:' + at(x(30))], String(at(x(30)))], 'disabled, then a release, a lost capture and a cancel: nothing fires');
  }
});

await test('ui-slider: a cancel after a script wrote the value during a press that fired no input restores it and fires no input', async () => {
  const { a, log, y, x, at } = await sliderRig();
  a.value = String(at(x(30)));
  a.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch', button: 0, buttons: 1, clientX: x(30), clientY: y }));
  eq(log, [], 'first: the press fired no input');
  a.value = '5';
  a.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch' }));
  eq([log, a.value], [[], String(at(x(30)))], 'the value is back and no input fired, since the press told no listener');
});

await test('ui-slider: a key during a drag fires one change for it, and the release fires none for the same value', async () => {
  const { a, log, box, y, x, at } = await sliderRig();
  await drive([{ down: [x(30), y] }]);
  eq([log, document.activeElement === a], [['input:' + at(x(30))], true], 'first: pressed and focused');
  await drive([{ press: 'End' }]);
  eq(log, ['input:' + at(x(30)), 'input:100', 'change:100'], 'the key: input and change');
  await drive([{ up: [Math.round(box.right + 40), y] }]);
  eq([a.value, log], ['100', ['input:' + at(x(30)), 'input:100', 'change:100']], 'the release is at the end too: the value is the one committed, so no second change');
});

await test('ui-slider: the drag ends when the primary button is released, whatever other button is down', async () => {
  const { a, log, y, x, at } = await sliderRig();
  let id = null;
  a.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  await drive([{ down: [x(30), y] }]);
  // A real right button cannot be driven: these moves are synthetic, with the pointer id of the real press, which holds the capture.
  const fake = (at_, buttons) => a.dispatchEvent(new PointerEvent('pointermove', { pointerId: id, isPrimary: true, pointerType: 'mouse', buttons, clientX: at_, clientY: y, bubbles: true }));
  fake(x(60), 1);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'first: a move with the primary button down follows');
  fake(x(100), 2);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60)), 'change:' + at(x(60))]], 'a move with only the right button down ends the drag: change, and no following');
  await drive([{ move: [x(120), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 3], 'the real button is still down for those moves, and no further input or change fires');
});

await test('ui-slider: a cancelled pointer (a touch taken for a scroll) puts the value back, tells input listeners, and fires no change, for every pointer type', async () => {
  const { a, log, y, x, at } = await sliderRig();
  const send = (type, init) => a.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, clientY: y, ...init }));
  send('pointerdown', { pointerType: 'touch', button: 0, buttons: 1, clientX: x(30) });
  send('pointerup', { pointerType: 'touch', button: 0, clientX: x(30) });
  const moved = a.value, changes = log.filter((l) => l.startsWith('change')).length;
  eq([moved !== '50', changes], [true, 1], 'first: a normal press moves the value and a release fires change');
  for (const pointerType of ['touch', 'mouse', 'pen']) {
    log.length = 0;
    a.value = '50';
    send('pointerdown', { pointerType, button: 0, buttons: 1, clientX: x(30) });
    eq([a.value !== '50', log.some((l) => l.startsWith('change'))], [true, false], pointerType + ': the press moved it and change waits');
    send('pointercancel', { pointerType });
    const lastInput = () => log.filter((l) => l.startsWith('input')).pop();
    eq([a.value, log.some((l) => l.startsWith('change')), lastInput()], ['50', false, 'input:50'], pointerType + ': cancelled, the value is back, the last input heard carries it, and no change fired');
    const seen = log.length;
    send('pointerup', { pointerType });
    eq([log.length, log.some((l) => l.startsWith('change'))], [seen, false], pointerType + ': nothing more fires');
  }
  // A press that fired no input (the value was already there) and is cancelled fires nothing.
  log.length = 0;
  a.value = String(at(x(30)));
  send('pointerdown', { pointerType: 'touch', button: 0, buttons: 1, clientX: x(30) });
  send('pointercancel', { pointerType: 'touch' });
  eq([log, a.value], [[], String(at(x(30)))], 'a press that moved nothing, cancelled: no event');
});

await test('ui-slider: a drag whose capture is released by script commits change once; a release after it adds none', async () => {
  const { a, log, y, x, at } = await sliderRig();
  let id = null;
  a.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  await drive([{ down: [x(30), y] }]);
  await drive([{ move: [x(60), y] }]);
  await soon();
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60))], 'first: mid-drag, no change yet');
  a.releasePointerCapture(id);
  // The browser delivers a lost capture with the next pointer event, so a move follows.
  await drive([{ move: [x(100), y] }]);
  await soon();
  eq(log, ['input:' + at(x(30)), 'input:' + at(x(60)), 'change:' + at(x(60))], 'the lost capture ends the drag and commits');
  await drive([{ move: [x(120), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(at(x(60))), 3], 'later moves and the release do nothing');
  // A lost capture with nothing changed since the press commits nothing.
  log.length = 0;
  await drive([{ down: [x(60), y] }]);
  a.releasePointerCapture(id);
  await drive([{ move: [x(60), y] }]);
  await soon();
  await drive([{ up: [x(60), y] }]);
  eq(log, [], 'a press where the thumb is, then a lost capture: no event');
});

await test('ui-slider: a press, a hide and a release commit one change for the value that moved before', async () => {
  const { a, log, y, x, at } = await sliderRig();
  await drive([{ down: [x(60), y] }]);
  a.hidden = true;
  await settled();
  await drive([{ up: [x(60), y] }]);
  a.hidden = false;
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(60)), 'change:' + at(x(60))]], 'hidden before the release: the release still commits the change');
});

await test('ui-slider: a slider hidden mid-drag keeps its value on the next move', async () => {
  const { a, y, x, at } = await sliderRig();
  let id = null;
  a.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  await drive([{ down: [x(60), y] }]);
  eq([a.value, a.getBoundingClientRect().width > 0], [String(at(x(60))), true], 'first: pressed, with a box');
  a.hidden = true;
  await settled();
  a.dispatchEvent(new PointerEvent('pointermove', { pointerId: id, isPrimary: true, pointerType: 'mouse', buttons: 1, clientX: x(5), clientY: y, bubbles: true }));
  eq(a.value, String(at(x(60))), 'hidden: a move does not send it to the min');
  a.hidden = false;
});

await test('ui-slider: the value keeps every digit min and step carry: a big min with a small step, and a range to 1e13', async () => {
  const { a } = await sliderRig('min="1000000" max="2000000" step="0.000001" value="1234567.123456"');
  eq(a.value, '1234567.123456', 'a native range keeps six places here');
  a.value = '1234567.5';
  eq(a.value, '1234567.5', 'and a plain one');
  const big = await sliderRig('min="0" max="10000000000000" step="1" value="1234567890123"');
  eq(big.a.value, '1234567890123', '13 digits');
  const small = await sliderRig('min="0" max="1" step="0.1" value="0.3"');
  eq(small.a.value, '0.3', 'and no float noise by a tenth');
});

await test('ui-slider: aria-valuemin and aria-valuemax follow a later change of min and max; min above max holds at min', async () => {
  const { a } = await sliderRig('min="0" max="10" value="5"');
  const aria = () => [a.internals.ariaValueNow, a.internals.ariaValueMin, a.internals.ariaValueMax, a.style.getPropertyValue('--pn')];
  eq(aria(), ['5', '0', '10', '0.5'], 'first');
  a.min = 2; a.max = 20;
  await settled();
  eq(aria(), ['5', '2', '20', String(3 / 18)], 'min and max written later');
  a.min = 8; a.max = 3;
  await settled();
  eq([a.value, aria()], ['8', ['8', '8', '8', '0']], 'min above max: the max is held at the min');
  a.value = '1';
  eq(a.value, '8', 'a write is held at the min');
});

await test('ui-slider: snapping counts from a non-zero min, a step of 0 or less reads as 1, and a max off a step is not reached', async () => {
  const { a } = await sliderRig('min="1" max="10" step="3"');
  const write = (v) => { a.value = v; return a.value; };
  eq([write('4'), write('5'), write('6'), write('0'), write('2.5')], ['4', '4', '7', '1', '4'], 'steps from min 1 by 3 are 1, 4, 7, 10');
  a.min = 0; a.max = 100;
  a.step = 0;
  eq([write('5.4'), write('5.6')], ['5', '6'], 'a step of 0 reads as 1');
  a.step = -3;
  eq([write('5.4'), write('5.6')], ['5', '6'], 'a negative step reads as 1');
  a.step = NaN;
  eq([write('5.4'), write('5.6')], ['5', '6'], 'a step that is not a number reads as 1');
  a.step = 3; a.max = 10; a.value = '6';
  eq([write('10'), a.internals.ariaValueMax], ['9', '10'], 'a max off a step: the last step below it; aria says the max');
  a.max = 11;
  eq([write('11'), write('10.6')], ['9', '9'], 'a value that rounds up past the max goes back one step (11 is nearer 12 than 9)');
  a.max = 10;
  a.value = '6';
  key(a, 'End');
  eq(a.value, '9', 'End goes to the last step');
  const heard = [];
  a.addEventListener('change', () => heard.push(a.value));
  key(a, 'End'); key(a, 'ArrowRight');
  eq(heard, [], 'there is no further step above it');
});

await test('ui-slider: restore() takes the written value back, snapped; a null state does nothing', async () => {
  const { a } = await sliderRig('min="10" max="22" value="14"');
  eq(a.value, '14', 'first: the value attribute');
  a.restore('18');
  eq([a.value, a.formValue()], ['18', '18'], 'restored');
  a.restore(null);
  eq(a.value, '18', 'a null state does nothing');
  a.restore('99');
  eq(a.value, '22', 'a restored value is held in the range');
});

await test('geometry: ui-slider radii at 14px and 22px, and touch-action', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-slider id="a" aria-label="a"></ui-slider></div><div class="scope" style="font-size:22px"><ui-slider id="b" aria-label="b"></ui-slider></div>');
  await settled();
  const part = (s, n) => s.querySelector(`:scope > [data-part="${n}"]`);
  const a = stage.querySelector('#a'), b = stage.querySelector('#b');
  eq([px(part(a, 'thumb'), 'borderTopLeftRadius'), px(part(b, 'thumb'), 'borderTopLeftRadius')], [2, 6], 'the thumb is a full pill: its corner is half its width');
  eq([px(part(a, 'track'), 'borderTopLeftRadius'), px(part(b, 'track'), 'borderTopLeftRadius')], [1.5, 3.5], 'the track corner is half its thickness (the default, md: 3 and 7)');
  eq([getComputedStyle(a).touchAction, getComputedStyle(b).touchAction], ['pan-y', 'pan-y'], 'a vertical swipe scrolls, a horizontal drag is the slider\'s');
});

await test('ui-slider: size sm, md and lg by rule N at 10, 14 and 22px: the handle half the mark, as wide as the inset (at least 2); the track (mark - 8) / 3, at least 1; md with no attribute', async () => {
  const r2 = (v) => Math.round(v * 100) / 100;
  for (const F of [10, 14, 22]) {
    const S = 2 * F - 8, H = 4 * F - 26, marks = { sm: F, md: 1.5 * F - 4, lg: S }, width = Math.max(F - 10, 2);
    const row = await mount(`<div class="scope" style="font-size:${F}px;width:400px"><ui-slider size="sm" aria-label="s"></ui-slider><ui-slider aria-label="n"></ui-slider><ui-slider size="md" aria-label="m"></ui-slider><ui-slider size="lg" aria-label="l"></ui-slider></div>`);
    const got = [...row.children].map((el) => {
      const t = el.querySelector('[data-part="thumb"]').getBoundingClientRect(), k = el.querySelector('[data-part="track"]'), kr = k.getBoundingClientRect(), e = el.getBoundingClientRect();
      return [r2(t.width), r2(t.height), r2(kr.height), r2(t.top - e.top), r2(kr.top - e.top), px(el.querySelector('[data-part="thumb"]'), 'borderTopLeftRadius'), px(k, 'borderTopLeftRadius'), r2(e.height)];
    });
    const want = (m) => { const th = m / 2, tk = Math.max((m - 8) / 3, 1); return [width, r2(th), r2(tk), r2((H - th) / 2), r2((H - tk) / 2), r2(width / 2), r2(tk / 2), H]; };
    eq(got.map((g) => g.map(q16)), [want(marks.sm), want(marks.md), want(marks.md), want(marks.lg)].map((g) => g.map(q16)), `${F}px (to a sixteenth of a pixel): handle width and height, track, their tops, the two corners and the row, for sm, none, md and lg`);
  }
});

await test('ui-slider: the fill and the handle are the accent, in light and dark; the rail is the track colour', async () => {
  for (const scheme of ['light', 'dark']) {
    const row = await mount(`<div data-theme="${scheme}" style="color-scheme:${scheme}"><ui-slider aria-label="x" value="50"></ui-slider></div>`);
    const el = row.firstElementChild, thumb = el.querySelector('[data-part="thumb"]'), track = el.querySelector('[data-part="track"]');
    const probe = (v) => { const i = row.appendChild(document.createElement('i')); i.style.color = v; const c = getComputedStyle(i).color; i.remove(); return c; };
    const accent = probe('var(--color-accent)'), rail = probe('var(--color-track)');
    const img = getComputedStyle(track).backgroundImage;
    eq([getComputedStyle(thumb).backgroundColor === accent, img.startsWith(`linear-gradient(to right, ${accent} 0px, ${accent} `), img.includes(`${rail} calc(`), accent !== rail], [true, true, true, true], `${scheme}: the handle and the fill are the accent (${accent}), the rest of the track the track colour (${rail}): ${img}`);
  }
});

await test('ui-slider: at every size a press, a drag and the keys work the same: the whole row takes the press, the thumb centre follows the pointer', async () => {
  for (const size of ['sm', 'md', 'lg']) {
    const { a, log, box, y, x, at } = await sliderRig(`size="${size}"`);
    // The row is H tall (4F − 26 = 30 at 14px) at every size, and a press at its top edge takes it (below).
    eq(box.height, 30, `${size}: the row is H tall`);
    const thumb = a.querySelector('[data-part="thumb"]'), centre = () => { const t = thumb.getBoundingClientRect(); return Math.round(t.left + t.width / 2 - box.left); };
    // A press at the row's top edge, well above the handle, still takes it: the slider stays one control tall.
    await drive([{ down: [x(30), Math.round(box.top + 2)] }, { move: [x(90), y] }, { up: [x(90), y] }]);
    eq([log, a.value, Math.abs(centre() - (x(90) - Math.round(box.left))) <= 1], [['input:' + at(x(30)), 'input:' + at(x(90)), 'change:' + at(x(90))], String(at(x(90))), true], `${size}: a press at the top edge, a drag and a release; the handle centre within a pixel of the pointer (a step is 1.68px)`);
    log.length = 0;
    a.focus();
    await drive([{ press: 'ArrowRight' }, { press: 'Home' }]);
    await settled();
    eq([log, a.value], [[`input:${at(x(90)) + 1}`, `change:${at(x(90)) + 1}`, 'input:0', 'change:0'], '0'], `${size}: the keys step and jump`);
  }
});

const ends = (el) => ['low', 'thumb'].map((p) => el.querySelector(`:scope > [data-part="${p}"]`));
const spoken = (t) => ['role', 'aria-label', 'aria-valuemin', 'aria-valuenow', 'aria-valuemax'].map((a) => t.getAttribute(a));

await test('ui-slider range: a group of two named sliders; Tab visits both, a key moves one and stops at the other, and the form submits low/high', async () => {
  const root = await mount('<div><form><ui-slider name="p" range value="20/80" aria-label="Price"></ui-slider></form></div>'), el = root.querySelector('ui-slider');
  await settled();
  const [low, high] = ends(el), got = () => new FormData(root.querySelector('form')).get('p');
  eq([el.internals.role, el.internals.ariaValueNow, spoken(low), spoken(high), got()], ['group', null, ['slider', 'Minimum', '0', '20', '80'], ['slider', 'Maximum', '20', '80', '100'], '20/80'], 'roles, names and limits');
  el.focus();
  eq(document.activeElement === low, true, 'focus sent to the element goes to the low end');
  await drive([{ press: 'PageUp' }]); await settled();
  eq([el.value, spoken(high)[2]], ['30/80', '30'], 'the low end moved, and limits the high one');
  await drive([{ press: 'End' }]); await settled();
  eq(el.value, '80/80', 'it stops at the high end');
  await drive([{ press: 'Tab' }, { press: 'Home' }, { press: 'End' }]); await settled();
  eq([document.activeElement === high, el.value], [true, '80/100'], 'Tab goes to the high end, which stops at the low one');
  await drive([{ press: 'Shift+Tab' }]);
  eq([document.activeElement === low, getComputedStyle(low).outlineStyle !== 'none', getComputedStyle(high).outlineStyle], [true, true, 'none'], 'back to the low end, which alone has the ring');
  for (const [text, want] of [['60/10', '10/60'], ['', '20/80'], ['40', '40/100'], ['/70', '0/70'], ['-5/300', '0/100']]) { el.value = text; eq([text, el.value], [text, want], 'read'); }
  el.disabled = true; await settled();
  eq([low.tabIndex, high.tabIndex, el.hasAttribute('tabindex')], [-1, -1, false], 'disabled: no tab stop');
  el.disabled = false; el.range = false; el.value = '40'; await settled();
  eq([el.internals.role, el.tabIndex, el.value, ends(el)[0], high.hasAttribute('role'), high.getAttribute('aria-hidden')], ['slider', 0, '40', null, false, 'true'], 'without range it is one slider again');
});

await test('ui-slider range: a press takes the nearer handle and its focus with no ring; a drag stops at the other; two at one place part by the side pressed', async () => {
  const { a, log, x, y, box } = await sliderRig('range value="20/80"');
  const [low, high] = ends(a), w = box.width, n = () => a.value.split('/').map(Number);
  await drive([{ down: [x(w * 0.3), y] }]); await settled();
  eq([Math.abs(n()[0] - 30) <= 1, n()[1], document.activeElement === low, getComputedStyle(low).outlineStyle, log.length], [true, 80, true, 'none', 1], 'the low end comes to the press');
  await drive([{ move: [x(w * 0.95), y] }, { up: [x(w * 0.95), y] }]); await settled();
  eq([a.value, log.at(-1)], ['80/80', 'change:80/80'], 'dragged past the high end, it stops there; one change on release');
  await drive([{ down: [x(w * 0.9), y] }, { up: [x(w * 0.9), y] }]); await settled();
  eq([n()[0], Math.abs(n()[1] - 90) <= 1, document.activeElement === high, getComputedStyle(high).outlineStyle], [80, true, true, 'none'], 'from one place, a press after them moves the high end, with no ring as focus passes from the low one');
  a.value = '50/50'; await settled();
  await drive([{ down: [x(w * 0.1), y] }, { up: [x(w * 0.1), y] }]); await settled();
  eq([Math.abs(n()[0] - 10) <= 1, n()[1], document.activeElement === low], [true, 50, true], 'and one before them the low end');
  await drive([{ press: 'Tab' }]); await settled();
  eq([document.activeElement === high, getComputedStyle(high).outlineStyle !== 'none'], [true, true], 'a key brings the ring back');
});

await test('ui-slider: the direction is the dir attribute\'s alone (:dir()), as the join\'s: under a style\'s direction: rtl and no dir the fill, the handles, the press and Left and Right all run left to right; dir="rtl" under a style\'s direction: ltr mirrors them all', async () => {
  for (const [attrs, part] of [['value="25"', 'thumb'], ['range value="25/60"', 'low']]) for (const [wrap, mirrored] of [['style="direction: rtl"', false], ['dir="rtl" style="direction: ltr"', true]]) {
    const root = await mount(`<div ${wrap}><div style="width:300px"><ui-slider aria-label="a" ${attrs}></ui-slider></div></div>`);
    await settled();
    const el = root.querySelector('ui-slider'), at = `${wrap}, ${part}`, b = el.getBoundingClientRect(), h = el.querySelector(`[data-part="${part}"]`).getBoundingClientRect();
    const tw = h.width, share = 0.25, from = share * (b.width - tw);
    eq(q16(mirrored ? b.right - h.right : h.left - b.left), q16(from), `${at}: the handle is a quarter in from the ${mirrored ? 'right' : 'left'}`);
    eq(getComputedStyle(el.querySelector('[data-part="track"]')).transform, mirrored ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none', `${at}: the fill runs from the ${mirrored ? 'right' : 'left'}, with the handle`);
    const first = () => Number(el.value.split('/')[0]);
    el.focus();
    await drive([{ press: 'ArrowRight' }]); eq(first(), mirrored ? 24 : 26, `${at}: Right is ${mirrored ? 'less' : 'more'}, as the handle moves`);
    if (part === 'thumb') await drive([{ click: [Math.round(b.left + b.width * 0.1), Math.round(b.top + b.height / 2)] }]);
    if (part === 'thumb') eq(Math.abs(first() - (mirrored ? 90 : 10)) <= 1, true, `${at}: a press a tenth from the left edge is ${mirrored ? 'nine tenths' : 'a tenth'}`);
  }
});

await test('ui-slider: right to left, one thumb and two: the mirror of left to right, in the drawing, the press and Left and Right; Up and Home are not mirrored', async () => {
  for (const [attrs, part] of [['value="25"', 'thumb'], ['range value="25/60"', 'low']]) {
    const root = await mount('<div>' + ['ltr', 'rtl'].map((d) => `<div dir="${d}" style="width:300px"><ui-slider id="${d}" aria-label="a" ${attrs}></ui-slider></div>`).join('') + '</div>');
    await settled();
    const [l, t] = ['ltr', 'rtl'].map((d) => root.querySelector(`#${d}`)), of = (el) => el.querySelector(`[data-part="${part}"]`).getBoundingClientRect(), b = (el) => el.getBoundingClientRect();
    eq(q16(b(t).right - of(t).right), q16(of(l).left - b(l).left), 'the handle is as far from the right edge');
    eq([t, l].map((s) => getComputedStyle(s.querySelector('[data-part="track"]')).transform), ['matrix(-1, 0, 0, 1, 0, 0)', 'none'], 'the fill runs from the right');
    const first = () => Number(t.value.split('/')[0]);
    t.focus();
    await drive([{ press: 'ArrowLeft' }]); eq(first(), 26, 'Left is more');
    await drive([{ press: 'ArrowRight' }, { press: 'ArrowRight' }]); eq(first(), 24, 'Right is less');
    await drive([{ press: 'ArrowUp' }]); eq(first(), 25, 'Up is more');
    await drive([{ press: 'Home' }]); eq(first(), 0, 'Home is the min');
    await drive([{ click: [Math.round(b(t).right - b(t).width * 0.1), Math.round(b(t).top + b(t).height / 2)] }]);
    eq(Math.abs(first() - 10) <= 1, true, 'a press a tenth from the right edge is a tenth');
  }
});

await test('ui-slider vertical: the horizontal one on its side, at every size and 10, 14 and 22px, one handle and two, in both directions of text', async () => {
  for (const F of [10, 14, 22]) for (const size of ['sm', 'md', 'lg']) for (const dir of ['ltr', 'rtl']) for (const more of ['value="25"', 'range value="25/60"']) {
    const root = await mount(`<div class="scope" style="font-size:${F}px"><ui-slider size="${size}" aria-label="h" ${more}></ui-slider><div dir="${dir}"><ui-slider orientation="vertical" size="${size}" aria-label="v" ${more}></ui-slider></div></div>`);
    await settled();
    const [h, v] = root.querySelectorAll('ui-slider'), a = h.getBoundingClientRect(), b = v.getBoundingClientRect();
    const parts = more.startsWith('range') ? ['track', 'thumb', 'low'] : ['track', 'thumb'], at = (el, p) => el.querySelector(`:scope > [data-part="${p}"]`).getBoundingClientRect();
    eq([b.width, b.height], [a.height, a.width], 'one control wide, as tall as the other is wide');
    // Along it (from the min, the length), then across it (from the edge, the thickness).
    eq(parts.map((p) => { const r = at(v, p); return [b.bottom - r.bottom, r.height, r.left - b.left, r.width].map(q16); }), parts.map((p) => { const r = at(h, p); return [r.left - a.left, r.width, r.top - a.top, r.height].map(q16); }), `${F}px ${size} ${dir} ${more}`);
    const paint = (el) => getComputedStyle(el.querySelector('[data-part="track"]'));
    eq([paint(v).backgroundImage, paint(v).transform], [paint(h).backgroundImage.replace('to right', 'to top'), 'none'], 'the fill runs up');
  }
});

await test('ui-slider vertical: a press and a drag are read up the height, the keys are not mirrored right to left, and it says it is vertical', async () => {
  for (const dir of ['ltr', 'rtl']) {
    const root = await mount(`<div dir="${dir}"><ui-slider orientation="vertical" value="50" aria-label="Treble"></ui-slider></div>`), el = root.firstElementChild;
    await settled();
    el.scrollIntoView({ block: 'center' });
    const b = el.getBoundingClientRect(), x = Math.round(b.left + b.width / 2), y = (share) => Math.round(b.bottom - b.height * share), log = [], near = (n) => Math.abs(Number(el.value) - n) <= 2;
    for (const type of ['input', 'change']) el.addEventListener(type, () => log.push(type));
    eq([el.internals.ariaOrientation, getComputedStyle(el).touchAction], ['vertical', 'pan-x'], 'its orientation; a sideways swipe scrolls');
    await drive([{ down: [x, y(0.2)] }]); await settled();
    eq([near(20), log], [true, ['input']], `${dir}: a press a fifth up is 20: ${el.value}`);
    await drive([{ move: [x, y(0.8)] }, { up: [x, y(0.8)] }]); await settled();
    eq([near(80), log], [true, ['input', 'input', 'change']], `${dir}: dragged up to 80: ${el.value}`);
    el.value = '50'; el.focus();
    for (const [key, want] of [['ArrowUp', '51'], ['ArrowRight', '52'], ['ArrowDown', '51'], ['ArrowLeft', '50'], ['Home', '0'], ['End', '100']]) { await drive([{ press: key }]); eq([key, el.value], [key, want], dir); }
    el.orientation = 'horizontal'; await settled();
    eq([el.internals.ariaOrientation, getComputedStyle(el).touchAction, el.getBoundingClientRect().width > el.getBoundingClientRect().height], [null, 'pan-y', true], 'and back');
  }
});

await test('ui-slider vertical range: each handle says it is vertical, and a press takes the nearer one', async () => {
  const root = await mount('<div><ui-slider orientation="vertical" range value="20/80" aria-label="Band"></ui-slider></div>'), el = root.firstElementChild;
  await settled();
  el.scrollIntoView({ block: 'center' });
  const [low, high] = ends(el), b = el.getBoundingClientRect(), way = () => [el.internals.ariaOrientation, ...[low, high].map((t) => t.getAttribute('aria-orientation'))];
  eq(way(), [null, 'vertical', 'vertical'], 'the group has none, its sliders have');
  const press = async (share) => { await drive([{ click: [Math.round(b.left + b.width / 2), Math.round(b.bottom - b.height * share)] }]); await settled(); return el.value.split('/').map(Number); };
  const one = await press(0.3); eq([Math.abs(one[0] - 30) <= 2, one[1], document.activeElement === low], [true, 80, true], 'near the bottom, the low end');
  const two = await press(0.95); eq([two[0], Math.abs(two[1] - 95) <= 2, document.activeElement === high], [one[0], true, true], 'near the top, the high end');
  el.range = false; await settled();
  eq([el.internals.ariaOrientation, high.hasAttribute('aria-orientation')], ['vertical', false], 'without range the element says it');
  el.range = true; await settled();
  eq(ends(el).map((t) => t.getAttribute('aria-orientation')), ['vertical', 'vertical'], 'and a handle made again says it too');
});

await test('ui-slider range gap: written, given and restored pairs keep it: snapped up to whole steps, the high end up, else the low end down, held at the range; without range or at 0 nothing changes', async () => {
  const el = /** @type {any} */ (await mount('<ui-slider range gap="20" value="50/55" aria-label="Price"></ui-slider>')), [low, high] = ends(el);
  const aria = () => [low.getAttribute('aria-valuemin'), low.getAttribute('aria-valuenow'), low.getAttribute('aria-valuemax'), high.getAttribute('aria-valuemin'), high.getAttribute('aria-valuenow'), high.getAttribute('aria-valuemax')].join(' ');
  await settled();
  eq([el.value, aria()], ['50/70', '0 50 50 70 70 100'], 'the attribute: the high end moves up; the ends each may reach');
  const reads = (v) => { el.value = v; return el.value; };
  eq(['10/90', '40/60', '90/95', '85/90', '95/95', '7/3', '100/0'].map(reads), ['10/90', '40/60', '80/100', '80/100', '80/100', '3/23', '0/100'], 'written: far enough, just enough, no room above (three), out of order (two)');
  el.restore('60/61'); eq(el.value, '60/80', 'restored');
  el.step = 10; el.gap = 15; eq(reads('30/40'), '30/50', 'a gap of 15 by steps of 10 is 20');
  el.max = 95; eq(reads('88/92'), '70/90', 'a max off a step: the last step is 90');
  el.max = 100; el.gap = 500; eq([reads('40/60'), reads('0/100')], ['0/100', '0/100'], 'longer than the range: the range');
  await settled(); eq(aria(), '0 0 0 100 100 100', 'and neither end can move');
  el.min = 0; el.max = 1; el.step = 0.1; el.gap = 0.3; eq([reads('0.5/0.6'), reads('0.1/0.4'), reads('0.9/1')], ['0.5/0.8', '0.1/0.4', '0.7/1'], 'tenths, with no float noise');
  el.max = 100; el.step = 1; el.gap = -5; eq(reads('50/50'), '50/50', 'below 0: none');
  el.gap = 0; await settled(); eq([reads('50/50'), aria()], ['50/50', '0 50 50 50 50 100'], 'none: the ends may meet');
  el.gap = 20; el.range = false; eq(['50', '0', '95', '100'].map(reads), ['50', '0', '95', '100'], 'without range it is ignored');
  await settled(); eq([el.internals.ariaValueMin, el.internals.ariaValueMax], ['0', '100'], 'nor does it narrow what is read');
  el.value = '10'; el.focus(); await drive([{ press: 'Home' }]); eq(el.value, '0', 'and a key goes to the end');
});

await test('ui-slider range gap: a key, a press and a drag stop a gap from the other handle', async () => {
  const el = /** @type {any} */ (await mount('<ui-slider range gap="20" value="30/70" aria-label="Price"></ui-slider>')), [low, high] = ends(el);
  el.scrollIntoView({ block: 'center' });
  const keys = async (h, ...list) => { h.focus(); await drive(list.map((press) => ({ press }))); return el.value; };
  eq(await keys(low, 'PageUp', 'PageUp', 'PageUp'), '50/70', 'the low handle, up'); eq(await keys(low, 'End'), '50/70', 'End');
  eq(await keys(high, 'ArrowLeft'), '50/70', 'the high handle, down'); eq(await keys(high, 'End', 'Home'), '50/70', 'End, then Home');
  const b = el.getBoundingClientRect(), y = Math.round(b.top + b.height / 2), at = (share) => [Math.round(b.left + b.width * share), y];
  await drive([{ click: at(0.57) }]); eq([el.value, document.activeElement === low], ['50/70', true], 'a press between two handles a gap apart moves neither and focuses the nearer');
  await drive([{ down: at(0.7) }, { move: at(0.2) }, { up: at(0.2) }]); eq(el.value, '50/70', 'the high handle dragged down past the low one');
  await drive([{ down: at(0.5) }, { move: at(0.05) }, { move: at(0.95) }, { up: at(0.95) }]); eq([el.value, document.activeElement === low], ['50/70', true], 'the low handle dragged down, then past the high one');
});

/** The track's paint as it lies: [role, from, to] in px from the min end, empty stretches left out. Each stop of the computed gradient is measured as a length of the track. */
const paintOf = (el, roles) => {
  const track = el.querySelector(':scope > [data-part="track"]'), up = el.orientation === 'vertical', image = getComputedStyle(track).backgroundImage;
  const parts = []; let depth = 0, from = image.indexOf('(') + 1;
  for (let i = from; i < image.length; i++) { const c = image[i]; if (c === '(') depth++; else if ((c === ',' && !depth) || (c === ')' && depth-- === 0)) { parts.push(image.slice(from, i).trim()); from = i + 1; } }
  eq(parts.shift(), up ? 'to top' : 'to right', 'the way it runs');
  const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;left:0;visibility:hidden';
  const box = document.createElement('div'); box.style.cssText = `position:relative;width:${up ? track.getBoundingClientRect().height : track.getBoundingClientRect().width}px`; box.append(probe); el.parentElement.append(box);
  const stops = parts.map((p) => { const m = /^((?:rgba?|oklch|oklab|color|lab|lch|hsla?)\(.*?\)|\w+)\s+(.+)$/.exec(p); probe.style.left = m[2]; return [m[1], probe.getBoundingClientRect().left - box.getBoundingClientRect().left]; });
  box.remove();
  const out = []; let last = -Infinity;
  for (const s of stops) s[1] = last = Math.max(last, s[1]); // a stop before the one ahead of it is drawn at it
  for (let i = 0; i + 1 < stops.length; i++) { const [a, x] = stops[i], [b, y] = stops[i + 1]; if (a === b && y - x > 0.01) out.push([Object.keys(roles).find((k) => roles[k] === a) ?? a, q16(x), q16(y)]); }
  return out;
};
await test('ui-slider origin: the fill runs between it and the break around the thumb, on either side, and there is none at it; across, right to left and standing up, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) for (const [extra, dir] of [['', 'ltr'], ['', 'rtl'], [' orientation="vertical"', 'ltr'], [' orientation="vertical"', 'rtl']]) {
    const root = await mount(`<div dir="${dir}" class="scope" style="font-size:${F}px"><ui-slider min="-50" max="50" origin="0" aria-label="Balance" style="--slider-fill:rgb(1, 2, 3);--slider-track-bg:rgb(9, 8, 7)"${extra}></ui-slider></div>`), el = /** @type {any} */ (root.firstElementChild);
    const roles = { fill: 'rgb(1, 2, 3)', rail: 'rgb(9, 8, 7)', none: 'rgba(0, 0, 0, 0)' }, what = `${F}px ${dir}${extra}`;
    const draw = async (value, origin) => { el.value = String(value); if (origin === undefined) el.removeAttribute('origin'); else el.origin = origin; await settled(); return paintOf(el, roles); };
    const [thumb, track] = ['thumb', 'track'].map((p) => el.querySelector(`:scope > [data-part="${p}"]`).getBoundingClientRect()), up = !!extra;
    const L = up ? track.height : track.width, tw = up ? thumb.height : thumb.width, c = (v) => tw / 2 + ((v + 50) / 100) * (L - tw);
    const solid = (list) => list.filter(([k]) => k !== 'none').map(([k, a, b]) => [k, q16(a), q16(b)]);
    eq(solid(await draw(20, 0)), [['rail', 0, q16(L / 2)], ['fill', q16(L / 2), q16(c(20) - tw)], ['rail', q16(c(20) + tw), q16(L)]], `${what}: above it`);
    eq(solid(await draw(-30, 0)), [['rail', 0, q16(c(-30) - tw)], ['fill', q16(c(-30) + tw), q16(L / 2)], ['rail', q16(L / 2), q16(L)]], `${what}: below it`);
    eq(solid(await draw(0, 0)), [['rail', 0, q16(L / 2 - tw)], ['rail', q16(L / 2 + tw), q16(L)]], `${what}: at it, no fill`);
    for (const v of [-50, 50]) eq(solid(await draw(v, v)).filter(([k]) => k === 'fill'), [], `${what}: at ${v}, an end, no fill`);
    const plain = await draw(20); // none: from min
    eq(solid(plain), [['fill', 0, q16(c(20) - tw)], ['rail', q16(c(20) + tw), q16(L)]], `${what}: unset, from min`);
    eq([await draw(20, -50), await draw(20, -900)].map(solid), [solid(plain), solid(plain)], `${what}: at min, and held at min: the same drawing`);
    eq(solid(await draw(20, 900)), [['rail', 0, q16(c(20) - tw)], ['fill', q16(c(20) + tw), q16(L)]], `${what}: held at max`);
    eq(getComputedStyle(el.querySelector('[data-part="track"]')).transform, dir === 'rtl' && !up ? 'matrix(-1, 0, 0, 1, 0, 0)' : 'none', `${what}: mirrored right to left alone`);
    const text = el.value, aria = [el.internals.ariaValueNow, el.internals.ariaValueMin, el.internals.ariaValueMax];
    eq([text, aria], ['20', ['20', '-50', '50']], `${what}: the value and what is read are a slider's`);
  }
});

await test('ui-slider origin: ignored with range, and its share goes when it is unset or when range is set', async () => {
  const root = await mount('<div><ui-slider range value="20/60" aria-label="a"></ui-slider><ui-slider range origin="50" value="20/60" aria-label="b"></ui-slider></div>'), [plain, el] = /** @type {any[]} */ ([...root.children]);
  await settled();
  const image = (s) => getComputedStyle(s.querySelector('[data-part="track"]')).backgroundImage;
  eq([image(el), el.style.getPropertyValue('--pl')], [image(plain), '0.2'], 'the range\'s own fill, --pl the low end\'s');
  el.range = false; el.value = '80'; await settled();
  eq([el.style.getPropertyValue('--pl'), image(el) === image(plain)], ['0.5', false], 'one thumb: the origin\'s');
  el.removeAttribute('origin'); await settled();
  eq([el.style.getPropertyValue('--pl'), el.origin], ['', -Infinity], 'unset: none');
});
