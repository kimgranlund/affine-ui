# L-233 result: Locale P7, the command and index blocks and the toast

Status: record.

Built as the plan's P7 under D127 and D130.

- `block-command`: `static phrases = { noResults }`, manifest `phrases` and `consumes: ["LocaleContext"]`. The empty line the block makes says the phrase, written over the block's own last write only (`#said`); an author's part, or text put in the made one, is kept. A table change rewrites it live (an effect in `connected()`).
- `block-index`: phrases `shownCount` ("{count} shown", param `count`, a table may give plural categories) and `allShown`, read through `this.phrase()` in the search's announcement. The stage on `kit/core/fit.js` is untouched.
- Toast: `toast()`'s `dismiss` has no default now; an explicit option wins, else `phraseAt(section, 'dismiss')` read once when the toast is made (a showing toast keeps its label). Pattern manifest: `phrases: [dismiss]`, signature and a note updated.
- Manifest notes in the three manifests name the phrases.

## Tests (three engines, 873 passes in the `--only` run, static 510)
- block-index: English with no provider under `lang="fr"`; a fr table gives plural one/other and the reset; a live change.
- block-command: "No results" with no provider; a fr table; a live rewrite; text written in the line kept.
- pattern-toast: "Dismiss" with no provider; a fr table; an explicit option wins; a showing toast keeps its label; the next one reads the new table.
- Red before: the command's live rewrite was seen red (a first build wrote the line only from `#sync`; the three engines failed "expected Rien, got Aucun résultat"). The French assertions of the other tests fail on the old source by construction (no table was read); I did not restore the old files to run them.

## Picks, not confirmed
- The toast reads the language at its `section.toasts`, not at the caller.
- A phrase's `note` is left out of the three manifests: the catalog check "hold no ... notes" rejects `note` inside `phrases` (see below).
- `shownCount` is a string default with param `count`; plural comes from a page's table.
- The empty line is rewritten only while it holds the block's last write or nothing.

## Found
- `npm run check:static` rejected any phrase `note` in the catalog (`kit/catalog.json has phraseKeys.0.note ...`), also for L-229's calendar phrases: `catalogFrom`'s allow-list and the leak line disagree. Not in this layer's scope; not fixed.

## Red on the old code (the coordinator's request)
A snapshot of HEAD plus L-233's paths, with `block-index.js`, `toast.js` and the two manifests restored to HEAD and the tests kept; `node scripts/check.mjs --only block-index,pattern-toast` there, in chromium, firefox and webkit alike:
- `pattern-toast: the dismiss label is the option, else the phrase dismiss ...`: "a fr table; an explicit dismiss option wins: expected ["Fermer","Non"], got ["Dismiss","Non"]".
- `block-index: the search says its count and its reset as phrases ...`: "a fr table: the plural one: expected "1 visible", got "1 shown"".
The no-provider steps passed on the old code, as they should. The snapshot is removed.
