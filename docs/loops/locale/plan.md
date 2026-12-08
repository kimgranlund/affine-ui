# The locale context: the plan

Status: record.

The planner's plan of 2026-12-08, as returned; the user's answers are in docs/decisions.md (D126 to D128). Layer ids in it are the planner's; the queue assigns the real ones.

**GOAL:** Give a page one place for the kit's own words, its clock and its week start: a `LocaleContext` through `kit/core/context.js`. A page that provides nothing sees exactly what it sees today.

**QUESTIONS:** five. Q1 blocks the whole plan. Q2 to Q5 each block only the layer named. Ids are suggested for the register.

- **Q43: where the language comes from.** This blocks every layer.
  - (A) Always the nearest `lang` attribute, as today. The provider carries no language of its own, only words per language, the clock and the week start. This is what I recommend: screen readers pronounce by `lang`, so a provider language that disagreed with it would read French words in an English voice.
  - (B) The provider has its own language, which beats any `lang` below it.
  - (C) Whichever of a provider and a `lang` is nearer wins, by DOM depth.

  The plan is written for (A). Under (B) or (C), L-217 changes and the later layers do not.
- **Q44: does the kit ship translations?** This blocks a possible extra layer.
  - (a) No. The kit's own words stay in English and a page supplies its own tables. I recommend this, because no translated sentence would be the user's own (D53).
  - (b) Yes. Say which languages and who writes them; each becomes a layer after L-224.
- **Q45: how a page provides a locale.** This blocks L-226.
  - (a) A function only: `provideLocale(el, value, until)` on any element, `document.documentElement` for the whole page, the same way `toast()` is a function. I recommend this: it adds no component.
  - (b) Also a `<ui-locale>` element, for pages written as markup only (A2UI, agents). That is a new component, with its registry entry, demo element, geometry, headless and pre-upgrade tests, and a way to pass word tables in markup.
- **Q46: formats beyond words.** This blocks L-225.
  - (a) Two explicit provider fields, `hourCycle` (`h12` or `h23`, overriding the clock the date picker reads from the locale today, D87) and `weekStart` (0 to 6). Nothing changes because of `lang` alone. I recommend this.
  - (b) As (a), plus a `weekStart: "locale"` value that takes the locale's own week. Firefox has no `Intl.Locale` week info.
  - (c) Also make `ui-number`'s text and the date mode's yyyy-mm-dd follow the locale (decimal comma, local date order). That needs parsing, so it would be its own goal.
- **Q47: does direction join the locale?**
  - (a) No. Direction stays `dir` and `:dir()`, which 22 script reads and every rtl CSS rule already use. I recommend this.
  - (b) The provider also writes `dir` on its own element.

## The design (under Q43 A and Q45 a)

- **How a page provides it.** `kit/core/locale.js` exports `LocaleContext` (created with `createContext('locale', null)`) and `provideLocale(el, value, until)`. The value is `{ phrases?: { [lang | "*"]: { [key]: string | ((params, lang) => string) } }, hourCycle?, weekStart? }`. A provider nested inside another merges over it per language and per key, using the existing rule that a provider does not answer itself.
- **Where the language comes from.** `langOf(el)` reads the nearest `[lang]`. `lang=""` means unknown, as HTML says, and an invalid tag falls back to the browser's language. There is no other source of language.
- **How a component reads it.** `UIElement` gets `static phrases` (key to English default text). These merge down the class chain as `props` do. `this.phrase(key, params)` looks the key up in this order:
  1. The provider's table for the element's language: the exact tag, then with subtags dropped (`fr-CA`, then `fr`).
  2. The provider's `"*"` table.
  3. The class's English default.

  `{name}` placeholders are filled with `String(param)`, with no Intl formatting, so the default text is exactly today's. Inside an effect the lookup follows the provider live. Outside a connected element it reads once. An unknown key throws.
- **Naming.** The word is "phrase", not "string", because `string` is already a `Prop.type` value (D80). Keys are flat, unique across the kit and named by meaning; `check` holds that each key has one default.
- **Labels the kit writes.** A label the kit wrote is rewritten only while it is still the kit's last write, as the carousel's `named` map already does. An author's label is never touched.
- **Validation messages.** These become phrases. `UIFormElement` publishes again when the locale changes, because `publish()` runs today from `changed()`, not from an effect. This lifts the "messages are English" loss that D22 accepted.

## Layers

All test files below are under `kit/test/`. Every layer's proof includes a no-provider assertion of today's exact text, so "a page that sets none changes nothing" is held layer by layer.

**L-217 Core: the locale context and phrases**
- **Folder:** `kit/`, core.
- **Files:**
  - new `kit/core/locale.js`
  - `kit/core/element.js`
  - new `kit/test/locale.test.js`
  - `kit/test/suite.js`
  - `kit/CLAUDE.md`: shorten the "Accessibility and dates" line so it also says that text the kit writes is a phrase, written in an effect and only over the kit's own last write. The file is at 60 of 60 lines and a line may hold 70 words; if it does not fit, merge that line with "Lists".
- **Contract (no manifest):**
  - `locale.js` exports `LocaleContext`, `provideLocale`, `langOf` and `phraseAt(node, key, params, defaults)`, the last a one-time read for code that is not an element.
  - `element.js` adds `static phrases = {}`, merged down the chain, and `phrase(key, params)`.
- **Proof:** `locale.test.js` checks each of these:
  - With no provider: the default text with its placeholders filled.
  - `fr` and `fr-CA` read the `fr` table, an `en` island reads the default, and a `"*"` table applies to any language.
  - A nested provider merges per key.
  - A function entry receives the params and the language.
  - A provider connected after its consumer is picked up.
  - An effect that wrote a phrase rewrites it when the provided value changes.
  - An unknown key throws.

  The file is red before this layer because the module does not exist.
- **Depends on:** Q43. It cannot run at the same time as L-208 (both touch `suite.js` and `kit/CLAUDE.md`).

**L-218 Schema and catalog: phrases, and a context that needs no provider**
- **Folder:** `scripts/`.
- **Files:**
  - `kit/manifest.ts`
  - `scripts/check.mjs`
  - `scripts/lib.mjs`
  - `docs/vocabulary.json`: add the term "phrase".
- **Contract:**
  - New type `Phrase = { key; default; params?: string[]; note? }`, with an optional `phrases` field on `ComponentManifest`, `LayerManifest` and `PatternManifest`.
  - `AMBIENT_CONTEXTS = ['LocaleContext']`.
  - `catalog.json` carries `phrases`.
  - The catalog's "needs" list and the two "Sits under" lines in `lib.mjs` (around lines 640 and 698) skip ambient contexts. `catalog.md` prints "Reads the page's locale" for them, a Phrases line for each item, and one table of every key in the kit.
- **Proof:**
  - Fixtures: a fixture that consumes `LocaleContext` gets no "Sits under" line (red before: it prints "Sits under  (LocaleContext)" with an empty list).
  - A `{x}` placeholder not listed in `params`, or a listed param the text never uses, fails.
  - Two manifests giving one key two defaults fail.
  - A manifest with `phrases` but no `LocaleContext` in `consumes` fails.
  - The live line becomes "props, defaults and phrases match its manifest": `ctor.phrases` against the manifest.
  - Existing catalog entries are unchanged.
- **Depends on:** none. It can run with L-217. It cannot run at the same time as L-208 (`lib.mjs`, `check.mjs`). If L-208 lands first, its JSON Schemas must gain `phrases` here.

**L-219 Calendar and date picker: language through `langOf`, names as phrases**
- **Folder:** `kit/`.
- **Files:**
  - `kit/components/calendar/` (`.js`, `.manifest.ts`)
  - `kit/components/date-picker/` (`.js`, `.manifest.ts`)
  - `calendar.test.js`, `date-picker.test.js`
- **Contract:**
  - Calendar: `consumes: ["LocaleContext"]`; phrases `previousMonth` "Previous month" and `nextMonth` "Next month". The `aria-label` leaves the `static parts` attributes and is written by an effect.
  - The behaviour sentence "The two controls' names are English" is replaced.
  - Date picker: `consumes`; phrase `chooseDate` "Choose date".
  - Both read the language through `langOf`.
- **Proof:**
  - No provider: exactly today's names. The existing `lang="de"` example and the keymap rows with `lang` on the element itself stay green, unchanged.
  - Under a `fr` table: the French names, red before.
  - A live change of the table updates the names.
  - An author's part and an author's `aria-label` are left alone.
- **Depends on:** L-217, L-218.

**L-220 Carousel names**
- **Folder:** `kit/`.
- **Files:** `kit/components/carousel/`, `carousel.test.js`.
- **Contract:** phrases `carouselRole` "carousel", `slideRole` "slide", `slideLabel` "Slide {n}", `previousSlide`, `nextSlide`, `slidePicker` "Slides". The agent bridge's `items()` labels use `slideLabel`.
- **Proof:**
  - No provider: today's labels, roledescriptions and agent labels.
  - Under a `fr` table: translated, red before.
  - A live change updates them.
  - An authored slide name is kept.
- **Depends on:** L-217, L-218.

**L-221 Combobox chips, upload words, progress percent**
- **Folder:** `kit/`.
- **Files:**
  - `kit/components/combobox/`, `kit/components/upload/`, `kit/components/progress/`
  - their three tests
- **Contract:** phrases `removeChip` "Remove {label}", `chooseFile`, `chooseFiles`, `clearFiles` "Clear", and `percent` "{percent}%". The upload's behaviour gains one sentence: before the script, its CSS stand-in still says "Choose file", so a translated label changes the button's width when the element is defined.
- **Proof:** no provider: identical text and the same "40%". Under a table: translated, red before.
- **Depends on:** L-217, L-218.

**L-222 Blocks and toast**
- **Folder:** `kit/`.
- **Files:**
  - `kit/blocks/command/`, `kit/blocks/index/`
  - `kit/core/toast.js`, `kit/patterns/toast/toast.manifest.ts`
  - `block-command.test.js`, `block-index.test.js`, `pattern-toast.test.js`
- **Contract:**
  - Command block: `noResults` "No results".
  - Index block: `shownCount` "{count} shown" and `allShown` "All shown".
  - Toast: `dismiss` "Dismiss", read through `phraseAt` on the toast region. An explicit `dismiss` option still wins.
- **Proof:** no provider: today's text. Under a table: translated, red before.
- **Depends on:** L-217, L-218.

**L-223 Validation messages, base controls**
- **Folder:** `kit/`.
- **Files:**
  - `kit/core/form.js`, `kit/components/text-field/`, `input/`, `number/`, `toggle/`
  - every form-control manifest that inherits a phrase, because phrases, like props, list inherited ones too
  - `input.test.js`, `number.test.js`, `textarea.test.js`, `checkbox.test.js`
- **Contract:** phrases `fillIn`, `tooShort` "…{min}…{count}…", `tooLong`, `emailMismatch`, `urlMismatch`, `patternMismatch`, `numberBad`, `numberUnder` "{min}", `numberOver`, `turnOn`. `UIFormElement` publishes again when the locale changes.
- **Proof:**
  - No provider: `validationMessage` is exactly today's.
  - Under a table: translated, red before.
  - Changing the table while the field is invalid updates `validationMessage`, red before.
- **Depends on:** L-219, L-221, L-222 and L-216, which share manifests or the button folder.

**L-224 Validation messages, list and date controls**
- **Folder:** `kit/`.
- **Files:**
  - `listbox/`, `combobox/`, `otp/`, `checkbox-group/`, `upload/`, `date-picker/`
  - their tests
- **Contract:** phrases `selectItem`, `otpShort`, `chooseOne`, `chooseAtLeast`, `chooseAtMost`, `fileMissing`, `filesMissing`, `timeBad` "{form}", `dateTimeBad`, `dateBad`, `timeUnder`, `timeOver`, `dateUnder`, `dateOver`, and `amOrPm` "{am} or {pm}", which replaces the English "or" written into `formOf`.
- **Proof:** as L-223, plus the `en` and `ko` 12-hour messages being byte-identical with no provider.
- **Depends on:** L-223.

**L-225 Clock and week start (blocked on Q46)**
- **Files:** `calendar/`, `date-picker/`, their tests.
- **Contract:** under (a), the clock uses the provider's `hourCycle` before the locale's. The week start is the `week-start` attribute, then the provider's `weekStart`, then 1.
- **Proof:**
  - No provider: "9:30 PM" under `en` and Monday first, as today.
  - `hourCycle: 'h23'` gives "21:30", red before.
  - `weekStart: 0` puts Sunday first, and the attribute still wins.
- **Depends on:** L-219, L-224.

**L-226 A `<ui-locale>` element (only if Q45 is b)**
- The full cost of a new component: a component folder, the registry, a demo element, `kit/test/index.html`, the geometry, headless and pre-upgrade lines, and `provides: ["LocaleContext"]`. It also needs a markup way to give word tables. Its design waits for the answer.

## Running order

- **Can run together:**
  - L-217 and L-218.
  - Then L-219, L-220, L-221 and L-222: their scopes do not overlap.
- **Must run alone, in this order:** L-223, L-224, L-225.
- L-208 (queued) shares files with L-217 and L-218, so it runs before or after them, never at the same time.

## Breaking for a page

- **`lang=""` under `<html lang="de">`.** The calendar used to fall back to the document's language there; with `langOf` it reads the browser's. The date picker already does this. It is the only change to output with no provider.
- **The catalog.** `catalog.json` gains a `phrases` key, which adds to the schema without breaking it.
- **The upload button.** Once a page translates it, the button's width changes when the element is defined; the pre-upgrade cases run with no provider, so they stay green.

## Risks

- **Message republishing.** `publish()` runs from `changed()`, not from an effect. If the effect added in L-223 does not read the locale, a change of tables will not update messages.
- **Naming created parts.** A created part named by an effect instead of `static parts` must be named in the same task, or the conformance gate's name lines can catch it unnamed.
- **Inherited phrases.** Merging phrases down the chain puts `fillIn` in the button's and slider's manifests, though they override `problem()`. That is why L-223 touches every form-control manifest and has to wait for L-216.
- **Known gaps in `docs/STATE.md`:**
  - "Dates … the month controls and the popup's name are in English" closes with L-219.
  - "validation messages in English only" (accepted with D22) closes with L-223 and L-224.
  - The RTL line under "Not verified" is untouched, since direction stays `:dir()`.
  - No real screen reader has heard a translated name (see "Screen readers" under "Not verified").
- **Records for the orchestrator after the batch:** a decision entry amending D22's accepted loss, and the next news entry in `site/news.mjs`.

Files I read: `/Users/kimba/Projects/affine-ui/kit/core/context.js`, `/Users/kimba/Projects/affine-ui/kit/core/element.js`, `/Users/kimba/Projects/affine-ui/kit/core/form.js`, `/Users/kimba/Projects/affine-ui/kit/manifest.ts`, `/Users/kimba/Projects/affine-ui/scripts/lib.mjs` (lines 555-575), `/Users/kimba/Projects/affine-ui/scripts/check.mjs` (lines 4770-4800), `/Users/kimba/Projects/affine-ui/kit/components/calendar/calendar.js`, `/Users/kimba/Projects/affine-ui/kit/components/date-picker/date-picker.js`, `/Users/kimba/Projects/affine-ui/kit/components/upload/upload.css`, `/Users/kimba/Projects/affine-ui/docs/loops/stack/queue.json`.
