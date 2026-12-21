# L-390: Cloud sessions: a setup script for Claude Code on the web, green tags made by a workflow (the cloud proxy refuses tag pushes), and the docs that say what runs where

Status: record.

Asked, in these words: "yes, plan it and let me know when we can make the switch"

Scope: `scripts/cloud-setup.sh`, `.github/workflows`, `scripts/stack.mjs`, `.claude/CLAUDE.md`, `scripts/CLAUDE.md`.

## The plan (2026-12-13), from the Claude Code docs (code.claude.com/docs/en/cloud-environments.md, claude-code-on-the-web.md, settings.md, tools-reference.md)

What a cloud session is: Ubuntu 24.04, about 4 vCPU, 16 GB, 30 GB disk; Node 22 default (22.18+ not confirmed: run `check-tools`); a setup script runs as root before Claude, cached if it exits 0 within about five minutes; network None, Limited (default: package managers) or Full; a background command runs 30 minutes by default, 2 hours at most; a session idle a few minutes pauses and can be reclaimed. The repo's CLAUDE.md, `.claude/agents`, skills, rules, hooks and `deny` rules carry over; `allow` rules and `~/.claude` do not; the `agent` key is not documented.

What this repo needs and what blocks it:
1. Browsers: only Chrome for Testing is installed; Firefox and WebKit come from `npx playwright install --with-deps chromium firefox webkit` in the setup script. Playwright's download hosts and `cdn.jsdelivr.net` (ui-icon, D21) are not on the Limited list: the environment needs Full, or a custom list naming them.
2. Tags: the GitHub proxy refuses pushes of tags, so `batch` cannot push `green-<n>` and the user's `v<version>` tag cannot come from a cloud session. Build: `batch` in a cloud session commits its record and a workflow (workflow_dispatch or on that commit) makes the `green-<n>` tag on GitHub; `v<version>` stays the user's, from GitHub's UI or a local clone.
3. Time: the full check took 492 s here on 18 threads; on 4 vCPU expect several times that, inside the 2-hour bound; run it in the background with the bound raised.
4. Pages: publishing artifacts from a cloud session is not documented; `/publish` stays on the desktop until shown otherwise. The `.green/` copies are per machine: a cloud batch's pages are kept only in that VM.
5. The screen-lock lines read `ioreg` only on darwin: no change. Worktrees (`stack.mjs start --worktree`) are plain git: expected to work, unproven.

Steps: (a) the user makes the environment (Full network, or Limited plus the hosts above) with `scripts/cloud-setup.sh` as its setup script; (b) a trial session on a branch runs `npm run build` and `npm run check` and reports passes per engine against green-133; (c) this layer builds the tag workflow and the docs; (d) switch once the trial is green and the queue (L-378, L-389, L-377, 0.43.0) is released from here.
