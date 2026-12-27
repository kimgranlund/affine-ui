/**
 * Which to use: each choice between kit components (or a native element) stated once. A manifest's `avoid` points here: its `instead` is, word for word, the `use` of one option,
 * and the same choice has an option for the manifest's own tag. `npm run check` holds both; `npm run build` writes these into kit/catalog.json and kit/catalog.md.
 * An option's `use` is a tag (`ui-button`), a tag with attributes (`ui-field layout="hidden"`), a native element described (`a native <a href>`) or a pattern's selector (`span.badge`, D219).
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
      { when: 'Seven or fewer, and all of them visible at once', use: 'ui-radio-group' },
      { when: 'More than seven, or space is short', use: 'ui-select' },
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
    question: 'The person enters digits. What are they?',
    options: [
      { when: 'A quantity that can be stepped up and down', use: 'ui-number' },
      { when: 'An identifier made of digits: a phone number, a card number, an account number', use: 'ui-input' },
      { when: 'A short code the person copies from a message: a verification code, a PIN', use: 'ui-otp' },
    ],
  },
  {
    id: 'one-line',
    question: 'The person types one line of text. Is it a secret?',
    options: [
      { when: 'Yes: a password, at sign in or when they choose a new one', use: 'input.password' },
      { when: 'No: a name, an email address, a URL, a search', use: 'ui-input' },
    ],
  },
  {
    id: 'label',
    question: 'A field needs a label. Is the label visible?',
    options: [
      { when: 'No: the form is short and familiar, and a placeholder or an icon says what goes in', use: 'ui-field layout="hidden"' },
      { when: 'Yes, in every other case', use: 'ui-field' },
    ],
  },
  {
    id: 'menu-or-select',
    question: 'A button opens a list. What does picking from it do?',
    options: [
      { when: 'It runs an action or changes a setting, and no value of a form is kept', use: 'ui-menu' },
      { when: 'It sets one value of a form, and the box then shows the chosen option', use: 'ui-select' },
    ],
  },
  {
    id: 'type-or-pick',
    question: 'The person chooses a value from a list under a box. May they type it?',
    options: [
      { when: 'Yes: they may type a value of their own, or the list is too long to scan and is filtered as they type', use: 'ui-combobox' },
      { when: 'No: they pick one of the listed options and only those', use: 'ui-select' },
    ],
  },
  {
    id: 'several-of',
    question: 'The person picks several of the listed options. How long is the list?',
    options: [
      { when: 'Seven or fewer: every one is drawn as a check box, with an optional least and most, and the answer is a list in the form', use: 'ui-checkbox-group' },
      { when: 'Short: it stays on the page, at most eight rows tall before it scrolls, and a click or Space toggles each', use: 'ui-listbox multiple' },
      { when: 'Short enough to scan, but there is no room to keep it on the page: it opens under a box that names the chosen ones in one line', use: 'ui-select multiple' },
      { when: 'Too long to scan: they type to filter it, and the chosen ones show as chips in the box', use: 'ui-combobox multiple' },
    ],
  },
  {
    id: 'list-in-view',
    question: 'The person picks from a list. Does the list stay in view?',
    options: [
      { when: 'Yes: it stays on the page, at most eight rows tall before it scrolls, and one or many may be picked', use: 'ui-listbox' },
      { when: 'No: the box shows only the chosen option and the list opens under it', use: 'ui-select' },
    ],
  },
  {
    id: 'few-in-view',
    question: 'The person picks among seven options or fewer, all in view. What does the pick do?',
    options: [
      { when: 'It is one answer, held as a value of the form', use: 'ui-radio-group' },
      { when: 'It acts at once on something on the page, one or many pressed: text alignment, a view mode, formatting', use: 'ui-toggle-group' },
      { when: 'It shows the panel of content that belongs to that option, one panel at a time', use: 'ui-tabs' },
    ],
  },
  {
    id: 'controls-in-a-row',
    question: 'Several controls stand side by side. What are they together?',
    options: [
      { when: 'One control in parts: an input and the button that sends it, a quantity and its unit', use: 'ui-join' },
      { when: 'Three or more commands or settings for one thing, such as an editor\'s formatting or a table\'s actions', use: 'ui-toolbar' },
      { when: 'One choice, or several on and off, among a few that act at once, and nothing else', use: 'ui-toggle-group' },
    ],
  },
  {
    id: 'sections',
    question: 'Content is split into sections the person opens or switches between. How many, and how are they read?',
    options: [
      { when: 'One section they may open or skip: details under a summary line, an optional part of a form', use: 'ui-disclosure' },
      { when: 'Several sections of one page, opened one at a time: questions and answers, settings grouped by topic', use: 'ui-accordion' },
      { when: 'Several views of one subject, one shown at a time, that they switch between often', use: 'ui-tabs' },
    ],
  },
  {
    id: 'one-at-a-time',
    question: 'Content is shown one piece at a time. What are the pieces?',
    options: [
      { when: 'A few slides of one subject (photos, steps, cards) the person moves along, and not content they must all see', use: 'ui-carousel' },
      { when: 'Views of one subject, each named by its tab, that they switch between often', use: 'ui-tabs' },
    ],
  },
  {
    id: 'one-after-another',
    question: 'Several children sit one after another in a column or a row. Does their room hold them all?',
    options: [
      { when: 'Yes: they fit, and the page grows to hold them', use: 'ui-stack' },
      { when: 'No: more than the room holds, all of them reachable, and the person scrolls along them in one direction', use: 'ui-list' },
      { when: 'One at a time: a few slides of one subject the person steps along with controls', use: 'ui-carousel' },
    ],
  },
  {
    id: 'words',
    question: 'Words sit on the page that are not a control. How are they set?',
    options: [
      { when: 'In a type role, as an element an agent can write by variant: body, caption, label, title, a note under a figure', use: 'ui-text' },
      { when: 'A heading of the page or of a section, which a person using a screen reader jumps between', use: 'a native <h2 class="ty t-heading">' },
      { when: 'Many paragraphs of generated or rich text, with lists, headings, links, inline code, a quote, a code block or a table, written as plain HTML', use: 'a native <div class="prose">' },
    ],
  },
  {
    id: 'picture',
    question: 'A picture sits on the page. What is it?',
    options: [
      { when: 'Content: a photo, a product shot, a thumbnail, an image an agent sends by URL', use: 'ui-image' },
      { when: 'A person, a team or an account, with initials while the picture is missing', use: 'ui-avatar' },
      { when: 'A glyph of the icon set, in the text colour', use: 'ui-icon' },
    ],
  },
  {
    id: 'over-the-page',
    question: 'Something opens over the page. What does the person do with it?',
    options: [
      { when: 'Reads a short description of a control whose own name is not enough, and presses nothing in it', use: 'ui-tooltip' },
      { when: 'Gets a preview by pointing at a name, a link or a row, of what is also reachable on the page it leads to', use: 'ui-hover-card' },
      { when: 'Works in place with content and controls opened from a button, without leaving the page', use: 'ui-popover' },
      { when: 'Answers or finishes a task, with the rest of the page shut until they close it', use: 'a native <dialog class="dialog">' },
    ],
  },
  {
    id: 'icon-words',
    question: 'A button shows only an icon. Are the words it needs its name or a description?',
    options: [
      { when: 'Its name: what the button is, which every icon button needs', use: 'ui-button aria-label="…"' },
      { when: 'A description beside the name it already has: its keyboard shortcut, what it does in a few words', use: 'ui-tooltip' },
    ],
  },
  {
    id: 'rows',
    question: 'Data sits in rows or in levels. How does the person work with it?',
    options: [
      { when: 'They read it in rows and columns, and no cell holds a control', use: 'a native <table class="table">' },
      { when: 'They move cell by cell from the keyboard, or its cells hold controls', use: 'ui-grid' },
      { when: 'Its rows nest and open level by level, with columns beside the hierarchy', use: 'ui-treegrid' },
      { when: 'A hierarchy with no columns, opened level by level, from which they pick one item', use: 'ui-tree' },
    ],
  },
  {
    id: 'date',
    question: 'The person gives a calendar date. Where is the month shown?',
    options: [
      { when: 'In a popup under a box they may also type the date in, as one value of a form', use: 'ui-date-picker' },
      { when: 'On the page itself, always in view; it holds no value of a form, so the page reads it', use: 'ui-calendar' },
    ],
  },
  {
    id: 'file',
    question: 'The person gives a file. Where is it?',
    options: [
      { when: 'On their device: they choose it in the picker or drop it, and the form submits its contents', use: 'ui-upload' },
      { when: 'Online already: they give its address, and the form submits the address', use: 'ui-input' },
    ],
  },
  {
    id: 'state',
    question: 'An item shows its state beside its name. What is the state?',
    options: [
      { when: 'A word, in a status tone when it is one: Failed, Running, Done', use: 'span.badge' },
      { when: 'How much of the work is done, when the share is known', use: 'ui-progress' },
    ],
  },
  {
    id: 'task-list',
    question: 'A list of tasks or steps, each with its progress. Whose work is it?',
    options: [
      { when: "An agent's steps in one chat turn: thinking, tool calls, searches", use: 'ol.trace' },
      { when: 'Things the person tracks, each with a title, a line and actions of its own', use: 'div.item' },
    ],
  },
  {
    id: 'several-views',
    question: 'A page shows several views of one dataset. Does the person see them at once?',
    options: [
      { when: 'No: one at a time, switched often', use: 'ui-tabs' },
      { when: 'Yes: side by side, in as many columns as fit', use: 'ul.grid' },
    ],
  },
  {
    id: 'metric',
    question: 'A page shows figures. How does the person read them?',
    options: [
      { when: 'One at a time, each a figure with its label: a total, a rate, a count', use: 'dl.metric' },
      { when: 'Compared across rows and columns', use: 'table.table' },
    ],
  },
];

export default choices;
