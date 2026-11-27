import { defineTheme } from './theme.ts';

/** Affine: today's inputs, with no override. Its built file sets nothing, so a page with it reads exactly as one without. */
export default defineTheme({
  id: 'affine',
  name: 'Affine',
  sentence: 'The system as it ships: every input at its default, slate and sand neutrals, a blue accent, Flat.',
  status: 'experimental',
  colour: {},
  material: 'flat',
});
