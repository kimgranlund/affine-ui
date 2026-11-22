# State

Last updated 2026-11-22. Update this file at the end of a session: move finished items out, add what you found.

## Works, and is checked

- Tokens in seven groups, each with a manifest. Version 0.27.0: no kit control wraps a native control (decision D22). 0.26.0 was icons by name (D21), 0.25.0 the light-DOM kit (D20).
- Kit: signals, templates, context, `UIElement`, `UIFormElement`, `UITextElement`, and 18 light-DOM components, each a class, a manifest and a CSS file. No shadow roots; `kit/kit.css` is generated.
- **No native controls (D22).** `ui-input`, `ui-number` and `ui-textarea` are form-associated elements whose text is an editable part they own (`UITextElement`, `kit/components/text/`). `ui-slider` and `ui-select` are their own role, with a track and thumb, and a list of `ui-option`, that the kit draws. The one native element a component makes is `ui-button`'s hidden submit. `ui-field` still names a page's own native controls. The demo and the jig hold no native input, select or textarea.
- `ui-select`: the author writes `<div data-part="list">` of `ui-option`; the list opens under the box as a popover placed by `place` and `anchored` in `kit/components/shared.js`. Keyboard per the WAI-ARIA select-only combobox. Its value is the value of one chosen option; the manifest states the moments at which it changes. While the document is being parsed the choice waits for parsing to end. A change of the `value` attribute takes effect at once for a later write or pick, and is resolved before the next microtask.
- `ui-slider`: a drag ends at the moment the slider is disabled, by its own attribute or a fieldset.
- `kit/core/jsx.js` (2026-11-22): a JSX factory `h`, `Fragment`, a keyed `For` and `mount`, for blocks and pages. A hole that holds a signal or a function updates only its own node; nothing is rendered twice. Events, boolean and `aria-` attributes, `prop:` properties, SVG namespaces and disposal are tested in the browser suite, written as `h()` calls.
- Jig: canvas and panel built from the kit; tokens and kit inlined by the build. `data-jig-constant` sits on each `ui-number`. The Solve target is a `ui-select`.
- Form layouts: `ui-field-group` titles a set of fields and sets the label layout (stacked, inline, hidden) of each `ui-field` inside (decision D19).
- Icons: `ui-icon` loads any Phosphor icon by name at run time from jsDelivr, pinned to `@phosphor-icons/core` 2.1.1 (decision D21). The demo opens with "Recent builds", newest first; its first card is "No native controls".
- Git: a repository since 2026-11-21, no remote. `main` holds everything: `loop/no-native` (D22, 0.27.0) was merged into it on 2026-11-22.
- Agents: `planner`, `builder` and `reviewer` in `.claude/agents/`, and the `build-loop` skill (see `.claude/CLAUDE.md`). Models and effort are pinned: planner opus high, builder sonnet medium, reviewer fable high. Since 2026-11-22 the graph is plan > build/test > merge > review > look: a finding blocks only for a broken contract, a false sentence or a regression; a step's third failed review sends it to the planner; the orchestrator looks at the demo and the jig in the browser pane at the end; briefs follow `.claude/skills/build-loop/briefs.md`; a run keeps its plan, log and probes in `docs/loops/`, and posts each node to a live board, "Affine UI Runs" (https://claude.ai/artifact/3J8GqoN3Zk9QkAiyZ7XjAL; `docs/loops/README.md` has its row shapes).
- Learning: the root `CLAUDE.md` says what counts as a learning, where it goes, and the budget (60 non-blank lines per entry file, 70 words per line). `check` enforces the budget. Tightest now: the build-loop skill at 56 lines, the root and `kit/CLAUDE.md` at 54.
- `npm run check`: 536 checks pass: 55 static, Chromium 161, Firefox 160 and WebKit 160 (Playwright 1.65.1). Chromium has one more line than the others by design: whether a removed `ui-field` is collected needs a forced GC. The browser suite drives trusted keys and pointers (`drive`). Each engine's kit suite is bounded at 60 s and its demo and jig part at 180 s; a demo or jig that never loads is one FAIL for that engine and the others run. The check fails on a native control inside a kit control at any depth, and on any native element a component creates other than `ui-button`'s submit.
- The build-loop ran in its worktree form for the first time, on this goal: twelve steps, all merged. Ten steps passed review (S1 to S5, S7, S8, S10 to S12). S6 and S9 did not: each fix sent back was confirmed fixed and each review found something new, six fixes deep on the select; on 2026-11-22 the user chose to finish and record what was left under "Known gaps". The orchestrator committed each builder's work after rerunning the check; the shared checkout was never touched.

## Not verified

- **Anything by eye or by hand in the D22 controls.** Every claim rests on `check` and on reviewers' probes in headless Chromium 159, Firefox 159 and WebKit 27.2. Nobody has typed in, dragged or opened one on screen, in any engine.
- **Older engines.** The floor is now Firefox 136 (`contenteditable="plaintext-only"`), with Chrome 125 and Safari 17.4; only the current engines ran.
- **Screen readers.** Roles, names and the select's value are asserted from the DOM, and in Chromium from its accessibility tree; Firefox's and WebKit's trees were not read, and nothing was listened to.
- **Real touch and pen.** Touch was driven for real only in Chromium (CDP), on the slider and the select; cancels and pens are synthetic events everywhere.
- **IME.** Composition was driven through Chromium's CDP and Firefox's one-shot composition only. A drop into a text control was not driven in WebKit.
- **Firefox after a failed submit.** Its validation bubble stays up while the user types in a kit text control, and a press just under the field is lost until focus leaves; a native input drops the bubble at the first character. Measured headless only. The user's answer of 2026-11-22: look at it in a real Firefox before changing anything.
- **A wheel at the end of an open select list.** `overscroll-behavior: contain` is set and tested as a style; Firefox under Playwright still scrolled the page.
- **The check's failure paths.** A page that never loads because a subresource never answers, and a real renderer crash, were not tried; the 10 s cap on closing a browser never fired.
- **WebKit's test mouse while the screen is locked.** One reviewer saw every WebKit line that uses a mouse fail twice with clicks delivered far off their coordinates while the macOS session was locked, and pass once it was not. The cause is not proven.
- **The demo beyond loading.** `check` loads it and tests its controls' names and heights; that it keeps showing all 18 components is not asserted.
- **The build-loop as changed on 2026-11-22.** The replan at a third failed review, the look node, the brief templates and the run's folder under `docs/loops/` have never run: the restructure loop started before them and uses the older skill. "Look" is the orchestrator's eye in one Chromium engine. The run board was seeded by hand on 2026-11-22 and its page was not looked at; no loop has written to it yet.
- **The build-loop's caps.** The review cap was hit many times in this run and each stop went to the user; the "2 plans per goal" and merge-retry edges were not reached.
- **Icons from the CDN.** `check` answers icon requests itself. Whether a published artifact's page may fetch from jsDelivr is not known.
- **Colour contrast.** Not machine-checked.
- **Tier multipliers** (Content ×1.5, Brand ×2) were judged on three small examples, not on real pages.

## Open decisions (ask the user; do not pick)

1. Should a tier also offer sm, md and lg for space, as type roles do?
2. A cap on tier spacing at large text (Brand page margin is 124px at 22px text). The user on 2026-11-22: decide on real pages.
3. The inline label column is 4H wide; `--field-label-width` overrides it. Not confirmed. Should it be a token with a dial?
4. A field group's rule, gaps and kicker title were picked from the forms sketch; its letter spacing and weight are literals copied from `.t-kicker`. Not confirmed.
5. **Picked in the D22 loop, not confirmed.** Each is stated in its manifest.
   - Text controls: a pasted line break becomes a space in a single-line control; `type="search"` stays a textbox; `ui-textarea` grows with its content without a cap; an empty line block adds no line; a disabled box makes every element child inert, so an affix that carries meaning (a scheme, a currency) is not read while disabled.
   - `ui-number`: `step` still fires at a limit while `input` and `change` do not.
   - `ui-field`: a `for` the author wrote is never replaced, wherever it points, so a native control beside a stale `for` gets no name from the field.
   - `ui-slider`: `touch-action: pan-y` where the plan said `none` (a vertical swipe scrolls the page and cancels the drag, which puts the value back and fires one `input`); a slider disabled during a drag keeps the dragged value; Page keys move ten steps; `step="any"` is not supported; not mirrored in RTL.
   - `ui-select`: Space belongs to a typeahead string for 500 ms; hovering makes an option active; closed, the Page keys are the browser's; a touch opens on a completed tap and a release over an option picks it; the list closes when its box scrolls out of view; an option with an icon sets its text further in than one without; a pick of a later option with a duplicate value selects the first; a chosen option that becomes disabled stays chosen, and one whose own value changes counts as gone; a value written before options exist waits for them; setting the `value` attribute to the text it already has is no change; the wait for parsing covers the whole document, so a select a script connects while the page loads also settles when parsing ends.
   - `check`: a page's own native control is allowed inside the six layout-only elements, where the plan named `ui-field` alone.
6. For the work planned under "Next": which shell lengths become tokens, and their values; for the Radix colours, the table of role to step, proposed on 2026-11-22 from memory of Radix's guide and to be checked against its documentation and confirmed by the user: paper neutral-2 and bench neutral-1 in light mode, the other way round in dark (the bench is the lighter of the two in both today); line neutral-6; edge neutral-7; track neutral-4; muted neutral-11; ink neutral-12; accent accent-9; tint accent-5; on-accent dark on Sky and white on Blue; bad red-11; focus ring accent-8. Also open there: which red scale carries errors, and whether edge at step 7 is strong enough for a control's border. Sky is one of Radix's bright scales, whose solid step is meant to carry dark text, while Blue's carries white, so `--color-on-accent` differs by mode and, with the focus ring's contrast, needs a look when it is built. A page that remaps an alias must be able to do so per mode; the exact engine versions of the new floor (to be looked up, not picked).

Confirmed by the user on 2026-11-22 and no longer open: control radius is F − 6; Display line height stays size + one leading; Content display stays 57px.

## Decided on 2026-11-22, not built

- **Order of goals:** the headless restructure, then blocks, recipes and shells, then parity with Aria UI.
- **Headless restructure.** No barrel files (`kit/components/index.js` goes). A component's class and its `define` are separate files. `kit/dist/affine-ui.min.js` and `kit/kit.css` are dropped; the jig and the published pages need their own way to inline the kit. A `reset.css` and `tokens.{color,geometry,motion}.css`, each loadable alone. Each component declares its own properties with defaults over tokens (`--button-bg: var(--color-accent, black)`); lengths fall back in `em`. Today's token names stay.
- **Layers.** `kit/blocks`: a block is a light-DOM element with a manifest and author-written `data-part` regions (Authentication, the jig). `kit/recipes`: markup and CSS patterns with no element of their own, used by blocks, shells and pages only. `kit/shells`: the frame of a page (App Shell). A block's or shell's own components are private: they live in its folder with their own registry, and `check` is to fail on an import from outside; a second user means promotion to `kit/components`. Components share code through `kit/core`. The jig becomes `kit/blocks/jig`.
- **Modality.** Native `<dialog>`, the Popover API and CSS anchor positioning; the engine floor rises to anchor positioning with no script fallback. A dialog is a plain `<dialog class="dialog">` styled by a recipe, opened by a helper that returns a promise; there is no `ui-dialog`. A native `table` is accepted too. Both are exceptions to D22, to be written into `docs/decisions.md` when built.
- **Faces.** Inter Tight for display and headings, Inter for body, titles and labels, IBM Plex Mono for code and kickers, all from Google Fonts. The kit is to ship an optional `fonts.css` that imports them, a second run-time CDN beside the icons. Not yet in the type group.
- **Colour.** The primitives are the default Radix Colors 12-step scales, all of them, loaded from the CDN at a pinned version (a third run-time CDN beside icons and fonts; the manifest then cannot be checked against the values). A page picks its neutral and its accent by remapping two aliases, `--neutral-1` to `--neutral-12` and `--accent-1` to `--accent-12`; each role points at the step Radix's guide gives its purpose (1 and 2 backgrounds, 3 to 5 component backgrounds, 6 to 8 borders, 9 and 10 solids, 11 and 12 text); the kit's defaults are Slate and Sky in light mode, and Sand and Blue (their dark scales) in dark mode. The 11 role tokens (`--color-ink`, `--color-accent`…) stay and point at steps, and components read only roles. Its own goal, after the restructure.
- **Tags.** One prefix per layer: `ui-` for components, `block-` for blocks, `shell-` for shells (`<shell-app>`, `<shell-app-sidebar>`, `<block-auth>`).
- **Not components.** Of Aria UI's list, Sidebar is a private part of the App Shell, Command is a block, Form and Empty are recipes, Navigation Menu is a shell part or block; Dialog, Alert Dialog and Drawer are recipes on the native dialog.
- **Demo.** `demo/` stays the flat component page; a second page shows the shell.
- **Async.** Promises, `async` and `await` are the standard the kit is built with. Every kit element is to offer `await el.settled`, and a manifest says "settled when `settled` resolves" where it now describes timing in words.
- **Dependency check.** `check` is to fail when a file imports from a higher layer (tokens, core, components, then recipes and blocks, then shells) or from another block's private folder.
- **Manifests of blocks and shells** add two fields: `regions` (the `data-part` children a page fills) and `uses` (the components and recipes inside), which `check` compares with the imports.
- **Parity** with https://www.ariaui.dev/docs/components (58 components) means the same component list, built to the WAI-ARIA patterns with our manifests, not their React API.
- The reviewers' probe scripts from the D22 loop are in `kit/test/probes/`, unedited, as raw material for tests (see its README). `check` does not run them.
- The plan as a page: "Affine UI Roadmap", https://claude.ai/artifact/WJpxbEedxcvggvV5RKEx4r. It is a snapshot of 2026-11-22.

## Known gaps

- No component yet for: menu, tabs, tooltip, sidebar nav rows. The jig uses plain markup and native buttons for these.
- Accepted with D22: no autofill and no password managers (and no password type), validation messages in English only, no mobile pickers, no selection API beyond `select()`, nothing shown before the script runs.
- Firefox logs "The invalid form control … is not focusable" on a failed submit of a kit text control. `tabindex="-1"` on the element removes it but makes a label click focus the element in WebKit.
- Firefox only: a `ui-textarea` that overflows (a capped height, or dragged smaller) takes two Tab stops.
- A nested control's `change` marks its text box as edited: a switch inside a required empty `ui-input` turns the box user-invalid (`kit/core/form.js` listens without a target filter).
- Editing a label's text costs every text control in that root a lookup: about 4.5 ms a batch at 200 controls.
- The kit re-asserts `inert` on the children of a disabled box if a page removes it, and removes an author's own `inert` from such a child on enable.
- `ui-select`, the value: a select that is out of the document is not settled like one in it: the attribute followed by a list rebuild in one run ends on the first option, it makes no choice when its chosen option leaves or its first options arrive until it is connected again, and one removed while the page loads is not settled after load. The manifest's "one never connected reads live until it first has options" should say until it is first connected, and "before the next microtask" means the observer's delivery, so an `await` between an attribute change and a list rebuild splits them. Also: options that arrive across tasks settle on the first (a, then b a task later with `value="b"`, reads "a"); a list rebuilt with fresh elements in one task drops a picked value; all options disabled and then one enabled stays empty; relabelling a chosen option that has no `value` attribute drops the choice; a click on a later duplicate whose first twin is disabled marks the disabled twin. `option.manifest.ts` says exactly one option is selected, which is false with a placeholder. After an attribute change `.value` is one microtask ahead of the form's value.
- `ui-select`, the rest: placement is wrong under an ancestor with CSS `zoom`. The parked-pointer rule is proven for a mouse in WebKit only; no test calls `moveBefore()` on a select. The test that guards the settle at the end of parsing bites in Chromium only.
- `ui-slider`: a kit effect that writes a slider's `disabled` now also re-runs when that state changes, and undoes another writer. In Chromium a focused slider loses focus when disabled, even if enabled again in the same task. The fieldset route of the drag end has no test.
- `check`: a throw in the kit part's own `goto`, wait or `jsonValue` is caught where it is made, so it is not one "kit suite failed" line: it prints a "kit suite finished" FAIL and then others (one per component in Firefox), and the error's text can be lost. A throw while a browser context or page is being made still ends the check. Its native-element line tells a component's element by `data-created`; a component that appended a native element without `ensurePart` would pass it.
- `ui-select`, tests: one assertion in the detached-select test cannot fail alone; nothing fails when the `#seen` guard is dropped; no test covers an `await` between an attribute change and a list rebuild.
- Lines no test guards, right by a reviewer's probe: the composition mark and the reset, focus and move paths in `kit/components/text/text.js`; the select's `toggle` listener and an option's own text observer; `heard = false` and the capture release in the slider's drag end.
- `kit/core/jsx.js` is a file and its tests, nothing more: no page or block uses it, the build compiles no JSX (no test runs JSX syntax, only `h()` calls), `package.json` does not export it, it shares no binding code with `kit/core/html.js`, its intrinsic elements are not typed from the manifests, and `docs/decisions.md` has no entry for it (the restructure's last step writes the next decision number).
- The inline field layout does not fall back to stacked in a narrow container.
- `ui-field-group` is a group by role, not a native fieldset: it does not disable the controls inside.
- `ui-select` is not in `ui-join`: `join.css` does not let it grow, and its corners do not read `--radius-start` or `--radius-end`.
- Icons are blank offline unless a page registers them. Duotone files lose their opacity.
- A component's parts are placed when it connects. A page that streams markup into an element after its script has run may see a created part land before later children arrive.
- Below 12px text, Label and Body meet at the 9px floor, and the heading roles bunch.
- The jig's panel CSS still holds a few layout literals (the 8px check dots are not tokens).

## Outside this repo, and behind it

- The jig contract checker in the design plugin's ui-kit-inspector skill has not been run since `data-jig-constant` moved onto the `ui-number` element.
- The `ui-geometry-core` skill still describes radius F − 3 and the old card-corner rule, and lacks type roles, small controls, tiers and row gap.
- A planned overhaul of the design plugin's `ui-geometry` skill onto this model has not started.
- Two published artifacts track this repo: "Affine Geometry Jig" (`jig/dist/jig.html`) and "Affine UI Components" (`demo/`). Both are stale since 2026-11-21 (the Firefox fix, form layouts, icons and D22 are not in them). The jig is https://claude.ai/artifact/WZAH2ymPoseJqyaB5Wi6DD and is owned by another account than the one this repo's sessions run under, so a session needs read approval and edit access before it can update it. The demo's link is not recorded.

## Next, in the order I would do them

1. Look at the D22 controls on screen in the three engines, the failed submit in Firefox first, and answer open decision 5.
2. The headless restructure, as its own loop goal (see "Decided on 2026-11-22").
3. Colour primitives from the Radix scales (see "Decided on 2026-11-22"), which revisits the fallback colours the restructure picks.
4. The manifest schema for generative UI, after the restructure merges: structured `children` (what a part accepts, how many, where a tag must sit), `use` and `avoid`, checked examples, a validator in `check`, and a generated catalog. The review and the proposed shape are in `docs/manifest-review.md`; the shape is not agreed.
5. Blocks, recipes and shells, proved with the jig as a block, the dialog as a recipe and an App Shell. Write a `CLAUDE.md` with Consume and Author for each new layer, and the dependency check, before the first one is built.
6. Parity with Aria UI's component list, shared behaviour in `kit/core` first.
7. For the loop itself, once the restructure is merged (it changes the same files): split `kit/test/browser.test.js` by component, stop committing generated files, and test what the guides say `check` prints. Also bring `.claude/skills/build-loop/briefs.md` and `docs/loops/README.md` under the line budget and the path check: today `check` reads neither.
8. A contrast check for the colour group in `scripts/check.mjs`.
