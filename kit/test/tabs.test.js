// Tests of ui-tabs (kit/components/tabs) with ui-tab and ui-tab-panel, siblings of the disclosure views (docs/loops/parity/plan.md, F3).
// Three tabs, so a key that goes the wrong way, or wraps when it should not, lands on a tab the right one does not. Trusted input, through drive.
import '../components/tabs/tabs.define.js';
import '../components/tab/tab.define.js';
import '../components/tab-panel/tab-panel.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, press } from './harness.js';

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
const token = (at_, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at_.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

await test('ui-tabs geometry at 10, 14 and 22px: tabs a gutter apart, a line one margin under them, the panel one margin below', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:40em">${tabs(' value="general"')}</div>`);
    const el = wrap.firstElementChild, list = el.querySelector('[data-part="list"]');
    const M = token(wrap, '--margin'), G = token(wrap, '--gutter'), B = token(wrap, '--border'), H = token(wrap, '--control-height');
    const [a, b] = [tabOf(el, 'general'), tabOf(el, 'privacy')].map((t) => t.getBoundingClientRect()), l = list.getBoundingClientRect();
    near(b.left - a.right, G, `${f}px: a gutter between two tabs`);
    near(a.height, H, `${f}px: a tab is H tall`);
    near(l.bottom - a.bottom, M + B, `${f}px: one margin, then the line, under the tabs`);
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
