import { settled } from '../core/signals.js';
import { html, render } from '../core/html.js';
import { UIElement, define } from '../core/element.js';
import { TierContext } from '../components/tier/tier.js';
import { eq, test, mount, px, data } from './harness.js';

// ---- geometry: the components land on the system's numbers ----
await test('geometry: at 14px a control is 30 tall with an 8px corner; an empty end of a button is half the height (text 15 from the edge), of an input a quarter (text 7.5, D111), an icon end a square cell inside the border (glyph on 15, text at 29)', async () => {
  const row = await mount('<div class="scope" style="font-size:14px"><ui-button id="t">Save</ui-button><ui-button id="i"><ui-icon name="plus"></ui-icon>New</ui-button><ui-button id="e">Next<ui-icon name="plus"></ui-icon></ui-button><ui-button id="o" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button><ui-input id="n" placeholder="x"><ui-icon name="user"></ui-icon></ui-input><ui-input id="p" placeholder="x"></ui-input><ui-checkbox id="c">c</ui-checkbox><ui-card id="k" heading="h">body</ui-card></div>');
  await settled(); await new Promise((r) => requestAnimationFrame(r));
  const edge = (host, inner) => Math.round((inner.getBoundingClientRect().left - host.getBoundingClientRect().left) * 100) / 100;
  const endEdge = (host, inner) => Math.round((host.getBoundingClientRect().right - inner.getBoundingClientRect().right) * 100) / 100;
  const textEdge = (host) => { const r = document.createRange(); r.selectNodeContents([...host.childNodes].filter((n) => n.nodeType === 3).at(-1)); return Math.round((r.getBoundingClientRect().left - host.getBoundingClientRect().left) * 100) / 100; };
  // The centre of an icon's content box (its glyph's), from the host's start edge. The cell sits inside the border (D85, the user's pick): the text
  // starts at H − B and the glyph sits exactly on H / 2 (L-100).
  const glyphX = (host, icon) => { const r = icon.getBoundingClientRect(); return Math.round((r.left + px(icon, 'paddingLeft') + (r.width - px(icon, 'paddingLeft') - px(icon, 'paddingRight')) / 2 - host.getBoundingClientRect().left) * 100) / 100; };
  const glyphFromEnd = (host, icon) => Math.round((host.getBoundingClientRect().width - glyphX(host, icon)) * 100) / 100;
  const q = (id) => row.querySelector(id);
  const t = q('#t'), i = q('#i'), e = q('#e'), o = q('#o'), n = q('#n'), p = q('#p'), c = q('#c'), k = q('#k');
  eq([t.getBoundingClientRect().height, px(t, 'borderTopLeftRadius'), textEdge(t), px(t, 'paddingLeft')], [30, 8, 15, 0], 'text button: no padding; each empty end half the height, on any corner');
  eq([edge(i, i.querySelector('ui-icon')), i.querySelector('ui-icon').getBoundingClientRect().width, glyphX(i, i.querySelector('ui-icon')), textEdge(i)], [1, 28, 15, 29], 'icon button: the square cell inside the border, H − 2B, its glyph centred in it (H / 2), the text at H − B');
  eq([textEdge(e), glyphFromEnd(e, e.querySelector('ui-icon'))], [15, 15], 'a trailing icon: the text at H / 2, the glyph centred in the end cell, on H / 2');
  eq([o.getBoundingClientRect().width, edge(o, o.querySelector('ui-icon')), o.querySelector('ui-icon').getBoundingClientRect().width, glyphX(o, o.querySelector('ui-icon'))], [30, 1, 28, 15], 'an icon alone makes a square: H − 2B across the three columns');
  eq([n.getBoundingClientRect().height, glyphX(n, n.querySelector('ui-icon')), edge(n, n.querySelector('[data-part="text"]'))], [30, 15, 29], 'input with a leading icon: the glyph centred in the cell, on H / 2, the text at H − B');
  const pt = p.querySelector('[data-part="text"]');
  eq([edge(p, pt), px(pt, 'paddingLeft'), endEdge(p, pt)], [7.5, 0, 7.5], 'input text, no padding, sits a quarter of the height from each edge (D111)');
  const mark = c.querySelector('[data-part="mark"]');
  eq([mark.getBoundingClientRect().width, mark.getBoundingClientRect().width + 2 * px(mark, 'marginLeft'), c.getBoundingClientRect().height], [17, 20, 20], 'the default mark is icon md (1.5F − 4 = 17, L-039), centred in a slot-wide box, so its label starts where an icon\'s text does');
  eq([px(k, 'paddingTop') + px(k, 'borderTopWidth'), px(k, 'borderTopLeftRadius'), k.firstElementChild.getAttribute('data-part'), k.firstElementChild.firstElementChild?.getAttribute('data-part')], [20, 15, 'head', 'heading'], 'card: padding S, radius H / 2; its heading created in its head, first');
  eq([...row.querySelectorAll('*')].filter((el) => el.shadowRoot).length, 0, 'nothing has a shadow root');
  k.insertAdjacentHTML('beforeend', '<div data-part="actions" hidden><ui-button>x</ui-button></div>');
  k.heading = ''; t.hidden = true; t.style.display = ''; n.hidden = true;
  await settled();
  const page = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: 'ui-input { display: flex; }' }));
  eq([getComputedStyle(k.querySelector('[data-part="heading"]')).display, getComputedStyle(k.querySelector('[data-part="actions"]')).display, getComputedStyle(t).display, getComputedStyle(n).display], ['none', 'none', 'none', 'none'], 'hidden always hides: a cleared heading, an author\'s part, a component, and one a page rule gives a display');
  page.remove();
});

await test('geometry: a scope rescales everything from its font size, and a tier sets text and space', async () => {
  const el = await mount('<div><div class="scope" style="font-size:18px"><ui-button id="b">Save</ui-button></div><ui-tier tier="brand"><ui-button id="t">Save</ui-button><ui-card id="k">x</ui-card><t-tier></t-tier></ui-tier></div>');
  class TTier extends UIElement { connected() { this.tier = this.consume(TierContext); } render() { return html`${this.tier}`; } }
  define('t-tier', TTier);
  await settled();
  eq([el.querySelector('#b').getBoundingClientRect().height, getComputedStyle(el.querySelector('ui-tier')).fontSize, el.querySelector('#t').getBoundingClientRect().height, px(el.querySelector('#k'), 'paddingTop') + 1, el.querySelector('t-tier').textContent],
    [46, '18px', 46, 28, 'brand'], '4F - 26 at 18; brand is F + 4 with half the tier on card padding');
});
