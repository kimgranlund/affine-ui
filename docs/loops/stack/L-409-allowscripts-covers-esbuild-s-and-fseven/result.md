# L-409: allowScripts for the install scripts

Status: done (2026-12-14, cloud session).

`npm ci` warned that esbuild's postinstall was "not yet covered by allowScripts" (L-055). npm 11 reads an `allowScripts` field in the root `package.json` as advisory and prints the packages it does not cover; npm's docs say a future release blocks them (https://docs.npmjs.com/cli/v11/commands/npm-approve-scripts/).

- `package.json` gains `"allowScripts": { "esbuild@0.27.7": true, "fsevents@2.3.3": true }`, pinned, npm's default form. esbuild's postinstall puts its binary in place (the bundler of the check and the examples). fsevents is an optional macOS dependency of the examples' tools; its `install` runs today on macOS, so it is kept allowed rather than changed. Before: `npx npm@11 approve-scripts --allow-scripts-pending` (npm 11.21.3) listed `esbuild@0.27.7 (postinstall: node install.js)`; after: "No packages with unreviewed install scripts." (Linux, where fsevents is not installed.)
- A packages line (`allowScriptsProblems` in `scripts/check/package-rules.mjs`): every lock entry with `hasInstallScript` has its `<name>@<version>` entry, every entry names such a lock entry, values are booleans. So a bumped esbuild fails the check until its entry is reviewed. Fixtures: none, a package left out, a bumped version, a stale entry, a non-boolean (each refused; one passing set). Red without the field (both packages named); the fixture line red with the stale-entry branch removed.
- Not covered: the package's own `prepare`, which runs on a consumer's install from git; that is the consumer's allowlist, not this one.
