// Tests of ui-text (kit/components/text; built in L-081 as ui-text-role, renamed in L-088): A2UI's Text, the type roles as an element.
// Every expected length is a probe of its token, not a literal.
import '../components/text/text.define.js';
import { eq, test, mount } from './harness.js';

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const VARIANTS = ['body', 'caption', 'label', 'title', 'subheading', 'heading', 'display'];
const SIZE = { body: '--type-body', caption: '--type-label', label: '--type-label', title: '--type-title', subheading: '--type-subheading', heading: '--type-heading', display: '--type-display' };

await test('ui-text geometry at 10, 14 and 22px: each variant has its role\'s size and a line of its size plus the leading', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px">${VARIANTS.map((v) => `<ui-text variant="${v}">Text</ui-text>`).join('')}<ui-text>Default</ui-text></div>`);
    const L = token(wrap, '--type-leading');
    VARIANTS.forEach((v, i) => {
      const el = wrap.children[i], cs = getComputedStyle(el);
      near(parseFloat(cs.fontSize), token(wrap, SIZE[v]), `${f}px ${v}: its size is the role's`);
      near(parseFloat(cs.lineHeight), token(wrap, SIZE[v]) + L, `${f}px ${v}: its line is its size plus the leading`);
      eq([cs.display, cs.marginTop], ['block', '0px'], `${f}px ${v}: a block with no margin`);
    });
    eq(getComputedStyle(wrap.lastElementChild).fontSize, getComputedStyle(wrap.children[0]).fontSize, `${f}px: no variant is body`);
  }
});

await test('ui-text: the caption is muted, title and up are strong, the others take the page\'s colour; title and up are semibold', async () => {
  const wrap = await mount(`<div class="scope" style="font-size:14px;color:rgb(1, 2, 3)">${VARIANTS.map((v) => `<ui-text variant="${v}">Text</ui-text>`).join('')}</div>`);
  const probe = document.createElement('i'); probe.style.color = 'var(--color-muted)'; wrap.append(probe);
  const muted = getComputedStyle(probe).color; probe.style.color = 'var(--color-strong)'; const strong = getComputedStyle(probe).color; probe.remove();
  const colours = VARIANTS.map((_, i) => getComputedStyle(wrap.children[i]).color);
  eq(colours, VARIANTS.map((v) => v === 'caption' ? muted : ['title', 'subheading', 'heading', 'display'].includes(v) ? strong : 'rgb(1, 2, 3)'), 'only the caption and the heading variants change the colour');
  eq(VARIANTS.map((_, i) => getComputedStyle(wrap.children[i]).fontWeight), ['400', '400', '400', '600', '600', '600', '600'], 'weights');
});

await test('ui-text: the text stays as written, no Markdown, no role, no tab stop; a property changes a variant', async () => {
  const el = await mount(`<ui-text>**bold** and <a href="#x">a link</a></ui-text>`);
  eq([el.textContent, el.children.length, el.firstElementChild === null, el.getAttribute('role'), el.hasAttribute('tabindex')], ['**bold** and a link', 1, false, null, false], 'text and its own link, untouched; no role, no stop');
  el.setAttribute('variant', 'display');
  eq(getComputedStyle(el).fontWeight, '600', 'a change of variant is drawn at once');
  el.hidden = true;
  eq(getComputedStyle(el).display, 'none', 'hidden is hidden');
  // mount() replaces the stage, so the page's own property is read on a fresh mount, after the element above is done with.
  const sized = await mount(`<ui-text variant="heading" style="--text-heading-size:40px">Big</ui-text>`);
  eq(getComputedStyle(sized).fontSize, '40px', 'a page sets a variant\'s size by its property');
});
