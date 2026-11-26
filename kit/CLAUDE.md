# kit/

Light-DOM web components that read the tokens. The element is the control, its children are the page's own, and its look is one CSS file. No shadow root, no dependency, no build step for the modules.

```
core/                 one file per concern; each opens with a comment that documents its whole surface: read that, not the body
  signals.js html.js jsx.js context.js      state and scopes; templates (jsx.js: h, For, mount; JSX needs a compile step); provide and consume
  element.js form.js change.js agent.js     UIElement and define; UIFormElement; beforechange, withSource; the agent bridge (D31)
  popup.js dismiss.js roving.js typeahead.js disclosure.js live.js   shared behaviour (D32); dialog.js, toast.js: the dialog's and the toast's pattern scripts
components/registry.ts            every component; patterns/, blocks/, shells/: the layers above, each with its CLAUDE.md
components/<id>/<id>.js           the class: importing it registers nothing; <id>.define.js registers its tag
components/<id>/<id>.css          its look: plain CSS on the tag, in the cascade layer kit
components/<id>/<id>.manifest.ts  its contract, typed by kit/manifest.ts
components/toggle/, text/         bases, not elements: UIToggleElement (checkbox, switch), UITextElement (input, number, textarea), each with a CSS file
components/shared.js              press, tabStop, place, anchored; option/context.js: SelectContext (select, listbox); icon/marks.js: the kit's glyphs
choices.ts, catalog.json, catalog.md   which to use when; the catalog is generated from the manifests, not in git (npm run build)
test/                 suite.js (FILES) runs each <name>.test.js over harness.js; cases.js (reach cases, FROZEN); conformance.js; beforechange/
```

## Consume

```html
<link rel="stylesheet" href="tokens/tokens.geometry.css">
<link rel="stylesheet" href="tokens/tokens.color.css">  <!-- Display P3; tokens/tokens.color.srgb.css instead (or after) for sRGB -->
<link rel="stylesheet" href="tokens/tokens.motion.css">
<link rel="stylesheet" href="tokens/reset.css">
<link rel="stylesheet" href="kit/components/<id>/<id>.css">
<script type="module" src="kit/components/<id>/<id>.define.js"></script>
```

- One link and one script line per tag used. A define file registers only its own tag, so a container also needs its items': `option.define.js` for `ui-select` and `ui-listbox`, `radio.define.js`, `menu-item.define.js`, `tree-item.define.js`, `button.define.js` for `ui-toggle-group`, `disclosure.define.js` for `ui-accordion` (each manifest's `children`). Link each CSS file once, after its base's (`text/text.css`, `toggle/toggle.css`); the order of the files is the cascade order.
- To use a component, read `components/<id>/<id>.manifest.ts`: `use`, `props`, `children`, `rules`, `examples`; to generate markup, `catalog.md`, checked by `npm run validate`, which also reads the patterns, blocks and shells in it.
- **Markup is the API.** `children` says what goes inside: a part is a child marked `data-part="<name>"`, written by the author (`by: "author"`) or created by the element (`by: "element"`). A prop is a property and a kebab-case attribute; custom states (`:state(checked)`, `:state(disabled)`) are listed in the manifest.
- **No kit component wraps a native input, select or textarea.** `ui-input`, `ui-number` and `ui-textarea` grow from `UITextElement`, which owns an editable `data-part="text"` span; `ui-slider`, `ui-select` and `ui-listbox` are themselves the control. `value` is a property, never written back to an attribute; the `value` attribute is `defaultValue`. Native parts: `ui-field`'s `<label>`, `ui-button type="submit"`'s hidden `<button>`, `ui-upload`'s hidden file `<input>` (D57).
- **Restyle with plain CSS.** Kit rules sit in `@layer kit`, so any unlayered rule on the tag or a part wins. That cuts both ways: a bare `label {}` rule also beats the kit (`ui-field` creates a `<label>`); put such rules in a layer before `kit`. Examples: `ui-button { … }`, `ui-field > [data-part="label"] { … }`, `ui-checkbox:state(checked) { … }`.
- **Sizes.** `ui-checkbox`, `ui-radio`, `ui-switch`, `ui-radio-group` and `ui-slider` take `size` sm, md or lg, the icon sizes (D35); md, the default, is a button's md icon, and lg fills the slot. A radio with none takes its group's. Nested in a `ui-input`, a switch or checkbox is md or sm, a button sm: the validator refuses larger.
- **Icons:** `<ui-icon name>` loads a Phosphor icon by name once from a CDN, in its size's weight: sm bold, md regular, lg light. `registerIcons(paths, weight)` works offline (register every weight your sizes draw); with no weight, one drawing for all; `setIconSource()` changes or turns off the source.

## Author a component

1. Pick the base: `UITextElement` for typed text, `UIToggleElement` for a checked control, `UIFormElement` if the element itself holds a form value or is a button, else `UIElement`.
2. Copy the nearest folder: `checkbox/` for a control with a created mark, `input/` for typed text (add the tag to `text/text.css`, which selects by tag), `slider/` for a control that draws its parts, `listbox/` for a list with an active item, `popover/` or `menu/` for a top-layer popup, `tree/` with `tree-item/` or `radio-group/` with `radio/` for a provider and its items, `disclosure/`, `card/`, `stack/` for CSS only.
3. Write `<id>/<id>.js` (the class, which registers nothing), `<id>/<id>.define.js`, `<id>/<id>.css` and `<id>/<id>.manifest.ts`. List every prop, inherited ones included. Fill the schema in `manifest.ts`: `kinds` (held to `a11y.role`), `use`, structured `children`, a counter-example per rule.
   If it takes focus, fill `a11y.apgPattern`, `tabStops` and `keymap` (`KeyRow`): `check` runs every row in three engines with trusted keys, then again disabled, and reads names, owners, Tab stops and the focus ring. A sentence a row cannot prove (a held key, a timer) goes in `behaviour`. A state the reach lines cannot reach alone takes a `drive`.
4. Add it to `components/registry.ts`, between its lane's two lines if it has a section, link its CSS in `test/index.html` (the suite's and reach lines' page), and put an element of it on `demo/index.html` (`demo/CLAUDE.md`; `check` fails without).
5. Test it in `test/<id>.test.js`, listed in `test/suite.js`: it imports its own define file (`harness.js` defines only the 18 of `FROZEN`), mounts in a real `<form>` or scope, and has one test named "geometry at 10, 14 and 22px". Type, press and drag through `drive(...)`: a synthetic event is untrusted. The suite cancels `invalid`.
   A control whose `static agent` has a key also gets `test/beforechange/<id>.js` (rows as `test/beforechange.test.js` describes; it imports its define file). A sandboxed frame cannot load modules from the test server (no CORS): load `kit/test/kit.iife.js` and report by `postMessage`.
6. While building, `npm run check:static` and `node scripts/check.mjs --only <id>`; then `npm run build && npm run check`.

Rules:
- **No shadow root, no slot, no stylesheet in script** (`check` fails on `attachShadow`, `<slot>` or `var(--` in a component's `.js`). **Never move, wrap or remove a child the author wrote.** A part the element needs comes from `static parts` through `this.ensurePart(name)`: the author's if there is one, else created at the start or end, or inside the part its `in` names, marked `data-created`.
- **A binding is one effect that writes one thing**, and writes only when the value differs: an observer that sees its own write loops forever. When a container takes over a `tabindex` another behaviour writes, test it nested in itself, because two observers that undo each other's write never settle and hang the page.
- **CSS.** One file, every rule inside `@layer kit`, every selector starting at the tag. Children by `>` and `data-part`. A rule that sets `display` beats the UA's `[hidden]`: keep `<tag>[hidden] { display: none !important }`, and the same for each part whose `display` you set, and test a hidden one.
- **CSS cannot see a text node.** Where an edge depends on what is there, the class marks it as a state and the side pads for what it holds, as `ui-button`'s `:state(icon-start)` does. No negative margin anywhere (D42; `check` fails on one). **Geometry:** an icon box is `--slot` square, one `--margin` from the outer edge, text two; a nested control is `--nested-height` tall.
- **Properties.** The first rule in `@layer kit` is `/* tokens */` and one rule on the bare tag: one `--_<id>-<role>: var(--<id>-<role>, <default>);` per line, over a token or a literal. Each variant, state and look literal has its own (`--<id>[-<variant>][-<state>][-<part>]-<role>`). Styling rules read only these and the channels (`--pn`, `--rows`, `--popup-*`, `--radius-start`/`-end`, `--tw`/`--th`/`--at`). The kit never declares a public name; a page sets one anywhere up the tree.
- **Variants and selectors.** A styling rule may not redeclare a private name, so when a variant changes a length others derive from (a size), give it its own property for each. When a selector is exact only because a surface holds one X, have the validator refuse two before relying on it, because CSS styles whatever markup arrives and a second X silently changes the first.
- **Parts.** The component owns its parts' geometry: a property resolves on the component's tag; a part only inherits it. To change a part, set the component's own property or make the component itself the scope. With the token files linked, a part with `class="scope"` does not rescale what the component sets on it; without them a fallback's `em` resolves on the part (`docs/model.md`).
- **Lifecycle.** Start everything in `connected()` with `this.effect`, `this.listen`, `this.use`, `this.provide`, `this.consume`. They stop on disconnect; do not write teardown. When a container reads a child's state, read the attribute, because a child defined later has no property yet and its upgrade fires nothing the container observes.
- **Timing.** A manifest states a moment as "settled when `settled` resolves"; tests `await el.settled`. It waits for effects, holds and mutation observers, never for the network, an undefined element or other observers; a disconnected element is settled at once. New deferred work is a promise; `hold()` it if `settled` must wait. `field.js` and `text.js` still use a timer or a microtask.
- **Forms.** A custom control overrides `formValue()`, `problem()` and `restore()`; it changes its value only through `this.proposeChange(key, value, { reason, event })`, which fires `beforechange`, then `input` and `change`, and declares `static agent` (`core/element.js`). Its own handlers check `isDisabled`: the browser does not stop a custom element's input when disabled.
- **Accessibility and dates.** `static role` puts the role on the element; `tabStop()` and `press` give it a tab stop and keys. Never overwrite an `aria-label` or `tabindex` the author wrote. When formatting dates for a Gregorian grid with `Intl`, pass `calendar: 'gregory'`, because fa, th and (in WebKit) ar-SA default to another calendar.
- **Lists.** An item that is not drawn (hidden, or inside a hidden element or a closed group) is never active, focused or picked: give `roving` and `typeahead` only drawn items, and `typeahead` a `label` when an item holds others. Test a hide by a style, a class and `visibility` as well as by `hidden`, because the tab stop and the keys silently keep a gone item.
- **Reveal and direction.** Moving the active item scrolls its row into view by the least amount; the focus a pointer press gives must not reveal the row that was active, or the click lands elsewhere. When a parent lays out its children by direction, do not rest on a logical property declared on the child, because it resolves against the child's own `dir`; test a child with its own.
- **Popups.** A top-layer popup uses `core/popup.js`, follows its live `:popover-open` (never `event.newState`), and mounts `dismissable` while open: with `popover="auto"` pass `escape: false`, so the browser closes only the topmost layer; a `popover="manual"` one keeps Escape, or hears it itself where an auto list inside must take the first (the trigger's panel).
- **Tests of a guard.** When a guard makes a repeated call harmless or names a direction, use a fixture where the wrong path lands elsewhere (a second user, a third item), because a sole user or a two-item wrapping list passes without it. When a keydown handler changes the state its own branch tests, drive the key held in a form, because the repeat takes the other branch.
- **Stubs and paint.** When a test stubs an environment answer (reduced motion, a timer), rerun each guard's mutation under the stub, because a test whose subject runs only off the stub passes with the guard deleted. When a drawing is a mask or a gradient, assert painted pixels inside and outside its shape, WebKit included, because a computed style passes while the shape is wrong.
- **Observers in tests.** When a test waits for an observer to re-mark after a style change, let the element's first ResizeObserver delivery pass first (two frames after mount), because that delivery re-marks by itself and hides a missing trigger. When a fix replaces a test's fixture, rerun the mutation of each line the old fixture guarded, because the new fixture can pass with an old guard deleted.

Known gaps are in `docs/STATE.md`.
