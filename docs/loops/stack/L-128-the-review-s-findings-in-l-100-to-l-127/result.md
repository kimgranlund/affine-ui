# L-128: The review's findings in L-100 to L-127

Status: done.

Built, each with a check that failed first:

- **The drawer's and the sidebar's ground (L-118).** Their rims read `--relief-<relief>-blend`, over a radius of 0, so where `border-area` is missing (Firefox) the rim layer goes and the ground stays. The static rim rule reads every rim the kit declares (23, a variant's too) and refuses one that does not blend its light and its shade by its relief's blend, or a layer in `border-area` that is no rim; a browser line finds an element for each of the 24 rules that paint a rim and refuses a clear ground under each lit material, light and dark.
- **Boxes before the script (L-127).** The small button with an icon between two words is in EXTRA and MOVES. `ui-upload` draws its button's words and its hint before the script, and a tree-grid row deeper than level 8 has level 8's indent, so the four upload entries and the two tree-grid ones are gone: 34 listed cases, from 38.
- **The gate.** Each suite page says what it ran and is compared with what it was given; `done`, `test` and `batch` refuse a skip line (`done` and `test` let WebKit's owed one through); `done`'s guard on a failed `git add` is code again; one module, `scripts/gate.mjs`, holds the owed mark, the skip lines and the last line, which names an engine that did not run; a line holds the validator's line numbers, one D90's shade under the light, and the forced-colours line reads the border's width and colour on each side, computed and painted.
- **Sentences** corrected as the review listed them; `result.md` written for L-104, L-109, L-121 and L-122.

## Picks, not confirmed

- D90's line measures a stop as how far it moves the lightness (CIE L*) of the ground under it, over mid, over-1, over-2 and the accent of the default palette, which no page need use (D62); Physical light's shade, 0.05, would pass up to 0.08.
- with an engine not run, a whole check still exits 0; its last line is "NOT THE GATE: every check that ran passed, and webkit did not run".
- `batch` and `test` refuse skip lines as `done` does.
- before the script `ui-upload` shows "Choose file" or "Choose files", the words its script writes, from its stylesheet.

## Left

- the md button with an icon between two words (13.4px) is the user's to decide.
- `scripts/loop.mjs` `gate` wants Firefox's passes equal to WebKit's; Firefox has one more since L-118, so a lane's gate reads as red.
- `docs/model.md`'s "Shape and height" still says a cell is H square.
- the tree grid's rule before the script gives level 8's indent to an `aria-level` that is not a plain number over 0 ("abc", "-1"), which the script reads as level 1.
- that the last line is told which engines did not run (`notRun` in `scripts/check.mjs`) is held by no line; a whole run on a stand-in locked screen ended "NOT THE GATE", exit 0.
- before its script a disabled `ui-upload` is not dimmed (its box and words are in place, read in three engines).
