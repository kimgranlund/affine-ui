# prototypes/

A prototype is a trial of an idea on the kit: a page that tries something before anyone decides it. It is not part of the system. Nothing depends on it, the catalog and the index never list it, and no check holds it to a manifest. This folder may move outside the repo later (D60), so nothing outside it may point in.

```
registry.ts        every prototype: id, name, one sentence, status, date, and for a promoted one what it became; its type is declared there
<id>/index.html    the prototype's page, served by `npm run serve` at its folder's address
<id>/…             its own scripts and stylesheets, if it needs any
```

## Consume

- **What it is for:** its findings. Read a prototype to learn what was tried and what happened, then build the decided thing the usual way. Never copy its markup into the kit as a contract: the manifest is the contract.
- **See one:** `npm run serve`, then the site's Prototypes tab, which lists the registry and links each page. The published single-file site cannot carry a prototype's page: there the tab is the list alone.
- **Never reference one from new work.** The kit, the tokens, the site's own pages, the demo, the jig and the checks never import, link or name a file in this folder. A consumer's markup comes from `kit/catalog.md`, never from here. The only readers are the site's list of this registry and the check that keeps the folder movable.
- **Status** is closed: `example` (shows the shape, tries nothing), `trial` (an idea being tried), `promoted` (it became a registry item; `became` names that item's folder), `dropped` (not taken, kept for its findings).

## Author

- **When to make one:** an idea not yet decided, or one the user asks to see, before it becomes a component, pattern, block or shell. A decided change is a stack layer or a lane (`.claude/CLAUDE.md`), never a prototype.
- **How:** a folder `<id>/` with an `index.html`, and an entry in `registry.ts` with status `trial` and today's date. One folder, one entry: `check` fails on either alone.
- **Links:** a page may link the kit's stylesheets and define files and the token files, only by relative paths that exist: `../../tokens/…` and `../../kit/…` from `<id>/index.html`. It may also link its own files inside `<id>/`. No absolute path, no URL, no other folder of the repo, no other prototype.
- **The one written exception (D215):** `chat-canvas/` may also load `compose/` and `scripts/validate.mjs`, by relative paths, because it trials a design tool on the Compose kernel. `EXCEPTIONS` in `scripts/check/prototypes.mjs` holds it; no other prototype gets one without the user's word, and a move rewrites those links too.
- If the folder moves: rewrite those relative links (the `../../` prefix to the kit's new place, or the published package), and outside it set `PROTOTYPES` in `scripts/build/registries.mjs` (the site's list and `check` follow it) and fix the records that name the path: the root `CLAUDE.md` table, `.claude/CLAUDE.md` and the evidence of `prototype` in `docs/vocabulary.json`, which `check` holds. No code of the system needs an edit.
- No rule of the kit binds a prototype's own code (length literals, a shadow root), since nothing builds on it; the kit it links stays as it is. If a trial needs the kit changed, the change is a stack layer, not an edit from here.
- **Promote:** build the item through the usual stack layer work, in its own folder and registry, from its own manifest. Then set the prototype's status to `promoted`, `became` to the item's folder (`kit/components/<id>`), and the date. Keep the folder for its findings.
- **Drop:** status `dropped` and the date; keep the folder until the user says to delete it.
- Write what a trial found in its `index.html`, in prose beside what it shows: that is what an author reads later.
