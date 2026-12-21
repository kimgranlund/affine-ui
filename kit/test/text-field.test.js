import { settled } from '../core/signals.js';
import { html } from '../core/html.js';
import { UITextElement } from '../components/text-field/text-field.js';
import { define } from '../core/element.js';
import '../components/combobox/combobox.define.js';
import '../components/date-picker/date-picker.define.js';
import { stage, eq, test, mount, soon, drive, form, data, key, textOf, press, shape, textPart, submitsOf, typed, changesOn, userInvalid, task } from './harness.js';

const TEXTS = [['ui-input', 'textbox', ''], ['ui-number', 'spinbutton', ''], ['ui-textarea', 'textbox', '']];

await test('ui-input, ui-number, ui-textarea: a label element names the text part, and follows the label coming, going and being replaced by an aria-label', async () => {
  for (const [tag, role] of TEXTS) {
    const root = await mount(`<div><${tag} id="x"></${tag}></div>`);
    const box = root.querySelector('#x'), part = textOf(box);
    eq([part.getAttribute('role'), box.labels.length, part.hasAttribute('aria-labelledby')], [role, 0, false], `${tag}: first: no label, no name`);
    root.insertAdjacentHTML('afterbegin', '<label for="x">Name</label>');
    await soon();
    const label = root.querySelector('label');
    eq([label.id.length > 0, part.getAttribute('aria-labelledby') === label.id, label.textContent, label.getAttribute('for')], [true, true, 'Name', 'x'], `${tag}: a label for the control names the part, and is given an id`);
    label.remove();
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: the label goes, the name goes`);
    root.insertAdjacentHTML('afterbegin', '<label id="mine">Mine</label>');
    root.firstElementChild.setAttribute('for', 'x');
    await soon();
    eq([part.getAttribute('aria-labelledby'), root.firstElementChild.id], ['mine', 'mine'], `${tag}: a label that has an id keeps it`);
    box.setAttribute('aria-label', 'Own');
    await soon();
    eq([part.getAttribute('aria-label'), part.hasAttribute('aria-labelledby')], ['Own', false], `${tag}: an aria-label on the element wins over a label`);
    box.removeAttribute('aria-label');
    await soon();
    eq([part.hasAttribute('aria-label'), part.getAttribute('aria-labelledby')], [false, 'mine'], `${tag}: and the label names it again when the aria-label goes`);
    const wrapped = await mount(`<label>Wrapped <${tag}></${tag}></label>`);
    const inner = wrapped.querySelector(tag), innerPart = textOf(inner);
    eq([inner.labels.length, innerPart.getAttribute('aria-labelledby') === wrapped.id && wrapped.id.length > 0], [1, true], `${tag}: a wrapping label names the part`);
  }
  const f = await mount('<ui-field label="Email"><ui-input name="e"></ui-input></ui-field>');
  await soon();
  const input = f.querySelector('ui-input'), lab = f.querySelector(':scope > [data-part="label"]');
  eq([input.getAttribute('aria-labelledby') === lab.id, textOf(input).getAttribute('aria-labelledby')], [true, lab.id], 'a ui-field names it once: the part carries the same single id');
});

await test('ui-input, ui-number, ui-textarea: the part says whether it is multi-line, as a native control does; a spinbutton says nothing', async () => {
  const root = await mount('<div><ui-input></ui-input><ui-number></ui-number><ui-textarea></ui-textarea></div>');
  eq([...root.children].map((el) => [textOf(el).getAttribute('role'), textOf(el).getAttribute('aria-multiline')]), [['textbox', 'false'], ['spinbutton', null], ['textbox', 'true']], 'aria-multiline on each');
});

await test('ui-input, ui-number, ui-textarea: a press on a disabled control (text, padding, icon), its own or a fieldset\'s, focuses nothing and draws no ring', async () => {
  const inside = (box) => box.contains(document.activeElement);
  for (const [tag] of TEXTS) {
    const icon = tag === 'ui-textarea' ? '' : '<ui-icon name="user"></ui-icon>';
    const root = await mount(`<div class="scope" style="font-size:14px;width:300px"><fieldset id="fs"><${tag} id="x" value="${tag === 'ui-number' ? '12' : 'dis'}">${icon}</${tag}></fieldset></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = root.querySelector('#x'), part = textOf(box), fs = root.querySelector('#fs');
    const spots = () => {
      const r = box.getBoundingClientRect(), t = part.getBoundingClientRect(), i = box.querySelector('ui-icon')?.getBoundingClientRect();
      return { text: [t.left + 4, t.top + t.height / 2], padding: [r.left + 2, r.top + r.height / 2], ...(i ? { icon: [i.left + i.width / 2, i.top + i.height / 2] } : {}) };
    };
    for (const [where, at] of Object.entries(spots())) {
      document.activeElement?.blur();
      await drive([{ click: at }]);
      eq([inside(box), box.matches(':focus-within')], [true, true], `${tag}: first: an enabled control takes the press on its ${where}`);
    }
    document.activeElement?.blur();
    for (const how of ['own', 'fieldset']) {
      box.disabled = how === 'own'; fs.disabled = how === 'fieldset';
      await soon();
      eq(box.isDisabled, true, `${tag}: disabled by ${how}`);
      for (const [where, at] of Object.entries(spots())) {
        await drive([{ click: at }]);
        eq([inside(box), box.matches(':focus-within'), document.activeElement === document.body || !box.contains(document.activeElement)], [false, false, true], `${tag}: ${how}: a press on the ${where} focuses nothing in it`);
      }
      box.disabled = false; fs.disabled = false;
      await soon();
    }
  }
});

await test('ui-input, ui-number, ui-textarea: a failed reportValidity moves the focus to the text part', async () => {
  const holder = document.body.appendChild(document.createElement('div'));
  try {
    for (const [tag] of TEXTS) {
      holder.innerHTML = `<form><${tag} name="n" required aria-label="n"></${tag}></form>`;
      await soon();
      const box = holder.querySelector(tag), part = textOf(box);
      document.activeElement?.blur();
      eq([document.activeElement === part, box.validity.valueMissing], [false, true], `${tag}: first: invalid, focus elsewhere`);
      const ok = box.reportValidity();
      await soon();
      eq([ok, document.activeElement === part], [false, true], `${tag}: reporting the problem focuses the text part`);
      part.blur();
    }
  } finally { holder.remove(); }
});

await test('UITextElement: typing edits the value the form submits; input and change come from the element, and the value attribute does not follow', async () => {
  const form = await mount('<form><t-text id="a" name="n" value="x"></t-text></form>');
  const el = form.querySelector('#a'), part = textPart(el);
  const seen = [];
  for (const type of ['input', 'change', 'beforeinput']) stage.addEventListener(type, (e) => seen.push([e.type, e.target.localName, e.target.value ?? null, e.isTrusted]));
  eq([part.getAttribute('role'), part.getAttribute('contenteditable'), part.textContent, el.value, el.defaultValue, new FormData(form).get('n'), el.matches(':state(empty)')], ['textbox', 'plaintext-only', 'x', 'x', 'x', 'x', false], 'the attribute is the first value');
  eq(document.activeElement === part, false, 'not focused yet');
  el.focus();
  eq(document.activeElement === part, true, 'focus() focuses the part');
  await drive([{ type: 'yz' }]);
  await settled();
  eq([el.value, part.textContent, new FormData(form).get('n'), el.getAttribute('value'), el.defaultValue], ['xyz', 'xyz', 'xyz', 'x', 'x'], 'the caret was at the end; the form submits the typed value; the attribute stayed');
  eq(seen.filter((e) => e[0] === 'input'), [['input', 't-text', 'xy', false], ['input', 't-text', 'xyz', false]], 'input comes from the element (a new event, not the part\'s), with the value already in it; none comes from the part');
  eq(seen.filter((e) => e[0] === 'beforeinput').map((e) => [e[1], e[3]]), [['span', true], ['span', true]], 'beforeinput bubbles from the part');
  eq(seen.filter((e) => e[0] === 'change').length, 0, 'no change while typing');
  part.blur();
  eq(seen.filter((e) => e[0] === 'change'), [['change', 't-text', 'xyz', false]], 'change comes from the element on blur');
  part.focus(); part.blur();
  eq(seen.filter((e) => e[0] === 'change').length, 1, 'no second change: the value is the same');
  const before = seen.length;
  el.value = 'q';
  await settled();
  eq([part.textContent, new FormData(form).get('n'), seen.length, el.getAttribute('value')], ['q', 'q', before, 'x'], 'a script write shows in the part and the form, fires no event, and leaves the attribute');
  el.defaultValue = 'w';
  eq([el.getAttribute('value'), el.value], ['w', 'q'], 'the default is the attribute; a written value no longer follows it');
  el.select();
  await drive([{ type: 'k' }]);
  eq([el.value, part.textContent], ['k', 'k'], 'select() selects all, and typing replaces it');
});

await test('UITextElement: one line: Enter submits through the default button, a line break never enters, paste is plain text on one line, maxlength holds', async () => {
  // Two fields and no button: Enter must not submit. Put this state first, so a later submit is the button's.
  const none = await mount('<form><t-text id="a" name="n"></t-text><t-text id="b" name="m"></t-text></form>');
  const noneLog = submitsOf(none);
  none.querySelector('#a').focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  await settled();
  eq([noneLog.length, none.querySelector('#a').value, textPart(none.querySelector('#a')).querySelector('br')], [0, 'ab', null], 'two text fields and no button: Enter does not submit, and no line break enters');
  const one = await mount('<form><t-text id="a" name="n"></t-text></form>');
  const oneLog = submitsOf(one);
  one.querySelector('#a').focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  eq([oneLog, one.querySelector('#a').value], [[[null, 'ab']], 'ab'], 'one text field and no button: Enter submits the form');

  const form = await mount('<form><t-text id="a" name="n" maxlength="5"></t-text><t-text id="b" name="m"></t-text><ui-button type="submit">Go</ui-button></form>');
  const log = submitsOf(form);
  const a = form.querySelector('#a'), b = form.querySelector('#b');
  const events = [];
  for (const type of ['input', 'change', 'click']) form.addEventListener(type, (e) => events.push(e.type + ':' + e.target.localName), true);
  a.focus();
  await drive([{ type: 'abc' }, { press: 'Enter' }]);
  await settled();
  events.splice(0, events.length, ...events.filter((e) => !e.endsWith(':span')));
  eq(events, ['input:t-text', 'input:t-text', 'input:t-text', 'change:t-text', 'click:button'], 'the change comes first, then the click on the default button');
  eq([log, a.value, textPart(a).querySelector('br'), textPart(a).childNodes.length], [[['button', 'abc']], 'abc', null, 1], 'the default button submitted; the value holds no line break');
  events.length = 0;
  await drive([{ press: 'Enter' }]);
  eq([events, log.length], [['click:button'], 2], 'Enter with no new change fires no change, and still submits');

  await drive([{ type: 'zzzz' }]);
  eq([a.value, textPart(a).textContent], ['abczz', 'abczz'], 'typing stops at maxlength');
  const paste = (el, text) => { const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true }); Object.defineProperty(e, 'clipboardData', { value: { getData: (type) => (type === 'text/plain' ? text : '') } }); const taken = el.dispatchEvent(e); return !taken; };
  await drive([{ press: 'ControlOrMeta+A' }, { press: 'Backspace' }, { type: 'ab' }]);
  eq([paste(textPart(a), 'xyz123'), a.value], [true, 'abxyz'], 'paste is handled, and cut to what maxlength leaves');
  b.focus();
  eq([paste(textPart(b), 'one\r\ntwo\nthree'), b.value, textPart(b).querySelector('br'), textPart(b).textContent], [true, 'one two three', null, 'one two three'], 'paste is plain text on one line');
  await drive([{ press: 'ControlOrMeta+Z' }]);
  await settled();
  eq(b.value, '', 'one undo takes the paste back');
  // A keyboard that sends a line break without a Enter key (some phones): the same as Enter, and the break is refused.
  const logged = log.length, lineBreak = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak' });
  textPart(b).dispatchEvent(lineBreak);
  await settled();
  eq([lineBreak.defaultPrevented, log.length - logged], [true, 1], 'a bare line-break input is refused and submits');
});

await test('UITextElement: validity, reset to the value attribute, restore, fieldset disabled and readonly', async () => {
  const form = await mount('<form><t-text id="a" name="n" required minlength="3" maxlength="5" value="init"></t-text></form>');
  const el = form.querySelector('#a'), part = textPart(el);
  // Valid and untouched first, so each later state is one this test made.
  eq([el.validity.valid, el.matches(':state(invalid)'), el.matches(':state(user-invalid)'), part.hasAttribute('aria-invalid')], [true, false, false, false], 'valid at the start');
  el.value = '';
  await settled();
  eq([el.validity.valueMissing, el.matches(':state(invalid)'), el.matches(':state(user-invalid)'), form.checkValidity()], [true, true, false, false], 'valueMissing, but the user has not been told');
  form.requestSubmit();
  await settled();
  eq([el.matches(':state(user-invalid)'), part.getAttribute('aria-invalid')], [true, 'true'], 'a failed submit tells the user');
  el.value = 'a';
  eq([el.validity.tooShort, el.validity.valid], [false, true], 'a script write is not "too short": that waits for the user');
  el.focus();
  await drive([{ type: 'b' }]);
  await settled();
  eq([el.value, el.validity.tooShort, el.validationMessage.includes('3 characters or more')], ['ab', true, true], 'after a user edit, tooShort');
  await drive([{ type: 'c' }]);
  await settled();
  eq([el.validity.valid, el.matches(':state(invalid)')], [true, false], 'three characters is valid');
  el.value = 'abcdefg';
  eq([el.validity.tooLong, el.validationMessage.includes('5 characters or less')], [true, true], 'tooLong');
  el.value = 'fine';
  eq(el.validity.valid, true, 'valid again');
  el.setCustomValidity('Not that name.');
  eq([el.validity.customError, el.validationMessage, form.checkValidity()], [true, 'Not that name.', false], 'a custom message');
  el.setCustomValidity('');
  eq([el.validity.customError, form.checkValidity()], [false, true], 'a cleared custom message');

  part.blur();
  form.reset();
  await settled();
  eq([el.value, part.textContent, new FormData(form).get('n'), el.matches(':state(user-invalid)'), el.validity.valid], ['init', 'init', 'init', false, true], 'reset returns to the value attribute and forgets what the user was told');
  el.setAttribute('value', 'later');
  eq(el.value, 'later', 'after a reset the value follows the attribute again');
  el.formStateRestoreCallback('kept');
  await settled();
  eq([el.value, part.textContent, new FormData(form).get('n')], ['kept', 'kept', 'kept'], 'restore puts a kept value back');
  el.setAttribute('value', 'ignored');
  eq(el.value, 'kept', 'a written value stays put when the attribute changes');

  // Disabled by a fieldset, and readonly: each from the opposite state.
  const box = await mount('<form><fieldset id="fs"><t-text id="d" name="n" value="v"></t-text></fieldset><t-text id="r" name="m" value="w"></t-text></form>');
  const d = box.querySelector('#d'), r = box.querySelector('#r'), dp = textPart(d), rp = textPart(r);
  eq([dp.getAttribute('contenteditable'), dp.tabIndex, dp.hasAttribute('aria-disabled'), d.matches(':state(disabled)'), new FormData(box).get('n'), rp.getAttribute('contenteditable'), rp.hasAttribute('aria-readonly')], ['plaintext-only', 0, false, false, 'v', 'plaintext-only', false], 'enabled and editable first');
  box.querySelector('#fs').disabled = true;
  r.readonly = true;
  await settled();
  eq([dp.getAttribute('contenteditable'), dp.tabIndex, dp.getAttribute('aria-disabled'), d.matches(':state(disabled)'), new FormData(box).get('n')], ['false', -1, 'true', true, null], 'disabled by a fieldset: not editable, no tab stop, not submitted');
  d.focus();
  eq(document.activeElement === dp, false, 'a disabled field takes no focus');
  eq([rp.getAttribute('contenteditable'), rp.tabIndex, rp.getAttribute('aria-readonly'), new FormData(box).get('m'), r.hasAttribute('readonly')], ['false', 0, 'true', 'w', true], 'readonly: not editable, still a tab stop, still submitted');
  r.focus();
  eq(document.activeElement === rp, true, 'a readonly field takes focus');
  await drive([{ type: 'zz' }]);
  await settled();
  eq([r.value, rp.textContent], ['w', 'w'], 'typing changes nothing');
  r.readonly = false;
  box.querySelector('#fs').disabled = false;
  await settled();
  eq([rp.getAttribute('contenteditable'), dp.getAttribute('contenteditable'), dp.tabIndex, new FormData(box).get('n')], ['plaintext-only', 'plaintext-only', 0, 'v'], 'both come back');

  // A disabled field takes no focus from a press and submits nothing on Enter (a native disabled input does neither). Trusted input.
  const press = (part) => { const r = part.getBoundingClientRect(); return drive([{ click: [r.x + r.width / 2, r.y + r.height / 2] }]); };
  const enter = async (part) => { await press(part); const focused = document.activeElement === part; await drive([{ press: 'Enter' }]); await soon(); return focused; };
  const own = await mount('<form><t-text id="a" name="n" value="v"></t-text></form>');
  const ownLog = submitsOf(own), ownPart = textPart(own.querySelector('#a'));
  eq([await enter(ownPart), ownLog.length], [true, 1], 'enabled: a press focuses the part and Enter submits');
  ownPart.blur();
  own.querySelector('#a').disabled = true;
  await settled();
  eq([await enter(ownPart), document.activeElement === ownPart, ownLog.length], [false, false, 1], 'disabled: a press does not focus the part, and Enter does not submit');
  const fs = await mount('<form><fieldset id="fs"><t-text id="a" name="n" value="v"></t-text></fieldset><ui-button type="submit">Go</ui-button></form>');
  const fsLog = submitsOf(fs), fsPart = textPart(fs.querySelector('#a'));
  eq([await enter(fsPart), fsLog.length], [true, 1], 'in a fieldset, enabled: a press focuses the part and Enter submits through the button');
  fsPart.blur();
  fs.querySelector('#fs').disabled = true;
  await settled();
  eq([await enter(fsPart), fsLog.length], [false, 1], 'in a disabled fieldset: no focus, and Enter does not submit');
  fs.querySelector('#fs').disabled = false;
  await settled();
  await press(fsPart);
  await drive([{ type: 'z' }]);
  fs.querySelector('#fs').disabled = true;
  await settled();
  const changes = [];
  fs.addEventListener('change', () => changes.push('change'));
  await drive([{ press: 'Enter' }]);
  await soon();
  eq([fsLog.length, changes.length, fs.querySelector('#a').value], [1, 0, 'vz'], 'typed, then the fieldset disabled: Enter submits nothing and fires no change');
});

await test('UITextElement: names and descriptions on the element reach the text part, and follow later changes; placeholder and :state(empty)', async () => {
  const el = await mount('<div><label id="l" for="e">Email</label><t-text id="e" aria-labelledby="l" aria-describedby="h" inputmode="email" enterkeyhint="send" spellcheck="false" autocapitalize="words" autocorrect="off" placeholder="you@x" value="v" required></t-text><span id="h">help</span></div>');
  const box = el.querySelector('#e'), part = textPart(box);
  const names = () => ['aria-label', 'aria-labelledby', 'aria-describedby', 'inputmode', 'enterkeyhint', 'spellcheck', 'autocapitalize', 'autocorrect'].map((n) => part.getAttribute(n));
  eq([names(), part.getAttribute('role')], [[null, 'l', 'h', 'email', 'send', 'false', 'words', 'off'], 'textbox'], 'copied at the start');
  eq(part.getAttribute('aria-required'), 'true', 'required reaches the part as aria-required');
  box.required = false;
  await settled();
  eq(part.hasAttribute('aria-required'), false, 'and goes when it is off');
  box.required = true;
  box.removeAttribute('aria-describedby');
  box.setAttribute('aria-label', 'Mail');
  box.setAttribute('aria-labelledby', 'l h');
  box.setAttribute('inputmode', 'url');
  box.setAttribute('autocapitalize', 'none');
  box.removeAttribute('autocorrect');
  await soon();
  eq(names(), ['Mail', 'l h', null, 'url', 'send', 'false', 'none', null], 'later changes and removals follow');
  // The label sends a click to the control, which focuses the part: leave focus elsewhere first.
  document.activeElement?.blur();
  eq(document.activeElement === part, false, 'not focused before the label is clicked');
  el.querySelector('#l').click();
  eq(document.activeElement === part, true, 'a click on the label focuses the part');
  part.blur();

  // Not empty first: the value is "v", so the placeholder is not drawn.
  const drawn = () => getComputedStyle(part, '::before').content;
  eq([box.matches(':state(empty)'), drawn() === '"you@x"', part.getAttribute('data-placeholder'), part.getAttribute('aria-placeholder')], [false, false, 'you@x', 'you@x'], 'a value: not empty, no placeholder drawn');
  box.value = '';
  await settled();
  eq([box.matches(':state(empty)'), drawn()], [true, '"you@x"'], 'a script write of "" is empty and shows the placeholder');
  box.focus();
  await drive([{ type: 'a' }]);
  await settled();
  eq([box.matches(':state(empty)'), drawn() === '"you@x"'], [false, false], 'typing ends it');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq([box.value, box.matches(':state(empty)'), drawn()], ['', true, '"you@x"'], 'deleting it all is empty again, whatever <br> the browser leaves in the part');
  box.placeholder = 'new';
  await settled();
  eq([part.getAttribute('data-placeholder'), part.getAttribute('aria-placeholder'), drawn()], ['new', 'new', '"new"'], 'the placeholder follows');
  box.placeholder = '';
  await settled();
  eq([part.hasAttribute('data-placeholder'), part.hasAttribute('aria-placeholder')], [false, false], 'and goes');
});

await test('UITextElement: nothing is written to the part while composing', async () => {
  const form = await mount('<form><t-text id="a" name="n" maxlength="3"></t-text></form>');
  const el = form.querySelector('#a'), part = textPart(el);
  const events = [];
  form.addEventListener('change', () => events.push('change'));
  // Not composing: a script write reaches the part at once.
  el.value = 'ab';
  await settled();
  eq(part.textContent, 'ab', 'outside a composition the part follows the value');
  el.focus();
  const composing = [];
  form.addEventListener('input', (e) => { if (e.target === el) composing.push(e.isComposing); });
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: 'x', isComposing: false }));
  eq(composing, [false], 'an input that is not composing arrives as not composing');
  composing.length = 0;
  part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  // The IME edits the text itself and tells the page.
  part.textContent = 'abcde';
  const written = [];
  const mutations = new MutationObserver((records) => written.push(...records));
  mutations.observe(part, { childList: true, characterData: true, subtree: true });
  const before = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertCompositionText', data: 'cde', isComposing: true });
  part.dispatchEvent(before);
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'cde', isComposing: true }));
  eq([before.defaultPrevented, el.value, (written.push(...mutations.takeRecords()), written.length)], [false, 'abcde', 0], 'the composition is not cancelled, the value reads it, and nothing is written back');
  eq(composing, [true], 'the input the element dispatches carries isComposing');
  el.value = 'q';
  await settled();
  eq([part.textContent, (written.push(...mutations.takeRecords()), written.length), el.value], ['abcde', 0, 'q'], 'a script write during the composition waits');
  el.value = 'abcde';
  await settled();
  part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await settled();
  eq([el.value, part.textContent, el.validity.tooLong, events], ['abc', 'abc', false, []], 'after compositionend maxlength is applied, to the value and the part, and no change fires');
  el.value = 'xy';
  await settled();
  eq(part.textContent, 'xy', 'writes resume');
  mutations.disconnect();
});

await test('UITextElement: the page\'s writes are no user edit, Enter can be cancelled, a selection at maxlength is replaced, a native input counts for implicit submission', async () => {
  const changesOf = (root) => { const log = []; root.addEventListener('change', (e) => { if (e.target.localName === 't-text') log.push('change'); }); return log; };
  // A real edit then blur fires one change (the opposite case first).
  const edit = await mount('<form><t-text id="a" name="n"></t-text></form>');
  const editLog = changesOf(edit), a = edit.querySelector('#a');
  a.focus();
  await drive([{ type: 'ab' }]);
  textPart(a).blur();
  eq(editLog.length, 1, 'a user edit then blur fires one change');
  // Probe A: a form that resets on submit.
  const reset = await mount('<form><t-text id="a" name="n" required></t-text></form>');
  const resetLog = changesOf(reset), r = reset.querySelector('#a');
  reset.addEventListener('submit', (e) => { e.preventDefault(); reset.reset(); });
  r.focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  await settled();
  eq([resetLog.length, r.value], [1, ''], 'Enter commits once and the form resets');
  textPart(r).blur();
  await settled();
  eq([resetLog.length, r.matches(':state(user-invalid)')], [1, false], 'the blur after the reset fires no second change and does not mark the field');
  // Probe B: a script write while focused.
  const write = await mount('<form><t-text id="a" name="n"></t-text></form>');
  const writeLog = changesOf(write), w = write.querySelector('#a');
  w.focus();
  w.value = 'q';
  textPart(w).blur();
  eq(writeLog.length, 0, 'a script write then blur fires no change');
  // A write clears "edited", so tooShort waits for the next user edit.
  const short = await mount('<form><t-text id="a" name="n" minlength="3"></t-text></form>');
  const s = short.querySelector('#a');
  s.focus();
  await drive([{ type: 'ab' }]);
  eq(s.validity.tooShort, true, 'after a user edit: tooShort');
  s.value = 'a';
  eq(s.validity.tooShort, false, 'a script write clears it');

  // Enter can be cancelled by the page, on the element or above it, in bubble or capture.
  for (const [where, listen] of [['uncancelled', null], ['a bubble listener on the element', (f, el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); })],
    ['a capture listener on the form', (f) => f.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); }, true)]]) {
    const f = await mount('<form><t-text id="a" name="n"></t-text></form>');
    const log = submitsOf(f), el = f.querySelector('#a');
    listen?.(f, el);
    el.focus();
    await drive([{ type: 'ab' }, { press: 'Enter' }]);
    await soon();
    eq([log.length, el.value], [listen ? 0 : 1, 'ab'], `${where}: Enter ${listen ? 'does not submit' : 'submits'}, and no line break enters`);
  }
  // A readonly field answers after the listeners too: a bubble listener on the element runs after the part's own keydown listener, so only a deferred answer sees it cancelled.
  for (const [where, listen] of [['left alone', null], ['cancelled by a capture listener on the form', (f) => f.addEventListener('keydown', (e) => e.preventDefault(), true)],
    ['cancelled by a bubble listener on the element', (f, el) => el.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); })]]) {
    const f = await mount('<form><t-text id="a" name="n" value="v" readonly></t-text></form>');
    const log = submitsOf(f), el = f.querySelector('#a');
    listen?.(f, el);
    el.focus();
    await drive([{ press: 'Enter' }]);
    await soon();
    eq(log.length, listen ? 0 : 1, `readonly, Enter ${where}: ${listen ? 'no submit' : 'submits'}`);
  }
  // Ctrl, Alt and Meta with Enter are no Enter, in a readonly field as in an editable one (plain Enter first, so the field does submit).
  for (const readonly of [false, true]) {
    const f = await mount(`<form><t-text id="a" name="n" value="v" ${readonly ? 'readonly' : ''}></t-text></form>`);
    const log = submitsOf(f), el = f.querySelector('#a');
    el.focus();
    await drive([{ press: 'Enter' }]);
    await soon();
    eq(log.length, 1, `${readonly ? 'readonly' : 'editable'}: plain Enter submits`);
    for (const chord of ['Control+Enter', 'Alt+Enter', 'Meta+Enter']) {
      await drive([{ press: chord }]);
      await soon();
      eq(log.length, 1, `${readonly ? 'readonly' : 'editable'}: ${chord} does not submit`);
    }
  }

  // A line break from a composing keyboard (isComposing) is the composition's, not an Enter: no submit.
  const composing = await mount('<form><t-text id="a" name="n" value="v"></t-text></form>');
  const composingLog = submitsOf(composing), c = composing.querySelector('#a');
  c.focus();
  const lb = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak', isComposing: true });
  textPart(c).dispatchEvent(lb);
  await soon();
  eq([composingLog.length, lb.defaultPrevented], [0, false], 'a composing line break does not submit and is left to the composition');
  const lb2 = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertLineBreak' });
  textPart(c).dispatchEvent(lb2);
  await soon();
  eq([composingLog.length, lb2.defaultPrevented], [1, true], 'the same event, not composing, submits');

  // Implicit submission counts a native text input: two text fields, no button, no submit.
  const mixed = await mount('<form><t-text id="a" name="n"></t-text><input name="m" type="text"></form>');
  const mixedLog = submitsOf(mixed);
  mixed.querySelector('#a').focus();
  await drive([{ type: 'ab' }, { press: 'Enter' }]);
  await soon();
  eq(mixedLog.length, 0, 'a text element and a native text input, no button: Enter does not submit');

  // At maxlength, a selection is given back: typing or pasting over it works.
  const limit = await mount('<form><t-text id="a" name="n" maxlength="5" value="abcde"></t-text></form>');
  const l = limit.querySelector('#a');
  l.focus();
  await drive([{ type: 'z' }]);
  eq(l.value, 'abcde', 'at maxlength, typing without a selection adds nothing');
  l.select();
  await drive([{ type: 'xy' }]);
  eq(l.value, 'xy', 'typing over a selected text at maxlength replaces it');
  l.value = 'abcde';
  await settled();
  eq(textPart(l).textContent, 'abcde', 'the part holds the written text before the paste arrives');
  l.select();
  const e = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(e, 'clipboardData', { value: { getData: () => 'pqr' } });
  textPart(l).dispatchEvent(e);
  eq(l.value, 'pqr', 'pasting over a selected text at maxlength replaces it');
});

await test('ui-input, ui-number: a line break that reaches the part, by a drop or execCommand, is in neither the value nor the DOM', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="i" aria-label="i"></ui-input><ui-input id="ri" aria-label="ri"></ui-input><ui-number id="n" aria-label="n"></ui-number><ui-number id="rn" aria-label="rn"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  for (const [id, ref] of [['i', 'ri'], ['n', 'rn']]) {
    const el = row.querySelector('#' + id), part = textPart(el), one = textPart(row.querySelector('#' + ref)).getBoundingClientRect().height;
    eq([el.value, part.textContent, part.getBoundingClientRect().height === one, part.getBoundingClientRect().height > 0], ['', '', true, true], `${id}: first, empty and one line tall`);
    el.focus();
    document.execCommand('insertText', false, 'a\nb');
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    eq([el.value, part.textContent, part.querySelector('br'), part.getBoundingClientRect().height === one], ['ab', 'ab', null, true], `${id}: a line break from execCommand is dropped from the value, the text and the height`);
    el.blur();
  }
});

await test('ui-input, ui-number: an element that reaches a single-line part (a hand-built <br> or <div>) is cleaned: the part holds its value as one text node', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="i" aria-label="i"></ui-input><ui-input id="ri" aria-label="ri"></ui-input><ui-number id="n" aria-label="n"></ui-number><ui-number id="rn" aria-label="rn"></ui-number></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  for (const [id, ref] of [['i', 'ri'], ['n', 'rn']]) {
    const el = row.querySelector('#' + id), part = textPart(el), one = textPart(row.querySelector('#' + ref)).getBoundingClientRect().height;
    const shape = () => [el.value, part.childNodes.length, part.firstChild?.nodeType, part.querySelector('*') === null, part.getBoundingClientRect().height === one];
    el.focus();
    await drive([{ type: 'ab' }]);
    await settled();
    eq(shape(), ['ab', 1, 3, true, true], `${id}: first: typed text is one text node, one line tall`);
    for (const [html, value] of [['a<br>b', 'ab'], ['<div>a</div><div>b</div>', 'ab'], ['x<div>y</div>z', 'xyz']]) {
      part.innerHTML = html;
      part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
      await settled(); await new Promise((r) => requestAnimationFrame(r));
      eq([shape(), part.textContent], [[value, 1, 3, true, true], value], `${id}: ${html} is cleaned to one text node`);
    }
    el.blur();
  }
});

await test('ui-input, ui-number, ui-textarea: text composed in Firefox (U+2212 is typed as a composition there) is kept, whichever of compositionend and input comes first', async () => {
  const f = await form('<ui-input id="i" name="i" aria-label="i"></ui-input><ui-number id="n" name="n" aria-label="n"></ui-number><ui-textarea id="t" name="t" aria-label="t"></ui-textarea>');
  await settled();
  for (const id of ['i', 'n', 't']) {
    const el = f.querySelector('#' + id), part = textPart(el);
    eq([el.value, part.textContent], ['', ''], `${id}: first, empty`);
    el.focus();
    await drive([{ type: 'a−b' }]);
    await settled();
    eq([el.value, part.textContent, data(f)[id]], ['a−b', 'a−b', 'a−b'], `${id}: the value, the text and the submitted value hold what was typed`);
    if (id === 'n') eq([el.validity.badInput, f.checkValidity()], [true, false], 'n: the minus sign is kept, and the text is no number');
  }
});

await test('UITextElement: a field whose formatter empties the value is marked at the commit; a composition cut at maxlength is still the user\'s edit', async () => {
  const f = await form('<ui-input id="a" name="n" required></ui-input>');
  const el = f.querySelector('#a'), log = changesOn(el);
  el.addEventListener('input', () => { el.value = el.value.replace(/[a-z]/g, ''); });
  eq([userInvalid(el), el.validity.valueMissing], [false, true], 'first: invalid, not shown');
  await typed(el, 'ab');
  eq([el.value, userInvalid(el)], ['', false], 'typed, emptied by the page: not shown before the commit');
  textPart(el).blur();
  await settled();
  eq([log.length, userInvalid(el), textPart(el).getAttribute('aria-invalid')], [0, true, 'true'], 'blur: marked, though the value is what it was');
  // The cut after a composition is part of the user's edit: tooShort (which waits for a user edit) still holds, and blur commits.
  const g = await mount('<form><t-text id="a" name="n" maxlength="2" minlength="3"></t-text></form>');
  const t = g.querySelector('#a'), part = textPart(t), tLog = changesOn(t);
  eq([t.validity.tooShort, tLog.length], [false, 0], 'composition: first: empty, quiet');
  t.focus();
  part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  part.textContent = 'abcde';
  part.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertCompositionText', data: 'abcde', isComposing: true }));
  part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await settled();
  eq([t.value, part.textContent, t.validity.tooShort, tLog.length], ['ab', 'ab', true, 0], 'cut at compositionend: the user\'s edit, so too short');
  part.blur();
  eq([tLog, t.validity.tooShort], [['ab'], true], 'blur commits it');
});

await test('ui-input, ui-number, ui-textarea: a disabled box, its own or a fieldset\'s, makes what is nested in it inert; enabled again, it works as before', async () => {
  const spot = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const kinds = ['ui-input', 'ui-number'];
  for (const tag of kinds) for (const how of ['own', 'fieldset']) {
    const root = await mount(`<div class="scope" style="font-size:14px;width:420px"><input id="before" aria-label="before"><fieldset id="fs"><${tag} id="x" aria-label="x"><span data-part="text"></span><ui-button id="b" size="sm">Go</ui-button><ui-switch id="s" aria-label="s"></ui-switch></${tag}></fieldset><input id="after" aria-label="after"></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const at = (sel) => root.querySelector(sel), box = at('#x'), button = at('#b'), sw = at('#s'), fs = at('#fs');
    const seen = { clicks: 0, changes: 0 };
    button.addEventListener('click', () => seen.clicks++);
    sw.addEventListener('change', () => seen.changes++);
    const label = `${tag}, ${how}`;
    const press = async () => { for (const el of [button, sw]) { document.activeElement?.blur(); await drive([{ click: spot(el) }]); await soon(); } };
    // Enabled first.
    eq([box.isDisabled, button.hasAttribute('inert'), sw.hasAttribute('inert'), textOf(box).hasAttribute('inert')], [false, false, false, false], `${label}: first: enabled, nothing inert`);
    await press();
    eq([seen.clicks, seen.changes, sw.checked, box.contains(document.activeElement)], [1, 1, true, true], `${label}: enabled: the button clicks, the switch toggles and fires change, focus goes in`);
    // Disabled.
    if (how === 'own') box.disabled = true; else fs.disabled = true;
    await soon();
    eq([box.isDisabled, button.hasAttribute('inert'), sw.hasAttribute('inert'), textOf(box).hasAttribute('inert')], [true, true, true, false], `${label}: disabled: the nested controls are inert, the text part is not`);
    seen.clicks = 0; seen.changes = 0;
    const checked = sw.checked;
    await press();
    eq([seen.clicks, seen.changes, sw.checked === checked, box.contains(document.activeElement), box.matches(':focus-within')], [0, 0, true, false, false], `${label}: a press on each nested control does nothing, focuses nothing, draws no ring`);
    at('#before').focus();
    await drive([{ press: 'Tab' }]);
    eq([document.activeElement === at('#after'), box.matches(':focus-within')], [true, false], `${label}: Tab from before the box lands after it`);
    await drive([{ press: 'Shift+Tab' }]);
    eq([document.activeElement === at('#before'), box.matches(':focus-within')], [true, false], `${label}: and Shift+Tab lands before it`);
    // Enabled again.
    if (how === 'own') box.disabled = false; else fs.disabled = false;
    await soon();
    eq([button.hasAttribute('inert'), sw.hasAttribute('inert')], [false, false], `${label}: enabled again: the kit's inert is gone`);
    await press();
    eq([seen.clicks, seen.changes, sw.checked === checked, box.contains(document.activeElement)], [1, 1, false, true], `${label}: and the same presses work`);
  }
  // Tab and the attribute, for each of the three (a textarea has no geometry to press here).
  for (const [tag] of TEXTS) {
    const root = await mount(`<div><input id="before" aria-label="before"><${tag} id="x" aria-label="x" disabled><span data-part="text"></span><ui-button id="b" size="sm">Go</ui-button></${tag}><input id="after" aria-label="after"></div>`);
    const box = root.querySelector('#x'), button = root.querySelector('#b');
    root.querySelector('#before').focus();
    box.disabled = false;
    await soon();
    eq([button.hasAttribute('inert'), box.isDisabled], [false, false], `${tag}: first: enabled, nothing inert`);
    box.disabled = true;
    await soon();
    eq([button.hasAttribute('inert')], [true], `${tag}: disabled: inert`);
    root.querySelector('#before').focus();
    await drive([{ press: 'Tab' }]);
    eq(document.activeElement === root.querySelector('#after'), true, `${tag}: Tab skips the box`);
  }
  // An author's own inert survives a disable and enable cycle; a child added while disabled is inert, and works after enabling.
  const root = await mount('<div class="scope" style="font-size:14px;width:420px"><ui-input id="x" aria-label="x"><span data-part="text"></span><ui-button id="own" inert size="sm">A</ui-button><ui-button id="plain" size="sm">B</ui-button></ui-input></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = root.querySelector('#x'), own = root.querySelector('#own'), plain = root.querySelector('#plain');
  eq([own.hasAttribute('inert'), plain.hasAttribute('inert')], [true, false], 'first: the author\'s inert, and a child without');
  box.disabled = true;
  await soon();
  eq([own.hasAttribute('inert'), plain.hasAttribute('inert')], [true, true], 'disabled: both inert');
  const late = document.createElement('ui-button');
  late.id = 'late'; late.textContent = 'C'; late.size = 'sm';
  box.append(late);
  await soon();
  eq(late.hasAttribute('inert'), true, 'a child added while disabled is inert');
  box.disabled = false;
  await soon();
  eq([own.hasAttribute('inert'), plain.hasAttribute('inert'), late.hasAttribute('inert')], [true, false, false], 'enabled: only the kit\'s own inert goes; the author\'s stays');
  let clicks = 0;
  late.addEventListener('click', () => clicks++);
  await drive([{ click: spot(late) }]);
  eq(clicks, 1, 'the child added while disabled works after enabling');
  // A child that leaves the box while it is disabled is not left inert.
  box.disabled = true;
  await soon();
  eq(plain.hasAttribute('inert'), true, 'disabled again: inert');
  root.append(plain);
  await soon();
  eq(plain.hasAttribute('inert'), false, 'a child that left the box loses the kit\'s inert');
});

await test('ui-input, ui-number, ui-textarea: labels follow a for that is changed, an id that is renamed, and an aria-labelledby on the element wins', async () => {
  for (const [tag, role] of TEXTS) {
    const root = await mount(`<div><label id="l">Late</label><span id="other">Other</span><${tag} id="x"></${tag}></div>`);
    const box = root.querySelector('#x'), part = textOf(box), l = root.querySelector('#l');
    eq([part.getAttribute('role'), part.hasAttribute('aria-labelledby')], [role, false], `${tag}: first: a label that points nowhere names nothing`);
    l.setAttribute('for', 'x');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: its for is pointed at the control, later: named`);
    l.setAttribute('for', 'elsewhere');
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: pointed away: unnamed`);
    l.setAttribute('for', 'x');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: pointed back: named`);
    box.id = 'y';
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: the control is renamed: unnamed`);
    box.id = 'x';
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: and renamed back: named`);
    box.setAttribute('aria-labelledby', 'other');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'other', `${tag}: an aria-labelledby on the element wins over a label`);
    box.removeAttribute('aria-labelledby');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'l', `${tag}: and the label names it again when that goes`);
  }
});

await test('ui-input, ui-number, ui-textarea: a control moved to a shadow root in one task follows the labels there, and the ones it left no more', async () => {
  for (const [tag] of TEXTS) {
    const root = await mount(`<div><label id="dl" for="x">Doc</label><${tag} id="x"></${tag}></div>`);
    const box = root.querySelector('#x'), part = textOf(box);
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'dl', `${tag}: first: named by the label in the document`);
    const host = root.appendChild(document.createElement('div'));
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<label id="sl" for="x">Shadow</label>';
    shadow.append(box);
    await soon();
    eq([box.getRootNode() === shadow, part.getAttribute('aria-labelledby')], [true, 'sl'], `${tag}: moved: named by the label in the shadow root`);
    shadow.getElementById('sl').remove();
    await soon();
    eq(part.hasAttribute('aria-labelledby'), false, `${tag}: that label goes: unnamed, not left with a stale name`);
    root.querySelector('#dl').remove();
    shadow.prepend(Object.assign(document.createElement('label'), { id: 'sl2', textContent: 'Again' }));
    shadow.getElementById('sl2').setAttribute('for', 'x');
    await soon();
    eq(part.getAttribute('aria-labelledby'), 'sl2', `${tag}: a label added there names it`);
  }
});

await test('ui-input, ui-number, ui-textarea: a page rule `:focus-visible { outline }` outside any layer gives the text part no ring of its own; the control draws the one ring', async () => {
  const rule = document.head.appendChild(document.createElement('style'));
  rule.textContent = ':focus-visible { outline: 2px solid red; outline-offset: 2px; }';
  try {
    const f = await form('<ui-input aria-label="a"></ui-input><ui-number aria-label="b"></ui-number><ui-textarea aria-label="c"></ui-textarea>');
    await settled();
    const rows = [];
    for (const box of f.children) {
      box.focus();
      await drive([{ press: 'Shift+Tab' }, { press: 'Tab' }]);
      await settled();
      const part = textOf(box), p = getComputedStyle(part), h = getComputedStyle(box);
      rows.push([box.localName, document.activeElement === part, part.matches(':focus-visible'), p.outlineStyle, h.outlineStyle, h.outlineWidth]);
    }
    eq(rows.map((r) => r.slice(0, 4)), [['ui-input', true, true, 'none'], ['ui-number', true, true, 'none'], ['ui-textarea', true, true, 'none']], 'keyboard focus is in the text part, which draws no outline whatever the page says');
    eq(rows.map((r) => [r[4], r[5]]), [['solid', '2px'], ['solid', '2px'], ['solid', '2px']], 'the control draws its own ring');
  } finally { rule.remove(); }
});

// L-089: the seam between the value and the text (textFor, valueFor). The default is the identity, so every text control reads and writes as before;
// a subclass that overrides the pair shows one thing and holds another. t-upper shows its value in capitals and gives the lower case of its text.
class TUpper extends UITextElement {
  static parts = { text: { tag: 'span', at: 'end', attrs: { role: 'textbox' } } };
  textFor(value) { return value.toUpperCase(); }
  valueFor(text) { return text.toLowerCase(); }
}
define('t-upper', TUpper);

await test('UITextElement: the default seam is the identity: the part shows the value as written, typing gives the text as the value', async () => {
  const f = await mount('<form><t-text name="n" value="Ab"></t-text></form>');
  const el = f.firstElementChild, part = textPart(el);
  eq([el.textFor('Ab c'), el.valueFor('Ab c'), el.textFor(''), el.valueFor('')], ['Ab c', 'Ab c', '', ''], 'both are the identity');
  eq([el.value, part.textContent, new FormData(f).get('n')], ['Ab', 'Ab', 'Ab'], 'the attribute: value, text and form value are one');
  const seen = [];
  el.addEventListener('beforechange', (e) => seen.push(e.detail.value));
  await typed(el, 'Cd');
  eq([el.value, part.textContent, seen], ['AbCd', 'AbCd', ['AbC', 'AbCd']], 'typing: the value is the text, in the detail too');
  el.value = 'xY';
  await settled();
  eq([part.textContent, new FormData(f).get('n')], ['xY', 'xY'], 'a write shows as written');
  f.reset();
  await settled();
  eq([el.value, part.textContent], ['Ab', 'Ab'], 'a reset');
});

await test('UITextElement: a subclass seam: the part shows textFor(value), typing proposes valueFor(text), and the form, the detail and the events carry the value', async () => {
  const f = await mount('<form><t-upper name="n" value="ab"></t-upper></form>');
  const el = f.firstElementChild, part = textPart(el);
  eq([el.value, part.textContent, new FormData(f).get('n')], ['ab', 'AB', 'ab'], 'the attribute: the value, shown as its text; the form gets the value');
  const seen = [], inputs = [];
  el.addEventListener('beforechange', (e) => seen.push([e.detail.value, e.detail.previous]));
  el.addEventListener('input', () => inputs.push(el.value));
  await typed(el, 'c');
  eq([el.value, part.textContent, seen, inputs, new FormData(f).get('n')], ['abc', 'ABc', [['abc', 'ab']], ['abc'], 'abc'], 'typed: the value is valueFor(text); the part keeps what was typed, since it gives that value');
  await typed(el, 'C');
  eq([el.value, part.textContent, seen.length, inputs], ['abcc', 'ABcC', 2, ['abc', 'abcc']], 'each new value is proposed once');
  el.value = 'xy';
  await settled();
  eq([part.textContent, new FormData(f).get('n')], ['XY', 'xy'], 'a page write shows textFor(value)');
  el.addEventListener('beforechange', (e) => e.preventDefault(), { once: true });
  await typed(el, 'z');
  eq([el.value, part.textContent], ['xy', 'XY'], 'a refused edit puts textFor(value) back');
  eq(el.setValue('q'), true, 'setValue');
  await settled();
  eq([el.value, part.textContent, seen.at(-1)], ['q', 'Q', ['q', 'xy']], 'setValue proposes the value as given, and the part shows its text');
  f.reset();
  await settled();
  eq([el.value, part.textContent], ['ab', 'AB'], 'a reset returns to the attribute, shown as its text');
  el.formStateRestoreCallback('pq');
  await settled();
  eq([el.value, part.textContent], ['pq', 'PQ'], 'a restored value is shown as its text');
});

// L-093: the composition's end reads the part through valueFor, as an input does: a subclass that shows one thing and holds another keeps its value.
await test('UITextElement: a composition ends on valueFor(text): the composed text gives the value through the seam', async () => {
  const f = await mount('<form><t-upper name="n" value="ab"></t-upper></form>');
  const el = f.firstElementChild, part = textPart(el);
  el.focus();
  part.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  part.textContent = 'ABC';
  part.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await settled();
  eq([el.value, new FormData(f).get('n')], ['abc', 'abc'], 'the composed ABC is the value abc, not the shown text');
});

// L-093, D86: a single-line control's empty start is the host's ::before, H / 2 wide; a press there puts the caret at the start, a press in its
// empty end at the end, as a native input's padding does, focused or not, and under rtl the start is on the right. A press on an icon before
// the text is the start; a press above the text, in its span, lands where pressed.
const caretIn = (part) => { const s = getSelection(); if (!s.rangeCount || !part.contains(s.anchorNode)) return null; const r = document.createRange(); r.selectNodeContents(part); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString().length; };
await test('ui-input, ui-number, ui-combobox, ui-date-picker: a press in the empty start puts the caret at the start, in the empty end at the end', async () => {
  const rows = [['ui-input', 'Hello world', true], ['ui-number', '12345', true], ['ui-combobox', 'Bern', false], ['ui-date-picker', '2026-01-02', false]];
  for (const dir of ['ltr', 'rtl']) {
    for (const [tag, value, end] of rows) {
      const root = await mount(`<div class="scope" dir="${dir}" style="font-size:14px;width:320px;padding:20px"><${tag} aria-label="x" value="${value}"></${tag}><button>out</button></div>`);
      await soon(); await new Promise((r) => requestAnimationFrame(r));
      const el = root.firstElementChild, part = textPart(el), b = el.getBoundingClientRect(), y = b.top + b.height / 2;
      const length = part.textContent.length, rtl = dir === 'rtl';
      const startX = rtl ? b.right - 4 : b.left + 4, endX = rtl ? b.left + 4 : b.right - 4;
      document.activeElement?.blur?.();
      await drive([{ click: [startX, y] }]);
      await soon();
      eq([document.activeElement === part, caretIn(part)], [true, 0], `${dir} ${tag}: unfocused, a press in the empty start puts the caret at the start`);
      if (end) {
        await drive([{ click: [endX, y] }]);
        await soon();
        eq(caretIn(part), length, `${dir} ${tag}: focused, a press in the empty end puts it at the end`);
        await drive([{ click: [startX, y] }]);
        await soon();
        eq(caretIn(part), 0, `${dir} ${tag}: focused, a press in the empty start puts it back at the start`);
      }
      el.remove();
    }
  }
  const root = await mount('<div class="scope" style="font-size:14px;width:320px;padding:20px"><ui-input aria-label="x" value="Hello world"><ui-icon name="user"></ui-icon></ui-input></div>');
  await soon(); await new Promise((r) => requestAnimationFrame(r));
  const el = root.firstElementChild, part = textPart(el), icon = el.querySelector('ui-icon').getBoundingClientRect(), b = el.getBoundingClientRect();
  document.activeElement?.blur?.();
  await drive([{ click: [icon.left + icon.width / 2, icon.top + icon.height / 2] }]);
  await soon();
  eq([document.activeElement === part, caretIn(part)], [true, 0], 'a press on an icon before the text puts the caret at the start');
  const r = document.createRange(); r.setStart(part.firstChild, 5); r.collapse(true);
  const at = r.getClientRects()[0] ?? r.getBoundingClientRect();
  eq(b.top + 2 < part.getBoundingClientRect().top, true, 'first: the box is taller than the text part, so a press near its top is on the box');
  await drive([{ click: [at.left, b.top + 2] }]);
  await soon();
  eq(caretIn(part), 5, 'a press above the text, in its span, puts the caret under the press');
  const n = (await mount('<div class="scope" style="font-size:14px;width:320px;padding:20px"><ui-number aria-label="n" unit="kg" value="12345"></ui-number></div>')).firstElementChild;
  await soon(); await new Promise((r) => requestAnimationFrame(r));
  const unit = n.querySelector(':scope > [data-part="unit"]').getBoundingClientRect();
  document.activeElement?.blur?.();
  await drive([{ click: [unit.left + unit.width / 2, unit.top + unit.height / 2] }]);
  await soon();
  eq([document.activeElement === textPart(n), caretIn(textPart(n))], [true, 0], 'a press on a number\'s unit, before the text, puts the caret at the start');
});

// L-095: the review's mutation of `part.scrollLeft = 0` in caretFromPress left every test green: none scrolled the text before the press.
await test('ui-input: a text wider than its box, scrolled to its end by typing, scrolls back to its start when a press in the empty start puts the caret there, ltr and rtl', async () => {
  for (const dir of ['ltr', 'rtl']) {
    const root = await mount(`<div class="scope" dir="${dir}" style="font-size:14px;width:320px;padding:20px"><ui-input aria-label="x" style="width:160px"></ui-input></div>`);
    await soon(); await new Promise((r) => requestAnimationFrame(r));
    const el = root.firstElementChild, part = textPart(el), b = el.getBoundingClientRect(), rtl = dir === 'rtl';
    part.focus();
    // Typed, not a script's selection or End (Firefox on macOS does not move the caret for End): the engine scrolls the caret into view itself.
    // Under rtl in Hebrew, so the text's own start is the box's start (a Latin run in an rtl box shows its end at the start edge).
    await drive([{ type: (rtl ? 'שלום ' : 'word ').repeat(12).trim() }]);
    for (let n = 0; n < 60 && part.scrollLeft === 0; n++) await new Promise((r) => requestAnimationFrame(r));
    eq([document.activeElement === part, caretIn(part), part.scrollLeft !== 0], [true, part.textContent.length, true], `${dir}: first: focused, the caret at the end, the text scrolled`);
    await drive([{ click: [rtl ? b.right - 4 : b.left + 4, b.top + b.height / 2] }]);
    await soon();
    for (let n = 0; n < 3; n++) await new Promise((r) => requestAnimationFrame(r));
    eq([document.activeElement === part, caretIn(part), part.scrollLeft], [true, 0, 0], `${dir}: a press in the empty start puts the caret at the start, and the text scrolls back to its start`);
    el.remove();
  }
});
