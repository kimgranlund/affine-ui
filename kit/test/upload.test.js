// Tests of ui-upload (kit/components/upload, D57). Presses and keys are trusted, through drive(). A drag cannot be driven: drops are
// dispatched DragEvents carrying a DataTransfer, which Chromium, Firefox and WebKit all let a page build and fill with File objects.
// A real file picker cannot be driven headless either: the tests assert that the hidden input receives the click that opens it (the
// click's default is prevented, so no picker is left pending), and give the input its files through a DataTransfer and a dispatched change.
import '../components/upload/upload.define.js';
import { UIUpload } from '../components/upload/upload.js';
import { settled, signal } from '../core/signals.js';
import { provideLocale } from '../core/locale.js';
import { eq, test, mount, form, drive, mid, wait } from './harness.js';

const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const upload = (attrs = '', inner = '') => `<ui-upload name="files" aria-label="Attachments"${attrs}>${inner}</ui-upload>`;
const part = (el, name) => el.querySelector(`:scope > [data-part="${name}"]`);
const file = (name, type = 'text/plain') => new File([name], name, { type });
/** A DataTransfer holding these files. */
const transfer = (files) => { const dt = new DataTransfer(); for (const f of files) dt.items.add(f); return dt; };
/** A dispatched drag event of this type over `target`, carrying the files; returns whether the element cancelled it. */
const drag = (target, type, files) => !target.dispatchEvent(new DragEvent(type, { dataTransfer: transfer(files), bubbles: true, cancelable: true }));
const drop = async (el, files) => { drag(el, 'dragenter', files); drag(el, 'dragover', files); const took = drag(el, 'drop', files); await settled(); return took; };
/** What the picker would return: the files put in the hidden input and its change fired, as a browser does. */
const pick = async (el, files) => { const input = part(el, 'file'); input.files = transfer(files).files; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); await settled(); };
const names = (el) => el.value.map((f) => f.name);
/** Every beforechange, input, change, click and cancel that bubbles to the document, by its target's tag. */
const hear = () => {
  const log = [];
  const on = (e) => log.push(`${e.type}@${e.target.localName}${e.type === 'beforechange' ? `:${e.detail.reason}` : ''}`);
  for (const t of ['beforechange', 'input', 'change', 'click', 'cancel']) document.addEventListener(t, on);
  return { log, stop: () => { for (const t of ['beforechange', 'input', 'change', 'click', 'cancel']) document.removeEventListener(t, on); } };
};
/** Counts the clicks the hidden input receives, and whether each came with transient user activation; prevents the picker. */
const clicksOn = (el) => {
  const got = [];
  part(el, 'file').addEventListener('click', (e) => { got.push(navigator.userActivation ? navigator.userActivation.isActive : 'no API'); e.preventDefault(); });
  return got;
};

await test('ui-upload geometry at 10, 14 and 22px: the box H tall, the button and clear parts S tall and one margin from the outer edges, the names between', async () => {
  for (const F of [10, 14, 22]) {
    // From the formula (AGENTS.md): S = 2F − 8, H = 4F − 26, M = (H − S) / 2; nothing is read from the element to make the expectation.
    const S = 2 * F - 8, H = 4 * F - 26, M = (H - S) / 2;
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:${40 * F}px">${upload(' multiple')}</div>`);
    const el = root.firstElementChild, b = el.getBoundingClientRect();
    const button = part(el, 'button').getBoundingClientRect();
    near(b.height, H, `${F}px: the box is H tall`);
    near(button.height, S, `${F}px: the button part is S tall`);
    near(button.left - b.left, M, `${F}px: the button part starts one margin from the outer edge`);
    near(button.top - b.top, M, `${F}px: and one margin from the top`);
    eq(part(el, 'clear').getBoundingClientRect().width, 0, `${F}px: the clear part is not drawn while empty`);
    el.value = [file('report.pdf'), file('photo.png')];
    await settled();
    const clear = part(el, 'clear').getBoundingClientRect(), list = part(el, 'list').getBoundingClientRect();
    near(b.height, el.getBoundingClientRect().height, `${F}px: files listed, the box keeps its height`);
    near(clear.height, S, `${F}px: the clear part is S tall`);
    near(b.right - clear.right, M, `${F}px: the clear part ends one margin from the outer end edge`);
    eq([list.left > button.right, list.right <= clear.left, part(el, 'list').textContent], [true, true, 'report.pdf, photo.png'], `${F}px: the names sit between the two parts`);
    // Narrow, with a long placeholder and then long names: neither pushes a part out of the box; each is cut with an ellipsis.
    const narrow = await mount(`<div class="scope" style="font-size:${F}px;width:${16 * F}px">${upload(' multiple placeholder="Build logs, test reports or screenshots, or drop them here"')}</div>`);
    const n = narrow.firstElementChild, nb = n.getBoundingClientRect(), nl = part(n, 'list');
    eq([nb.width, nl.getBoundingClientRect().right <= nb.right - M + 0.02, nl.scrollWidth > nl.clientWidth, getComputedStyle(nl).textOverflow], [16 * F, true, true, 'ellipsis'], `${F}px narrow: the placeholder is cut inside the box`);
    n.value = [file('build-2026-11-25-full-log.txt'), file('integration-report.txt'), file('screenshot.png')];
    await settled();
    const nc = part(n, 'clear').getBoundingClientRect();
    near(nb.right - nc.right, M, `${F}px narrow: long names, the clear part still ends one margin from the end edge`);
    const ncount = part(n, 'count').getBoundingClientRect();
    eq([nl.getBoundingClientRect().right <= ncount.left + 0.02, ncount.right <= nc.left + 0.02], [true, true], `${F}px narrow: the names, then the count, end before it`);
    eq([nl.clientWidth > 0, nl.getBoundingClientRect().width > parseFloat(getComputedStyle(nl).paddingInlineEnd) + 0.02], [true, true], `${F}px narrow: some of the names still show beside the count (L-514)`);
  }
});

await test('ui-upload: the parts, in order; one tab stop, the button; the hidden input has no name and is never drawn', async () => {
  const el = await mount(upload(' placeholder="or drop them here"'));
  const kids = [...el.childNodes].map((n) => (n.nodeType === 3 ? `text:${n.textContent}` : n.getAttribute('data-part')));
  eq(kids, ['button', 'list', 'count', 'clear', 'file'], 'button first, then list, count, clear and file');
  const list = part(el, 'list'), hint = () => getComputedStyle(list, '::before').content;
  eq([el.matches(':state(empty)'), hint()], [true, '"or drop them here"'], 'empty: the list part draws the placeholder');
  el.value = [file('a.txt')]; await settled();
  eq([el.matches(':state(empty)'), hint(), list.textContent], [false, 'none', 'a.txt'], 'with a file the names take its place');
  el.value = null; await settled();
  const input = part(el, 'file');
  eq([input.type, input.name, input.hidden, input.tabIndex, input.getAttribute('aria-hidden'), input.hasAttribute('data-created'), input.required], ['file', '', true, -1, 'true', true, false], 'the input: hidden, unnamed, not required');
  eq([el.internals.role, el.tabIndex, part(el, 'button').getAttribute('role'), part(el, 'button').tabIndex, part(el, 'button').textContent, part(el, 'clear').hidden], ['group', -1, 'button', 0, 'Choose file', true], 'a group, the button the stop');
  el.multiple = true; await settled();
  eq([part(el, 'button').textContent, input.multiple], ['Choose files', true], 'multiple: the words and the input follow');
  const own = await mount(upload(' accept=".pdf"', '<span data-part="button">Attach the report</span>'));
  eq([part(own, 'button').textContent, part(own, 'button').hasAttribute('data-created'), part(own, 'file').accept], ['Attach the report', false, '.pdf'], 'an author\'s button keeps its words; accept reaches the input');
  const hidden = await mount(upload(' hidden'));
  eq(getComputedStyle(hidden).display, 'none', 'hidden is not drawn');
});

await test('ui-upload: several files, a count part says how many and is never cut, where the names are; one file or none, it is not drawn; plural by the locale (L-513)', async () => {
  for (const F of [10, 14, 22]) {
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:${24 * F}px">${upload(' multiple')}</div>`);
    const el = root.firstElementChild, count = part(el, 'count');
    eq([!!count, count?.hasAttribute('data-created'), count?.getBoundingClientRect().width], [true, true, 0], `${F}px: a created count part, not drawn while empty`);
    el.value = [file('a.txt')]; await settled();
    eq(count.getBoundingClientRect().width, 0, `${F}px: one file, the name alone, no count`);
    el.value = [file('build-2026-11-25-full-log.txt'), file('integration-report.txt'), file('screenshot.png')]; await settled();
    const list = part(el, 'list'), c = count.getBoundingClientRect(), b = el.getBoundingClientRect(), clear = part(el, 'clear').getBoundingClientRect();
    eq([list.scrollWidth > list.clientWidth, count.textContent, c.width > 0, count.scrollWidth <= count.clientWidth], [true, '3 files', true, true], `${F}px: the names are cut, the count is whole`);
    eq([c.left >= list.getBoundingClientRect().right - 0.02, c.right <= clear.left + 0.02, clear.right <= b.right], [true, true, true], `${F}px: the count sits after the names, before the clear part, inside the box`);
    eq(list.textContent, 'build-2026-11-25-full-log.txt, integration-report.txt, screenshot.png', `${F}px: the list part still holds every name, for the live region`);
  }
  const host = await mount('<div lang="fr"></div>');
  provideLocale(host, { phrases: { fr: { fileCount: { one: '{count} fichier', other: '{count} fichiers' } } } }, new AbortController().signal);
  host.innerHTML = upload(' multiple'); await settled();
  const el = host.firstElementChild;
  el.value = [file('a.txt'), file('b.txt')]; await settled();
  eq(part(el, 'count').textContent, '2 fichiers', 'a page\'s table, by plural category');
  el.value = null; await settled();
  eq([part(el, 'count').hidden, part(el, 'count').textContent], [true, ''], 'emptied: hidden, no words');
});

await test('ui-upload: a trusted click, Enter and Space on the button each give the hidden input one click, with user activation; disabled, none', async () => {
  const el = await mount(upload(' multiple'));
  const got = clicksOn(el), button = part(el, 'button');
  const { log, stop } = hear();
  try {
    await drive([{ click: mid(button) }]); await wait(30);
    eq(got.length, 1, 'a click: one click on the input');
    button.focus(); await drive([{ press: 'Enter' }]); await wait(30);
    eq(got.length, 2, 'Enter: one more');
    await drive([{ press: ' ' }]); await wait(30);
    eq(got.length, 3, 'Space: one more');
    eq(got.filter((a) => a === false), [], 'each click on the input came while the page had user activation, as a picker needs');
    eq(log.filter((l) => !l.startsWith('click@span')), [], 'nothing else is heard outside: the input\'s own click stays inside the element');
    el.disabled = true; await settled();
    await drive([{ click: mid(button) }]); button.focus(); await drive([{ press: 'Enter' }, { press: ' ' }]); await wait(30);
    eq([got.length, button.tabIndex, button.getAttribute('aria-disabled'), part(el, 'file').disabled], [3, -1, 'true', true], 'disabled: no click reaches the input, no tab stop');
  } finally { stop(); }
});

await test('ui-upload: the picker\'s files go through the change path; the input\'s own events stay inside; accept and multiple keep what they take', async () => {
  const el = await mount(upload(' multiple accept=".txt, image/*"'));
  const { log, stop } = hear();
  try {
    await pick(el, [file('a.txt'), file('b.pdf', 'application/pdf'), file('c.png', 'image/png')]);
    eq(names(el), ['a.txt', 'c.png'], 'accept: the extension and the type/* match, the pdf is left out');
    eq(log, ['beforechange@ui-upload:input-change', 'input@ui-upload', 'change@ui-upload'], 'beforechange, input and change on the element; the input\'s own input and change are not heard');
    eq([[...part(el, 'file').files].map((f) => f.name), part(el, 'list').textContent, part(el, 'clear').hidden], [['a.txt', 'c.png'], 'a.txt, c.png', false], 'the input holds what the element holds; the names are listed; clear is shown');
    log.length = 0;
    await pick(el, [file('d.pdf', 'application/pdf')]);
    eq([names(el), log], [['a.txt', 'c.png'], []], 'a pick that keeps nothing changes nothing and fires nothing');
    eq([...part(el, 'file').files].map((f) => f.name), ['a.txt', 'c.png'], 'and the input is put back to the element\'s files');
    el.multiple = false; await settled();
    await pick(el, [file('e.txt'), file('f.txt')]);
    eq(names(el), ['e.txt'], 'without multiple the first file is kept');
  } finally { stop(); }
});

await test('ui-upload: a drop sets the value through the change path, :state(over) while files are over it, through a child; accept, multiple and disabled honoured', async () => {
  const el = await mount(upload('', 'drop <b>here</b>'));
  const { log, stop } = hear();
  try {
    eq(drag(el, 'dragenter', [file('a.txt')]), true, 'dragenter with files is cancelled');
    eq([el.matches(':state(over)'), drag(el, 'dragover', [file('a.txt')])], [true, true], 'over, and dragover is cancelled, so a real drop is accepted');
    const b = el.querySelector('b');
    drag(b, 'dragenter', [file('a.txt')]); drag(el, 'dragleave', [file('a.txt')]);
    eq(el.matches(':state(over)'), true, 'a drag into a child keeps it over');
    drag(b, 'dragleave', [file('a.txt')]);
    eq(el.matches(':state(over)'), false, 'leaving the element ends it');
    const text = new DataTransfer(); text.setData('text/plain', 'x');
    eq([el.dispatchEvent(new DragEvent('dragover', { dataTransfer: text, bubbles: true, cancelable: true })), el.matches(':state(over)')], [true, false], 'a drag of text, not files, is left alone');
    eq(await drop(el, [file('one.txt'), file('two.txt')]), true, 'the drop is cancelled, so the browser does not open the file');
    eq([names(el), el.matches(':state(over)')], [['one.txt'], false], 'without multiple the first file; over ends');
    eq(log, ['beforechange@ui-upload:input-change', 'input@ui-upload', 'change@ui-upload'], 'the three events in order');
    el.multiple = true; el.accept = 'image/png'; await settled();
    await drop(el, [file('p.png', 'image/png'), file('q.txt'), file('r.png', 'image/png')]);
    eq(names(el), ['p.png', 'r.png'], 'multiple and accept: the two images');
    log.length = 0;
    await drop(el, [file('s.txt')]);
    eq([names(el), log], [['p.png', 'r.png'], []], 'a drop accept takes none of changes nothing');
    el.disabled = true; await settled();
    eq([drag(el, 'dragenter', [file('t.png', 'image/png')]), el.matches(':state(over)')], [true, false], 'disabled: still cancelled, never over');
    eq(await drop(el, [file('t.png', 'image/png')]), true, 'disabled: the drop is cancelled');
    eq([names(el), log], [['p.png', 'r.png'], []], 'and ignored');
  } finally { stop(); }
});

await test('ui-upload: a submit carries each file under the name; required is invalid while empty; a form reset empties it', async () => {
  const f = await form(`${upload(' multiple required')}<ui-upload name="other" aria-label="Other"></ui-upload>`);
  const el = f.querySelector('ui-upload');
  const sent = [];
  f.addEventListener('submit', (e) => { e.preventDefault(); sent.push(new FormData(f).getAll('files').map((x) => (x instanceof File ? x.name : `not a file: ${x}`))); });
  eq([f.checkValidity(), el.validity.valueMissing, el.matches(':state(invalid)'), el.validationMessage], [false, true, true, 'Please choose one or more files.'], 'required and empty: invalid');
  f.requestSubmit(); await settled();
  eq([sent.length, el.matches(':state(user-invalid)')], [0, true], 'a failed submit sends nothing and tells the person');
  await drop(el, [file('a.txt'), file('b.txt')]); await el.settled;
  eq([f.checkValidity(), el.matches(':state(user-invalid)')], [true, false], 'files: valid');
  f.requestSubmit();
  eq(sent, [['a.txt', 'b.txt']], 'the submit carries each file under the name');
  eq([...new FormData(f).keys()].includes('other'), false, 'an empty upload submits nothing');
  f.reset(); await settled();
  eq([el.value.length, part(el, 'list').textContent, part(el, 'clear').hidden, part(el, 'file').files.length, f.checkValidity()], [0, '', true, 0, false], 'reset: empty again, the input empty, invalid');
});

await test('ui-upload: the clear part empties the list from a click, Enter and Space, and puts focus on the button; clear() is the action', async () => {
  const el = await mount(upload(' multiple'));
  const clear = part(el, 'clear');
  const { log, stop } = hear();
  try {
    await drop(el, [file('a.txt')]);
    eq([clear.hidden, clear.tabIndex, clear.textContent], [false, 0, 'Clear'], 'shown with files, a tab stop');
    log.length = 0;
    await drive([{ click: mid(clear) }]); await settled();
    eq([el.value.length, clear.hidden], [0, true], 'a click clears');
    eq(log.filter((l) => !l.startsWith('click')), ['beforechange@ui-upload:press', 'input@ui-upload', 'change@ui-upload'], 'through the change path, reason press');
    for (const key of ['Enter', ' ']) {
      await drop(el, [file('b.txt')]);
      clear.focus(); await drive([{ press: key }]); await settled();
      eq([el.value.length, document.activeElement === part(el, 'button')], [0, true], `${key === ' ' ? 'Space' : key}: clears, and focus goes to the button`);
    }
    await drop(el, [file('c.txt')]);
    eq([el.clear(), el.value.length, el.clear()], [true, 0, false], 'clear() empties it once; on an empty list it changes nothing');
  } finally { stop(); }
});

await test('ui-upload: a property write sets the files and fires nothing; anything that is not a File is left out', async () => {
  const el = await mount(upload(' multiple'));
  const { log, stop } = hear();
  try {
    el.value = [file('a.txt'), 'b.txt', null];
    await settled();
    eq([names(el), Object.isFrozen(el.value), part(el, 'list').textContent, log], [['a.txt'], true, 'a.txt', []], 'only Files, frozen, listed, silent');
    el.value = '';
    await settled();
    eq([el.value.length, String(el.value), part(el, 'file').files.length], [0, '', 0], '"" empties it, which reads as "" in text');
  } finally { stop(); }
});

// ---- locale (L-232, P6): the created button's and clear part's words are phrases ----
await test('ui-upload: locale, the words are Choose file(s) and Clear with no provider; under a fr table translated, live, with multiple; an author\'s own words are kept', async () => {
  const none = await mount(upload(' multiple'));
  eq([part(none, 'button').textContent, part(none, 'clear').textContent], ['Choose files', 'Clear'], 'no provider: today\'s words');
  const host = await mount('<div lang="fr"></div>');
  const table = signal({ phrases: { fr: { chooseFile: 'Choisir un fichier', chooseFiles: 'Choisir des fichiers', clearFiles: 'Effacer' } } });
  provideLocale(host, table, new AbortController().signal);
  host.innerHTML = upload() + upload(' multiple') + upload('', '<span data-part="button">Mine</span><span data-part="clear">Mienne</span>');
  await settled();
  const [one, many, own] = host.children;
  eq([part(one, 'button').textContent, part(one, 'clear').textContent], ['Choisir un fichier', 'Effacer'], 'fr: single');
  eq(part(many, 'button').textContent, 'Choisir des fichiers', 'fr: multiple');
  eq([part(own, 'button').textContent, part(own, 'clear').textContent], ['Mine', 'Mienne'], 'an author\'s parts are untouched');
  table.value = { phrases: { fr: { chooseFile: 'Parcourir', clearFiles: 'Vider' } } };
  await settled();
  eq([part(one, 'button').textContent, part(one, 'clear').textContent], ['Parcourir', 'Vider'], 'a live change');
  part(one, 'clear').textContent = 'Page text';
  table.value = { phrases: { fr: { clearFiles: 'Autre' } } };
  await settled();
  eq(part(one, 'clear').textContent, 'Page text', 'a word the page wrote over the kit\'s is kept');
});

await test('ui-upload: a page\'s text written into the created button survives a multiple toggle and a locale change; the kit\'s own words still follow both (L-267)', async () => {
  const host = await mount('<div lang="fr"></div>');
  const table = signal({ phrases: { fr: { chooseFile: 'Choisir un fichier', chooseFiles: 'Choisir des fichiers' } } });
  provideLocale(host, table, new AbortController().signal);
  host.innerHTML = upload() + upload();
  await settled();
  const [theirs, kits] = host.children;
  part(theirs, 'button').textContent = 'Page words';
  theirs.multiple = true; await settled();
  eq(part(theirs, 'button').textContent, 'Page words', 'a multiple toggle leaves the page\'s text');
  table.value = { phrases: { fr: { chooseFile: 'Parcourir', chooseFiles: 'Parcourir tout' } } };
  await settled();
  eq(part(theirs, 'button').textContent, 'Page words', 'a locale change leaves it');
  kits.multiple = true; await settled();
  eq(part(kits, 'button').textContent, 'Parcourir tout', 'the kit\'s own words follow multiple and the table');
});

await test('ui-upload: after a disconnect and a reconnect the kit\'s own button words still follow multiple and the table, and a page\'s text is still kept (L-269)', async () => {
  const host = await mount('<div lang="fr"></div>');
  const table = signal({ phrases: { fr: { chooseFile: 'Choisir un fichier', chooseFiles: 'Choisir des fichiers', clearFiles: 'Vider' } } });
  provideLocale(host, table, new AbortController().signal);
  host.innerHTML = upload() + upload();
  await settled();
  const [kits, theirs] = host.children;
  part(theirs, 'button').textContent = 'Page words';
  // A move inside one task is no reconnect (the teardown waits a microtask): leave the document for a while.
  for (const el of [kits, theirs]) el.remove();
  await wait(20);
  for (const el of [kits, theirs]) host.append(el);
  await settled();
  kits.multiple = true; await settled();
  eq(part(kits, 'button').textContent, 'Choisir des fichiers', 'after a reconnect the kit\'s words follow multiple');
  eq(part(kits, 'clear').textContent, 'Vider', 'the clear word after a reconnect');
  table.value = { phrases: { fr: { chooseFile: 'Parcourir', chooseFiles: 'Parcourir tout', clearFiles: 'Effacer' } } };
  await settled();
  eq(part(kits, 'button').textContent, 'Parcourir tout', 'and the table');
  eq(part(kits, 'clear').textContent, 'Effacer', 'the clear word follows the table after a reconnect');
  kits.multiple = false; await settled();
  eq(part(kits, 'clear').textContent, 'Effacer', 'and a multiple toggle leaves it');
  theirs.multiple = true; await settled();
  eq(part(theirs, 'button').textContent, 'Page words', 'a page\'s text is kept after a reconnect');
});


// ---- L-312: a signal writing the value through prop:value (kit JSX over bind.js) ----
/** Mounts <ui-upload prop:value={sig}> by kit JSX and runs `body(el, stats)`; stats counts the property's writes and the uncaught errors, then the setter is put back. */
const withJsxUpload = async (sig, body) => {
  const { h, mount: mountJsx } = await import('../core/jsx.js');
  const host = await mount('<div></div>');
  const real = Object.getOwnPropertyDescriptor(UIUpload.prototype, 'value');
  const stats = { writes: 0, errors: [] };
  const onError = (e) => { stats.errors.push(e.message ?? String(e)); e.preventDefault(); };
  window.addEventListener('error', onError);
  Object.defineProperty(UIUpload.prototype, 'value', { ...real, set(v) { stats.writes++; real.set.call(this, v); } });
  try {
    mountJsx(h('ui-upload', { 'aria-label': 'Attachments', multiple: true, 'prop:value': sig }), host);
    const el = host.querySelector('ui-upload');
    await settled(); await wait(30);
    await body(el, stats);
  } finally {
    Object.defineProperty(UIUpload.prototype, 'value', real);
    window.removeEventListener('error', onError);
  }
};

for (const [kind, make] of [
  ['an array', (fs) => [...fs]],
  ['a frozen array', (fs) => Object.freeze([...fs])],
  ['a FileList', (fs) => transfer(fs).files],
]) {
  await test(`ui-upload: a signal of ${kind} written through prop:value is one write and no error, and the value is right (L-312)`, async () => {
    const fs = [file('a.txt'), file('b.txt')];
    const sig = signal(make(fs));
    await withJsxUpload(sig, async (el, stats) => {
      eq([stats.writes, stats.errors], [1, []], 'one write at mount, no error');
      eq(names(el), ['a.txt', 'b.txt'], 'the value holds the files');
      sig.value = make([fs[1]]);
      await settled(); await wait(30);
      eq([stats.writes, stats.errors, names(el)], [2, [], ['b.txt']], 'one write for the next list');
    });
  });
}

await test('ui-upload: a binding writes the signal\'s list back after a pick, and setProperty writes the list it wrote last once the element holds another (L-312)', async () => {
  const a = file('a.txt'), b = file('b.txt');
  const list = [a];
  const sig = signal(list);
  await withJsxUpload(sig, async (el, stats) => {
    eq([stats.writes, names(el)], [1, ['a.txt']], 'written once');
    await pick(el, [b]); await wait(30);
    // The pick's own change goes through the setter (one write), the signal's put-back is the third, and then it stays still.
    eq([names(el), stats.writes, stats.errors], [['a.txt'], 3, []], 'a pick is put back by the signal, in one write and no error (the binding reads the property)');
  });
  const { setProperty } = await import('../core/bind.js');
  const bare = await mount(upload(' multiple'));
  setProperty(bare, 'value', list);
  const first = bare.value;
  setProperty(bare, 'value', list);
  eq(bare.value === first, true, 'the same list again writes nothing while the element holds what the write left');
  await pick(bare, [b]);
  eq(names(bare), ['b.txt'], 'a pick');
  setProperty(bare, 'value', list);
  eq(names(bare), ['a.txt'], 'the same list again, after a pick, is written');
});

await test('ui-upload pick(): from a ui-menu-item click on a hidden element it clicks the hidden input once, with user activation; disabled, never; the files land with one beforechange, input and change', async () => {
  await import('../components/menu-item/menu-item.define.js');
  const root = await mount(`<div><ui-menu-item>Add files</ui-menu-item>${upload(' multiple hidden')}</div>`);
  const item = root.querySelector('ui-menu-item'), el = root.querySelector('ui-upload');
  eq(getComputedStyle(el).display, 'none', 'the upload is hidden');
  const got = clicksOn(el);
  let returned = [];
  item.addEventListener('click', () => returned.push(el.pick()));
  await drive([{ click: mid(item) }]); await wait(30);
  eq([got, returned], [[true], [true]], 'one click on the input, with user activation; pick() says true');
  const { log, stop } = hear();
  try {
    await pick(el, [file('a.txt'), file('b.png', 'image/png')]);
    eq(log, ['beforechange@ui-upload:input-change', 'input@ui-upload', 'change@ui-upload'], 'one beforechange, input and change, reason input-change');
    eq(names(el), ['a.txt', 'b.png'], 'the files landed');
  } finally { stop(); }
  el.disabled = true; await settled();
  returned = [];
  await drive([{ click: mid(item) }]); await wait(30);
  eq([got.length, returned], [1, [false]], 'disabled: no click on the input, pick() says false');
});
