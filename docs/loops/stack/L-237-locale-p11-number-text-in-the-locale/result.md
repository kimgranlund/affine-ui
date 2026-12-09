# L-237 result: Locale P11, number text in the locale

Status: record.

Built (D127, D130; plan step P11):
- `<ui-locale numbers>` (`inherit`, `plain`, `locale`, default `inherit`): inherit provides nothing, so a locale above shows through; an unknown value reads as inherit. A manifest prop, value notes, an example and a behaviour line.
- `ui-number` gains the text-field seam. Only under `numbers: "locale"`: `textFor` turns canonical decimal text (`^-?(\d+\.?\d*|\.\d+)$`) into the language's minus and decimal sign (`Intl.NumberFormat(lang, {numberingSystem: "latn", useGrouping: false}).formatToParts(-1.5)`, read for its signs only, bidi marks removed); any other text shows as it is. `valueFor` reads the language's form or the canonical one, a point in every language, the language's minus or "-", and returns the text as it is when it reads no number (a group sign, a letter), so it is badInput. A comma is swapped only where the language's decimal sign is one: under `en`, "1,234" stays bad input. Outer white space is kept both ways. Nothing is rounded, grouped or put through `Intl.format`.
- A write is canonical only: `changed()` and `setValue()` are not overridden, so locale text written (property, `value` attribute, `setValue`, an agent) is kept and invalid.
- The part gains `aria-valuetext` (the shown text) when it differs from the value; `aria-valuenow` stays canonical. The `numberUnder` and `numberOver` params go through `textFor`.
- Base `UITextElement`: `#reshow()`. For a subclass with a seam of its own (`textFor` overridden) and a single-line part: an effect on the locale shows `textFor(value)` again, not while the part has focus (a flag then waits for focusout); at focusout text that means the value but is not its form is rewritten, firing nothing. `#sync` runs untracked, so a change of the locale is only `#reshow`'s to apply. input, textarea, combobox and otp have the identity seam, so nothing changes for them.

Tests (`kit/test/locale.test.js`, seven, Chromium and Firefox):
- no provider, a bare locale, an unknown value, `de` with no opt-in and `plain` inside `locale`: the text is the value;
- de, fr and sv: signs, canonical value, form value and `aria-valuenow`, `aria-valuetext`, "1.50", "0.1234567", "1234567.5" shown "1234567,5", "1e-7" and "abc" as they are, `.5` and `5.`, messages' numbers;
- typing "3,75" (value, every `beforechange` and `input` detail, FormData, one `change`), "3.75" rewritten at focusout with only the commit fired, "1.234,5", "1,234.5", "1 234,5", "1,2,3" and en's "1,234" bad input, sv's U+2212, white space;
- ArrowUp and Shift+ArrowDown keep the locale text; sv's minus after a step;
- writes: property, attribute, `setValue("1,5")` kept and invalid through focus, blur and a live change; `setValue("1.25")` shows "1,25"; an agent's write fires canonical details;
- live change, both directions, while focused (waits, rewritten at focusout, nothing fired), each element's own nearest `lang`;
- rtl with `de`, typing and a step; `ar`, `he`, `fa`: no bidi mark in the text, one round the text read; input and textarea unchanged.

Red under mutation (each alone, Chromium and Firefox red; sources restored byte for byte):
- `textFor` identity: six tests; the decimal comma not read: typing and rtl; a group sign stripped on read: typing; grouping shown: the signs test; `setValue` read as locale text, and the property write read as locale text: the writes test;
- the live effect off: the live test; no stale flag: the live test; no focusout rewrite: typing and live; `#sync` tracking the locale again: the live test;
- no opt-in: the no-provider and the live tests; bidi marks not stripped: rtl; `aria-valuetext` off: signs and live; messages unformatted: signs;
- the language's minus not read: typing and rtl; a comma read under `en`: typing; outer white space dropped: typing.

WebKit did not run: `CGSSessionScreenIsLocked` is true on this machine, so `stack.mjs test` reports "WebKit owed to the batch". No WebKit line was seen, red or green.

Picks, not confirmed:
- `ui-locale` takes `numbers` as a prop between `hourCycle` and `weekStart` in the class; the aria-valuetext name is plan's.
- A subclass with a seam gets the locale effect and the focusout rewrite; a class with the identity seam is skipped by a prototype comparison (`textFor !== UITextElement.prototype.textFor`), so input, textarea, combobox and otp do not consume the locale.
- A locale change rewrites a part whatever it holds (a text that no longer reads as the value too), where the focusout rewrite needs the text to mean the value, unless a change arrived while focused.
- The language is the nearest valid `lang`, else the browser's (`langOf`), read at each call; a `lang` change after connect is not followed (D130).
- A number with a unit is shown with the unit's own part; the unit is not changed.
- `ui-date-picker` keeps its own live effect and focusout rewrite for time (the layer's scope excludes it); the base's run beside them and write the same text. Moving them is a follow-up.

Left: no `kit/test/beforechange/number.js` (the plan's name; the folder has none): the canonical `detail.value` is held by the locale test. The date picker's duplicate rewrite (above). A switch from locale to plain in the date picker's clock while focused has the same hole the base now closes with its flag, unchecked.
