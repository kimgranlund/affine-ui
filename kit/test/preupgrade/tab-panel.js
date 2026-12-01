// <ui-tab-panel> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'In tabs defined first, two panels', markup: '<ui-tabs aria-label="Settings"><div data-part="list"><ui-tab value="a">One</ui-tab><ui-tab value="b">Two</ui-tab></div><ui-tab-panel value="a">First</ui-tab-panel><ui-tab-panel value="b">Second</ui-tab-panel></ui-tabs>' },
];
