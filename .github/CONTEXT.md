# .github/ context

How to use and change what is in .github/; what is there is in `.github/INDEX.md`. The root `AGENTS.md` routes here: read this file before editing a file in .github/.

## Consume

- **Open a pull request** from your `claude/…` branch into main with the template's `Lane:` line. Quick: at most three files, a record, copy or a one-file fix. Standard: one component, module or record set. Deep: architecture, open decisions, or a path below.
- **Turn on auto-merge yourself**, merge method `merge`: `gh api -X PUT repos/kimgranlund/affine-ui/pulls/<n>/ccr/auto_merge -f merge_method=merge`. A workflow must not: a merge its token makes starts no workflow, so `green-tag` would never run.
- **More than records** (anything outside `docs/`, `*.md` and `artifacts/`): the branch ends with `node scripts/stack.mjs batch --no-tag`'s record, right on the commit it checked. After it, only records; a merge of main or a code commit means batch again.
- **Kim's paths** wait for the label `human-ok`, which only Kim adds, whatever the lane: `.github/`, `.claude/settings.json`, `package.json`, `package-lock.json`, `packages/`, `scripts/stack.mjs`, `scripts/gate.mjs`, `scripts/check.mjs`, `scripts/check/`, `scripts/lane-gate.mjs`, `kit/core/`, `tokens/`, and the Compose kernel (`compose/*.js`). The gate labels such a pull request `needs-human`.
- **Held**: read the `lane` check's `held:` lines; each says what to do. A conflict with main: merge main in, then batch again.
- Until Kim has imported the ruleset, open pull requests as drafts: auto-merge with no required check does not wait for CI.

## Author

- The gate's rules live in `scripts/lane-gate.mjs` (`HUMAN`, `RECORD`, `decide`), each with a Node test that plants its fault (`scripts/test/lane-gate.test.mjs`, run by `check`). Change a rule and its test together; a change here is itself one of Kim's paths.
- A new required check is a job name in `rulesets/main.json` and a step for Kim to import it again (Settings, Rules, Rulesets).
