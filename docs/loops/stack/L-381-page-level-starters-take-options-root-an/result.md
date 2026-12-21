# L-381 result

Status: record.

D180 built: `startLens`, `startLoader`, `fitSpecimens` and `announce` take `(options, { root })` and return `{ stop, settled }`.

- `startLens({ attribute, value }, { root })`; `fitSpecimens({}, { root })`; `startLoader(table, { root, base, onerror })`; `announce(message, { politeness, root })`. The first argument is what the starter works on, the second the scope.
- `stop()` is safe twice and settles a `settled` not yet resolved; `settled` resolves after the first scan, fit, load or write (an unsupported lens returns it resolved).
- `kit/test/starters.test.js` (listed in `suite.js`): one table, four tests per starter (shape; settled and stop twice; no listener or observer left; root honoured), 16 per engine.

## Breaking, for the 0.43.0 news
- `startLens(...)` and `fitSpecimens(...)` returned a function; now `{ stop }`: `const stop = startLens(...)` becomes `const { stop } = startLens(...)`.
- `fitSpecimens(main)` becomes `fitSpecimens({}, { root: main })`; the old call is silent (it reads `main` as options).
- `await announce(x)` becomes `await announce(x).settled`; a bad politeness now throws at the call, not as a rejection.
- `startLoader(...).settled()` (a function) becomes `settled`, a promise of the first work; the re-callable form is `idle()`. `loaded` stays.

## Picks, not confirmed
- The first argument of `startLoader` is its table and of `announce` its message, so `startLoader(table)` and `announce('x')` in READMEs, blocks and checks stay valid; `politeness` stays beside `root`. `kit/blocks` and `scripts/check` untouched.
- Scope widened by one file: `kit/patterns/specimens/specimens.manifest.ts` (the signature).
- WebKit owed to the batch.
