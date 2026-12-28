# .claude/

How Claude Code works in this repo: the main session's agent, four subagents, a skill that runs goals as lanes through a merge queue, four skills that route the orchestrator's recurring work, and the settings.

```
agents/orchestrator.md       the main session (settings.json "agent"): routes each request, merges, keeps the records
agents/planner.md            read-only: a goal into steps, each with a contract and a proof
agents/builder.md            builds one step or a mechanical lane, runs the build and the check
agents/reviewer.md           read-only: reviews merged work against the plan
agents/context-engineer.md   read-only: audits entry files, routes and instructions on evidence, at most ten findings a run
skills/build-loop/SKILL.md   the loop: lanes that share no file, a merge queue, review by risk
skills/build-loop/briefs.md  what the orchestrator sends each agent, and the user
skills/review-cycle/SKILL.md a stack layer's review: the reviewer, the verdict, a fix stack layer, its batch, the push
skills/publish/SKILL.md      pages and npm packages from a green batch's copy, at the user's word
skills/add-component/SKILL.md a new component as a stack layer: every file it touches
skills/chat-server/SKILL.md  the public chat's server: set up, checked, changed or turned off, with the Cloudflare connector and gh
rules/<topic>.md             what to drive before a fix is done, loaded by `paths:` globs when a matching file is read
settings.json                the main agent; commands allowed without a prompt; edits to every file the build writes denied
launch.json                  the dev server for the preview pane (npm run serve)
```
