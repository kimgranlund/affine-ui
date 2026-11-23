# dates: `ui-calendar`, `ui-otp`, `ui-date-picker`

Status: record.

Lane `dates`, the lists-pickers family's last three (docs/loops/parity/plan.md, F4). Built in `.claude/worktrees/lane-dates`, uncommitted.

## Built

- `kit/components/calendar/`: `ui-calendar`, a `UIElement`. It creates a previous and a next month control (spans, role button), a title (aria-live) and a role grid of one header row and six rows of seven day cells, each `--control-height` square. Value an ISO `yyyy-mm-dd`, `min`, `max`, `week-start` (default 1), `disabled`. Names and numerals from Intl in the nearest `[lang]`. Keys: Right, Left (mirrored under rtl), Down, Up, Home, End, Page Down and Up (month), Shift with them (year), Enter and Space. `setValue` and `clear` actions, change key `value`, reason `item-press` or `imperative`.
- `kit/components/otp/`: `ui-otp`, a `UITextElement`. `length` slots (a created aria-hidden `cells` part with `length` cells) drawn behind the one real text part, which lies over them with transparent text and a visible caret, in a monospace face whose letter spacing and indent put character i in slot i. Caret, paste, undo and IME are the browser's. `maxlength` is `length`; `complete` state; `tooShort` at once.
- `kit/components/date-picker/`: `ui-date-picker`, a `UITextElement`. Typed ISO text (the value is the text); a created `ui-calendar` (`data-part="calendar"`, `data-created`) in a manual popover on `core/popup.js` and `core/dismiss.js`. The picker writes the calendar's value, min, max, week-start and disabled as attributes, refuses the calendar's own `beforechange` (stopped at the calendar) and proposes its own `item-press` change, so one change is heard, from the picker.
- Each has the class, define file, stylesheet with a token block, manifest with `a11y.pattern`, `tabStops`, `keymap`, examples and a counter-example, a registry line (lists-pickers section), a test file with "geometry at 10, 14 and 22px", `kit/test/beforechange/<id>.js`, a `suite.js` entry, a stylesheet link in `kit/test/index.html`, and entries in `kit/test/cases.js` (`calendar` hover and focus-visible, `otp` user-invalid and focus-visible, `date-picker` open, user-invalid, focus-visible; the `open` claim also accepts a `[data-part="calendar"]:popover-open`).
- `text/text.css` already carried `ui-otp` and `ui-date-picker`; not edited. No icon registered: the picker has no trigger button (see Picks).

## Picks (beyond the plan's words, none confirmed)

1. **No `gridNav` in the calendar.** `gridNav` moves by index inside a row, and the first and last week of a month are short, so Down from the 1st lands on another weekday. Every move is by date, in the calendar's own keydown listener; the tab stop is written by the element (the day that holds focus). Standalone, Tab enters at the previous-month control, then the next, then the day: three tab stops.
2. **Calendar is a `UIElement`** (the plan's word), so it is no form control: no name, no form value, no reset, no required. Form value, reset and required are tested on `ui-otp` and `ui-date-picker`.
3. **Month controls** (not in the plan): spans with role button, named in English ("Previous month", "Next month"), the caret glyph being `CARET_RIGHT` as `menu-item.js` has it, turned round with CSS (no new path data was typed). Disabled when no allowed day lies in that month. The title is created and names the grid.
4. **Days of another month** are empty aria-hidden cells, never drawn, focused or a stop. The rows and cells inside the grid are marked `data-part` only, not `data-created`: the check's examples line looks up a created part's host by tag, and a created part of a created part has none.
5. **min and max**: a key move stops at the nearest allowed day; Enter, Space, a click and `setValue` choose nothing outside; focus on a day outside does not move the tab stop. A script write outside is kept, shown chosen and disabled. A text that is no real date selects nothing; the grid shows today clamped.
6. **Date picker**: no trigger button (the kit has no calendar glyph and none could be copied verbatim); opening is Down or Alt+Down (focus moves into the calendar), or a press in the box (focus stays in the text). Alt+Up and Escape close and return focus to the text; Escape on a closed picker does nothing (the combobox clears); a press outside or focus leaving closes and moves nothing. Readonly opens a disabled calendar, so a choice is impossible. Invalid text is kept: `badInput`, `rangeUnderflow`, `rangeOverflow`. Calendar created with `createElement` (`ensurePart` refuses a tag with a dash), role dialog, aria-label "Choose date" (English).
7. **Date picker moves focus into the calendar at once** after `showPopover()`, not at the toggle: a key typed straight after the open must reach the days (found when a batch of keys fell through to the text and Enter submitted the form).
8. **OTP**: any character may be typed (no digit filter, no auto-advance or auto-submit); `maxlength` is a getter that returns `length` and ignores writes (the manifest default is 6); placeholder shows in the empty slots; `length` outside whole numbers from 1 reads as 6; direction always ltr; the slots' text colour is a token (`--otp-text-color`, transparent); state `complete`; the keymap has no Backspace row (WebKit reads Backspace with focus on the page as Back, and the disabled re-run has no focus in the text; the sentence is in `behaviour`) and no Home or End row (they scroll on macOS).
9. No `avoid` entry on `ui-otp` (it needs an option in `kit/choices.ts`, not mine).

## Proofs: guard removed, test red (all in Chromium, Firefox and WebKit)

Each by editing the line in place, `node scripts/check.mjs --only <id>`, restoring the line; the files were compared with the copies after.

| # | Guard removed | Red |
|---|---|---|
| 1 | calendar: `Math.min(d, monthLength)` in `addMonths` | Page Down keeps the day; min and max; the keymap |
| 2 | calendar: `!this.#allowed(n)` in `#choose` | min and max test |
| 3 | calendar: `!this.#allowed(...)` in the focusin handler | min and max test (the tab stop stays on the allowed day; first green because the assertion read before the effect ran, then fixed with `await el.settled`) |
| 4 | calendar: the rtl flip | the rtl test; min and max |
| 5 | calendar: `this.#clamp(to)` after a move | min and max test |
| 6 | calendar: `aria-hidden` on a day of another month | the month is drawn; min and max |
| 7 | calendar: `!off` in the day's tab stop | the Tab test; min and max |
| 8 | otp: `maxlength` is `length` | typing stops at length; form; maxlength; props and defaults |
| 9 | otp: the `tooShort` branch of `problem()` | the validity test |
| 10 | otp: removing slots when `length` shrinks | the validity test |
| 11 | otp: the letter spacing | geometry, click on a slot |
| 12 | otp: `#focused = true` on focus | the active slot test; click; reach lines |
| 13 | picker: a held Enter swallowed | the held Enter test |
| 14 | picker: `stopPropagation` of the calendar's beforechange | the choose test, refused test, min and max, beforechange rows |
| 15 | picker: Escape returns focus to the text | Escape tests, dialog test, keymap |
| 16 | picker: focus into the calendar at open | Down tests (the first attempt edited the other `if (into)` in `#show`, and showed 0 red, which led to pick 7's neighbour: the open-by-press test below) |
| 17 | picker: focus into an already open calendar | "with the calendar open by a press, Down moves focus into it" (written after 0 red) |
| 18 | picker: `badInput` | the validity test |
| 19 | picker: the calendar's `value` attribute from the text | the typed-date tests, many |
| 20 | picker: `dismissable` | the dialog Escape test, keymap, others |

Not mutated: the repeat guard in the calendar's Enter (removed from the code: the same day is no change, so a repeat chooses nothing more, and a test could not fail); Alt+Up inside the calendar (covered by the keymap row and the open-by-press test, not mutated); the placeholder rule, the `cells` part's `aria-hidden`, and a calendar defined after the picker (the picker writes attributes, but no test defines the calendar late: a run with the calendar's tag unregistered cannot share a page with its own suite, so the claim "never reads the calendar back" is by construction, not by test).

## Check

- `npm run build`, `npm run check:static`: exit 0, 339 passes, 0 FAIL, 3 `stale` (the published pages, as on the base).
- `node scripts/check.mjs --only calendar,otp,date-picker,beforechange,conformance,site`: exit 0, 0 FAIL, 0 skip, 674 passes in each of the three engines. Not run: the full `npm run check` (the brief forbids it), so the demo, the jig, the site's browser lines and the Chromium-only GC line did not run here.

## Found

- **Held Enter after a focus move.** A key that moves focus to a text control inside a form and is not a held repeat can still reach the base's Enter (a `keypress`/`beforeinput insertLineBreak` on the new target submits the form) when the keydown was not prevented; the calendar prevents Enter's keydown, so no keypress follows. A batch of keys sent before focus had moved did submit the form and, with no submit handler, reload the page, which showed as a 60 s suite timeout in Chromium only.
- `drive([{ press: 'Backspace' }])` with focus on the page is Back in WebKit: a conformance row must not use it (the disabled re-run has no focus in the control). Home and End are scrolls on macOS in Firefox and WebKit, not caret moves.
- `ensurePart` refuses a tag with a dash, so a created component part (`ui-calendar`) is made with `createElement`; the examples line of `check` finds the host of a `data-created` element by its tag and fails on a created part of a created part, so rows and cells inside the calendar's grid carry no `data-created`.
- A `Range` over one character of text with letter spacing includes the spacing after the glyph: measure the glyph as width minus the computed letter spacing.
- The date picker's `open` claim in `cases.js` changed (`[data-part="list"]:popover-open, [data-part="calendar"]:popover-open`), a shared file other lanes' siblings also edit.
- `docs/STATE.md` and the register are not touched: Q-numbered picks above are for the orchestrator to fold.

## Not done or not verified

- A trigger button and its icon for the picker (`calendar-blank`; the Phosphor path could not be copied from a file in this tree).
- Right to left for the picker's popup (as the combobox); the calendar itself is tested under rtl.
- Nobody has looked at any of the three on screen.
- A calendar defined after the picker (see above). A screen reader. Touch.
- The three components on the demo and the site pages beyond what `check` loads (the site's lines ran in `--only site`).
- `kit/choices.ts` entries.
