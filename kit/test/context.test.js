import { settled } from '../core/signals.js';
import { html, render } from '../core/html.js';
import { createContext } from '../core/context.js';
import { UIElement, define } from '../core/element.js';
import { stage, eq, test } from './harness.js';

// ---- context ----
await test('context: a consumer finds its provider at any depth, follows changes, and falls back', async () => {
  const Theme = createContext('theme', 'none');
  class TProvider extends UIElement { static props = { theme: { type: String, default: 'a' } }; connected() { this.provide(Theme, this.prop('theme')); } }
  class TConsumer extends UIElement { connected() { this.theme = this.consume(Theme); } render() { return html`${this.theme}`; } }
  define('t-consumer', TConsumer);
  stage.innerHTML = '<t-provider><t-consumer id="child"></t-consumer><div><p><t-consumer id="deep"></t-consumer></p></div></t-provider><t-consumer id="outside"></t-consumer>';
  await settled();
  const child = stage.querySelector('#child'), deep = stage.querySelector('#deep'), outside = stage.querySelector('#outside');
  eq([child.textContent, outside.textContent], ['none', 'none'], 'no provider yet: the fallback');
  define('t-provider', TProvider); // the provider arrives after its consumers
  await settled();
  eq([child.textContent, deep.textContent, outside.textContent], ['a', 'a', 'none'], 'late provider');
  stage.querySelector('t-provider').theme = 'b';
  await settled();
  eq([child.textContent, deep.textContent], ['b', 'b'], 'live');
});
