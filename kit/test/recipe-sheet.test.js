// Tests of the sheet recipe (kit/recipes/sheet). Lane L3 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';
import { settled } from '../core/signals.js';

await new Promise((resolve, reject) => {
  const own = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../recipes/sheet/sheet.css', import.meta.url).href });
  own.addEventListener('load', resolve, { once: true });
  own.addEventListener('error', () => reject(new Error('sheet.css did not load')), { once: true });
  document.head.append(own);
});

const $ = (id) => document.getElementById(id);
const part = (n, body) => `<section data-part="part" id="p${n}"><h3 data-part="label" id="l${n}">Part ${n}</h3><div data-part="body" id="b${n}">${body}</div></section>`;
const markup = (f, width, { extra = '', wide = false } = {}) => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><article class="sheet" id="s" aria-label="Test" style="width:${width}">`
  + '<div data-part="head" id="h"><h2>Title</h2><p data-part="summary" id="sum">A lede.</p></div>'
  + part(1, wide ? '<table id="t" style="width:max-content"><tr><td>a very long cell that is wider than the whole phone screen at any text size, held on one line with no wrapping at all</td></tr></table>' : '<p>One.</p>')
  + part(2, '<p>Two.</p>') + part(3, '<p>Three.</p>') + '</article></div>';
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (id) => $(id).getBoundingClientRect();
// The body bleeds out into its part's padding and gutter and pads itself by the same (a scroll box clips a focus ring): its content box is where the text is.
const cbox = (id) => { const r = box(id), c = getComputedStyle($(id)), [l, t, rt, b] = ['Left', 'Top', 'Right', 'Bottom'].map((k) => parseFloat(c[`padding${k}`]) + parseFloat(c[`border${k}Width`]));
  return { left: r.left + l, top: r.top + t, right: r.right - rt, bottom: r.bottom - b, width: r.width - l - rt, height: r.height - t - b }; };
// The fold from the tokens alone: 4H + a page margin + a measure.
const foldOf = (w) => 4 * token(w, '--control-height') + token(w, '--page-margin') + token(w, '--shell-measure');
const probe = async (f) => { await mount(markup(f, '100%')); return foldOf($('w')); };
const widthTo = async (f, px) => { await mount(markup(f, `${px}px`)); };

for (const f of [10, 14, 22]) {
  await test(`recipe sheet at ${f}px: the label is 4H wide, the gutter one page margin, the body at most one measure`, async () => {
    const fold = await probe(f);
    await widthTo(f, fold + 1);
    let w = $('w');
    near(box('l1').width, 4 * token(w, '--control-height'), 'label width');
    near(cbox('b1').left - box('l1').right, token(w, '--page-margin'), 'gutter');
    near(cbox('b1').width, token(w, '--shell-measure'), 'body at the fold + 1px is one measure');
    await widthTo(f, 3 * fold);
    w = $('w');
    near(cbox('b1').width, token(w, '--shell-measure'), 'body never more than one measure');
    near(box('l1').width, 4 * token(w, '--control-height'), 'label width in a wide sheet');
    near(cbox('b1').left - box('l1').left, 4 * token(w, '--control-height') + token(w, '--page-margin'), 'body starts after label and gutter');
    near(box('p1').width, 3 * fold, 'the part is as wide as the sheet');
  });

  await test(`recipe sheet at ${f}px: a part marked data-wide keeps the label column, the gutter and the fold, and its body runs to the sheet's end`, async () => {
    const fold = await probe(f);
    await widthTo(f, 3 * fold);
    $('p1').setAttribute('data-wide', '');
    await settled();
    const w = $('w');
    near(box('l1').width, 4 * token(w, '--control-height'), 'label width');
    near(cbox('b1').left - box('l1').right, token(w, '--page-margin'), 'gutter');
    near(box('b1').right, box('p1').right, 'the wide body ends at the part');
    eq(cbox('b1').width > token(w, '--shell-measure') + 1, true, 'the wide body is wider than one measure');
    near(cbox('b2').width, token(w, '--shell-measure'), 'a part without it stays one measure');
    $('s').style.width = `${fold}px`;
    await settled();
    near(box('l1').width, box('p1').width, 'at the fold the label of a wide part is above its body');
  });

  await test(`recipe sheet at ${f}px: beside at the fold + 1px, above at the fold and below it, with no media query`, async () => {
    const fold = await probe(f);
    const state = () => ({ beside: Math.abs(box('l1').top - cbox('b1').top) < 0.02 && cbox('b1').left >= box('l1').right - 0.02, above: cbox('b1').top >= box('l1').bottom - 0.02 && Math.abs(cbox('b1').left - box('l1').left) < 0.02 });
    await widthTo(f, fold + 1);
    eq(state().beside, true, 'beside at fold + 1px');
    await widthTo(f, fold);
    eq(state().above, true, 'above at the fold');
    near(box('l1').width, box('p1').width, 'a folded label takes the whole line');
    await widthTo(f, fold - 1);
    eq(state().above, true, 'above at fold - 1px');
    await widthTo(f, fold / 2);
    eq(state().above, true, 'above at half the fold');
    near(cbox('b1').width, box('p1').width, 'a folded body fits the part');
    await widthTo(f, fold + 1);
    eq(state().beside, true, 'beside again at fold + 1px');
    let mediaRules = 0;
    for (const s of document.styleSheets) if (s.href?.includes('recipes/sheet/sheet.css')) for (const r of s.cssRules) { mediaRules += /@media|@container/.test(r.cssText) ? 1 : 0; for (const c of r.cssRules ?? []) mediaRules += /@media|@container/.test(c.cssText) ? 1 : 0; }
    eq(mediaRules, 0, 'no media or container query in the sheet');
  });

  await test(`recipe sheet at ${f}px: one --border rule between neighbouring parts and none above the first`, async () => {
    const fold = await probe(f);
    await widthTo(f, fold + 1);
    const w = $('w'), at = (id) => getComputedStyle($(id));
    near(parseFloat(at('h').borderTopWidth), 0, 'no rule above the first child');
    eq(at('h').borderTopStyle === 'none' || parseFloat(at('h').borderTopWidth) === 0, true, 'the head has no top rule');
    for (const id of ['p1', 'p2', 'p3']) {
      near(parseFloat(at(id).borderTopWidth), token(w, '--border'), `${id} rule above`);
      eq(at(id).borderTopStyle, 'solid', `${id} rule style`);
      eq(parseFloat(at(id).borderBottomWidth) + parseFloat(at(id).borderLeftWidth) + parseFloat(at(id).borderRightWidth), 0, `${id} has no other rule`);
    }
    near(parseFloat(at('p2').paddingTop), token(w, '--surface-padding'), 'part padding above');
    near(parseFloat(at('p2').paddingBottom), token(w, '--surface-padding'), 'part padding below');
    eq(at('s').boxShadow, 'none', 'no shadow');
    near(box('p2').top - box('p1').bottom, 0, 'parts touch: the rule is the border of the next');
  });

  await test(`recipe sheet at ${f}px: at 380px a wide table scrolls inside its body and the sheet does not overflow`, async () => {
    await mount(markup(f, '100%', { wide: true }));
    $('w').style.width = '380px';
    await new Promise((r) => requestAnimationFrame(r));
    const s = $('s'), body = $('b1'), table = $('t');
    eq(s.scrollWidth <= s.clientWidth, true, `the sheet does not overflow (${s.scrollWidth} > ${s.clientWidth})`);
    eq(document.documentElement.scrollWidth <= document.documentElement.clientWidth, true, 'the page does not scroll sideways');
    eq(body.scrollWidth > body.clientWidth, true, 'the body has more to scroll than it shows');
    eq(getComputedStyle(body).overflowX, 'auto', 'the body scrolls sideways');
    eq(table.getBoundingClientRect().width > 380, true, 'the table is wider than the screen');
    eq(box('b1').right <= box('s').right + 0.02, true, 'the body stays inside the sheet');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`recipe sheet in ${scheme}: rules --color-line, the summary --color-muted`, async () => {
    await mount(markup(14, '100%', { extra: `color-scheme:${scheme}` }));
    const w = $('w');
    eq([getComputedStyle($('p2')).borderTopColor, getComputedStyle($('sum')).color], [role(w, '--color-line'), role(w, '--color-muted')], 'rule and summary');
    const own = getComputedStyle($('sum')).color;
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-muted') !== own, true, 'the other scheme has another muted colour, so this one was read in its own scheme');
  });
}

await test('recipe sheet: a public --recipe-sheet-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '2000px', { extra: '--recipe-sheet-label-column:100px;--recipe-sheet-gutter:20px;--recipe-sheet-measure:300px;--recipe-sheet-rule-width:2px;--recipe-sheet-rule-color:rgb(1, 2, 3);--recipe-sheet-part-padding:10px;--recipe-sheet-summary-fg:rgb(4, 5, 6)' }));
  const p = getComputedStyle($('p2'));
  eq([box('l1').width, cbox('b1').left - box('l1').right, cbox('b1').width, p.borderTopWidth, p.borderTopColor, p.paddingTop, getComputedStyle($('sum')).color],
    [100, 20, 300, '2px', 'rgb(1, 2, 3)', '10px', 'rgb(4, 5, 6)'], 'properties');
  // the fold follows the three: 100 + 20 + 300 = 420
  await widthTo(14, 0); $('w').style.cssText += ';--recipe-sheet-label-column:100px;--recipe-sheet-gutter:20px;--recipe-sheet-measure:300px'; $('s').style.width = '420px';
  eq(cbox('b1').top >= box('l1').bottom - 0.02, true, 'above at the custom fold');
  $('s').style.width = '421px';
  eq(Math.abs(cbox('b1').top - box('l1').top) < 0.02, true, 'beside at the custom fold + 1px');
});

// A frame holding a sheet, with the token files or without them; the sheet's scope is 16px either way.
const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async (label, { tokens, width }) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../recipes/sheet/sheet.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0"><div class="scope" style="font-size:16px"><article class="sheet" id="s" aria-label="x" style="width:${width}px"><section data-part="part" id="p1"><${label} data-part="label" id="l1">Use</${label}><div data-part="body" id="b1"><p>One</p></div></section></article></div>` });
  f.style.cssText = 'width:2200px;height:400px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, b = (id) => d.getElementById(id).getBoundingClientRect();
  return { label: () => b('l1'), body: () => b('b1'), bodyContentTop: () => b('b1').top + parseFloat(f.contentWindow.getComputedStyle(d.getElementById('b1')).paddingTop), bleed: () => parseFloat(f.contentWindow.getComputedStyle(d.getElementById('b1')).paddingLeft), width: (w) => { d.getElementById('s').style.width = `${w}px`; }, token: (name) => { const i = d.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; d.getElementById('s').append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; } };
};

await test('recipe sheet: hidden hides the sheet, a part, a label and a body', async () => {
  await mount(markup(14, '900px'));
  for (const id of ['p2', 'l2', 'b2', 'h']) {
    $(id).hidden = true;
    eq([getComputedStyle($(id)).display, box(id).height], ['none', 0], `${id} hidden`);
    $(id).hidden = false;
  }
  const before = box('p3').top;
  $('p2').hidden = true;
  eq(box('p3').top < before, true, 'a hidden part leaves no space');
  $('p2').hidden = false;
  $('s').hidden = true;
  eq([getComputedStyle($('s')).display, box('s').height], ['none', 0], 'a hidden sheet');
});

for (const f of [10, 14, 22]) {
  await test(`recipe sheet at ${f}px: a control flush at the start of a body keeps its focus ring: the scroll box does not clip it`, async () => {
    const fold = await probe(f);
    const ring = 4; // a 2px ring one 2px offset out
    for (const [state, width] of [['beside', 3 * fold], ['folded', fold / 2]]) {
      await mount(markup(f, `${width}px`));
      $('b1').innerHTML = '<ui-button id="c" style="outline:2px solid;outline-offset:2px">Go</ui-button><p>After</p>';
      await settled();
      const c = $('c').getBoundingClientRect(), clip = box('b1');
      eq([c.left - ring >= clip.left - 0.02, c.top - ring >= clip.top - 0.02], [true, true], `${state}: the ring's start and top edges are inside the scroll box (control ${c.left},${c.top}; box ${clip.left},${clip.top})`);
      near(cbox('b1').left, state === 'beside' ? box('l1').right + token($('w'), '--page-margin') : box('l1').left, `${state}: the content has not moved`);
    }
    await mount(markup(f, `${3 * fold}px`, { wide: true }));
    eq([getComputedStyle($('b1')).overflowX, $('b1').scrollWidth > $('b1').clientWidth], ['auto', true], 'the body still scrolls a wide table sideways');
  });

  await test(`recipe sheet at ${f}px: a folded label and its body are one part padding apart`, async () => {
    const fold = await probe(f);
    await widthTo(f, fold / 2);
    near(cbox('b1').top - box('l1').bottom, token($('w'), '--surface-padding'), 'row gap');
  });
}

await test('recipe sheet: only a summary in the head is muted', async () => {
  await mount(markup(14, '900px'));
  $('b1').innerHTML = '<p data-part="summary" id="nested">Nested</p>';
  eq([getComputedStyle($('sum')).color === role($('w'), '--color-muted'), getComputedStyle($('nested')).color === role($('w'), '--color-muted')], [true, false], 'head summary muted, body summary not');
});

await test('recipe sheet: a label column wider than the sheet is held to the sheet, with the fold set low', async () => {
  await mount(markup(14, '200px', { extra: '--recipe-sheet-fold:1px;--recipe-sheet-label-column:400px' }));
  near(box('l1').width, 200, 'label width');
  eq(box('s').width, 200, 'sheet width');
});

// The sheet's lengths in em resolve on the sheet, not on a label or body with a font size of its own.
for (const label of ['h2', 'h3', 'div']) {
  await test(`recipe sheet: without the token files, at 16px, a ${label} label's column and the fold equal those with them`, async () => {
    const wide = {}, edge = {};
    for (const tokens of [true, false]) {
      const fr = await frameOf(label, { tokens, width: 2000 });
      wide[tokens] = [fr.label().width, fr.body().left - fr.label().right + fr.bleed(), fr.body().width - fr.bleed()];
      const fold = 4 * (tokens ? fr.token('--control-height') : 38) + (tokens ? fr.token('--page-margin') : 38) + (tokens ? fr.token('--shell-measure') : 704);
      const beside = (w) => { fr.width(w); return Math.abs(fr.label().top - fr.bodyContentTop()) < 0.02; };
      edge[tokens] = [beside(fold), beside(fold + 1)];
      stage.replaceChildren();
    }
    eq(wide[false], wide[true], 'label, gutter and body width');
    near(wide[true][0], 152, 'the label is 4H at 16px');
    eq(edge[true], [false, true], 'with the tokens: above at the fold, beside one pixel wider');
    eq(edge[false], [false, true], 'without them: the same');
  });
}

stage.replaceChildren();
