# L-051: A prototypes section: a folder, a registry with a status each, a site tab and a light check

Status: record.

Why: D60 (`docs/decisions.md`), the user, 2026-11-24: "A prototypes section is built: a folder, a registry with a status per prototype, a tab on the site and a light check", with their words: "make sure entry files are clear about what these are, when and how they should be built, and if/when/how they should be referenced for new authoring or consumption flows. the prototyped folder may move outside the repo at some point later on." The decision's own cost: a sixth tab; nothing in the kit, the site's own pages or the checks may import from the folder, so that it can move. Trials have had no address until now. Not asked by the user in these words: the orchestrator's pick of a decided, unbuilt item under the standing goal.

Scope: `prototypes/` (new: `CLAUDE.md`, `registry.ts`, one folder per prototype); the root `CLAUDE.md` (one row in its folder table, within its 60-line budget); `site` (the tab and its pages); `scripts/check.mjs`, `scripts/site-check.mjs`, `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/CLAUDE.md`; `docs/vocabulary.json` (the term "prototype"); `.claude/CLAUDE.md` and `.claude/skills/build-loop/` only where they must say when work is a prototype rather than a layer or a lane. A file outside it: stop and report a plan defect.

## What to build

1. **The folder and its guide.** `prototypes/CLAUDE.md` answers, in the repo's entry-file shape (Consume, Author) and within budget, exactly the user's four questions: what a prototype is (a trial of an idea on the kit, not part of the system: never a dependency, never in the catalog); when to make one (an idea not yet decided, or one the user asks to see, before it becomes a component, pattern, block or shell); how to build one (a folder with an `index.html` and a manifest-like entry in the registry; it may link the kit's stylesheets and define files, nothing may link it); and if, when and how to reference one in authoring or consuming (never from the kit, the site's own pages, the demo or a check; an author reads one for its findings, and a promoted prototype becomes a registry item of a layer through the usual layer work, after which the prototype is marked so). Say that the folder may move outside the repo, and what that means for links (relative links into `../kit/` and `../tokens/` are the only ones it may hold).
2. **The registry.** `prototypes/registry.ts`: each entry an id, a name, one sentence, a `status` from a closed list (say `trial`, `promoted`, `dropped`, or a list you justify), a date and, for promoted, what it became. Seed it with one real prototype if the repo already holds a trial page that is not a registered item (look in `demo/` and `docs/loops/`); otherwise a single small example whose status says what it is, never a placeholder passed off as real.
3. **The site tab.** A sixth tab, Prototypes, on the bar (the bar's fold rules and the grid walk hold: `site/CLAUDE.md`), whose page is an index of the registry (name, sentence, status) linking each prototype's page as served by `npm run serve`; the published single-file site cannot carry a prototype's page, so say there what a reader of the published site sees instead.
4. **The light check.** The registry is well formed and each entry has its folder and `index.html`; every prototype page links only kit and token files by relative paths that exist; and the reverse, the one that lets the folder move: nothing under `kit`, `tokens`, `site`, `demo`, `jig` or `scripts` (outside the check's own line and the site's index generator) imports, links or names a file under `prototypes/`. A fixture each way, red first.
5. Root `CLAUDE.md`: one row in the folder table pointing to `prototypes/CLAUDE.md`.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- The bar with six tabs at 320, 380, 850 and 1340px, read in screenshots (Chromium), and the Prototypes page.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed (the status list, the tab's place, the seed), what is now false in `docs/STATE.md`, what was not done.
