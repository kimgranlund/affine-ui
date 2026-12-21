// A story: its source is this file (site/stories/registry.mjs lists it). The blocks are every-length.mjs's, and tiers: the same markup in each value of ui-tier's `tier` at one text size, then each token named, inside each tier, computed from the formulas (site/pages.mjs, inTier).
export default {
  slug: 'three-tiers',
  title: 'Three tiers',
  summary: 'A tier multiplies the space around content and steps the text size up.',
  parts: [
    { id: 'same', label: 'One block', blocks: [
      { lede: 'The same display line, paragraph and button in each of the three tiers, in scopes of one text size.' },
      { p: 'Each `ui-tier` adds its text step to the size of the scope around it and sets `--tiers-base`, the multiplier; the gap between the three is the section gap.' },
      { tiers: {
        size: 14,
        markup: '<ui-tier tier="{tier}"><ui-stack gap="section"><p class="ty t-display">Plan</p><p class="ty t-body">The same three elements.</p><ui-stack row><ui-button variant="primary">Start</ui-button></ui-stack></ui-stack></ui-tier>',
        tokens: ['--tiers-base', '--type-body', '--type-display', '--levels-section-gap', '--page-margin', '--levels-surface-padding', '--control-height'],
      } },
    ] },
    { id: 'what', label: 'What it changes', blocks: [
      { p: 'The display size, the section gap and the page margin read `--tiers-base` in full: each is the multiplier times its own line in the tier\'s text size.' },
      { p: 'Inside a surface a tier counts at half strength, floored at one (`--tiers-inner`), so a card\'s padding grows by the text step alone.' },
      { p: '`--control-height` reads no tier. A control is as tall as the text size of its scope makes it: a tier moves it only through its text step and never multiplies it.' },
    ] },
  ],
};
