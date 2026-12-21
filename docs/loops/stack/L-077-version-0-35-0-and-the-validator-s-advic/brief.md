# L-077: Version 0.35.0, and the validator's advice for an option's label part

Status: record.

Why: the user said "complete all the mentioned tasks" (2026-11-27) over a list that named two things:
- the breaking changes since 0.34.0, which need a news entry with the next version bump (D71: one bump when all are in);
- L-074's plan defect: no validator rule refuses an option with an end part whose label is bare text.

## What to build

1. **The bump to 0.35.0.** Change `package.json`'s version, and add a `news` entry in `site/news.mjs`: one sentence naming every breaking change since 0.34.0, each with its layer.
   - Take the changes from `site/news.mjs`'s "next" comment and from each `result.md` of L-067 to L-076 under `docs/loops/stack/`. Among them: block-command's new markup and properties (L-069, L-074); the embedded combobox; hover moving a palette row; the option's `end` and `label` parts; `--pattern-table-caret-fg` and the table's new properties (L-071); the empty media size (L-070); the theme files' faces (L-067); the Physical sheen (L-075).
   - Replace the "next" comment with the 0.35.0 line and its sources, as the other versions have.
   - Find every other place the version is written, update it, and list each one: the demo's "Recent builds" card holds a literal version, and `package-lock.json` holds one too (change only the version fields; do not reinstall).
   - Do not change anything else in the kit.
2. **A validator rule.** An option that holds an end part and also holds bare text outside a `label` part gets advice (not an error): "write the label in `span[data-part="label"]` so it ends in an ellipsis". Pick the rule id and say it.
   - Add it to `scripts/validate.mjs`'s RULES, to the option manifest's `rules`, with a counter-example that fails for it alone, and with fixtures in `scripts/check.mjs` as the other rules have.
   - Check that every example in the repo still passes.

Scope:
- `package.json`, `package-lock.json`
- `site/news.mjs`
- `demo/index.html`
- `scripts/validate.mjs`, `scripts/check.mjs`
- `kit/components/option/option.manifest.ts`

A file outside this scope is a plan defect: stop and report it.

## How to finish

Run:
- `npm run build`
- `npm run check:static`
- `node scripts/check.mjs --only option,pages,site`

If WebKit fails at once saying the macOS session is locked, report it.

## Rules

- Follow the root `CLAUDE.md` and `scripts/CLAUDE.md`.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Any server you start uses neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.

Write `result.md` beside this brief.
