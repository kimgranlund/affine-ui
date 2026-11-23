# overlays-fix: result

Status: record. Fixes to `ui-popover` after the overlays review (`docs/loops/overlays/result.md`).

## Fixed
- **Escape with a select's list open** (finding 1): the popover's `dismissable` takes `escape: false`, leaving Escape to `popover="auto"`, which closes the topmost layer only. First Escape closes the list, the second the popover, focus back on the trigger; also inside a modal dialog, which stays open. Test in three engines, red with `escape` left at its default.
- **Finding 3**: a test opens `side="start"` (left of the trigger, flips right at the left edge); a test measures an open popover at a 16px scope with the five tokens blanked on it and gets the same offset, caps, padding and radius. Both red when the start rule or a `--margin`/`--page-margin` fallback is changed (the fallbacks also fail the static token-block line).
- **Unguarded lines**, each with a test red when it is removed: `#refocus` without `#held` (open with focus on the body, close: the trigger takes no focus); the `focusin` listener (the focused element removed, then close: focus returns); the `disconnectedCallback` override (an open popover removed reads `open` false and is not shown when put back); the anchor released on a `for` change (the old trigger's `anchor-name` is gone).
- Sentences: manifest and header say Escape is the browser's, a trigger added by script is not found (set `for` again), flip and slide wording, "stays where it was"; the overlays result's lane-boundary line and the `escape: false` rule for siblings.

## Found
- A tooltip or hover card (`popover="manual"`) has no native Escape, so it keeps `escape` on.
- The `mutate.py` in the probes folder runs `git checkout -- .`, which would wipe uncommitted work; mutations here were run with a copy-and-restore script instead.
- Only `--only popover,conformance` ran; the full check did not.
