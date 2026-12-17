# L-487: The icons beside the kit (D231): setIconSource('module') reads @affine-ui/icons from the folder beside the kit's at its version (kit@X is icons@X) when no import map or bundler resolves @affine-ui/icons/, so a CDN page needs no import map line for it

Status: record.

Asked, in these words: "1. approved (Kim, 2026-12-16, on the follow-up: ui-icon finds @affine-ui/icons from its own address)"

Scope: `kit/components/icon`, `kit/test/icon.test.js`, `scripts/check/icon-csp.mjs`, `scripts/check/package-rules.mjs`, `scripts/check/packages.mjs`, `packages/icons/README.md`, `docs/decisions.md`, `docs/STATE.md`.
