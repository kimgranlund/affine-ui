// The validation messages of the base controls as phrases (docs/loops/locale/plan.md P8; D127): today's English with no provider,
// a page's table for the nearest lang when there is one, and a change of the table while the field is invalid.
import '../components/locale/locale.define.js';
import '../components/input/input.define.js';
import '../components/number/number.define.js';
import '../components/textarea/textarea.define.js';
import '../components/checkbox/checkbox.define.js';
import '../components/switch/switch.define.js';
import { settled } from '../core/signals.js';
import { eq, test, mount } from './harness.js';

const table = (json) => `<script type="application/json" data-part="phrases">${JSON.stringify(json)}</script>`;
// Each field is invalid on mount, by its own rule: [id, markup, today's message].
const CASES = [
  ['required', '<ui-input id="required" aria-label="a" required></ui-input>', 'Please fill in this field.'],
  ['email', '<ui-input id="email" aria-label="a" type="email" value="x"></ui-input>', 'Please enter an email address.'],
  ['url', '<ui-input id="url" aria-label="a" type="url" value="x y"></ui-input>', 'Please enter a URL.'],
  ['pattern', '<ui-input id="pattern" aria-label="a" pattern="[0-9]+" value="x"></ui-input>', 'Please match the requested format.'],
  ['tooLong', '<ui-textarea id="tooLong" aria-label="a" maxlength="3" value="abcdef"></ui-textarea>', 'Please shorten this text to 3 characters or less (you are currently using 6 characters).'],
  ['numberBad', '<ui-number id="numberBad" aria-label="a" value="abc"></ui-number>', 'Please enter a number.'],
  ['numberUnder', '<ui-number id="numberUnder" aria-label="a" min="5" value="2"></ui-number>', 'Please enter 5 or more.'],
  ['numberOver', '<ui-number id="numberOver" aria-label="a" max="1" value="9"></ui-number>', 'Please enter 1 or less.'],
  ['numberRequired', '<ui-number id="numberRequired" aria-label="a" required></ui-number>', 'Please fill in this field.'],
  ['checkbox', '<ui-checkbox id="checkbox" aria-label="a" required></ui-checkbox>', 'Please turn this on to continue.'],
  ['switch', '<ui-switch id="switch" aria-label="a" required></ui-switch>', 'Please turn this on to continue.'],
];
const FR = {
  fillIn: 'Veuillez remplir ce champ.', emailMismatch: 'Entrez une adresse e-mail.', urlMismatch: 'Entrez une URL.', patternMismatch: 'Respectez le format demandé.',
  tooLong: 'Raccourcissez à {max} caractères ({count} saisis).', tooShort: 'Allongez à {min} caractères ({count} saisis).',
  numberBad: 'Entrez un nombre.', numberUnder: 'Entrez {min} ou plus.', numberOver: 'Entrez {max} ou moins.', turnOn: 'Activez ceci pour continuer.',
};
const FR_SAYS = {
  required: FR.fillIn, email: FR.emailMismatch, url: FR.urlMismatch, pattern: FR.patternMismatch, tooLong: 'Raccourcissez à 3 caractères (6 saisis).',
  numberBad: FR.numberBad, numberUnder: 'Entrez 5 ou plus.', numberOver: 'Entrez 1 ou moins.', numberRequired: FR.fillIn, checkbox: FR.turnOn, switch: FR.turnOn,
};
const say = (root) => Object.fromEntries(CASES.map(([id]) => [id, root.querySelector(`#${id}`).validationMessage]));
const markup = CASES.map(([, m]) => m).join('');

await test('validation messages: with no provider each is exactly today\'s English, whatever the lang', async () => {
  const root = await mount(`<form lang="fr">${markup}</form>`);
  eq(say(root), Object.fromEntries(CASES.map(([id, , en]) => [id, en])), 'English under lang="fr" with no table');
  eq(root.querySelector('#required').validity.valueMissing, true, 'still invalid by the same flag');
});

await test('validation messages: a table for the nearest lang translates every one, params filled; another lang stays English', async () => {
  const root = await mount(`<ui-locale>${table({ fr: FR })}<form lang="fr">${markup}</form><form lang="en">${markup.replace(/ id="/g, ' data-x="')}</form></ui-locale>`);
  const fr = root.querySelector('form[lang="fr"]');
  eq(say(fr), FR_SAYS, 'French');
  eq(root.querySelector('form[lang="en"] ui-input[required]').validationMessage, 'Please fill in this field.', 'en: the class default');
});

await test('validation messages: a table change while the field is invalid updates validationMessage, and removing the table puts English back', async () => {
  const root = await mount(`<ui-locale>${table({ fr: { fillIn: 'Un.' } })}<form lang="fr">${markup}</form></ui-locale>`);
  const script = root.querySelector('script');
  eq(root.querySelector('#required').validationMessage, 'Un.', 'the first table');
  eq(root.querySelector('#email').validationMessage, 'Please enter an email address.', 'a key the table lacks stays English');
  script.textContent = JSON.stringify({ fr: FR });
  await settled(); await settled();
  eq(say(root), FR_SAYS, 'the table edited: every message follows while invalid');
  eq(root.querySelector('#required').matches(':state(invalid)'), true, 'still invalid');
  script.textContent = JSON.stringify({ fr: { ...FR, fillIn: 'Deux.' } });
  await settled(); await settled();
  eq([root.querySelector('#required').validationMessage, root.querySelector('#numberRequired').validationMessage], ['Deux.', 'Deux.'], 'a second edit');
  script.textContent = '{}';
  await settled(); await settled();
  eq(say(root), Object.fromEntries(CASES.map(([id, , en]) => [id, en])), 'no phrases: English');
});

await test('validation messages: a valid field stays valid when the table changes, and a custom message is not replaced', async () => {
  const root = await mount(`<ui-locale>${table({ fr: FR })}<form lang="fr"><ui-input id="ok" aria-label="a" required value="x"></ui-input><ui-input id="custom" aria-label="b"></ui-input></form></ui-locale>`);
  root.querySelector('#custom').setCustomValidity('Mine.');
  root.querySelector('script').textContent = JSON.stringify({ fr: { fillIn: 'Autre.' } });
  await settled(); await settled();
  eq([root.querySelector('#ok').validity.valid, root.querySelector('#ok').validationMessage, root.querySelector('#custom').validationMessage], [true, '', 'Mine.'], 'valid stays valid; custom kept');
});
