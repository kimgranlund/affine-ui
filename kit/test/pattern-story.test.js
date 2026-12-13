// Tests of the story pattern (kit/patterns/story). Lane L4 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';
import { settled } from '../core/signals.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/story/story.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('story.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const LONG = 'A line of text that is long enough to need more than one measure of width to hold on one line, and so it wraps. '.repeat(12);
const markup = (f, width = '100%', extra = '', code = 'const h = (f) => 4 * f - 26;') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><section class="story" id="s" aria-label="Test" style="width:${width}">`
  + `<p data-part="lede" id="lede">${LONG}</p><p data-part="figure" id="fig">A caption.</p><p data-part="formula" id="fm">H = 4F - 26</p><pre data-part="code" id="code" tabindex="0" aria-label="Code">${code}</pre></section></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (id) => $(id).getBoundingClientRect();
const css = (id) => getComputedStyle($(id));
const mono = (w) => { const i = document.createElement('i'); i.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; w.append(i); const f = getComputedStyle(i).fontFamily; i.remove(); return f; };

for (const f of [10, 14, 22]) {
  await test(`pattern story at ${f}px: parts are one --levels-surface-padding apart, the lede at --type-title and at most one --layout-measure, the figure muted at --type-label`, async () => {
    await mount(markup(f, '3000px'));
    const w = $('w'), pad = token(w, '--levels-surface-padding');
    for (const [a, b] of [['lede', 'fig'], ['fig', 'fm'], ['fm', 'code']]) near(box(b).top - box(a).bottom, pad, `${a} to ${b}`);
    near(parseFloat(css('lede').fontSize), token(w, '--type-title'), 'lede size');
    near(box('lede').width, token(w, '--layout-measure'), 'the lede is one measure wide in a wider story');
    $('s').style.width = `${token(w, '--layout-measure') / 2}px`;
    near(box('lede').width, token(w, '--layout-measure') / 2, 'the lede fits a narrower story');
    near(parseFloat(css('fig').fontSize), token(w, '--type-label'), 'figure size');
    eq(css('fig').color, role(w, '--color-muted'), 'figure colour (quiet: structure)');
    eq(css('s').boxShadow, 'none', 'no shadow');
  });

  await test(`pattern story at ${f}px: the formula is mono at --type-heading, padded one --levels-surface-padding, with one --control-border rule of --color-accent at its start only`, async () => {
    await mount(markup(f, '900px'));
    const w = $('w'), pad = token(w, '--levels-surface-padding'), s = css('fm');
    near(parseFloat(s.fontSize), token(w, '--type-heading'), 'size');
    eq(s.fontFamily, mono(w), 'face');
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) near(parseFloat(s[`padding${side}`]), pad, `padding ${side}`);
    near(parseFloat(s.borderLeftWidth), token(w, '--control-border'), 'rule width'); eq([s.borderLeftStyle, s.borderLeftColor], ['solid', role(w, '--color-accent')], 'rule');
    eq([s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth], ['0px', '0px', '0px'], 'no other rule');
  });

  await test(`pattern story at ${f}px: the code is on the over-1 rung, ruled --color-edge, --radius-surface, padded one --levels-surface-padding, mono at --type-label, and scrolls sideways`, async () => {
    await mount(markup(f, '300px', '', `<span id="wide" style="display:inline-block;width:900px">a wide line</span>`));
    const w = $('w'), s = css('code'), pad = token(w, '--levels-surface-padding');
    eq([s.backgroundColor, s.borderTopColor, s.fontFamily, s.overflowX, s.whiteSpace], [role(w, '--color-over-1'), role(w, '--color-edge'), mono(w), 'auto', 'pre'], 'colours, face, overflow');
    near(parseFloat(s.borderTopWidth), token(w, '--control-border'), 'border'); near(parseFloat(s.borderTopLeftRadius), token(w, '--radius-surface'), 'radius'); near(parseFloat(s.fontSize), token(w, '--type-label'), 'size');
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) near(parseFloat(s[`padding${side}`]), pad, `padding ${side}`);
    eq([$('code').scrollWidth > $('code').clientWidth, box('code').right <= box('s').right + 0.02, document.documentElement.scrollWidth <= document.documentElement.clientWidth], [true, true, true], 'it scrolls inside itself and not the page');
  });

  await test(`pattern story at ${f}px: a control flush at the start of the code, and of the formula, keeps its focus ring: the scroll box does not clip it`, async () => {
    await mount(markup(f, '300px'));
    const ring = 4; // a 2px ring at a 2px offset
    for (const id of ['code', 'fm']) {
      $(id).innerHTML = '<ui-button id="c" style="outline:2px solid;outline-offset:2px">Go</ui-button> then more text to the end';
      await settled();
      const c = $('c').getBoundingClientRect(), clip = box(id), cs = css(id);
      const inner = { left: clip.left + parseFloat(cs.borderLeftWidth), top: clip.top + parseFloat(cs.borderTopWidth) };
      eq([c.left - ring >= inner.left - 0.02, c.top - ring >= inner.top - 0.02], [true, true], `${id}: the ring's start and top edges are inside the scroll box (control ${c.left},${c.top}; box ${inner.left},${inner.top})`);
    }
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern story in ${scheme}: over-1, edge, accent rule, quiet figure`, async () => {
    await mount(markup(14, '900px', `color-scheme:${scheme}`));
    const w = $('w'), own = css('code').backgroundColor;
    eq([css('code').backgroundColor, css('code').borderTopColor, css('fm').borderLeftColor, css('fig').color],
      [role(w, '--color-over-1'), role(w, '--color-edge'), role(w, '--color-accent'), role(w, '--color-muted')], 'colours');
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-over-1') !== own, true, 'the other scheme has another over-1 rung, so this one was read in its own scheme');
  });
}

await test('pattern story: hidden hides the story and each part, and takes no space', async () => {
  await mount(markup(14, '900px'));
  for (const id of ['lede', 'fig', 'fm', 'code']) {
    $(id).hidden = true;
    eq([css(id).display, box(id).height], ['none', 0], `${id} hidden`);
    $(id).hidden = false;
  }
  const before = box('code').top;
  $('fig').hidden = true;
  eq(box('code').top < before, true, 'a hidden part leaves no space');
  $('fig').hidden = false;
  $('s').hidden = true;
  eq([css('s').display, box('s').height], ['none', 0], 'a hidden story');
});

await test('pattern story: a public --pattern-story-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '900px', '--pattern-story-gap:11px;--pattern-story-lede-measure:200px;--pattern-story-figure-fg:rgb(1, 2, 3);--pattern-story-formula-rule-color:rgb(4, 5, 6);--pattern-story-formula-padding:3px;--pattern-story-code-bg:rgb(7, 8, 9);--pattern-story-code-padding:6px;--pattern-story-code-radius:9px;--pattern-story-code-border-color:rgb(10, 11, 12)'));
  near(box('fig').top - box('lede').bottom, 11, 'gap'); near(box('lede').width, 200, 'measure');
  eq([css('fig').color, css('fm').borderLeftColor, css('fm').paddingTop, css('code').backgroundColor, css('code').paddingTop, css('code').borderTopLeftRadius, css('code').borderTopColor], ['rgb(1, 2, 3)', 'rgb(4, 5, 6)', '3px', 'rgb(7, 8, 9)', '6px', '9px', 'rgb(10, 11, 12)'], 'properties');
});

// Without the token files, at 16px, each part has the box it has with them: a part with its own font size writes its fallbacks over that size.
const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../patterns/story/story.css'].map((h) => `<link rel="stylesheet" href="${new URL(h, import.meta.url).href}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><section class="story" id="s" style="width:1000px"><p data-part="lede" id="lede" style="font-family:monospace">${LONG}</p><p data-part="figure" id="fig">c</p><p data-part="formula" id="fm">H</p><pre data-part="code" id="code">x</pre></section></div>` });
  f.style.cssText = 'width:1100px;height:900px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  const one = (id, names) => { const s = w.getComputedStyle(d.getElementById(id)); return names.map((n) => s[n]); };
  return { lede: [d.getElementById('lede').getBoundingClientRect().width, ...one('lede', ['fontSize'])], fig: one('fig', ['fontSize']), fm: one('fm', ['fontSize', 'paddingTop', 'paddingLeft', 'borderLeftWidth']),
    code: one('code', ['fontSize', 'paddingTop', 'paddingRight', 'borderTopLeftRadius', 'borderTopWidth']), gap: d.getElementById('fig').getBoundingClientRect().top - d.getElementById('lede').getBoundingClientRect().bottom };
};
await test('pattern story: without the token files, at 16px, the measure, the formula and code padding, the radius and the gap equal those with them', async () => {
  const a = await frameOf(true); stage.replaceChildren();
  const b = await frameOf(false);
  eq(b.fm, a.fm, 'formula'); eq(b.code, a.code, 'code'); eq(b.lede, a.lede, 'lede'); eq(b.gap, a.gap, 'gap');
  near(a.lede[0], 704, 'the measure at 16px');
});

// L-011: a sample holds a code part and its Copy button, a pair holds two sides.
const sampleMarkup = (width) => `<div class="scope" id="w" style="font-size:14px"><section class="story" data-ruled id="s" aria-label="Test" style="width:${width}px"><div data-part="sample" id="sm"><pre data-part="code" id="code" tabindex="0" aria-label="Code">a line of code</pre><button data-part="copy" id="cp">Copy</button></div></section></div>`;
await test('pattern story: a sample keeps its Copy button inside the code box, in its top end corner, and is at most one measure wide', async () => {
  await mount(sampleMarkup(1200));
  const w = $('w'), c = box('cp'), p = box('code');
  eq([c.left >= p.left - 0.02, c.right <= p.right + 0.02, c.top >= p.top - 0.02, c.bottom <= p.bottom + 0.02], [true, true, true, true], `Copy ${c.left}..${c.right} x ${c.top}..${c.bottom} lies inside the code ${p.left}..${p.right} x ${p.top}..${p.bottom}`);
  eq([c.top - p.top <= p.bottom - c.bottom, p.right - c.right <= c.left - p.left], [true, true], 'in the top end corner');
  near(box('sm').width, token(w, '--layout-measure'), 'a sample is one measure wide in a wider story');
  near(parseFloat(getComputedStyle($('code'), '::before').height), token(w, '--control-height') + token(w, '--control-margin'), 'the room kept for the button at the first line is one control and one margin tall');
  near(c.top - p.top, token(w, '--control-border') + token(w, '--control-margin'), 'Copy sits one margin under the code\'s rule');
  near(p.right - c.right, token(w, '--control-margin'), 'and one margin in from its end edge');
  $('s').style.width = '300px';
  near(box('sm').width, 300, 'a sample fits a narrower story');
  eq($('code').scrollWidth <= $('code').clientWidth + 0.02, true, 'the ruled code wraps, it does not scroll');
});
const pairMarkup = (width) => `<div class="scope" id="w" style="font-size:14px"><section class="story" data-ruled id="s" aria-label="Test" style="width:${width}px"><div data-part="pair" id="pair"><div data-part="side" id="one"><p data-part="figure" id="f1">Do not</p><div data-part="sample"><pre data-part="code" id="c1" tabindex="0" aria-label="One">one</pre></div></div><div data-part="side" id="two"><p data-part="figure">Do</p><div data-part="sample"><pre data-part="code" id="c2" tabindex="0" aria-label="Two">two</pre></div></div></div></section></div>`;
await test('pattern story: a pair is two halves side by side while each half is at least a sidebar wide, else one under the other, with no rule between a label and its code', async () => {
  await mount(pairMarkup(1000));
  const w = $('w'), least = token(w, '--layout-sidebar-width'), inset = token(w, '--page-inset');
  eq([box('one').top, box('two').left], [box('two').top, box('one').right], 'side by side where a half is wider than the least');
  near(box('one').width, 500, 'a half'); near(box('f1').left - box('one').left, inset, 'the label is one inset in');
  eq([css('c1').borderTopWidth, css('c1').paddingTop], ['0px', '0px'], 'no rule between the label and its code');
  $('s').style.width = `${2 * least - 2}px`;
  eq([box('two').left, box('two').top > box('one').bottom - 0.02], [box('one').left, true], 'one under the other where a half is under the least');
  $('s').style.width = `${2 * least}px`;
  eq(box('one').top, box('two').top, 'side by side at exactly twice the least');
});

stage.replaceChildren();
