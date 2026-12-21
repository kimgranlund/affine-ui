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
  await test(`pattern alert at ${f}px: padding --levels-surface-padding from the outer edge, the icon 2F square, --control-text-edge (2M, D116) before the body, radius --radius-surface, heading --type-title / --type-line-title / 600, description right under it`, async () => {
    await mount(markup(f));
    const scope = $('a').parentElement, box = $('a').getBoundingClientRect(), r = (id) => $(id).getBoundingClientRect(), st = getComputedStyle($('a')), hs = getComputedStyle($('h'));
    near(r('i').left - box.left, token(scope, '--levels-surface-padding'), 'icon from the left outer edge');
    near(r('i').top - box.top, token(scope, '--levels-surface-padding') + (token(scope, '--type-line-title') - r('i').height) / 2, 'icon from the top outer edge: the padding, moved by the offset (L-338)');
    near(r('b').left - r('i').right, token(scope, '--control-text-edge'), 'icon to body: 2M (D116)');
    near(box.bottom - r('d').bottom, token(scope, '--levels-surface-padding'), 'description from the bottom outer edge');
    near(parseFloat(st.borderTopLeftRadius), token(scope, '--radius-surface'), 'radius');
    near(parseFloat(st.borderTopWidth), token(scope, '--control-border'), 'border width');
    near(r('d').top, r('h').bottom, 'description right under the heading');
    near(parseFloat(hs.fontSize), token(scope, '--type-title'), 'heading size');
    near(parseFloat(hs.lineHeight), token(scope, '--type-line-title'), 'heading line height');
    eq(hs.fontWeight, '600', 'heading weight');
    near(r('i').width, 2 * token(scope, '--control-icon-sm'), 'icon box: 2F');
    near(r('i').height, 2 * token(scope, '--control-icon-sm'), 'icon box height');
    near($('i').querySelector('svg')?.getBoundingClientRect().width ?? r('i').width, r('i').width, 'the glyph fills its box');
  });
}


// Measured before the actions part existed (L-329): width, height, icon top, body, heading and description heights, body bottom, from the alert's outer top.
// L-338 moved the icon's top by -3 (12, 20, 36 became 9, 17, 33); no other box changed.
const PINNED = { 10: [400, 50, 9, 26, 14, 12, 38], 14: [560, 82, 17, 42, 22, 20, 62], 22: [880, 146, 33, 74, 38, 36, 110] };
const withActions = (f, { hidden = false, wrap = '' } = {}) => `<div class="scope" style="font-size:${f}px;width:${40 * f}px;${wrap}"><div id="a" class="alert" role="alert" data-tone="critical">`
  + '<ui-icon id="i" data-part="icon" name="info"></ui-icon><div id="b" data-part="body"><h3 id="h" data-part="heading">Not saved</h3><p id="d" data-part="description">The server did not answer.</p>'
  + `<div id="x" data-part="actions"${hidden ? ' hidden' : ''}><ui-button id="b1" size="sm">Retry</ui-button><ui-button id="b2" size="sm" variant="quiet">Dismiss</ui-button></div></div></div></div>`;

for (const f of [10, 14, 22]) {
  await test(`pattern alert at ${f}px: the actions part's top is the description's bottom plus --control-row-gap, its buttons one --control-row-gap apart, and the alert keeps the padding below it`, async () => {
    await mount(withActions(f));
    const scope = $('a').parentElement, gap = token(scope, '--control-row-gap'), r = (id) => $(id).getBoundingClientRect();
    near(r('x').top, r('d').bottom + gap, 'actions top: the description bottom plus the row gap');
    near(r('b2').left, r('b1').right + gap, 'the buttons one row gap apart');
    near(r('b1').top, r('b2').top, 'the buttons on one row');
    near(r('a').bottom - r('x').bottom, token(scope, '--levels-surface-padding'), 'the actions are the last box: the padding below them');
    near(r('x').bottom, r('b').bottom, 'the body ends with the actions');
    await mount(withActions(f, { wrap: '--pattern-alert-actions-gap: 7px' }));
    near($('x').getBoundingClientRect().top, $('d').getBoundingClientRect().bottom + 7, 'the public property sets the space above the row');
    near($('b2').getBoundingClientRect().left, $('b1').getBoundingClientRect().right + 7, 'and between the buttons');
  });

  await test(`pattern alert at ${f}px: in a narrow alert the actions row wraps: the second button under the first, one --control-row-gap below, and the part holds both (L-351)`, async () => {
    await mount(withActions(f));
    const room = $('b').getBoundingClientRect().width - ($('b2').getBoundingClientRect().right - $('b1').getBoundingClientRect().left); // the body's width beyond the one row
    await mount(withActions(f).replace(`width:${40 * f}px`, `width:${40 * f - room - 1}px`)); // one pixel too narrow for the buttons side by side
    const scope = $('a').parentElement, gap = token(scope, '--control-row-gap'), r = (id) => $(id).getBoundingClientRect();
    near(r('b2').left, r('b1').left, 'the second button starts where the first does');
    near(r('b2').top, r('b1').bottom + gap, 'one row gap under the first');
    near(r('x').bottom, r('b2').bottom, 'the part ends with the wrapped row');
    near(r('x').top, r('b1').top, 'and starts with the first');
    if (!(r('b2').right <= r('b').right + 0.02)) throw new Error('the wrapped button stays inside the body');
  });

  await test(`pattern alert at ${f}px: a hidden actions part is display none with height 0, and the alert is as tall as with none`, async () => {
    await mount(withActions(f, { hidden: true }));
    const hiddenH = $('a').getBoundingClientRect().height;
    eq([getComputedStyle($('x')).display, $('x').getBoundingClientRect().height], ['none', 0], 'hidden part');
    await mount(withActions(f).replace(/<div id="x"[\s\S]*?<\/div>(?=<\/div><\/div><\/div>)/, ''));
    eq($('x'), null, 'the part is gone');
    near(hiddenH, $('a').getBoundingClientRect().height, 'a hidden actions part adds no height');
  });

  await test(`pattern alert at ${f}px: with no actions part every box is as before (pinned)`, async () => {
    await mount(markup(f, { wrap: `width:${40 * f}px` }));
    const b = $('a').getBoundingClientRect(), r = (id) => $(id).getBoundingClientRect();
    const got = [b.width, b.height, r('i').top - b.top, r('b').height, r('h').height, r('d').height, r('b').bottom - b.top];
    eq(got.map((n) => +n.toFixed(4)), PINNED[f], 'alert, icon, body, heading, description boxes');
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern alert at ${f}px: the icon's centre is on the centre of the heading's first line, and with no heading on the description's; the height does not grow by the offset (L-338)`, async () => {
    await mount(markup(f, { wrap: `width:${40 * f}px` }));
    const scope = $('a').parentElement, c = (id) => { const b = $(id).getBoundingClientRect(); return (b.top + b.bottom) / 2; };
    const off = (token(scope, '--type-line-title') - 2 * token(scope, '--control-icon-sm')) / 2, h0 = $('a').getBoundingClientRect().height;
    near(c('i'), $('h').getBoundingClientRect().top + token(scope, '--type-line-title') / 2, 'icon centre on the heading line centre');
    eq(off < 0, true, 'the offset is negative here');
    near($('i').getBoundingClientRect().top, $('b').getBoundingClientRect().top + off, 'icon top: the body top plus the offset');
    eq(parseFloat(getComputedStyle($('a')).paddingTop) + off > 0, true, 'the icon stays inside the alert');
    await mount(markup(f, { wrap: `width:${40 * f}px` }).replace(/<h3[\s\S]*?<\/h3>/, ''));
    eq($('h'), null, 'no heading');
    const dl = parseFloat(getComputedStyle($('d')).lineHeight), db = $('d').getBoundingClientRect();
    near(c('i'), db.top + dl / 2, 'no heading: icon centre on the description first line centre');
    await mount(markup(f, { wrap: `width:${40 * f}px;--pattern-alert-icon-offset: 0px` }));
    near($('i').getBoundingClientRect().top, $('b').getBoundingClientRect().top, 'the public property sets the offset');
    near($('a').getBoundingClientRect().height, h0, 'the height is the same whatever the offset');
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
