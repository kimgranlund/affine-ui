# L-054: The agent bridge takes a limit: result

Status: record.

`createAgent` takes `limit`; the demo test reads the whole page; the Sign in group is back and `ui-upload` is in the real form. Uncommitted in the main checkout.

## What changed

- `kit/core/agent.js`: `createAgent({ …, limit = 100 })`. One value for the three bounds (snapshot's components, query's components, act's `values` fields), as `LIMIT` was: they were one constant and a page that wants the whole list wants all three. A positive integer or `Infinity`; anything else throws `TypeError: createAgent: limit must be a positive integer or Infinity, not <value>.` `LIMIT` stays as the default. The header says so. `registerTools` needed no code: its tools call the agent's own `snapshot`, `query` and `act`, which carry the limit (the header says so). Default behaviour unchanged (the older "past 100" tests are untouched and pass).
- `kit/test/agent.test.js`: one new test, limit 3 on a page of five fields and an open list: snapshot keeps the open one and ends with `more: 4`; query ends with `more: 2`; act's `values` hold three and `more: 3`; `Infinity` lists all; the default is unchanged; `0, -1, 1.5, NaN, '3', null, 'Infinity'` each throw a `TypeError` naming `limit`.
- `kit/test/agent-demo.test.js`: the agent is `createAgent({ root: doc, limit: Infinity })`; the assertion that the page fits 100 with the dialog open is gone; a new test holds that the default agent either ends in a `more` entry counting the rest (past 100) or lists all (101 entries or fewer), so a page past 100 is noticed and no longer fails.
- `demo/index.html`: the Checkout layout's "Sign in" group (Username) is back as at `4fcbc21^`. `ui-upload` is in the real form ("Invite a teammate", `#signup`) in a `ui-field` with a hidden label and a help line, between the note and the role radios. The Recent builds card keeps its sentence and loses its specimen: a link "The upload, in the form below" to the field replaces it. `demo/demo.js` needed no change (its form output already prints files by name).
- `kit/CLAUDE.md`: no line about the bridge's limit, no change.

## Proof

- **Red first:** with `limit` ignored (the default always used) the new test failed in Chromium, Firefox and WebKit, then the source was restored.
- `npm run build` exited 0.
- `npm run check:static`: its only FAIL lines are the other builder's work in progress (the site page's tables and "is current", and the three `prototypes` lines); none is in a file of this layer. Stale lines: the site and the demo behind their published pages, the Runs board.
- Full `npm run check`: see the report.
- **Screenshots** in `shots/` (git-ignored): the form at 1280px in Chromium, empty and with two files chosen (`setInputFiles`). Read: the upload row sits between the note and the radios, same width and inset as the inputs, dashed edge, "Choose files" with the names and Clear; the form output lists both names under `logs`. Firefox and WebKit not looked at.

## Picks, not confirmed

- One `limit` for all three bounds, not three options.
- The card shows a link instead of a second live upload (a second would be another entry and duplicate the one in the form).
- The upload's help text: "Optional. Text or log files; drop them on the box."
- The upload also carries `aria-label="Build logs"` beside the field's hidden label, so its name does not depend on the field reaching a group.

## Now false in docs/STATE.md

- "The demo. The agent bridge lists at most 100 entries (`LIMIT` in `kit/core/agent.js`, a constant)… a card or two more fails `kit/test/agent-demo.test.js`": the default is 100 as a `limit` option, and the demo test reads the whole page with `Infinity`; it no longer fails past 100.
- L-050's "the upload is not in the demo's real form" and the cut Sign in group: both are back.
- The demo's count: the page is now 100 entries closed or more; the test does not hold a count.

## Not done

- Firefox and WebKit screenshots of the form.
- No `limit` in `agentTools`' schemas: it is a page's choice, not a model's.
