// The controls' corner shape (L-091, D87): --radius-corner-style on a scope sets the corner-shape of a button and the text controls. Round by default; squircle where the engine has corner-shape.
import { eq, test, mount } from './harness.js';

const TAGS = ['ui-button', 'ui-input', 'ui-number', 'ui-textarea', 'ui-select', 'ui-combobox', 'ui-date-picker'];
const supported = CSS.supports('corner-shape', 'squircle');
const $ = (id) => document.getElementById(id);
const markup = (style) => `<div class="scope" style="font-size:14px;${style}">${TAGS.map((t, i) => `<${t} id="c${i}" aria-label="Control ${i}">${t === 'ui-button' ? 'Save' : ''}</${t}>`).join('')}</div>`;
/** The shape a control's top-left corner computes to, or its private property where the engine has no corner-shape. */
const shape = (el) => supported ? getComputedStyle(el).getPropertyValue('corner-top-left-shape').trim() : getComputedStyle(el).getPropertyValue(`--_${el.localName.slice(3)}-corner-shape`).trim();
/** What a keyword computes to here: the engine's own spelling of it (squircle may compute as superellipse(2)), or the keyword where the engine has no corner-shape. */
const as = (kw) => { if (!supported) return kw; const i = document.createElement('i'); i.style.cornerShape = kw; document.body.append(i); const v = getComputedStyle(i).getPropertyValue('corner-top-left-shape').trim(); i.remove(); return v; };

await test('corner shape: round by default on the button and the text controls', async () => {
  await mount(markup(''));
  TAGS.forEach((t, i) => eq(shape($(`c${i}`)), as('round'), `${t} by default`));
});

await test('corner shape: --radius-corner-style: squircle on a scope makes every control squircle, the radius unchanged', async () => {
  await mount(markup(''));
  const before = TAGS.map((_, i) => getComputedStyle($(`c${i}`)).borderTopLeftRadius);
  await mount(markup('--radius-corner-style:squircle'));
  TAGS.forEach((t, i) => {
    eq(shape($(`c${i}`)), as('squircle'), `${t} under squircle`);
    eq(getComputedStyle($(`c${i}`)).borderTopLeftRadius, before[i], `${t} radius`);
  });
});

await test('corner shape: a page sets one control back with its own property', async () => {
  await mount(markup('--radius-corner-style:squircle').replace('id="c0"', 'id="c0" style="--button-corner-shape:round"'));
  eq(shape($('c0')), as('round'), 'the button, set back');
  eq(shape($('c1')), as('squircle'), 'the input beside it');
});
