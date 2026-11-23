// Tests of the specimens recipe (kit/recipes/specimens). Lane L4 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';
import { settled } from '../core/signals.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../recipes/specimens/specimens.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('specimens.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const spec = (n, inner, caption = true) => `<figure data-part="specimen" id="s${n}">${caption ? `<figcaption id="k${n}">${14 * n}px</figcaption>` : ''}<div class="scope" id="x${n}" style="font-size:12px">${inner}</div></figure>`;
const markup = (f, width, { extra = '', inner = ['<span id="i1">One</span>', '<span id="i2">Two</span>', '<span id="i3">Three</span>'], caption = true } = {}) => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><div class="specimens" id="g" style="width:${width}">${inner.map((x, i) => spec(i + 1, x, caption)).join('')}</div></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (id) => $(id).getBoundingClientRect();
const css = (id) => getComputedStyle($(id));
const mono = (w) => { const i = document.createElement('i'); i.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; w.append(i); const f = getComputedStyle(i).fontFamily; i.remove(); return f; };

for (const f of [10, 14, 22]) {
  await test(`recipe specimens at ${f}px: specimens are 3, 3 and 4 of ten columns, a gutter apart, each padded one --surface-padding under a --border rule as wide as its columns`, async () => {
    await mount(markup(f, '2000px'));
    const w = $('w'), g = token(w, '--grid-gutter'), pad = token(w, '--surface-padding'), col = (2000 - 9 * g) / 10;
    near(box('s1').width, 3 * col + 2 * g, 'the first is three columns'); near(box('s2').width, 3 * col + 2 * g, 'the second is three'); near(box('s3').width, 4 * col + 3 * g, 'the third is four');
    near(box('s2').left - box('s1').right, g, 'gap between neighbours'); near(box('s3').right - box('g').left, 2000, 'the row ends at the box');
    const s = css('s1');
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) near(parseFloat(s[`padding${side}`]), pad, `padding ${side}`);
    near(parseFloat(s.borderTopWidth), token(w, '--border'), 'rule width'); eq([s.borderTopStyle, s.borderTopColor, s.borderLeftWidth, s.borderBottomWidth, s.boxShadow], ['solid', role(w, '--color-line'), '0px', '0px', 'none'], 'rule above only, no shadow');
    $('g').style.width = '2000px';
    $('s3').insertAdjacentHTML('afterend', spec(4, '<span>Four</span>'));
    await settled();
    eq([box('s4').top > box('s1').top, box('s4').left === box('s1').left], [true, true], 'a fourth starts a row at the start');
    near(box('s4').top - box('s1').bottom, 0, 'rows touch');
  });

  await test(`recipe specimens at ${f}px: three columns under a sidebar take the whole line each, with no media query`, async () => {
    await mount(markup(f, '300px'));
    eq([box('s1').width, box('s2').width, box('s3').width, box('s2').top > box('s1').top, box('s3').top > box('s2').top], [300, 300, 300, true, true], 'stacked, each the whole line');
  });

  await test(`recipe specimens at ${f}px: the caption is mono, muted, --text-label, and one --field-gap above the specimen's own scope; the scope is not touched`, async () => {
    await mount(markup(f, '2000px'));
    const w = $('w'), s = css('k1');
    near(parseFloat(s.fontSize), token(w, '--text-label'), 'caption size'); eq([s.fontFamily, s.color], [mono(w), role(w, '--color-muted')], 'caption face and colour');
    near(box('x1').top - box('k1').bottom, token(w, '--field-gap'), 'caption to specimen');
    near(parseFloat(css('x1').fontSize), 12, 'the specimen keeps its own size');
  });

  await test(`recipe specimens at ${f}px: a specimen wider than the screen scrolls inside itself and neither it nor the page overflows`, async () => {
    await mount(markup(f, '100%', { inner: ['<div id="wide" style="width:900px">wide</div>', 'b', 'c'] }));
    $('w').style.width = '380px';
    await new Promise((r) => requestAnimationFrame(r));
    eq([css('s1').overflowX, $('s1').scrollWidth > $('s1').clientWidth, box('s1').right <= box('g').right + 0.02, $('g').scrollWidth <= $('g').clientWidth, document.documentElement.scrollWidth <= document.documentElement.clientWidth],
      ['auto', true, true, true, true], 'scrolls inside itself, inside the row, the page does not scroll');
  });

  await test(`recipe specimens at ${f}px: a control flush at the start and at the end of a specimen's content keeps its whole focus ring`, async () => {
    await mount(markup(f, '300px', { inner: ['<div style="width:max-content"><ui-button id="c1" style="outline:2px solid;outline-offset:2px">Go</ui-button> <span style="display:inline-block;width:500px"></span> <ui-button id="c2" style="outline:2px solid;outline-offset:2px">End</ui-button></div>', 'b', 'c'], caption: false }));
    await settled();
    const ring = 4, clip = () => { const r = box('s1'), s = css('s1'); return { left: r.left + parseFloat(s.borderLeftWidth), top: r.top + parseFloat(s.borderTopWidth), right: r.right - parseFloat(s.borderRightWidth), bottom: r.bottom - parseFloat(s.borderBottomWidth) }; };
    let c = $('c1').getBoundingClientRect(), k = clip();
    eq([c.left - ring >= k.left - 0.02, c.top - ring >= k.top - 0.02, c.bottom + ring <= k.bottom + 0.02], [true, true, true], `start: the ring's edges are inside the scroll box (control ${c.left},${c.top}; box ${k.left},${k.top})`);
    $('s1').scrollLeft = $('s1').scrollWidth;
    c = $('c2').getBoundingClientRect(); k = clip();
    eq(c.right + ring <= k.right + 0.02, true, `end: scrolled to the end, the ring's end edge is inside the scroll box (control ${c.right}; box ${k.right})`);
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`recipe specimens in ${scheme}: the rule is --color-line, the caption --color-muted`, async () => {
    await mount(markup(14, '900px', { extra: `color-scheme:${scheme}` }));
    const w = $('w'), own = css('s1').borderTopColor;
    eq([css('s1').borderTopColor, css('k1').color], [role(w, '--color-line'), role(w, '--color-muted')], 'rule and caption');
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-line') !== own, true, 'the other scheme has another line, so this one was read in its own scheme');
  });
}

await test('recipe specimens: a caption marked data-part="caption" is the caption too, and hidden hides the row, a specimen and a caption', async () => {
  await mount(markup(14, '900px'));
  $('k1').replaceWith(Object.assign(document.createElement('p'), { id: 'k1', textContent: 'p caption' }));
  $('k1').dataset.part = 'caption';
  eq([css('k1').fontFamily, css('k1').color], [mono($('w')), role($('w'), '--color-muted')], 'a data-part caption');
  for (const id of ['k2', 's2']) {
    $(id).hidden = true;
    eq([css(id).display, box(id).height], ['none', 0], `${id} hidden`);
    $(id).hidden = false;
  }
  const before = box('s3').left;
  $('s2').hidden = true;
  eq(box('s3').left < before, true, 'a hidden specimen leaves no space');
  $('s2').hidden = false;
  $('g').hidden = true;
  eq([css('g').display, box('g').height], ['none', 0], 'a hidden row');
});

await test('recipe specimens: a public --recipe-specimens-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '2000px', { extra: '--recipe-specimens-gutter:13px;--recipe-specimens-padding:7px;--recipe-specimens-row-gap:5px;--recipe-specimens-rule-width:3px;--recipe-specimens-rule-color:rgb(1, 2, 3);--recipe-specimens-caption-fg:rgb(4, 5, 6)' }));
  near(box('s2').left - box('s1').right, 13, 'gap'); near(box('s1').width, 3 * ((2000 - 9 * 13) / 10) + 2 * 13, 'columns'); near(box('x1').top - box('k1').bottom, 5, 'caption row gap');
  eq([css('s1').paddingTop, css('s1').borderTopWidth, css('s1').borderTopColor, css('k1').color], ['7px', '3px', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)'], 'properties');
});

// Without the token files, at 16px, the row is as it is with them (a caption sets its own font size and its lengths are the specimen's).
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../recipes/specimens/specimens.css'].map((h) => `<link rel="stylesheet" href="${new URL(h, import.meta.url).href}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><div class="specimens" id="g" style="width:1500px"><figure data-part="specimen" id="s1" style="width:200px"><figcaption id="k1" style="line-height:20px">14px</figcaption><div id="x1" style="height:40px">x</div></figure><figure data-part="specimen" id="s2" style="width:200px"><div style="height:40px">y</div></figure></div></div>` });
  f.style.cssText = 'width:1600px;height:400px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow, r = (id) => d.getElementById(id).getBoundingClientRect();
  const s = w.getComputedStyle(d.getElementById('s1'));
  return [r('s2').left - r('s1').right, r('s1').height, r('x1').top - r('k1').bottom, s.paddingTop, s.borderTopWidth, w.getComputedStyle(d.getElementById('k1')).fontSize];
};
await test('recipe specimens: without the token files, at 16px, the gap, padding, rule and caption gap equal those with them', async () => {
  const a = await frameOf(true); stage.replaceChildren();
  const b = await frameOf(false);
  eq(b, a, 'row metrics');
});

stage.replaceChildren();

await test('recipe specimens: a specimen marked data-wide takes the whole line (its ten columns) and the next starts a row after it', async () => {
  await mount(markup(14, '2000px'));
  $('s3').setAttribute('data-wide', '');
  await settled();
  near(box('s3').width, 2000, 'the wide specimen is the whole box');
  eq([box('s3').top > box('s1').top, box('s3').left === box('g').left], [true, true], 'on a row of its own, from the first column');
});
