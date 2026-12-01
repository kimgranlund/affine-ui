// <ui-field> before and after its script (kit/test/preupgrade.js says what each list holds).
export const EXTRA = [
  { title: 'Text alone, with a label and help', markup: '<ui-field label="Work email address" help="We only use it to sign you in."><span>kim</span></ui-field>' },
  { title: 'An inline label and help, the layout its own', markup: '<ui-field layout="inline" label="Work email" help="We only use it to sign you in, and for nothing else."><span>kim</span></ui-field>' },
  { title: 'Inline by its group, the label on two lines', markup: '<ui-field-group layout="inline"><ui-field label="A long label that takes two lines"><span>kim</span></ui-field></ui-field-group>' },
  { title: 'Inline, with help and no label', markup: '<ui-field layout="inline" help="No label names it, but there is help for it."><span>kim</span></ui-field>' },
  { title: 'Hidden by its group', markup: '<ui-field-group layout="hidden"><ui-field label="A hidden label wider than what it names"><span>kim</span></ui-field></ui-field-group>' },
  { title: 'Its own label and help parts', markup: '<ui-field label="Email" help="Yours."><label data-part="label">Email</label><span>kim</span><div data-part="help">Yours.</div></ui-field>' },
  { title: 'Its own label and help parts, inline', markup: '<ui-field layout="inline" label="Email" help="Yours."><label data-part="label">Email</label><span>kim</span><div data-part="help">Yours.</div></ui-field>' },
];
export const MOVES = [
  { title: 'A hidden label: the placeholder says what goes in, the label still names the control', shape: 'hug', reason: 'ui-input: its text part is created, and what an end holds is a state' },
];
