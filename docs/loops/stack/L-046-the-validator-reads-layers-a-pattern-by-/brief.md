# L-046: The validator reads layers: a pattern by its element and class, inside blocks and shells; counter-examples where written

Status: record.

Why: stage 4b of `docs/loops/schema-stages/plan.md`, answered by the user on 2026-11-24, D55 (`docs/decisions.md`): "The markup validator recognises a pattern by its element and class and looks inside blocks and shells; a counter-example is checked where one is written and is not required of a pattern, block or shell." Today `scripts/validate.mjs` checks components only (it reads a pattern's selector in one place, the `title-outside-head` advice of L-035), and `docs/STATE.md` records that neither block manifest has a counter-example because "the validator does not look inside a block", and that `PatternManifest` has no `rules` or counter-examples. Not asked by the user in these words: the orchestrator's pick of the next decided stage under the standing goal.

Scope: `scripts/validate.mjs`; `kit/manifest.ts`; the manifests under `kit/patterns`, `kit/blocks`, `kit/shells` and, only where a layer's markup sits inside one, `kit/components`; `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/CLAUDE.md`, `kit/CLAUDE.md` and the layer guides; `site` and `demo` only if their markup now fails a real rule; `docs/loops/route-trial/tasks.json` if an answer it names moves. A file outside it: stop and report a plan defect.

## What to build

1. **Recognise a pattern.** The validator knows each pattern by its element and class (its manifest's selector, e.g. `dialog.dialog`, `table.index`), and checks what that pattern's manifest says about its children and attributes, as it does for a component's tag. A layer manifest may carry `rules` with the component rule shape (`kit/manifest.ts`), each held by the validator where the markup can show it.
2. **Look inside blocks and shells.** Markup inside a block's or a shell's element is validated like any page markup (the components and patterns in it), and the block's or shell's own `children` where it has them.
3. **Counter-examples where written** (D55: not required): a layer manifest may carry `counterExamples`, each failing for its rule alone, as a component's do; `check` runs them. Write one per new rule, so each rule is shown to bite; do not invent counter-examples for layers that gain no rule.
4. **What turns red.** Run the validator over every example in the repo (manifests, the site's specimens, the demo, the catalog's examples). Where existing markup now fails, decide per case: the markup is wrong (fix it, in scope) or the rule is (narrow it); list each case and the choice in `result.md`.
5. **Guides and records.** `kit/catalog.md` (generated) and the guides say the validator reads layers; `scripts/CLAUDE.md` names the new lines. Within the line budgets.

## Proof

- Every new rule has a counter-example that fails for it alone and an example that passes; every new check line has a fixture or mutation that fails first. Say which.
- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- `npm run validate` on a page with a wrong pattern (a hand-written file in the scratchpad) prints the rule's message; quote it.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, every new rule with its sentence (D53: they stand unless the user objects), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
