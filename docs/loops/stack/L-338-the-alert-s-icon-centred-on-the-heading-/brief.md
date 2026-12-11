# L-338: the alert's icon on the heading's line

Asked: "geometry check" (2026-12-11), on the agent-chat prototype's alert. At 14px text the 28px icon box starts at the heading's top, while the heading's line is 22px, so the icon's centre is 3px below the line's centre.
Scope: `kit/patterns/alert/`, `kit/test/pattern-alert.test.js`.

Read first:
- the alert's manifest;
- D116 (the icon gap);
- L-329's `result.md`: its pinned boxes, which this layer changes on purpose;
- `docs/model.md`: lengths are derived and never rounded.

## Contract
- **With a heading,** the icon's centre is on the centre of the heading's first line (`--line-title`). Find a derived length for the offset, of the form (line − icon box) / 2, which may be negative. If it is fractional at some F, report it rather than round it.
- **Without a heading,** the icon's centre is on the description's first line.
- **The alert's height** must not grow because of the offset. Say what happens when the offset is negative, so the icon would start above the body's top.
- **The manifest** says so, with the new property if one is needed (`--pattern-alert-icon-offset`, or whatever name the vocabulary allows).

## Proof (`pattern-alert.test.js`, three engines, at 10, 14 and 22px)
- **The centres:** the icon's centre equals the heading's first-line centre to 0.01px. Likewise for the description when there is no heading.
- **L-329's pinned numbers:** they change only in the icon's top. Update them and say which changed.
- **The mutation:** the offset removed is red.
- **The command:** `node scripts/stack.mjs test L-338 --only pattern-alert,site,pages`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-338` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-338/`, never under `scripts/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
