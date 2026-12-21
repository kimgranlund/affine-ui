# L-188: The nav menu panel's links nest their radius in the panel

Status: record.

Asked, in these words: "composed/nested radius issue in listbox"

Scope: `kit/blocks/nav-menu`, `kit/test/block-nav-menu.test.js`.

## What to fix (the user's screenshot of the site's Menu panel, 2026-12-06: "composed/nested radius issue in listbox")

In `block-nav-menu`, a link inside a disclosure's panel takes `--control-radius` (`--_block-nav-menu-link-radius`, `kit/blocks/nav-menu/nav-menu.css` line 16), the same radius as the panel itself (`--_block-nav-menu-panel-radius`, line 28). So the current page's tinted row ("Components") has corners as round as the panel's outer edge, where the panel's padding and border sit between them: the corners are not concentric. The lists fixed this in L-108 with `--row-radius = max(0px, panel radius − padding − border)` (`kit/components/listbox/listbox.css` line 28, `kit/components/menu/menu.css` line 32).

- A link (and a nested summary, if it draws a ground) inside a `[data-part="panel"]` takes `max(0px, panel radius − panel padding − panel border width)`, unless the page sets `--block-nav-menu-link-radius`, which still wins. A link in the bar, outside a panel, keeps the control radius.
- The block's manifest, if it lists its properties, changes with the stylesheet.
- A test in `kit/test/block-nav-menu.test.js`: an open panel's current link has a corner radius equal to the panel's radius less its padding and border, at 10, 14 and 22px in three engines, red on the old stylesheet; a bar link keeps the control radius.
- Look at the site's folded Menu (a 380px window) in Chromium with a screenshot, default material and Liquid Glass.

Gate: `node scripts/stack.mjs done L-188 --only block-nav-menu`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry.
