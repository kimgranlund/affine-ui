# parity-rest: the result

The lane of 2026-11-23 that closes what parity with Aria UI's list (D32, `docs/loops/parity/plan.md`) left: an audit of the 58 entries against the registries, `ui-spinner`, the alert dialog's proof, L15's second half (an `avoid` resolves to a choice that holds both tags; the `avoid` entries of the new manifests; `ui-otp` in the `number` choice), and the feature gaps the plan sends to "Known gaps".

## 1. The audit

Read from `kit/components/registry.ts`, `kit/recipes/registry.ts`, `kit/blocks/registry.ts`, `kit/shells/registry.ts` and the manifests on this branch, not from `docs/STATE.md`. 58 rows: 15 exist, 23 new components, 14 recipes, 2 blocks, 1 shell part, 2 not needed, 1 blocked.

| # | Aria UI entry | Here | State |
|---|---|---|---|
| 1 | button | `ui-button` | built |
| 2 | button-group | `ui-join` | built (a `ui-select`, `ui-number` or `ui-textarea` in it keeps its own corners, "Known gaps") |
| 3 | card | `ui-card` | built |
| 4 | checkbox | `ui-checkbox` | built, with a named feature gap: no indeterminate (mixed) state |
| 5 | input | `ui-input` | built |
| 6 | input-group | `ui-input`'s affix, kbd and switch parts, and `ui-join` | built |
| 7 | label | `ui-field` | built |
| 8 | radio | `ui-radio-group` with `ui-radio` | built |
| 9 | select | `ui-select` with `ui-option` | built, with a named feature gap: no multiple (the plan's words: "no multiple, no submenus"; the manifest has neither) |
| 10 | slider | `ui-slider` | built, with named feature gaps: one thumb (its manifest's one `thumb` part), horizontal only (no orientation prop), not mirrored in RTL (STATE, "Settled"; the manifest does not say so) |
| 11 | spinbutton | `ui-number` | built |
| 12 | switch | `ui-switch` | built |
| 13 | textarea | `ui-textarea` | built |
| 14 | toggle | `ui-button` with `aria-pressed` (its manifest's behaviour and `--button-pressed-bg`) | built |
| 15 | dialog | the dialog recipe, `dialog.dialog` with `openDialog` (D29) | built |
| 16 | accordion | `ui-accordion` | built, with a named feature gap: no arrow keys between summaries (Tab moves between them) |
| 17 | avatar | `ui-avatar` | built |
| 18 | calendar | `ui-calendar` | built |
| 19 | carousel | `ui-carousel` | built, with a named feature gap: no rotation control (no play or pause); `carousel-fix` is its own lane, and STATE lists three faults of behaviour from its review |
| 20 | combobox | `ui-combobox` | built, with a named feature gap: no multi-select and no inline completion (per Q15 in STATE; its manifest does not say so) |
| 21 | context-menu | `ui-context-menu` | built |
| 22 | datepicker | `ui-date-picker` | built, with a named feature gap: no date range (deferred by the plan) and no trigger button |
| 23 | disclosure | `ui-disclosure` | built |
| 24 | dropdown-menu | `ui-menu` with `ui-menu-item` | built (a submenu opens on a click or a key, never on hover) |
| 25 | grid | `ui-grid` | built (no colspan, selection or sort, Q15) |
| 26 | hover-card | `ui-hover-card` | built, with a named feature gap: no open or close delay |
| 27 | input-otp | `ui-otp` | built, with named feature gaps: no digit filter, no auto-advance and no auto-submit; no SMS autofill, a loss D22 accepts |
| 28 | listbox | `ui-listbox` | built |
| 29 | menubar | `ui-menubar` | built (not mirrored in RTL) |
| 30 | popover | `ui-popover` | built |
| 31 | progress | `ui-progress` | built |
| 32 | spinner | `ui-spinner` | **built in this lane**, with its period an interim input (Picks) |
| 33 | splitter | `ui-splitter` | built, with a named feature gap: no Enter to collapse a pane |
| 34 | tabs | `ui-tabs`, `ui-tab`, `ui-tab-panel` | built, with named feature gaps: no manual activation (a focused tab is selected) and no Delete key |
| 35 | toggle-group | `ui-toggle-group` | built |
| 36 | tooltip | `ui-tooltip` | built (no delay: a timing input of the register) |
| 37 | treegrid | `ui-treegrid` | built |
| 38 | treeview | `ui-tree` with `ui-tree-item` | built |
| 39 | alert-dialog | the dialog recipe's example "Alert dialog": `role="alertdialog"`, `aria-describedby`, `autofocus` on Cancel | built before this lane; **its focus proof added in this lane** (section 4) |
| 40 | drawer | `dialog.drawer` | built, to content width (the width is one of the register's popup widths) |
| 41 | form | `form` recipe | built |
| 42 | empty | `empty` recipe | built |
| 43 | table | `table.table` | built |
| 44 | badge | `span.badge` | built (neutral, `data-tone="accent"` and `"bad"` only: status colours wait for the register) |
| 45 | kbd | `kbd.kbd` | built |
| 46 | separator | `hr.separator` | built |
| 47 | skeleton | `skeleton` recipe | built, still: no shimmer (a timing input) |
| 48 | alert | `alert` recipe | built (`data-tone="bad"` only: success, warning and info wait for the register) |
| 49 | breadcrumb | `breadcrumb` recipe | built |
| 50 | pagination | `pagination` recipe | built |
| 51 | item | `item` recipe | built |
| 52 | toast | `toast` recipe with `kit/core/toast.js` | built (no duration unless given: a timing input) |
| 53 | command | `block-command` | built |
| 54 | navigation-menu | `block-nav-menu` | built |
| 55 | sidebar | `shell-app-sidebar`, the App Shell's private part | built: docked, or a rail by the shell's width (the clamp of D33); no toggle to collapse it by hand |
| 56 | aspect-ratio | none | not needed: CSS `aspect-ratio` on any element does it |
| 57 | scroll-area | none | not needed: native scrolling is accessible; custom scrollbars would be script redoing the platform |
| 58 | upload | none | **not built: blocked on the user** (the register's item 5: a native `<input type="file">` is an exception to D22, and the kit would make network requests). Not built here, by the brief |

15 + 23 + 14 + 2 + 1 + 2 + 1 = 58. With `ui-spinner`, every entry that does not wait on the user stands for something in a registry.

## 2. What was built

- **`ui-spinner`** (`kit/components/spinner/`: class, define file, stylesheet with its `/* tokens */` block, manifest; `kit/test/spinner.test.js`; registry section `parity-rest`; its CSS in `kit/test/index.html`; `'spinner'` in `kit/test/suite.js`; a reach case in `kit/test/cases.js`; one line on the demo, in the "Avatars and progress" card, with its link and define import).
  - A slot-square box, as an icon's (`--slot`), with a ring centred in it: the mark of `size` across (sm `--mark-sm`, md `--mark-md`, lg `--mark`, the default) and its range track thick (`--range-track-sm`, `-md`, `--range-track`), in the track colour with the quarter at the block start in the accent.
  - The ring is the element's `::before`: a conic ground cut to a ring by a radial mask. The box never moves; only the ring turns, one turn per `--spinner-turn-duration` (1s), linear, forever. Under `prefers-reduced-motion: reduce` it holds still.
  - Role `progressbar` through ElementInternals with no value (indeterminate); kinds `part`; rule `needs-name` with a counter-example; no focus, no keys, no change key (so no keymap and no `beforechange` file, which the schema does not ask of a non-interactive role).
  - No `CIRCLE_NOTCH` glyph: the plan's wave 0 named it, but it is not in `kit/components/icon/marks.js` and no permitted file holds its path, so the ring is CSS only from existing tokens.
- **A check line**, `<engine>: ui-spinner: its ring turns, and holds still under prefers-reduced-motion` (`scripts/check.mjs`, beside the switch's), run whenever `spinner` is named, so `--only spinner` runs it too.
- **`snapshot()` in `kit/test/cases.js`** reads an infinite animation paused at its start (`a.pause(); a.currentTime = 0`): `finish()` throws for one, so before this the reach lines read the ring at whatever frame they came to, and every spinner case "did not hold still".
- **The alert dialog's proof**: `recipe dialog, the alert dialog: autofocus on the safe action puts focus there on open, even when the destructive one comes first; Escape resolves ""` in `kit/test/recipe-dialog.test.js`. The recipe was already there; nothing in the recipe changed. Escape is the native modal's, as the plan says nothing else.
- **L15, the resolver** (`schemaProblems` in `scripts/check.mjs`): an `avoid` stands when any choice that holds its `instead` also has an option for the manifest's tag; before, it took the first choice that holds the `instead`. With one candidate the old message is kept word for word; with several it names them all. `kit/manifest.ts` (line 120) and the header of `kit/choices.ts` already said this, so neither changed.
- **L15, the `avoid` entries** the plan lists, one per new manifest, each `instead` the `use` of an option, word for word: `ui-menu` → `ui-select` (menu-or-select), `ui-combobox` → `ui-select` (type-or-pick), `ui-listbox` → `ui-select` (list-in-view), `ui-toggle-group` → `ui-radio-group` (few-in-view), `ui-tabs` → `ui-radio-group` (few-in-view), `ui-tooltip` → `ui-button aria-label="…"` (icon-words). Five of the six could not be written before the resolver changed.
- **`ui-otp` and the `number` choice** (`kit/choices.ts`): a new option "A short code the person copies from a message: a verification code, a PIN" → `ui-otp` (the words of otp's `use`); `ui-input`'s option no longer names "a code" ("a phone number, a card number, an account number"); the question reads "The person enters digits. What are they?", since "Is it a quantity?" no longer fits three options. `ui-input`'s `use` drops "a code" too, and it gains an `avoid` → `ui-otp`. The otp folder is not touched (demo-fix's lane edits it), so `ui-otp` still has no `avoid` of its own.

## 3. Picks (beyond the plan's words; none confirmed by the user)

- **The spinner's period is 1s a turn**, linear. The plan keeps the spinner's period for the user ("For the register", item 2) and names no interim value. It is named once, as `--spinner-turn-duration` in the spinner's token block, with its reason in the manifest's note. 1s is not derived from anything: it is a round value that is easy to replace.
- **Under reduced motion the ring holds still** (no animation, the accent quarter at the block start), not a slower turn. It is the same reading as `ui-progress`'s indeterminate state, which shows no motion.
- **Role `progressbar` with no value**, not `status`. It is the same semantics as an indeterminate `ui-progress` and needs a name the same way. A `status` live region announces changes to its content, and a spinner has none. An author's own `role` attribute wins.
- **Kind `part`**, as `ui-progress` and `ui-avatar` have. So a `ui-button` does not accept a spinner, which is `advice`, not an error, because the spinner is not interactive. A spinner inside a button is not shown in any example (see section 6).
- **Sizes sm, md and lg, lg the default**, as the checkbox's (D35). The box stays one slot square at every size.
- **The ring is a mask, not a border.** The engines snap a border to whole pixels (1.33px read as 1px at 10px text), and the range track is a fraction at most sizes. No `--spinner-radius`: the mask is a circle to the closest side.
- **The conic ground starts at −45deg**, so the accent quarter is centred on the block start.
- **The keyframes are named `ui-spinner-turn`**, the kit's first `@keyframes`, inside `@layer kit`.
- **`snapshot()` reads an infinite animation at time 0.** This is a change to shared test code that every reach case goes through. It touches only an animation whose `finish()` throws, and today that is only the spinner's.
- **The reach case "extra · sm at 16px"** for the spinner follows the slider's precedent: at the 17px host the small track is the 3px sentinel itself.
- **The demo:** one line in the existing "Avatars and progress" card. The section's lead sentence and "Recent builds" were not changed, so as to keep the merge with demo-fix clean (demo/CLAUDE.md asks for a new card first in "Recent builds").
- **The `avoid` sentences**, including the `why` of each. Tooltip: "a touch screen never shows it on hover". The number choice's new wording and its third option "an account number".
- **The several-choices message**: "no choice that holds X (a, b, …) has an option for <tag>".
- **`ui-input`, a stable manifest, changed**: its `use` drops "a code" ("or an identifier made of digits (a phone number, a card number)") and it gains an `avoid` → `ui-otp`. This is beyond L15's "the new manifests", done so that the corrected choice is named by a manifest.
- **A new browser line in `check.mjs`**, the spinner's reduced-motion line. It runs when `spinner` is named, so in a partial run too, unlike the switch's, which runs only in the full check.

## 4. Proofs, red then green

Each one: the guarded line removed or the old code put back, the named line run, then restored and green again. Runs are `node scripts/check.mjs --only <id>`, or `npm run check:static` for the static lines.

| Guard | Mutation | Red (engines) | Restored |
|---|---|---|---|
| Reduced motion (`spinner.css`, `@media (prefers-reduced-motion: reduce)`) | rule deleted | `ui-spinner: its ring turns, and holds still under prefers-reduced-motion`: FAIL in chromium, firefox, webkit | pass in all three |
| `snapshot()` pauses an infinite animation | old `catch {}` put back | `each case reaches its state and holds still` ("ui-spinner: default did not hold still", and every other case), and both "every listed property…" lines: FAIL in all three | pass |
| The reach case "extra · sm at 16px" | before it existed | "no case's computed style or box changed when --spinner-sm-ring-width … was set", and its ancestor twin: FAIL in all three | pass |
| The ring as a mask, not a border | the first build drew a border | `ui-spinner geometry at 10, 14 and 22px`: "10px a: the ring's top is --range-track thick: expected 1.328125, got 1": FAIL in all three | pass |
| The resolver: any choice holding both | the fixture "an avoid whose instead is in two choices, the second with its tag" (ui-tooltip on the button fixture) written first | "the choice over-the-page has no option for ui-button" (static) | pass |
| The resolver, again, on the real manifests | first-match `find` put back after the six `avoid` entries | `kit/menu`, `kit/tabs`, `kit/listbox`, `kit/combobox`, `kit/toggle-group`: "the choice one-of has no option for ui-…", and the fixture line | pass |
| Several candidates, none with the tag | fault row `ui-select` on the button fixture | the fixture line requires "no choice that holds ui-select (one-of, menu-or-select, type-or-pick, list-in-view) has an option for ui-button" | pass |
| `ui-otp` in the `number` choice | `ui-input`'s `avoid` → `ui-otp` written first | `kit/input: the manifest holds to the schema`: `instead "ui-otp" is the use of no option in kit/choices.ts` | pass |
| The alert dialog's `autofocus` | `autofocus` taken off Cancel in the new test | "focus on Cancel, not on Delete: expected [true,"alertdialog","no"], got [true,"alertdialog","ok"]": FAIL in all three | pass |

## 5. The feature gaps the plan sends to "Known gaps"

None of them is in `docs/STATE.md`'s "Known gaps". The slider's RTL is only under "Settled" (confirmed by the user as a D22 pick), and nowhere as a gap of parity. Sentence to add to "Known gaps":

- "Parity's feature gaps, by the plan not built (parity is the list, not every feature): `ui-checkbox` has no indeterminate (mixed) state; `ui-select` has no multiple selection and no submenus; `ui-slider` has one thumb (no range), is horizontal only and is not mirrored in RTL; `ui-combobox` has no multi-select or inline completion; `ui-date-picker` takes no range; the App Shell's sidebar becomes a rail by width only, with no control to collapse it."

## 6. Not done, and what it waits on

- **Upload**: the user's (register item 5: a D22 exception, and network requests). Not built.
- **Timing inputs** (register item 2): the spinner's period (1s here, interim), the tooltip and hover-card delays (none), the toast's duration (none unless given), the motion of an indeterminate progress bar and a skeleton (none).
- **Popup widths** (item 1), **status colours** (item 3: success, warning and info for alert, badge and toast), **new kinds** (item 4: `overlay`, `status`). With a `status` kind, or the `icon` kind, a button could accept a spinner. Today `<ui-button><ui-spinner …>` gets `accepts` advice.
- The "For the register" list has not been put to the user: STATE "Next" item 3 says to ask before `ui-spinner`. This lane built it on an interim period, as the brief said, and that period is a pick to confirm.
- `ui-otp` has no `avoid` of its own (the otp folder belongs to demo-fix): `{ when: "An identifier the person reads off a card or a form, a phone or card number", instead: "ui-input", why: "…" }` would now resolve through `number`.
- Choices with no `avoid` naming them yet (beyond the plan's six): `sections` (disclosure, accordion, tabs), `one-at-a-time` (carousel), `over-the-page` (tooltip, hover card, popover), `rows` (grid, treegrid, tree), `date`. Each can now be named.
The gate's full check: 6,459 passes (Chromium 2,035, Firefox 2,034, WebKit 2,034), 0 FAIL, 0 skip, 0 stale.
- The demo's "Recent builds" card for the spinner, left to keep the merge with demo-fix clean.

## 7. Found, not fixed

- **No check reads a component stylesheet's selectors.** The rule "every selector starting at the tag" (`kit/CLAUDE.md`, CSS) is held for layer stylesheets only (`layerSheetProblems`, `scripts/check.mjs` line 405). The spinner's `@keyframes ui-spinner-turn { to {…} }` passed: `cssRules` reads `to` as a selector, and nothing judges it. A recipe or block with `@keyframes` would fail its layer line on `to` instead.
- The slider's manifest does not state "not mirrored in RTL", though STATE ("Settled") says each D22 pick is stated in its manifest.
- With `--only spinner`, the partial run's closing sentence still says "not run: … the motion and GC lines", although the spinner's motion line now runs in a partial run.
- `docs/loops/parity/plan.md`'s wave 0 lists `CIRCLE_NOTCH`, `CARET_DOWN`, `CARET_LEFT`, `X` and `DOT` for `marks.js`; only `CHECK`, `CARET_UP_DOWN` and `CARET_RIGHT` are there.

## 8. For `docs/STATE.md` (the orchestrator folds these)

- "Works", Components: 44 → **45**; "The 26 since" → "The 27 since", adding `ui-spinner`; drop "Of the plan's 23 new components only `ui-spinner` is not built". Add: "`ui-spinner` turns one ring per `--spinner-turn-duration`, 1s, an interim input (the register's timing inputs, plan item 2), and holds still under reduced motion, which `check` drives in three engines."
- "Works", the manifest schema: replace "none yet named by an `avoid`. An `avoid` resolves to the first choice that has its `instead` … (measured for the listbox: …)" with "An `avoid` stands when any choice that holds its `instead` has an option for its tag; `ui-menu`, `ui-combobox`, `ui-listbox`, `ui-toggle-group`, `ui-tabs` and `ui-tooltip` name theirs, and `ui-input` names `ui-otp` through `number`".
- "Known gaps": delete "No component yet for `ui-spinner` (it waits for a timing input) or" (keep the sidebar nav rows); add the sentence of section 5; add the first item of section 7.
- "Next", item 3: drop "the `avoid` entries … (L15's second half) …", "`ui-otp` against the `number` choice …" and "`ui-spinner`, which waits for a timing input"; add "confirm the spinner's 1s period with the register's timing inputs".
- The register: the picks of section 3 join a new entry for parity's last lanes (or Q16's list): "`parity-rest`: the spinner's period 1s, still under reduced motion, role progressbar, kind part, sizes as the marks, a mask ring; `snapshot()` reads an infinite animation at its start; the `avoid` sentences and the number choice's wording".
- The pages: `site/dist/site.html` and `demo/dist/demo.html` both printed `stale` until 348eb79 wrote their hashes; the pages were republished from the merged tree after the gate.
