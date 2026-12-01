// <ui-tabs> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'A later value', markup: '<ui-tabs aria-label="Settings" value="b"><div data-part="list"><ui-tab value="a">One</ui-tab><ui-tab value="b">Two</ui-tab></div><ui-tab-panel value="a">Short.</ui-tab-panel><ui-tab-panel value="b"><p>Two lines</p><p>of text.</p></ui-tab-panel></ui-tabs>' },
];
export const MOVES = [
  { title: 'A later value', shape: 'block', reason: 'ui-tabs: which panel the value names is a comparison of two attributes no selector makes: the first is drawn until the script runs' },
  { title: 'A later value', shape: 'hug', reason: 'ui-tabs: which panel the value names is a comparison of two attributes no selector makes: the first is drawn until the script runs' },
];
