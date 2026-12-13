// Tests of the badge pattern (kit/patterns/badge). Lane L8, recipes-pages, of docs/loops/parity/plan.md.
// A test loads its own CSS. Every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/badge/badge.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('badge.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><span class="badge" id="n">Stable</span> <span class="badge" id="a" data-tone="accent">New</span> <span class="badge" id="x" data-tone="critical">Failed</span> <span class="badge" id="wn" data-tone="warning">Expiring</span> <span class="badge" id="sc" data-tone="success">Passed</span> <span class="badge" id="in" data-tone="information">Beta</span> <span class="badge" id="c">12</span></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern badge at ${f}px: --small-nested-height tall, --control-margin at each side, the control radius at most half its height, --type-label, a --control-border edge; a count is as tall as a word`, async () => {
    await mount(markup(f));
    const w = $('w');
    for (const id of ['n', 'a', 'x', 'wn', 'sc', 'in', 'c']) {
      const el = $(id), s = getComputedStyle(el);
      near(el.getBoundingClientRect().height, token(w, '--small-nested-height'), `${id} height`);
      near(parseFloat(s.paddingLeft), token(w, '--control-margin'), `${id} padding left`);
      near(parseFloat(s.paddingRight), token(w, '--control-margin'), `${id} padding right`);
      near(parseFloat(s.borderTopLeftRadius), Math.min(token(w, '--radius-control'), token(w, '--small-nested-height') / 2), `${id} radius: a control's, at most half the height`);
      near(parseFloat(s.fontSize), token(w, '--type-label'), `${id} font size`);
      near(parseFloat(s.borderTopWidth), token(w, '--control-border'), `${id} border`);
    }
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern badge at ${f}px: a line that holds one is exactly as tall as a plain line, and it sits in the middle of that line`, async () => {
    await mount(`<div class="scope" id="w" style="font-size:${f}px"><p id="p" style="margin:0;line-height:var(--type-line-body)">Plain text</p><p id="q" style="margin:0;line-height:var(--type-line-body)">Some text <span class="badge" id="e">Esc</span> after</p></div>`);
    const w = $('w'), plain = $('p').getBoundingClientRect(), line = $('q').getBoundingClientRect(), e = $('e').getBoundingClientRect();
    near(plain.height, token(w, '--type-line-body'), 'plain line');
    near(line.height, plain.height, 'line with badge');
    near(e.top - line.top, line.bottom - e.bottom, 'badge centred in its line');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern badge in ${scheme}: neutral track and ink, accent tint and ink with an accent edge, each status tone its role on over-1 with an edge of that role`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w'), s = (id) => { const c = getComputedStyle($(id)); return [c.backgroundColor, c.color, c.borderTopColor]; };
    const want = {
      n: ['--color-track', '--color-ink', '--color-line'],
      a: ['--color-tint', '--color-ink', '--color-accent'],
      x: ['--color-over-1', '--color-critical', '--color-critical'],
      wn: ['--color-over-1', '--color-warning', '--color-warning'],
      sc: ['--color-over-1', '--color-success', '--color-success'],
      in: ['--color-over-1', '--color-information', '--color-information'],
    };
    for (const id of Object.keys(want)) eq(s(id), want[id].map((r) => role(w, r)), `${id}: background, text, edge`);
    eq(new Set(['x', 'wn', 'sc', 'in'].map((id) => s(id)[1])).size, 4, 'the four status tones are four colours');
    const own = s('a')[0];
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-tint') !== own, true, 'the other scheme has another tint, so this one was read in its own scheme');
  });
}

await test('pattern badge: a public --pattern-badge-* property on an ancestor reaches it, a tone one only its tone', async () => {
  await mount(markup(14, '--pattern-badge-bg:rgb(1, 2, 3);--pattern-badge-height:40px;--pattern-badge-accent-bg:rgb(4, 5, 6)'));
  eq([getComputedStyle($('n')).backgroundColor, $('n').getBoundingClientRect().height, getComputedStyle($('a')).backgroundColor, getComputedStyle($('x')).backgroundColor],
    ['rgb(1, 2, 3)', 40, 'rgb(4, 5, 6)', role($('w'), '--color-over-1')], 'properties');
});

stage.replaceChildren();
