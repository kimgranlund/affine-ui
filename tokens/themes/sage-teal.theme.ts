import { defineTheme } from './theme.ts';

/** Sage and Teal: a colour-only swap of two role scales (D76). Every length, face and material is Affine's. */
export default defineTheme({
  id: 'sage-teal',
  name: 'Sage and Teal',
  sentence: 'Affine with green-grey neutrals and a teal accent, colour only.',
  status: 'experimental',
  colour: {
    neutral: { light: 'sage', dark: 'sage', reason: 'Radix pairs sage with the green hues: a grey that leans toward the teal accent' },
    accent: { light: 'teal', dark: 'teal', reason: "not one of the bright scales (sky, mint, lime, yellow, amber), so its step 9 carries the white contrast text every scale takes, as blue does (Radix's scale guide)" },
  },
  material: 'flat',
});
