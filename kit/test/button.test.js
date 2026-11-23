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

// D42: an icon's side pads one margin less, as the icon's pull did. The class marks the edges by the children in the row: text, an element in flow; not the
// submit part, a hidden element or one placed out of flow (a label a sidebar's rail hides), which a style can change with no change to the tree.
// Its width is set, as a stretched button's is in a sidebar, so a change of padding resizes its content box.
const frames = (n) => new Promise((r) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : r()); step(n); });
await test('ui-button: icon-start and icon-end follow the children in its row, the submit part aside, also when a style takes a label out of flow', async () => {
  const el = await mount('<div class="scope" id="w" style="font-size:14px"><style>#w.out #l { position: absolute }</style><form><ui-button id="b" type="submit" style="width:12em"><ui-icon name="plus"></ui-icon><span id="l">Label</span></ui-button></form></div>');
  const b = el.querySelector('#b'), l = el.querySelector('#l'), w = el.querySelector('#w') ?? el;
  const states = () => [b.matches(':state(icon-start)'), b.matches(':state(icon-end)')];
  const pad = () => [parseFloat(getComputedStyle(b).paddingLeft), parseFloat(getComputedStyle(b).paddingRight)];
  await settled();
  eq(states(), [true, false], 'an icon then a label, with the submit part last: the start holds an icon, the end does not');
  const [iconSide, textSide] = pad();
  eq(iconSide < textSide, true, 'the icon side pads less than the text side');
  const loops = [], onError = (event) => { if (/ResizeObserver/.test(event.message)) loops.push(event.message); };
  window.addEventListener('error', onError);
  w.classList.add('out'); // a rule outside the button takes the label out of flow: no change inside it, as a container query in a sidebar's rail does
  await frames(3);
  eq(states(), [true, true], 'the label placed out of flow: the icon is at both edges (marked a frame after the resize)');
  eq(pad(), [iconSide, iconSide], 'both sides pad as an icon side');
  w.classList.remove('out');
  await frames(3);
  eq(states(), [true, false], 'back in flow: the end holds text again');
  window.removeEventListener('error', onError);
  eq(loops, [], 'no ResizeObserver loop error: the mark is written a frame after the resize, not inside it');
  b.prepend('Before ');
  await settled();
  eq(states(), [false, false], 'text written before the icon: neither edge holds an icon');
  l.hidden = true;
  await settled();
  eq(states(), [false, true], 'the label hidden: the icon is the last child in the row');
});
