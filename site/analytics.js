// @ts-check
/** What the public site may count, and the only code that talks to Google Analytics (D262). Nothing is asked of Google Analytics before a stored yes, and nothing at all away from the public address.
 *  site/consent.js asks and counts on the site; jig/count.js counts on the jig's own page. docs/loops/component-pages/analytics.md says what is sent. */

const ID = 'G-EXQ1CNXK0K';
/** Where the answer is kept: "yes", "no", or nothing while the visitor has not answered. */
const KEY = 'affine-ui-site-visits';
/** Every event beside a page view, with each parameter it may carry and what that may be. A name or a parameter that is not here throws. @type {Record<string, Record<string, RegExp>>} */
export const EVENTS = {
  code_copy: { entry: /^[a-z]+(?:\/[a-z0-9-]+)?$/ },
  packages_open: { where: /^(?:npm|github)$/ },
  theme_copy: {},
};

// AFFINE_PUBLIC is PUBLIC of scripts/public-pages.mjs, written in by the build (esbuild's define); without it nothing runs.
// @ts-ignore a name only the build knows
const home = typeof AFFINE_PUBLIC === 'string' ? new URL(AFFINE_PUBLIC) : null; // eslint-disable-line no-undef
/** True on the public site alone: not on a copy, a local server or a file. */
export const isPublic = !!home && location.hostname === home.hostname;

/** The answer kept, or null: none yet, or a browser that refuses storage. @returns {'yes' | 'no' | null} */
export function answer() {
  try { const v = localStorage.getItem(KEY); return v === 'yes' || v === 'no' ? v : null; } catch { return null; }
}
/** Keeps an answer and acts on it at once. False when the browser would not keep it: then nothing is counted. @param {'yes' | 'no'} value */
export function setAnswer(value) {
  try { localStorage.setItem(KEY, value); } catch { try { localStorage.removeItem(KEY); } catch { /* refused */ } }
  if (stopped && answer() === 'yes') { location.reload(); return true; } // the page that was stopped cannot send again: a new one counts
  follow();
  return answer() === value;
}

const off = `ga-disable-${ID}`, win = /** @type {any} */ (globalThis);
/** `on`: the library was loaded and counts. `stopped`: it was on in this page and the yes went, so this page cannot send again until it is loaded anew. */
let on = false, stopped = false;
/** What every request says of the page: only this, never the address bar's own text. */
let page = { page_location: '', page_title: '', page_referrer: '' };
/** Google's library reads `arguments` objects, not arrays. @param {...any} _ */
function gtag(..._) { win.dataLayer.push(arguments); }

/** The answer is yes, but this page was stopped before it: it counts again once it is reloaded. */
export const waits = () => stopped && answer() === 'yes';

/** Loads the library, once: only in a page that was not stopped. A no said earlier in it had thrown Google's own switch, which is taken back. */
function start() {
  if (on) return;
  on = true;
  delete win[off];
  win.dataLayer = win.dataLayer ?? [];
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('set', page);
  gtag('js', new Date());
  gtag('config', ID, { send_page_view: false, cookie_domain: home?.hostname, cookie_flags: 'SameSite=Lax;Secure', allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(script);
}
/** Stops at once. The library keeps an event up to five seconds before it sends it, and its own switch does not hold back one it has: so the page may also make no fetch, beacon or image request to another host, which holds until it is loaded again (a script, a style or a frame it still may). Its cookies go. */
function stop() {
  win[off] = true;
  if (on) {
    const wall = document.createElement('meta');
    wall.httpEquiv = 'Content-Security-Policy';
    wall.content = "connect-src 'self'; img-src 'self' data: blob:";
    document.head.append(wall);
    stopped = true;
  }
  on = false;
  for (const name of ['_ga', `_ga_${ID.slice(2)}`]) document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${home?.hostname}; Secure`;
}
/** @type {(() => void) | undefined} */
let told;
/** Does what the kept answer says; a new yes counts the page in view. */
function follow() {
  if (!isPublic) return;
  if (answer() !== 'yes') stop();
  else if (!on && !stopped && viewed) { start(); gtag('event', 'page_view'); }
  told?.();
}
/** The answer is read again at each action: one that went with no event (storage emptied by this page itself) stops the page here. */
function may() {
  if (answer() === 'yes') return !stopped;
  if (on) follow();
  return false;
}
/** Hears every change of the answer, one made in another tab too. @param {() => void} fn */
export const onAnswer = (fn) => { told = fn; };
if (isPublic) {
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) follow(); });
  // A page the browser kept whole and shows again heard no storage event meanwhile.
  addEventListener('pageshow', (e) => { if (e.persisted) follow(); });
}

/** Without its query and its #name. @param {string} url */
const bare = (url) => { try { const u = new URL(url); return u.origin + u.pathname; } catch { return ''; } };
/** This page is one whose views are counted. */
let viewed = false;
/** Names the page in view for what is sent from it. `path` is a route the site knows, sent as a path, since a report drops what follows a #. @param {string} path @param {string} title */
export function setPage(path, title) {
  page = { page_location: `${home?.origin}${path}`, page_title: title, page_referrer: page.page_location || bare(document.referrer) };
  if (on) gtag('set', page);
}
/** One page view. @param {string} path @param {string} title */
export function view(path, title) {
  if (!isPublic) return;
  setPage(path, title);
  viewed = true;
  if (!may()) return;
  start();
  gtag('event', 'page_view');
}
/** One event of EVENTS. @param {string} name @param {Record<string, string>} [params] */
export function count(name, params = {}) {
  const allowed = Object.hasOwn(EVENTS, name) ? EVENTS[name] : null;
  if (!allowed) throw new Error(`${name} is no event of site/analytics.js`);
  for (const [k, v] of Object.entries(params)) if (!Object.hasOwn(allowed, k) || !allowed[k].test(v)) throw new Error(`${name} may not carry ${k} "${v}"`);
  if (!isPublic || !may()) return;
  start();
  gtag('event', name, params);
}
