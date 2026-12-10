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
