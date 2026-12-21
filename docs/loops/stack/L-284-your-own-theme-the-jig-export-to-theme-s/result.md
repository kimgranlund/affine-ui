# L-284 result

Status: record.

## What changed
- `scripts/theme.mjs` (new): the elevation casts, `themeCss`, `themeFaces`, `themeFromChangeSet` moved out of `lib.mjs` (which re-exports each name and keeps `themes = THEMES` through a wrapper), plus the bin's rules `themeFromSet`, `themeFromSetCss`, `themeCli`. `themeCss` gained an optional `origin` (the header's first sentence); every other byte is as before. Dumps of every theme file and of `themeFromChangeSet` on an Affine, a named and a "from equals to" set were identical before and after the move.
- `scripts/lib.mjs`: `themeBinText` bundles the bin with esbuild (shebang, the token groups as data, `themeProblems` from `token-schema.mjs`); `themeInputs` and `themeInputsTable` (the README's table, by probing `themeProblems`); `THEME_BIN`; `bin/theme.mjs` is a generated row of the tokens package; `packageSetProblems` allows that one script.
- `packages/tokens/package.json`: `bin` `affine-ui-theme`, `files` gains `bin`, description. `README.md`: "Your own theme" (the call, the change set's shape, the refusals, the jig noted as coming once it is public) and the generated table (`__THEME_INPUTS__`, 113 inputs).
- `scripts/check/packages.mjs`: expected set, `GEN`, clean set and fixtures for the new bin; two new lines (bin equals the repo's path and its edited-data copy refuses; 16 refusals and the sound twin; README table equals what the bin accepts).

## Proof
- Both new lines red with a break in a snapshot (the version check removed; `themeInputs` accepting every constant). The static check on the copy: 596 passes.
- Scratch `npm pack` and `npm install ./tarball` outside the repo: `node_modules/.bin/affine-ui-theme set.json --id mine` wrote the CSS (exit 0); no `--id` and a set for 0.1.0 each exit 1 with a sentence.

## Picks, not confirmed
- A set made under a theme other than Affine is refused (the bin writes changes over Affine's values); supporting it needs the base theme's selector and elevation, an open question.
- `--id` also names `data-affine-theme`; name is the id and the sentence fixed. A change with no `from` is refused. Output goes to the standard output; the file is linked after the token files.
- `base.version` only (not `sha256`). The bin is 52 KB (it carries `themeProblems`).
