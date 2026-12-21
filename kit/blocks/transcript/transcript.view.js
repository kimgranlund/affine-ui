// @ts-check
/**
 * transcript.view.js: what the transcript draws (D128), as descriptions. It imports only core/jsx.js, so it runs with no DOM:
 * `check` turns each example into markup and holds it to the validator. transcript.js mounts it in a scope the block owns.
 */
import { h } from '../../core/jsx.js';

/** The visually hidden status that ends a stopped or failed reply, so the outcome is in the log's text. @param {{ text: string }} p */
export const Status = ({ text }) => h('span', { 'data-part': 'status' }, text);

/** One per region the block draws. */
export const examples = [
  { title: 'The status a stopped reply ends with', build: () => h(Status, { text: 'Stopped' }) },
  { title: 'The status a failed reply ends with', build: () => h(Status, { text: 'Failed' }) },
];
