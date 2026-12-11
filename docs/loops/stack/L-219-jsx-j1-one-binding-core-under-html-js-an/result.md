# L-219 result

Status: record.

J1 of `docs/loops/jsx-core/plan.md`: `kit/core/bind.js` (new) is the one place a template or a description writes the DOM; `html.js` and `jsx.js` call no `setAttribute`, `toggleAttribute`, `addEventListener`, `moveBefore` or `insertBefore` of their own. Both headers say "imports signals.js and bind.js"; bind.js's header lists its whole surface.

## Red before

Ten matrix rows "html and jsx bind alike: ..." and one unit test "bind: ..." in `kit/test/templates.test.js`. Red on the old files (before bind.js existed): Chromium 9 and Firefox 9: aria booleans (html), a function in a property hole (jsx), ref cleanup (jsx), events (html: no `[fn, options]`, listener kept after removal), non-string iterables (jsx), `bool:` (jsx), the mutation count (html: 4 records for a re-render that changes nothing, read with aria left out), the keyed focus row (html: focus lost, element reconnected) and the bind unit test (module missing). WebKit 8: the same but the keyed row, which is skipped where `moveBefore` is missing (Playwright's WebKit has none). Green before, kept as controls: plain attributes, children.
The handleEvent row is green on the old jsx: a native listener already calls `handleEvent` and `this` is the element; the plan listed it as red, it is not. The row is red for html through `[fn, options]` and removal.

## Green after

`--only templates,jsx,element,agent-demo`: 628 passes; `--only pages` (demo, jig): 659; `--static`: 497 passes. Each "alone is green".

## What a page using html.js sees (for the news entry)

- `aria-*=${true|false}` writes "true" or "false" (before: "" and removed). Breaking for a page that relied on removal.
- A hole is written only when its value differs: fewer mutation records for an attribute or boolean re-written with the same value; no value changes.
- `repeat` moves a kept row with `moveBefore` where the browser has it (Chromium, Firefox now): focus and state in a moved row survive, and a custom element that defines `connectedMoveCallback` is told "moved" and is not disconnected and connected again (UIElement does). Without `moveBefore` (WebKit): `insertBefore`, as before in effect (before: a Range).
- An `@event` hole accepts `[fn, options]` (options read once) and a `{ handleEvent }` object as before; its listener is now removed when the template is disposed (before it stayed on the element).
- A property hole (`.name=${v}`) writes only when `el.name` differs (Object.is): a setter that must run on an equal value is no longer called.
- Unchanged: element holes (`<div ${fn}>`; now through `bindRef`, same untracked call, cleanup on removal), text, templates, lists.

jsx.js (no kit user): a function in a `prop:` hole is the value, not live (`'prop:count': () => () => n++` became `() => n++` in `jsx.test.js`, the one existing test changed); `ref` cleanup; any non-string iterable as a child; `bool:name={x}`; `[fn|obj, options]` for `onX` and `on:x`; ref runs untracked.

## Picks, not confirmed

- bind.js names: `Region.set(value)` hands a template, description or list to `hook(value, region)`; the hook empties the region itself. html's `ChildPart extends Region` (its `set` is Region's; the old `set(value, owner)` became `setValue`).
- `listen` wraps every handler (a function called with `this = el`), so the removal stop is exact; html's one listener is a dispatcher passed to it.
- `isLive` kinds: 'text' | 'attr' | 'bool' | 'prop' | 'child' | 'event'.
- `setProperty` skips an Object.is-equal value (the plan's "only when differs").
- A string-like bigint child is text. A jsx iterable child is built once (a generator is consumed once).
- The `UIElement` idiom `this.use((el) => mount(view, el))` is in jsx.js's header, as the plan said (checked in `element.js`: `use` calls the stop on abort).

## Left

- J2 and J3 (the check lines on `h(` tags and on "one core") are not built: no check yet refuses a `setAttribute` in html.js or jsx.js.
- `kit/CLAUDE.md`'s core listing does not name bind.js (out of scope, at budget).
- The keyed focus row was run in Chromium and Firefox only; WebKit skips it.
- No screenshots (no look changes). Full `npm run check` not run (batch's job).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **One binding core (L-219, D125, D128).** `kit/core/bind.js` under `html.js` and `jsx.js`. Breaking for a page through `html.js` (for the next news entry): an `aria-*` hole writes "true"/"false" (false removed it); attribute, boolean and property holes write only when the value differs; `repeat` moves kept rows by `moveBefore` where it exists (focus survives); an `@event` hole takes `[fn, options]` and its listener goes with the template. `kit/CLAUDE.md`'s core line does not name `bind.js` yet (J4). Not reviewed.

- **One binding core (D125, D128):** L-219 (`kit/core/bind.js` under `html.js` and `jsx.js`; breaking for a page: an `aria-*` hole holding `false` or `true` writes that word, so a `cond && 'text'` label needs `cond ? 'text' : null`), L-241 (the check reads the tags `h()` writes; one binding core), L-242 (`affine-ui/jsx-runtime`, an automatic runtime for pages). J5 built as L-243 (`affine-ui-catalog/jsx`, a generated `jsx.d.ts`, checked by `tsc` in both JSX modes with eight bad files and seven mutations; TypeScript 7.0.2 a devDependency, a pick; a hyphenated attribute name is not checked by TypeScript; L-256 names it in the catalog README). J6 built as L-244 (a block may name a `view` module, `<id>.view.js`, importing only `jsx.js`, `signals.js` and `bind.js`, whose examples pass the validator; no block has one yet, so fixtures alone prove it; picks in its `result.md`). J7 built as L-245 (`kit/blocks/jig/jig.view.js`: the jig's dial rows, groups, Fine tuning and read-outs by `h()`, its panel markup equal to a pinned snapshot of the old one; the manifest names no view until J9, so the view line does not yet read it). J8 built as L-246 (the jig's hero, levels and schematic by `h()`, each pinned to a snapshot of the old markup in three engines, the schematic's numbers masked); J9 built as L-247 (the jig's lists, options and whole canvas by `h()`, no `innerHTML` left in `jig.js`, the manifest names `view: "jig.view.js"`; the canvas has no example, since its nested field has help and no label, which the validator refuses).
