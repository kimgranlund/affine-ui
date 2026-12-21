# L-359: three pattern tests, as WebKit measures text

The batch at 94493a90 was red in WebKit only, with seven FAIL lines and 9,960 passes. Chromium and Firefox passed everything. Its log is `/var/folders/rt/2p4p49z17k7fntz7tlyqr2xh0000gn/T/affine-check-94493a90-1797002804750.log`. Every failing line compares a text range's end, or a text's width, to a length to 0.01px. WebKit is off by 0.0114 to 0.0137px:
- nav-item at 22px: "meta text stays one margin from the end", expected 13, got 13.0114;
- chip at 10, 14 and 22px, and the chip's hidden test: "meta text one margin from the remove cell", expected 1, 5 and 13, got each + 0.0117;
- turn at 10 and 14px: "a short message is its text plus padding and border", expected 34.1270, got 34.1406.

Scope: `kit/test/pattern-nav-item.test.js`, `kit/test/pattern-chip.test.js`, `kit/test/pattern-turn.test.js`.

## Do
- **Find the cause.** Most likely WebKit lays text out in 1/64px advances, so a text range's edge is not the box's edge. Read how the other kit tests measure a text end (`kit/test/` has helpers; grep for "text range" or a tolerance constant) and use the kit's own way.
- **Fix the tests.** Measure the meta's element box where the rule under test is about the box; otherwise compare text to a stated tolerance of one layout unit (1/64px), named once with its reason. Do not loosen any other assertion.
- **Keep the mutations red.** Each test stays red under the mutation that made it red before; L-345's, L-348's and L-353's `result.md` hold their mutation tables. Show at least the meta-margin mutation in each file red in all three engines.

## Proof
- `node scripts/stack.mjs test L-359 --only pattern-nav-item,pattern-chip,pattern-turn` green in three engines (the screen is unlocked now; if it locks, say so).

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-359` copies, and remove only your own.
- L-358 builds in the same tree (button, menu, composer): touch none of it, and kill only your own processes.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-359/`. Every `cd` ends `|| exit 1`.
- Write `result.md` here.
