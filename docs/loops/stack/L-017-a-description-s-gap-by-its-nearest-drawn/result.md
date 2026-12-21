# L-017 result: a description's gap by its nearest drawn sibling; three unguarded check lines

Status: record.

The user's words, as for L-006, L-012 and L-014: "no negative margins kit-wide". A reviewer read L-013 and L-014 and found one blocking fault and three unguarded lines. Each fix and each guard was proven red first: the CSS in Chromium, Firefox and WebKit (`node scripts/check.mjs --only pattern-dialog`), the guards by `node scripts/check.mjs --static` with the guarded line mutated and then restored by copy.

## 1. A description's gap (blocking)

- **Fault.** L-014's rule decided a description's gap by looking at other descriptions and headings (`:has(~ heading ~ description)`). So `H P D H [D2 hidden]` gave the first description 0 where it should have the gap, and `H P D H D2` gave both descriptions 0.
- **Fix** (`kit/components/card/card.css`, `kit/patterns/dialog/dialog.css`, `drawer/drawer.css`, `empty/empty.css`). The last rule now has four selectors, each starting at the surface:
  - three that read the description's own nearest sibling, with zero, one or two undrawn elements (the existing undrawn set) between it and a drawn heading: `H + D`, `H + U + D`, `H + U + U + D`. These hold whatever other descriptions the surface has.
  - a fourth for any run of undrawn elements. It is L-014's selector, used only while the surface draws one description (`<surface>:not(:has(> D:not([hidden]) ~ D:not([hidden])))`), and the description in its inner `:has()` must be drawn.
- **Why four, not the brief's three.** The three enumerated selectors alone broke L-012's test, "an element not drawn in the column … neither takes nor gives the gap". That test puts ten undrawn elements between the heading and the description. It went red in all three engines, so the brief's mechanism alone regressed an earlier fix. The fourth selector keeps that case exact.
- **The limit**, stated in the four stylesheet comments and in the gap property's `note` of the four manifests (`--card-gap`, `--pattern-dialog-gap`, `--pattern-drawer-gap`, `--pattern-empty-gap`): when a surface draws two or more descriptions, at most two undrawn elements are skipped. A description three or more undrawn elements after its heading then takes the gap.
- **"The surface holds one description"** is gone from the four comments. No manifest held it.
- **Proof.** The test "a description right under its heading takes no gap …" in `kit/test/pattern-dialog.test.js` now gives each case its own targets. It keeps L-014's six cases and adds:
  - the ten of the brief's fourteen cases that L-014's six did not already hold;
  - `H template [popover] D`, 0;
  - three undrawn elements with one description, 0, and the same with a hidden second description, 0;
  - the stated limit, three undrawn elements and a second drawn description, which take the gap.
- **Red, on the tree before the fix, in all three engines:** `H P D H D2, d` and `H P D H [D2 hidden], d` were `0px` where `20px` was expected, in each of the four surfaces. Nothing else was red.
- **Each half mutated:**
  - Without the fourth selector, L-012's test was red in three engines.
  - Without the three enumerated selectors, `H D D2, d` and `H P D H D2, d2` were `20px` where `0px` was expected, in three engines and four surfaces.
  - With the gate's two `:not([hidden])` dropped, `H template [popover] datalist D [D2 hidden], d` was `20px` where `0px` was expected, in three engines and four surfaces. The inner `:not([hidden])` is held by `H P D H [D2 hidden]`.

## 2. `readBy` compared alone

Two fixtures in the reads block of `scripts/check.mjs` leave every component's `reads` untouched:

- a pattern listed under a token it does not read: the problem must start `readBy <t> patterns:` and say `has <p>`;
- a block shifted out of a token's `blocks`: the problem must say `lacks <b>`.

Red with the `diff(\`readBy …\`)` line deleted: "a pattern listed in readBy under a token it does not read was not found (--border skeleton); a block dropped from readBy only was not found (--border block-trigger)".

## 3. The catalog's keys

- **The line.** A new check line, "each component entry holds only the 20 keys catalogFrom emits", compares each component entry's keys with an allow-list (`ENTRY`), which is the union of the keys emitted today. Any other key is also pushed onto the leak line.
- **The fixture.** A copy of the catalog with `tokenList` added to its first component must be reported.
- **Red.** With `tokenList: m.tokens,` added to `catalogFrom` and the catalog rebuilt, so that "catalog.json is current" passed, both the new line and the leak line FAILed ("ui-icon.tokenList, ui-button.tokenList, …"). It was restored and rebuilt.

## 4. The escape skip in `cssReads`

- **Not dead code.** A fixture for `cssReads` only, `a\"b { inline-size: var(--slot); content: "x"; }`, must count `--slot`.
- **Red.** With the line `if (ch === '\\') { k += 2; continue; }` deleted from `scripts/lib.mjs`: "cssReads took an escaped quote outside a string for the start of one and missed the read after it". `lib.mjs` was restored by copy (`cmp` equal) and is unchanged.
- **The second reader** in `check.mjs` (its string cut is a regex) fails the same input: it takes the escaped quote for the start of a string up to the next quote. That is why the fixture runs through `cssReads` only. No kit stylesheet has an escaped quote outside a string.

The reads fixture count went from 21 to 24.

## 5. `kit/CLAUDE.md`

The "Variants" line became "Variants and selectors" and took the brief's sentence: "When a selector is exact only because a surface holds one X, have the validator refuse two before relying on it, because CSS styles whatever markup arrives and a second X silently changes the first." The line is 67 words, and the file is still 60 non-blank lines.

## Found, not changed

- With two or more drawn descriptions, the presence of a second description still changes the first one's result, but only when three or more undrawn elements lie between the first and its heading. This is narrower than the limit the brief accepted.
- No validator rule refuses two descriptions in a surface. The new `kit/CLAUDE.md` line says to add one before relying on one, and none relies on one now.
- The second reader in `check.mjs` misreads an escaped quote outside a string, as `cssReads` would without its escape line.

## Picks, not confirmed by the user

1. The fourth selector, gated on one drawn description, in addition to the brief's three.
2. The limit case pinned by a test (three undrawn elements and a second description: the gap), so the stated limit is true as written.
3. The allow-list is today's emitted keys, and the line also feeds the leak list.
4. The label "Variants and selectors" for the merged line.

## Seen

- **The surfaces.** No example's markup changed, so no surface looks different on a sheet. A description's margin changes only in markup with a second description or a later heading, and the tests measure each case in three engines.
- **The sheets.** The new gap note is printed in the Properties part of four sheets: `/components/card`, `/patterns/dialog`, `/patterns/drawer` and `/patterns/empty`. I looked at screenshots in Chromium at 1280 and 400px, kept in the session scratchpad under `L-017/`.
  - At 1280px the note wraps to seven lines in the Note column, and the row is 150px tall.
  - At 400px the table is at its least width and scrolls inside the sheet's body, as before, and the note is sixteen lines tall (a 330px row).
  - The note is long, but it reads and does not spill.

## Check

Counted from the run's own log, after the last source edit (this file was drafted during the first full run and finished after the second):

- `npm run build`: exit 0.
- `node scripts/check.mjs --static`: "all checks passed".
- `npm run check`: exit 0, "all checks passed".
  - 6,631 `pass` lines, 0 FAIL, 0 skip: Chromium 2,080, Firefox 2,079, WebKit 2,079.
  - 3 `stale`: the site, the demo and the jig against their published hashes.

## Not verified

- Nothing was looked at on screen.
- The engine floor for `:has()` inside `:not()`: only the current engines ran.
