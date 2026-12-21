# L-047: The validator reads a template's content as a fragment; the built site and demo pages validate whole

Status: record.

Why: L-046 (`docs/loops/stack/L-046-the-validator-reads-layers-a-pattern-by-/result.md`) found that `npm run validate` on `site/dist/site.html` read as one document gives 8 errors, all inside `block-index`'s preview `<template>` elements: manifest examples read as page markup (unnamed `ui-input` and `ui-select`, a bare `ui-option`, a bare `ui-radio`). A template's content is inert and is a fragment, inserted elsewhere; `scripts/site-check.mjs` already validates specimens as fragments, and they pass. No check validates a built page whole, so this was found only by a probe. Root cause, not symptom: the validator does not know a template's content is not part of the document. Not asked by the user in these words: the orchestrator's pick under the standing goal.

Scope: `scripts/validate.mjs`, `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/site-check.mjs`, `scripts/CLAUDE.md`; `site`, `demo` and `kit/blocks/index` only if a page's own markup (outside templates) then fails a real rule. A file outside it: stop and report a plan defect.

## What to build

1. **Templates.** The validator validates each `<template>`'s content as a fragment, exactly as it validates a fragment passed to it (the same mode `site-check` uses for specimens), never as markup of the document around it: a rule that needs an ancestor (a name from a field, an option inside a list) reads the template's own content as its root. Say in `result.md` which rules depend on the mode and how.
2. **Whole pages.** A check line validates `site/dist/site.html` and `demo/dist/demo.html` (and `demo/shell.html`, `jig/dist/jig.html` if the validator can read them) as whole documents and fails on any error, printing the first ones. Advice is printed, not failed. If a page's own markup outside a template fails, fix the markup or narrow the rule, and list each case.
3. **Proof that it bites.** A fixture: a page with a wrong element inside a template fails as a fragment would (the template is still read, not skipped); a page with a correct example inside a template passes; and the whole-page line goes red on a mutation of the site's markup. Say which you ran.
4. `scripts/CLAUDE.md` names the new line, within the budget.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- `npm run validate site/dist/site.html` exit 0 (or the command that does it); quote its last line.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
