import { settled } from '../core/signals.js';
import { stage, eq, test, mount, form, data, key, color, drive } from './harness.js';

await test('ui-button: the element is the button; it submits and resets its form, and a disabled one is silent', async () => {
  const f = await form('<ui-input name="q" value="x"></ui-input><ui-button type="submit" variant="primary">Go</ui-button><ui-button type="reset">Clear</ui-button>');
  let submits = 0, by = null; f.addEventListener('submit', (e) => { e.preventDefault(); submits++; by = e.submitter; });
  const [go, clear] = f.querySelectorAll('ui-button'), q = f.querySelector('ui-input');
  const part = go.querySelector('button[data-part="submit"]');
  eq([go.internals.role, go.tabIndex, go.firstChild.textContent, part.type, part.hidden, getComputedStyle(part).display, clear.querySelector('button'), go.shadowRoot], ['button', 0, 'Go', 'submit', true, 'none', null, null], 'a button by role, with a hidden native submit part only while it submits');
  go.click();
  q.value = 'changed';
  clear.click();
  eq([submits, by === part, q.value], [1, true, 'x'], 'submit and reset');
  key(go, 'Enter'); key(go, ' ');
  eq(submits, 3, 'Enter and Space activate');
  let heard = 0; go.addEventListener('click', () => heard++);
  go.disabled = true;
  await settled();
  go.click(); key(go, 'Enter');
  eq([submits, heard, go.tabIndex, go.internals.ariaDisabled, part.disabled], [3, 0, -1, 'true', true], 'disabled');
});

await test('ui-button: a public button name set on an ancestor, on the tag or inline reaches its own state only', async () => {
  const gold = color('gold'), accent = color('var(--color-accent)'), tint = color('var(--color-tint)');
  const bg = (el) => getComputedStyle(el).backgroundColor;
  const row = '<ui-button id="d">Plain</ui-button><ui-button id="p" variant="primary">Main</ui-button><ui-button id="q" aria-pressed="true">Held</ui-button>';
  const read = (root) => ['d', 'p', 'q'].map((id) => bg(root.querySelector('#' + id)));
  let root = await mount(`<style>.toolbar { --button-bg: gold }</style><div class="toolbar">${row}</div>`);
  eq(read(stage.querySelector('.toolbar')), [gold, accent, tint], 'an ancestor sets the default button, and a primary or pressed one keeps its own colour');
  root = await mount(`<style>.toolbar { --button-primary-bg: gold }</style><div class="toolbar">${row}</div>`);
  eq(read(stage.querySelector('.toolbar')), [color('var(--color-over-1)'), gold, tint], 'an ancestor sets the primary alone');
  await mount(`<style>ui-button { --button-bg: gold }</style><div>${row}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'a rule on the tag sets the default and leaves the others');
  await mount(`<div>${row.replace(/<ui-button /g, '<ui-button style="--button-bg: gold" ')}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'inline sets the default and leaves the others');
});

// D85: an icon's end is a cell, H square from the outer edge; an end with text is the corner's width (D42 before it: one margin less). The class marks the edges by the children in the row: text, an element in flow; not the
// submit part, a hidden element or one placed out of flow (a label a sidebar's rail hides), which a style can change with no change to the tree.
// Its width is set, as a stretched button's is in a sidebar, so taking a label out does not resize the button. Each style change comes two frames
// after mount and 400 ms on, when the element's first ResizeObserver delivery is long past: that delivery re-marks by itself (L-012).
const frames = (n) => new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
await test('ui-button: icon-start and icon-end follow the children in its row, the submit part aside, also when a style takes a label out of flow', async () => {
  const el = await mount('<div class="scope" id="w" style="font-size:14px"><style>#w.out #l { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%) } #w.gone #l, #b[aria-busy="true"] > #l, #w.lone #m { display: none }</style>'
    + '<form><ui-button id="b" type="submit" style="width:12em"><ui-icon name="plus"></ui-icon><span id="l">Label</span></ui-button></form></div>');
  const b = el.querySelector('#b'), l = el.querySelector('#l'), w = el.querySelector('#w') ?? el;
  const states = () => [b.matches(':state(icon-start)'), b.matches(':state(icon-end)')];
  const cols = () => getComputedStyle(b).gridTemplateColumns.split(' ').map(parseFloat);
  await settled();
  await frames(2);
  await pause(400);
  eq(states(), [true, false], 'an icon then a label, with the submit part last: the start holds an icon, the end does not');
  const [iconSide, , textSide] = cols();
  eq([iconSide, textSide, parseFloat(getComputedStyle(b).paddingLeft)], [29, 14, 0], 'at 14px the icon end is a cell, H − B (29), the text end half the height less the border (14); no padding');
  const loops = [], onError = (event) => { if (/ResizeObserver/.test(event.message)) loops.push(event.message); };
  window.addEventListener('error', onError);
  const width = b.getBoundingClientRect().width;
  w.classList.add('out'); // a rule outside the button takes the label out of flow: no change inside it, as a sidebar's rail does
  await frames(3);
  eq(states(), [true, true], 'the label placed out of flow by an ancestor\'s class: the icon is at both edges (marked a frame after the resize)');
  const icon = b.querySelector('ui-icon'), ib = icon.getBoundingClientRect(), bb = b.getBoundingClientRect();
  eq([Math.round(ib.width * 100) / 100, Math.round((ib.left + ib.width / 2 - bb.left - bb.width / 2) * 100) / 100, bb.width], [28, 0, width], 'the icon alone is a square across the three columns (H − 2B), centred, and the button kept its width');
  w.classList.remove('out');
  await frames(3);
  eq(states(), [true, false], 'back in flow: the end holds text again');
  await pause(400);
  w.classList.add('gone');
  await frames(3);
  eq(states(), [true, true], 'the label not displayed by an ancestor\'s class: the icon is at both edges');
  w.classList.remove('gone');
  await frames(3);
  eq(states(), [true, false], 'displayed again: the end holds text');
  await pause(400);
  b.setAttribute('aria-busy', 'true');
  await frames(3);
  eq(states(), [true, true], 'aria-busy hides the label by a rule on the button: the icon is at both edges');
  b.removeAttribute('aria-busy');
  await frames(3);
  eq(states(), [true, false], 'not busy: the end holds text');
  window.removeEventListener('error', onError);
  eq(loops, [], 'no ResizeObserver loop error: the mark is written a frame after the resize, not inside it');
  b.prepend('Before ');
  await settled();
  eq(states(), [false, false], 'text written before the icon: neither edge holds an icon');
  b.firstChild.data = '\u00a0';
  await settled();
  eq(states(), [false, false], 'a non-breaking space before the icon is content, not white space: the start holds text');
  b.firstChild.remove();
  l.hidden = true;
  await settled();
  eq(states(), [true, true], 'the label hidden: the icon is the only child in the row');
  b.append(Object.assign(document.createElement('span'), { id: 'm', textContent: 'More' }));
  await settled();
  eq(states(), [true, false], 'a label appended after mount: the end holds text');
  await pause(400);
  w.classList.add('lone');
  await frames(3);
  eq(states(), [true, true], 'the appended label not displayed by an ancestor\'s class: watched since it was added, the icon is at both edges');
});

// L-014: a button that hugs its content. An ancestor's class makes its label absolute at its own size: the label keeps its size, the button shrinks,
// so only the button's own resize tells the mark. The style change comes after the first ResizeObserver delivery is past.
await test('ui-button: a hug-width button whose label an ancestor\'s class places out of flow marks the icon at both edges, by its own resize', async () => {
  const el = await mount('<div class="scope" id="w" style="font-size:14px"><style>#w.abs #l { position: absolute }</style>'
    + '<ui-button id="b"><ui-icon name="plus"></ui-icon><span id="l">Label</span></ui-button></div>');
  const b = el.querySelector('#b'), l = el.querySelector('#l'), w = el.querySelector('#w') ?? el;
  const states = () => [b.matches(':state(icon-start)'), b.matches(':state(icon-end)')];
  await settled();
  await frames(2);
  await pause(400);
  eq(states(), [true, false], 'an icon then a label: the start holds an icon, the end does not');
  const [bw, lw] = [b.getBoundingClientRect().width, l.getBoundingClientRect().width];
  w.classList.add('abs');
  await frames(3);
  eq([b.getBoundingClientRect().width < bw, Math.abs(l.getBoundingClientRect().width - lw) < 0.02], [true, true], 'the button shrank and the label kept its width');
  eq(states(), [true, true], 'the label absolute by an ancestor\'s class: the icon is at both edges (marked a frame after the button\'s resize)');
});

// L-025: a submit button outside its form, joined to it by the form attribute.
await test('ui-button: type="submit" with a form attribute, outside that form, submits it with its part as the submitter and its name and value in the data', async () => {
  const el = await mount('<div><form id="l025-far"><ui-input name="q" value="x"></ui-input></form><form id="l025-other"></form><ui-button type="submit" form="l025-far" name="act" value="save" id="go">Save</ui-button></div>');
  const [far, other] = el.querySelectorAll('form'), go = el.querySelector('#go'), part = go.querySelector(':scope > [data-part="submit"]');
  const log = [];
  for (const f of [far, other]) f.addEventListener('submit', (e) => { e.preventDefault(); log.push([f.id, e.submitter === part, Object.fromEntries(new FormData(f, e.submitter))]); });
  const errors = [];
  const caught = (e) => { errors.push(e.message); e.preventDefault(); };
  window.addEventListener('error', caught);
  try {
    go.click(); key(go, 'Enter');
    eq([errors, log], [[], [['l025-far', true, { q: 'x', act: 'save' }], ['l025-far', true, { q: 'x', act: 'save' }]]], 'a click and Enter submit it, the part the submitter, its name and value in the data');
    eq([go.form === far, part.form === far], [true, true], 'the element and its part are owned by the form the attribute names');
    go.setAttribute('form', 'l025-other');
    await settled();
    go.click();
    eq([errors, part.form === other, log.at(-1)], [[], true, ['l025-other', true, { act: 'save' }]], 'the attribute changed: the part follows it');
    go.removeAttribute('form');
    await settled();
    go.click();
    eq([errors, go.form, part.form, part.hasAttribute('form'), log.length], [[], null, null, false, 3], 'the attribute removed: no form, nothing submitted');
  } finally { window.removeEventListener('error', caught); }
});

// L-027: Enter in a field of the far form makes the outside button its default button, as a native <button form> is: the part must be
// owned from the start (the type effect's sync), since no click on the element comes first to sync it.
await test('ui-button: Enter in a field of the far form submits it with the outside ui-button type="submit" form="x" as the submitter, as a native button form="x" does', async () => {
  const el = await mount('<div><form id="l027-kit"><input name="q" value="x" id="kq"><input name="r" value="y"></form><ui-button type="submit" form="l027-kit" name="act" value="save" id="go">Save</ui-button>'
    + '<form id="l027-nat"><input name="q" value="x" id="nq"><input name="r" value="y"></form><button type="submit" form="l027-nat" name="act" value="save" id="nb">Save</button>'
    + '<form id="l027-ui"><ui-input name="q" value="x" id="uq" aria-label="q"></ui-input><ui-input name="r" value="y" aria-label="r"></ui-input></form><ui-button type="submit" form="l027-ui" name="act" value="save" id="go2">Save</ui-button></div>');
  await settled();
  const $ = (id) => el.querySelector('#' + id);
  const part = (b) => b.querySelector(':scope > [data-part="submit"]');
  const log = {};
  for (const f of el.querySelectorAll('form')) f.addEventListener('submit', (e) => {
    e.preventDefault();
    const outside = { 'l027-nat': $('nb'), 'l027-kit': part($('go')), 'l027-ui': part($('go2')) }[f.id];
    const who = e.submitter === null ? null : e.submitter === outside ? 'outside' : 'another';
    log[f.id] = [who, Object.fromEntries(new FormData(f, e.submitter))];
  });
  for (const id of ['nq', 'kq', 'uq']) { ($(id).querySelector(':scope > [data-part="text"]') ?? $(id)).focus(); await drive([{ press: 'Enter' }]); await settled(); }
  const want = ['outside', { q: 'x', r: 'y', act: 'save' }];
  eq(log['l027-nat'], want, 'native: the outside button is the default button, the submitter, its name and value in the data');
  eq([log['l027-kit'], log['l027-ui']], [want, want], 'kit: the outside ui-button\'s part is the submitter, by Enter in a native field and in a ui-input, as the native one');
});
