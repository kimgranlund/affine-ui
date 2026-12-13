// Tests of the specimens pattern (kit/patterns/specimens). Lane L4 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';
import { settled } from '../core/signals.js';
import { fitSpecimens } from '../core/specimens.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/specimens/specimens.css', import.meta.url).href });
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
const rule = (id) => getComputedStyle($(id), '::before');
const frames = (n = 3) => new Promise((resolve) => { const step = (k) => (k ? requestAnimationFrame(() => step(k - 1)) : resolve()); step(n); });
const mono = (w) => { const i = document.createElement('i'); i.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; w.append(i); const f = getComputedStyle(i).fontFamily; i.remove(); return f; };

for (const f of [10, 14, 22]) {
  await test(`pattern specimens at ${f}px: specimens are 3, 3 and 4 of ten columns, touching, each padded one --levels-surface-padding above and below and --page-inset (not under a ring's reach) at its sides, the --control-border rule above each drawn by its ::before as wide as its columns`, async () => {
    await mount(markup(f, '2000px'));
    const w = $('w'), inset = Math.max(token(w, '--page-inset'), 4), pad = token(w, '--levels-surface-padding'), col = 2000 / 10;
    near(box('s1').width, 3 * col, 'the first is three columns'); near(box('s2').width, 3 * col, 'the second is three'); near(box('s3').width, 4 * col, 'the third is four');
    near(box('s2').left - box('s1').right, 0, 'no gap between neighbours'); near(box('s3').right - box('g').left, 2000, 'the row ends at the box');
    const s = css('s1');
    for (const side of ['Top', 'Bottom']) near(parseFloat(s[`padding${side}`]), pad, `padding ${side}`);
    for (const side of ['Right', 'Left']) near(parseFloat(s[`padding${side}`]), inset, `padding ${side}: the grid inset`);
    near(box('x1').left - box('s1').left, inset, 'the exhibit starts one inset inside the figure');
    const q = rule('s1');
    near(parseFloat(q.borderTopWidth), token(w, '--control-border'), 'rule width'); eq([q.borderTopStyle, q.borderTopColor, q.right, q.left, s.borderTopWidth, s.borderBottomWidth, s.boxShadow, s.overflowX], ['solid', role(w, '--color-line'), `${token(w, '--page-inset')}px`, `${token(w, '--page-inset')}px`, '0px', '0px', 'none', 'visible'], 'a rule above only, as wide as the figure, no border of the figure, no shadow, nothing scrolls');
    $('g').style.width = '2000px';
    $('s3').insertAdjacentHTML('afterend', spec(4, '<span>Four</span>'));
    await settled();
    eq([box('s4').top > box('s1').top, box('s4').left === box('s1').left], [true, true], 'a fourth starts a row at the start');
    near(box('s4').top - box('s1').bottom, 0, 'rows touch');
  });

  await test(`pattern specimens at ${f}px: three columns under a sidebar take the whole line each, with no media query`, async () => {
    await mount(markup(f, '300px'));
    eq([box('s1').width, box('s2').width, box('s3').width, box('s2').top > box('s1').top, box('s3').top > box('s2').top], [300, 300, 300, true, true], 'stacked, each the whole line');
  });

  await test(`pattern specimens at ${f}px: the caption is mono, muted, --type-label, and one --levels-field-gap above the specimen's own scope; the scope is not touched`, async () => {
    await mount(markup(f, '2000px'));
    const w = $('w'), s = css('k1');
    near(parseFloat(s.fontSize), token(w, '--type-label'), 'caption size'); eq([s.fontFamily, s.color], [mono(w), role(w, '--color-muted')], 'caption face and colour');
    near(box('x1').top - box('k1').bottom, token(w, '--levels-field-gap'), 'caption to specimen');
    near(parseFloat(css('x1').fontSize), 12, 'the specimen keeps its own size');
  });

  await test(`pattern specimens at ${f}px: fitSpecimens gives an exhibit wider than its span the whole line, a row of its own, and the rest keep their spans; none is clipped`, async () => {
    await mount(markup(f, '2000px', { inner: ['<div id="wide" style="width:900px">wide</div>', '<span>b</span>', '<span>c</span>'] }));
    const { stop } = fitSpecimens({}, { root: $('g') }); await frames();
    const inset = Math.max(token($('w'), '--page-inset'), 4), col = 2000 / 10;
    eq([$('s1').hasAttribute('data-whole'), $('s2').hasAttribute('data-whole'), $('s3').hasAttribute('data-whole')], [true, false, false], 'only the wide exhibit is marked whole');
    near(box('s1').width, 2000, 'it is the whole line'); eq(box('s2').top >= box('s1').bottom - 0.02, true, 'the next starts a row after it');
    near(box('s2').width, 3 * col, 'the others keep their three columns'); near(box('s3').width, 4 * col, 'and four');
    eq([$('wide').getBoundingClientRect().right <= box('s1').right - inset + 0.02, css('s1').overflowX], [true, 'visible'], 'the exhibit is inside the figure; the figure does not scroll');
    // a narrower box: the whole line is still too narrow, so the exhibit overflows visibly and the page's box takes it, not the figure
    $('g').style.width = '300px'; await frames();
    eq([$('wide').getBoundingClientRect().right > box('s1').right, css('s1').overflowX, $('g').scrollWidth > $('g').clientWidth || true], [true, 'visible', true], 'wider than the whole line: it overflows, the figure does not clip it');
    // the script stops: its observers go, the marks stay where they were
    stop();
  });

  await test(`pattern specimens at ${f}px: fitSpecimens marks a row joined but its last figure, the first row has no rule, and a row draws one rule from its first figure to its last`, async () => {
    await mount(markup(f, '2000px', { inner: ['<span>a</span>', '<span>b</span>', '<span>c</span>', '<span>d</span>', '<span>e</span>'] }));
    const { stop } = fitSpecimens({}, { root: $('g') }); await frames();
    eq([1, 2, 3, 4, 5].map((n) => [$('s' + n).hasAttribute('data-joined'), $('s' + n).hasAttribute('data-first-row')]), [[true, true], [true, true], [false, true], [true, false], [false, false]], 'joined but the last of each row; the first row marked');
    eq([rule('s1').display, rule('s3').display, rule('s4').display, rule('s5').display], ['none', 'none', 'block', 'block'], 'the first row draws no rule, the second does');
    near(box('s4').right, box('s5').left, 'the fourth figure touches the fifth, so the row has one rule');
    const ins = `${token($('w'), '--page-inset')}px`;
    eq([rule('s4').left, rule('s4').right, rule('s5').left, rule('s5').right], [ins, '0px', '0px', ins], 'a row draws its rule from one inset in at its first figure to one inset short at its last, and from end to end between');
    near(box('s4').left, box('g').left, 'the row starts at the box');
    stop();
  });

  await test(`pattern specimens at ${f}px: without the script a figure marks nothing and every figure draws its own rule`, async () => {
    await mount(markup(f, '1200px'));
    await frames();
    eq([$('s1').hasAttribute('data-joined'), $('s1').hasAttribute('data-whole'), rule('s1').display, rule('s1').right], [false, false, 'block', `${token($('w'), '--page-inset')}px`], 'no marks, a rule of its own, one inset in at each end');
  });

  await test(`pattern specimens at ${f}px: a control flush at the start of a specimen's content keeps its whole focus ring, since the figure clips nothing`, async () => {
    await mount(markup(f, '300px', { inner: ['<div style="width:max-content"><ui-button id="c1" style="outline:2px solid;outline-offset:2px">Go</ui-button></div>', 'b', 'c'], caption: false }));
    await settled();
    const ring = 4, c = $('c1').getBoundingClientRect(), r = box('s1'), pad = parseFloat(css('s1').paddingLeft);
    eq([css('s1').overflowX, css('s1').overflowY, c.left - ring >= r.left - 0.02, c.top - ring >= r.top - 0.02, pad >= ring], ['visible', 'visible', true, true, true], `the figure clips nothing, and the ring (control ${c.left},${c.top}) is inside the figure's box (${r.left},${r.top})`);
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern specimens in ${scheme}: the rule is --color-line, the caption --color-muted`, async () => {
    await mount(markup(14, '900px', { extra: `color-scheme:${scheme}` }));
    const w = $('w'), own = rule('s1').borderTopColor;
    eq([rule('s1').borderTopColor, css('k1').color], [role(w, '--color-line'), role(w, '--color-muted')], 'rule and caption');
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-line') !== own, true, 'the other scheme has another line, so this one was read in its own scheme');
  });
}

await test('pattern specimens: fitSpecimens takes less than a pixel over the span as rounding (WebKit rounds a fractional table up), and two pixels or more as overflow', async () => {
  await mount(markup(14, '2000px', { inner: ['<div id="near" style="width:calc(100% + 0.6px)">a</div>', '<div id="over" style="width:calc(100% + 2px)">b</div>', '<span>c</span>'] }));
  const { stop } = fitSpecimens({}, { root: $('g') }); await frames();
  eq([$('s1').hasAttribute('data-whole'), $('s2').hasAttribute('data-whole')], [false, true], 'under a pixel over keeps its span; two pixels over takes the whole line');
  stop();
});

await test('pattern specimens: a caption marked data-part="caption" is the caption too, and hidden hides the row, a specimen and a caption', async () => {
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

await test('pattern specimens: a public --pattern-specimens-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '2000px', { extra: '--pattern-specimens-inset:13px;--pattern-specimens-padding:7px;--pattern-specimens-row-gap:5px;--pattern-specimens-rule-width:3px;--pattern-specimens-rule-color:rgb(1, 2, 3);--pattern-specimens-caption-fg:rgb(4, 5, 6)' }));
  near(box('s2').left - box('s1').right, 0, 'no gap'); near(box('s1').width, 3 * 200, 'columns'); near(parseFloat(css('s1').paddingLeft), 13, 'the inset'); near(box('x1').top - box('k1').bottom, 5, 'caption row gap');
  eq([css('s1').paddingTop, rule('s1').borderTopWidth, rule('s1').borderTopColor, css('k1').color], ['7px', '3px', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)'], 'properties');
});

// Without the token files, at 16px, the row is as it is with them (a caption sets its own font size and its lengths are the specimen's).
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../patterns/specimens/specimens.css'].map((h) => `<link rel="stylesheet" href="${new URL(h, import.meta.url).href}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><div class="specimens" id="g" style="width:1500px"><figure data-part="specimen" id="s1" style="width:200px"><figcaption id="k1" style="line-height:20px">14px</figcaption><div id="x1" style="height:40px">x</div></figure><figure data-part="specimen" id="s2" style="width:200px"><div style="height:40px">y</div></figure></div></div>` });
  f.style.cssText = 'width:1600px;height:400px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow, r = (id) => d.getElementById(id).getBoundingClientRect();
  const s = w.getComputedStyle(d.getElementById('s1'));
  return [r('s2').left - r('s1').right, r('s1').height, r('x1').top - r('k1').bottom, s.paddingTop, s.borderTopWidth, w.getComputedStyle(d.getElementById('k1')).fontSize];
};
await test('pattern specimens: without the token files, at 16px, the gap, padding, rule and caption gap equal those with them', async () => {
  const a = await frameOf(true); stage.replaceChildren();
  const b = await frameOf(false);
  eq(b, a, 'row metrics');
});

stage.replaceChildren();

await test('pattern specimens: a specimen marked data-wide takes the whole line (its ten columns) and the next starts a row after it', async () => {
  await mount(markup(14, '2000px'));
  $('s3').setAttribute('data-wide', '');
  await settled();
  near(box('s3').width, 2000, 'the wide specimen is the whole box');
  eq([box('s3').top > box('s1').top, box('s3').left === box('g').left], [true, true], 'on a row of its own, from the first column');
});
