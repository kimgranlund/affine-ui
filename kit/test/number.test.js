import { settled } from '../core/signals.js';
import { eq, test, mount, drive, form, data, key, color, textOf, press, typed } from './harness.js';

await test('ui-number: the element is the form control and the text part its spinbutton; arrows step and clamp, a host can take a step over, and it validates', async () => {
  const f = await form('<ui-number id="n" min="0" max="4" step="0.5" unit="×F" name="slope" value="2" aria-label="Slope (×F)"></ui-number><ui-button type="submit">Go</ui-button>');
  await settled();
  const box = f.querySelector('ui-number'), part = box.querySelector(':scope > [data-part="text"]'), unit = box.querySelector('[data-part="unit"]');
  const aria = () => ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map((n) => part.getAttribute(n));
  eq([data(f), part.getAttribute('role'), aria(), part.getAttribute('inputmode'), part.textContent, box.getBoundingClientRect().height, box.internals.role], [{ slope: '2' }, 'spinbutton', ['2', '0', '4'], 'decimal', '2', 30, null], 'first: the spinbutton is the text part, with its range');
  eq([unit.textContent, unit.getAttribute('aria-hidden'), box.firstElementChild === unit, box.children[1] === part, box.children.length, box.querySelector('input, textarea, select'), box.shadowRoot], ['×F', 'true', true, true, 2, null, null], 'the unit is created at the start, the text part after it, and no native control');
  // Steps, from trusted keys. The keydown must be cancelled, or the browser would move the caret or scroll the page.
  const cancelled = [], inputs = [], changes = [];
  const onKey = (e) => { if (e.key.startsWith('Arrow')) cancelled.push(e.defaultPrevented); };
  document.addEventListener('keydown', onKey);
  const log = [];
  box.addEventListener('input', (e) => { inputs.push(e.target.value); log.push('input'); }); box.addEventListener('change', () => { changes.push(box.value); log.push('change'); });
  box.focus();
  eq([log, changes, inputs], [[], [], []], 'first: nothing fired before any key');
  await drive([{ press: 'ArrowUp' }, { press: 'Shift+ArrowUp' }, { press: 'Alt+ArrowDown' }]);
  await settled();
  eq([box.value, part.textContent, data(f), aria()[0], inputs], ['3.9', '3.9', { slope: '3.9' }, '3.9', ['2.5', '4', '3.9']], 'up 0.5, up ten steps to the max, down a fifth of a step');
  eq([cancelled, log, changes], [[true, true, true], ['input', 'change', 'input', 'change', 'input', 'change'], ['2.5', '4', '3.9']], 'each arrow key is cancelled; each step fires input then change, as a native number input does');
  document.removeEventListener('keydown', onKey);
  part.blur();
  await settled();
  eq(log.length, 6, 'blur after steps fires no change of its own');
  box.focus();
  let seen = null;
  box.addEventListener('step', (e) => { seen = e.detail; e.preventDefault(); }, { once: true });
  await drive([{ press: 'ArrowDown' }]);
  await settled();
  eq([seen, box.value, part.textContent, inputs.length, log.length], [{ direction: -1, value: 3.4 }, '3.9', '3.9', 3, 6], 'a cancelled step is not applied, and fires neither input nor change');
  // Not a number: the opposite state first (a valid empty box), then typed text.
  box.value = '';
  await settled();
  eq([box.validity.valid, f.checkValidity(), aria()[0]], [true, true, null], 'empty is valid and has no value now');
  box.select();
  await drive([{ type: 'abc' }]);
  await settled();
  eq([box.value, box.validity.badInput, box.validationMessage, f.checkValidity(), aria()[0]], ['abc', true, 'Please enter a number.', false, null], 'text that is not a number is badInput, and says no value now');
  box.value = '9';
  await settled();
  eq([box.validity.rangeOverflow, box.validity.badInput, box.validationMessage, aria()[0]], [true, false, 'Please enter 4 or less.', '9'], 'above the max');
  box.value = '-1';
  await settled();
  eq([box.validity.rangeUnderflow, box.validity.rangeOverflow, box.validationMessage], [true, false, 'Please enter 0 or more.'], 'below the min');
  box.value = '3';
  await settled();
  eq([box.validity.valid, f.checkValidity(), box.matches(':state(invalid)')], [true, true, false], 'back in range');
  // A reset returns to the value attribute, and the part, the aria value and the validity follow.
  box.value = '9'; f.requestSubmit();
  await settled();
  eq([box.matches(':state(user-invalid)'), part.getAttribute('aria-invalid')], [true, 'true'], 'before the reset: invalid and shown');
  f.reset();
  await settled();
  eq([box.value, part.textContent, aria()[0], data(f), box.matches(':state(user-invalid)'), box.validity.valid], ['2', '2', '2', { slope: '2' }, false, true], 'reset');
  // Enter: change, then the form's default button submits; an invalid value does not submit.
  let submitted = 0;
  f.addEventListener('submit', (e) => { e.preventDefault(); submitted++; });
  changes.length = 0;
  box.value = '1'; box.focus();
  await drive([{ type: '.5' }, { press: 'Enter' }]);
  await settled();
  eq([box.value, changes, submitted], ['1.5', ['1.5'], 1], 'Enter commits and submits');
  box.select();
  await drive([{ type: 'x' }, { press: 'Enter' }]);
  await settled();
  eq([box.value, submitted, box.matches(':state(user-invalid)')], ['x', 1, true], 'an invalid value is not submitted');
});

await test('ui-number: a step is a commit (input then change, nothing more at blur), and Shift and Alt scale the step, both ways', async () => {
  const f = await form('<ui-number id="n" min="-100" max="100" step="1" aria-label="n"></ui-number><ui-number id="u" aria-label="u" value="5"></ui-number><ui-input aria-label="x"></ui-input>');
  await settled();
  const box = f.querySelector('#n'), part = box.querySelector(':scope > [data-part="text"]');
  const log = [];
  box.addEventListener('input', () => log.push('input:' + box.value)); box.addEventListener('change', () => log.push('change:' + box.value));
  box.focus();
  eq([log, box.value], [[], ''], 'first: quiet, empty');
  await drive([{ press: 'ArrowUp' }, { press: 'ArrowUp' }]);
  part.blur();
  await settled();
  eq(log, ['input:1', 'change:1', 'input:2', 'change:2'], 'two ArrowUp then blur: input, change, input, change, and nothing at blur');
  // Typed edit, then a step, then blur: the step's change commits the typed edit; blur adds none.
  log.length = 0;
  box.value = ''; log.length = 0;
  box.focus();
  await drive([{ type: '1' }]);
  eq(log, ['input:1'], 'a typed digit fires input only');
  await drive([{ press: 'ArrowUp' }]);
  part.blur();
  await settled();
  eq([log, box.value], [['input:1', 'input:2', 'change:2'], '2'], 'type 1, ArrowUp, blur: the typed edit is committed with the step, once');
  // A typed edit alone commits at blur.
  log.length = 0; box.value = '0'; box.focus();
  await drive([{ type: '7' }]);
  part.blur();
  await settled();
  eq(log, ['input:07', 'change:07'], 'a typed edit alone commits at blur');
  // stepBy on a box nobody focused.
  const quiet = f.querySelector('#u'), qlog = [];
  quiet.addEventListener('input', () => qlog.push('input')); quiet.addEventListener('change', () => qlog.push('change'));
  eq([document.activeElement === quiet.querySelector('[data-part="text"]'), qlog], [false, []], 'first: unfocused and quiet');
  quiet.stepBy(1);
  await settled();
  eq([qlog, quiet.value], [['input', 'change'], '6'], 'stepBy() on an unfocused box: one input, one change');
  quiet.addEventListener('step', (e) => e.preventDefault(), { once: true });
  quiet.stepBy(1);
  eq([qlog, quiet.value], [['input', 'change'], '6'], 'a cancelled step fires neither');
  // Shift ×10 and Alt ×0.2, from 0, both directions: no nearby factor gives these.
  box.value = '0'; box.focus(); log.length = 0;
  await drive([{ press: 'Shift+ArrowUp' }]);
  eq(box.value, '10', 'Shift up is ten steps');
  await drive([{ press: 'Shift+ArrowDown' }, { press: 'Shift+ArrowDown' }]);
  eq(box.value, '-10', 'Shift down is ten steps');
  box.value = '0';
  await drive([{ press: 'Alt+ArrowUp' }]);
  eq(box.value, '0.2', 'Alt up is a fifth of a step');
  await drive([{ press: 'Alt+ArrowDown' }, { press: 'Alt+ArrowDown' }]);
  eq(box.value, '-0.2', 'Alt down is a fifth of a step');
});

await test('ui-number: a step that changes nothing fires no input and no change, and a typed edit before it still commits once, at blur, as a native number input does', async () => {
  const f = await form('<ui-number id="a" max="10" value="10" aria-label="a"></ui-number><ui-number id="b" max="5" aria-label="b"></ui-number>');
  await settled();
  const a = f.querySelector('#a'), b = f.querySelector('#b'), log = [], steps = [];
  for (const el of [a, b]) { el.addEventListener('input', () => log.push(`${el.id}:input:${el.value}`)); el.addEventListener('change', () => log.push(`${el.id}:change:${el.value}`)); el.addEventListener('step', (e) => steps.push(`${el.id}:${e.detail.value}`)); }
  // The opposite first: a step that does change the value fires both.
  a.focus();
  await drive([{ press: 'ArrowDown' }]);
  eq(log, ['a:input:9', 'a:change:9'], 'first: a step that changes the value fires input then change');
  await drive([{ press: 'ArrowUp' }]);
  log.length = 0; steps.length = 0;
  // A typed edit, then a step at the limit, then blur: the native sequence, once.
  log.length = 0; steps.length = 0;
  b.focus();
  await drive([{ type: '5' }]);
  eq(log, ['b:input:5'], 'a typed 5 fires input');
  await drive([{ press: 'ArrowUp' }]);
  textOf(b).blur();
  await settled();
  eq([log, b.value], [['b:input:5', 'b:change:5'], '5'], 'type 5 (max 5), ArrowUp, blur: input:5 change:5, as a native number input');
  log.length = 0; steps.length = 0;
  // At the limit: nothing, at the step or at blur. The step event is still offered, so a host can take it over.
  a.focus();
  await drive([{ press: 'ArrowUp' }]);
  textOf(a).blur();
  await settled();
  eq([log, steps, a.value], [[], ['a:10'], '10'], 'value 10, max 10: ArrowUp then blur fires no input and no change (the step event is still proposed)');
  // stepBy() at the limit is as quiet.
  log.length = 0;
  b.stepBy(1);
  eq(log, [], 'stepBy() at the limit fires nothing');
});

await test('ui-number: readonly does not step, text that is not a number steps from 0, a press on the unit or an icon focuses the text, aria-valuemin and aria-valuemax follow min and max', async () => {
  const root = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-number id="r" readonly value="5" aria-label="r"></ui-number><ui-number id="t" unit="x" aria-label="t" value="abc"></ui-number><ui-number id="i" aria-label="i"><ui-icon name="x"></ui-icon></ui-number><ui-number id="a" min="1" max="9" aria-label="a"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const q = (id) => root.querySelector(id), textOf = (b) => b.querySelector(':scope > [data-part="text"]');
  const fired = []; root.addEventListener('input', () => fired.push('input')); root.addEventListener('change', () => fired.push('change'));
  q('#r').stepBy(1);
  q('#r').focus();
  await drive([{ press: 'ArrowUp' }]);
  eq([q('#r').value, fired], ['5', []], 'readonly: no step, no event');
  q('#t').stepBy(1);
  eq(q('#t').value, '1', 'text that is not a number steps from 0');
  q('#t').value = 'abc'; q('#t').stepBy(-1);
  eq(q('#t').value, '-1', 'and down from 0');
  // A press on the unit and on a leading icon.
  for (const [id, sel] of [['#t', '[data-part="unit"]'], ['#i', 'ui-icon']]) {
    document.activeElement?.blur();
    eq(q(id).contains(document.activeElement), false, `first: ${id} holds no focus`);
    const r = q(id).querySelector(sel).getBoundingClientRect();
    await drive([{ click: [r.left + r.width / 2, r.top + r.height / 2] }]);
    eq(document.activeElement === textOf(q(id)), true, `a press on ${sel} focuses the text`);
  }
  // aria range follows later changes.
  const a = q('#a'), part = textOf(a);
  eq([part.getAttribute('aria-valuemin'), part.getAttribute('aria-valuemax')], ['1', '9'], 'first: the range at load');
  a.min = 3; a.max = 7;
  await settled();
  eq([part.getAttribute('aria-valuemin'), part.getAttribute('aria-valuemax')], ['3', '7'], 'aria-valuemin and aria-valuemax follow a later change');
});

await test('ui-number: white space only is empty for required, the form gets the text trimmed, and the text part keeps the rules of the text base', async () => {
  const f = await form('<ui-number id="n" name="n" required aria-label="n"></ui-number><ui-number id="p" placeholder="Solve" aria-label="p"></ui-number>');
  await settled();
  const box = f.querySelector('#n'), part = box.querySelector(':scope > [data-part="text"]');
  eq([box.validity.valueMissing, data(f)], [true, { n: '' }], 'first: empty and required is valueMissing');
  box.value = '3';
  await settled();
  eq([box.validity.valid, data(f)], [true, { n: '3' }], 'a number is valid');
  box.value = '  ';
  await settled();
  eq([box.validity.valueMissing, box.validity.badInput, f.checkValidity(), data(f), part.textContent], [true, false, false, { n: '' }, '  '], 'white space only is missing, and submits nothing; the text is left as typed');
  box.value = ' 3 ';
  await settled();
  eq([box.validity.valid, data(f), box.value, part.textContent], [true, { n: '3' }, ' 3 ', ' 3 '], 'a padded number submits trimmed and the box is not rewritten');
  // The text base's rules reach the number's part, and the placeholder is drawn.
  const p = f.querySelector('#p'), pp = p.querySelector(':scope > [data-part="text"]');
  p.focus();
  const css = getComputedStyle(pp), before = getComputedStyle(pp, '::before');
  eq([css.whiteSpace, css.outlineStyle, css.flexGrow, css.overflow], ['pre', 'none', '1', 'hidden'], 'the part: white-space, no outline of its own, grows, clips');
  eq([p.matches(':state(empty)'), before.content !== 'none' && before.content !== 'normal', before.color === color('var(--color-muted)')], [true, true, true], 'an empty box draws its placeholder, muted');
  p.value = '4';
  await settled();
  eq(getComputedStyle(pp, '::before').content === 'none' || getComputedStyle(pp, '::before').content === 'normal', true, 'and not when there is a value');
});

await test('geometry: ui-number at 14px: its ends are cells (D85): the unit and an icon fill a start cell, H − 2B, square inside the border; an empty end is a quarter of the height (D111); a box 30 tall', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:200px"><ui-number id="u" unit="x" aria-label="a"></ui-number><ui-number id="i" aria-label="b"><ui-icon name="x"></ui-icon></ui-number><ui-number id="e" aria-label="c" value="1"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = (id) => row.querySelector(`#${id}`).getBoundingClientRect();
  const left = (id, sel) => Math.round((row.querySelector(`#${id} ${sel}`).getBoundingClientRect().left - box(id).left) * 100) / 100;
  const icon = row.querySelector('#i ui-icon').getBoundingClientRect(), unit = row.querySelector('#u [data-part="unit"]').getBoundingClientRect();
  const text = (id) => row.querySelector(`#${id} [data-part="text"]`).getBoundingClientRect();
  eq([left('u', '[data-part="unit"]'), Math.round(unit.width * 100) / 100, left('i', 'ui-icon'), Math.round(icon.width * 100) / 100, box('i').height, box('u').height], [1, 28, 1, 28, 30, 30], 'a short unit and an icon each fill the start cell, H − 2B, square inside the border');
  eq([left('e', '[data-part="text"]'), Math.round((box('e').right - text('e').right) * 100) / 100, Math.round((box('u').right - text('u').right) * 100) / 100, left('u', '[data-part="text"]')], [7.5, 7.5, 7.5, 29], 'with nothing at an end the text is a quarter of the height (D111) from it; after the unit it starts at H − B');
});
