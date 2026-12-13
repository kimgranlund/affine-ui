# demo/

A page that uses the kit the way an application would. It is the reference for consuming the kit, and holds an element of every registered component; an undecided idea is tried as a prototype (root `CLAUDE.md`, Where things are).

```
index.html   the page: "Recent builds", a real form, the three form layouts, a scope with a font-size slider, tiers, a section for each family of newer components (menus to the command palette), and a component grown on the page
demo.js      two components defined for the demo, and the page wiring (their CSS is in index.html)
dist/demo.html   GENERATED, not in git (D63; npm run build): publish a green batch's copy, never edit (every stylesheet and demo.js inlined)
icons.js     the icons the pages draw, as path data, registered first; the CDN is off in the built file only (its `affine-icons` line, D71)
shell.html   the App Shell page: `shell-app` with its sidebar and a main; `check` loads it as a page (not built into `dist`, not published)
shell.js     its define imports: the shell's define file and the components its content uses, never the shell's private folder
chat.html    the chat page: `shell-app` with `a.nav-item` conversations, a sticky header, `block-transcript` of turns, a trace and `renderProse` text, and a sticky dock with `block-composer`; `check` loads it as a page (not built into `dist`)
chat.js      its define imports, the answer written by `renderProse`, a reply streamed on a timer, Stop, the composer's queue and the files chip
```

## Consume

`npm run serve`, then open `/demo/`. It needs a server: a browser will not load modules from `file://`.

## Author

- Use only public surface: elements, attributes, the children and parts a manifest lists, events, tokens. If the demo needs a rule that reaches past a component's parts, the component is missing something; fix the component.
- No length literals here either. Page layout uses `--page-margin`, `--levels-surface-padding`, `--control-row-gap` and the `ty` type classes.
- When you add a component to the kit, add it to the form or to a section here. `check` fails for a registered component the page holds no element of, unless its manifest has `within` and the page holds one of those containers. A tag only inside a `<template>`, a comment or a script's text is not held.
- When a page puts a kit control in a box with `overflow`, leave room for its focus ring: `overflow-x: auto` also clips the block axis and a descendant's outline, and Firefox makes a box that scrolls a Tab stop. Prefer no box; `check` measures the code field's and the tab panel's outline against every clipping ancestor.
- "Recent builds" at the top holds the last three things built, newest first, each with its date, version, a live example and a link to where it is used. When you add something to the page, add its card first and remove the oldest.
- `shell.html` links the sidebar's CSS before `app.css`, as `kit/shells/CLAUDE.md` says; `check` loads every `demo/*.html` and fails on an error or an undefined `ui-`, `block-` or `shell-` tag.
- When a card names a new icon, register its paths in `icons.js` in all three weights (bold, regular and light, which sm, md and lg draw): a published page cannot fetch them, and `check` fails on a blank `ui-icon`.
- `DemoRating` in `demo.js` is the worked example of a control grown from `UIFormElement` outside the kit. Keep it small.
