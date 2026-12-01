import { defineTheme } from './theme.ts';

/** Square and Dense: the corner and the margin pushed to their small ends, in a high-contrast grey, drawn as outlines (D81). Every length is still a line in F, whole at every whole size. */
export default defineTheme({
  id: 'square-dense',
  name: 'Square and Dense',
  sentence: 'Pushes curvature and padding down: square corners at every level, two pixels less margin around every control, half the padding of a card, a dialog, a sidebar and the page, drawn as outlines.',
  status: 'experimental',
  colour: {
    neutral: { light: 'gray', dark: 'gray', reason: 'the neutral Radix scale with no hue, the plainest ground for an outline drawing' },
    accent: { light: 'indigo', dark: 'indigo', reason: "not one of the bright scales (sky, mint, lime, yellow, amber), so its step 9 carries the white contrast text; indigo is the coolest, most formal of the blues (Radix's scale guide)" },
  },
  material: 'outline',
  materialReason: 'a square, dense page is drawn by its edges: no ground, a line, so the corners and the spacing carry the look',
  constants: {
    '--radius-slope': { value: '0', reason: 'the control radius is a line in F whose slope is 0, so it is the offset alone at every size, not a share of the text' },
    '--radius-offset': { value: '0px', reason: 'no corner at all: radius = 0 · F + 0, a whole zero at every size' },
    '--corner-factor': { value: '0', reason: 'each level out adds no corner step, so a card and a dialog are as square as a control' },
    '--margin-offset': { value: '-3px', reason: 'M = F − 11, two pixels under Affine\'s F − 9: the one input that tightens every control, field and gap at once, still never under the border' },
    '--row-gap-factor': { value: '1', reason: 'side-by-side controls sit one margin apart, not two (the 4px floor stays)' },
    '--surface-factor': { value: '0.5', reason: 'card padding and the gap between groups in it are half a slot, F − 4 + ..., half of Affine\'s' },
    '--dialog-factor': { value: '0.5', reason: 'dialog padding is half an H, 2F − 15 + ..., half of Affine\'s' },
    '--region-factor': { value: '0.5', reason: 'sidebar padding is half a slot' },
    '--page-factor': { value: '0.5', reason: 'the page margin and the gap between surfaces in it are half an H' },
  },
});
