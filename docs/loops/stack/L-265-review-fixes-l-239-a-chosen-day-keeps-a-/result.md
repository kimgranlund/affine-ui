# L-265 result

Status: record.

Built under "Yes, build fixes", notes 6 to 11 of the review of L-239 and L-247.

- Sentences: German joins with ", " (date-picker manifest and source, locale manifest); "Without `dates="locale"` datetime stays yyyy-mm-ddThh:mm"; the locale manifest says time is unchanged and datetime follows `dates` and `hour-cycle`; its two prop notes name datetime.
- A chosen day keeps the time of text whose date part does not read ("2/30/2026, 9:30 PM" then a day gives T21:30), under the opt-in; a date alone gives 00:00. Not changed: the calendar of a date alone opens at today (it has no date to show).
- Hours under 10: a 24-hour clock reads one digit ("8.12.2026, 9:07" under de, time "9:07") and its own separator (Finnish "21.30" is read now). Pick, not confirmed: this also takes "9:07" typed in time mode in any 24-hour language, and surrounding white space. A 12-hour clock still needs its period or ISO hh:mm. The nine-language test's title now says eight languages at 21:05; a new test reads Intl's text at 9:07 in the eight.
- `noBidi` in `joinerFor`: held by a test that makes Intl's joiner hold U+200E (patching `formatToParts` for a day plus hour format, lang `nb`), since only WebKit's Urdu does so for real.
- Reading cost: datetime text over 64 characters (`MAX_DATETIME`, pick, not confirmed) is read as nothing, and the time regex and the joiner's lead are made once; ten reads of 8,000 characters under 100 ms.

Proof: each new test red in Chromium, Firefox and WebKit under its mutation, run in a snapshot copy (hour, choose, cap, noBidi). Not mutated: the sentences. A time-mode paste of 8,000 characters was not measured.
