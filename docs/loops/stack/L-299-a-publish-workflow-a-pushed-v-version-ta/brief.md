# L-299: A publish workflow: a pushed v<version> tag publishes the three packages to npm in order, from a commit a green-<n> tag also names, with the version checked, a version already published skipped, provenance, and the user's NPM_TOKEN secret

Status: record.

Asked, in these words: "create a git workflow that automates publishing to NPM when new release tags are made. I will add npm keys as secret"

Scope: `.github/workflows/publish.yml`, `.claude/skills/publish`.
