# L-280: a STATE digest in context, STATE.md read on demand

Status: record.

Asked: "Build 1 to 3 now, then follow up with the rest" (2026-12-10), then "Yes, build L-280" (2026-12-11), after the context-engineer's first sweep. Its finding 1: `docs/STATE.md` is 293 KB and about 48,000 words, and the root `CLAUDE.md` imports it into every session and every subagent.
Scope: `CLAUDE.md`, `docs/STATE.md`, a new `docs/STATE.digest.md`, `docs/registry.ts`, `docs/loops/stack/`, a new `scripts/state-digest.mjs`, `scripts/check/records.mjs`, `scripts/stack.mjs`, `scripts/CLAUDE.md`, `.claude/CLAUDE.md`.

## Do
1. **The digest.** `node scripts/state-digest.mjs` writes `docs/STATE.digest.md`, committed rather than generated into an ignored output, so a fresh clone has it with no build. It holds, each derived from its source:
   - the version (`package.json`);
   - the last green (the queue's newest `green` with its counts);
   - the open-question register (STATE's "Open decisions" section, verbatim);
   - the active and queued layers (id and title, from `docs/loops/stack/queue.json`);
   - STATE's "Tracked" section, verbatim;
   - a line naming `docs/STATE.md` and what is in it, to read on demand.

   Budget: at most about 8 KB. Status `record` in `docs/registry.ts`, as STATE has.
2. **Held current.** A line in `scripts/check/records.mjs` fails when the digest is not what the script would write now, naming the command. Add a fixture: a stale digest is refused. `stack.mjs` regenerates the digest after `add`, `start`, `done` and `batch`, where it already writes the queue.
3. **The root `CLAUDE.md`:** `@docs/STATE.digest.md` replaces `@docs/STATE.md`. Its "Before you say a change is done" item 3, and anything else that names STATE's sections, keep pointing at `docs/STATE.md` for writing. `.claude/CLAUDE.md`'s "What loads when" says the digest loads and STATE is read on demand.
4. **STATE shorter,** without losing a record:
   - **The batch history** (the "`npm run check`" item's run of `green-n` sentences): keep the latest green and the one before it. The rest is already in the queue's `greenCounts` and each `.green/green-<n>/check.log`; say so in one sentence.
   - **Each review paragraph:** move a "The review of L-… (date, at …)" paragraph, and the fix paragraphs that follow it, into the reviewed layer's `result.md` under a "## Review" heading. Leave one line in STATE: the verdict, the fix layer and the path. Do the same for the two dated "The work of …" sections.
   - **Keep in STATE as they are:** Works (shortened only by those moves), Not verified, the register, Known gaps and Tracked.

   Report STATE's size before and after. The move must lose no sentence: write a script that proves every moved sentence lands in a `result.md`.
5. **The register check** still reads `docs/STATE.md`'s "Open decisions". A Q id in a moved paragraph is now in a `result.md`; that must not break the reference rule. Say what the rule reads.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-280` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Two reviewers run checks in their own clones. Kill only your own processes, by PID.
- Scratch scripts: `l280-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-280 --static`. Write `result.md` here: the sizes, the move proof, the fixture's red.
