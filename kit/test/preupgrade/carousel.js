// <ui-carousel> before and after its script (kit/test/preupgrade.js says what each list holds).
export const MOVES = [
  { title: 'A slide hidden', shape: 'hug', engines: ['chromium', 'webkit'], fonts: true, reason: 'ui-carousel: the row of controls is as wide as its slides are many, which a selector cannot count (moves at 22px, where it is the widest part, with the fonts of a Mac; with those of a Linux machine it did not move in Chromium or WebKit)' },
];
