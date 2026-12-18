# L-501: compose pages: a dropped connection in a rewritten file's route is fetched again, and a lasting one is a FAIL line, not a crash (PR 34's ECONNRESET)

Status: record.

Asked, in these words: "fix the two flaky tests (Kim's decision card, 2026-12-18): a dropped connection in the Compose page check"

Scope: `scripts/check/compose-pages.mjs`, `scripts/check/compose.mjs`, `scripts/test/compose-route.test.mjs`, `scripts/CONTEXT.md`.
