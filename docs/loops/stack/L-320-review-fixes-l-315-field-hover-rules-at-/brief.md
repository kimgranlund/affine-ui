# L-320: the review of L-315's fixes

Asked: the standing "Yes, build fixes", for the review of L-315 (2026-12-11). L-315 is in `green-128`, not released; this goes into 0.41.0 before its tag.
Scope: the field controls' stylesheets and manifests (`kit/components/{input,number,textarea,select,combobox,otp,listbox}/`, `kit/components/date-picker/date-picker.css` and `.manifest.ts`), `kit/blocks/composer/`, `kit/blocks/command/`, `tokens/materials/`, `tokens/color/color.manifest.ts`, `kit/test/hover-press.test.js`, `kit/test/materials.test.js`.

Read first:
- D145 and D146;
- L-315's `brief.md` and `result.md`;
- the review in `docs/STATE.md` ("The review of L-315");
- its probes, read-only (copy what you reuse): `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-315-probes/` (`palette.log`, `own-*.log`, `apca.mjs`, the shots).

Not in scope: Q53 (the disabled field's edge, the joint line), which is open. Leave both as built. Also not in scope: L-319's files (`kit/components/icon/`, `kit/test/input.test.js`, `kit/test/field.test.js`, `.claude/rules/`), which another builder is editing.

## Do
1. **Blocking: specificity.** A field's hover and press rules must not beat a block's or page's rule that strips the field's ground. Today the command palette's bare field (`command.css` ~78, `background: none`) draws a tint band under the pointer: 23 levels in light, 21 in dark, against 0 before L-315. Keep the state rules' specificity at or below the plain tag's, for example with `:where()`, in all seven controls. Then drive hover inside every block and pattern that restyles a field: the palette, the composer, the index's filter, the jig. The palette's field must stay bare under the pointer, in three engines. Add a test for it, red on the old CSS.
2. **Blocking: a page's own ground.** A page's own `--<id>-bg` keeps its ground under the pointer unless the page also sets `--<id>-hover-bg`. On all seven controls, under every material, the hover ground falls back to the page's `--<id>-bg` before the relief role. Add a test for it, red on the old CSS. If the token-block line refuses that default, stop and say so.
3. **Blocking: roles resolved on the region.** Under Physical, the glasses and Outline, a field's ground, edge and hover edge must resolve on the field, not on the material's region, so a subtree that remaps `--color-mid`, `--color-edge` or `--color-edge-hover` reaches its fields as before L-315 (`materials.css` ~115-118, 148-151, 182-185, 218). If no mechanism keeps both this and D146, state the limit in the materials manifest and say why in `result.md`.
4. **Unheld:**
   - the listbox's ground and border;
   - the other materials' hover roles;
   - `composer.css` ~39 in WebKit (find why it stays green there);
   - `:not(:active)` in `select.css` ~68: delete it if inert, else hold it.
   Hold each by a test that is red under its own mutation.
5. **Sentences,** in the review's words: the `--<id>-hover-border-color` note in six manifests; `color.manifest.ts` ~382 and ~513; `materials.manifest.ts` ~79 and ~94; L-315's `result.md`, which describes the superseded `--fill-down` build and says "Not committed". Add the popover measurement: 11 in light, 8 to 9 in dark.
6. **Contrast,** in `result.md` only: the review computed faint on the hover ground over over-2 in dark at Lc 28.8, against a target of 30. Say whether a3 over over-2 should be treated differently. Do not change D146's steps; if it should, that is the user's.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-320` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Kill only your own processes, by PID.
- Scratch scripts: `l320-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-320 --only input,number,textarea,select,combobox,otp,listbox,date-picker,block-composer,block-command,hover-press,materials,pages`. Write `result.md` here.
