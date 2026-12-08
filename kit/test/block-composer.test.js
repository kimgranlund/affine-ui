// Tests of <block-composer> (kit/blocks/composer): a chat composer, a growing text area over a row of default-size buttons, menus and a panel.
// Trusted keys and presses through drive(). A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/composer/composer.define.js';
import { stage, eq, test, mount, drive, press, wait, mid, textOf, until } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../components/text-field/text-field.css', '../components/textarea/textarea.css', '../components/button/button.css', '../components/icon/icon.css', '../components/menu/menu.css', '../components/menu-item/menu-item.css', '../components/popover/popover.css', '../components/slider/slider.css', '../blocks/composer/composer.css']) {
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
  + `<ui-button data-part="model" variant="quiet">Opus${ICON('caret-down')}</ui-button><ui-menu data-part="models" aria-label="Model">${MODELS}</ui-menu>`
  + '<ui-button data-part="effort" variant="quiet">Medium</ui-button>'
  + '<ui-popover data-part="effort-panel" for="" aria-label="Effort"><div><span data-part="effort-name"></span><ui-button data-part="effort-reset" variant="quiet" size="sm">Reset</ui-button><ui-slider data-part="effort-slider" min="0" max="2" step="1" value="1" aria-label="Effort"></ui-slider></div></ui-popover>'
  + `<ui-button data-part="dictate" variant="quiet" aria-label="Dictate" aria-pressed="false">${ICON('microphone')}</ui-button>`
  + `<ui-button data-part="voice" variant="primary" aria-label="Voice">${ICON('waveform')}</ui-button>`
  + `<ui-button data-part="send" variant="primary" aria-label="Send" hidden>${ICON('arrow-up')}</ui-button>`
  + '</div></block-composer>';

/** A composer in a form, in a scope of font size `size`; the form's submits and every event are logged. */
const fixture = async ({ size = 14, attrs } = {}) => {
  const w = await mount(`<div class="scope" style="font-size:${size}px;width:${size * 40}px"><form id="f">${composer(attrs)}</form></div>`);
  const bc = w.querySelector('#bc');
  const f = { w, bc, log: [], formSubmits: 0, form: w.querySelector('#f') };
  f.form.addEventListener('submit', (e) => { e.preventDefault(); f.formSubmits++; });
  for (const type of ['submit', 'tool', 'dictate', 'voice']) bc.addEventListener(type, (e) => f.log.push([type, e.detail ?? null]));
  const p = (name) => bc.querySelector(`[data-part="${name}"]`);
  Object.assign(f, { input: p('input'), text: textOf(p('input')), add: p('add'), tools: p('tools'), model: p('model'), models: p('models'), effort: p('effort'), panel: p('effort-panel'), slider: p('effort-slider'), reset: p('effort-reset'), name: p('effort-name'), dictate: p('dictate'), voice: p('voice'), send: p('send') });
  await settled(); await wait(0);
  return f;
};
const settle = async () => { await settled(); await wait(0); await settled(); };
const type = async (s) => { await drive([{ type: s }]); await settle(); };
const click = async (el) => { await drive([{ down: mid(el) }, { up: mid(el) }]); await settle(); };
const shown = (el) => !el.hidden && getComputedStyle(el).display !== 'none';
const labelOf = (b) => [...b.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').trim();
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const v = i.getBoundingClientRect().width; i.remove(); return v; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

await test('block-composer: geometry at 10, 14 and 22px, default and Glass: the box has a corner a control\'s plus 1.5M and a border; the text area has no border or ground; the row\'s buttons are a control tall (D117), the send and voice buttons round; the buttons\' outer edges (start, end, bottom) are 1.5M from the box\'s outer edge (D118), the text\'s start, end and top 2.5M (D121), every icon-only button in the bar round (D120)', async () => {
  // Glass is a theme (margin offset 0, radius offset 0): its two inputs are set on the scope, as the theme file sets them on the root.
  for (const glass of [false, true]) for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 40}px${glass ? ';--margin-offset:0px;--radius-offset:0px' : ''}"><form id="f">${composer()}</form></div>`);
    await settled(); await wait(0);
    const bc = w.querySelector('#bc'), p = (n) => bc.querySelector(`[data-part="${n}"]`);
    const input = p('input'), add = p('add'), model = p('model'), effort = p('effort'), dictate = p('dictate'), voice = p('voice');
    const tag = `${glass ? 'glass' : 'default'} ${F}`;
    const box = bc.getBoundingClientRect(), cs = getComputedStyle(bc);
    const B = token(w, '--border'), M = token(w, '--margin'), CR = token(w, '--control-radius'), H = token(w, '--control-height');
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
  near(parseFloat(getComputedStyle(span).marginInlineStart), token(f.w, '--margin'), 'the gap to the label is one margin');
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
    const H = token(w, '--control-height'), CR = token(w, '--control-radius');
    model.insertAdjacentHTML('afterbegin', ICON('star'));
    const own = document.createElement('ui-button');
    own.innerHTML = `${ICON('star')}Compare models${ICON('caret-down')}`;
    bar.insertBefore(own, bc.querySelector('[data-part="effort"]'));
    await settled(model, own); await wait(30);
    for (const [name, b] of [['model', model], ['own', own]]) {
      eq([b.matches(':state(icon-start)'), b.matches(':state(icon-end)')], [true, true], `${F}: ${name} has both icon states`);
      const r = b.getBoundingClientRect();
      eq(r.width > 2 * H, true, `${F}: ${name} is wider than two controls (${r.width}), not squashed to a circle`);
      near(parseFloat(getComputedStyle(b).borderTopLeftRadius), CR, `${F}: ${name} keeps the control radius`);
      near(r.height, H, `${F}: ${name} is a control tall`);
    }
    w.remove();
  }
});

await test('block-composer: an icon-only button stays square and round where a theme\'s end cell share makes its cell wider than H (aspect-ratio and min-width), the send button once there is text', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    f.w.firstElementChild.style.setProperty('--end-cell-share', '1.5');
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

await test('block-composer: a button with one drawn icon is round whatever hidden icons it holds, and a label between two drawn icons keeps the control radius', async () => {
  for (const F of [10, 14, 22]) {
    const f = await fixture({ size: F });
    const bar = f.bc.querySelector('[data-part="bar"]');
    const mk = (html, label) => { const b = document.createElement('ui-button'); if (label) b.setAttribute('aria-label', 'X'); b.innerHTML = html; bar.insertBefore(b, f.effort); return b; };
    const cases = [
      ['first icon drawn, second hidden', mk(`${ICON('microphone')}<ui-icon name="microphone-slash" hidden></ui-icon>`, true), true],
      ['first icon hidden, second drawn', mk(`<ui-icon name="microphone" hidden></ui-icon>${ICON('microphone-slash')}`, true), true],
      ['a label between two drawn icons, beside a hidden third', mk(`${ICON('plus')}Label${ICON('caret-down')}<ui-icon name="star" hidden></ui-icon>`, false), false],
    ];
    await wait(60);
    const control = getComputedStyle(f.model).borderTopLeftRadius;
    for (const [name, b, round] of cases) {
      await settled(b); await wait(30);
      const cs = getComputedStyle(b), r = b.getBoundingClientRect();
      if (round) { eq(cs.borderTopLeftRadius, '50%', `${F}: ${name} is round`); near(r.width, r.height, `${F}: ${name} is square`); }
      else eq(cs.borderTopLeftRadius !== '50%' && r.width > r.height, true, `${F}: ${name} keeps its shape (${cs.borderTopLeftRadius}, ${r.width} x ${r.height}; the model button's is ${control})`);
    }
    f.w.remove();
  }
});

await test('block-composer: a long model name is clipped with an ellipsis inside its button, which ends before the next part, at 22 times the text size', async () => {
  for (const F of [10, 14, 22]) {
    const w = await mount(`<div class="scope" style="font-size:${F}px;width:${F * 22}px"><form>${composer().replace('>Opus<span>', '>Claude Opus 5.5 with extended thinking<span>')}</form></div>`);
    await settled(); await wait(0);
    const model = w.querySelector('[data-part="model"]'), effort = w.querySelector('[data-part="effort"]');
    const cs = getComputedStyle(model);
    eq([cs.overflowX, cs.textOverflow], ['hidden', 'ellipsis'], `${F}: the model button clips with an ellipsis`);
    // text-overflow draws its ellipsis only on a block container: in a flex or grid button the label is an anonymous item that is clipped by the button's edge, painted under the caret, with no ellipsis, and every other read here stays true.
    eq(/flex|grid/.test(cs.display), false, `${F}: the model button is a block container (display ${cs.display}), so its ellipsis is drawn and its label never runs under the caret`);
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
