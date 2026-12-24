// The page: one app scene drawn three times, the switches, and a table read from the scenes as drawn.
import './icons.js';
import '../../kit/components/icon/icon.define.js';
import '../../kit/components/button/button.define.js';
import '../../kit/components/card/card.define.js';
import '../../kit/components/field/field.define.js';
import '../../kit/components/input/input.define.js';
import '../../kit/components/menu/menu.define.js';
import '../../kit/shells/app/app.define.js';
import '../../kit/shells/app/components/sidebar/sidebar.define.js';

const VERSIONS = [
  { id: 'a', name: 'A. Before', what: 'Every container has a border.' },
  { id: 'b', name: 'B. Surfaces on the page lose it (chosen)', what: 'Nested surfaces, popups, dialogs, buttons and rules keep theirs.' },
  { id: 'c', name: 'C. Containers and popups lose it, on a darker page', what: 'In light the page is one step darker, which gives three layers. Buttons and rules keep their borders.' },
];
// The two boxes marked "pop" are cards at the dialog level: the fill, edge and shadow every popup reads, held open. The Sort button opens the real menu.
const scene = (v) => `
<shell-app>
  <shell-app-sidebar><div data-part="head">Shop</div><nav data-part="body" aria-label="Shop, version ${v}"><a href="#scenes" aria-current="page">Orders</a><a href="#scenes">Products</a><a href="#scenes">Reports</a></nav></shell-app-sidebar>
  <header><strong>Orders</strong><ui-button id="sort-${v}">Sort</ui-button><ui-menu for="sort-${v}"><ui-menu-item value="name">Name</ui-menu-item><ui-menu-item value="date">Date</ui-menu-item><hr><ui-menu-item value="total">Total</ui-menu-item></ui-menu></header>
  <main>
    <div class="alert" role="note"><ui-icon data-part="icon" name="dot"></ui-icon><div data-part="body"><h3 data-part="heading">Two orders wait</h3><p data-part="description">They were paid today.</p></div></div>
    <div class="over">
      <ui-card data-m="card" heading="This week"><table class="table"><thead><tr><th scope="col">Order</th><th scope="col" data-figure>Total</th></tr></thead><tbody><tr><td>1042</td><td data-figure>$40</td></tr><tr><td>1043</td><td data-figure>$18</td></tr></tbody></table><div data-part="actions"><ui-button data-m="button">Export</ui-button></div></ui-card>
      <ui-card class="pop" data-m="popup" level="dialog"><p>Popup over a card</p></ui-card>
    </div>
    <ui-card heading="Files"><div class="item" data-m="nested"><div data-part="content"><span data-part="title">Report.pdf</span><p data-part="description">An item in a card</p></div></div><ui-card data-m="nested-card"><p>A card in a card</p></ui-card></ui-card>
    <div class="over-dialog">
      <dialog class="dialog" data-m="dialog" open aria-label="Rename, version ${v}"><ui-field label="Name"><ui-input name="name-${v}" value="Report"></ui-input></ui-field><p>A dialog</p></dialog>
      <ui-card class="pop" data-m="popup-dialog" level="dialog"><p>Popup over a dialog</p></ui-card>
    </div>
    <section class="toasts" aria-label="Notifications, version ${v}"><div data-part="toast"><div data-part="content">Draft saved.</div><button type="button" data-part="action">Undo</button></div></section>
  </main>
</shell-app>`;

const scenes = document.getElementById('scenes');
scenes.dataset.view = 'all';
scenes.innerHTML = VERSIONS.map((v) => `<section class="version" data-version="${v.id}" aria-labelledby="h-${v.id}"><h2 id="h-${v.id}">${v.name}</h2><p>${v.what}</p><div class="frame">${scene(v.id)}</div></section>`).join('');
scenes.addEventListener('click', (e) => { if (/** @type {Element} */ (e.target).closest('nav a')) e.preventDefault(); });

// ---- the table: each pair's fills, border and shadow, read as drawn ----
const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const PAIRS = [
  ['Card on the page', 'card', 'shell-app'], ['Item in a card', 'nested', '[data-m="nested-card"]', 'host'], ['Card in a card', 'nested-card', '', 'host'],
  ['Popup over a card', 'popup', '[data-m="card"]'], ['Dialog on the page', 'dialog', 'shell-app'], ['Popup over a dialog', 'popup-dialog', '[data-m="dialog"]'], ['Button on a card', 'button', '[data-m="card"]'],
];
function measure() {
  const cell = (v, [, m, on, host]) => {
    const root = scenes.querySelector(`[data-version="${v}"]`), el = root.querySelector(`[data-m="${m}"]`), under = host ? el.parentElement.closest('ui-card') : root.querySelector(on);
    const s = getComputedStyle(el), fill = rgba(s.backgroundColor), ground = rgba(getComputedStyle(under).backgroundColor), r = ratio(fill, ground);
    const has = [rgba(s.borderTopColor)[3] > 0 && 'border', s.boxShadow !== 'none' && 'shadow', r >= 1.005 && 'colour'].filter(Boolean);
    return `<td data-pair="${m}"><span${has.length ? '' : ' class="none"'}>${has.length ? has.join(' + ').replace(/^./, (c) => c.toUpperCase()) : 'Nothing'}</span> ${r.toFixed(2)}</td>`;
  };
  document.getElementById('edges').innerHTML = `<thead><tr><th scope="col">Where</th>${VERSIONS.map((v) => `<th scope="col">${v.id.toUpperCase()}</th>`).join('')}</tr></thead><tbody>${PAIRS.map((p) => `<tr><th scope="row">${p[0]}</th>${VERSIONS.map((v) => cell(v.id, p)).join('')}</tr>`).join('')}</tbody>`;
}
/** Paint moves over a short time in the kit: read once it is still. */
const settle = async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); await Promise.allSettled(document.getAnimations().map((a) => a.finished)); measure(); };

const press = (sel, on) => document.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => { document.querySelectorAll(sel).forEach((o) => o.setAttribute('aria-pressed', String(o === b))); on(b.dataset.v); settle(); }));
press('[data-g="scheme"]', (v) => { document.documentElement.style.colorScheme = v; });
press('[data-g="view"]', (v) => { scenes.dataset.view = v; });
document.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(scenes.classList.toggle(b.dataset.t))); settle(); }));
document.documentElement.style.colorScheme = 'light';
settle();
