// A story: its source is this file (site/stories/registry.mjs lists it). The blocks are every-length.mjs's; a part `{ matrix: true, blocks: [] }` is a part per control of the matrix, and the block `unshown` the table of the states it leaves out (site/pages.mjs, stateMatrix: which controls, which states, which variants and which markup all come from the manifests; the interaction rows are OPERATE there).
export default {
  slug: 'matrix',
  title: 'Size by state',
  summary: 'Each stable form control, its first example at 10, 14 and 22px text: as written less its states, in each state an attribute sets, in each other variant, and live to hover, press and focus.',
  parts: [
    { id: 'how', label: 'How', blocks: [
      { lede: 'A row adds one attribute to the first example: the one a state\'s entry in the manifest names, or a value of its variant setting.' },
      { p: 'A state the element sets from its value, or one a person reaches by a pointer or the keyboard, has no attribute, so it is listed under No row of its own with how its manifest says it happens. The example may already be in one: the button\'s has its icon at the start, the input\'s is empty.' },
      { p: 'The last three rows of each control are live: at rest they look as the first row does. Point at a specimen in the hover row, hold the button down on one in the press row, or Tab to one in the focus row to see that state: under the pointer a ground takes the colour scale\'s hover step and a border its hovered border step, held a ground takes the press step and a solid the accent\'s hover step.' },
    ] },
    { matrix: true, blocks: [] },
    { id: 'unshown', label: 'No row of its own', blocks: [{ unshown: true }] },
  ],
};
