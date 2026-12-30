# Component pages: an address each, and an order that answers first

Decisions: D258 and D259 (Kim, 2026-12-30). From a handoff Kim brought that day, built on 0.55.0 (`HANDOFF.md` in `affine-docs-template` in Kim's Downloads, not in git): a finished Button page to port from, never to drop in.

## The order of the work

1. **Ids out of what readers see (D259).** First, since the Markdown files may hold none.
2. **A Markdown file per entry, and `llms.txt`, on GitHub Pages (D258).** Every entry of the catalog has a file; the site links to it; no file holds an id, and a test that plants one fails; a test holds each file's settings, events and parts to its manifest.
3. **The page order, the list beside it and the HTML page per entry (D258).** Example and variants first, style properties folded. Two of the handoff's questions are Kim's and still open here: whether the list shows from 88 text sizes (it recommends it), and what a section's link looks like, since the hash holds the page's.
4. **Button's picker, code switch and measured drawing.** The handoff asks whether the jig's drawing code is shared (it recommends it).

## Step 1, the spec

- No sentence a reader sees holds an id (`D` and a number, `L-` and a number): the site's pages, the catalog (JSON and Markdown) and the packages. The Roadmap, the Agent System page and `docs/` keep theirs.
- The id moves to a field beside the notes, which says which note it is for. It is not in the catalog or the packages' data, so their format does not change. `check` refuses an id in a manifest's sentence, and an entry of the field that names no note or no decision.
- A sentence keeps its meaning: where the bracket said something ("it would be clipped"), the words stay. "Not confirmed" and "a pick" are the record's, not the reader's, and go with the id.
- Words outside a manifest that the site prints (its copy and stories, the prototypes' sentences, the themes' reasons) are cleaned too, the id kept in a comment beside them.
- `docs/language-rubric.md` asked for the id in each note; it changes with this.

## Step 1, built

- **The field:** `decisions`, optional on every manifest type (`Decisions` in `tokens/manifest.ts`, which `kit/manifest.ts` imports): a place of the manifest to its ids, `{ "props.value": ["D115"] }`.
- **A place is a name, never an index:** a field (`use`), an entry (`props.size`; `children.unmarked` for the part `""`), a field of an entry that says more than one thing (`guidance.--color-mid.what`), or, in a list of plain sentences (`notes`, `behaviour`, a token group's `rules`: 79 of the strings), the sentence's opening words, three or more (`behaviour.Its ends are cells`). Rewriting those words fails the check, which names the place.
- **What the record says beside an id stays with it:** `"L-038: a pick"`, `"L-037: the caption's roles are a pick, not confirmed"`.
- **One field, not two:** the token guides had a `decision` of their own (44 entries); it is folded in and gone from `TokenGuide`.
- **Moved:** 386 strings in 78 manifests, 342 sentences and those 44; 386 places. The site showed 629 ids on 81 of 127 pages, the catalog 69 in JSON and 55 in Markdown; all show none.
- **Outside the manifests**, the id in a comment beside the sentence: `site/news.mjs` (the Home page's 192, and each package's changelog), four themes, the comments of `tokens/themes/theme.ts` the site prints, two prototype summaries, `kit/a2ui.ts` (the catalog package's `a2ui.json`), and the messages the published validator and theme command print.
- **The check:** the section `ids` (`scripts/check/ids.mjs`, its rules in `scripts/check/id-rules.mjs`) reads every manifest, the catalog, every page of the site and the packages' data files, types and documents. A `D` id must be a row of `docs/decisions.md`, an `L-` id a layer of the stack's queue.
- **Scripts and embedded pages** (after the review): the same section reads the packages' scripts with their comments taken out by esbuild, the jig, the demo and the documents the site embeds, and a kit attribute that draws text (`heading`, `help`). The one id left there, D101 in the jig's change-set instructions, is gone.
- **Left:** the prototypes' own pages name a few ids in their findings; 27 "not confirmed" with no id beside them stay, since they tell a reader something true; the trace pattern's note names the code rubric's "L1" and the metric pattern's "issue #2", neither a decision nor a stack layer.
- **Review** (Fable, at 4a50f017): pass, no blocking finding, ten notes. Built or corrected: the check's three blind spots, two sentences (upload, command), three check and guide lines. Not built: odd forms of an id (`D165s`, one split by a tag), none in any output; an illuminant such as D65 in a sentence would be refused as an id.
