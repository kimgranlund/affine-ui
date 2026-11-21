# State

Last updated 2026-11-21. Update this file at the end of a session: move finished items out, add what you found.

## In progress

- **build-loop:** goal "ui-select", branch `loop/ui-select`, base `main` at bb16eaa. Plan: 1 the `ui-select` component (kit), 2 the demo and decisions. Node: build/test, step 1.

## Works, and is checked

- Tokens in seven groups, each with a manifest. Version 0.24.0.
- Kit: signals, templates, context, `UIElement`, `UIFormElement`, and 16 components.
- Jig: canvas and panel built from the kit; tokens and kit inlined by the build.
- Form layouts: `ui-field-group` titles a set of fields and hands its label layout (stacked, inline, hidden) to each `ui-field` (decision D19). No token was added.
- Git: the folder is a repository since 2026-11-21, on `main`, with one baseline commit. No remote.
- Agents: `planner`, `builder` and `reviewer` in `.claude/agents/`, and the `build-loop` skill that runs them as plan > build/test > merge > review (see `.claude/CLAUDE.md`). Models and effort are pinned: planner opus high, builder sonnet medium, reviewer fable high. `check` verifies their front matter, tools and every file and script they name.
- Learning: the root `CLAUDE.md` says what counts as a learning, where it goes, and the budget (60 non-blank lines per entry file, 70 words per line). `check` enforces the budget on every `CLAUDE.md`, agent and skill file. Tightest now: `kit/CLAUDE.md` at 57 lines, the root at 53.
- `npm run check`: 193 checks pass: 52 static, and 47 in each of Chromium 159, Firefox 159 and WebKit 27.2 (Playwright 1.65.1), first run in all three on 2026-11-21.
- Firefox needed two fixes (decision D18): the page line height moved from the root to `body`, and the jig's tier previews set theirs on their children. `check` now fails if a scope in the jig loses its tokens.

## Not verified

- **Firefox and WebKit by eye, and on older versions.** `check` passes in both and control heights in the demo and jig equal Chromium's, but nobody has looked at the pages there. Only the current engines ran; the floor (Chrome 125, Safari 17.4, Firefox 128, for `:state()`, `@property` and constructable stylesheets) is untested.
- **The demo in `check`.** `check` never loads `demo/`; it was compared across engines by hand once.
- **The build-loop, end to end.** The agents and the skill are written and their references are checked, but the loop has not been run on a real goal: worktree builders, merges into `loop/<slug>` and the caps are untested.
- **Screen readers.** Roles and names are asserted in tests; nothing was listened to.
- **Colour contrast.** Not machine-checked.
- **Tier multipliers** (Content ×1.5, Brand ×2) were judged on three small examples, not on real pages.

## Open decisions (ask the user; do not pick)

1. Should a tier also offer sm, md and lg for space, as type roles do?
2. Display line height is size + one leading (92px on 102px in Brand). Tight for a two-line headline: give Display more leading?
3. Content display is 57px by the same rule as Brand's 92px. Wanted, or should Content keep ×1 on Display?
4. Control radius is F − 6. It was F − 3 until the last review; the user has not confirmed the change.
5. A cap on tier spacing at large text (Brand page margin is 124px at 22px text).
6. The inline label column is 4H wide (120px at 14px text), picked so an 11-letter label fits on one line; `--field-label-width` overrides it. Not confirmed. Should it be a token with a dial?
7. A field group's rule is `--color-ink`, one border thick, with the field gap (M) between rule and title and the group gap (H/2) between title and first field. Picked from the forms sketch, not confirmed. Inline labels keep the stacked label's weight and colour; the sketch draws them lighter.

## Known gaps

- No component yet for: select, menu, dialog behaviour (focus trap, backdrop), tabs, tooltip, sidebar nav rows. The jig still uses native elements or plain markup for these.
- `ui-number` in the jig carries `role="spinbutton"` on the element as well as on the input inside, so it may be announced twice. The jig checker needs the outer one.
- The inline field layout does not fall back to stacked in a narrow container.
- `ui-field-group` is a group by role, not a native fieldset: it does not disable the controls inside.
- Only `ui-input` takes its name from a `ui-field`. `ui-number`, `ui-slider` and `ui-textarea` need their own label, which matters in a hidden-label field.
- Below 12px text, Label and Body meet at the 9px floor, and the heading roles bunch.
- The jig's panel CSS still holds a few layout literals (column widths as multiples of H are fine; the 8px check dots are not tokens).

## Outside this repo, and behind it

- The `ui-geometry-core` skill still describes radius F − 3 and the old card-corner rule, and lacks type roles, small controls, tiers and row gap.
- A planned overhaul of the design plugin's `ui-geometry` skill onto this model has not started.
- Two published artifacts track this repo: "Affine Geometry Jig" (`jig/dist/jig.html`) and "Affine UI Components" (`demo/`). Republish after a change. Both are stale since the Firefox fix and the form layouts of 2026-11-21 (not republished). The jig is https://claude.ai/artifact/WZAH2ymPoseJqyaB5Wi6DD and is owned by another account than the one this repo's sessions run under, so a session needs read approval and edit access before it can update it. The demo's link is not recorded.

## Next, in the order I would do them

1. `ui-select` and `ui-menu`, then replace the native select and menu in the jig.
2. Sidebar components (`ui-nav`, `ui-nav-item`), then convert the jig's sidebar.
3. A contrast check for the colour group in `scripts/check.mjs`.
