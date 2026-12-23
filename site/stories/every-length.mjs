// A story: its source is this file (site/stories/registry.mjs lists it). Blocks: lede, p, figure, formula (text; `backticks` print as code), link ({ to: '/components/button', text, then }: a link to a site page, its words, then a sentence; `to` must be a route, which `check` holds), code ({ kind: 'html' | 'css' | 'js' | 'sh', text, title, from }: a css sample with `from` is that file's text, and every name a css sample reads is declared, which `check` holds), specimens ({ markup, caption, size }), live ('geometry'), table ({ component, id }), roles, contrast, ruleWeights (colour-by-role.mjs), tiers ({ size, markup with {tier}, tokens }) pair ({ lede, dont, do }), and unshown with a part { matrix: true } (size-by-state.mjs).
export default {
  slug: 'every-length',
  title: 'Every length is a line',
  summary: 'The slot is 2F − 8 and a control is 4F − 26 tall, where F is the text size of the scope it sits in. Move the text size and read the lengths.',
  parts: [
    { id: 'rule', label: 'The rule', blocks: [
      { lede: 'Every length in the system is a line of one number: the text size F of its scope.' },
      { p: 'The slot of a control is S = 2F − 8. Its margin is F − 9, its inset F − 10, and its height is H = S + 2M = 4F − 26. A control at 14px text is 30px tall; at 22px it is 62px.' },
      { formula: 'S = 2F − 8      H = 4F − 26' },
      { figure: 'The slope of S is 2 and of H is 4, so the text, the slot and the height tend to 1 : 2 : 4.' },
    ] },
    { id: 'try', label: 'Try it', blocks: [
      { p: 'The slider sets the text size of the scope below. The table reads each token from the page, as the browser resolves it for that scope.' },
      { live: 'geometry' },
    ] },
    { id: 'whole', label: 'Whole pixels', blocks: [
      { p: 'The slopes and offsets are integers, so a line gives a whole number of pixels at every whole F. A length that multiplies a line (a tier, the middle icon size, a fluid column) can land between pixels and stays there. Nothing is rounded: a fractional pixel means a constant is wrong, not that a `round()` is missing.' },
      { code: { kind: 'css', title: 'The height of a control, in tokens/control', from: 'tokens/control/control.css', text: '--control-height: calc(var(--control-slot) + 2 * var(--control-margin));' } },
    ] },
  ],
  // The live block's markup and the tokens it reads out (the lines are the manifests': the check reads them again).
  live: {
    markup: '<ui-button variant="primary">Save</ui-button> <ui-input aria-label="Name" placeholder="Name"></ui-input>',
    tokens: ['--control-slot', '--control-margin', '--control-inset', '--control-gutter', '--control-height', '--radius-control'],
  },
};
