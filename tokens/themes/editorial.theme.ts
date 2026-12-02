import { defineTheme } from './theme.ts';

/** Editorial: the type scale and the space tiers pushed apart, small corners, a serif for the display roles, Flat (D76, D81). */
export default defineTheme({
  id: 'editorial',
  name: 'Editorial',
  sentence: 'Pushes the type scale and the space tiers: a serif display, a title four pixels over the body and headings six over the slot, three-pixel control corners (a card keeps H / 2, D89: no whole share of H is a small corner), wider content and brand tiers, generous card, field-group and page space, in olive and crimson, Flat.',
  status: 'experimental',
  colour: {
    neutral: { light: 'olive', dark: 'olive', reason: 'Radix pairs olive with the yellow-green hues: a paper-like grey for long reading' },
    accent: { light: 'crimson', dark: 'crimson', reason: "not one of the bright scales, so its step 9 carries the white contrast text; crimson is the ink red of print (Radix's scale guide)" },
  },
  material: 'flat',
  faces: { stylesheet: 'tokens/themes/editorial-faces.css', reason: 'a serif for display, heading and subheading and a mono kicker, wired as tokens/fonts.css does, under this theme only (D76)' },
  constants: {
    '--radius-slope': { value: '0', reason: 'a small fixed corner: a line in F with slope 0' },
    '--radius-offset': { value: '3px', reason: 'radius 3px at every size, the small corner of print, on a control, a badge, a kbd and a tag; a card is H / 2 and a dialog H / 2 + M whatever this is, since this theme leaves the surface\'s share of H at its default: no share between 0 and 0.5 is whole at every size (H / 4 is F − 6.5), and the concentric corner r + M, F − 6, is no share of H (L-129)' },
    '--title-step': { value: '4px', reason: 'a card or dialog title is the body size plus 4, a more marked step than Affine\'s 2' },
    '--heading-offset': { value: '6px', reason: 'heading = S + 6: the heading roles stand clear of the title' },
    '--subheading-offset': { value: '2px', reason: 'sub-heading = S + 2, between title and heading' },
    '--display-offset': { value: '0px', reason: 'display = tier · 2S: no deduction, the display role is as large as the slot allows' },
    '--role-gap': { value: '4px', reason: 'a role is never closer than 4px to the one below' },
    '--tier-content': { value: '2', reason: 'a content page doubles the space around content, not 1.5' },
    '--tier-brand': { value: '3', reason: 'a brand page triples it' },
    '--tier-content-text': { value: '4px', reason: 'a content page sets its text four pixels larger' },
    '--group-gap-factor': { value: '1', reason: 'a whole H between fields, twice Affine\'s, for the open page of a long form (three quarters would be fractional: H is 4F − 26)' },
    '--page-factor': { value: '1.5', reason: 'the page margin is 1.5 H' },
    '--surface-factor': { value: '1.5', reason: 'generous card padding, 1.5 slots' },
  },
});
