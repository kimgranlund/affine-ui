// Painted borders: the kit's define files, the lens for Liquid Glass, the controls, and the same markup twice (A: the kit, B: painted) plus C.
import '../../kit/components/icon/icon.define.js';
import '../../kit/components/button/button.define.js';
import '../../kit/components/card/card.define.js';
import { startLens } from '../../kit/core/lens.js';

const surfaces = (tag) => `
  <ui-card heading="Invite by link">
    <div data-part="head"><p data-part="description">Share one link with the whole team.</p></div>
    <div data-part="actions"><ui-button variant="primary">Create link</ui-button><ui-button>Copy</ui-button></div>
  </ui-card>
  <div class="row"><ui-button variant="primary">Primary</ui-button><ui-button>Default</ui-button></div>
  <div class="row"><ui-button variant="primary" style="--button-radius: 999px">Pill primary</ui-button><ui-button style="--button-radius: 999px">Pill default</ui-button></div>
  <ui-card level="dialog" heading="Delete project?">
    <div data-part="head"><p data-part="description">This level is the dialog's: floating relief, over-2.</p></div>
    <div data-part="actions"><ui-button>Cancel</ui-button><ui-button variant="primary">Delete</ui-button></div>
  </ui-card>`;
const stage = document.getElementById('stage');
stage.innerHTML = `<div class="cols">
  <div class="col scope a"><h3>A today (the kit)</h3>${surfaces()}</div>
  <div class="col scope b"><h3>B painted, corner to corner</h3>${surfaces()}</div>
  <div class="col scope d"><h3>D painted, light per edge</h3>${surfaces()}</div></div>`;
document.getElementById('cstage').innerHTML = `<div class="col scope c"><h3>C sweeping edge on focus</h3>
  <div class="row"><ui-button data-lit variant="primary">Lit, primary</ui-button><ui-button data-lit>Lit, default</ui-button><ui-button>Tab here</ui-button></div></div>`;

const flat = new URLSearchParams(location.search).get('flat');
const state = { material: 'liquid-glass', scheme: 'light', size: 14, bw: 1 };
function apply() {
  document.documentElement.dataset.theme = state.scheme;
  for (const s of [stage, document.getElementById('cstage')]) s.dataset.material = state.material;
  for (const c of document.querySelectorAll('.col')) { if (flat) c.style.background = `oklch(${flat} 0 0)`; c.style.fontSize = state.size + 'px'; c.style.setProperty('--bw', state.bw + 'px'); }
  for (const b of document.querySelectorAll('[data-ctl]')) b.setAttribute('aria-pressed', String(String(state[b.dataset.ctl]) === b.dataset.v));
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ctl]'); if (!b) return;
  const k = b.dataset.ctl; state[k] = ['size', 'bw'].includes(k) ? Number(b.dataset.v) : b.dataset.v; apply();
});
const q = new URLSearchParams(location.search);
for (const k of Object.keys(state)) if (q.has(k)) state[k] = ['size', 'bw'].includes(k) ? Number(q.get(k)) : q.get(k);
apply();
startLens({ attribute: 'data-material', value: 'liquid-glass' });
const ok = CSS.supports('background-clip', 'border-area');
const n = document.getElementById('support');
n.textContent = ok ? 'This engine supports background-clip: border-area: B, C and D paint the border.' : 'This engine does not support background-clip: border-area: B and D fall back to a translucent two-tone border (no gradient, no sweep) and keep their soft light and cast, no inset ring.';
n.classList.toggle('warn', !ok);
