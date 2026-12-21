# L-089: The date picker's time follows the locale (D87)

Status: record.

The orchestrator widened the scope mid-layer, deciding the plan defect the first pass found: "add the seam". The scope is now:

- `kit/components/date-picker`;
- `kit/components/text-field`;
- `kit/test/date-picker.test.js`, `kit/test/text-field.test.js`;
- `demo/index.html`.

## Built

### The seam in `UITextElement` (`kit/components/text-field/text-field.js`)

- **The pair.** `textFor(value)` is what the part shows for a value; `valueFor(text)` is the value a text in the part gives. Both are the identity by default. A subclass keeps `valueFor(textFor(v)) === v`.
- **The moves.** The pair is used at every move between the value and the text:
  - `#sync` (each write of the value: property, attribute, reset, restore, setValue, a refused edit) shows `textFor(value)`. It leaves the part alone when it already holds a text whose `valueFor` is the value, so what the user typed stays while it means the same.
  - Typing, paste and drop: the `input` handler proposes `valueFor(the part's text)`.
  - `compositionend`: the part's text, cut at maxlength, is read through `valueFor`; the page's write during a composition is a value already.
- **What carries the value.** The form value, the beforechange detail, `input`/`change` and the agent read the property, so they carry the value. Typing and paste stop at maxlength by the part's text, and tooLong and tooShort count the value, as before.
- **Byte for byte under the identity.** I read every line that moves between the two, and every subclass (input, number, textarea, otp, combobox, date picker); none defines either name (grep).
  - `#sync`'s new test `oneLine(part, shown) && shown === value` equals the old `oneLine(part, value)`. When `shown === value` the two calls are the same; otherwise both are false.
  - The multiline test is `#read() === value`, as before.
  - The `input` handler's `next` and the composition's `next` are the same strings as before.
  - The `<br>` is appended from `text`, which equals `value`.
- **Tests** in `kit/test/text-field.test.js`:
  - the default seam: identity, attribute, typing and detail, write, reset;
  - a custom seam (`t-upper`: capitals shown, lower case held): attribute, typing kept as typed, one proposal per value, page write, a refused edit, setValue, reset, restore.

### The date picker

- **The clock.** With `mode="time"` the picker reads the nearest `lang` with `Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit', … }).resolvedOptions().hourCycle`. The brief's expression, with no options, gives `undefined` in every locale (a Node probe).
  - On `h11` or `h12` the text is `h:mm` and the locale's day period, in its order, with a plain space between: `9:30 PM`, `9:30 p.m.`, `오후 9:30`.
  - Elsewhere the text is `hh:mm`.
  - A malformed `lang`, or none, takes the page's default locale.
- **The value is ISO `hh:mm`** through the seam: the property, the form value, the beforechange detail, `input`/`change` and the agent.
  - `textFor` formats an ISO value in the clock; `valueFor` reads the locale's form or ISO.
  - `changed()` keeps a value written in the locale's form as ISO: `el.value = '9:30 PM'` and `value="9:30 AM"` are kept as `21:30` and `09:30`.
  - `setValue()` reads through `valueFor`, so an agent's `8:00 AM` is `08:00`.
  - A page's, an attribute's, a reset's or an agent's `21:30` shows as `9:30 PM`.
  - Text that reads as no time is the value as it is, and badInput: `valueFor` returns the text, not null as the orchestrator's sketch had it, so the base needs no null case.
- **Typing.** A 12-hour locale takes its own form (any case, with or without the space and the dots, also am, pm, a and p alone), plus ISO. A time typed as `21:30` stays as typed while focus is in the part; when focus leaves it shows as `9:30 PM`, firing nothing. A 24-hour locale takes ISO alone.
- **Up and Down.** They step whichever part the caret is in, or the nearest one:
  - the hour, inside its period on a 12-hour clock (11 AM up is 12 AM);
  - the minute;
  - AM and PM, a part of their own, which each key turns.

  They propose the ISO value; the text is the clock's, with the caret kept in its part. The caret from `focus()`, which sits on the part element, counts as the end.
- **Messages** name the form and the limits in the locale's clock.
- **Manifest.** There is a new keys line with two rows. Each row moves the caret onto the period with seven Rights; a limit at noon tells a period turn from an hour step (`invalid` only after the turn). The old time rows are pinned to `lang="en-GB"`. Notes, behaviour and the summary are updated. The "A time alone" example drops its `hh:mm` placeholder.
- **Tests** in `kit/test/date-picker.test.js`. The 24-hour step test now runs under en-GB. New:
  - locales, writes and the clock, reset;
  - typing, setValue, the detail, the reformat on focus out;
  - 12-hour stepping;
  - width.
- **Demo.** The Reminder field drops `placeholder="hh:mm"`.

## Picks, not confirmed

- **Width.** No CSS was added, though the brief expected a change. Nothing in `kit/components` sizes the picker but its container or its content (`text-field.css`: `flex: 1 1 auto; white-space: pre`), so the text's own measure sets it. A test measures it against a Range at 10, 14 and 22px.
- A text that changes but means the same time (`pm` for `PM`) fires `input` with no beforechange, the base's "no new value" path.
- The reformat on focus out writes the part directly, firing nothing.
- The hour never flips the period. Empty plus a step gives midnight.
- am, pm, a and p are taken in every 12-hour locale. The separator is the locale's literal, and `:` is always taken.
- The period's words are the locale's own; the message mixes in English ("오전 or 오후 h:mm").
- The clock is read at each write and step. A `lang` change shows at the next one.
- A `value` attribute written before `mode` in the markup, and in the locale's form, is normalised when the mode arrives: a page write, so that attribute then stops showing through. ISO attributes are unaffected.
- **Datetime keeps its 24-hour text.** The brief gives no locale form for it.

## What breaks for a page

- Under a 12-hour `lang` (`en`: the demo, the site), a time picker shows `9:30 PM` for `21:30`.
- It rejects `9:30` (badInput). Its value, form value and events are ISO, as before, but `el.value = '9:30 PM'` now reads back `21:30`.
- A subclass of `UITextElement` that has a method named `textFor` or `valueFor` now overrides the seam (none in the kit).
