# L-292 result

Built: `scripts/probes/date-picker-routes.mjs` and `scripts/probes/date-picker-reader.mjs`, each with a header (what it drives, how to run it, what it cannot see), and one clause in `scripts/CLAUDE.md` (on the `board.mjs` line: that file was at 60 lines and the longest lines at 70 words). Probes are run by hand and are not part of `check`.

## Proof (L-309, c09366cc, against its parent 2750942c; Node 26.13, Playwright's three engines)

- Reader, head c09366cc against base 2750942c, 182 languages: time texts 21,587,832, same 21,585,708, 2,124 read newly under a 24-hour clock (am 756, pm 648, a 324, p 324, and the as and dz words 18 each); 0 differ under a 12-hour clock, 0 read as another time, 0 refused at head, 0 outside the oracle. Datetime texts 4,537,272, all the same (corrected in L-326: that generator never emitted the language's own 12-hour separator, so it could not reach L-309's new path in as, dz, nds and oc; with it, 4,570,668 texts, 33,396 built on that separator, 1,536 read newly under a 24-hour clock and each of those read differently from the parent). Exit 1.
- Reader, head against head: all texts the same, exit 0.
- Routes, defaults (16 languages, date, datetime and time, 36 routes, 2,172 rows an engine): Chromium 0 differ; Firefox 6; WebKit 6; page errors 0 in both trees. The six in each of Firefox and WebKit are `as` and `oc` in the routes "hour-cycle h12 to h23, edit minute" and "focused hour-cycle h12 to h23, edit minute" (datetime, both; time, the focused one only for `as` and `oc`). Exit 1, 240 s.
- Routes, head against head: 2,172 rows an engine, 0 differ in all three, exit 0, 246 s.

## Picks, not confirmed
- Route names and the step vocabulary are mine, built from the reviewers' routes305, d142, written and clock probes; `written.mjs` (a sweep of written and attribute values over 182 languages) and `focused.mjs` are not ported as such: their cases are routes ("written ISO", "set by attribute", "focused hour-cycle ...").
- `--pages 3` workers per tree and engine; the two trees and the engines run at once (18 pages).
- The form's submit is prevented (a submit navigates the bare page away); it is logged as `submit` in the events.
- Chromium shows no `as`, `oc` or `ky` rows because Playwright's Chromium lacks their data; the header says so.

## Review

The review of L-288, L-291, L-292, L-296, L-307 and L-308 (2026-12-11, at b605c19a): five pass, L-292 fails on one blocking finding. The reader probe's datetime generator (`scripts/probes/date-picker-reader.mjs` ~97) uses only `${h}:30` and the clock's own separator, never the language's 12-hour separator (`c.alt.sep`). So at c09366cc against its parent it prints "datetime texts 4537272 same 4537272", while 32 of 48 datetime texts in as, dz, nds and oc read differently (`"08-12-2026, অপৰাহ্ন 9.30"`: null at the base, `2026-12-08T21:30` at the head). "Datetime texts 4,537,272, all the same" above holds only for texts the generator reaches.

Held:
- the rules load on a Read under `kit/components/`, and are checked for budget, paths, closed ids and word rules;
- `snapshot --remove` refuses every foreign target tried;
- L-307's fixtures bite;
- both probes run as their headers say (reader 36 s; routes 2,172 rows an engine, 237 s);
- L-296's and L-308's sentences are true.

Notes:
- **`stack.mjs`:** `sweep()` has no try, so a batch is tagged green but prints no report. It also removes a done layer's copy that is in use.
- **The route probe:** a THREW row equal in both trees is not counted.
- **The `paths:` rule:** it passes a misspelt glob and does not read rule subfolders.
- **The typed-text rule:** it does not load for `scripts/probes/`.
- **L-291's brief:** its item 6 was not reported. Seventeen empty older `affine-snap-L-*` folders remain.
- **Sentences:**
  - `kit/CLAUDE.md` 6 says a rule loads for any kit file. It loads only for components, blocks, core and test.
  - `.claude/CLAUDE.md` says a subagent gets "unscoped rules".
  - The root's Learning line does not name `.claude/rules/`.
  - `builder.md` 36 and 39, and `briefs.md` 32.
  - L-296's commit title.
  - The STATE lines on L-288 and L-291.
- Probes: the scratchpad's `review-tooling-probes/`. The fixes are L-326.
