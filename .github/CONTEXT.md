# .github/ context

How to use and change what is in .github/; what is there is in `.github/INDEX.md`. The root `AGENTS.md` routes here: read this file before editing a file in .github/.

## Consume

- **Open a pull request** from your `claude/…` branch into main with the template's `Lane:` line. Quick: at most three files, a record, copy or a one-file fix. Standard: one component, module or record set. Deep: architecture, open decisions, or a path below.
- **Turn on auto-merge yourself**, merge method `merge`: `gh api -X PUT repos/kimgranlund/affine-ui/pulls/<n>/ccr/auto_merge -f merge_method=merge` in a cloud session, `gh pr merge <n> --auto --merge` on the desktop. A workflow must not: a merge its token makes starts no workflow, so `green-tag` would never run.
- **No green record** (D237): the session runs `node scripts/touched.mjs` (the tests of what it touched) and says what ran in the body; a merge of main needs no new run. GitHub runs no browser (it costs). The full check runs nightly on main in a session; a red night opens the issue "Nightly check red".
- **Audit paths merge first; Kim audits after (D232):** no label holds a pull request. The deep lane, or a non-Markdown file under a path of `AUDIT` in `scripts/lane-gate.mjs` (the gate, CI, the stack and check scripts, `package.json`, `package-lock.json`, `packages/`, `.claude/settings.json`, `kit/core/`, `tokens/`, the Compose kernel), gets the label `audit`; `workflows/audit.yml` lists the merged ones daily on the issue "Daily audit", then labels them `audited`.
- Such a pull request gets its one independent review, by a model other than the builder's, before it opens, and gives the verdict in its body.
- **Held**: read the `lane` check's `held:` lines; each says what to do. A conflict with main, or a number main took: `node scripts/stack.mjs sync` (D227), then push.
- **A renumbered branch** `<branch>-r<n>` gets its own pull request, and the old one is closed (`gh api -X PATCH repos/kimgranlund/affine-ui/pulls/<old> -f state=closed`); never merge it back into the old branch: `lane` holds a stack layer under two numbers.

## Author

- The gate's rules live in `scripts/lane-gate.mjs` (`AUDIT`, `RECORD`, `decide`), each with a Node test that plants its fault (`scripts/test/lane-gate.test.mjs`, run by `check`). Change a rule and its test together; a change here is itself an audit path.
- A new required check is a job name in `rulesets/main.json` and a step for Kim to import it again (Settings, Rules, Rulesets).
