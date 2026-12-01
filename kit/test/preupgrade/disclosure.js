// <ui-disclosure> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Its own caret part, empty', markup: '<ui-disclosure><span data-part="caret" aria-hidden="true"></span><span data-part="summary">More</span><div data-part="panel">Text</div></ui-disclosure>' },
  { title: 'Its own caret', markup: '<ui-disclosure><span data-part="caret" aria-hidden="true"><svg viewBox="0 0 256 256"><path d="M0,0H256V256H0Z"/></svg></span><span data-part="summary">More</span><div data-part="panel">Text</div></ui-disclosure>' },
];
export const MOVES = [
  { title: 'Its own caret part, empty', shape: 'hug', reason: 'ui-disclosure: a caret part the author wrote is given its glyph, the baseline of its row, by the script' },
];
