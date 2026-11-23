// Tests of ui-tab-panel (kit/components/tab-panel), inside a ui-tabs (kit/test/tabs.test.js has the selection).
import '../components/tabs/tabs.define.js';
import '../components/tab/tab.define.js';
import '../components/tab-panel/tab-panel.define.js';
import { eq, test, mount, press } from './harness.js';

const set = (attrs = '') => `<ui-tabs aria-label="Settings" value="general"${attrs}><div data-part="list"><ui-tab value="general">General</ui-tab><ui-tab value="privacy">Privacy</ui-tab><ui-tab value="billing">Billing</ui-tab></div><ui-tab-panel value="general"><p style="margin:0">General text.</p></ui-tab-panel><ui-tab-panel value="privacy"><p>p</p></ui-tab-panel><ui-tab-panel value="billing"><p>b</p></ui-tab-panel></ui-tabs>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

await test('ui-tab-panel geometry at 10, 14 and 22px: as wide as the tabs element, its content at its edge, the control radius', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:30em">${set()}</div>`);
    const el = wrap.firstElementChild, p = el.querySelector('ui-tab-panel'), r = p.getBoundingClientRect(), c = p.firstElementChild.getBoundingClientRect();
    near(r.width, el.getBoundingClientRect().width, `${f}px: full width`);
    near(c.left - r.left, 0, `${f}px: content at its start edge`);
    near(c.top - r.top, 0, `${f}px: content at its top`);
    near(parseFloat(getComputedStyle(p).borderTopLeftRadius), token(wrap, '--control-radius'), `${f}px: the radius`);
  }
});

await test('ui-tab-panel: the element writes hidden on every panel but the selected tab\'s, and the hidden ones draw nothing', async () => {
  const el = await mount(set());
  const ps = [...el.querySelectorAll('ui-tab-panel')];
  eq(ps.map((p) => [p.hidden, p.matches(':state(shown)'), getComputedStyle(p).display]), [[false, true, 'block'], [true, false, 'none'], [true, false, 'none']], 'general shown; the others hidden and display none');
  el.value = 'billing'; await el.settled;
  eq(ps.map((p) => p.hidden), [true, true, false], 'billing selected: its panel shown');
});

await test('ui-tab-panel: Tab from the selected tab focuses it and it draws the focus ring', async () => {
  const el = await mount(set());
  el.querySelector('ui-tab').focus();
  await press('Tab');
  const p = el.querySelector('ui-tab-panel');
  eq([document.activeElement === p, p.matches(':focus-visible'), getComputedStyle(p).outlineStyle], [true, true, 'solid'], 'focused, with a ring');
});

await test('ui-tab-panel: outside a ui-tabs it is shown and writes no hidden', async () => {
  const p = await mount('<ui-tab-panel value="a">A</ui-tab-panel>');
  eq([p.hidden, p.matches(':state(shown)'), p.internals.role], [false, true, 'tabpanel'], 'a bare panel');
});
