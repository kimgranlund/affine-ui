// Tests of the form pattern (kit/patterns/form). Lane L9, recipes-rest, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only.
import { eq, test, mount, near, token } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/form/form.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('form.css did not load')), { once: true });
  document.head.append(link);
});

const markup = (f, scheme = 'light', wrap = '') => `<div class="scope" style="font-size:${f}px;color-scheme:${scheme};${wrap}"><form id="a" class="form" aria-label="Sign in">`
  + '<ui-field id="f1" label="Email"><ui-input name="email" type="email"></ui-input></ui-field><ui-field id="f2" label="Name"><ui-input name="name"></ui-input></ui-field>'
  + '<p id="e" data-part="error" role="alert">Fix the email.</p><div id="x" data-part="actions"><ui-button id="b1" type="submit" variant="primary">Save</ui-button><ui-button id="b2" type="button">Cancel</ui-button></div></form></div>';
const $ = (id) => document.getElementById(id);
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };

for (const f of [10, 14, 22]) {
  await test(`pattern form at ${f}px: fields, the error and the actions --levels-group-gap apart in one column, the actions --control-row-gap apart`, async () => {
    await mount(markup(f));
    const scope = $('a').parentElement, r = (id) => $(id).getBoundingClientRect(), g = token(scope, '--levels-group-gap');
    near(r('f2').top - r('f1').bottom, g, 'field to field');
    near(r('e').top - r('f2').bottom, g, 'field to error');
    near(r('x').top - r('e').bottom, g, 'error to actions');
    near(r('b2').left - r('b1').right, token(scope, '--control-row-gap'), 'actions gap');
    near(r('f1').left, r('a').left, 'fields start at the form edge');
    eq(getComputedStyle($('a')).display, 'flex', 'a column');
  });
}

await test('pattern form: the error summary is the critical colour in both colour schemes', async () => {
  const seen = [];
  for (const scheme of ['light', 'dark']) {
    await mount(markup(14, scheme));
    const scope = $('a').parentElement;
    eq(getComputedStyle($('e')).color, colorIn(scope, 'var(--color-critical)'), `${scheme}: critical`);
    seen.push(getComputedStyle($('e')).color);
  }
  eq(seen[0] !== seen[1], true, 'light and dark differ');
});

await test('pattern form: a public property set on an ancestor reaches it', async () => {
  await mount(markup(14, 'light', '--pattern-form-gap: 30px; --pattern-form-actions-gap: 20px; --pattern-form-error-fg: rgb(1, 2, 3)'));
  const r = (id) => $(id).getBoundingClientRect();
  near(r('f2').top - r('f1').bottom, 30, 'gap');
  near(r('b2').left - r('b1').right, 20, 'actions gap');
  eq(getComputedStyle($('e')).color, 'rgb(1, 2, 3)', 'error colour');
});

for (const f of [10, 14, 22]) {
  await test(`pattern form at ${f}px: data-width="narrow" is three quarters of the measure wide at most, at the start edge, and as wide as a narrower parent; without it the form fills its parent`, async () => {
    const most = 33 * f;
    for (const dir of ['ltr', 'rtl']) for (const box of ['display:block', 'display:flex;flex-direction:column', 'display:grid']) for (const wide of [most * 2, most - 40]) {
      await mount(markup(f, 'light', `${box};width:${wide}px`).replace('<div ', `<div dir="${dir}" `));
      const form = $('a'), r = () => form.getBoundingClientRect(), p = form.parentElement.getBoundingClientRect(), at = `${dir}, ${box}, ${wide}px`;
      near(r().width, wide, `${at}: with no data-width it fills`);
      form.setAttribute('data-width', 'narrow');
      near(token(form.parentElement, '--layout-measure') * 3 / 4, most, 'three quarters of the measure is 33F');
      near(r().width, Math.min(most, wide), `${at}: narrow`);
      near(dir === 'ltr' ? r().left - p.left : p.right - r().right, 0, `${at}: at the start edge`);
      near($('f1').getBoundingClientRect().width, r().width, `${at}: the fields fill it`);
      eq(form.scrollWidth <= form.clientWidth, true, `${at}: nothing runs out of it`);
    }
  });
}

await test('pattern form: --pattern-form-narrow-max-width on an ancestor sets a narrow form\'s width, and a form that is not narrow does not read it', async () => {
  await mount(markup(14, 'light', 'width:600px;--pattern-form-narrow-max-width:250px'));
  near($('a').getBoundingClientRect().width, 600, 'not narrow');
  $('a').setAttribute('data-width', 'narrow');
  near($('a').getBoundingClientRect().width, 250, 'narrow');
});
