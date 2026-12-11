# L-327: the review of L-319 to L-321's notes, D149 and D150

Asked: the standing "Yes, build fixes", for the review of L-319 to L-321 (in `docs/loops/stack/L-319-*/result.md`, under "## Review"); "Narrow it" (D149) and "Fall back too" (D150), 2026-12-11.
Scope: `kit/components/icon/`, `kit/test/icon.test.js`, `scripts/check/tokens.mjs`, `tokens/materials/materials.manifest.ts`, `kit/CLAUDE.md`, `scripts/CLAUDE.md`, the record folders of L-319, L-320 and L-321, the seven field controls (input, number, textarea, select, combobox, otp, `date-picker.css` and `.manifest.ts`) and `kit/test/hover-press.test.js`.

Read first: D25, D145, D146, D149, D150, D151; the review's notes 1 to 15; `.claude/rules/`.

## Do
1. **D149, the token-block allowance narrowed** (`scripts/check/tokens.mjs` ~797). A component's own listed public name is allowed as a fallback only where a state's property (`--<id>-<state>-<facet>`, here `--<id>-hover-bg` and `--<id>-hover-border-color`) falls back to its base (`--<id>-<facet>`).
   - Every later rule of the line still applies: the read needs a fallback of its own, it may not nest in `calc()`, and a name may not be its own fallback.
   - A prefixed id (`menu-item` under `menu`, and so on) gets the right message.
   - Fixtures: each refusal on its own message, the seven field lines still passing, and a base-to-state or unrelated own name refused.
2. **D150, a page's own border colour under hover.** Each field's hover edge reads `--<id>-hover-border-color`, then the page's own `--<id>-border-color`, then the material's.
   - A page that sets neither keeps today's hover, compared cell by cell under Flat, Physical, the glasses and Outline, in both schemes.
   - A test that a page's own border colour alone keeps its edge under the pointer, red on the old CSS in three engines.
   - The manifests' notes say so.
3. **The icon (L-319's notes):**
   - `ui-icon` stays exposed when it has `aria-description`, or holds a link, a button or an input. The tests use the review's probes in the scratchpad's `review-L-319-probes/`.
   - Generated content is stated as a limit in the manifest.
   - A test holds the drain line: a page's `aria-hidden` written one microtask after the icon is named is kept, red without the drain.
   - The inert `takeRecords()` after the element's own removal is removed.
4. **`materials.manifest.ts` ~94:** a remap on a `.scope` or a `ui-tier` does reach the field (D151's way out), in the review's words.
5. **Sentences:**
   - `kit/CLAUDE.md` 54 and `scripts/CLAUDE.md` ~34 name the allowance as D149 has it, within the budget;
   - L-319's `result.md` item 4 (the drain line is not inert);
   - L-320's and L-321's `result.md` "not committed" lines and item 2.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-327` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l327/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- Test: `node scripts/stack.mjs test L-327 --only icon,input,field,number,textarea,select,combobox,otp,date-picker,hover-press,materials,pages`. Write `result.md` here.
