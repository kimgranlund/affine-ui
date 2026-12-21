# L-184 result

Status: record.

## What changed

- `kit/test/caret-placeholder.test.js`: the erase, first edit, Undo, Redo test reads the value after Undo (`eq(box.value, '')`, "Undo takes the edit back"), and its name says it: "erase, a first edit, Undo, Redo: Undo takes the edit back, Redo gives it again with its value, form data and height". Built by the orchestrator. No kit source changed.

## The proof

- Unmutated, `node scripts/check.mjs --only caret-placeholder`: no FAIL in Chromium, Firefox or WebKit (screen unlocked).
- The review of L-183's mutation UR (Undo and Redo both cancelled at `beforeinput` in `text-field.js`), through the same command: the test is red in Chromium, Firefox and WebKit, where it was green in three engines before (the review of L-183). Chromium's forced-mark Undo test is red too, as before. The source was restored from a copy after the run; `git diff kit/components` is empty.

## Picks not confirmed

- None.

## Left

- L-179's Undo test still returns early where Undo restores nothing (old; the review of L-183).
- A real Safari's Undo and Redo are unread.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's note (L-184, 2026-12-05, the user's "Yes, build fixes"; test-only, by the orchestrator).** The erase, first edit, Undo, Redo test reads the value after Undo (empty) and its name says so; with Undo and Redo both cancelled at `beforeinput` it is red in three engines, where it was green. Its pages equal green-77's. **Its review (2026-12-06, at 0d6905e2)** passed it: a full check in a clone, 8,368 passes; the new read red in three engines under Undo and Redo both cancelled, Undo alone cancelled, and an Undo that lands only after the read (green in three engines with the read deleted, but WebKit under Undo alone, already red on the Redo read); true in all 36 rows (12 an engine, ltr and rtl), none skipped; no kit source changed and the built pages equal green-77's. Not proven: a real Safari, other text sizes than 14px.
