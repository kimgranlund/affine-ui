# L-091: A squircle corner style for buttons and fields (D87)

Status: record.

Why: the user, 2026-11-28, chose "Later, as a style", after one of their examples used squircle corners.

## What to build

CSS `corner-shape: squircle` (Chromium only today; round corners elsewhere) as a style a page or a theme can set on the controls:
- a token or a constant in the radius group, with its reason;
- read by the button and the text controls;
- under D85 and D86 the ends do not change.

Queued for later, not started.

## How to finish

The user batches testing at the end: run no check, mutation or screenshot. Update the tests to match, written but not run. Run `npm run build` once.

## Rules

- Follow the root `CLAUDE.md` and the guides of the folders you touch.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Write `result.md` beside this brief: what changed, picks not confirmed, and what breaks for a page.
