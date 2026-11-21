# demo/

A page that uses the kit the way an application would. It is the reference for consuming the kit, and the place to try a new component in context.

```
index.html   the page: a real form, the three form layouts, a scope with a font-size slider, tiers, and a component grown on the page
demo.js      two components defined for the demo, and the page wiring
```

## Consume

`npm run serve`, then open `/demo/`. It needs a server: a browser will not load modules from `file://`.

## Author

- Use only public surface: elements, attributes, slots, events, tokens. If the demo needs to reach into a shadow root, the component is missing something; fix the component.
- No length literals here either. Page layout uses `--page-margin`, `--surface-padding`, `--row-gap` and the `ty` type classes.
- When you add a component to the kit, add it to the form or to a section here.
- `DemoRating` in `demo.js` is the worked example of a control grown from `UIFormElement` outside the kit. Keep it small.
