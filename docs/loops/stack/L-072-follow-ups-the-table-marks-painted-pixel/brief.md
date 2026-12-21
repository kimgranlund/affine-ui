# L-072: Follow-ups: the table marks' painted-pixel line, and the scripts guide for L-068's lines

Status: record.

Why: the user, 2026-11-27, "complete all these steps", over the list that named:
- L-071's plan defect: the painted-pixel line for the table's mask marks needs `scripts/check.mjs`, which was outside its scope.
- L-068's note that `scripts/CLAUDE.md` does not yet describe its new lines.

## What to build

1. **A browser line in `scripts/check.mjs`, per engine:** the table pattern's sort carets (ascending, descending, unsorted) and the grabber paint inside their box and nothing outside it.
   - Read pixels from a screenshot of the element, at 22px, in light and dark.
   - Under Chromium's and Firefox's forced-colours emulation, check that each mark still paints. WebKit does not emulate forced colours: say so in the line's text.
   - L-071's builder left a probe to start from: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/probe.mjs`.
   - The line must fail first. Delete the `mask-image` and the forced-colours rule in `kit/patterns/table/table.css`, one at a time, see it red, then restore. Do not commit those edits: L-071 owns the file.
   - The line runs under `--only pattern-table`.
2. **`scripts/CLAUDE.md`:** describe L-068's lines within the file's budget (the check fails past 60 non-blank lines or 70 words a line, so sharpen rather than add):
   - the hover rule that counts only `(hover: hover)`;
   - the touch line;
   - the pinned h3 cast;
   - the theme box walk;
   - `prototypes/` in the retired-name line;
   - the Materials table held to `materials.css`;
   - and this new pixel line.

Scope: `scripts/check.mjs`, `scripts/CLAUDE.md`. Another builder is editing the command palette, the combo box, the option and the site. Their mid-edit work may make other lines red: name those lines and ignore them. Never edit their files.

## How to finish

Run:
- `npm run build`
- `node scripts/check.mjs --only pattern-table`

Run `npm run check:static` and read only your own lines.

## Rules

- Follow the root `CLAUDE.md` and `scripts/CLAUDE.md`.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Any server you start uses neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.

Write `result.md` beside this brief.
