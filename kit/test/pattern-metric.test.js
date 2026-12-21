// Tests of the metric pattern (kit/patterns/metric, D219). A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/metric/metric.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('metric.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '', width = '') => `<div class="scope" id="w" style="font-size:${f}px;${width}${extra}"><dl class="metric" id="m"><div id="g1"><dt id="l1">Passes</dt><dd id="v1">11,345</dd></div><div id="g2"><dt>Failed</dt><dd id="v2">0</dd></div><div id="g3"><dt>Took</dt><dd>4 min</dd></div></dl></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern metric at ${f}px: each label --type-label on a --type-line-label line above its figure, the figure --type-heading on its own line, --type-heading plus --type-leading (L-465), with tabular figures, the groups --levels-group-gap apart`, async () => {
    await mount(markup(f));
    const w = $('w'), l = $('l1'), v = $('v1'), ls = getComputedStyle(l), vs = getComputedStyle(v);
    near(parseFloat(ls.fontSize), token(w, '--type-label'), 'label size');
    near(l.getBoundingClientRect().height, token(w, '--type-line-label'), 'label line');
    near(parseFloat(vs.fontSize), token(w, '--type-heading'), 'figure size');
    near(v.getBoundingClientRect().height, token(w, '--type-heading') + token(w, '--type-leading'), 'figure line: its size plus the leading');
    eq(vs.fontVariantNumeric, 'tabular-nums', 'tabular figures');
    near(v.getBoundingClientRect().top, l.getBoundingClientRect().bottom, 'the figure sits right under its label');
    eq([ls.marginLeft, vs.marginLeft, vs.marginInlineStart], ['0px', '0px', '0px'], 'no indent of a dd');
    near($('g2').getBoundingClientRect().left - $('g1').getBoundingClientRect().right, token(w, '--levels-group-gap'), 'the gap between two groups');
    near($('g2').getBoundingClientRect().top, $('g1').getBoundingClientRect().top, 'the groups share a row');
  });
}

await test('pattern metric: in a narrow box the groups wrap, a --levels-field-gap between rows', async () => {
  await mount(markup(14, '', 'width:90px;'));
  const w = $('w'), a = $('g1').getBoundingClientRect(), b = $('g2').getBoundingClientRect();
  eq(b.top > a.top, true, 'the second group is on a row of its own');
  near(b.top - a.bottom, token(w, '--levels-field-gap'), 'the row gap');
});

for (const scheme of ['light', 'dark']) {
  await test(`pattern metric in ${scheme}: the label muted, the figure ink`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w');
    eq([getComputedStyle($('l1')).color, getComputedStyle($('v1')).color], [role(w, '--color-muted'), role(w, '--color-ink')], 'label and figure colours');
  });
}

await test('pattern metric: a public --pattern-metric-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-metric-gap:40px;--pattern-metric-value-fg:rgb(1, 2, 3);--pattern-metric-label-font-size:20px'));
  near($('g2').getBoundingClientRect().left - $('g1').getBoundingClientRect().right, 40, 'gap');
  eq([getComputedStyle($('v1')).color, getComputedStyle($('l1')).fontSize], ['rgb(1, 2, 3)', '20px'], 'figure colour and label size');
});

await test('pattern metric: hidden takes no space, a hidden group too', async () => {
  await mount(markup(14));
  $('g2').hidden = true;
  eq(getComputedStyle($('g2')).display, 'none', 'a hidden group');
  $('m').hidden = true;
  eq([getComputedStyle($('m')).display, $('m').getBoundingClientRect().height], ['none', 0], 'a hidden metric');
});
