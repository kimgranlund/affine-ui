# L-047: result

Status: record.

Built in the main checkout on `main`, uncommitted. The validator now reads a `<template>`'s content as a fragment of its own, and `check` validates the four built pages whole.

## 1. Templates (`scripts/validate.mjs`)

- **The mechanism.** `parse()` is unchanged: it still reads a template's content as the template's children, because its tree is compared with each engine's `<template>` parse, which the parity line reads by `childNodes`.
- **The split.** `validate()` does the split after the parse. It cuts each `<template>`'s children, at any depth, nested ones included, onto a root of their own. The same pass then runs over the document first and over each content root after it:
  - each content root is in fragment mode;
  - upgraded mode is off there, since a template's content is never upgraded;
  - its own `label for` set is built from that root alone.
- **What stays the same.**
  - Line numbers still point into the page.
  - Parse errors are reported once.
  - The `experimental` advice is still given once per tag per document.
- **The parse note.** `<template>: the validator reads its content as children …` was the parser's advice. It is gone, since the validator now models a template; the note on `<noscript>` stays. The file's header says how templates are read.

**Rules that depend on the mode, and how:**
- **The three flagged ones.** `needs-name`, `within` and `context` pass at a fragment's root when they find nothing above. Inside a template's content they never look past it: a bare `ui-option` or `ui-radio`, or an unnamed `ui-input`, passes there as it does in a manifest example.
- **Rules that read upward or downward through the tree.** These now stop at the template boundary in both directions:
  - a field's control (`controlsIn`, for `needs-name`, `field-needs-label` and `field-one-control`);
  - the ids a `label for` names;
  - `native-control`'s holder: a native control in a template inside a kit control is no fault of that control;
  - `nested-interactive`: a button in a template inside a native `a` is not nested in it;
  - `accepts`, through wrappers;
  - the text `needs-text` and `icon-only-needs-name` count. A template's text is no text of its host, which is right, since the browser draws none.
- **Upgraded mode.** It never applies inside a template: there a `data-created` element is no created part.
- **Rules that do not depend on the mode.** These hold inside a template as anywhere else: `parse`, `unknown-tag`, `unknown-attribute`, the value checks, `missing-prop`, `unknown-part`, `part-twice`, `accepts` and `count` on the template's own elements, and every rule in `RULES` but `needs-name`.

## 2. Whole pages (`scripts/check.mjs`)

**The new line.** `schema: the built pages (site, demo, shell, jig) pass the validator whole, each <template>'s content as a fragment (advice: …)`.
- **What it reads.** It validates `site/dist/site.html`, `demo/dist/demo.html`, `demo/shell.html` and `jig/dist/jig.html` as whole files, head and scripts included, in document mode.
- **What fails it.** Any error fails it, and the first eight are printed.
- **Advice.** Advice is not failed; it is counted by id in the line's own text. At this tree that is 3 accepts, 54 experimental, 12 parse and 2071 stray-part, (the site's alone: 1,644 `text`, 143 `preview` and 143 `preview-button` parts in index cells, 96 `summary` parts in a `div`, 23 `detail` in cells; counted from `npm run validate site/dist/site.html`), parts L-046 already recorded as advice.
- **Guards.** The line also fails when a page yields no kit element, and when the site yields no kit element inside a template, so the pages are held to have such content. Neither guard was seen failing. That a template's content is actually read is held by the two-mutation line below, not by the guards: with the content never validated, the whole-page line stayed green and the two-mutation line failed.

Before this layer, the site read whole gave 33 errors:
- **32 inside templates.**
  - Every site page is a `template data-route`. L-046 counted 25 "specimens placed bare"; they were 24 specimens inside route templates (the sheets of input, select, option and radio, and the matrix) and the Settings switch below.
  - The 8 that L-046 found are inside `block-index`'s preview templates (Home and Components), which sit inside the route templates.
  - All 32 are fragments' faults: needs-name, within and context. They go away with item 1.
- **1 outside a template, in the site's own chrome.** In `site/index.html`, the Settings popover's `<ui-switch name="grid" data-site="grid">` inside `<ui-field label="Show grid">` broke `needs-text`. The switch's manifest names a switch by its text or `aria-label` alone (its `a11y.name` and its rule).
  - **Fixed in the markup:** `aria-label="Show grid"`. The field gives no `aria-labelledby` to a control that has `aria-label` (`kit/components/field/field.js`), so the accessible name is the same, "Show grid".
  - **Not narrowed:** the rule. That is a pick, below.

The demo (built), the shell page and the jig (built) gave 0 errors before and after.

**What the line does not hold.** Since every site page is a route template, `needs-name`, `within` and `context` hold only the site's chrome (the bar, Settings, the dialogs), not its pages. The unnamed `ui-input` and `ui-select` specimens on sheets and in the matrix remain unflagged, as `docs/STATE.md` already records.

## 3. Proof that it bites

**Fixtures,** in `schema: the validator catches each fault in its fixtures`, on the fixture catalog:

| Case | Mode | Wants |
|---|---|---|
| a wrong element inside a template is still read | document | `enum-value` |
| a nested template is read too | document | `enum-value` |
| its content is a fragment: an unnamed input, a bare option, a lone radio | document | none |
| a correct example inside passes | document | none |
| the document around it is still a document | document | `needs-name` |
| a kit control above does not hold its native control | document | none |
| a native `a` above does not hold its button | document | none |
| upgraded mode stops at it | upgraded | none |
| one unnamed input outside and one inside give exactly one `needs-name` | document | a count |

**A second new line:** `schema: the built-pages line fails on a wrong variant inside a site route and on an unnamed input in its chrome (2 mutations of the real site)`. It runs the whole-page function on two in-memory copies of the built site:
- `variant="big"` on the first `ui-button` of the first route, which must give `enum-value`;
- an unnamed `ui-input` before the first route, which must give `needs-name`.

**Mutations by hand,** each applied by a scratchpad script that copies the file, mutates it, runs `node scripts/check.mjs --static` and puts the file back:

| Mutation | Lines that failed |
|---|---|
| no cut: the validator reads a template's content as the document (`cut(root)` removed) | the fixtures line; the built-pages line (the site's 32 errors back) |
| cut, but the content never validated (only the document's pass runs) | the fixtures line ("still read", "a nested one"); the two-mutation line (the wrong variant in a route is no longer seen) |
| content not in fragment mode | the fixtures line; the built-pages line |
| content kept in upgraded mode | the fixtures line (the upgraded case) |
| the site's markup: the Settings switch's `aria-label` removed from `site/index.html`, rebuilt | the built-pages line (`needs-text`), the site's real page going red |

Each file was put back and rebuilt afterwards.

**The checks on the final tree:**

- `npm run build`: rebuilt.
- `npm run check:static`: exit 0, 381 passes, 0 FAIL, 0 skip.
- `npm run check`: exit 0, 6,995 passes, 0 FAIL, 0 skip. Chromium has 2,205 engine lines, and Firefox and WebKit 2,204 each.
- Both checks print two `stale` lines:
  - the site is not what was published, which is expected since its markup changed;
  - the Runs board is rows behind its records.
- `npm run validate site/dist/site.html`: exit 0, its last lines `0 errors, 2098 advice` and `(as a document, kit/catalog.json)`.

## 4. Picks, not confirmed

- **The Settings switch.** It takes `aria-label="Show grid"`; the `needs-text` rule was not narrowed to accept a field's label. The field's manifest says it names a form-associated control by `aria-labelledby`, and it does (`field.js`). The switch's manifest says its name is its text or `aria-label`. The two manifests disagree, and both are out of this layer's scope, so the markup obeys the stricter one. Its cost: the name is written twice (the field's label and the switch's `aria-label`), and the field no longer names that switch, since it gives no `aria-labelledby` to a control with `aria-label`. If the user prefers the field's sentence, `needs-text` should accept a field's first control (as `needs-name` does), and the switch's and checkbox's `a11y.name` and rule sentences should say so.
- **Advice on a whole page** is counted, never failed or listed. The count is in the passing line's text, so that text changes with the pages.
- **Upgraded mode** is turned off inside a template, since its content is never upgraded.
- **The whole-page line reads the built files on disk.** It does not read a fresh build: their "is current" lines already fail when they are stale.

## 5. Now false in `docs/STATE.md`

- The L-046 entry ("The validator reads layers"): "the site's built page read whole gives 8 errors inside `block-index`'s preview `template`s …, which no check runs; whether a template's content is a fragment is open". Now a template's content is a fragment, the site read whole gives 0 errors, and a check line runs it.
- "`npm run check:static` on this tree: 371 passes": now 381 at this tree, two of them this layer's new lines.

## 6. Not done

- **The rule was not narrowed** (section 4).
- **The noscript note.** `parse()` still reads a `<noscript>`'s content as children, with its parse note.
- **The guards.** The whole-page line's two guards (no kit element read; no kit element in a template on the site) were not seen failing.
- **The CLI's last lines.** `npm run validate` on the site, piped (`| tail`), loses its count line: `process.exit` runs before a large stdout flushes. It is not fixed; the quote above was read through a file.
- **Boundaries with no fixture of their own.** The field-control, `label for` and host-text boundaries of section 1 are right by construction (one root per pass); only the native-control, nested-interactive and upgraded boundaries have a fixture.
- **Screenshots.** None were taken. The only page change is an `aria-label` on one switch, which draws nothing.

## Added by the orchestrator

- `scripts/validate.mjs` ended with `process.exit()`, which lost the count lines when stdout was piped (the builder's finding). It now sets `process.exitCode`; piped through `tail`, `npm run validate site/dist/site.html` prints "0 errors, 2098 advice", and a page with a bare `ui-option` still exits 1.
