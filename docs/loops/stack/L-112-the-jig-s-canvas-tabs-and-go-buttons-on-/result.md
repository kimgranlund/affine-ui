# L-112 result

Status: record.

## Built

- The jig's canvas tabs are `ui-button variant="quiet" role="tab"` so they take the button's end cells (D85). The Sizes table's "go" buttons stay native `button.go` (`scripts/check.mjs` clicks `button.go`, outside this scope) and take the same geometry by hand: `--control-height` tall, H / 2 at each end, quiet.
- `jig/jig.src.html`: the `.tabs button`, `.go` and `th[scope=row]:has(> .go)` rules are replaced by rules that set only `--button-radius`, `--button-fg` and the tab's 2px underline.
- `kit/blocks/jig/jig.js`: the markup and the click selector (`ui-button[data-tab]`).

## Picks not confirmed

- Tabs are quiet md buttons with a square corner and the accent underline kept; the selected tab is told by ink and underline only.
- `.go` is H tall, so Sizes rows may be taller than before. If it should be a `ui-button`, `scripts/check.mjs` (~line 5108) must select `.go` without `button`.

## Left

- Screenshots not read; arrow-key tab moves rely on the script's own `tabIndex`.
