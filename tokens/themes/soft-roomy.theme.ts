import { defineTheme } from './theme.ts';

/** Soft and Roomy: the corner pushed to the pill, every container's padding to half as much again, squircle corners, Physical, warm greys (D81, D87). */
export default defineTheme({
  id: 'soft-roomy',
  name: 'Soft and Roomy',
  sentence: 'Pushes curvature and padding up: pill controls with squircle corners, a dialog two margins rounder than its card (H / 2), one margin more around every control and half as much space again in every surface, dialog and page, in warm sand and orange, lifted by Physical.', // D89
  status: 'experimental',
  colour: {
    neutral: { light: 'sand', dark: 'sand', reason: 'Radix pairs sand with the warm hues: a grey that leans toward the orange accent' },
    accent: { light: 'orange', dark: 'orange', reason: "not one of the bright scales (sky, mint, lime, yellow, amber), so its step 9 carries the white contrast text every scale takes (Radix's scale guide)" },
  },
  material: 'physical',
  materialReason: 'soft shapes read as objects: Physical lifts a card with a lit rim, which is its border, and a cast, which a pill and a squircle take well', // D90
  constants: {
    '--radius-slope': { value: '2', reason: 'radius = 2F + offset, far above H / 2 at every size, so the clamp makes every control a pill (the cap the radius group names)' },
    '--radius-offset': { value: '0px', reason: 'with the slope 2 the line is 2F; the offset is zero, so no size escapes the cap' },
    '--radius-corner-factor': { value: '2', reason: 'the dialog adds two margins to the card\'s H / 2, where Affine adds one, so it reads rounder than the pill controls it holds; the card keeps the default H / 2' }, // D89
    '--radius-corner-style': { value: 'squircle', reason: 'the squircle corner on the seven controls, Chromium; other engines draw round, which the pill already is' }, // D87
    '--control-margin-offset': { value: '1px', reason: 'M = F − 7, two pixels over Affine\'s F − 9: every control and gap takes more room' },
    '--levels-field-gap-factor': { value: '2', reason: 'label to control and control to help sit two margins apart, not one' },
    '--levels-group-gap-factor': { value: '1', reason: 'a whole H between fields, twice Affine\'s' },
    '--levels-surface-factor': { value: '1.5', reason: 'card padding is 1.5 slots = 3F − 12 + ..., whole at every size since S is even' },
    '--levels-dialog-factor': { value: '1.5', reason: 'dialog padding is 1.5 H, whole since H\'s coefficients are even' },
    '--levels-region-factor': { value: '1.5', reason: 'sidebar padding follows the card\'s' },
    '--page-factor': { value: '2', reason: 'the page margin and the gap between surfaces in it are two H, twice Affine\'s' },
  },
});
