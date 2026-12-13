// Tests of the kbd pattern (kit/patterns/kbd). Lane L8, recipes-pages, of docs/loops/parity/plan.md.
// A test loads its own CSS. Every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/kbd/kbd.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('kbd.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><kbd class="kbd" id="k">Esc</kbd> <kbd class="kbd" id="j">K</kbd></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern kbd at ${f}px: --small-nested-height tall, --control-margin at each side, the control radius at most half its height, --type-label, a --control-border edge`, async () => {
    await mount(markup(f));
    const w = $('w');
    for (const id of ['k', 'j']) {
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
  await test(`pattern kbd at ${f}px: a line that holds one is exactly as tall as a plain line, and it sits in the middle of that line`, async () => {
    await mount(`<div class="scope" id="w" style="font-size:${f}px"><p id="p" style="margin:0;line-height:var(--type-line-body)">Plain text</p><p id="q" style="margin:0;line-height:var(--type-line-body)">Some text <kbd class="kbd" id="e">Esc</kbd> after</p></div>`);
    const w = $('w'), plain = $('p').getBoundingClientRect(), line = $('q').getBoundingClientRect(), e = $('e').getBoundingClientRect();
    near(plain.height, token(w, '--type-line-body'), 'plain line');
    near(line.height, plain.height, 'line with kbd');
    near(e.top - line.top, line.bottom - e.bottom, 'kbd centred in its line');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern kbd in ${scheme}: over-1 ground, line edge, muted text`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w'), c = getComputedStyle($('k'));
    const got = [c.backgroundColor, c.borderTopColor, c.color];
    eq(got, ['--color-over-1', '--color-line', '--color-muted'].map((r) => role(w, r)), 'background, edge, text');
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-over-1') !== got[0], true, 'the other scheme has another over-1 rung, so this one was read in its own scheme');
  });
}

await test('pattern kbd: a public --pattern-kbd-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-kbd-bg:rgb(1, 2, 3);--pattern-kbd-padding-inline:20px;--pattern-kbd-border-color:rgb(4, 5, 6)'));
  const c = getComputedStyle($('k'));
  eq([c.backgroundColor, c.paddingLeft, c.borderTopColor], ['rgb(1, 2, 3)', '20px', 'rgb(4, 5, 6)'], 'properties');
});

stage.replaceChildren();
