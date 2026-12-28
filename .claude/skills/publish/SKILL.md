---
name: publish
description: Publishes from a green batch - the generated pages (site, demo, jig, roadmap, agent system) to their artifacts with their hashes in docs/registry.ts, and the npm packages, which the user releases. Use for "republish the site", "publish the pages", "publish the packages" or "release 0.x". Not for a snapshot page (republished only at the user's word, from the repo), building or checking (stack.mjs batch), or pushing to GitHub (review-cycle).
---

# publish

You are the orchestrator. Publish only at the user's word, and only from a green batch's copy, never from the working tree (D48, D63; `.claude/agents/orchestrator.md`).

## Pick the batch

- The newest green tag holding everything to publish: `node scripts/stack.mjs status`, and `docs/STATE.digest.md`'s last full check. A stack layer done since it is not in it: run `node scripts/stack.mjs batch` first.
- The batch printed each kept page with its hash and the packages it kept; `.green/green-<n>/` holds them, with `check.log`. Re-read the hashes there; never recompute them by hand.
- For a release, the version goes first: a branch `claude/release-<version>` with the version, its news and the pinned addresses, level with `main`. Fast-forward the main checkout to it, run the batch there (it runs from nowhere else), then push the branch with the batch's record as a pull request. The tag waits for its merge.

## Pages

1. Each generated page is a row of `docs/registry.ts` (kind generated): its artifact's URL, its source file, its `local` copy in `artifacts/` (D213) and the hash it was published at. `npm run check` prints a `stale` line for each page behind its source.
2. Copy `.green/green-<n>/<file>` to the row's `local` (`artifacts/<id>/index.html`) and write the hash the batch printed into `published`; `check:static` must pass (it holds the copy to the hash). Commit both by path (the root `AGENTS.md`, Record a decision).
3. Read the artifact (its slug from the URL) for its live version, then upload the page from its `local` path with `publish_files`, with that version as the base.
   A page of the AFFINE project answers "not found" from another session: push the copies on a branch `claude/publish-<version>`, ask the user to type `/send-to-project` and choose AFFINE, and merge the branch once they are uploaded. A live or snapshot page changes only at the user's word, the same way: edit its copy in `artifacts/`, commit, upload.
4. Update the "Pages:" item of the Tracked list in `docs/STATE.md`.
5. Only when Kim asks (D246): a `stale` line says a page is behind, not that it must be republished. The Runs board is written only at Kim's word too (`docs/loops/README.md`, The run board).

## Packages (D137)

The packages at one version, `PACKAGES` in `scripts/build/package-paths.mjs` (`@affine-ui/tokens`, `@affine-ui/icons`, `@affine-ui/kit`, `@affine-ui/catalog`, `@affine-ui/compose`; D223, D225), released in that order and always all of them (the first release of `@affine-ui/icons` and of `@affine-ui/compose` needs `NPM_TOKEN` allowed to create the name, or the user publishes each once by hand), since each pins its siblings' exact version (a release of one alone breaks an install beside the others), each a folder under `.green/green-<n>/packages/`.

1. The user's, before: the npm org `affine-ui` exists and they are logged in (`npm whoami`). Ask; do not guess.
2. Never a version already on the registry: `npm view <name> versions` for each. The version is in the root `package.json` and each package's; a bump is its own stack layer, at the user's word.
3. In each package folder: `npm pack --dry-run`, and read its file list against the package's README and D137.
4. A scratch install: `npm pack` the packages into a scratch folder, install them into an empty project there, load a page of a token file, one component and the catalog's validator, and run `npx affine-ui-compose describe`. Report what ran.
5. By tag (D139): once the batch's `green-<n>` tag is on GitHub (`.github/workflows/green-tag.yml` makes it when the record reaches main), the user pushes `v<version>` on the same commit (`git tag v<version> green-<n>`, then `git push origin v<version>`). `.github/workflows/publish.yml` checks the version and the green tag, builds, runs the static check and publishes the five in order with the `NPM_TOKEN` secret.
   The same tag deploys the public pages, every one `scripts/public-pages.mjs` lists, to GitHub Pages (`.github/workflows/pages.yml`, D205, D241); the `github-pages` environment must allow `v*`. The public chat's address is read at that moment (`AFFINE_CHAT_PROXY`, the `chat-server` skill), so it is set before the tag. Confirm both runs, then open the public token editor: its constants show and its chat answers.
6. By hand, the fallback: `npm publish` and a tag push are denied to agents by `.claude/settings.json` (a guard rail, not a guarantee: a prefixed form can slip past it). Give the user the exact commands, one per package, in order, each `cd` into its folder under `.green/green-<n>/packages/` and `npm publish --access public`. Each may ask for a 2FA code; the user types it.
7. When the user says it is done, confirm with `npm view <name> version`, record the published version and the tag it came from in `docs/STATE.md` (a "Released <version>" item under "Done since 2026-12-10"), and add the news entry's release if `site/news.mjs` waits for it.
