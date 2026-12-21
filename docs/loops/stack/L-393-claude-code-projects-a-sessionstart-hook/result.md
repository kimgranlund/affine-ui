# L-393: result

Status: record.

Built: `scripts/cloud-setup.sh` is the repository script (idempotent, safe locally): Node against `engines.node`, `npm ci` only without `node_modules`, each engine probed by launching it, a missing one installed (`--with-deps` as root), the hosts printed on failure, exit 1 listing what failed. A `SessionStart` hook in `.claude/settings.json` runs it when `CLAUDE_CODE_REMOTE` is `true` (600 s). The root `CLAUDE.md` has the start check (one line; two lines merged to make room); `.claude/CLAUDE.md` has "Cloud sessions" (D191's push rule, `batch --no-tag`, local-only inputs, NOT RUN, `git pull`). `scripts/check/cloud.mjs`: the hook and its gate, mode 100755, the shebang, the environment script's pin equal to package-lock's playwright-core, every skill folder's SKILL.md, the entry's start check; and a line "on fixtures" (nine faults). Gate dropped: red. A local run of the script exits 0 in 2 s and changes nothing.

The environment script, for the user to paste (the same text is in the script's head):

```
#!/bin/bash
set -x
apt-get update -qq || true
npx -y playwright@1.65.1 install-deps chromium firefox webkit || true
```

Network (Full, or a custom list): registry.npmjs.org, cdn.playwright.dev, playwright.download.prss.microsoft.com, cdn.jsdelivr.net, apt's mirrors.

Found:
- `permissions.deny` holds `Bash(git push:*)` and the cloud applies deny rules, so D191's pushes are refused there until the user changes it (not edited here: the brief said no deny edits).
- The root `CLAUDE.md` holds a pointer, not the whole section (60-line budget); the push rule is in `.claude/CLAUDE.md`.
