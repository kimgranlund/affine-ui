# scripts/

```
build.mjs   writes every generated file
check.mjs   says whether the repo is sound
serve.mjs   a static server for the demo, the tests and the jig
lib.mjs     how the generated files are made; build and check share it, so they cannot disagree
```

## Consume

| Command | Does | Exit |
|---|---|---|
| `npm run build` | `tokens/tokens.css`, `kit/kit.css`, `kit/dist/affine-ui.min.js`, `jig/dist/jig.html` | 0, or throws |
| `npm run check` | All checks below | 0 passed · 1 a check failed · 2 could not run |
| `npm run check:static` | The same without the browser checks | as above |
| `npm run serve [port]` | Serves the repo root | — |

What `check` covers, in order:

1. **tokens**: the registry lists every group; each manifest's constants, defaults and formulas equal its stylesheet; `tokens.css` is current.
2. **kit**: the registry lists every component; each manifest's tag equals its class and its tokens and colours equal its stylesheet; no shadow root, slot or token in a class; no `px` literal above 2; the signals tests.
3. **generated**: `kit/kit.css`, `kit/dist` and `jig/dist` equal a fresh build.
4. **agents**: `.claude/agents` holds planner, builder and reviewer; each has front matter, the right tools (planner and reviewer cannot edit) and a report block; the reviewer is pinned to a model other than the builder's; the build-loop skill names all three; every file and `npm run` script they name exists.
5. **entry files**: every `CLAUDE.md`, agent and skill file is inside the budget the root `CLAUDE.md` states (non-blank lines per file, words per line).
6. **browser** (each engine Playwright has): the kit suite, every manifest's props and defaults against the live class, and the demo, which loads with no error.
   On the demo and the jig: no `input`, `select` or `textarea` inside any `ui-*` (a `ui-field` may wrap a page's own); every `ui-input`, `ui-number`, `ui-textarea`, `ui-slider` and `ui-select` exposes one named textbox, spinbutton, slider or combobox; each demo `ui-select` is named and one control tall.
   The jig makes one change on ArrowUp, refuses a foreign base, resolves its tokens on every scope, has no failing rule at 10, 14 and 22px, keeps `data-jig-constant` on `ui-number`, undoes typed text before a dial, and re-solves when a `ui-select` picks its Solve target.
   The kit suite page has `window.drive(steps)`: trusted `{type}`, `{press}` and `{down|move|up|click: [x, y]}`. Tests that type or drag use it. Only Chromium has one extra line (a removed `ui-field` is collected): only it lets `check` force a garbage collection.
7. **icons** (same engines): the demo loads each icon once, by name, from the pinned Phosphor source, and the jig asks the network for none. The check answers those requests itself and never reaches the network.

Read every line: `skip` means an engine was not installed, so that engine is unverified.

## Author

- A new generated file gets a function in `lib.mjs`, a write in `build.mjs` and an "is current" check in `check.mjs`. All three, or the check cannot catch a stale file.
- A check prints `pass` or `FAIL` and one line that says what to do. It never fixes anything.
- When a test asserts a state after an action (focus, validity, a class), first put the element in the opposite state and assert that: an earlier step in the same test may already have produced it.
- When you add a check or a test, break what it guards once, run it, see it fail, then restore: one that cannot fail hides the bug it was written for.
- `lib.mjs` parses the token stylesheets by their shape (see `tokens/CLAUDE.md`). If you change that shape, change `sections()` with it.
- The full jig contract checker lives in the design plugin's ui-kit-inspector skill, outside this repo. `check.mjs` covers the same ground more briefly.
