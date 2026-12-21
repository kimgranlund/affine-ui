# L-089: The date picker's time follows the locale (D87)

Status: record.

Why: the user, 2026-11-28, chose "Follow the locale".

## What to build

The time shows on the 12-hour clock with AM and PM where the page's locale uses it (read from `Intl.DateTimeFormat(lang).resolvedOptions().hourCycle`, with `lang` taken from the nearest `lang` attribute), and on the 24-hour clock elsewhere.

- Typing accepts the locale's form; in a 12-hour locale it also accepts a 24-hour time.
- The value stays ISO 8601 on the 24-hour clock.
- Up and Down step AM and PM as their own part.
- The box widens for the longer text by its measure, not by a literal.
- Update the manifest's keys and notes, and the keymap rows.

## How to finish

The user batches testing at the end: run no check, mutation or screenshot. Update the tests to match, written but not run. Run `npm run build` once.

## Rules

- Follow the root `CLAUDE.md` and the guides of the folders you touch.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Write `result.md` beside this brief: what changed, picks not confirmed, and what breaks for a page.
