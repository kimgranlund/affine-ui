/**
 * Which to use: each choice between kit components (or a native element) stated once. A manifest's `avoid` points here: its `instead` is, word for word, the `use` of one option,
 * and the same choice has an option for the manifest's own tag. `npm run check` holds both; `npm run build` writes these into kit/catalog.json and kit/catalog.md.
 * An option's `use` is a tag (`ui-button`), a tag with attributes (`ui-field layout="hidden"`) or a native element described (`a native <a href>`).
 */
export type Choice = { id: string; question: string; options: { when: string; use: string }[] };

export const choices: Choice[] = [
  {
    id: 'click',
    question: 'The person clicks it. What happens?',
    options: [
      { when: 'They go somewhere: another page, a section, a file', use: 'a native <a href>' },
      { when: 'Something happens here: submit, open, toggle, delete', use: 'ui-button' },
    ],
  },
  {
    id: 'one-of',
    question: 'The person picks one of several options. How many are there?',
    options: [
      { when: 'A few, and all of them should be visible at once', use: 'ui-radio-group' },
      { when: 'Many, or space is short', use: 'ui-select' },
    ],
  },
  {
    id: 'on-off',
    question: 'The person turns something on or off. When does it take effect?',
    options: [
      { when: 'At once, as it changes', use: 'ui-switch' },
      { when: 'When the form is submitted', use: 'ui-checkbox' },
    ],
  },
  {
    id: 'number',
    question: 'The person enters digits. Is it a quantity?',
    options: [
      { when: 'A quantity that can be stepped up and down', use: 'ui-number' },
      { when: 'An identifier made of digits: a code, a phone number, a card number', use: 'ui-input' },
    ],
  },
  {
    id: 'label',
    question: 'A field needs a label. Should it be visible?',
    options: [
      { when: 'No: the form is short and familiar, and a placeholder or an icon says what goes in', use: 'ui-field layout="hidden"' },
      { when: 'Yes, in every other case', use: 'ui-field' },
    ],
  },
];

export default choices;
