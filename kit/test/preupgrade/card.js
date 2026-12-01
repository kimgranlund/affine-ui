// <ui-card> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'A head the author wrote, with its description', markup: '<ui-card heading="Invite by link"><div data-part="head"><p data-part="description">Anyone with it can join.</p></div><p>The link works once.</p></ui-card>' },
];
export const MOVES = [
  { title: 'example', shape: 'block', reason: 'ui-card: its heading is made from an attribute' },
  { title: 'example', shape: 'hug', reason: 'ui-card: its heading is made from an attribute' },
  { title: "A dialog's box", shape: 'block', reason: 'ui-card: its heading is made from an attribute' },
  { title: "A dialog's box", shape: 'hug', reason: 'ui-card: its heading is made from an attribute' },
  { title: 'A link in the actions', shape: 'block', reason: 'ui-card: its heading is made from an attribute' },
  { title: 'A link in the actions', shape: 'hug', reason: 'ui-card: its heading is made from an attribute' },
  { title: 'A head the author wrote, with its description', shape: 'block', reason: 'ui-card: its heading is made from an attribute' },
  { title: 'A head the author wrote, with its description', shape: 'hug', reason: 'ui-card: its heading is made from an attribute' },
];
