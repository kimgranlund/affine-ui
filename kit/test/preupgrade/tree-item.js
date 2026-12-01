// <ui-tree-item> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'A group the author hides', markup: '<ui-tree aria-label="Files"><ui-tree-item value="a" expanded>Docs<div data-part="group" hidden><ui-tree-item value="b">Guide</ui-tree-item></div></ui-tree-item></ui-tree>' },
];
