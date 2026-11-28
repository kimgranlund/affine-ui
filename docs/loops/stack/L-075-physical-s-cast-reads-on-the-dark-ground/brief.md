# L-075: Physical's cast reads on the dark ground

Status: record.

Why: L-067 left this recorded: "Physical's cast on the dark ground is still faint (black on a dark rung cannot read; a lit halo or a lighter ground would be a design call)". The user said "complete all the mentioned tasks" (2026-11-27) over a list that offered the choice and asked them to pick. They did not pick. The orchestrator's pick, to report as not confirmed: **a lit edge**.

Under Physical in dark only, a lifted or floating surface gets a faint light rim on its top edge, an inset highlight, as dark-mode material systems do. It sits beside the existing black cast, which stays. The ground does not change.

- Add it through the material's relief roles (L-062) and named constants of the materials group (or elevation, if the rim belongs to the cast), each with its reason in the manifest. A shadow is paint and may be fractional (D82).
- Flat and the other materials must not change, and light Physical must not change: hold all three with byte-identical screenshots, as L-062 did.
- Look at the demo and the Materials tab under Physical in dark, at 10, 14 and 22px, before and after. Use Chromium, and WebKit and Firefox once each. Read the screenshots, and say whether a card, a popup and a dialog now separate from the ground.
- If the rim cannot read without breaking something, say so and stop.

Scope:
- `tokens/materials`
- `tokens/elevation`
- `kit/test` (a new test file of your own only)

A file outside this scope is a plan defect: stop and report it. Another builder works on the palette, select and listbox beside you: do not touch those.

## How to finish

Run:
- `npm run build`
- `npm run check:static`
- `node scripts/check.mjs --only tokens,materials,pages,site`

## Rules

- Follow the root `CLAUDE.md` and `tokens/CLAUDE.md`.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Any server you start uses neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.

Write `result.md` beside this brief: every value changed and why, what you saw, what is now false in `docs/STATE.md`.
