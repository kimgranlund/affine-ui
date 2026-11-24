// A story: its source is this file (site/stories/registry.mjs lists it). The blocks are every-length.mjs's, and roles, contrast and ruleLevels (tables read from the colour manifest and the patterns' rule notes at build time) and pair (a Do not and a Do).
export default {
  slug: 'colour-by-role',
  title: 'Colour by role',
  summary: 'A component reads a role such as `--color-paper`, never a step of a scale, so a page that remaps a step on its root reaches every component that reads a role pointing at it.',
  parts: [
    { id: 'roles', label: 'Roles', blocks: [
      { lede: 'A role names what a colour is for. The colour manifest says which step each one points at in light and in dark.' },
      { p: 'A role is the token `--color-` and its name: `paper` below is `--color-paper`.' },
      { p: 'Each swatch is drawn with its role\'s own token, so it shows the scheme this page is in; Theme in Settings switches it. A ground carries the text measured on it, and a text or a rule sits on its first ground.' },
      { roles: true },
    ] },
    { id: 'contrast', label: 'Contrast', blocks: [
      { p: 'Each pair of the manifest\'s `contrast` list, measured by APCA Lc from the manifest\'s own values in both schemes, against the threshold of its kind. The four text roles are each drawn on paper and on bench. The focus ring is a whole outline value that no swatch draws, so its rows show the ground alone.' },
      { p: 'A pair under its threshold says so, with the open question that holds it there or the decision that accepted it. `npm run check` measures the same pairs and fails on one that is under and not listed.' },
      { contrast: true },
    ] },
    { id: 'rule-levels', label: 'Rule levels', blocks: [
      { p: 'A rule reads the role of its level, not a step. The sheet and index patterns name each level in their properties\' notes.' },
      { ruleLevels: true },
    ] },
    { id: 'do', label: 'Do and do not', blocks: [
      { pair: {
        lede: '`npm run check` fails on a kit stylesheet that reads a colour alias or a scale step.',
        dont: { kind: 'css', title: 'A primary button\'s ground, do not', text: '--_button-primary-bg: var(--button-primary-bg, var(--accent-9, skyblue));' },
        do: { kind: 'css', title: 'A primary button\'s ground, do', from: 'kit/components/button/button.css', text: '--_button-primary-bg: var(--button-primary-bg, var(--color-accent, skyblue));' },
      } },
    ] },
  ],
};
