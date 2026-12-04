// L-176: in an empty text control the caret sits at the start of the text, never after the placeholder (generated content: ::before of the part).
// A caret is not in the DOM and a collapsed range of an empty part has no rect, so the test puts a zero-width inline-block at the part's first position, which is
// where the browser draws the caret of an empty part, and reads where layout places it: after an inline ::before it is the placeholder's width past the start.
// Chromium and WebKit draw the caret there (read from painted pixels, L-176's result.md); Firefox's screenshots draw none, so it is held by this line alone.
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
