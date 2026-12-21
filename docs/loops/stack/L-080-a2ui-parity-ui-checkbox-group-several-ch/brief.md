# L-080: A2UI parity: ui-checkbox-group, several choices as one value

Status: record.

Why: parity with the A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). On 2026-11-28 the orchestrator compared the catalog with the kit and found this missing; the user said "yes, plan the missing items". Read the guide's section for this item before you start.

## What to build

A2UI's **ChoicePicker**, `multipleSelection` with `displayStyle` checkbox: a group of `ui-checkbox` elements that holds one form value, an array of the checked values.
- Follow `ui-radio-group` (a provider, `role="group"` named by a `ui-field` or `aria-label`), with its `value` and `change` through `proposeChange`.
- A form submits each checked value under the group's `name`. Give it `required` (at least one) and a `min`/`max` count if cheap.
- Say how it relates to `ui-toggle-group multiple`, which is the chips style, and to separate checkboxes, and add a choice to `kit/choices.ts` for picking several of a few.

Scope: `kit/components/checkbox-group`, `kit/test/checkbox-group.test.js`, `kit/components/registry.ts`, `kit/test/suite.js`, `kit/test/index.html`, `kit/test/cases.js`, `demo/index.html`, `demo/icons.js`, `kit/choices.ts`, `site`.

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
