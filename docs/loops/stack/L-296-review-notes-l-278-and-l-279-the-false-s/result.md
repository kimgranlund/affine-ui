# L-296 result

Sentences, each against `scripts/stack.mjs`'s header.

- `SKILL.md`, cycle step 2. Before: "build, static check and its own tests; WebKit is owed on a locked screen." After: "build and static check, and the tests only when `--only` names them; WebKit is owed on a locked screen." Step 3 gains "on a locked screen it refuses" (`batch` only). The heading reads "(add, start, build, done, batch, review)" and a step 0 names `add` and `start`.
- `reviewer.md`. Before: a plan defect "goes back to the planner". After: it goes to the user as a question, and to the planner when a step is to be redesigned.
- `builder.md`. Before: write nothing outside the directory but SHOTS; "Do not run `git`"; "run `npm run check:static`" in the tree with "WebKit is refused". After: snapshot copies are also allowed writes; "Do not run `git` by hand ... `stack.mjs snapshot` and `snapshot --remove` are your git"; tests by `node scripts/stack.mjs test <id> [--only a,b]`, the static check in the tree; `test` owes WebKit (a `skip` line), `batch` refuses.
- `orchestrator.md`. Before: "a layer in the main checkout". After: "a stack layer".
- `.claude/CLAUDE.md`. Before: "The skill reads those blocks; change a block and the table in SKILL.md together." After: the orchestrator reads them; no table or script parses them.
- `docs/loops/README.md`. Before: stack layer folders "written by `scripts/stack.mjs`". After: its brief, log and queue are written by `stack.mjs`, its `result.md` by the builder.

Brief templates (`briefs.md`, now 59 non-blank lines, from 58; the two stack templates are prose lines, not one each):
- builder: ID, PROOF (tests `done --only` will run), CHECK (`stack.mjs test`), RESULT (who writes `result.md`).
- reviewer: DIRECTORY (clone, `node_modules` linked, `|| exit 1`), CHECK (clone only, tell runs apart by working directory), no git write or kill in the main checkout, own processes by PID.
- fix: FINDING gains "the review's words for the fix". The fields file:line, what and evidence were there already.

Held by nothing: the bare "layer" in `.claude/agents/`. The word line (`scripts/check/vocabulary.mjs`, `STACK_TEXTS`) reads the root and `.claude` CLAUDE.md, SKILL.md, briefs.md, `docs/loops/README.md`, `prototypes/CLAUDE.md`, `scripts/CLAUDE.md` and `.claude/rules`, and its own comment says the agents are not read. Adding `.claude/agents/*.md` to `STACK_TEXTS` would hold it; left (out of scope, a check module). I fixed the two in `orchestrator.md` and `builder.md` (the shots line); a search finds no other bare one in the agents.
