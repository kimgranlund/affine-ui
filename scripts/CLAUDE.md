# scripts/

```
build.mjs   writes every generated file
check.mjs   says whether the repo is sound
serve.mjs   a static server for the demo, the tests and the jig; it also builds `/kit/test/kit.iife.js` (every define file, bundled in memory once per server, on the first request) for `kit/test/parse.html`
lib.mjs     how the generated files are made; build and check share it, so they cannot disagree; `validate.mjs` checks markup against `kit/catalog.json`, for check and by hand
loop.mjs    the build-loop's bookkeeping: `start`, `gate` (build, check, commit only if green), `review`, `reported`, `finish` (merge with the undo point), `now`
```

## Consume

| Command | Does | Exit |
|---|---|---|
| `npm run build` | `tokens/tokens.geometry.css`, `tokens/tokens.color.css`, `tokens/tokens.motion.css`, `kit/catalog.json`, `kit/catalog.md`, `jig/dist/jig.html`, `demo/dist/demo.html` | 0, or throws |
| `npm run check` | All checks below. Read every line: `skip` means an engine was not installed, so that engine is unverified | 0 passed · 1 a check failed · 2 could not run |
| `npm run check:static` | The same without the browser checks. `node scripts/check.mjs --only a,b`: the static sections and, per engine, only `kit/test/a.test.js`, `b.test.js` and the props, headless, reach, examples and parser-form lines of `a`, `b` (a component id, a layer tag, `recipe-<id>`; `pages` adds the demo pages and the jig). It ends "PARTIAL RUN, NOT THE GATE"; an unknown name exits 2 | as above |
| `npm run serve [port]` | Serves the repo root | — |

What `check` covers, in order:

1. **tokens**: the registry lists every group; each manifest's constants, defaults and formulas equal its stylesheet; `tokens.geometry.css`, `tokens.color.css` and `tokens.motion.css` are current; each of those three and `reset.css` loads alone (a colour fallback is the manifest's); each colour alias and `--color-bad` equal the installed `@radix-ui/colors`.
   `contrast` lines follow: `scripts/contrast.mjs` measures each pair in the colour manifest's `contrast` list by APCA Lc in both schemes, with the WCAG ratio beside it. A pair under its kind's threshold fails unless it is listed `known` under a question of the register, and then it must still measure under. A self-test holds the formula to apca-w3's own values.
2. **kit**: the registry lists every component; each manifest's tag, tokens and colours equal its class, define file and stylesheet; no shadow root, slot or token in a class; no `px` above 2; none makes its own `input` or `change` event; the signals tests.
   A component that lists properties opens its stylesheet with a `/* tokens */` block and keeps the token-block rules (`kit/CLAUDE.md`, Properties): first rule, one token per line, each token read with its fallback (a constant's manifest default, a colour's note), styling rules read only its private names and the channels, and the manifest equals its public names.
   `kit: the token-block rules catch each fault in their fixtures` proves each rule bites; `schema: the validator catches each fault in its fixtures` does the same. One `var()` parser reads every form: any case, white space or a line break after `var(`.
   `properties: []` passes only if no stylesheet of the component reads a token (`ui-tier`); else the line fails and names the file that holds the read. The headless line runs for every component with properties.
   No barrel: no `index.js` or `index.mjs` under `kit/`, and nothing under `kit`, `demo`, `jig`, `scripts` or `tokens` imports one or a bare `components/` or `core/`, by any specifier.
   Layers, lowest first: `tokens`, `kit/core`, `kit/components`, `kit/recipes` and `kit/blocks` (one layer), `kit/shells`, then pages (`demo`, `jig`, `kit/test`). esbuild reads each `.js`, `.mjs` or `.ts` in a layer (a `.ts` value import counts, `import type` does not). Every specifier, dots settled, must land in its own layer or lower, or in listed `kit/manifest.ts`, which imports no layer; else red. `kit/(blocks|shells)/<x>/components/`: only from inside `<x>`, never from a page.
   `package.json` exports `./core/*`, `./components/*`, `./recipes/*`, `./blocks/*`, `./shells/*`; `exports` and `sideEffects` name existing files; `sideEffects` reaches every define file, no class file. **layers**: the rules of `kit/recipes/CLAUDE.md`, `kit/blocks/CLAUDE.md`, `kit/shells/CLAUDE.md`, driven by their registries; `layers: …fixtures` proves each. Each manifest holds to `kit/manifest.ts`; its examples pass `validate.mjs`, each counter-example fails for its rule alone; `kit/choices.ts` agrees with each `avoid`; the catalog files are current.
3. **generated**: `jig/dist` and `demo/dist` equal a fresh build (a stale file prints `<file> is current` as FAIL; `<file> builds` fails only when the build throws); the jig's bundle (esbuild's metafile, not the text of `jig/kit.js`) holds the define file of every `ui-`, `block-` and `shell-` tag `jig/jig.src.html` uses and exports `registerIcons`; that list picks the CSS the jig inlines, so a dead import counts for nothing.
4. **agents**: `.claude/agents` holds planner, builder and reviewer; each has front matter, the right tools (planner and reviewer cannot edit) and a report block; the reviewer is pinned to a model other than the builder's; the build-loop skill names all three; every file and `npm run` script they name exists.
   **records** prints between the two: every `.md` directly under `docs/`, and `docs/loops/README.md`, is in `docs/registry.ts`, its status on its third line; a `Q<n>` named in a `CLAUDE.md`, an agent, the skill or a registered document is an entry of the "Open decisions" register in `docs/STATE.md`, each with a date and what it blocks; `main` has no "In progress"; a stale generated page prints `stale`, which does not fail.
5. **entry files**: every `CLAUDE.md` at any depth (not under `node_modules`, `.git`, `dist` or `.claude/worktrees`), agent and skill file is inside the budget the root `CLAUDE.md` states (non-blank lines per file, words per line).
6. **browser** (each engine Playwright has; the icon lines print here too, under no header of their own): the kit suite (`kit/test/suite.js` runs each `*.test.js` over `harness.js`), every manifest's props and defaults against the live class, then the demo and the jig, then the reach lines on a page of their own.
   Without `tokens/fonts.css` the demo keeps the body face on display, heading, subheading and kicker and the monospace fallback on a number's text and a `ui-textarea[mono]` (a probe stands in for the two it lacks). The static line "fonts.css changes nothing unless loaded" says no token file declares `--font-mono`, `--font-display` defaults to the body face, and only `fonts.css` reads it.
   Each component with `properties` has one line per engine, "`ui-<id>` without the tokens lays out as with them at 16px": its manifest `example`, and again with each enum value and boolean on its root, in a frame with the token files and one with the component's CSS alone, both at 16px.
   Every box, padding, border, radius, gap, font size and line height agrees within 0.01px. It needs no edit when a component gains `properties`. Each component has `ui-<id> examples run` per engine: mounted, defined, the same parse tree, created parts declared, valid after upgrade.
   The demo loads with no error and every `ui-*` tag on it is defined, each of its `ui-select` is named and one control tall, and it loads each icon once, by name, from the pinned Phosphor source. The check answers icon requests itself and never reaches the network.
   `demo/dist/demo.html` loads with no error from one file (no link, no `src`, no request but the icons), defines every `ui-*` tag it holds, and a `ui-button` is 30px tall at 14px text.
   The jig loads with no error, asks the network for no icon, has its markers, and keeps `data-jig-constant` on `ui-number`.
   It starts with an empty change set and a stamped base hash, makes one change on ArrowUp, and refuses a foreign base. It resolves its tokens on every scope, has a canvas button 30px tall at 14px text, and has no failing rule at 10, 14 and 22px.
   It undoes typed text before a dial. The Solve target is a `ui-select`: its list opens in the viewport at the select, one panel `--margin` below or above it (read from a probe, not a literal), with rows one control tall.
   A pick re-solves and leaves the change count and the history as they were: Redo still brings back the change undone before it. Tab from the open list ends with focus in the `ui-number` beside it.
   Real mouse drags move the jig's font-size, zoom and constant sliders and the demo's size slider, and the scope, read-outs and context follow. A constant's slider and number box follow each other and the change set records it, by drag and by key; an imported context and a size row write back to the sliders.
   On the demo and the jig, from the registry: no `input`, `select` or `textarea` sits inside a kit control at any depth; a page's own may sit only in layout-only elements (`ui-field`, `ui-stack`, `ui-card`…).
   The only native element a kit component makes is `ui-button`'s hidden submit; a part a component made (`data-created`) may be no other native control, wherever it sits; any other is the page's, in a layout-only element. A line that inspects no `ui-*` fails.
   Every `ui-input`, `ui-number`, `ui-textarea`, `ui-slider` and `ui-select` exposes one named textbox, spinbutton, slider or combobox. A name that comes only from `title` fails. Chromium reads a slider's and a select's role from the browser's accessibility tree; Firefox and WebKit give a page driver none, so the element is read there.
   A mouse press 4px above the bottom edge of the first jig `ui-textarea` that is visible and not in an off-screen panel (it may need scrolling to) has focus in its text part while the button is held and after; it fails, with a message, when the jig has none, or none on screen.
   Undo with a dial focused fails with a message, not a crash, if no `data-jig-constant` exists. Each slider line's failure says what it expected and what to look at.
   Two lines emulate media: reduced motion (a `ui-switch` keeps no transition) and the colour scheme (`prefers-color-scheme` and `data-theme` give paper and accent in Slate/Sky or Sand/Blue).
   The size table line clicks the Sizes tab, then a row's button, with real clicks.
   The kit suite has a hard bound of 60s per engine (a normal run takes 7 to 9s, measured on a busy machine). It covers goto, the wait and every call on the suite page: hung before load, in a test or after, past it is `FAIL <engine>: kit suite timed out`, the browser is closed (the close is bounded too), the other engines run, exit 1.
   The demo and the jig share a bound of 180s per engine: `FAIL <engine>: the demo and the jig timed out`. If they finish, the three reach lines (`kit/test/cases.js`) run last, on the suite page with its tests replaced by the kit's define files, each component bounded at 20s: `FAIL <engine>: the reach lines timed out at ui-<id>`.
   A call that throws in either part (a demo that never loads fails `goto` at 30s) is one `FAIL <engine>: kit suite failed: ...` or `the demo and the jig failed: ...`, with the error's first line; `bounded` catches every call not caught where it is made, the browser is closed and the other engines run.
   The kit part's own `goto`, wait and `jsonValue` are caught where they are made: a throw there is not one `kit suite failed` line: it prints a `kit suite finished` FAIL and then others, and the error's text can be lost.
   The kit suite page also has `window.fontsAsked()`: the Google Fonts stylesheet requests so far (any scheme; answered empty, font files refused). The fonts test asserts the pinned URL once, six faces with `fonts.css`, and a page's own `--font-mono` kept without it.
The kit suite page has `window.drive(steps)`: trusted `{type}`, `{press}`, `{down|move|up|click: [x, y]}` and `{release: true}`, which lets up a button still held; the suite sends it before each test. Only Chromium has one extra line (a removed `ui-field` is collected): only it lets `check` force a garbage collection.

## Author

- A new generated file gets a function in `lib.mjs`, a write in `build.mjs` and an "is current" check in `check.mjs`. All three, or the check cannot catch a stale file.
- A check prints `pass` or `FAIL` and one line that says what to do; it never fixes anything. When you add one, break what it guards once, run it, see it fail, then restore: a check that cannot fail hides the bug it was written for.
- When a test asserts a state after an action (focus, validity, a class), first put the element in the opposite state and assert that: an earlier step in the same test may already have produced it.
- `lib.mjs` parses the token stylesheets by their shape (see `tokens/CLAUDE.md`). If you change that shape, change `sections()` with it.
- The full jig contract checker lives in the design plugin's ui-kit-inspector skill, outside this repo. `check.mjs` covers the same ground more briefly.
- When a check finds something in source text (an import, a `var()`, a link), parse it or strip comments first, and prove a commented-out, a spaced and an upper-case form each go red, because the browser reads forms a pattern misses and the pattern counts code that never runs.
