# State

Last updated 2026-11-21. Update this file at the end of a session: move finished items out, add what you found.

## In progress

- **build-loop:** goal "web-components should use NO NATIVE COMPONENTS" (all five: input, number, textarea, slider, select), branch `loop/no-native`, base `main` at 3c979d6, in the worktree `.claude/worktrees/loop-no-native`. The user's answers of 2026-11-21: no password type; the listed losses accepted; floor Firefox 136; options in an author-written list; popup lengths from existing tokens; `data-jig-constant` on `ui-number`; `ui-button`'s hidden submit and `ui-field`'s native lookup stay. Plan: 12 serial steps, S1 to S12 (the plan file is in the session scratchpad as `plan-no-native.md`). S1 merged, failed review 1 (a dead move step passed) and was fixed once; the fix also cancels `invalid` in the suite, because Firefox's validation bubble swallowed the next trusted press. S2 merged (231 checks, 8 runs of 8). S3 merged (246 checks). Review 1 of S2 failed: a field does not name a control that upgrades after it; fix 1 for S2 is merged (264 checks), with three notes on the suite. S4 merged. S5 and S6 merged (276 checks). **Cap hit on S2:** review 2 failed too (the field's wait on `whenDefined` is never stopped, so a removed field with a never-defined dashed child is kept alive: 20 of 20 survived GC in Chromium); the user allowed a third fix on 2026-11-21; it is merged (338 checks; Chromium has one more line than the other engines, the leak line) and waits for its review. Review 1 of S3 failed (Enter submitted from a disabled field; a reset or script write left `change` stale); its fix is merged (range 5d03879 to 18d6e7a). Review 1 of S4 failed (a bare label does not name the textbox; a disabled box takes focus; single-line announced as multi-line); its fix is merged (range 07052b0 to HEAD of that merge; 303 checks). S7 merged. Node: review S5 (88ef38e to 4f922e4, running); review 2 of S3, review 2 of S4, reviews of S6 (f92659e to a871289) and S7 (18d6e7a to d82bbe1) waiting; S8 merged. Review 1 of S5 failed (a step fired no change); its fix is merged. S9 merged (334 checks). S10, S11 and S12 merged: all twelve steps are on the branch (371 checks, version 0.27.0). Reviews since: S8 passed. S7 failed (a mouse press drew the focus ring; the check drove no slider), fix building. S9 and S10 failed (no value in the accessibility tree when closed; `open` stuck after the browser hides the list; a touch scroll opens the list; a resting pointer overrides keys in WebKit; auto-repeat toggles), fix building. S11 failed (Firefox drops focus after Tab from a scrolling list; a check line asserts only the horizontal position). S12 failed (four manifest examples teach the old markup; D22 omits A5, A6 and part of A7; the check guide does not match the output), docs fix building. The S7 fix and the S12 docs fix are merged (425 checks: Chromium 124, Firefox 123, WebKit 123). The third fix for S3 and S4 is merged (446 checks: Chromium 131, Firefox 130, WebKit 130); it did not apply `tabindex="-1"` on text elements, because a label click then focuses the element in WebKit, so Firefox's console message on a failed submit stays. The check-line fixes for S11 and S12 are built and committed on `loop/no-native-check-fix` (9fe8fb5), red in Firefox on one new line (Tab from the Solve list) until the select fix lands; merge it after that fix. Being fixed: the select (S9, S10). **Caps hit again:** the reviews of the fixes to S2 (third), S5 (second) and S6 (second) failed. S2: a child whose tag is defined but whose constructor throws makes the field loop forever and hangs the page (new in the third fix); an author's `for` is overwritten when the field is in a shadow root. S5: a step that does not change the value still fires `input` and `change`, and a typed edit at the limit then a step gives two `change`s. S6: the jig's own unlayered `display: block` on `ui-textarea` beats the kit's flex, so in the jig a press low in a textarea still blurs it; and the jig's undo check line crashes instead of failing when no marker exists. On 2026-11-21 the user gave standing permission for this goal: keep fixing blocking findings without asking, up to two more rounds per step, and come back only if a step still fails after that or a decision is the user's; notes and differences from native that the contract does not promise are recorded as gaps. A fix for S2, S5 and S6 is being built. Reviews of the fixes to S2, S5 and S6 are running. Review 1 of S6 failed (jig undo hijacked, a line break left in a single-line part, half the textarea not clickable, Firefox losing composed text); its fix is merged (365 checks). **Cap hit on S3 and S4:** their second reviews failed (S3: a page listener that rewrites the value during the user's edit makes the edit count as the page's, so no `change` and never user-invalid; S4: an enabled `ui-button` or `ui-switch` nested in a disabled `ui-input` still takes focus and toggles, and the plan does not say what disabled means for a nested control). The user allowed a third fix for both on 2026-11-21, and chose that a disabled box makes the controls nested in it inert; one builder is doing both, since they share files.

## Works, and is checked

- Tokens in seven groups, each with a manifest. Version 0.26.0: icons load by name and the `phosphor` export is gone (decision D21). 0.25.0 was the light-DOM kit (D20).
- Kit: signals, templates, context, `UIElement`, `UIFormElement`, and 17 light-DOM components, each a class, a manifest and a CSS file (decision D20). No shadow roots; `kit/kit.css` is generated.
- Jig: canvas and panel built from the kit; tokens and kit inlined by the build.
- Form layouts: `ui-field-group` titles a set of fields and sets the label layout (stacked, inline, hidden) of each `ui-field` inside (decision D19). No token was added.
- `ui-select`: a box around the author's native `<select data-part="input">`, with an optional leading icon and a chevron; the open list is the browser's. Named and described by `ui-field` like any native control. The demo's Environment, Region and List fields use it.
- Icons: `ui-icon` loads any Phosphor icon by name at run time from jsDelivr, pinned to `@phosphor-icons/core` 2.1.1 (decision D21). The kit ships no icon set; the checkbox tick and select chevron are its own. The demo opens with "Recent builds": three live cards, newest first.
- Git: a repository since 2026-11-21, no remote. `main` holds everything: `loop/ui-select` (the light-DOM rewrite, 0.25.0 and `ui-select`) was merged into it on 2026-11-21.
- Agents: `planner`, `builder` and `reviewer` in `.claude/agents/`, and the `build-loop` skill that runs them as plan > build/test > merge > review (see `.claude/CLAUDE.md`). Models and effort are pinned: planner opus high, builder sonnet medium, reviewer fable high. `check` verifies their front matter, tools and every file and script they name.
- Learning: the root `CLAUDE.md` says what counts as a learning, where it goes, and the budget (60 non-blank lines per entry file, 70 words per line). `check` enforces the budget on every `CLAUDE.md`, agent and skill file. Tightest now: `kit/CLAUDE.md` at 57 lines, the root at 53.
- `npm run check`: 225 checks pass: 54 static, and 57 in each of Chromium 159, Firefox 159 and WebKit 27.2 (Playwright 1.65.1). It loads `demo/` in each engine: no page or console error, every `ui-select` named and one control tall, and each icon loaded once by name from the pinned source. It answers icon requests itself and never reaches the network.
- Firefox needed two fixes (decision D18): the page line height moved from the root to `body`, and the jig's tier previews set theirs on their children. `check` now fails if a scope in the jig loses its tokens.

## Not verified

- **Firefox and WebKit by eye, and on older versions.** `check` passes in both and control heights in the demo and jig equal Chromium's, but nobody has looked at the pages there. Only the current engines ran; the floor (Chrome 125, Safari 17.4, Firefox 128, for `:state()`, `@property`, `@layer`, `:has()` and `:user-invalid`) is untested.
- **The demo beyond loading.** The demo shows all 17 components since 2026-11-21, but nothing checks that it keeps doing so. `check` loads it and tests its selects; nothing else on the page is asserted, and the select line passes at any count.
- **The build-loop's caps.** The loop ran once, on `ui-select` (two plans, three steps, one failed review, one fix, a passing review). No cap was hit, so the stop-and-ask edges are untested.
- **Screen readers.** Roles and names are asserted in tests; nothing was listened to.
- **`ui-select` by eye.** Text position is measured as offset plus padding, not rendered text, so an engine's own indent inside a select would not show. The demo was looked at in Chromium only; the open list and focus ring in no engine.
- **Icons from the CDN.** The demo was loaded once against the real jsDelivr in the browser pane (8 files, all 200). `check` never does. Whether a published artifact's page is allowed to fetch from jsDelivr is not known.
- **The light-DOM rewrite by eye.** Every component in the jig sits where it did before (compared box by box in Chromium), and the demo was looked at in Chromium. The jig's panel interactions beyond what `check` drives were not exercised by hand.
- **Colour contrast.** Not machine-checked.
- **Tier multipliers** (Content ×1.5, Brand ×2) were judged on three small examples, not on real pages.

## Open decisions (ask the user; do not pick)

1. Should a tier also offer sm, md and lg for space, as type roles do?
2. Display line height is size + one leading (92px on 102px in Brand). Tight for a two-line headline: give Display more leading?
3. Content display is 57px by the same rule as Brand's 92px. Wanted, or should Content keep ×1 on Display?
4. Control radius is F − 6. It was F − 3 until the last review; the user has not confirmed the change.
5. A cap on tier spacing at large text (Brand page margin is 124px at 22px text).
6. The inline label column is 4H wide (120px at 14px text), picked so an 11-letter label fits on one line; `--field-label-width` overrides it. Not confirmed. Should it be a token with a dial?
7. A field group's rule is `--color-ink`, one border thick, with the field gap (M) between rule and title and the group gap (H/2) between title and first field. Picked from the forms sketch, not confirmed. The title is a kicker (label size, capitals, muted), as the user asked on 2026-11-21; its letter spacing and weight are literals copied from `.t-kicker`, not shared with it. Inline labels are regular weight and muted, as the user asked on 2026-11-21; stacked labels are still medium weight and ink.

## Known gaps

- No component yet for: menu, dialog behaviour (focus trap, backdrop), tabs, tooltip, sidebar nav rows. The jig still uses a native select and plain markup for these.
- The jig contract checker in the design plugin's ui-kit-inspector skill has not been run since `data-jig-constant` moved from `ui-number` to the native input inside it.
- The inline field layout does not fall back to stacked in a narrow container.
- `ui-field-group` is a group by role, not a native fieldset: it does not disable the controls inside.
- `ui-select` is not in `ui-join`: `join.css` does not let it grow, and its corners do not read `--radius-start` or `--radius-end`.
- Icons are blank offline unless a page registers them. Duotone files have two paths with an opacity; the loader joins their path data and drops the opacity.
- Loop builders cannot run `git` in their sandbox. Since 2026-11-21 the loop is written for that: a builder leaves its step uncommitted, and the orchestrator reruns the check in the builder's worktree and commits it there. Not yet run in this form.
- The loop used to switch the shared checkout to its branch, which swept another session's work onto it. Since 2026-11-21 it works in its own worktree and makes one per step and per review, handing agents a directory. One trial showed a builder can edit, build and check in such a directory without touching the checkout; a whole run in this form has not happened.
- A component's parts are placed when it connects. A page that streams markup into an element after its script has run may see a created part land before later children arrive.
- Nothing is painted in a custom state before the script runs: `:state(checked)` needs the element defined, so a checked box shows unchecked until then.
- A disabled `ui-input` box reads `:disabled` on its input; there is no `disabled` attribute on the box.
- Below 12px text, Label and Body meet at the 9px floor, and the heading roles bunch.
- The jig's panel CSS still holds a few layout literals (column widths as multiples of H are fine; the 8px check dots are not tokens).

## Outside this repo, and behind it

- The `ui-geometry-core` skill still describes radius F − 3 and the old card-corner rule, and lacks type roles, small controls, tiers and row gap.
- A planned overhaul of the design plugin's `ui-geometry` skill onto this model has not started.
- Two published artifacts track this repo: "Affine Geometry Jig" (`jig/dist/jig.html`) and "Affine UI Components" (`demo/`). Republish after a change. Both are stale since the Firefox fix and the form layouts of 2026-11-21 (not republished). The jig is https://claude.ai/artifact/WZAH2ymPoseJqyaB5Wi6DD and is owned by another account than the one this repo's sessions run under, so a session needs read approval and edit access before it can update it. The demo's link is not recorded.

## Next, in the order I would do them

1. `ui-menu`, then replace the native select and menu in the jig.
2. Sidebar components (`ui-nav`, `ui-nav-item`), then convert the jig's sidebar.
3. A contrast check for the colour group in `scripts/check.mjs`.
