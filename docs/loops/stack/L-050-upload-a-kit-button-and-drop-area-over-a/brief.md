# L-050: Upload: a kit button and drop area over a hidden native file input

Status: record.

Why: D57 (`docs/decisions.md`), the user, 2026-11-24: "Upload is built as a kit button and drop area with a hidden native file input that opens the picker and holds the files: a narrow, named exception to D22." Its cost, as the user accepted it: more kit code to test, and the scripted click on a hidden input assumed to work in three engines, not tried. It is the last of Aria UI's entries with no registry item but the two not needed (`docs/loops/parity-rest/result.md`). `docs/STATE.md` still says upload "waits on the user (settled, D69)"; nothing in D69 or `docs/loops/picks-review/result.md` holds it, so that sentence is wrong. Not asked by the user in these words: the orchestrator's pick of a decided, unbuilt item under the standing goal.

Scope: `kit/components/upload/` (new: class, define file, stylesheet, manifest); `kit/components/registry.ts`; `kit/choices.ts` (a choice option, so its `avoid` stands); `kit/CLAUDE.md` (the D22 sentence names the new native part, within budget); `kit/test` (its test file, `suite.js`, `index.html`, `beforechange/` if it has an agent key); `demo` (an element of it, as every component has); `site` if its sheet needs something the generator lacks; `scripts/check.mjs` (the native-element line allows the one new native part, by name); `docs/vocabulary.json` if a term is new. A file outside it: stop and report a plan defect.

## What to build

1. **`ui-upload`**, a form control on `UIFormElement` (`kit/CLAUDE.md`, Author a component): a button part (the author's or created) that opens the picker by a scripted `click()` on a hidden `input type="file"` part it creates (`data-created`, the one named exception to D22), and the element itself as a drop area (dragover, drop, a `:state(over)` while files are over it). Props at least `accept`, `multiple`, `disabled`, `required`, `name`; `value` is the list of chosen files (`formValue()` a `FormData` with each file under `name`); a chosen file list is shown as text inside (names, and a way to clear); changes go through `proposeChange` (`beforechange`, `input`, `change`). Keys: Enter and Space on the button open the picker; the drop area is not a second tab stop.
2. **Manifest** on the schema: `kinds`, `use`, `avoid` (and its option in `kit/choices.ts`), `children`, `rules` with counter-examples, `a11y` (`apgPattern` if any, `tabStops`, `keymap`), `examples`, `status: "experimental"`, every prop and its token block (D25). Sizes as the other controls (one control tall).
3. **Proof in three engines:** "geometry at 10, 14 and 22px"; the picker opens from a trusted click and from Enter and Space (assert the hidden input received a `click`, since a real picker cannot be driven headless: say so); a drop of files by a dispatched `DragEvent` with a `DataTransfer` (Chromium and Firefox build one; say what WebKit allows) sets the value, fires the three events in order, honours `accept` and `multiple`, and is ignored when disabled; a form submit carries the files; `required` makes the form invalid while empty; reset restores empty. The native-element line of `check` allows `ui-upload`'s hidden file input by name and still fails on any other, with a fixture each way.
4. **Demo and site:** an element on the demo (its section of forms), and its sheet on the site, generated as every component's.
5. `docs/STATE.md` is the orchestrator's: list in `result.md` what is now false there (the "waits on the user" sentence among them).

## Proof

- Each test red first where it can be (say which mutation); `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- Screenshots of the demo's upload, empty and with two files listed, in the three engines at 14px; read them.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
