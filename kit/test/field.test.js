import '../components/input/input.define.js';
import '../components/textarea/textarea.define.js';
import '../components/select/select.define.js';
import '../components/combobox/combobox.define.js';
import '../components/date-picker/date-picker.define.js';
import '../components/field/field.define.js';
import '../components/icon/icon.define.js';
import '../components/number/number.define.js';
import { define } from '../core/element.js';
import { UIFormElement } from '../core/form.js';
import { stage, eq, test, mount, soon, form, data, color, raceTimer } from './harness.js';

await test('ui-field: names and describes its control, and shows the control\'s error in place of the help text', async () => {
  const f = await form('<ui-field label="Work email" help="Used to sign in."><ui-input name="email" type="email" required></ui-input></ui-field><ui-field label="Terms" id="terms"><ui-checkbox name="ok" required>I agree</ui-checkbox></ui-field>');
  await soon();
  const field = f.querySelector('ui-field'), inner = f.querySelector('ui-input'), part = inner.querySelector('[data-part="text"]');
  const label = field.querySelector('[data-part="label"]'), help = field.querySelector('[data-part="help"]');
  eq([label.localName, label.textContent, inner.labels[0] === label, inner.getAttribute('aria-describedby') === help.id, help.textContent, field.matches(':state(invalid)')], ['label', 'Work email', true, true, 'Used to sign in.', false], 'first');
  eq([part.getAttribute('aria-labelledby') === label.id, part.getAttribute('aria-describedby') === help.id, label.htmlFor === inner.id, inner.id.length > 0], [true, true, true, true], 'the name and the help reach the text part, which is what is announced');
  eq(document.activeElement === part, false, 'the text starts unfocused');
  label.click();
  eq(document.activeElement === part, true, 'a click on the label focuses the text part');
  part.blur();
  eq([field.firstElementChild === label, field.lastElementChild === help, field.children[1].localName, field.shadowRoot], [true, true, 'ui-input', null], 'its parts sit around what the author wrote');
  const terms = f.querySelector('#terms'), box = terms.querySelector('ui-checkbox');
  eq([box.getAttribute('aria-labelledby') === terms.querySelector('[data-part="label"]').id, terms.querySelector('[data-part="help"]')], [true, null], 'a custom control is named by aria-labelledby; no help, no part');
  f.requestSubmit();
  await soon();
  eq([field.matches(':state(invalid)'), help.textContent.length > 0, help.textContent !== 'Used to sign in.', getComputedStyle(help).color === color('var(--color-critical)')], [true, true, true, true], 'after a failed submit');
  eq(terms.querySelector('[data-part="help"]').textContent, 'Please turn this on to continue.', 'a custom control\'s message shows too');
  inner.value = 'a@b.co'; inner.dispatchEvent(new Event('input', { bubbles: true }));
  await soon();
  eq([help.textContent, field.matches(':state(invalid)')], ['Used to sign in.', false], 'fixed');
});

await test('ui-field: names a form-associated control as it names a native one, and never a ui-button', async () => {
  const f = await form('<ui-field label="Code" help="Six digits." id="a"><ui-button>Paste</ui-button><t-face name="code" required></t-face></ui-field><ui-field id="b"><ui-button>Go</ui-button></ui-field><ui-field label="Outer" id="c"><ui-field label="Inner" id="d"><t-face name="in"></t-face></ui-field></ui-field>');
  await soon();
  const a = f.querySelector('#a'), face = a.querySelector('t-face'), label = a.querySelector('[data-part="label"]'), help = a.querySelector('[data-part="help"]');
  eq([a.control === face, label.htmlFor === face.id, face.id.length > 0], [true, true, true], 'the field finds it, past the button, and the label points at it');
  eq([face.getAttribute('aria-labelledby') === label.id, face.getAttribute('aria-describedby') === help.id, a.querySelector('ui-button').hasAttribute('aria-labelledby')], [true, true, false], 'named and described');
  eq([a.matches(':state(invalid)'), help.textContent], [false, 'Six digits.'], 'quiet before a submit');
  f.requestSubmit();
  await soon();
  eq([a.matches(':state(invalid)'), help.textContent.length > 0, help.textContent !== 'Six digits.'], [true, true, true], 'shows the error after a failed submit');
  const b = f.querySelector('#b');
  eq([b.control, b.querySelector('[data-part="label"]')?.hidden ?? true], [null, true], 'a ui-button is not a control: the field has none and no label');
  eq([f.querySelector('#c').control, f.querySelector('#d').control === f.querySelector('t-face[name="in"]')], [null, true], 'a nested field keeps its own control');
});

await test('ui-field: names a control that is defined or upgraded after the field, and an author-written label names it at once', async () => {
  const named = (field) => { const c = field.control, l = field.querySelector('[data-part="label"]'); return [!!c && !!l && c.getAttribute('aria-labelledby') === l.id && l.id.length > 0, !!l && l.htmlFor.length > 0 && l.htmlFor === c?.id]; };
  // 1. A control whose class arrives after the field is mounted.
  const f = await form('<ui-field label="Late" id="l1"><t-zz-late name="x"></t-zz-late></ui-field><ui-field id="l2"><label data-part="label">Own</label><t-face name="q"></t-face></ui-field><ui-field id="l3"><label data-part="label">Alerts</label><ui-switch name="a"><span data-part="track"></span>On</ui-switch></ui-field>');
  const l1 = f.querySelector('#l1');
  eq([l1.control, f.querySelector('#l1 [data-part="label"]').htmlFor, f.querySelector('t-zz-late').hasAttribute('aria-labelledby')], [null, '', false], 'before the definition the field has no control');
  class TLate extends UIFormElement {}
  define('t-zz-late', TLate);
  await soon();
  eq(named(l1), [true, true], 'defined later: named without any event');
  // 2. An already-defined control that creates no child, under a label the author wrote.
  eq(named(f.querySelector('#l2')), [true, true], 'an author-written label names a form-associated control that makes no part');
  // 3. A switch with its track written by the author, under a label the author wrote.
  eq(named(f.querySelector('#l3')), [true, true], 'an author-written label names a ui-switch whose track the author wrote');
});

await test('ui-field: waits once per undefined tag however often it reconnects, does nothing while detached, and its label follows the current control', async () => {
  const original = customElements.whenDefined;
  const asked = [];
  customElements.whenDefined = function (name) { asked.push(name); return original.call(this, name); };
  try {
    const f = await form('<ui-field label="Wait" id="w1"><t-zz-never-wait name="x"></t-zz-never-wait></ui-field>');
    const field = f.querySelector('#w1');
    const count = () => asked.filter((n) => n === 't-zz-never-wait').length;
    eq(count(), 1, 'one wait after the first connect');
    for (let i = 0; i < 5; i++) { field.remove(); await new Promise((r) => setTimeout(r)); f.append(field); await soon(); }
    eq(count(), 1, 'five removals and appends in separate tasks start no second wait');
    field.remove(); await soon();
    const label = field.querySelector('[data-part="label"]');
    class TNever extends UIFormElement {}
    define('t-zz-never-wait', TNever);
    await new Promise((r) => setTimeout(r)); await soon();
    eq([field.querySelector('[aria-labelledby]'), label.htmlFor, field.isConnected], [null, '', false], 'a detached field ignores the definition');
    f.append(field); await soon();
    const control = field.querySelector('t-zz-never-wait');
    eq([field.control === control, control.getAttribute('aria-labelledby') === label.id && label.id.length > 0], [true, true], 're-appended, the control is found and named');
  } finally { customElements.whenDefined = original; }
  // The label's for follows the current control; an author's for that still points inside the field stays.
  const g = await form('<ui-field label="One" id="g1"><ui-input name="a"></ui-input></ui-field><ui-field id="g2"><label data-part="label" for="g2-keep">Own</label><ui-input name="b"></ui-input><ui-input name="c" id="g2-keep"></ui-input></ui-field>');
  await soon();
  const one = g.querySelector('#g1'), first = one.control, lab = one.querySelector('[data-part="label"]');
  eq([lab.htmlFor === first.id, first.id.length > 0], [true, true], 'the label names the first control');
  first.remove();
  const next = document.createElement('ui-input'); next.name = 'z';
  one.append(next); await soon(); await soon();
  eq([one.control === next, lab.htmlFor === one.control.id, lab.htmlFor !== first.id], [true, true, true], 'a new control: the label follows it');
  eq(g.querySelector('#g2 label').htmlFor, 'g2-keep', 'an author-written for that points inside the field stays');
});

await test('ui-field: a tag that is defined but whose upgrade failed is not waited for: the page answers, and the field names the control that worked', async () => {
  const original = customElements.whenDefined, asked = [];
  customElements.whenDefined = function (name) { asked.push(name); return original.call(this, name); };
  const count = (tag) => asked.filter((n) => n === tag).length;
  // The browser reports the failed upgrade to window.onerror: this test expects it, so it must not fail the suite.
  const reported = [], swallow = (e) => { reported.push(String(e.message)); e.preventDefault(); };
  window.addEventListener('error', swallow);
  try {
    class Boom extends HTMLElement { constructor() { super(); throw new Error('t-zz-boom failed to upgrade'); } }
    customElements.define('t-zz-boom', Boom);
    const f = await form('<ui-field label="L" id="b1"><t-zz-boom></t-zz-boom><ui-input name="n"></ui-input></ui-field>');
    await soon();
    const b1 = f.querySelector('#b1'), input = b1.querySelector('ui-input'), label = b1.querySelector('[data-part="label"]');
    eq([b1.querySelector('t-zz-boom').matches(':defined'), customElements.get('t-zz-boom') === Boom, reported.length > 0], [false, true, true], 'first: the tag is defined and its element is not (the upgrade failed and was reported)');
    eq([b1.control === input, label.htmlFor === input.id && input.id.length > 0, input.getAttribute('aria-labelledby') === label.id], [true, true, true], 'the field names its real control');
    eq(count('t-zz-boom'), 1, 'one wait for the element, not one after another');
    // The same, when the tag is defined while the field waits.
    const g = await form('<ui-field label="L" id="b2"><t-zz-boom-late></t-zz-boom-late><ui-input name="m"></ui-input></ui-field>');
    await soon();
    const b2 = g.querySelector('#b2');
    eq([count('t-zz-boom-late'), b2.control === b2.querySelector('ui-input')], [1, true], 'first: one wait for the undefined tag, and the control is already found');
    customElements.define('t-zz-boom-late', class extends HTMLElement { constructor() { super(); throw new Error('t-zz-boom-late failed to upgrade'); } });
    await soon(); await new Promise((r) => setTimeout(r, 50)); await soon();
    eq([count('t-zz-boom-late'), b2.control === b2.querySelector('ui-input'), b2.querySelector('ui-input').getAttribute('aria-labelledby') === b2.querySelector('[data-part="label"]').id], [1, true, true], 'defined, and its upgrade failed: no second wait, the field still answers');
  } finally { customElements.whenDefined = original; window.removeEventListener('error', swallow); }
});

await test('ui-field: the label\'s for is the field\'s own only while the field wrote it: an author\'s for is never touched, in the page or in a shadow root; a control that is replaced loses the name the field gave it', async () => {
  // Opposite first: a label with no for gets one, and the custom control is named.
  const f = await form('<ui-field label="One" id="a"><ui-input name="a"></ui-input></ui-field><ui-input id="outside" aria-label="outside"></ui-input><ui-field id="b"><label data-part="label" for="outside">Out</label><ui-input name="b"></ui-input></ui-field><ui-field id="c"><label data-part="label" for="nowhere">Nowhere</label><ui-input name="c"></ui-input></ui-field>');
  await soon();
  const a = f.querySelector('#a'), first = a.control, label = a.querySelector('[data-part="label"]');
  eq([label.htmlFor === first.id && first.id.length > 0, first.getAttribute('aria-labelledby') === label.id], [true, true], 'first: the field wrote the for and named the control');
  // A control added before the current one: the for the field wrote follows, and the old control loses its name.
  const earlier = document.createElement('ui-input'); earlier.name = 'z';
  a.prepend(earlier);
  await soon(); await soon();
  eq([a.control === earlier, label.htmlFor === earlier.id, earlier.getAttribute('aria-labelledby') === label.id, first.hasAttribute('aria-labelledby')], [true, true, true, false], 'a control added before the first one takes the label, and the old one is no longer named by it');
  // An author's for, pointing outside the field or at nothing, stays.
  eq([f.querySelector('#b label').htmlFor, f.querySelector('#c label').htmlFor], ['outside', 'nowhere'], 'an author\'s for that points outside the field, or at no id, is not replaced');
  // In a shadow root, an author's for that points inside the field stays.
  const host = document.createElement('div');
  stage.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<ui-field id="s"><label data-part="label" for="second">Own</label><ui-input></ui-input><ui-input id="second"></ui-input></ui-field>';
  await soon();
  const s = root.querySelector('#s');
  eq([s.control === s.querySelector('ui-input'), s.querySelector('label').htmlFor], [true, 'second'], 'in a shadow root the author\'s for stays, wherever the control is');
});

await test('ui-field inline: labels sit beside controls, which line up whatever the label, and actions line up with them', async () => {
  const f = await form('<div class="scope" style="font-size:14px;width:400px"><ui-field-group layout="inline"><ui-field label="Env" id="a"><ui-input name="a"></ui-input></ui-field><ui-field label="A much longer environment label that has to wrap" id="b"><ui-input name="b"></ui-input></ui-field><ui-field id="c"><div id="acts"><ui-button>Go</ui-button></div></ui-field></ui-field-group></div>');
  await soon(); await new Promise((r) => requestAnimationFrame(r));
  const box = (id, sel) => f.querySelector(id).querySelector(sel).getBoundingClientRect();
  const a = box('#a', 'ui-input'), b = box('#b', 'ui-input'), acts = box('#c', '#acts');
  const label = box('#a', '[data-part="label"]');
  const host = f.querySelector('#a').getBoundingClientRect(), longHost = f.querySelector('#b').getBoundingClientRect();
  eq([a.height, a.left - host.left, b.left === a.left, acts.left === a.left, a.width, label.height, label.top === a.top], [30, 120, true, true, 280, 30, true], 'the label column is 4H, the control fills the rest');
  const shown = getComputedStyle(f.querySelector('#a [data-part="label"]'));
  eq([shown.fontWeight, shown.color === color('var(--color-ink)')], ['400', true], 'an inline label is regular weight and ink');
  eq([shown.paddingInlineStart, shown.paddingInlineEnd], ['0px', '10px'], 'an inline label starts at the field edge, under the group title, and keeps two margins (D112) before the control');
  eq([longHost.height > 30, b.top === longHost.top], [true, true], 'a long label wraps and the control stays at the top');
  const field = f.querySelector('#a'), text = field.querySelector('[data-part="label"]');
  field.label = 'Supercalifragilisticexpialidocious'; field.help = 'Help';
  await soon(); await new Promise((r) => requestAnimationFrame(r));
  const help = box('#a', '[data-part="help"]'), now = box('#a', 'ui-input');
  eq([text.scrollWidth <= text.clientWidth, now.left === a.left, help.left === now.left, help.top - now.bottom], [true, true, true, 5], 'one long word breaks inside the column, and the help sits under the control');
  // The column is --field-label-column, declared on the field: set on the field or on an ancestor it reaches the field; the old --field-label-width changes nothing.
  const column = async (outer, own) => { const root = await mount(`<div class="scope" style="font-size:14px;width:400px;${outer}"><ui-field layout="inline" label="x" style="${own}"><ui-input></ui-input></ui-field></div>`); await soon(); const field = root.firstElementChild; return field.querySelector('ui-input').getBoundingClientRect().left - field.getBoundingClientRect().left; };
  eq([await column('', ''), await column('', '--field-label-column:50px'), await column('--field-label-column:50px', ''), await column('--field-label-width:100px', '')], [120, 50, 50, 120], 'the column: 4H with nothing set; the field\'s own property sets it; an ancestor\'s value reaches the field; the old --field-label-width does not');
});

// An inline field under two label columns (8H) is drawn stacked, by its own width: the boundary itself is inline.
await test('ui-field inline: less than two label columns wide it is drawn stacked, and goes back, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const col = 4 * (4 * F - 26);
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:${2 * col}px"><ui-field-group layout="inline"><ui-field label="Region" help="Help"><ui-input></ui-input></ui-field><ui-field id="acts"><div><ui-button>Go</ui-button></div></ui-field></ui-field-group></div>`);
    const [field, acts] = root.querySelectorAll('ui-field');
    const look = async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await field.settled; await acts.settled;
      const f = field.getBoundingClientRect(), b = field.querySelector('ui-input').getBoundingClientRect(), l = field.querySelector('[data-part="label"]').getBoundingClientRect(), h = field.querySelector('[data-part="help"]').getBoundingClientRect(), g = acts.firstElementChild.getBoundingClientRect();
      return [field.matches(':state(narrow)'), b.left - f.left, b.top >= l.bottom, b.width === f.width, h.left === b.left, g.left - f.left];
    };
    const inline = [false, col, false, false, true, col], stacked = [true, 0, true, true, true, 0];
    eq(await look(), inline, `${F}px, at two columns`);
    root.style.width = `${2 * col - 2}px`;
    eq(await look(), stacked, `${F}px, under two columns`);
    root.style.width = `${2 * col}px`;
    eq(await look(), inline, `${F}px, back at two columns`);
  }
});

await test('ui-field inline: narrow follows the layout, a group\'s included, the column, a transform and a box shown later', async () => {
  const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const root = await mount('<div class="scope" style="font-size:14px;width:200px"><ui-field-group layout="stacked"><ui-field label="Region"><ui-input></ui-input></ui-field></ui-field-group></div>');
  const group = root.firstElementChild, field = group.firstElementChild, narrow = async () => { await frames(); await field.settled; return field.matches(':state(narrow)'); };
  eq(await narrow(), false, 'a stacked field is never narrow');
  group.layout = 'inline';
  eq(await narrow(), true, 'the group turned inline');
  field.style.setProperty('--field-label-column', '50%');
  eq(await narrow(), false, 'a column of half the field stays inline');
  field.style.setProperty('--field-label-column', '40px');
  eq([await narrow(), field.querySelector('ui-input').getBoundingClientRect().left - field.getBoundingClientRect().left], [false, 40], 'a narrower column fits');
  field.style.removeProperty('--field-label-column');
  eq(await narrow(), true, 'the default column again');
  field.layout = 'hidden';
  eq(await narrow(), false, 'its own layout wins');
  field.layout = 'inline';
  eq(await narrow(), true, 'inline by its own layout');
  root.style.cssText += ';width:400px;transform:scale(0.5)';
  eq(await narrow(), false, 'a scaled ancestor changes nothing: 400px of its own');
  root.style.display = 'none'; root.style.width = '200px';
  await frames();
  root.style.display = '';
  eq(await narrow(), true, 'shown later, at 200px');
  // A box sized by its content has the room it can grow to: none needed, the field stays inline and as small; capped under two columns, it stacks and holds still.
  const shrink = await mount('<div class="scope" style="font-size:14px;width:max-content"><ui-field label="On" layout="inline"><div style="width:60px">x</div></ui-field></div>');
  const f = shrink.firstElementChild, seen = [];
  const look = async () => { await frames(); await f.settled; seen.push([f.matches(':state(narrow)'), f.matches(':state(asking)'), f.getBoundingClientRect().width]); };
  await look();
  eq(seen, [[false, false, 180]], 'room to grow: inline, and no wider than it was');
  shrink.style.maxWidth = '150px';
  seen.length = 0;
  for (let i = 0; i < 4; i++) await look();
  eq(seen.map((x) => x.slice(0, 2)), [[true, false], [true, false], [true, false], [true, false]], 'capped: stacked, and no flipping');
});

await test('ui-field: settled does not wait for an element that is never defined', async () => {
  const f = await mount('<ui-field label="L"><x-settled-never></x-settled-never></ui-field>');
  eq(customElements.get('x-settled-never'), undefined, 'first: the element is not defined');
  eq(await raceTimer(f.settled), 'settled', 'settled beats a 200 ms timer');
});

// L-092, D86, D111: an input's empty start is 2M - B, so its text starts 2M in; the field's label and help start at the box's outer edge (D256), at every size.
await test('ui-field: the label and the help start at the input\'s outer edge, its text 2M in, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const E = 2 * (F - 9);
    const root = await mount(`<div class="scope" style="font-size:${F}px;width:400px"><ui-field label="Website" help="We check that the site is reachable."><ui-input value="example.com"></ui-input></ui-field></div>`);
    await soon();
    const field = root.firstElementChild, input = field.querySelector('ui-input'), text = input.querySelector('[data-part="text"]');
    const start = (e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft) - input.getBoundingClientRect().left;
    eq([start(text), start(field.querySelector('[data-part="label"]')), start(field.querySelector('[data-part="help"]'))], [E, 0, 0], `${F}px: the text starts 2M from the input's outer edge, the label and the help on it`);
  }
});

// L-093, D86: a textarea's empty end is 2M - B too (D112), so its text starts 2, 10 and 26px in at 10, 14 and 22px, and the label and help at its edge (D256).
await test('ui-field: the label and the help start at a textarea\'s outer edge, its text 2M in, at 10, 14 and 22px', async () => {
  for (const F of [10, 14, 22]) {
    const E = 2 * (F - 9);
    for (const mono of ['', ' mono']) {
      const root = await mount(`<div class="scope" style="font-size:${F}px;width:400px"><ui-field label="Notes" help="Plain text, no markup."><ui-textarea${mono} value="Some text"></ui-textarea></ui-field></div>`);
      await soon();
      const field = root.firstElementChild, area = field.querySelector('ui-textarea'), text = area.querySelector('[data-part="text"]');
      const start = (e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft) - area.getBoundingClientRect().left;
      eq([start(text), start(field.querySelector('[data-part="label"]')), start(field.querySelector('[data-part="help"]'))], [E, 0, 0], `${F}px${mono}: the text starts 2M from the textarea's outer edge, the label and the help on it`);
    }
  }
});

// D112 (the user, 2026-12-06, "Option D"): an empty end of every text control is 2M - B (the text 2, 10 and 26px at 10, 14 and 22px), so its text starts 2M from the
// outer edge, ltr and rtl; the field's label and help start on that edge (D256; two margins in before it). Red on D111's H / 4 in three engines.
await test('ui-field: a text control\'s text starts 2M from the outer edge, a field\'s label and its help on that edge, in input, textarea, select, combo box and date picker, ltr and rtl', async () => {
  const shapes = {
    input: '<ui-input value="example.com"></ui-input>',
    textarea: '<ui-textarea value="Some text"></ui-textarea>',
    select: '<ui-select value="a"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div></ui-select>',
    combobox: '<ui-combobox value="a"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Beta</ui-option></div></ui-combobox>',
    'date-picker': '<ui-date-picker value="2026-12-06"></ui-date-picker>',
  };
  for (const F of [10, 14, 22]) {
    const E = 2 * (F - 9);
    for (const dir of ['ltr', 'rtl']) {
      for (const [tag, control] of Object.entries(shapes)) {
        const root = await mount(`<div class="scope" dir="${dir}" style="font-size:${F}px;width:400px"><ui-field label="Website" help="We check that the site is reachable.">${control}</ui-field></div>`);
        await soon();
        const field = root.firstElementChild, box = field.querySelector(`ui-${tag}`);
        const text = box.querySelector(tag === "select" ? ':scope > [data-part="value"]' : ':scope > [data-part="text"]');
        if (!text) throw new Error(`${F}px ${dir} ${tag}: no text part in ${box.outerHTML.slice(0, 200)}`);
        const b = box.getBoundingClientRect();
        // The distance from the box's start edge to where the content starts (its box less the padding), in the writing direction.
        const start = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return dir === 'ltr' ? r.left + parseFloat(cs.paddingLeft) - b.left : b.right - (r.right - parseFloat(cs.paddingRight)); };
        eq([start(text), start(field.querySelector('[data-part="label"]')), start(field.querySelector('[data-part="help"]'))], [E, 0, 0], `${F}px ${dir} ${tag}: the text starts 2M from the outer edge, the label and the help on it`);
      }
    }
  }
});

// D256: the crowded cases. A long label and a long error stay at the edge on every line and end inside the field; inline, a label that fills its column keeps two margins before the control.
await test('ui-field: a long label and a long error start at the box\'s edge on every line, and an inline label that fills its column ends 2M before the control, at 10, 14, 16 and 22px', async () => {
  const LONG = 'The address we should send the signed agreement and every later notice about it to, for as long as the account is open';
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()]; };
  for (const F of [10, 14, 16, 22]) {
    for (const layout of ['', ' layout="inline"']) {
      const root = await mount(`<div class="scope" style="font-size:${F}px;width:${30 * F}px"><ui-field label="${LONG}" error="${LONG}"${layout}><ui-input value="a@b"></ui-input></ui-field></div>`);
      await soon();
      const field = root.firstElementChild, host = field.getBoundingClientRect(), box = field.querySelector('ui-input').getBoundingClientRect();
      const label = lines(field.querySelector('[data-part="label"]')), help = lines(field.querySelector('[data-part="help"]')), what = `${F}px${layout}`;
      eq([label.length > 1, help.length > 1], [true, true], `${what}: both wrap`);
      eq([label.every((l) => Math.abs(l.left - host.left) < 0.1), help.every((l) => Math.abs(l.left - box.left) < 0.1)], [true, true], `${what}: every line of the label starts at the field's edge, of the error at the box's`);
      eq(help.every((l) => l.right <= host.right + 0.1), true, `${what}: the error ends inside the field`);
      if (layout) eq(label.every((l) => l.right <= box.left - 2 * (F - 9) + 0.1), true, `${what}: the label ends two margins before the control`);
    }
  }
});

await test('ui-field: a leading icon is decoration, hidden from assistive technology; the label names the control, and an icon the page names stays exposed', async () => {
  const f = await form('<ui-field id="a" label="Work email" layout="hidden"><ui-input name="e" placeholder="Work email"><ui-icon name="envelope-simple"></ui-icon></ui-input></ui-field><ui-field id="b" label="Size" layout="hidden"><ui-number name="n"><ui-icon name="ruler"></ui-icon></ui-number></ui-field><ui-field id="c" label="Query" layout="hidden"><ui-combobox name="q"><ui-icon name="magnifying-glass"></ui-icon><ui-option value="x">x</ui-option></ui-combobox></ui-field><ui-field id="e" label="Named" layout="hidden"><ui-input name="m"><ui-icon name="user" aria-label="User"></ui-icon></ui-input></ui-field><ui-field id="g" label="Own" layout="hidden"><ui-input name="o"><ui-icon name="user" aria-hidden="false"></ui-icon></ui-input></ui-field>');
  await soon();
  const icon = (id) => f.querySelector(`#${id} ui-icon`);
  eq(['a', 'b', 'c'].map((id) => icon(id).getAttribute('aria-hidden')), ['true', 'true', 'true'], 'an unnamed leading icon in an input, number and combo box is aria-hidden');
  const part = f.querySelector('#a [data-part="text"]'), label = f.querySelector('#a [data-part="label"]');
  // The computed name: the engine's where it has one, else the accname walk over what the part points at, a hidden subtree adding nothing.
  const fromContent = (n) => (n.nodeType === 3 ? n.data : n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true' ? '' : n.getAttribute('aria-label') || [...n.childNodes].map(fromContent).join(''));
  const ids = (part.getAttribute('aria-labelledby') ?? '').split(' ').filter(Boolean);
  const name = ((/** @type {any} */ (part)).computedName ?? (ids.length ? ids.map((id) => fromContent(document.getElementById(id))).join(' ') : part.getAttribute('aria-label'))).replace(/\s+/g, ' ').trim();
  eq([name, label.textContent], ['Work email', 'Work email'], 'the control is named by the label\'s text, not the icon');
  eq([icon('e').hasAttribute('aria-hidden'), icon('e').getAttribute('aria-label')], [false, 'User'], 'an icon the page names stays exposed');
  eq(icon('g').getAttribute('aria-hidden'), 'false', 'a page\'s own aria-hidden is not overwritten');
  icon('e').removeAttribute('aria-label');
  await soon();
  eq(icon('e').getAttribute('aria-hidden'), 'true', 'losing its name hides it');
  icon('a').setAttribute('aria-label', 'Mail');
  await soon();
  eq(icon('a').hasAttribute('aria-hidden'), false, 'gaining a name exposes it, and only the hiding the element wrote is removed');
});

await test('ui-field error: a message the page knows shows in the help\'s place and draws the control as invalid, and its validity and the form\'s submit stay as they were', async () => {
  const f = await form('<ui-field label="Work email" help="Used to sign in." error="That email is already taken."><ui-input name="email" value="a@b.co"></ui-input></ui-field><ui-field label="Other"><ui-input name="other" value="x"></ui-input></ui-field>');
  await soon();
  const [field, other] = f.querySelectorAll('ui-field'), input = f.querySelector('ui-input'), part = input.querySelector('[data-part="text"]');
  const help = field.querySelector('[data-part="help"]');
  const shape = () => [help.textContent, field.matches(':state(invalid)'), input.matches(':state(user-invalid)'), part.getAttribute('aria-invalid')];
  eq(shape(), ['That email is already taken.', true, true, 'true'], 'with no event: the message, the field and the control');
  eq([getComputedStyle(help).color === color('var(--color-critical)'), input.getAttribute('aria-describedby') === help.id], [true, true], 'in the critical colour, and it describes the control');
  eq([input.validity.valid, input.matches(':state(invalid)'), f.checkValidity(), data(f).email], [true, false, true, 'a@b.co'], 'the value is still valid and submits, so the page can ask again');
  eq([other.matches(':state(invalid)'), other.querySelector('ui-input').matches(':state(user-invalid)')], [false, false], 'the field beside it is not touched');
  field.error = 'Still taken.';
  await soon();
  eq(shape(), ['Still taken.', true, true, 'true'], 'another message');
  field.removeAttribute('error');
  await soon();
  eq(shape(), ['Used to sign in.', false, false, null], 'taken away: the help is back and the control is at rest');
});

await test('ui-field error: the control\'s own message comes first once the person was told, not before', async () => {
  const f = await form('<ui-field label="Work email" error="That email is already taken."><ui-input name="email" required></ui-input></ui-field>');
  await soon();
  const field = f.querySelector('ui-field'), input = f.querySelector('ui-input'), help = field.querySelector('[data-part="help"]');
  eq(help.textContent, 'That email is already taken.', 'required and empty, but nobody was told: the page\'s message');
  f.requestSubmit();
  await soon();
  eq(help.textContent, 'Please fill in this field.', 'after a failed submit: the control\'s own');
  input.value = 'a@b.co'; input.dispatchEvent(new Event('input', { bubbles: true }));
  await soon();
  eq([help.textContent, input.matches(':state(user-invalid)')], ['That email is already taken.', true], 'valid again: the page\'s message, which the page has not taken away');
});

await test('ui-field error: it follows the control, a native one by aria-invalid, and an aria-invalid the author wrote is never touched', async () => {
  const f = await form('<ui-field label="A" error="No." id="a"><input name="a"></ui-field><ui-field label="B" error="No." id="b"><input name="b" aria-invalid="spelling"></ui-field><ui-field label="C" error="No." id="c"><ui-input name="c" value="1"></ui-input></ui-field><ui-field label="D" error="No." id="d"><ui-select name="d"><div data-part="list"><ui-option value="1">One</ui-option></div></ui-select></ui-field><ui-field label="E" error="No." id="e"><input name="e" aria-invalid="true"></ui-field>');
  await soon();
  const [a, b, c, d, e] = ['a', 'b', 'c', 'd', 'e'].map((id) => f.querySelector(`#${id}`));
  const native = a.querySelector('input'), wrote = b.querySelector('input'), first = c.querySelector('ui-input'), select = d.querySelector('ui-select');
  eq([native.getAttribute('aria-invalid'), wrote.getAttribute('aria-invalid'), select.matches(':state(user-invalid)')], ['true', 'spelling', true], 'native, the author\'s own, and a select');
  const next = document.createElement('ui-input'); next.name = 'c2';
  first.replaceWith(next);
  await soon();
  f.append(first);
  await soon();
  eq([next.matches(':state(user-invalid)'), first.matches(':state(user-invalid)')], [true, false], 'the control that took its place is marked, the one that left is not');
  for (const x of [a, b, c, d, e]) x.error = '';
  await soon();
  eq([native.hasAttribute('aria-invalid'), wrote.getAttribute('aria-invalid'), next.matches(':state(user-invalid)'), select.matches(':state(user-invalid)')], [false, 'spelling', false, false], 'an empty error is none');
  eq(e.querySelector('input').getAttribute('aria-invalid'), 'true', 'an author\'s own "true" stays, though it reads as the field\'s would');
});

await test('ui-field error: a field that leaves the document takes its mark off the control, and puts it back when it returns', async () => {
  const f = await form('<ui-field label="A" error="No." id="a"><ui-input name="a"></ui-input></ui-field><ui-field label="B" error="No." id="b"><input name="b"></ui-field>');
  await soon();
  const a = f.querySelector('#a'), b = f.querySelector('#b'), input = a.querySelector('ui-input'), native = b.querySelector('input');
  const marks = () => [input.matches(':state(user-invalid)'), native.getAttribute('aria-invalid')];
  eq(marks(), [true, 'true'], 'both marked');
  a.remove(); b.remove();
  f.append(a, b);
  await soon();
  eq(marks(), [true, 'true'], 'gone and back: marked');
  a.replaceWith(input); b.replaceWith(native);
  await soon();
  eq(marks(), [false, null], 'the control stays and its field goes: at rest');
});

await test('ui-field error: a control moved between two fields that both have an error stays marked, whichever field hears of it first, and the last one to hold it takes the mark off', async () => {
  for (const [name, control] of [['kit', '<ui-input name="x"></ui-input>'], ['native', '<input name="x">']]) {
    const f = await form(`<ui-field label="A" error="No."></ui-field><ui-field label="B" error="No.">${control}</ui-field>`);
    await soon();
    const [a, b] = f.querySelectorAll('ui-field'), x = f.querySelector('[name="x"]');
    const marked = () => (name === 'kit' ? x.matches(':state(user-invalid)') : x.getAttribute('aria-invalid') === 'true');
    a.append(x);
    await soon();
    eq([marked(), a.matches(':state(invalid)')], [true, true], `${name}: to the earlier field`);
    b.append(x);
    await soon();
    eq(marked(), true, `${name}: and back to the later one`);
    a.error = '';
    await soon();
    eq(marked(), true, `${name}: the field it left clears its error`);
    b.error = '';
    await soon();
    eq(marked(), false, `${name}: the field that holds it clears its own`);
  }
});

// The author's words for a rule (Kim, 2026-12-27: close the gaps to Radix): <span data-part="message" data-match="valueMissing">…</span> in the field.
const words = (match, text, id = '') => `<span data-part="message" data-match="${match}"${id && ` id="${id}"`}>${text}</span>`;
const say = async (input, value) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); await soon(); };
for (const [what, control] of [['a ui-input', '<ui-input name="email" type="email" required></ui-input>'], ['a native input', '<input name="email" type="email" required>']]) await test(`ui-field message, with ${what}: the author's words are drawn nowhere; once the person is told, the words of the broken rule are the help, announced and describing the control; each rule its own, and the help comes back`, async () => {
  const f = await form(`<ui-field label="Work email" help="To sign in.">${control}${words('valueMissing', ' Enter your\n <b>work</b> email ', 'm')}${words('typeMismatch', 'It needs an @')}</ui-field>`); await soon();
  const field = f.querySelector('ui-field'), input = f.querySelector('[name]'), help = field.querySelector('[data-part="help"]'), drawn = () => [...field.querySelectorAll('[data-part="message"]')].map((m) => m.getBoundingClientRect().height);
  eq([help.textContent, drawn(), field.innerText.includes('Enter')], ['To sign in.', [0, 0], false], 'at rest: the help, and no words');
  f.requestSubmit(); await soon();
  eq([help.textContent, help.getAttribute('aria-live'), input.getAttribute('aria-describedby') === help.id, field.matches(':state(invalid)'), drawn()], ['Enter your work email', 'polite', true, true, [0, 0]], 'required and empty');
  eq(getComputedStyle(help).color, color('var(--color-critical)'), 'in the critical colour');
  await say(input, 'kim'); if (input.localName === 'input') { input.focus(); input.blur(); await soon(); }
  eq(help.textContent, 'It needs an @', 'the other rule');
  await say(input, 'a@b.co');
  eq([help.textContent, field.matches(':state(invalid)')], ['To sign in.', false], 'valid: the help');
});
await test('ui-field message: of several that match the first in the document speaks, an empty one is passed over, and a rule with no words keeps the control\'s own', async () => {
  const f = await form(`<ui-field label="A"><ui-input name="a" required></ui-input>${words('valueMissing', ' ')}${words('tooShort', 'Short')}${words('valueMissing', 'First')}${words('valueMissing', 'Second')}</ui-field><ui-field label="B"><ui-input name="b" type="email" value="x"></ui-input>${words('valueMissing', 'Missing')}${words('nonsense', 'No')}</ui-field>`); await soon();
  f.requestSubmit(); await soon();
  const [a, b] = [...f.querySelectorAll('[data-part="help"]')];
  eq([a.textContent, b.textContent === f.querySelector('[name="b"]').validationMessage && b.textContent.length > 5], ['First', true], 'the first with text; the control\'s own');
});
await test('ui-field message: the page\'s error and a setCustomValidity text win over the words; the words for customError win over both', async () => {
  const f = await form(`<ui-field label="A" error="Taken."><ui-input name="a" required></ui-input>${words('valueMissing', 'Enter it')}</ui-field>`); await soon();
  const field = f.querySelector('ui-field'), input = f.querySelector('ui-input'), help = field.querySelector('[data-part="help"]');
  f.requestSubmit(); await soon(); eq(help.textContent, 'Taken.', 'the page\'s error');
  field.error = ''; await soon(); eq(help.textContent, 'Enter it', 'without it, the words');
  input.setCustomValidity('Locked by the server'); f.requestSubmit(); await soon(); eq(help.textContent, 'Locked by the server', 'a custom text');
  field.insertAdjacentHTML('beforeend', words('customError', 'Ask your admin')); await soon(); eq(help.textContent, 'Ask your admin', 'the words for customError');
  field.error = 'Taken.'; await soon(); eq(help.textContent, 'Ask your admin', 'and before the error');
  input.setCustomValidity(''); await say(input, 'x'); eq(help.textContent, 'Taken.', 'valid: the error alone');
  field.querySelector('[data-match="valueMissing"]').remove(); await say(input, ''); eq(help.textContent, input.validationMessage, 'no words for the rule: the control\'s own before the error, as ever');
});
await test('ui-field message: parts added, retexted, given another rule or removed while the message shows are followed; a native control with a custom text and a broken rule shows the custom text', async () => {
  const f = await form('<ui-field label="A"><input name="a" required></ui-field>'); await soon();
  const field = f.querySelector('ui-field'), input = f.querySelector('input'), help = () => field.querySelector('[data-part="help"]').textContent;
  f.requestSubmit(); await soon(); const own = input.validationMessage; eq([help(), !!own], [own, true], 'the browser\'s');
  field.insertAdjacentHTML('beforeend', words('valueMissing', 'Added', 'm')); await soon(); eq(help(), 'Added', 'added');
  const m = field.querySelector('#m'); m.firstChild.data = 'Changed'; await soon(); eq(help(), 'Changed', 'retexted');
  m.innerHTML = '<b>Deep</b>'; await soon(); m.firstChild.firstChild.data = 'Deeper'; await soon(); eq(help(), 'Deeper', 'inside an element');
  m.dataset.match = 'tooShort'; await soon(); eq(help(), own, 'another rule'); m.dataset.match = 'valueMissing'; await soon(); eq(help(), 'Deeper', 'its rule again');
  input.setCustomValidity('Custom'); input.dispatchEvent(new Event('input', { bubbles: true })); await soon(); eq(help(), 'Custom', 'both broken: the custom text'); input.setCustomValidity('');
  m.remove(); await soon(); eq(help(), own, 'removed');
});
await test('ui-field message: before the script runs the words are not drawn', async () => {
  const sheet = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).flatMap((r) => (r.cssRules ? [...r.cssRules] : [r])).find((r) => r.selectorText === 'ui-field > [data-part="message"]');
  eq([sheet?.style.display, sheet?.style.getPropertyPriority('display')], ['none', 'important'], 'the rule asks for no state of the script');
});
