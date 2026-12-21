# L-302: The README command lines run in CI: the project holds esbuild as a reader's would (linked from the repo's), and npx runs with an empty npm cache, so a line cannot pass by this machine's cache; both workflows on actions/checkout@v5 and actions/setup-node@v5 (Node 20 deprecated)

Status: record.

Asked, in these words: "Fix and retag (the publish run failed on ENOTCACHED)"

Scope: `scripts/check.mjs`, `.github/workflows`.
