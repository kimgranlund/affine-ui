# L-292 result

Built: `scripts/probes/date-picker-routes.mjs` and `scripts/probes/date-picker-reader.mjs`, each with a header (what it drives, how to run it, what it cannot see), and one clause in `scripts/CLAUDE.md` (on the `board.mjs` line: that file was at 60 lines and the longest lines at 70 words). Probes are run by hand and are not part of `check`.

## Proof (L-309, c09366cc, against its parent 2750942c; Node 26.13, Playwright's three engines)

- Reader, head c09366cc against base 2750942c, 182 languages: time texts 21,587,832, same 21,585,708, 2,124 read newly under a 24-hour clock (am 756, pm 648, a 324, p 324, and the as and dz words 18 each); 0 differ under a 12-hour clock, 0 read as another time, 0 refused at head, 0 outside the oracle. Datetime texts 4,537,272, all the same. Exit 1.
- Reader, head against head: all texts the same, exit 0.
- Routes, defaults (16 languages, date, datetime and time, 36 routes, 2,172 rows an engine): Chromium 0 differ; Firefox 6; WebKit 6; page errors 0 in both trees. The six in each of Firefox and WebKit are `as` and `oc` in the routes "hour-cycle h12 to h23, edit minute" and "focused hour-cycle h12 to h23, edit minute" (datetime, both; time, the focused one only for `as` and `oc`). Exit 1, 240 s.
- Routes, head against head: 2,172 rows an engine, 0 differ in all three, exit 0, 246 s.

## Picks, not confirmed
- Route names and the step vocabulary are mine, built from the reviewers' routes305, d142, written and clock probes; `written.mjs` (a sweep of written and attribute values over 182 languages) and `focused.mjs` are not ported as such: their cases are routes ("written ISO", "set by attribute", "focused hour-cycle ...").
- `--pages 3` workers per tree and engine; the two trees and the engines run at once (18 pages).
- The form's submit is prevented (a submit navigates the bare page away); it is logged as `submit` in the events.
- Chromium shows no `as`, `oc` or `ky` rows because Playwright's Chromium lacks their data; the header says so.
