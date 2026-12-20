// <ui-field-group> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Text alone, with a heading', markup: '<ui-field-group heading="Sign in with a key"><span>kim</span></ui-field-group>' },
  { title: 'Its own heading part', markup: '<ui-field-group heading="Sign in"><strong data-part="heading">Sign in</strong><span>kim</span></ui-field-group>' },
];
export const MOVES = [
  { title: 'example', shape: 'hug', reason: "ui-field: an inline field with less than two label columns of room is drawn stacked, and only the script can measure that room: 500px holds two at 14px text and, in a row with more text, not at 22px" },
];
