// @ts-check
/** The site's router: a hash `#/<path>` picks `template[data-route="/<path>"]`, cloned into `main#page`, so only one page's components are connected at a time.
 *  It sets the document title from the template, focuses the page's h1 after a navigation, and falls back to Home for a path no template holds.
 *  A hash that does not start with `#/` (a link inside a specimen, `#p2`) is not a route: after the page is shown it changes nothing, and on the first load the page shows Home. */

// The package's own name: the build and the layer check both resolve `@affine-ui/kit/…` through package.json's exports.
import { openDialog } from '@affine-ui/kit/core/dialog.js';
import { fitSpecimens } from '@affine-ui/kit/core/specimens.js';
import { announce } from '@affine-ui/kit/core/live.js';
import { toast } from '@affine-ui/kit/core/toast.js';
import { startLens } from '@affine-ui/kit/core/lens.js';
import { codeCopied, pageShown } from './consent.js';
import { loaded, picked, pickers, read } from './picker.js';

// The bar's icons (site/index.html) are named here; their paths are site/icons.js's, the first thing the bundle runs.
document.querySelector('.site-bar ui-icon[data-site="gear"]')?.setAttribute('name', 'gear');
for (const i of document.querySelectorAll('.site-bar ui-icon[data-site="search"]')) i.setAttribute('name', 'magnifying-glass');
document.querySelector('.site-bar ui-icon[data-site="x"]')?.setAttribute('name', 'x');
document.querySelector('.site-here ui-icon[data-site="caret"]')?.setAttribute('name', 'caret-down');
const main = /** @type {HTMLElement} */ (document.getElementById('page'));
let shown = /** @type {string | null} */ (null);
/** Stops the specimens' measuring of the page shown (kit/core/specimens.js): a specimen wider than its span takes a row of its own, and a row draws one rule. */
let fitting = /** @type {{ stop: () => void } | null} */ (null);

// The bar's tab the route is under carries aria-current="page": the first segment of the path, with the shells under Blocks (the pairs are site/copy.mjs's TABS, written into each link's href). Home has no tab: the wordmark, its link, carries it there.
const UNDER = { shells: 'blocks' };
/** @param {string} path */
function current(path) {
  const section = path === '/' ? '/' : `/${UNDER[path.split('/')[1]] ?? path.split('/')[1]}`;
  for (const a of document.querySelectorAll('.site-bar a[href]')) {
    if (a.getAttribute('href')?.replace('../', '') === `#${section}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}

// The bar's tabs are a row of it while its parts fit side by side; when they do not, one menu button stands for them, block-nav-menu's disclosure item whose panel lists the same tabs (L-053, the user's "A menu button"; site.css, [data-fold]).
// A flex wrap cannot say it: it would drop the last item, which is the Settings item and the version, not the tabs. So the natural widths (the wordmark, the tabs, the end group, each as wide as its content) and the gaps between them are measured against the bar's own width, unfolded, whenever any of them changes.
const bar = /** @type {HTMLElement} */ (document.querySelector('.site-bar'));
/** "On this page", the row under the bar on an entry's page (site/index.html). */
const here = /** @type {HTMLElement | null} */ (document.querySelector('.site-here'));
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
  // Unfolded, the menu is not drawn: an open one is closed, so it does not come back open at the next fold.
  if (!now) bar.querySelector('li[data-site="menu"] > ui-disclosure[open]')?.removeAttribute('open');
  // The bar's height as laid out, which the Settings popover's cap gives up while the bar is folded (site.css). Measured, as the fold is: anchor-size() would say it, and in WebKit a press in the popover then resets its scroll (L-029).
  document.documentElement.style.setProperty('--site-bar-block-size', `${bar.getBoundingClientRect().height}px`);
  document.documentElement.style.setProperty('--site-here-block-size', `${here?.getBoundingClientRect().height ?? 0}px`);
  return was !== now;
}
// An observer's callback must not change what it observes in the same frame (the browser reports a loop), so the measure waits for the next one.
let queued = false;
const refold = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; fold(); }); };
const watch = new ResizeObserver(refold);
watch.observe(bar);
for (const part of bar.children) watch.observe(part);
if (here) watch.observe(here);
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

// A block shown live in a frame (FRAMED in site/copy.mjs, L-056): each iframe[data-frame] of the page shown gets the document the file holds once under [data-frame-doc="<id>"] (the jig's is Tune's),
// and the site's theme, written on its root when it loads and whenever Settings changes it, so a frame follows the page's scheme as the page does.
const root0 = document.documentElement;
/** @param {HTMLIFrameElement} frame */
const themeFrame = (frame) => { try { const d = frame.contentDocument?.documentElement; const t = root0.getAttribute('data-theme'); if (d && t) d.setAttribute('data-theme', t); } catch { /* not readable */ } };
/** @param {ParentNode} where */
function frames(where) {
  for (const frame of /** @type {NodeListOf<HTMLIFrameElement>} */ (where.querySelectorAll('iframe[data-frame]'))) {
    if (frame.hasAttribute('src')) { frame.addEventListener('load', () => themeFrame(frame)); themeFrame(frame); continue; } // an entry's own page loads it by address
    const doc = document.querySelector(`[data-frame-doc="${frame.dataset.frame}"]`)?.getAttribute('data-srcdoc');
    if (!doc || frame.srcdoc) continue;
    frame.addEventListener('load', () => themeFrame(frame));
    // a frame of the Themes tab (L-064) opens its document with its theme's attributes on the root, data-frame-affine-theme and data-frame-material (themeAttributes, scripts/theme.mjs), so the theme is there before the first paint: a theme applies on a root only (L-063)
    const attrs = Object.entries(frame.dataset).filter(([k]) => k !== 'frame' && k.startsWith('frame')).map(([k, v]) => ` data-${k.slice(5).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/^-/, '')}="${String(v).replace(/"/g, '&quot;')}"`).join('');
    frame.srcdoc = attrs ? doc.replace(/<html\b/, `<html${attrs}`) : doc;
  }
}
new MutationObserver(() => { for (const f of /** @type {NodeListOf<HTMLIFrameElement>} */ (main.querySelectorAll('iframe[data-frame]'))) themeFrame(f); }).observe(root0, { attributes: true, attributeFilter: ['data-theme'] });

// Tier (L-194, D114): the live previews only, never the page, the bar or Settings. `html[data-tier]` names it; each preview scope (a specimen's `div.scope[data-specimen]`, not a row's preview) is drawn at its own size plus the tier's text step
// (`--tiers-content-text`, `--tiers-brand-text`) with the tier class, which brings the multiplier (the inline size beats the class's own `font-size`, so the step is added here), and its caption names that size and the tier: "16px (Content)".
// Left alone: the three-tiers story (its specimens are the tiers), a specimen that holds its own ui-tier (the nesting story: its tier adds its own step, so a caption would be false; L-197) and a caption that states a control's height (it would be false). Product restores the page as the build wrote it.
const TIER_IDS = ['product', 'content', 'brand'];
/** @param {ParentNode} where */
function tierSpecimens(where) {
  const t = root0.getAttribute('data-tier') ?? 'product';
  const step = t === 'product' ? 0 : parseFloat(getComputedStyle(root0).getPropertyValue(`--tiers-${t}-text`)) || 0;
  const label = `${t[0].toUpperCase()}${t.slice(1)}`;
  for (const scope of /** @type {NodeListOf<HTMLElement>} */ (where.querySelectorAll('.scope[data-specimen]:not([data-preview])'))) {
    const cap = scope.closest('figure')?.querySelector('figcaption');
    if (shown === '/stories/three-tiers' || scope.querySelector('ui-tier') || /\bcontrol\b/.test(cap?.dataset.caption ?? cap?.textContent ?? '')) continue;
    scope.dataset.size ??= String(parseFloat(scope.style.fontSize));
    const base = Number(scope.dataset.size);
    scope.style.fontSize = `${base + step}px`;
    scope.classList.remove('tier-content', 'tier-brand');
    if (t !== 'product') scope.classList.add(`tier-${t}`);
    if (!cap) continue;
    cap.dataset.caption ??= cap.textContent ?? '';
    const was = cap.dataset.caption, drawn = base + step;
    cap.textContent = t === 'product' ? was : /\d+px/.test(was) ? was.replace(/\d+px( text)?/, (_, w) => `${drawn}px${w ?? ''} (${label})`) : `${was}, ${drawn}px (${label})`;
  }
}

// ---- an entry's page: its parts by address, the list beside it and "On this page" (D260) ----
/** The entry an own page (components/button.html) holds from the build, or undefined on the site, which draws each page from its template. */
const own = main.dataset.path;
const list = /** @type {HTMLElement | null} */ (document.querySelector('.site-list'));
const parts = /** @type {any} */ (document.querySelector('ui-popover.site-parts'));
/** Puts the list's current page in view, with its parts where they fit; a page already in view moves nothing. */
function reveal() {
  const link = list?.querySelector('a[aria-current="page"]');
  if (!list || !link || !list.clientHeight) return;
  const box = list.getBoundingClientRect(), at = link.getBoundingClientRect();
  if (at.top < box.top || at.bottom > box.bottom) list.scrollTop += at.top - box.top - (box.height - at.height) / 2;
}
let drawn = false; // the list may be drawn long after the page is (a wider window)
if (list) new ResizeObserver(() => { const now = list.clientHeight > 0; if (now && !drawn) reveal(); drawn = now; }).observe(list);
/** From one entry's own page to the next: the list is another document's, so the row pressed is put back where it was pressed. A browser that refuses storage starts the list at the page's row. */
const LIST = 'affine-site-list';
function keepList() {
  try {
    const { at, y } = JSON.parse(sessionStorage.getItem(LIST) ?? '{}'), link = list?.querySelector('a[aria-current="page"]');
    sessionStorage.removeItem(LIST);
    if (list && link && at === location.pathname) list.scrollTop += link.getBoundingClientRect().top - y;
  } catch { /* refused */ }
}
if (own) list?.addEventListener('click', (e) => {
  const a = /** @type {HTMLAnchorElement | null} */ (e.target instanceof Element ? e.target.closest('a[href*=".html"]') : null);
  try { if (a) sessionStorage.setItem(LIST, JSON.stringify({ at: a.pathname, y: a.getBoundingClientRect().top })); } catch { /* refused */ }
});
/** The list and "On this page" for the page shown: `sections` its parts' links, null for a page that is no entry. The list is never drawn again, so its scroll stays; its rows move by the parts put in and taken out, and the scroll gives that back, so the row pressed stays under the pointer.
 * @param {string} path @param {Element | null} sections */
function beside(path, sections) {
  if (!list || !here) return;
  const link = sections && list.querySelector(`a[href="#${CSS.escape(path).replaceAll('\\/', '/')}"]`), was = link?.getBoundingClientRect().top ?? 0, stood = list.clientHeight > 0;
  list.querySelector('a[aria-current="page"]')?.removeAttribute('aria-current');
  list.querySelector('.site-sections')?.remove();
  if (here.hidden === !!link) { list.hidden = here.hidden = !link; fold(); } // the row's height is part of where a part stops (site.css, scroll-padding), and a part may be shown at once
  if (!sections || !link) return;
  link.setAttribute('aria-current', 'page');
  parts?.querySelector('nav')?.replaceChildren(sections.cloneNode(true));
  link.after(sections);
  if (stood) list.scrollTop += link.getBoundingClientRect().top - was;
  reveal();
}
/** Ends the hold of the last part shown. */
let release = () => {};
/** The reader did something since the last part was shown. */
let acted = false;
/** Shows one part of the page: opens it where it is folded, scrolls it below the bar and focuses its label. Specimens still settling above it would push it away, so it is held there until the reader does anything, one second at most. False where the page has no such part.
 * @param {string} id @param {boolean} ring */
function showPart(id, ring) {
  const part = [...main.querySelectorAll('section[data-section]')].find((s) => s.getAttribute('data-section') === id);
  if (!part) return false;
  const fold = /** @type {any} */ (part.querySelector('ui-disclosure.site-fold'));
  if (fold) fold.open = true;
  // On a reload Firefox moves the page as the elements above the part are made, and then takes a scroll to the place it had restored as done: the page is first told where it stands.
  const show = () => { scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' }); part.scrollIntoView(); };
  show();
  const label = /** @type {HTMLElement | null} */ (part.querySelector(':scope > [data-part="label"]'));
  const focus = () => label?.focus(/** @type {FocusOptions} */ ({ focusVisible: ring, preventScroll: true }));
  focus();
  const hold = new ResizeObserver(show), over = new AbortController(), timer = setTimeout(() => release(), 1000);
  release = () => { hold.disconnect(); over.abort(); clearTimeout(timer); };
  hold.observe(main);
  acted = false;
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => { acted = true; release(); }, { signal: over.signal, capture: true, passive: true });
  // WebKit takes the focus off to nowhere when a stylesheet the page still waits for (its fonts') comes in, up to some 300ms after `load`.
  label?.addEventListener('blur', () => setTimeout(() => { if (!over.signal.aborted && document.activeElement === document.body) focus(); }), { signal: over.signal });
  return true;
}
/** What a page needs once it is in the document. */
function settle() {
  fitting?.stop();
  fitting = fitSpecimens({}, { root: main });
  frames(main);
  operable(main);
  tierSpecimens(main);
  current(shown ?? '/');
  pickers(main, shown ?? '/');
}

/** Shows what the address names: a page (`#/components/button`), or a part of an entry's (`#/components/button/settings`, on its own page `#settings`); an unknown part shows the page.
 * @param {boolean | null} ring the focus ring after the navigation; null, on a first load, does not focus the h1 */
function route(ring = null, first = false) {
  const hash = location.hash;
  release();
  if (own) {
    if (first) { shown = own; settle(); keepList(); reveal(); pageShown(own); }
    const id = hash.slice(1);
    // On a first load the browser jumps to the #name again at `load` and takes the focus off, so the part is shown and held once more after it, unless the reader has done anything or gone elsewhere.
    if (id && showPart(id, ring ?? false) && first && document.readyState !== 'complete') addEventListener('load', () => setTimeout(() => { if (location.hash === hash && !acted && (document.activeElement === document.body || document.activeElement?.closest('section[data-section]')?.getAttribute('data-section') === id)) showPart(id, ring ?? false); }), { once: true });
    return;
  }
  if (!first && hash && hash !== '#' && !hash.startsWith('#/')) return;
  const path = hash.startsWith('#/') ? hash.slice(1) : '/';
  const all = /** @type {HTMLTemplateElement[]} */ ([...document.querySelectorAll('template[data-route]')]);
  const [, page, id] = /^(\/[^/]+\/[^/]+)\/([^/]+)$/.exec(path) ?? [];
  const exact = all.find((t) => t.dataset.route === path), tpl = exact ?? all.find((t) => t.dataset.route === page) ?? all.find((t) => t.dataset.route === '/');
  if (!tpl) return;
  const part = exact ? undefined : id, same = tpl.dataset.route === shown;
  if (same && !part && !left) return;
  left = part !== undefined;
  if (!same) {
    shown = tpl.dataset.route ?? null;
    const content = /** @type {DocumentFragment} */ (tpl.content.cloneNode(true)), sections = content.querySelector('.site-sections');
    sections?.remove();
    main.replaceChildren(content);
    beside(shown ?? '/', sections);
    settle();
    document.title = tpl.dataset.title ?? document.title;
    pageShown(shown ?? '/');
  }
  if (part && showPart(part, ring ?? false)) return;
  window.scrollTo(0, 0);
  if (ring !== null) focusHead(ring);
}
/** The address last shown named a part, so the page's own address goes back to its top. */
let left = false;
// A link to a part: the popover closes first, and gives its focus back, before the address moves; the address already shown moves nothing by itself, so its part is shown again here.
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element ? e.target.closest('.site-sections a') : null;
  if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  if (parts?.open) parts.open = false;
  if (a.getAttribute('href') === location.hash) { const ring = cause(); setTimeout(() => showPart(location.hash.split('/').at(-1)?.replace('#', '') ?? '', ring)); }
});
// "Skip to the page" is no address: it would take the place of the page's own.
document.querySelector('[data-site="skip"]')?.addEventListener('click', (e) => { e.preventDefault(); focusHead(cause()); });

// A code sample's Copy button (L-053): the raw source, as the manifest or the story holds it (its data-source; the printed text where it has none), to the clipboard, announced "Copied: " and the code's name (kit/core/live.js).
// A browser that refuses the clipboard (no permission, an insecure page, a frame) is announced "Copy failed" and nothing throws. Nothing asks for the clipboard before a press.
main.addEventListener('click', async (e) => {
  const button = e.target instanceof Element ? e.target.closest('[data-part="copy"]') : null;
  const pre = button?.previousElementSibling;
  if (!button || !pre?.matches('pre[data-part="code"]')) return;
  try { await navigator.clipboard.writeText(button.getAttribute('data-source') ?? pre.textContent ?? ''); } catch { await announce('Copy failed: the browser did not allow the clipboard').settled; return; }
  announce(`Copied: ${pre.getAttribute('aria-label') ?? 'the code'}`);
  codeCopied(); // last, and outside the try: a fault in the counting is no failed copy
});

// The Themes tab (L-064): choosing a theme's tab writes its root attributes (data-affine-theme, data-material; site/pages.mjs carries them on the tab as data-root-*) on the bento frame's root, and on the frame, so a reload of it keeps them.
main.addEventListener('change', (e) => {
  const tabs = e.target instanceof Element ? e.target.closest('ui-tabs[data-site="themes"]') : null;
  if (!tabs) return;
  const tab = tabs.querySelector(`ui-tab[value="${CSS.escape(String(/** @type {any} */ (tabs).value))}"]`);
  const frame = /** @type {HTMLIFrameElement | null} */ (tabs.parentElement?.querySelector(':scope > iframe[data-frame="themes"]') ?? null);
  if (!tab || !frame) return;
  for (const name of ['affine-theme', 'material']) {
    const v = tab.getAttribute(`data-root-${name}`);
    if (v === null) frame.removeAttribute(`data-frame-${name}`); else frame.setAttribute(`data-frame-${name}`, v);
    try { const d = frame.contentDocument?.documentElement; if (d) { if (v === null) d.removeAttribute(`data-${name}`); else d.setAttribute(`data-${name}`, v); } } catch { /* not readable */ }
  }
});

// ---- the pattern sheets' specimens operate as the pattern does on a page (L-105; site/copy.mjs, operableSpecimens, for the markup) ----
// Each handler works on a specimen only (inside [data-specimen]) and uses the pattern's own script: openDialog for a dialog and a drawer, toast() for a toast. A page that wants the same writes these few lines itself.
/** @param {Event} e @param {string} selector @returns {HTMLElement | null} the element the event came from, when it is inside a specimen */
const inSpecimen = (e, selector) => { const t = e.target instanceof Element ? e.target.closest(selector) : null; return t instanceof HTMLElement && t.closest('[data-specimen]') ? t : null; };
/** A one-second tone (A 440 Hz, 8-bit mono, 8 kHz) as a data: URI, so the audio pattern's specimen has something to play with no file and no request. */
const tone = () => {
  const rate = 8000, n = rate, bytes = new Uint8Array(44 + n), v = new DataView(bytes.buffer);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i); };
  text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) bytes[44 + i] = 128 + Math.round(60 * Math.sin((2 * Math.PI * 440 * i) / rate) * Math.min(1, i / 400, (n - i) / 400));
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return `data:audio/wav;base64,${btoa(bin)}`;
};
/** What a page shown needs once it is in the document: the audio specimen has a source. @param {Element} root */
function operable(root) {
  const src = root.querySelector('[data-specimen] audio.audio:not([src])') ? tone() : '';
  for (const a of root.querySelectorAll('[data-specimen] audio.audio:not([src])')) a.setAttribute('src', src);
}
/** The pagination's move: the page link takes aria-current, and Previous and Next follow it, disabled at the ends. @param {HTMLElement} nav @param {HTMLElement} link */
function paginate(nav, link) {
  const links = /** @type {HTMLAnchorElement[]} */ ([...nav.querySelectorAll('a')]);
  const prev = links.find((a) => a.getAttribute('aria-label') === 'Previous page'), next = links.find((a) => a.getAttribute('aria-label') === 'Next page');
  const pages = links.filter((a) => a !== prev && a !== next);
  const at = Math.max(0, pages.findIndex((a) => a.hasAttribute('aria-current')));
  const to = link === prev ? pages[at - 1] : link === next ? pages[at + 1] : link;
  if (!to || !pages.includes(to)) return;
  for (const a of pages) { if (a === to) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  const i = pages.indexOf(to);
  for (const [a, other] of [[prev, pages[i - 1]], [next, pages[i + 1]]]) { if (!a) continue; if (other) { a.removeAttribute('aria-disabled'); a.setAttribute('href', other.getAttribute('href') ?? '#'); } else a.setAttribute('aria-disabled', 'true'); }
}
/** The table's sort, by the pattern's own marks (the heading's button is native: its Enter and Space arrive here as a click): the pressed heading's column ascending, or descending when it is ascending; every other sortable heading none. Figures sort as numbers. @param {HTMLElement} th */
function sortBy(th) {
  const table = /** @type {HTMLTableElement} */ (th.closest('table')), column = /** @type {HTMLTableCellElement} */ (th).cellIndex, body = table.tBodies[0];
  const down = th.getAttribute('aria-sort') === 'ascending';
  for (const h of table.querySelectorAll('th[aria-sort]')) h.setAttribute('aria-sort', h === th ? (down ? 'descending' : 'ascending') : 'none');
  const key = (/** @type {HTMLTableRowElement} */ r) => (r.cells[column]?.textContent ?? '').trim();
  const figure = th.hasAttribute('data-figure');
  const rows = [...body.rows].sort((a, b) => (figure ? Number.parseFloat(key(a)) - Number.parseFloat(key(b)) : key(a).localeCompare(key(b))) * (down ? -1 : 1));
  body.append(...rows);
}
/** Messages of the specimens that act with no page behind them: an empty state's action, an item's action. */
const ACTED = [['.empty [data-part="actions"] ui-button', () => 'Build started.'], ['.item [data-part="actions"] ui-button', (/** @type {HTMLElement} */ b) => `Downloading ${b.closest('.item')?.querySelector('[data-part="title"]')?.textContent ?? 'the file'}.`]];
main.addEventListener('click', (e) => {
  const opener = inSpecimen(e, '[data-opens]');
  if (opener) { const d = opener.closest('[data-specimen]')?.querySelector(`#${CSS.escape(opener.getAttribute('data-opens') ?? '')}`); if (d instanceof HTMLDialogElement) openDialog(d).catch(() => {}); return; }
  const trigger = inSpecimen(e, '[data-toast]');
  if (trigger) { toast(trigger.getAttribute('data-toast') ?? '', { timeout: 8000, ...(trigger.hasAttribute('data-toast-action') ? { action: trigger.getAttribute('data-toast-action') ?? '' } : {}), ...(trigger.hasAttribute('data-toast-tone') ? { tone: /** @type {any} */ (trigger.getAttribute('data-toast-tone')) } : {}) }).catch(() => {}); return; }
  const link = inSpecimen(e, 'nav.pagination a');
  if (link) { e.preventDefault(); if (link.getAttribute('aria-disabled') !== 'true') paginate(/** @type {HTMLElement} */ (link.closest('nav')), link); return; }
  const th = inSpecimen(e, 'table.table th[aria-sort]');
  if (th) { sortBy(th); return; }
  for (const [selector, say] of ACTED) { const b = inSpecimen(e, selector); if (b) { toast(say(b), { timeout: 5000 }).catch(() => {}); return; } }
});
// A form specimen validates as the browser does and, valid, shows what it would send instead of leaving the page.
main.addEventListener('submit', (e) => {
  const form = inSpecimen(e, 'form.form');
  if (!form) return;
  e.preventDefault();
  const sent = [...new FormData(/** @type {HTMLFormElement} */ (form))].map(([k, v]) => `${k}: ${v}`).join(', ');
  toast(`Submitted ${sent}.`, { timeout: 6000, tone: 'success' }).catch(() => {});
});

addEventListener('hashchange', () => route(cause()));
route(null, true);
// Liquid Glass's lens (kit/core/lens.js, L-097): under Settings' Material "Liquid glass", and on the Materials tab's liquid glass specimens, the glass bends what is behind it at the rim, in Chromium.
startLens({ attribute: 'data-material', value: 'liquid-glass' });

// ---- the live geometry story (site/stories/every-length.mjs): the slider sets the text size of its scope and each read-out is the token as the browser resolves it there ----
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

// ---- an entry's picker (site/picker.js): a pick redraws the example and its code; a page the browser gives back with its picks kept draws them ----
const examplePart = () => main.querySelector('section[data-section="example"]:has([data-pick])');
main.addEventListener('input', (e) => { if (e.target instanceof Element && e.target.closest('[data-pick]') && e.target.closest('section[data-section="example"]')) picked(examplePart(), shown ?? '/'); });
// A comparison's button loads its state there: the page goes to the example, its label takes the focus, and what it shows is said (a disabled button fires no click and has no state to load).
main.addEventListener('click', (e) => {
  const from = e.target instanceof Element ? e.target.closest('[data-load]') : null, part = from && examplePart();
  if (!from || !part) return;
  const said = loaded(part, shown ?? '/', from.getAttribute('data-load') ?? '');
  showPart('example', cause());
  announce(said);
});
if (own) addEventListener('pageshow', () => setTimeout(() => { if (examplePart()) picked(examplePart(), own); pickers(main, own); }));

// ---- the Settings popover (site/index.html): scheme, theme, material, text size, width and the grid, stored; "Show everything" and "Tune" open the dialogs outside it ----
const KEY = 'affine-ui-site';
const root = document.documentElement;
/** @returns {{ theme?: string, look?: string, material?: string, size?: number, grid?: boolean, width?: number, tier?: string }} */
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
// The bar and Settings stay at that size and the product tier while the reader zooms the page (the user, 2026-11-26): site.css reads it.
root.style.setProperty('--site-chrome-size', `${BASE}px`);
const size = (v) => { if (v === BASE) root.style.removeProperty('font-size'); else root.style.fontSize = `${v}px`; const f = el('size')?.closest('ui-field'); f?.setAttribute('help', `${v}px`); fold(); return v; };

const saved = stored();
const start = { theme: theme(saved.theme), size: size(within(saved.size, 10, 22, BASE)) };
if (el('theme')) { el('theme').value = start.theme; el('theme').addEventListener('change', () => store({ theme: theme(el('theme').value) })); }

// Theme and Material (L-064), applied when this runs, as the scheme is: Theme puts data-affine-theme on the root (each theme's file is in the page, scripts/build/site-data.mjs themeSheets), Material data-material (none for Flat, which draws as no material does).
// The options are the build's, one per theme of tokens/themes/registry.ts (each carrying its own material) and one per material; a stored value that is no option is the first. Stored under "look", since "theme" is the scheme's.
// A theme draws in its own material until Material is changed; choosing a theme again gives it back its own (the stored material is cleared).
/** @param {string} name */
const optionsOf = (name) => /** @type {Element[]} */ ([...(el(name)?.querySelectorAll('ui-option') ?? [])]);
/** @param {unknown} v */
const look = (v) => { const all = optionsOf('look'), o = all.find((x) => x.getAttribute('value') === String(v)) ?? all[0]; if (o) root.setAttribute('data-affine-theme', /** @type {string} */ (o.getAttribute('value'))); return o; };
/** @param {unknown} v */
const material = (v) => { const ids = optionsOf('material').map((o) => o.getAttribute('value')); const m = ids.includes(String(v)) ? String(v) : 'flat'; if (m === 'flat') root.removeAttribute('data-material'); else root.setAttribute('data-material', m); return m; };
const startLook = look(saved.look);
const startMaterial = material(saved.material ?? startLook?.getAttribute('data-material'));
if (el('look') && startLook) { el('look').value = startLook.getAttribute('value'); el('look').addEventListener('change', () => { const o = look(el('look').value); const m = material(o?.getAttribute('data-material')); if (el('material')) el('material').value = m; store({ look: o?.getAttribute('value'), material: undefined }); }); }
if (el('material')) { el('material').value = startMaterial; el('material').addEventListener('change', () => store({ material: material(el('material').value) })); }
/** @param {boolean} on */
const grid = (on) => { if (on) root.setAttribute('data-grid', ''); else root.removeAttribute('data-grid'); return on; };
grid(stored().grid === true);
if (el('grid')) { el('grid').checked = stored().grid === true; el('grid').addEventListener('change', () => store({ grid: grid(!!el('grid').checked) })); }
if (el('size')) { el('size').value = start.size; el('size').addEventListener('input', () => store({ size: size(within(el('size').value, 10, 22, BASE)) })); }

// Tier (L-194, D114): Product, Content or Brand for the live previews; Product, the default, stores nothing. A stored value that is no option is Product.
/** @param {unknown} v */
const tier = (v) => { const t = TIER_IDS.includes(String(v)) ? String(v) : 'product'; if (t === 'product') root.removeAttribute('data-tier'); else root.setAttribute('data-tier', t); tierSpecimens(main); return t; };
const startTier = tier(saved.tier);
if (el('tier')) { el('tier').value = startTier; el('tier').addEventListener('change', () => store({ tier: tier(el('tier').value) === 'product' ? undefined : el('tier').value })); }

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

// The palette (D241; its markup is in site/index.html, its commands paletteHtml's in site/pages.mjs): `command` comes after the dialog has closed and focus is back on what opened it.
// A route goes as a tab does, and its h1 takes the focus; the route already shown has no hashchange, so its h1 is focused here. A page beside the site opens in this tab on the public site, and in a new one elsewhere (the dev server, a claude.ai frame), where this tab is not its neighbour.
document.querySelector('block-command[data-site="palette"]')?.addEventListener('command', (e) => {
  const value = String(/** @type {CustomEvent} */ (e).detail.value);
  if (value.startsWith('#/')) {
    const go = () => { if ((location.hash || '#/') === value) focusHead(cause()); else location.hash = value; };
    // Opened over "Show everything", the page picked is behind that dialog: it closes first, as for a row of its own.
    if (everything?.open) { everything.addEventListener('close', () => { setTimeout(go); }, { once: true }); everything.close('go'); } else go();
    return;
  }
  if (value.startsWith('scheme:')) { const v = theme(value.slice(7)); store({ theme: v }); if (el('theme')) el('theme').value = v; return; }
  const a = document.createElement('a');
  a.href = value;
  if (a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
  a.click();
});
