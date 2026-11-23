# manifest-schema: the plan

The planner's plan of 2026-11-22 for the manifest schema, as returned: three lanes. The user's word of that day: "Build the proposal as written" (`docs/manifest-review.md`); every pick beyond it is under "PICKED, NOT CONFIRMED". Lane 1 waits for the layers scaffold to merge.

GOAL      Build the manifest schema from `docs/manifest-review.md`: typed `kinds` (which replace `level`), structured `children`, `use`, `avoid` and kit-level `choices`, rules with counter-examples, a validator in `check` that fails on what breaks and advises on what is unusual, checked examples, and a generated catalog. All 18 component manifests are migrated.

QUESTIONS none

**DESIGN** (on the branch as it will be after `loop/layers` L1 merges)

1. **Kinds.** `kit/manifest.ts` exports `KINDS = ['form-control','action','icon','option','field','group','surface','part','control','page']` and `type Kind`. Each manifest has `kinds: Kind[]` and no `level`. The check derives and enforces two things:
   - `kinds` includes the old `level` value.
   - `form-control` is in `kinds` exactly when the base is `UIFormElement`, `UITextElement` or `UIToggleElement`.

   Layout-only is derived from kinds: it has `field`, `group`, `surface` or `page`, and none of `control`, `form-control`, `part` or `option`. This replaces `LAYOUT_TAGS`. Example: `kinds: ["action", "form-control", "control"]`.
2. **Children.** `{ part, by, what, accepts?: string[], count?: 'one'|'optional'|'many', order?: 'first'|'last'|'any' }`.
   - `accepts` lists kinds, `text`, or native tags. `text` means text nodes plus a fixed list of phrasing tags: `abbr b bdi bdo br cite code data dfn em i kbd mark q s samp small span strong sub sup time u var wbr`. A `ui-` tag is never allowed in `accepts`.
   - When `accepts` is left out, anything is accepted.
   - `accepts` applies to the direct children: of the element for part `""`, and of the part element for a named part.
   - `count` counts what `accepts` matches. The default is `many`.
   - Example: `{ part: "list", by: "author", what: "…", accepts: ["option"], count: "many" }`.
3. **Within, effects and context.**
   - `within?: string[]` takes the form `<tag>` or `<tag> > [data-part=<p>]`, and an ancestor must match it, so nested options still work. Example: `within: ["ui-select > [data-part=list]"]`.
   - `effects: { on: Kind | '*', does: string }[]`. Example: `{ on: "form-control", does: "names it and shows its validation message in place of the help" }`.
   - Context is derived: if a component `consumes` X, some ancestor must `provides` X.
   - Joinable is derived too: a component is joinable when its stylesheet reads `--radius-start`.
4. **Props.**
   - Each prop gets `role: 'content'|'id'|'state'|'config'`. It is required on every prop.
   - `required?: boolean` is set only on `ui-radio`'s `value`.
   - `valueNotes: Record<value, string>` is required on every enum prop, and its keys must equal `values`. Example: `valueNotes: { primary: "The one main action of a form or card", … }`.
5. **Events and states.**
   - Events: `{ name, when, detail?, value? }`. Example: `{ name: "change", when: "…", value: "event.target.value" }`.
   - States: `{ name, means, reach }`. Every `ui-<id>:state(x)` in any kit stylesheet must be a declared state of that tag. Example: `{ name: "disabled", means: "Takes no activation", reach: "the disabled attribute, or a disabled fieldset above" }`.
6. **Guidance fields.**
   - `use: string`, for example `"An action on this page: submit, open, toggle, delete."`
   - `avoid?: { when, instead, why }[]`.
   - `status: 'stable'|'experimental'`.
   - `behaviour: string[]` is today's `notes`, moved verbatim so the diff shows a move.
   - `example: string` stays, because the headless line, the reach lines and `kit/test/cases.js` read it. `examples: { title, markup }[]` is added.
7. **Choices.** `kit/choices.ts` holds `Choice = { id, question, options: { when, use }[] }[]`. There are five, as in the document:
   - `click`: a native `<a href>` or `ui-button`;
   - `one-of`: `ui-radio-group` or `ui-select`;
   - `on-off`: `ui-switch` or `ui-checkbox`;
   - `number`: `ui-number` or `ui-input`;
   - `label`: `ui-field layout="hidden"` or `ui-field`.

   An `avoid` on tag T with `instead` X must equal one option's `use` exactly, and the same choice must have an option for T. This is checked.
8. **Rules.** A manifest's `rules: { id, text }[]` uses ids the validator implements. It may not reuse a built-in id, and an id the validator lacks fails the check.
   - The validator implements seven named rules: `icon-only-needs-name`, `needs-name`, `needs-text`, `field-needs-label`, `field-one-control`, `nests-small-controls` and `join-needs-joinable`.
   - Each manifest rule must be tripped by at least one of its `counterExamples: { title, markup, breaks, fix }`. Every manifest has at least one counter-example.
   - A counter-example's errors must be exactly `[breaks]`, and its `fix` must have none. A `context` error is not reported on an element that already has a `within` error.
9. **What the validator fails on.** This is `scripts/validate.mjs`: pure ES with its own fragment parser and no dependency. It exports `parse` and `validate(markup, catalog, { fragment, upgraded })`, which return `{ errors, advice }`.
   - Errors: `parse`, `unknown-tag` (an unknown `ui-*` tag), `unknown-attribute` (anything not a prop and not `id class style title lang dir hidden tabindex inert autofocus role aria-* data-*`), `enum-value`, `boolean-value` (anything but `""` or the attribute's own name), `number-value`, `missing-prop`, `unknown-part`, `part-twice`, `count`, `within`, `context`, `native-control` (today's D22 rule, on kinds), `created-part` (in upgraded mode only), and the seven named rules.
   - **The discriminator:** content a part does not accept is an `accepts` error when it is interactive (kinds `action`, `form-control`, `control` or `option`, or a native `a button details embed iframe input label select textarea`), and advice otherwise. So a button inside a button is an error and a card inside a field is advice.
   - Advice only: content that is not interactive and not accepted, a broken `order`, a `data-part` under an element that is not a kit element, a block or shell tag (which the validator does not look inside), and an `experimental` status.
   - Modes: `example` and `examples` are validated as fragments, where an upward check (within, context, a name) that reaches the fragment root passes. Counter-examples, fixes and generated markup are validated as documents.
10. **Checked examples.** These run in `check.mjs`, not in `kit/test/`, because `suite.js` FILES and the per-component test files belong to other lanes. Each component gets a static line and a browser line, both driven by the manifests and filtered by `--only <id>`.
    - Static: `kit/<id>: its examples pass the validator and each counter-example fails for its rule alone`.
    - Browser, per engine: `ui-<id> examples run`. Each `example`, each `examples[].markup` and each `fix` is mounted in a `<form>`, and the line waits for `settled` on every `ui-*`. It asserts:
      - there is no page error and every tag is defined;
      - the browser's `<template>` parse tree equals `validate.mjs`'s parse tree (parser parity);
      - every `data-created` element carries a part the manifest declares `by: "element"`;
      - the upgraded `innerHTML`, sent back to Node, passes `validate(…, { upgraded: true })`.
11. **The catalog** is made by `catalog()` in `lib.mjs` and written by `build.mjs` to `kit/catalog.json` and `kit/catalog.md`. Both are committed and checked as current (D17).
    - The JSON is emitted from an allow-list: `schema: 1`, `version`, `kinds`, `choices`, and per component:
      - `tag`, `kinds`, `base`, `status`, `summary`, `use`, `avoid`;
      - `load` (CSS paths in order, define path);
      - `props` (name, attribute, type, values, valueNotes, default, role, required);
      - `children`, `within`, `effects`, `events`, `states`, `a11y`, `rules`, `examples`;
      - the derived `needs` (provider tags) and `joinable`;
      - top-level `corrections` (the counter-examples, keyed by tag and rule).
    - It leaves out `behaviour`, `tokens`, `colors`, `properties`, `file` and `class`.
    - The `.md` is what a model reads: the choices first, then a "what goes inside what" table, then one block per tag. It has no corrections, because wrong markup there would prime a model to copy it.
    - The CLI: `npm run validate -- [--fragment] [--fresh] <file|->` reads `kit/catalog.json`, or the manifests in memory with `--fresh`. It prints `error`/`advice` lines and a `fix:` from `corrections`, and exits 0, 1 or 2.
12. **Transition and agent room.**
    - A manifest is on the schema when it has `kinds`. Then the new shape is required and `level`, `notes` and unknown top-level keys fail.
    - A manifest without `kinds` must keep the old shape whole. Its kinds are derived from `level` and its children's grammar is not checked. One `advice` line lists those not yet migrated.
    - Lane 3's last step deletes this fallback.
    - Agent descriptor: no field is added now. Room is left by shape:
      - `events[].detail` is the slot for `beforechange`'s `{ key, value, previous, reason, source, event }`;
      - `accepts: ["option"]` is where the bridge's `items` can come from;
      - unknown keys fail and the catalog emits from an allow-list, so a later one-lane goal (after both goals merge) adds `agent` to the known keys and the catalog, plus a browser line comparing it with `customElements.get(tag).agent`, as the props line does.
      - Our `kinds` are not the bridge's UI SDK names (`number-input`); they stay separate.

**THE TABLE** (kinds | children accepts/count/order | within | effects | rules | avoid → instead)

| id | kinds | children | within | effects | rules | avoid |
|---|---|---|---|---|---|---|
| icon | icon, part | glyph by element; "" accepts svg, optional | – | – | – (counter: `size="xl"`, breaks enum-value) | – |
| button | action, form-control, control | "" accepts text, icon, many; submit by element | – | – | icon-only-needs-name | navigates → a native `<a href>` |
| field | field | label by element accepts text; "" accepts form-control, input, select, textarea, many; help by element accepts text | – | on form-control: names it, shows its message | field-needs-label, field-one-control | placeholder as label → `ui-field layout="hidden"` |
| field-group | group | heading by element accepts text; "" accepts field, form-control, group, many | – | on field: sets the label layout of each auto field | – (counter: enum-value) | – |
| input | form-control, control | "" accepts icon, text, action, form-control, many; text by element accepts nothing | – | – | needs-name, nests-small-controls | a stepped quantity → ui-number |
| number | form-control, control | "" accepts icon, optional, first; unit by element accepts text; text by element | – | – | needs-name | digits as an identifier → ui-input |
| textarea | form-control, control | text by element | – | – | needs-name | – |
| select | form-control, control | "" accepts icon, optional, first; list by author accepts option, many; value, chevron by element | – | on option: shows the chosen one's text in the box | needs-name | a few options, all visible → ui-radio-group |
| option | option, part | "" accepts text, icon, many | `ui-select > [data-part=list]` | – | needs-text (counter: `<div><ui-option>`, breaks within) | – |
| slider | form-control, control | track, thumb by element | – | – | needs-name | – |
| checkbox | form-control, control | mark by element; "" accepts text, icon, many | – | – | needs-text | applies at once → ui-switch |
| switch | form-control, control | track by element; "" accepts text, icon, many | – | – | needs-text | applies on submit → ui-checkbox |
| radio-group | group, form-control | "" accepts option, group, many | – | on option: checks the one with its value; one tab stop | needs-name | many options → ui-select |
| radio | option, control | mark by element; "" accepts text, icon, many | – (context derived) | – | needs-text (counter: a radio alone, breaks context); `value` required | – |
| stack | group | "" accepts anything | – | – | – (counter: `gap="large"`) | – |
| card | surface | heading by element accepts text; description by author accepts text; "" anything; actions by author accepts action, many | – | – | – (counter: a ui-input in actions, breaks accepts) | – |
| join | group | "" accepts form-control, many | – | on form-control: joined in a row, outer corners only | join-needs-joinable | – |
| tier | page | "" anything | – | on `*`: sets the text size and the space | – (counter: `tier="marketing"`) | – |

Builders write the prose fields: `use`, `means`, `reach`, `valueNotes`, `why` and `does`. The text comes from today's `summary`, `notes` and `a11y` and states nothing new.

**STEPS**

**Lane 1 `manifest-schema`: the machine gate.**
- **Owner:** a general agent on opus.
- **Folder:** `scripts/`.
- **Rebase onto:** `main` after `loop/layers` L1 merges. `test-split` and `contrast` are already in `main`, which I checked. First, grep L1's `check.mjs` and `lib.mjs` for every read of `.level` and of `example`. L1 renames `componentCss` to `kitCss` and runs the props and headless lines over four registries. Every `level` read goes through one `kindsOf()`.
- **Files:**
  - `kit/manifest.ts`: the types in DESIGN 1–8, optional during the transition. `LayerManifest` keeps its own `level`, including `'region'`.
  - `kit/choices.ts` (new): the five choices.
  - `scripts/validate.mjs` (new).
  - `scripts/lib.mjs`: `catalog()`, `catalogJson()`, `catalogText()`.
  - `scripts/build.mjs`: the two writes.
  - `scripts/check.mjs`: the schema lines, the fixture lines, the choices line, the catalog lines in `generated`, the browser `examples` line, and `LAYOUT_TAGS` on `kindsOf`.
  - `package.json`: `scripts.validate`.
  - `docs/loops/manifest-schema/result.md`.
- **Contract:** DESIGN 1–12 as the types and the header comment of `validate.mjs`. No component manifest changes.
- **Observable:**
  - `check` prints `advice  18 manifests are not on the schema yet: icon, …`.
  - `npm run validate -- --fresh -` on `<ui-button variant="big">` exits 1 with `error enum-value`.
- **Proof:**
  - `npm run check:static` is green except `kit/catalog.json is current` and `kit/catalog.md is current`, which are expected red until the gate builds. No lane builds, because `jig/dist` is shared.
  - New line `schema: the validator catches each fault in its fixtures`, on an in-memory fixture catalog:
    - one red and one green markup per built-in and per named rule, each red with exactly that id;
    - the user's three cases: a button in a button is an error, a card in a field is advice, an option outside a select is a `within` error;
    - parser forms: a comment, an upper-case tag, unquoted and bare attributes, `<br>`, `&`, `>` inside quotes, and an unclosed tag (a `parse` error);
    - fragment against document mode.
  - New line `schema: the manifest checks catch each fault in their fixtures`. Each of these is red:
    - an unknown kind;
    - `level` beside `kinds`;
    - `form-control` against the base, both ways;
    - a `ui-` tag in `accepts`;
    - a stray `valueNotes` key;
    - a prop with no role;
    - an unimplemented rule;
    - a rule with no counter-example;
    - a counter-example that trips two rules;
    - a failing fix;
    - an `avoid` with no matching choice;
    - `notes` beside `behaviour`;
    - an unknown key;
    - an undeclared `:state()`;
    - a bad `within`.
  - `generated`: `kit/catalog.md holds no behaviour, tokens, properties, file or class`, built in memory.
  - `node scripts/check.mjs --only icon,button,field,field-group,input,select,option,number,textarea,slider,checkbox,switch,radio-group,radio,stack,card,join,tier`: 18 `examples run` lines per engine pass, on today's examples.
  - Breaks, shown red and then restored:
    - drop `accepts` handling in the validator, and the fixture line goes red;
    - drop the parity normalisation, and a parity line goes red.
- **Review:** medium, one review of the range.
- **Depends on:** `loop/layers` L1. It also writes `scripts/check.mjs`, as bridge step B1 does, so the two run one after the other.

**Lane 2 `manifest-pilot`: S2 the pilot, then S3 batch A.** Both run in this one lane, after Lane 1 merges.
- **S2 pilot.**
  - **Owner:** a general agent on opus.
  - **Folder:** `kit/`.
  - **Files:** `kit/components/button/button.manifest.ts` only.
  - **Contract:** the button row of the table, plus:
    - prop roles: name and value are `id`; disabled and required are `state`; variant, type and size are `config`, each with `valueNotes`;
    - the counter-example `<ui-button><ui-icon name="trash"></ui-icon></ui-button>` breaks `icon-only-needs-name`, and its fix adds `aria-label="Delete"`;
    - `examples`: an icon-only button with `aria-label`, and a quiet button;
    - `behaviour` is the two notes, verbatim; `status` is stable.
  - **Proof:** `node scripts/check.mjs --only button`. These pass:
    - `kit/button: the manifest holds to the schema`;
    - its examples line;
    - `ui-button examples run` in all three engines.

    The advice line lists 17. Break: remove the fix's `aria-label`, and the line goes red.
  - **Review:** high (the pilot). It is reviewed before S3 starts.
- **S3, three builders in one message**, each copying the pilot and its own table rows:
  - (a) `field`, `field-group`;
  - (b) `icon`, `option`, `radio`;
  - (c) `stack`, `card`, `join`, `tier`. In `join`'s `what`, `ui-number` is dropped: `number.css` does not read `--radius-start`. The builder says so in its report.
  - **Files:** only those manifests.
  - **Proof:** `--only <own ids>`, every line of those ids green.
  - **Review:** one review of the batch's range, not waited on.

**Lane 3 `manifest-controls`: S4 batch B, then S5 the close.** It starts after Lane 2 merges and after `loop/change-controls` (bridge lane B) merges. That lane writes `events` in exactly these eight manifests.
- **S4, three builders in one message:**
  - (d) `input`, `number`, `textarea`;
  - (e) `checkbox`, `switch`, `slider`;
  - (f) `select`, `radio-group`.

  The `beforechange` entry each already has becomes `{ name, when, detail: "{ key, value, previous, reason, source, event }", value: "event.detail.value" }`, with the same `when` text. Proof: `--only <own ids>`.
- **S5 close.**
  - **Owner:** a builder.
  - **Folder:** `scripts/`.
  - **Files:** `kit/manifest.ts`, `scripts/validate.mjs`, `scripts/lib.mjs`, `scripts/check.mjs`, `package.json`, `docs/loops/manifest-controls/result.md`.
  - **Contract:**
    - In `kit/manifest.ts`: `kinds`, `use`, `effects`, `rules`, `counterExamples` (at least one), `behaviour`, `status` and object `states` become required; `level` and `notes` leave `ComponentManifest`.
    - In the check and the validator: the `level` fallback and the advice line are deleted.
    - Every named rule must be used by at least one manifest.
    - The user's three cases run on the real catalog.
    - The examples of every recipe in `kit/recipes/registry.ts` are validated as documents, if L2 has landed.
    - `package.json` gets `exports["./catalog.json"]`.
  - **Proof:** `npm run check:static` green except the catalog's current lines. A fixture manifest without `kinds`, or with `level`, is red.
- **Review:** one review of S4 and S5's range.

**PARALLEL**
- Lane 1 runs alone, but it can run at the same time as bridge lane A, bridge C1 and layers L2–L4, because no file is shared. It runs one after the other with bridge step B1, since both write `check.mjs`.
- Inside Lane 2, S3's three builders run at once after the pilot's review.
- Inside Lane 3, S4's three builders run at once, then S5.
- **If `loop/change-controls` is late:** Lane 3 may run first. The fold for bridge B's builders is then to write `beforechange` in the shape above and to keep `role`, `valueNotes` and the other new fields intact.

**FOLDS** (the orchestrator does these at the merge; each is an edit in place, so no line count changes)
- **Lane 1:**
  - Root `CLAUDE.md`: the "Never edit a generated file" line gains `kit/catalog.json`, `kit/catalog.md`. The line "A manifest is the contract…" gains: "To generate markup, read `kit/catalog.md` and check it with `npm run validate`."
  - `scripts/CLAUDE.md`, line by line:
    - the `lib.mjs` line gains "; `validate.mjs` checks markup against `kit/catalog.json`, for check and by hand";
    - the build row lists the two catalog files;
    - the token-block fixture line gains "`schema: the validator catches each fault in its fixtures` does the same";
    - the `package.json` line of item 2 gains "Each manifest holds to the schema of `kit/manifest.ts`; its examples pass `validate.mjs`, each counter-example fails for its rule alone; `kit/choices.ts` agrees with each `avoid`; the catalog files are current" (about 56 words);
    - item 6's "Every box, padding…" line (23 words) gains "Each component has `ui-<id> examples run` per engine: mounted, defined, the same parse tree, created parts declared, valid after upgrade."
  - `kit/CLAUDE.md`:
    - the tree line becomes `components/registry.ts  every component; recipes/, blocks/, shells/: the layers above; choices.ts, catalog.json, catalog.md: which to use, generated`;
    - the Consume line becomes "To use a component, read `components/<id>/<id>.manifest.ts`: `use`, `props`, `children`, `rules`, `examples`; to generate markup, `catalog.md`, checked by `npm run validate`";
    - Author step 3 gains "Fill the schema in `manifest.ts`: `kinds`, `use`, structured `children`, a counter-example per rule."
  - `docs/decisions.md`: the next free D number, for kinds replacing `level`, the two severities, and the committed catalog.
  - `docs/STATE.md`: "0 of 18 on the schema".
- **Lane 2:** `docs/STATE.md`, 10 of 18. A Known gap: `ui-number` in a `ui-join` keeps its own corners.
- **Lane 3:**
  - `docs/STATE.md`: Works; "Next" item 6 removed; a new register entry `Q<next>` holding the picks below.
  - Delete `docs/manifest-review.md` and its row in `docs/registry.ts`. The schema's documentation is now `kit/manifest.ts`.
  - Bump the version, build, then gate.
  - `.claude/settings.json` is not touched, because its deny list is Q7.

**PICKED, NOT CONFIRMED**
1. The kinds for each component as in the table:
   - `ui-radio` is `option` + `control`, and `ui-radio-group` is `group` + `form-control`;
   - `form-control` is derived from the base.
2. No `region` kind is added. Layer manifests keep `level` in this goal, and the validator does not look inside block and shell tags; their migration is a later goal.
3. The interactive discriminator for error against advice.
4. The meanings of `accepts`, `count` and `text`:
   - `accepts` covers direct children, and leaving it out means anything;
   - `count` defaults to `many`;
   - the `text` tag list;
   - the kind `option` wins over a native `<option>`.
5. `within` means some ancestor matches, so "at any depth" still holds and a nested option is only advice.
6. Fragment mode for examples, and document mode for counter-examples, fixes and generated markup.
7. Seven named rules live in the validator, and a manifest opts in by id. A counter-example must produce exactly one error, with `context` suppressed under `within`.
8. At least one counter-example per manifest.
9. `example` is kept and `examples` added. `notes` becomes `behaviour`.
10. `role` on every prop, `valueNotes` on every enum value, and `required` only on the radio's `value`.
11. All 18 components are `stable`.
12. The five choices with their ids, and the exact-match rule for `avoid`.
13. The catalog's paths and fields: `base` and `load` are included, corrections are in the JSON only, and a version stamp is added.
14. The validator lives in `scripts/` with a CLI (`npm run validate`). It is not shipped for browsers in this goal.
15. The global-attribute allow-list. An `on*` attribute is an error.
16. Upgraded-mode validation and the parse-parity line in the browser.
17. `join`'s sentence is corrected; `number.css` is not changed.
18. No `agent` field now.
19. The transition is marked by `kinds`.
20. The owners: the pilot by opus, the batches by builders.

**RISKS**
- **Rebasing onto L1.** L1 restructures `check.mjs` and `lib.mjs`, so a `level` read that is missed keeps `LAYOUT_TAGS` on the old field. Lane 1's grep is the guard.
- **The parser.** A parser written for this goal can drift from the browser's. The parity line catches it per engine.
- **Upgraded mode.** An element may write an attribute on itself that is not on the global list. If the examples line goes red after upgrade, the list is widened in the validator; it is never fixed in a manifest.
- **The kit suite's 60 s bound per engine.** The examples line adds about 40 mounts per engine. Time it in Lane 1.
- **Prose the gate cannot prove.** `use`, `means`, `reach`, `valueNotes`, `why` and `does` are checked by review only. This is the D22 lesson about sentences that are not quite true.
- **Counter-examples that cannot trip one rule alone** come back as plan defects for that row.
- **Known gaps this touches:**
  - "`ui-select` is not in `ui-join`": `join-needs-joinable` turns it into an error;
  - `ui-number` in a join is a new finding;
  - "a page's own native control inside `ui-field` only" (Next item 10) is not narrowed here; `native-control` keeps today's layout-only set.
- **The slider's name.** `needs-name` accepts a `ui-field` around a control, but the slider's `a11y.name` does not mention one. Builder (e) confirms against field's note ("the first form-associated element that is not a `ui-button`") and corrects the sentence if needed.
- **Line budgets.** After the bridge folds, `kit/CLAUDE.md` is at 60 of 60 and `scripts/CLAUDE.md` is at 60 of 60, so every fold above must stay an edit in place of 70 words or fewer. A second added line forces a merge of two lines.
- **Wall time.** Lane 3 waits on bridge lane B. If the fallback order is used instead, bridge B's builders must keep the new fields intact.

