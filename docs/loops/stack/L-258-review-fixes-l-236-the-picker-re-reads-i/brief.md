# L-258: Review fixes, L-236: the picker re-reads its value on a clock change; the calendar's focus follows its date when the first column moves; the manifests' sentences; tests for the unheld lines

Status: record.

Asked, in these words: "Yes, build fixes: the review of L-236 at green-105 failed it (a clock change re-judges validity but not the value, so a non-ISO value is valid and submitted); notes 2 to 5, 7"

Scope: `kit/components/date-picker`, `kit/components/calendar`, `kit/components/locale`, `kit/test/date-picker.test.js`, `kit/test/calendar.test.js`, `kit/test/locale.test.js`.
After: L-237.
