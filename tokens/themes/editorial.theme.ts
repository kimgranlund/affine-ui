import { defineTheme } from './theme.ts';

/** Editorial: the type scale and the space tiers pushed apart, small corners, square cards, a serif for the display roles, Flat (D76, D81). */
export default defineTheme({
  id: 'editorial',
  name: 'Editorial',
  sentence: 'Pushes the type scale and the space tiers: a serif display, a title four pixels over the body and headings six over the slot, three-pixel control corners, square cards and a dialog one margin round, buttons in tracked capitals with a whole H at an empty end, wider content and brand tiers, generous card, field-group and page space, in olive and crimson, Flat.', // D92, D94
  status: 'experimental',
  colour: {
    neutral: { light: 'olive', dark: 'olive', reason: 'Radix pairs olive with the yellow-green hues: a paper-like grey for long reading' },
    accent: { light: 'crimson', dark: 'crimson', reason: "not one of the bright scales, so its step 9 carries the white contrast text; crimson is the ink red of print (Radix's scale guide)" },
  },
  material: 'flat',
  faces: { stylesheet: 'tokens/themes/editorial-faces.css', reason: 'a serif for display, heading and subheading and a mono kicker, wired as tokens/fonts.css does, under this theme only' }, // D76
  constants: {
    '--radius-slope': { value: '0', reason: 'a small fixed corner: a line in F with slope 0' },
    '--radius-offset': { value: '3px', reason: 'radius 3px at every size, the small corner of print, on a control, a badge, a kbd and a tag' },
    '--radius-surface-factor': { value: '0', reason: 'square cards around the 3px controls, as no share of H between 0 and 0.5 is whole at every size, and print draws its panels square; a dialog keeps one corner step, M, over it' }, // the user's pick, 2026-12-01
    '--type-title-step': { value: '4px', reason: 'a card or dialog title is the body size plus 4, a more marked step than Affine\'s 2' },
    '--type-heading-offset': { value: '6px', reason: 'heading = S + 6: the heading roles stand clear of the title' },
    '--type-subheading-offset': { value: '2px', reason: 'sub-heading = S + 2, between title and heading' },
    '--type-display-offset': { value: '0px', reason: 'display = tier · 2S: no deduction, the display role is as large as the slot allows' },
    '--type-role-gap': { value: '4px', reason: 'a role is never closer than 4px to the one below' },
    '--tiers-content': { value: '2', reason: 'a content page doubles the space around content, not 1.5' },
    '--tiers-brand': { value: '3', reason: 'a brand page triples it' },
    '--tiers-content-text': { value: '4px', reason: 'a content page sets its text four pixels larger' },
    '--levels-group-gap-factor': { value: '1', reason: 'a whole H between fields, twice Affine\'s, for the open page of a long form (three quarters would be fractional: H is 4F − 26)' },
    '--page-factor': { value: '1.5', reason: 'the page margin is 1.5 H' },
    '--levels-surface-factor': { value: '1.5', reason: 'generous card padding, 1.5 slots' },
    '--type-label-case': { value: 'uppercase', reason: 'a button\'s label in capitals, as a printed page sets its small labels' }, // D94
    '--type-label-tracking': { value: '0.12em', reason: 'capitals tracked open, under the kicker\'s 0.16em since a label is read at a glance' }, // D94
    '--control-end-empty-share': { value: '1', reason: 'an empty end is a whole H, a border further in than a label beside an icon cell, so a word in capitals has room; the icon cell keeps 1' }, // D94
  },
});
