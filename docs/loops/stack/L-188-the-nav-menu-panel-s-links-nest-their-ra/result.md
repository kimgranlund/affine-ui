# L-188 result

Status: record.

## What changed
- `kit/blocks/nav-menu/nav-menu.css`: a link inside a disclosure's panel takes a new private `--_block-nav-menu-panel-link-radius`, default `max(0px, panel radius - panel padding - panel border width)` (L-108's rule); a bar link keeps `--block-nav-menu-link-radius` (control radius).
- `nav-menu.manifest.ts`: the public property `--block-nav-menu-panel-link-radius` with that default; the link radius's note says it is for bar links.
- `kit/test/block-nav-menu.test.js`: a test at 10, 14 and 22px: the open panel's current link corner equals the panel's less padding and border (and is tighter than the panel's), a bar link keeps `--control-radius`. Green in three engines.

## Red before
With the new rule deleted from the stylesheet the test fails in Chromium and Firefox: "10px: the panel link's corner ...: expected 3, got 4" (WebKit run in the same pass, same assertion).

## Picks (not confirmed)
- The brief said `--block-nav-menu-link-radius` still wins in a panel. The block token rule (`check`: a private name's default may not name a public name) cannot express that, so a page now sets `--block-nav-menu-panel-link-radius` for panel links, and `--block-nav-menu-link-radius` reaches bar links only. Behaviour wanted (nested corners) is built; the mechanism differs.
- A nested summary is not changed: it is `ui-disclosure`'s own and keeps its radius (its ground shows only on hover).

## Not verified
- Screenshots (`shots/`): the site's folded Menu at 380px in Chromium, default and Liquid Glass. The site's Home has no current link, so the tinted row itself is not in the shots; the measured test holds it.
- Firefox and WebKit by eye; the gate's result is below the log.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **The nav menu's panel links (L-188, 2026-12-06, the user's screenshot: "composed/nested radius issue").** A link in a `block-nav-menu` panel takes `max(0px, panel radius − padding − border)` through its own property `--block-nav-menu-panel-link-radius`; `--block-nav-menu-link-radius` now reaches bar links only (breaking, for the next news; the block token rule forbids a private default naming a public property). A test at 10, 14 and 22px, red without the rule in Chromium and Firefox (WebKit's red not seen). The current link's tint was not looked at on screen. Not reviewed.
