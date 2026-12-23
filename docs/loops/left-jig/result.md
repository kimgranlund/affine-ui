# left-jig: the result

The leftovers of 2026-12-21 (the user's "Run leftovers"): gap-jig's item 4 and gap-static's two "not done" lines. Each test or fixture was run on the old code first and failed there.

## Items

1. **The jig's own copy of the type role classes: done.** `jig/jig.src.html` loses its 17 lines of `.host .ty` and `.host .t-*` rules and gains `<style id="type-roles">/*TOKENS:type-roles*/</style>`, after the token styles and before the panel's `@layer base` (the kit file's `@layer base, kit;` names the same order). `jigHtml()` in `scripts/build/pages.mjs` fills the mark with `tokens/type/type-roles.css`, comments stripped. The three `.host .prose > … .t-subheading` rules stay: they space prose, they declare no role.
   - Test (`kit/test/block-jig.test.js`): "the jig takes the type roles from the kit: its source declares no .ty or .t-* rule, the built page has them only from tokens/type/type-roles.css, and its text takes their sizes and colours". It reads the source's style blocks for a role selector, walks the built page's own `<style>` sheets for role rules (all in `#type-roles`, which equals the file), and compares the computed size and colour of a canvas heading, display, kicker and subtitle with `var(--type-…)` and `var(--color-…)` probes.
   - Red on the old source in three engines (`--only block-jig`, 3 FAIL, no other): "expected [], got [".host .ty", ".host .t-display", … ".host .t-kicker"]". Green: below.
   - Screenshots at 1280px, the Type tab, in Chromium: `jig-type-before.png` and `jig-type-after.png` in the session scratchpad. What differs, from the computed styles of all 51 `.ty` elements: only the colour of display, heading, subheading and title, now `--color-strong` (oklch 0.18) where it was the inherited ink (oklch 0.35), as the kit's `@layer kit` rule sets. Size, line height, weight, tracking, case and margins are the same on every element; the kicker keeps its size (`--type-kicker` is `--type-label`) and its muted colour.
2. **A named colour in the jig's shorthand: done.** `jigColours` (`scripts/check/generated.mjs`) read only the first word of `color`, `background`, a border colour, `fill`, `stroke` and `outline-color`. It now reads every word of those and of `border` and its sides, `outline`, `box-shadow`, `text-shadow`, `text-decoration` and `column-rule`, against the 148 CSS named colours; a word inside a dashed name (`--color-line-red`) is no word.
   - Fixtures in the jig colour line: six shorthands (`border: 1px solid red`, `border-bottom: … dashed Navy`, `outline: 2px solid white`, `box-shadow: inset 0 0 0 1px black`, `background: var(--x) no-repeat teal`, `text-decoration: underline dotted gray`), and a sound block (style keywords, tokens, a gradient of tokens, `none`, `center`) that must pass.
   - Red on the old rule (`npm run check:static`): "missed:" all six. Green: the line passes, and the real `jig/jig.src.html` passes the stronger rule.
3. **Page links with `media="print"`: done.** `linksOf` (`scripts/check/helpers.mjs`) drops a link whose `media` is exactly `print`; `screen`, `all` or a list still count. No page in the repo links one today.
   - Fixtures in `scripts/check/layers.mjs` (where gap-static put `linksOf`'s): the fault "a page linking a component it uses for print alone" expects "does not link kit/components/button/button.css"; a pass fixture links it with `media="screen"`.
   - Red on the old `linksOf`: "expected … does not link …, got no problem". Green: the layers line passes.

## After the fixes

- `npm run build`: done. `npm run check:static`: exit 0; `stale` for the five published pages and the Runs board, as expected after a source change.
- `node scripts/check.mjs --only block-jig`: exit 0, 912 pass lines, no FAIL, no skip. The first green run failed the new test itself in three engines: it picked the canvas's first `.t-heading`, an `sm` cell (18px against `--type-heading`'s 20px); the test now takes the md cell. The red run stopped at the source assertion; on the old page the colour assertion would fail too (the heading drew ink, not strong).
- `node scripts/check.mjs --only pages`: exit 0, 1,002 pass lines, no FAIL, no skip. Partial runs, not the gate; the full check was not run (the brief).

## For the orchestrator

- `tokens/type/type-roles.css`'s header says "Not included in the jig build, which has its own canvas styles": now false, and outside this lane's files. Change it to say the jig inlines it.
- `scripts/check/layers.mjs` was edited for the `linksOf` fixtures (two lines), outside the named files but where that function's fixtures live.
- `jig/CONTEXT.md`'s Author part could name the mark; not this lane's file.
