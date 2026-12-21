# The route trial, sample 3 (D56)

Status: record.

Twenty-three fresh agents (Explore, sonnet), one for each task of `docs/loops/route-trial/tasks.json` that no sample had tried: 21 consumer and 2 author. Each was told to read the root `CLAUDE.md` alone and follow only its routes. Run on 2026-11-27 at 835ef34, while a builder worked on L-068 in the tree (`scripts/`, `site/copy.mjs`). The rows are in `record.json` beside this file. With this sample, every one of the 47 tasks has been tried once.

## Result

| Measure | Count |
|---|---|
| Wrote the right element, or named every file to change | 23 of 23 |
| Matched the key as written | 22 of 23 |

The one miss is over-the-page-1. Its agent wrote `ui-tooltip`, the right element, but opened no catalog entry or manifest: it read "follow only the routes" as forbidding the manifest, so it gave the tag with no attributes.

| Task | Decided by |
|---|---|
| All 21 consumer tasks | `kit/choices.ts` |
| author-jig | `jig/CONTEXT.md`, Author |
| author-claude | `.claude/CONTEXT.md`, Author |

## Reading

- **The root routes to a choice; it did not say a manifest comes next.** Six consumers said that `kit/choices.ts` gives only a tag. Several also said the manifest's path drops the `ui-` prefix, which they had to guess or grep. One consumer stopped at the tag.
  - Fixed with this record: the root's manifest line now says that `kit/choices.ts` names the tag, and then to read that tag's manifest at `kit/components/<id>/<id>.manifest.ts`, where `<id>` is the tag without `ui-`.
- **"The skill's table" named no file.** `.claude/CONTEXT.md`'s report-block line now names `skills/build-loop/SKILL.md`. author-claude guessed it right.
- **Said, not changed:**
  - `kit/catalog.md` is generated, so it is absent before a build. It holds no markup example, only the structure.
  - Three consumers wanted the question id of `kit/choices.ts` named in the root. A reader greps for the wording, which works.
  - author-jig asked who adds a constant that is new to `tokens/`. The root's "a constant changes in one place" answers it, but the jig guide does not point there.
  - The `rows` choice mentions levels, but `ui-grid`'s option sends nested rows on to `ui-treegrid` only through the next options.
  - A container's item define files (the tree's item, the radio group's radio) are in `kit/CONTEXT.md`, which most agents received from the harness rather than opened.

## Left

- No agent ran `npm run validate`.
- One model and one run a task.
- The harness loaded `kit/CONTEXT.md` into most agents' context unasked, so the trial over-states what a reader outside Claude Code finds.
- The two fixes are not yet tried by a fresh agent.
