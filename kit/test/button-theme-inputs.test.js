// Two theme inputs read by the button (L-135): how wide its ends are, as shares of H (--end-cell-share, --end-empty-share in the control group), and its label's case and tracking
// (--label-case, --label-tracking in the type group). Set on a scope, read at 10, 14 and 22px; the button's own properties still win; the defaults draw what the button drew before.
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

await test('button inputs: with no input the cells are H − 2B and the empty end H / 2 − B, at md and sm, and the label is as written, untracked', async () => {
  await mount(markup(''));
  for (const f of SIZES) {
    const r = read(f);
    eq([r.height, r.cell, r.empty], [H[f], H[f] - 2, H[f] / 2 - 1], `md at ${f}px`);
    near(r.smCell, r.smHeight - 2, `sm cell at ${f}px`); near(r.smEmpty, r.smEHeight / 2 - 1, `sm empty at ${f}px`);
    const b = document.getElementById('e' + f), s = getComputedStyle(b);
    eq([s.textTransform, sp(s.letterSpacing), sp(s.textIndent)], ['none', 0, 0], `label at ${f}px`);
  }
});

await test('button inputs: --end-cell-share and --end-empty-share on a scope set the cells and the empty end as shares of H at 10, 14 and 22px, whole at md', async () => {
  await mount(markup('--end-cell-share:1.5;--end-empty-share:1'));
  for (const f of SIZES) {
    const r = read(f);
    eq([r.cell, r.empty], [1.5 * H[f] - 2, H[f] - 1], `md at ${f}px`);
    near(r.smCell, 1.5 * r.smHeight - 2, `sm cell at ${f}px`); near(r.smEmpty, r.smEHeight - 1, `sm empty at ${f}px`);
    if (r.cell % 1 || r.empty % 1) throw new Error(`a fractional end at ${f}px`);
  }
});

await test('button inputs: the button\'s own --button-cell-width and --button-end-width win over the shares', async () => {
  await mount(markup('--end-cell-share:1.5;--end-empty-share:1', 'style="--button-cell-width:20px;--button-end-width:9px"'));
  for (const f of SIZES) { const r = read(f); eq([r.cell, r.empty], [20, 9], `at ${f}px`); }
});

await test('button inputs: --label-case and --label-tracking on a scope make the label uppercase and tracked, indented by its spacing, scaling with the text', async () => {
  await mount(markup('--label-case:uppercase;--label-tracking:0.16em'));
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
  await mount(markup('--label-case:uppercase;--label-tracking:0.16em', 'style="--button-text-transform:none;--button-letter-spacing:0px"'));
  for (const f of SIZES) { const s = getComputedStyle(document.getElementById('e' + f)); eq([s.textTransform, sp(s.letterSpacing)], ['none', 0], `at ${f}px`); }
});
