# L-315: flat filled field controls by default (D145)

Asked: "how would you make the default control elements use flat colors with transparent borders as the default? http://localhost:3000/#/components/field", then "build it" (2026-12-10). Decision: D145 in `docs/decisions.md`.
Scope: `tokens/materials/`, `tokens/color/` (only if a fill needs a role), the flush controls' stylesheets and manifests (`kit/components/{input,number,textarea,select,combobox,otp,listbox}/`, `kit/components/date-picker/date-picker.css` and its manifest), `kit/blocks/composer/`, `kit/test/hover-press.test.js`.

Read first: the root `CLAUDE.md`, `tokens/CLAUDE.md`, `kit/CLAUDE.md`, `.claude/rules/`, D26, D62, D80, D83, D84 (the `--fill`, `--fill-up`, `--fill-down` each surface sets, read by no part until now), D85, D90; `tokens/materials/materials.css` and its manifest; how `ui-input` reads `--relief-flush-ground` and `--relief-flush-edge` (`kit/components/input/input.css` ~20, ~24).

## Do
1. **The default.** Under Flat (no `data-material`, and `data-material="flat"`), `--relief-flush-ground` is `var(--fill-down)` and `--relief-flush-edge` is `transparent`. The border keeps its width, so no box moves. Prove it by comparing boxes before and after on the demo and the field page. The other materials keep exactly their values: Outline's line, and Physical's and the glasses' wells. A page's own `--<id>-bg` and `--<id>-border-color` still win.
2. **Hover.** Today hover darkens the border (`--color-edge-hover`), which is now transparent. Under Flat, hover shifts the ground instead. Pick the role and say why: `--color-hover` (neutral 4), or one rung further down. Keep it under `@media (hover: hover)`, none while disabled. The hover and press tests (`kit/test/hover-press.test.js`) follow and must still fail when a hover look is removed.
3. **Dialogs and popups.** In light, over-2 equals over-1 (D83), so a field in a dialog, drawer or popup would take its own surface's ground and vanish. Make it still read: two rungs down there, or the surface's `--fill-down` set to a rung that differs. Measure that the field's ground differs from its surface in light and dark, in a card, a dialog, a drawer, a popover and on the page.
4. **Unchanged, and shown so:** focus ring; user-invalid's red border, now on a transparent one; disabled; readonly; forced colours. Say what forced colours draws for a transparent border in each engine, and whether the field's edge is still seen there; measure, don't guess.
5. **The manifests' value notes** and the materials guidance say what Flat now does. The colour pairs: ink, muted and faint on the new grounds are listed pairs (the role-pairing line), each added where `check` asks.
6. Screenshots of the field page (`#/components/field`) and the demo's form at 14px in light and dark, before and after, in Chromium, Firefox and WebKit, kept in this layer's `shots/`, so the user can look.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-315` copies; remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Builders of L-312 (upload, `bind.js`) and L-313 (`scripts/check/`, `scripts/lib.mjs`, `scripts/validate.mjs`, `packages/`, `site/news.mjs`) may still work in this checkout: touch none of their files; kill only your own processes, by PID. A check line you need in `scripts/check/`: stop and say which.
- Scratch scripts: `l315-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-315 --only input,number,textarea,select,combobox,otp,listbox,date-picker,block-composer,hover-press,pages`. Write `result.md` here: picks, boxes before and after, the measured grounds, forced colours, what did not run.
