# L-250 result

Status: record.

Chosen: the catalog keeps a phrase's note. L-228's plan (P2) and result say `phraseKeys` carries "key, default, params, plural, note" and `catalog.md` prints the note in the Phrases line and table; dropping it would hide a translator's hint from a model reading the catalog. So `catalogFrom` is unchanged and the `banned` walk in `scripts/check.mjs` allows `note` at a path ending `phrases.N.` or `phraseKeys.N.` (components, patterns, blocks, shells, private), beside the existing prop exception.

Proof: a fixture in the keymap line holds a phrase note and a phraseKeys note passing (red before: both refused) and a note beside a component still caught. The line's label says 4 fixtures.

## Red then green

Old `banned` walk (HEAD's exception, prop notes only) with the new fixtures, in a snapshot of the layer, `node scripts/check.mjs --static`, exit 1:

```
FAIL  kit/catalog.json holds no keymap rows, and a component's and a block's whole a11y put in it are caught, and a phrase's note passes while a note beside a component is caught (4 fixtures)
      a phrase's note was refused: kit/catalog.json has components.0.phrases.0.note, kit/catalog.json has components.0.private.0.phrases.0.note, kit/catalog.json has phraseKeys.0.note
```

With the fix, `node scripts/stack.mjs test L-250 --static`: "511 passes, static", "L-250 alone is green".
