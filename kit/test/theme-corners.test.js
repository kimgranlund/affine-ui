// A theme sets the card's corner (L-129, Q30 answered "Yes"): --surface-radius is --surface-radius-factor × H, 0.5 by default (D89), and a dialog's is that plus --corner-factor × M.
// Each theme's built file is linked here and applied on the root, as a theme only applies there (L-063); the corners are measured on a card, a card at level dialog and the dialog pattern at 10, 14 and 22px.
import { test, mount } from './harness.js';

const load = (href) => new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  link.addEventListener('load', resolve, { once: true });
  link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
  document.head.append(link);
});
await load('../patterns/dialog/dialog.css');
const THEMES = ['square-dense', 'editorial', 'soft-roomy'];
for (const t of THEMES) await load(`../../tokens/tokens.theme-${t}.css`);

/** Each theme's expected corners at 10, 14 and 22px: the card, then the dialog. Affine's are H / 2 and H / 2 + M (D89); Square and Dense's are square (0 × H, then 0 + 0 × M); Editorial's cards are square and its dialog one margin round (L-130); Soft and Roomy keep H / 2 and add 2M. */
const EXPECT = {
  affine: { card: [7, 15, 31], dialog: [8, 20, 44] },
  'square-dense': { card: [0, 0, 0], dialog: [0, 0, 0] },
  editorial: { card: [0, 0, 0], dialog: [1, 5, 13] }, // square cards (L-130); the dialog one margin round
  'soft-roomy': { card: [9, 17, 33], dialog: [15, 31, 63] },
};
const SIZES = [10, 14, 22];
const markup = SIZES.map((f) => `<div class="scope" style="font-size:${f}px" data-f="${f}"><ui-card><p>Card</p></ui-card><ui-card level="dialog"><p>Dialog</p></ui-card>`
  + '<dialog class="dialog" aria-label="Dialog"><p>Dialog</p></dialog></div>').join('');
const corner = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius);

for (const [id, want] of Object.entries(EXPECT)) {
  await test(`theme corners: under ${id} a card's corner is ${want.card.join(', ')}px and a dialog's ${want.dialog.join(', ')}px at 10, 14 and 22px (the card a theme's --surface-radius-factor × H, the dialog that plus --corner-factor × M)`, async () => {
    const root = document.documentElement;
    if (id === 'affine') root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', id);
    try {
      await mount(markup);
      const got = { card: [], cardDialog: [], dialog: [] };
      for (const scope of document.querySelectorAll('[data-f]')) {
        got.card.push(corner(scope.querySelector('ui-card:not([level])')));
        got.cardDialog.push(corner(scope.querySelector('ui-card[level="dialog"]')));
        got.dialog.push(corner(scope.querySelector('dialog.dialog')));
      }
      const off = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 0.01);
      if (off(got.card, want.card)) throw new Error(`${id}: the card's corner at 10, 14, 22px: expected ${want.card.join(', ')}, got ${got.card.join(', ')}`);
      if (off(got.cardDialog, want.dialog)) throw new Error(`${id}: a card at level dialog: expected ${want.dialog.join(', ')}, got ${got.cardDialog.join(', ')}`);
      if (off(got.dialog, want.dialog)) throw new Error(`${id}: the dialog pattern: expected ${want.dialog.join(', ')}, got ${got.dialog.join(', ')}`);
    } finally { root.removeAttribute('data-affine-theme'); }
  });
}
