// Two theme inputs read by the button (L-135): how wide its ends are, as shares of H (--control-end-cell-share, and --control-end-empty-share, which an empty end takes when it is more than two margins, D256, in the control group), and its label's case and tracking
// (--type-label-case, --type-label-tracking in the type group). Set on a scope, read at 10, 14 and 22px; the button's own properties still win; the defaults draw what the button drew before.
import { eq, test, mount } from './harness.js';

const SIZES = [10, 14, 22], H = { 10: 14, 14: 30, 22: 62 };
const markup = (style, own = '') => SIZES.map((f) => `<div class="scope" style="font-size:${f}px;${style}" data-f="${f}">`
  + `<ui-button id="i${f}" ${own}><ui-icon name="plus"></ui-icon>Label</ui-button><ui-button id="e${f}" ${own}>Label</ui-button>`
  + `<ui-button id="s${f}" size="sm"><ui-icon name="plus"></ui-icon>Label</ui-button><ui-button id="t${f}" size="sm">Label</ui-button></div>`).join('');
const read = (f) => {
  const $ = (p) => document.getElementById(p + f);
  const cs = (el, p) => parseFloat(getComputedStyle(el, p).paddingInlineEnd);
  const sm = $('s').getBoundingClientRect().height, smE = $('t').getBoundingClientRect().height;
  return { height: $('i').getBoundingClientRect().height, cell: $('i').querySelector('ui-icon').getBoundingClientRect().width, empty: cs($('e'), '::after'),
    smHeight: sm, smCell: $('s').querySelector('ui-icon').getBoundingClientRect().width, smEmpty: cs($('t'), '::after'), smEHeight: smE };
};
const sp = (v) => parseFloat(v) || 0; // zero spacing computes as `normal`
const near = (a, b, what) => { if (Math.abs(a - b) > 0.01) throw new Error(`${what}: expected ${b}, got ${a}`); };

await test('button inputs: with no input the cells are H − 2B and the empty end 2M − B at md and at most half the height less B at sm, and the label is as written, untracked', async () => {
  await mount(markup(''));
  for (const f of SIZES) {
    const r = read(f);
    eq([r.height, r.cell, r.empty], [H[f], H[f] - 2, 2 * (f - 9) - 1], `md at ${f}px`);
    near(r.smCell, r.smHeight - 2, `sm cell at ${f}px`); near(r.smEmpty, Math.min(r.smEHeight / 2, 2 * (f - 9)) - 1, `sm empty at ${f}px`);
    const b = document.getElementById('e' + f), s = getComputedStyle(b);
    eq([s.textTransform, sp(s.letterSpacing), sp(s.textIndent)], ['none', 0, 0], `label at ${f}px`);
  }
});

await test('button inputs: --control-end-cell-share and --control-end-empty-share on a scope set the cells and the empty end as shares of H at 10, 14 and 22px, whole at md', async () => {
  await mount(markup('--control-end-cell-share:1.5;--control-end-empty-share:1'));
  for (const f of SIZES) {
    const r = read(f);
    eq([r.cell, r.empty], [1.5 * H[f] - 2, H[f] - 1], `md at ${f}px`);
    near(r.smCell, 1.5 * r.smHeight - 2, `sm cell at ${f}px`); near(r.smEmpty, r.smEHeight - 1, `sm empty at ${f}px`);
    if (r.cell % 1 || r.empty % 1) throw new Error(`a fractional end at ${f}px`);
  }
});

await test('button inputs: a share of 0.5 is the H / 2 end of before D256, and a share under two margins changes nothing, at md; at sm the share is of its own height', async () => {
  for (const [share, want] of [[0.5, (f) => H[f] / 2 - 1], [0.1, (f) => Math.max(0.1 * H[f], 2 * (f - 9)) - 1]]) {
    await mount(markup(`--control-end-empty-share:${share}`));
    for (const f of SIZES) { const r = read(f); near(r.empty, want(f), `share ${share} md at ${f}px`); near(r.smEmpty, Math.max(share * r.smEHeight, Math.min(r.smEHeight / 2, 2 * (f - 9))) - 1, `share ${share} sm at ${f}px`); }
  }
});

await test('button inputs: the button\'s own --button-cell-width and --button-end-width win over the shares', async () => {
  await mount(markup('--control-end-cell-share:1.5;--control-end-empty-share:1', 'style="--button-cell-width:20px;--button-end-width:9px"'));
  for (const f of SIZES) { const r = read(f); eq([r.cell, r.empty], [20, 9], `at ${f}px`); }
});

await test('button inputs: --type-label-case and --type-label-tracking on a scope make the label uppercase and tracked, indented by its spacing, scaling with the text', async () => {
  await mount(markup('--type-label-case:uppercase;--type-label-tracking:0.16em'));
  for (const f of SIZES) {
    for (const id of ['e', 'i', 't']) {
      const s = getComputedStyle(document.getElementById(id + f)), want = 0.16 * parseFloat(s.fontSize);
      eq(s.textTransform, 'uppercase', `${id} case at ${f}px`); near(sp(s.letterSpacing), want, `${id} spacing at ${f}px`); near(parseFloat(s.textIndent), want, `${id} indent at ${f}px`);
    }
    // the ends are untouched by the label's inputs
    eq(read(f).cell, H[f] - 2, `cell at ${f}px`);
  }
});

await test('button inputs: the button\'s own --button-text-transform and --button-letter-spacing win over the type inputs', async () => {
  await mount(markup('--type-label-case:uppercase;--type-label-tracking:0.16em', 'style="--button-text-transform:none;--button-letter-spacing:0px"'));
  for (const f of SIZES) { const s = getComputedStyle(document.getElementById('e' + f)); eq([s.textTransform, sp(s.letterSpacing)], ['none', 0], `at ${f}px`); }
});

// A tracked label's indent balances the spacing after its last letter; one icon alone has no label, so a tracking must not widen it or move its glyph (L-146).
const lone = (style) => SIZES.map((f) => `<div class="scope" style="font-size:${f}px;${style}" data-f="${f}"><ui-button id="m${f}" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button>`
  + `<ui-button id="n${f}" size="sm" aria-label="Add"><ui-icon name="plus"></ui-icon></ui-button></div>`).join('');
const loneBoxes = (f) => ['m', 'n'].map((p) => {
  const b = document.getElementById(p + f), r = b.getBoundingClientRect(), i = b.querySelector('ui-icon').getBoundingClientRect();
  return { w: r.width, h: r.height, dx: (i.left + i.width / 2) - (r.left + r.width / 2) };
});

await test('button inputs: an icon-only button, md and sm, is the same square under a label tracking as with none, its glyph exactly on its centre, at 10, 14 and 22px', async () => {
  await mount(lone(''));
  const base = SIZES.map(loneBoxes);
  await mount(lone('--type-label-case:uppercase;--type-label-tracking:0.12em'));
  SIZES.forEach((f, k) => loneBoxes(f).forEach((b, j) => {
    const w = base[k][j], what = `${j ? 'sm' : 'md'} at ${f}px`;
    near(b.w, w.w, `width ${what}`); near(b.h, w.h, `height ${what}`); near(b.w, b.h, `square ${what}`); near(b.dx, 0, `glyph off centre ${what}`);
  }));
});

await test('button inputs: Editorial\'s built theme sets a text button in capitals, tracked 0.12em, with an empty end of a whole H less the border, and keeps an icon-only button square', async () => {
  const href = new URL('../../tokens/tokens.theme-editorial.css', import.meta.url).href;
  if (![...document.styleSheets].some((x) => x.href === href)) await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
    link.addEventListener('load', resolve, { once: true }); link.addEventListener('error', () => reject(new Error('editorial theme did not load')), { once: true });
    document.head.append(link);
  });
  const root = document.documentElement;
  root.setAttribute('data-affine-theme', 'editorial');
  try {
    await mount(markup('') + lone(''));
    for (const f of SIZES) {
      const e = document.getElementById('e' + f), s = getComputedStyle(e);
      eq(s.textTransform, 'uppercase', `case at ${f}px`); near(sp(s.letterSpacing), 0.12 * f, `tracking at ${f}px`);
      near(read(f).empty, H[f] - 1, `empty end at ${f}px`);
      const [m, n] = loneBoxes(f);
      near(m.w, H[f], `lone md width at ${f}px`); near(m.h, H[f], `lone md height at ${f}px`); near(m.dx, 0, `lone md glyph at ${f}px`);
      near(n.w, n.h, `lone sm square at ${f}px`); near(n.dx, 0, `lone sm glyph at ${f}px`);
    }
  } finally { root.removeAttribute('data-affine-theme'); }
});

await test('button inputs: a kbd, a badge, a tag and a count inside a button under a label case and tracking keep their own case and spacing (D96, D97)', async () => {
  await Promise.all(['kbd', 'badge', 'tag', 'count'].map((id) => new Promise((resolve, reject) => {
    const href = new URL(`../patterns/${id}/${id}.css`, import.meta.url).href;
    if ([...document.styleSheets].some((sheet) => sheet.href === href)) return resolve();
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href });
    link.addEventListener('load', resolve, { once: true }); link.addEventListener('error', () => reject(new Error(`${id}.css did not load`)), { once: true });
    document.head.append(link);
  })));
  await mount(SIZES.map((f) => `<div class="scope" style="font-size:${f}px;--type-label-case:uppercase;--type-label-tracking:0.12em">`
    + `<ui-button id="k${f}">Find<kbd class="kbd">Ctrl</kbd></ui-button><ui-button id="b${f}">Inbox<span class="badge">new</span></ui-button>`
    + `<ui-button id="g${f}">Release<span class="tag">v1.2</span></ui-button><ui-button id="c${f}">Inbox<span class="count">3</span></ui-button></div>`).join(''));
  for (const f of SIZES) {
    for (const [id, sel] of [['k', 'kbd'], ['b', '.badge'], ['g', '.tag'], ['c', '.count']]) {
      const el = document.getElementById(id + f).querySelector(sel), s = getComputedStyle(el);
      eq(getComputedStyle(el.parentElement).textTransform, 'uppercase', `${sel}'s button is capitalised at ${f}px`);
      eq(s.textTransform, 'none', `${sel} case at ${f}px`); eq(sp(s.letterSpacing), 0, `${sel} spacing at ${f}px`); eq(parseFloat(s.textIndent), 0, `${sel} indent at ${f}px`);
    }
  }
});
