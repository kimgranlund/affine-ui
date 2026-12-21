// @ts-check
/**
 * index.view.js: what the index draws on its stage (D128), as descriptions. It imports only core/jsx.js, so it runs with no DOM:
 * `check` turns each example into markup and holds it to the validator. block-index.js mounts it into a fragment it then places.
 */
import { h } from '../../core/jsx.js';

/** The caption of a row: a p per cell with text, each holding a copy of that cell's content. @param {{ lines: unknown[] }} p */
export const Caption = ({ lines }) => h('div', { 'data-part': 'caption' }, lines.map((line) => h('p', null, line)));

/** The card: the row template's clone. @param {{ content: unknown }} p */
export const Card = ({ content }) => h('div', { 'data-part': 'card' }, content);

/** One per region it draws. */
export const examples = [
  { title: 'The caption of a row: a paragraph per cell with text', build: () => h(Caption, { lines: ['Turns a setting on or off.', 'Shown in the settings list.'] }) },
  { title: 'The card that holds the row template\'s clone', build: () => h(Card, { content: h('ui-button', null, 'Open') }) },
];
