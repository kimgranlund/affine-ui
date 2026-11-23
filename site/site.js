// @ts-check
/** The site's router: a hash `#/<path>` picks `template[data-route="/<path>"]`, cloned into `main#page`, so only one page's components are connected at a time.
 *  It sets the document title from the template, focuses the page's h1 after a navigation, and falls back to Home for a path no template holds.
 *  A hash that does not start with `#/` (a link inside a specimen, `#p2`) is not a route: after the page is shown it changes nothing, and on the first load the page shows Home. */

const main = /** @type {HTMLElement} */ (document.getElementById('page'));
let shown = /** @type {string | null} */ (null);

function route(focus = true, first = false) {
  const hash = location.hash;
  if (!first && hash && hash !== '#' && !hash.startsWith('#/')) return;
  const path = hash.startsWith('#/') ? hash.slice(1) : '/';
  const all = /** @type {HTMLTemplateElement[]} */ ([...document.querySelectorAll('template[data-route]')]);
  const tpl = all.find((t) => t.dataset.route === path) ?? all.find((t) => t.dataset.route === '/');
  if (!tpl || tpl.dataset.route === shown) return;
  shown = tpl.dataset.route ?? null;
  main.replaceChildren(tpl.content.cloneNode(true));
  document.title = tpl.dataset.title ?? document.title;
  window.scrollTo(0, 0);
  if (focus) /** @type {HTMLElement | null} */ (main.querySelector('h1'))?.focus();
}

addEventListener('hashchange', () => route(true));
route(false, true);
