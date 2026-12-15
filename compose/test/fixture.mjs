// @ts-check
// A document the tests share: four screens and the nodes and states the op examples name, but for what an example itself adds.
import { empty } from '../document.js';
import { applyAll } from '../ops.js';

/** A document that holds what every op's example names. */
export const fixture = () => applyAll(empty(), [
  { op: 'addScreen', args: { id: 'home', name: 'Home' } }, { op: 'addScreen', args: { id: 'checkout', name: 'Checkout' } }, { op: 'addScreen', args: { id: 'orders', name: 'Orders' } }, { op: 'addScreen', args: { id: 'done', name: 'Done' } },
  { op: 'insertTree', args: { parent: 'checkout', tree: { id: 'actions', tag: 'ui-stack', children: [{ id: 'pay', tag: 'ui-button', attrs: { variant: 'primary' }, children: [{ id: 'pay-text', text: 'Pay' }] }] } } },
  { op: 'insertTree', args: { parent: 'checkout', tree: { id: 'email-field', tag: 'ui-field', attrs: { label: 'Email' }, children: [{ id: 'email', tag: 'ui-input', attrs: { name: 'email' } }] } } },
  { op: 'insertTree', args: { parent: 'checkout', tree: { id: 'title', tag: 'h1', children: [{ id: 'title-text', text: 'Checkout' }] } } },
  { op: 'insertTree', args: { parent: 'checkout', tree: { id: 'greeting', tag: 'p' } } },
  { op: 'addState', args: { screen: 'orders', name: 'empty' } }, { op: 'addState', args: { screen: 'checkout', name: 'busy' } },
]).doc;
