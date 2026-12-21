# demo/ context

How to use and change what is in demo/; what is there is in `demo/INDEX.md`. The root `AGENTS.md` routes here: read this file before editing a file in demo/.

## Consume

`npm run serve`, then open `/demo/`. It needs a server: a browser will not load modules from `file://`.

## Author

- Use only public surface: elements, attributes, the children and parts a manifest lists, events, tokens. If the demo needs a rule that reaches past a component's parts, the component is missing something; fix the component.
- No length literals here either. Page layout uses `--page-margin`, `--levels-surface-padding`, `--control-row-gap` and the `ty` type classes.
- When you add a component to the kit, add it to the form or to a section here. `check` fails for a registered component the page holds no element of, unless its manifest has `within` and the page holds one of those containers. A tag only inside a `<template>`, a comment or a script's text is not held.
- When a page puts a kit control in a box with `overflow`, leave room for its focus ring: `overflow-x: auto` also clips the block axis and a descendant's outline, and Firefox makes a box that scrolls a Tab stop. Prefer no box; `check` measures the code field's and the tab panel's outline against every clipping ancestor.
- "Recent builds" at the top holds the last three things built, newest first, each with its date, version, a live example and a link to where it is used. When you add something to the page, add its card first and remove the oldest.
- `shell.html` links the sidebar's CSS before `app.css`, as `kit/shells/CONTEXT.md` says; `check` loads every `demo/*.html` and fails on an error or an undefined `ui-`, `block-` or `shell-` tag.
- When a card names a new icon, register its paths in `icons.js` in all three weights (bold, regular and light, which sm, md and lg draw): a published page cannot fetch them, and `check` fails on a blank `ui-icon`.
- `DemoRating` in `demo.js` is the worked example of a control grown from `UIFormElement` outside the kit. Keep it small.
