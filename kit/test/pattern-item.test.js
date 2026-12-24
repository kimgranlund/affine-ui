// Tests of the item pattern (kit/patterns/item). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount } from './harness.js';
import '../components/button/button.define.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/item/item.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('item.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, { scheme = 'light', wrap = '', description = true } = {}) => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><div id="a" class="item"><ui-icon id="m" data-part="media" name="file"></ui-icon>`
  + `<div id="c" data-part="content"><span id="t" data-part="title">Report.pdf</span>${description ? '<p id="d" data-part="description">2 pages, edited today</p>' : ''}</div>`
  + '<div id="x" data-part="actions"><ui-icon id="b1" name="download"></ui-icon></div></div></div>';
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern item at ${f}px: one line is --control-height tall, --control-text-edge from the edge to the media, media --control-gutter before the content, radius --radius-control, description --type-label / --type-line-label`, async () => {
    await mount(markup(f, { description: false }));
    const scope = $('a').parentElement, box = $('a').getBoundingClientRect(), r = (id) => $(id).getBoundingClientRect();
    near(box.height, token(scope, '--control-height'), 'one line height');
    near(r('m').left - box.left, token(scope, '--control-text-edge'), 'edge to media');
    near(r('c').left - r('m').right, token(scope, '--control-gutter'), 'media to content');
    near(box.right - r('x').right, token(scope, '--control-text-edge'), 'actions to the right edge');
    near(parseFloat(getComputedStyle($('a')).borderTopLeftRadius), token(scope, '--radius-control'), 'radius');
    near(parseFloat(getComputedStyle($('a')).borderTopWidth), token(scope, '--control-border'), 'border width');
    eq(getComputedStyle($('t')).fontWeight, '600', 'title weight');
    await mount(markup(f));
    const ds = getComputedStyle($('d'));
    near(parseFloat(ds.fontSize), token($('a').parentElement, '--type-label'), 'description size');
    near(parseFloat(ds.lineHeight), token($('a').parentElement, '--type-line-label'), 'description line height');
    near($('a').getBoundingClientRect().height - $('t').getBoundingClientRect().height - $('d').getBoundingClientRect().height, 2 * token($('a').parentElement, '--control-margin'), 'two lines: the outer edge to each text block is --control-margin');
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern item at ${f}px: a sm button in the actions keeps a one-line row one control tall; a button beside a title and a description adds nothing`, async () => {
    const button = (size) => `<ui-button id="b1"${size} aria-label="Download"><ui-icon name="download"></ui-icon></ui-button>`;
    const put = async (size, description) => { await mount(markup(f, { description }).replace('<ui-icon id="b1" name="download"></ui-icon>', button(size))); return $('a').getBoundingClientRect().height; };
    const one = await put(' size="sm"', false), H = token($('a').parentElement, '--control-height');
    near(one, H, 'one line, a sm button');
    const a = $('a').getBoundingClientRect(), b = $('b1').getBoundingClientRect();
    near(b.top - a.top, a.bottom - b.bottom, 'the button is centred');
    near(await put('', false), H + 2 * token($('a').parentElement, '--control-margin'), 'one line, a md button: a control and a margin each side');
    const two = await put('', true);
    await mount(markup(f));
    near(two, $('a').getBoundingClientRect().height, 'two lines: a md button');
  });
}

await test('pattern item: over-1, no line on the page (D245), ink and muted in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, { scheme }));
    const scope = $('a').parentElement, st = getComputedStyle($('a'));
    eq([st.backgroundColor, st.borderTopColor, st.color, getComputedStyle($('d')).color], [colorIn(scope, 'var(--color-over-1)'), 'rgba(0, 0, 0, 0)', colorIn(scope, 'var(--color-ink)'), colorIn(scope, 'var(--color-muted)')], `${scheme}: over-1, a clear border, ink, muted`);
    seen.push(st.backgroundColor + st.color);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern item: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, { wrap: '--pattern-item-bg: rgb(1, 2, 3); --pattern-item-gap: 20px; --pattern-item-radius: 5px; --pattern-item-description-fg: rgb(4, 5, 6); --pattern-item-title-font-weight: 300' }));
  near($('c').getBoundingClientRect().left - $('m').getBoundingClientRect().right, 20, 'gap');
  eq([getComputedStyle($('a')).backgroundColor, getComputedStyle($('a')).borderTopLeftRadius, getComputedStyle($('d')).color, getComputedStyle($('t')).fontWeight], ['rgb(1, 2, 3)', '5px', 'rgb(4, 5, 6)', '300'], 'set properties');
});
