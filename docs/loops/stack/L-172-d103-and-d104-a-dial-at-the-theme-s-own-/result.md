# L-172: D103 and D104: a dial at the theme's own value shows as a change, P1, P3, P4 and P6 dropped, an import keeps history

Status: done.

## What changed

- `kit/blocks/jig/jig.js`:
  - D103: `isChange(path)` is "differs from the base, or touched"; the changes list (so the export and Copy as prompt) and the row's "was X, now Y" read it. A set (`setConstant`) always touches; a dial's own Reset now does its own work (`remember()`, value to base, untouch), because `setConstant` returns early when the value already equals the base.
  - D104: P1, P3, P4, P6 removed, with `CHAIN` and `LEVELS`, which only they used. P2, P5, P7, P8, P9 and P10 stay (`meet` stays: `crossings` uses it).
  - D104: an import that switches theme no longer empties `past` and `future`; its `remember()` makes it one step whose Undo restores the theme, dials and touched set.
- `kit/test/block-jig.test.js`: four new tests (three for D103, one for the import's history); "typed back to its base is untouched" became "an import replaces the touched set"; the first touched-set test reads `[[EMPTY, 1, 1]]` on Editorial; the import-theme test keeps the history; the theme-wholeness test also holds `checks.proposed` empty and passed for every shipped theme.
- `jig/CLAUDE.md`: one line (D103, D104). `jig/jig.src.html`: nothing named the rules.

## Red before (jig.js mutated back, `node scripts/stack.mjs test L-172 --only block-jig`, restored)

| Mutation | Red in Chromium, Firefox and WebKit |
|---|---|
| `isChange` = differs from base, and typing the base untouches | four D103 tests |
| P4 added back | the theme wholeness test |
| `past = []; future = []` back in the import | the new import test and the import-theme test |

Without mutations: 565 passes, green.

## Picks, not confirmed

- "Touched" now means: the user set the dial (typing, scrub, slider, spinner, Solve's Apply, an import's change), whatever the value. Typing a dial back to its base no longer untouches it (L-169's pick): it shows "was 0.5, now 0.5" until its Reset. This is the one-rule reading of D103.
- Typing the value a dial already holds is a no-op (no step, no touch), as before: an untouched dial at the base stays untouched.

## Left

- `themeFromChangeSet` (read only, not run): a change with `from` equal to `to` writes `to` into the theme's constants as any change does, or removes the entry where `to` is the default. Under Affine, such a change puts a constant at its default into a new theme's file, which `check` refuses ("is its default"); under another theme a set of only such entries needs a note and the note replaces the entry's reason (the review of L-172; D105: it will write nothing). Not changed (out of scope).
- `tokens/levels/levels.manifest.ts` (lines 29 to 31) still states P3's, P4's and P6's rules as the system's own, and `docs/model.md` P3's (D106: to be deleted); out of scope.
