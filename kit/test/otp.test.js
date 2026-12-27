// Tests of ui-otp (kit/components/otp), a sibling of the lists-pickers family (docs/loops/parity/plan.md, F4).
// Typing, keys and presses are trusted, through drive(). Each group asserts the opposite state first, so a driver that does nothing fails.
import '../components/otp/otp.define.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, mid, wait, form, textOf, data, ringOf, ringCuts } from './harness.js';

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
  return { left: b.left, right: b.right, width: b.width - spacing };
};

await test('ui-otp: geometry at 10, 14 and 22px: each slot is H square, M apart; the character at index i is centred in slot i', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
    const root = await mount(`<div class="scope" style="font-size:${F}px">${otp(' value="1234" length="4"')}</div>`);
    const el = root.firstElementChild, b = el.getBoundingClientRect(), cells = cellsOf(el);
    near(b.height, H, `${F}px: the element is H tall`);
    // The caret's room past the last slot: the indent less a character, a gap and a border width. 1ch and --control-border are probed on the element.
    const probe = (v) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:${v}`; el.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
    const room = (H - probe('1ch')) / 2 + M + probe('var(--control-border)');
    near(b.width, 4 * H + 3 * M, `${F}px: four slots and three gaps, and nothing more`);
    near(cells[3].getBoundingClientRect().right, b.right, `${F}px: the element ends at the last slot`);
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
    near(part.width, b.width + room, `${F}px: the text is as wide as the slots and the caret's room past them`);
    near(part.height, H, `${F}px: and is as tall`);
  }
});

await test('ui-otp: in a container narrower than its slots they share its width, keep their height and gap, and each character stays in its slot, at 10, 14 and 22px, both directions', async () => {
  for (const F of [10, 14, 22]) for (const dir of ['ltr', 'rtl']) {
    const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2, W = 4 * H, at = `${F}px ${dir}`;
    const root = await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px;width:${W}px">${otp(' value="123456"').replace('length="4"', 'length="6"')}</div>`);
    const el = root.firstElementChild, b = el.getBoundingClientRect(), cells = cellsOf(el), slot = (W - 5 * M) / 6;
    near(b.width, W, `${at}: as wide as its container`);
    cells.forEach((c, i) => {
      const r = c.getBoundingClientRect(), ch = charBox(el, i);
      near(r.width, slot, `${at}: slot ${i} wide`);
      near(r.height, H, `${at}: slot ${i} tall`);
      near(dir === 'ltr' ? ch.left + ch.width / 2 : charBox(el, i).right - ch.width / 2, r.left + r.width / 2, `${at}: character ${i} is centred in its slot`, dir === 'ltr' ? 0.5 : 1); // WebKit snaps a text rect to whole pixels before the mirror, so there both its ends are off
    });
    eq([textOf(el).scrollWidth - textOf(el).clientWidth <= 1, textOf(el).scrollLeft], [true, 0], `${at}: the text does not scroll`);
    root.style.width = `${8 * H}px`;
    near(el.getBoundingClientRect().width, 6 * H + 5 * M, `${at}: with room, its slots at full size`);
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
  eq([el.value, activeSlot(el)], ['143', 2], 'typed at the caret: it replaced the second slot\'s 2 and moved on one');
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
      eq([root.scrollWidth - root.clientWidth <= 1, root.scrollLeft, getComputedStyle(el).contain.includes('paint')], [true, 0, true], `${F}px, ${when}: its overflow:auto parent does not scroll, and the element clips the caret's room`);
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
    eq(end > el.getBoundingClientRect().right, true, `${F}px: and past the element's end edge, in the clipped room, so it is not drawn`);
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

await test('ui-otp: auto-advance: a character typed before a filled slot replaces it and the caret moves on; at the end it is added; full, it still replaces', async () => {
  const f = await form(`${otp()}`);
  const el = f.firstElementChild, seen = [];
  el.addEventListener('beforechange', (e) => seen.push([e.detail.value, e.detail.reason]));
  await typed(el, '123');
  eq([el.value, activeSlot(el)], ['123', 3], 'three typed: the caret moved on to the fourth slot after each');
  await keys('ArrowLeft', 'ArrowLeft', 'ArrowLeft');
  await typed(el, '9');
  eq([el.value, activeSlot(el), shownText(el), seen.at(-1)], ['923', 1, '9|2|3|', ['923', 'input-change']], 'at the first slot: 9 replaced the 1, through the change path, and the caret is on the second');
  await typed(el, '8');
  eq([el.value, activeSlot(el)], ['983', 2], 'then 8 replaced the 2');
  await keys('ArrowRight');
  await typed(el, '4');
  eq([el.value, el.matches(':state(complete)')], ['9834', true], 'at the end a character is added');
  await keys('ArrowLeft', 'ArrowLeft');
  await typed(el, '0');
  eq([el.value, activeSlot(el)], ['9804', 3], 'full: 0 typed at the third slot replaces its 3 instead of being refused');
  await typed(el, '5');
  eq([el.value, activeSlot(el)], ['9805', 3], 'then 5 replaces the last; the caret is at the end, the last slot active');
  await typed(el, '6');
  eq(el.value, '9805', 'at the end of a full code nothing more goes in');
  // A selection is the browser's: typing over two selected characters replaces both, with one.
  textOf(el).focus();
  const t = textOf(el).firstChild;
  getSelection().setBaseAndExtent(t, 0, t, 2);
  await drive([{ type: '7' }]);
  await settled();
  eq(el.value, '705', 'a selection is replaced by what is typed, as the browser does');
});

await test('ui-otp: disabled or readonly, a key replaces nothing', async () => {
  const ro = await mount(otp(' value="1234" readonly'));
  textOf(ro).focus();
  await keys('ArrowLeft', 'ArrowLeft');
  await drive([{ type: '9' }]);
  await settled();
  eq(ro.value, '1234', 'readonly: unchanged');
});

await test('ui-otp: it follows the page\'s direction: right to left, the first slot is the rightmost, character i lies on slot i, and Left moves on to the next slot', async () => {
  for (const where of ['an ancestor', 'its own dir']) {
    for (const F of [10, 14, 22]) {
      const H = 4 * F - 26, M = (H - (2 * F - 8)) / 2;
      const html = where === 'an ancestor' ? `<div dir="rtl" class="scope" style="font-size:${F}px">${otp(' value="1234"')}</div>` : `<div class="scope" style="font-size:${F}px">${otp(' value="1234" dir="rtl"')}</div>`;
      const root = await mount(html);
      const el = root.firstElementChild, b = el.getBoundingClientRect(), cells = cellsOf(el), part = textOf(el);
      near(b.width, 4 * H + 3 * M, `${where}, ${F}px: four slots and three gaps`);
      cells.forEach((c, i) => {
        const r = c.getBoundingClientRect();
        near(b.right - r.right, i * (H + M), `${where}, ${F}px: slot ${i} is ${i} slots and gaps from the right edge`);
        eq(c.textContent, String(i + 1), `${where}, ${F}px: slot ${i} shows character ${i}`);
        const ch = charBox(el, i);
        // The text is mirrored: a range's box is its drawn box, the letter spacing now on its left.
        const spacing = parseFloat(getComputedStyle(part).letterSpacing) || 0, glyph = { left: ch.left + spacing, width: ch.width };
        near(glyph.left + glyph.width / 2, r.left + r.width / 2, `${where}, ${F}px: character ${i} is centred in slot ${i}, counted from the right`, 1);
      });
      // WebKit places a box set from its right edge on its 1/64px grid: its right edge is within half a pixel (0.33 measured at 14px).
      near(part.getBoundingClientRect().right, b.right, `${where}, ${F}px: the text starts at the right edge`, 0.5);
    }
    const m = await mount(where === 'an ancestor' ? `<div dir="rtl">${otp()}</div>` : otp(' dir="rtl"')), el = m.matches('ui-otp') ? m : m.querySelector('ui-otp');
    await typed(el, '123');
    eq(activeSlot(el), 3, `${where}: three typed, the fourth slot active`);
    await keys('ArrowRight');
    eq(activeSlot(el), 2, `${where}: Right moves back to the third slot, which lies to the right`);
    await keys('ArrowRight', 'ArrowRight');
    eq(activeSlot(el), 0, `${where}: Right twice more: the first`);
    await keys('ArrowLeft');
    eq(activeSlot(el), 1, `${where}: Left moves on to the second`);
    await drive([{ click: mid(cellsOf(el)[0]) }]);
    await wait(60);
    eq(activeSlot(el) === 0 || activeSlot(el) === 1, true, `${where}: a click on the rightmost slot puts the caret there`);
  }
  // Left to right, the keys are the browser's.
  const ltr = await mount(otp());
  await typed(ltr, '123');
  await keys('ArrowLeft');
  eq(activeSlot(ltr), 2, 'left to right: Left moves back');
});

await test('ui-otp: the focus ring is tight to the slots and whole on four sides at offset 0, at 10, 14 and 22px, left to right and right to left, with a full code, in a ui-field that stretches its children', async () => {
  for (const dir of ['ltr', 'rtl']) {
    for (const F of [10, 14, 22]) {
      const H = 4 * F - 26;
      // In a ui-field, whose column stretches its children: the box must not grow past the slots.
      const root = await mount(`<div dir="${dir}" class="scope" style="font-size:${F}px; padding: 8px; overflow: auto; width: 40em"><ui-field label="Code"><ui-otp name="c" length="6"></ui-otp></ui-field></div>`);
      const el = root.querySelector('ui-otp');
      eq(ringOf(el), null, `${dir}, ${F}px: no ring before focus`);
      await typed(el, '123456');
      const ring = ringOf(el), cells = cellsOf(el), first = cells[0].getBoundingClientRect(), last = cells[5].getBoundingClientRect();
      const w = parseFloat(getComputedStyle(el).outlineWidth);
      eq(parseFloat(getComputedStyle(el).outlineOffset), 0, `${dir}, ${F}px: offset 0`);
      const lo = Math.min(first.left, last.left), hi = Math.max(first.right, last.right);
      near(ring.left, lo - w, `${dir}, ${F}px: the ring's left edge is one ring width outside the outer slot`, 0.02);
      near(ring.right, hi + w, `${dir}, ${F}px: its right edge too: nothing past the last slot`, 0.02);
      near(ring.top, first.top - w, `${dir}, ${F}px: top`, 0.02);
      near(ring.bottom, first.top + H + w, `${dir}, ${F}px: bottom`, 0.02);
      eq(ringCuts(el), [], `${dir}, ${F}px: nothing cuts the ring`);
      eq(root.scrollWidth - root.clientWidth <= 1, true, `${dir}, ${F}px: an overflow:auto parent has nothing to scroll`);
    }
  }
});

// digits (Kim, 2026-12-27: close the gaps to Radix).
await test('ui-otp digits: a letter typed does nothing, at an empty slot, before a filled one and in a full code; the digits go in, and undo takes one back', async () => {
  const f = await form(otp(' digits')), el = f.firstElementChild, seen = []; for (const t of ['beforechange', 'input']) el.addEventListener(t, () => seen.push(t));
  await typed(el, 'a'); eq([el.value, textOf(el).textContent, seen], ['', '', []], 'nothing');
  await typed(el, '1b2-3 '); eq([el.value, textOf(el).textContent, shownText(el)], ['123', '123', '1|2|3|'], 'the digits');
  await keys('ArrowLeft', 'ArrowLeft'); seen.length = 0;
  await typed(el, 'x'); eq([el.value, activeSlot(el), getSelection().isCollapsed, seen], ['123', 1, true, []], 'before a filled slot: kept, the caret where it was, nothing selected');
  await typed(el, '9'); eq([el.value, activeSlot(el)], ['193', 2], 'a digit replaces it');
  await keys('ArrowRight'); await typed(el, '4z'); eq([el.value, el.matches(':state(complete)'), new FormData(f).get('c')], ['1934', true, '1934'], 'complete');
  await keys('ArrowLeft'); await typed(el, 'q'); eq([el.value, activeSlot(el)], ['1934', 3], 'full: kept');
  const plain = (await form(otp())).firstElementChild; await typed(plain, 'a1'); eq(plain.value, 'a1', 'without digits: any character, as before');
});
await test('ui-otp digits: a paste keeps its digits before it is cut to length, and one with none changes nothing; typed text that arrives whole gives its digits', async () => {
  const el = (await form('<ui-otp aria-label="Code" name="c" length="6" digits></ui-otp>')).firstElementChild; el.focus();
  paste(textOf(el), 'Code: 123-456.'); await settled();
  eq([el.value, el.matches(':state(complete)')], ['123456', true], '"Code: 123-456."');
  getSelection().selectAllChildren(textOf(el)); paste(textOf(el), 'none'); await settled();
  eq(el.value, '123456', 'no digit: unchanged');
  getSelection().selectAllChildren(textOf(el)); document.execCommand('insertText', false, 'G-98 76'); await settled();
  eq([el.value, textOf(el).textContent], ['9876', '9876'], 'inserted whole');
});
await test('ui-otp digits: a composition keeps its digits when it ends, whichever of compositionend and its last input comes first', async () => {
  for (const late of [false, true]) {
    const el = (await form(otp(' digits value="1"'))).firstElementChild, part = textOf(el); el.focus();
    const input = () => part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'b2', isComposing: !late }));
    const end = () => part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); part.firstChild.data = '1b2';
    if (late) { end(); input(); } else { input(); end(); }
    await settled(); eq([el.value, part.textContent, shownText(el)], ['12', '12', '1|2||'], late ? 'the input last' : 'compositionend last');
  }
});
await test('ui-otp digits: a character the browser had already put in (a drop) and digits drops is no edit: no beforechange, no input; one with a digit proposes the digit alone', async () => {
  const el = (await form(otp(' digits value="1"'))).firstElementChild, part = textOf(el), seen = [];
  el.addEventListener('beforechange', (e) => seen.push(['beforechange', e.detail.value])); el.addEventListener('input', (e) => { if (e.target === el) seen.push(['input', el.value]); });
  const drop = async (text) => { part.firstChild.data = text; part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromDrop', data: null })); await settled(); };
  await drop('1x'); eq([seen, el.value, part.textContent], [[], '1', '1'], 'a letter dropped');
  await drop('1x7'); eq([seen, el.value, part.textContent], [[['beforechange', '17'], ['input', '17']], '17', '17'], 'a letter and a digit');
});
await test('ui-otp digits: whoever writes the value its digits are kept: the attribute in either order, the property, a reset, setValue(), and the value it has when digits comes on', async () => {
  for (const attrs of [' digits value="12a4"', ' value="12a4" digits']) {
    const f = await form(otp(attrs)), el = f.firstElementChild; await settled();
    eq([el.value, new FormData(f).get('c'), shownText(el)], ['124', '124', '1|2|4|'], attrs);
    el.setAttribute('value', '9-9'); await settled(); eq(el.value, '99', 'the attribute, still the default');
    el.value = '5 6 7 8'; eq(el.value, '5678', 'the property'); f.reset(); await settled(); eq(el.value, '99', 'a reset');
    eq([el.setValue('a1b2'), el.value, el.setValue('12x'), el.setValue('')], [true, '12', false, true], 'setValue(): changed, the same digits, emptied');
  }
  const el = await mount(otp()); el.value = 'a1'; await settled(); el.digits = true; await settled();
  eq([el.value, textOf(el).textContent, shownText(el)], ['1', '1', '1|||'], 'turned on'); el.digits = false; el.value = 'a1'; eq(el.value, 'a1', 'turned off');
});
await test('ui-otp digits: the text part has inputmode="numeric" while digits is on, unless the element names its own', async () => {
  const el = await mount(otp(' digits')), mode = async () => { await settled(); await wait(0); return textOf(el).getAttribute('inputmode'); };
  eq(await mode(), 'numeric', 'digits'); el.setAttribute('inputmode', 'tel'); eq(await mode(), 'tel', 'its own'); el.removeAttribute('inputmode'); eq(await mode(), 'numeric', 'its own gone');
  el.digits = false; eq(await mode(), null, 'digits off');
});
