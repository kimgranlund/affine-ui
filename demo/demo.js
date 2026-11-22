// The demo's own code: two components grown from the foundation, and the page wiring.
import { UIElement, UIFormElement, define, html, repeat } from '../kit/core/index.js';
import { registerIcons, phosphor, TierContext } from '../kit/components/index.js';

registerIcons(phosphor);

/* A component from UIElement: a template and a consumed context. Its look is in index.html: plain CSS on the tag. */
class DemoTierNote extends UIElement {
  connected() { this.tier = this.consume(TierContext); }
  render() { return html`This block sits in the <strong>${this.tier}</strong> tier. It found that out from the nearest &lt;ui-tier&gt;, through context.`; }
}
define('demo-tier-note', DemoTierNote);

/* A component from UIFormElement: a 1 to 5 rating that submits, validates and resets like a native control. */
class DemoRating extends UIFormElement {
  static role = 'slider';
  static props = { max: { type: Number, default: 5 } };
  connected() {
    this.tabIndex = 0;
    this.effect(() => { this.internals.ariaValueNow = this.value || '0'; this.internals.ariaValueMax = String(this.max); this.internals.ariaValueMin = '0'; });
    this.listen(this, 'keydown', (e) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (step) { e.preventDefault(); this.pick(Math.min(this.max, Math.max(0, Number(this.value || 0) + step))); }
    });
  }
  pick(n) {
    this.value = n ? String(n) : '';
    this.dispatchEvent(new Event('change', { bubbles: true }));
  }
  problem() { return this.required && !this.value ? { flags: { valueMissing: true }, message: 'Please pick a rating.' } : null; }
  render() {
    const stars = Array.from({ length: this.max }, (_, i) => i + 1);
    return html`${repeat(stars, (n) => n, (n) => html`<button type="button" tabindex="-1" aria-hidden="true" class=${() => (Number(this.value) >= n ? 'on' : '')} @click=${() => this.pick(n)}></button>`)}`;
  }
}
define('demo-rating', DemoRating);

/* Page wiring: plain DOM, since the components are plain elements. */
const form = document.querySelector('#signup');
const out = document.querySelector('#out');
const show = (note) => { out.textContent = `${note}\n${JSON.stringify(Object.fromEntries(new FormData(form)), null, 2)}`; };
form.addEventListener('submit', (e) => { e.preventDefault(); show('Submitted:'); });
form.addEventListener('change', () => show('Form data now:'));
form.addEventListener('reset', () => queueMicrotask(() => show('Reset to:')));
customElements.whenDefined('ui-input').then(() => queueMicrotask(() => show('Form data now:')));

const scope = document.querySelector('#scope'), size = document.querySelector('#size'), sizeOut = document.querySelector('#size-out');
const measure = () => {
  scope.style.fontSize = size.value + "px";
  const b = scope.querySelector('ui-button').getBoundingClientRect().height;
  sizeOut.textContent = `${size.value}px text, ${b}px controls`;
};
size.addEventListener('input', () => { scope.style.fontSize = size.value + 'px'; requestAnimationFrame(measure); });
customElements.whenDefined('ui-button').then(() => requestAnimationFrame(measure));

const tier = document.querySelector('#tier');
document.querySelector('#tier-pick').addEventListener('change', (e) => { tier.tier = e.target.value; });
