# L-130: result

Status: record.

Built: Editorial's `--surface-radius-factor` is 0, so its cards, popovers, alerts and toasts are square around its 3px controls (the user's "Square", D92). Its sentence and `docs/model.md` say so.

Picks, not confirmed:
- Editorial's dialog keeps `--corner-factor` 1, so it is one margin round: 1, 5 and 13px at 10, 14 and 22px. The user's word was for cards; the dialog's corner is the orchestrator's reading.

Left: committed with `kit/test/theme-corners.test.js` red (it pinned Editorial's card at 15px), since `done --only` named `geometry,card,pages,site` and not the kit tests that hold a theme's lengths; L-131 fixed the test (the L-128 to L-131 review, note 3).
