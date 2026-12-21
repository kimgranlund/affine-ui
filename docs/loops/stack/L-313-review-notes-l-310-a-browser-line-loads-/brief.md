# L-313: the review of L-310, its notes

Asked: the standing "Yes, build fixes", for the review of L-310 (pass, notes), and L-296's item 3 (2026-12-10).
Scope: `scripts/check/browser.mjs`, `scripts/check/examples.mjs`, `scripts/check/vocabulary.mjs`, `scripts/lib.mjs`, `scripts/validate.mjs`, `packages/`, `site/news.mjs`.

Read first: the root `CLAUDE.md`, `scripts/CLAUDE.md`, D123, D137, D141, D144, L-310's `brief.md` and `result.md`, and the review: `docs/STATE.md`, "The review of L-310". Its probes are read-only; copy them: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-310-probes/` (`page.mjs`, `page-holes.log`, `holes.mjs`, `holes.log`, `r-react/`).

## Do
1. **The loader page in a browser.** A line in the browser part serves `S.kitLoaderPage` (`scripts/check/examples.mjs` ~353) as the kit README writes it. The served packages stand in for the CDN. In three engines it finds `ui-button` defined with no failed request. The review's four edits that leave `ui-button` undefined must each go red: the `startLoader(table)` call removed, `type="module"` dropped, the import map after the module script, and a map covering only `loader.js`.
2. **`react.d.ts`** gives a files prop its `value`, admitting D144's write types. `<ui-upload value={input.files} />` compiles; `value="x"` does not. A tsc fixture is red on the old generator.
3. **Unheld clauses** (review note 4):
   - the loader page's per-tag table loop and its `<ui-button` clause: hold each;
   - the redundant spans filter in `packageReadmeProblems`: delete it;
   - the "no import map entry" return: make it a FAIL line, not a TypeError.
4. **The runner sees a failed command in a pipe.** `cat pag.html | npx affine-ui-validate --fragment -` is red by its own message.
5. **README edits that pass** (note 6), each red by a rule of its own:
   - the tokens import dropped from the kit quick start. The bundle's `ui-button` then measures 38px where the README says 30px at 14px. Hold the size the README states, or say why not;
   - a real but wrong `jsxImportSource`;
   - export names in prose (`createA2ui`, `parse`, `mount`) resolved against the package's exports;
   - a file named in a second table cell;
   - `v0.39.0` or any version other than the package's;
   - "2 packages";
   - `npm install affine-ui`.
6. **The validator refuses an unknown flag** (`scripts/validate.mjs` ~632): a usage line and exit 2. The runner's hand-copied list `['--fragment', '--fresh']` reads the validator's own list instead.
7. **Sentences:**
   - the kit README's loader block: `<!doctype html>` as its first line, and before it the review's sentence: "Save it as `index.html` in the project root and serve the folder over http: a module script does not load from a file address in Chrome or Safari.";
   - `site/news.mjs` line 19 (0.40.3): "each package README's files, addresses, commands and names are held by the check";
   - L-310's `result.md` item 3: "the block is now a page fragment (no doctype) with an import map".
8. **The word line reads `.claude/agents/`** (L-296's item 3): add the agents to `STACK_TEXTS` in `scripts/check/vocabulary.mjs`. It is red on a bare "layer" written into an agent.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-313` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-312: `kit/components/upload/`, `kit/core/bind.js`, `kit/test/upload.test.js`) works in this checkout, and a reviewer runs checks in its own clone. Tell runs apart by working directory, and kill only your own processes by PID.
- Scratch scripts: `l313-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-313 --static`, and `--only` with the loader line's name. Write `result.md` here: each edit or mutation and the line it turned red, and what did not run.
