# L-050: Upload: result

Status: record.

`ui-upload` is built (D57): a form control on `UIFormElement`, role group, kinds form-control and group, experimental. Uncommitted in the main checkout.

## What changed

- `kit/components/upload/` (new): `upload.js`, `upload.define.js`, `upload.css` (token block, 27 properties), `upload.manifest.ts`.
  - Parts, in order: `button` (a span with role button, the one tab stop; the author's own span keeps its words, else "Choose file" or "Choose files"); `list` (the names joined by ", ", polite live text, the `placeholder` hint drawn by `::before` while `:state(empty)`); `clear` (a span with role button, "Clear", hidden while empty); `file` (the hidden native `input type="file"`: `data-created`, `hidden`, `tabindex=-1`, `aria-hidden`, no name, never `required`).
  - `value` is a property only: a frozen array of `File`, one shared empty array when none. It changes through `proposeChange`: reason `input-change` for a pick or a drop, `press` for the clear part, `imperative` for `clear()`. The agent descriptor is `{ component: 'upload', key: 'value', state: [accept, multiple, required], actions: [clear] }`.
  - The form value is a FormData with each file under `name`, or null while empty or unnamed. `required` gives `valueMissing`, anchored on the button part. A reset empties it, and the element writes its files back into the hidden input.
  - The drop area: `dragenter` and `dragover` carrying Files are cancelled. `:state(over)` uses a counter, so it holds through a drag into a child. Disabled, both are still cancelled (so the browser does not open the file) and nothing changes.
  - The input's own click, input, change and cancel events stop at the input.
  - Geometry: the box is H tall with an inset; the two nested parts are S tall, one margin from the outer edges, as a small button. The names fill the room between and end in an ellipsis.
- `kit/components/registry.ts`: `uploadManifest` in the parity-rest section.
- `kit/choices.ts`: a sixteenth choice, `file` ("The person gives a file. Where is it?"), with options `ui-upload` and `ui-input`. Its `avoid` points at `ui-input`.
- `kit/CLAUDE.md`: the D22 sentence now names the three native parts, `ui-upload`'s file input among them (60 words on the line).
- `scripts/check.mjs`: the native-element line is a pure function, `nativeFaults`, with a named list `MADE_NATIVE`: ui-button's hidden submit, and ui-upload's created, hidden `input[type=file]` directly in it. Both messages name the new exception. A static line holds 8 fixtures: 3 pass (the two exceptions, a page's input in a field) and 5 fail (a created text input in ui-upload, a drawn one, one in another component, one in a wrapper, an author-written one).
- `kit/test/upload.test.js` (8 tests), `kit/test/beforechange/upload.js` (10 rows), `suite.js`, `index.html`.
- `kit/test/cases.js`: `STATES.upload` (focus-visible, user-invalid, over), an `over` driver (a dispatched dragenter carrying a File) and its claim. `over` is in `NEEDS_INTERACTION`, so it is not crossed with disabled.
- `kit/test/agent-demo.test.js`: `upload: ['clear']` in `ACTIONS`. This file is in `kit/test` but not in the brief's parenthetical.
- `demo/index.html`, `demo/demo.js`:
  - A new first card in "Recent builds", "Upload" (25 Nov 2026 · 0.33.0), with a live `ui-upload` in a form. The oldest card, "Dialog pattern", moved unchanged into Overlays, where the section's sentence names it.
  - The form output prints a file by its name.
  - The define import and the stylesheet are added.
- The site needed nothing: the component's page is generated.

## Proof

- **Red first, mutations, each failing its test in all three engines:**
  - no `press` on the parts: the click, Enter and Space test fails ("Enter: one more", 1 for 2), and so does the clear part's Enter.
  - no accept filter: the picker test fails.
  - no `preventDefault` on dragover: the drop test fails.
  - no `stopPropagation` on the input's change: the picker test hears the input's own `change`.
  - no disabled guard in the pick and drop path: the drop test's "and ignored" fails.
  - `madeNative` without its `created` test: the fixture "an author's hidden file input in ui-upload: passed".
  - Not red first: the geometry test was written after the CSS; the beforechange rows passed at their first run.
- **The picker:** a trusted click, Enter and Space on the button each give the hidden input exactly one click, in three engines, and each click came with `navigator.userActivation.isActive` true, which a picker needs. The test prevents the click's default, so no picker is left pending.
  - That a real picker opens is not seen (D57's assumption stands). An unprevented probe showed Chromium firing `cancel` at once and Firefox firing nothing.
  - Playwright's `setInputFiles` on the hidden part ran the real change path end to end in all three engines (the screenshot script): the value and the form data held both names.
- **Drops:** a dispatched `DragEvent` carrying a `DataTransfer` built with `new DataTransfer()` and `items.add(File)`. All three engines build one, WebKit included, and allow `input.files = dt.files`.
- `npm run build` exited 0.
- `npm run check:static`: 389 passes, 0 FAIL, 0 skip.
- `npm run check` exited 0 with "all checks passed": 7,108 passes, no FAIL and no skip.
  - By engine: Chromium 2,240, Firefox 2,239, WebKit 2,239.
  - Three `stale` lines: the site and the demo are behind their published pages, and the Runs board is two rows behind. Republishing and the board are the orchestrator's.
- **Screenshots**, in `shots/` (git-ignored): the demo card at 1280px in each engine, empty and with two files, and with two files at 380px.
  - Read: alike in the three engines.
  - The first version put the hint in unmarked text, which as a text node could not shrink. It pushed Clear out of the box at 380px and hid the names. The hint is now the `placeholder`, drawn in the list part.
  - In the narrow card the two names show as "build-202…" with Clear beside: the box shows the start of the list, not how many files.

## Picks, not confirmed

- The hint is a `placeholder` prop, not unmarked children (forced by the layout fault above). Unmarked children accept nothing.
- Without `multiple`, the first kept file of a drop is taken rather than the whole drop refused. A new pick or drop replaces the list and never adds to it.
- English words: "Choose file", "Choose files", "Clear", "Please choose a file.", "Please choose one or more files."
- A click on the box outside the two parts does nothing. A `ui-field` label click does not open the picker.
- An empty upload submits nothing; a native file input submits an empty file.
- The dashed edge (`--upload-border-style: dashed`). The over look is the tint ground with the accent edge. The hint is muted and the names ink.
- The manifest types `value` as "string" with a note that it is an array of File: `Prop.type` in `kit/manifest.ts` has no array type (outside this layer's scope). The live defaults line passes because `String([])` is "".
- The agent descriptor's only action is `clear()`: an agent cannot give files. `snapshot` shows the value as File objects, which serialise as `{}`.
- The keymap proves only Tab (one stop, the button). Enter and Space opening the picker cannot be seen by a row, so the sentence is in `behaviour` and the unit test proves it.
- The choice `file` and its two sentences, and the `avoid` sentence.

## The demo's agent cap

The bridge lists at most 100 entries (`LIMIT` in `kit/core/agent.js`). The demo stood at 98 closed and 100 with the dialog open, so one upload made 101, and `agent-demo` failed.

- To stay under it the demo holds one upload, in the Recent builds card and not in the "real form" the brief named.
- It also drops the Checkout layout's one-field "Sign in" group (Username).
- That content cut is the builder's, for the user to see. The next component on the demo meets the same wall: split the page or raise the constant.

## Now false in docs/STATE.md

- "Upload is not built: it waits on the user (settled, D69)", in Known gaps.
- "Every entry of Aria UI's 58 stands for something in a registry, but upload, which waits on the user (settled, D69)…": upload now stands.
- "Components: 45": now 46. "fifteen kit-level choices": now sixteen.
- The `check` line for native elements: "the only native element a kit component makes is ui-button's hidden submit" is now two, by name.
- "the demo had 97 at demo-fix's gate, 99 with its dialog open": now 98 closed (one upload in, one input out), 100 open, at the cap.
- The demo's "Recent builds" no longer holds the dialog card; it is in Overlays.

## Not done

- No real picker was opened by a person, and no real drag was driven: drops are dispatched events, and the over state's driver is a dispatched dragenter.
- No screen reader was used: the list part's live announcement is unheard.
- No touch or pen input was tried.
- RTL was not measured; the parts are logical, flex order.
- The upload is not in the demo's "real form" (the agent cap, above).
