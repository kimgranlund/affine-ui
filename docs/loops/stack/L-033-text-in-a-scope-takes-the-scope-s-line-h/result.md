# L-033: Text in a scope takes the scope's line height

Status: record.

## Built

- `tokens/reset.css`: `@layer base { :where(:is(.scope, ui-tier) > :not(.scope, ui-tier)) { line-height: var(--line-body, 1.5em); } }`. A scope's direct children that are not scopes take the scope's body line; their descendants inherit it as the body's children inherit the body's. The scope itself still sets none (D18). No new length: the fallback is the one `body` already uses.
- `tokens/CLAUDE.md`: the D18 line says where a scope's children get their line height; the file list says reset.css holds the scope's line too.
- `kit/test/tokens.test.js`: three tests (below).
- `scripts/check.mjs`: the headless line ("without the tokens lays out as with them at 16px") takes the new page-base rule back in its first frame, in the same layer (`@layer base { :is(.scope, ui-tier) > * { line-height: inherit } }`), as it already put the page base's line height and face inline on the host: the line compares a component's fallbacks, and the second frame links no page base at all. Without it `pattern-specimens` failed in three engines, because its example holds two `.scope` specimens at 10 and 14px whose spans now sit on 12 and 20px lines with the tokens and on 24px without. The comparison is what it was before this layer.

## The layer, and why

Candidates probed in Chromium, Firefox and WebKit with the real `tokens.geometry.css` and `button.css`, with reset before and after the kit, and a page's `@layer page` rule between them:

| | reset, then kit | kit, then reset |
|---|---|---|
| `@layer base` (built) | button 22px (kit wins), page layer wins | button 36px: base outranks kit |
| `@layer kit.base` | button 22px, page layer wins | button 22px |

`kit.base` loses to every direct `@layer kit` rule in any load order, but it names `kit` at reset.css's place: a page that follows `kit/CLAUDE.md` and puts rules (a bare `label {}`) in a layer of its own between reset.css and the kit would then outrank the kit, where today the kit outranks it. That changes the cascade for consumers, so it was not built.

`@layer base` is the lowest layer wherever reset.css is the first sheet to name a layer, which is every real load order: the site's build (`siteAssets` in `scripts/lib.mjs`: tokens, fonts.css, reset.css, every kit stylesheet, site.css), the demo, its shell page and the kit test pages (links in that order, and `check`'s page-links line fails a page that links a component before the token files and reset.css), the headless and reach frames in `check`. The jig links no reset.css, so nothing changes there; a page that loads the kit without reset.css gets no rule, as before. Unlayered rules beat it everywhere (the `.ty` roles in `tokens.geometry.css` are unlayered), as do `@layer kit` and `@layer site`.

Left: a page that links a kit stylesheet before reset.css makes `base` outrank `kit`, and a scope's direct child that is a component then takes the scope's line over its own (`ui-button` 36px where 22px at F = 22). `check` holds the repo's pages to the order; a consumer's page is told the order by `tokens/CLAUDE.md`. Not done: no `:where()` unlayered alternative, since an unlayered rule beats `@layer kit` whatever its specificity.

## Proof

Three tests in `kit/test/tokens.test.js`, run on the suite page (which links the page files in order) and an iframe:

1. "text in a scope sits on the scope's body line": a paragraph, a paragraph three levels down and an inline span directly in a `.scope` at 10, 14 and 22px (12, 20, 36px, `docs/model.md`'s Body line); a paragraph in a `ui-tier` at 10 and 22px; a nested scope's child either way round (10 in 22, 22 in 10).
2. "a component and a type role directly in a scope keep their own line height, and the scope's tokens still resolve": `ui-button` keeps its own (equal to its font size); a `.ty t-heading` directly in the scope equals one a level down; `--control-height` in the scope and in its paragraph, and the button's height, are 62px at F = 22; a `ui-tier` and a `.scope` at 22px directly in a 10px scope each resolve it to 62px (both are skipped).
3. "the scope's line loses to a later @layer and to an unlayered rule": an iframe with the four page files, an `@layer site` rule and an unlayered one win, an untouched paragraph is 36px.

Red, each with `node scripts/check.mjs --only tokens,pattern-specimens` and reset.css restored after:

- Rule removed: 1 and 3 fail in all three engines ("F = 10 … expected 12px ×3, got 20px ×3").
- Rule unlayered (`:is(...) > :not(...)`, no layer): 2 fails in all three ("ui-button's own line height … expected 22px, got 36px"), 3 fails (`@layer site` loses), and the headless specimens line.
- Rule on the scope itself (`@layer base { :where(.scope, ui-tier) { … } }`): Firefox only, which voids the tokens as D18 says: 1, 2 and 3 fail there ("the control height in the scope and in its paragraph is 4F - 26 at F = 22, and so is the button: expected 62px ×3, got 0px, 0px, 52.25px"), with the shell, grid and page-padding token tests and twelve specimens pattern tests; Chromium and WebKit pass 1 to 3.
- Unlayered with `ui-button` excluded, so the `.ty` line is reached: 2 fails in all three ("a .ty heading directly in the scope has the line height it has one level down: expected 50px, got 36px").
- `ui-tier` dropped from the selector: 1 fails in all three ("F = 10: a paragraph in a ui-tier: expected 12px, got 20px").
- Nested scopes not skipped (`:is(.scope, ui-tier) > *`): Firefox only, 1 ("a nested scope's child …: expected 36, 12, 12px, got 33, 12, 15px") and 2 ("a scope or a ui-tier directly in a scope is skipped …: expected 62px ×2, got 0px ×2"); the second assertion was added for this mutation, after the full check below.

Green with the rule: all three, and the headless specimens line, in three engines.

## What it moves

The first full check with the rule (before the headless fix and with a missing import in the new test) failed only the headless `pattern-specimens` line in three engines and the two new tests in Chromium (the import). Every site line passed in three engines (grid walks at nine widths, text roles, row previews, the bar), and the demo's and jig's lines: no line was tied to the old length. The table pattern's own line height was left as it is (not proven identical).

Before and after, on the live source (`npm run serve` on port 8093, Chromium at 1280px; "before" injects the headless line's neutralising rule, `@layer base { :is(.scope, ui-tier) > * { line-height: inherit } }`), counting every element whose height or line height differs: the sheet pattern's page 30 of 503 (the four specimens' text), the button's component page 0 of 711 (its specimens are components with their own line), Home with a row's link focused 0 of 1,048, the demo's slider scope at 10px 17 of 1,096 and at 22px 14 of 1,096. In the demo only text spans and inline icons inside the controls change line height (20px to 12 or 36px); every control's height is the same (62px at 22, 14px at 10 inside the join), and the two screenshots at 22px read the same.

On the selected example (`#/patterns/sheet`), the paragraph "Use it for a list of more than five." in the four specimens measures 12px lines at 10px text, 20px at 14px and 36px at 22px (it was 20px at every size). Screenshots of the 22px specimen at 1280 and 400px: the paragraph and "Two settings." sit on 36px lines, proportionate to the 22px heading and labels; the label "Use" stands above its body's first line, the sheet's known gap, and that gap grew by about 8px at 22px (half of the 16px the paragraph's line gained), as did the gap under the head's name.

## Check

`npm run build`, then `node scripts/check.mjs --static`: 410 passes, 0 FAIL, 0 skip. The full `npm run check` (run under the gate lock with its output to a file; the exit code was not captured): "all checks passed", 6,778 passes (Chromium 2,123, Firefox 2,122, WebKit 2,122), 0 FAIL, 0 skip; `stale` for the site and the demo (not republished) and the Runs board (2 rows behind), as expected. After the nested-scope assertion was added: `npm run build` exit 0, `node scripts/check.mjs --static` exit 0 (410 passes, 0 FAIL, 0 skip), and `node scripts/check.mjs --only tokens,pattern-specimens` exit 0 with the three tests passing in each engine. The full check was not run again after that one assertion.

## Picks, not confirmed

- The headless line's first frame takes the new rule back (above): a change to a check, judged to keep the comparison it made before; a reviewer should confirm.
- The layer's name, `base`. A page or framework with its own `@layer base` (Tailwind names one) merges with it, at whichever place it was first named.
- A top-level layer over a kit sublayer (above).
- The rule's reach: direct children only, nested scopes skipped.

## Found

- A page's own layer named before reset.css (a `<style>@layer page` above the links) ranks below `base`, so this rule beats that page's line height on a scope's direct children. Not measured.
- Bare text directly inside a scope (a text node with no element) still inherits the body's length: accepted in the brief.
- A scope's direct child that sets its own font size likely takes the scope's line, not one for its own size, as body's children do: read from how a custom property inherits, not measured.
- For `docs/STATE.md`: the Known gaps entry "Plain text inside a `.scope` keeps the body's line height as a px length …" is fixed but for bare text nodes and pages that link the kit before reset.css. For `docs/decisions.md` D18: its cost cell ("A scope that wants a line height sets it on its children") is now done by reset.css for every scope.
