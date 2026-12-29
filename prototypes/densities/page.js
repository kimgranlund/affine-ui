// The page: the icons (nothing is fetched), the button's define file, then one section per density, each the same two buttons at 10, 14 and 22px
// in a pill and a square, every length set by theme inputs inline on the scope, and a table of what each measures.
import './icons.js';
import '../../kit/components/icon/icon.define.js';
import '../../kit/components/button/button.define.js';

const SIZES = [10, 14, 22];
// Each density is a theme input on the margin, M = max(mg · (S − F + offset), B), with S = 2F − 8 and B = 1px: the control height H = S + 2M,
// an end with an icon is H − 2B wide, an empty end 2M − B (D256). The values are the inputs a theme file would carry.
const DENSITIES = [
  { id: 'tight', name: 'Tight: the margin at the border', inputs: { '--control-mg': '0' }, why: '--control-mg: 0. The margin falls to its floor, the border, so the icon cell is the icon slot itself and the icon touches the cell\'s edge: your first two rows. A theme may set it today.' },
  { id: 'dense', name: 'Square and Dense\'s margin', inputs: { '--control-margin-offset': '-3px' }, why: '--control-margin-offset: −3px, as the Square and Dense theme ships: M = F − 11, two pixels under Affine at every size.' },
  { id: 'affine', name: 'Affine\'s margin (no theme)', inputs: {}, why: 'No input: M = F − 9 (5px at 14px text), your middle rows.' },
  { id: 'soft', name: 'Soft and Roomy\'s margin', inputs: { '--control-margin-offset': '1px' }, why: '--control-margin-offset: 1px, as the Soft and Roomy theme ships: M = F − 7, two pixels over Affine at every size.' },
  { id: 'roomy', name: 'Roomy: twice the margin', inputs: { '--control-mg': '2' }, why: '--control-mg: 2. Twice Affine\'s margin, 2F − 18 (10px at 14px text): your last two rows. A theme may set it today.' },
];
const SHAPES = {
  pill: { '--radius-slope': '2', '--radius-offset': '0px' },  // as Soft and Roomy: the clamp at H / 2 makes every control a pill
  square: { '--radius-slope': '0', '--radius-offset': '0px' },  // as Square and Dense
  affine: {},
};
// Ends wider than the height implies, and capitals: theme inputs since L-135, set on the scope as a theme file would (shares of H in steps of 0.5; the label's case and tracking).
const WIDE = { '--control-end-empty-share': '1', '--control-end-cell-share': '1.5' };
const CAPS = { '--type-label-case': 'uppercase', '--type-label-tracking': '0.16em' };

const state = { shape: 'pill', wide: false, caps: false };
const style = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('; ');
const host = document.getElementById('densities');

function draw() {
  host.innerHTML = DENSITIES.map((d) => `
    <section class="density" data-density="${d.id}">
      <h2>${d.name}</h2>
      <p class="why">${d.why.replace(/(--[a-z-]+: [^ .]+)/g, '<code>$1</code>')}</p>
      <div class="stand">${SIZES.map((F) => `
        <div class="cell"><div class="scope" data-f="${F}" style="font-size: ${F}px; ${style({ ...d.inputs, ...SHAPES[state.shape], ...(state.wide ? WIDE : {}), ...(state.caps ? CAPS : {}) })}">
          <ui-button data-m="icon"><ui-icon name="dot"></ui-icon>Label<ui-icon name="caret-down" size="sm"></ui-icon></ui-button>
          <ui-button data-m="bare">Label</ui-button>
        </div></div>`).join('')}
      </div>
      <div class="wrap"><table class="m"><thead><tr><th>Text</th><th>Margin M</th><th>Height H</th><th>Icon cell</th><th>Empty end</th><th>Label starts</th><th>Width, icon + label + caret</th><th>Width, label only</th></tr></thead><tbody></tbody></table></div>
    </section>`).join('');
  requestAnimationFrame(() => requestAnimationFrame(measure));
}

// Read each specimen as drawn: the scope's margin, the button's height, the start icon's cell, the empty end (the label's start in the bare button), the label's start.
const px = (v) => `${Math.round(v * 100) / 100}px`;
const labelStart = (b) => {
  const t = [...b.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
  const r = document.createRange(); r.selectNodeContents(t);
  return r.getBoundingClientRect().left - b.getBoundingClientRect().left;
};
function measure() {
  for (const sec of host.querySelectorAll('.density')) {
    sec.querySelector('tbody').innerHTML = [...sec.querySelectorAll('.scope')].map((s) => {
      const icon = s.querySelector('[data-m="icon"]'), bare = s.querySelector('[data-m="bare"]');
      const probe = document.createElement('div'); probe.style.width = 'var(--control-margin)'; s.append(probe);
      const M = probe.getBoundingClientRect().width; probe.remove();
      const H = icon.getBoundingClientRect().height, cell = icon.querySelector('ui-icon').getBoundingClientRect().width;
      return `<tr><td>${s.dataset.f}px</td><td>${px(M)}</td><td>${px(H)}</td><td>${px(cell)}</td><td>${px(labelStart(bare))}</td><td>${px(labelStart(icon))}</td><td>${px(icon.getBoundingClientRect().width)}</td><td>${px(bare.getBoundingClientRect().width)}</td></tr>`;
    }).join('');
  }
}

// ---- chrome: one pressed button per group ----
const group = (sel, on) => document.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll(sel).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  on(b.dataset.v);
}));
group('[data-g="shape"]', (v) => { state.shape = v; draw(); });
group('[data-g="label"]', (v) => { state.caps = v === 'caps'; draw(); });
group('[data-g="ends"]', (v) => { state.wide = v === 'wide'; draw(); });
group('[data-g="scheme"]', (v) => { document.documentElement.style.colorScheme = v; });
document.getElementById('outline').addEventListener('click', (e) => {
  const on = document.body.classList.toggle('outline'); e.currentTarget.setAttribute('aria-pressed', String(on));
});
draw();
