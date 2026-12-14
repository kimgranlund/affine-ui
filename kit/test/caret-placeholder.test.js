// L-176: in an empty text control the caret sits at the start of the text, never after the placeholder (generated content: ::before of the part).
// A caret is not in the DOM and a collapsed range of an empty part has no rect, so the test puts a zero-width inline-block at the part's first position, which is
// where the first typed character goes, and reads where layout places it: after an inline ::before it is the placeholder's width past the start.
// Chromium and WebKit draw the caret there (read from painted pixels, L-176's result.md); Firefox's screenshots draw none, so it is held by this line alone.
// L-178: the placeholder keeps the place it had in the line (a float as wide as the part's content box, taking the text-align it inherits: a page's centre or end, the number's right) and shows its start when it is
// wider than its box; the suite has no screenshot, so the place is held as that box and that alignment, and the pictures are in the layer's shots. A textarea part the user erased keeps what the browser left (a phantom "\n", a lone <br>), so Undo still reaches what came before (L-179), with the caret put before it.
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
  if (name.includes('wraps')) continue;
  await test(`${name}: the placeholder is as wide as the part's content box (a short one too) and takes the text-align it inherits, in a narrow box too`, async () => {
    for (const [dir, align, width] of [['ltr', 'start', '24em'], ['ltr', 'center', '24em'], ['ltr', 'end', '24em'], ['rtl', 'center', '24em'], ['rtl', 'end', '24em'], ['ltr', 'start', '5em'], ['ltr', 'center', '5em'], ['rtl', 'start', '5em']]) {
      let part;
      for (const [kind, text] of [['a placeholder far wider than its box', 'A placeholder far wider than its box can ever show'], ['a short placeholder', 'Hi']]) {
        // a short one is where `inline-size: auto` would show: the float would shrink to its text and sit at the start, whatever the alignment
        const row = await mount(`<div class="scope" dir="${dir}" style="font-size:14px;width:${width};text-align:${align}">${markup.replace(/placeholder="[^"]*"/, `placeholder="${text}"`)}</div>`);
        await settled(); await new Promise((r) => requestAnimationFrame(r));
        part = textPart(row.querySelector('#c'));
        eq(placeholderBox(part), { float: true, width: 0, align: true, shape: true }, `${dir} ${align} ${width}, ${kind}: its box and its alignment`);
      }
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
      eq([box.value, box.matches(':state(empty)'), height()], ['', true, empty], `${at}: Backspace empties it, the box as tall as before`);
      eq(caretAt(part, 'ui-textarea'), [0, 0], `${at}: the caret at the start`);
      eq(getSelection().anchorNode === part && getSelection().anchorOffset === 0, true, `${at}: the selection is in the part, at its start (the first character goes on the first line)`);
      await drive([{ type: 'a' }]); await settled();
      eq(box.value, 'a', `${at}: the next character lands on line 1`);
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

// L-179: erasing a textarea by any path leaves what the browser left in the part (a phantom "\n" in Chromium and WebKit, a <br> in all three) and the caret before it.
await test('ui-textarea: after any erase the selection is a caret at the start of the part, on its first line, and the next character is the first', async () => {
  const PATHS = {
    'Enter, Backspace': ['Enter', 'Backspace'],
    'Enter, a, Backspace, Backspace': ['Enter', { type: 'a' }, 'Backspace', 'Backspace'],
    'ab, Backspace, Backspace': [{ type: 'ab' }, 'Backspace', 'Backspace'],
    'hello, Enter, Backspace, select all, Delete': [{ type: 'hello' }, 'Enter', 'Backspace', 'ControlOrMeta+A', 'Delete'],
    'hello, Enter, Backspace, select all, Cut': [{ type: 'hello' }, 'Enter', 'Backspace', 'ControlOrMeta+A', 'ControlOrMeta+X'],
    'line1, Enter, line2, select all, Backspace': [{ type: 'line1' }, 'Enter', { type: 'line2' }, 'ControlOrMeta+A', 'Backspace'],
  };
  for (const dir of ['ltr', 'rtl']) for (const [name, steps] of Object.entries(PATHS)) {
    const row = await mount(`<div class="scope" dir="${dir}" style="font-size:14px;width:24em"><ui-textarea id="c" placeholder="Reply" aria-label="c" style="width:12em;--textarea-min-height:0px"></ui-textarea></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = row.querySelector('#c'), part = textPart(box), at = `${dir}, ${name}`, empty = box.getBoundingClientRect().height;
    box.focus(); await settled();
    // The browser's painted caret is not readable from a page (a collapsed range has no rect, and WebKit draws it on a second line from a selection that reads as the first): the pictures are in the layer's shots,
    // and here the part's own fix is held, the selection put again at the start of the part by the input that emptied it (the one that reaches the browser's own caret place).
    const set = [], addRange = Selection.prototype.addRange;
    Selection.prototype.addRange = function (range) { set.push([range.startContainer, range.startOffset, range.collapsed]); return addRange.call(this, range); };
    try {
      for (const [i, step] of steps.entries()) { if (i === steps.length - 1) set.length = 0; await drive([typeof step === 'string' ? { press: step } : step]); await settled(); }
    } finally { Selection.prototype.addRange = addRange; }
    // Firefox puts its own selection after the input, or leaves the part with no child at all (its caret is on the first line): the engines that left a second line are the ones held here.
    const firefox = navigator.userAgent.includes('Firefox'), sel = getSelection();
    if (!firefox) eq(set.at(-1), [part, 0, true], `${at}: the input that emptied it put the caret at the start of the part`);
    eq([box.value, sel.isCollapsed, sel.anchorNode === part, firefox ? 0 : sel.anchorOffset], ['', true, true, 0], `${at}: empty, the caret in the part before what the browser left (the first line)`);
    eq(r2(box.getBoundingClientRect().height), r2(empty), `${at}: the box is as tall as at rest`);
    eq(caretAt(part, 'ui-textarea'), [0, 0], `${at}: where the first character goes is the start of the first line`);
    await drive([{ type: 'x' }]); await settled();
    eq(box.value, 'x', `${at}: the next character is the first one`);
    part.blur();
  }
});

// Undo and Redo reach what came before an erase (L-179). Playwright's WebKit does not undo an erase (a control, select all and Delete, stays erased), so there the test returns at once and holds nothing.
await test('ui-textarea: Undo after erasing by Enter then Backspace brings back what the browser would have (Chromium, Firefox)', async () => {
  const PATHS = [
    ['hello, Enter, Backspace, select all, Delete', [{ type: 'hello' }, 'Enter', 'Backspace', 'ControlOrMeta+A', 'Delete'], 'hello'],
    ['hello, Enter, Backspace, select all, Cut', [{ type: 'hello' }, 'Enter', 'Backspace', 'ControlOrMeta+A', 'ControlOrMeta+X'], 'hello'],
    ['hello, Enter, Backspace, select all, Backspace', [{ type: 'hello' }, 'Enter', 'Backspace', 'ControlOrMeta+A', 'Backspace'], 'hello'],
    ['ab, Enter, Backspace x3', [{ type: 'ab' }, 'Enter', 'Backspace', 'Backspace', 'Backspace'], 'ab\n'],
    ['Enter, Backspace', ['Enter', 'Backspace'], '\n'],
  ];
  const first = (await mount('<div><ui-textarea id="c" aria-label="c"></ui-textarea></div>')).querySelector('#c');
  await settled(); first.focus(); await settled();
  await drive([{ type: 'hello' }, { press: 'ControlOrMeta+A' }, { press: 'Delete' }, { press: 'ControlOrMeta+Z' }]); await settled();
  if (first.value !== 'hello') return; // this engine undoes nothing under automation: nothing here can be held
  for (const [name, steps, back] of PATHS) {
    // On macOS the value is the one listed. Elsewhere it is what a native textarea of the engine gives after the same keys (WebKit on Linux undoes an Enter and Backspaces in other steps; L-397, D196).
    let want = back;
    if (!/Mac/.test(navigator.platform)) {
      const nat = (await mount('<div><textarea id="n" aria-label="n"></textarea></div>')).querySelector('#n');
      nat.focus(); await settled();
      for (const step of steps) { await drive([typeof step === 'string' ? { press: step } : step]); await settled(); }
      await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
      want = nat.value;
    }
    const row = await mount('<div class="scope" style="font-size:14px;width:24em"><ui-textarea id="c" placeholder="Reply" aria-label="c" style="width:12em"></ui-textarea></div>');
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = row.querySelector('#c'), part = textPart(box);
    box.focus(); await settled();
    for (const step of steps) { await drive([typeof step === 'string' ? { press: step } : step]); await settled(); }
    eq(box.value, '', `${name}: erased`);
    await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
    eq(box.value, want, `${name}: Undo brings back ${JSON.stringify(want)}`);
    await drive([{ press: 'ControlOrMeta+Shift+Z' }]); await settled();
    eq(box.value, '', `${name}: Redo erases again`);
    part.blur();
  }
});

// L-180: the first edit after an erase gives the value the same edit gives in a part never erased (WebKit collapsed the phantom "\n" and shaped the edit: "onetwo\n", a no-break space, "\nx\n").
// The edit is a real paste (copied from a native textarea by a real key), a space then "hi", Enter then "x"; the value and the form's data are read against what an untouched control gives.
await test('ui-textarea: the first edit after any erase gives the value it gives in a control never erased (value and form data)', async () => {
  const M = 'ControlOrMeta';
  const ERASE = {
    'Enter, Backspace': ['Enter', 'Backspace'],
    'hello, Enter, Backspace, select all, Delete': [{ type: 'hello' }, 'Enter', 'Backspace', M + '+A', 'Delete'],
    'Shift+Enter, Backspace': ['Shift+Enter', 'Backspace'],
    'a, Enter, Backspace, Backspace': [{ type: 'a' }, 'Enter', 'Backspace', 'Backspace'],
    'Enter, Enter, Backspace, Backspace': ['Enter', 'Enter', 'Backspace', 'Backspace'],
    'Enter, ArrowUp, Delete': ['Enter', 'ArrowUp', 'Delete'],
  };
  const NEXT = {
    'paste "one\\ntwo"': [M + '+V'],
    'space, then "hi"': [{ type: ' hi' }],
    'Enter, then "x"': ['Enter', { type: 'x' }],
    'x': [{ type: 'x' }],
  };
  const WANT = { 'paste "one\\ntwo"': 'one\ntwo', 'space, then "hi"': ' hi', 'Enter, then "x"': '\nx', 'x': 'x' };
  for (const dir of ['ltr', 'rtl']) for (const [en, erase] of Object.entries(ERASE)) for (const [nn, next] of Object.entries(NEXT)) {
    const f = await mount(`<form class="scope" dir="${dir}" style="font-size:14px;width:24em"><textarea id="src" style="width:100px;height:40px">one\ntwo</textarea><ui-textarea id="c" name="t" placeholder="Reply" aria-label="c" style="width:12em;--textarea-min-height:0px"></ui-textarea></form>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = f.querySelector('#c'), part = textPart(box), src = f.querySelector('#src'), at = `${dir}, ${en}, then ${nn}`;
    src.focus(); src.select();
    await drive([{ press: M + '+C' }]);
    box.focus(); await settled();
    for (const step of [...erase, ...next]) { await drive([typeof step === 'string' ? { press: step } : step]); await settled(); }
    eq([box.value, new FormData(f).get('t')], [WANT[nn], WANT[nn]], `${at}: the value and the form data are what the edit gives in a control never erased`);
    eq(part.hasAttribute('data-phantom'), false, `${at}: no phantom is kept once the user edits again`);
    part.blur();
  }
});

// L-180: the phantom's mark follows the engine's own line: where the stylesheet collapses the "\n" (WebKit) it is "collapsed", where it draws a line (Chromium) "line", and Firefox leaves a <br> and none.
await test('ui-textarea: after an erase the part marks its phantom "\\n" by what draws it, a typed character or a script write clears the mark, and the part is pre-wrap again', async () => {
  const ua = navigator.userAgent, engine = ua.includes('Firefox') ? 'firefox' : ua.includes('Chrome') ? 'chromium' : 'webkit';
  const row = await mount('<div class="scope" style="font-size:14px;width:24em"><ui-textarea id="c" placeholder="Reply" aria-label="c" style="width:12em"></ui-textarea></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const box = row.querySelector('#c'), part = textPart(box);
  const erase = async () => { box.focus(); await settled(); await drive([{ press: 'Enter' }, { press: 'Backspace' }]); await settled(); };
  await erase();
  const mark = part.getAttribute('data-phantom');
  eq(mark, { chromium: 'line', webkit: 'collapsed', firefox: null }[engine], `${engine}: the phantom "\\n" is marked by what draws it`);
  if (engine === 'webkit') eq(getComputedStyle(part).whiteSpace, 'normal', 'webkit: the marked part collapses the "\\n" (its rtl caret is at the start)');
  // a typed character
  await drive([{ type: 'x' }]); await settled();
  eq([part.hasAttribute('data-phantom'), getComputedStyle(part).whiteSpace], [false, 'pre-wrap'], 'a typed character clears the mark and the part is pre-wrap');
  // a script write after an erase
  box.value = ''; await settled(); await erase();
  eq(part.getAttribute('data-phantom'), { chromium: 'line', webkit: 'collapsed', firefox: null }[engine], `${engine}: erased again, the phantom is marked again`);
  box.value = 'x'; await settled();
  const one = (() => { const r = document.createRange(); r.selectNodeContents(part); return r.getBoundingClientRect().height; })();
  box.value = 'a  b\nc'; await settled();
  const range = document.createRange(); range.selectNodeContents(part);
  eq([part.hasAttribute('data-phantom'), getComputedStyle(part).whiteSpace, part.textContent, range.getBoundingClientRect().height > one * 1.5], [false, 'pre-wrap', 'a  b\nc', true], 'a script write clears the mark; what is drawn is two lines (the part\'s text is taller than 1.5 times the height of one line, read after the write settled)');
  part.blur();
});

// L-181: Undo is not cleared. Playwright's WebKit undoes no erase, so the collapsed mark is forced in Chromium (the attribute the part sets in WebKit; the clear reads the attribute alone, and Chromium's plaintext-only part stays pre-wrap): Undo then restores "hello" only if the beforeinput clear skips historyUndo (without the skip: ""). Held in Chromium only; Firefox leaves a <br> and no mark; WebKit returns, as above.
await test('ui-textarea: a collapsed phantom is not cleared by Undo (the mark forced, Chromium)', async () => {
  const ua = navigator.userAgent;
  if (ua.includes('Firefox') || !ua.includes('Chrome')) return;
  const row = await mount('<div class="scope" style="font-size:14px;width:24em"><ui-textarea id="c" aria-label="c" style="width:12em"></ui-textarea></div>');
  await settled();
  const box = row.querySelector('#c'), part = textPart(box);
  box.focus(); await settled();
  for (const step of [{ type: 'hello' }, { press: 'Enter' }, { press: 'Backspace' }, { press: 'ControlOrMeta+A' }, { press: 'Delete' }]) { await drive([step]); await settled(); }
  eq([box.value, part.getAttribute('data-phantom')], ['', 'line'], 'erased, the phantom marked');
  part.setAttribute('data-phantom', 'collapsed');
  await drive([{ press: 'ControlOrMeta+Z' }]); await settled();
  eq(box.value, 'hello', 'Undo brings back what was erased');
  part.blur();
});

// L-181: the clear's emptying. A first edit cancelled at beforeinput (a page listener, or maxlength 0) after an erase must leave the box as tall as at rest and the value empty. In WebKit, without the part's
// emptying, the kept "\n" is drawn once the mark is gone (1.67 lines where 1). Chromium and Firefox hold the same figures without needing the clear.
await test('ui-textarea: after an erase a first edit cancelled at beforeinput leaves the box at its rest height and the value empty', async () => {
  for (const dir of ['ltr', 'rtl']) for (const how of ['page listener', 'maxlength 0']) {
    const row = await mount(`<div class="scope" dir="${dir}" style="font-size:14px;width:24em"><ui-textarea id="c" ${how === 'maxlength 0' ? '' : 'maxlength="9"'} placeholder="Reply" aria-label="c" style="width:12em;--textarea-min-height:0px"></ui-textarea></div>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = row.querySelector('#c'), part = textPart(box), at = `${dir}, ${how}`, rest = box.getBoundingClientRect().height;
    box.focus(); await settled();
    await drive([{ press: 'Enter' }, { press: 'Backspace' }]); await settled();
    if (how === 'maxlength 0') box.maxlength = 0; else part.addEventListener('beforeinput', (e) => e.preventDefault());
    await drive([{ type: 'x' }]); await settled();
    eq([box.value, r2(box.getBoundingClientRect().height)], ['', r2(rest)], `${at}: the cancelled edit leaves the value empty and the box at rest height`);
    part.blur();
  }
});

// L-182: Redo is cleared like any edit. WebKit's one Redo is two historyRedo steps: the phantom "\n" back (marked collapsed), then the edit, which L-180 made on an emptied part; with the clear skipped for Redo the second step
// left "\ny" in a box 1.67 lines tall. The sequence's one Undo takes back the edit, not the erase, in all three engines; Redo replays it. Only WebKit marks the part collapsed, so only there can the clear change what Redo gives.
await test('ui-textarea: erase, a first edit, Undo, Redo: Undo takes the edit back, Redo gives it again with its value, form data and height', async () => {
  const M = 'ControlOrMeta';
  const ERASE = { 'Enter, Backspace': ['Enter', 'Backspace'], 'a, Enter, Backspace, Backspace': [{ type: 'a' }, 'Enter', 'Backspace', 'Backspace'] };
  const EDIT = { '"y"': [{ type: 'y' }], 'paste "one\\ntwo"': [M + '+V'], 'Enter': ['Enter'] };
  const WANT = { '"y"': 'y', 'paste "one\\ntwo"': 'one\ntwo', 'Enter': '\n' };
  for (const dir of ['ltr', 'rtl']) for (const [en, erase] of Object.entries(ERASE)) for (const [nn, edit] of Object.entries(EDIT)) {
    const f = await mount(`<form class="scope" dir="${dir}" style="font-size:14px;width:24em"><textarea id="src" style="width:100px;height:40px">one\ntwo</textarea><ui-textarea id="c" name="t" placeholder="Reply" aria-label="c" style="width:12em;--textarea-min-height:0px"></ui-textarea></form>`);
    await settled(); await new Promise((r) => requestAnimationFrame(r));
    const box = f.querySelector('#c'), part = textPart(box), src = f.querySelector('#src'), at = `${dir}, ${en}, then ${nn}`;
    src.focus(); src.select();
    await drive([{ press: M + '+C' }]);
    box.focus(); await settled();
    for (const step of erase) { await drive([typeof step === 'string' ? { press: step } : step]); await settled(); }
    for (const step of edit) { await drive([typeof step === 'string' ? { press: step } : step]); await settled(); }
    const after = r2(box.getBoundingClientRect().height);
    await drive([{ press: M + '+Z' }]); await settled();
    eq(box.value, '', `${at}: Undo takes the edit back`);
    await drive([{ press: M + '+Shift+Z' }]); await settled();
    eq([box.value, new FormData(f).get('t'), r2(box.getBoundingClientRect().height)], [WANT[nn], WANT[nn], after], `${at}: Redo gives the edit alone, its value, its form data and its height`);
    part.blur();
  }
});
