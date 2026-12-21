# L-335: the colour role --color-link (the chat plan's step 8, D161)

Asked: "Yes, plan them" (2026-12-11), and the answers D152 to D162. The plan is `docs/loops/chat-parts/plan.md`; the prototype that found the gap is `prototypes/agent-chat/`, with `docs/loops/stack/L-328-*/result.md` and `nowind.md`. Read `.claude/rules/` and the layer guide for the folder you touch.
Scope: `tokens/color/color.css` and `tokens/color/color.manifest.ts`.

## Contract
- **The role:** `--color-link`, family text, accent step 11 in light and dark.
- **Guidance:** `what`, `use` and `avoid`.
- **`on`:** every ground ink is on, with the matching pairs.
- **The strength target:** muted's, 45, measured by the strength line, now with alpha grounds (L-324).
- **The headless fallback:** from the user's named-colour list in the check, the nearest by hue to accent 11.
- **No kit part reads it yet.** The prose pattern will.

## Proof
- **The tokens section:** `node scripts/stack.mjs test L-335 --only tokens,site`, covering the schema, the pairs, the APCA line, the fallback list line, theme wholeness, and the colour sheet's row.
- **Any miss** is reported, and accepted only as D113's misses are, with the measured value.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-335` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-335/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
