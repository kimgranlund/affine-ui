import { settled } from '../core/signals.js';
import { eq, test, form, data, key } from './harness.js';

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
