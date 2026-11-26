# L-055: Generated files out of git: built when needed, the batch keeps the green pages, publish from them

Status: record.

Why: D63 (`docs/decisions.md`), the user, 2026-11-24: "generated files stop being committed and are built when needed", accepting its costs: "a clone must build before anything opens, and the published pages' tracking must change". Every layer commit today carries regenerated `site/dist/site.html`, `demo/dist/demo.html`, `kit/catalog.*` and the token files, so a one-line change shows as thousands of lines, and two layers active together can commit each other's half-built output (`docs/loops/schema-stages/plan.md`, Risks). The other clauses of D63 are not this layer's: screenshots are already ignored (`docs/loops/**/shots/`); the deny list of `.claude/settings.json` is the user's to see first and is not touched here; the picks page was answered (D69). Not asked by the user in these words: the orchestrator's pick of a decided, unbuilt item under the standing goal.

Scope: `.gitignore`; `package.json`; everything under `scripts/`; the root `CLAUDE.md`, `.claude/CLAUDE.md`, `.claude/skills/build-loop/`, `docs/loops/README.md`, the guides `site/`, `demo/`, `jig/`, `kit/`, `tokens/` `CLAUDE.md`; `docs/registry.ts` (only the shape of a generated row, if it must change); and the generated files themselves, to remove them from the index (`git rm --cached` is the orchestrator's: list the paths in `result.md`, and do not run it; see Rules). A file outside it: stop and report a plan defect.

## What to build

1. **Ignore the generated files**: `tokens/tokens.geometry.css`, `tokens.color.css`, `tokens.motion.css`, `tokens.palettes.css`, `kit/catalog.json`, `kit/catalog.md`, `jig/dist/`, `demo/dist/`, `site/dist/`, and anything else `npm run build` writes (read `scripts/build.mjs`; list them all). Say which are public package exports (`package.json` `exports`, `files`) and how a consumer of the package still gets them (a `prepare` or `prepack` script that builds, or another way you justify).
2. **Built when needed.** Every place that reads a generated file builds it first when it is missing or older than its sources: `npm run check` and `check:static` (their "is current" lines become "the build is deterministic": build twice into memory and compare, or build and compare with the file just written; say which, keeping a fixture that fails when a generator is non-deterministic or a write is skipped); `npm run serve` (it already builds the site per request; the demo and the jig too); `node scripts/stack.mjs batch` (its clean snapshot of HEAD has no generated files: it must build before it checks). A fresh `git clone` followed by `npm ci && npm run check` must pass: prove it in a scratch clone.
3. **The green pages.** Publishing reads pages from a green tag today (`git show green-<n>:site/dist/site.html`). With the files out of git, `stack.mjs batch` keeps the pages it built and checked for a green snapshot (`site.html`, `demo.html`, `jig.html`) in an ignored folder named for the tag (say `.green/green-<n>/`), and prints their paths and the 16-hex hashes the `stale` line compares; the `stale` line reads the same hash of the file a fresh build writes. Update the publish steps where they are written (`.claude/CLAUDE.md`, the build-loop skill, `docs/loops/README.md`, `scripts/CLAUDE.md`), within the line budgets.
4. **Lanes too.** `scripts/loop.mjs` (gate, sync, finish) no longer merges or rebuilds conflicts in generated files, since there are none; simplify what that removes and say so.
5. The guides and the root `CLAUDE.md` say the generated files are not in git and how to get them (`npm run build`); "Never edit a generated file" stays.

## Proof

- A scratch clone of the finished tree (in the session's scratchpad), with the generated paths absent: `npm ci`, then `npm run check` exits 0; quote the pass count.
- `node scripts/stack.mjs batch` is run by the orchestrator after the commit, not by you; show instead, in a scratch clone, that the batch's build-then-check path produces the `.green/` pages and the hashes (a dry run or the function called directly).
- `npm run build`, `npm run check:static`, `npm run check` exit 0 in the main checkout; quote the pass count and any `skip` or `stale`.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never open, read or grep `.env` or `.env.example`. Do not commit and do not run `git rm`, `git add` or any git command that changes the index or history: list in `result.md` the exact `git rm --cached` command for the orchestrator. Do not edit `.claude/settings.json`. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
