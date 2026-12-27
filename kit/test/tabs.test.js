// Tests of ui-tabs (kit/components/tabs) with ui-tab and ui-tab-panel, siblings of the disclosure views (docs/loops/parity/plan.md, F3).
// Three tabs, so a key that goes the wrong way, or wraps when it should not, lands on a tab the right one does not. Trusted input, through drive.
import '../components/tabs/tabs.define.js';
import '../components/tab/tab.define.js';
import '../components/tab-panel/tab-panel.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, press, stage, wait, ringCuts, near, token } from './harness.js';

const abs = (path) => new URL(path, import.meta.url).href;

const T = [['general', 'General'], ['privacy', 'Privacy'], ['billing', 'Billing']];
const tabs = (attrs = '', { extra = {}, items = T } = {}) => `<ui-tabs aria-label="Settings"${attrs}><div data-part="list">${items.map(([v, t]) => `<ui-tab value="${v}"${extra[v] ?? ''}>${t}</ui-tab>`).join('')}</div>${items.map(([v, t]) => `<ui-tab-panel value="${v}"><p>${t} text.</p></ui-tab-panel>`).join('')}</ui-tabs>`;
const tabOf = (el, v) => el.querySelector(`:scope > [data-part="list"] ui-tab[value="${v}"]`);
const panelOf = (el, v) => el.querySelector(`:scope > ui-tab-panel[value="${v}"]`);
/** What a person and assistive technology meet: the value, the selected tab, the shown panel, the tab stop and the focus. */
const shape = (el) => {
  const ts = [...el.querySelectorAll(':scope > [data-part="list"] ui-tab')], ps = [...el.querySelectorAll(':scope > ui-tab-panel')];
  return {
    value: el.value,
    selected: ts.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.value),
    shown: ps.filter((p) => !p.hidden && p.checkVisibility()).map((p) => p.value),
    stop: ts.filter((t) => t.tabIndex === 0).map((t) => t.value),
    focus: document.activeElement?.localName === 'ui-tab' ? document.activeElement.value : document.activeElement?.localName ?? null,
  };
};
const at = (v, focus = v) => ({ value: v, selected: [v], shown: [v], stop: [v], focus });
const proposals = (el) => { const log = []; el.addEventListener(BEFORECHANGE, (e) => { if (e.target === el) log.push([e.detail.value, e.detail.reason]); }); return log; };

await test('ui-tabs geometry at 10, 14 and 22px: tabs a gutter apart, a line one margin under them, the panel one margin below', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:40em">${tabs(' value="general"')}</div>`);
    const el = wrap.firstElementChild, list = el.querySelector('[data-part="list"]');
    const M = token(wrap, '--control-margin'), G = token(wrap, '--control-gutter'), B = token(wrap, '--control-border'), H = token(wrap, '--control-height');
    const [a, b] = [tabOf(el, 'general'), tabOf(el, 'privacy')].map((t) => t.getBoundingClientRect()), l = list.getBoundingClientRect();
    near(b.left - a.right, G, `${f}px: a gutter between two tabs`);
    near(a.height, H, `${f}px: a tab is H tall`);
    const room = parseFloat(getComputedStyle(el).getPropertyValue('--_tabs-list-ring-room'));
    eq(room > 0, true, `${f}px: the list keeps room for a tab's ring`);
    near(l.bottom - a.bottom, Math.max(M, room) + B, `${f}px: one margin (at least the ring room, D66), then the line, under the tabs`);
    near(a.top - l.top, room, `${f}px: the tabs sit the ring room below the list's top`);
    near(a.left - l.left, room, `${f}px: and the ring room in from its start`);
    near(parseFloat(getComputedStyle(list).borderBottomWidth), B, `${f}px: the line is one border wide`);
    near(panelOf(el, 'general').getBoundingClientRect().top - l.bottom, M, `${f}px: the panel one margin under the line`);
  }
});

await test('ui-tabs: roles, names and ids; the selected tab\'s panel is the one shown', async () => {
  const el = await mount(tabs(' value="privacy"'));
  const list = el.querySelector('[data-part="list"]');
  eq([list.getAttribute('role'), list.getAttribute('aria-label'), el.hasAttribute('role')], ['tablist', 'Settings', false], 'the list is the tablist and takes the name');
  for (const [v] of T) {
    const t = tabOf(el, v), p = panelOf(el, v);
    eq([t.internals.role, t.getAttribute('aria-controls') === p.id && !!p.id, p.internals.role, p.getAttribute('aria-labelledby') === t.id && !!t.id, p.tabIndex], ['tab', true, 'tabpanel', true, 0], `${v}: tab controls panel, panel labelled by tab, panel a tab stop`);
  }
  eq(shape(el), at('privacy', 'body'), 'privacy selected and shown; the others hidden; one tab stop');
  el.value = 'billing'; await el.settled;
  eq(shape(el), at('billing', 'body'), 'a property write moves the selection, the panel and the tab stop');
});

await test('ui-tabs: Right, Left, Home and End move, wrap and select, one change each, reason list-navigation', async () => {
  const el = await mount(tabs(' value="general"'));
  const log = proposals(el), changes = [];
  el.addEventListener('change', () => changes.push(el.value));
  tabOf(el, 'general').focus();
  eq(shape(el), at('general'), 'general first');
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('privacy'), 'Right: privacy');
  await press('ArrowRight'); await press('ArrowRight'); await el.settled;
  eq(shape(el), at('general'), 'Right twice more: billing, then wrapping to general');
  await press('ArrowLeft'); await el.settled;
  eq(shape(el), at('billing'), 'Left from the first wraps to the last');
  await press('Home'); await el.settled;
  eq(shape(el), at('general'), 'Home: the first');
  await press('End'); await el.settled;
  eq(shape(el), at('billing'), 'End: the last');
  eq(changes, ['privacy', 'billing', 'general', 'billing', 'general', 'billing'], 'one change per move');
  eq(log.every(([, r]) => r === 'list-navigation'), true, 'every key proposes with list-navigation');
});

await test('ui-tabs: under rtl, Left moves to the next tab and Right to the previous', async () => {
  const el = await mount(`<div dir="rtl">${tabs(' value="general"')}</div>`).then((w) => w.firstElementChild);
  tabOf(el, 'general').focus();
  await press('ArrowLeft'); await el.settled;
  eq(shape(el), at('privacy'), 'Left: privacy, the next');
  await press('ArrowRight'); await press('ArrowRight'); await el.settled;
  eq(shape(el), at('billing'), 'Right twice: general, then wrapping back to billing');
});

await test('ui-tabs: one tab stop, then the panel; Shift+Tab back', async () => {
  const wrap = await mount(`<div><span tabindex="0" id="before">Before</span>${tabs(' value="privacy"')}<span tabindex="0" id="after">After</span></div>`);
  const el = wrap.querySelector('ui-tabs');
  wrap.querySelector('#before').focus();
  await press('Tab');
  eq(document.activeElement, tabOf(el, 'privacy'), 'Tab lands on the selected tab');
  await press('Tab');
  eq(document.activeElement, panelOf(el, 'privacy'), 'Tab again: its panel');
  await press('Tab');
  eq(document.activeElement?.id, 'after', 'Tab again: past the element');
  await press('Shift+Tab'); await press('Shift+Tab');
  eq(document.activeElement, tabOf(el, 'privacy'), 'Shift+Tab twice: the selected tab');
});

await test('ui-tabs: a mouse click selects and focuses a tab, reason item-press; a disabled tab takes neither', async () => {
  const el = await mount(tabs(' value="general"', { extra: { privacy: ' disabled' } }));
  const log = proposals(el);
  eq(shape(el), at('general', 'body'), 'general first');
  await drive([{ click: mid(tabOf(el, 'billing')) }]); await el.settled;
  eq([shape(el), log], [at('billing'), [['billing', 'item-press']]], 'a click on billing');
  await drive([{ click: mid(tabOf(el, 'privacy')) }]); await el.settled;
  eq([shape(el), log.length], [at('billing'), 1], 'a click on the disabled tab: nothing, and focus stays');
  eq([tabOf(el, 'privacy').getAttribute('aria-disabled'), tabOf(el, 'privacy').matches(':state(disabled)')], ['true', true], 'it reads as disabled');
});

await test('ui-tabs: a disabled tab is skipped by Right, Left, Home and End', async () => {
  const el = await mount(tabs(' value="privacy"', { extra: { general: ' disabled', privacy: '' } }));
  tabOf(el, 'privacy').focus();
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('billing'), 'Right: billing');
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('privacy'), 'Right again wraps past the disabled first tab to privacy');
  await press('ArrowLeft'); await el.settled;
  eq(shape(el), at('billing'), 'Left from privacy wraps past it to billing');
  await press('Home'); await el.settled;
  eq(shape(el), at('privacy'), 'Home: the first enabled tab');
  const off = await mount(tabs(' value="general"', { extra: { general: ' disabled' } }));
  eq(shape(off), at('privacy', 'body'), 'value names a disabled tab: the first enabled one is selected and its panel shown');
});

await test('ui-tabs: a hidden tab is never focused, selected or shown', async () => {
  const el = await mount(tabs(' value="privacy"', { extra: { privacy: ' hidden' } }));
  eq([shape(el), tabOf(el, 'privacy').checkVisibility()], [at('general', 'body'), false], 'value names a hidden tab: the first drawn one is selected; the hidden one is not drawn');
  tabOf(el, 'general').focus();
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('billing'), 'Right passes the hidden tab');
  eq(el.items().map((i) => i.value), ['general', 'billing'], 'items lists drawn tabs only');
  eq([el.select('privacy'), el.setValue('Privacy')], [false, false], 'the actions refuse a hidden tab');
  tabOf(el, 'billing').hidden = true; await el.settled;
  eq(shape(el).selected, ['general'], 'the selected tab hidden: the selection moves to a drawn one');
  const wrapped = await mount(`<ui-tabs aria-label="S" value="b"><div data-part="list"><ui-tab value="a">A</ui-tab><span hidden><ui-tab value="b">B</ui-tab></span><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">a</ui-tab-panel><ui-tab-panel value="b">b</ui-tab-panel><ui-tab-panel value="c">c</ui-tab-panel></ui-tabs>`);
  eq(shape(wrapped).selected, ['a'], 'a tab inside a hidden element is not drawn and not selected');
  wrapped.querySelector('ui-tab[value=a]').focus();
  await press('ArrowRight'); await wrapped.settled;
  eq(shape(wrapped).focus, 'c', 'Right passes it');
});

await test('ui-tabs: a tab added and one removed after connect; the selection and the tab stop follow', async () => {
  const el = await mount(tabs(' value="billing"'));
  el.querySelector('[data-part="list"]').insertAdjacentHTML('beforeend', '<ui-tab value="team">Team</ui-tab>');
  el.insertAdjacentHTML('beforeend', '<ui-tab-panel value="team"><p>Team text.</p></ui-tab-panel>');
  await el.settled;
  eq([tabOf(el, 'team').tabIndex, tabOf(el, 'team').getAttribute('aria-controls') === panelOf(el, 'team').id, panelOf(el, 'team').hidden], [-1, true, true], 'the new tab is wired, not the stop, its panel hidden');
  tabOf(el, 'billing').focus();
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('team'), 'Right reaches the new tab');
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('general'), 'and wraps after it');
  tabOf(el, 'general').remove(); await el.settled;
  eq([shape(el).selected, shape(el).shown, shape(el).stop], [['privacy'], ['privacy'], ['privacy']], 'the selected tab removed: the first left is selected, shown and the stop');
});

await test('ui-tabs: a refused beforechange leaves the selection, its panel and the tab stop; focus stays where the key moved it', async () => {
  const el = await mount(tabs(' value="general"'));
  const heard = [];
  for (const type of [BEFORECHANGE, 'input', 'change']) el.addEventListener(type, (e) => { heard.push(type); if (type === BEFORECHANGE) e.preventDefault(); });
  tabOf(el, 'general').focus();
  await press('ArrowRight'); await el.settled;
  eq([shape(el), heard], [{ ...at('general'), focus: 'privacy' }, [BEFORECHANGE]], 'after Right: general still selected and the stop, focus on privacy');
  await drive([{ click: mid(tabOf(el, 'billing')) }]); await el.settled;
  eq([shape(el), heard], [{ ...at('general'), focus: 'billing' }, [BEFORECHANGE, BEFORECHANGE]], 'after a click: general still selected');
  eq([el.select('billing'), el.value], [false, 'general'], 'a refused action returns false');
});

await test('ui-tabs: Enter and Space select a focused tab that is not selected, and Space does not scroll the page', async () => {
  const el = await mount(`<div style="height:300vh">${tabs(' value="general"')}</div>`).then((w) => w.firstElementChild);
  let refuse = true;
  el.addEventListener(BEFORECHANGE, (e) => { if (refuse) e.preventDefault(); });
  tabOf(el, 'general').focus();
  await press('ArrowRight'); await el.settled;
  eq(shape(el), { ...at('general'), focus: 'privacy' }, 'a refused Right: focus on privacy, general selected');
  refuse = false;
  await press('Enter'); await el.settled;
  eq(shape(el), at('privacy'), 'Enter selects the focused tab');
  const y = window.scrollY;
  tabOf(el, 'billing').focus();
  await press('Space'); await el.settled;
  eq([shape(el), window.scrollY], [at('billing'), y], 'Space selects a tab focused by script; the page stays');
  el.disabled = true; await el.settled;
  tabOf(el, 'general').focus();
  await press('Enter'); await press('Space'); await el.settled;
  eq(shape(el).selected, ['billing'], 'disabled: Enter and Space select nothing');
});

await test('ui-tabs: the selected tab removed, hidden, disabled or revalued fires input then change with the new value; nothing else that moves it does', async () => {
  const heard = (el) => { const log = []; for (const t of ['input', 'change', BEFORECHANGE]) el.addEventListener(t, (e) => { if (e.target === el) log.push([t, el.value]); }); return log; };
  for (const [how, go] of [
    ['removed', (t) => t.remove()],
    ['hidden', (t) => { t.hidden = true; }],
    ['disabled', (t) => { t.disabled = true; }],
    ['revalued', (t) => t.setAttribute('value', 'secret')],
  ]) {
    const el = await mount(tabs(' value="privacy"'));
    const log = heard(el);
    await el.settled;
    eq(log, [], `${how}: nothing at connect`);
    go(tabOf(el, 'privacy')); await el.settled;
    eq([log, el.value, shape(el).selected], [[['input', 'general'], ['change', 'general']], 'general', ['general']], `${how}: input then change, once, with the new value, and no beforechange`);
    eq(el.getAttribute('value'), 'general', `${how}: the written value now names the new tab`);
  }
  // The middle tab selected and removed: the first left is selected (a third tab tells this from a move to the next).
  const el = await mount(tabs(' value="billing"'));
  const log = heard(el);
  tabOf(el, 'billing').remove(); await el.settled;
  eq(log, [['input', 'general'], ['change', 'general']], 'the last tab removed: the first is announced');
  log.length = 0;
  el.value = 'privacy'; await el.settled;
  eq(log, [], 'a property write fires nothing');
  tabOf(el, 'privacy').focus();
  await press('ArrowRight'); await el.settled;
  eq(log.filter(([t]) => t === 'change').length, 1, 'a key move fires its one change, as before');
  log.length = 0;
  el.querySelector('[data-part="list"]').insertAdjacentHTML('afterbegin', '<ui-tab value="team">Team</ui-tab>');
  await el.settled;
  eq(log, [], 'a tab added fires nothing');
  el.value = 'nobody'; await el.settled;
  eq([log, el.value], [[], 'team'], 'a value no tab has fires nothing, and the first tab is selected');
  el.querySelector('[data-part="list"]').insertAdjacentHTML('beforeend', '<ui-tab value="nobody">Nobody</ui-tab>');
  await el.settled;
  eq([log, el.value], [[], 'nobody'], 'its tab arriving later selects it, silently');
  // A sort: every tab taken out and put back in one task keeps the selection, and fires nothing.
  const list = el.querySelector('[data-part="list"]');
  list.append(...[...list.children].reverse()); await el.settled;
  eq([log, el.value], [[], 'nobody'], 'tabs reordered in one task fire nothing');
});

await test('ui-tabs: the actions, value with no match, and the value getter', async () => {
  const el = await mount(tabs());
  eq([el.value, shape(el).selected], ['general', ['general']], 'no value: the first tab is selected and value reads it');
  eq([el.select('billing'), el.value, el.select('billing')], [true, 'billing', false], 'select, then the same again is no change');
  eq([el.setValue('Privacy'), el.value], [true, 'privacy'], 'setValue by label');
  eq(el.select('nobody'), false, 'select of a value no tab has');
  el.value = 'team'; await el.settled;
  eq([el.value, shape(el).selected], ['general', ['general']], 'a value no tab has: the first tab is selected');
  el.querySelector('[data-part="list"]').insertAdjacentHTML('beforeend', '<ui-tab value="team">Team</ui-tab>');
  await el.settled;
  eq([el.value, shape(el).selected], ['team', ['team']], 'the written value is kept: a tab that later has it is selected');
});

await test('ui-tabs: disabled, Tab passes the tabs, and keys, clicks and actions do nothing', async () => {
  const wrap = await mount(`<div><span tabindex="0" id="before">Before</span>${tabs(' value="general" disabled')}</div>`);
  const el = wrap.querySelector('ui-tabs');
  const heard = []; for (const type of [BEFORECHANGE, 'input', 'change']) el.addEventListener(type, () => heard.push(type));
  eq([shape(el).stop, [...el.querySelectorAll('ui-tab')].every((t) => t.getAttribute('aria-disabled') === 'true'), el.matches(':state(disabled)')], [[], true, true], 'no tab stop; every tab disabled');
  wrap.querySelector('#before').focus();
  await press('Tab');
  eq(document.activeElement, panelOf(el, 'general'), 'Tab passes the tabs to the shown panel');
  tabOf(el, 'general').focus();
  await press('ArrowRight'); await press('End');
  await drive([{ click: mid(tabOf(el, 'billing')) }]);
  eq([el.select('billing'), el.setValue('Privacy')], [false, false], 'the actions refuse');
  await el.settled;
  eq([shape(el).selected, shape(el).shown, heard], [['general'], ['general'], []], 'nothing moved, nothing heard');
  el.disabled = false; await el.settled;
  eq(shape(el).stop, ['general'], 'enabled again: the tab stop is back');
});

await test('ui-tabs: a ui-tabs in a panel keeps its own tabs; neither moves the other', async () => {
  const inner = `<ui-tabs aria-label="Inner" value="x"><div data-part="list"><ui-tab value="x">X</ui-tab><ui-tab value="y">Y</ui-tab><ui-tab value="z">Z</ui-tab></div><ui-tab-panel value="x">x</ui-tab-panel><ui-tab-panel value="y">y</ui-tab-panel><ui-tab-panel value="z">z</ui-tab-panel></ui-tabs>`;
  const el = await mount(`<ui-tabs aria-label="Outer" value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">${inner}</ui-tab-panel><ui-tab-panel value="b">b</ui-tab-panel><ui-tab-panel value="c">c</ui-tab-panel></ui-tabs>`);
  const ui = el.querySelector('ui-tab-panel ui-tabs');
  eq([el.items().map((i) => i.value), ui.items().map((i) => i.value)], [['a', 'b', 'c'], ['x', 'y', 'z']], 'each lists its own tabs');
  eq([...ui.querySelectorAll('ui-tab-panel')].map((p) => p.getAttribute('aria-labelledby') === ui.querySelector(`ui-tab[value=${p.value}]`).id), [true, true, true], 'each inner panel is labelled by its inner tab');
  ui.querySelector('ui-tab[value=x]').focus();
  await press('ArrowRight'); await el.settled;
  eq([el.value, ui.value, document.activeElement.value], ['a', 'y', 'y'], 'Right in the inner moves the inner only');
  el.querySelector('ui-tab[value=a]').focus();
  await press('ArrowLeft'); await el.settled;
  eq([el.value, ui.value], ['c', 'y'], 'Left in the outer wraps to its own last tab, not an inner one');
});

await test('ui-tabs: a selected tab outside an overflowing list is scrolled into view, by an action, a property write and a key, in ltr and rtl; the page does not scroll', async () => {
  const many = Array.from({ length: 12 }, (_, i) => [`t${i}`, `Tab number ${i}`]);
  for (const dir of ['ltr', 'rtl']) {
    const el = await mount(`<div dir="${dir}" style="width:16em">${tabs(' value="t0"', { items: many })}</div>`).then((w) => w.firstElementChild);
    const list = el.querySelector('[data-part="list"]');
    const inside = (v) => { const b = list.getBoundingClientRect(), r = tabOf(el, v).getBoundingClientRect(); return r.left >= b.left - 0.5 && r.right <= b.right + 0.5; };
    const y = window.scrollY;
    eq([list.scrollWidth > list.clientWidth, inside('t0'), inside('t11'), list.scrollLeft], [true, true, false, 0], `${dir}: the list overflows; the last tab is out of view`);
    el.select('t11'); await el.settled;
    eq([inside('t11'), window.scrollY], [true, y], `${dir}: select(), with no focus: the last tab in view, the page where it was`);
    el.value = 't0'; await el.settled;
    eq(inside('t0'), true, `${dir}: a property write: the first tab in view again`);
    tabOf(el, 't0').focus();
    await press('End'); await el.settled;
    eq([inside('t11'), window.scrollY], [true, y], `${dir}: End: the last tab in view`);
  }
});

await test('ui-tabs: hidden, the element and its list draw nothing', async () => {
  const el = await mount(tabs(' value="general"'));
  const list = el.querySelector('[data-part="list"]');
  list.hidden = true;
  eq([getComputedStyle(list).display, list.getBoundingClientRect().height], ['none', 0], 'a hidden list');
  list.hidden = false; el.hidden = true;
  eq([getComputedStyle(el).display, el.getBoundingClientRect().height], ['none', 0], 'a hidden element');
});

await test('ui-tabs: an agent finds it by its name and selects a tab', async () => {
  const { createAgent } = await import('../core/agent.js');
  const el = await mount(tabs(' value="general"'));
  const agent = createAgent();
  const seen = agent.snapshot().find((c) => c.component === 'tabs');
  eq([seen?.label, seen?.value], ['Settings', 'general'], 'snapshot: its name and value');
  const r = await agent.act({ steps: [{ ref: 'Settings', action: 'setValue', args: ['Billing'] }] });
  await el.settled;
  eq([r.ok, el.value, shape(el).shown], [true, 'billing', ['billing']], 'acted on by name');
});

// ---- views-fix: elements not yet upgraded, a list that arrives late, and the lines no test guarded ----

/** A page of its own: the markup first, then one module script per define file, in the order given (ui-tabs reads tabs and panels the page defines later). */
const framed = async (order, markup) => {
  const files = { tabs: 'tabs/tabs', tab: 'tab/tab', 'tab-panel': 'tab-panel/tab-panel' };
  const sheets = ['tabs/tabs', 'tab/tab', 'tab-panel/tab-panel'].map((n) => `<link rel="stylesheet" href="${abs(`../components/${n}.css`)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${sheets}<body style="margin:0">${markup}${order.map((n) => `<script type="module" src="${abs(`../components/${files[n]}.define.js`)}"></script>`).join('')}` });
  f.style.cssText = 'width:600px;height:200px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const w = f.contentWindow, d = f.contentDocument;
  await Promise.all(['ui-tabs', 'ui-tab', 'ui-tab-panel'].map((t) => w.customElements.whenDefined(t)));
  const el = d.querySelector('ui-tabs'); await el.settled; await wait(30); await el.settled;
  const read = () => {
    const ts = [...d.querySelectorAll('ui-tab')], ps = [...d.querySelectorAll('ui-tab-panel')];
    return { value: el.value, selected: ts.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('value')), stop: ts.filter((t) => t.tabIndex === 0).map((t) => t.getAttribute('value')),
      shown: ps.filter((p) => !p.hidden).map((p) => p.getAttribute('value')), controls: ts.map((t) => t.getAttribute('aria-controls') === d.querySelector(`ui-tab-panel[value="${t.getAttribute('value')}"]`)?.id), labelled: ps.map((p) => p.getAttribute('aria-labelledby') === d.querySelector(`ui-tab[value="${p.getAttribute('value')}"]`)?.id) };
  };
  const at = (v) => { const fr = f.getBoundingClientRect(), b = d.querySelector(`ui-tab[value="${v}"]`).getBoundingClientRect(); return [Math.round(fr.left + b.left + b.width / 2), Math.round(fr.top + b.top + b.height / 2)]; };
  return { f, d, el, read, at };
};

await test('ui-tabs: the three define files in any order give the same tabs, one tab stop and a working click', async () => {
  const markup = '<ui-tabs aria-label="S" value="c"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">a</ui-tab-panel><ui-tab-panel value="b">b</ui-tab-panel><ui-tab-panel value="c">c</ui-tab-panel></ui-tabs>';
  const want = { value: 'c', selected: ['c'], stop: ['c'], shown: ['c'], controls: [true, true, true], labelled: [true, true, true] };
  for (const order of [['tabs', 'tab', 'tab-panel'], ['tab', 'tab-panel', 'tabs'], ['tab-panel', 'tabs', 'tab'], ['tabs', 'tab-panel', 'tab'], ['tab', 'tabs', 'tab-panel'], ['tab-panel', 'tab', 'tabs']]) {
    const x = await framed(order, markup);
    eq(x.read(), want, `${order.join(' > ')}: value c names the tab that reads selected, with its panel shown and every tab and panel wired`);
    await drive([{ click: x.at('b') }]); await x.el.settled;
    eq([x.read().value, x.read().selected, x.read().shown], ['b', ['b'], ['b']], `${order.join(' > ')}: a click on tab b selects it`);
    x.f.remove();
  }
});

await test('ui-tabs: a disabled tab the page defines last is still skipped, and its panel is never shown', async () => {
  const markup = '<ui-tabs aria-label="S" value="b"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b" disabled>B</ui-tab><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">a</ui-tab-panel><ui-tab-panel value="b">b</ui-tab-panel><ui-tab-panel value="c">c</ui-tab-panel></ui-tabs>';
  const x = await framed(['tabs', 'tab-panel', 'tab'], markup);
  eq([x.read().value, x.read().selected, x.read().shown], ['a', ['a'], ['a']], 'value names a disabled tab: the first enabled one is selected');
  x.f.remove();
});

await test('ui-tabs: tabs with no panels, filled into a connected element, select the tab the value names', async () => {
  const el = await mount('<ui-tabs aria-label="S" value="c"></ui-tabs>');
  el.innerHTML = '<div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div>';
  await el.settled;
  eq([el.value, shape(el).selected, shape(el).stop, shape(el).shown], ['c', ['c'], ['c'], []], 'filled after connect, no panels');
  const parsed = await mount('<ui-tabs aria-label="S" value="c"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div></ui-tabs>');
  eq([parsed.value, shape(parsed).selected, shape(parsed).stop], ['c', ['c'], ['c']], 'parsed whole, no panels');
});

await test('ui-tabs: connected empty and given its list later, it is a tablist with a name, a tab stop, keys and clicks', async () => {
  const wrap = await mount('<div><ui-tabs aria-label="Late" value="b"></ui-tabs></div>');
  const el = wrap.firstElementChild;
  el.innerHTML = '<div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">a</ui-tab-panel><ui-tab-panel value="b">b</ui-tab-panel><ui-tab-panel value="c">c</ui-tab-panel>';
  await el.settled; await el.settled;
  const list = el.querySelector('[data-part="list"]');
  eq([list.getAttribute('role'), list.getAttribute('aria-label')], ['tablist', 'Late'], 'the late list is the tablist, named as the element is');
  eq(shape(el), at('b', 'body'), 'b selected and shown, one tab stop');
  tabOf(el, 'b').focus();
  await press('ArrowRight'); await el.settled;
  eq(shape(el), at('c'), 'Right moves and selects');
  await drive([{ click: mid(tabOf(el, 'a')) }]); await el.settled;
  eq(shape(el), at('a'), 'a click selects');
  el.setAttribute('aria-label', 'Renamed'); await el.settled;
  eq(list.getAttribute('aria-label'), 'Renamed', 'the name still follows the element');
  const other = document.createElement('div'); other.setAttribute('data-part', 'list'); other.innerHTML = '<ui-tab value="a">A</ui-tab>';
  list.replaceWith(other); await el.settled; await el.settled;
  eq([list.hasAttribute('role'), list.hasAttribute('aria-label'), other.getAttribute('role'), other.getAttribute('aria-label')], [false, false, 'tablist', 'Renamed'], 'a replaced list gives its role and name back; the new one takes them');
});

await test('ui-tabs: a tab or panel disabled or given another value after connect moves the selection, the wiring and the shown panel', async () => {
  const el = await mount(tabs(' value="privacy"'));
  eq(shape(el), at('privacy', 'body'), 'privacy first');
  tabOf(el, 'privacy').disabled = true; await el.settled;
  eq([shape(el).selected, shape(el).shown, shape(el).stop], [['general'], ['general'], ['general']], 'the selected tab disabled: the first enabled is selected, shown, the stop');
  tabOf(el, 'privacy').disabled = false; await el.settled;
  eq(shape(el).selected, ['general'], 'enabled again: the value moved with the selection, so general stays');
  el.value = 'privacy'; await el.settled;
  tabOf(el, 'privacy').setAttribute('value', 'secret'); await el.settled;
  eq([shape(el).selected, panelOf(el, 'privacy').getAttribute('aria-labelledby')], [['general'], null], 'the selected tab revalued: the selection moves, and its old panel has no tab');
  panelOf(el, 'privacy').setAttribute('value', 'secret'); await el.settled;
  eq([tabOf(el, 'secret').getAttribute('aria-controls') === panelOf(el, 'secret').id, panelOf(el, 'secret').getAttribute('aria-labelledby') === tabOf(el, 'secret').id], [true, true], 'the panel revalued: tab and panel find each other');
  el.value = 'secret'; await el.settled;
  eq([shape(el).shown, panelOf(el, 'secret').hidden], [['secret'], false], 'and it is the one shown when its tab is selected');
});

await test('ui-tabs: a ui-tabs inside the list is not this one\'s: its tabs are not listed, focused or selected', async () => {
  const el = await mount('<ui-tabs aria-label="Outer" value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><span><ui-tabs aria-label="Inner" value="x"><div data-part="list"><ui-tab value="x">X</ui-tab></div></ui-tabs></span><ui-tab value="b">B</ui-tab></div></ui-tabs>');
  eq(el.items().map((i) => i.value), ['a', 'b'], 'the outer lists its own two tabs');
  tabOf(el, 'a').focus();
  await press('ArrowRight'); await el.settled;
  eq([el.value, document.activeElement.getAttribute('value')], ['b', 'b'], 'Right goes from a to b, past the inner tab');
});

await test('ui-tabs: an inner ui-tabs with the same values leaves the outer wired to its own panels', async () => {
  const inner = '<ui-tabs aria-label="Inner" value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">ia</ui-tab-panel><ui-tab-panel value="b">ib</ui-tab-panel><ui-tab-panel value="c">ic</ui-tab-panel></ui-tabs>';
  const el = await mount(`<ui-tabs aria-label="Outer" value="a"><div data-part="list"><ui-tab value="a">A</ui-tab><ui-tab value="b">B</ui-tab><ui-tab value="c">C</ui-tab></div><ui-tab-panel value="a">${inner}</ui-tab-panel><ui-tab-panel value="b">ob</ui-tab-panel><ui-tab-panel value="c">oc</ui-tab-panel></ui-tabs>`);
  const own = [...el.children].filter((c) => c.localName === 'ui-tab-panel');
  el.select('b'); await el.settled; await el.settled;
  eq([own.map((p) => p.hidden), tabOf(el, 'b').getAttribute('aria-controls') === own[1].id, own[1].getAttribute('aria-labelledby') === tabOf(el, 'b').id], [[true, false, true], true, true], 'the outer shows its own panel b and wires its tab b to it');
  el.select('c'); await el.settled; await el.settled;
  eq([own.map((p) => p.hidden), tabOf(el, 'c').getAttribute('aria-controls') === own[2].id], [[true, true, false], true], 'and its panel c');
});

await test('ui-tabs: a name written after connect reaches the list, and an author\'s own name on the list stays', async () => {
  const el = await mount(tabs(' value="general"'));
  const list = el.querySelector('[data-part="list"]');
  el.setAttribute('aria-label', 'Second'); await el.settled;
  eq(list.getAttribute('aria-label'), 'Second', 'a new aria-label');
  el.setAttribute('aria-labelledby', 'someone'); await el.settled;
  eq([list.getAttribute('aria-labelledby'), list.getAttribute('aria-label')], ['someone', null], 'aria-labelledby takes over');
  el.removeAttribute('aria-labelledby'); await el.settled;
  eq([list.getAttribute('aria-labelledby'), list.getAttribute('aria-label')], [null, 'Second'], 'and gives way again');
  const own = await mount('<ui-tabs aria-label="Outer"><div data-part="list" aria-label="Mine"><ui-tab value="a">A</ui-tab></div></ui-tabs>');
  own.setAttribute('aria-label', 'Changed'); await own.settled;
  eq(own.querySelector('[data-part="list"]').getAttribute('aria-label'), 'Mine', 'a name the author wrote on the list is never replaced');
});

await test('ui-tabs: a press focuses a tab without scrolling the list or the page (sent by script: a plain focus() would scroll)', async () => {
  const many = Array.from({ length: 12 }, (_, i) => [`t${i}`, `Tab number ${i}`]);
  const el = await mount(`<div style="width:16em">${tabs(' value="t0"', { items: many })}</div>`).then((w) => w.firstElementChild);
  const list = el.querySelector('[data-part="list"]');
  const tab = tabOf(el, 't11'), b = list.getBoundingClientRect();
  eq(tab.getBoundingClientRect().left >= b.right, true, 'the last tab is out of view, to the end side');
  const before = list.scrollLeft, y = window.scrollY;
  const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
  tab.dispatchEvent(down);
  eq([down.defaultPrevented, document.activeElement === tab, list.scrollLeft, window.scrollY], [true, true, before, y], 'the press focused the tab out of view, and nothing scrolled');
});

// D66: a tab's ring is drawn at no offset; the list scrolls sideways and so clips, and it pads itself by --tabs-list-ring-room, which the reveal keeps too.
// Read as drawn, beside the selected tab and with the list scrolled to each end. WebKit floors a scroll range to whole px, so at the far end a cut under 1px is allowed.
await test('ui-tabs: a focused tab\'s ring, at no offset, is whole inside the list: beside the selected tab and scrolled to either end, at 10, 14 and 22px', async () => {
  const many = (n) => `<ui-tabs aria-label="S" value="t1" style="width:16em"><div data-part="list">${Array.from({ length: n }, (_, i) => `<ui-tab value="t${i}">Tab ${i}</ui-tab>`).join('')}</div>${Array.from({ length: n }, (_, i) => `<ui-tab-panel value="t${i}"><p>${i}</p></ui-tab-panel>`).join('')}</ui-tabs>`;
  for (const f of [10, 14, 22]) {
    for (const [n, k, want, slack] of [[2, 'ArrowLeft', 't0', 0.01], [8, 'End', 't7', 1], [8, 'Home', 't0', 0.01]]) {
      await mount(`<div class="scope" style="font-size:${f}px"><button id="b0">before</button>${many(n)}</div>`);
      // Focus the selected tab, as Tab does (Firefox makes a list that scrolls a Tab stop of its own, so Tab is not the path there); the keys then draw the ring.
      stage.querySelector('ui-tab[value="t1"]').focus();
      eq(document.activeElement?.getAttribute('value'), 't1', `${f}px, ${n} tabs: on the selected tab`);
      if (k === 'Home') await press('End');
      await press(k);
      const tab = stage.querySelector(`ui-tab[value="${want}"]`);
      eq(document.activeElement === tab, true, `${f}px: ${k} focuses ${want}`);
      eq(ringCuts(tab, null, slack), [], `${f}px, ${n} tabs, ${k}: the ring of ${want} is whole`);
    }
  }
});

await test('ui-tabs manual: the keys move focus and leave the selection; Enter and Space select, prevented; Tab goes on to the panel, and coming back lands on the selected tab', async () => {
  const root = await mount(`<div><input id="before" aria-label="Before">${tabs(' value="billing" activation="manual"')}</div>`), el = /** @type {any} */ (root.lastElementChild);
  await el.settled;
  const log = proposals(el), prevented = [];
  root.addEventListener('keydown', (e) => prevented.push([e.key, e.defaultPrevented]));
  const on = (focus) => ({ ...at('billing', focus), stop: [focus] });
  root.querySelector('#before').focus(); // a text field: WebKit's Tab passes over a native button
  await press('Tab'); eq(shape(el), at('billing'), 'Tab in: the selected tab, though it is the last');
  await press('Home'); await el.settled; eq(shape(el), on('general'), 'Home: focus alone, and the tab stop with it');
  await press('ArrowRight'); await el.settled; eq(shape(el), on('privacy'), 'Right: focus alone');
  await press('Tab'); await el.settled;
  eq([document.activeElement === panelOf(el, 'billing'), shape(el).stop], [true, ['billing']], 'Tab: on to the shown panel, past the selected tab after it; the stop is the selected tab again');
  await press('Shift+Tab'); await el.settled; eq(shape(el), at('billing'), 'Shift+Tab: back on the selected tab');
  await press('Home'); await press('Shift+Tab'); await el.settled;
  eq([document.activeElement.id, shape(el).stop], ['before', ['billing']], 'Shift+Tab from another tab leaves the list');
  eq(log, [], 'nothing was proposed');
  tabOf(el, 'general').focus(); prevented.length = 0;
  await press('Enter'); await el.settled; eq(shape(el), at('general'), 'Enter selects');
  await press('ArrowRight'); await press(' '); await el.settled; eq(shape(el), at('privacy'), 'Space selects');
  eq([log, prevented], [[['general', 'item-press'], ['privacy', 'item-press']], [['Enter', true], ['ArrowRight', true], [' ', true]]], 'reason item-press; every key prevented, so the page does not scroll');
  await drive([{ click: mid(tabOf(el, 'billing')) }]); await el.settled; eq(shape(el), at('billing'), 'a click selects');
  // The focused tab goes: the stop is the selected one, not the first.
  await press('Home'); tabOf(el, 'general').hidden = true; await el.settled;
  eq(shape(el).stop, ['billing'], 'a focused tab hidden: the stop is the selected tab');
  el.activation = 'automatic'; await el.settled;
  tabOf(el, 'billing').focus(); await press('ArrowLeft'); await el.settled; eq(shape(el), at('privacy'), 'made automatic: a key selects again');
});

const column = (f, attrs = '', dir = '') => `<div class="scope"${dir} style="font-size:${f}px;width:40em">${tabs(` value="general" orientation="vertical"${attrs}`)}</div>`;

await test('ui-tabs vertical geometry at 10, 14 and 22px: a column at max-content before the panel, a line on its inside edge, the panel one margin past it; mirrored under rtl; the selected tab is marked on its inside edge', async () => {
  for (const f of [10, 14, 22]) {
    for (const rtl of [false, true]) {
      const wrap = await mount(column(f, '', rtl ? ' dir="rtl"' : ''));
      const el = wrap.firstElementChild, list = el.querySelector('[data-part="list"]'), what = `${f}px${rtl ? ' rtl' : ''}`;
      const M = token(wrap, '--control-margin'), G = token(wrap, '--control-gutter'), B = token(wrap, '--control-border'), H = token(wrap, '--control-height');
      const [a, b, c] = ['general', 'privacy', 'billing'].map((v) => tabOf(el, v).getBoundingClientRect()), l = list.getBoundingClientRect(), p = panelOf(el, 'general').getBoundingClientRect(), box = el.getBoundingClientRect();
      const room = parseFloat(getComputedStyle(el).getPropertyValue('--_tabs-list-ring-room'));
      near(b.top - a.bottom, G, `${what}: a gutter between two tabs, down`);
      near(a.left, b.left, `${what}: one column`);
      near(a.width, c.width, `${what}: every tab as wide as the widest`);
      near(a.height, H, `${what}: a tab is H tall`);
      const widest = Math.max(...[...list.querySelectorAll('ui-tab')].map((t) => { const i = t.cloneNode(true); i.style.cssText = 'position:absolute;width:max-content'; list.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; }));
      near(a.width, widest, `${what}: at max-content`);
      near(l.width, a.width + room + Math.max(M, room) + B, `${what}: the list is its tabs, the ring room, the margin and the line`);
      near(rtl ? box.right - l.right : l.left - box.left, 0, `${what}: the list at the inline start`);
      near(rtl ? l.left - p.right : p.left - l.right, M, `${what}: the panel one margin past the line`);
      near(p.top, l.top, `${what}: tops level`);
      const s = getComputedStyle(list);
      near(parseFloat(rtl ? s.borderLeftWidth : s.borderRightWidth), B, `${what}: the line is on the inside edge`);
      eq([s.borderBottomStyle, rtl ? s.borderRightStyle : s.borderLeftStyle], ['none', 'none'], `${what}: and no other`);
      near(rtl ? a.left - l.left : l.right - a.right, Math.max(M, room) + B, `${what}: one margin between the tabs and the line`);
      eq(getComputedStyle(tabOf(el, 'general')).boxShadow.includes(`${(rtl ? 2 : -2) * B}px 0px 0px 0px inset`), true, `${what}: the selected tab's mark is on its inside edge (${getComputedStyle(tabOf(el, 'general')).boxShadow})`);
      eq(getComputedStyle(tabOf(el, 'privacy')).boxShadow, 'none', `${what}: no mark on another`);
      eq([el.scrollWidth <= el.clientWidth, list.scrollHeight <= list.clientHeight], [true, true], `${what}: nothing overflows`);
    }
  }
});

await test('ui-tabs vertical: aria-orientation is written on the list and follows the attribute; Up, Down, Home and End move and select; Left and Right do not', async () => {
  const wrap = await mount(column(14));
  const el = wrap.firstElementChild, list = el.querySelector('[data-part="list"]');
  await el.settled;
  eq(list.getAttribute('aria-orientation'), 'vertical', 'written');
  tabOf(el, 'general').focus();
  await press('ArrowDown'); await el.settled; eq(shape(el), at('privacy'), 'Down: the next');
  await press('ArrowRight', 'ArrowLeft'); await el.settled; eq(shape(el), at('privacy'), 'Right and Left: nothing');
  await press('ArrowUp'); await el.settled; eq(shape(el), at('general'), 'Up: the one before');
  await press('ArrowUp'); await el.settled; eq(shape(el), at('billing'), 'Up wraps');
  await press('Home'); await el.settled; eq(shape(el), at('general'), 'Home');
  await press('End'); await el.settled; eq(shape(el), at('billing'), 'End');
  el.orientation = 'horizontal'; await el.settled;
  eq(list.hasAttribute('aria-orientation'), false, 'horizontal writes none');
  await press('ArrowRight'); await el.settled; eq(shape(el), at('general'), 'and Right moves again');
  await press('ArrowDown'); await el.settled; eq(shape(el), at('general'), 'Down does not');
  el.orientation = 'vertical'; await el.settled;
  eq(list.getAttribute('aria-orientation'), 'vertical', 'written again');
  list.remove(); await el.settled;
  eq(list.hasAttribute('aria-orientation'), false, 'a list that leaves gives it back');
});

await test('ui-tabs vertical manual, under rtl: Down and Up move focus alone and Enter selects', async () => {
  const wrap = await mount(column(14, ' activation="manual"', ' dir="rtl"'));
  const el = wrap.firstElementChild;
  await el.settled;
  tabOf(el, 'general').focus();
  await press('ArrowDown'); await el.settled;
  eq([el.value, document.activeElement.value], ['general', 'privacy'], 'focus alone');
  await press('Enter'); await el.settled;
  eq(shape(el), at('privacy'), 'Enter selects');
});
