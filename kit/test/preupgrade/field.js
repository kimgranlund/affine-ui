// <ui-field> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Text alone, with a label and help', markup: '<ui-field label="Work email address" help="We only use it to sign you in."><span>kim</span></ui-field>' },
  { title: 'An inline label and help, the layout its own', markup: '<ui-field layout="inline" label="Work email" help="We only use it to sign you in, and for nothing else."><span>kim</span></ui-field>' },
  { title: 'Inline by its group, the label on two lines', markup: '<ui-field-group layout="inline"><ui-field label="A long label that takes two lines"><span>kim</span></ui-field></ui-field-group>' },
  { title: 'Inline, with help and no label', markup: '<ui-field layout="inline" help="No label names it, but there is help for it."><span>kim</span></ui-field>' },
  { title: 'Hidden by its group', markup: '<ui-field-group layout="hidden"><ui-field label="A hidden label wider than what it names"><span>kim</span></ui-field></ui-field-group>' },
  { title: 'Its own label and help parts', markup: '<ui-field label="Email" help="Yours."><label data-part="label">Email</label><span>kim</span><div data-part="help">Yours.</div></ui-field>' },
  { title: 'Its own label and help parts, inline', markup: '<ui-field layout="inline" label="Email" help="Yours."><label data-part="label">Email</label><span>kim</span><div data-part="help">Yours.</div></ui-field>' },
  { title: 'An error in the place of the help', markup: '<ui-field label="Work email" help="Short." error="That email is already taken by another account."><span>kim</span></ui-field>' },
  { title: 'An error with no help, inline by its group', markup: '<ui-field-group layout="inline"><ui-field label="Email" error="That email is already taken."><span>kim</span></ui-field></ui-field-group>' },
  { title: 'A long error, inline, wraps beside its control and not in the label column', markup: '<ui-field layout="inline" error="That email is already taken by another account. Sign in to it instead, or write another address here."><span>kim</span></ui-field>' },
];
const NARROW = "ui-field: an inline field with less than two label columns of room is drawn stacked, and only the script can measure that room: 500px holds two at 14px text and, in a row with more text, not at 22px";
export const MOVES = [
  { title: 'An inline label', shape: 'hug', reason: NARROW },
  { title: 'An inline label and help, the layout its own', shape: 'hug', reason: NARROW },
  { title: 'Inline by its group, the label on two lines', shape: 'hug', reason: NARROW },
  { title: 'Inline, with help and no label', shape: 'hug', reason: NARROW },
  { title: 'Its own label and help parts, inline', shape: 'hug', reason: NARROW },
  { title: 'An error with no help, inline by its group', shape: 'hug', reason: NARROW },
  { title: 'A long error, inline, wraps beside its control and not in the label column', shape: 'hug', reason: NARROW },
];
