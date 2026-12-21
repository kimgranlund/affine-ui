# An agent's run against the MCP door (L-507, 2026-12-18)

The first recorded run of an agent against Compose's MCP door (`node compose/doors/cli.mjs <file> mcp`), closing "no agent run against the MCP door is recorded" (`docs/STATE.md`, Compose's exports on screen; D225).

- **Agent:** Claude Opus 5.5, the thread session building L-506 to L-507, choosing each call from the last answer; no model API key was used (the project's rule).
- **Client:** a stdio JSON-RPC client that sends `initialize` (2025-11-25), `notifications/initialized` and one `tools/list` or `tools/call` per process, so each act opens and saves the file as the door's store does. Every call is the `agent` caller.
- **Brief:** "A sign-up screen: name, email, password, a terms checkbox and a submit button; an error state when the email is taken."
- **Calls:** 18 (`mcp-run.jsonl`, one object per call: tool, arguments, isError, the text returned). 2 edits applied, 1 edit and 1 plan refused, each with a teaching message.

## What happened

1. `tools/list`, then `describe`: the index of 54 commands in one answer was enough to write the first edit without another read.
2. `choose form` matched nothing (the choices are named by the question, not the thing); `describe ui-checkbox` gave the checkbox's spelling.
3. The first edit, eight lines as one transaction, was refused whole: `@password type="password" is not one of text, email, url, tel, search`, with `try: describe ui-input`. Nothing was half-applied.
4. `choose words`, `catalog password` and `describe ui-input` named no control for a password. A `plan` with a native `<input type="password">` inside `ui-field` would apply, and the edit did (14 changes); `check`: 0 errors.
5. For the error state the agent copied `state set`'s own example, `… +invalid`, and the kit refused it (`invalid is not a prop of ui-input`). `aria-invalid=true` with the field's `help` passed.
6. `show`, `export` and `history` read back the result; the history holds both edits under the agent's reasons.

## Findings

- **Fixed here:** `state set`'s example taught a line the kit refuses. It is now `state set @checkout error @pay "Try again" variant=quiet`, and `compose/test/session.test.mjs` runs the example on a screen in its state (red under the old one).
- **A kit gap (Known gaps):** the kit has no password control; `ui-input`'s types stop at search, and nothing in `choose`, `catalog` or `describe` says what to use. The native input passes the gate and draws unstyled in the field.
- **A kit gap (Known gaps):** a design cannot draw a field as invalid: `ui-field` shows its message only once the person has been told, at run time, so the taken-email state draws as plain help text. An agent designing error states has no static way to show one.
- **A note:** an edit's answer lists a new state as `states +taken` without the patches that came with it; `states @signup` shows them.

## A CLI learning (for kimgranlund/nonoun-work, app-as-cli)

A command's teaching example must pass the domain's validator, not only the parser: the example is what an agent copies first, so `describe` showed a line that parsed and was then refused by the kit. Hold each example to the same gate as an applied line.
