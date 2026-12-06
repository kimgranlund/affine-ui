# L-192: D113: five text strengths on fixed steps, the selected row at accent 3

Status: record.

Asked, in these words: "(the Affine Text Intensities feedback, round 2: all-11, tint-3, build)"

Scope: `tokens/color`, `kit`, `site`, `demo`, `jig`, `docs/model.md`, `docs/vocabulary.json`, `scripts/check.mjs`.

## What to build (D113 in docs/decisions.md; the user's round-2 answer on the "Affine Text Intensities" page)

Five text strengths on fixed neutral steps, set in `tokens/color/color.css` and its manifest (with guidance `what`, `use`, `avoid`, `on`, `pairs`), each a role:
| Role | Step | Today | Jobs |
|---|---|---|---|
| `--color-strong` (new) | neutral 12 | (ink was 12) | headings (every heading role and `.t-*` heading class, card/dialog/drawer/empty titles, table heads that are headings), strong text |
| `--color-ink` | neutral 11 (was 12) | ink | all default text, long reading text included, control values, labels, menu items, list rows |
| `--color-muted` | neutral 10 (was 11) | muted | help, descriptions, captions, kickers, field icons, table and index heads (quiet's readers) |
| `--color-faint` | neutral 8 (was 9) | faint | placeholders (every `--<id>-placeholder-fg`: input, number, textarea, combobox, date picker, OTP, select, upload), chevrons that sit back, the calendar's other months, the table's idle caret |
| `--color-disabled` (new) | neutral 7 | (muted) | disabled labels, values, menu items and options |

- `--color-quiet` is retired: its readers move to `--color-muted` (same step 10 as today). Add `--color-quiet` to the retired-names line of `check` (as paper and bench were), and to `docs/vocabulary.json` as a hidden label.
- `--color-tint` (a selected row's ground) moves from accent 5 to accent 3, in both schemes.
- `--color-on-accent` and every solid fill unchanged.
- Every reader in kit, site, demo and jig is moved by job, not by name: a heading reads strong; what read ink keeps ink (it simply becomes step 11); a placeholder reads faint; a disabled text reads disabled. Every named-colour fallback stays on the Medium Chroma / Neutral lists (`check` holds it); pick the nearest by tone and say which.
- The colour manifest's pairs (`on`, `pairs`) and the role-pairing line of `check` (D62) take the new roles; `check`'s colour lines (values held to the source) must pass.
- The site's "Colour by role" story, the colour sheet's guidance and `docs/model.md` say the five strengths.
- Tests that hold a text colour (hover-press, matrix, type roles, the pattern specimens, etc.) move to the new roles.
- Look at the site (a component sheet, a form, an open select with a selected row) in Chromium, light and dark, at 14px, with screenshots in the layer's `shots/`.
- Do not add the contrast measurement: that is L-193.

Gate: `node scripts/stack.mjs done L-192` with `--only` naming the tests you touched (and `site`). Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`. If the change is too large for one layer, stop and say how you would split it.

Scope widened by the orchestrator (2026-12-06), after the builder found quiet's retirement indivisible: also tokens/type, tokens/reset.css, tokens/materials, scripts/site-check.mjs, scripts/lib.mjs, prototypes. One layer, as the builder proposed; headings get their own `--<id>-heading-fg` properties in it.
