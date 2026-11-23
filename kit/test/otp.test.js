// Tests of ui-otp (kit/components/otp), a sibling of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Typing, keys and presses are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/otp/otp.define.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, mid, wait, form, textOf, data } from './harness.js';

const otp = (attrs = '') => `<ui-otp aria-label="Code" name="c" length="4"${attrs}></ui-otp>`;
const cellsOf = (el) => [...el.querySelectorAll(':scope > [data-part="cells"] > [data-part="cell"]')];
const shownText = (el) => cellsOf(el).map((c) => c.textContent).join('|');
const activeSlot = (el) => cellsOf(el).findIndex((c) => c.hasAttribute('data-active'));
const near = (a, b, what, tol = 0.1) => { if (!(Math.abs(a - b) <= tol)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const keys = async (...list) => { await drive(list.map((press) => ({ press }))); await wait(40); };
const typed = async (el, text) => { el.focus(); await drive([{ type: text }]); await settled(); };
/** The box of the character at index i of the text part. */
const charBox = (el, i) => {
  const t = textOf(el).firstChild, r = document.createRange(), part = textOf(el);
  r.setStart(t, i); r.setEnd(t, i + 1);
  const b = r.getBoundingClientRect(), spacing = parseFloat(getComputedStyle(part).letterSpacing) || 0;
  // The range's box includes the letter spacing after the glyph; the glyph is what is centred.
  return { left: b.left, width: b.width - spacing };
};

await test('ui-otp: geometry at 10, 14 and 22px: each slot is H square, M apart; the character at index i is centred in slot i', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (CLAUDE.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
    const root = await mount(`<div class="scope" style="font-size:${F}px">${otp(' value="1234" length="4"')}</div>`);
    const el = root.firstElementChild, b = el.getBoundingClientRect(), cells = cellsOf(el);
    near(b.height, H, `${F}px: the element is H tall`);
    // The room past the last slot, as padding: the indent less a character, a gap and a border width. 1ch and --border are probed on the element.
    const probe = (v) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:${v}`; el.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
    const room = (H - probe('1ch')) / 2 + M + probe('var(--border)');
    near(b.width, 4 * H + 3 * M + room, `${F}px: four slots, three gaps and the caret's room`);
    near(cells[3].getBoundingClientRect().right + room, b.right, `${F}px: the room is past the last slot, inside the element`);
    cells.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      near(r.width, H, `${F}px: slot ${i} wide`);
      near(r.height, H, `${F}px: slot ${i} tall`);
      near(r.left - b.left, i * (H + M), `${F}px: slot ${i} starts after ${i} slots and gaps`);
      const ch = charBox(el, i);
      near(ch.left + ch.width / 2, r.left + r.width / 2, `${F}px: character ${i} is centred in its slot`, 0.5);
    });
    const part = textOf(el).getBoundingClientRect();
    near(part.left, b.left, `${F}px: the text starts at the first slot`);
    near(part.width, b.width, `${F}px: the text is as wide as the element: over every slot and the caret's room, none of it outside`);
    near(part.height, H, `${F}px: and is as tall`);
  }
});

await test('ui-otp: typing fills the slots in order and stops at length; the value is the characters; complete is a state', async () => {
  const el = await mount(otp());
  eq([shownText(el), el.value, el.matches(':state(empty)'), el.matches(':state(complete)'), cellsOf(el).length], ['|||', '', true, false, 4], 'at first');
  await typed(el, '12');
  eq([shownText(el), el.value, el.matches(':state(empty)'), el.matches(':state(complete)'), cellsOf(el).map((c) => c.hasAttribute('data-filled'))], ['1|2||', '12', false, false, [true, true, false, false]], 'two typed');
  await typed(el, '3456');
  eq([shownText(el), el.value, el.matches(':state(complete)')], ['1|2|3|4', '1234', true], 'typing stops at the fourth');
  eq(textOf(el).getAttribute('role'), 'textbox', 'one textbox');
  eq(el.querySelector('[data-part="cells"]').getAttribute('aria-hidden'), 'true', 'the slots are hidden from assistive technology');
});

await test('ui-otp: the active slot follows the caret while the text has focus, and none when it has not', async () => {
  const el = await mount(otp());
  eq(activeSlot(el), -1, 'no focus: none');
  await typed(el, '123');
  eq(activeSlot(el), 3, 'three typed: the fourth slot');
  await keys('ArrowLeft');
  eq(activeSlot(el), 2, 'Left: the third');
  await keys('ArrowLeft', 'ArrowLeft');
  eq(activeSlot(el), 0, 'Left twice more: the first');
  await keys('ArrowRight');
  eq(activeSlot(el), 1, 'Right: the second');
  await typed(el, '4');
  eq([el.value, activeSlot(el)], ['1423', 2], 'typed at the caret, which moved on one');
  textOf(el).blur();
  await settled();
  eq(activeSlot(el), -1, 'blur: none');
});

await test('ui-otp: a click on a slot focuses the text, and the caret goes there', async () => {
  const el = await mount(otp(' value="1234"'));
  await drive([{ click: mid(cellsOf(el)[1]) }]);
  await wait(60);
  eq(document.activeElement, textOf(el), 'the text part has focus');
  eq(activeSlot(el) === 1 || activeSlot(el) === 2, true, 'the caret is at the second slot (either side of its character)');
  await keys('Backspace');
  eq(el.value.length, 3, 'a key edits where the caret is');
});

await test('ui-otp: required, tooShort and tooLong; length changes the validity and the slots; the form gets the code', async () => {
  const f = await form(`${otp(' required')}<button type="submit">go</button>`);
  const el = f.firstElementChild;
  eq([el.checkValidity(), el.validity.valueMissing, el.matches(':state(invalid)')], [false, true, true], 'empty and required: valueMissing');
  await typed(el, '12');
  eq([el.checkValidity(), el.validity.tooShort, el.validity.valueMissing], [false, true, false], 'two of four: tooShort at once, before any commit');
  await typed(el, '34');
  eq([el.checkValidity(), data(f).c], [true, '1234'], 'four of four: valid, and submitted under its name');
  el.setAttribute('length', '6');
  await el.settled;
  eq([cellsOf(el).length, el.checkValidity(), el.validity.tooShort], [6, false, true], 'length 6: six slots, and the same text is now short');
  el.setAttribute('length', '3');
  await el.settled;
  eq([cellsOf(el).length, el.validity.tooLong, el.checkValidity()], [3, true, false], 'length 3: three slots, and four characters are too long');
  for (const bad of ['x', '0', '-2', '2.5']) {
    el.setAttribute('length', bad);
    await el.settled;
    eq(cellsOf(el).length, 6, `length ${JSON.stringify(bad)} reads as six`);
  }
});

await test('ui-otp: maxlength is length: the property ignores a write and the attribute is not read', async () => {
  const el = await mount(otp(' maxlength="2"'));
  eq(el.maxlength, 4, 'the attribute is not read');
  el.maxlength = 1;
  eq(el.maxlength, 4, 'a write is ignored');
  await typed(el, '123456');
  eq(el.value, '1234', 'typing stops at length');
});

await test('ui-otp: a value written before the parts exist, the value attribute and a form reset', async () => {
  const el = document.createElement('ui-otp');
  el.setAttribute('length', '4');
  el.setAttribute('aria-label', 'Code');
  el.value = '98';
  const holder = await mount('<form></form>');
  holder.append(el);
  await el.settled;
  eq([shownText(el), el.value], ['9|8||', '98'], 'a value written before it connected is shown');
  const f = await form(otp(' value="55"'));
  const own = f.firstElementChild;
  await typed(own, '12');
  eq(own.value, '5512'.slice(0, 4), 'typed after the default');
  f.reset();
  await settled();
  eq([own.value, shownText(own)], ['55', '5|5||'], 'a reset returns to the value attribute');
});

await test('ui-otp: the placeholder fills the empty slots: its character at the slot, or one character in each', async () => {
  const slots = (el) => cellsOf(el).map((c) => c.getAttribute('data-placeholder'));
  const one = await mount(otp(' placeholder="0"'));
  eq(slots(one), ['0', '0', '0', '0'], 'one character: in every empty slot');
  await typed(one, '12');
  eq(slots(one), [null, null, '0', '0'], 'a filled slot shows its character, not the placeholder');
  eq(getComputedStyle(cellsOf(one)[3], '::before').content.startsWith('"0"'), true, 'drawn by the slot');
  const many = await mount(otp(' placeholder="ab"'));
  eq(slots(many), ['a', 'b', null, null], 'several: each at its own place, and none past its end');
});

await test('ui-otp: Enter commits once and submits the form; a disabled code takes no input and no stop', async () => {
  const f = await form(`${otp()}<button type="submit" hidden>go</button>`);
  const el = f.firstElementChild, changes = [], submits = [];
  el.addEventListener('change', () => changes.push(el.value));
  f.addEventListener('submit', (e) => { e.preventDefault(); submits.push(data(f).c); });
  await typed(el, '1234');
  await keys('Enter');
  await wait(50);
  eq([changes, submits], [['1234'], ['1234']], 'one change, one submit');
  const off = await mount(otp(' disabled'));
  eq([off.matches(':state(disabled)'), textOf(off).tabIndex, textOf(off).getAttribute('contenteditable')], [true, -1, 'false'], 'disabled: no stop, not editable');
});

await test('ui-otp: the user-invalid border reaches every slot after a failed submit', async () => {
  const f = await form(`${otp(' required')}<button type="submit">go</button>`);
  const el = f.firstElementChild;
  f.addEventListener('invalid', (e) => e.preventDefault(), true);
  f.addEventListener('submit', (e) => e.preventDefault());
  const was = getComputedStyle(cellsOf(el)[0]).borderTopColor;
  f.requestSubmit();
  await settled();
  eq(el.matches(':state(user-invalid)'), true, 'told');
  eq(cellsOf(el).every((c) => getComputedStyle(c).borderTopColor !== was), true, 'every slot changed its border colour');
});

const paste = (el, text) => { const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: (type) => (type === 'text/plain' ? text : '') } }); return !el.dispatchEvent(e); };

await test('ui-otp: full, with focus in the text, the text never scrolls and each character stays in its slot: at 10, 14 and 22px, after typing, ArrowLeft and a click', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px"><ui-otp aria-label="Code" name="c" length="6"></ui-otp></div>`);
    const el = root.firstElementChild, part = textOf(el);
    root.style.cssText += ';overflow:auto;width:max-content;max-width:100%';
    const steady = async (when) => {
      const cells = cellsOf(el);
      // Nothing of the element lies outside its border box: it does not scroll, and a parent that scrolls has nothing to scroll (WebKit rounds up by a pixel).
      eq([el.scrollWidth - el.clientWidth <= 1, root.scrollWidth - root.clientWidth <= 1, root.scrollLeft, textOf(el).getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.01], [true, true, 0, true], `${F}px, ${when}: the element's scrollWidth is its clientWidth, its overflow:auto parent does not scroll, and the text is inside its box`);
      // WebKit reports scrollWidth in whole pixels, a fraction up: a pixel of slack is that rounding; the old overflow was 15 to 18.
      eq([part.scrollLeft, part.scrollWidth - part.clientWidth <= 1], [0, true], `${F}px, ${when}: the text has not scrolled and nothing overflows it`);
      eq(el.value, '123456', `${F}px, ${when}: still full`);
      cells.forEach((c, i) => {
        const r = c.getBoundingClientRect(), ch = charBox(el, i);
        near(ch.left + ch.width / 2, r.left + r.width / 2, `${F}px, ${when}: character ${i} is centred in slot ${i}`, 1);
      });
    };
    await typed(el, '123456');
    await steady('typed');
    await keys('ArrowLeft');
    await steady('after ArrowLeft');
    await drive([{ click: mid(cellsOf(el)[2]) }]);
    await wait(60);
    await steady('after a click on a slot');
    await drive([{ click: mid(cellsOf(el)[5]) }]);
    await wait(60);
    await steady('after a click on the last slot');
    const caret = document.createRange();
    caret.setStart(part.firstChild, 6); caret.collapse(true);
    const end = caret.getBoundingClientRect().right, box = part.getBoundingClientRect();
    eq(end <= box.right + 0.01, true, `${F}px: the caret at the end is inside the text part`);
  }
});

await test('ui-otp: a real paste drops white space before it is cut to length: "12\\n34" is 1234, "123 456" is a complete code, and more than length is cut', async () => {
  const f = await form(`<ui-otp aria-label="Code" name="c" length="6"></ui-otp>`);
  const el = f.firstElementChild, seen = [];
  el.addEventListener('beforechange', (e) => seen.push([e.detail.value, e.detail.reason]));
  el.focus();
  eq(paste(textOf(el), '12\n34'), true, 'the paste is taken');
  await settled();
  eq([el.value, shownText(el), seen], ['1234', '1|2|3|4||', [['1234', 'input-change']]], 'a line break is not a character: one beforechange, the value 1234');
  textOf(el).focus();
  getSelection().selectAllChildren(textOf(el));
  paste(textOf(el), '123 456');
  await settled();
  eq([el.value, el.matches(':state(complete)'), el.checkValidity()], ['123456', true, true], '"123 456" into six slots: complete and valid, no digit lost');
  getSelection().selectAllChildren(textOf(el));
  paste(textOf(el), ' 1 2\t3\r\n4 5 6 7 8 ');
  await settled();
  eq(el.value, '123456', 'white space everywhere, then cut to length');
});
