# L-090: Version 0.36.0 and its news (D87)

Status: record.

Why: the user, 2026-11-28, chose "Bump to 0.36.0", after the batch is green.

## What to build

1. Set `package.json` and the version fields of `package-lock.json` to 0.36.0.
2. Add a news entry in `site/news.mjs`: one sentence naming every breaking change since 0.35.0, each with its layer. Take them from the `result.md` of L-078 to L-089: the A2UI parity elements and attributes, the end cells (D85, D86) and the properties they removed, and the `ui-text` rename.
3. Replace any "next" comment with the 0.36.0 line and its sources.

## How to finish

The user batches testing at the end: run no check, mutation or screenshot. Update the tests to match, written but not run. Run `npm run build` once.

## Rules

- Follow the root `CLAUDE.md` and the guides of the folders you touch.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Write `result.md` beside this brief: what changed, picks not confirmed, and what breaks for a page.
