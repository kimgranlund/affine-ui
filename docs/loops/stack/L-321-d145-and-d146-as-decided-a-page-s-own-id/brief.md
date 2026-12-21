# L-321: a page's own field ground wins under the pointer

Asked: D145 and D146, both the user's. Each says a page's own `--<id>-bg` still wins. The review of L-315 found it does not under hover (blocking). L-320 could not build the fix, because the token-block line refuses the fallback (see L-320's `result.md`, item 2). This goes into 0.41.0.
Scope: `scripts/check/tokens.mjs`; the seven field controls' stylesheets and manifests (input, number, textarea, select, combobox, otp, date-picker); `kit/blocks/composer/`; `kit/test/hover-press.test.js`.
Not in scope: `kit/components/icon/`, `kit/test/input.test.js`, `kit/test/field.test.js` and `.claude/rules/`, which L-319's builder is editing.

## Do
1. **The token-block line** (`scripts/check/tokens.mjs` ~800, "names no token, no private name of the block and no channel"): allow a component's own public property (`--<id>-*`, a name its manifest lists) as a nested fallback inside another of its own public properties' `var()`. Example: `var(--input-hover-bg, var(--input-bg, …))`. Still refuse:
   - another component's public name;
   - an unlisted name;
   - a name outside a fallback.

   Add fixtures, in memory as the section's others: one accepted; one refused for each of those three. Each refused fixture's expected message names its own rule, never an alternation. Say in the line's message what is now allowed.
2. **Field controls:** each private hover ground reads `--<id>-hover-bg`, then the page's `--<id>-bg`, then the relief role and its fallbacks, in all seven controls and the composer. A page that sets neither keeps today's hover exactly; prove it by comparing computed hover grounds before and after, under Flat, Physical, the glasses and Outline, in both schemes. A page that sets only `--<id>-bg` keeps that ground under the pointer.
3. **Manifests:** each `--<id>-hover-bg` note says so, reversing L-320's sentence.
4. **Test:** in `hover-press.test.js`, a page's own `--<id>-bg` on all seven controls under Flat and one other material keeps its ground under hover. It must be red on 57d45e5b's CSS in three engines. Put the test sheet in `@layer kit` or set the properties inline, so it can fail (L-320's learning).
5. **The edge:** `--<id>-border-color` under Flat goes transparent on hover. Leave it as built, and note it in `result.md`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-321` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Kill only your own processes, by PID.
- Scratch scripts: `l321-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-321 --only input,number,textarea,select,combobox,otp,date-picker,block-composer,block-command,hover-press,materials,pages`. Write `result.md` here.
