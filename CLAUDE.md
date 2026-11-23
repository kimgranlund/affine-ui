# Affine UI

A UI system in which every length is a line of the font size F of its scope: `S = 2F − 8`, `H = 4F − 26`. Nothing is rounded.
Two principles (D27 in `docs/decisions.md`): the codebase is the context, and the design system is derived mathematically; a value that is not derived is an input, named once with its reason.
Three parts, one source of truth each: **tokens** (the system), **kit** (light-DOM web components that read the tokens, one CSS file each), **jig** (a live panel that tunes the tokens against the kit).

## Commands

```bash
npm run build          # regenerate tokens/tokens.*.css, jig/dist/, demo/dist/
npm run check          # everything: manifests, generated files, Node tests, browser tests, the jig
npm run check:static   # the same without a browser
npm run serve          # http://127.0.0.1:8080/demo/ and /jig/dist/jig.html (modules need a server)
```

Node 22.18 or later (it runs the `.ts` manifests directly). No framework and no runtime dependency in the code; `ui-icon` loads icon files from a CDN at run time (decision D21).

## Before you say a change is done

1. `npm run build`
2. `npm run check` exits 0. Read the output: a `skip` line is a check that did not run, a `stale` line a published page behind its source (`docs/registry.ts`).
3. Update `docs/STATE.md` if you finished, started or found something. A question for the user is open only in its "Open decisions" register, by id; a new document goes in `docs/registry.ts` with a status.

If `check` cannot run the browser part, say so in your report. Do not describe unverified work as verified.

## Where things are

Each folder has its own `CLAUDE.md` with how to use what is in it and how to change it. Read the one for the folder you are about to touch before editing.

| Folder | Holds | Entry |
|---|---|---|
| `tokens/` | The system: constants and derived tokens, one folder per group | `tokens/CLAUDE.md` |
| `kit/` | `core/` (signals, templates, context, base classes) and `components/` (a class, a CSS file and a manifest each), and `recipes/`, `blocks/`, `shells/` (the layers above) | `kit/CLAUDE.md` |
| `jig/` | The tuning panel, as a source file and a build | `jig/CLAUDE.md` |
| `demo/` | A page that uses the kit as an app would | `demo/CLAUDE.md` |
| `scripts/` | build, check, serve | `scripts/CLAUDE.md` |
| `.claude/` | Three agents (planner, builder, reviewer) and the `build-loop` skill that runs them as a graph | `.claude/CLAUDE.md` |
| `docs/` | `STATE.md` (where work stands), `model.md` (the geometry), `decisions.md` (why), `loops/` (each loop run's plan, log and probes), `registry.ts` (every document's status, every published page's kind), `agent-bridge.md`, `lineage.md` and `page-structure.md` (records to act on) | `docs/loops/README.md` |

To find what exists, read a registry, not the folders:

- `tokens/registry.ts`: every token group. Each group has `<id>/<id>.manifest.ts`.
- `kit/components/registry.ts`: every component. Each has `<id>/<id>.manifest.ts`.

A manifest is the contract. To use a component or a token, read its manifest, not its source. To generate markup, read `kit/catalog.md` and check it with `npm run validate`.

## Rules that always apply

- **Never edit a generated file**: `tokens/tokens.*.css`, `kit/catalog.json`, `kit/catalog.md`, `jig/dist/**`, `demo/dist/**`. Edit the source and run `npm run build`.
- **No shadow roots.** A component is a light-DOM element styled by the CSS file beside it; see `kit/CLAUDE.md`.
- **No length literals in a component, except a token's fallback in `em` (its value at F = 16) and a listed property's default.** Read derived tokens (`--control-height`, `--slot`, `--margin`, …). `check` fails on any `px` value above 2 and on any other `em`.
- **A constant changes in one place**: its group stylesheet in `tokens/<group>/`, and the `default` in that group's manifest, together.
- **Manifest, class and stylesheet change together.** `check` compares them: props, defaults, tokens, tag.
- **Add to the registry** when you add a component, a recipe, a block, a shell or a token group.
- **Do not round.** A fractional pixel means a constant is wrong, not that a `round()` is missing. A fallback is an exact ratio, never truncated digits. See `docs/model.md`.
- Plain ES modules with JSDoc types. No TypeScript outside the manifests, no build step for the kit itself.
- **Record a decision of the user's by committing it.** A change that only records it in `docs/` may be committed without asking: add files by path and say so in the report.

## Learning

These files are the repo's only memory; git holds the history. Write a learning down only when all four hold:

1. **It cost something:** a failed check, a blocking review finding, a hit cap, or a correction from the user.
2. **A fresh agent would repeat it:** no entry file says it, and no manifest or check message would have told it in time.
3. **It is about a kind of work, not this task:** it reads without the incident.
4. **It changes an action:** one line, "when X, do Y, because Z".

- **Where:** the narrowest file every affected agent reads, where the cause is defined, not where it showed. A folder's `CLAUDE.md` first (Consume or Author), an agent file for how a role works, this file last and then only as a pointer.
- **Not learnings:** where work stands (`docs/STATE.md`), an open decision (ask the user), anything the code or a check now prevents.
- **Budget:** 60 non-blank lines per entry file, 70 words per line; `npm run check` fails past either. Sharpen an existing line before adding one; at the budget, delete or merge one first. Delete a line when a check enforces it, when what it names is gone, or when you follow it and find it wrong.
- **When:** once, at the end of a session, with the `docs/STATE.md` update, and at most one line; the commit message says what happened. Most sessions add none. In the build-loop only the orchestrator writes.

## Current state

@docs/STATE.md

## When compacting

Keep: the task in hand, which files you changed, the last `npm run check` result, and any open question for the user. The rules above reload from this file.
