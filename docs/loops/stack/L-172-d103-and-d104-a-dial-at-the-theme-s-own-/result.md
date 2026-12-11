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

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **D103 and D104 (L-172, 2026-12-03, the user's "do them all", "Show it as a change", "Drop those rules").** A dial the user set shows as a change whatever its value (a row, a Reset, an entry in the export with `from` equal to `to`, back on import) until its own Reset or Reset all; a dial's Reset is an Undo step of its own; the proposed rules P1, P3, P4 and P6 are gone, and no shipped theme with no change fails a proposed rule (a test per theme); an import that switches theme keeps the undo history. Each red on the old code in three engines. Pick, not confirmed: a dial typed back to its base stays a change ("was 0.5, now 0.5") until its Reset, where L-169 untouched it. Found, out of its scope: `tokens/levels/levels.manifest.ts` (lines 29 to 31) still states three of the dropped rules, P3's, P4's and P6's, as the system's own, and `docs/model.md` P3's; to be deleted (D106). Not reviewed: see its review below.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-172 (2026-12-03, at 91c8b618)** failed it on one regression, outside the jig: `themeFromChangeSet` (`scripts/lib.mjs`) does not take an export entry whose `from` equals its `to`, which D103 now makes. Under Affine it writes the constant at its default and `check` refuses that theme ("is its default"); the lightest trigger is ArrowUp then ArrowDown on a dial. Under another theme a set of only such entries needs a note, and a note replaces the reason of an entry whose value did not move. Under Affine the entry must write nothing; under every theme, by the user's answer, it writes nothing (D105). The jig itself holds: 34 dials under seven themes and 36 theme pairs, Snap on and off, jig page and Tune, three engines, 0 faults; every export round-trips; a full check in a clone, 8,302 passes; 22 mutations, 20 red. Notes: the Reset tests still do not hold exactly one Undo step (a second `remember()` before the write stays green, for a dial's Reset and for Reset all; the code is right); the Undo of an import restores the theme, dials, overrides and touched set but not the font size, tier, label, snap or note (old for a same-theme import, newly reachable); false sentences in the test's names and comments (lines 338, 458, 539, 544), `jig/CLAUDE.md` line 28 (an import and an Undo also change the touched set) and L-172's `result.md`. Its learning, for `jig/CLAUDE.md`: when the change set can hold a new kind of entry, run `themeFromChangeSet` and `themeProblems` on a real export that holds one.
