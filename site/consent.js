// @ts-check
/** The question before anything is counted, its switch in Settings, and what the site counts (D262). It draws nothing away from the public address, and nothing without a script. What is sent, and how, is site/analytics.js's. */
import { announce } from '@affine-ui/kit/core/live.js';
import { answer, count, isPublic, onAnswer, setAnswer, view, waits } from './analytics.js';

/** The question, word for word Kim's (D262). */
const TEXT = 'May we count visits? With your yes, Google Analytics sets cookies and records which pages are opened and three actions: copying code, opening the packages, copying a theme. It never records what you type. You can change this in Settings.';
const HELP = 'Google Analytics, with cookies';
const root = document.documentElement;
/** @param {string} html @returns {any} */
const made = (html) => { const t = document.createElement('template'); t.innerHTML = html; return document.importNode(t.content, true).firstElementChild; };

/** @type {HTMLElement | null} */
let strip = null;
/** @type {any} */
let toggle = null;
/** The strip's height while it lies over the page's end, so that the page ends above it (site/consent.css). */
const size = new ResizeObserver(() => root.style.setProperty('--site-consent-block-size', strip && getComputedStyle(strip).position === 'fixed' ? `${strip.getBoundingClientRect().height}px` : '0px'));

/** @param {'yes' | 'no'} value */
function choose(value) {
  // The button pressed goes with the strip: Settings, where the answer can be changed, takes the focus.
  if (strip?.contains(document.activeElement)) document.getElementById('site-bar-settings')?.focus({ preventScroll: true });
  const kept = setAnswer(value);
  close();
  announce(kept ? (value === 'yes' ? 'Visits are counted.' : 'Visits are not counted.') : 'Your browser did not keep the answer, so visits are not counted.');
}
function close() { size.disconnect(); strip?.remove(); strip = null; root.style.removeProperty('--site-consent-block-size'); }
function open() {
  strip = made(`<section class="site-consent scope tier-product" aria-label="Counting visits"><p>${TEXT}</p><div data-part="actions"><ui-button data-answer="yes">Yes, count visits</ui-button><ui-button data-answer="no">No thanks</ui-button></div></section>`);
  strip?.addEventListener('click', (e) => { const b = e.target instanceof Element ? e.target.closest('[data-answer]') : null; if (b) choose(b.getAttribute('data-answer') === 'yes' ? 'yes' : 'no'); });
  // After "Skip to the page" and before the bar, so a keyboard comes to it early; it takes no focus itself.
  document.querySelector('.site-skip')?.after(/** @type {HTMLElement} */ (strip));
  if (strip) size.observe(strip);
}

if (isPublic) {
  if (answer() === null) open();
  const row = made('<ui-field label="Count visits" layout="inline" help="${HELP}"><ui-switch name="visits" data-site="visits" aria-label="Count visits"></ui-switch></ui-field>');
  document.querySelector('.site-settings [data-site="grid"]')?.closest('ui-field')?.after(row);
  toggle = row.querySelector('ui-switch');
  /** The switch shows the kept answer, and its help says so where this page was stopped and a yes came from another tab: it is not loaded anew by itself, since that would drop what the reader has set in it. */
  const show = () => { toggle.checked = answer() === 'yes'; row.setAttribute('help', waits() ? 'Reload this page to count here again' : HELP); };
  show();
  toggle.addEventListener('change', () => { choose(toggle.checked ? 'yes' : 'no'); show(); });
  onAnswer(() => { show(); if (answer() !== null) close(); });
  // Back to a page: the browser gives its switch the state it was left in, after this script and perhaps after a new answer elsewhere.
  addEventListener('pageshow', () => setTimeout(show));

  // A link to the packages says which of the two it opens. A middle press opens it too.
  for (const type of ['click', 'auxclick']) document.addEventListener(type, (e) => {
    const link = e.target instanceof Element && /** @type {MouseEvent} */ (e).button < 2 ? e.target.closest('a[data-packages]') : null;
    if (link) count('packages_open', { where: link.getAttribute('data-packages') ?? '' });
  });
  // The jig in a frame of this page (Tune, its own entry) says that a change set was copied; the frame itself counts nothing. A frame's load does not bubble, so it is heard on the way down.
  document.addEventListener('load', (e) => {
    if (!(e.target instanceof HTMLIFrameElement)) return;
    try { e.target.contentDocument?.addEventListener('copied', (x) => { if (/** @type {any} */ (x.target).localName === 'block-jig') count('theme_copy'); }); } catch { /* another origin's */ }
  }, true);
}

let path = '/';
/** The site shows another page. @param {string} route a route the site holds */
export function pageShown(route) { path = route; view(route, document.title); }
/** A code sample was copied from the page shown: its name is sent, never its text. */
export const codeCopied = () => count('code_copy', { entry: path.slice(1) || 'home' });
