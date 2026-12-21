// Tests of the index pattern (kit/patterns/index). Lane L4 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount, drive } from './harness.js';
import { settled } from '../core/signals.js';

const load = (path) => new Promise((resolve, reject) => {
  const own = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(path, import.meta.url).href });
  own.addEventListener('load', resolve, { once: true });
  own.addEventListener('error', () => reject(new Error(`${path} did not load`)), { once: true });
  document.head.append(own);
});
for (const p of ['../patterns/index/index.css', '../patterns/tag/tag.css', '../patterns/count/count.css', '../patterns/status/status.css']) await load(p);

const $ = (id) => document.getElementById(id);
const row = (n, cells) => `<tr id="r${n}">${cells}</tr>`;
const markup = (f, extra = '', { body = '' } = {}) => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><table class="index" id="t"><caption id="cap">Components</caption>`
  + '<thead id="hd"><tr id="hr"><th scope="col" id="h1" aria-sort="ascending">Name</th><th scope="col" id="h2">Status</th><th scope="col" id="h3" data-figure>Props</th></tr></thead><tbody id="bd">'
  + row(1, '<td id="c1">button</td><td id="c2">plain</td><td id="c3" data-figure>12</td>')
  + row(2, '<td id="c4"><span class="tag" id="tag">ui-button</span></td><td id="c5"><span class="status" id="st" data-status="experimental">experimental</span></td><td id="c6" data-figure><span class="count" id="ct">128</span></td>')
  + row(3, '<th scope="row" id="rh">select</th><td>x</td><td id="c9" data-figure>9.5</td>') + body + '</tbody></table></div>';
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const h = (id) => $(id).getBoundingClientRect().height;
const css = (id, pseudo) => getComputedStyle($(id), pseudo);

for (const f of [10, 14, 22]) {
  await test(`pattern index at ${f}px: every row is --control-height tall, also one that holds a tag, a status and a count, and the head`, async () => {
    await mount(markup(f));
    const w = $('w'), H = token(w, '--control-height');
    for (const id of ['hr', 'r1', 'r2', 'r3']) near(h(id), H, `${id} height`);
    near(h('t'), (await (async () => { const c = $('cap').getBoundingClientRect().height; return c; })()) + 4 * H, 'the table is the caption and four rows');
    // the tag and the count are a body line tall in a body line: neither makes its row taller than a text row
    near(h('tag'), token(w, '--small-nested-height'), 'tag height');
    near(h('ct'), token(w, '--small-nested-height'), 'count height');
  });

  await test(`pattern index at ${f}px: a cell is a line, a margin above and a margin less the border below, a text edge at the sides, the outer cells flush`, async () => {
    await mount(markup(f));
    const w = $('w'), m = token(w, '--control-margin'), b = token(w, '--control-border'), e = token(w, '--control-text-edge');
    for (const id of ['c1', 'c2', 'c3', 'h1', 'h2', 'h3']) {
      const s = css(id);
      near(parseFloat(s.paddingTop), m, `${id} padding above`);
      near(parseFloat(s.paddingBottom), m - b, `${id} padding below`);
      near(parseFloat(s.borderBottomWidth), b, `${id} rule`);
    }
    near(parseFloat(css('c2').paddingLeft), e, 'a middle cell, start'); near(parseFloat(css('c2').paddingRight), e, 'a middle cell, end');
    near(parseFloat(css('h2').paddingLeft), e, 'a middle head cell, start'); near(parseFloat(css('h2').paddingRight), e, 'a middle head cell, end');
    eq([css('c1').paddingLeft, css('c3').paddingRight, css('h1').paddingLeft, css('h3').paddingRight], ['0px', '0px', '0px', '0px'], 'first and last cell flush');
    near(parseFloat(css('c1').paddingRight), e, 'the first cell keeps its end padding');
    near(parseFloat(css('c3').paddingLeft), e, 'the last cell keeps its start padding');
    near(parseFloat(css('c1').lineHeight), token(w, '--type-line-body'), 'a cell is a body line');
    near(parseFloat(css('h1').lineHeight), token(w, '--type-line-body'), 'a head cell is a body line');
  });

  await test(`pattern index at ${f}px: the head is muted at label size, the figures mono and tabular, end-aligned`, async () => {
    await mount(markup(f));
    const w = $('w');
    near(parseFloat(css('h2').fontSize), token(w, '--type-label'), 'head size');
    eq(css('h2').fontWeight, '500', 'head weight');
    near(parseFloat(css('c2').fontSize), token(w, '--type-body'), 'body size');
    const probe = document.createElement('i'); probe.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; w.append(probe);
    const mono = getComputedStyle(probe).fontFamily; probe.remove();
    eq([css('c3').fontFamily, css('c3').fontVariantNumeric, css('c3').textAlign, css('h3').textAlign, css('c3').direction], [mono, 'tabular-nums', 'end', 'end', 'ltr'], 'figure cell');
    eq([css('c2').fontFamily === mono, css('h3').fontVariantNumeric], [false, 'normal'], 'a plain cell and a figure head are not mono');
    eq([css('c2').overflowWrap, css('c2').textAlign, css('c3').whiteSpace, css('h2').whiteSpace], ['normal', 'start', 'nowrap', 'nowrap'], 'a text cell wraps at word boundaries; a figure cell and a head cell never wrap');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern index in ${scheme}: rows ruled --color-line, the head --color-edge, head quiet, body ink, the sorted heading and its arrow ink`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w');
    eq([css('c1').borderBottomColor, css('h2').borderBottomColor, css('h2').color, css('c1').color, css('h1').color, css('h1', '::after').color, css('cap').color],
      [role(w, '--color-line'), role(w, '--color-edge'), role(w, '--color-muted'), role(w, '--color-ink'), role(w, '--color-ink'), role(w, '--color-ink'), role(w, '--color-muted')], 'colours');
    eq(new Set([role(w, '--color-line'), role(w, '--color-edge')]).size, 2, 'the rows and the head have rules of different colours');
    const own = css('h2').color;
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-muted') !== own, true, 'the other scheme has another muted colour, so this one was read in its own scheme');
  });
}

await test('pattern index: the sort arrow follows aria-sort, none and an absent one draw none, and the sorted heading does not wrap', async () => {
  await mount(markup(14));
  const arrow = (id) => css(id, '::after').content.replace(/ \/ ""$/, '');
  eq([arrow('h1'), arrow('h2')], ['"↑"', 'none'], 'ascending, unsorted');
  $('h2').setAttribute('aria-sort', 'descending');
  eq([arrow('h2'), css('h2').color, css('h2').whiteSpace], ['"↓"', role($('w'), '--color-ink'), 'nowrap'], 'descending');
  $('h2').setAttribute('aria-sort', 'none');
  eq([arrow('h2'), css('h2').color], ['none', role($('w'), '--color-muted')], 'none');
  near(parseFloat(css('h1', '::after').marginLeft), token($('w'), '--control-gutter'), 'the arrow sits a gutter after the text');
});

await test('pattern index: a row header in the body is drawn as a cell, not as a head', async () => {
  await mount(markup(14));
  const w = $('w');
  eq([css('rh').color, css('rh').fontWeight, css('rh').textAlign], [role(w, '--color-ink'), '400', 'start'], 'colour, weight, alignment');
  near(parseFloat(css('rh').fontSize), token(w, '--type-body'), 'size');
});

await test('pattern index: the row under the pointer takes the hover role --color-hover on every cell (L-058), the others do not, and the ground does not move a row', async () => {
  await mount(markup(14, '', { body: '' }));
  $('c1').innerHTML = '<a href="#x">link</a>'; // a row that is a link is the one a pointer may tint
  const w = $('w'), before = $('r1').getBoundingClientRect().top;
  const r = $('c2').getBoundingClientRect();
  await drive([{ move: [r.x + r.width / 2, r.y + r.height / 2] }]);
  await settled();
  eq([css('c1').backgroundColor, css('c2').backgroundColor, css('c3').backgroundColor], [role(w, '--color-hover'), role(w, '--color-hover'), role(w, '--color-hover')], 'the hovered row');
  eq([css('c4').backgroundColor, css('h2').backgroundColor], ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'], 'another row and the head are not');
  near($('r1').getBoundingClientRect().top, before, 'the row did not move');
  await drive([{ move: [0, 0] }]);
});

await test('pattern index: a row that holds no link takes no hover ground under the pointer: it is not interactive', async () => {
  await mount('<div class="scope" id="w" style="font-size:14px"><table class="index"><tbody><tr><td id="n1">plain</td><td id="n2">row</td></tr><tr><td><a href="#x">link</a></td><td id="l2">row</td></tr></tbody></table></div>');
  for (const [id, tinted] of [['n2', false], ['l2', true]]) {
    const r = $(id).getBoundingClientRect();
    await drive([{ move: [r.x + r.width / 2, r.y + r.height / 2] }]);
    await settled();
    eq(css(id).backgroundColor === role($('w'), '--color-hover'), tinted, `${id} under the pointer`);
  }
  await drive([{ move: [0, 0] }]);
});

await test('pattern index: no shadow, no zebra, no box on the table or its rows', async () => {
  await mount(markup(14));
  for (const id of ['t', 'hr', 'r1', 'r2', 'c1', 'h1']) eq(css(id).boxShadow, 'none', `${id} has no shadow`);
  eq([css('r1').backgroundColor, css('r2').backgroundColor, css('c1').backgroundColor, css('c4').backgroundColor], ['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0)'], 'no zebra');
  eq([css('c1').borderLeftWidth, css('c1').borderTopWidth, css('c1').borderRightWidth], ['0px', '0px', '0px'], 'rules only under a cell');
});

await test('pattern index: hidden hides the table, the caption, the head, the body, a row and a cell, and takes no space', async () => {
  await mount(markup(14));
  for (const id of ['cap', 'hd', 'bd', 'r2', 'c2', 'h2']) {
    $(id).hidden = true;
    eq([css(id).display, h(id)], ['none', 0], `${id} hidden`);
    $(id).hidden = false;
  }
  const before = $('r3').getBoundingClientRect().top;
  $('r2').hidden = true;
  eq($('r3').getBoundingClientRect().top < before, true, 'a hidden row leaves no space');
  $('r2').hidden = false;
  $('t').hidden = true;
  eq([css('t').display, h('t')], ['none', 0], 'a hidden table');
});

await test('pattern index: a text cell wraps between words by whole lines and never inside one; a long word widens the table; a figure and a heading never break', async () => {
  await mount(markup(14));
  $('w').style.width = '300px';
  $('c1').textContent = Array.from({ length: 40 }, () => 'word').join(' ');
  await settled();
  const t = $('t'), w = $('w'), H = token(w, '--control-height'), line = token(w, '--type-line-body');
  eq(t.getBoundingClientRect().width <= 300.02, true, 'words wrap: the table stays inside its container');
  eq(h('r1') > H, true, 'the row grew');
  near((h('r1') - H) / line, Math.round((h('r1') - H) / line), 'by whole lines');
  // a figure of many digits and a heading of one word in a narrow table: each stays one line
  $('c1').textContent = 'button'; $('c3').textContent = '1234567890'; $('h3').textContent = 'Properties';
  await settled();
  near(h('r1'), H, 'a long figure is one line');
  near(h('hr'), H, 'the head row is one line');
  // a word longer than the container is not broken: the table grows wider than the container instead (the page puts it in a box that scrolls)
  $('c1').textContent = 'a'.repeat(200);
  await settled();
  eq(t.getBoundingClientRect().width > 300.02, true, 'a long word widens the table');
  near(h('r1'), H, 'and is not broken across lines');
});

for (const f of [10, 14, 22]) {
  await test(`pattern index at ${f}px: a column whose heading is data-prose is at least --layout-sidebar-width in a narrow box, and the table grows past the box`, async () => {
    await mount(markup(f));
    const w = $('w');
    w.style.width = '200px';
    $('c2').textContent = Array.from({ length: 30 }, () => 'word').join(' ');
    $('h2').setAttribute('data-prose', '');
    await settled();
    const min = token(w, '--layout-sidebar-width');
    eq($('h2').getBoundingClientRect().width >= min - 0.02, true, `the prose column is ${$('h2').getBoundingClientRect().width}, at least ${min}`);
    eq($('t').getBoundingClientRect().width > 200, true, 'the table is wider than its box');
    $('h2').removeAttribute('data-prose');
    await settled();
    eq($('h2').getBoundingClientRect().width < min, true, 'without the mark the column may be narrower');
  });
}

// L-011: a default (td[data-tokens]) never breaks inside a name.
await test('pattern index: a default breaks only after a space, never inside a token, and a token wider than its cell scrolls in the cell', async () => {
  const tok = (t) => t.split(' ').map((x) => `<span data-token>${x}</span>`).join(' ');
  await mount(`<div class="scope" id="w" style="font-size:14px;width:240px"><table class="index" data-grid id="t"><thead><tr><th scope="col" data-span="10">Default</th></tr></thead><tbody><tr><td data-tokens id="d"><code id="cd">${tok('calc(var(--control-text-edge, 0.875em) - var(--control-border, 1px)) + calc(var(--control-margin, 0.4375em) * 2) + var(--control-gutter, 1em) + var(--control-slot, 1.75em)')}</code></td></tr><tr><td data-tokens id="e"><code id="ce">${tok('var(--a-very-long-property-name-that-no-cell-can-hold-anywhere-at-all-ever-more, 1px)')}</code></td></tr></tbody></table></div>`);
  const line = token($('w'), '--type-line-body');
  const spans = [...$('cd').querySelectorAll('[data-token]')];
  eq(spans.map((x) => x.getBoundingClientRect().height <= line + 0.02), spans.map(() => true), 'each token is one line: no break inside a name or a call');
  eq($('cd').getBoundingClientRect().height > line + 0.02, true, 'the default wraps between tokens');
  const wide = $('ce');
  eq([wide.scrollWidth > wide.clientWidth, css('ce').overflowX], [true, 'auto'], 'a token wider than the cell scrolls inside it');
});

await test('pattern index: a public --pattern-index-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-index-padding-block:9px;--pattern-index-padding-inline:21px;--pattern-index-edge-padding:5px;--pattern-index-line-color:rgb(1, 2, 3);--pattern-index-head-line-color:rgb(4, 5, 6);--pattern-index-hover-bg:rgb(7, 8, 9);--pattern-index-border-width:2px;--pattern-index-head-fg:rgb(10, 11, 12);--pattern-index-sorted-fg:rgb(13, 14, 15);--pattern-index-sort-mark-fg:rgb(16, 17, 18)'));
  eq([css('c2').paddingTop, css('c2').paddingBottom, css('c2').paddingLeft, css('c1').paddingLeft, css('c3').paddingRight, css('c2').borderBottomColor, css('h2').borderBottomColor, css('c2').borderBottomWidth, css('h2').color, css('h1').color, css('h1', '::after').color],
    ['9px', '7px', '21px', '5px', '5px', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)', '2px', 'rgb(10, 11, 12)', 'rgb(13, 14, 15)', 'rgb(16, 17, 18)'], 'properties');
});

// Without the token files, at 16px, a table lays out as it does with them: the head cells set their own font size, and their fallbacks are over it.
const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async ({ tokens }) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../patterns/index/index.css', '../patterns/tag/tag.css', '../patterns/count/count.css', '../patterns/status/status.css'].map((p) => `<link rel="stylesheet" href="${abs(p)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><table class="index" id="t"><caption>C</caption><thead><tr><th id="h1" scope="col" aria-sort="ascending">Name</th><th id="h2" data-figure>N</th></tr></thead><tbody><tr id="r1"><td id="c1">x</td><td data-figure id="c2">1</td></tr><tr id="r2"><td id="c3"><span class="tag">ui</span> <span class="count">9</span> <span class="status">stable</span></td><td>y</td></tr></tbody></table></div>` });
  f.style.cssText = 'width:600px;height:400px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, rects = [...d.querySelectorAll('table.index tr, table.index th, table.index td, table.index span.tag, table.index span.count')].map((e) => [e.localName, Math.round(e.getBoundingClientRect().height * 100) / 100]);
  const pads = ['h1', 'h2', 'c1', 'c2'].map((id) => { const s = f.contentWindow.getComputedStyle(d.getElementById(id)); return [s.paddingTop, s.paddingBottom, s.paddingLeft, s.paddingRight, s.lineHeight, s.fontSize]; });
  return { rects, pads, row: d.getElementById('r1').getBoundingClientRect().height };
};
await test('pattern index: without the token files, at 16px, every height and padding of the table equals the one with them, and a row is 38px', async () => {
  const withT = await frameOf({ tokens: true }); stage.replaceChildren();
  const without = await frameOf({ tokens: false });
  eq(without.pads, withT.pads, 'cell padding, line height and size');
  eq(without.rects, withT.rects, 'the height of every row, cell, tag and count');
  near(withT.row, 38, 'a row at 16px');
});

stage.replaceChildren();
