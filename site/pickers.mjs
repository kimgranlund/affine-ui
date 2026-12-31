// @ts-check
// Which entries have a picker over their example, the ways to write what is picked, and a measured drawing (D260): one row an entry, by its layer and id, and no code elsewhere names one. A second entry is a row here.
//   picks    the selects over the example: `of` names the setting whose values they are (the build stops where they are not its manifest's); `start` is the state the page is built in, and there the node is the manifest's first example, word for word
//   node     the element in a state, which site/ways.mjs writes each way
//   a2ui     what of it A2UI's component can say, by attribute and value (kit/a2ui.ts; `check` holds the two equal)
//   compare  the head of the Variants part: tables of the node, a live element a cell, each loading its state into the example when pressed. A table's `columns` are a pick's values, its rows those of the pick `of` (each with what the manifest says it is for) or one row; a pick neither names is as `at` says, else at its first value.
//            `materials` draws the values of the pick `of` in each material of the tokens. A manifest example some state writes, its words and icons aside, is not drawn again below
//   drawing  the Geometry part: its own picks, the text sizes, the button drawn, the tokens with no box of their own on it, and the lengths its tables list, each a property of the manifest or a token

/** @typedef {import('./ways.mjs').Entry} Entry */
/** @typedef {import('./ways.mjs').State} State */

const icon = (/** @type {string} */ name, size = '') => ({ tag: 'ui-icon', attrs: { name, ...(size && { size }) }, children: [] });

/** What a button of each variant says, and the icon at its start: the manifest's own examples where it has one. Only a primary one sends its form. */
const SAID = /** @type {Record<string, { label: string, name: string, type?: string }>} */ ({
  default: { label: 'Download', name: 'download' },
  primary: { label: 'Send invite', name: 'plus', type: 'submit' },
  quiet: { label: 'Cancel', name: 'x' },
  text: { label: 'Sort by', name: 'arrow-down' },
});

/** @type {Record<string, Entry>} */
export const PICKERS = {
  '/components/button': {
    picks: [
      { id: 'variant', label: 'Variant', of: 'variant', values: [['default', 'default'], ['primary', 'primary'], ['quiet', 'quiet'], ['text', 'text']], start: 'primary' },
      { id: 'size', label: 'Size', of: 'size', values: [['md', 'md'], ['sm', 'sm']], start: 'md' },
      { id: 'icons', label: 'Icons', values: [['none', 'None'], ['start', 'Start'], ['end', 'End'], ['both', 'Both'], ['alone', 'Alone']], start: 'start' },
      { id: 'state', label: 'State', values: [['default', 'Default'], ['pressed', 'Pressed'], ['disabled', 'Disabled']], start: 'default' },
    ],
    node: ({ variant, size, icons, state }) => {
      const { label, name, type } = SAID[variant], alone = icons === 'alone';
      return {
        tag: 'ui-button', on: 'click',
        attrs: { ...(variant !== 'default' && { variant }), ...(type && { type }), ...(size !== 'md' && { size }), ...(alone && { 'aria-label': label }), ...(state === 'pressed' && { 'aria-pressed': 'true' }), ...(state === 'disabled' && { disabled: true }) },
        children: [...(['start', 'both', 'alone'].includes(icons) ? [icon(name)] : []), ...(alone ? [] : [label]), ...(['end', 'both'].includes(icons) ? [icon('caret-down', 'sm')] : [])],
      };
    },
    a2ui: { component: 'Button', attrs: { variant: { primary: 'primary', quiet: 'borderless' } } },
    compare: {
      says: 'Press a button to load it into the example, with its code.',
      tables: [
        { id: 'compare', of: 'variant', columns: [['size', 'md'], ['size', 'sm'], ['state', 'pressed'], ['state', 'disabled']] },
        { id: 'compare-icons', title: 'Icons', says: 'An icon takes the end it is written at. Alone, it needs an `aria-label`.', columns: [['icons', 'start'], ['icons', 'end'], ['icons', 'both'], ['icons', 'alone']] },
      ],
      materials: { title: 'Materials', says: '`data-material` on a region changes how everything in it is drawn. No button changes its markup.', of: 'variant', values: ['primary', 'default', 'quiet'] },
    },
    drawing: {
      says: 'Each length in the drawing is measured on the live button above it. The slot and the inset, which have no box of their own, are read from their tokens there.',
      lede: 'What the formulas give in the default theme, in px, at three text sizes. F is the text size, and nothing is rounded.',
      picks: [
        { id: 'size', label: 'Size', values: [['md', 'md'], ['sm', 'sm']], start: 'md' },
        { id: 'start', label: 'Start icon', values: [['none', 'None'], ['sm', 'sm'], ['md', 'md'], ['lg', 'lg']], start: 'md' },
        { id: 'end', label: 'End icon', values: [['none', 'None'], ['sm', 'sm'], ['md', 'md'], ['lg', 'lg']], start: 'sm' },
        { id: 'text', label: 'Text size', min: 10, max: 22, start: '14' },
      ],
      node: (/** @type {State} */ { size, start, end }) => ({ tag: 'ui-button', attrs: size === 'md' ? {} : { size }, children: [...(start === 'none' ? [] : [icon('download', start)]), 'Download', ...(end === 'none' ? [] : [icon('caret-down', end)])] }),
      line: (/** @type {State} */ { size }) => (size === 'md' ? { inset: '--control-inset', slot: '--control-slot' } : null),
      tables: [
        { id: 'lengths', title: 'Size md', rows: [['Height', '--button-height'], ['Slot', '--control-slot'], ['Inset', '--control-inset'], ['Border', '--button-border-width'], ['Corner', '--button-radius'], ['Icon cell', '--button-cell-width'], ['Empty end', '--button-end-width'], ['Icon, sm', '--control-icon-sm'], ['Icon, md', '--control-icon-md'], ['Icon, lg', '--control-icon-lg']] },
        { id: 'lengths-sm', title: 'Size sm', rows: [['Height', '--button-sm-height'], ['Border', '--button-border-width'], ['Corner', '--button-sm-radius'], ['Icon cell', '--button-sm-cell-width'], ['Empty end', '--button-sm-end-width'], ['Icon, any size', '--button-sm-icon-glyph-size'], ['Label text', '--button-sm-font-size']] },
      ],
    },
  },
};
