# L-194 result: D114, a Tier choice in Settings for the previews

Status: record.

Gated: its first `done` was refused ("changed outside L-194's scope: scripts/check.mjs", L-195's uncommitted edits in the same tree), and it was committed once the tree was clear; WebKit was owed then, and `green-82` (66e9cbe6) ran all three engines.

## What it does
- `site/index.html`: a Tier row in Settings (Product, Content, Brand), after Text size, `ui-select[data-site="tier"]`.
- `site/site.js`: `tierSpecimens(where)` draws every `.scope[data-specimen]` (not a row's `data-preview`) at its own size plus the tier's text step, read from `--tier-content-text` / `--tier-brand-text` (never a literal), with the class `tier-content` or `tier-brand` (it brings `--tier`; the inline size beats the class's own `font-size`, so the step is added here). The caption's size becomes "16px (Content)"; a caption with no size gets ", 16px (Content)" appended. `html[data-tier]` names the tier; the choice is stored under `tier` and applied when the page loads and on each route; Product stores nothing and restores the build's sizes and captions.
- `scripts/site-check.mjs`: a static line (the select's three options, with a fixture pair), a wiring line "the Tier setting" (five pages: a component sheet, the matrix, a block, a shell, the three-tiers story; at Content and Brand, then after a reload, then back to Product: size = base + step, `--tier` = 1.5 or 2, caption names size and tier, head, bar and Settings keep their size, storage and select agree), and a grid walk of every GRID_PAGES page at 1280px under Content and Brand (964 elements, 36 page views).
- `site/CLAUDE.md` says what Tier does.

## Picks, not confirmed
- Left alone under every tier: the three-tiers story (its specimens are the tiers) and a specimen whose caption states a control's height (the rule's "10px text, 20px control" would be false).
- Row previews (the index stage, Show everything) are not drawn at the tier: D114 names the Specimens part, the matrix, block and shell specimens.
- A caption with no size (a cast's "h2", a material's name) gets the size appended, so every tiered caption names it.
- A figure's frames (blocks in an iframe, the Themes bento) are not tiered: the setting is on the page's root, not the frame's.
- The `.scope` classes and `data-size` are written at run time; the generated HTML, and so every static line, is unchanged.

## Proofs
- Red without the change (each mutation run through `check --only site`, then restored): the class not added: both engines "--tier is 1, expected 1.5"; the step zeroed: "drawn at 10px, expected 12px" and "captioned '10px (Content)', which does not name 12px". Chromium and Firefox red alike.
- Green with it: the static Tier lines, both new site lines in Chromium and Firefox. WebKit did not run: the macOS session was locked (`CGSSessionScreenIsLocked`), so WebKit is owed to the batch.
- Screenshots (Chromium, 1280px, `ui-button` sheet) in `shots/`: product, content (12, 16, 24px) and brand (14, 18, 26px). Read: the page text, head and bar are the same at all three; the specimens grow, the captions name their size and tier; a long example caption wraps to a second line at 1280px.

## Not verified
- WebKit; Firefox and WebKit by eye; 380px with a tier (the grid walk runs at 1280 only; a specimen wider than its span takes a row as before, the fit walks run under Product only).
- The full check: other layers' edits make `--only site` red on L-195's lines (flush manifests and the outline-offset line).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **Tier for previews (L-194, D114, 2026-12-06).** Settings has Tier (Product, Content, Brand), stored and applied before paint; a live specimen takes the tier's text step (+0, +2, +4px) and multiplier, its caption the drawn size ("16px (Content)"); the page, bar and Settings unchanged. The grid walk runs under each tier at 1280px only. Picks, not confirmed: the three-tiers story and height captions not tiered, row previews and framed blocks not tiered.
