# fold-wave-2: result

Status: record. The results of parity wave 2 and the pages goal's last lanes are folded into the records, on `loop/fold-wave-2` from `loop/next` at 233edbc, 2026-11-23.

## Changed
- `docs/STATE.md`.
  - **Works:** counts from the registries (40 components, 23 recipes, 3 blocks, 1 shell) and the list of parity components; the trigger's panel, `block-index` and the toast recipe with `kit/core/toast.js`; the site published and wired; the pickers-fix gate figure (5,599 passes, 3 stale before the republish); `check:static` 327 passes on this tree.
  - **Reviews:** the wave's five review and fix pairs; `structures-2-fix`'s review is out and not back.
  - **Not verified:** the site seen in `site-look`'s screenshots only; the route that opened Home in the artifact frame; touch, RTL and screen readers for the new components.
  - **Known gaps:** the menu kinds and the regular caret are gone, because `menus-fix` changed both (checked in the manifests and `menu-item.js`). Tabs and tooltips are no longer missing. One paragraph per family is added, and one for the gate and the catalog.
  - **The register:** one new entry, Q15. In the "Settled" paragraph of 2026-11-23, the modal index and the panel are now built.
  - **Next:** the old item 2 is gone, since the pages were republished. The pages goal is down to the demo card and deleting `docs/page-structure.md`. Parity lists what is built and what is next. The `SKILL.md` sentence is fixed, and the cross-references are renumbered.
- `scripts/validate.mjs`, rule `needs-name`.
  - The premise "it accepts a `ui-field` around a `ui-toggle-group`" was false. `controlsIn` counts only kind `form-control` without `action`, and the toggle group's kinds have been `["group"]` since its first commit, so a field around one already failed.
  - What was wrong: a native `<label for>` or a wrapping `<label>` passed the rule for any tag, a toggle group, tabs and a progress bar among them. A label names only a labelable element, which in the kit is a form-associated one, kind `form-control`. Both label paths now count only for kind `form-control`.
  - The message no longer tells a tag that is no form control to "put it in a ui-field". It says a field or a label does not name it.
  - No manifest or schema change was needed: the kinds already carry it.
- `scripts/check.mjs`: a fixture block in the validator's fixtures, with a group tag that lists `needs-name` in a field that accepts groups.
  - Red on the old `validate.mjs`: by a label for its id, inside a label, and the message.
  - The field case was green before and after, so it is a pin. Making `controlsIn` count kind `group` turns it red, and the message assertion with it.
- `.claude/skills/build-loop/SKILL.md` step 5 now says what `scripts/loop.mjs` does. `sync` takes `loop/next` in. `finish` refuses a lane without the current `loop/next` (`merge-base --is-ancestor`), or one whose tip is not its last green gate.
- `kit/CLAUDE.md` stays at 60 non-blank lines. The three learnings are merged into the Lifecycle, Lists and Tests-of-a-guard lines. The guard line was shortened to make room, and the core map names `toast.js`.
- `kit/recipes/CLAUDE.md` step 5. The proposed sentence ("give it `by: "script"`") is not true of the code, because `RecipeManifest.children.by` allows only `'author'`. Instead it now says every child is `by: "author"`, the one value allowed, also a part the script creates, whose `what` says what makes it. "A recipe creates nothing" was false for the toast and is gone.
- `docs/loops/structures-2/result.md`: the indent sentence now says `data-level` since `structures-2-fix`.

## Left, and why
- **Not done here:** the demo card for the site, and deleting `docs/page-structure.md`, its row and its mention in the root `CLAUDE.md`. Both are recorded in "Next", item 2.
- No register question was answered, and none was renumbered. The headless-kit planner's own `Q15` in `docs/loops/headless-kit/questions.md` is local to that record, which also reuses Q1 to Q14, and `check` does not read it.
- The plan's "For the register" list (popup widths, timing, status colours …) is still unasked. It stays in "Next" and is not in Q15.
- `input-test` has no result. It added two lines to `kit/test/input.test.js`, and nothing is folded from it.
- Not re-verified line by line: the "Known gaps" lines from before this wave, other than those named above.
- The site prints `stale` on this tree. `main`'s registry commit a86e1e5 is not in this lane, so the hash was left alone.
- The full `npm run check` was not run.
