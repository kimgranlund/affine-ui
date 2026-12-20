# demo/

A page that uses the kit the way an application would. It is the reference for consuming the kit, and holds an element of every registered component; an undecided idea is tried as a prototype (root `AGENTS.md`, Where things are).

```
index.html   the page: "Recent builds", a real form, the three form layouts, a scope with a font-size slider, tiers, a section for each family of newer components (menus to the command palette), and a component grown on the page
demo.js      two components defined for the demo, and the page wiring (their CSS is in index.html)
dist/demo.html   GENERATED, not in git (D63; npm run build): publish a green batch's copy, never edit (every stylesheet and demo.js inlined)
icons.js     the icons the pages draw, as path data, registered first; the CDN is off in the built file only (its `affine-icons` line, D71)
shell.html   the App Shell page: `shell-app` with its sidebar and a main; `check` loads it as a page (not built into `dist`; on GitHub Pages from its source, D241)
shell.js     its define imports: the shell's define file and the components its content uses, never the shell's private folder
chat.html    the chat page: `shell-app` with `a.nav-item` conversations, a sticky header, `block-transcript` of turns, a trace and `renderProse` text, and a sticky dock with `block-composer`; `check` loads it as a page (not built into `dist`)
chat.js      its define imports, the answer written by `renderProse`, a reply streamed on a timer, Stop, the composer's queue and the files chip
```
