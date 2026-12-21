# The locale context: the plan

Status: record.

Superseded by the re-plan at the end of this file ("The re-plan"), written after D127.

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


## The re-plan (2026-12-08, after D127)

Its question ids (Q48 to Q50) are the planner's; the answers are in docs/decisions.md.

I've re-planned the locale goal as 14 stack layers, P1 to P14, written under defaults for three questions only you can answer. Only the format layers (P11 to P13) wait on those answers; P1 to P10 can start as soon as L-222 and L-208 have landed.

**GOAL** Give the kit one locale for its own words, clock, week start and the text of `ui-number` and `ui-date-picker`. A page provides it with `provideLocale()` or a `<ui-locale>` element. A page that provides nothing sees exactly what it sees today.

## Design

- **Where the locale lives.** The language is always the nearest `lang`. The locale is held in `LocaleContext`, a new file `kit/core/locale.js` built on `kit/core/context.js`. A provider inside another one adds to it, language by language and key by key.
- **Words (phrases).** Each class declares `static phrases`: a key and its English default. Bases' phrases are inherited the way props are. An element reads one with `this.phrase(key, params)`, which re-runs when the locale changes. The kit ships English only.
- **Plurals.** A table entry may be a plain string, an object keyed by plural category, or (from a script only) a function. This lets tables written in markup handle plurals.
- **Number and date text.** `ui-number` and `ui-date-picker` use the existing `textFor`/`valueFor` pair (D87) to show the text in the locale's form and to read what a person types in it.
  - The text is built by swapping in the locale's separators, order and minus sign, read from Intl's `formatToParts`, never by `Intl.format`. That way `valueFor(textFor(v)) === v` holds by construction: "1.50" stays "1.50", nothing is rounded, and nothing switches to exponent form.
  - The value stays canonical (an ISO date or time, or a decimal string), and so do the form value, `beforechange`, `input` and what the agent bridge reads.
  - An agent sets the value, never the text. `kit/core/change.js` does not change: reasons and sources stay as they are, only `detail.value` is now canonical where the text differs.
- **`<ui-locale>`.** It is `display: contents`. Its word table is a child `<script type="application/json" data-part="phrases">`; the formats are attributes.
  - Why a script child and not an attribute:
    - JSON with double quotes needs no escaping inside a script, where in an attribute agents often get the escaping wrong.
    - The validator can parse it and check every key and placeholder against the catalog.
    - The site puts every page inside a `<template>`, where the script is inert.
  - Sanitizers remove it, but they also remove `ui-*` tags, so that does not decide between the two.
  - A2UI maps properties, not children, so L-208's adapter would have to add the element around its output. That is not planned here.

## Questions (only you can answer; each blocks P11 to P13 only)

- **Q48: what turns on locale text for numbers and dates.**
  - (a) The nearest `lang`, always. This breaks every page: en-US date pickers show 12/8/2026, `de` numbers show 2,5, and every ISO placeholder and example becomes wrong. A page with no `lang` follows the browser.
  - **(b) Default:** turned on by the locale: `numbers: "locale"` and `dates: "locale"` in `provideLocale`, or the same attributes on `<ui-locale>`. Off unless set, so nothing changes for a page that sets none. Time mode keeps following `lang` (D87).
  - (c) A prop on each control.
- **Q49: grouping, and a typed "." in a comma locale.**
  - **(a) Default:** grouping is never shown, and a text with a group sign is not read (badInput). The canonical "." is read as a decimal point in every locale, as every clock reads ISO hh:mm. The cost: under `de`, "1.234" is 1.234, not 1234.
  - (b) Grouping is shown and read ("1.234,5"). Then "1.500" is 1500 but "1.5" is still 1.5.
  - (c) Strict: a "." in a comma locale is badInput. That makes the field judge its text as well as its value, and republish validity on every text change: more machinery in the base.
- **Q50: what a write accepts.**
  - **(a1) Default:** the property, the `value` attribute, `setValue()` and the agent take the canonical form only for numbers and dates. Locale text written there is kept as it is and is invalid. Time keeps D87's leniency ("9:30 PM" is still accepted).
  - (a2) The same, and time too. This breaks a page that writes "9:30 PM".
  - (b) Every write is read the way typing is. Simpler, but an agent's "08/12/2026" silently becomes a date whose meaning depends on the locale.

Choices I made without asking (say if you object):
- Latin digits in typed text, as the clock already does (D87).
- Datetime follows the locale too (date, Intl's own joining text, then the locale's clock). This lifts D87's "not in this version"; P13 can be dropped.
- A `lang` change after connect is not followed, as today; a provider change is.
- The names `numbers`, `dates`, `hour-cycle`, `week-start` and their values. `"inherit"` means "no change from the provider above".

## Steps (stack layers in order; each test is red before its layer)

**P1: Core: the locale context and phrases**
- **Folder:** `kit/`.
- **Files:** new `kit/core/locale.js`, `kit/core/element.js`, new `kit/test/locale-core.test.js`, `kit/test/suite.js`.
- **Contract:** no manifest. `locale.js` exports:
  - `LocaleContext`.
  - `provideLocale(el, value|signal, until)`, which merges over the provider above.
  - `langOf(node)`.
  - `localeAt(node)`: a one-time read of the merged value with the defaults.
  - `phraseAt(node, key, params, defaults)`.
- **The value:** `{ phrases?: { [lang|"*"]: { [key]: string | {zero?,one?,two?,few?,many?,other} | (params, lang) => string } }, hourCycle?: "locale"|"h12"|"h23", weekStart?: 0..6, numbers?: "plain"|"locale", dates?: "iso"|"locale" }`.
- **Defaults when nothing provides:** `locale`, 1, `plain`, `iso`.
- **Lookup order:** the exact tag, then the tag with subtags dropped, then `"*"`, then the class default. A plural object is picked by `Intl.PluralRules(lang)` on the phrase's `plural` param, falling back to `other`.
- **`element.js`:** `static phrases = {}`, merged down the class chain; `phrase(key, params)`; and a `locale` getter that consumes on first use (owned after connect, D126). An unknown key throws.
- **Proof** (`locale-core.test.js`):
  - default text with no provider;
  - `fr` and `fr-CA` read the `fr` table, an `en` island reads the default, `"*"` applies to any language;
  - nested providers merge key by key, and nested format fields override;
  - a plural object picks `one` and `other` under `en` and `few` under `pl`;
  - a function entry receives the params and the language;
  - a provider connected after its consumer is picked up;
  - an effect rewrites its phrase on a live change;
  - an unknown key throws;
  - `localeAt` gives the defaults with no provider.
- **Depends on:** L-222 (`suite.js`). Not active together with L-208.

**P2: Schema and catalog**
- **Folder:** `scripts/`.
- **Files:** `kit/manifest.ts`, `scripts/lib.mjs`, `scripts/check.mjs`, `docs/vocabulary.json` (adds the terms "phrase" and "locale"). Also L-208's JSON Schema generator, if it has landed.
- **Contract:**
  - `Phrase = { key; default; params?: string[]; plural?: string; note? }`, and an optional `phrases` field on the Component, Layer and Pattern manifests.
  - `OPTIONAL_CONTEXTS = ['LocaleContext']`: once `ui-locale` provides it, the catalog's `needs` and its "Sits under" lines must still skip it.
  - `catalog.json`: `phrases` on each item, plus one top-level key table. L-208's prompt-sized index carries no phrases.
  - `catalog.md`: a "Reads the page's locale" line and a Phrases line per item.
- **Proof:**
  - Fixtures, each red before: a consumer of `LocaleContext` prints no "Sits under"; a `{x}` not listed in `params` fails; a param never used fails; a `plural` param not in `params` fails; one key with two defaults fails; `phrases` without `LocaleContext` in `consumes` fails.
  - The live line becomes "props, defaults and phrases match": `ctor.phrases` against the manifest.
  - Catalog entries with no phrases are byte for byte unchanged.
- **Depends on:** L-208 (`lib.mjs`, `check.mjs`, its schemas). P1 and P2 can be gated together.

**P3: Calendar and date picker names**
- **Files:** `kit/components/calendar/`, `kit/components/date-picker/`, `calendar.test.js`, `date-picker.test.js`.
- **Contract:**
  - Calendar: `consumes: ["LocaleContext"]`; phrases `previousMonth` "Previous month" and `nextMonth` "Next month".
    - The two `aria-label` attributes leave `static parts` and are written by an effect, only over the kit's own last write.
    - Language through `langOf`.
    - The behaviour sentence "named in English" is replaced.
  - Date picker: `consumes`; phrase `chooseDate` "Choose date".
- **Proof:**
  - With no provider: today's names, and the existing `lang` keymap rows unchanged.
  - Under a `fr` table: French names.
  - A live change of the table updates them.
  - An author's own `aria-label` and own part are kept.
- **Depends on:** P1, P2.

**P4: `<ui-locale>`, phrases only**
- **Files:**
  - new `kit/components/locale/` (`locale.js`, `locale.define.js`, `locale.css`, `locale.manifest.ts`);
  - `kit/components/registry.ts` (after the a2ui section);
  - `kit/test/index.html` (its CSS link);
  - `demo/index.html`: a Locale section with a Recent builds card, removing the oldest;
  - new `kit/test/locale.test.js`, `kit/test/suite.js`;
  - `scripts/validate.mjs` (two rules);
  - `kit/test/preupgrade/locale.js` only if an example moves.
- **CSS:** `@layer kit { ui-locale { display: contents } ui-locale[hidden] { display: none !important } }`, with no token block (as `ui-tier`).
- **Manifest:**
  - **Identity:** id `locale`, tag `ui-locale`, class `UILocale`, base `UIElement`, kinds `["page"]`, status `experimental`.
  - **summary:** "A scope that gives the kit's own words, in the page's languages, to every element inside it."
  - **use:** "Wrap a page, or part of one, written as markup (an agent's output, an A2UI surface) to give the kit's words in its language; a script page may call provideLocale instead."
  - **props:** none in P4. P10, P11 and P12 add them.
  - **children:**
    - `{part:"", by:"author", what:"The page or part of it", count:"many"}`;
    - `{part:"phrases", by:"author", what:"<script type=\"application/json\">: one object keyed by language tag or \"*\", each mapping a phrase key to text with {param} holes, or to an object keyed by plural category", accepts:["text"], count:"optional", order:"first"}`.
  - **effects:** `[{on:"*", does:"Gives every element inside it its phrases, over any locale provided above, per language and per key"}]`.
  - **events, states:** none.
  - **provides / consumes:** `["LocaleContext"]` / `["LocaleContext"]`.
  - **tokens, colors, properties:** none.
  - **a11y:** `{role:null, name:"None.", keys:[]}`.
  - **example:** `<ui-locale lang="fr"><script type="application/json" data-part="phrases">{"fr":{"previousMonth":"Mois précédent","nextMonth":"Mois suivant","chooseDate":"Choisir une date"}}</script><ui-date-picker aria-label="Départ"></ui-date-picker></ui-locale>`.
  - **examples:** two nested `ui-locale`s, the inner table overriding one key.
  - **rules:**
    - `locale-phrases-json` (error): the phrases part is `type="application/json"`, parses, and maps language tags to objects of strings or plural objects.
    - `locale-not-between` (error): it may not sit between a kit element and its direct children or parts (`ui-select > ui-locale > ui-option`).
    - Advice: a key no manifest lists, or a placeholder the phrase has no param for.
  - **counterExamples:** one per error rule (a trailing comma; a locale inside a select).
  - **behaviour:**
    - The language is the nearest `lang`, never the element's own setting.
    - The table's text is followed when edited (a script or agent streaming it), settled when `settled` resolves.
    - A part that does not parse provides no phrases.
    - Markup tables hold strings only; no functions.
    - It draws no box.
- **Proof** (`locale.test.js`):
  - "geometry at 10, 14 and 22px": no client rects, and a child button's box equals the same button outside it;
  - the French names through the element;
  - nesting merges;
  - an edited script text updates the names;
  - bad JSON provides nothing;
  - plural selection from a markup table.
  - Validator fixtures for both rules. The demo's "holds an element" line goes green.
- **Depends on:** P3, L-208 (`validate.mjs`, `index.html`, `suite.js`).

**P5: Carousel names**
- **Files:** `kit/components/carousel/`, `carousel.test.js`.
- **Contract:** phrases `carouselRole`, `slideRole`, `slideLabel` "Slide {n}", `previousSlide`, `nextSlide`, `slidePicker`, with defaults copied verbatim from the source. The agent bridge's `items()` labels use `slideLabel`.
- **Proof:** today's text with no provider; translated under a table; a live change; an author's slide name kept.
- **Depends on:** P1, P2.

**P6: Combo box, upload and progress words**
- **Files:** `kit/components/combobox/`, `kit/components/upload/`, `kit/components/progress/`, and their three tests.
- **Contract:** `removeChip` "Remove {label}", `chooseFile`, `chooseFiles`, `clearFiles` "Clear", `percent` "{percent}%". The upload gains a behaviour sentence: its CSS stand-in still says "Choose file" before the script.
- **Proof:** identical text with no provider; translated under a table.
- **Depends on:** P1, P2.

**P7: Command block, index block, toast**
- **Files:** `kit/blocks/command/`, `kit/blocks/index/`, `kit/core/toast.js`, `kit/patterns/toast/toast.manifest.ts`, and their tests.
- **Contract:** `noResults`, `shownCount` "{count} shown" (plural `count`), `allShown`, `dismiss`. The toast reads through `phraseAt`; an explicit `dismiss` option still wins.
- **Proof:** today's text with no provider; translated under a table; a plural `shownCount`.
- **Depends on:** P1, P2, and L-225 (`kit/blocks/index`).

**P8: Validation messages, base controls**
- **Files:** `kit/core/form.js`, `kit/components/text-field/`, `input/`, `number/`, `toggle/`, and every manifest whose class reaches `UIFormElement` (button and slider included), and their tests.
- **Contract:** phrases `fillIn`, `tooShort` "{min}…{count}", `tooLong` "{max}…{count}", `emailMismatch`, `urlMismatch`, `patternMismatch`, `numberBad`, `numberUnder` "{min}", `numberOver` "{max}", `turnOn`. Each of these manifests gains `consumes: ["LocaleContext"]`. `UIFormElement` publishes again when the locale changes.
- **Proof:**
  - `validationMessage` is exactly today's with no provider.
  - Translated under a table.
  - A table change while the field is invalid updates `validationMessage` (red before: `publish()` runs only from `changed()`).
- **Depends on:** P3, P5, P6, L-223 (button).

**P9: Validation messages, list and date controls**
- **Files:** `listbox/`, `combobox/`, `otp/`, `checkbox-group/`, `upload/`, `date-picker/`, and their tests.
- **Contract:** `selectItem`, `otpShort`, `chooseOne`, `chooseAtLeast` "{min}", `chooseAtMost` "{max}", `fileMissing`, `filesMissing`, `timeBad` "{form}", `dateTimeBad` "{form}", `dateBad` "{form}", `timeUnder` / `timeOver` "{time}", `dateUnder` / `dateOver` "{date}", and `amOrPm` "{am} or {pm}" (replacing the English "or" in `formOf`). The `{form}` and `{date}` params exist now, so P11 to P13 do not reopen the schema.
- **Proof:** as P8, plus the en and ko 12-hour messages byte-identical with no provider.
- **Depends on:** P8.

**P10: Clock and week start**
- **Files:** `calendar/`, `date-picker/`, `locale/`, and their tests.
- **Contract:**
  - `ui-locale` gains:
    - `hourCycle` (enum `inherit`|`locale`|`h12`|`h23`, default `inherit`, attribute `hour-cycle`);
    - `weekStart` (enum `inherit`|`0`…`6`, default `inherit`, attribute `week-start`).
  - The clock is the provider's `hourCycle`, else the language's own (D87).
  - The calendar's week start is its own `week-start` attribute, else the provider's, else 1. The date picker passes on its own attribute only when present.
- **Proof:**
  - "9:30 PM" under `en` and Monday first, with no provider.
  - `h23` gives "21:30".
  - `weekStart: 0` puts Sunday first, and an element's own attribute wins.
  - The same through `<ui-locale hour-cycle="h23">`.
- **Depends on:** P9, P4.

**P11: Number text in the locale (blocked on Q48 to Q50)**
- **Files:** `kit/components/number/`, `kit/components/text-field/`, `kit/components/locale/`, `number.test.js`, `beforechange/number.js`, `input.test.js`, `locale.test.js`.
- **Contract:**
  - `ui-locale` gains `numbers` (enum `inherit`|`plain`|`locale`) and an example: `lang="de"` around `<ui-number value="2.5">`.
  - Number's `value` note: canonical decimal text. Under `numbers: "locale"` the box shows it with the language's decimal sign and minus, and reads text typed that way or in canonical form.
  - The text part gains `aria-valuetext` when the shown text differs from the value; `aria-valuenow` stays canonical.
  - The text: separators come from `Intl.NumberFormat(lang, {numberingSystem: "latn", useGrouping: false}).formatToParts(-1.5)`, bidi marks removed. `textFor` changes only values matching `^-?(\d+\.?\d*|\.\d+)$`; anything else shows as it is.
  - Message params are shown through `textFor`.
  - Base, `UITextElement`:
    - when the locale changes, the part shows `textFor(value)` again, unless it has focus; then it waits for focusout;
    - at focusout, text that means the value but is not its locale form is rewritten, firing nothing. This moves the date picker's own focusout rewrite into the base.
- **Proof:**
  - Under `de` with locale numbers:
    - "2.5" shows "2,5";
    - typing "3,75" gives value, `detail.value` and FormData "3.75";
    - ArrowUp shows "4,75";
    - "1.50" round-trips;
    - "0.1234567" is not rounded.
  - A U+2212 minus under `sv`.
  - An agent's `setValue("1.5")` shows "1,5"; `setValue("1,5")` is badInput (Q50 a1).
  - A live switch of the provider re-renders, except while focused.
  - `de` with no opt-in, and `input` and textarea: unchanged.
- **Depends on:** P10, P8, Q48 to Q50.

**P12: Date text in the locale (date mode)**
- **Files:** `date-picker/`, `locale/`, `date-picker.test.js`, `beforechange/date-picker.js`, `locale.test.js`.
- **Contract:**
  - `ui-locale` gains `dates` (`inherit`|`iso`|`locale`).
  - Date picker: phrases `formDay` "dd", `formMonth` "mm", `formYear` "yyyy"; the `value` note: ISO, with the text in the language's order and separators.
  - Order and separators come from `formatToParts` with `calendar: "gregory"`, `numberingSystem: "latn"`, `timeZone: "UTC"`. The year is always four digits; day and month are padded as the language pads them. Parsing takes one or two digits, a trailing separator is optional, bidi marks are removed, and ISO is always read.
  - `changed()` and `setValue()` read writes as locale text in time mode only (Q50 a1).
  - The calendar part still gets ISO.
- **Proof:**
  - en-US "12/8/2026", en-GB "08/12/2026", `de` "8.12.2026", ko with its trailing period, ar and he bidi marks, fa and th staying Gregorian.
  - Typing "24.12.2026" gives "2026-12-24"; "31.02.2026" is badInput, the text kept.
  - Choosing a day writes ISO and shows locale text.
  - Messages read "dd.mm.yyyy".
  - Unchanged with no opt-in.
- **Depends on:** P11, Q48 and Q50.

**P13: Datetime text in the locale**
- **Files:** `date-picker/`, its test.
- **Contract:** under `dates: "locale"`, the text is the date text, Intl's own joining text, then the clock's time. "T" is also read. The behaviour sentence "Not in this version: a 12-hour clock in datetime" is amended.
- **Proof:** en "12/8/2026, 9:30 PM" gives "2026-12-08T21:30"; choosing a day keeps the time; unchanged with no opt-in.
- **Depends on:** P12. It can be dropped.

**P14: Guide**
- **Files:** `kit/CLAUDE.md`, at its budget: merge one line saying that text the kit writes is a phrase, written in an effect over its own last write only, and that locale text goes through `textFor` and `valueFor`.
- **Proof:** the budget and path check lines pass.
- **Depends on:** P13, L-208, L-222.

## PARALLEL
- P1 and P2 together, once L-222 and L-208 are done.
- Then P3, P5, P6 and P7 together; P7 also waits for L-225.
- P4 can run with P5, P6 and P7 once P3 is done.
- Everything from P8 to P14 runs alone and in order.

## Breaking for a page
- **No opt-in:** only `lang=""` under `<html lang="de">`, where the calendar now uses the browser's language as the date picker already does. `catalog.json` gains `phrases`, an addition.
- **With opt-in:**
  - The date picker's value is ISO while the text is local; today the manifest says "the value is the text".
  - A page that reads the part's `textContent` sees locale text.
  - `aria-valuetext` appears.
  - Datetime shows the 12-hour clock where the locale uses it.
  - Text a page or agent writes in locale form (number or date) is invalid.
- **Under Q48 (a):** every page with a date picker breaks.
- The P8 manifests gain `consumes: LocaleContext`, which no longer prints "Sits under".

## RISKS
- **Round-trip invariant:** a non-canonical write such as `el.value = "1,5"` under (a1) breaks `valueFor(textFor(v)) === v` for that value. `#sync` then rewrites the same text, which does no harm, but the base's header must restate the rule.
- **Missed re-render:** `#sync` skips when the part's text already reads as the value, so a locale switch from "2.5" to `de` would not re-render without the base change in P11.
- **Validator:** `scripts/validate.mjs` may not like a `<script>` inside a kit element.
- **Before the script:** P4's and P11's examples may move under the pre-upgrade line, since the text changes at define.
  - `ui-number` is a flex box, so it should hold its width.
- **Breadth of P8:** it touches every form-control manifest, so it cannot share a batch with anything else.
- **Site:** it may print `consumes` or not print `phrases`; it needs a look.
- **Gaps this closes in `docs/STATE.md`:** "the month controls and the popup's name are in English" (P3) and D22's "validation messages in English only" (P8, P9).
- **Untouched:** RTL stays `:dir()`. No screen reader has heard a translated name or an `aria-valuetext`.
- **For you after the batch:** register Q48 to Q50, a decision entry amending D22 and D87, and the next news entry.

Files read: `/Users/kimba/Projects/affine-ui/docs/loops/locale/plan.md`, `/Users/kimba/Projects/affine-ui/docs/decisions.md` (D124 to D129), `/Users/kimba/Projects/affine-ui/kit/components/number/number.js`, `/Users/kimba/Projects/affine-ui/kit/components/date-picker/date-picker.js`, `/Users/kimba/Projects/affine-ui/kit/components/text-field/text-field.js`, `/Users/kimba/Projects/affine-ui/kit/core/context.js`, `/Users/kimba/Projects/affine-ui/kit/core/change.js`, `/Users/kimba/Projects/affine-ui/kit/manifest.ts`, `/Users/kimba/Projects/affine-ui/kit/components/tier/tier.manifest.ts`, `/Users/kimba/Projects/affine-ui/docs/loops/stack/queue.json`, `/Users/kimba/Projects/affine-ui/docs/loops/stack/L-208-agent-facing-packages-a-prompt-sized-ind/brief.md`
