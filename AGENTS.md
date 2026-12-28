# Affine UI

A UI system in which every length is a line of the font size F of its scope: `S = 2F − 8`, `H = 4F − 26`. Nothing is rounded.
Two principles (D27 in `docs/decisions.md`): the codebase is the context, and the design system is derived mathematically; a value that is not derived is an input, named once with its reason.
Five parts, one source of truth each: **tokens** (the system), **kit** (light-DOM web components that read the tokens, one CSS file each, and the patterns, blocks and shells above them), **jig** (a live panel that tunes the tokens against the kit), **site** (Affine's own pages, generated from the registries), **compose** (a command kernel: a design as a document, changed one line at a time, D207).

## Commands

```bash
npm run build          # regenerate tokens/tokens.*.css, kit/catalog.*, jig/dist/, demo/dist/, site/dist/, docs/dist/, dist/packages/
npm run check          # everything: manifests, generated files, Node tests, browser tests in three engines, the jig, the site
npm run check:static   # the same without a browser
npm run serve          # http://127.0.0.1:8080/ is the site, live from the source; /demo/, /jig/dist/jig.html (modules need a server)
```

Node 22.18 or later (it runs the `.ts` manifests directly). No framework and no runtime dependency in the code; `ui-icon` loads icon files from a CDN at run time (decision D21).

## Before you say a change is done

1. `npm run build`
2. `node scripts/touched.mjs` exits 0: the static check and the tests of what you touched (a shared kit module: its importers'), in three engines, or the full check for a file no name covers (`tokens/`, the harness). No batch per pull request; the full check runs nightly on main (D237). A `skip` line is a check that did not run, a `stale` line a published page behind its source (`docs/registry.ts`).
3. Quick and Standard work: the commit message is the record (asked, scope, what ran; D238). Deep work, or anything left open: update `docs/STATE.md` (write there; only its digest, `docs/STATE.digest.md`, loads by itself, and `stack.mjs` rewrites it). A question for the user is open only in its "Open decisions" register, by id; a new document goes in `docs/registry.ts` with a status.

## Where things are

Only the root holds `AGENTS.md` and `CLAUDE.md` (D230). A folder with its own rules holds `INDEX.md` (what is in it) and `CONTEXT.md` (how to use and change it: Consume, Author).
**Nothing loads them by itself: before editing a file in a folder below, read its `CONTEXT.md`, and each one above it in this table**; read `INDEX.md` to find a file there. `check` fails on a folder `CLAUDE.md` or `AGENTS.md`, and on a `CONTEXT.md` this table does not route.

| Folder | Holds | Index | Context |
|---|---|---|---|
| `tokens/` | The system: constants and derived tokens, one folder per group; `themes/`, named sets of its inputs (D75) | `tokens/INDEX.md` | `tokens/CONTEXT.md` |
| `kit/` | `core/` (signals, templates, base classes, shared behaviour) and `components/` (a class, a CSS file and a manifest each) | `kit/INDEX.md` | `kit/CONTEXT.md` |
| `kit/patterns/` | Markup and CSS on a native element (a kit layer above components) | `kit/patterns/INDEX.md` | `kit/patterns/CONTEXT.md` |
| `kit/blocks/` | Elements that compose components | `kit/blocks/INDEX.md` | `kit/blocks/CONTEXT.md` |
| `kit/shells/` | The frame of a page | `kit/shells/INDEX.md` | `kit/shells/CONTEXT.md` |
| `jig/` | The tuning panel, as a source file and a build | `jig/INDEX.md` | `jig/CONTEXT.md` |
| `demo/` | A page that uses the kit as an app would, and a page for the App Shell | `demo/INDEX.md` | `demo/CONTEXT.md` |
| `compose/` | The command kernel: a document of screens and states, its commands, and the doors (CLI, MCP) that run them | `compose/INDEX.md` | `compose/CONTEXT.md` |
| `site/` | Affine's own site: one generated file, a page per registry entry | `site/INDEX.md` | `site/CONTEXT.md` |
| `artifacts/` | The bytes of every claude.ai page the repo publishes, one folder per `docs/registry.ts` row: the publish source (D213) | `artifacts/INDEX.md` | `artifacts/CONTEXT.md` |
| `prototypes/` | Trials of an idea on the kit, before it is decided: a page and a registry entry each, never part of the system; nothing points in, so the folder can move | `prototypes/INDEX.md` | `prototypes/CONTEXT.md` |
| `scripts/` | build, check (with the site's lines), serve, validate, and the build-loop's bookkeeping | `scripts/INDEX.md` | `scripts/CONTEXT.md` |
| `.claude/` | The main session's agent (orchestrator), four subagents (planner, builder, reviewer, context-engineer) and the skills `build-loop` (goals as lanes, merged one gate at a time), `review-cycle`, `publish`, `add-component` and `chat-server` | `.claude/INDEX.md` | `.claude/CONTEXT.md` |
| `.github/` | The workflows, the PR template and the lane gate that merges `main` by pull request (D226) | `.github/INDEX.md` | `.github/CONTEXT.md` |

`examples/` (one complete page or file per way in, each held equal to its block in `README.md`; `pages/`, whole pages by kind) is routed by `README.md`; `docs/` (`STATE.md` where work stands, `model.md` the geometry, `decisions.md` why, `code-rubric.md` and `language-rubric.md`, `loops/` each run's record, `registry.ts` every document's status, `lineage.md`) by `docs/loops/README.md`.

To find what exists, read a registry, not the folders:

- `tokens/registry.ts`, `kit/components/registry.ts`, `kit/patterns/registry.ts`, `kit/blocks/registry.ts`, `kit/shells/registry.ts`: every token group, component, pattern, block and shell. Each has `<id>/<id>.manifest.ts`.

A manifest is the contract. To choose between elements, read `kit/choices.ts` (also the head of `kit/catalog.md`): it names a tag; then read that tag's manifest, `kit/components/<id>/<id>.manifest.ts` with `<id>` the tag without `ui-`, not its source. To generate markup, read `kit/catalog.md` and check it with `npm run validate`.

## Rules that always apply

- **Never edit a generated file**: `tokens/tokens.*.css`, `kit/catalog.json`, `kit/catalog.md`, `jig/dist/**`, `demo/dist/**`, `site/dist/**`, `docs/dist/**` (the Roadmap and Agent System pages), `compose/registry.json`, `compose/api.js`, `tokens/*.data.js`, `dist/**` (the npm packages). None is in git (D63): a clone runs `npm run build` (`check` and `serve` build first). Edit the source and build.
- **No shadow roots, no barrels.** A component is a light-DOM element styled by the CSS file beside it (`kit/CONTEXT.md`); importing its class registers nothing, its `.define.js` registers its tag, and a page loads what it uses (tree-shakeable, D23).
- **No length literals in a component, except a token's fallback in `em` (its value at F = 16) and a listed property's default.** Read derived tokens (`--control-height`, `--control-slot`, `--control-margin`, …). `check` fails on any `px` value above 2 and on any other `em`.
- **A constant changes in one place**: its group stylesheet in `tokens/<group>/`, and the `default` in that group's manifest, together.
- **Manifest, class and stylesheet change together** (`check` compares props, defaults, tokens, tag), and **a new component, pattern, block, shell or token group is added to its registry**.
- **One meaning per word** (`docs/vocabulary.json`, D80): "level" is a container level, "tier" a space tier, and "layer" always takes its compound (token, kit, cascade, top, dismiss, shadow, stack). `check` holds what it can find.
- **Do not round.** A fractional pixel means a constant is wrong, not that a `round()` is missing. A fallback is an exact ratio, never truncated digits. Two named exceptions: popup widths take whole steps of a token (D75), and a shadow, paint that moves no box, may be fractional (D82). See `docs/model.md`.
- Plain ES modules with JSDoc types. No TypeScript outside the manifests, no build step for the kit itself.
- **Record a decision of the user's by committing it:** a row in `docs/decisions.md`, its form in that file's head. A change that only records it in `docs/` may be committed without asking: add files by path and say so in the report.
- **Cloud session** (`CLAUDE_CODE_REMOTE` is `true`): first confirm `node_modules` and the three engines launch; else run `bash scripts/cloud-setup.sh` and report what fails. You are the orchestrator: read `.claude/agents/orchestrator.md`. The rest is in `.claude/CONTEXT.md`, "Cloud sessions".

## Learning

These files are the repo's only memory; git holds the history. Write a learning down only when all four hold:

1. **It cost something:** a failed check, a blocking review finding, a hit cap, or a correction from the user.
2. **A fresh agent would repeat it:** no entry file says it, and no manifest or check message would have told it in time.
3. **It is about a kind of work, not this task:** it reads without the incident.
4. **It changes an action:** one line, "when X, do Y, because Z".

- **Where:** the narrowest file every affected agent reads, where the cause is defined. What to drive before a kind of fix is done: a `.claude/rules/` file whose `paths:` name that code. Else a folder's `CONTEXT.md` (Consume or Author), an agent file for how a role works, this file last, as a pointer. A folder gaining rules gets both files and a row above.
- **Not learnings:** where work stands (`docs/STATE.md`), an open decision (ask the user), anything the code or a check now prevents, an operating fact (`.claude/CONTEXT.md`, "Facts").
- **Budget:** 60 non-blank lines per entry file, 70 words per line; `npm run check` fails past either. Sharpen an existing line before adding one; at the budget, delete or merge one first. Delete a line when a check enforces it, when what it names is gone, or when you follow it and find it wrong.
- **When:** once, at the end of a session, with the `docs/STATE.md` update, and at most one line; the commit message says what happened. Most sessions add none. In the build-loop only the orchestrator writes.
