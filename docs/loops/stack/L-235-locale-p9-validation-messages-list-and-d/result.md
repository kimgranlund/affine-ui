# L-235 result: Locale P9, validation messages of the list, file, code, group and date controls

Status: record.

Built: the remaining literal messages are phrases, each read with `this.phrase()` in `problem()`, so P8's effect republishes them on a table change.
- `ui-listbox`, `ui-combobox` (multiple): `selectItem`.
- `ui-upload`: `fileMissing`, `filesMissing`.
- `ui-otp`: `otpShort` "{slots}", "{count}".
- `ui-checkbox-group`: `chooseOne`, `chooseAtLeast` "{min}", `chooseAtMost` "{max}".
- `ui-date-picker`: `timeBad`, `dateTimeBad`, `dateBad` ("{form}"), `timeUnder`, `timeOver` ("{time}"), `dateUnder`, `dateOver` ("{date}"), `amOrPm` "{am} or {pm}" (replaces the English "or" in `formOf`, which now takes the joined text).
- `ui-select`: no change; its required message is the inherited `fillIn` (P8). The plan's `selectItem` is not used there.
- The seven manifests list the new phrases after their chain's.

Tests: four more in `kit/test/validation-messages.test.js`, 15 invalid fields in three engines: today's English with no provider (also under `lang="fr"`, whose clock is 24-hour, so its time messages read hh:mm); the ko twelve-hour form "오전 or 오후 h:mm" byte-identical; a table translates every one with params filled; a live table edit and an empty table (English back).
Red: with the `amOrPm`, upload and otp phrases put back to literals, the translate and live tests are red in Chromium, Firefox and WebKit (the English tests stay green). The listbox, combobox and checkbox-group phrases were not mutated alone.
Runs: `--only listbox,select,combobox,upload,otp,checkbox-group,date-picker,validation-messages,locale` 1,257 passes; `--static` 516.

Picks, not confirmed:
- The param names `slots`, `count`, `form`, `time`, `date`, `am`, `pm`.
- `{form}` stays the literal "yyyy-mm-dd", "yyyy-mm-ddThh:mm" and "hh:mm" (P12 takes them); the AM or PM form is joined by `amOrPm`, then placed before or after `h:mm` as today.
- A clock change by `lang` after connect is not followed (D130).

Left: the manifests' behaviour sentences do not mention translated messages.

Mutation of the other three (run on the tree, `node scripts/check.mjs --only validation-messages`, exit 1): with the listbox, combobox and checkbox-group phrases put back to their literal strings together, these lines failed, each in Chromium, Firefox and WebKit:
- "validation messages (lists, files, code, group, dates): a table translates every one, params filled"
- "validation messages (lists, files, code, group, dates): a table change while invalid updates every message; no table puts English back"
The no-provider English tests stayed green. The same run printed one unrelated FAIL, the `blocks` line ("a block's view imports only core/jsx.js, signals.js and bind.js ... 0 of 7 block..."), from the other builder's work in progress. The three files were restored and match their saved copies byte for byte.
