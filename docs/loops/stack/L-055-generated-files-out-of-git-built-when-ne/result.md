# L-055: Generated files out of git: the result

Status: record.

Built against D63 (the user, 2026-11-24): the generated files stop being committed and are built when needed. Uncommitted in the main checkout; the orchestrator commits it.

## For the orchestrator: the index

Run this in the main checkout before `node scripts/stack.mjs done L-055`. It stages the nine deletions and keeps the files on disk:

```
git rm --cached -- tokens/tokens.geometry.css tokens/tokens.color.css tokens/tokens.motion.css tokens/tokens.palettes.css kit/catalog.json kit/catalog.md jig/dist/jig.html demo/dist/demo.html site/dist/site.html
```

`done` now skips every generated path: it never runs `git add` on one, which would fail for an ignored file. The staged deletions go in with the layer's commit, because `git commit` takes the whole index. I tried this exact sequence (`git rm --cached`, then `done L-055`) in a scratch clone, which is its own repository. It committed the 23 changed files and the nine deletions (32 files, 30,248 lines removed) and left the tree clean.

## What changed

- **`.gitignore`** ignores the nine generated files, plus `.green/`.
- **`scripts/lib.mjs`** gains these:
  - `outputs()`: each generated path with its generator. `GENERATED`, `build()`, the determinism line, the ignore line and serve all read this list.
  - `writeIfChanged()`: a file whose bytes would not change is not written.
  - `build({ make, write })`: a generator that throws is reported, and the others still run.
  - `buildDiffers()`, `pageHash()`, which is the stale line's hash, and `keepPages()`.
  - `demoHtml()` now makes the token files it inlines in memory instead of reading them from disk. A fresh clone, or a stale token file, cannot reach the built demo.
- **`scripts/build.mjs`** calls `build()` and exits 1 when any file fails, naming it.
- **`scripts/check.mjs`** opens with a new section, `build`:
  - It writes every generated file.
  - "the build is deterministic": each file it wrote equals a second build in memory.
  - A fixture line: a generator that answers differently on its second call, a skipped write and a throw are each caught, and two equal builds are not.
  - ".gitignore ignores every generated file": `git check-ignore --no-index` reads the rules even while the files are still in the index. Its fixture is a temp repository whose `.gitignore` lacks `site/dist/`.
  - The nine "is current" lines are gone: the three for tokens, palettes, jig, demo, the two for the catalog, and the site's.
  - The records' stale line uses `pageHash`.
  - The browser section gains a serve line. A live server (`npm run serve`) answers `/demo/dist/demo.html` and `/jig/dist/jig.html` from the source at each request, equal to the build. The check's own server reads its build. The fixtures use a stub generator.
- **`scripts/site-check.mjs`** drops its "is current" line.
- **`scripts/serve.mjs`**:
  - Run as a command, it builds everything first.
  - With `live`, it answers the demo and the jig fresh. `freshPage(fn)` replaces `freshSite`.
  - `serve(port, { live, fresh })`: the check's server is not live, because a child process per request is too slow for the site's bounds.
  - The token files and the catalog are as built at start. The command's start line says so.
- **`scripts/validate.mjs`**: with no `kit/catalog.json`, it reads the manifests, as `--fresh` does, and says so.
- **`scripts/stack.mjs`**:
  - `done` commits no generated file. A failed `git add` puts the layer back to active and refuses.
  - `batch` keeps the pages before it removes the snapshot. `keep(from, tag)` copies each generated page that `docs/registry.ts` lists into `.green/green-<n>/`, by file name, and prints each path and hash.
  - If the pages cannot be kept, nothing is tagged.
- **`scripts/loop.mjs`**:
  - `sync` loses its rebuild of a conflict in generated files (`checkout --theirs`, build, `add`, commit). A conflict that is not in the test lists is left for a person.
  - `finish` loses its build and its "Rebuild after merge" commit.
  - `gate` loses its separate build, since the check builds first.
- **`package.json`**:
  - `"prepare": "node scripts/build.mjs"`. npm runs it on `npm ci` or `npm install` in the repo, on an install from git, and before `npm pack`. In the scratch clone, `npm ci` built all nine files.
  - A `files` list: kit, tokens, demo, jig, site, prototypes and scripts, plus the nine generated paths named. Without it, `npm pack` reads `.gitignore` and leaves the generated files out of the tarball; I checked with `npm pack --dry-run`.
  - The public exports that are generated: `./tokens.geometry.css`, `./tokens.color.css`, `./tokens.motion.css`, `./tokens.palettes.css` and `./catalog.json`. A consumer gets them from `prepare`, which runs at a git install and at pack time.
- **Guides**: the root `CLAUDE.md` (the generated-files rule, the same line count), `.claude/CLAUDE.md` (finish, published pages, batch), the build-loop skill (gate, finish, batch), `docs/loops/README.md` (`.green/`), `scripts/CLAUDE.md` (build.mjs, serve, gate and sync, the build section, the Author lines), and the `site/`, `demo/`, `jig/`, `kit/` and `tokens/` guides (not in git; publish a green batch's copy). `.green/` is never in backticks, because the agents' path line would fail in a clone that has none.

## Proof

- **Fail first, by mutation in the main checkout**, each restored after:
  - A random suffix on `kit/catalog.md`'s generator turns the determinism line red, naming `kit/catalog.md`.
  - Deleting `jig/dist/` from `.gitignore` turns the ignore line red, naming `jig/dist/jig.html`.
  - A `buildDiffers` that skips missing and throwing entries turns the fixture line red: "a skipped write is not caught; a generator that throws is not reported".
  - A serve that ignores `live` turns the serve line's fixture red. I ran the block alone in a scratch script, because the line is in the browser section.
- **The oracle:** after the refactor, `npm run build` changed none of the nine files, which are still tracked.
- **Scratch clone:** a clone of the scratch repository's L-055 commit tracks none of the nine files. `npm ci` ran `prepare` and built all nine. I then deleted them again, and `npm run check` rebuilt them itself.
  - Result: 4,874 passes (Chromium 2,243, Firefox 2,242) and exit 1, on one line: `FAIL  webkit: kit suite timed out: no test started for 20s`. That is the WebKit hang at "block-trigger panel: a modal dialog opened from inside…", the known locked-screen gap. The same test sank the orchestrator's green-30 batch at 48e8312, before this layer. WebKit is therefore unverified.
  - No `skip`. Two `stale` lines, both from before this layer: the site, and the Runs board.
- **The batch's keep step:** I called `keep()` from `scripts/stack.mjs` directly (with `STACK_ROOT` set to the clone) on the tree its check had just built. It wrote `.green/green-proof/site.html`, `demo.html` and `jig.html`, each byte for byte the built file.
  - The hashes are `40c2451e31e32b7d` (the one the stale line prints for the site), `4b5e4e1ad249986f` and `d943e1a2d61be2d5` (equal to the registry's `published` for the demo and the jig, which did not change).
  - `.green/` stayed ignored.
  - `batch` end to end, in the scratch repository: I committed there a `package.json` whose `check` script is the static check, since the full one is red on WebKit, then ran `node scripts/stack.mjs batch`. It printed "green-30 at 4b230d8: 387 passes, 0 FAIL, 301 s; layers L-053, L-055", the three paths under `.green/green-30/` and the same three hashes. It tagged `green-30`, removed its snapshot, and left the tree clean. The snapshot held no generated file, and its check built them.
- **`npm run serve` as a command**, in the clone with the nine files deleted (port 8471):
  - It built at start, then answered `/tokens/tokens.geometry.css`, `/demo/dist/demo.html`, `/jig/dist/jig.html` and `/` with 200.
  - Its demo was byte for byte the built file.
  - `npm run validate -- --fragment` with no catalog read the manifests and said so.
- **An install from git:** `npm install git+file://…/clone` in an empty folder ran `prepare`. The package held all nine generated files.
- **Main checkout:**
  - `npm run build`: exit 0.
  - `npm run check:static`: 387 passes, 0 FAIL, exit 0, no `skip`. It prints the same two `stale` lines.
  - `npm run check`: the same as the scratch clone. 4,874 passes (Chromium 2,243, Firefox 2,242, one line more as designed), the one WebKit FAIL above and exit 1.
  - The new lines pass: build ×3, and "serve: run as npm run serve, /demo/dist/demo.html and /jig/dist/jig.html answer from the source…".

## Picks, not confirmed

- The check builds into the tree every time it runs. The brief allowed "build when missing or older"; at about 0.2 s a build, always building is simpler and never stale, and `writeIfChanged` leaves an unchanged file untouched.
- One determinism line for all nine files, in place of nine "is current" lines spread over the sections. The pass count drops by six, and there is a new serve line.
- `.green/<tag>/` holds the pages flat, by file name: `site.html`, `demo.html`, `jig.html`. Old folders are never pruned.
- Only the command `npm run serve` is live for the demo and the jig. The token files and the catalog are served as built at start, so an edit to a token stylesheet needs `npm run build`, as before.
- The package's `files` list now leaves out `docs/`, `.claude/`, `README.md`, `CLAUDE.md` and `.env.example`, all of which a pack carried before.
- `validate.mjs` falls back to the manifests when the catalog is not built, instead of exiting 2.

## Now false in docs/STATE.md

- "The site, the demo and the jig were republished from `green-22` … and their hashes written": publishing no longer reads a tag's tree (`git show green-<n>:…` finds nothing once the files are out). It reads the batch's `.green/green-<n>/` copy and the hash the batch printed.
- "`npm run check:static` on this tree: 371 passes": it is now 387 (see Proof).
- "Next" item 5, "generated files out of git (D63), last", and item 9, "stop committing generated files", are built.
- The Known gap "`check`… no line pins the jig's base hash after a build" still stands. The "is current" wording in `site/CLAUDE.md`, `scripts/CLAUDE.md` and `site-check.mjs` is replaced.

## Found

- `loop/next` (cef2ab1) and any lane cut before this commit still track the nine files. The first `land`, or a `sync` of an old lane, may meet a modify/delete conflict on them, which `sync` no longer settles. Settle it once by hand with `git rm --cached` on the conflicted generated paths. Not fixed here.
- **Before `done`:** after the `git rm --cached` above, `git ls-files` on the nine paths must print nothing. If `done` runs without the removal, the files stay tracked. Since `done` now skips them, every later layer would then leave them modified and uncommitted.
- `node scripts/stack.mjs undo` of a layer committed before this one reverts a commit that also touched the generated files. It will likely not apply cleanly once they are untracked.
- npm warns that the package's `prepare` (and esbuild's postinstall) is "not yet covered by allowScripts". It ran today, at `npm ci` and at a git install. A later npm, or a consumer's policy, may block it, and the consumer then gets no generated file.
- Tags `green-1` to `green-29` keep the old pages in their trees. Only batches after this commit write `.green/`.
- In this checkout the site was already `stale` before this layer: L-053 changed it after `green-29`.
- `scripts/CLAUDE.md` and the root `CLAUDE.md` are at 60 of 60 lines: lines were edited, none was added.

## Not done

- **Neither full check exited 0**, in the main checkout or in the scratch clone. Each is exit 1 on the WebKit hang alone, so WebKit is unverified for this whole layer. The orchestrator's commit 2818984 records the same test red at the base, 48e8312, while the screen was locked. Rerun with the screen unlocked.

- The deny list of `.claude/settings.json`: it is the user's, by the brief. It still denies edits to the generated paths, which is still right.
- `git rm --cached` and the commit: the orchestrator's.
