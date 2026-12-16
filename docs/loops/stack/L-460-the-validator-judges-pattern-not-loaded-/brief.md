# L-460: The validator judges pattern-not-loaded only on what it can see: an inline style's @import and a preloaded style count as links; an inline script that imports a module or adds a link makes the page unjudged (PR 7 review note 1)

Status: record.

Asked, in these words: "Kim: proceed, manage and complete them all (the agent-affordances checklist, B19's notes)"

Scope: `scripts/validate.mjs`, `scripts/check/schema.mjs`, `kit/core/loader.js`.
