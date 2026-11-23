import { settled } from '../core/signals.js';
import { stage, eq, test, mount, form, data, key, color } from './harness.js';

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
  eq(read(stage.querySelector('.toolbar')), [color('var(--color-bench)'), gold, tint], 'an ancestor sets the primary alone');
  await mount(`<style>ui-button { --button-bg: gold }</style><div>${row}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'a rule on the tag sets the default and leaves the others');
  await mount(`<div>${row.replace(/<ui-button /g, '<ui-button style="--button-bg: gold" ')}</div>`);
  eq(read(stage.querySelector('div')), [gold, accent, tint], 'inline sets the default and leaves the others');
});
