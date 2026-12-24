---
name: add-component
description: Adds one new component (a ui-* tag) to the kit as a stack layer - a checklist naming every file it touches, routed to kit/CONTEXT.md's Author steps. Use for "add a <name> component" or "build ui-<name>". Not for a pattern, block, shell or token group (their own CONTEXT.md), changing an existing component, or choosing which component a page uses (kit/choices.ts).
---

# add-component

You are the orchestrator. The rules are `kit/CONTEXT.md` ("Author a component" and the rules under it); this is the list of files the stack layer touches, so its scope and the builder's brief name each.

## Before

1. Check the registry and the choices: `kit/components/registry.ts`, `kit/choices.ts`. A component that exists, or a need a pattern meets, is not a new component. A design nobody knows yet goes to the `planner` first.
2. A geometry number, a name the user has not confirmed, or an open question: ask, as a Q id in the register of `docs/STATE.md`.
3. `node scripts/stack.mjs add "<title>" --files <scope> --say "<the user's words>"` with the scope below, then `node scripts/stack.mjs start <L-n>`.

## The scope, `<id>` the tag without `ui-`

- `kit/components/<id>/`: `<id>.js` (the class on its base), `<id>.define.js`, `<id>.css`, `<id>.manifest.ts`, copied from the nearest folder `kit/CONTEXT.md` names.
- `kit/components/registry.ts`: its row.
- `kit/test/<id>.test.js`, listed in `kit/test/suite.js`; its CSS linked in `kit/test/index.html`.
- `kit/test/beforechange/` with `<id>.js`, when its `static agent` has a key.
- `kit/test/preupgrade/` with `<id>.js`, when the element adds a part before which a box moves (the Before the script rule).
- `demo/index.html`: an element of it (`demo/CONTEXT.md`); its icons in `demo/icons.js`.
- `scripts/check/tokens.mjs`: a row in `SURFACES` and `RELIEF_SURFACES`, when it paints a ground of its own (`kit/CONTEXT.md`, A new surface).
- `kit/choices.ts`: an option where it answers a choice, and the `avoid`s that send to it (`kit/CONTEXT.md`, the schema line of `scripts/CONTEXT.md`).
- `package.json` only if `sideEffects` would miss its define file.

## Brief and gate

1. Brief the `builder` with "A stack layer, to the builder" in `.claude/skills/build-loop/briefs.md`: SCOPE the list above, READ `kit/CONTEXT.md`, the base class's file in `kit/core/`, the nearest folder's manifest, the decisions it leans on; WHAT TO BUILD as behaviour.
2. The builder runs `npm run build`, `npm run check:static`, `npm run validate` on the manifest's examples, and `node scripts/check.mjs --only <id>`.
3. `node scripts/stack.mjs done <L-n> --only <names>`, the names `node scripts/touched.mjs --dry` prints; no batch (D237): the full check runs nightly.
4. A new interactive component is high risk: review it (`.claude/skills/review-cycle/SKILL.md`). Record it in `docs/STATE.md` with its picks, as not reviewed until then.
5. This layer changes a registry and often `kit/choices.ts`: it goes to the `context-engineer`, scoped to them (`.claude/skills/build-loop/briefs.md`, "A context audit"); a full sweep only at the user's word, once per version.
