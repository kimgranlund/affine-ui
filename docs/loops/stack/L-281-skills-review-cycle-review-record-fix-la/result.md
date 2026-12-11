# L-281 result

Status: done.

Three skills for the orchestrator, each a procedure that names the files holding the rules: `review-cycle`, `publish`, `add-component`; `.claude/CLAUDE.md` lists them in its table and its Consume lines.

## What changed

- `.claude/skills/review-cycle/SKILL.md` (25 non-blank lines): from "Review L-<n>" to the reviewer (briefs.md's stack reviewer template), the verdict in `docs/STATE.md`, false sentences at once, blocking findings as a fix stack layer through `stack.mjs add` (a plan defect or a conflict with a decision first as a Q id), the builder, `done`, `batch`, then `/code-review` locally and the push as commands for the user.
- `.claude/skills/publish/SKILL.md` (22): pages from `.green/green-<n>/` with the batch's printed hash into `docs/registry.ts`; packages (D137) from `.green/green-<n>/packages/`: the user's org and login, no version already published, `npm pack --dry-run`, a scratch install of the three tarballs, then the user's `npm publish --access public` for tokens, kit, catalog in order; the version recorded in `docs/STATE.md`.
- `.claude/skills/add-component/SKILL.md` (24): the files a new component's stack layer touches, routed to `kit/CLAUDE.md`'s Author steps, then the builder's brief, `done`, `batch` and a review.
- `.claude/CLAUDE.md` (38): the intro, three table rows, the Published pages line names `/publish`, a Consume line names `/review-cycle` and `/add-component`.

## Picks, not confirmed

- The scope: the brief's title also names the route-matrix probe and `scripts/probes`; the orchestrator's brief left it out (L-292 holds it) and added add-component. Not built here.
- review-cycle: notes not blocking go into a fix stack layer only at the user's word; a fix stack layer is recorded "not reviewed", a second review at the user's word; the push commands `git push origin main` then `git push origin green-<n>` per tag.
- publish: hashes re-read from what the batch printed, never recomputed; a version bump is its own stack layer; the scratch install loads a token file, one component and the validator.
- add-component: `kit/test/preupgrade/<id>.js` and `package.json` named as conditional; a new interactive component is reviewed (high risk, as build-loop's table says).

## Found

- `check`'s named-file and Q-id lines read only build-loop's skill files, not these three: a missing path or a stale Q id in them fails no line (checked by hand with the same regex here). The fix is in `scripts/check.mjs`, outside this scope (L-282's).
- `scripts/CLAUDE.md`'s build line says "runtime first", stale against D137's three packages (tokens, kit, catalog).
- Skills load when a session starts: the three are usable from the next session.

## Review (2026-12-11, with L-289, L-295, L-297 to L-299, L-301 to L-303)

Verdict: all nine pass, with notes. The full check ran in a clone at fcfefe4f: 6,659 passes in Chromium and Firefox, with WebKit not run because the screen was locked. Its one red was L-333's Stop icon, blank on the site (fixed in L-346). green-129's log holds the nine with 0 FAIL in three engines.

What held:
- **The deny rules:** each was refused in the session, and three bypass attempts failed.
- **The publish guard:** the step passes at green-129 with `v0.41.0`, and fails with `v0.41.1`, with an rc, and with no green tag.
- **The packages:** 0.41.0 as installed from npm is byte-equal to green-129's copy.
- **The README:** every mutation is red.
- **The empty-cache line:** red without the link.
- **Provenance:** each field is red when broken.
- **The skills' paths:** red when wrong.

Notes, built in L-347 unless marked:
1. The deny rules `Bash(* .env *)`, `Bash(git -C * push*)` and `Bash(git -c * push*)` refuse a command that only mentions the word. This is a security setting, left to the user: Q69.
2. L-289's "briefs' .env line shortened" was not built (`.claude/skills/build-loop/briefs.md`).
3. The sentence "`npm publish` without `--dry-run`" is corrected in STATE: the dry run is refused too.
4. No check reads the deny list.
5. review-cycle/SKILL.md:12 reads "the stack layer's commit in its log". Corrected: by `git log --oneline --grep='^L-<n>:'`.
6. review-cycle/SKILL.md:36 refers to a "To push" item that STATE does not have. Corrected: record the pushed tags in Tracked.
7. The named-file line's extensions have no `yml`, so a misspelt `publish.yml` passes.
8. No line holds README.md's "on npm at 0.41.0".
9. The JSX example's "open `examples/jsx/index.html`" needs a served folder.
10. scripts/CLAUDE.md:4 misstates where the tag workflow's packages come from.
11. No line holds the root `./jsx-runtime` export, nor `homepage` and `bugs`. Recorded, not built.
12. STATE listed L-280 and L-281 as queued; corrected.

Proposed learning (orchestrator's): when a deny rule has `*` before a word, run a harmless command that only mentions the word, because the rule refuses any command whose text holds it.
