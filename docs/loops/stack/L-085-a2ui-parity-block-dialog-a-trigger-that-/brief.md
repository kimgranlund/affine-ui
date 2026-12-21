# L-085: A2UI parity: block-dialog, a trigger that opens a dialog

Status: record.

Why: parity with the A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). On 2026-11-28 the orchestrator compared the catalog with the kit and found this missing; the user said "yes, plan the missing items". Read the guide's section for this item before you start.

## What to build

A2UI's **Modal**: a trigger child that the person sees, and a content child that opens over the page in a dialog when the trigger is pressed. It closes by an X, the backdrop or Escape; on a narrow screen it is a bottom sheet.
- Build it as a block that composes the `dialog.dialog` pattern (`openDialog`) and, below a width, the `drawer` pattern as the bottom sheet. It takes a `trigger` part and a `dialog` part, as `block-command` does: focus returns to the trigger, the trigger gets `aria-haspopup="dialog"`, and a close part is optional.
- Give it the `dialog` and `drawer` patterns in `uses.patterns`.
- Say how it relates to `ui-popover`, which is not modal.

Scope: `kit/blocks/dialog`, `kit/blocks/registry.ts`, `kit/test/block-dialog.test.js`, `kit/test/suite.js`, `kit/test/index.html`, `demo/index.html`, `site`, `kit/choices.ts`.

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
