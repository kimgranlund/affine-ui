# L-135: Two theme inputs: a button's end shares and its label's case and tracking

Status: record.

Asked, in these words: "Add both inputs"

Scope: `tokens/control`, `tokens/type`, `tokens/manifest.ts`, `kit/components/button`, `kit/test`, `scripts/check.mjs`, `scripts/token-schema.mjs`, `prototypes/densities`, `jig`, `docs/vocabulary.json`.

## What to build

The user saw the prototype `prototypes/densities/` and asked for both inputs it named as missing: a theme may set (1) how wide a button's ends are, as a share of the control height, and (2) whether its label is in capitals and how far it is tracked. Today a page can do both only through `ui-button`'s own properties and its own CSS.

1. **End shares, in the control group** (`tokens/control/control.css` and its manifest, constant and manifest default together). Two constants, each a share of H:
   - an end that holds an icon or a chevron: default 1 (the cell is share × H − 2B, as today);
   - an empty end: default 0.5 (share × H − B, as today).
   `ui-button` reads them for md and sm (`--_button-cell-width`, `--_button-end-width`, `--_button-sm-*`), the button's own `--button-cell-width` / `--button-end-width` still winning. With the defaults every box is byte for byte what it is now. Name each in a manifest note: H is always even, so a share in steps of 0.5 keeps every length whole; say so and hold it as the radius group's `--surface-radius-factor` is held.
2. **Label case and tracking, in the type group** (`tokens/type/`). A keyword constant for the case (`none` by default, or `uppercase`; `keyword` is already a token kind, see `--corner-style`, L-091) and a constant for the tracking in `em` (0em by default). `ui-button` reads them: `text-transform` and its existing `--_button-letter-spacing` fallback chain, the button's own properties still winning. Default output unchanged.
3. **Names.** Pick names that fit `docs/vocabulary.json` (D80: one meaning per word; "cell" and "end" are the end-cell words of D85 and D86); list the names you chose and why in `result.md` as picks, not confirmed.
4. **Scope of the reading: the button only** (md and sm), as the prototype showed. The other end-cell controls (input, number, select, combobox, date picker, option and menu-item rows) keep H and H / 2: say so in each new constant's manifest note. This is the orchestrator's pick; the user may widen it.
5. **Proof.** A kit test that sets each input on a scope and reads a button's cells, empty end and label case and spacing at 10, 14 and 22px, and fails with the read removed from `button.css` (show both runs). The theme wholeness line must hold a theme that sets a share of 0.5 steps and refuse one of 0.25 (a fixture, as `fixture-fraction` does for the radius).
6. **The prototype** `prototypes/densities/`: its Capitals and Wider switches set the new constants on the scope instead of the page's CSS and the button's own properties, and its findings say the inputs now exist (L-135).
7. If the jig gives a dial to constants of these groups, follow `jig/CLAUDE.md` for whether these get one; a keyword gets none.

## How to finish

`node scripts/stack.mjs test L-135 --only button,tokens,site` (add the test file's name) until green, then report. Do not run `done`, `batch` or git. Write `result.md` beside this brief: what changed, the picks, what a page sees (nothing, by default).

## Rules

- Read the root `CLAUDE.md`, `tokens/CLAUDE.md` and `kit/CLAUDE.md` first.
- Never edit a generated file. Never open, read or grep `.env` or `.env.example`.
- Do not touch `docs/STATE.md`, `docs/decisions.md` or a registry.
