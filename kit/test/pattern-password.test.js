// Tests of the password pattern (kit/patterns/password): a native password input drawn as a ui-input. A test loads its own CSS; what it must look like is read off a ui-input beside it.
import '../components/input/input.define.js';
import '../components/field/field.define.js';
import '../components/button/button.define.js';
import { revealPassword } from '../core/password.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, press, color, soon, near } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/password/password.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('password.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="width:300px;font-size:${f}px;${extra}"><ui-input id="k" aria-label="Name"></ui-input><input class="password" type="password" id="p" aria-label="Password"></div>`;
const look = (el) => { const s = getComputedStyle(el); return [s.borderTopWidth, s.borderTopColor, s.borderTopLeftRadius, s.backgroundColor, s.boxShadow, s.color, s.fontSize, s.fontFamily, s.fontWeight, s.opacity]; };
const still = async () => { await settled(); await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))); };

await test('pattern password: geometry at 10, 14 and 22px is a ui-input\'s: its box, its corners, its ground and where its text starts', async () => {
  for (const f of [10, 14, 22]) {
    await mount(markup(f)); await still();
    const k = $('k'), p = $('p'), a = k.getBoundingClientRect(), b = p.getBoundingClientRect(), s = getComputedStyle(p);
    near(b.height, a.height, `${f}: height`); near(b.width, a.width, `${f}: width`);
    eq(look(p), look(k), `${f}: look`);
    near(parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft), k.querySelector('[data-part="text"]').getBoundingClientRect().left - a.left, `${f}: where the text starts`);
  }
});

for (const scheme of ['light', 'dark']) await test(`pattern password in ${scheme}: the look and the placeholder's colour are a ui-input's; with type="text" the look stays`, async () => {
  await mount(markup(14, `color-scheme:${scheme}`)); await still();
  eq(look($('p')), look($('k')), 'look');
  $('p').placeholder = 'Password';
  const i = Object.assign(document.createElement('i'), { style: 'color:var(--color-faint)' }); $('w').append(i);
  eq([getComputedStyle($('p'), '::placeholder').color, getComputedStyle($('p'), '::placeholder').opacity], [getComputedStyle(i).color, '1'], 'placeholder');
  const before = look($('p')); $('p').type = 'text'; eq(look($('p')), before, 'shown as text');
});

await test('pattern password: the focus ring is a ui-input\'s, and an invalid or a disabled one is drawn as one', async () => {
  await mount(markup(14)); await still();
  const ring = (el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.outlineOffset]; };
  $('k').focus(); await still(); const want = ring($('k'));
  eq(want[0], 'solid', 'a ui-input has a ring');
  $('p').focus(); await still(); eq(ring($('p')), want, 'ring');
  $('p').blur();
  $('p').setAttribute('aria-invalid', 'true'); eq(getComputedStyle($('p')).borderTopColor, color('var(--color-critical)'), 'aria-invalid');
  $('p').setAttribute('aria-invalid', 'false'); eq(getComputedStyle($('p')).borderTopColor === color('var(--color-critical)'), false, 'aria-invalid="false" is not invalid');
  $('p').disabled = true; $('k').disabled = true; await still(); eq(getComputedStyle($('p')).opacity, getComputedStyle($('k')).opacity, 'disabled');
});

await test('pattern password in a ui-field: the label names it, the field\'s error draws it invalid, and a failed submit shows the browser\'s message and draws it too', async () => {
  await mount('<form id="f"><ui-field label="Password" help="At least 12 characters." id="d"><input class="password" type="password" name="password" id="p" required></ui-field></form>');
  await soon();
  const p = $('p'), d = $('d'), red = color('var(--color-critical)'), help = d.querySelector('[data-part="help"]');
  eq([p.labels[0].textContent, p.getAttribute('aria-describedby') === help.id], ['Password', true], 'named and described');
  d.error = 'The email or the password is wrong.'; await soon();
  eq([getComputedStyle(p).borderTopColor, help.textContent], [red, 'The email or the password is wrong.'], 'the error');
  d.error = ''; await soon();
  eq([getComputedStyle(p).borderTopColor === red, help.textContent], [false, 'At least 12 characters.'], 'the error taken away');
  $('f').requestSubmit(); await soon();
  eq([getComputedStyle(p).borderTopColor, help.textContent === p.validationMessage && !!p.validationMessage], [red, true], 'a failed submit');
});

await test('pattern password: typed into, it keeps the value and submits it; a public property on an ancestor reaches it; hidden takes no space', async () => {
  await mount('<form id="f" style="--pattern-password-bg:rgb(1, 2, 3);--pattern-password-height:50px"><input class="password" type="password" name="password" id="p" aria-label="Password"></form>');
  const p = $('p'); p.focus();
  await drive([{ type: 'open sesame' }]);
  eq([p.value, new FormData($('f')).get('password')], ['open sesame', 'open sesame'], 'typed');
  eq([getComputedStyle(p).backgroundColor, p.getBoundingClientRect().height], ['rgb(1, 2, 3)', 50], 'public properties');
  p.hidden = true; eq(p.getBoundingClientRect().height, 0, 'hidden');
});

// revealPassword (kit/core/password.js): the button that shows the password.
const wire = async (attrs = '', button = '<ui-button id="b">Show password</ui-button>') => {
  await mount(`<form id="f"><input class="password" type="password" name="password" id="p" aria-label="Password" value="open sesame"${attrs}>${button}<button id="go">Send</button></form>`);
  await soon();
  $('f').addEventListener('submit', (e) => e.preventDefault());
  return { p: $('p'), b: $('b'), release: revealPassword($('p'), $('b')) };
};
const middle = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
const now = ({ p, b }) => [p.type, b.getAttribute('aria-pressed')];
const HIDDEN = ['password', 'false'], SHOWN = ['text', 'true'];

for (const [what, button] of [['a ui-button', undefined], ['a native button', '<button type="button" id="b">Show password</button>']]) await test(`revealPassword with ${what}: a trusted click shows the password and the next hides it; the field keeps the focus, the selection, its value and its look, the button its label, and no input or change fires`, async () => {
  const w = await wire('', button), { p, b, release } = w;
  try {
    eq([now(w), b.textContent.trim()], [HIDDEN, 'Show password'], 'wired: hidden');
    let events = 0; for (const type of ['input', 'change', 'focusout']) p.addEventListener(type, () => { events++; });
    p.focus(); p.setSelectionRange(2, 6, 'backward'); await drive([{ move: middle(b) }]); await still();
    const before = look(p);
    await drive([{ click: middle(b) }]); await still();
    eq([now(w), document.activeElement === p, p.selectionStart, p.selectionEnd, p.selectionDirection, p.value], [SHOWN, true, 2, 6, 'backward', 'open sesame'], 'shown');
    eq(look(p), before, 'the look');
    await drive([{ type: 'X' }]);
    eq(p.value, 'opX' + 'sesame'.slice(1), 'typing goes on where it was'); events = 0;
    p.setSelectionRange(1, 1);
    await drive([{ click: middle(b) }]);
    eq([now(w), document.activeElement === p, p.selectionStart, b.textContent.trim(), events], [HIDDEN, true, 1, 'Show password', 0], 'hidden again');
    p.blur(); await drive([{ click: middle(b) }]);
    eq([now(w), document.activeElement === p], [SHOWN, false], 'pressed with the focus elsewhere: shown, and the field does not take it');
  } finally { release(); }
});

await test('revealPassword: Tab to the button, then Enter shows it and Space hides it, the focus staying on the button', async () => {
  const w = await wire(), { p, b, release } = w;
  try {
    p.focus(); await press('Tab'); eq(document.activeElement, b, 'on the button');
    await press('Enter'); eq([now(w), document.activeElement === b], [SHOWN, true], 'Enter');
    await press(' '); eq([now(w), document.activeElement === b], [HIDDEN, true], 'Space');
  } finally { release(); }
});

await test('revealPassword: shown, the field turns to a password again on its form\'s submit and reset, before the form\'s own listeners, and on pagehide; another form\'s submit and a submit the browser refuses leave it', async () => {
  const w = await wire(), { p, b, release } = w, f = $('f'), seen = [];
  const other = Object.assign(document.createElement('form'), { innerHTML: '<button></button>' }); f.after(other); other.addEventListener('submit', (e) => e.preventDefault());
  const show = () => { if (p.type === 'password') b.click(); eq(now(w), SHOWN, 'shown first'); };
  for (const type of ['submit', 'reset']) f.addEventListener(type, () => seen.push([type, p.type]), { capture: true });
  try {
    show(); other.requestSubmit(); eq(now(w), SHOWN, 'another form');
    p.required = true; p.value = ''; f.requestSubmit(); eq([now(w), seen.length], [SHOWN, 0], 'refused: no submit event'); p.value = 'x';
    await drive([{ click: middle($('go')) }]); eq([now(w), seen], [HIDDEN, [['submit', 'password']]], 'submit');
    show(); f.reset(); eq([now(w), seen.at(-1), p.value], [HIDDEN, ['reset', 'password'], 'open sesame'], 'reset');
    show(); window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })); eq(now(w), HIDDEN, 'pagehide');
    f.id = 'g'; const far = document.createElement('div'); f.after(far); far.append(p); p.setAttribute('form', 'g');
    show(); f.requestSubmit(); eq(now(w), HIDDEN, 'a field joined to the form by its form attribute');
  } finally { release(); }
});

await test('revealPassword: while shown the field has autocapitalize="off" and spellcheck="false", its own where it wrote them, and none of the script\'s after', async () => {
  const at = (p) => [p.getAttribute('autocapitalize'), p.getAttribute('spellcheck')];
  let w = await wire(); eq(at(w.p), [null, null], 'hidden');
  w.b.click(); eq(at(w.p), ['off', 'false'], 'shown'); w.b.click(); eq(at(w.p), [null, null], 'hidden again'); w.release();
  w = await wire(' spellcheck="true"');
  w.b.click(); eq(at(w.p), ['off', 'true'], 'the author\'s stays, shown'); w.release(); eq(at(w.p), [null, 'true'], 'and after');
});

await test('revealPassword: the release hides it, puts the button back and stops listening; a second call for the field releases the first; a field shown at the call starts hidden; what is no input throws a TypeError', async () => {
  const w = await wire('', '<ui-button id="b">Show password</ui-button><ui-button id="c" aria-pressed="false">Show</ui-button>'), { p, b, release } = w, c = $('c');
  b.click(); eq(now(w), SHOWN, 'shown'); release();
  eq([p.type, b.hasAttribute('aria-pressed')], ['password', false], 'released');
  b.click(); eq([p.type, b.hasAttribute('aria-pressed')], ['password', false], 'the button is let go'); release();
  const first = revealPassword(p, b); b.click();
  const second = revealPassword(p, c);
  eq([p.type, b.hasAttribute('aria-pressed'), c.getAttribute('aria-pressed')], ['password', false, 'false'], 'the second call released the first');
  first(); c.click(); eq([p.type, c.getAttribute('aria-pressed')], ['text', 'true'], 'the old release does nothing to the new one');
  second(); eq([p.type, c.getAttribute('aria-pressed')], ['password', 'false'], 'the author\'s aria-pressed stays');
  for (const bad of [[$('f'), b], [null, b], [p, null]]) { let name = ''; try { revealPassword(...bad); } catch (e) { name = e.name; } eq(name, 'TypeError', 'refused'); }
});
