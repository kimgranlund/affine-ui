# Lane 3 S5, the close: result

**Deleted.** In `scripts/lib.mjs`: `FORM_BASES`, `TABLE_KINDS`, `TABLE`, `onTheTable`, `kindsOf` (the `level` fallback) and the `legacy` flag of the catalog and of `catalog.md`'s "not stated" cell. In `scripts/validate.mjs`: the `legacy` accept-anything branch. In `scripts/check.mjs`: `LEVEL_OF`, `OLD_KEYS`, the old-shape branch of `schemaProblems`, the "kinds includes the old level" rule, the advice line "N manifests are not on the schema yet", the two off-the-schema fixtures and their three faults.

**Required** (`kit/manifest.ts`): `kinds`, `use`, `status`, `effects`, `rules`, `counterExamples`, `behaviour`, object `states` (`State[]`). `level` and `notes` left `ComponentManifest`. `LayerManifest` keeps `level`, `notes` and string `states`, and the schema fields are optional there. New type `PrivateManifest` (what `defineComponent` also takes) because `shell-app-sidebar` keeps `level` and `notes`; no manifest was edited.

**Lines that changed name.** `kit/<id>: the manifest holds to the schema` (the "keeps the old shape whole" form is gone). `schema: the kit's own pages ... pass the validator on the real catalog` (was "on the catalog as migrated (...)"). New: `schema: every named rule of the validator is used by a manifest, the three cases ... on the real catalog, and each recipe's example passes as a document`.

**New.** Unused-rule check (a rule in `RULES` that no manifest lists fails), the three cases on the real catalog, each `kit/recipes/registry.ts` example validated as a document (the dialog's passes), seven new manifest-fixture faults (no kinds, use, status, behaviour, effects, rules, states) and `level` red. `package.json`: `exports["./catalog.json"]`, version 0.31.0 (also both places in `package-lock.json`).

**Proof.** `npm run build`; `npm run check:static` green (no FAIL). Breaks, each red then restored: `level: "page"` given back to `kit/components/tier/tier.manifest.ts` (red: `kit/tier: the manifest holds to the schema`); `'unused-rule'` added to `RULES` (red: the named-rule line). `node scripts/check.mjs --only button,select,field,input,card,recipe-dialog`: exit 0, no FAIL or skip line, three engines. The full `npm run check` was not run.

**Left.** Comments in `check.mjs` still say "THE TABLE" for the fixture catalog's rows. Folds: `scripts/CLAUDE.md` and the guide should drop the `level` fallback and the advice line if they name them.
