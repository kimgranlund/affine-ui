# L-405: one page-wide drawn test

Status: done.

- `drawnOnPage(el)` in `kit/core/roving.js`, beside `drawnIn`: connected, no `hidden` attribute on it or above it, and `checkVisibility({ visibilityProperty: true })`. It judges up to the document, where `drawnIn` stops at a container; that is the reason the three sites did not take `drawnIn` (L-372), so they now share this one instead of three copies.
- grid keeps its exported `drawn` as an alias (ui-treegrid and pages import it); it now also reads the `hidden` attribute, as `drawnIn` does. nav-menu: same meaning as before. block-index: a row made `visibility: hidden` while a hover waits no longer opens its preview (new test, red first in Chromium, Firefox and WebKit on the old code; it opened the invisible row's preview).
- K5's listed sites: nav-menu's and grid's entries removed; block-index keeps one `checkVisibility` for its `tabStops`. Mutation: the old hand-written `drawn` put back in nav-menu turned the K5 line red.
