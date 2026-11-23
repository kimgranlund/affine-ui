# scripts/

```
build.mjs       writes every generated file (the table below)
check.mjs       says whether the repo is sound; site-check.mjs holds the site's lines, contrast.mjs the APCA measure, token-schema.mjs the token schema's and the vocabulary's rules
lib.mjs         how the generated files are made; build and check share it, so they cannot disagree
validate.mjs    checks markup against kit/catalog.json (npm run validate), for check and by hand
serve.mjs       a static server for the demo, the tests and the jig, whose root `/` is the site generated from the source at each request; it builds kit/test/kit.iife.js (every define file, in memory, once per server, on the first request) for kit/test/parse.html and sandboxed frames
loop.mjs        the build-loop's bookkeeping (.claude/CLAUDE.md); its header lists the commands
stack.mjs       the layer stack: small sequential layers in the one tree the dev server serves, a queue and a folder per layer in docs/loops/stack/; its header lists the commands
```

## Consume

| Command | Does | Exit |
|---|---|---|
| `npm run build` | `tokens/tokens.geometry.css`, `tokens/tokens.color.css`, `tokens/tokens.motion.css`, `tokens/tokens.palettes.css`, `kit/catalog.json`, `kit/catalog.md`, `jig/dist/jig.html`, `demo/dist/demo.html`, `site/dist/site.html` | 0, or throws |
| `npm run check` | All checks below. Read every line: `skip` means an engine was not installed, so that engine is unverified; `stale` a published page behind its source | 0 passed · 1 a check failed · 2 could not run |
| `npm run check:static` | The same without the browser | as above |
| `node scripts/check.mjs --only a,b` | The static sections and, per engine, only `kit/test/a.test.js`, `b.test.js` and the props, headless, reach, examples, parser-form and conformance lines of `a`, `b` (a component id, a layer tag, `recipe-<id>`, a test file; `pages` adds the demo and the jig, `site` the site). It ends "PARTIAL RUN, NOT THE GATE"; an unknown name exits 2 | as above |
| `npm run serve [port]` | Serves the repo root, port 8080 by default | — |
| `node scripts/loop.mjs …` | `start`, `sync`, `gate`, `checkpoint`, `review`, `reported`, `finish`, `land`, `now`; each writes a row of `docs/loops/<slug>/log.md` | 1: refused, and why |

`gate` refuses a lane with an unfinished merge or a conflict marker, builds, runs the full check and commits only if it is green, with no `skip` and Chromium one line over Firefox and WebKit. `sync` takes `loop/next` in, keeps both sides of `kit/test/suite.js`, `kit/test/index.html` and `kit/test/cases.js`, and rebuilds a conflict in generated files alone. `finish` merges only the commit the last green gate made.

What `check` covers, in the order it prints:

1. **tokens**: the registry lists every group; each manifest's constants, defaults and formulas equal its stylesheet; the generated token files are current and each, with `reset.css`, loads alone (a colour fallback is the manifest's); each colour alias and `--color-bad` equal `tokens/color/source/radix-hct.dtcg.json`; `tokens.palettes.css` holds every scale.
   `contrast` lines follow: `scripts/contrast.mjs` measures each pair in the colour manifest's `contrast` list by APCA Lc in both schemes, with the WCAG ratio beside it. A pair under its kind's threshold fails unless it is listed `known` under a question of the register, and then it must still measure under. A self-test holds the formula to apca-w3's own values.
   The token schema (`token-schema.mjs`, `tokens/manifest.ts`): every group's system, layers and guidance, complete in type and colour; the colour pairs against `contrast`; the type roles, modifiers and faces against `type-roles.css`, `fonts.css`, `reset.css` and the model; no component reads an alias or a scale step. Each rule has fixtures.
2. **kit**: the registry lists every component; each manifest's tag, tokens and colours equal its class, define file and stylesheet; no shadow root, slot or token in a class; no `px` above 2; none makes its own `input` or `change` event, one of a non-literal type, a `createEvent` or `initEvent`, or a dynamic import of `shared.js`; `kit/test/suite.js` lists every test file once, none twice; the signals tests.
   A component that lists properties opens its stylesheet with a `/* tokens */` block and keeps the token-block rules (`kit/CLAUDE.md`, Properties); the manifest equals its public names. `properties: []` passes only if no stylesheet of the component reads a token (`ui-tier`). One `var()` parser reads every form: any case, white space or a line break after `var(`.
   No barrel: no `index.js` or `index.mjs` under `kit/`, and nothing under `kit`, `demo`, `jig`, `scripts`, `tokens` or `site` imports one or a bare `components/` or `core/`, by any specifier.
   Layers, lowest first: `tokens`, `kit/core`, `kit/components`, `kit/recipes` and `kit/blocks` (one layer), `kit/shells`, then pages (`demo`, `jig`, `kit/test`, `site`). esbuild reads each `.js`, `.mjs` or `.ts` in a layer (a `.ts` value import counts, `import type` does not); every specifier must land in its own layer or lower, or in `kit/manifest.ts`. `kit/(blocks|shells)/<x>/components/`: only from inside `<x>`, never from a page.
   `package.json` exports `./core/*`, `./components/*`, `./recipes/*`, `./blocks/*`, `./shells/*`; `exports` and `sideEffects` name existing files; `sideEffects` reaches every define file, no class file.
3. **layers**: the rules of `kit/recipes/CLAUDE.md`, `kit/blocks/CLAUDE.md`, `kit/shells/CLAUDE.md`, driven by their registries. **schema**: each manifest holds to `kit/manifest.ts` (kinds against `a11y.role`, the a11y and drive fields); its examples pass `validate.mjs`, each counter-example fails for its rule alone; `kit/choices.ts` agrees with each `avoid`; the catalog files are current. Each prints a `…fixtures` line that proves its rules bite.
4. **conformance**: `FROZEN` in `kit/test/cases.js` (the 18 built before the gate) only shrinks; each other component has `kit/test/<id>.test.js` with a test named "geometry at 10, 14 and 22px" and, if its `static agent` has a key, `kit/test/beforechange/<id>.js`; anchor syntax under `kit/` stays inside the floor (no `position-anchor: normal`, `position-area` as two physical keywords).
5. **generated**: `jig/dist` and `demo/dist` equal a fresh build (`<file> builds` fails only when the build throws); the jig's bundle holds the define file of every tag `jig/jig.src.html` uses or `kit/blocks/jig/jig.js` writes, which picks the CSS the jig inlines.
6. **site** (`scripts/site-check.mjs`, `site/CLAUDE.md`): `site/dist/site.html` is current; every registry entry has a page; tables, titles, kickers, h1s, summaries, Use and Notes parts, specimens, index links, row previews and `#/` links equal a second derivation from the manifests; every registered stylesheet and define file is in the file; its fixtures bite.
7. **agents**: `.claude/agents` holds planner, builder and reviewer, each with front matter, the right tools (planner and reviewer cannot edit) and a report block; the reviewer's model is not the builder's; every file and `npm run` script they, the skill and `.claude/CLAUDE.md` name exists.
   **records**: every `.md` or `.json` directly under `docs/`, and `docs/loops/README.md`, is in `docs/registry.ts` with its status on its third line (JSON: its `status` field); a `Q<n>` named in an entry file, an agent, the skill or a registered document is in the register of `docs/STATE.md`, with a date and what it blocks; `main` has no "In progress"; a stale generated page prints `stale`, which does not fail.
   **vocabulary**: `docs/vocabulary.json` is well formed, and every schema field and closed value it names is in `tokens/manifest.ts` or `kit/manifest.ts`.
8. **entry files**: every `CLAUDE.md` at any depth (not under `node_modules`, `.git`, `dist` or `.claude/worktrees`), agent and skill file is inside the budget the root `CLAUDE.md` states.
9. **browser**, per engine Playwright has (the icon lines print here too): the kit suite (`kit/test/suite.js` runs each file of `FILES` over `harness.js`), every manifest's props and defaults against the live class, the demo and the jig, then the reach lines, the conformance lines and the site, each on a page of its own.
   Headless: each item with `properties` has "`<tag>` without the tokens lays out as with them at 16px" (its `example`, then each enum value and boolean on its root; every box, padding, border, radius, gap, font size and line height within 0.01px) and "`<tag>` examples run" (mounted, defined, the same parse tree, created parts declared, valid after upgrade).
   The demo, live and built (one file, no request but the icons), loads with no error, defines every `ui-*` tag it holds, names each select and keeps it one control tall, and loads each icon once by name from Phosphor's bold source (`assets/bold/<name>-bold.svg`, pinned). The check answers icon and font requests itself and never reaches the network. Without `tokens/fonts.css` the display, heading, subheading and kicker keep the body face.
   The jig loads with no error, asks for no icon, keeps its markers and `data-jig-constant` on `ui-number`, and defines `block-jig` and every tag on it after it runs.
   Its change set starts empty with a stamped base, ArrowUp makes one change, a foreign base is refused, its rules pass at 10, 14 and 22px; undo, redo, the Solve select and real mouse drags on its sliders and the demo's are driven.
   On the demo and the jig: no native control inside a kit control; a page's own only in a layout-only element (from the manifests' kinds); the one native element a component makes is `ui-button`'s hidden submit. Each text control, slider and select exposes one named role (Chromium from its accessibility tree), never named by `title` alone. Media: reduced motion and the colour scheme.
   Reach (`kit/test/cases.js`), over every item with properties in any layer: each listed name set on the element and on an ancestor restyles something, and each case reaches its state and holds still. Conformance (`kit/test/conformance.js`), per manifest with `a11y.keymap`: its rows with trusted keys, again disabled; roles named and owned; the example's Tab stops; a drawn focus after each row.
   The site: every page loads clean, a first load at `#p2` shows Home, each renders its model and figures and does not scroll sideways at 380px, the heavy fixture (the registry plus 30 clones) too. Then the wiring: the keyboard move, the panel's side, the two settings, 22px at 380px, the panel's controls at 380px, the modal index, a row preview, the room beside the rows, Tune.
   Bounds: the kit suite 20s with no test starting (the FAIL names the test), its checks 60s, 300s in all; the demo and the jig 180s; reach and conformance 20s an item; the site 120s. Each part prints a `time` line.
   Past a bound, or on a throw, that engine prints a FAIL naming the part and the other engines run, exit 1; a throw in the kit part's own `goto`, wait or `jsonValue` prints several (`docs/STATE.md`, Known gaps).
   The suite page has `window.drive(steps)`: trusted `{type}`, `{press}`, `{keydown|keyup: key}` (held until its keyup; `{type}` ignores a held modifier, `{press}` reads it), `{down|move|up|click: [x, y]}` and `{release: true}`, which lets up the button and every held key; the suite sends it before each test. `window.fontsAsked()` lists the Google Fonts requests so far.
   Only Chromium has one extra line (a removed `ui-field` is collected): only it lets `check` force a garbage collection.

## Author

- A new generated file gets a function in `lib.mjs`, a write in `build.mjs` and an "is current" check in `check.mjs`. All three, or the check cannot catch a stale file.
- A check prints `pass` or `FAIL` and one line that says what to do; it never fixes anything. When you add one, break what it guards once, run it, see it fail, then restore: a check that cannot fail hides the bug it was written for.
- When a test asserts a state after an action (focus, validity, a class), first put the element in the opposite state and assert that: an earlier step in the same test may already have produced it.
- `lib.mjs` parses the token stylesheets by their shape (see `tokens/CLAUDE.md`). If you change that shape, change `sections()` with it.
- When a check finds something in source text (an import, a `var()`, a link), parse it or strip comments first, and prove a commented-out, a spaced and an upper-case form each go red, because the browser reads forms a pattern misses and the pattern counts code that never runs.
- The full jig contract checker lives in the design plugin's ui-kit-inspector skill, outside this repo. `check.mjs` covers the same ground more briefly.
