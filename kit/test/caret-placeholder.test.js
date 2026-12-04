// L-176: in an empty text control the caret sits at the start of the text, never after the placeholder (generated content: ::before of the part).
// A caret is not in the DOM and a collapsed range of an empty part has no rect, so the test puts a zero-width inline-block at the part's first position, which is
// where the first typed character goes, and reads where layout places it: after an inline ::before it is the placeholder's width past the start.
// Chromium and WebKit draw the caret there (read from painted pixels, L-176's result.md); Firefox's screenshots draw none, so it is held by this line alone.
// L-178: the placeholder keeps the place it had in the line (a float as wide as the part's content box, taking the text-align it inherits: a page's centre or end, the number's right) and shows its start when it is
// wider than its box; the suite has no screenshot, so the place is held as that box and that alignment, and the pictures are in the layer's shots. A textarea part left with a phantom "\n" after Enter then Backspace is emptied.
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, textPart, r2 } from './harness.js';
import '../components/input/input.define.js';
import '../components/number/number.define.js';
import '../components/textarea/textarea.define.js';
import '../components/combobox/combobox.define.js';
import '../components/option/option.define.js';
import '../components/date-picker/date-picker.define.js';

const CONTROLS = {
  'ui-input': '<ui-input id="c" placeholder="Work email" aria-label="c"><ui-icon name="user"></ui-icon></ui-input>',
  'ui-number': '<ui-number id="c" placeholder="Amount" aria-label="c"></ui-number>',
  'ui-textarea': '<ui-textarea id="c" placeholder="Notes" aria-label="c" style="width:12em"></ui-textarea>',
  'ui-textarea (a placeholder that wraps)': '<ui-textarea id="c" placeholder="Tell us what you need, in a few words, so that this wraps" aria-label="c" style="width:12em"></ui-textarea>',
  'ui-combobox': '<ui-combobox id="c" placeholder="Pick a fruit" aria-label="c"><ui-option value="a">Apple</ui-option></ui-combobox>',
  'ui-combobox (multiple)': '<ui-combobox id="c" multiple placeholder="Add a fruit" aria-label="c"><ui-option value="a">Apple</ui-option></ui-combobox>',
  'ui-date-picker': '<ui-date-picker id="c" placeholder="Pick a date" aria-label="c"></ui-date-picker>',
};

/** Where an inline item at the part's first position lands, as its distance from where typing starts: the content box's start edge (its end edge, for the number's right-aligned text), and from the part's top. */
const caretAt = (part, tag) => {
  const probe = document.createElement('i');
  probe.style.cssText = 'display:inline-block;vertical-align:top;width:0;height:0';
  part.insertBefore(probe, part.firstChild);
  const at = probe.getBoundingClientRect(), box = part.getBoundingClientRect(), cs = getComputedStyle(part);
  probe.remove();
  const rtl = cs.direction === 'rtl', right = tag === 'ui-number' ? true : rtl;
  const edge = right ? box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) : box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  return [r2(right ? edge - at.right : at.left - edge), r2(at.top - box.top - parseFloat(cs.paddingTop) - parseFloat(cs.borderTopWidth))];
};

for (const [name, markup] of Object.entries(CONTROLS)) {
  const tag = name.split(' ')[0], wraps = name.includes('wraps');
  await test(`${name}: the caret of an empty control is at the start of the text, never after the placeholder; the box does not move`, async () => {
    for (const [F, dir] of [[14, 'ltr'], [10, 'ltr'], [22, 'ltr'], [14, 'rtl']]) {
      const row = await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px;width:24em">${markup}</div>`);
      await settled(); await new Promise((r) => requestAnimationFrame(r));
      const box = row.querySelector('#c'), part = textPart(box), size = () => { const b = box.getBoundingClientRect(); return [r2(b.width), r2(b.height)]; };
      const empty = size();
      const at = `${F}px ${dir}`;
      eq([box.matches(':state(empty)'), getComputedStyle(part, '::before').content.startsWith('"')], [true, true], `${at}: empty, with its placeholder drawn`);
      eq(caretAt(part, tag), [0, 0], `${at}: the start of an unfocused empty control`);
      box.focus(); await settled();
      eq(caretAt(part, tag), [0, 0], `${at}: after focus`);
      for (const [what, steps] of [['typing and Backspace', [{ type: 'ab' }, { press: 'Backspace' }, { press: 'Backspace' }]], ['select all and Delete', [{ type: 'xyz' }, { press: 'ControlOrMeta+A' }, { press: 'Delete' }]], ['select all and Cut', [{ type: 'xyz' }, { press: 'ControlOrMeta+A' }, { press: 'ControlOrMeta+X' }]]]) {
        await drive(steps); await settled();
        eq([box.value, box.matches(':state(empty)')], ['', true], `${at}: ${what} leaves it empty`);
        eq(caretAt(part, tag), [0, 0], `${at}: the caret after ${what}`);
        eq(size(), empty, `${at}: the box after ${what} is the box it was`);
      }
      eq(size(), empty, `${at}: the same size empty as at first`);
      await drive([{ type: 'a' }]); await settled();
      // a placeholder that wraps past the rows makes the textarea taller while it shows, as it always did; one line is the same size filled
      if (!wraps) eq(size(), empty, `${at}: and the same size filled`);
      part.blur();
    }
  });
}

/** The placeholder's float against the part: its box is the part's content box, and it takes the part's text-align, so it sits where an inline placeholder sat (start, centre, end, the number's right) and a wider one overflows at its end. */
const placeholderBox = (part) => {
  const before = getComputedStyle(part, '::before'), cs = getComputedStyle(part);
  const content = part.getBoundingClientRect().width - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  return { float: before.float !== 'none', width: r2(parseFloat(before.width) - content), align: before.textAlign === cs.textAlign, shape: before.shapeOutside !== 'none' };
};

for (const [name, markup] of Object.entries(CONTROLS)) {
  const tag = name.split(' ')[0];
  if (name.includes('wraps') || name.includes('multiple')) continue;
  await test(`${name}: the placeholder is as wide as the part's content box and takes the text-align it inherits, in a narrow box too`, async () => {
    for (const [dir, align, width] of [['ltr', 'start', '24em'], ['ltr', 'center', '24em'], ['ltr', 'end', '24em'], ['rtl', 'center', '24em'], ['rtl', 'end', '24em'], ['ltr', 'start', '5em'], ['ltr', 'center', '5em'], ['rtl', 'start', '5em']]) {
      const long = markup.replace(/placeholder="[^"]*"/, 'placeholder="A placeholder far wider than its box can ever show"');
      const row = await mount(`<div class="scope" dir="${dir}" style="font-size:14px;width:${width};text-align:${align}">${long}</div>`);
      await settled(); await new Promise((r) => requestAnimationFrame(r));
      const part = textPart(row.querySelector('#c'));
      eq(placeholderBox(part), { float: true, width: 0, align: true, shape: true }, `${dir} ${align} ${width}: its box and its alignment`);
      if (tag === 'ui-number') eq(getComputedStyle(part).textAlign, 'right', `${dir} ${align} ${width}: the number's text is right-aligned and so is its placeholder`);
      else eq(getComputedStyle(part).textAlign.replace('left', dir === 'rtl' ? 'end' : 'start').replace('right', dir === 'rtl' ? 'start' : 'end'), align, `${dir} ${align} ${width}: the part takes the page's alignment, which its placeholder then takes`);
    }
  });
}

await test('ui-textarea: Enter then Backspace in a part never typed in leaves it empty, as tall as before, with the caret at its start; with a page min-height of 0 the box is one line', async () => {
  for (const [F, dir] of [[14, 'ltr'], [10, 'ltr'], [22, 'ltr'], [14, 'rtl']]) {
    for (const placeholder of [' placeholder="Reply"', '']) {
      const row = await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px;width:24em"><ui-textarea id="c"${placeholder} aria-label="c" style="width:12em;--textarea-min-height:0px"></ui-textarea></div>`);
      await settled(); await new Promise((r) => requestAnimationFrame(r));
      const box = row.querySelector('#c'), part = textPart(box), height = () => r2(box.getBoundingClientRect().height), empty = height(), at = `${F}px ${dir}${placeholder ? ' with a placeholder' : ''}`;
      box.focus(); await settled();
      await drive([{ press: 'Enter' }]); await settled();
      eq(box.value, '\n', `${at}: Enter makes one line break`);
      await drive([{ press: 'Backspace' }]); await settled();
      eq([box.value, box.matches(':state(empty)'), part.textContent, height()], ['', true, '', empty], `${at}: Backspace empties it: no text left in the part, the box as tall as before`);
      eq(caretAt(part, 'ui-textarea'), [0, 0], `${at}: the caret at the start`);
      eq(getSelection().anchorNode === part && getSelection().anchorOffset === 0, true, `${at}: the selection is in the part, at its start (the first character goes on the first line)`);
      await drive([{ type: 'a' }]); await settled();
      eq([box.value, part.textContent], ['a', 'a'], `${at}: the next character lands on line 1`);
      part.blur();
    }
  }
});

await test('ui-textarea: a placeholder that wraps keeps its box tall when the page min-height is 0 (a flex item contains the float)', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:24em"><ui-textarea id="c" placeholder="Tell us what you need, in a few words, so that this wraps and wraps again" aria-label="c" style="width:12em;--textarea-min-height:0px"></ui-textarea></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = row.querySelector('#c'), part = textPart(box), line = parseFloat(getComputedStyle(part).lineHeight);
  const before = parseFloat(getComputedStyle(part, '::before').height);
  eq(before > 2 * line, true, 'the placeholder wraps to three lines or more');
  eq(part.getBoundingClientRect().height >= before - 0.01, true, `the part (${r2(part.getBoundingClientRect().height)}px) holds the placeholder's lines (${r2(before)}px)`);
});
