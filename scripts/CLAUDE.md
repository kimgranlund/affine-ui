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
| `npm run build` | `tokens/tokens.css`, `kit/dist/affine-ui.min.js`, `jig/dist/jig.html` | 0, or throws |
| `npm run check` | All checks below | 0 passed · 1 a check failed · 2 could not run |
| `npm run check:static` | The same without the browser checks | as above |
| `npm run serve [port]` | Serves the repo root | — |

What `check` covers, in order:

1. **tokens**: the registry lists every group; each manifest's constants, defaults and formulas equal its stylesheet; `tokens.css` is current.
2. **kit**: the registry lists every component; each manifest's tag, tokens and colours equal its source; no `px` literal above 2; the signals tests.
3. **generated**: `kit/dist` and `jig/dist` equal a fresh build.
4. **browser** (each engine Playwright has): the kit suite; every manifest's props and defaults against the live class; the jig loads, makes one change on ArrowUp, refuses a foreign base, resolves its tokens on every scope, and has no failing rule at 10, 14 and 22px.

Read every line: `skip` means an engine was not installed, so that engine is unverified.

## Author

- A new generated file gets a function in `lib.mjs`, a write in `build.mjs` and an "is current" check in `check.mjs`. All three, or the check cannot catch a stale file.
- A check prints `pass` or `FAIL` and one line that says what to do. It never fixes anything.
- `lib.mjs` parses the token stylesheets by their shape (see `tokens/CLAUDE.md`). If you change that shape, change `sections()` with it.
- The full jig contract checker lives in the design plugin's ui-kit-inspector skill, outside this repo. `check.mjs` covers the same ground more briefly.
