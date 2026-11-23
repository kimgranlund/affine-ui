import { settled } from '../core/signals.js';
import { eq, test, mount, px, data, color } from './harness.js';

await test('ui-join, nested controls and a toggle button', async () => {
  const el = await mount('<div class="scope" style="font-size:14px;width:400px"><ui-join><ui-input id="a" value="x"><span data-part="text"></span><ui-button size="sm" id="n">Copy</ui-button></ui-input><ui-button id="b" aria-pressed="true">Invite</ui-button></ui-join><ui-textarea id="t" value="hi" aria-label="t"></ui-textarea><ui-button id="plain">Plain</ui-button></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const a = el.querySelector('#a'), b = el.querySelector('#b'), n = el.querySelector('#n'), t = el.querySelector('#t');
  const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect(), nr = n.getBoundingClientRect();
  eq([px(a, 'borderTopLeftRadius'), px(a, 'borderTopRightRadius'), px(b, 'borderTopLeftRadius'), px(b, 'borderTopRightRadius'), Math.round((br.left - ar.right) * 100) / 100, px(a, 'borderRightWidth'), px(b, 'borderLeftWidth')], [8, 0, 0, 8, 0, 0, 1], 'joined: outer corners only, touching, one border at the joint: the later one\'s');
  eq([nr.height, nr.top - ar.top, ar.bottom - nr.bottom, br.left + px(b, 'borderLeftWidth') - nr.right].map((v) => Math.round(v * 100) / 100), [20, 5, 5, 5], 'a nested button is the slot, one margin from top, bottom and the joint\'s outer edge');
  eq([getComputedStyle(b).backgroundColor === color('var(--color-tint)'), getComputedStyle(el.querySelector('#plain')).backgroundColor === color('var(--color-bench)')], [true, true], 'aria-pressed on the element paints it');
  eq([t.value, t.getBoundingClientRect().height, px(t, 'borderTopLeftRadius')], ['hi', 60, 8], 'a textarea is two controls tall, with a control\'s corner');
});
