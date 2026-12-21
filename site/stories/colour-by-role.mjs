// A story: its source is this file (site/stories/registry.mjs lists it). The blocks are every-length.mjs's, and roles, pairs and ruleWeights (tables read from the colour manifest and the patterns' rule notes at build time) and pair (a Do not and a Do).
export default {
  slug: 'colour-by-role',
  title: 'Colour by role',
  summary: 'A component reads a role such as `--color-mid`, never a step of a scale, so a page that remaps a step on its root reaches every component that reads a role pointing at it.',
  parts: [
    { id: 'roles', label: 'Roles', blocks: [
      { lede: 'A role names what a colour is for. The colour manifest says which step each one points at in light and in dark.' },
      { p: 'A role is the token `--color-` and its name: `mid` below is `--color-mid`.' },
      { p: 'Each swatch is drawn with its role\'s own token, so it shows the scheme this page is in; Theme in Settings switches it. A ground carries the first text paired with it, and a text or a rule sits on its first ground.' },
      { roles: true },
    ] },
    { id: 'pairs', label: 'Pairs', blocks: [
      { p: 'Each pair of the manifest\'s `contrast` list: a role and the ground it may be drawn on. The five text roles are each drawn on every rung of the surface ladder, under-2 to over-2. The focus ring is a whole outline value that no swatch draws, so its rows show the ground alone.' },
      { p: 'No pair carries a figure. A page may set other colours under the roles, so a measure of these would hold only for this page. What holds everywhere is the pairing: `npm run check` fails on a kit stylesheet that sets a ground and a text colour in one rule when the list does not pair them.' },
      { pairs: true },
    ] },
    { id: 'rule-weights', label: 'Rule weights', blocks: [
      { p: 'A rule reads the role of its level, not a step. The sheet and index patterns name each level in their properties\' notes.' },
      { ruleWeights: true },
    ] },
    { id: 'do', label: 'Do and do not', blocks: [
      { pair: {
        lede: '`npm run check` fails on a kit stylesheet that reads a colour alias or a scale step.',
        dont: { kind: 'css', title: 'A primary button\'s ground, do not', text: '--_button-primary-bg: var(--button-primary-bg, var(--color-accent-9, cornflowerblue));' },
        do: { kind: 'css', title: 'A primary button\'s ground, do', from: 'kit/components/button/button.css', text: '--_button-primary-bg: var(--button-primary-bg, var(--color-accent, cornflowerblue));' },
      } },
    ] },
  ],
};
