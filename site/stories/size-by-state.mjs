// A story: its source is this file (site/stories/registry.mjs lists it). The blocks are every-length.mjs's; a part `{ matrix: true, blocks: [] }` is a part per control of the matrix, and the block `unshown` the table of the states it leaves out (site/pages.mjs, stateMatrix: which controls, which states and which markup all come from the manifests).
export default {
  slug: 'matrix',
  title: 'Size by state',
  summary: 'Each stable form control, its first example at 10, 14 and 22px text, as written less its states and then in each state an attribute sets.',
  parts: [
    { id: 'how', label: 'How', blocks: [
      { lede: 'A row adds one attribute to the first example: the one a state\'s entry in the manifest names.' },
      { p: 'A state the element sets from its value, or one a person reaches by a pointer or the keyboard, has no attribute, so it is listed under No row of its own with how its manifest says it happens. The example may already be in one: the button\'s has its icon at the start, the input\'s is empty. Hover, press and focus need a pointer or the keyboard, and none of these manifests has an example held in one, so no row draws them.' },
    ] },
    { matrix: true, blocks: [] },
    { id: 'unshown', label: 'No row of its own', blocks: [{ unshown: true }] },
  ],
};
