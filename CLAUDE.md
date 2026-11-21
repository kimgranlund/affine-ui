# Affine UI

A UI system in which every length is a line of the font size F of its scope: `S = 2F − 8`, `H = 4F − 26`. Nothing is rounded.
Three parts, one source of truth each: **tokens** (the system), **kit** (web components that read the tokens), **jig** (a live panel that tunes the tokens against the kit).

## Commands

```bash
npm run build          # regenerate tokens/tokens.css, kit/dist/, jig/dist/
npm run check          # everything: manifests, generated files, Node tests, browser tests, the jig
npm run check:static   # the same without a browser
npm run serve          # http://127.0.0.1:8080/demo/ and /jig/dist/jig.html (modules need a server)
```

Node 22.18 or later (it runs the `.ts` manifests directly). No framework, no runtime dependency.

## Before you say a change is done

1. `npm run build`
2. `npm run check` exits 0. Read the output: a `skip` line is a check that did not run.
3. Update `docs/STATE.md` if you finished, started or found something.

If `check` cannot run the browser part, say so in your report. Do not describe unverified work as verified.

## Where things are

Each folder has its own `CLAUDE.md` with how to use what is in it and how to change it. Read the one for the folder you are about to touch before editing.

| Folder | Holds | Entry |
|---|---|---|
| `tokens/` | The system: constants and derived tokens, one folder per group | `tokens/CLAUDE.md` |
| `kit/` | `core/` (signals, templates, context, base classes) and `components/` | `kit/CLAUDE.md` |
| `jig/` | The tuning panel, as a source file and a build | `jig/CLAUDE.md` |
| `demo/` | A page that uses the kit as an app would | `demo/CLAUDE.md` |
| `scripts/` | build, check, serve | `scripts/CLAUDE.md` |
| `docs/` | `STATE.md` (where work stands), `model.md` (the geometry), `decisions.md` (why) | — |

To find what exists, read a registry, not the folders:

- `tokens/registry.ts`: every token group. Each group has `<id>/<id>.manifest.ts`.
- `kit/components/registry.ts`: every component. Each has `<id>/<id>.manifest.ts`.

A manifest is the contract. To use a component or a token, read its manifest, not its source.

## Rules that always apply

- **Never edit a generated file**: `tokens/tokens.css`, `kit/dist/**`, `jig/dist/**`. Edit the source and run `npm run build`.
- **No length literals in a component.** Read derived tokens (`--control-height`, `--slot`, `--margin`, …). `check` fails on any `px` value above 2.
- **A constant changes in one place**: its group stylesheet in `tokens/<group>/`, and the `default` in that group's manifest, together.
- **Manifest and source change together.** `check` compares them: props, defaults, tokens, tag.
- **Add to the registry** when you add a component or a token group.
- **Do not round.** A fractional pixel means a constant is wrong, not that a `round()` is missing. See `docs/model.md`.
- Plain ES modules with JSDoc types. No TypeScript outside the manifests, no build step for the kit itself.

## Current state

@docs/STATE.md

## When compacting

Keep: the task in hand, which files you changed, the last `npm run check` result, and any open question for the user. The rules above reload from this file.
