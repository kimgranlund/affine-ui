# L-467: The review of L-460 to L-466 (Fable): pattern-not-loaded reads a loader start as patterns-off only where the parse proves it (no options, or an object literal with no patterns key or a false one) and leaves every other spelling unjudged; a page's own components/ or core/ module is not a kit file; @import with no space and a minified import are read; the message says { patterns: true }; the catalog's llms.txt says npx -p; README step 1 says from the release after 0.45.0; the llms.txt fixtures print on their own line

Status: record.

Asked, in these words: "The Fable review of 14a038a..d76e61c: blocking finding 1 and notes 2 to 10"

Scope: `scripts/validate.mjs`, `scripts/check/schema.mjs`, `scripts/check/examples.mjs`, `scripts/build/packages.mjs`, `README.md`, `llms.txt`, `docs/STATE.md`.
