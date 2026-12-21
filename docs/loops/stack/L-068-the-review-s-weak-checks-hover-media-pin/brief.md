# L-068: The review's weak checks

Status: record.

Why: the independent review of L-058 to L-066 (2026-11-27, at `green-35`) passed all nine layers and found five check lines that a mutation left green. A check that cannot fail is a finding the repo fixes (`.claude/CLAUDE.md`). The review's findings, with its mutations:

1. **Hover media** (`scripts/check.mjs` near 1384): the line accepts `@media not (hover: hover)`; the toast's hover rule moved under it passed (only the toast's browser row went red). Make the line require `(hover: hover)` itself, not any media query naming hover; a fixture with `not (hover: hover)` fails. While here, the review notes a real touch test is possible: a context made with `hasTouch` (Chromium also `isMobile`) reports `hover: none` and takes taps; add one browser line that taps a button and reads the rest look (Chromium and WebKit; say what Firefox allows).
2. **Casts unpinned** (`scripts/lib.mjs` near 41, `scripts/check.mjs` near 4020 to 4050): flipping a spread's sign in the generator left every line green, since the static line compares the built file with the same function and the browser line reads only the layer count and far drop. Pin a few figures independently of the generator: for one height (say h3 at 14px) every layer's drop, blur, spread and alpha in light and dark, written out as numbers from Massimo's formula in the check (a second derivation, not a call to the generator); a fixture flips the sign and fails.
3. **Colour-only themes** (`scripts/check.mjs` near 4600): whether a theme moves no box is decided by reading its shape, so a constant added to a colour swap dropped it from the box walk silently. Walk every theme for boxes, and expect no move unless the theme changes a geometry constant (then expect the wholeness line, which already bit); a fixture adds a constant to a swap and fails.
4. **Retired names in prototypes** (`scripts/check.mjs` near 393): the line reads tokens, kit, site, demo, jig and scripts, not `prototypes/`; a prototype reading `var(--color-bench)` passed. Include `prototypes/`; a fixture.
5. **The Materials table** (`site/copy.mjs` near 50): the five materials' lighting, transmission and delineation are inputs held only to their lists; frosted glass written as `transmission: 'clear'` passed. Derive each setting from `tokens/materials/` (what each scope sets: a blur means frosted or clear by its strength, a bevel or cast means lit, a ground of none means line), or hold `copy.mjs` to that derivation, with a fixture.

Scope: `scripts/check.mjs`, `scripts/lib.mjs`, `scripts/site-check.mjs`, `site/copy.mjs`, `tokens/materials` (only if a setting must be stated in its manifest to be derivable), `kit/test`. A file outside it: stop and report a plan defect.

## How to finish

Each fixed line has a fixture that fails first, and the reviewer's mutation now turns it red: say which. Do not run the full `npm run check`: `npm run build`, `npm run check:static`, `node scripts/check.mjs --only <tokens, materials, site, pages, hover-press>`. If WebKit fails at once saying the macOS session is locked, report it.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Wait for a long check by its notification, never an `until … pgrep -f` loop. Write `result.md` beside this brief.
