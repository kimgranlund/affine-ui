# L-096: an avatar in a button is centred on the line

Status: done.

## Built

- An avatar in an md button is centred on H / 2, as a badge and a key are since L-095: `vertical-align: top`, then half the line down and half its own height up, which moves no other box. Before, its own `vertical-align: middle` set it on the text's middle, 1 to 2.8px below the button's centre (the review of L-093 and L-094 measured it).
- A hidden avatar in a button is not displayed, as a hidden badge or key is not.
- `button.manifest.ts`'s `--button-line-height` note names the avatar.

## Proof

- The centring test of L-095 gained two rows, a small avatar before the text and one after it beside an end icon, at 10, 14 and 22px. With the fix every text run, glyph and box sits within half a pixel of H / 2 in Chromium, Firefox and WebKit (`node scripts/check.mjs --only button`).
- The rows' fallback is one letter. With "KG" the test's width comparison was 0.4px off at 10px text: the two letters overflow the 12px avatar, which clips them, so the range read the overflow. The centring was already right.
- Not proven: no run of the new rows on the old CSS. It was measured by hand before, at 1 to 2.8px low.

## Left

- A default avatar (H) in an md button is taller than its line (H − 2B) and overflows by a border at each edge; only the small one fits.
