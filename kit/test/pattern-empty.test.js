// Tests of the empty pattern (kit/patterns/empty). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount, stage } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/empty/empty.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('empty.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, scheme = 'light', wrap = '') => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><div id="a" class="empty"><div data-part="head"><h3 id="h" data-part="heading">No builds yet</h3>`
  + '<p id="d" data-part="description">Builds you start appear here.</p></div><div id="x" data-part="actions"><ui-button id="b1" variant="primary">Start a build</ui-button><ui-button id="b2">Import</ui-button></div></div></div>';
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern empty at ${f}px: padding --levels-dialog-padding from the outer edge, the description under the heading, the actions --levels-surface-padding below and --control-row-gap apart, centred, radius --radius-surface`, async () => {
    await mount(markup(f));
    const scope = $('a').parentElement, box = $('a').getBoundingClientRect(), r = (id) => $(id).getBoundingClientRect(), st = getComputedStyle($('a')), hs = getComputedStyle($('h'));
    near(r('h').top - box.top, token(scope, '--levels-dialog-padding'), 'heading from the top outer edge');
    near(box.bottom - r('x').bottom, token(scope, '--levels-dialog-padding'), 'actions from the bottom outer edge');
    near(r('d').top, r('h').bottom, 'description right under the heading');
    near(r('x').top - r('d').bottom, token(scope, '--levels-surface-padding'), 'description to actions');
    near(r('b2').left - r('b1').right, token(scope, '--control-row-gap'), 'actions gap');
    near((r('h').left + r('h').right) / 2, (box.left + box.right) / 2, 'heading centred');
    near((r('x').left + r('x').right) / 2, (box.left + box.right) / 2, 'actions centred');
    near(parseFloat(st.borderTopLeftRadius), token(scope, '--radius-surface'), 'radius');
    near(parseFloat(st.borderTopWidth), token(scope, '--control-border'), 'border width');
    eq(st.borderTopStyle, 'dashed', 'dashed');
    near(parseFloat(hs.fontSize), token(scope, '--type-title'), 'heading size');
    near(parseFloat(hs.lineHeight), token(scope, '--type-line-title'), 'heading line height');
    eq(hs.fontWeight, '600', 'heading weight');
    // The media: one gap above the head, the gap of the box (D51), not one resolved on the heading's own text size.
    $('a').insertAdjacentHTML('afterbegin', '<ui-icon id="m" data-part="media" name="tray"></ui-icon>');
    await mount(stage.innerHTML);
    near($('h').getBoundingClientRect().top - $('m').getBoundingClientRect().bottom, token($('a').parentElement, '--levels-surface-padding'), 'media to head');
  });
}

await test('pattern empty: over-1, line, ink and muted in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, scheme));
    const scope = $('a').parentElement, st = getComputedStyle($('a'));
    eq([st.backgroundColor, st.borderTopColor, st.color, getComputedStyle($('d')).color], [colorIn(scope, 'var(--color-over-1)'), colorIn(scope, 'var(--color-line)'), colorIn(scope, 'var(--color-ink)'), colorIn(scope, 'var(--color-muted)')], `${scheme}: over-1, line, ink, muted`);
    seen.push(st.backgroundColor + st.color);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern empty: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, 'light', '--pattern-empty-bg: rgb(1, 2, 3); --pattern-empty-radius: 5px; --pattern-empty-actions-gap: 20px; --pattern-empty-description-fg: rgb(4, 5, 6); --pattern-empty-padding: 30px'));
  const r = (id) => $(id).getBoundingClientRect();
  near(r('b2').left - r('b1').right, 20, 'actions gap');
  near(r('h').top - r('a').top, 31, 'padding 30 plus the 1px border');
  eq([getComputedStyle($('a')).backgroundColor, getComputedStyle($('a')).borderTopLeftRadius, getComputedStyle($('d')).color], ['rgb(1, 2, 3)', '5px', 'rgb(4, 5, 6)'], 'set properties');
});
