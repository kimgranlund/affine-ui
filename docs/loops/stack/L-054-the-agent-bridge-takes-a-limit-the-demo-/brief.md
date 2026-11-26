# L-054: The agent bridge takes a limit; the demo test reads the whole page; the Sign in group back and the upload in the form

Status: record.

Why: L-050 (`docs/loops/stack/L-050-upload-a-kit-button-and-drop-area-over-a/result.md`) had to cut the demo's Checkout "Sign in" group and keep `ui-upload` out of the demo's real form, because `kit/test/agent-demo.test.js` asserts that the whole demo fits one snapshot of 100 entries (`LIMIT` in `kit/core/agent.js`). The bridge itself is right past 100: `snapshot()` keeps open popups, cuts the rest and ends with a `more` entry telling a model to `query` (the bounded list protects a model's context). The fault is that the limit is a hidden constant, so a page cannot choose it and the test that wants the whole page cannot have it; every component added to the demo now costs a cut. Not asked by the user in these words: the orchestrator's pick under the standing goal.

Scope: `kit/core/agent.js`; `kit/test/agent.test.js`, `kit/test/agent-demo.test.js`; `demo/index.html`, `demo/demo.js`; `kit/CLAUDE.md` only if a line about the bridge becomes false. A file outside it: stop and report a plan defect.

## What to build

1. **A limit option.** `createAgent({ …, limit = 100 })`: the most components `snapshot` and `query` return and the most fields `act`'s values hold, as `LIMIT` does today (one value for the three, or say why not); a positive integer or `Infinity`; anything else throws a `TypeError` naming it. The header's contract says so; `registerTools` passes it through. Default behaviour is unchanged byte for byte.
2. **Tests.** In `agent.test.js`: with a small limit (say 3) on a page of five, snapshot keeps the open ones and ends with the `more` entry counting the rest, query does the same, and `Infinity` lists all; an invalid limit throws. Each red first.
3. **The demo test reads the whole page** with `limit: Infinity`, and keeps one assertion that the default (100) still ends in a `more` entry or lists all, whichever the page's count makes true, so a page past 100 is noticed but no longer fails.
4. **The demo.** Put the Checkout layout's one-field "Sign in" (Username) group back as it was before L-050 (`git show 4fcbc21^:demo/index.html`), and move `ui-upload` into the demo's real form (where the other form controls are), keeping its Recent builds card or replacing the card's specimen with a link, your choice, said in `result.md`.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- A screenshot of the demo's form with the upload in it (Chromium), read.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
