// The beforechange rows of ui-upload: the shape every rows file copies is in ../beforechange.test.js. A drop is a dispatched DragEvent with a
// DataTransfer (no engine lets a test drive a real drag), and the picker's return is the hidden input's files set and its change dispatched.
import '../../components/upload/upload.define.js';
import { drive, mid } from '../harness.js';

/** What `static agent` must hold on each tag of this file. */
export const agents = {
  'ui-upload': { component: 'upload', key: 'value', state: ['accept', 'multiple', 'required'], actions: ['clear'] },
};

const file = (name) => new File([name], name, { type: 'text/plain' });
const transfer = (files) => { const dt = new DataTransfer(); for (const f of files) dt.items.add(f); return dt; };
const A = file('a.txt');
const dropOn = (el, files) => el.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer(files), bubbles: true, cancelable: true }));
const pick = (el, files) => { const input = el.querySelector(':scope > [data-part="file"]'); input.files = transfer(files).files; input.dispatchEvent(new Event('change', { bubbles: true })); };
const clearPart = (el) => el.querySelector(':scope > [data-part="clear"]');
// What refusing must leave as it was: the files, what the list shows and what the hidden input holds.
const state = (el) => [el.value.map((f) => f.name), el.querySelector(':scope > [data-part="list"]').textContent, el.querySelector(':scope > [data-part="file"]').files.length];
const one = { value: [A], previous: [] };
const none = { value: [], previous: [A] };
const markup = '<ui-upload name="files" aria-label="Attachments"></ui-upload>';
const filled = (el) => { el.value = [A]; };

export default [
  { name: 'ui-upload: a drop', markup, key: 'value', state, gesture: (el) => { dropOn(el, [A]); }, changes: [{ ...one, reason: 'input-change', source: 'programmatic' }] },
  { name: 'ui-upload: the picker returns a file', markup, key: 'value', state, gesture: (el) => { pick(el, [A]); }, changes: [{ ...one, reason: 'input-change', source: 'programmatic' }] },
  { name: 'ui-upload: a real mouse click on the clear part', markup, setup: filled, key: 'value', state, gesture: (el) => drive([{ click: mid(clearPart(el)) }]), changes: [{ ...none, reason: 'press', source: 'mouse' }] },
  { name: 'ui-upload: Enter on the clear part', markup, setup: filled, key: 'value', state, gesture: async (el) => { clearPart(el).focus(); await drive([{ press: 'Enter' }]); }, changes: [{ ...none, reason: 'press', source: 'keyboard' }] },
  { name: 'ui-upload: an agent\'s clear()', markup, setup: filled, key: 'value', state, action: ['clear'], changes: [{ ...none, reason: 'imperative', source: 'agent' }] },
  { name: 'ui-upload: a script\'s clear()', markup, setup: filled, key: 'value', state, action: ['clear'], as: null, changes: [{ ...none, reason: 'imperative', source: 'programmatic' }] },
  { name: 'ui-upload: clear() on an empty list is no change', markup, key: 'value', state, action: ['clear'], changes: [] },
  { name: 'ui-upload: disabled, a drop and clear() change nothing', markup: '<ui-upload name="files" aria-label="Attachments" disabled></ui-upload>', key: 'value', state, gesture: (el) => { dropOn(el, [A]); el.clear(); }, changes: [] },
  { name: 'ui-upload: a property write fires nothing', markup, key: 'value', state, gesture: (el) => { el.value = [A]; }, changes: [] },
  { name: 'ui-upload: a form reset fires nothing', markup: `<form>${markup}</form>`, pick: (root) => root.firstElementChild, setup: filled, key: 'value', state, gesture: (el) => { el.closest('form').reset(); }, changes: [] },
];
