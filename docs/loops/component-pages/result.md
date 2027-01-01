# Component pages: an address each, and an order that answers first

Decisions: D258, D259 and D260 (Kim, 2026-12-30). From a handoff Kim brought that day, built on 0.55.0 (`HANDOFF.md` in `affine-docs-template` in Kim's Downloads, not in git): a finished Button page to port from, never to drop in.

## The order of the work

1. **Ids out of what readers see (D259).** First, since the Markdown files may hold none.
2. **A Markdown file per entry, and `llms.txt`, on GitHub Pages (D258).** Every entry of the catalog has a file; the site links to it; no file holds an id, and a test that plants one fails; a test holds each file's settings, events and parts to its manifest.
3. **The page order, the list beside it and the HTML page per entry (D260).** Example and variants first, style properties folded.
4. **Button's picker, code switch and measured drawing (D260).**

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

## Step 2, built

- **The files:** `npm run build` writes one Markdown file for each component, pattern, block and shell, and `llms.txt`, to `site/dist/`. GitHub Pages serves them at `components/button.md`, `patterns/table.md`, `blocks/command.md`, `shells/app.md` and `llms.txt`: the words of the site's own routes. `components/button.html` is free for step 3. They are live since 0.56.0 (2026-12-31).
- **The served `llms.txt`** is the repo's file and, after it, a line for each entry: its name, its whole address and its summary. The packages' `llms.txt` is unchanged.
- **The generator** is `site/markdown.mjs`, pure, on the rows `site/pages.mjs` prints; `scripts/build/entry-pages.mjs` gives it the data and the files to load, and removes the file of an entry that is gone.
- **The site** links to the file at the foot of each entry's page, "This page as Markdown", at the whole public address. The palette and the `pages/` index name `llms.txt`.
- **The check:** the section `entry pages` reads each file as Markdown and compares every section with the manifest: its links, use, pairs of Do not and Do, settings, values, functions, events, states, keys, role, name, parts with their counts and order, style properties, and what it is related to. It validates the example and every Do. Load it is held to the elements and patterns of the example, to each element a script of theirs makes, to the catalog's order of stylesheets, and to a line for an element that fetches. The section `ids` reads the files for ids and for who decided a thing. `scripts/test/public-pages.test.mjs` follows every public and package address. Each has planted faults; a made-up entry holds a bar, a line break, a backtick, a tag and a fence.
- **What ran:** `npm run build`, `node scripts/check.mjs --static`, the public-pages tests alone, and `node scripts/touched.mjs origin/main`, which is the full check in three engines, since `scripts/build/` changed. Eight files of the four kinds were read whole. A built page was opened in Chromium to see the link.

After the review of the first build:

- **`creates`**, a manifest field, names the kit elements a script makes (`ui-date-picker` makes `ui-calendar`; the prose pattern makes `ui-button` and `ui-icon`). `check` holds it to the scripts both ways, and a block's or shell's to its `uses`. The loader's table, the catalog's index, the kit's registry and Load it read it, so a page made by the loader now loads the calendar too.
- **`tag`**, on a part, says that the page writes it as an element (`shell-app`'s sidebar, header and main) and not as a `data-part`. Only the App Shell has such parts.
- **A sentence says no name or date:** who asked for a thing is in the manifest's `decisions`, or in a comment where no record has an id. `CREDIT` in `scripts/check/id-rules.mjs` finds it in every text the ids check reads.
- **What the example holds only to be drawn** is said in one line, read from the markup: its own style property set in `style`, `open` on a dialog, and `…` for a value.

Picks made alone, not confirmed:

- The files sit in `site/dist/`, already ignored and denied to edits, not in a folder of their own.
- Load it names what the first example needs, with the items the entry is written with (`ui-select` brings `ui-option`), not every element that may go inside.
- A pattern's functions are imported in Load it and described in a section, Functions, and a private component's parts stand under its owner's.
- An example whose text touches a tag (`A<span>ffine</span>`) keeps that element on one line. So do two such tags that touch. Beside any other element a break is still added. The site's own samples still break there, which adds a space.

Left: `index.json` in the catalog package names no Markdown address, and one per entry would help an agent that starts there. "Picked, not confirmed" stands in some 25 public sentences: it names nobody, and stays until it is asked about. The packages' stylesheets and scripts keep their comments, with ids and names (17 files name who asked, from 11 of the source). Button's ways to write it, its A2UI table and its measured geometry are step 4's.

## Step 3, built

- **The order:** all four kinds of page read Example, Variants and sizes, Use, Settings, Functions, States and events, Keyboard and accessibility, Parts, Notes, Related, Style properties; a part with nothing to say is not drawn. The last is folded, and the browser's find opens it. Geometry's place is reserved between Variants and Use for step 4. Every fact of the old pages is on the new ones, compared by text; only the App Shell's empty "Made from" headings went. Related is new, from `kit/choices.ts`; Use, with its rules and pairs of Do not and Do, is now on patterns, blocks and shells too.
- **The list** stands beside an entry's page from 88 text sizes (1232px at 14px text). Under 88, "On this page" stands under the bar; under 44, a table's rows stack. Token, story and layer pages keep their layout and have neither.
- **A part's address** is `#/components/button/settings` on the site and `#settings` on the entry's own page. The words are fixed: example, variants, geometry, use, settings, functions, states, keyboard, parts, notes, related, style.
- **The HTML pages:** `components/button.html` beside `button.md`, 95 in all, from the site's own templates (`ownPage` changes addresses, nothing else) in the site's own shell. They share `site.js` and `site.css`, served once. `sitemap.xml` lists every public page. "Drawn live" in a Markdown file leads to the HTML page.
- **The kit:** `ui-disclosure` keeps a panel written `hidden="until-found"`, so the browser's find opens it.
- **The checks:** the site's static lines derive the order, the parts, their addresses, Use and Related a second time. The section `entry pages` compares each HTML page to the site's template, tag for tag, and follows every address on it (21 faults, each caught), its headings and its landmarks' names. Four lines in each engine walk the list, a part's address, "On this page" by keys, and six HTML pages with scripts on and off; each fails on planted faults. The grid walk now knows the list and the stacked rows.
- **Found by those lines and fixed:** the first part opened from another page landed under the "On this page" row; the HTML pages asked the icon CDN for each icon, so the paths moved to `site/icons.js`, which runs before any element; with scripts off the bar showed buttons and tabs that did nothing.
- **After step 2's review:** the comment in `kit/core/loader.js` says what `with` lists now, and `index.json`'s opening says what `creates` is.
- **What ran:** `npm run build`, `npm run check:static`, the site's lines in Chromium, Firefox and WebKit with the faults planted in the built files, and `node scripts/touched.mjs origin/main`, which is the full check in three engines, since `scripts/build/` changed. Screenshots of six pages at six widths, light and dark, on the site and alone, were looked at.

After the review (at ec047007: fail, two blocking points, then five notes), and Kim's word to go on:

- **A refused opening in Firefox** (blocking): Firefox takes `hidden` off after `beforematch` whatever a listener wrote, so a refused `ui-disclosure` was drawn. `hidden` is put back before the next paint. The test follows a real link to an id, opened and refused, in three engines; without the fix it fails in Firefox alone.
- **The focus after a first load at `#style`** (blocking): the check read it before `load`, where WebKit takes it off. The page now shows the part again after `load`, and the check reads once, 400ms after it, in each engine; without the fix it fails in WebKit.
- **The two exhibits** let off at 1280px are named, not their pages.
- **From one entry's own page to the next** the row pressed stays where it was, by `sessionStorage`; refused, the list starts at the page's row.
- **With scripts off** the fold's summary is plain text, and the check counts a button there as dead. With scripts on it is a `span` that the kit makes a button, and the grid walk holds its words one slot past the text edge, after the caret.
- **The served `site.css`** holds no comment (736 KB before, 494 KB now), and the ids check reads it.
- **The lines bite:** a list that shifts by 60px, a bar that hides what Tab reaches, a row not kept, a dead button with scripts off: one fault each, each caught. Closing "On this page" by hand when a part is chosen is not caught when taken out, since the focus leaving closes it.
- **The components in the list are grouped by purpose**, from their manifests' `kinds`: Actions, Form controls, Fields, Options and items, Menus, tabs and grids, Cards and popovers, Groups and layout, Content and status, Page settings. The check derives the list a second time.
- **A long default** in Style properties wraps inside its column and is whole on the page; it was cut at the column's edge. It holds for every column grid of the index pattern.

Picks made alone, not confirmed:

- The groups' words and order are above; inside a group, and for patterns, blocks and shells, the registries' order. `kinds` puts `ui-field-group` and `ui-context-menu` under Groups and layout, away from `ui-field` and `ui-menu`.
- "Notes" is the word on every kind; the pages said Notes, Behaviour or Guidance before.
- Between 88 and about 95 text sizes the list is there and a part's label stands above its body, not beside it.
- With scripts off, under 88 text sizes, there is no list and no "On this page".
- A reader who chose dark by hand may see an HTML page in light for a moment, since no script is in the page itself.
- At 1280px a scroller's row and a code's long line scroll inside their own box, since the list takes a column's room there.

The pages are live since 0.56.0 (2026-12-31).

## Step 4, built

- **The picker**, over Button's example: variant, size, icons (none, start, end, both, alone) and state (default, pressed, disabled), 120 states. A pick replaces the one live button and every form of its code. It is `ui-field` with `ui-select`; the state is read from the controls and kept nowhere.
- **The code**, in `ui-tabs`: HTML, React, Vue, Svelte, the kit's JSX and A2UI, each generated from the one element of the state (`site/ways.mjs`). A2UI has a form for 2 of the 120 states, default and quiet at md with a label alone; the others name what its Button has no word for. A primary one always sends its form, and A2UI has no `type`, so none is covered.
- **The drawing**, in Geometry: the jig's own drawing, moved out of the block into `buttonDrawing` (`kit/blocks/jig/jig.view.js`) and `jig/drawing.css`. The site gives it lengths measured on a live button at 10 to 22px, either size, any pair of icons. Below it two tables give each length's line and its value at 10, 14 and 22px. The jig draws the same markup and paint as before, compared in 15 drawings (five states, three engines).
- **One place:** `site/pickers.mjs` says which entries have these, a row each; Button's is the only one. No other code names an entry. A drawing can be of a button only, so far.
- **With scripts off** the page shows the first state, its HTML and the tables; no pick, tab or drawing. The entry's own page is the same as the site's. The Markdown file has the first state in React, Vue, Svelte and JSX.
- **The checks:** `scripts/check/way-rules.mjs` renders all 120 states in React 19.3.1, Vue 3.5.46, Svelte 5.59.2 and the kit's JSX, in Chromium: each gives the element its HTML gives, and a click runs its listener once, or never where it is disabled. A2UI's forms go through the kit's adapter and back. In each engine one line picks every state and compares the button, the forms and what Copy gives, then uses it by keys; another holds the drawing to the manifest's formulas in 56 states, within 1/64px. The site's static lines derive the picks, the tabs and the lengths a second time, at every whole text size from 10 to 22, and the grid walk knows the picks.
- **Planted, each caught:** a state not written, Copy's source left behind, the picks not heard, a page given back with other picks, a drawing that does not follow a size, a pick or the root, a Vue form with the wrong event, a Svelte form with no listener, a React form with no icon, the other forms left visible with scripts off, picks off the grid, a form a pick brings under another's name; seven faults of the static lines, four of A2UI's and two of the Markdown's stand as fixtures. The ones that are not fixtures were planted in Chromium. So were three of the keys: Down in a select, Right on a tab, and a focus lost by a pick.

Picks made alone, not confirmed:

- The slot and the inset have no box, so they are read from their tokens on the live button itself; the page says so.
- The page starts at the manifest's first example, word for word: primary, md, an icon at the start. Primary keeps `type="submit"` in every state.
- The drawing's button is `inert`: it is there to be measured. The drawing's zoom is fixed at 4, and on a phone it scrolls in its own box.
- A pick is not announced beyond what the select says.
- The rendering check runs in Chromium alone, since what a framework renders is no engine's own; by hand it passed in all three.

After the review (at f86ef248: fail, one blocking point, then four notes):

- **A line that cannot be read** (blocking): the check took "about half" as right, since NaN is not greater than anything. It counts as off now, a figure or a slope below nought is read, and fixtures hold both, and every form `lineOf` prints is read back.
- **The imports a note names** follow the state: the button's file, and the icon's where there is an icon, over all six forms. The static line reads each named file for what it registers. The rendering line loads the named files alone, in a window of its own; it ran in the site's before, where every element is registered already.
- **The slot and the inset** were read on the button's parent. They are read on the button, and a plant sets both there.
- **A2UI's Button requires `action`.** The repo pins no A2UI schema, only the address of the v1.0 catalog's guide; the catalog published beside it lists `component`, `child` and `action` as required. The form has an event named `run`, and the check requires it.
- **The drawing waits a frame** after a size changes: read on the button, it made WebKit report a resize loop.

- **Found by a line of step 3, and fixed:** a reload of Button's own page at `#style` landed 869px off in Firefox, in most runs. Its tabs shrink the page as they are made, and Firefox then took a scroll to the place it had restored as done. The page now tells it where it stands first.

The comparisons, added after the four steps (the template's Variants part, missed in the handoff):

- **Variants:** for each variant what the manifest says it is for, and under it four live buttons: md, sm, pressed, disabled. **Icons:** start, end, both, alone. **Materials:** primary, default and quiet in each material the tokens list. All of it is `compare` in Button's row of `site/pickers.mjs`; no other code names an entry, and the notes and the materials are read, not typed.
- **A press** sets the four picks, draws the state and its code, scrolls to the example, puts the focus on its label (a ring after a key, none after a click) and says what the example shows. The address and the history stay. A disabled one has no state to load.
- **With scripts off** the comparison is a picture: the sentence that says to press is gone, and its buttons have no role, tab stop, hover or pointer. The disabled ones are dimmed by the site there, since the kit dims by a state its script sets. The icons are blank there, as every icon of the site is.
- **Removed, each fact kept:** three examples drawn at 14px. "A quiet button" is the quiet row; "An icon button, named by aria-label" is Icons, Alone; "A text button with a caret" is the text row, with Icons at End one pick away. The 10 and 22px specimens stay, under "Text sizes". What each variant is for moved from Settings to Variants, as a sentence is printed once on a sheet.
- **The Markdown file** had the table already ("Values": each variant and what it is for, from the manifest), so it is unchanged.
- **The checks:** the static lines derive every cell, name, loaded state, material and sentence a second time, with nine faults as fixtures. In each engine a line presses all 20, by a click and by Enter, on the site and, one in five, on the entry's own page. The grid walk holds each button to its column at every width.
- **Planted by hand, each caught:** no move to the example, a ring after a click, nothing said, a wrong state, a disabled one made live, the own page with no states, the pointer or the sentence left with scripts off, a button off its text edge or past its column.

Picks made alone, not confirmed:

- What a variant is for stands over its four buttons and not beside them as in the template: beside four button columns the words have two of the body's ten, 185px at a 1440px window, and the longest runs a dozen lines. On a phone each button is led by its column's name.
- A compared button is named by its label and what it shows ("Download, size sm"), so 20 names differ; the example and its code have no such name.
- A press moves the focus to the example's label, so by keys the place in the comparison is lost, and Back does not return to it: a pick makes no history.
- With scripts off the comparison stays as a picture rather than going, and the site dims the disabled ones.
- An example of the manifest is left out by rule, when some state writes it but for its words and its icons' names; a later example of such a shape would go the same way, with no message.
- The variants are compared with no icon, and the icons on the default variant.
- The buttons in the materials load nothing: a material is no pick.
- Settings' Tier leaves the two tables as they are, as it does every table; it makes the materials' buttons larger, as every specimen.
- A second entry needs table ids of its own; the build stops on one used twice.

Left: nothing of the four steps. The pages are live since 0.56.0 (2026-12-31).
