# L-329: the alert's actions part (the chat plan's step 1)

Asked: "Yes, plan them" (2026-12-11). This is step 1 of `docs/loops/chat-parts/plan.md`, the one step that waits on no question, built under the user's overnight goal ("complete all open tasks while I sleep"). The prototype `prototypes/agent-chat/` found that Retry sits cramped under an alert's text, because the alert has no actions part.
Scope: `kit/patterns/alert/` (CSS and manifest), `kit/test/pattern-alert.test.js`.

Read first:
- `kit/patterns/CLAUDE.md` and the alert's manifest and CSS;
- L-328's `result.md`, the alert gap;
- `.claude/rules/`.

## Contract
- **New part `actions`:** by author. A `div` with `data-part="actions"`, inside the alert's body, last, after the description. It holds `ui-button`s in a row, and it is optional.
- **New property `--pattern-alert-actions-gap`:** default `var(--row-gap, 0.875em)`. It sets the space between the buttons, and between the description and the row. A pick: it is the gap the item and empty patterns use.
- **Tokens:** the alert now reads `--row-gap`. Nothing else changes.
- **New manifest example:** "Critical, with Retry". It must pass `npm run validate`.
- **Without an actions part,** every box stays exactly as before.

## Proof (`pattern-alert.test.js`)
- **Geometry, at 10, 14 and 22px:**
  - the row's top equals the description's bottom plus the row gap;
  - the buttons sit one row gap apart;
  - a hidden actions part is `display: none` with height 0;
  - an alert with no actions part keeps every box, compared before and after.
- **Each assertion goes red under its own mutation**, in three engines.
- **The site sheet** shows the new example (`--only site`).

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-329` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-325) and two reviewers work at the same time. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l329/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- Test: `node scripts/stack.mjs test L-329 --only pattern-alert,site,pages`, using the section names the check accepts. Write `result.md` here.
