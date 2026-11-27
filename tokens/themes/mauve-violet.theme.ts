import { defineTheme } from './theme.ts';

/** Mauve and Violet: a colour-only swap of two role scales (D76). Every length, face and material is Affine's. */
export default defineTheme({
  id: 'mauve-violet',
  name: 'Mauve and Violet',
  sentence: 'Affine with warm purple-grey neutrals and a violet accent, colour only.',
  status: 'experimental',
  colour: {
    neutral: { light: 'mauve', dark: 'mauve', reason: "Radix pairs mauve with the purple hues: a grey that leans toward the violet accent" },
    accent: { light: 'violet', dark: 'violet', reason: "not one of the bright scales (sky, mint, lime, yellow, amber), so its step 9 carries the white contrast text every scale takes, as blue does (Radix's scale guide)" },
  },
  material: 'flat',
});
