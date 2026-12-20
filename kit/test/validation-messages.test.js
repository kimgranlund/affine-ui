// The validation messages of the base controls as phrases (docs/loops/locale/plan.md P8; D127): today's English with no provider,
// a page's table for the nearest lang when there is one, and a change of the table while the field is invalid.
import '../components/locale/locale.define.js';
import '../components/input/input.define.js';
import '../components/number/number.define.js';
import '../components/textarea/textarea.define.js';
import '../components/checkbox/checkbox.define.js';
import '../components/switch/switch.define.js';
import '../components/listbox/listbox.define.js';
import '../components/option/option.define.js';
import '../components/combobox/combobox.define.js';
import '../components/upload/upload.define.js';
import '../components/otp/otp.define.js';
import '../components/checkbox-group/checkbox-group.define.js';
import '../components/checkbox/checkbox.define.js';
import '../components/date-picker/date-picker.define.js';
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

// tooShort waits for a user edit, so it cannot be in the table of fields invalid on mount: its own test edits the field, as a user does.
await test('validation messages: tooShort is English with no table, translated with one (params filled), and follows a change of the table', async () => {
  const shortOf = async (root) => { const f = root.querySelector('#short'); f.proposeText('abc', { reason: 'imperative' }); await settled(); return f; };
  const en = await shortOf(await mount('<form lang="fr"><ui-input id="short" aria-label="a" minlength="5"></ui-input></form>'));
  eq([en.validity.tooShort, en.validationMessage], [true, 'Please lengthen this text to 5 characters or more (you are currently using 3 characters).'], 'English with no table');
  const root = await mount(`<ui-locale>${table({ fr: FR })}<form lang="fr"><ui-input id="short" aria-label="a" minlength="5"></ui-input></form></ui-locale>`);
  const f = await shortOf(root);
  eq([f.validity.tooShort, f.validationMessage], [true, 'Allongez à 5 caractères (3 saisis).'], 'French, {min} and {count} filled');
  root.querySelector('script').textContent = JSON.stringify({ fr: { ...FR, tooShort: 'Trop court : {count} sur {min}.' } });
  await settled(); await settled();
  eq(f.validationMessage, 'Trop court : 3 sur 5.', 'a change of the table while invalid');
});

await test('validation messages: a valid field stays valid when the table changes, and a custom message is not replaced', async () => {
  const root = await mount(`<ui-locale>${table({ fr: FR })}<form lang="fr"><ui-input id="ok" aria-label="a" required value="x"></ui-input><ui-input id="custom" aria-label="b"></ui-input></form></ui-locale>`);
  root.querySelector('#custom').setCustomValidity('Mine.');
  root.querySelector('script').textContent = JSON.stringify({ fr: { fillIn: 'Autre.' } });
  await settled(); await settled();
  eq([root.querySelector('#ok').validity.valid, root.querySelector('#ok').validationMessage, root.querySelector('#custom').validationMessage], [true, '', 'Mine.'], 'valid stays valid; custom kept');
});

// P9: the list, upload, code, group and date controls. Each is invalid on mount: [id, markup, today's message].
const opts = '<ui-option value="a">A</ui-option><ui-option value="b">B</ui-option>';
const boxes = '<ui-checkbox value="a" aria-label="A"></ui-checkbox><ui-checkbox value="b" aria-label="B"></ui-checkbox>';
const CASES2 = [
  ['listbox', `<ui-listbox id="listbox" aria-label="a" required>${opts}</ui-listbox>`, 'Please select an item in the list.'],
  ['combobox', `<ui-combobox id="combobox" aria-label="a" multiple required>${opts}</ui-combobox>`, 'Please select an item in the list.'],
  ['file', '<ui-upload id="file" aria-label="a" required></ui-upload>', 'Please choose a file.'],
  ['files', '<ui-upload id="files" aria-label="a" required multiple></ui-upload>', 'Please choose one or more files.'],
  ['otp', '<ui-otp id="otp" aria-label="a" length="6" value="12"></ui-otp>', 'Please enter all 6 characters (you have entered 2).'],
  ['one', `<ui-checkbox-group id="one" aria-label="a" required>${boxes}</ui-checkbox-group>`, 'Please choose at least one.'],
  ['least', `<ui-checkbox-group id="least" aria-label="a" min="2" value="a">${boxes}</ui-checkbox-group>`, 'Please choose at least 2.'],
  ['most', `<ui-checkbox-group id="most" aria-label="a" max="1" value="a b">${boxes}</ui-checkbox-group>`, 'Please choose at most 1.'],
  ['dateBad', '<ui-date-picker id="dateBad" aria-label="a" value="x"></ui-date-picker>', 'Please enter a date as yyyy-mm-dd.'],
  ['rangeBad', '<ui-date-picker id="rangeBad" aria-label="a" mode="range" value="x"></ui-date-picker>', 'Please enter a first and a last date as yyyy-mm-dd – yyyy-mm-dd.'],
  ['rangeOrder', '<ui-date-picker id="rangeOrder" aria-label="a" mode="range" value="2026-11-14/2026-11-10"></ui-date-picker>', 'Please enter a last date on or after the first.'],
  ['dateTimeBad', '<ui-date-picker id="dateTimeBad" aria-label="a" mode="datetime" value="x"></ui-date-picker>', 'Please enter a date and time as yyyy-mm-ddThh:mm.'],
  ['dateUnder', '<ui-date-picker id="dateUnder" aria-label="a" min="2026-05-01" value="2026-04-01"></ui-date-picker>', 'Please choose 2026-05-01 or a later date.'],
  ['dateOver', '<ui-date-picker id="dateOver" aria-label="a" max="2026-05-01" value="2026-06-01"></ui-date-picker>', 'Please choose 2026-05-01 or an earlier date.'],
  ['timeBad', '<ui-date-picker id="timeBad" aria-label="a" mode="time" value="x"></ui-date-picker>', 'Please enter a time as h:mm AM or PM.'],
  ['timeUnder', '<ui-date-picker id="timeUnder" aria-label="a" mode="time" min="09:00" value="08:00"></ui-date-picker>', 'Please choose 9:00 AM or a later time.'],
  ['timeOver', '<ui-date-picker id="timeOver" aria-label="a" mode="time" max="09:00" value="10:00"></ui-date-picker>', 'Please choose 9:00 AM or an earlier time.'],
];
const FR2 = {
  selectItem: 'Choisissez un élément.', fileMissing: 'Choisissez un fichier.', filesMissing: 'Choisissez des fichiers.',
  otpShort: 'Saisissez les {slots} caractères ({count} saisis).', chooseOne: 'Choisissez-en au moins un.', chooseAtLeast: 'Au moins {min}.', chooseAtMost: 'Au plus {max}.',
  amOrPm: '{am} ou {pm}', timeBad: 'Heure : {form}.', dateTimeBad: 'Date et heure : {form}.', dateBad: 'Date : {form}.', rangeBad: 'Deux dates : {form}.', rangeOrder: 'La fin avant le début.',
  timeUnder: 'Dès {time}.', timeOver: "Jusqu'à {time}.", dateUnder: 'Dès le {date}.', dateOver: "Jusqu'au {date}.",
};
const FR2_SAYS = {
  listbox: FR2.selectItem, combobox: FR2.selectItem, file: FR2.fileMissing, files: FR2.filesMissing, otp: 'Saisissez les 6 caractères (2 saisis).',
  one: FR2.chooseOne, least: 'Au moins 2.', most: 'Au plus 1.', dateBad: 'Date : yyyy-mm-dd.', rangeBad: 'Deux dates : yyyy-mm-dd – yyyy-mm-dd.', rangeOrder: 'La fin avant le début.', dateTimeBad: 'Date et heure : yyyy-mm-ddThh:mm.',
  dateUnder: 'Dès le 2026-05-01.', dateOver: "Jusqu'au 2026-05-01.", timeBad: 'Heure : h:mm AM ou PM.', timeUnder: 'Dès 9:00 AM.', timeOver: 'Jusqu\'à 9:00 AM.',
};
const EN2 = Object.fromEntries(CASES2.map(([id, , en]) => [id, en]));
const markup2 = CASES2.map(([, m]) => m).join('');
const say2 = (root) => Object.fromEntries(CASES2.map(([id]) => [id, root.querySelector(`#${id}`).validationMessage]));

await test('validation messages (lists, files, code, group, dates): with no provider each is exactly today\'s English, whatever the lang', async () => {
  const root = await mount(`<form lang="en">${markup2}</form>`);
  eq(say2(root), EN2, 'English');
  const fr = await mount(`<form lang="fr">${markup2}</form>`);
  eq(say2(fr), { ...EN2, timeBad: 'Please enter a time as hh:mm.', timeUnder: 'Please choose 09:00 or a later time.', timeOver: 'Please choose 09:00 or an earlier time.' }, 'English under lang="fr" with no table (fr has a 24-hour clock, D87)');
});

await test('validation messages (lists, files, code, group, dates): the twelve-hour form in ko and en is today\'s with no provider', async () => {
  const root = await mount('<form lang="ko"><ui-date-picker id="ko" aria-label="a" mode="time" value="x"></ui-date-picker></form>');
  eq(root.querySelector('#ko').validationMessage, 'Please enter a time as 오전 or 오후 h:mm.', 'ko: the period first');
});

await test('validation messages (lists, files, code, group, dates): a table translates every one, params filled', async () => {
  const root = await mount(`<ui-locale>${table({ en: FR2 })}<form lang="en">${markup2}</form></ui-locale>`);
  eq(say2(root), FR2_SAYS, 'translated');
});

await test('validation messages (lists, files, code, group, dates): a table change while invalid updates every message; no table puts English back', async () => {
  const root = await mount(`<ui-locale>${table({ en: { selectItem: 'Un.' } })}<form lang="en">${markup2}</form></ui-locale>`);
  const script = root.querySelector('script');
  eq([root.querySelector('#listbox').validationMessage, root.querySelector('#combobox').validationMessage, root.querySelector('#file').validationMessage], ['Un.', 'Un.', 'Please choose a file.'], 'first table');
  script.textContent = JSON.stringify({ en: FR2 });
  await settled(); await settled();
  eq(say2(root), FR2_SAYS, 'edited');
  script.textContent = '{}';
  await settled(); await settled();
  eq(say2(root), EN2, 'English back');
});
