// Tests of <block-dialog> (kit/blocks/dialog), stack layer L-085: a trigger that opens the dialog pattern, modal; centred, or a bottom sheet below a width.
// Trusted keys and presses through drive(). Every fixture sits in a form with a control before and after it, so a submit or a focus that lands
// elsewhere shows. The outer form is there only when the dialog has no actions form: a form inside a form is dropped by the parser. A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/dialog/dialog.define.js';
import '../components/combobox/combobox.define.js';
import { eq, test, mount, drive, press, wait, mid } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/select/select.css', '../components/combobox/combobox.css', '../components/option/option.css', '../components/button/button.css', '../components/icon/icon.css', '../patterns/dialog/dialog.css', '../patterns/drawer/drawer.css', '../blocks/dialog/dialog.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const CLOSE = '<ui-button data-part="close" variant="quiet" aria-label="Close" id="close"><ui-icon name="x"></ui-icon></ui-button>';
const ACTIONS = '<form method="dialog" data-part="actions"><ui-button type="submit" value="cancel" id="cancel">Cancel</ui-button><ui-button type="submit" variant="primary" value="ok" id="ok">OK</ui-button></form>';
const BODY = (close = CLOSE, actions = ACTIONS) => `<div data-part="head"><h2 data-part="heading" id="bd-h">Share this page</h2><p data-part="description">Anyone with the link can view it.</p></div><p>The link opens the page as it is now.</p>${actions}${close}`;
const TRIGGER = '<ui-button data-part="trigger" id="trg">Share</ui-button>';
/** A form around the block (a div when the dialog has an actions form, which cannot nest), a button before and after it; every submit is logged. */
const fixture = async ({ trigger = TRIGGER, size = 14, close = CLOSE, actions = ACTIONS, style = '', open = '' } = {}) => {
  const outer = actions ? 'div' : 'form';
  const w = await mount(`<div class="scope" style="font-size:${size}px;${style}"><${outer} id="f"><button type="button" id="before">Before</button><block-dialog id="bd">${trigger}<dialog data-part="dialog" class="dialog"${open} aria-labelledby="bd-h">${BODY(close, actions)}</dialog></block-dialog><button type="button" id="after">After</button></${outer}></div>`);
  const f = { w, form: w.querySelector('#f'), bd: w.querySelector('#bd'), submits: [] };
  // A form method="dialog" is the dialog's own: cancelling its submit would stop it closing. Any other submit is logged and stopped.
  f.form.addEventListener('submit', (e) => { if (e.target.getAttribute('method') === 'dialog') return; e.preventDefault(); f.submits.push(1); });
  f.dlg = f.bd.querySelector('dialog');
  f.trg = f.bd.querySelector('[data-part="trigger"]');
  f.close = f.dlg.querySelector('[data-part="close"]');
  return f;
};
const settle = async () => { await wait(0); await settled(); await settled(); };
const where = () => document.activeElement?.id || document.activeElement?.localName;
const state = (f) => [f.dlg.open, f.dlg.matches(':modal'), f.bd.matches(':state(open)'), where()];
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const px = (el, prop) => parseFloat(getComputedStyle(el)[prop]);
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settle(); };
const clickAt = async (x, y) => { await drive([{ down: [x, y] }, { up: [x, y] }]); await settle(); };
const done = (f) => { if (f.dlg.open) f.dlg.close(); };

await test('block-dialog: geometry at 10, 14 and 22px: centred above the breakpoint with the pattern\'s corners on every side; a bottom sheet below it, the viewport\'s width, flush on the bottom, square bottom corners and no bottom or side border; the close part centred on the heading\'s line, one distance from the top and the end', async () => {
  const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
  for (const F of [10, 14, 22]) {
    // Centred: the breakpoint is far under the viewport.
    let f = await fixture({ size: F, style: '--block-dialog-sheet-below:1px' });
    f.bd.open();
    await settle();
    const R = token(f.w, '--radius-dialog'), B = token(f.w, '--control-border'), I = token(f.w, '--page-margin'), H = token(f.w, '--control-height');
    const P = token(f.w, '--levels-dialog-padding'), L = token(f.w, '--type-line-title'), M = token(f.w, '--control-margin');
    let d = f.dlg.getBoundingClientRect();
    near(d.left, vw - d.right, `${F}px centred: as far from the left as from the right`);
    near(d.top, vh - d.bottom, `${F}px centred: as far from the top as from the bottom`);
    eq(d.width <= vw - 2 * I + 0.02, true, `${F}px centred: it keeps the inset from each side (${d.width} in ${vw})`);
    for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius']) near(px(f.dlg, corner), R, `${F}px centred: ${corner} is the dialog radius`);
    for (const side of ['borderTopWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderRightWidth']) near(px(f.dlg, side), B, `${F}px centred: ${side} is one border`);
    const c = f.close.getBoundingClientRect(), heading = f.dlg.querySelector('[data-part="heading"]').getBoundingClientRect();
    const top = P - B + (L - H) / 2;
    near(c.top - (d.top + B), top, `${F}px: the close part sits P - B + (L - H) / 2 under the dialog's top border`);
    near(d.right - B - c.right, top, `${F}px: and as far from its end border`);
    near(c.top + c.height / 2, heading.top + L / 2, `${F}px: the close part is centred on the heading's first line`);
    near(c.height, H, `${F}px: the close part is one control tall`);
    near(px(f.dlg.querySelector('[data-part="head"]'), 'paddingRight'), (L + H) / 2 + M, `${F}px: the head leaves the close part (L + H) / 2 + M at its end`);
    eq(heading.right <= c.left + 0.02, true, `${F}px: the heading ends before the close part starts`);
    done(f);

    // A sheet: the breakpoint is far over the viewport.
    f = await fixture({ size: F, style: '--block-dialog-sheet-below:100000px' });
    f.bd.open();
    await settle();
    d = f.dlg.getBoundingClientRect();
    near(d.left, 0, `${F}px sheet: flush on the left`);
    near(d.width, vw, `${F}px sheet: the viewport's width`);
    near(d.bottom, vh, `${F}px sheet: flush on the bottom`);
    eq(d.top >= I - 0.02, true, `${F}px sheet: at most the viewport less one inset tall (top ${d.top})`);
    for (const corner of ['borderTopLeftRadius', 'borderTopRightRadius']) near(px(f.dlg, corner), R, `${F}px sheet: ${corner} is the dialog radius`);
    for (const corner of ['borderBottomLeftRadius', 'borderBottomRightRadius']) near(px(f.dlg, corner), 0, `${F}px sheet: ${corner} is square`);
    near(px(f.dlg, 'borderTopWidth'), B, `${F}px sheet: the border at its top`);
    for (const side of ['borderBottomWidth', 'borderLeftWidth', 'borderRightWidth']) near(px(f.dlg, side), 0, `${F}px sheet: no ${side}`);
    done(f);
  }
});

await test('block-dialog: a dialog opened by its open attribute is not modal and is drawn as the pattern draws it, never as a sheet', async () => {
  const f = await fixture({ style: '--block-dialog-sheet-below:100000px', open: ' open' });
  await settle();
  eq([f.dlg.open, f.dlg.matches(':modal'), f.bd.matches(':state(open)')], [true, false, true], 'open, not modal, and the block says open');
  eq(f.dlg.getBoundingClientRect().width < document.documentElement.clientWidth, true, 'not the viewport\'s width');
  near(px(f.dlg, 'borderBottomLeftRadius'), token(f.w, '--radius-dialog'), 'its bottom corners stay round');
  done(f);
});

await test('block-dialog: the trigger gets aria-haspopup="dialog", and one the author wrote is kept', async () => {
  let f = await fixture();
  eq(f.trg.getAttribute('aria-haspopup'), 'dialog', 'written');
  f = await fixture({ trigger: '<ui-button data-part="trigger" id="trg" aria-haspopup="true">Share</ui-button>' });
  eq(f.trg.getAttribute('aria-haspopup'), 'true', 'the author\'s kept');
});

await test('block-dialog: a click on the trigger opens the dialog modal and submits nothing; a native button trigger does the same; a disabled one opens nothing', async () => {
  let f = await fixture({ actions: '' });
  eq(f.form.localName, 'form', 'the fixture is in a form');
  await click(f.trg);
  eq([...state(f).slice(0, 3), f.submits.length], [true, true, true, 0], 'a ui-button trigger opens it modal');
  done(f);
  await settle();
  f = await fixture({ trigger: '<button data-part="trigger" id="trg">Share</button>', actions: '' });
  await click(f.trg);
  eq([...state(f).slice(0, 3), f.submits.length], [true, true, true, 0], 'a native button with no type opens it and submits nothing');
  done(f);
  await settle();
  f = await fixture({ trigger: '<button data-part="trigger" id="trg" disabled>Share</button>', actions: '' });
  f.trg.removeAttribute('disabled'); f.trg.setAttribute('aria-disabled', 'true');
  await click(f.trg);
  eq([f.dlg.open, f.submits.length], [false, 0], 'aria-disabled opens nothing and submits nothing');
});

await test('block-dialog: Enter on the trigger opens it with focus inside; Escape closes it and focus goes back to the trigger', async () => {
  const f = await fixture();
  f.trg.focus();
  await press('Enter');
  await settle();
  eq([state(f)[0], state(f)[1], state(f)[2], f.dlg.contains(document.activeElement)], [true, true, true, true], 'open, modal, focus inside');
  await press('Escape');
  await settle();
  eq(state(f), [false, false, false, 'trg'], 'closed, focus on the trigger');
});

await test('block-dialog: a click on the close part closes it and focus goes back to the trigger that was clicked (WebKit focuses no button on a click)', async () => {
  const f = await fixture({ actions: '' });
  await click(f.trg);
  await click(f.close);
  eq([state(f), f.submits.length], [[false, false, false, 'trg'], 0], 'closed, focus on the trigger, nothing submitted');
});

await test('block-dialog: a click on the backdrop closes it (openDialog), and focus goes back to the trigger', async () => {
  const f = await fixture({ style: '--block-dialog-sheet-below:1px' });
  await click(f.trg);
  const d = f.dlg.getBoundingClientRect();
  await clickAt(Math.round(d.left / 2), Math.round(d.top / 2));
  eq(state(f), [false, false, false, 'trg'], 'closed by the backdrop');
});

await test('block-dialog: an action of the form method="dialog" closes it with its value, and focus goes back', async () => {
  const f = await fixture();
  await click(f.trg);
  await click(f.dlg.querySelector('#ok'));
  eq([state(f), f.dlg.returnValue], [[false, false, false, 'trg'], 'ok'], 'closed by OK with its value');
});

await test('block-dialog: open() and close() by script; focus goes back to what had it', async () => {
  const f = await fixture();
  f.w.querySelector('#before').focus();
  eq(f.bd.open(), true, 'open() says it opened');
  await settle();
  eq([f.bd.opened, f.bd.matches(':state(open)')], [true, true], 'opened');
  f.bd.close();
  await settle();
  eq([f.bd.opened, f.bd.matches(':state(open)'), where()], [false, false, 'before'], 'closed, focus back on what had it');
  const none = await mount('<block-dialog><ui-button data-part="trigger">x</ui-button></block-dialog>');
  eq(none.open(), false, 'with no dialog, open() says no');
});

await test('block-dialog: a held Enter on the trigger opens it once and presses nothing inside; a held Enter on the close part closes it and does not open it again', async () => {
  const f = await fixture({ actions: '' });
  f.trg.focus();
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }]);
  await settle();
  eq([state(f), f.submits.length], [[true, true, true, 'close'], 0], 'open, focus on the close part, which the repeats did not press');
  await drive([{ keyup: 'Enter' }]);
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }]);
  await settle();
  eq(state(f), [false, false, false, 'trg'], 'closed by the close part; the repeats did not press the trigger it went back to');
  await drive([{ keyup: 'Enter' }]);
  await press('Enter');
  await settle();
  eq(state(f)[0], true, 'after the release a new Enter opens it');
  done(f);
});

await test('block-dialog: a held Enter on an action of the form method="dialog" closes it and does not open it again from the trigger', async () => {
  const f = await fixture();
  await click(f.trg);
  f.dlg.querySelector('#cancel').focus();
  await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }]);
  await settle();
  eq([state(f), f.dlg.returnValue], [[false, false, false, 'trg'], 'cancel'], 'closed by Cancel; the repeats did not press the trigger focus went back to');
  await drive([{ keyup: 'Enter' }]);
  done(f);
});

await test('block-dialog: a dialog the author opened by its open attribute, closed with focus inside, gives focus to the trigger', async () => {
  const f = await fixture({ open: ' open' });
  f.close.focus();
  await click(f.close);
  eq([f.dlg.open, f.bd.matches(':state(open)'), where()], [false, false, 'trg'], 'closed, focus on the trigger');
});

// L-386: a popup's list inside the dialog. Firefox places an anchored popup inside a transformed ancestor as if untransformed, so the centred dialog carries no transform.
for (const [tag, markup] of [['ui-select', '<ui-select id="in" aria-label="In"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div></ui-select>'], ['ui-combobox', '<ui-combobox id="in" aria-label="In" style="display:block"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div></ui-combobox>']]) {
  for (const [mode, style] of [['centred', '--block-dialog-sheet-below:1px'], ['a sheet', '--block-dialog-sheet-below:100000px']]) {
    await test(`block-dialog: ${mode}, a ${tag} inside it opens its list one margin under its box (above it where the sheet leaves no room below); Firefox misplaces it in the sheet only, where the dialog keeps a translate`, async () => {
      const f = await fixture({ style });
      f.dlg.querySelector('[data-part="head"]').after(Object.assign(document.createElement('div'), { innerHTML: markup }).firstElementChild);
      await settle();
      f.bd.open();
      await settle();
      const el = f.dlg.querySelector('#in'), M = token(f.w, '--control-margin');
      el.open = true;
      await wait(120); await settle();
      const list = el.querySelector(':scope > [data-part="list"]'), b = el.getBoundingClientRect(), l = list.getBoundingClientRect();
      eq(list.matches(':popover-open'), true, 'open');
      const below = l.top - b.bottom, above = b.top - l.bottom, wrong = !(Math.abs(below - M) <= 0.5 || Math.abs(above - M) <= 0.5);
      if (mode === 'a sheet' && navigator.userAgent.includes('Firefox')) eq(wrong && Math.abs(below - M) <= f.dlg.getBoundingClientRect().height / 2, true, `Firefox, in a sheet: the list is misplaced by the dialog's translate, by no more than half the dialog's height (${below} under, ${above} over); red when the engine places it right and when it gets worse`);
      else eq([wrong, Math.abs(l.left - b.left) <= 0.5], [false, true], `the list is one margin ${M} under or over the box and at its start edge (${below} under, ${above} over)`);
      if (mode === 'centred') near(below, M, 'centred: under the box');
      done(f);
    });
  }
}
