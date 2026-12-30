// Tests of <block-composer> (kit/blocks/composer): a chat composer, a growing text area over a row of default-size buttons, menus and a panel.
// Trusted keys and presses through drive(). A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/composer/composer.define.js';
import { stage, eq, test, mount, drive, press, wait, mid, textOf, until, near, token } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/text-field/text-field.css', '../components/textarea/textarea.css', '../components/button/button.css', '../components/icon/icon.css', '../components/menu/menu.css', '../components/menu-item/menu-item.css', '../components/option/option.css', '../components/popover/popover.css', '../components/slider/slider.css', '../patterns/chip/chip.css', '../blocks/composer/composer.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const ICON = (n) => `<ui-icon name="${n}"${n.startsWith('caret') ? ' size="sm"' : ''}></ui-icon>`;
const TOOLS = '<ui-menu-item value="files">Add files<span>Upload</span></ui-menu-item><ui-menu-item value="search">Web search<span>Find</span></ui-menu-item><ui-menu-item value="sketch" disabled>Sketch<span>Draw</span></ui-menu-item>';
const MODELS = '<div role="group" aria-label="Select model"><ui-menu-item type="radio" value="opus">Opus<span>Most capable</span></ui-menu-item><ui-menu-item type="radio" value="sonnet">Sonnet<span>Everyday</span></ui-menu-item><ui-menu-item type="radio" value="haiku">Haiku<span>Fastest</span></ui-menu-item></div>';
const composer = (attrs = ' model="opus" effort="1" efforts="Low,Medium,High"') => `<block-composer id="bc"${attrs}>`
  + '<ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything" rows="1"></ui-textarea>'
  + '<div data-part="bar">'
  + `<ui-button data-part="add" variant="quiet" aria-label="Add">${ICON('plus')}</ui-button><ui-menu data-part="tools" aria-label="Tools">${TOOLS}</ui-menu>`
  + `<ui-button data-part="model" variant="text">Opus${ICON('caret-down')}</ui-button><ui-menu data-part="models" aria-label="Model">${MODELS}</ui-menu>`
  + '<ui-button data-part="effort" variant="text">Medium</ui-button>'
  + '<ui-popover data-part="effort-panel" for="" aria-label="Effort"><div><span data-part="effort-name"></span><ui-button data-part="effort-reset" variant="quiet" size="sm">Reset</ui-button><ui-slider data-part="effort-slider" min="0" max="2" step="1" value="1" aria-label="Effort"></ui-slider></div></ui-popover>'
  + `<ui-button data-part="dictate" variant="quiet" aria-label="Dictate" aria-pressed="false">${ICON('microphone')}</ui-button>`
  + `<ui-button data-part="voice" variant="primary" aria-label="Voice">${ICON('waveform')}</ui-button>`
  + `<ui-button data-part="send" variant="primary" aria-label="Send" hidden>${ICON('arrow-up')}</ui-button>`
  + `<ui-button data-part="stop" variant="primary" aria-label="Stop" hidden>${ICON('stop')}</ui-button>`
  + '</div></block-composer>';

/** A composer in a form, in a scope of font size `size`; the form's submits and every event are logged. */
const fixture = async ({ size = 14, attrs } = {}) => {
  const w = await mount(`<div class="scope" style="font-size:${size}px;width:${size * 40}px"><form id="f">${composer(attrs)}</form></div>`);
  const bc = w.querySelector('#bc');
  const f = { w, bc, log: [], formSubmits: 0, form: w.querySelector('#f') };
  f.form.addEventListener('submit', (e) => { e.preventDefault(); f.formSubmits++; });
  for (const type of ['submit', 'tool', 'dictate', 'voice', 'stop']) bc.addEventListener(type, (e) => f.log.push([type, e.detail ?? null]));
  const p = (name) => bc.querySelector(`[data-part="${name}"]`);
  Object.assign(f, { input: p('input'), text: textOf(p('input')), add: p('add'), tools: p('tools'), model: p('model'), models: p('models'), effort: p('effort'), panel: p('effort-panel'), slider: p('effort-slider'), reset: p('effort-reset'), name: p('effort-name'), dictate: p('dictate'), voice: p('voice'), send: p('send'), stop: p('stop') });
  await settled(); await wait(0);
  return f;
};
const settle = async () => { await settled(); await wait(0); await settled(); };
const type = async (s) => { await drive([{ type: s }]); await settle(); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settle(); };
const shown = (el) => !el.hidden && getComputedStyle(el).display !== 'none';
const labelOf = (b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').trim();

await test('block-composer: geometry at 10, 14 and 22px, default and Glass: the box has a corner a control\'s plus 1.5M and a border; the text area has no border or ground; the row\'s buttons are a control tall (D117), the send and voice buttons round; the buttons\' outer edges (start, end, bottom) are 1.5M from the box\'s outer edge (D118), the text\'s start, end and top 2.5M (D121), every icon-only button in the bar round (D120)', async () => {
  // Glass is a theme (margin offset 0, radius offset 0): its two inputs are set on the scope, as the theme file sets them on the root.
  for (const glass of [false, true]) for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 40}px${glass ? ';--control-margin-offset:0px;--radius-offset:0px' : ''}"><form id="f">${composer()}</form></div>`);
    await settled(); await wait(0);
    const bc = w.querySelector('#bc'), p = (n) => bc.querySelector(`[data-part="${n}"]`);
    const input = p('input'), add = p('add'), model = p('model'), effort = p('effort'), dictate = p('dictate'), voice = p('voice');
    const tag = `${glass ? 'glass' : 'default'} ${F}`;
    const box = bc.getBoundingClientRect(), cs = getComputedStyle(bc);
    const B = token(w, '--control-border'), M = token(w, '--control-margin'), CR = token(w, '--radius-control'), H = token(w, '--control-height');
    const E = 1.5 * M;
    near(parseFloat(cs.borderTopWidth), B, `${tag}: border`);
    near(parseFloat(cs.paddingTop), E - B, `${tag}: padding top is 1.5M less the border`);
    near(parseFloat(cs.paddingLeft), E - B, `${tag}: padding start`);
    near(parseFloat(cs.borderTopLeftRadius), CR + E, `${tag}: the corner is the control's plus 1.5M (concentric with the buttons)`);
    const ta = getComputedStyle(input);
    near(parseFloat(ta.borderTopWidth), 0, `${tag}: the text area has no border`);
    eq(ta.backgroundColor, 'rgba(0, 0, 0, 0)', `${tag}: the text area has no ground`);
    const bar = bc.querySelector('[data-part="bar"]').getBoundingClientRect(), taBox = input.getBoundingClientRect();
    near(box.height, 2 * B + 2 * (E - B) + taBox.height + bar.height, `${tag}: the box is the text area and the row`);
    for (const b of [add, model, effort, dictate, voice]) near(b.getBoundingClientRect().height, H, `${tag}: ${b.dataset.part} is a control tall (D117)`);
    const v = voice.getBoundingClientRect();
    near(v.width, v.height, `${tag}: the voice button is square`);
    eq(getComputedStyle(voice).borderTopLeftRadius, '50%', `${tag}: the voice button is round`);
    // D120: every icon-only button in the bar is round, a page's own included; a button with a label keeps its shape.
    const own = document.createElement('ui-button');
    own.setAttribute('aria-label', 'Own'); own.innerHTML = ICON('star');
    bc.querySelector('[data-part="bar"]').insertBefore(own, effort);
    await settled(own); await wait(30);
    for (const b of [add, dictate, voice, own]) {
      const r = b.getBoundingClientRect(), name = b.dataset.part ?? 'own';
      near(r.width, r.height, `${tag}: the icon button ${name} is square`);
      eq(getComputedStyle(b).borderTopLeftRadius, '50%', `${tag}: the icon button ${name} has a half radius, a circle on a square`);
    }
    for (const b of [model, effort]) { const r = b.getBoundingClientRect(); eq(r.width > r.height + 1, true, `${tag}: ${b.dataset.part} keeps its shape`); }
    own.remove();
    const a = add.getBoundingClientRect();
    near(a.left - box.left, E, `${tag}: the add button sits 1.5M from the start edge`);
    near(box.right - v.right, E, `${tag}: the end group sits 1.5M from the end edge`);
    near(box.bottom - a.bottom, E, `${tag}: the row sits 1.5M from the bottom edge`);
    const text = textOf(input), tb = text.getBoundingClientRect(), tcs = getComputedStyle(text);
    near(tb.left + parseFloat(tcs.paddingLeft) - box.left, 2.5 * M, `${tag}: the text starts 2.5M in (D121), the buttons' line is 1.5M`);
    near(box.right - (tb.right - parseFloat(tcs.paddingRight)), 2.5 * M, `${tag}: the text ends 2.5M from the end edge (D121)`);
    near(tb.top + parseFloat(tcs.paddingTop) - box.top, 2.5 * M, `${tag}: the text's top is 2.5M in (D121)`);
    eq(bc.querySelector('[data-part="models"]').matches(':popover-open'), false, `${tag}: the menu is closed`);
    w.remove();
  }
});

await test('block-composer: in a narrow box (22 times the text size) the model button gives way and the row does not overflow or wrap (D117)', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 22}px"><form>${composer()}</form></div>`);
    await settled(); await wait(0);
    const bar = w.querySelector('[data-part="bar"]');
    const H = token(w, '--control-height');
    if (bar.scrollWidth > bar.clientWidth + 0.02) throw new Error(`${F}: the row overflows by ${bar.scrollWidth - bar.clientWidth}`);
    for (const b of bar.querySelectorAll(':scope > ui-button:not([hidden])')) near(b.getBoundingClientRect().height, H, `${F}: ${b.dataset.part} stays a control tall`);
    near(bar.getBoundingClientRect().height, H, `${F}: the row is one line`);
    w.remove();
  }
});

await test('block-composer: the text area grows with its text, the box with it, and there is no cap; Shift+Enter breaks the line and sends nothing', async () => {
  const f = await fixture();
  const h0 = f.bc.getBoundingClientRect().height;
  f.text.focus();
  await type('one');
  await press('Shift+Enter'); await type('two');
  await press('Shift+Enter'); await type('three');
  await press('Shift+Enter'); await type('four');
  const h1 = f.bc.getBoundingClientRect().height;
  if (!(h1 > h0)) throw new Error(`the box did not grow: ${h0} to ${h1}`);
  eq(f.input.value, 'one\ntwo\nthree\nfour', 'the text holds the breaks');
  eq(f.bc.matches(':state(multiline)'), true, 'multiline');
  eq(f.log.length, 0, 'nothing was sent');
  const ring = getComputedStyle(f.bc);
  eq(ring.outlineStyle !== 'none' && parseFloat(ring.outlineWidth) > 0, true, 'the ring is drawn around the box while the text has focus');
  eq(getComputedStyle(f.input).outlineStyle, 'none', 'and not around the text area');
});

await test('block-composer: the voice button shows while the text is empty and the send button once there is text, and back; white space is empty', async () => {
  const f = await fixture();
  eq([shown(f.voice), shown(f.send), f.bc.matches(':state(empty)')], [true, false, true], 'at first');
  f.text.focus();
  await type(' ');
  eq([shown(f.voice), shown(f.send)], [true, false], 'a space is no text');
  await type('hi');
  eq([shown(f.voice), shown(f.send), f.bc.matches(':state(empty)')], [false, true, false], 'with text');
  await press('Backspace'); await press('Backspace'); await press('Backspace');
  eq([shown(f.voice), shown(f.send), f.bc.matches(':state(empty)')], [true, false, true], 'emptied again');
});

await test('block-composer: Enter sends once with the text, the model and the effort name, in no form event, clears the text and keeps focus on it; Enter with no text sends nothing; a cancelled submit keeps the text', async () => {
  const f = await fixture();
  f.text.focus();
  await press('Enter');
  eq(f.log.length, 0, 'Enter with no text sends nothing');
  await type('hello'); await press('Enter');
  eq(f.log, [['submit', { text: 'hello', model: 'opus', effort: 'Medium' }]], 'one submit');
  eq(f.formSubmits, 0, 'the form around hears none');
  eq([f.input.value, document.activeElement === f.text || f.input.contains(document.activeElement), f.bc.matches(':state(empty)')], ['', true, true], 'cleared, focused, empty');
  f.bc.addEventListener('submit', (e) => e.preventDefault(), { once: true });
  await type('keep'); await press('Enter');
  eq(f.input.value, 'keep', 'a cancelled submit keeps the text');
  await drive([{ press: 'Enter' }]); await settle();
  eq(f.log.length, 3, 'the next Enter sends it');
});

await test('block-composer: the send button sends and gives focus back to the text; a press on the voice button fires voice', async () => {
  const f = await fixture();
  f.text.focus(); await type('hi there');
  await click(f.send);
  eq(f.log.map((e) => e[0]), ['submit'], 'sent');
  eq(f.input.contains(document.activeElement), true, 'focus is on the text, not on the hidden send button');
  eq(shown(f.voice), true, 'the voice button is back');
  await click(f.voice);
  eq(f.log.map((e) => e[0]), ['submit', 'voice'], 'voice');
});

await test('block-composer: the add button opens the tools menu, a click on an item fires tool with its value, a disabled one fires nothing, and Escape closes the menu with focus back on the button', async () => {
  const f = await fixture();
  await click(f.add);
  eq([f.tools.matches(':popover-open'), f.bc.matches(':state(open)')], [true, true], 'open');
  eq(f.add.getAttribute('aria-expanded'), 'true', 'the button says so');
  const items = [...f.tools.querySelectorAll('ui-menu-item')];
  await click(items[2]);
  eq(f.log.length, 0, 'a disabled item fires nothing');
  await click(items[1]);
  eq(f.log, [['tool', { value: 'search' }]], 'tool');
  eq(f.tools.matches(':popover-open'), false, 'the menu closed');
  await click(f.add); await press('Escape'); await settle();
  eq([f.tools.matches(':popover-open'), document.activeElement === f.add, f.bc.matches(':state(open)')], [false, true, false], 'Escape');
});

await test('block-composer: a menu item\'s description is quiet and sits after its label on the same line', async () => {
  const f = await fixture();
  await click(f.add);
  const item = f.tools.querySelector('ui-menu-item'), span = item.querySelector('span:not([data-part])');
  const probe = stage.appendChild(document.createElement('i')); probe.style.color = 'var(--color-muted)';
  const muted = getComputedStyle(probe).color; probe.remove();
  eq(getComputedStyle(span).color, muted, 'muted');
  const row = item.getBoundingClientRect(), s = span.getBoundingClientRect();
  if (!(s.top >= row.top - 0.01 && s.bottom <= row.bottom + 0.01)) throw new Error(`the description is off the row's line: ${s.top}..${s.bottom} in ${row.top}..${row.bottom}`);
  near(parseFloat(getComputedStyle(span).marginInlineStart), token(f.w, '--control-margin'), 'the gap to the label is one margin');
});

await test('block-composer: the model button names the chosen model and the menu checks it; a pick changes the button, model, the checked item and the next submit; the model prop and the checked attribute choose the first one', async () => {
  const f = await fixture();
  eq([labelOf(f.model), f.bc.model], ['Opus', 'opus'], 'at first');
  const items = [...f.models.querySelectorAll('ui-menu-item')];
  eq(items.map((i) => i.checked), [true, false, false], 'opus is checked');
  await click(f.model);
  eq(f.models.matches(':popover-open'), true, 'the model menu opened');
  await click(items[1]);
  eq([labelOf(f.model), f.bc.model, items.map((i) => i.checked), f.models.matches(':popover-open')], ['Sonnet', 'sonnet', [false, true, false], false], 'sonnet');
  eq(f.model.querySelector('ui-icon') !== null, true, 'the caret stays');
  f.text.focus(); await type('x'); await press('Enter');
  eq(f.log.at(-1)[1].model, 'sonnet', 'the submit names it');
  f.bc.model = 'haiku'; await settle();
  eq([labelOf(f.model), items.map((i) => i.checked)], ['Haiku', [false, false, true]], 'the prop');
  const g = await fixture({ attrs: '' });
  eq(g.bc.model, 'opus', 'with no model the first is chosen');
});

await test('block-composer: the effort button names the stop, the panel opens from it, the slider sets the stop and the name, Reset returns to the start, and the stops follow efforts', async () => {
  const f = await fixture();
  eq([labelOf(f.effort), f.bc.effort], ['Medium', 1], 'at first');
  await click(f.effort);
  eq(f.panel.matches(':popover-open'), true, 'the panel opened');
  eq([f.name.textContent, Number(f.slider.value)], ['Medium', 1], 'its name and slider');
  f.slider.focus(); await press('ArrowRight');
  eq([f.bc.effort, labelOf(f.effort), f.name.textContent], [2, 'High', 'High'], 'a stop up');
  await press('Home');
  eq([f.bc.effort, labelOf(f.effort)], [0, 'Low'], 'Home');
  await click(f.reset);
  eq([f.bc.effort, labelOf(f.effort), Number(f.slider.value)], [1, 'Medium', 1], 'Reset');
  f.bc.effort = 2; await settle();
  eq([labelOf(f.effort), Number(f.slider.value)], ['High', 2], 'the prop moves the slider');
  f.bc.effort = 9; await settle();
  eq(f.bc.effort, 2, 'clamped to the last stop');
  f.bc.efforts = 'Fast,Slow'; await settle();
  eq([f.bc.effort, labelOf(f.effort)], [1, 'Slow'], 'the names follow');
  await press('Escape'); await settle();
  eq(f.panel.matches(':popover-open'), false, 'Escape closes the panel');
});

await test('block-composer: the dictate button toggles aria-pressed and fires dictate with the new state; every popup button gets an id and its popup a for', async () => {
  const f = await fixture();
  await click(f.dictate);
  eq([f.dictate.getAttribute('aria-pressed'), f.bc.matches(':state(dictating)'), f.log.at(-1)], ['true', true, ['dictate', { active: true }]], 'on');
  await click(f.dictate);
  eq([f.dictate.getAttribute('aria-pressed'), f.log.at(-1)], ['false', ['dictate', { active: false }]], 'off');
  for (const [b, p] of [[f.add, f.tools], [f.model, f.models], [f.effort, f.panel]]) eq([b.id !== '', p.getAttribute('for') === b.id], [true, true], `${b.dataset.part} is wired`);
  const g = await fixture();
  eq(g.add.id === f.add.id, false, 'two composers get two ids');
});

await test('block-composer: Enter during a composition and a held Enter send nothing extra', async () => {
  const f = await fixture();
  f.text.focus(); await type('go');
  f.text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
  eq(f.log.length, 0, 'a composition\'s Enter is left alone');
  f.text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));
  eq(f.log.length, 0, 'a repeat sends nothing');
  await press('Enter');
  eq(f.log.length, 1, 'a real Enter sends');
});

// L-210 (the review of L-205): the round rule reaches an icon-only button alone.
await test('block-composer: a button with a label between two icons keeps its width and the control radius in the bar, the model button with a leading icon and a page\'s own, at 10, 14 and 22px (the review of L-205)', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 60}px"><form>${composer()}</form></div>`);
    await settled(); await wait(0);
    const bc = w.querySelector('#bc'), bar = bc.querySelector('[data-part="bar"]'), model = bc.querySelector('[data-part="model"]');
    const H = token(w, '--control-height'), CR = token(w, '--radius-control');
    model.insertAdjacentHTML('afterbegin', ICON('star'));
    const own = document.createElement('ui-button');
    own.innerHTML = `${ICON('star')}Compare models${ICON('caret-down')}`;
    bar.insertBefore(own, bc.querySelector('[data-part="effort"]'));
    await settled(model, own); await wait(30);
    for (const [name, b] of [['model', model], ['own', own]]) {
      eq([b.matches(':state(icon-start)'), b.matches(':state(icon-end)')], [true, true], `${F}: ${name} has both icon states`);
      const r = b.getBoundingClientRect();
      eq(r.width > 2 * H, true, `${F}: ${name} is wider than two controls (${r.width}), not squashed to a circle`);
      near(parseFloat(getComputedStyle(b).borderTopLeftRadius), name === 'model' ? 0 : CR, `${F}: ${name} keeps ${name === 'model' ? 'the text variant\'s square corner (D165)' : 'the control radius'}`);
      near(r.height, H, `${F}: ${name} is a control tall`);
    }
    w.remove();
  }
});

await test('block-composer: an icon-only button stays square and round where a theme\'s end cell share makes its cell wider than H (aspect-ratio and min-width), the send button once there is text', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    f.w.firstElementChild.style.setProperty('--control-end-cell-share', '1.5');
    await click(f.text); await type('hi'); await wait(30);
    eq(shown(f.send), true, `${F}: the send button is shown with text`);
    const own = document.createElement('ui-button');
    own.setAttribute('aria-label', 'Own'); own.innerHTML = ICON('star');
    f.bc.querySelector('[data-part="bar"]').insertBefore(own, f.effort);
    await settled(own); await wait(30);
    for (const [name, b] of [['add', f.add], ['dictate', f.dictate], ['send', f.send], ['own', own]]) {
      const r = b.getBoundingClientRect();
      near(r.width, r.height, `${F}: ${name} is square at end cell share 1.5`);
      eq(getComputedStyle(b).borderTopLeftRadius, '50%', `${F}: ${name} is round`);
    }
    f.w.remove();
  }
});

// L-213: the round rule reads the button's own :state(icon-only), the class's reading of its row: one drawn icon and nothing else. A second icon a page hides by any rule is out of the row.
const VH = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
const HIDERS = {
  'the hidden attribute': { hide: (i) => i.setAttribute('hidden', ''), show: (i) => i.removeAttribute('hidden') },
  'a style display: none': { hide: (i) => { i.style.display = 'none'; }, show: (i) => { i.style.display = ''; } },
  'a class': { hide: (i) => i.classList.add('gone'), show: (i) => i.classList.remove('gone') },
  'an ancestor rule on aria-pressed': { hide: (i, b) => b.setAttribute('aria-pressed', i.classList.contains('on') ? 'false' : 'true'), show: (i, b) => b.removeAttribute('aria-pressed') },
  'position: absolute, visually hidden': { hide: (i) => { i.style.cssText = VH; }, show: (i) => { i.style.cssText = ''; } },
  'position: fixed': { hide: (i) => { i.style.position = 'fixed'; }, show: (i) => { i.style.position = ''; } },
};
const frames = (n) => new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); });
await test('block-composer: a bar button with one drawn icon is round and square however a second icon is hidden, in either order, at load and after a live change; a label beside or between icons keeps the control radius', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    const bar = f.bc.querySelector('[data-part="bar"]');
    const style = document.createElement('style'); style.textContent = '.gone{display:none} ui-button[aria-pressed="false"] > .on, ui-button[aria-pressed="true"] > .off { display: none }'; f.w.append(style);
    const rows = [];
    for (const name of Object.keys(HIDERS)) for (const order of ['second', 'first']) {
      const b = document.createElement('ui-button'); b.setAttribute('aria-label', 'X');
      b.innerHTML = '<ui-icon class="on" name="microphone"></ui-icon><ui-icon class="off" name="microphone-slash"></ui-icon>';
      bar.insertBefore(b, f.effort); rows.push({ name, order, b });
    }
    const labelled = {
      'a label between two drawn icons': `${ICON('plus')}Label${ICON('caret-down')}`,
      'a label with one drawn icon and one hidden': `${ICON('plus')}Label<ui-icon name="star" hidden></ui-icon>`,
      'an icon and a label': `${ICON('plus')}Label`,
      'an icon and a key': `${ICON('plus')}<kbd class="kbd">K</kbd>`,
      'an icon and a badge': `${ICON('plus')}<span class="badge">3</span>`,
      'text only': 'Label',
    };
    const lab = Object.entries(labelled).map(([name, html]) => { const b = document.createElement('ui-button'); b.setAttribute('aria-label', 'X'); b.innerHTML = html; bar.insertBefore(b, f.effort); return { name, b }; });
    await settle(); await frames(3); await wait(120);
    const target = (r) => [...r.b.children].filter((c) => c.localName === 'ui-icon')[r.order === 'second' ? 1 : 0];
    const round = (r, what) => {
      const cs = getComputedStyle(r.b), bb = r.b.getBoundingClientRect();
      eq([r.b.matches(':state(icon-only)'), cs.borderTopLeftRadius], [true, '50%'], `${F}: ${r.name}, the ${r.order} icon hidden, ${what}: icon-only and round`);
      near(bb.width, bb.height, `${F}: ${r.name}, ${r.order}, ${what}: square`);
    };
    const notRound = (r, what) => { const cs = getComputedStyle(r.b); eq([r.b.matches(':state(icon-only)'), cs.borderTopLeftRadius !== '50%'], [false, true], `${F}: ${r.name}, ${r.order}, ${what}: two drawn icons keep the control radius`); };
    for (const r of rows) notRound(r, 'both drawn');
    for (const r of rows) HIDERS[r.name].hide(target(r), r.b);
    await frames(3); await wait(120);
    for (const r of rows) round(r, 'hidden live');
    for (const r of rows) HIDERS[r.name].show(target(r), r.b);
    await frames(3); await wait(120);
    for (const r of rows) notRound(r, 'shown again');
    for (const r of rows) HIDERS[r.name].hide(target(r), r.b);
    await frames(3); await wait(120);
    for (const r of rows) round(r, 'hidden again');
    // At load: buttons whose second or first icon is hidden from their first paint.
    const fresh = [];
    for (const r of rows) {
      const b = document.createElement('ui-button'); b.setAttribute('aria-label', 'X');
      const own = { 'the hidden attribute': ' hidden', 'a style display: none': ' style="display:none"', 'a class': ' class="gone"', 'position: absolute, visually hidden': ` style="${VH}"`, 'position: fixed': ' style="position:fixed"' }[r.name] ?? '';
      const second = r.order === 'second';
      if (r.name === 'an ancestor rule on aria-pressed') b.setAttribute('aria-pressed', second ? 'true' : 'false');
      b.innerHTML = [0, 1].map((k) => { const mine = k === (second ? 1 : 0); return `<ui-icon class="${k ? 'off' : 'on'}${mine && r.name === 'a class' ? ' gone' : ''}" name="${k ? 'microphone-slash' : 'microphone'}"${mine ? own.replace(' class="gone"', '') : ''}></ui-icon>`; }).join('');
      bar.insertBefore(b, f.effort); fresh.push({ ...r, b });
    }
    await settle(); await frames(3); await wait(120);
    for (const r of fresh) round(r, 'hidden at load');
    const control = getComputedStyle(f.model).borderTopLeftRadius;
    for (const { name, b } of lab) {
      const cs = getComputedStyle(b), r = b.getBoundingClientRect();
      eq([b.matches(':state(icon-only)'), cs.borderTopLeftRadius !== '50%' && r.width > r.height], [false, true], `${F}: ${name} keeps its shape (${cs.borderTopLeftRadius}, ${r.width} x ${r.height}; the model button's is ${control})`);
    }
    f.w.remove();
  }
});

await test('block-composer: a long model name is clipped with an ellipsis inside its button, whose content box ends before its caret, which ends before the next part, at 22 times the text size', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 22}px"><form>${composer().replace('>Opus<span>', '>Claude Opus 5.5 with extended thinking<span>')}</form></div>`);
    await settled(); await wait(0);
    const model = w.querySelector('[data-part="model"]'), effort = w.querySelector('[data-part="effort"]');
    await wait(100);
    if (w.querySelector('#bc').matches(':state(compact)')) { w.remove(); continue; } // dropped to its caret (D124): no label to clip
    const cs = getComputedStyle(model);
    eq([cs.overflowX, cs.textOverflow], ['hidden', 'ellipsis'], `${F}: the model button clips with an ellipsis`);
    // text-overflow draws its ellipsis only on a block container: in a flex, grid, table or -webkit-box button the label is an anonymous item that is clipped by the button's edge, painted under the caret, with no ellipsis. The content box the label is drawn in must end before the caret.
    eq(['block', 'flow-root'].includes(cs.display), true, `${F}: the model button is a block container (display ${cs.display}), so its ellipsis is drawn and its label never runs under the caret`);
    const mb = model.getBoundingClientRect(), caretBox = model.querySelector('ui-icon:last-of-type').getBoundingClientRect();
        const contentEnd = mb.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    eq(contentEnd <= caretBox.left + 0.02, true, `${F}: the content box the label is drawn in ends before the caret (${contentEnd} against ${caretBox.left})`);
    eq(model.scrollWidth > model.clientWidth + 1, true, `${F}: the name is longer than the button (it is clipped)`);
    eq(model.getBoundingClientRect().right <= effort.getBoundingClientRect().left + 0.02, true, `${F}: the model button ends before the effort button`);
    const caret = model.querySelector('ui-icon:last-of-type').getBoundingClientRect();
    eq(caret.right <= model.getBoundingClientRect().right + 0.02, true, `${F}: its caret is inside it`);
    w.remove();
  }
});

await test('block-composer: before the scripts the text area keeps its inset (the stand-in in composer.css; the icon-only round corner has none, see its comment)', async () => {
  const hrefs = ['../components/text-field/text-field.css', '../components/textarea/textarea.css', '../components/button/button.css', '../components/icon/icon.css', '../blocks/composer/composer.css'].map((h) => new URL(h, import.meta.url).href);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:absolute;width:640px;height:300px;border:0';
  frame.srcdoc = `<!doctype html>${hrefs.map((h) => `<link rel="stylesheet" href="${h}">`).join('')}<body style="font-size:14px"><div class="scope"><block-composer><ui-textarea data-part="input" aria-label="Message" placeholder="Ask anything" rows="1"></ui-textarea><div data-part="bar"><ui-button id="a" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button><ui-button id="b">Model<ui-icon name="caret-down"></ui-icon></ui-button></div></block-composer></div></body>`;
  document.body.append(frame);
  try {
    await new Promise((resolve) => { frame.onload = resolve; });
    const d = frame.contentDocument;
    await Promise.all([...d.querySelectorAll('link')].map((l) => l.sheet ? 0 : new Promise((r) => { l.onload = l.onerror = r; })));
    await wait(30);
    const win = frame.contentWindow;
    d.querySelector('block-composer').style.cssText = '--block-composer-text-inset: 3px; --block-composer-text-end: 5px';
    const pad = win.getComputedStyle(d.querySelector('ui-textarea'), '::before');
    eq(d.querySelector('ui-textarea').matches(':defined'), false, 'nothing is defined in the frame');
    eq([pad.paddingLeft, pad.paddingRight, pad.paddingTop, pad.paddingBottom], ['3px', '3px', '3px', '5px'], 'the stand-in is padded by the composer text inset (start, end, top) and text end (bottom)');
  } finally { frame.remove(); }
});

// D124: the model button drops its label when the row has no room, and gets it back.
const LONG = 'Claude Opus 5.5 with extended thinking';
// The text buttons have no end padding, so the row has room a longer effort name takes back: the fixture's effort is "Medium high", which puts the drop where these tests look for it.
const longComposer = () => composer(' model="opus" effort="1" efforts="Low,Medium high,High"').replace('>Opus<span>', `>${LONG}<span>`);
/** The width, in text sizes, at which the long label is whole at size F: 40 where the fonts are the narrow ones of macOS, more where a machine's fonts are wider (a Linux machine's, L-397, D196).
 *  Measured, not assumed: widened by ten text sizes from 40 until the block is not compact and the model button is not clipped. The tests below start from it, so each still starts whole. */
const wideCache = new Map();
const wideEm = async (F, inner = longComposer()) => {
  const key = `${F} ${inner}`;
  if (wideCache.has(key)) return wideCache.get(key);
  const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 40}px"><form>${inner}</form></div>`);
  const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  let em = 40;
  for (;; em += 10) {
    w.style.width = `${F * em}px`; await wait(60); await settled(); await wait(40);
    if ((!bc.matches(':state(compact)') && model.scrollWidth <= model.clientWidth + 0.5) || em >= 200) break;
  }
  w.remove();
  wideCache.set(key, em);
  return em;
};
/** Waits for the fit that follows a change of width: two frames, then the block's own promise (its own test holds that it covers the fit), never a guess in ms: the sweeps below take hundreds of steps. */
const fitted = async (bc) => { await frames(2); await bc.settled; };
const compactIn = async (bc, on) => until(() => bc.matches(':state(compact)') === on, 2000);
/** Narrows a scope in steps of one text size from `from` times it until the block is compact; the width in text sizes, or 0 if it never is above 12 times. */
const narrowUntilCompact = async (w, bc, F, from = 0) => {
  for (let em = from || await wideEm(F); em >= 12; em -= 1) {
    w.style.width = `${F * em}px`;
    if (await until(() => bc.matches(':state(compact)'), 120)) return em;
  }
  return 0;
};

await test('block-composer: at 22 times the text size the model button is whole with room for one control or is its caret alone, never a label painted over its caret, and the row does not overflow (D124)', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 22}px"><form>${longComposer()}</form></div>`);
    const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]'), bar = bc.querySelector('[data-part="bar"]');
    await settled(); await wait(150);
    const H = token(w, '--control-height'), cs = getComputedStyle(model), r = model.getBoundingClientRect(), caret = model.querySelector('ui-icon:last-of-type').getBoundingClientRect();
    if (bc.matches(':state(compact)')) {
      eq([labelOf(model), model.getAttribute('aria-label')], ['', LONG], `${F}: dropped, named by its label`);
      near(r.width, H, `${F}: one control wide`);
    } else {
      const room = r.width - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      eq(room >= H - 0.02 || model.scrollWidth <= model.clientWidth + 0.5, true, `${F}: the label has a control's room (${room} against ${H}) or is whole, else it is dropped`);
      eq(r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) <= caret.left + 0.02, true, `${F}: the label's box ends before the caret`);
    }
    eq(caret.left >= r.left - 0.02 && caret.right <= r.right + 0.02, true, `${F}: the caret is inside the button`);
    if (bar.scrollWidth > bar.clientWidth + 0.02) throw new Error(`${F}: the row overflows by ${bar.scrollWidth - bar.clientWidth}`);
    w.remove();
  }
});

await test('block-composer: the model button is never clipped: at every width from 40 to 12 times the text size it is whole or its caret alone, and at 1280px the label shows (D189)', async () => {
  for (const [F, step] of [[10, 1], [14, 0.5], [22, 1]]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * await wideEm(F)}px"><form>${longComposer()}</form></div>`);
    const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
    await settled(); await wait(100);
    eq([bc.matches(':state(compact)'), labelOf(model)], [false, LONG], `${F}: wide, the label shows`);
    for (let em = await wideEm(F); em >= 12; em -= step) {
      w.style.width = `${F * em}px`; await fitted(bc);
      const clipped = !bc.matches(':state(compact)') && model.scrollWidth > model.clientWidth + 0.5;
      if (clipped) throw new Error(`${F}: at ${em}em the model button is clipped (scrollWidth ${model.scrollWidth}, clientWidth ${model.clientWidth}) and not dropped`);
    }
    w.remove();
  }
  for (const px of [390, 1280]) {
    const w = await mount(`<div class="scope" style="font-size:14px;width:${px}px"><form>${longComposer()}</form></div>`);
    const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
    await settled(); await wait(150);
    const compact = bc.matches(':state(compact)');
    if (px === 1280) eq([compact, labelOf(model)], [false, LONG], '1280 wide: the label shows');
    else eq([compact, labelOf(model), model.getAttribute('aria-label')], [true, '', LONG], '390 wide: the caret alone, named by the model');
    if (!compact) eq(model.scrollWidth <= model.clientWidth + 0.5, true, `${px}: nothing clipped`);
    w.remove();
  }
});

await test('block-composer: as the box narrows the model button drops to its caret alone, named by its label, round, one control wide, with the row inside the box, at 10, 14 and 22px (D124)', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * await wideEm(F)}px"><form>${longComposer()}</form></div>`);
    const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]'), bar = bc.querySelector('[data-part="bar"]'), effort = bc.querySelector('[data-part="effort"]');
    await settled(); await wait(100);
    eq(bc.matches(':state(compact)'), false, `${F}: at the wide width (40 times the size, or more where the fonts are wider) the label is whole`);
    const em = await narrowUntilCompact(w, bc, F);
    eq(em > 0, true, `${F}: the label is dropped before the box is 12 times the text size`);
    const H = token(w, '--control-height'), r = model.getBoundingClientRect(), caret = model.querySelector('ui-icon').getBoundingClientRect();
    eq(labelOf(model), '', `${F}: no label is drawn (${em}em)`);
    eq(model.getAttribute('aria-label'), LONG, `${F}: the name is the model's label`);
    near(r.width, H, `${F}: one control wide`); near(r.height, H, `${F}: and tall`);
    eq([model.matches(':state(icon-only)'), getComputedStyle(model).borderTopLeftRadius === '50%', caret.left >= r.left - 0.02 && caret.right <= r.right + 0.02], [true, true, true], `${F}: round, the caret inside`);
    eq(r.right <= effort.getBoundingClientRect().left + 0.02, true, `${F}: it ends before the effort button`);
    if (bar.scrollWidth > bar.clientWidth + 0.02) throw new Error(`${F}: the row overflows by ${bar.scrollWidth - bar.clientWidth} at ${em}em`);
    w.remove();
  }
});

await test('block-composer: widening the box, a text size change and a model pick give the label back or keep it out as the room allows (D124)', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;width:${14 * await wideEm(14)}px"><form>${longComposer()}</form></div>`);
  const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  const em = await narrowUntilCompact(w, bc, 14);
  eq(em > 0, true, 'narrow: dropped');
  bc.model = 'sonnet'; await settle(); await wait(100);
  eq([bc.matches(':state(compact)'), model.hasAttribute('aria-label'), labelOf(model)], [false, false, 'Sonnet'], 'a pick while dropped gives a label that fits back (D189)');
  bc.model = 'opus'; await settle(); await wait(100);
  eq([bc.matches(':state(compact)'), model.getAttribute('aria-label'), labelOf(model)], [true, LONG, ''], 'a pick of the long label drops it again');
  w.style.width = `${14 * await wideEm(14)}px`;
  eq(await compactIn(bc, false), true, 'wider: the label is back (the state gone)');
  eq([labelOf(model), model.hasAttribute('aria-label')], [LONG, false], 'with its text, and the name written for it gone');
  eq(model.getBoundingClientRect().width > model.getBoundingClientRect().height + 1, true, 'a button with a label');
  w.style.width = `${14 * em}px`;
  eq(await compactIn(bc, true), true, 'back to the narrow width: dropped again');
  w.style.fontSize = '10px';
  eq(await compactIn(bc, false), true, 'a smaller text size in the same width: the label is back');
  w.remove();
});

await test('block-composer: at 14px in a wide box the model button keeps its label whole and the block is not compact (D124)', async () => {
  const f = await fixture();
  await wait(150);
  eq([f.bc.matches(':state(compact)'), labelOf(f.model), f.model.hasAttribute('aria-label')], [false, 'Opus', false], 'unchanged');
  eq(f.model.scrollWidth <= f.model.clientWidth + 0.5, true, 'not cut');
  f.w.remove();
});

await test('block-composer: an aria-label the author wrote on the model button is never replaced or removed by the drop (D124)', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;width:${14 * await wideEm(14)}px"><form>${longComposer().replace('<ui-button data-part="model" variant="text">', '<ui-button data-part="model" variant="text" aria-label="Pick a model">')}</form></div>`);
  const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(w, bc, 14)) > 0, true, 'dropped');
  eq(model.getAttribute('aria-label'), 'Pick a model', 'the author\'s name stays');
  w.style.width = `${14 * await wideEm(14)}px`;
  eq(await compactIn(bc, false), true, 'back');
  eq(model.getAttribute('aria-label'), 'Pick a model', 'and stays');
  w.remove();
});

// L-215: the review of L-213 and L-214.
const scopeOf = (F, em, inner, outer = '') => `<div style="${outer}"><div class="scope" id="sc" style="font-size:${F}px;width:${F * em}px"><form>${inner}</form></div></div>`;

await test('block-composer: a composer first shown at a narrow width (in a hidden parent, under display none, in a closed dialog) drops its label once it has a box, at 22px in 22em and 14px in 18em', async () => {
  for (const [F, em] of [[22, 22], [14, 18]]) {
    for (const how of ['hidden', 'display', 'dialog']) {
      const inner = longComposer();
      const wrap = { hidden: (x) => `<div id="late" hidden>${x}</div>`, display: (x) => `<div id="late" style="display:none">${x}</div>`, dialog: (x) => `<dialog id="late" style="width:${F * em}px;border:0;padding:0;max-width:none"><div class="scope" style="font-size:${F}px">${x}</div></dialog>` }[how];
      const out = await mount(scopeOf(F, em, ''));
      const form = out.querySelector('form');
      form.innerHTML = wrap(inner);
      await settled(); await wait(100);
      const late = form.querySelector('#late'), bc = form.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
      eq(bc.matches(':state(compact)'), false, `${F}/${em}em ${how}: no box, nothing dropped yet`);
      if (how === 'hidden') late.hidden = false; else if (how === 'display') late.style.display = ''; else late.showModal();
      eq(await compactIn(bc, true), true, `${F}/${em}em ${how}: dropped once shown`);
      await wait(100);
      eq([labelOf(model), model.getAttribute('aria-label'), model.matches(':state(icon-only)')], ['', LONG, true], `${F}/${em}em ${how}: the caret alone, named, round`);
      const r = model.getBoundingClientRect(), caret = model.querySelector('ui-icon').getBoundingClientRect();
      eq(caret.left >= r.left - 0.02 && caret.right <= r.right + 0.02, true, `${F}/${em}em ${how}: nothing painted outside the caret's button`);
      if (how === 'dialog') late.close();
    }
  }
});

// The width, in em, at which the label drops: a bisection to an eighth of a text size.
const dropPoint = async (w, bc, F, lo = 12, hi = 0) => {
  hi ||= await wideEm(F);
  // Halved until within a sixteenth of a text size, whatever wideEm measured on this machine's fonts: the callers search the eighth below the point (L-410).
  while (hi - lo > 1 / 16) {
    const mid = (lo + hi) / 2;
    w.style.width = `${F * mid}px`;
    await fitted(bc);
    if (bc.matches(':state(compact)')) lo = mid; else hi = mid;
  }
  return hi;
};

await test('block-composer: the fit reads the layout\'s pixels: under an ancestor\'s scale and zoom the label drops at the width it drops at plain (within a quarter of a text size, a zoom 1.5: scrollWidth is a whole pixel of the zoomed box)', async () => {
  const at = async (F, outer) => {
    const out = await mount(scopeOf(F, await wideEm(F), longComposer(), outer));
    const bc = out.querySelector('#bc'), w = out.querySelector('#sc');
    await settled(); await wait(100);
    const em = await dropPoint(w, bc, F);
    out.remove();
    return em;
  };
  const F = 14, plain = await at(F, '');
  eq(plain > 12 && plain < await wideEm(F), true, `plain: it drops (at ${plain}em)`);
  // Firefox lays a zoomed button out at its own height (16px under zoom .75, where 22.5 is a control), so a zoom is held in Chromium and WebKit only.
  for (const [name, outer] of [['scale .8', 'transform:scale(.8);transform-origin:0 0'], ['scale 1.25', 'transform:scale(1.25);transform-origin:0 0'], ['zoom .75', 'zoom:.75'], ['zoom 1.5', 'zoom:1.5']]) {
    if (name.startsWith('zoom') && navigator.userAgent.includes('Firefox')) continue;
    const got = await at(F, outer);
    // A zoom lays the text out in its own rounding, up to a third of a text size; a scale moves nothing in the layout.
    eq(Math.abs(got - plain) <= (name.startsWith('zoom') ? 1.5 : 0.25), true, `${name}: dropped at ${got}em where plain at ${plain}em`);
  }
});

await test('block-composer: at 10px the label drops where it would be clipped (whole pixels of the layout do not decide): from 40 to 12em it is whole, then dropped, and once dropped it stays dropped, with no band (D189)', async () => {
  const F = 10;
  const out = await mount(scopeOf(F, await wideEm(F), longComposer()));
  const bc = out.querySelector('#bc'), w = out.querySelector('#sc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  let seen = false;
  for (let em = await wideEm(F); em >= 12; em -= 0.25) {
    w.style.width = `${F * em}px`; await fitted(bc);
    const on = bc.matches(':state(compact)');
    if (seen && !on) throw new Error(`10px: whole again at ${em}em after a drop`);
    if (!on) eq(model.scrollWidth <= model.clientWidth + 0.5, true, `10px: whole at ${em}em, not clipped`);
    seen = seen || on;
  }
  eq(seen, true, '10px: dropped by 12em');
  out.remove();
});

await test('block-composer: a model page writes the label\'s text in place (node.data), with no models menu: read again whole, and while dropped; never written back over', async () => {
  const F = 14, noMenu = () => longComposer().replace(/<ui-menu data-part="models"[\s\S]*?<\/ui-menu>/, '').replace(`variant="text">Opus${ICON('caret-down')}`, `variant="text">${LONG}${ICON('caret-down')}`);
  // whole, then narrow, then wide: wide enough for the page's longer label, measured on this machine's fonts as wideEm measures the long one
  const SHORT = 'Short', MID = 'Claude Sonnet 5 with a name that is long as well', wideMid = await wideEm(F, noMenu().split(LONG).join(MID));
  let w = await mount(scopeOf(F, await wideEm(F), noMenu()));
  let sc = w.querySelector('#sc'), bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  const text = [...model.childNodes].find((n) => n.nodeType === 3 && n.nodeValue.trim());
  text.data = MID;
  await wait(200);
  sc.style.width = `${F * 15}px`;
  eq(await compactIn(bc, true), true, 'in place while whole, then narrow: dropped');
  eq(model.getAttribute('aria-label'), MID, 'in place while whole, then narrow: named by the page\'s new label, not the old one');
  sc.style.width = `${F * wideMid}px`;
  eq(await compactIn(bc, false), true, 'then wide: the label is back');
  eq([labelOf(model), model.hasAttribute('aria-label')], [MID, false], 'the page\'s label, not the old one written back, and no name');
  // while dropped
  w = await mount(scopeOf(F, await wideEm(F), noMenu()));
  sc = w.querySelector('#sc'); bc = w.querySelector('#bc'); model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(sc, bc, F)) > 0, true, 'dropped');
  const old = LONG;
  eq(model.getAttribute('aria-label'), old, 'named by the label it had');
  // The page writes the dropped label's text node: it is the label now (a short one fits, so it is shown at once).
  const dropped = [...model.childNodes].find((n) => n.nodeType === 3);
  dropped.data = SHORT;
  // The short text fits at this width (D189), so it is shown whole: it is the label now, and the old label is not written back.
  eq(await until(() => !bc.matches(':state(compact)') && labelOf(model) === SHORT, 2000), true, 'in place while dropped: the page\'s new text is the label, shown whole, the old label not written back');
  await wait(100);
  eq([bc.matches(':state(compact)'), labelOf(model), model.hasAttribute('aria-label')], [false, SHORT, false], 'shown, no name written');
  const bar = bc.querySelector('[data-part="bar"]');
  eq(bar.scrollWidth <= bar.clientWidth + 0.02, true, 'the row stays inside the box (no overflow until a resize)');
  sc.style.width = `${F * await wideEm(F)}px`;
  eq(await compactIn(bc, false), true, 'wide: the label is back');
  eq([labelOf(model), model.hasAttribute('aria-label')], [SHORT, false], 'the page\'s text is shown, not the old label');
});

await test('block-composer: a model button with a leading icon, dropped, is the caret alone: one control wide, round, and the row stays inside the box down to a box that cannot hold it (flex-shrink 0 holds it, read by the width)', async () => {
  for (const F of [10, 14, 22]) {
    const html = longComposer().replace(`variant="text">Opus${ICON('caret-down')}`, `variant="text">${ICON('sparkle')}Opus${ICON('caret-down')}`);
    const w = await mount(scopeOf(F, 50, html));
    const sc = w.querySelector('#sc'), bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]'), bar = bc.querySelector('[data-part="bar"]');
    await settled(); await wait(100);
    eq(model.querySelectorAll('ui-icon').length, 2, `${F}: a leading icon and a caret`);
    const em = await narrowUntilCompact(sc, bc, F, 50);
    eq(em > 0, true, `${F}: it drops`);
    await wait(100);
    const H = token(sc, '--control-height'), r = model.getBoundingClientRect();
    near(r.width, H, `${F}: one control wide at ${em}em`); near(r.height, H, `${F}: and tall`);
    eq([model.matches(':state(icon-only)'), getComputedStyle(model).borderTopLeftRadius === '50%'], [true, true], `${F}: round`);
    if (bar.scrollWidth > bar.clientWidth + 0.02) throw new Error(`${F}: the row overflows by ${bar.scrollWidth - bar.clientWidth} at ${em}em`);
    // A box too narrow for the row at all: the dropped button is still one control wide (flex-shrink: 0), so the overflow is the row's and not a squeezed button.
    sc.style.width = `${F * 8}px`;
    await frames(4); await wait(100);
    near(model.getBoundingClientRect().width, H, `${F}: still one control wide in a box of 8 times the size`);
    // The label comes back with its leading icon.
    sc.style.width = `${F * 50}px`;
    eq(await compactIn(bc, false), true, `${F}: wider: the label is back`);
    eq(model.querySelectorAll('ui-icon').length === 2 && getComputedStyle(model.querySelector('ui-icon')).display !== 'none', true, `${F}: with its leading icon`);
  }
});

await test('block-composer: a model button with a leading icon is dropped when the label, between the two icons\' cells, would be clipped (D189)', async () => {
  for (const F of [14, 22]) {
    const html = longComposer().replace(`variant="text">Opus${ICON('caret-down')}`, `variant="text">${ICON('sparkle')}Opus${ICON('caret-down')}`);
    const out = await mount(scopeOf(F, 50, html));
    const sc = out.querySelector('#sc'), bc = out.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
    await settled(); await wait(100);
    const em = await dropPoint(sc, bc, F, 12, 50);
    // Just above the point (an eighth of a text size) the label is whole: its room is what a control height asks for, give or take that step.
    sc.style.width = `${F * (em + 0.125)}px`; await wait(200);
    eq(bc.matches(':state(compact)'), false, `${F}: whole just above the drop point (${em}em)`);
    eq(model.scrollWidth <= model.clientWidth + 0.5, true, `${F}: whole, so not clipped between the cells (${model.scrollWidth} in ${model.clientWidth})`);
    out.remove();
  }
});

await test('block-composer: another button in the row growing (an effort name, a text size) drops the model button\'s label, the bar itself keeping its size', async () => {
  const F = 14;
  const w = await mount(scopeOf(F, await wideEm(F), longComposer()));
  const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(150);
  eq(bc.matches(':state(compact)'), false, 'whole at first');
  eq(labelOf(model), LONG, 'whole before the growth');
  bc.efforts = `Low,${'An effort named at length '.repeat(2)},High`; bc.effort = 1;
  eq(await compactIn(bc, true), true, 'a long effort name squeezes the label out: dropped');
  bc.efforts = 'Low,Medium,High';
  eq(await compactIn(bc, false), true, 'a short one again: the label is back');
});

await test('block-composer: a model pick while dropped gives a label that fits back at once, and one that does not stays out (the label is shown again before the new text is written)', async () => {
  const html = longComposer().replace('>Sonnet<span>', '>Sonnet and a long name that cannot fit in the room left<span>').replace('>Haiku<span>', '>Hi<span>');
  const w = await mount(scopeOf(14, await wideEm(14), html));
  const sc = w.querySelector('#sc'), bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(sc, bc, 14)) > 0, true, 'dropped');
  bc.model = 'haiku'; await settled();
  // Before the next frame's fit: the label is shown again at once and the name written for the old one is gone, never a new label under the old name and the state.
  eq([bc.matches(':state(compact)'), labelOf(model), model.hasAttribute('aria-label')], [false, 'Hi', false], 'at once: the label is shown, the written name gone');
  await settle(); await wait(150);
  eq([bc.matches(':state(compact)'), labelOf(model), model.hasAttribute('aria-label')], [false, 'Hi', false], 'a short name fits: the label is shown, the written name gone');
  bc.model = 'sonnet'; await settle(); await wait(150);
  eq([bc.matches(':state(compact)'), labelOf(model), model.getAttribute('aria-label')], [true, '', 'Sonnet and a long name that cannot fit in the room left'], 'a long one does not: dropped, named');
});

await test('block-composer: a model button with no models menu drops and gives its label back; an empty aria-label is no name; a button with no caret keeps its label; a page that rewrites the children while dropped is read again', async () => {
  const F = 14;
  // no models menu
  let w = await mount(scopeOf(F, await wideEm(F), longComposer().replace(/<ui-menu data-part="models"[\s\S]*?<\/ui-menu>/, '').replace(`variant="text">Opus${ICON('caret-down')}`, `variant="text">${LONG}${ICON('caret-down')}`)));
  let sc = w.querySelector('#sc'), bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(sc, bc, F)) > 0, true, 'no menu: dropped');
  eq([labelOf(model), model.getAttribute('aria-label')], ['', LONG], 'no menu: named by the label it had');
  sc.style.width = `${F * await wideEm(F)}px`;
  eq(await compactIn(bc, false), true, 'no menu: back');
  eq([labelOf(model), model.hasAttribute('aria-label')], [LONG, false], 'no menu: whole, the name gone');
  // an empty aria-label
  w = await mount(scopeOf(F, await wideEm(F), longComposer().replace('<ui-button data-part="model" variant="text">', '<ui-button data-part="model" variant="text" aria-label="">')));
  sc = w.querySelector('#sc'); bc = w.querySelector('#bc'); model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(sc, bc, F)) > 0, true, 'empty name: dropped');
  eq(model.getAttribute('aria-label'), LONG, 'empty name: the block names it');
  sc.style.width = `${F * await wideEm(F)}px`;
  eq(await compactIn(bc, false), true, 'empty name: back');
  eq(model.hasAttribute('aria-label'), false, 'empty name: the block\'s name goes');
  // no caret
  w = await mount(scopeOf(F, 12, longComposer().replace(`variant="text">Opus${ICON('caret-down')}`, 'variant="text">Opus')));
  bc = w.querySelector('#bc'); model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(200);
  eq([bc.matches(':state(compact)'), labelOf(model), model.hasAttribute('aria-label')], [false, LONG, false], 'no caret: the label stays (cut by its ellipsis)');
  // children rewritten while dropped
  w = await mount(scopeOf(F, await wideEm(F), longComposer().replace(/<ui-menu data-part="models"[\s\S]*?<\/ui-menu>/, '').replace(`variant="text">Opus${ICON('caret-down')}`, `variant="text">${LONG}${ICON('caret-down')}`)));
  sc = w.querySelector('#sc'); bc = w.querySelector('#bc'); model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(sc, bc, F)) > 0, true, 'rewrite: dropped');
  model.innerHTML = `Opus${ICON('caret-down')}`;
  eq(await until(() => !bc.matches(':state(compact)') && labelOf(model) === 'Opus', 2000), true, 'rewrite: the new text is read again and fits: shown, the old label not written back');
  sc.style.width = `${F * await wideEm(F)}px`;
  eq(await compactIn(bc, false), true, 'rewrite: wide, the new label is shown');
  eq([labelOf(model), model.hasAttribute('aria-label')], ['Opus', false], 'rewrite: with no stale name');
});

// L-224 (M3): the composer's fit is core/fit.js's behaviour, watching the model button too, with `neutral` putting the label back before each read.
await test('block-composer: a page class that widens the model button\'s label (letter-spacing) drops it where a row has no room for it, with no resize of the row', async () => {
  const F = 22;
  const style = Object.assign(document.createElement('style'), { textContent: '.wide-label { letter-spacing: 1em }' });
  document.head.append(style);
  try {
    const out = await mount(scopeOf(F, 40, composer().replace('>Opus<span>', '>O<span>')));
    const sc = out.querySelector('#sc'), bc = out.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
    // A one letter label: its room, with the button's own start end, is under a control height even whole, so it drops only once it is clipped.
    await settled(); await wait(100);
    const natural = parseFloat(getComputedStyle(model).width);
    // The narrowest box in which the label is whole and the button its own width: the row is full there, with a few pixels of slack.
    let lo = F * 8, hi = F * 40;
    for (let k = 0; k < 12; k++) {
      const mid = (lo + hi) / 2;
      sc.style.width = `${mid}px`; await wait(80);
      if (!bc.matches(':state(compact)') && Math.abs(parseFloat(getComputedStyle(model).width) - natural) < 0.02) hi = mid; else lo = mid;
    }
    sc.style.width = `${hi + 4}px`; await wait(150); await settled();
    eq([bc.matches(':state(compact)'), labelOf(model)], [false, 'O'], 'a few pixels of slack: the short label is whole');
    model.classList.add('wide-label');
    eq(await compactIn(bc, true), true, 'the class widens the label past the slack: the row has no room for it, so it is dropped');
    eq([labelOf(model), model.getAttribute('aria-label')], ['', 'O'], 'named by its label');
    // The class taken off changes no size (the button stays a control wide), so nothing refits until the row or a button changes: the left edge of watching sizes, not attributes.
    out.remove();
  } finally { style.remove(); }
});

await test('block-composer: settled covers the fit that follows a resize: two frames after the box narrows, the block is compact when its settled resolves, and not compact after it widens', async () => {
  const F = 14;
  const out = await mount(scopeOf(F, await wideEm(F), longComposer()));
  const sc = out.querySelector('#sc'), bc = out.querySelector('#bc');
  await settled(); await wait(150); await bc.settled;
  eq(bc.matches(':state(compact)'), false, 'whole at first');
  sc.style.width = `${F * 15}px`;
  await frames(2); await bc.settled;
  eq(bc.matches(':state(compact)'), true, 'narrowed: compact when settled resolves');
  sc.style.width = `${F * await wideEm(F)}px`;
  await frames(2); await bc.settled;
  eq(bc.matches(':state(compact)'), false, 'widened: whole when settled resolves');
  out.remove();
});

await test('block-composer: the label drops at the point where it starts to be clipped, and not at any other: whole two pixels above it, dropped two pixels below, whole again above it, at 10, 14 and 22px, to within two pixels (the browser reads scrollWidth and clientWidth in whole pixels) (D189)', async () => {
  for (const F of [10, 14, 22]) {
    const out = await mount(scopeOf(F, await wideEm(F), longComposer()));
    const sc = out.querySelector('#sc'), bc = out.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
    await settled(); await wait(100);
    const set = async (px) => { sc.style.width = `${px}px`; await fitted(bc); };
    const em = await dropPoint(sc, bc, F);
    // The threshold in pixels, bisected between the eighth of a text size below the point and the point.
    let lo = F * (em - 0.125), hi = F * em;
    for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; await set(mid); if (bc.matches(':state(compact)')) lo = mid; else hi = mid; }
    const exact = hi;
    await set(exact + 2);
    eq([bc.matches(':state(compact)'), model.scrollWidth <= model.clientWidth + 0.5], [false, true], `${F}: whole two pixels above the drop point, not clipped`);
    await set(exact - 2);
    eq([bc.matches(':state(compact)'), labelOf(model)], [true, ''], `${F}: dropped two pixels below it`);
    await set(exact + 2);
    eq([bc.matches(':state(compact)'), labelOf(model)], [false, LONG], `${F}: whole again two pixels above it (no band)`);
    out.remove();
  }
});

await test('block-composer: with no models menu, a text node the page prepends while the label is dropped is the label now; the old label is not written back beside it', async () => {
  const F = 14;
  const w = await mount(scopeOf(F, await wideEm(F), longComposer().replace(/<ui-menu data-part="models"[\s\S]*?<\/ui-menu>/, '').replace(`variant="text">Opus${ICON('caret-down')}`, `variant="text">${LONG}${ICON('caret-down')}`)));
  const sc = w.querySelector('#sc'), bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]');
  await settled(); await wait(100);
  eq((await narrowUntilCompact(sc, bc, F)) > 0, true, 'dropped');
  model.prepend('Sonnet');
  eq(await until(() => !bc.matches(':state(compact)') && labelOf(model) === 'Sonnet', 2000), true, 'the page\'s text is the label and fits: shown');
  await settle(); await wait(100);
  eq([bc.matches(':state(compact)'), labelOf(model), model.hasAttribute('aria-label')], [false, 'Sonnet', false], 'shown whole: the old label nowhere, no name written');
  sc.style.width = `${F * await wideEm(F)}px`;
  eq(await compactIn(bc, false), true, 'wide: the label is back');
  eq(labelOf(model), 'Sonnet', 'the page\'s text alone, the old label not beside it');
  w.remove();
});

await test('block-composer: a model button whose element is not defined yet gives no verdict (it would be dropped by its box alone); once defined, the next refit drops it', async () => {
  for (const F of [10, 14, 22]) {
    const tag = `ui-late-model-${F}`;
    const html = composer().replace(/<ui-button data-part="model" variant="text">Opus(.*?)<\/ui-button>/, (_, rest) => `<${tag} data-part="model" style="display:block;width:${F}px;overflow:hidden;white-space:nowrap">Opus${rest}</${tag}>`);
    eq(html.includes(`<${tag} `), true, `${F}: the fixture swapped the model button for an undefined tag`);
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 40}px"><form>${html}</form></div>`);
    await settled(); await wait(0);
    const bc = w.querySelector('#bc'), model = w.querySelector('[data-part="model"]');
    await wait(150);
    eq([model.matches(':defined'), bc.matches(':state(compact)'), model.textContent.includes('Opus')], [false, false, true], `${F}: undefined: its box is narrower than its label, yet no verdict: not compact, its label kept`);
    customElements.define(tag, class extends HTMLElement {});
    eq(model.matches(':defined'), true, `${F}: now defined`);
    bc.model = 'sonnet';
    await until(() => bc.matches(':state(compact)'), 2000);
    eq(bc.matches(':state(compact)'), true, `${F}: defined, the same box drops the label at the next refit (the fixture can drop)`);
    w.remove();
  }
});

// ---- busy, stop, a queued message and disabled (L-333, D159) ----
const boxOf = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
const same = (a, b, what) => a.forEach((v, i) => near(v, b[i], what));
const NAMES = (f) => f.log.map((e) => e[0]);

await test('block-composer: while busy the stop button takes the box send has (10, 14, 22px), send and voice are hidden, and the model button does not refit', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    f.text.focus(); await type('hi');
    const sendBox = boxOf(f.send), modelBox = boxOf(f.model);
    eq(shown(f.stop), false, `${F}: stop hidden at rest`);
    f.bc.busy = true; await settle();
    eq([f.bc.matches(':state(busy)'), shown(f.stop), shown(f.send), shown(f.voice)], [true, true, false, false], `${F}: busy swaps`);
    same(boxOf(f.stop), sendBox, `${F}: stop is in send's box`);
    same(boxOf(f.model), modelBox, `${F}: the model button did not move`);
    f.bc.busy = false; await settle();
    eq([shown(f.stop), shown(f.send)], [false, true], `${F}: back`);
    // the empty text: voice's box
    await type('');
    f.input.value = ''; f.input.dispatchEvent(new Event('input', { bubbles: true })); await settle();
    const voiceBox = boxOf(f.voice);
    f.bc.busy = true; await settle();
    same(boxOf(f.stop), voiceBox, `${F}: stop is in voice's box`);
    f.w.remove();
  }
});

await test('block-composer: the compact fit is unchanged under busy', async () => {
  const f = await fixture({ size: 14 });
  f.w.style.width = `${14 * 22}px`;
  await settle(); await wait(60);
  const before = [f.bc.matches(':state(compact)'), f.model.getAttribute('aria-label'), labelOf(f.model), f.model.getBoundingClientRect().width];
  f.bc.busy = true; await settle(); await wait(60);
  eq([f.bc.matches(':state(compact)'), f.model.getAttribute('aria-label'), labelOf(f.model), f.model.getBoundingClientRect().width], before, 'busy changes no fit');
  f.bc.busy = false; await settle(); await wait(60);
  eq([f.bc.matches(':state(compact)'), f.model.getAttribute('aria-label'), labelOf(f.model), f.model.getBoundingClientRect().width], before, 'nor does its end');
  f.w.remove();
});

await test('block-composer: focus stays on a button across the swap, both ways, and goes to the text when no button is shown', async () => {
  const f = await fixture();
  const on = (el) => el.contains(document.activeElement);
  // voice -> stop -> voice
  f.voice.focus(); eq(on(f.voice), true, 'voice holds focus');
  f.bc.busy = true; await settle();
  eq(on(f.stop), true, 'busy: focus moved to stop');
  f.bc.busy = false; await settle();
  eq(on(f.voice), true, 'not busy: focus on the button then shown (voice)');
  // send -> stop -> send
  f.text.focus(); await type('hi'); f.send.focus();
  f.bc.busy = true; await settle();
  eq(on(f.stop), true, 'send -> stop');
  f.bc.busy = false; await settle();
  eq(on(f.send), true, 'stop -> send');
  // no button shown: the text
  f.voice.remove();
  f.input.value = ''; f.input.dispatchEvent(new Event('input', { bubbles: true })); await settle();
  f.text.focus(); f.bc.busy = true; await settle(); f.stop.focus();
  f.bc.busy = false; await settle();
  eq(on(f.input), true, 'no send or voice shown: focus goes to the text');
  // focus elsewhere stays
  f.text.focus(); f.bc.busy = true; await settle();
  eq(on(f.input), true, 'focus in the text is left alone');
  f.w.remove();
});

await test('block-composer: a press on stop fires stop once (bubbling, no detail, not cancelable), by pointer and by Enter, never while disabled', async () => {
  const f = await fixture();
  let seen = null; f.w.addEventListener('stop', (e) => { seen = [e.bubbles, e.cancelable, e.detail]; });
  f.bc.busy = true; await settle();
  await click(f.stop);
  eq(NAMES(f), ['stop'], 'pointer');
  eq(seen, [true, false, null], 'bubbles, not cancelable, no detail');
  f.stop.focus(); await press('Enter');
  eq(NAMES(f), ['stop', 'stop'], 'Enter');
  f.bc.disabled = true; await settle();
  await click(f.stop); f.stop.focus(); await press('Enter');
  eq(NAMES(f), ['stop', 'stop'], 'disabled: none');
  f.w.remove();
});

await test('block-composer: Enter while busy queues the text (D159): queued, text kept, nothing sent; busy ending sends once and clears; editing cancels; stop keeps it', async () => {
  const f = await fixture();
  f.bc.busy = true; await settle();
  f.text.focus(); await type('hello');
  await press('Enter');
  eq([f.bc.matches(':state(queued)'), f.bc.text, NAMES(f)], [true, 'hello', []], 'queued, kept, not sent');
  await press('Enter');
  eq(NAMES(f), [], 'a second Enter changes nothing');
  await click(f.stop);
  eq([NAMES(f), f.bc.matches(':state(queued)')], [['stop'], true], 'stop keeps the queue');
  f.bc.busy = false; await settle();
  eq(f.log.filter((e) => e[0] === 'submit').map((e) => e[1].text), ['hello'], 'one submit with the text');
  eq([f.bc.matches(':state(queued)'), f.bc.text], [false, ''], 'queue cleared, text cleared');
  // editing cancels
  f.bc.busy = true; await settle();
  f.text.focus(); await type('abc'); await press('Enter');
  eq(f.bc.matches(':state(queued)'), true, 'queued again');
  await type('d');
  eq(f.bc.matches(':state(queued)'), false, 'an edit cancels');
  f.bc.busy = false; await settle();
  eq(f.log.filter((e) => e[0] === 'submit').length, 1, 'nothing sent after an edit');
  // empty text queues nothing
  f.bc.busy = true; await settle(); f.input.value = ''; f.text.focus(); await press('Enter');
  eq(f.bc.matches(':state(queued)'), false, 'no text, no queue');
  f.w.remove();
});

await test('block-composer: disabled disables the text area and each bar button, fires no event, and gives back only what it disabled', async () => {
  const f = await fixture();
  f.bc.busy = true; await settle();
  f.add.setAttribute('disabled', '');
  f.bc.disabled = true; await settle();
  eq([f.input.hasAttribute('disabled'), ...[f.model, f.effort, f.dictate, f.voice, f.send, f.stop].map((b) => b.hasAttribute('disabled'))], [true, true, true, true, true, true, true], 'all disabled');
  for (const b of [f.add, f.dictate, f.voice, f.stop, f.send]) await click(b);
  f.text.focus(); await type('x'); await press('Enter');
  eq([NAMES(f), f.bc.text, f.bc.matches(':state(disabled)')], [[], '', true], 'no event, no text');
  f.bc.disabled = false; await settle();
  eq([f.input.hasAttribute('disabled'), f.dictate.hasAttribute('disabled'), f.add.hasAttribute('disabled')], [false, false, true], 'only its own writes lifted');
  // a queued text waits while disabled
  f.text.focus(); await type('q'); await press('Enter');
  f.bc.disabled = true; await settle(); f.bc.busy = false; await settle();
  eq(NAMES(f), [], 'held while disabled');
  f.bc.disabled = false; await settle();
  eq(NAMES(f), ['submit'], 'sent once enabled');
  f.w.remove();
});

// The attachments part (D160, L-354): chips the page writes above the text, drawn only while it holds one.
const CHIP = (name) => `<span class="chip" data-n="${name}"><ui-icon data-part="media" name="file"></ui-icon><span data-part="name">${name}</span><span data-part="meta">2 MB</span><button type="button" data-part="remove" aria-label="Remove ${name}"><ui-icon name="x"></ui-icon></button></span>`;
const withAttachments = (chips = [], attrs = '') => composer().replace('<ui-textarea', `<div data-part="attachments"${attrs}>${chips.map(CHIP).join('')}</div><ui-textarea`);
/** The page's own handler: a press on a remove button removes its chip. */
const wireRemove = (bc) => bc.addEventListener('click', (e) => { const b = e.target.closest?.('[data-part="remove"]'); if (b) b.closest('.chip').remove(); });
const attached = async (chips, { size = 14, width = 40, attrs = '' } = {}) => {
  const w = await mount(`<div class="scope" style="font-size:${size}px;width:${size * width}px"><form>${withAttachments(chips, attrs)}</form></div>`);
  await settle();
  const bc = w.querySelector('#bc');
  wireRemove(bc);
  return { w, bc, part: bc.querySelector('[data-part="attachments"]'), bar: bc.querySelector('[data-part="bar"]'), input: bc.querySelector('[data-part="input"]') };
};
const removeOf = (bc, name) => bc.querySelector(`.chip[data-n="${name}"] [data-part="remove"]`);

await test('block-composer: attachments, geometry at 10, 14 and 22px: empty it is the box as before; one chip grows the box by the part\'s height and one gap, starts where the text starts and leaves the row put; chips wrap in rows with the gap', async () => {
  for (const F of [10, 14, 22]) {
    const none = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 40}px"><form>${composer()}</form></div>`);
    await settle();
    const h0 = none.querySelector('#bc').getBoundingClientRect().height;
    none.remove();
    const empty = await attached([], { size: F });
    const M = token(empty.w, '--control-margin'), H = token(empty.w, '--control-height');
    near(empty.bc.getBoundingClientRect().height, h0, `${F}: an empty part leaves the box as it was`);
    eq(getComputedStyle(empty.part).display, 'none', `${F}: an empty part is not drawn`);
    near(empty.part.getBoundingClientRect().height, 0, `${F}: and has no height`);
    empty.w.remove();
    const one = await attached(['a.pdf'], { size: F });
    const box = one.bc.getBoundingClientRect(), part = one.part.getBoundingClientRect();
    near(part.height, H, `${F}: one row of chips is a control tall`);
    near(box.height, h0 + part.height + M, `${F}: the box grows by the part's height plus one gap`);
    const chip = one.bc.querySelector('.chip').getBoundingClientRect();
    const text = textOf(one.input), tcs = getComputedStyle(text);
    near(chip.left, text.getBoundingClientRect().left + parseFloat(tcs.paddingLeft), `${F}: the chip starts where the text starts`);
    near(chip.left - box.left, 2.5 * M, `${F}: 2.5M in (D121)`);
    near(box.bottom - one.bar.getBoundingClientRect().bottom, 1.5 * M, `${F}: the row stays 1.5M from the end edge`);
    near(box.top + 1.5 * M, part.top, `${F}: the part starts at the box's padding edge`);
    near(text.getBoundingClientRect().top - part.bottom, M, `${F}: one gap between the part and the text`);
    one.w.remove();
    const rows = await attached(['a.pdf', 'b.pdf', 'c.pdf', 'd.pdf', 'e.pdf', 'f.pdf'], { size: F, width: 22 });
    const chips = [...rows.bc.querySelectorAll('.chip')].map((c) => c.getBoundingClientRect());
    const tops = [...new Set(chips.map((c) => Math.round(c.top * 100)))];
    eq(tops.length > 1, true, `${F}: the chips wrap`);
    const p = rows.part.getBoundingClientRect(), n = tops.length;
    near(p.height, n * H + (n - 1) * M, `${F}: ${n} rows and the gap between them`);
    const a = chips.find((c) => Math.round(c.top * 100) === tops[0]), b = chips.find((c) => Math.round(c.top * 100) === tops[1]);
    near(b.top - a.bottom, M, `${F}: the rows' gap`);
    rows.w.remove();
  }
});

await test('block-composer: attachments, the last chip removed leaves the box as it was, and a hidden part is not drawn', async () => {
  const none = await mount(`<div class="scope" style="font-size:14px;width:560px"><form>${composer()}</form></div>`);
  await settle(); const h0 = none.querySelector('#bc').getBoundingClientRect().height; none.remove();
  const a = await attached(['a.pdf']);
  a.part.querySelector('.chip').remove(); await settle();
  near(a.bc.getBoundingClientRect().height, h0, 'back to the first height');
  a.w.remove();
  const hid = await attached(['a.pdf'], { attrs: ' hidden' });
  eq(getComputedStyle(hid.part).display, 'none', 'hidden wins over the flex');
  near(hid.bc.getBoundingClientRect().height, h0, 'and takes no space');
  hid.w.remove();
});

await test('block-composer: removing the focused chip sends focus to the next chip\'s remove button, else the previous chip\'s, else the text, never the body', async () => {
  for (const F of [10, 14, 22]) {
    const a = await attached(['a.pdf', 'b.pdf', 'c.pdf'], { size: F });
    const at = () => document.activeElement;
    // The middle one: the next.
    removeOf(a.bc, 'b.pdf').focus();
    await press('Enter'); await settle();
    eq(a.part.querySelectorAll('.chip').length, 2, `${F}: the page removed it`);
    eq(at() === removeOf(a.bc, 'c.pdf'), true, `${F}: the next chip's remove button`);
    // The last one: the previous.
    await press('Enter'); await settle();
    eq(at() === removeOf(a.bc, 'a.pdf'), true, `${F}: the previous chip's remove button`);
    // The only one: the text.
    await press('Enter'); await settle();
    eq(a.part.querySelectorAll('.chip').length, 0, `${F}: none left`);
    eq([at() === document.body, at() === textOf(a.input) || a.input.contains(at())], [false, true], `${F}: the text, not the body`);
    a.w.remove();
    // The first one with others: the next, by a removal that is not a press (the page's script).
    const b = await attached(['a.pdf', 'b.pdf'], { size: F });
    removeOf(b.bc, 'a.pdf').focus();
    b.part.querySelector('.chip').remove(); await settle();
    eq(document.activeElement === removeOf(b.bc, 'b.pdf'), true, `${F}: the first goes to the next`);
    b.w.remove();
  }
});

await test('block-composer: removing a chip that does not hold focus moves no focus, and focus outside the block is not taken', async () => {
  const a = await attached(['a.pdf', 'b.pdf']);
  const out = a.w.appendChild(document.createElement('input'));
  removeOf(a.bc, 'a.pdf').focus();
  out.focus();
  a.part.querySelector('.chip').remove(); await settle();
  eq(document.activeElement === out, true, 'focus stays outside after a chip that had held it is removed');
  textOf(a.input).focus();
  a.part.querySelector('.chip').remove(); await settle();
  eq(document.activeElement === textOf(a.input) || a.input.contains(document.activeElement), true, 'the text keeps focus');
  a.w.remove();
  const b = await attached(['a.pdf', 'b.pdf']);
  removeOf(b.bc, 'a.pdf').focus();
  b.part.querySelector('[data-n="b.pdf"]').remove(); await settle();
  eq(document.activeElement === removeOf(b.bc, 'a.pdf'), true, 'the other chip removed: focus stays');
  b.w.remove();
  // Focus that left the chip for the page's body is not taken back by a later removal.
  const c = await attached(['a.pdf', 'b.pdf']);
  removeOf(c.bc, 'a.pdf').focus();
  document.activeElement.blur(); await settle();
  c.part.querySelector('[data-n="a.pdf"]').remove(); await settle();
  eq(document.activeElement === document.body, true, 'a chip that had held focus, long gone from it: nothing is moved');
  c.w.remove();
});

await test('block-composer: Add files: a click on the tool calls the page\'s hidden upload\'s pick() once, and the block adds no file logic', async () => {
  const a = await attached(['a.pdf']);
  const upload = a.w.appendChild(document.createElement('ui-upload'));
  upload.hidden = true;
  let picks = 0;
  upload.pick = () => { picks++; return true; };
  a.bc.addEventListener('tool', (e) => { if (e.detail.value === 'files') upload.pick(); });
  const add = a.bc.querySelector('[data-part="add"]'), item = a.bc.querySelector('ui-menu-item[value="files"]');
  await click(add);
  await click(item);
  eq(picks, 1, 'pick() once');
  eq(a.part.querySelectorAll('.chip').length, 1, 'the block wrote no chip');
  a.w.remove();
});

// D165 and D166, L-358: the model and effort triggers are text buttons; the model menu is one group under a CLAUDE kicker, its rows named by their own text and the trigger by the row's data-label.
const KICKER = '<div role="group"><span data-part="label">Claude</span><ui-menu-item type="radio" value="opus" data-label="Claude Opus 5.5">Opus 5.5<span>Most capable</span></ui-menu-item><ui-menu-item type="radio" value="sonnet" data-label="Claude Sonnet 5.5">Sonnet 5.5<span>Everyday work</span></ui-menu-item></div>';
const kicker = () => composer().replace(MODELS, KICKER).replace('>Opus<', '>Claude Opus 5.5<');
await test('block-composer: the model and effort buttons are text buttons: the model\'s text starts on its box\'s start, no ground, the effort quieter than the model at rest and both at ink under the pointer, at 10, 14 and 22px', async () => {
  const muted = getComputedStyle(Object.assign(stage.appendChild(document.createElement('i')), { style: 'color:var(--color-muted)' })).color, ink = getComputedStyle(Object.assign(stage.appendChild(document.createElement('i')), { style: 'color:var(--color-ink)' })).color;
  stage.querySelectorAll('i').forEach((i) => i.remove());
  for (const F of [10, 14, 22]) {
    const H = 4 * F - 26;
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 40}px"><form>${kicker()}</form></div>`);
    await settle();
    const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]'), effort = bc.querySelector('[data-part="effort"]');
    eq([model.variant, effort.variant], ['text', 'text'], `${F}px: both are text buttons`);
    const node = [...model.childNodes].find((n) => n.nodeType === 3 && n.data.trim()), range = document.createRange(); range.selectNodeContents(node);
    near(range.getBoundingClientRect().left, model.getBoundingClientRect().left, `${F}px: the model trigger's text starts where its box starts`);
    near(model.getBoundingClientRect().height, H, `${F}px: H tall`);
    eq([labelOf(model), getComputedStyle(model).backgroundColor, getComputedStyle(effort).backgroundColor], ['Claude Opus 5.5', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'], `${F}px: the trigger reads the row's data-label; no ground`);
    eq([getComputedStyle(model).color, getComputedStyle(effort).color], [ink, muted], `${F}px: at rest the model is at ink and the effort the quieter`);
    if (F === 14) {
      bc.style.setProperty('--block-composer-effort-fg', 'rgb(1, 2, 3)');
      eq([getComputedStyle(model).color, getComputedStyle(effort).color], [ink, 'rgb(1, 2, 3)'], 'the block\'s own effort property sets the effort button alone');
      bc.style.removeProperty('--block-composer-effort-fg');
      bc.style.setProperty('--block-composer-model-fg', 'rgb(4, 5, 6)');
      eq([getComputedStyle(model).color, getComputedStyle(effort).color], ['rgb(4, 5, 6)', muted], 'the block\'s own model property sets the model button alone');
      bc.style.removeProperty('--block-composer-model-fg');
    }
    if (F === 14) {
      await drive([{ move: mid(effort) }]);
      eq([effort.matches(':hover'), getComputedStyle(effort).color], [true, ink], 'the effort under the pointer: ink');
      await drive([{ move: [0, 0] }]);
    }
    w.remove();
  }
});

await test('block-composer: the model menu is one group named by its CLAUDE kicker; a pick writes the row\'s data-label on the trigger, a compact trigger is named by it, and the arrows never land on the kicker', async () => {
  const w = await mount(`<div class="scope" style="font-size:14px;width:${14 * 40}px"><form>${kicker()}</form></div>`);
  await settle();
  const bc = w.querySelector('#bc'), model = bc.querySelector('[data-part="model"]'), models = bc.querySelector('[data-part="models"]'), group = models.querySelector('[role="group"]');
  eq([group.getAttribute('aria-labelledby') === group.querySelector('[data-part="label"]').id, group.querySelector('[data-part="label"]').textContent], [true, 'Claude'], 'the group is named by its kicker');
  await click(model);
  eq(document.activeElement.getAttribute('value'), 'opus', 'opened on the first row, not the kicker');
  await press('ArrowDown');
  eq(document.activeElement.getAttribute('value'), 'sonnet', 'Down is the next row');
  await press('Enter');
  await settle();
  eq([bc.model, labelOf(model)], ['sonnet', 'Claude Sonnet 5.5'], 'the pick: the trigger reads the full name');
  eq(getComputedStyle(models.querySelector('[data-part="label"]')).textTransform, 'uppercase', 'the kicker is in capitals');
  const lone = await mount(`<div class="scope" style="font-size:14px;width:${14 * 40}px"><form>${kicker()}</form></div>`);
  await settle();
  const em = await narrowUntilCompact(lone, lone.querySelector('#bc'), 14);
  eq(em > 0, true, 'narrow: the label is dropped');
  eq(lone.querySelector('[data-part="model"]').getAttribute('aria-label'), 'Claude Opus 5.5', 'the caret alone is named by the full name');
});

await test('block-composer: a queued message sent when busy ends moves no focus; one sent by Enter keeps focus on the text (L-370)', async () => {
  const f = await fixture();
  const other = document.createElement('button');
  other.id = 'elsewhere'; other.textContent = 'Elsewhere';
  f.w.append(other);
  f.bc.busy = true; await settle();
  f.text.focus(); await type('hello'); await press('Enter');
  eq(f.bc.matches(':state(queued)'), true, 'queued');
  other.focus();
  f.bc.busy = false; await settle();
  eq([f.log.filter((e) => e[0] === 'submit').map((e) => e[1].text), document.activeElement === other], [['hello'], true], 'sent from the queue, and focus stayed on the other field');
  f.text.focus(); await type('again'); await press('Enter');
  eq([f.log.filter((e) => e[0] === 'submit').length, f.input.contains(document.activeElement)], [2, true], 'sent by Enter: focus on the text');
  f.w.remove();
});

await test('block-composer: at 22px text in a phone\'s width the send button stays in the box: the model drops to its caret, then the effort is cut', async () => {
  const w = await mount(`<div class="scope" style="font-size:22px;width:360px">${composer()}</div>`), bc = w.querySelector('block-composer');
  eq(await compactIn(bc, true), true, 'compact');
  await settled();
  const box = bc.getBoundingClientRect(), pad = parseFloat(getComputedStyle(bc).paddingRight), bar = bc.querySelector(':scope > [data-part="bar"]'), effort = bar.querySelector(':scope > [data-part="effort"]');
  const drawn = [...bar.children].map((b) => b.getBoundingClientRect()).filter((r) => r.width);
  eq([Math.max(...drawn.map((r) => r.right)) <= box.right - pad + 0.6, effort.scrollWidth > effort.clientWidth, effort.getBoundingClientRect().width > 0], [true, true, true], 'inside the padding, the effort cut and still there');
  w.style.width = '900px';
  eq(await compactIn(bc, false), true, 'wider: not compact');
  eq(effort.scrollWidth <= effort.clientWidth + 1, true, 'and the effort whole');
});

// The list of matches, and the send button with no voice part (D257): fixtures of their own. A composition and a paste are synthetic, no driver has one.
{
  const row = (value, label, attrs = '', end = '') => `<ui-option value="${value}"${attrs}><span data-part="label">${label}</span>${end ? `<span data-part="end">${end}</span>` : ''}</ui-option>`;
  const AT = `<div role="group" data-trigger="@"><span data-part="label">Context</span>${row('gap', 'Space between groups')}${row('text', 'Note text')}${row('switch', 'Switch')}</div>`;
  const SLASH = `<div role="group" data-trigger="/"><span data-part="label">Model</span>${row('fable', 'Fable')}${row('sonnet', 'Sonnet', ' aria-selected="true"', 'In use')}${row('haiku', 'Haiku')}</div>`
    + `<div role="group" data-trigger="/"><span data-part="label">Thinking</span>${row('low', 'Think: Low')}${row('high', 'Think: High', ' aria-selected="true"')}</div>`;
  const markup = ({ attrs = '', groups = AT + SLASH } = {}) => `<block-composer${attrs}><ui-textarea data-part="input" aria-label="Message" rows="1"></ui-textarea>`
    + `<div data-part="bar"><ui-button variant="quiet" data-trigger="@">Context</ui-button><ui-button variant="quiet" data-trigger="/">Commands</ui-button>`
    + `<ui-button data-part="send" variant="primary" aria-label="Send" disabled><ui-icon name="arrow-up"></ui-icon></ui-button><ui-button data-part="stop" variant="primary" aria-label="Stop" hidden><ui-icon name="stop"></ui-icon></ui-button></div>`
    + `<div data-part="matches" aria-label="Matches">${groups}</div></block-composer>`;
  const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Firefox/.test(navigator.userAgent);
  // The frames are the list's: a list that narrows is placed again in the next one, so a press aimed before it would miss.
  const settle = async () => { await settled(); await wait(0); await settled(); await frames(2); };
  /** A composer at the bottom of the window (`at`: its fixed place), its events logged. */
  const fixture = async ({ at = 'left:20px;bottom:20px', ...options } = {}) => {
    const w = await mount(`<div class="scope" style="position:fixed;${at};width:320px;font-size:14px">${markup(options)}</div>`);
    const bc = w.querySelector('block-composer'), p = (n) => bc.querySelector(`[data-part="${n}"]`);
    const f = { w, bc, input: p('input'), text: textOf(p('input')), send: p('send'), stop: p('stop'), list: p('matches'), log: [] };
    for (const type of ['submit', 'pick']) bc.addEventListener(type, (e) => f.log.push([type, type === 'pick' ? `${e.detail.trigger}${e.detail.value}` : e.detail.text]));
    f.button = (t) => bc.querySelector(`ui-button[data-trigger="${t}"]`);
    f.open = () => f.list.matches(':popover-open');
    f.rows = () => [...f.list.querySelectorAll('ui-option')].filter((o) => o.checkVisibility()).map((o) => o.value);
    f.active = () => f.list.querySelector('ui-option:state(active)')?.value ?? null;
    f.input.focus();
    await settle();
    return f;
  };
  const type = async (s) => { await drive([{ type: s }]); await settle(); };
  const keys = async (...list) => { await drive(list.map((k) => ({ press: k }))); await settle(); };
  const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settle(); };

  await test('composer matches: a typed character opens its own groups over the box, focus stays in the text, which names the active row; Down and Up move and wrap (D257)', async () => {
    const f = await fixture();
    eq([f.open(), f.text.getAttribute('role'), f.text.getAttribute('aria-multiline')], [false, 'textbox', 'true'], 'at rest: closed, a text box of several lines');
    await type('@');
    eq([f.open(), f.rows(), f.active()], [true, ['gap', 'text', 'switch'], 'gap'], 'the groups of @ only, the first row active');
    eq([document.activeElement === f.text, f.text.getAttribute('role'), f.text.getAttribute('aria-expanded'), f.text.getAttribute('aria-controls') === f.list.id, f.text.hasAttribute('aria-multiline')], [true, 'combobox', 'true', true, false], 'the text keeps focus and says it is open');
    const named = () => document.getElementById(f.text.getAttribute('aria-activedescendant'))?.value;
    eq([named(), f.list.getAttribute('role'), f.button('@').getAttribute('aria-expanded'), f.button('/').getAttribute('aria-expanded')], ['gap', 'listbox', 'true', 'false'], 'the active row is named');
    await keys('ArrowDown'); eq([f.active(), named()], ['text', 'text'], 'Down');
    await keys('ArrowDown', 'ArrowDown'); eq(f.active(), 'gap', 'Down wraps');
    await keys('ArrowUp'); eq(f.active(), 'switch', 'Up wraps');
    await keys('Backspace');
    eq([f.open(), f.text.getAttribute('role'), f.text.hasAttribute('aria-expanded'), f.text.hasAttribute('aria-activedescendant'), f.text.getAttribute('aria-multiline')], [false, 'textbox', false, false, 'true'], 'the character erased: closed, a text box again');
    f.w.remove();
  });

  await test('composer matches: Enter picks at the caret, in the middle of the text, sends nothing, and Undo brings the letters back (D257)', async () => {
    const f = await fixture();
    await type('make  bigger');
    for (let i = 0; i < 7; i++) await keys('ArrowLeft');
    await type('@sp');
    eq([f.input.value, f.rows(), f.active()], ['make @sp bigger', ['gap'], 'gap'], 'narrowed by the letters before the caret');
    await keys('Enter');
    eq([f.open(), f.input.value, f.log], [false, 'make  bigger', [['pick', '@gap']]], 'the pick, the letters gone, nothing sent');
    await keys('ControlOrMeta+z');
    // WebKit's Undo takes the typing and the erasing back in one step, on a plain editable element and a Backspace too, so there Redo is what shows the pick is on its stack.
    if (webkit) { eq(f.input.value === 'make  bigger', false, 'Undo steps back'); await keys('ControlOrMeta+Shift+z'); eq(f.input.value, 'make  bigger', 'Redo steps forward'); } else eq(f.input.value, 'make @sp bigger', 'Undo brings them back');
    eq(f.open(), false, 'an Undo opens nothing');
    await keys('End'); await keys('Enter');
    eq(f.log.at(-1)[0], 'submit', 'Enter then sends');
    f.w.remove();
  });

  await test('composer matches: Tab picks and focus stays; a held Enter picks once and sends nothing (D257)', async () => {
    const f = await fixture();
    await type('x @no');
    await keys('Tab');
    eq([f.log, document.activeElement === f.text, f.input.value], [[['pick', '@text']], true, 'x '], 'Tab picked');
    await type('@no');
    await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]); await settle();
    eq([f.log.length, f.input.value], [2, 'x '], 'one pick, no send');
    f.w.remove();
  });

  await test('composer matches: Escape closes and keeps the text, and that word stays closed; the next one opens (D257)', async () => {
    const f = await fixture();
    await type('@s');
    eq(f.open(), true, 'open');
    await keys('Escape');
    eq([f.open(), f.input.value], [false, '@s'], 'closed, the text kept');
    await type('w');
    eq(f.open(), false, 'the same word stays closed');
    await type(' @');
    eq(f.open(), true, 'the next word opens');
    await keys('Escape', 'Enter');
    eq(f.log, [['submit', '@sw @']], 'Enter sends as written');
    f.w.remove();
  });

  await test('composer matches: Escape is remembered for one word of one text: erased or typed on it stays closed; sent, replaced or written over by the page, the next one opens (D257)', async () => {
    const f = await fixture();
    const shut = async (s) => { await type(s); eq(f.open(), true, `${s} opens`); await keys('Escape'); eq(f.open(), false, `${s}: closed`); };
    await shut('@sw');
    await keys('Backspace', 'Backspace'); await type('n');
    eq([f.input.value, f.open()], ['@n', false], 'its letters erased and others typed: the same word');
    await keys('Enter'); await type('@');
    eq([f.log, f.open()], [[['submit', '@n']], true], 'sent: the same character opens');
    await keys('ControlOrMeta+a', 'Backspace');
    await shut('fix @s'); await keys('Enter'); await type('fix @');
    eq(f.open(), true, 'sent, and the next message begins alike: it opens');
    await keys('ControlOrMeta+a', 'Backspace');
    for (const next of ['@', '/']) { await shut('@s'); await keys('ControlOrMeta+a'); await type(next); eq([f.input.value, f.open()], [next, true], `everything selected and ${next} typed over it: it opens`); await keys('ControlOrMeta+a', 'Backspace'); }
    await shut('@s'); f.input.value = ''; await settle(); await type('@');
    eq(f.open(), true, 'emptied by the page: it opens');
    await keys('ControlOrMeta+a', 'Backspace');
    await shut('@s'); f.input.value = '@n'; await settle(); await keys('ArrowRight', 'ArrowRight'); await type('o');
    eq([f.input.value, f.open()], ['@no', true], 'another word written by the page: it opens');
    await keys('ControlOrMeta+a', 'Backspace');
    await type('/s '); await shut('@s'); await keys('ArrowLeft', 'ArrowLeft', 'ArrowLeft'); await type('o');
    eq([f.input.value, f.open(), f.rows()], ['/so @s', true, ['sonnet']], 'typed on in another word: that one opens');
    f.w.remove();
  });

  await test('composer matches: Escape holds through a composition of the same word (D257; the composition is synthetic)', async () => {
    const f = await fixture();
    await type('@s'); await keys('Escape');
    f.text.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    document.execCommand('insertText', false, 'w');
    document.execCommand('insertText', false, 'i');
    f.text.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'wi' }));
    await settle();
    eq([f.input.value, f.open()], ['@swi', false], 'composed on: closed');
    f.w.remove();
  });

  await test('composer matches: moved to another place in one task while open it is closed, its state and the text say so, and typing opens it there (D257)', async () => {
    const f = await fixture(), other = document.createElement('div');
    f.w.append(other);
    const moves = [['append', (el) => other.append(el)], ['its ancestor', (el) => f.w.append(el.parentElement)], ['the list alone', (el) => el.append(f.list)]];
    if ('moveBefore' in Element.prototype) moves.push(['moveBefore', (el) => { const to = document.createElement('div'); to.style.marginBottom = '40px'; f.w.append(to); to.moveBefore(el, null); }]);
    for (const [name, move] of moves) {
      f.log.length = 0; f.input.value = ''; f.input.focus(); await settle();
      await type('@s'); eq([f.open(), f.bc.matches(':state(open)')], [true, true], `${name}: open`);
      move(f.bc);
      await settle(); await frames(2); await wait(50);
      eq([f.open(), f.bc.matches(':state(open)'), f.active(), f.text.hasAttribute('aria-expanded'), f.text.getAttribute('role'), f.button('@').getAttribute('aria-expanded')], [false, false, null, false, 'textbox', 'false'], `${name}: closed, and says so`);
      await click(f.text); await keys('Enter');
      eq(f.log, [['submit', '@s']], `${name}: Enter sends, no row unseen is picked`);
      await type('@s'); eq([f.open(), f.active()], [true, 'gap'], `${name}: typing opens it`);
      await keys('Escape');
    }
    f.w.remove();
  });

  await test('composer matches: with rows but none that may be picked, Enter closes the list and sends (D257)', async () => {
    const f = await fixture();
    for (const o of f.list.querySelectorAll('[data-trigger="@"] ui-option')) o.disabled = true;
    await settle(); await type('see @');
    eq([f.open(), f.active()], [true, null], 'open, no row active');
    await keys('Enter');
    eq([f.open(), f.log, f.input.value], [false, [['submit', 'see @']], ''], 'closed and sent');
    f.log.length = 0; await type('see '); f.button('@').focus(); await settle();
    await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]); await settle();
    eq([f.open(), f.log], [true, []], 'an Enter still held from the button sends nothing');
    f.w.remove();
  });

  await test('composer matches: a character inside a word opens nothing; after a space or a line break it does (D257)', async () => {
    const f = await fixture();
    for (const s of ['and/or', ' https://e.com/a', ' a@b.c']) { for (const c of s) { await drive([{ type: c }]); await settle(); eq(f.open(), false, `closed after ${c} of ${s}`); } }
    await keys('Shift+Enter');
    await type('/');
    eq([f.open(), f.rows().length], [true, 5], 'after a line break');
    await type(' ');
    eq(f.open(), false, 'a space ends the word');
    await type('@s');
    await keys('ArrowLeft', 'ArrowLeft');
    eq(f.open(), false, 'the caret left the word');
    f.w.remove();
  });

  await test('composer matches: a paste opens nothing, and typing opens the list again after it (D257; the paste is synthetic)', async () => {
    const f = await fixture();
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => '@s' } });
    f.text.dispatchEvent(event); await settle();
    eq([f.input.value, f.open()], ['@s', false], 'pasted, closed');
    await type(' @');
    eq(f.open(), true, 'typed, open');
    f.w.remove();
  });

  await test('composer matches: with nothing matching the list is closed and Enter sends the text as written (D257)', async () => {
    const f = await fixture();
    await type('@z');
    eq(f.open(), false, 'no match, no list');
    await keys('Backspace');
    eq([f.open(), f.rows().length], [true, 3], 'open again as the letters match');
    await type('zz');
    await keys('Enter');
    eq([f.log, f.input.value], [[['submit', '@zz']], ''], 'sent');
    f.w.remove();
  });

  await test('composer matches: a composition is left alone: its Enter neither picks nor sends, and the rows are read again when it ends (D257)', async () => {
    const f = await fixture();
    await type('@');
    const enter = () => f.text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true }));
    f.text.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    document.execCommand('insertText', false, 'no');
    await settle();
    eq([enter(), f.log, f.rows().length], [true, [], 3], 'composing: Enter is the input method\'s and the rows are as they were');
    f.text.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'no' }));
    await settle();
    eq([f.open(), f.rows()], [true, ['text']], 'ended: narrowed');
    f.w.remove();
  });

  await test('composer matches: the row in use is marked and the list opens on it; a disabled row is passed over; a change of the mark is followed (D257)', async () => {
    const f = await fixture();
    await type('/');
    const on = () => [...f.list.querySelectorAll('ui-option:state(selected)')].map((o) => o.value);
    eq([f.active(), on(), f.list.getAttribute('aria-multiselectable')], ['sonnet', ['sonnet', 'high'], 'true'], 'lit on the first in use; both marked');
    await type('t');
    eq([f.rows(), f.active()], [['sonnet', 'low', 'high'], 'low'], 'narrowed: the first with a word that begins so, before one that only holds the letter');
    await keys('Backspace'); await type('hi');
    eq([f.rows(), f.active()], [['low', 'high'], 'high'], '"hi" is High, not the "hi" in Think');
    await keys('Backspace', 'Backspace'); await type('n');
    eq([f.rows(), f.active()], [['sonnet', 'low', 'high'], 'sonnet'], 'no word begins so: the first match');
    await keys('Backspace', 'Backspace');
    const [fable, sonnet, haiku] = f.list.querySelectorAll('[data-trigger="/"] ui-option');
    sonnet.removeAttribute('aria-selected'); haiku.setAttribute('aria-selected', 'true'); fable.disabled = true;
    await settle();
    await type('/');
    eq([f.active(), on()], ['haiku', ['haiku', 'high']], 'the new row in use');
    await keys('ArrowUp', 'ArrowUp');
    eq(f.active(), 'high', 'up from Sonnet wraps past the disabled first row');
    await click(fable);
    eq([f.log, f.open(), document.activeElement === f.text], [[], true, true], 'a press on a disabled row picks nothing, and focus is still on the text');
    await keys('Backspace');
    haiku.removeAttribute('aria-selected'); f.list.querySelector('[value="high"]').removeAttribute('aria-selected');
    await type('/');
    eq(f.active(), 'sonnet', 'with none in use, the first that may be picked');
    f.w.remove();
  });

  await test('composer matches: a bar button opens the list at the caret with nothing written; its letters narrow; a second press closes; a press picks and focus is on the text (D257)', async () => {
    const f = await fixture();
    await type('one two');
    await keys('ArrowLeft', 'ArrowLeft', 'ArrowLeft');
    await click(f.button('@'));
    eq([f.open(), f.rows(), f.input.value, document.activeElement === f.text], [true, ['gap', 'text', 'switch'], 'one two', true], 'open, nothing written');
    await click(f.button('@'));
    eq(f.open(), false, 'a second press closes');
    await click(f.button('@'));
    await click(f.button('/'));
    eq([f.open(), f.rows().length], [true, 5], 'the other button changes the list');
    await type('ha');
    eq([f.input.value, f.rows()], ['one hatwo', ['haiku']], 'typed at the caret, narrowed');
    await click(f.list.querySelector('ui-option[value="haiku"]'));
    eq([f.log, f.input.value, document.activeElement === f.text], [[['pick', '/haiku']], 'one two', true], 'picked by a press, focus on the text');
    f.button('@').focus();
    await keys('Enter');
    eq([f.open(), document.activeElement === f.text, f.log.length], [true, true, 1], 'by keyboard: open, focus on the text, nothing picked');
    await keys('Escape');
    eq([f.open(), f.input.value], [false, 'one two'], 'Escape leaves no character');
    f.button('@').focus();
    await drive([{ keydown: 'Enter' }, { keydown: 'Enter' }, { keydown: 'Enter' }, { keyup: 'Enter' }]); await settle();
    eq([f.open(), f.log.length], [true, 1], 'held on the button: open, nothing picked');
    await type('sw');
    eq([f.input.value, f.rows()], ['one swtwo', ['switch']], 'the caret is where it was');
    f.w.remove();
  });

  await test('composer matches: while busy a pick is not queued and Enter with text still queues (D159); disabled, nothing opens and an open list closes (D257)', async () => {
    const f = await fixture({ attrs: ' busy' });
    await type('@no'); await keys('Enter');
    eq([f.log, f.bc.matches(':state(queued)')], [[['pick', '@text']], false], 'the pick, nothing queued');
    await type('hi'); await keys('Enter');
    eq(f.bc.matches(':state(queued)'), true, 'queued');
    f.bc.busy = false; await settle();
    eq(f.log.at(-1), ['submit', 'hi'], 'sent as busy ends');
    await type('@'); eq(f.open(), true, 'open');
    f.bc.disabled = true; await settle();
    eq(f.open(), false, 'disabled closes it');
    await click(f.button('@'));
    eq(f.open(), false, 'and its button opens nothing');
    f.w.remove();
  });

  await test('composer matches: the list is as wide as the box, over it with a gap; under it at the top of the window; it scrolls inside the area that clips the box (D257)', async () => {
    const many = `<div role="group" data-trigger="@">${Array.from({ length: 20 }, (_, i) => row(`r${i}`, `Row ${i}`)).join('')}</div>`;
    const f = await fixture();
    await type('@');
    let l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect();
    near(l.width, b.width, 'as wide'); near(l.left, b.left, 'in line');
    eq(l.bottom < b.top && b.top - l.bottom < 12, true, `over the box (${l.bottom}, ${b.top})`);
    const gap = b.top - l.bottom;
    f.bc.addEventListener('input', () => { f.gap = f.bc.getBoundingClientRect().top - f.list.getBoundingClientRect().bottom; });
    await type('s');
    near(f.gap, gap, 'narrowed, it is over the box at once, with no frame off it');
    f.w.remove();
    const m = await fixture({ at: 'left:20px;top:300px' });
    await type('@');
    eq(m.list.getBoundingClientRect().bottom < m.bc.getBoundingClientRect().top, true, 'over it where both sides have room');
    m.w.remove();
    const t = await fixture({ at: 'left:20px;top:10px', groups: many });
    await type('@');
    l = t.list.getBoundingClientRect(); b = t.bc.getBoundingClientRect();
    eq(l.top > b.bottom && l.bottom <= innerHeight, true, 'under it at the top');
    t.w.remove();
    const c = await fixture({ at: 'left:20px;top:100px;height:300px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end', groups: many + SLASH });
    await type('@');
    l = c.list.getBoundingClientRect(); b = c.bc.getBoundingClientRect();
    eq([l.top >= 100, l.bottom < b.top, c.list.scrollHeight > c.list.clientHeight], [true, true, true], `inside what clips the box (${l.top} to ${l.bottom}, box ${b.top})`);
    await keys('ArrowUp');
    const last = c.list.querySelector('ui-option[value="r19"]').getBoundingClientRect();
    eq([c.active(), last.bottom <= l.bottom && last.top >= l.top], ['r19', true], 'the active row is scrolled to');
    c.w.remove(); await settle();
    document.body.append(c.w); await settle();
    eq([c.open(), c.text.hasAttribute('aria-expanded'), c.rows()], [false, false, []], 'taken out while open and put back: closed');
    c.input.value = ''; c.input.focus(); await type('/');
    eq(c.rows().length, 5, 'and every row it had hidden is back');
    c.w.remove();
  });

  await test('composer matches: under an ancestor\'s transform and zoom the list is as wide as the box as drawn, and over it (D257)', async () => {
    for (const [name, value] of [['transform', 'scale(1.25)'], ['zoom', '1.25']]) {
      const f = await fixture({ at: 'left:80px;bottom:80px' });
      f.w.style[name] = value; await settle();
      await type('@');
      const over = (what) => { const l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect(); near(l.width, b.width, `${name}: ${what}: as wide`); near(l.left, b.left, `${name}: ${what}: in line`); eq(b.top - l.bottom > 0 && b.top - l.bottom < 16, true, `${name}: ${what}: over it`); };
      over('opened');
      f.w.style.width = '360px'; await settle(); await frames(2); over('wider');
      f.w.remove();
    }
  });

  await test('composer matches: while open the list follows the box: right to left at both edges, a wider box, a taller text, a scroll of what clips it; a move by layout alone closes it (D257)', async () => {
    for (const side of ['left:0', 'right:0']) for (const dir of ['ltr', 'rtl']) {
      const f = await fixture({ at: `${side};bottom:0` });
      f.w.dir = dir; await settle();
      await type('@');
      const over = (what) => { const l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect(); near(l.left, b.left, `${side} ${dir}: ${what}: left`); near(l.width, b.width, `${side} ${dir}: ${what}: width`); eq(b.top - l.bottom > 0 && b.top - l.bottom < 12, true, `${side} ${dir}: ${what}: over the box (${l.bottom}, ${b.top})`); };
      over('opened');
      f.w.style.width = '420px'; await settle(); await frames(2); over('wider');
      f.input.style.minHeight = '120px'; await settle(); await frames(2); over('taller');
      eq(f.open(), true, 'still open');
      f.w.remove();
    }
    const f = await fixture({ at: 'left:20px;top:80px;height:400px;overflow:auto' });
    f.bc.style.marginTop = '260px'; f.w.append(Object.assign(document.createElement('div'), { style: 'height:600px' }));
    await settle(); await type('@');
    f.w.scrollTop = 40; await settle(); await frames(2);
    const l = f.list.getBoundingClientRect(), b = f.bc.getBoundingClientRect();
    eq([f.open(), b.top - l.bottom > 0 && b.top - l.bottom < 12, l.top >= 80], [true, true, true], `after a scroll (${l.top} to ${l.bottom}, box ${b.top})`);
    f.bc.style.marginTop = '200px'; await settle(); await frames(2); await frames(2); await wait(50);
    eq(f.open(), false, 'moved by layout alone: closed');
    f.w.remove();
  });

  await test('composer: with no voice part Send is always shown, disabled while there is no text, and nothing in the row moves; Stop takes its place (D257)', async () => {
    const f = await fixture();
    const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width].map((n) => Math.round(n * 100) / 100); };
    const at = box(f.send), right = f.bc.getBoundingClientRect().right - f.send.getBoundingClientRect().right;
    eq([f.send.hidden, f.send.hasAttribute('disabled'), right < 14], [false, true, true], `shown, disabled, at the end (${right})`);
    await type('h');
    eq([f.send.hasAttribute('disabled'), box(f.send)], [false, at], 'enabled, in place');
    await click(f.send);
    eq([f.log, f.send.hasAttribute('disabled'), document.activeElement === f.text], [[['submit', 'h']], true, true], 'sent: disabled, focus on the text');
    f.input.value = 'by the page'; await settle();
    eq(f.send.hasAttribute('disabled'), false, 'a text the page writes enables it');
    f.bc.disabled = true; await settle();
    eq(f.send.hasAttribute('disabled'), true, 'disabled with the block');
    f.bc.disabled = false; await settle();
    eq(f.send.hasAttribute('disabled'), false, 'and back');
    f.input.value = ''; await settle();
    f.bc.busy = true; await settle();
    eq([f.send.hidden, f.stop.hidden, box(f.stop)], [true, false, at], 'Stop in the same place');
    f.stop.focus(); f.bc.busy = false; await settle();
    eq([f.send.hidden, f.send.hasAttribute('disabled'), document.activeElement === f.text], [false, true, true], 'ended with no text: Send disabled, focus on the text');
    f.w.remove();
  });
}
