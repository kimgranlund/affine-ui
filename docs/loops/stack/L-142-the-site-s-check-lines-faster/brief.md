# L-142: The site's check lines, faster

Status: record.

Asked, in these words: "Yes, speed them up"

Scope: `scripts/site-check.mjs`, `scripts/check.mjs`, `scripts/CLAUDE.md`, `scripts/lib.mjs`.

## What to build

The site's lines are the slowest part of `npm run check`: in green-51 the full check took 375 s, and the site's part 121 to 189 s with the engines at once (`docs/STATE.md`, "`npm run check`"). Make them faster without weakening what they hold.

1. Measure first: time each part of `scripts/site-check.mjs` per engine (a `time` line exists) and write the top costs in `result.md`.
2. Cut the biggest: for example, fewer page loads (reuse one page per engine where a line only needs a route change), walks that run in parallel pages, waits that are fixed delays where an event would do. Your call; state each change.
3. **Nothing stops biting.** Every fixture line in the site's part still runs and fails on its fault; the count of `pass` lines per engine stays the same (8,197 in all at green-51), or every line you remove or merge is listed with why it is held elsewhere.
4. Update `scripts/CLAUDE.md` where it states the site's times or bounds.

## How to finish

`node scripts/stack.mjs test L-142 --only site` (and once the whole check, `node scripts/stack.mjs test L-142`) until green; give the site part's time before and after per engine, from the same machine. Never `done`, `batch` or git. `result.md` beside this brief.

## Rules

Root `CLAUDE.md`, `scripts/CLAUDE.md`, `site/CLAUDE.md`. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not touch `docs/STATE.md`, `docs/decisions.md` or a registry. Another builder is working on kit files at the same time: touch nothing outside your scope.
