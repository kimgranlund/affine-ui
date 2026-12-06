# L-193: D113: a check measures every text strength on every ground

Status: record.

Asked, in these words: "(the Affine Text Intensities feedback, round 2: build)"

Scope: `scripts/check.mjs`, `scripts/lib.mjs`, `tokens/color`, `kit`.

## What to build (D113, after L-192)

A check (in `scripts/check.mjs`, a browser line in three engines, or a static one where the values are known statically) measures APCA Lc (0.0.98G, sRGB, as the "Affine Text Intensities" page did) of each text strength at its step on every ground the kit paints text on, in light and dark: the page and surface rungs (under-2 … over-2), track/hover, press, the selected row's tint (accent 3).
- Targets, named inputs with their reasons, in the colour manifest (`tokens/color/color.manifest.ts`) beside each role: ink 60, muted 45, faint 30, disabled weaker than faint, strong 75 (the orchestrator's pick over 90, not confirmed).
- A miss is a FAIL unless the ground redefines that strength in its own scope (as surfaces set `--fill`), with the redefined step meeting the target; where no step meets it, the FAIL names the ground. Report the table the check measured in the layer's `result.md` (every strength, every ground, both schemes), and list each miss on today's default palette and what you did for it: a scope redefinition you added, or the miss left for the user (then the line is a `skip`-like note the guides name, not silently passing — say which and why).
- Fixtures: a palette value moved so a strength misses must make the line red; a scoped redefinition that meets the target must make it green.
- `docs/decisions.md` D62 and D74 are partly reversed by D113: update `scripts/CLAUDE.md` and `tokens/CLAUDE.md` where they say nothing measures contrast.
Gate: `node scripts/stack.mjs done L-193` with `--only` naming the new line. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry.
