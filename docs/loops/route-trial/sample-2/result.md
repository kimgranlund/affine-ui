# The route trial, sample 2 (D56)

Status: record.

Twelve fresh agents (Explore, sonnet), each told to read the root `CLAUDE.md` alone and follow only its routes, one untried task of `docs/loops/route-trial/tasks.json` each: eight consumer (two of them patterns, which the catalog has held since L-045) and four author. Run on 2026-11-25 at 5f66e52, with a builder's uncommitted work on four token groups in the tree. The rows are in `record.json` beside this file.

## Result

Twelve of twelve wrote the right element or named every file to change, and each matches the key as it stands (sample 1's rule): over D56's bar of ten, so the trial may widen to the 23 tasks still untried.

| Task | Decided by |
|---|---|
| over-the-page-4, rows-1, few-in-view-2, icon-words-2, date-2, menu-or-select-1, list-in-view-1 | `kit/choices.ts` |
| sections-2 | `kit/catalog.md`, "Which to use" |
| author-kit | `kit/CONTEXT.md`, Author a component |
| author-site, author-scripts, author-demo | the folder's `CLAUDE.md`, Author |

## Reading

The answers are right; two routes were found by luck:

- **`kit/choices.ts` was named nowhere a consumer starts.** Seven of eight consumers decided by it, and every one reached it through a single line of `kit/CONTEXT.md`'s folder tree; the root said "read a registry", and a registry lists names with nothing to choose by. Fixed with this record: the root's manifest line now says to read `kit/choices.ts` (also the head of `kit/catalog.md`) to choose between elements.
- **A new component's demo element** is required by `check` but was not in `kit/CONTEXT.md`'s steps; author-kit found it in `docs/STATE.md`. Fixed: step 4 names it.

Also said, not changed: a dialog or a table is a pattern, which a consumer looking in the component registry does not find (`kit/choices.ts` covers it); the button manifest names no route to a description (the tooltip); `status: "experimental"` is not explained to a consumer; a container's item define files are listed for four containers only (`ui-toggle-group` needs `ui-button`'s, `ui-accordion` `ui-disclosure`'s).

## Left

- 23 tasks untried. No agent ran `npm run validate`. One model, one run a task. The two fixes are not yet tried by a fresh agent.
