# artifacts/

The bytes of every claude.ai page this repo publishes, committed: the publish source (D213). One folder per row of `pages` in `docs/registry.ts`, whose `local` names it.

```
<id>/index.html    the page as it is published at the row's url
```

## Consume

- **Read a page here, not on claude.ai:** a snapshot (an answered design round) exists nowhere else in the repo; a generated page's copy is the one its row's `published` hash names.
- **Never edit a copy by hand to change a page.** A generated page changes in its source (`site/`, `demo/`, `jig/`) and comes here from a green batch; a snapshot is a record and changes only at the user's word.
- The live board's data stays in its artifact's database (`scripts/board.mjs`); only its page is here.

## Author

- **Publish a generated page:** `/publish`. It copies `.green/green-<n>/<file>` to the row's `local`, writes the hash the batch printed into `published`, commits both by path, then uploads the page from here. `check` fails when a copy is not the page its hash names.
- **Republish a snapshot or the board's page:** at the user's word, edit the copy here, commit it, then upload it from here.
- **A new page:** a folder `<id>/` with its `index.html` and a row in `docs/registry.ts` with `local`, in one change. `check` fails on a folder with no row and a row with no file.
