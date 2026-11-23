# kit/

Light-DOM web components that read the tokens. The element is the control, its children are the page's own, and its look is one CSS file. No shadow root, no dependency, no build step for the modules.

```
core/signals.js      signal, computed, effect, scope, untracked, settled, scheduled
core/html.js         html`…`, render, repeat, when, classes (a page's own elements); core/jsx.js: h, Fragment, For, mount (JSX needs a compile step)
core/context.js      createContext; provide and consume travel as a context-request event
core/element.js      UIElement, define: props, parts, effects, listeners, behaviours, proposeChange, static agent
core/form.js         UIFormElement; core/change.js: beforechange, withSource, sourceOf
core/dialog.js       openDialog: the dialog recipe's script (kit/recipes/dialog); core/agent.js: createAgent (snapshot, act, query, subscribe), agentTools, registerTools
core/popup.js        anchorPopup, showPopup, hidePopup, onToggle: a top-layer popup placed by CSS anchors; core/dismiss.js: dismissable, the stack of open layers (Escape, outside, focus)
core/roving.js       roving, gridNav: arrow keys over a composite or grid; core/typeahead.js: typeahead; core/disclosure.js: disclosure (aria-expanded and -controls); core/live.js: announce
components/registry.ts            every component; recipes/, blocks/, shells/: the layers above; choices.ts, catalog.json, catalog.md: which to use, generated
components/<id>/<id>.js           the class: importing it registers nothing; <id>.define.js registers it
components/<id>/<id>.css          its look: plain CSS on the tag, in the cascade layer `kit`
components/<id>/<id>.manifest.ts  its contract, typed by manifest.ts (kit/manifest.ts)
components/toggle/                UIToggleElement and toggle.css, shared by checkbox and switch (not an element)
components/text/                  UITextElement and text.css, the base of input, number and textarea (not an element)
components/shared.js              press, tabStop, place, anchored (a popup's placement and dismissal)
test/                signals tests (Node) and the browser suite
```

Each `core/` file starts with a comment that documents its whole surface. Read that header, not the body.

## Consume

```html
<link rel="stylesheet" href="tokens/tokens.geometry.css">
<link rel="stylesheet" href="tokens/tokens.color.css">
<link rel="stylesheet" href="tokens/tokens.motion.css">
<link rel="stylesheet" href="tokens/reset.css">
<link rel="stylesheet" href="kit/components/<id>/<id>.css">
<script type="module" src="kit/components/<id>/<id>.define.js"></script>
```

One link and one script line per tag used. A define file registers only its own tag, so `ui-select` also needs `option.define.js` and `ui-radio-group` needs `radio.define.js`.

A page links each CSS file once, after its base's (`text/text.css` before `input`, `number` and `textarea`; `toggle/toggle.css` before `checkbox` and `switch`), and the order of the files is the cascade order.

- To use a component, read `components/<id>/<id>.manifest.ts`: `use`, `props`, `children`, `rules`, `examples`; to generate markup, `catalog.md`, checked by `npm run validate`.
- **Markup is the API.** `children` says what goes inside: a part is a child marked `data-part="<name>"`, written by the author (`by: "author"`) or created by the element (`by: "element"`).
- **No kit component wraps a native input, select or textarea.** `ui-input`, `ui-number` and `ui-textarea` grow from `UITextElement`, which owns an editable `data-part="text"` span; `ui-slider` and `ui-select` are themselves the control. `value` is a property, never written back to an attribute; the `value` attribute is `defaultValue`. Only `ui-field`'s `<label>` and the hidden submit `<button>` of `ui-button type="submit"` are native parts.
- **Restyle with plain CSS.** Kit rules sit in `@layer kit`, so any unlayered rule on the tag or a part wins. That cuts both ways: a bare `label {}` rule also beats the kit (it styles no native tag, but `ui-field` creates a `<label>`); put such rules in a layer before `kit`. Examples: `ui-button { … }`, `ui-field > [data-part="label"] { … }`, `ui-checkbox:state(checked) { … }`.
- A prop is a property and a kebab-case attribute. Custom states (`:state(checked)`, `:state(disabled)`) are listed in the manifest.
- **Icons:** `<ui-icon name>` takes a Phosphor icon name and loads its file once from a CDN at run time. `registerIcons({ name: pathData })` draws your own or works offline; `setIconSource()` changes or turns off the source (see the icon manifest).

## Author a component

1. Pick the base: `UITextElement` for typed text, `UIToggleElement` for a checked control, `UIFormElement` if the element itself holds a form value or is a button, else `UIElement`.
2. Copy the nearest folder: `checkbox/` for a control with a created mark, `input/` for typed text (`text/text.css` selects by tag: add the new tag to it, or the text part gets no `white-space` and no placeholder), `slider/` for a control that draws its own parts, `select/` for a popup list, `card/` for a container, `radio-group/` with `radio/` for a provider and its consumers, `stack/` for CSS only.
3. Write `<id>/<id>.js` (the class, which registers nothing), `<id>/<id>.define.js`, `<id>/<id>.css` and `<id>/<id>.manifest.ts`. List every prop, inherited ones included. Fill the schema in `manifest.ts`: `kinds`, `use`, structured `children`, a counter-example per rule.
4. Add it to `components/registry.ts`.
5. Add a test to `test/<id>.test.js` (a new file goes in the list in `test/suite.js`; helpers come from `test/harness.js`) that mounts it in a real `<form>` or scope and measures it. Type, press and drag through `drive(...)`: a synthetic event is untrusted. The suite cancels `invalid`.
6. `npm run build && npm run check`.

Rules:
- **No shadow root, no slot, no stylesheet in script.** `check` fails on `attachShadow`, `<slot>` or `var(--` in a component's `.js`.
- **Never move, wrap or remove a child the author wrote.** A part the element needs comes from `static parts` through `this.ensurePart(name)`: the author's if there is one, else created at the start or end, marked `data-created`.
- **A binding is one effect that writes one thing**, and writes only when the value differs: an observer that sees its own write loops forever.
- **CSS.** One file, every rule inside `@layer kit`, every selector starting at the tag. Children by `>` and `data-part`. Keep `[hidden] { display: none }` for the root and its parts.
- **CSS cannot see a text node.** Where an edge depends on what is there, pad for text and pull an icon in, as `button.css` does. **Geometry:** an icon box is `--slot` square, one `--margin` from the outer edge, text two; a nested control is `--nested-height` tall.
- **Properties.** The first rule in `@layer kit` is `/* tokens */` and one rule on the bare tag: one `--_<id>-<role>: var(--<id>-<role>, <default>);` per line, over a token or a literal. Each variant, state and look literal has its own (`--<id>[-<variant>][-<state>][-<part>]-<role>`). Styling rules read only these and the channels (`--pn`, `--rows`, `--popup-*`, `--radius-start`/`-end`, `--tw`/`--th`/`--at`). The kit never declares a public name; a page sets one anywhere up the tree.
- **Parts.** The component owns its parts' geometry: a property resolves on the component's tag; a part only inherits it; an ancestor of the component may set the public name. To change a part, set the component's own property or make the component itself the scope.
- **Parts, scopes.** With the token files linked, a part with `class="scope"` inside a component does not rescale what the component sets on it; without them a fallback's `em` resolves on the part, nine on purpose (`docs/model.md`).
- **Lifecycle.** Start everything in `connected()` with `this.effect`, `this.listen`, `this.use`, `this.provide`, `this.consume`. They stop on disconnect; do not write teardown.
- **Timing.** A manifest states a moment as "settled when `settled` resolves"; tests `await el.settled`. It waits for effects, holds and mutation observers, never for the network, an undefined element or other observers (IntersectionObserver); a disconnected element is settled at once. New deferred work is a promise, `async` and `await`; `hold()` it if `settled` must wait. Older code still uses a timer, `queueMicrotask` or a `.then` chain (`field.js`, `text.js`, `icon.js`).
- **Forms.** A custom control overrides `formValue()`, `problem()` and `restore()`; it changes its value only through `this.proposeChange(key, value, { reason, event })`, which fires `beforechange`, then `input` and `change`, and declares `static agent` (`core/element.js`). Its own handlers check `isDisabled`: the browser does not stop a custom element's input when disabled.
- **Accessibility.** `static role` puts the role on the element; `tabStop()` and `press` give it a tab stop and keys. Never overwrite an `aria-label` or `tabindex` the author wrote.

- **Tests of a guard.** When a test asserts a guard makes a repeated call harmless, or names a direction, use a fixture where the wrong path lands somewhere else (a second user of the shared thing, a third item), because a sole user or a two-item wrapping list passes with the code removed.

Known gaps are in `docs/STATE.md`.
