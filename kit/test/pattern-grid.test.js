// Tests of the grid pattern (kit/patterns/grid). Lane L4 of the pages plan. A test loads its own CSS; every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/grid/grid.css', import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error('grid.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const cells = (n) => Array.from({ length: n }, (_, i) => `<li id="c${i}"><a href="#x${i}" id="a${i}">Cell ${i}</a><p id="p${i}">Text</p></li>`).join('');
const markup = (f, width, { n = 5, extra = '' } = {}) => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><ul class="grid" id="g" aria-label="Test" style="width:${width}">${cells(n)}</ul></div>`;
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const box = (id) => $(id).getBoundingClientRect();
const columns = (n) => new Set(Array.from({ length: n }, (_, i) => Math.round(box(`c${i}`).left * 100))).size;
const css = (id) => getComputedStyle($(id));

for (const f of [10, 14, 22]) {
  await test(`pattern grid at ${f}px: cells of at least --layout-sidebar-width fill each row, auto-fill, and share the width`, async () => {
    await mount(markup(f, '100%'));
    const w = $('w'), min = token(w, '--layout-sidebar-width'), b = token(w, '--control-border');
    for (const [k, width] of [[1, min + b - 1], [2, 2 * min + b + 1], [3, 3 * min + b + 1], [4, 4 * min + 2 * b]]) {
      $('g').style.width = `${width}px`;
      eq(columns(5), Math.min(k, 5), `${width}px wide holds ${k} column(s)`);
    }
    $('g').style.width = `${3 * min + 3}px`;
    for (let i = 0; i < 3; i++) eq(box(`c${i}`).width >= min - 0.02, true, `cell ${i} is at least the sidebar width`);
    near(box('c0').width, box('c1').width, 'cells share the width');
    $('g').style.width = `${Math.max(1, min / 2)}px`;
    near(box('c0').width, min / 2 - b, 'a list narrower than the minimum is one column, held to the list (less its start rule)');
  });

  await test(`pattern grid at ${f}px: a cell is padded one --levels-surface-padding and holds its content one --levels-field-gap apart, on the mid rung`, async () => {
    await mount(markup(f, `${3 * 2 * 400}px`));
    const w = $('w'), pad = token(w, '--levels-surface-padding');
    const s = css('c0');
    near(parseFloat(s.paddingTop), pad, 'padding above'); near(parseFloat(s.paddingLeft), pad, 'padding at the start'); near(parseFloat(s.paddingBottom), pad, 'padding below'); near(parseFloat(s.paddingRight), pad, 'padding at the end');
    near(box('p0').top - box('a0').bottom, token(w, '--levels-field-gap'), 'content gap');
    eq(s.backgroundColor, role(w, '--color-mid'), 'on the mid rung');
    eq(css('g').boxShadow, 'none', 'no shadow');
  });

  await test(`pattern grid at ${f}px: one --control-border rule of --color-line along each cell's end and bottom and the list's top and start, none elsewhere, and the cells touch`, async () => {
    await mount(markup(f, '100%'));
    const w = $('w'), min = token(w, '--layout-sidebar-width'), b = token(w, '--control-border');
    $('g').style.width = `${3 * min + 3}px`;
    const line = role(w, '--color-line'), s = css('c0'), g = css('g');
    eq([s.borderBottomColor, s.borderRightColor, g.borderTopColor, g.borderLeftColor], [line, line, line, line], 'rule colours');
    near(parseFloat(s.borderBottomWidth), b, 'cell bottom'); near(parseFloat(s.borderRightWidth), b, 'cell end');
    near(parseFloat(g.borderTopWidth), b, 'list top'); near(parseFloat(g.borderLeftWidth), b, 'list start');
    eq([s.borderTopWidth, s.borderLeftWidth, g.borderRightWidth, g.borderBottomWidth], ['0px', '0px', '0px', '0px'], 'no rule on the other sides: no doubled rule');
    near(box('c1').left, box('c0').right, 'cells in a row touch'); near(box('c3').top, box('c0').bottom, 'rows touch');
    near(box('c0').left, box('g').left + b, 'the first cell starts inside the list rule');
    eq(g.backgroundColor, 'rgba(0, 0, 0, 0)', 'the list has no ground: the empty part of a short last row is the mid ground, not line colour');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern grid in ${scheme}: cells on --color-mid, rules --color-line`, async () => {
    await mount(markup(14, '900px', { extra: `color-scheme:${scheme}` }));
    const w = $('w'), own = css('c0').backgroundColor;
    eq([css('c0').backgroundColor, css('c0').borderBottomColor], [role(w, '--color-mid'), role(w, '--color-line')], 'colours');
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-mid') !== own, true, 'the other scheme has another mid rung, so this one was read in its own scheme');
  });
}

await test('pattern grid: a list of five in rows of three is not squared off: the last row has two cells, the rest is not drawn', async () => {
  await mount(markup(14, '100%'));
  const min = token($('w'), '--layout-sidebar-width');
  $('g').style.width = `${3 * min + 3}px`;
  eq([columns(5), box('c3').top > box('c0').top, box('c4').top === box('c3').top, box('c4').right < box('g').right - 1], [3, true, true, true], 'two cells in the last row, the third slot left empty');
});

await test('pattern grid: hidden hides the list and a cell, which leaves no gap', async () => {
  await mount(markup(14, '100%'));
  $('g').style.width = '900px';
  const before = box('c1').left;
  $('c0').hidden = true;
  eq([css('c0').display, box('c0').height, box('c1').left < before], ['none', 0, true], 'a hidden cell');
  $('c0').hidden = false;
  $('g').hidden = true;
  eq([css('g').display, box('g').height], ['none', 0], 'a hidden list');
});

for (const f of [10, 14, 22]) {
  await test(`pattern grid at ${f}px: at 380px nothing scrolls sideways, one column, however long a word`, async () => {
    await mount(markup(f, '100%', { n: 3 }));
    $('w').style.width = '380px';
    $('p0').textContent = 'word '.repeat(10);
    await new Promise((r) => requestAnimationFrame(r));
    eq(document.documentElement.scrollWidth <= document.documentElement.clientWidth, true, 'the page does not scroll sideways');
    eq($('g').scrollWidth <= $('g').clientWidth, true, 'the list does not overflow');
    eq(columns(3) <= 2 && box('c0').right <= box('g').right + 0.02, true, 'cells inside the list');
  });
}

await test('pattern grid: a public --pattern-grid-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '1200px', { extra: '--pattern-grid-cell-width:200px;--pattern-grid-padding:7px;--pattern-grid-gap:9px;--pattern-grid-rule-width:3px;--pattern-grid-rule-color:rgb(1, 2, 3);--pattern-grid-bg:rgb(4, 5, 6)' }));
  const s = css('c0');
  eq([columns(5), s.paddingTop, s.borderBottomWidth, s.borderBottomColor, s.backgroundColor, css('g').borderTopWidth], [5, '7px', '3px', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)', '3px'], 'properties');
  near(box('p0').top - box('a0').bottom, 9, 'gap');
  near(box('c0').width, (1200 - 3) / 5, 'five of 200px at most fit; they share the width');
});

const frameOf = async (tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../patterns/grid/grid.css'].map((h) => `<link rel="stylesheet" href="${new URL(h, import.meta.url).href}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px"><ul class="grid" id="g" style="width:900px">${cells(5)}</ul></div>` });
  f.style.cssText = 'width:1000px;height:600px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  return [...d.querySelectorAll('li')].map((e) => { const r = e.getBoundingClientRect(), s = w.getComputedStyle(e); return [Math.round(r.width * 100) / 100, s.paddingTop, s.rowGap, s.borderBottomWidth]; })
    .concat([[...d.querySelectorAll('li')].map((e) => Math.round(e.getBoundingClientRect().left))]);
};
await test('pattern grid: without the token files, at 16px, the cells have the widths, padding and rules they have with them', async () => {
  const a = await frameOf(true); stage.replaceChildren();
  const b = await frameOf(false);
  eq(b.map((x) => (Array.isArray(x) ? x.slice(0, 1) : x)).length, a.length, 'same count');
  eq(b.map((x) => x.slice(1)), a.map((x) => x.slice(1)), 'padding, gap and rule');
  near(a[0][0] - (b[0][0]), 0, 'the first cell width');
});

stage.replaceChildren();
