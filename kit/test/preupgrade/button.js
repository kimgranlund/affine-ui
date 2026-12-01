// <ui-button> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Text, then an icon', markup: '<ui-button>Next<ui-icon name="arrow-right"></ui-icon></ui-button>' },
  { title: 'An icon at each end', markup: '<ui-button><ui-icon name="plus"></ui-icon>Add<ui-icon name="caret-down"></ui-icon></ui-button>' },
];
export const MOVES = [
  { title: 'example', shape: 'block', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'example', shape: 'hug', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'An icon button, named by aria-label', shape: 'block', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'An icon button, named by aria-label', shape: 'hug', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'Text, then an icon', shape: 'block', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'Text, then an icon', shape: 'hug', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'An icon at each end', shape: 'block', reason: 'ui-button: the end its icon takes is a state the script sets' },
  { title: 'An icon at each end', shape: 'hug', reason: 'ui-button: the end its icon takes is a state the script sets' },
];
