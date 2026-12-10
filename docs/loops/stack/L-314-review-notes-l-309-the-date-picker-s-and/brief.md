# L-314: the review of L-309, its notes

Asked: the standing "Yes, build fixes", for the review of L-309 (pass, notes only), 2026-12-10.
Scope: `kit/components/date-picker/`, `kit/components/locale/`, `.claude/rules/typed-text-readers.md`. L-309's `result.md` under `docs/loops/stack/L-309-*` is also yours to correct.

The review is in `docs/STATE.md`, "The review of L-309". Its probes are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-309-probes/` (read-only).

## Do
1. **Sentences, in the review's words:**
   - `date-picker.js` ~695: "a 24-hour clock reads a 12-hour time with its day period too, and a 12-hour clock a 24-hour time as ISO hh:mm (D142)".
   - `date-picker.js` ~67: "as অপৰাহ্ন 9.30 the same".
   - `locale.manifest.ts` 16 and 72: "whatever its separator" becomes "with a colon or the language's own 12-hour separator".
   - L-309's `result.md`, the datetime sweep: "the review's datetime sweep cannot reach the new path (it writes no time with the 12-hour separator); extended to do so, 4,784 new reads under a 24-hour clock, each a full date, a gap and a 12-hour time with one day-period word, 0 differing from h12".
   - L-309's `result.md`, the Firefox cause: "green in Firefox because its erase already replaces the pair: the base empties a part left holding a lone `<br>` through `textFor('')`; the assertion cannot go red there under this mutation".
2. **`!clock.twelve &&`** at `date-picker.js` ~111 can hold nothing: no twelve-hour clock has an `alt`. Delete it if the reader is unchanged without it. `scripts/probes/date-picker-reader.mjs` with `--head` this tree and `--base` the commit before it must show 0 differences. If you keep it, say why in a comment.
3. **The learning**, one line in `.claude/rules/typed-text-readers.md`, within its budget: when a sweep is rerun to prove a reader's new path, first count the texts that reach the path (removing the path must change the sweep's result), because a generator written for an earlier change may emit none, and its zero then proves nothing.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-314` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Builders of L-312 (upload, `bind.js`) and L-313 (`scripts/check/`, `scripts/lib.mjs`, `scripts/validate.mjs`, `packages/`, `site/news.mjs`) work in this checkout: touch none of their files. Kill only your own processes, by PID.
- Scratch scripts: `l314-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-314 --only date-picker,locale`. Write `result.md` here.
