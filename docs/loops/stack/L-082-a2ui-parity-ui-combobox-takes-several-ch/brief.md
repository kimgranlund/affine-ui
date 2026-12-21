# L-082: A2UI parity: ui-combobox takes several choices

Status: record.

Why: parity with the A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). On 2026-11-28 the orchestrator compared the catalog with the kit and found this missing; the user said "yes, plan the missing items". Read the guide's section for this item before you start.

## What to build

A2UI's **ChoicePicker** with `filterable` and `multipleSelection`: `ui-combobox` gains `multiple`.
- Picking an option toggles it into a value array. The box shows the chosen options as removable chips before the text (each a button with its name, removed by Backspace on empty text), and the list keeps the chosen ones marked and stays open after a pick.
- A form submits each value under `name`.
- Follow the APG combobox with a multi-select listbox (`aria-multiselectable`). Keep the single mode byte for byte (its tests stay green), the embedded mode for the palette, and every existing keymap row; add rows for the new keys.
- Breaking changes, if any, go in `result.md` for the next version's news.

Scope: `kit/components/combobox`, `kit/test/combobox.test.js`, `kit/components/option`.

## How to build it

- Follow the root `CLAUDE.md`, the folder guide (`kit/CLAUDE.md` with its "Author a component", `kit/patterns/CLAUDE.md` or `kit/blocks/CLAUDE.md`) and the nearest existing item, copied as the guide says.
- Every length is a token, with an `em` fallback. The manifest, the class and the stylesheet change together. Add the item to the registry, to `kit/choices.ts` (an option, and an `avoid` where one fits), to the demo, and to the suite's test list.
- Write a test named "geometry at 10, 14 and 22px", plus tests of behaviour; each must fail first. Fill the keymap if the item takes focus.
- The name, the attributes and every value are picks, not confirmed. List them in `result.md`, with the A2UI property each one answers.

## How to finish

- Run `npm run build`, `npm run check:static` and `node scripts/check.mjs --only <id>,pages,site`. Do not run the full check.
- If WebKit fails at once saying the screen is locked, say so.
- Take screenshots of the demo and the site's sheet at 14 and 22px, light and dark, in Chromium, and one in Firefox and one in WebKit. Read them.

## Rules

- Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit.
- Servers you start use neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.
- A file outside the scope is a plan defect: stop and report it.
- Write `result.md` beside this brief.
