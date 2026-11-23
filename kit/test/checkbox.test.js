import { settled } from '../core/signals.js';
import { eq, test, form, data, key, mount, px, iconSizes, r2 } from './harness.js';

await test('ui-checkbox and ui-switch: one base, click and keyboard, value only when on', async () => {
  const f = await form('<ui-checkbox name="updates" required>Email me</ui-checkbox><ui-switch name="public" value="yes" checked>Public</ui-switch>');
  const box = f.querySelector('ui-checkbox'), sw = f.querySelector('ui-switch');
  eq([data(f), f.checkValidity(), box.internals.role, sw.internals.role, box.tabIndex], [{ public: 'yes' }, false, 'checkbox', 'switch', 0], 'first');
  eq([box.firstElementChild.getAttribute('data-part'), box.lastChild.textContent, sw.firstElementChild.getAttribute('data-part'), box.shadowRoot], ['mark', 'Email me', 'track', null], 'the mark is created before the author\'s label');
  let changes = 0; f.addEventListener('change', () => changes++);
  box.click();
  key(sw, 'Enter');
  await settled();
  eq([data(f), f.checkValidity(), box.matches(':state(checked)'), sw.internals.ariaChecked, changes], [{ updates: 'on' }, true, true, 'false', 2], 'toggled');
  key(box, 'Enter'); key(sw, ' ');
  await settled();
  eq([box.checked, sw.checked, changes], [true, true, 3], 'Enter leaves a checkbox alone; Space toggles');
  f.reset();
  eq([box.checked, sw.checked], [false, true], 'reset');
  box.disabled = true; await settled(); box.click();
  eq([box.checked, box.tabIndex, box.internals.ariaDisabled], [false, -1, 'true'], 'disabled');
});

// ---- size: the mark is an icon's drawing (tokens/small: --mark-sm, --mark, --mark-lg are --icon-sm, --icon-md, --icon-lg) ----

await test('ui-checkbox: size sm, md and lg draw the mark at the icon sizes at 10, 14 and 22px; lg, the slot, is what no attribute gives; the row stays one slot', async () => {
  for (const F of [10, 14, 22]) {
    const icon = await iconSizes(F);
    eq([icon.sm, icon.md, icon.lg, icon.slot], [F, 1.5 * F - 4, 2 * F - 8, 2 * F - 8], `${F}px: the icon tokens are F, 1.5F − 4 and 2F − 8`);
    const row = await mount(`<div class="scope" style="font-size:${F}px"><ui-checkbox size="sm" checked aria-label="x"></ui-checkbox><ui-checkbox checked aria-label="x"></ui-checkbox><ui-checkbox size="md" checked aria-label="x"></ui-checkbox><ui-checkbox size="lg" checked aria-label="x"></ui-checkbox></div>`);
    const got = [...row.children].map((el) => {
      const mark = el.querySelector('[data-part="mark"]'), r = mark.getBoundingClientRect();
      return [r2(r.width), r2(r.height), px(mark, 'marginTop'), px(mark, 'borderTopLeftRadius'), r2(mark.querySelector('svg').getBoundingClientRect().width), r2(el.getBoundingClientRect().height)];
    });
    const want = (m) => [m, m, r2((icon.slot - m) / 2), r2(m / 4), m - 4, icon.slot];
    eq(got, [want(icon.sm), want(icon.lg), want(icon.md), want(icon.lg)], `${F}px: box, margin, corner (a quarter of the mark), tick (mark − 4 borders) and row, for sm, none, md and lg`);
  }
});

await test('ui-checkbox: the tick is Phosphor\'s bold check, as the select\'s chevron is its bold caret-up-down', async () => {
  const box = await mount('<ui-checkbox checked aria-label="x"></ui-checkbox>');
  const d = box.querySelector('[data-part="mark"] path').getAttribute('d');
  eq([d.startsWith('M232.49,80.49l-128,128a12,12'), d.includes('8,8,0')], [true, false], 'the bold drawing (12-unit corners), not the regular one (8-unit): ' + d);
});
