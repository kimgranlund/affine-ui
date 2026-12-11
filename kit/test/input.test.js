import '../components/icon/icon.define.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, px, soon, drive, form, data, key, color, textOf, press, textPart, typed, changesOn, userInvalid } from './harness.js';

await test('ui-input: the element is the form control and the text part its textbox; the box follows its state and a press focuses the text', async () => {
  const f = await form('<fieldset><ui-input name="email" type="email" required value="a@b.co" aria-label="Email"></ui-input></fieldset>');
  await settled();
  const box = f.querySelector('ui-input'), part = box.querySelector(':scope > [data-part="text"]');
  eq([data(f), f.checkValidity(), box.children.length, box.lastElementChild === part, part.getAttribute('role'), part.getAttribute('aria-label'), part.textContent, box.querySelector('input, textarea, select'), box.internals.role], [{ email: 'a@b.co' }, true, 1, true, 'textbox', 'Email', 'a@b.co', null, null], 'first: one text part at the end, the textbox, named from the element, and no native control');
  box.value = 'nope';
  await settled();
  eq([data(f), box.validity.typeMismatch, f.checkValidity(), getComputedStyle(box).borderTopColor === 'rgba(0, 0, 0, 0)', part.textContent], [{ email: 'nope' }, true, false, true, 'nope'], 'an invalid value, not yet shown');
  f.requestSubmit();
  await settled();
  eq([box.matches(':state(user-invalid)'), getComputedStyle(box).borderTopColor === color('var(--color-critical)'), part.getAttribute('aria-invalid')], [true, true, 'true'], 'shown after a failed submit');
  f.reset();
  await settled();
  eq([box.value, box.matches(':state(user-invalid)'), getComputedStyle(box).borderTopColor === 'rgba(0, 0, 0, 0)', part.getAttribute('aria-invalid')], ['a@b.co', false, true, null], 'reset');
  part.blur();
  eq(document.activeElement === part, false, 'the text starts unfocused');
  box.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  eq(document.activeElement === part, true, 'a press on the box focuses the text');
  part.blur();
  const press = box.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  eq([press, document.activeElement === part], [false, true], 'the press is taken over, so the browser does not move the focus off again');
  f.querySelector('fieldset').disabled = true;
  await settled();
  eq([box.matches(':state(disabled)'), getComputedStyle(box).opacity, data(f), part.getAttribute('contenteditable'), part.tabIndex], [true, '0.45', {}, 'false', -1], 'fieldset disabled');
});

await test('ui-input: types: typeMismatch, pattern and the inputmode each type sets; an author\'s inputmode wins', async () => {
  const f = await form('<ui-input id="e" type="email" name="e" value="x"></ui-input><ui-input id="u" type="url" name="u" value="nope"></ui-input><ui-input id="t" type="tel" name="t"></ui-input><ui-input id="s" type="search" name="s"></ui-input><ui-input id="p" name="p" pattern="[a-z]{3}" value="ab"></ui-input><ui-input id="m" type="email" inputmode="text" name="m"></ui-input>');
  await soon();
  const q = (id) => f.querySelector(id), part = (id) => q(id).querySelector(':scope > [data-part="text"]');
  const modes = ['#e', '#u', '#t', '#s', '#p', '#m'].map((id) => part(id).getAttribute('inputmode'));
  eq(modes, ['email', 'url', 'tel', 'search', null, 'text'], 'the inputmode each type sets, and the author\'s own');
  eq(['#e', '#u', '#t', '#s', '#p', '#m'].map((id) => part(id).getAttribute('spellcheck')), ['false', 'false', 'false', null, null, 'false'], 'spell checking is off where a native input has it off');
  eq([q('#e').validity.typeMismatch, q('#u').validity.typeMismatch, q('#p').validity.patternMismatch, q('#t').validity.valid, q('#m').validity.valid], [true, true, true, true, true], 'mismatches, and an empty value is fine');
  q('#e').value = 'a@b.co'; q('#u').value = 'https://example.com/a'; q('#p').value = 'abc';
  eq([q('#e').validity.valid, q('#u').validity.valid, q('#p').validity.valid], [true, true, true], 'valid values');
  q('#p').value = 'abcd';
  eq([q('#p').validity.patternMismatch, q('#p').validationMessage.length > 0], [true, true], 'the pattern must match the whole value');
  q('#e').value = 'a@b'; q('#e').type = 'text';
  await soon();
  eq([q('#e').validity.valid, part('#e').getAttribute('inputmode'), part('#e').getAttribute('spellcheck'), q('#e').hasAttribute('inputmode')], [true, null, null, false], 'a type changed later: no more mismatch, no more hint, and the element carries no attribute for it');
  q('#m').removeAttribute('inputmode');
  await soon();
  eq(part('#m').getAttribute('inputmode'), 'email', 'when the author\'s inputmode goes, the type\'s returns');
});

await test('ui-input: long text scrolls to keep the caret in the box', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:200px"><ui-input id="a" aria-label="long"></ui-input></div>');
  await settled();
  const box = row.querySelector('#a'), part = box.querySelector(':scope > [data-part="text"]');
  eq([part.scrollLeft, box.getBoundingClientRect().width, part.scrollWidth <= part.clientWidth], [0, 200, true], 'first: empty, nothing to scroll, the box is the width it was given');
  box.focus();
  await drive([{ type: 'abcdefghij'.repeat(8) }]);
  // Firefox scrolls the caret into view in a task after the input, not with it: wait for the scroll, at most 60 frames, before reading it.
  for (let n = 0; n < 60 && part.scrollLeft === 0; n++) await new Promise((r) => requestAnimationFrame(r));
  eq([box.value.length, part.scrollLeft > 0, box.getBoundingClientRect().width, part.scrollWidth > part.clientWidth], [80, true, 200, true], 'the text scrolls inside the box; the box does not grow');
  box.querySelector(':scope > [data-part="text"]').blur();
  await settled();
  eq([part.scrollLeft, document.activeElement === part], [0, false], 'on blur the text returns to its start, as a native input does');
});

await test('ui-input: a trailing kbd and a nested button sit after an author-written text part', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;width:300px"><ui-input id="a" placeholder="Search"><ui-icon name="user"></ui-icon><span data-part="text"></span><kbd id="k">⌘S</kbd></ui-input><ui-input id="b" value="x"><span data-part="text"></span><ui-button size="sm" id="n">Copy</ui-button></ui-input><ui-input id="c"><span id="aff">http://</span></ui-input></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const q = (sel) => row.querySelector(sel), r2 = (v) => Math.round(v * 100) / 100, rect = (el) => el.getBoundingClientRect();
  const a = q('#a'), b = q('#b'), c = q('#c');
  const part = (box) => box.querySelector(':scope > [data-part="text"]');
  eq([[...a.children].map((el) => el.localName), [...b.children].map((el) => el.localName), [...c.children].map((el) => el.localName), a.querySelectorAll('[data-created]').length, b.querySelectorAll('[data-created]').length], [['ui-icon', 'span', 'kbd'], ['span', 'ui-button'], ['span', 'span'], 0, 0], 'the author\'s part stays where it was written; a missing one is created at the end');
  eq([rect(part(a)).right <= rect(q('#k')).left, rect(q('#k')).height, r2(rect(a).right - rect(q('#k')).right), part(a).getAttribute('role'), a.querySelectorAll('[data-part="text"]').length], [true, 20, 5, 'textbox', 1], 'a key hint after the text: nested height, one margin from the end');
  const shown = (box) => getComputedStyle(part(box), '::before');
  eq([shown(a).content.startsWith('"Search"'), shown(a).content.endsWith('/ ""'), shown(a).color === color('var(--color-faint)'), shown(b).content], [true, true, true, 'none'], 'the placeholder is drawn, faint, while empty, and not once there is a value');
  const n = q('#n');
  eq([rect(n).height, r2(rect(n).top - rect(b).top), r2(rect(b).bottom - rect(n).bottom), r2(rect(b).right - rect(n).right), r2(rect(part(b)).left - rect(b).left + px(part(b), 'paddingLeft'))], [20, 5, 5, 5, 10], 'a nested button with text is one margin from top, bottom and end; the empty start is two margins, so the text starts at 2M (D112)');
  { const range = document.createRange(); range.selectNodeContents([...n.childNodes].find((x) => x.nodeType === 3)); const tr = range.getBoundingClientRect();
    eq([r2(tr.left - rect(n).left), r2(rect(n).right - tr.right), r2(rect(n).width - tr.width)], [10, 10, 20], 'the nested button is cells too (L-114): its label starts and ends half its height (S / 2) from its edge, with no padding'); }
  eq([rect(part(c)).left >= rect(q('#aff')).right && rect(q('#aff')).left > rect(c).left, r2(rect(q('#aff')).left - rect(c).left + px(q('#aff'), 'paddingLeft')), part(c).getAttribute('role')], [true, 5, 'textbox'], 'a leading text affix is a cell, its text one margin in (D85: content and a margin each side, wider than a square here), and the created part follows it');
});

await test('ui-input: an email or a URL is submitted without the spaces around it; text keeps them, and the value stays as typed', async () => {
  const f = await form('<ui-input name="e" type="email" value="  a@b.co  "></ui-input><ui-input name="u" type="url" value="  https://a.co/  "></ui-input><ui-input name="t" value="  keep  "></ui-input>');
  await soon();
  const [e, u, t] = f.querySelectorAll('ui-input');
  eq([data(f), f.checkValidity(), e.value, textOf(e).textContent], [{ e: 'a@b.co', u: 'https://a.co/', t: '  keep  ' }, true, '  a@b.co  ', '  a@b.co  '], 'trimmed for email and url only; the value and the text are as written');
  e.type = 'text'; u.type = 'text';
  await soon();
  eq(data(f), { e: '  a@b.co  ', u: '  https://a.co/  ', t: '  keep  ' }, 'as text, the spaces are submitted');
  t.type = 'email';
  await soon();
  eq(data(f).t, 'keep', 'and trimmed once it is an email');
});

await test('ui-input: an author-written text part keeps its own inputmode and spellcheck, and the element\'s still win', async () => {
  const f = await form('<ui-input id="a" type="email"><span data-part="text" inputmode="numeric" spellcheck="true"></span></ui-input><ui-input id="b" type="email"></ui-input>');
  await soon();
  const a = f.querySelector('#a'), b = f.querySelector('#b');
  eq([textOf(b).getAttribute('inputmode'), textOf(b).getAttribute('spellcheck'), textOf(a).getAttribute('inputmode'), textOf(a).getAttribute('spellcheck')], ['email', 'false', 'numeric', 'true'], 'a created part gets the type\'s; the author\'s part keeps its own');
  a.type = 'url';
  await soon();
  eq([textOf(a).getAttribute('inputmode'), textOf(a).getAttribute('spellcheck')], ['numeric', 'true'], 'a later type change leaves them');
  a.setAttribute('inputmode', 'tel');
  await soon();
  eq(textOf(a).getAttribute('inputmode'), 'tel', 'the element\'s own wins');
  a.removeAttribute('inputmode');
  await soon();
  eq(textOf(a).getAttribute('inputmode'), 'url', 'and when it goes the type\'s returns');
});

await test('ui-input: change at a commit depends on whether the user edited, not on who wrote last: a formatter, a script write after typing, a reset, a deleted character', async () => {
  // A page listener rewrites the value during the user's edit: one change, marked invalid, the value as the page wrote it.
  for (const [attrs, format] of [['pattern="[A-Z]{3}"', (v) => v.toUpperCase()], ['type="email"', (v) => v.toUpperCase()]]) {
    const f = await form(`<ui-input id="a" name="n" ${attrs}></ui-input>`);
    const el = f.querySelector('#a'), log = changesOn(el);
    eq([log.length, userInvalid(el), el.value], [0, false, ''], `${attrs}: first: quiet`);
    el.addEventListener('input', () => { el.value = format(el.value); });
    await typed(el, 'ab');
    eq([log.length, userInvalid(el), el.value], [0, false, 'AB'], `${attrs}: typed and reformatted, still quiet before the commit`);
    textPart(el).blur();
    await settled();
    eq([log, userInvalid(el), el.value, textPart(el).textContent, textPart(el).getAttribute('aria-invalid')], [['AB'], true, 'AB', 'AB', 'true'], `${attrs}: blur: one change, marked invalid, the value as the page wrote it`);
  }
  // Type, then a script write, then blur: the user did edit.
  const w = await form('<ui-input id="a" name="n" required></ui-input>');
  const el = w.querySelector('#a'), log = changesOn(el);
  await typed(el, 'x');
  eq(log.length, 0, 'typed: no change yet');
  el.value = 'other';
  await settled();
  eq(log.length, 0, 'a script write after typing: still none before the commit');
  textPart(el).blur();
  eq([log, el.value], [['other'], 'other'], 'blur: one change, with the page\'s value');
  // A script write alone: no change, nothing marked (the earlier finding; it stays fixed).
  const alone = await form('<ui-input id="a" name="n" pattern="[A-Z]{3}"></ui-input>');
  const a = alone.querySelector('#a'), aLog = changesOn(a);
  eq([aLog.length, userInvalid(a)], [0, false], 'a script write alone: first: quiet');
  a.focus();
  a.value = 'q';
  await settled();
  textPart(a).blur();
  await settled();
  eq([aLog.length, userInvalid(a), a.validity.patternMismatch], [0, false, true], 'a script write alone then blur: no change, not marked');
  // A reset forgets the user's edits.
  const reset = await form('<ui-input id="a" name="n" required></ui-input>');
  const r = reset.querySelector('#a'), rLog = changesOn(r);
  await typed(r, 'x');
  reset.reset();
  await settled();
  eq([r.value, rLog.length, userInvalid(r)], ['', 0, false], 'a reset after typing: quiet');
  textPart(r).blur();
  await settled();
  eq([rLog.length, userInvalid(r)], [0, false], 'blur after the reset: no change, not marked');
  // Type a character and delete it: no change (the value is what it was), and the field is marked (it is required and empty), as natively.
  const del = await form('<ui-input id="a" name="n" required></ui-input>');
  const d = del.querySelector('#a'), dLog = changesOn(d);
  await typed(d, 'a');
  await drive([{ press: 'Backspace' }]);
  await settled();
  eq([d.value, userInvalid(d)], ['', false], 'typed and deleted: quiet before the commit');
  textPart(d).blur();
  await settled();
  eq([dLog.length, userInvalid(d)], [0, true], 'blur: no change, marked');
  // A page write back to the value at focus, after typing: the value is what it was, so no change (Chromium and Firefox).
  const back = await form('<ui-input id="a" name="n" value="v"></ui-input>');
  const b = back.querySelector('#a'), bLog = changesOn(b);
  await typed(b, 'a');
  b.value = 'v';
  await settled();
  textPart(b).blur();
  eq([bLog.length, b.value], [0, 'v'], 'typed, then written back to the value it had: no change');
  // A write before the first edit is the new baseline: write q, type a, delete it: none (Chromium; Firefox fires one).
  const base = await form('<ui-input id="a" name="n"></ui-input>');
  const q = base.querySelector('#a'), qLog = changesOn(q);
  q.focus();
  q.value = 'q';
  await settled();
  await drive([{ type: 'a' }, { press: 'Backspace' }]);
  await settled();
  textPart(q).blur();
  eq([qLog.length, q.value], [0, 'q'], 'write, type, delete: no change');
  // A second commit with no edit between fires nothing.
  const twice = await form('<ui-input id="a" name="n"></ui-input>');
  const t2 = twice.querySelector('#a'), t2Log = changesOn(t2);
  await typed(t2, 'x');
  textPart(t2).blur();
  t2.focus(); textPart(t2).blur();
  eq(t2Log.length, 1, 'a second blur with no edit fires no second change');
  // ui-number: a step is its own commit, and blur adds none.
  const n = await form('<ui-number id="a" name="n" step="1"></ui-number>');
  const num = n.querySelector('#a'), nLog = changesOn(num);
  await typed(num, '5');
  await drive([{ press: 'ArrowUp' }]);
  await settled();
  eq([num.value, nLog.length], ['6', 1], 'a step fires its own change');
  textPart(num).blur();
  eq(nLog.length, 1, 'blur adds none');
});

await test('ui-input: a label for the text control, and a press on its label, put the focus in the part and not on the element, and Tab stops there once', async () => {
  const root = await mount('<div class="scope" style="font-size:14px;width:300px"><input id="before" aria-label="before"><label id="l" for="x">Name</label><ui-input id="x"></ui-input><input id="after" aria-label="after"></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = root.querySelector('#x'), part = textOf(box), lab = root.querySelector('#l').getBoundingClientRect();
  eq([document.activeElement === part, box.matches(':focus-within')], [false, false], 'first: nothing focused');
  await drive([{ click: [lab.left + lab.width / 2, lab.top + lab.height / 2] }]);
  eq([document.activeElement === part, document.activeElement === box, box.matches(':focus'), box.matches(':focus-within')], [true, false, false, true], 'a click on the label focuses the part, not the element, and the ring is on the box');
  part.blur();
  root.querySelector('#before').focus();
  const stops = [];
  for (let i = 0; i < 2; i++) { await drive([{ press: 'Tab' }]); stops.push(document.activeElement === part ? 'part' : document.activeElement === box ? 'box' : document.activeElement.id); }
  eq(stops, ['part', 'after'], 'Tab lands on the part once, then leaves');
});

await test('ui-input: one observer on the document serves every text control in it, and goes with the last', async () => {
  await soon();   // the previous test's controls are torn down a microtask after they leave
  const Real = window.MutationObserver, live = new Set(), made = [];
  window.MutationObserver = class extends Real {
    observe(target, options) { if (target === document && options?.subtree) { made.push(this); live.add(this); } return super.observe(target, options); }
    disconnect() { live.delete(this); return super.disconnect(); }
  };
  try {
    eq([made.length, live.size], [0, 0], 'first: none');
    const root = await mount(`<div>${Array.from({ length: 100 }, (_, i) => `<label for="c${i}" id="l${i}" hidden>L${i}</label><ui-input id="c${i}"></ui-input>`).join('')}</div>`);
    await soon();
    eq([root.querySelectorAll('ui-input').length, made.length, live.size], [100, 1, 1], '100 controls, one observer on the document');
    const noise = document.body.appendChild(document.createElement('div'));
    for (let i = 0; i < 200; i++) { noise.append(document.createElement('p')); await Promise.resolve(); if (i % 2) noise.firstChild.remove(); }
    noise.remove();
    await soon();
    eq([made.length, live.size], [1, 1], 'after 200 unrelated mutations, still one');
    eq([textOf(root.querySelector('#c7')).getAttribute('aria-labelledby'), textOf(root.querySelector('#c99')).getAttribute('aria-labelledby')], ['l7', 'l99'], 'each control is still named by its own label');
    root.querySelector('#l7').remove();
    await soon();
    eq([textOf(root.querySelector('#c7')).hasAttribute('aria-labelledby'), textOf(root.querySelector('#c8')).getAttribute('aria-labelledby')], [false, 'l8'], 'a label that goes unnames only its control');
    root.remove();
    await soon();
    eq(live.size, 0, 'with the last control gone the observer is dropped');
  } finally { window.MutationObserver = Real; }
});

await test('ui-input: a label added is followed by the time settled resolves, not before', async () => {
  const box = await mount('<div><ui-input id="named"></ui-input></div>');
  const part = box.querySelector('#named > [data-part="text"]');
  eq(part.hasAttribute('aria-labelledby'), false, 'first: no label');
  const early = box.querySelector('#named').settled;
  const label = document.createElement('label'); label.htmlFor = 'named'; label.textContent = 'Name';
  box.prepend(label);
  eq(part.hasAttribute('aria-labelledby'), false, 'before the await the part is not named');
  await early;
  eq(part.getAttribute('aria-labelledby') === label.id && label.id !== '', true, 'after the await it is named by the label');
});

// L-039: a nested switch or checkbox keeps the default, md ("Medium (default is respected)"); sm still fits, and lg fills the slot.
await test('ui-input: a nested ui-switch or ui-checkbox fits the input at 10, 14 and 22px: the default (md) and sm centred in the slot, lg filling it', async () => {
  for (const F of [10, 14, 22]) {
    const S = 2 * F - 8, M = Math.max(F - 9, 1), H = 4 * F - 26, md = 1.5 * F - 4;
    for (const [tag, attr, m, inset] of [['ui-switch', '', md, (S - md) / 2], ['ui-switch', ' size="md"', md, (S - md) / 2], ['ui-switch', ' size="sm"', F, (S - F) / 2], ['ui-switch', ' size="lg"', S, 0],
      ['ui-checkbox', '', md, (S - md) / 2], ['ui-checkbox', ' size="sm"', F, (S - F) / 2], ['ui-checkbox', ' size="lg"', S, 0]]) {
      const box = await mount(`<div class="scope" style="font-size:${F}px;width:400px"><ui-input aria-label="Find" value="x"><span data-part="text"></span><${tag}${attr} checked aria-label="Match case"></${tag}></ui-input></div>`);
      const el = box.firstElementChild, mark = el.querySelector(`${tag} > [data-part]`), r = (e) => e.getBoundingClientRect(), r2 = (v) => Math.round(v * 100) / 100;
      eq([r2(r(el).height), r2(r(mark).height), r2(r(mark).width), r2(r(mark).top - r(el).top), r2(r(el).bottom - r(mark).bottom), r2(r(el).right - r(mark).right)],
        [H, r2(m), r2(tag === 'ui-switch' ? 2 * m - 4 : m), r2(M + inset), r2(M + inset), r2(M + inset)], `${F}px, ${tag}${attr || ' with no size'}: input height, the track's or box's height and width, and its distance from the top, bottom and end (a margin, then half of what it leaves of the slot)`);
    }
  }
});

// L-025: only the element's own change marks it: a nested control's bubbles past.
await test('ui-input: a nested control\'s change does not mark the box: a required empty input stays unmarked when its switch toggles, and its own commit marks it', async () => {
  const f = await form('<ui-input name="q" required aria-label="Find"><span data-part="text"></span><ui-switch size="sm" aria-label="Match case"></ui-switch></ui-input>');
  const q = f.querySelector('ui-input'), sw = q.querySelector('ui-switch');
  sw.click();
  await settled();
  eq([sw.checked, q.matches(':state(invalid)'), q.matches(':state(user-invalid)'), q.internals.ariaInvalid], [true, true, false, null], 'the switch toggled; the input is invalid and not marked');
  q.setValue('x'); q.clear();
  await settled();
  eq([q.matches(':state(user-invalid)'), q.internals.ariaInvalid], [true, 'true'], 'its own commit marks it');
});

// L-093, D85: an icon at either end is a cell H square from the outer edge, inside the border: H less two borders at the edge, before or after the text.
await test('ui-input: an icon written after the text is a cell as wide as one written before it, H − 2B (a square inside the border), at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26;
    const row = await mount(`<div class="scope" style="font-size:${F}px;width:300px"><ui-input id="s" aria-label="s"><ui-icon name="user"></ui-icon><span data-part="text"></span></ui-input><ui-input id="e" aria-label="e"><span data-part="text"></span><ui-icon name="user"></ui-icon></ui-input></div>`);
    await soon();
    const w = (id) => row.querySelector(`#${id} > ui-icon`).getBoundingClientRect().width;
    const box = row.querySelector('#e').getBoundingClientRect(), icon = row.querySelector('#e > ui-icon').getBoundingClientRect();
    eq([w('s'), w('e'), box.right - 1 - icon.right], [H - 2, H - 2, 0], `${F}px: the start icon and the end icon are each H − 2B wide, the end one flush with the border`);
  }
});

await test('ui-input: a leading icon is aria-hidden and adds nothing to the control\'s computed name, even inside the label that names it; a named icon stays exposed', async () => {
  const f = await form('<label id="l319-lab"><ui-icon name="envelope-simple"></ui-icon> Work email</label><ui-input id="a" aria-labelledby="l319-lab"><ui-icon name="envelope-simple"></ui-icon></ui-input><ui-input id="b" aria-label="Search"><ui-icon name="magnifying-glass" aria-label="Search icon"></ui-icon></ui-input>');
  await soon();
  const a = f.querySelector('#a'), b = f.querySelector('#b');
  const fromContent = (n) => (n.nodeType === 3 ? n.data : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' ? '' : n.getAttribute('aria-label') || [...n.childNodes].map(fromContent).join(''));
  const computedName = (el) => ((/** @type {any} */ (el)).computedName ?? (el.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean).map((id) => fromContent(document.getElementById(id))).join(' ') ?? '').replace(/\s+/g, ' ').trim() || el.getAttribute('aria-label');
  eq([a.querySelector('ui-icon').getAttribute('aria-hidden'), computedName(a.querySelector('[data-part="text"]') ?? a)], ['true', 'Work email'], 'hidden, and the name is the label\'s text with the icon in it adding nothing');
  eq(b.querySelector('ui-icon').hasAttribute('aria-hidden'), false, 'a named icon is exposed');
  b.querySelector('ui-icon').removeAttribute('aria-label');
  await soon();
  eq(b.querySelector('ui-icon').getAttribute('aria-hidden'), 'true', 'and hidden again once it has no name');
});
