// Tests of the password pattern (kit/patterns/password): a native password input drawn as a ui-input. A test loads its own CSS; what it must look like is read off a ui-input beside it.
import '../components/input/input.define.js';
import '../components/field/field.define.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, drive, color, soon } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/password/password.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('password.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="width:300px;font-size:${f}px;${extra}"><ui-input id="k" aria-label="Name"></ui-input><input class="password" type="password" id="p" aria-label="Password"></div>`;
const look = (el) => { const s = getComputedStyle(el); return [s.borderTopWidth, s.borderTopColor, s.borderTopLeftRadius, s.backgroundColor, s.boxShadow, s.color, s.fontSize, s.fontFamily, s.fontWeight, s.opacity]; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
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
