# L-194: D114: a Tier choice in Settings for the previews, with its bigger text

Status: record.

Asked, in these words: "With bigger text"

Scope: `site`, `scripts/site-check.mjs`, `kit/patterns/specimens`.

## What to build (D114 in docs/decisions.md; option 3 of the "Affine Tier Setting" page, "With bigger text")

- Settings (`site/`) gains a Tier row: Product (default), Content, Brand; stored and applied before paint as Scheme, Text size and Width are.
- It applies only to live previews: each sheet's Specimens part (`div.scope[data-specimen]`, inline `font-size` today), the Size by state matrix, and block and shell specimens. A specimen drawn at 10, 14 or 22px takes the tier's text step (+0, +2, +4px) and multiplier (`tier-content` / `tier-brand` in `tokens/tiers/tiers.css`; today the inline font-size beats the tier class's own, so apply the step to the specimen's size and the tier's multiplier together).
- Each caption names the size it is drawn at under the tier (for example "16px (Content)"), so no printed size is false. The page itself, the bar and Settings do not change.
- `scripts/site-check.mjs` and the site's lines learn the setting: specimens and captions are true under each tier, in three engines; the grid walk still holds.
- `site/CLAUDE.md` says what Tier does.
- Screenshots: a component sheet under each tier, Chromium, in the layer's `shots/`.
Gate: `node scripts/stack.mjs done L-194 --only site`. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
