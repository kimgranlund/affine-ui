# kit/

Web components that read the tokens. No dependency and no build step: plain ES modules.

```
core/signals.js      signal, computed, effect, scope, untracked, settled
core/html.js         html`…`, render, repeat, when, classes
core/context.js      createContext; provide and consume travel as a context-request event
core/element.js      UIElement, css, define
core/form.js         UIFormElement
core/index.js        all of the above from one import
components/registry.ts            every component
components/index.js               every component, defined
components/<id>/<id>.js           the element
components/<id>/<id>.manifest.ts  its contract
components/toggle/toggle.js       UIToggleElement, a shared base (not an element)
components/shared.js              small helpers several components use
manifest.ts          the shape of a component manifest
test/                signals tests (Node) and the browser suite
dist/                GENERATED: the kit as one script, window.AffineUI. Never edit.
```

Each `core/` file starts with a comment that documents its whole surface. Read that header, not the body.

## Consume

```html
<link rel="stylesheet" href="tokens/tokens.css">
<script type="module" src="kit/components/index.js"></script>
```

- To use a component, read `components/<id>/<id>.manifest.ts`: `props`, `slots`, `events`, `states`, `parts`, `a11y`, `example`.
- A prop is a property and a kebab-case attribute. State is styled from outside with `ui-x:state(checked)`, parts with `ui-x::part(input)`.
- Form controls are form-associated: put them in a `<form>` and the browser submits, validates and resets them.
- Icons are registered once: `registerIcons(phosphor)`, or your own `{ name: pathData }` on a 256 grid.
- A page that cannot load modules uses `kit/dist/affine-ui.min.js`, which sets `window.AffineUI`.

## Author a component

1. Pick the base: `UIFormElement` if it has a value a form would submit or can be disabled as a control, else `UIElement`. For a family, share a base as `toggle/` does.
2. Copy the nearest existing folder: `checkbox/` for a toggle, `input/` for a control that wraps a native element, `card/` for a container, `radio-group/` with `radio/` for a provider and its consumers.
3. Write `<id>/<id>.js`. End it with `define('ui-<id>', UIName)`.
4. Write `<id>/<id>.manifest.ts`. List every prop, inherited ones included.
5. Add it to `components/registry.ts` and `components/index.js`.
6. Add a test to `test/browser.test.js` that mounts it in a real `<form>` or scope and measures it.
7. `npm run build && npm run check`.

The pattern:

```js
class UIThing extends UIElement {
  static props = { open: Boolean, tone: { type: String, values: ['plain', 'loud'], default: 'plain' } };
  static styles = css`:host { display: inline-flex; height: var(--control-height); }`;
  connected() { this.listen(this, 'click', () => { this.open = !this.open; }); }   // effects, listeners, providers start here
  render() { return html`<slot></slot><span ?hidden=${() => !this.open}>…</span>`; }
}
define('ui-thing', UIThing);
```

Rules:
- **Geometry.** An icon box is `--slot` square and sits one `--margin` from the outer edge; text sits two. A nested control is `--nested-height` tall and sits one margin from the top, side and bottom. No `px` literal above 2.
- **Reactivity.** Pass a signal or a function into a template hole to update only that hole: `class=${() => …}`, `${this.prop('label')}`. A property hole (`.value=`) takes a signal, not a function: use `this.computed()`.
- **Lifecycle.** Start everything in `connected()` with `this.effect`, `this.listen`, `this.provide`, `this.consume`. They stop by themselves on disconnect; do not write teardown.
- **Slots.** Whether a slot is filled is only known after `slotchange`: track it with `filled()` from `shared.js`.
- **Forms.** Override `formValue()`, `problem()` and `restore()`; list reset props in `static resets`. A native `change` event does not leave a shadow root: re-dispatch it with `change(this)`.
- **Accessibility.** Give a role through `static role` when the element itself is the control, or wrap a native control when one exists. ARIA set on the element does not reach a control in the shadow root: forward it as `button/` does.
- **Context.** A provider hands down a signal. Export the context from the provider's file and name it in both manifests (`provides`, `consumes`).

Known gaps are in `docs/STATE.md`.
