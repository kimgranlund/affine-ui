# L-101 result

Status: record.

## Built

- `kit/blocks/index/index.css`: the preview group fills the stage less one stage padding (see Centring), the caption first at its top start and the specimen under it. The card part keeps its element and loses its box: no ground, edge, radius, padding, shadow or backdrop filter, so the specimen stands on the stage's ground. Width rules are unchanged (at least 9H, at most the stage less its padding on each side, as wide as the specimen wants). The card's fill override is gone.
- `kit/blocks/index/index.manifest.ts`: the three card properties removed; the sentences for the stage, preview, padding and the behaviour paragraph reworded.
- `site/site.css`: the "Show everything" dialog no longer sets `--block-index-card-bg`.
- `kit/test/block-index.test.js`: the centred-place assertions are now the top-left place (preview at stage start + padding, top + padding, caption on the start line) plus "the specimen has no box of its own" (transparent ground, 0 border, radius, padding, no shadow or filter); the grounds line holds the stage only; the width test reads the specimen with no card edge.

## Centring (the user's second word, 2026-11-30: "the component artifact should be centered on canvas area")

- The preview group fills the stage less one stage padding each side (`inline-size`, `block-size` in `index.css`), a grid of the caption (auto) over a 1fr row, the card `place-self: center` in it: the caption at the group's top start, the specimen centred across the group and down in the height under the caption.
- Where the stage is not stuck (Home, whose index comes last; mid-scroll; the list's end) only part of it is in the window, so the group would run outside it. `block-index.js` `#fit()` sets the group's inline `block-size` to the part of the stage in the window less two paddings, on open, on each scroll (once a frame), on resize and on the observer's tick; the group is sticky inside the stage, so its start follows the window's top. A stuck stage is the whole window, as before. Removed on close. The stylesheet's block size is the answer before any measurement.
- `scripts/site-check.mjs` (the stage line): the preview inside the stage and the window and inside the stage's part in the window; the caption at the group's top start; the card centred across the group and in the height under the caption.

## Breaking (for the next news entry)

Removed public properties: `--block-index-card-bg`, `--block-index-card-shadow`, `--block-index-card-filter`. A page that set them sets nothing now.

## Picks, not confirmed

- The stage itself is kept: its ground, stickiness and height unchanged (the user asked about the contents only).
- The specimen's offset is a margin on the preview group, not a stage padding, because the stage must keep no padding (its drawn width tells the block whether it has a stage).
- The place is logical (start, start): under rtl the group sits at the right. Not tested under rtl.
- The specimen is no longer inset by the card's padding, so its focus ring or shadow reaches the stage padding's edge.
- The preview pattern's own card rule (outside this scope) is overridden in the block, not edited.

- The visible height is an inline style written by script (a length of the moment), not a custom property, since a channel may not be declared in a rule. Picks, not confirmed.

## Left

- A caption-only row and an empty stage are unchanged.
- Screenshot read in Chromium only (site Home at 1280px, the button row shown): the caption "A button." with "stable" under it at the stage's top left, 5px in, and the "Send invite" button on the stage's plain ground with no box; the stage stays a sticky lighter panel. Firefox and WebKit not looked at.

## Check

`node scripts/check.mjs --only site,block-index` after the centring: the block-index lines and the site's stage line (now also: the group fills the stage's part in the window less its padding, and after a scroll of 300 and of -150px) pass in Chromium, Firefox and WebKit. Two FAIL lines, Firefox and WebKit only: "site tables render as their model" at `/themes: theme-inputs 62 rows, model 7 rows` (the Themes page, another layer's; Chromium passes). Red proof of the fit (call disabled) not run.

Screenshots (`shots/`, Chromium, 1280px, a row hovered): Home with the stage low (stage 340..1240, group 345..895, the icon at 630 in the middle of the part under the caption) shows the caption at the stage's top left and the icon centred in the visible part.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Site, blocks, patterns:** the index stage (L-101), the jig's end cells, tabs and Go buttons (L-102, L-112, L-125), the palette's insets (L-103), operable pattern sheets (L-105), the nesting story and links in stories (L-106, L-113), the composer (L-115, L-121), the sign-in form (L-124), buttons in sortable headings (L-126).
