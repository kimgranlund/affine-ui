import { defineTheme } from './theme.ts';

/** Square and Dense: the control corner and the margin pushed to their small ends, in a high-contrast grey, drawn as outlines (D81). Every length is still a line in F, whole at every whole size. Its surfaces go square too (D92, L-129): a card's corner is 0 × H and a dialog's adds 0 × M, so every control's, card's and dialog's corner is 0; a radio's mark and a switch's track and thumb stay round. */
export default defineTheme({
  id: 'square-dense',
  name: 'Square and Dense',
  sentence: 'Pushes curvature and padding down: square controls, cards and dialogs, two pixels less margin around every control, half the padding of a card, a dialog, a sidebar and the page, drawn as outlines.',
  status: 'experimental',
  colour: {
    neutral: { light: 'gray', dark: 'gray', reason: 'the neutral Radix scale with no hue, the plainest ground for an outline drawing' },
    accent: { light: 'indigo', dark: 'indigo', reason: "not one of the bright scales (sky, mint, lime, yellow, amber), so its step 9 carries the white contrast text; indigo is the coolest, most formal of the blues (Radix's scale guide)" },
  },
  material: 'outline',
  materialReason: 'a square, dense page is drawn by its edges: no ground, a line, so the control corners and the spacing carry the look; the one border is the line, and a solid button, which draws none, keeps its fill', // D90
  constants: {
    '--radius-slope': { value: '0', reason: 'the control radius is a line in F whose slope is 0, so it is the offset alone at every size, not a share of the text' },
    '--radius-offset': { value: '0px', reason: 'no corner on a control, a badge, a kbd or a tag: radius = 0 · F + 0, a whole zero at every size' },
    '--radius-surface-factor': { value: '0', reason: 'a card, a popover, an alert or a toast is square around its square controls: its corner is 0 × H, a whole zero at every size' }, // D92, L-129
    '--radius-corner-factor': { value: '0', reason: 'the dialog adds no corner step to the card\'s, so a dialog is square as a card is: 0 + 0 × M' },
    '--control-margin-offset': { value: '-3px', reason: 'M = F − 11, two pixels under Affine\'s F − 9: the one input that tightens every control, field and gap at once, still never under the border' },
    '--control-row-gap-factor': { value: '1', reason: 'side-by-side controls sit one margin apart, not two (the 4px floor stays)' },
    '--levels-surface-factor': { value: '0.5', reason: 'card padding and the gap between groups in it are half a slot, F − 4 + ..., half of Affine\'s' },
    '--levels-dialog-factor': { value: '0.5', reason: 'dialog padding is half an H, 2F − 15 + ..., half of Affine\'s' },
    '--levels-region-factor': { value: '0.5', reason: 'sidebar padding is half a slot' },
    '--page-factor': { value: '0.5', reason: 'the page margin and the gap between surfaces in it are half an H' },
  },
});
