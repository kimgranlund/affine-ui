# L-444: The loader links pattern stylesheets only when asked: startLoader(table, { patterns: true }) (Kim's pick on the card, 2026-12-16), so a page already running it keeps its own table.table and div.alert; the examples, the index.json page and the READMEs pass it, and the validator counts only such a start

Status: record.

Asked, in these words: "Kim chose 'Make patterns opt-in' on the card: Default off: startLoader(table, { patterns: true }) turns pattern loading on, so pages already running the loader see no change. The example pages and index.json page recipe pass it."

Scope: `kit/core/loader.js`, `kit/test/loader.test.js`, `scripts/validate.mjs`, `scripts/check/schema.mjs`, `scripts/check/examples.mjs`, `scripts/check/packages.mjs`, `scripts/check/browser.mjs`, `examples/plain-html/loader.html`, `examples/pages/app.html`, `examples/pages/dashboard.html`, `examples/pages/form.html`, `examples/pages/report.html`, `examples/pages/settings.html`, `README.md`, `packages/kit/README.md`, `kit/CLAUDE.md`, `llms.txt`.
