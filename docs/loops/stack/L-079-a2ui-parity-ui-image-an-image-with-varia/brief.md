# L-079: A2UI parity: ui-image, an image with variants and fit

Status: record.

Why: parity with the A2UI v1.0 basic catalog (https://a2ui.org/specification/v1.0-basic-catalog-implementation-guide/). On 2026-11-28 the orchestrator compared the catalog with the kit and found this missing; the user said "yes, plan the missing items". Read the guide's section for this item before you start.

## What to build

A2UI's **Image**: an image from a URL, `fit` (CSS `object-fit`), and the variants `icon`, `avatar`, `smallFeature`, `mediumFeature` (the default), `largeFeature` and `header`.
- Map each variant to the kit's lengths: `icon` is an icon size, `avatar` the avatar's size, and the features and header are lines in F. State each in the manifest. Use kebab-case values if the kit's naming asks for it; the A2UI mapping comes later.
- The author writes a native `<img>` inside, which the element sizes and never moves, or the element takes `src` and `alt`. Pick one and say why. D22 is about native form controls, so an `<img>` child is allowed.
- Media URLs: implement the guide's validation ("Media URLs") as a function in `kit/core/` that this element and later media elements share. It trims the value, allows only `http:`, `https:`, `data:` and relative paths, needs `//host` for http and https, refuses `//host` relative paths, and drops tab, newline and carriage-return characters before checking. Test every case the guide names, then draw nothing for a refused URL.
- `alt` is required unless the image is decorative (`alt=""`): a validator rule with a counter-example.

Scope: `kit/components/image`, `kit/test/image.test.js`, `kit/components/registry.ts`, `kit/test/suite.js`, `kit/test/index.html`, `kit/test/cases.js`, `demo/index.html`, `demo/icons.js`, `kit/choices.ts`, `site`.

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
