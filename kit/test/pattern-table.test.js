// Tests of the table pattern (kit/patterns/table). Lane L8, recipes-pages, of docs/loops/parity/plan.md.
// A test loads its own CSS: kit/test/index.html links components only. Every expected length is a probe of its token, not a literal.
import { stage, eq, test, mount } from './harness.js';

await new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/badge/badge.css', import.meta.url).href });
  const own = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../patterns/table/table.css', import.meta.url).href });
  link.addEventListener('load', () => { own.addEventListener('load', resolve, { once: true }); own.addEventListener('error', () => reject(new Error('table.css did not load')), { once: true }); document.head.append(own); }, { once: true });
  link.addEventListener('error', () => reject(new Error('badge.css did not load')), { once: true });
  document.head.append(link);
});

const $ = (id) => document.getElementById(id);
const markup = (f, extra = '') => `<div class="scope" id="w" style="font-size:${f}px;${extra}"><table class="table" id="t"><caption id="cap">Settings</caption>`
  + '<thead><tr><th id="hn" scope="col" aria-sort="ascending">Name</th><th id="hs" scope="col" aria-sort="descending">Status</th><th id="hp" scope="col">Plain</th><th id="hf" scope="col" data-figure>Default</th></tr></thead>'
  + '<tbody><tr><td id="c1">size</td><td id="c2"><span class="badge" id="b">New</span></td><td id="c3">x</td><td id="f1" data-figure>1,234.50</td></tr>'
  + '<tr><td>density</td><td>y</td><td>z</td><td id="f2" data-figure>1.5</td></tr></tbody></table></div>';
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const role = (at, name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const textRight = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().right; };

for (const f of [10, 14, 22]) {
  await test(`pattern table at ${f}px: cells --margin above and below and --text-edge at the sides, a --border rule under each, figures end-aligned in the mono face, a caret on a sorted heading at --gutter`, async () => {
    await mount(markup(f));
    const w = $('w'), c = getComputedStyle($('c1')), fig = $('f1'), fc = getComputedStyle(fig);
    near(parseFloat(c.paddingTop), token(w, '--margin'), 'padding top');
    near(parseFloat(c.paddingBottom), token(w, '--margin'), 'padding bottom');
    near(parseFloat(c.paddingLeft), token(w, '--text-edge'), 'padding left');
    near(parseFloat(c.paddingRight), token(w, '--text-edge'), 'padding right');
    near(parseFloat(c.borderBottomWidth), token(w, '--border'), 'rule width');
    near(parseFloat(getComputedStyle($('hn')).borderBottomWidth), token(w, '--border'), 'heading rule width');
    eq(c.borderBottomStyle, 'solid', 'rule style');
    eq(parseFloat(c.borderTopWidth) + parseFloat(c.borderLeftWidth) + parseFloat(c.borderRightWidth), 0, 'no other rule');
    // a figure: end-aligned (its text ends one padding from the cell's end), tabular numerals, the mono face
    near($('f1').getBoundingClientRect().right - textRight(fig), token(w, '--text-edge'), 'figure text from the end edge');
    const range = document.createRange(); range.selectNodeContents($('c1'));
    near(range.getBoundingClientRect().left - $('c1').getBoundingClientRect().left, token(w, '--text-edge'), 'text from the start edge');
    eq(fc.fontVariantNumeric, 'tabular-nums', 'tabular figures');
    eq(/monospace/.test(fc.fontFamily), true, `mono face (${fc.fontFamily})`);
    eq([getComputedStyle($('c1')).fontVariantNumeric, /monospace/.test(c.fontFamily)], ['normal', false], 'a text cell is neither');
    eq(['end', 'right'].includes(getComputedStyle($('hf')).textAlign), true, 'a figure heading is end-aligned too');
    // the caret
    const up = getComputedStyle($('hn'), '::after'), down = getComputedStyle($('hs'), '::after'), none = getComputedStyle($('hp'), '::after');
    eq([up.content, down.content], ['"▲"', '"▼"'], 'carets');
    eq(['none', 'normal'].includes(none.content), true, `no caret without aria-sort (${none.content})`);
    near(parseFloat(up.marginLeft), token(w, '--gutter'), 'caret gap');
    // a badge in a row fits its cell
    const b = $('b').getBoundingClientRect(), cell = $('c2').getBoundingClientRect();
    // engines place a collapsed border's half in the cell differently, so the two gaps may differ by the rule's width and no more
    const above = b.top - cell.top - parseFloat(getComputedStyle($('c2')).paddingTop), below = cell.bottom - b.bottom - parseFloat(getComputedStyle($('c2')).paddingBottom);
    eq(Math.abs(above - below) <= token(w, '--border') + 0.02, true, `badge centred in its cell (gaps ${above} and ${below})`);
  });
}

for (const f of [10, 14, 22]) {
  await test(`pattern table at ${f}px: every body row, with a badge or not, is --line-body plus two --margin plus the rule; the same in a .scope as the line of that scope`, async () => {
    await mount(markup(f));
    const w = $('w'), want = token(w, '--line-body') + 2 * token(w, '--margin') + token(w, '--border');
    const rows = [...document.querySelectorAll('#t tbody tr')].map((r) => r.getBoundingClientRect().height);
    near(rows[0], want, 'row with a badge');
    near(rows[1], want, 'text row');
    near(parseFloat(getComputedStyle($('c1')).lineHeight), token(w, '--line-body'), 'cell line height');
  });
}

for (const scheme of ['light', 'dark']) {
  await test(`pattern table in ${scheme}: rules --color-line, text --color-ink, headings and caption --color-quiet, the sorted heading --color-ink and its caret --color-accent`, async () => {
    await mount(markup(14, `color-scheme:${scheme}`));
    const w = $('w'), at = (id, p = null) => getComputedStyle($(id), p);
    eq([at('c1').color, at('hp').color, at('cap').color], [role(w, '--color-ink'), role(w, '--color-quiet'), role(w, '--color-quiet')], 'cell, heading, caption');
    eq([at('c1').borderBottomColor, at('hn').borderBottomColor], [role(w, '--color-line'), role(w, '--color-line')], 'rule');
    eq([at('hn').color, at('hn', '::after').color], [role(w, '--color-ink'), role(w, '--color-accent')], 'sorted heading and caret');
    const own = at('c1').color;
    w.style.colorScheme = scheme === 'dark' ? 'light' : 'dark';
    eq(role(w, '--color-ink') !== own, true, 'the other scheme has another ink, so this one was read in its own scheme');
  });
}

await test('pattern table: a public --pattern-table-* property on an ancestor reaches it', async () => {
  await mount(markup(14, '--pattern-table-padding-block:20px;--pattern-table-border-width:2px;--pattern-table-border-color:rgb(1, 2, 3);--pattern-table-head-fg:rgb(4, 5, 6);--pattern-table-caret-gap:9px;--pattern-table-figure-font:Georgia, serif'));
  const c = getComputedStyle($('c1'));
  eq([c.paddingTop, c.borderBottomWidth, c.borderBottomColor, getComputedStyle($('hp')).color, getComputedStyle($('hn'), '::after').marginLeft, getComputedStyle($('f1')).fontFamily],
    ['20px', '2px', 'rgb(1, 2, 3)', 'rgb(4, 5, 6)', '9px', 'Georgia, serif'], 'properties');
});

stage.replaceChildren();
