// Tests of the sheet pattern (kit/patterns/sheet). Lane L3 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';
import { settled } from '../core/signals.js';

for (const file of ['index/index.css', 'specimens/specimens.css', 'sheet/sheet.css']) await new Promise((resolve, reject) => {
  const own = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../patterns/${file}`, import.meta.url).href });
  own.addEventListener('load', resolve, { once: true });
  own.addEventListener('error', () => reject(new Error(`${file} did not load`)), { once: true });
  document.head.append(own);
});

const $ = (id) => document.getElementById(id);
const part = (n, body) => `<section data-part="part" id="p${n}"><h3 data-part="label" id="l${n}">Part ${n}</h3><div data-part="body" id="b${n}">${body}</div></section>`;
const markup = (f, width, { extra = '', wide = false, label = false } = {}) => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><article class="sheet" id="s" aria-label="Test" style="width:${width}">`
  + (label ? '<header data-part="head" id="h"><p data-part="label" id="hl">SHEET C-07</p><div data-part="body" id="hb"><h2>Title</h2><p data-part="summary" id="sum">A lede.</p></div></header>' : '<div data-part="head" id="h"><h2>Title</h2><p data-part="summary" id="sum">A lede.</p></div>')
  + part(1, wide ? '<table id="t" style="width:max-content"><tr><td style="white-space:nowrap">a very long cell that is wider than the whole phone screen at any text size, held on one line with no wrapping at all</td></tr></table>' : '<p id="pr">One.</p>')
  + part(2, '<p>Two.</p>') + part(3, '<p>Three.</p>') + '</article></div>';
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (id) => $(id).getBoundingClientRect();
// The label pads itself by the inset at its sides and the part padding above (and below, beside its body); the body pads itself by the part padding above and below and
// nothing at its sides, and what it holds pads itself by the inset (D42: no margin gives a length back). Where the text is: a label's content box, and the first thing a body holds.
const text = (id) => $(id).firstElementChild.getBoundingClientRect();
const cbox = (id) => { const r = box(id), c = getComputedStyle($(id)), [l, t, rt, b] = ['Left', 'Top', 'Right', 'Bottom'].map((k) => parseFloat(c[`padding${k}`]) + parseFloat(c[`border${k}Width`]));
  return { left: r.left + l, top: r.top + t, right: r.right - rt, bottom: r.bottom - b, width: r.width - l - rt, height: r.height - t - b }; };
// The grid from the tokens alone: the columns have no gap and a column is a twelfth of the sheet's width W; what is placed on it pads itself by the inset. The fold is where two columns are 12F.
const grid = (w, W) => { const i = token(w, '--page-inset'), c = W / 12; return { c, i, label: 2 * c, body: 10 * c }; };
const foldOf = (w, f) => 72 * f;
const widthTo = async (f, px) => { await mount(markup(f, `${px}px`)); };
const pageOf = async (f) => { await mount(markup(f, '100%')); return foldOf($('w'), f); };
const WIDE = 2000;

for (const f of [10, 14, 22]) {
  await test(`pattern sheet at ${f}px: the label is two columns, the body ten, no gap, each column a twelfth of the width, the text one inset inside its column line`, async () => {
    await widthTo(f, WIDE);
    const w = $('w'), g = grid(w, WIDE);
    near(box('s').width, WIDE, 'the sheet has no maximum width');
    near(box('l1').width, g.label, 'label width: two columns');
    near(cbox('l1').left - box('s').left, g.i, 'the label text starts one inset inside the first column line');
    near(text('b1').left - box('l1').right, g.i, 'no gap: the body text starts one inset inside the third column line');
    near(box('b1').width, g.body, 'the body is ten columns, box to box');
    near(box('b1').left - box('l1').right, 0, 'the body starts on the third column line');
    near(text('b1').left - box('s').left, 2 * g.c + g.i, 'the body text starts one inset inside the third column line');
    near(cbox('l1').top, cbox('b1').top, 'the label\'s content and the body\'s start on one line, one part padding down');
    near(box('b1').right, box('s').right, 'the body ends on the last column line');
    eq(g.i > 0, true, 'the inset is a length');
    eq(box('pr').width <= token(w, '--layout-measure') + 0.02, true, 'prose keeps to one measure');
    await widthTo(f, 1.5 * WIDE);
    near(box('b1').width, grid($('w'), 1.5 * WIDE).body, 'at 3000px the columns are wider');
  });

  await test(`pattern sheet at ${f}px: a head with a label is laid as a part, on the same two and ten columns`, async () => {
    await mount(markup(f, `${WIDE}px`, { label: true }));
    const g = grid($('w'), WIDE);
    near(box('hl').width, g.label, 'head label width');
    near(text('hb').left - box('s').left, 2 * g.c + g.i, 'the head body text starts one inset inside the third column line');
    near(box('hb').width, g.body, 'the head body is ten columns');
    eq(getComputedStyle($('sum')).color, role($('w'), '--color-muted'), 'the head summary is muted');
  });

  await test(`pattern sheet at ${f}px: beside at the fold (72F), above a pixel under it and at half, with no media query`, async () => {
    const T = await pageOf(f);
    const state = () => ({ beside: Math.abs(cbox('l1').top - cbox('b1').top) < 0.02 && text('b1').left >= box('l1').right - 0.02, above: cbox('b1').top >= box('l1').bottom - 0.02 && Math.abs(text('b1').left - box('l1').left - token($('w'), '--page-inset')) < 0.02 });
    await widthTo(f, T);
    eq(state().beside, true, 'beside at the fold');
    near(box('l1').width, 12 * f, 'at the fold the label is 12F wide');
    await widthTo(f, T - 1);
    eq(state().above, true, 'above one pixel under it');
    near(box('l1').width, box('p1').width, 'a folded label takes the whole line');
    await widthTo(f, T / 2);
    eq(state().above, true, 'above at half');
    near(box('b1').width, box('p1').width, 'a folded body is the part\'s width');
    near(parseFloat(getComputedStyle($('l1')).paddingBottom), 0, 'a folded label has no padding below: its body\'s padding is the gap');
    await widthTo(f, 2 * T);
    eq(state().beside, true, 'beside again wider than the fold');
    let media = 0, containers = 0;
    const walk = (rules) => { for (const r of rules) { media += r.constructor.name === 'CSSMediaRule' ? 1 : 0; containers += r.constructor.name === 'CSSContainerRule' ? 1 : 0; if (r.cssRules) walk(r.cssRules); } };
    for (const sh of document.styleSheets) if (sh.href?.includes('patterns/sheet/sheet.css')) walk(sh.cssRules);
    eq([media, containers], [0, 1], 'no media query in the sheet, and one container query on the part (the table headings and the specimens fold with the label)');
  });

  await test(`pattern sheet at ${f}px: a table's headings and a row of specimens change set at the label's fold: ten columns beside, twelve folded`, async () => {
    const T = 72 * f;
    const table = '<table class="index" data-grid id="t"><thead><tr><th data-span="3" data-span-folded="4" id="ta">A</th><th data-span="7" data-span-folded="8" id="tb">B</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr></tbody></table>';
    const figs = '<div class="specimens" id="sp">' + [1, 2, 3, 4, 5, 6].map((i) => `<figure data-part="specimen" id="f${i}"><figcaption>${i}</figcaption><div>x</div></figure>`).join('') + '</div>';
    const at = async (px) => { await mount(markup(f, `${px}px`).replace('<p id="pr">One.</p>', table + figs)); const W = box('s').width, c = W / 12, inset = token($('w'), '--page-inset'); return { W, c, inset, a: box('ta').width, b: box('tb').width, t: box('t'), fig: [1, 2, 3, 4, 5, 6].map((i) => box(`f${i}`).width), sp: box('sp') }; };
    for (const [px, label] of [[T, 'at the fold'], [T + 40 * f, 'wider'], [2 * T, 'twice it']]) {
      const r = await at(px);
      near(r.t.width, 10 * r.c, `${label}: the table is the body's ten columns`);
      near(r.a, 3 * r.c, `${label}: the first heading is three columns`); near(r.b, 7 * r.c, `${label}: the second is seven`);
      near(r.fig[0], 3 * r.c, `${label}: a figure is three columns`); near(r.fig[2], 4 * r.c, `${label}: the third of a row is four`);
    }
    for (const [px, label] of [[T - 1, 'one pixel under it'], [T / 1.2, 'at five sixths']]) {
      const r = await at(px);
      near(r.t.width, 12 * r.c, `${label}: the table is all twelve columns`);
      near(r.a, 4 * r.c, `${label}: the first heading is its folded four`); near(r.b, 8 * r.c, `${label}: the second its folded eight`);
      for (const i of [0, 1, 2]) near(r.fig[i], 4 * r.c, `${label}: figure ${i + 1} is four columns of twelve`);
    }
    const narrow = await at(f * 24); // four columns are 8F: under a figure's least width, so each figure is a whole line
    near(narrow.fig[0], narrow.sp.width, 'under a figure\'s least width at four columns a figure is the whole line');
  });

  await test(`pattern sheet at ${f}px: one --control-border rule between neighbouring parts and none above the first`, async () => {
    await widthTo(f, WIDE);
    const w = $('w'), at = (id) => getComputedStyle($(id));
    near(parseFloat(at('h').borderTopWidth), 0, 'no rule above the first child');
    for (const id of ['p1', 'p2', 'p3']) {
      near(parseFloat(at(id).borderTopWidth), token(w, '--control-border'), `${id} rule above`);
      eq(at(id).borderTopStyle, 'solid', `${id} rule style (its room; the line is drawn by a background)`);
      const q = getComputedStyle($(id), '::before');
      near(parseFloat(q.left), token(w, '--page-inset'), `${id} rule starts one inset in`);
      near(parseFloat(q.right), token(w, '--page-inset'), `${id} rule ends one inset short of its end`);
      eq(q.borderTopStyle, 'solid', `${id} rule is drawn`);
      eq(parseFloat(at(id).borderBottomWidth) + parseFloat(at(id).borderLeftWidth) + parseFloat(at(id).borderRightWidth), 0, `${id} has no other rule`);
    }
    near(parseFloat(at('p2').paddingTop) + parseFloat(at('p2').paddingBottom), 0, 'a part laid label and body has no block padding of its own');
    near(parseFloat(at('l2').paddingTop), token(w, '--levels-surface-padding'), 'part padding above, on the label');
    near(parseFloat(at('l2').paddingBottom), token(w, '--levels-surface-padding'), 'part padding below, on the label beside its body');
    near(parseFloat(at('b2').paddingTop), token(w, '--levels-surface-padding'), 'part padding above, on the body');
    near(parseFloat(at('b2').paddingBottom), token(w, '--levels-surface-padding'), 'part padding below, on the body');
    near(box('b2').height, box('p2').height - token(w, '--control-border'), 'the body is the part\'s height under its rule: its scroll box reaches the part\'s padding');
    eq(at('s').boxShadow, 'none', 'no shadow');
    near(box('p2').top - box('p1').bottom, 0, 'parts touch: the rule is the border of the next');
  });

  await test(`pattern sheet at ${f}px: a table in a body is as wide as its content and no wider than the ten columns; at 380px a wide one scrolls inside its body`, async () => {
    await widthTo(f, WIDE);
    $('b1').innerHTML = '<table id="t"><tr><td>a</td><td>b</td></tr></table>';
    await settled();
    const g = grid($('w'), WIDE);
    eq($('t').getBoundingClientRect().width < g.body / 2, true, 'a small table is as wide as its content, not the body');
    $('b1').innerHTML = `<table id="t"><tr><td>${'words in a long cell '.repeat(400)}</td></tr></table>`;
    await settled();
    near($('t').getBoundingClientRect().width, g.body - 2 * g.i, 'a table of long text is the ten columns less the inset at each side and wraps');
    await mount(markup(f, '100%', { wide: true }));
    $('w').style.width = '380px';
    await new Promise((r) => requestAnimationFrame(r));
    const s = $('s'), body = $('b1');
    eq(s.scrollWidth <= s.clientWidth, true, `the sheet does not overflow (${s.scrollWidth} > ${s.clientWidth})`);
    eq(document.documentElement.scrollWidth <= document.documentElement.clientWidth, true, 'the page does not scroll sideways');
    eq([getComputedStyle(body).overflowX, body.scrollWidth > body.clientWidth], ['auto', true], 'the body scrolls sideways and has more to scroll than it shows');
    eq(box('b1').right <= box('s').right + 0.02, true, 'the body stays inside the sheet');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern sheet in ${scheme}: rules --color-edge, the summary --color-muted`, async () => {
    await mount(markup(14, '100%', { extra: `color-scheme:${scheme}` }));
    const w = $('w');
    eq([getComputedStyle($('p2'), '::before').borderTopColor, getComputedStyle($('sum')).color], [role(w, '--color-edge'), role(w, '--color-muted')], 'rule and summary');
    const own = getComputedStyle($('sum')).color;
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-muted') !== own, true, 'the other scheme has another muted colour, so this one was read in its own scheme');
  });
}

await test('pattern sheet: a public --pattern-sheet-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '480px', { extra: '--pattern-sheet-columns:6;--pattern-sheet-inset:20px;--pattern-sheet-label-span:1;--pattern-sheet-label-min:40px;--pattern-sheet-measure:100px;--pattern-sheet-rule-width:2px;--pattern-sheet-rule-color:rgb(1, 2, 3);--pattern-sheet-part-padding:10px;--pattern-sheet-summary-fg:rgb(4, 5, 6)' }));
  const p = getComputedStyle($('p2'));
  const c = 480 / 6;
  near(box('l1').width, c, 'a label of one column of six'); near(text('b1').left - box('l1').right, 20, 'the inset'); near(box('b1').width, 5 * c, 'a body of five columns');
  eq([box('pr').width, p.borderTopWidth, getComputedStyle($('p2'), '::before').borderTopColor, getComputedStyle($('l2')).paddingTop, getComputedStyle($('sum')).color],
    [100, '2px', 'rgb(1, 2, 3)', '10px', 'rgb(4, 5, 6)'], 'properties: a measure of 100, a rule, a part padding, a summary colour')
  // the fold follows label-min: one column is 40px at 6 * 40 = 240
  $('s').style.width = '239px';
  eq(cbox('b1').top >= box('l1').bottom - 0.02, true, 'above under the custom fold');
  $('s').style.width = '240px';
  eq(Math.abs(cbox('b1').top - cbox('l1').top) < 0.02, true, 'beside at the custom fold');
});

// A frame holding a sheet, with the token files or without them; the sheet's scope is 16px either way.
const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async (label, { tokens, width, body = '<p>One</p>' }) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../patterns/sheet/sheet.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0"><div class="scope" style="font-size:16px"><article class="sheet" id="s" aria-label="x" style="width:${width}px"><section data-part="part" id="p1"><${label} data-part="label" id="l1">Use</${label}><div data-part="body" id="b1">${body}</div></section></article></div>` });
  f.style.cssText = 'width:2200px;height:400px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, b = (id) => d.getElementById(id).getBoundingClientRect();
  const padTop = (id) => parseFloat(f.contentWindow.getComputedStyle(d.getElementById(id)).paddingTop);
  return { doc: d, label: () => b('l1'), body: () => b('b1'), sheet: () => b('s'), labelContentTop: () => b('l1').top + padTop('l1'), bodyContentTop: () => b('b1').top + padTop('b1'), text: () => d.getElementById('b1').firstElementChild.getBoundingClientRect(), width: (w) => { d.getElementById('s').style.width = `${w}px`; } };
};

await test('pattern sheet: hidden hides the sheet, a part, a label and a body', async () => {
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
  // The body pads nothing at its sides (D42): the room at its start is the inset the control pads itself by. It holds a ring (4px) from 14px text on; at 10px the inset is
  // 1px and the ring's start is cut by the scroll box, a pick of L-006 (its result.md). Above, the body's own part padding holds it at every size.
  await test(`pattern sheet at ${f}px: a control flush at the start of a body keeps its focus ring above, and at its start where the inset holds it`, async () => {
    const page = await pageOf(f);
    const ring = 4; // a 2px ring one 2px offset out
    for (const [state, width] of [['beside', 2 * WIDE], ['folded', page / 2]]) {
      await mount(markup(f, `${width}px`));
      $('b1').innerHTML = '<ui-button id="c" style="outline:2px solid;outline-offset:2px">Go</ui-button><p>After</p>';
      await settled();
      const c = $('c').getBoundingClientRect(), clip = box('b1'), inset = token($('w'), '--page-inset');
      eq([inset < ring || c.left - ring >= clip.left - 0.02, c.top - ring >= clip.top - 0.02], [true, true], `${state}: the ring's start (inset ${inset}) and top edges are inside the scroll box (control ${c.left},${c.top}; box ${clip.left},${clip.top})`);
      near(c.left, state === 'beside' ? box('l1').right + inset : box('l1').left + inset, `${state}: the control has not moved: one inset inside its column line`);
    }
    await mount(markup(f, '380px', { wide: true }));
    eq([getComputedStyle($('b1')).overflowX, $('b1').scrollWidth > $('b1').clientWidth], ['auto', true], 'the body still scrolls a wide table sideways');
  });

  await test(`pattern sheet at ${f}px: a folded label and its body are one part padding apart`, async () => {
    const page = await pageOf(f);
    await widthTo(f, page / 2);
    near(cbox('b1').top - box('l1').bottom, token($('w'), '--levels-surface-padding'), 'row gap');
  });
}

await test('pattern sheet: the head summary is muted and a paragraph in a body is ink (prose that is read)', async () => {
  await mount(markup(14, '900px'));
  $('b1').innerHTML = '<p id="prose">Prose</p>';
  eq(getComputedStyle($('sum')).color, role($('w'), '--color-muted'), 'the head summary is muted though it is a paragraph in the head body');
  eq(getComputedStyle($('prose')).color, role($('w'), '--color-ink'), 'a paragraph in a body is prose that is read: ink (D113)');
});

await test('pattern sheet: a label wider than the sheet is held to the sheet', async () => {
  await mount(markup(14, '200px', { extra: '--pattern-sheet-column:400px' }));
  near(box('l1').width, 200, 'label width');
  eq(box('s').width, 200, 'sheet width');
});

// The sheet's lengths in em resolve on the sheet, not on a label or body with a font size of its own.
for (const label of ['h2', 'h3', 'div']) {
  await test(`pattern sheet: without the token files, at 16px, a ${label} label's width, the body and the fold equal those with them`, async () => {
    const wide = {}, edge = {};
    for (const tokens of [true, false]) {
      const fr = await frameOf(label, { tokens, width: 2000 });
      wide[tokens] = [fr.label().width, fr.text().left - fr.label().right, fr.body().width, fr.sheet().width];
      const fold = 72 * 16;
      const beside = (w) => { fr.width(w); return Math.abs(fr.labelContentTop() - fr.bodyContentTop()) < 0.02; };
      edge[tokens] = [beside(fold - 1), beside(fold)];
      stage.replaceChildren();
    }
    eq(wide[false], wide[true], 'label, inset, body and sheet width');
    near(wide[true][0], 2 * 2000 / 12, 'the label is two columns at 16px');
    eq(edge[true], [false, true], 'with the tokens: above one pixel under the fold, beside at it');
    eq(edge[false], [false, true], 'without them: the same');
  });
}

// A list in a body: its items one --control-row-gap apart, a probe of the token at each size; without the token files the fallback is its value at 16px (L-516's leftovers, 2026-12-21).
const list = '<ul id="ul"><li id="li1">One</li><li id="li2">Two</li><li id="li3">Three</li></ul>';
for (const f of [10, 14, 22]) {
  await test(`pattern sheet at ${f}px: the items of a list in a body are one --control-row-gap apart`, async () => {
    await mount(markup(f, `${WIDE}px`));
    $('b1').innerHTML = list;
    const gap = token($('w'), '--control-row-gap');
    eq(gap > 0, true, 'the row gap is a length');
    near(box('li2').top - box('li1').bottom, gap, 'first and second item');
    near(box('li3').top - box('li2').bottom, gap, 'second and third item');
  });
}
await test('pattern sheet: without the token files, at 16px, the items of a list in a body are as far apart as with them', async () => {
  const gaps = {};
  for (const tokens of [true, false]) {
    const fr = await frameOf('h3', { tokens, width: 2000, body: list }), at = (id) => fr.doc.getElementById(id).getBoundingClientRect();
    gaps[tokens] = [at('li2').top - at('li1').bottom, at('li3').top - at('li2').bottom];
    stage.replaceChildren();
  }
  eq(gaps[false], gaps[true], 'the gaps between the items');
});

stage.replaceChildren();

await test('pattern sheet: a summary that also carries its heading classes (ty t-title) is still muted, not strong (L-196)', async () => {
  await mount(markup(14, '900px'));
  $('sum').className = 'ty t-title';
  eq(getComputedStyle($('sum')).color, role($('w'), '--color-muted'), 'the summary is muted though .t-title colours a heading strong');
  const h = document.createElement('p'); h.className = 'ty t-title'; $('w').append(h);
  eq(getComputedStyle(h).color, role($('w'), '--color-strong'), 'a heading class outside the summary stays strong');
});
