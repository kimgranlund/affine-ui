// Tests of the count pattern (kit/patterns/count). Lane L4 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount, until } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/count/count.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('count.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><span class="count" id="n">7</span> <span class="count" id="v">12345</span></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };

for (const f of [10, 14, 22]) {
  await test(`pattern count at ${f}px: --small-nested-height tall, a pill of half that radius, --control-margin at each side, --type-label in the mono face with tabular figures, a --control-border edge`, async () => {
    await mount(markup(f));
    const w = $('w'), probe = document.createElement('i'); probe.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; w.append(probe);
    const mono = getComputedStyle(probe).fontFamily; probe.remove();
    for (const id of ['n', 'v']) {
      const el = $(id), s = getComputedStyle(el);
      near(el.getBoundingClientRect().height, token(w, '--small-nested-height'), `${id} height`);
      near(parseFloat(s.borderTopLeftRadius), token(w, '--small-nested-height') / 2, `${id} radius is half its height`);
      eq(s.fontVariantNumeric, 'tabular-nums', `${id} tabular figures`);
      near(parseFloat(s.paddingLeft), token(w, '--control-margin'), `${id} padding left`);
      near(parseFloat(s.paddingRight), token(w, '--control-margin'), `${id} padding right`);
      near(parseFloat(s.fontSize), token(w, '--type-label'), `${id} font size`);
      near(parseFloat(s.borderTopWidth), token(w, '--control-border'), `${id} border`);
      eq([s.borderTopStyle, s.fontFamily, s.boxShadow], ['solid', mono, 'none'], `${id} style, face and shadow`);
    }
    near(parseFloat(getComputedStyle($('n')).minWidth), token(w, '--small-nested-height'), 'at least as wide as it is tall');
    eq($('n').getBoundingClientRect().width >= token(w, '--small-nested-height') - 0.02, true, 'one digit is at least a circle');
    eq($('v').getBoundingClientRect().width > token(w, '--small-nested-height'), true, 'five digits are wider than tall');
  });

  await test(`pattern count at ${f}px: a line that holds one is exactly as tall as a plain line, and the count sits in the middle of it`, async () => {
    await mount(`<div class="scope" id="w" style="font-size:${f}px"><p id="p" style="margin:0;line-height:var(--type-line-body)">Plain text</p><p id="q" style="margin:0;line-height:var(--type-line-body)">Some text <span class="count" id="e">9</span> after</p></div>`);
    const w = $('w'), plain = $('p').getBoundingClientRect(), line = $('q').getBoundingClientRect(), e = $('e').getBoundingClientRect();
    near(plain.height, token(w, '--type-line-body'), 'plain line');
    near(line.height, plain.height, 'line with count');
    near(e.top - line.top, line.bottom - e.bottom, 'count centred in its line');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern count in ${scheme}: muted on no fill, an --color-edge border`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w'), s = getComputedStyle($('n'));
    eq([s.color, s.borderTopColor, s.backgroundColor], [role(w, '--color-muted'), role(w, '--color-edge'), 'rgba(0, 0, 0, 0)'], 'text, edge, fill');
    const own = s.borderTopColor;
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-edge') !== own, true, 'the other scheme has another edge, so this one was read in its own scheme');
  });
}

await test('pattern count: hidden takes no space, and a hidden count leaves its line as tall as before', async () => {
  await mount(markup(14));
  $('n').hidden = true;
  eq([getComputedStyle($('n')).display, $('n').getBoundingClientRect().height], ['none', 0], 'hidden');
});

await test('pattern count: a public --pattern-count-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-count-height:40px;--pattern-count-bg:rgb(1, 2, 3);--pattern-count-fg:rgb(4, 5, 6);--pattern-count-border-color:rgb(7, 8, 9);--pattern-count-padding-inline:17px'));
  const s = getComputedStyle($('n'));
  eq([$('n').getBoundingClientRect().height, s.backgroundColor, s.color, s.borderTopColor, s.paddingLeft], [40, 'rgb(1, 2, 3)', 'rgb(4, 5, 6)', 'rgb(7, 8, 9)', '17px'], 'properties');
});


await test('pattern count: a height set on it, taller or shorter than a line, leaves its line as tall as a plain line', async () => {
  for (const h of ['8px', '60px']) {
    await mount(`<div class="scope" id="w" style="font-size:14px;--pattern-count-height:${h}"><p id="p" style="margin:0;line-height:var(--type-line-body)">Plain text</p><p id="q" style="margin:0;line-height:var(--type-line-body)">Some text <span class="count" id="e">9</span> after</p></div>`);
    near($('q').getBoundingClientRect().height, $('p').getBoundingClientRect().height, `a line with a ${h} count`);
    near($('e').getBoundingClientRect().height, parseFloat(h), 'the height was taken');
  }
});

// Without the token files, at 16px, a count is as it is with them.
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../patterns/count/count.css'].map((h) => `<link rel="stylesheet" href="${new URL(h, import.meta.url).href}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><p id="p" style="margin:0;line-height:24px">Some <span class="count" id="e">9</span> after</p></div>` });
  f.style.cssText = 'width:400px;height:100px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  // Read once the frame's own viewport has its 400px and has painted twice: a WebKit batch under load once read the line wrapped to three in a frame not yet laid out (L-410).
  await until(() => f.contentDocument?.documentElement.clientWidth === 400, 2000);
  await new Promise((r) => f.contentWindow.requestAnimationFrame(() => f.contentWindow.requestAnimationFrame(r)));
  const d = f.contentDocument, e = d.getElementById('e'), s = f.contentWindow.getComputedStyle(e);
  return [e.getBoundingClientRect().height, d.getElementById('p').getBoundingClientRect().height, s.paddingLeft, s.borderTopLeftRadius, s.fontSize, s.marginTop];
};
await test('pattern count: without the token files, at 16px, its height, padding, radius, size and margin equal those with them, and its line stays 24px', async () => {
  const a = await frameOf(true); stage.replaceChildren();
  const b = await frameOf(false);
  eq(b, a, 'count boxes');
  near(a[1], 24, 'line');
});

stage.replaceChildren();
