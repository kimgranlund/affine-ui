// The page: icons first (nothing is fetched), then the kit's define files, then the rows, built twice from one markup string, and the measurements.
import './icons.js';
import '../../kit/components/icon/icon.define.js';
import '../../kit/components/button/button.define.js';
import '../../kit/components/toggle-group/toggle-group.define.js';
import '../../kit/components/input/input.define.js';
import '../../kit/components/select/select.define.js';
import '../../kit/components/option/option.define.js';
import '../../kit/components/listbox/listbox.define.js';

const SIZES = [10, 14, 22];
const sel = (v) => `<ui-select aria-label="Plan" value="${v}"><div data-part="list"><ui-option value="free">Free</ui-option><ui-option value="team">Team</ui-option></div></ui-select>`;
const ROWS = [
  { name: 'Button, text only, default', markup: `<ui-button data-m="default">Save</ui-button>` },
  { name: 'Button, text only, primary', markup: `<ui-button variant="primary" data-m="primary">Save</ui-button>` },
  { name: 'Button, pill (page-local radius H / 2: the button has no pill variant; --button-radius is public)', markup: `<ui-button style="--button-radius: calc(var(--control-height) / 2)" data-m="pill">Save</ui-button><ui-button variant="primary" style="--button-radius: calc(var(--control-height) / 2)" data-m="pill primary">Save</ui-button>` },
  { name: 'Button, icon + label + chevron', markup: `<ui-button data-m="icon label chevron"><ui-icon name="star"></ui-icon>Starred<ui-icon name="caret-down" size="sm"></ui-icon></ui-button><ui-button data-m="label chevron">Sort<ui-icon name="caret-down" size="sm"></ui-icon></ui-button><ui-button data-m="icon label"><ui-icon name="heart"></ui-icon>Like</ui-button>` },
  { name: 'ui-input, leading icon and a trailing clear button', markup: `<ui-input aria-label="Search" value="design" data-m="icon + clear"><ui-icon name="magnifying-glass"></ui-icon><span data-part="text"></span><ui-button size="sm" variant="quiet" aria-label="Clear"><ui-icon name="x"></ui-icon></ui-button></ui-input><ui-input aria-label="Name" value="design" data-m="no affix"></ui-input>` },
  { name: 'ui-select, chevron end, with and without a leading icon', markup: `<ui-select aria-label="Plan" value="team" data-m="no icon"><div data-part="list"><ui-option value="free">Free</ui-option><ui-option value="team">Team</ui-option></div></ui-select><ui-select aria-label="Plan" value="team" data-m="leading icon"><ui-icon name="bell"></ui-icon><div data-part="list"><ui-option value="free">Free</ui-option><ui-option value="team">Team</ui-option></div></ui-select>` },
  { name: 'Toggle-group chips (ui-button aria-pressed)', markup: `<ui-toggle-group aria-label="Style"><ui-button aria-pressed="true" data-m="chip on">Bold</ui-button><ui-button aria-pressed="false" data-m="chip off">Italic</ui-button><ui-button aria-pressed="false" data-m="chip icon"><ui-icon name="star"></ui-icon>Pinned</ui-button></ui-toggle-group>` },
  { name: 'ui-listbox rows (a listbox stands for a menu: ui-menu-item is built the same way, but its popover is closed)', markup: `<ui-listbox aria-label="Lists" value="b"><ui-option value="a" data-m="icon"><ui-icon name="star"></ui-icon>Starred</ui-option><ui-option value="b" data-m="plain">Recent</ui-option><ui-option value="c" data-m="icon + end tick"><ui-icon name="heart"></ui-icon>Favourites<span data-part="end"><ui-icon name="check"></ui-icon></span></ui-option><ui-option value="d" data-m="long label">Archive of every project older than a year</ui-option></ui-listbox>` },
];

const host = document.getElementById('sections');
for (const F of SIZES) {
  const sec = document.createElement('section');
  sec.dataset.size = F;
  sec.innerHTML = `<h2>${F}px text</h2>` + ROWS.map((r, i) => `
    <div class="pair" data-row="${i}"><h3>${r.name}</h3>
      <div class="sides">
        <div><h4>Today</h4><div class="scope stage" data-side="today" style="font-size: ${F}px">${r.markup}</div></div>
        <div><h4>End cells</h4><div class="scope stage cells" data-side="cells" style="font-size: ${F}px">${r.markup}</div></div>
      </div>
      <table class="m"></table>
    </div>`).join('');
  host.append(sec);
}

// ---- chrome ----
const root = document.documentElement;
const press = (el, on) => el.setAttribute('aria-pressed', String(on));
const scheme = (s) => { root.dataset.theme = s; press(document.getElementById('scheme-light'), s === 'light'); press(document.getElementById('scheme-dark'), s === 'dark'); };
document.getElementById('scheme-light').addEventListener('click', () => scheme('light'));
document.getElementById('scheme-dark').addEventListener('click', () => scheme('dark'));
document.getElementById('outline').addEventListener('click', (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; press(e.currentTarget, on); document.body.classList.toggle('outline', on); guides(); });
for (const b of document.querySelectorAll('.size')) b.addEventListener('click', () => {
  for (const o of document.querySelectorAll('.size')) press(o, o === b);
  for (const s of host.children) s.hidden = b.dataset.size !== 'all' && s.dataset.size !== b.dataset.size;
  measure();
});

// ---- measuring ----
const num = (v) => (Math.round(v * 100) / 100).toString();
const textRect = (el) => {
  const scope = el.querySelector(':scope > [data-part="value"]') ?? el.querySelector(':scope > [data-part="text"]') ?? el;
  const w = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() && !n.parentElement.closest('[data-part="list"]') ? 1 : 3) });
  const n = w.nextNode();
  if (!n) return null;
  const r = document.createRange(); r.selectNodeContents(n);
  const rects = r.getClientRects();
  return rects[0] ?? null;
};
const cx = (svg) => { if (!svg) return null; const r = svg.getBoundingClientRect(); return r.left + r.width / 2; };
const glyphs = (el) => {
  const tag = el.localName;
  let start = null, end = null;
  if (tag === 'ui-button') {
    if (el.matches(':state(icon-start)')) start = el.firstElementChild?.querySelector('svg');
    if (el.matches(':state(icon-end)')) end = el.lastElementChild?.querySelector('svg');
  } else if (tag === 'ui-input') { start = el.querySelector(':scope > ui-icon:first-child svg'); end = el.querySelector(':scope > ui-button svg'); }
  else if (tag === 'ui-select') { start = el.querySelector(':scope > ui-icon svg'); end = el.querySelector(':scope > [data-part="chevron"] svg'); }
  else if (tag === 'ui-option') { start = el.querySelector(':scope > ui-icon:first-child svg'); end = el.querySelector(':scope > [data-part="end"] svg'); }
  return { start, end };
};
const take = (el) => {
  const r = el.getBoundingClientRect(), t = textRect(el), g = glyphs(el);
  const s = cx(g.start), e = cx(g.end);
  return { w: r.width, h: r.height, label: t ? t.left - r.left : null, labelRight: t ? r.right - t.right : null, start: s == null ? null : s - r.left, end: e == null ? null : r.right - e, overflow: el.scrollWidth - el.clientWidth };
};
export const results = [];
const guides = () => {
  for (const el of document.querySelectorAll('.cells [data-m]')) {
    const cols = getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat);
    if (cols.length === 3) { el.style.setProperty('--c1', cols[0] + 'px'); el.style.setProperty('--c3', cols[2] + 'px'); }
  }
};
const fmt = (a, b) => (a == null && b == null ? ['-', '-', ''] : [a == null ? '-' : num(a), b == null ? '-' : num(b), a == null || b == null ? '' : (b - a >= 0 ? '+' : '') + num(b - a)]);
const probe = (scope) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;height:var(--control-height)'; scope.append(d); const h = d.getBoundingClientRect().height; d.remove(); return h; };
const measure = () => {
  results.length = 0;
  for (const sec of host.children) {
    if (sec.hidden) continue;
    const F = +sec.dataset.size;
    for (const pair of sec.querySelectorAll('.pair')) {
      const a = [...pair.querySelectorAll('[data-side="today"] [data-m]')], b = [...pair.querySelectorAll('[data-side="cells"] [data-m]')];
      const H = probe(pair.querySelector('[data-side="cells"]'));
      let rows = '';
      a.forEach((x, i) => {
        const y = b[i], tx = take(x), ty = take(y);
        const cols = [['width', tx.w, ty.w], ['label x', tx.label, ty.label], ['start glyph centre x', tx.start, ty.start], ['end glyph centre, from right', tx.end, ty.end]];
        results.push({ F, row: pair.dataset.row, name: x.dataset.m, H, today: tx, cells: ty });
        rows += `<tr><td>${x.dataset.m}</td>${cols.map(([, p, q]) => { const [pa, qa, d] = fmt(p, q); return `<td>${pa}</td><td>${qa}</td><td class="d">${d}</td>`; }).join('')}<td>${ty.overflow > 0 ? 'cells: label cut ' + num(ty.overflow) : ''}</td></tr>`;
      });
      pair.querySelector('table').innerHTML = `<thead><tr><th>H = ${num(H)}px</th>${['width', 'label x', 'start glyph cx', 'end glyph cx (from right)'].map((c) => `<th>${c}<br>today</th><th><br>cells</th><th><br>Δ</th>`).join('')}<th></th></tr></thead><tbody>${rows}</tbody>`;
    }
  }
  guides();
  window.__results = results;
};
await Promise.all(['ui-icon', 'ui-button', 'ui-toggle-group', 'ui-input', 'ui-select', 'ui-option', 'ui-listbox'].map((t) => customElements.whenDefined(t)));
await document.fonts.ready;
await Promise.all([...document.querySelectorAll('ui-input, ui-select, ui-button')].map((e) => e.settled));
await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
measure();
window.__measure = measure;
const params = new URLSearchParams(location.search);
if (params.get('scheme')) scheme(params.get('scheme'));
if (params.get('outline')) document.getElementById('outline').click();
measure();
document.documentElement.dataset.ready = '1';
