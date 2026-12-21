# L-018: One index, the catalog projected from it (schema 5a): result

Status: record.

## Built

- `scripts/lib.mjs`: `indexFrom({ tokens, components, patterns, blocks, shells, private })` and `index()` return `{ items }`: token groups, components, patterns, then each block and shell after its private components, in registry order (86 items today: 10 tokens, 45 components, 23 patterns, 5 blocks, 1 shell, 2 private). An item is `{ key, layer, owner, id, name, summary, status, load, m }`. `catalog()` takes its components from `index()`, and `catalogFrom` from `index` when given one; a fixture that passes `components` alone is indexed through `indexFrom({ components })`, so every route goes through the index. A component's `load` in the catalog is the item's. `elementsFrom` and `patternItemsFrom` are unchanged; `indexFrom` builds on them. `tokenKind(id)` is now shared by `tokenFile` and the index. Nothing new is written to disk.
- `scripts/check.mjs`, in the generated section after the catalog lines: "the index lists every registry entry once, in registry order (86 entries: …)", against `registryList`, a second derivation from the registries check read itself (`layerData` and `groups`), which never reads the index. `indexProblems` has six rules: missing, extra, duplicate, order (only when no other rule fired), layer (layer and owner) and pattern-key. "the index fixtures …" line holds seven fixtures, each of which must be caught by its own rule: an entry (the last pattern) dropped from the index, the derivation untouched (missing); the last block dropped from the derivation, the index untouched (extra); the private components relabelled `components` in the index only (layer); a block given `ui-button`'s tag in the index only, built by `indexFrom` from registries with the clash, against the real derivation (duplicate); the same clash in the derivation only, the real index untouched (missing); `pattern-dialog` keyed `dialog` in the index only (pattern-key); two components swapped in the index only (order).
- `scripts/CLAUDE.md`: the `lib.mjs` line names the index; the schema item has a continuation line with L-016's sentence and the index line (57 of 60 lines).

## Proof

- Byte for byte: `npm run build` before the edits left `git status --short` clean (but `?? .env.example`, the orchestrator's `docs/loops/stack/queue.json` and the L-018 and L-019 folders). After, `npm run build` and `git diff --stat -- kit/catalog.json kit/catalog.md site/dist demo/dist jig/dist tokens` printed nothing; "kit/catalog.json is current" and "kit/catalog.md is current" pass.
- Red first: each rule branch turned off in turn (`if (0)` before its push), `check --static` printed the fixtures line FAIL naming that fixture alone: missing, extra, duplicate, layer, pattern-key, order, six of six; after the clash fixture was split so neither side is mutated with the other, the duplicate branch off again: FAIL naming the clash fixture. Restored, `cmp` with the copy equal.
- The real mutation: `indexFrom` over `ps.slice(0, -1)`: "FAIL the index lists every registry entry once … (85 entries …) the index lacks pattern-preview". The order fixture also failed then, since `order` fires only when nothing else does and the real index was already wrong. Restored; `cmp` equal and `git diff scripts/lib.mjs` holds no `slice(0, -1)`.
- The full check after the last code edit (`npm run build`, generated diff empty, `check --static`, then `npm run check`): exit 0, "all checks passed", 6,635 passes counted from the output (397 static, Chromium 2,080, Firefox 2,079, WebKit 2,079), 0 FAIL, 0 skip, 0 stale.

## Picks (not confirmed)

- `owner` of a private item is its owner's tag (`block-trigger`, `shell-app`), the owner's index key, where `elementsFrom` writes `blocks/trigger`.
- A pattern's `name` is its `selector` (`dialog.dialog`); a group's is its `title`.
- A token group's `load.css` is the generated file a page links (`tokens/tokens.geometry.css`, `tokens.color.css`, `tokens.motion.css`), not its source stylesheets; every `load.css` is an array.
- A pattern's `load.script` is present only when the manifest names one; a block's, shell's and private component's `load` is `{ css, define }`, as for a component.
- `catalogFrom` accepts `index`, falling back to `indexFrom({ components })` so site-check's and check's fixture calls stay as they were.
- Rule names: missing, extra, duplicate, order, layer, pattern-key; helper names `registryList`, `indexProblems`, `tokenKind`.
- The check lines sit in the generated section beside the catalog lines; `scripts/CLAUDE.md` describes them under item 3 (schema), where the catalog files already are.

## Found

- `scripts/site-check.mjs` calls `catalogFrom({ components })`, which now runs through `indexFrom` inside; site-check still does not import the index itself, but 5c should know its fixture catalog passes through it (the plan's risk: if site-check reads the index, its check can no longer fail).
- No status is set on any pattern, block, shell or token group, so `status` is null on 41 of 86 items (counted) (Q22, 4d).
