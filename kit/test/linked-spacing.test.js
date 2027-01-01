import '../components/combobox/combobox.define.js';
import { settled } from '../core/signals.js';
import { tokenValues } from '../../tokens/values.js';
import { drive, eq, mount, near, test, token, wait } from './harness.js';

const { cases } = await (await fetch(new URL('../../tokens/control/linked-spacing-cases.json', import.meta.url))).json();
const names = {
  textStep: 'control-step', controlHeight: 'control-height', controlUnit: 'control-unit', layoutUnit: 'layout-unit',
  labelLine: 'type-line-label', bodyLine: 'type-line-body', iconSmall: 'control-icon-sm', iconMedium: 'control-icon-md',
  iconLarge: 'control-icon-lg', mediumIconOuterInset: 'control-icon-outer-inset', mediumIconClearance: 'control-icon-clearance',
  controlRadius: 'radius-control', textEnd: 'control-side-padding', iconEnd: 'control-icon-padding', partGap: 'control-part-gap',
  controlGap: 'control-gap', fieldLabelGap: 'levels-field-gap', fieldGroupGap: 'levels-group-gap',
  cardInset: 'levels-surface-padding', pageInset: 'page-margin',
};
const icon = '<ui-icon name="plus"></ui-icon>';
const text = '<span data-part="text"></span>';
const box = (e) => e.getBoundingClientRect();
const markup = ({ inputs: x }) => `<section class="scope" data-profile="linked" style="font-size:${x.bodyPx}px;--control-border:${x.borderPx}px;
  --control-height-steps:${x.heightSteps};--layout-factor:${x.layoutFactor};--control-part-gap-units:${x.partGapUnits};
  --control-radius-units:${{ linked: 1.5, square: 0, pill: 4 }[x.corner]};--control-thirds:${Number(x.textPadding === 'thirds')}">
  <ui-stack row><ui-button><span>Continue</span></ui-button><ui-button>${icon}<span>Continue</span></ui-button>
  <ui-button><span>Continue</span>${icon}</ui-button><ui-button>${icon}<span>Continue</span>${icon}</ui-button>
  <ui-button aria-label="Add">${icon}</ui-button></ui-stack>
  <ui-field label="Address"><ui-input>${text}</ui-input></ui-field>
</section>`;

await test('linked spacing v1: all 260 values in CSS and numbers, and the actual boxes at every size', async () => {
  const root = await mount(`<div style="width:1200px">${cases.map(markup).join('')}</div>`);
  eq(cases.length, 13, 'shared cases');
  for (const [index, { id, inputs, expectedPx: want }] of cases.entries()) {
    const { bodyPx, borderPx, ...settings } = inputs;
    const scope = root.children[index], numbers = tokenValues(bodyPx, { profile: 'linked', ...settings, '--control-border': borderPx + 'px' });
    for (const [key, expected] of Object.entries(want)) {
      const name = '--' + names[key];
      near(numbers[name], expected, id + ' numeric ' + name, 1e-9);
      near(token(scope, name), expected, id + ' CSS ' + name);
    }
    const [plain, start, end, both, square] = scope.querySelectorAll('ui-button');
    for (const button of [plain, start, end, both, square]) {
      near(box(button).height, want.controlHeight, id + ' height');
      near(parseFloat(getComputedStyle(button).borderTopLeftRadius), want.controlRadius, id + ' corner');
      if (button === square) continue;
      const [a, ...rest] = Array.from(button.children, box);
      near(a.left - box(button).left - borderPx, button === end || button === plain ? want.textEnd : want.iconEnd, id + ' start');
      let previous = a;
      for (const part of rest) {
        near(part.left - previous.right, want.partGap, id + ' adjacent parts');
        previous = part;
      }
      near(box(button).right - previous.right - borderPx, button === start || button === plain ? want.textEnd : want.iconEnd, id + ' end');
    }
    near(box(start).left - box(plain).right, want.controlGap, id + ' row gap');
    near(box(square).width, want.controlHeight, id + ' square');
    near(box(square.firstElementChild).left - box(square).left, want.mediumIconOuterInset, id + ' square inset');
    const field = scope.querySelector('ui-input'), label = scope.querySelector('label');
    near(box(field).height, want.controlHeight, id + ' input');
    near(box(field.firstElementChild).left - box(field).left - borderPx, want.textEnd, id + ' text edge');
    near(box(field).left, box(label).left, id + ' field label edge');
    near(box(field).top - box(label).bottom, want.fieldLabelGap, id + ' label gap');
  }
});

await test('linked spacing: a local scope, explicit overrides and flush text actions', async () => {
  const scope = await mount(`<div class="scope" data-profile="linked" style="font-size:16px;--control-thirds:1;--control-icon-padding-units:1">
      <ui-button>${icon}<span>Sort by</span></ui-button></div>`);
  const local = scope.firstElementChild;
  const [start, label] = local.children;
  near(box(start).left - box(local).left, 5, 'direct profile and icon override');
  near(box(label).left - box(start).right, 8, 'inherited gap');
  near(box(local).right - box(label).right, 1 + 38 / 3, 'thirds on the exposed label');
  local.style.setProperty('--button-part-gap', '7px');
  near(box(label).left - box(start).right, 7, 'component override');
  local.style.removeProperty('--button-part-gap');
  local.variant = 'text';
  await settled();
  near(box(start).left - box(local).left, 0, 'text action flush with preceding text');
  near(box(label).left - box(start).right, 8, 'one gap remains');
  near(box(local).right - box(label).right, 0, 'text action flush at both ends');
});

await test('linked spacing: local height, thirds and explicit component inputs', async () => {
  const list = '<div data-part="list"><ui-option value="a">Amsterdam</ui-option></div>';
  const scope = await mount(`<section class="scope" data-profile="linked" style="font-size:16px">
    <ui-button>Choose${icon}</ui-button><ui-input aria-label="Value">${text}${icon}</ui-input>
    <ui-select aria-label="City">${list}</ui-select><ui-combobox aria-label="Town">${list}</ui-combobox>
    <ui-button size="sm">Choose${icon}</ui-button>
  </section>`);
  for (const el of scope.children) {
    const role = el.localName.slice(3) + (el.getAttribute('size') === 'sm' ? '-sm' : '');
    const set = (key, v) => el.style.setProperty('--' + role + '-' + key, v);
    const cs = getComputedStyle(el);
    const end = el.querySelector('[data-part="chevron"] svg, ui-icon');
    const gap = () => el.localName === 'ui-combobox' ? getComputedStyle(end.parentElement).paddingInlineStart : cs.columnGap;
    set('height', '40px');
    near(box(el).height, 40, role + ' height');
    near(parseFloat(cs.borderTopLeftRadius), 7.5, role + ' corner');
    near(parseFloat(cs.paddingInlineStart), 10, role + ' padding');
    near(parseFloat(gap()), 10, role + ' gap');
    near(box(el).right - box(end).right - 1, 10, role + ' icon end');
    set('height', '32px');
    set('radius', '16px');
    el.style.setProperty('--control-thirds', '1');
    near(parseFloat(cs.paddingInlineStart), 16, role + ' exposed padding with local radius');
    set('radius', '25px');
    near(parseFloat(cs.paddingInlineStart), 16, role + ' radius capped');
    const chevron = el.querySelector('[data-part="chevron"]');
    if (chevron) {
      chevron.hidden = true;
      await settled();
      near(parseFloat(cs.paddingInlineEnd), 16, role + ' text end with no chevron');
    }
    set('side-padding', '4px');
    set('part-gap', '3px');
    near(parseFloat(cs.paddingInlineStart), 4, role + ' explicit padding');
    near(parseFloat(gap()), 3, role + ' explicit gap');
  }
});

await test('linked spacing: the combobox chevron toggles from its padding in both directions', async () => {
  for (const mode of ['', 'multiple']) for (const dir of ['ltr', 'rtl']) {
    const scope = await mount(`<div class="scope" data-profile="linked" dir="${dir}" style="width:300px;font-size:16px;--control-height-steps:12">
      <ui-combobox aria-label="Town" ${mode}><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox></div>`);
    const el = scope.firstElementChild;
    const chevron = el.querySelector('[data-part="chevron"]');
    const rect = box(chevron), glyph = box(chevron.querySelector('svg'));
    eq(rect.width >= 24 && rect.height >= 24, true, 'minimum pointer target');
    near((dir === 'ltr' ? rect.right - glyph.right : glyph.left - rect.left), 12, 'outer icon padding');
    const click = [dir === 'ltr' ? rect.right - 6 : rect.left + 6, rect.top + rect.height / 2];
    for (const open of [true, false]) {
      await drive([{ click }]);
      await settled();
      await wait(30);
      eq(el.querySelector('[data-part="list"]').matches(':popover-open'), open, 'toggle in ' + dir + ' ' + mode);
    }
    scope.style.cssText = 'font-size:12px;--control-height-steps:7;--control-part-gap-units:0;--control-icon-padding-units:0';
    eq(box(chevron).width >= 24 && box(chevron).height >= 24, true, 'minimum even without padding');
  }
});

await test('linked spacing: four multi-part controls, optional parts, RTL, selection and independent actions', async () => {
  const list = '<div data-part="list"><ui-option value="a">Amsterdam</ui-option></div>';
  for (const dir of ['ltr', 'rtl']) {
    const scope = await mount(`<form class="scope" dir="${dir}" data-profile="linked" style="font-size:16px;--control-height-steps:10;--control-thirds:1;width:600px">
      <ui-input aria-label="Amount">${icon}<span>From</span>${text}<span>USD</span>${icon}</ui-input>
      <ui-input aria-label="Site"><span>https://</span>${text}${icon}</ui-input>
      <ui-input aria-label="Weight">${icon}${text}<span>kg</span></ui-input>
      <ui-input name="tag" value="A" aria-label="Tag">${icon}<ui-button size="sm" aria-haspopup="menu">Tags</ui-button>${text}<span>items</span></ui-input>
      <ui-select aria-label="Town" value="a">${icon}${list}</ui-select>
      <ui-combobox aria-label="City">${icon}${list}</ui-combobox>
    </form>`);
    function inspect(el, count) {
      const parts = [...el.children].filter((p) => !p.hidden && p.dataset.part !== 'list')
        .map((p) => box(p.dataset.part === 'chevron' ? p.querySelector('svg') : p));
      eq(parts.length - 1, count, dir + ' gap count');
      for (let i = 1; i < parts.length; i++) near(dir === 'rtl' ? parts[i - 1].left - parts[i].right : parts[i].left - parts[i - 1].right, 10, dir + ' ' + el.localName + ' part ' + i);
    }
    [...scope.children].forEach((el, i) => inspect(el, [4, 2, 2, 3, 2, 2][i]));
    const [amount, site, , tag, select] = scope.children;
    amount.children[1].hidden = true;
    amount.lastElementChild.remove();
    await settled();
    inspect(amount, 2);
    near(parseFloat(getComputedStyle(amount).paddingInlineEnd), (40 + 7.5) / 3, 'exposed suffix');
    near(parseFloat(getComputedStyle(site).paddingInlineStart), (40 + 7.5) / 3, 'exposed prefix');
    eq(select.value, 'a', 'selection');
    const menu = tag.querySelector('ui-button');
    let opened = false;
    menu.addEventListener('click', () => { opened = true; });
    menu.focus();
    await drive([{ press: 'Enter' }]);
    eq([opened, new FormData(scope).get('tag')], [true, 'A'], 'independent menu button, input owns the value');
    await drive([{ press: 'Tab' }]);
    eq(document.activeElement, tag.querySelector('[data-part="text"]'), 'Tab follows reading order to the main value');
    eq(getComputedStyle(tag).outlineStyle !== 'none', true, 'field focus visible');
  }
});

await test('linked spacing: compare label edges and mixed ends, opt in a stack and roll it back', async () => {
  for (const F of [14, 16, 18]) {
    const row = `<ui-stack class="scope" style="align-items:start">
      <ui-button><span>Continue</span></ui-button>
      <ui-button size="sm"><span>Continue</span></ui-button>
      <ui-button>${icon}<span>Continue</span></ui-button>
      <ui-button><span>Continue</span>${icon}</ui-button>
      <ui-button style="--button-radius:999px"><span>Continue</span></ui-button>
      <ui-field label="Email"><ui-input>${text}</ui-input></ui-field>
      <ui-input aria-label="Borderless" style="--input-border-width:0px">${text}</ui-input>
    </ui-stack>`;
    const root = await mount(`<div class="scope" style="font-size:${F}px">${row}${row}</div>`);
    const [region, sibling] = root.children;
    for (const profile of ['classic', 'linked', null]) {
      if (profile) region.dataset.profile = profile;
      else region.removeAttribute('data-profile');
      await settled();
      const linked = profile === 'linked', H = linked ? 2 * F : 4 * F - 26;
      const [button, small, leading, trailing, pill, field, borderless] = region.children;
      const start = (control) => box(control.querySelector('span')).left - box(control).left;
      near(box(button).height, H, 'nominal height');
      near(box(sibling.firstElementChild).height, 4 * F - 26, 'sibling remains classic');
      for (const control of [button, pill, trailing, field.querySelector('ui-input')]) near(start(control), linked ? 1 + F / 2 : 2 * F - 18, 'aligned text');
      near(start(leading), linked ? 1 + 2.25 * F : H - 1, 'icon precedes label');
      near(start(small), linked ? 1 + 1.5 * F / 4 : F - 4, 'nested height has its own space');
      near(start(borderless), linked ? F / 2 : 2 * F - 18, 'borderless text edge');
      near(box(field.querySelector('label')).left, box(field.querySelector('ui-input')).left, 'field label at outer edge');
    }
  }
});

await test('linked spacing: tier and local geometry, inheritance, zoom, long text and targets', async () => {
  const region = await mount(`<section class="scope" data-profile="linked" style="font-size:16px">
    <ui-tier></ui-tier><ui-tier tier="content"></ui-tier><ui-tier tier="brand"></ui-tier>
    <div class="scope" style="--control-height:40px;--control-part-gap-units:3"><ui-button>${icon}Edit</ui-button></div>
    <ui-button style="width:9em">Änderung der Abrechnungseinstellungen bestätigen</ui-button>
    <ui-button class="scope" style="--control-height-steps:12" aria-label="Add">${icon}</ui-button>
    <div class="scope" data-profile="classic"></div></section>`);
  for (const [i, tier] of [...region.querySelectorAll('ui-tier')].entries()) {
    const F = 16 + 2 * i;
    near(token(tier, '--control-height'), 2 * F, 'height');
    near(token(tier, '--levels-surface-padding'), 1.5 * F, 'card');
    near(token(tier, '--page-margin'), 2 * F, 'page');
  }
  const [, , , toolbar, long, add, classic] = region.children;
  near(token(classic, '--control-height'), 38, 'nested classic profile');
  near(token(toolbar, '--control-side-padding'), 10, 'local height');
  near(parseFloat(getComputedStyle(toolbar.firstElementChild).columnGap), 15, 'ratio override');
  near(token(region, '--control-side-padding'), 8, 'unchanged parent');
  eq(box(long).height > 32 && long.scrollWidth <= long.clientWidth, true, 'long text wraps');
  long.style.fontSize = '200%';
  // Text ink can extend beyond a line by a device pixel. Count the line boxes instead.
  const range = document.createRange();
  range.selectNodeContents(long);
  const lines = range.getClientRects().length;
  eq(lines > 1, true, 'still wrapped at double text size');
  near(box(long).height, lines * 40 + 2, 'text grows to fit the lines and borders');
  eq(box(add).width >= 44 && box(add).height >= 44, true, 'large hit area');
  near(box(add).width, box(add).height, 'icon-only square');
});
