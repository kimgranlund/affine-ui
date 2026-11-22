# Reviewer probes

Scratch scripts the build-loop's reviewers wrote while reviewing the "no native controls" goal (November 2026). They are kept unedited as raw material for tests. `npm run check` does not run them, and they are not maintained.

- They were written to run from a review worktree and a session scratch folder, so the paths inside them are stale. Read one for its scenarios, not to run it as it is.
- Many compare a built bundle of one commit with another's. Those bundles are not kept here.
- What each review found is in `docs/STATE.md` under "Known gaps".

| Folder | Review of | Look here for |
|---|---|---|
| `revc/`, `reve/` | `ui-select`'s value, early rounds | value scenarios: write, pick, reset, options arriving |
| `revg/` | `ui-select` | `probe3.mjs`: the kit as a classic script in `<head>`, markup parsed after it |
| `lastrev-s9/` | `ui-select` | `extra.mjs`: the value attribute followed by a rebuilt list in one task |
| `rev-s9-5/` | `ui-select` | `new.mjs`: an `await` between attribute and rebuild; a select out of the document |
| `rev-s9-6/` | `ui-select` | `p6.mjs`, `p7.mjs`: a detached or never-connected select |
| `lastrev-s7/` | `ui-slider` | disabling during a drag, by property, attribute and fieldset |
| `review-h/`, `lastrev-s6/` | `scripts/check.mjs` | making a page hang before or after load, and what the check then prints |
