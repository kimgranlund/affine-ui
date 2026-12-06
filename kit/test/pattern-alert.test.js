// Tests of the alert pattern (kit/patterns/alert) and of the alert dialog, the dialog pattern's second example. Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { openDialog } from '../core/dialog.js';
import { settled } from '../core/signals.js';
import { eq, test, mount, press, task } from './harness.js';

for (const name of ['alert', 'dialog']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../patterns/${name}/${name}.css`, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${name}.css did not load`)), { once: true });
    document.head.append(link);
  });
}

const markup = (f, { scheme = 'light', wrap = '', tone = '' } = {}) => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><div id="a" class="alert" role="status"${tone ? ` data-tone="${tone}"` : ''}>`
  + '<ui-icon id="i" data-part="icon" name="info"></ui-icon><div id="b" data-part="body"><h3 id="h" data-part="heading">Saved</h3><p id="d" data-part="description">Your changes are in.</p></div></div></div>';
const $ = (id) => document.getElementById(id);
/** A token's length in px where `at` is: a probe of it as a width. */
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
/** A colour as it computes inside `at`, so the scope's colour-scheme counts. */
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern alert at ${f}px: padding --surface-padding from the outer edge, the icon 2F square, the alert's padding before the body, radius --surface-radius, heading --text-title / --line-title / 600, description right under it`, async () => {
    await mount(markup(f));
    const scope = $('a').parentElement, box = $('a').getBoundingClientRect(), r = (id) => $(id).getBoundingClientRect(), st = getComputedStyle($('a')), hs = getComputedStyle($('h'));
    near(r('i').left - box.left, token(scope, '--surface-padding'), 'icon from the left outer edge');
    near(r('i').top - box.top, token(scope, '--surface-padding'), 'icon from the top outer edge');
    near(r('b').left - r('i').right, token(scope, '--surface-padding') - token(scope, '--border'), 'icon to body: the padding inside the border');
    near(box.bottom - r('d').bottom, token(scope, '--surface-padding'), 'description from the bottom outer edge');
    near(parseFloat(st.borderTopLeftRadius), token(scope, '--surface-radius'), 'radius');
    near(parseFloat(st.borderTopWidth), token(scope, '--border'), 'border width');
    near(r('d').top, r('h').bottom, 'description right under the heading');
    near(parseFloat(hs.fontSize), token(scope, '--text-title'), 'heading size');
    near(parseFloat(hs.lineHeight), token(scope, '--line-title'), 'heading line height');
    eq(hs.fontWeight, '600', 'heading weight');
    near(r('i').width, 2 * token(scope, '--icon-sm'), 'icon box: 2F');
    near(r('i').height, 2 * token(scope, '--icon-sm'), 'icon box height');
    near($('i').querySelector('svg')?.getBoundingClientRect().width ?? r('i').width, r('i').width, 'the glyph fills its box');
  });
}

await test('pattern alert: neutral colours, and each data-tone (critical, warning, success, information) its own status role on the border, the icon and the heading, in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, { scheme }));
    const scope = $('a').parentElement, st = getComputedStyle($('a'));
    eq([st.backgroundColor, st.borderTopColor, st.color, getComputedStyle($('d')).color], [colorIn(scope, 'var(--color-over-1)'), colorIn(scope, 'var(--color-line)'), colorIn(scope, 'var(--color-ink)'), colorIn(scope, 'var(--color-muted)')], `${scheme}: over-1, line, ink, muted`);
    seen.push(st.backgroundColor + getComputedStyle($('d')).color);
    eq(getComputedStyle($('h')).color, colorIn(scope, 'var(--color-strong)'), `${scheme}: a neutral alert's heading is the strong text role (D113)`);
    const tones = ['critical', 'warning', 'success', 'information'], drawn = [];
    for (const tone of tones) {
      await mount(markup(14, { scheme, tone }));
      const role = colorIn($('a').parentElement, `var(--color-${tone})`), muted = colorIn($('a').parentElement, 'var(--color-muted)');
      eq([getComputedStyle($('a')).borderTopColor, getComputedStyle($('i')).color, getComputedStyle($('h')).color, getComputedStyle($('d')).color, getComputedStyle($('a')).backgroundColor],
        [role, role, role, muted, colorIn($('a').parentElement, 'var(--color-over-1)')], `${scheme}, ${tone}: the role on the edge, the icon and the heading; the description muted, the ground over-1`);
      drawn.push(role);
    }
    eq(new Set(drawn).size, tones.length, `${scheme}: the four tones are four colours`);
    await mount(markup(14, { scheme, tone: 'bad' }));
    eq(getComputedStyle($('a')).borderTopColor, colorIn($('a').parentElement, 'var(--color-line)'), `${scheme}: data-tone="bad" is no tone (the role is critical): the neutral edge`);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern alert: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, { wrap: '--pattern-alert-bg: rgb(1, 2, 3); --pattern-alert-border-color: rgb(4, 5, 6); --pattern-alert-radius: 5px; --pattern-alert-heading-font-weight: 300; --pattern-alert-description-fg: rgb(7, 8, 9)' }));
  const st = getComputedStyle($('a'));
  eq([st.backgroundColor, st.borderTopColor, st.borderTopLeftRadius, getComputedStyle($('h')).fontWeight, getComputedStyle($('d')).color], ['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '5px', '300', 'rgb(7, 8, 9)'], 'set properties');
});

await test('alert dialog: role="alertdialog" opens modal with focus on the safe action (Cancel), and Escape resolves ""', async () => {
  await mount('<div class="scope" style="font-size:14px"><button id="opener">Open</button><dialog class="dialog" id="ad" role="alertdialog" aria-labelledby="ah" aria-describedby="ads"><h2 data-part="heading" id="ah">Delete the file?</h2>'
    + '<p data-part="description" id="ads">It cannot be undone.</p><form method="dialog" data-part="actions"><ui-button type="submit" value="cancel" id="no" autofocus>Cancel</ui-button><ui-button type="submit" variant="primary" value="ok" id="ok">Delete</ui-button></form></dialog></div>');
  const d = $('ad'), done = openDialog(d);
  await settled();
  await task();
  eq([d.open, d.matches(':modal'), d.getAttribute('role')], [true, true, 'alertdialog'], 'open, modal, role');
  eq(document.activeElement?.id, 'no', 'focus on Cancel');
  await press('Escape');
  eq(await done, '', 'Escape resolves ""');
});
