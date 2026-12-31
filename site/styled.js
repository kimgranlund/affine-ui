// @ts-check
/** The first thing the site's bundle waits for: an entry's own page links its styles, and WebKit runs a module script before a linked sheet whose @import (the fonts) is still on its way, so the page would be measured, scrolled and focused with no styles. The other engines wait by themselves.
 *  The window's `load` ends the wait too: it comes after every sheet, a missing one included. */
const link = /** @type {HTMLLinkElement | null} */ (document.querySelector('head > link[rel="stylesheet"]'));
// WebKit gives the pending sheet as loaded, and applies none of it: a token without a value says so.
if (link && document.readyState !== 'complete' && !getComputedStyle(document.documentElement).getPropertyValue('--control-border')) {
  await new Promise((done) => { for (const [on, type] of /** @type {[EventTarget, string][]} */ ([[link, 'load'], [link, 'error'], [window, 'load']])) on.addEventListener(type, done, { once: true }); });
}
