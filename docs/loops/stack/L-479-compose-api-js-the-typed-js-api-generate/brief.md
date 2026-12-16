# L-479: compose/api.js: the typed JS API, generated from compose/registry.json with nothing written by hand: createCompose({ world, caller }) and one function per command (reads under read), each spelling its arguments with spell() and returning exactly the Result its compose line returns, a refusal returned and not thrown; JSDoc types per command; an api surface in the policy; a Node test holds the row-function bijection (the Compose pure-function API spec, step 3)

Status: record.

Asked, in these words: "when I say "CLI" it is really analog for pure function API which would make using Claude Code agent, and MCP, or runtime JS have some level of functional parity when composing."

Scope: `scripts/build/compose-api.mjs`, `scripts/build/outputs.mjs`, `scripts/check/compose.mjs`, `scripts/check/packages.mjs`, `packages/compose`, `compose/`, `.gitignore`, `CLAUDE.md`.
After: L-478.
