# L-292: the date picker's route matrix, kept as a script

Asked: split from L-281 at the user's word; then "build L-292 while we wait" (2026-12-10).
Scope: `scripts/probes/` (new), `scripts/CLAUDE.md`.

## Why
Every review of the date picker since L-271 rebuilt the same probe by hand: a matrix of input routes (typed, written by script, set by attribute, picked from the calendar; erase, Undo, retype, a language, clock or `dates` change, focused or not) by language and mode (date, datetime, time), run against a head and a base, rows compared. It found the regressions of L-271, L-273, L-274, L-275, L-300 and L-305. Keep it as one script, so a reviewer runs it instead of writing it.

## Read first
- The reviewers' probes (read-only; copy, never edit):
  - `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-305-probes/`: `routes305.mjs`, `d142.mjs`, `d142b.mjs`, `written.mjs`, `nodesweep.mjs`, `seps.mjs`
  - `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-300-probes/`: `clock.mjs`, `focused.mjs`
- The date picker's and locale's manifests, D130, D132 to D134, D140, D142, D143.
- `scripts/CLAUDE.md`.

## Do
1. `scripts/probes/date-picker-routes.mjs`. Given two trees (`--head <dir> --base <dir>`), it serves each, drives the same routes in Chromium, Firefox and WebKit through Playwright, as the reviewers did, and prints only the rows that differ in value, validity, form value, the text shown or the events fired. Options: `--langs`, `--modes`, `--engines`, `--routes`. It also takes a JSON file of extra routes. It exits 0 when nothing differs and 1 when something does. Default languages cover what the reviews swept: en, en-GB, de, fr, sv, fi, ko, ja, zh, ar, he, fa, ky, kk-Arab, as, oc.
2. `scripts/probes/date-picker-reader.mjs`. The Node sweep (`nodesweep.mjs`): every time and datetime text over the languages and clocks, read by two trees' readers, printing what reads newly, differently, or no longer. No browser.
3. A header comment in each: what it drives, how to run it, what it cannot see (Playwright's Chromium lacks some languages' data; no real Safari; no IME).
4. `scripts/CLAUDE.md`: one line for `scripts/probes/`, within its budget. Probes are run by hand and are not part of `check`. Make sure the check's named-file and layer rules accept the folder, or say which rule refuses it.
5. Prove it: run both scripts on c09366cc^ against c09366cc (L-309). The reader sweep shows the new reads under a 24-hour clock. The route script shows as and oc rows differing in Firefox and WebKit. Then run head against head: nothing differs. Write the numbers in `result.md`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. For the two trees, use `node scripts/stack.mjs snapshot L-292` copies checked out where you need them. You may run `git -C <copy> checkout <commit>` inside your own copy only. Remove your copies with `snapshot --remove <path>`, never `--sweep --all`.
- Two reviewers (L-309, L-310) run checks in their own clones on this machine. Tell runs apart by working directory, kill only your own processes by PID, and keep your browser runs short.
- Scratch scripts: `l292-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-292 --static`. Write `result.md` here.
