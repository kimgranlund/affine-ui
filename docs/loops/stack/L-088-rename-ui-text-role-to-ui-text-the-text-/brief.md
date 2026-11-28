# L-088: Rename ui-text-role to ui-text; the text-control base moves to free the folder (D87)

Status: record.

Why: the user, 2026-11-28, chose "Rename to ui-text" for A2UI's Text (D87).

## What to build

1. Move the text-control base out of `kit/components/text/`. That folder holds UITextElement and `text.css`, which `ui-input`, `ui-number`, `ui-textarea`, the date picker and the combobox build on. Pick its new folder name (for example `text-field`), say why, and update every import, the CSS links and the guides that name it.
2. Move `kit/components/text-role/` to `kit/components/text/`, with the tag `ui-text`, the class and the define file renamed, and its `--text-role-*` properties renamed to `--text-*` only where no type token already uses that name. If the names would collide, keep a distinct prefix and say which.
3. Update the registry, the demo, the site, `kit/choices.ts`, `kit/a2ui.ts`, the test files and `kit/CLAUDE.md`.

List every renamed path, tag and property for the 0.36.0 news.

## How to finish

The user batches testing at the end: run no check, mutation or screenshot. Update the tests to match, written but not run. Run `npm run build` once.

## Rules

- Follow the root `CLAUDE.md` and the guides of the folders you touch.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Write `result.md` beside this brief: what changed, picks not confirmed, and what breaks for a page.
