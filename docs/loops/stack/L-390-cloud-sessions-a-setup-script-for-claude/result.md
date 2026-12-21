# L-390: result

Status: record.

Built:
- `scripts/cloud-setup.sh`: `npm ci`, then `npx playwright install --with-deps chromium firefox webkit`. Its header lists the hosts: registry.npmjs.org, cdn.playwright.dev, playwright.download.prss.microsoft.com (both read from `playwright-core`'s registry code), cdn.jsdelivr.net, and apt's mirrors.
- `.github/workflows/green-tag.yml`: on a push to `main` (or by hand, last 50 commits), each commit whose subject is `green-<n>: the full check at <sha>` gets the tag `green-<n>` on `<sha>`, the commit the check ran on, as `batch` tags it. A tag on another commit, or a sha that is not an ancestor of the record, fails the run. `GITHUB_TOKEN` with `contents: write`.
- `scripts/stack.mjs batch`: `--no-tag`, or `CLAUDE_CODE_REMOTE` set, skips `git tag`, still commits the record and prints that the workflow tags it. Local behaviour is unchanged.
- One line each in `.claude/CLAUDE.md` and `scripts/CLAUDE.md`.

The npm workflow is untouched: it needs a `green-<n>` tag on the commit a user's `v<version>` names, which the green-tag workflow makes once `main` is pushed.

Found:
- `CLAUDE_CODE_REMOTE` is what the Claude Code docs say a web session sets (from memory of the hooks page; not confirmed from this sandbox), so `--no-tag` is the fallback.
- A tag made with `GITHUB_TOKEN` triggers no workflow; nothing here needs one.
- A batch run in a cloud clone with no tags numbers from the queue's `green` and the tags it has; the workflow refuses a clash.

Not run: the workflow (no runner here, no `actionlint`; read only); the `batch` branch (a full check run; no fixture place for it in `stack-worktree-fixtures.mjs`); `cloud-setup.sh` (`bash -n` only).
