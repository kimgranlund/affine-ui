// @ts-check
/** The site's router: a hash `#/<path>` picks `template[data-route="/<path>"]`, cloned into `main#page`, so only one page's components are connected at a time.
 *  It sets the document title from the template, focuses the page's h1 after a navigation, and falls back to Home for a path no template holds.
 *  A hash that does not start with `#/` (a link inside a specimen, `#p2`) is not a route: after the page is shown it changes nothing, and on the first load the page shows Home. */

// The package's own name: the build pastes this file into a bundle whose root is the repo, and the layer check reads it from site/, and both resolve `affine-ui/…` through package.json's exports.
import { registerIcons, setIconSource } from 'affine-ui/components/icon/icon.js';
import { openDialog } from 'affine-ui/core/dialog.js';
import { fitSpecimens } from 'affine-ui/core/specimens.js';
import { announce } from 'affine-ui/core/live.js';

/** Every icon the site's specimens name, Phosphor's bold weight (MIT licence), @phosphor-icons/core 2.1.1, the path data of `<name>-bold.svg` as ui-icon keeps it: a published page may not reach the CDN.
 *  A specimen that names another icon draws nothing (the source is turned off below, and check fails on an empty ui-icon); add it here. */
registerIcons({
  "text-b": "M185.08,114.46A48,48,0,0,0,148,36H80A12,12,0,0,0,68,48V200a12,12,0,0,0,12,12h80a52,52,0,0,0,25.08-97.54ZM92,60h56a24,24,0,0,1,0,48H92Zm68,128H92V132h68a28,28,0,0,1,0,56Z",
  "text-italic": "M204,56a12,12,0,0,1-12,12H160.65l-40,120H144a12,12,0,0,1,0,24H64a12,12,0,0,1,0-24H95.35l40-120H112a12,12,0,0,1,0-24h80A12,12,0,0,1,204,56Z",
  "text-underline": "M204,224a12,12,0,0,1-12,12H64a12,12,0,0,1,0-24H192A12,12,0,0,1,204,224Zm-76-28a68.07,68.07,0,0,0,68-68V56a12,12,0,0,0-24,0v72a44,44,0,0,1-88,0V56a12,12,0,0,0-24,0v72A68.07,68.07,0,0,0,128,196Z",
  download: "M71.51,88.49a12,12,0,0,1,17-17L116,99V24a12,12,0,0,1,24,0V99l27.51-27.52a12,12,0,0,1,17,17l-48,48a12,12,0,0,1-17,0ZM224,116H188a12,12,0,0,0,0,24h32v56H36V140H68a12,12,0,0,0,0-24H32a20,20,0,0,0-20,20v64a20,20,0,0,0,20,20H224a20,20,0,0,0,20-20V136A20,20,0,0,0,224,116Zm-20,52a16,16,0,1,0-16,16A16,16,0,0,0,204,168Z",
  "envelope-simple": "M224,44H32A12,12,0,0,0,20,56V192a20,20,0,0,0,20,20H216a20,20,0,0,0,20-20V56A12,12,0,0,0,224,44ZM193.15,68,128,127.72,62.85,68ZM44,188V83.28l75.89,69.57a12,12,0,0,0,16.22,0L212,83.28V188Z",
  file: "M216.49,79.52l-56-56A12,12,0,0,0,152,20H56A20,20,0,0,0,36,40V216a20,20,0,0,0,20,20H200a20,20,0,0,0,20-20V88A12,12,0,0,0,216.49,79.52ZM160,57l23,23H160ZM60,212V44h76V92a12,12,0,0,0,12,12h48V212Z",
  globe: "M128,20A108,108,0,1,0,236,128,108.12,108.12,0,0,0,128,20Zm0,187a113.4,113.4,0,0,1-20.39-35h40.82a116.94,116.94,0,0,1-10,20.77A108.61,108.61,0,0,1,128,207Zm-26.49-59a135.42,135.42,0,0,1,0-40h53a135.42,135.42,0,0,1,0,40ZM44,128a83.49,83.49,0,0,1,2.43-20H77.25a160.63,160.63,0,0,0,0,40H46.43A83.49,83.49,0,0,1,44,128Zm84-79a113.4,113.4,0,0,1,20.39,35H107.59a116.94,116.94,0,0,1,10-20.77A108.61,108.61,0,0,1,128,49Zm50.73,59h30.82a83.52,83.52,0,0,1,0,40H178.75a160.63,160.63,0,0,0,0-40Zm20.77-24H173.71a140.82,140.82,0,0,0-15.5-34.36A84.51,84.51,0,0,1,199.52,84ZM97.79,49.64A140.82,140.82,0,0,0,82.29,84H56.48A84.51,84.51,0,0,1,97.79,49.64ZM56.48,172H82.29a140.82,140.82,0,0,0,15.5,34.36A84.51,84.51,0,0,1,56.48,172Zm101.73,34.36A140.82,140.82,0,0,0,173.71,172h25.81A84.51,84.51,0,0,1,158.21,206.36Z",
  info: "M108,84a16,16,0,1,1,16,16A16,16,0,0,1,108,84Zm128,44A108,108,0,1,1,128,20,108.12,108.12,0,0,1,236,128Zm-24,0a84,84,0,1,0-84,84A84.09,84.09,0,0,0,212,128Zm-72,36.68V132a20,20,0,0,0-20-20,12,12,0,0,0-4,23.32V168a20,20,0,0,0,20,20,12,12,0,0,0,4-23.32Z",
  "magnifying-glass": "M232.49,215.51,185,168a92.12,92.12,0,1,0-17,17l47.53,47.54a12,12,0,0,0,17-17ZM44,112a68,68,0,1,1,68,68A68.07,68.07,0,0,1,44,112Z",
  plus: "M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z",
  ruler: "M238.15,70.54,185.46,17.86a20,20,0,0,0-28.29,0L17.85,157.17a20,20,0,0,0,0,28.29l52.69,52.68a20,20,0,0,0,28.29,0L238.15,98.83A20,20,0,0,0,238.15,70.54ZM84.68,218.34l-47-47L64,145l23.52,23.52a12,12,0,0,0,17-17L81,128l15-15,23.51,23.52a12,12,0,0,0,17-17L113,96l15-15,23.52,23.52a12,12,0,0,0,17-17L145,64l26.35-26.34,47,47Z",
  trash: "M216,48H180V36A28,28,0,0,0,152,8H104A28,28,0,0,0,76,36V48H40a12,12,0,0,0,0,24h4V208a20,20,0,0,0,20,20H192a20,20,0,0,0,20-20V72h4a12,12,0,0,0,0-24ZM100,36a4,4,0,0,1,4-4h48a4,4,0,0,1,4,4V48H100Zm88,168H68V72H188ZM116,104v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Zm48,0v64a12,12,0,0,1-24,0V104a12,12,0,0,1,24,0Z",
  tray: "M208,28H48A20,20,0,0,0,28,48V208a20,20,0,0,0,20,20H208a20,20,0,0,0,20-20V48A20,20,0,0,0,208,28Zm-4,24v92H179.31a19.86,19.86,0,0,0-14.14,5.86L147,168H109L90.83,149.86A19.86,19.86,0,0,0,76.69,144H52V52ZM52,204V168H75l18.14,18.14A19.86,19.86,0,0,0,107.31,192h41.38a19.86,19.86,0,0,0,14.14-5.86L181,168h23v36Z",
  user: "M234.38,210a123.36,123.36,0,0,0-60.78-53.23,76,76,0,1,0-91.2,0A123.36,123.36,0,0,0,21.62,210a12,12,0,1,0,20.77,12c18.12-31.32,50.12-50,85.61-50s67.49,18.69,85.61,50a12,12,0,0,0,20.77-12ZM76,96a52,52,0,1,1,52,52A52.06,52.06,0,0,1,76,96Z",
});

// The site is one file in a frame that may have no network: an icon not registered above draws nothing rather than asking the CDN.
setIconSource(null);
const main = /** @type {HTMLElement} */ (document.getElementById('page'));
let shown = /** @type {string | null} */ (null);
/** Stops the specimens' measuring of the page shown (kit/core/specimens.js): a specimen wider than its span takes a row of its own, and a row draws one rule. */
let fitting = /** @type {(() => void) | null} */ (null);

// The bar's tab the route is under carries aria-current="page": the first segment of the path, with the shells under Blocks (the pairs are site/copy.mjs's TABS, written into each link's href). Home has no tab: the wordmark, its link, carries it there.
const UNDER = { shells: 'blocks' };
/** @param {string} path */
function current(path) {
  const section = path === '/' ? '/' : `/${UNDER[path.split('/')[1]] ?? path.split('/')[1]}`;
  for (const a of document.querySelectorAll('.site-bar a[href]')) {
    if (a.getAttribute('href') === `#${section}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

// The bar is one line while its parts fit side by side, and two when they do not: the tabs then drop to a line of their own, as a whole, and wrap there onto whole lines from the left edge (site.css, [data-fold]).
// A flex wrap cannot say it: it would drop the last item, which is the Settings item and the version, not the tabs. So the natural widths (the wordmark, the tabs, the end group, each as wide as its content) and the gaps between them are measured against the bar's own width, whenever any of them changes.
const bar = /** @type {HTMLElement} */ (document.querySelector('.site-bar'));
function fold() {
  const mark = bar.querySelector(':scope > a'), nav = bar.querySelector(':scope > block-nav-menu'), end = bar.querySelector(':scope > .site-end');
  if (!mark || !nav || !end) return;
  const was = bar.hasAttribute('data-fold');
  bar.removeAttribute('data-fold');
  const cs = getComputedStyle(bar), gap = parseFloat(cs.columnGap) || 0;
  const room = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const need = mark.getBoundingClientRect().width + nav.getBoundingClientRect().width + end.getBoundingClientRect().width + 2 * gap;
  const now = need > room + 0.01;
  if (now) bar.setAttribute('data-fold', ''); else bar.removeAttribute('data-fold');
  // The bar's height as laid out, which the Settings popover's cap gives up while the bar is folded (site.css). Measured, as the fold is: anchor-size() would say it, and in WebKit a press in the popover then resets its scroll (L-029).
  document.documentElement.style.setProperty('--site-bar-block-size', `${bar.getBoundingClientRect().height}px`);
  return was !== now;
}
// An observer's callback must not change what it observes in the same frame (the browser reports a loop), so the measure waits for the next one.
let queued = false;
const refold = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; fold(); }); };
const watch = new ResizeObserver(refold);
watch.observe(bar);
for (const part of bar.children) watch.observe(part);
document.fonts?.ready.then(() => { fold(); });
fold();

// The h1 a navigation focuses shows the focus ring after a key and none after a pointer (L-026): each engine guesses :focus-visible for a script's focus() its own way
// (Firefox not after Enter, WebKit after a click on a bar tab), so the input decides, given as focus()'s focusVisible.
// Only input since the last navigation counts (L-029): each hashchange reads it and clears it, whether or not it shows a page. The browser's Back and Forward buttons put no input in the page,
// so after them the h1 draws no ring, every time, as after a pointer; a key shortcut for Back reaches the page as a keydown first, and rings it.
let keyed = false;
addEventListener('keydown', () => { keyed = true; }, true);
addEventListener('pointerdown', () => { keyed = false; }, true);
/** The navigation's cause, read once: a key since the last navigation, and the slate is clean for the next. */
const cause = () => { const k = keyed; keyed = false; return k; };
/** @param {boolean} ring */
const focusHead = (ring) => /** @type {HTMLElement | null} */ (main.querySelector('h1'))?.focus(/** @type {FocusOptions} */ ({ focusVisible: ring }));

/** @param {boolean | null} ring the h1's focus ring after the navigation; null does not focus it */
function route(ring = null, first = false) {
  const hash = location.hash;
  if (!first && hash && hash !== '#' && !hash.startsWith('#/')) return;
  const path = hash.startsWith('#/') ? hash.slice(1) : '/';
  const all = /** @type {HTMLTemplateElement[]} */ ([...document.querySelectorAll('template[data-route]')]);
  const tpl = all.find((t) => t.dataset.route === path) ?? all.find((t) => t.dataset.route === '/');
  if (!tpl || tpl.dataset.route === shown) return;
  shown = tpl.dataset.route ?? null;
  main.replaceChildren(tpl.content.cloneNode(true));
  fitting?.();
  fitting = fitSpecimens(main);
  current(tpl.dataset.route ?? '/');
  document.title = tpl.dataset.title ?? document.title;
  window.scrollTo(0, 0);
  if (ring !== null) focusHead(ring);
}

// A code sample's Copy button: the text as it is printed, to the clipboard, announced "Copied" (kit/core/live.js). A browser that refuses the clipboard (no permission, an insecure page, a frame) is announced "Copy failed" and nothing throws. Nothing asks for the clipboard before a press.
main.addEventListener('click', async (e) => {
  const button = e.target instanceof Element ? e.target.closest('[data-part="copy"]') : null;
  const pre = button?.previousElementSibling;
  if (!button || !pre?.matches('pre[data-part="code"]')) return;
  try { await navigator.clipboard.writeText(pre.textContent ?? ''); await announce('Copied'); } catch { await announce('Copy failed: the browser did not allow the clipboard'); }
});

addEventListener('hashchange', () => route(cause()));
route(null, true);

// ---- the live geometry story (site/stories/every-length.mjs): the slider sets the text size of its scope and each read-out is the token as the browser resolves it there ----
/** @param {Element} scope @param {string} name the token's value in px, read as the browser computes it: a margin of var(name), or of the name times 1px for a unitless one */
function read(scope, name) {
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden';
  scope.append(probe);
  try {
    probe.style.marginLeft = `var(${name})`;
    const a = parseFloat(getComputedStyle(probe).marginLeft);
    probe.style.marginLeft = `calc(var(${name}) * 1px)`;
    const b = parseFloat(getComputedStyle(probe).marginLeft);
    return a !== 0 ? a : b;
  } finally { probe.remove(); }
}
main.addEventListener('input', (e) => {
  const slider = /** @type {any} */ (e.target instanceof Element ? e.target.closest('ui-slider[data-live="size"]') : null);
  if (!slider) return;
  const live = slider.closest('[data-live="geometry"]');
  const scope = live?.querySelector('[data-live="scope"]');
  if (!scope) return;
  const F = Number(slider.value);
  scope.style.fontSize = `${F}px`;
  slider.closest('ui-field')?.setAttribute('help', `${F}px`);
  for (const td of main.querySelectorAll('[data-readout]')) td.textContent = String(read(scope, /** @type {string} */ (td.getAttribute('data-readout'))));
});

// ---- the Settings popover (site/index.html): theme, text size, width and the grid, stored; "Show everything" and "Tune" open the dialogs outside it ----
const KEY = 'affine-ui-site';
const root = document.documentElement;
/** @returns {{ theme?: string, size?: number, grid?: boolean, width?: number }} */
const stored = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
/** @param {object} change */
const store = (change) => { try { localStorage.setItem(KEY, JSON.stringify({ ...stored(), ...change })); } catch { /* storage refused: the setting lasts for this page */ } };
/** @param {string} name */
const el = (name) => /** @type {any} */ (document.querySelector(`[data-site="${name}"]`));
const panel = /** @type {any} */ (document.querySelector('ui-popover.site-settings'));
// Settings' fields are inline (D67), in a label column of two control heights (site.css). Where the popover is too narrow for that column and a control
// (22px text on the narrowest phones) they stack. Measured when it opens and when the window changes, as the bar's fold is: inline first, stacked only if that scrolls sideways.
const fields = panel ? [...panel.querySelectorAll('ui-field[label]')] : [];
function fit() {
  if (!panel || !panel.matches(':popover-open')) return;
  for (const f of fields) f.setAttribute('layout', 'inline');
  if (panel.scrollWidth > panel.clientWidth + 0.5) for (const f of fields) f.setAttribute('layout', 'stacked');
}
panel?.addEventListener('toggle', fit);
addEventListener('resize', fit);
/** A dialog opened from the popover: the popover closes first and focus is put on Settings, so the dialog's close hands it back there. */
const fromPanel = () => { if (panel?.open) panel.open = false; el('settings')?.focus(); };
const THEMES = ['system', 'light', 'dark'];
/** @param {unknown} v */
// "system" writes the scheme the system prefers, and follows it: a published frame's host style sets `:root { color-scheme: light }` after the site's, which would beat the
// tokens' `light dark`, while `:root[data-theme]` is more specific than the host's rule.
const dark = matchMedia('(prefers-color-scheme: dark)');
let chosen = 'system';
const theme = (v) => { chosen = THEMES.includes(String(v)) ? String(v) : 'system'; root.setAttribute('data-theme', chosen === 'system' ? (dark.matches ? 'dark' : 'light') : chosen); return chosen; };
dark.addEventListener('change', () => { if (chosen === 'system') theme('system'); });
/** @param {unknown} v @param {number} lo @param {number} hi @param {number} by */
const within = (v, lo, hi, by) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : by; };
/** @param {number} v */
// The tokens' own root size (tokens/control: 14px), read before any stored size is written: the slider's default and the size that writes no style.
const BASE = Math.round(parseFloat(getComputedStyle(root).fontSize)) || 14;
const size = (v) => { if (v === BASE) root.style.removeProperty('font-size'); else root.style.fontSize = `${v}px`; const f = el('size')?.closest('ui-field'); f?.setAttribute('help', `${v}px`); fold(); return v; };

const saved = stored();
const start = { theme: theme(saved.theme), size: size(within(saved.size, 10, 22, BASE)) };
if (el('theme')) { el('theme').value = start.theme; el('theme').addEventListener('change', () => store({ theme: theme(el('theme').value) })); }
/** @param {boolean} on */
const grid = (on) => { if (on) root.setAttribute('data-grid', ''); else root.removeAttribute('data-grid'); return on; };
grid(stored().grid === true);
if (el('grid')) { el('grid').checked = stored().grid === true; el('grid').addEventListener('change', () => store({ grid: grid(!!el('grid').checked) })); }
if (el('size')) { el('size').value = start.size; el('size').addEventListener('input', () => store({ size: size(within(el('size').value, 10, 22, BASE)) })); }

// Width (L-029): the root as wide as a named width, centred in the window, so the page's container queries (site.css: html is the container site-page) and the bar's fold see that width; Full, the default, takes it off and stores nothing.
// The widths are the select's options (site/index.html, held to WIDTHS in site/copy.mjs); a stored value that is no option is Full. A width wider than the window is as wide as the window (site.css).
/** @param {unknown} v @returns {number | undefined} */
const width = (v) => {
  const options = [...(el('width')?.querySelectorAll('ui-option') ?? [])].map((o) => o.getAttribute('value'));
  const n = v != null && v !== 'full' && options.includes(String(v)) ? Number(v) : undefined;
  if (n === undefined) { root.removeAttribute('data-width'); root.style.removeProperty('--site-width'); } else { root.setAttribute('data-width', String(n)); root.style.setProperty('--site-width', `${n}px`); }
  fold();
  return n;
};
const startWidth = width(stored().width);
if (el('width')) { el('width').value = startWidth === undefined ? 'full' : String(startWidth); el('width').addEventListener('change', () => store({ width: width(el('width').value) })); }

// "Show everything": the Home index inside a modal dialog, cloned from Home's template on the first open so one source holds the rows.
const everything = /** @type {HTMLDialogElement | null} */ (el('everything-dialog'));
el('everything')?.addEventListener('click', () => {
  if (!everything) return;
  fromPanel();
  let index = everything.querySelector('block-index');
  if (!index) {
    const home = /** @type {HTMLTemplateElement | null} */ (document.querySelector('template[data-route="/"]'));
    const source = home?.content.querySelector('block-index');
    if (!source) return;
    index = /** @type {Element} */ (source.cloneNode(true));
    // Home's table is named by its part's label, which is not in the dialog: the dialog's heading names it here.
    const table = index.querySelector('table');
    table?.setAttribute('aria-labelledby', 'site-everything-h');
    everything.insertBefore(index, everything.querySelector('[data-part="actions"]'));
  }
  // It opens empty, on every row, each time: a query left from the last visit is cleared (a write fires no `input`, so the index is told).
  const search = /** @type {any} */ (index.querySelector('[data-part="search"]'));
  if (search && search.value) { search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true })); }
  openDialog(everything);
  search?.focus();
});
// Choosing a row: the dialog closes first (openDialog then puts focus back on Settings), then the hash moves and the router focuses the page's h1.
everything?.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest('a[href^="#/"]') : null;
  if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const hash = /** @type {string} */ (a.getAttribute('href'));
  // The page already shown has no hashchange: its h1 is focused here, as after any other pick.
  everything.addEventListener('close', () => { setTimeout(() => { if (location.hash === hash) focusHead(cause()); else location.hash = hash; }); }, { once: true });
  everything.close('go');
});

// "Tune": the built jig in an iframe, given its srcdoc on the first open so a page load does not run it.
const tune = /** @type {HTMLDialogElement | null} */ (el('tune-dialog'));
el('tune')?.addEventListener('click', () => {
  if (!tune) return;
  fromPanel();
  const frame = /** @type {HTMLIFrameElement | null} */ (tune.querySelector('iframe'));
  if (frame && !frame.srcdoc && frame.dataset.srcdoc) {
    // Focus inside the frame keeps its keys from the dialog: the jig's menu takes the first Escape and marks it handled (preventDefault), so only an Escape it leaves alone closes Tune, as it would outside the frame.
    frame.addEventListener('load', () => { try { frame.contentWindow?.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented && tune.open) tune.close(); }); } catch { /* not readable: the Close button remains */ } });
    frame.srcdoc = frame.dataset.srcdoc;
  }
  openDialog(tune);
});
