# L-228 result: Locale P2, phrases in the schema and the catalog

Status: record.

Built (`docs/loops/locale/plan.md`, P2; D127, D130):
- `kit/manifest.ts`: `Phrase = { key, default, params?, plural?, note? }` (`default` a sentence or an object of plural categories with an `other`), an optional `phrases` on `ComponentManifest` (so on Layer and Private) and on `PatternManifest`, and `OPTIONAL_CONTEXTS = ['LocaleContext']`, appended after the types.
- `scripts/lib.mjs`: `phraseProblems` (holes against `params`, an unused param, a plural param among `params`, a key once, `LocaleContext` in `consumes`), `phraseKeyProblems` (one key, one default, params and plural param across the kit), `phraseLiveProblems` (class against manifest). The catalog drops optional contexts from `needs` (so the validator asks for no provider and no "Sits under" prints), adds `readsLocale: true` to an entry that consumes one, `phrases` per item (components, patterns, blocks, shells, private), and a `phraseKeys` table (key, default, params, plural, note, `by`). `catalog.md` prints a "Reads the page's locale" line, a Phrases line per item and a "Phrases" section of the key table.
- `scripts/check.mjs`: `phrases` in `NEW_KEYS` and `PATTERN_KEYS`, in the catalog entry allow-lists, the rules called from both schema functions, the live line "props, defaults and phrases match its manifest" (the page walks the class chain and returns a table; Node compares), and fixtures.
- `docs/vocabulary.json`: "phrase" and "locale". `scripts/CLAUDE.md`: two lines reworded (still 60 lines, none over 70 words).

Proof: red before: with the three phrase functions stubbed to return nothing, four lines failed (the component faults, the layer faults, the catalog line, the key and live line), each naming its fixtures. After: `node scripts/stack.mjs test L-228 --static` green, 510 passes; `--only locale-core,element` green, 573 passes. Byte for byte: `kit/catalog.json` and `kit/catalog.md` built before and after are identical (`cmp`), and a fixture holds that an item with `phrases: []` or none changes nothing, and that a catalog with no phrases has no key table, no Phrases line and no locale line.

Picks, not confirmed:
- `phraseKeys` is the key table's name and shape (a list sorted by key, each row `by` the items saying it); one key must carry one default, one params list and one plural param kit-wide, since a page's table is keyed by key alone.
- `readsLocale: true` is the entry field behind the "Reads the page's locale" line; a Phrases line prints when `phrases` exist.
- A default of plural categories implies the plural param `count` when `plural` is absent; the plural param needs no `{hole}`; `plural` beside a one-sentence default is an error.
- A pattern has no `consumes`, so the LocaleContext rule does not apply to it.
- The live line compares keys, defaults and the plural param; a function default has no text and is not compared.
- The catalog has no schema bump.

Left: no component has phrases yet, so the live comparison and the key table run on fixtures only; L-208's prompt-sized index and JSON Schemas carry no phrases, as the plan says. Existing `kit/manifest.ts:<n>` evidence lines in the vocabulary were already approximate and were not re-pointed.
