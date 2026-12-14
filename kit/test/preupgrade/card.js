// <ui-card> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Text alone, with a heading', markup: '<ui-card heading="Invite the whole team by link"><p>It works once.</p></ui-card>' },
  { title: 'Its own heading part', markup: '<ui-card heading="Invite"><div data-part="head"><strong data-part="heading">Invite</strong></div><p>It works once.</p></ui-card>' },
  { title: 'A head the author wrote, with its description', markup: '<ui-card heading="Invite by link"><div data-part="head"><p data-part="description">Anyone with it can join.</p></div><p>The link works once.</p></ui-card>' },
];
export const MOVES = [
  { title: 'example', shape: 'hug', fonts: true, reason: 'ui-card: a heading in a head the author wrote is one blank line, whose width a selector cannot know (moves at 10px, with the fonts of a Mac)' },
];
