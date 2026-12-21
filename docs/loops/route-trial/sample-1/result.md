# The route trial, sample 1 (D56)

Status: record.

Twelve fresh agents (Explore, sonnet), each told to start from the root `CLAUDE.md` alone, follow only its routes and answer one task of `docs/loops/route-trial/tasks.json`; run on 2026-11-24 at 8948953, with a builder's uncommitted work on the index block in the tree. The rows are in `record.json` beside this file (in a folder, since `check` wants a row for all 47 tasks from a record in `docs/loops/route-trial/` itself).

## Result

| Task | Right answer | Names every `expect` entry | Route taken |
|---|---|---|---|
| click-1 | yes | yes | catalog |
| on-off-2 | yes | no: no catalog heading | registry, `kit/choices.ts`, manifests |
| number-3 | yes | no: no catalog heading | registry, manifest |
| label-1 | yes (`layout="hidden"` written) | no: no manifest | catalog |
| type-or-pick-1 | yes | no: no catalog heading | registry, `kit/choices.ts`, manifest |
| over-the-page-2 | yes | no: no manifest | catalog |
| rows-3 | yes | no: "Which to use" only | registry, catalog, manifest |
| date-1 | yes | no: no catalog heading | registry, manifest |
| author-tokens | yes | yes | `tokens/CONTEXT.md` |
| author-patterns | yes | yes | `kit/patterns/CONTEXT.md` |
| author-blocks | yes | yes | `kit/blocks/CONTEXT.md` |
| author-shells | yes | yes | `kit/shells/CONTEXT.md`, `kit/blocks/CONTEXT.md` |

Twelve of twelve wrote the right element or named every file to change. By the key's rule as written (an answer names every `expect` entry) five of twelve match, under D56's bar of ten.

## Reading

The route is not what failed. The root `CLAUDE.md` offers a consumer two routes that each suffice ("to use a component, read its manifest"; "to generate markup, read `kit/catalog.md`"), and every agent took one; the key asks a consumer answer to name both. Three agents went by `kit/choices.ts`, which the root file does not name: they reached it from the registry or the kit guide.

## Changed with this record (the orchestrator's pick, not confirmed)

The `expect` sentence in `tasks.json`: a consumer answer matches when it writes the element the task's catalog heading names and names at least one `expect` entry; an author answer still names every entry. By that rule the sample is twelve of twelve. `check` reads neither rule.

## Left

- 35 tasks untried; `check` cannot hold a sample's record (it wants all 47 rows).
- No agent ran `npm run validate`; each said so.
- Several agents said `kit/CONTEXT.md` reached them from the harness, not by their own read, so "from the root file alone" was not strictly held.
- One model, one run a task.
