// Tests of the toast pattern (kit/patterns/toast, kit/core/toast.js) in the overlays family (docs/loops/parity/plan.md, F1).
// It loads its own CSS. Every expected length is a probe of its token. Input is trusted (drive).
import { toast } from '../core/toast.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale } from '../core/locale.js';
import { signal } from '../core/signals.js';
import { stage, eq, test, mount, drive, mid, press, until, wait, task, frames } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/toast/toast.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('toast.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const r = (el) => el.getBoundingClientRect();
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.05)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const token = (at, value) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;height:0;width:${value}`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const region = () => /** @type {HTMLElement} */ (document.querySelector('section.toasts'));
const toasts = () => [...region().querySelectorAll(':scope > [data-part="toast"]')];
const part = (t, name) => t.querySelector(`:scope > [data-part="${name}"]`);
const live = (p) => document.querySelector(`[data-kit-live="${p}"]`)?.textContent ?? null;
/** What a promise has come to so far: its value, or 'pending'. */
const state = async (p) => { const v = await Promise.race([p, task().then(() => 'pending')]); return v; };
const page = (f = 14, before = '') => `<div class="scope" id="w" style="font-size:${f}px">${before}<ui-button id="b">Before</ui-button><section class="toasts" aria-label="Notifications"></section></div>`;

for (const f of [10, 14, 22]) {
  await test(`pattern-toast: geometry at 10, 14 and 22px (${f}px): --page-margin from the bottom right corner; --control-margin less the border inside, a control-height button, text --control-text-edge in, the surface radius, a --control-border edge`, async () => {
    await mount(page(f));
    const w = $('w');
    eq([region().matches(':popover-open'), toasts().length], [false, 0], 'empty and not shown first');
    const done = toast('Draft saved.', { action: 'Undo' });
    await frames();
    const t = toasts()[0], s = getComputedStyle(t), border = token(w, 'var(--control-border)'), view = document.documentElement;
    eq([region().matches(':popover-open'), region().getAttribute('popover')], [true, 'manual'], 'a shown manual popover');
    near(r(region()).right, view.clientWidth - token(w, 'var(--page-margin)'), 'right: one --page-margin in');
    near(r(region()).bottom, view.clientHeight - token(w, 'var(--page-margin)'), 'bottom: one --page-margin in');
    near(parseFloat(s.paddingTop), token(w, 'var(--control-margin)') - border, 'padding');
    near(r(part(t, 'action')).height, token(w, 'var(--control-height)'), 'button height');
    const gapTop = r(part(t, 'action')).top - r(t).top, gapBottom = r(t).bottom - r(part(t, 'action')).bottom;
    near(gapTop, gapBottom, 'the button centred in the row');
    eq(gapTop >= token(w, 'var(--control-margin)') - 0.05, true, `the button at least one --control-margin from the outer edge (${gapTop})`);
    if (f >= 14) near(gapTop, token(w, 'var(--control-margin)'), 'where the text line is no taller than a control, exactly one --control-margin');
    near(parseFloat(getComputedStyle(part(t, 'content')).paddingLeft) + parseFloat(s.paddingLeft) + border, token(w, 'var(--control-text-edge)'), 'text --control-text-edge in');
    near(parseFloat(s.borderTopLeftRadius), token(w, 'var(--radius-surface)'), 'radius');
    near(parseFloat(s.borderTopWidth), border, 'border');
    near(parseFloat(getComputedStyle(region()).maxWidth), token(w, 'calc(100vw - 2 * var(--page-margin))'), 'max width');
    eq(getComputedStyle(t).boxShadow, 'none', 'no shadow');
    part(t, 'dismiss').click();
    eq(await done, 'dismiss', 'dismissed');
  });
}

await test('pattern-toast: it is announced (polite; assertive with tone critical only: warning, success and information are polite) and the toast is no live region itself', async () => {
  await mount(page());
  const one = toast('Draft saved.');
  await until(() => live('polite') === 'Draft saved.', 1000);
  eq([live('polite'), toasts()[0].closest('[aria-live]'), toasts()[0].hasAttribute('data-tone')], ['Draft saved.', null, false], 'polite, the toast not live, no tone');
  const two = toast('Upload failed.', { tone: 'critical' });
  await until(() => live('assertive') === 'Upload failed.', 1000);
  eq([live('assertive'), toasts()[1].dataset.tone], ['Upload failed.', 'critical'], 'assertive, data-tone critical');
  const rest = [];
  for (const [tone, text] of [['warning', 'Storage nearly full.'], ['success', 'Published.'], ['information', 'A new version is ready.']]) {
    rest.push(toast(text, { tone }));
    await until(() => live('polite') === text, 1000);
    eq([live('polite'), live('assertive'), toasts().at(-1).dataset.tone], [text, 'Upload failed.', tone], `${tone}: polite, and the assertive region keeps the critical one`);
  }
  for (const t of toasts()) part(t, 'dismiss').click();
  eq([await one, await two, ...(await Promise.all(rest))], ['dismiss', 'dismiss', 'dismiss', 'dismiss', 'dismiss'], 'all dismissed');
});

await test('pattern-toast: each tone colours the edge with its status role, in both colour schemes; neutral keeps the edge role', async () => {
  for (const scheme of ['light', 'dark']) {
    await mount(page());
    $('w').style.colorScheme = scheme;
    const role = (name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; $('w').append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
    const done = [toast('Neutral.'), ...['critical', 'warning', 'success', 'information'].map((tone) => toast(tone, { tone }))];
    await frames();
    eq(toasts().map((t) => getComputedStyle(t).borderTopColor), ['--color-edge', '--color-critical', '--color-warning', '--color-success', '--color-information'].map(role), `${scheme}: edge, critical, warning, success, information`);
    eq(new Set(toasts().map((t) => getComputedStyle(t).borderTopColor)).size, 5, `${scheme}: five colours`);
    for (const t of toasts()) part(t, 'dismiss').click();
    await Promise.all(done);
  }
});

await test('pattern-toast: it resolves to action at a click on the action and to dismiss at a click on dismiss, newest last; the region hides when the last goes', async () => {
  await mount(page());
  const a = toast('First', { action: 'Undo' }), b = toast('Second', { action: 'Retry' });
  await frames();
  eq(toasts().map((t) => part(t, 'content').textContent), ['First', 'Second'], 'newest last');
  eq([await state(a), await state(b)], ['pending', 'pending'], 'both pending first');
  await drive([{ click: mid(part(toasts()[1], 'action')) }]);
  eq([await state(a), await state(b), toasts().length], ['pending', 'action', 1], 'the second resolved to action, the first still there');
  await drive([{ click: mid(part(toasts()[0], 'dismiss')) }]);
  eq([await state(a), toasts().length], ['dismiss', 0], 'the first resolved to dismiss');
  await frames();
  eq(region().matches(':popover-open'), false, 'empty: hidden');
});

await test('pattern-toast: with no timeout it stays; with one it resolves to timeout; the time stands still while focus is in it', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]); // the pointer off the corner: over a toast, the time stands still
  const forever = toast('Stays');
  const soon = toast('Goes', { timeout: 60 });
  await wait(250);
  eq([await state(forever), await state(soon), toasts().length], ['pending', 'timeout', 1], 'no timeout stays, the timeout ended');
  const held = toast('Held', { timeout: 120, action: 'Undo' });
  await frames();
  part(toasts()[1], 'action').focus();
  await wait(300);
  eq(await state(held), 'pending', 'focus inside: still there past its time');
  $('b').focus();
  await wait(250);
  eq(await state(held), 'timeout', 'focus left: it ran out');
  part(toasts()[0], 'dismiss').click();
  eq(await forever, 'dismiss', 'the first dismissed');
});

await test('pattern-toast: Escape with focus in a toast dismisses it, and focus goes back to the element that had it before', async () => {
  await mount(page());
  const b = $('b');
  b.focus();
  const one = toast('Saved', { action: 'Undo' });
  await frames();
  await press('Tab');
  eq(document.activeElement === part(toasts()[0], 'action'), true, 'Tab from the last stop reaches the action');
  await press('Escape');
  eq([await state(one), document.activeElement?.id], ['dismiss', 'b'], 'dismissed, focus back on the button before');
});

await test('pattern-toast: over an open modal dialog it is announced, shown over the dialog, reached by Tab and the pointer, and Escape leaves the dialog open; it goes back when the dialog closes', async () => {
  await mount(`${page()}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
  const d = $('d'), home = region().parentElement;
  d.showModal();
  $('in').focus();
  const one = toast('Saved in the dialog', { action: 'Undo' });
  await until(() => live('polite') === 'Saved in the dialog', 1000);
  await frames();
  eq([region().parentElement === d, region().matches(':popover-open'), live('polite'), document.querySelector('[data-kit-live="polite"]').parentElement === d],
    [true, true, 'Saved in the dialog', true], 'the region and the live region in the dialog, shown');
  const act = part(toasts()[0], 'action');
  eq(document.elementFromPoint(...mid(act)) === act, true, 'the action is hit, not under the dialog');
  await press('Tab');
  eq(document.activeElement === act, true, 'Tab from the dialog\'s control reaches the action');
  await press('Escape');
  eq([await state(one), d.open, document.activeElement?.id], ['dismiss', true, 'in'], 'Escape: dismissed, the dialog open, focus back inside');
  const two = toast('Second', { action: 'Retry' });
  await frames();
  await drive([{ click: mid(part(toasts()[0], 'action')) }]);
  eq([await state(two), d.open], ['action', true], 'a click on the action over the dialog: action, the dialog open');
  const three = toast('Third');
  await frames();
  d.close();
  await until(() => region().parentElement === home, 1000);
  await frames();
  eq([region().parentElement === home, region().matches(':popover-open')], [true, true], 'the dialog closed: back where it was written, shown');
  part(toasts()[0], 'dismiss').click();
  eq(await three, 'dismiss', 'dismissed');
});

await test('pattern-toast: a modal dialog that opens while a toast shows takes the region in when focus moves into it', async () => {
  await mount(`${page()}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
  const d = $('d');
  const one = toast('Shown first', { action: 'Undo' });
  await frames();
  eq([region().parentElement === d, region().matches(':popover-open')], [false, true], 'in the page, shown');
  d.showModal();
  await until(() => region().parentElement === d, 1000);
  await frames();
  const act = part(toasts()[0], 'action');
  eq([region().parentElement === d, region().matches(':popover-open'), document.elementFromPoint(...mid(act)) === act], [true, true, true], 'moved into the dialog, shown over it');
  act.click();
  eq(await one, 'action', 'operable');
  d.close();
});

for (const [what, inside, quiet] of [['with nothing to focus in it', '<p>Working</p>', false], ['in a window whose focus events do not arrive (behind another window)', '<ui-button id="in">Inside</ui-button>', true]]) {
  await test(`pattern-toast: a page that opens a modal dialog by script, ${what}, has the toast over it`, async () => {
    await mount(`${page()}<dialog id="d">${inside}</dialog>`);
    const d = $('d'), deaf = new AbortController();
    if (quiet) addEventListener('focusin', (e) => e.stopImmediatePropagation(), { capture: true, signal: deaf.signal });
    try {
      const one = toast('Shown first', { action: 'Undo' });
      await frames();
      eq([region().parentElement === d, region().matches(':popover-open')], [false, true], 'in the page, shown');
      d.showModal();
      await until(() => region().parentElement === d, 1000);
      await frames();
      const act = part(toasts()[0], 'action');
      eq([region().matches(':popover-open'), document.elementFromPoint(...mid(act)) === act], [true, true], 'shown over the dialog');
      d.close();
      await until(() => region().parentElement !== d, 1000);
      eq([region().parentElement === $('w'), region().matches(':popover-open')], [true, true], 'back where it was written, still shown');
      act.click();
      eq(await one, 'action', 'operable');
    } finally { deaf.abort(); if (d.open) d.close(); }
  });
}

const still = '<div class="scope" style="font-size:14px"><section class="toasts" aria-label="Notifications"><div data-part="toast" id="t"><div data-part="content" id="c">Saved.</div><button type="button" data-part="dismiss" id="x">Dismiss</button></div></section></div>';
for (const [what, id] of [['a hidden button part', 'x'], ['a hidden content part', 'c'], ['a hidden toast', 't']]) {
  await test(`pattern-toast: ${what} is not drawn`, async () => {
    await mount(still);
    eq(r($(id)).height > 0, true, 'drawn first');
    $(id).hidden = true;
    eq([getComputedStyle($(id)).display, r($(id)).height], ['none', 0], 'hidden: display none, no height');
  });
}

await test('pattern-toast: a hidden region is not drawn', async () => {
  await mount(still);
  eq(r(region()).height > 0, true, 'drawn first');
  region().hidden = true;
  eq([getComputedStyle(region()).display, r(region()).height], ['none', 0], 'hidden region: display none');
});

await test('pattern-toast: the time stands still while the pointer is over the toast, and runs on when it leaves', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  const one = toast('Held', { timeout: 120 });
  await frames();
  await drive([{ move: mid(part(toasts()[0], 'content')) }]);
  await wait(300);
  eq(await state(one), 'pending', 'pointer over it: still there past its time');
  await drive([{ move: [5, 5] }]);
  await wait(250);
  eq(await state(one), 'timeout', 'pointer gone: it ran out');
});

await test('pattern-toast: under dir="rtl" it sits --page-margin from the bottom left corner', async () => {
  await mount(`<div dir="rtl" class="scope" id="w" style="font-size:14px"><section class="toasts" aria-label="Notifications"></section></div>`);
  const one = toast('Saved');
  await frames();
  const w = $('w');
  near(r(region()).left, token(w, 'var(--page-margin)'), 'left: one --page-margin in');
  near(r(region()).bottom, document.documentElement.clientHeight - token(w, 'var(--page-margin)'), 'bottom');
  part(toasts()[0], 'dismiss').click();
  eq(await one, 'dismiss', 'dismissed');
});

await test('pattern-toast: when the element focus came from is gone, focus in a removed toast goes to the next toast', async () => {
  await mount(page());
  const a = toast('First', { action: 'Undo' }), b = toast('Second', { action: 'Retry' });
  await frames();
  $('b').focus();
  await press('Tab');
  eq(document.activeElement === part(toasts()[0], 'action'), true, 'in the first toast');
  $('b').remove();
  await press('Escape');
  eq([await state(a), document.activeElement === part(toasts()[0], 'action'), part(toasts()[0], 'content').textContent], ['dismiss', true, 'Second'], 'focus on the next toast\'s first button');
  part(toasts()[0], 'dismiss').click();
  eq(await b, 'dismiss', 'dismissed');
});

await test('pattern-toast: an option it does not accept rejects with a TypeError, and a page with no section.toasts with an Error', async () => {
  await mount(page());
  const why = async (p) => { try { await p; return 'resolved'; } catch (e) { return e.name; } };
  eq([await why(toast('x', { timeout: -1 })), await why(toast('x', { timeout: /** @type {any} */ ('5') })), await why(toast('x', { tone: /** @type {any} */ ('good') })), await why(toast('x', { tone: /** @type {any} */ ('bad') })), await why(toast('x', { action: '' }))],
    ['TypeError', 'TypeError', 'TypeError', 'TypeError', 'TypeError'], 'options it does not accept, the old tone \'bad\' among them (it is \'critical\')');
  eq(toasts().length, 0, 'nothing added');
  stage.replaceChildren();
  eq(await why(toast('x')), 'Error', 'no region');
});

const none = () => {};
// prep runs before the first toast, so a page's own close listener runs before the region's; now: call toast() in the same task as the loss.
for (const [what, prep, lose, back, now] of [
  ['a dialog whose close listener (added before the toast) removes it', (d) => d.addEventListener('close', () => d.remove()), (d) => d.close(), 'home', false],
  ['an open dialog removed with no close, toast() called in the same task', none, (d) => d.remove(), 'home', true],
  ['a dialog whose content is rendered again', none, (d) => { d.replaceChildren(Object.assign(document.createElement('ui-button'), { id: 'again', textContent: 'Again' })); }, 'dialog', false],
]) {
  await test(`pattern-toast: ${what}: the region comes back (${back === 'home' ? 'where it was written' : 'into the dialog, still open'}), the next toast() works, and the pending toast settles`, async () => {
    await mount(`${page()}<dialog id="d"><ui-button id="in">Inside</ui-button></dialog>`);
    const d = $('d'), home = region().parentElement;
    prep(d);
    d.showModal();
    $('in').focus();
    const first = toast('In the dialog', { action: 'Undo' });
    await frames();
    eq([region().parentElement === d, await state(first)], [true, 'pending'], 'moved into the dialog, pending');
    lose(d);
    const early = now ? toast('At once', { action: 'Retry' }) : null;
    await until(() => region()?.isConnected && region().matches(':popover-open'), 1000);
    await frames();
    const second = early ?? toast('After', { action: 'Retry' });
    await frames();
    eq([region()?.parentElement === (back === 'home' ? home : d), region()?.matches(':popover-open')], [true, true], 'back, shown');
    eq([toasts().length, await state(second)], [2, 'pending'], 'the first toast still in it, and the next toast() works');
    await drive([{ click: mid(part(toasts()[0], 'action')) }]);
    await drive([{ click: mid(part(toasts()[0], 'dismiss')) }]);
    eq([await state(first), await state(second)], ['action', 'dismiss'], 'both settle');
    if (d.open) d.close();
  });
}

await test('pattern-toast: Tab reaches a toast where the section is written: written before a control, the toast\'s buttons come before it', async () => {
  await mount('<div class="scope" style="font-size:14px"><ui-button id="b">Before</ui-button><section class="toasts" aria-label="Notifications"></section><ui-button id="after">After</ui-button></div>');
  const one = toast('Saved', { action: 'Undo' });
  await frames();
  $('b').focus();
  const seen = [];
  for (let i = 0; i < 3; i++) { await press('Tab'); const a = document.activeElement; seen.push(a?.id || a?.dataset?.part || a?.localName); }
  eq(seen, ['action', 'dismiss', 'after'], 'before, the toast\'s two buttons, then after');
  part(toasts()[0], 'dismiss').click();
  eq(await one, 'dismiss', 'dismissed');
});

// A locale provider for the tests: its table is a signal a test writes.
class ToastLocale extends UIElement {
  /** @type {import('../core/signals.js').Signal<any>} */
  table = signal({});
  #stop = new AbortController();
  connected() { provideLocale(this, this.table, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('toast-locale', ToastLocale);

await test('pattern-toast: the dismiss label is the option, else the phrase dismiss: English with no provider, a table\'s text for the section\'s language, read once (L-233)', async () => {
  await mount(page(14));
  const one = toast('Saved');
  eq(part(toasts()[0], 'dismiss').textContent, 'Dismiss', 'no provider: today\'s label');
  part(toasts()[0], 'dismiss').click();
  await one;
  const root = await mount(`<toast-locale><div lang="fr">${page(14)}</div></toast-locale>`);
  root.table.value = { phrases: { fr: { dismiss: 'Fermer' } } };
  await wait(30);
  const a = toast('Enregistré'), b = toast('Autre', { dismiss: 'Non' });
  eq(toasts().map((t) => part(t, 'dismiss').textContent), ['Fermer', 'Non'], 'a fr table; an explicit dismiss option wins');
  root.table.value = { phrases: { fr: { dismiss: 'Clore' } } };
  await wait(30);
  eq(part(toasts()[0], 'dismiss').textContent, 'Fermer', 'a toast showing keeps its label');
  const c = toast('Encore');
  eq(part(toasts()[2], 'dismiss').textContent, 'Clore', 'the next toast reads the new table');
  for (const t of toasts()) part(t, 'dismiss').click();
  await Promise.all([a, b, c]);
});

await test('pattern-toast: actionHint is announced after the message as a sentence of its own and drawn nowhere; without it the message alone is announced; one that is no text is refused', async () => {
  await mount(page());
  const said = async (content, options, want) => {
    const how = toast(content, options), t = toasts().at(-1);
    await until(() => live('polite') === want, 1000);
    eq([live('polite'), t.textContent.includes('Trash')], [want, false], `${content}: announced, not drawn`);
    part(t, 'dismiss').click();
    eq(await how, 'dismiss', 'it ends as any toast');
  };
  await said('Draft deleted', { action: 'Undo' }, 'Draft deleted');
  await said('Draft deleted', { action: 'Undo', actionHint: 'Undo in Trash' }, 'Draft deleted. Undo in Trash');
  await said('Draft deleted.', { action: 'Undo', actionHint: ' Undo in Trash ' }, 'Draft deleted. Undo in Trash');
  await said('Delete “Draft?”', { actionHint: 'Undo in Trash' }, 'Delete “Draft?” Undo in Trash');
  for (const actionHint of ['', '  ', 3]) eq(await toast('Draft deleted', { action: 'Undo', actionHint: /** @type {any} */ (actionHint) }).catch((e) => e.constructor.name), 'TypeError', `actionHint ${JSON.stringify(actionHint)}`);
  eq(toasts().length, 0, 'a refused one adds no toast');
});

/** A window that loses and regains focus, as the browser says it: the events on window itself. */
const away = () => window.dispatchEvent(new FocusEvent('blur'));
const back = () => window.dispatchEvent(new FocusEvent('focus'));

await test('pattern-toast: the time stands still while the window is not focused, and runs on when it is again', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  const one = toast('Held', { timeout: 120 });
  await frames();
  away();
  await wait(300);
  eq(await state(one), 'pending', 'window blurred: still there past its time');
  back();
  await wait(250);
  eq(await state(one), 'timeout', 'window focused again: it ran out');
});

await test('pattern-toast: the reasons to stand still combine: one ending does not run a timer another still holds', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  const one = toast('Held', { timeout: 150, action: 'Undo' });
  await frames();
  away();
  await drive([{ move: mid(part(toasts()[0], 'content')) }]);
  back();
  await wait(300);
  eq(await state(one), 'pending', 'the window is back, the pointer still over it');
  away();
  await drive([{ move: [5, 5] }]);
  await wait(300);
  eq(await state(one), 'pending', 'the pointer is gone, the window still away');
  part(toasts()[0], 'action').focus();
  back();
  await wait(300);
  eq(await state(one), 'pending', 'the window is back, focus is in it');
  $('b').focus();
  await wait(300);
  eq(await state(one), 'timeout', 'no reason left: it ran out');
});

await test('pattern-toast: one made while the window is not focused does not run until it is', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  document.hasFocus = () => false;
  let one;
  try { one = toast('Unseen', { timeout: 100 }); } finally { delete document.hasFocus; }
  await wait(300);
  eq(await state(one), 'pending', 'made away: still there past its time');
  back();
  await wait(250);
  eq(await state(one), 'timeout', 'focused: it ran out');
});

await test('pattern-toast: the data-hotkey key moves focus to the first toast\'s first button; Escape gives the place back; without the attribute no key is taken', async () => {
  await mount(page());
  const seen = [];
  const hear = (e) => { if (e.key === 'F8') seen.push(e.defaultPrevented); };
  window.addEventListener('keydown', hear);
  try {
    $('b').focus();
    const one = toast('First', { action: 'Undo' }), two = toast('Second', { action: 'Retry' });
    await frames();
    await press('F8');
    eq([document.activeElement?.id, seen.splice(0)], ['b', [false]], 'no data-hotkey: not moved, not prevented');
    region().dataset.hotkey = 'F8';
    await press('Shift+F8');
    eq([document.activeElement?.id, seen.splice(0)], ['b', [false]], 'with a modifier it is another key');
    await press('F8');
    eq([document.activeElement === part(toasts()[0], 'action'), seen.splice(0)], [true, [true]], 'the first toast\'s first button, the key prevented');
    await press('Escape');
    eq([await state(one), document.activeElement?.id], ['dismiss', 'b'], 'Escape: dismissed, focus back where it was');
    await press('F8');
    eq(document.activeElement === part(toasts()[0], 'action'), true, 'again, to the toast that is left');
    await press('Enter');
    eq([await state(two), document.activeElement?.id], ['action', 'b'], 'the toast answered: focus back where it was');
  } finally { window.removeEventListener('keydown', hear); }
});

await test('pattern-toast: from no focused element the hotkey\'s Escape leaves focus on none, not on what held it an earlier time', async () => {
  await mount(page());
  region().dataset.hotkey = 'F8';
  const one = toast('First'), two = toast('Second');
  await frames();
  $('b').focus();
  await press('F8');
  await press('Escape');
  eq(await state(one), 'dismiss', 'the first gone');
  document.activeElement.blur();
  await press('F8');
  eq(document.activeElement === part(toasts()[0], 'dismiss'), true, 'in the toast');
  await press('Escape');
  eq([await state(two), document.activeElement === document.body], ['dismiss', true], 'focus on nothing, as before');
});

/** A finger or a pen, by script: the drive has a mouse only. */
const finger = (el, type, x, y, more = {}) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerType: 'touch', pointerId: 71, isPrimary: true, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1, clientX: x, clientY: y, ...more }));
const moved = (t) => parseFloat(getComputedStyle(t).translate) || 0;
/** Down on `el`, along the offsets, and up (or cancelled). Returns the toast's offset before the release. */
const swipe = (el, steps, { end = 'pointerup', ...more } = {}) => {
  const [x, y] = mid(el), t = el.closest('[data-part="toast"]');
  finger(el, 'pointerdown', x, y, more);
  for (const [dx, dy] of steps) finger(el, 'pointermove', x + dx, y + dy, more);
  const at = moved(t);
  const [dx, dy] = steps.at(-1) ?? [0, 0];
  finger(el, end, x + dx, y + dy, more);
  return at;
};

await test('pattern-toast: a swipe towards the inline end by touch or pen follows the finger and dismisses it, resolving to swipe', async () => {
  for (const pointerType of ['touch', 'pen']) {
    await mount(page());
    const one = toast('Saved');
    await frames();
    const at = swipe(part(toasts()[0], 'content'), [[20, 2], [90, 3]], { pointerType });
    eq([at, await state(one), toasts().length], [90, 'swipe', 0], `${pointerType}: it went with the finger, and past the distance it is gone`);
  }
});

await test('pattern-toast: let go early, a swipe goes back; a mouse, a swipe the other way and a vertical drag move nothing; a cancelled one goes back', async () => {
  await mount(page());
  const one = toast('Saved');
  await frames();
  const t = toasts()[0], c = part(t, 'content');
  const short = swipe(c, [[30, 0]]);
  await wait(250); // it eases back
  eq([short, moved(t), await state(one)], [30, 0, 'pending'], 'short of the distance: it followed, then went back');
  eq([swipe(c, [[90, 0]], { pointerType: 'mouse' }), await state(one)], [0, 'pending'], 'a mouse does not swipe');
  eq([swipe(c, [[-90, 0]]), await state(one)], [0, 'pending'], 'towards the inline start: nothing');
  eq([swipe(c, [[5, 40], [90, 60]]), await state(one)], [0, 'pending'], 'a drag that began down the page is a scroll');
  const cancelled = swipe(c, [[90, 0]], { end: 'pointercancel' });
  await wait(250);
  eq([cancelled, moved(t), await state(one)], [90, 0, 'pending'], 'cancelled by the browser: back');
  part(t, 'dismiss').click();
  eq(await one, 'dismiss', 'dismissed');
});

await test('pattern-toast: under rtl the swipe that dismisses is leftwards', async () => {
  await mount(`<div dir="rtl">${page()}</div>`);
  const one = toast('Saved');
  await frames();
  const c = part(toasts()[0], 'content');
  eq([swipe(c, [[90, 0]]), await state(one)], [0, 'pending'], 'rightwards: the inline start, nothing');
  eq([swipe(c, [[-90, 0]]), await state(one)], [-90, 'swipe'], 'leftwards: it followed and went');
});

await test('pattern-toast: a press on a button still clicks it; a pen\'s drag begun on one does not; a finger\'s short drag does where a click comes', async () => {
  await mount(page());
  const one = toast('Saved', { action: 'Undo' });
  await frames();
  let act = part(toasts()[0], 'action');
  swipe(act, [[30, 0]], { pointerType: 'pen' });
  act.click();
  eq(await state(one), 'pending', 'the click after a pen\'s swipe is not the button\'s');
  await wait(30);
  swipe(act, [[3, 1]], { pointerType: 'pen' });
  act.click();
  eq(await state(one), 'action', 'a press that barely moved is a press');
  const two = toast('Saved', { action: 'Undo' });
  await frames();
  act = part(toasts()[0], 'action');
  eq(swipe(act, [[12, 0]]), 12, 'past the slop: the toast followed the finger');
  act.click();
  eq(await state(two), 'action', 'and the click the browser sent for that press acts');
});

await test('pattern-toast: the time stands still while a finger holds it', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  const one = toast('Held', { timeout: 120 });
  await frames();
  const c = part(toasts()[0], 'content'), [x, y] = mid(c);
  finger(c, 'pointerdown', x, y);
  await wait(300);
  eq(await state(one), 'pending', 'held: still there');
  finger(c, 'pointerup', x, y);
  await wait(250);
  eq(await state(one), 'timeout', 'let go: it ran out');
});

await test('pattern-toast: a pen that drifts off before it swipes and lifts elsewhere holds the time no longer', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  const one = toast('Held', { timeout: 120 });
  await frames();
  const c = part(toasts()[0], 'content'), [x, y] = mid(c);
  finger(c, 'pointerdown', x, y, { pointerType: 'pen' });
  finger(toasts()[0], 'pointerleave', x - 200, y, { pointerType: 'pen' });
  await wait(250);
  eq(await state(one), 'timeout', 'gone: it ran out');
});

await test('pattern-toast: while a finger holds it, another reason ending does not run the time', async () => {
  await mount(page());
  await drive([{ move: [5, 5] }]);
  const one = toast('Held', { timeout: 120 });
  await frames();
  const c = part(toasts()[0], 'content'), [x, y] = mid(c);
  finger(c, 'pointerdown', x, y);
  away();
  back();
  await wait(300);
  eq(await state(one), 'pending', 'still held');
  finger(c, 'pointerup', x, y);
  await wait(250);
  eq(await state(one), 'timeout', 'let go: it ran out');
});

await test('pattern-toast: in a frame that never had focus the time runs; once the frame has had it and lost it, a toast waits', async () => {
  await mount(`${page()}<iframe id="fr" title="framed" style="width:420px;height:200px" srcdoc="<style>section{inset:auto 0 0 auto;margin:0}</style><section class='toasts' aria-label='Notifications'></section><button id='in'>In</button><script type='module'>import { toast } from '/kit/core/toast.js'; window.toast = toast;</script>"></iframe>`);
  await drive([{ move: [5, 5] }]);
  const frame = /** @type {HTMLIFrameElement} */ ($('fr'));
  await until(() => !!(/** @type {any} */ (frame.contentWindow)).toast, 3000);
  const inner = /** @type {any} */ (frame.contentWindow);
  eq(inner.document.hasFocus(), false, 'the frame has no focus');
  let how = 'pending';
  inner.toast('Framed', { timeout: 120 }).then((h) => { how = h; });
  await wait(350);
  eq(how, 'timeout', 'never focused: it ran out');
  const at = () => { const a = r(frame), b = r(inner.document.getElementById('in')); return [a.left + frame.clientLeft + b.left + b.width / 2, a.top + frame.clientTop + b.top + b.height / 2]; };
  await drive([{ click: at() }]);
  await until(() => inner.document.hasFocus(), 1000);
  await drive([{ click: mid($('b')) }]);
  await until(() => !inner.document.hasFocus(), 1000);
  how = 'pending';
  inner.toast('Framed', { timeout: 120 }).then((h) => { how = h; });
  await wait(350);
  eq(how, 'pending', 'focus was there and left: it waits');
  await drive([{ click: at() }]);
  await wait(300);
  eq(how, 'timeout', 'back: it ran out');
});

await test('pattern-toast: when the place focus came from can no longer take it, Escape gives it to the next toast', async () => {
  await mount(page(14, '<div id="pane"><input id="field" aria-label="Field"></div>'));
  region().dataset.hotkey = 'F8';
  const one = toast('First'), two = toast('Second');
  await frames();
  $('field').focus();
  await press('F8');
  $('pane').hidden = true;
  await press('Escape');
  eq([await state(one), document.activeElement === part(toasts()[0], 'dismiss')], ['dismiss', true], 'focus on the next toast, not lost');
  part(toasts()[0], 'dismiss').click();
  await two;
});

await test('pattern-toast: a toast leaves vertical scrolling to the browser, and its way back is animated only where motion is not reduced', async () => {
  await mount(page());
  const one = toast('Saved');
  await frames();
  const t = toasts()[0], s = getComputedStyle(t);
  eq([s.touchAction, s.transitionProperty], ['pan-y pinch-zoom', 'translate'], 'the browser keeps vertical pans; translate eases back');
  const [x, y] = mid(part(t, 'content'));
  finger(part(t, 'content'), 'pointerdown', x, y);
  finger(part(t, 'content'), 'pointermove', x + 30, y);
  eq(getComputedStyle(t).transitionDuration, '0s', 'no easing while it follows the finger');
  finger(part(t, 'content'), 'pointercancel', x + 30, y);
  const sheet = [...document.styleSheets].find((k) => k.href?.endsWith('toast.css'));
  eq([...sheet.cssRules[0].cssRules].some((r) => r.media?.mediaText.includes('prefers-reduced-motion') && /transition:\s*none/.test(r.cssText)), true, 'under reduced motion it has no transition');
  part(t, 'dismiss').click();
  await one;
});
