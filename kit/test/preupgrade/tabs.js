// <ui-tabs> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'A later value', markup: '<ui-tabs aria-label="Settings" value="b"><div data-part="list"><ui-tab value="a">One</ui-tab><ui-tab value="b">Two</ui-tab></div><ui-tab-panel value="a">Short.</ui-tab-panel><ui-tab-panel value="b"><p>Two lines</p><p>of text.</p></ui-tab-panel></ui-tabs>' },
];
export const MOVES = [
  { title: 'example', shape: 'block', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'example', shape: 'hug', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'A disabled tab', shape: 'block', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'A disabled tab', shape: 'hug', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'The whole set disabled', shape: 'block', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'The whole set disabled', shape: 'hug', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'A later value', shape: 'block', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
  { title: 'A later value', shape: 'hug', reason: 'ui-tabs: the panels of the tabs not selected are hidden by the script' },
];
