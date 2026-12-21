# L-081: A2UI parity: ui-text, the type roles as an element

Status: record.

Why: parity with the A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). On 2026-11-28 the orchestrator compared the catalog with the kit and found this missing; the user said "yes, plan the missing items". Read the guide's section for this item before you start.

## What to build

A2UI's **Text**: displayed text with `variant` body (the default) or caption (smaller, muted).
- Make an element whose variant sets one of the kit's type roles (`tokens/type`; the role classes in `type-roles.css`): body, caption (the label role in the muted colour, or the role closest to "0.8x base, lighter"), and the other roles the type manifest holds (title, heading and so on), each a value.
- The tag `ui-text` is free; the folder `kit/components/text/` is taken by the text-control base, so use another folder id (for example `text-role`) and say how the id and the tag differ, or pick another tag and say why.
- No Markdown: say in the manifest that the kit renders text as written, and that a renderer parses Markdown itself. Text inside is the author's and is never moved.

Scope: `kit/components/text-role`, `kit/test/text-role.test.js`, `kit/components/registry.ts`, `kit/test/suite.js`, `kit/test/index.html`, `kit/test/cases.js`, `demo/index.html`, `demo/icons.js`, `kit/choices.ts`, `site`.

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
