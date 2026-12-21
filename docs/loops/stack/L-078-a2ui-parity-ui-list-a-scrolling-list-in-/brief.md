# L-078: A2UI parity: ui-list, a scrolling list in one direction

Status: record.

Why: parity with the A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). On 2026-11-28 the orchestrator compared the catalog with the kit and found this missing; the user said "yes, plan the missing items". Read the guide's section for this item before you start.

## What to build

A2UI's **List**: a scrollable list of components, `direction` vertical (the default) or horizontal.
- Build a horizontal one so the scrollbar is hidden where the platform allows, with its children's width capped so they do not stretch.
- Decide its role (a list, or none) and say why. Say how it differs from `ui-stack`, which does not scroll, and from `ui-carousel`, which shows one slide at a time; give both an `avoid`.
- Keyboard: a scroller that takes focus when it overflows (WCAG 2.1.1), and arrows that scroll it.

Scope: `kit/components/list`, `kit/test/list.test.js`, `kit/components/registry.ts`, `kit/test/suite.js`, `kit/test/index.html`, `kit/test/cases.js`, `demo/index.html`, `demo/icons.js`, `kit/choices.ts`, `site`.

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
