import { defineTheme } from './theme.ts';

/** Glass: Liquid Glass, near-pill corners and a softer, longer cast (D77, D82). */
export default defineTheme({
  id: 'glass',
  name: 'Glass',
  sentence: 'Pushes material and elevation: Liquid Glass faces with near-pill corners, a cast that is longer and fainter, and a little more gap between controls, in slate and cyan.',
  status: 'experimental',
  colour: {
    neutral: { light: 'slate', dark: 'slate', reason: 'the cool grey of the default light scheme, so glass sits on a blue-grey ground' },
    accent: { light: 'cyan', dark: 'cyan', reason: "not one of the bright scales (sky, mint, lime, yellow, amber), so its step 9 carries the white contrast text; cyan is clear water (Radix's scale guide)" },
  },
  material: 'liquid-glass',
  materialReason: 'a translucent face, a lit rim that is the border itself and a blur of what is behind: the lens where the engine draws it', // D90
  elevation: {
    '--elevation-blur': { value: '3', reason: 'each layer blurs three times its drop, not two: a cast that diffuses as light through glass' },
    '--elevation-ratio': { value: '3', reason: 'each key layer drops three times the one nearer: a longer cast' },
    '--elevation-light-budget': { value: '0.14', reason: 'the key layers sum to 0.14, not 0.22: fainter on a light ground, where glass casts little' },
  },
  constants: {
    '--radius-offset': { value: '0px', reason: 'radius = F + 0 (the slope stays 1), six pixels over Affine\'s and one under the pill cap at 14px: near-pill at every size' },
    '--control-margin-offset': { value: '0px', reason: 'M = F − 8, one pixel over Affine\'s: controls a little taller' },
    '--control-row-gap-factor': { value: '3', reason: 'side-by-side controls sit three margins apart: panes of glass need air to show what is behind' },
  },
});
