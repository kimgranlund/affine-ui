# L-032: result

Status: record.

The Runs board stays live; its rows are now derived from the repo's records, and `check` says when the board is behind them.

## What changed

- `scripts/board.mjs` (new, Node only): `derive(fs)` builds every board document from an injected reader (`read`, `list`), never git, the network or the clock; `registerIds(state)` is the register's id parse, now shared with `check`; `behind`, `snapshotOf`, `hashOf`. CLI: `diff [--out <dir>]` prints the documents behind `docs/loops/board.synced.json` and writes one JSON file per document plus `manifest.json` (collection, doc_id, file, createOnly); `synced` writes a 16-digit hash per document.
- `docs/loops/board.synced.json` (new, registered `maintained`): `{ status, synced: {} }`, empty on purpose: nothing is synced yet.
- `scripts/check.mjs`: the contrast and token-schema lines read the register through `registerIds` (the two inline copies are gone; the records line's strict parse, which also checks heads, stays). In records: `docs/loops/board.synced.json` joins the documents list; a pass/FAIL line for the snapshot's shape; a `stale  Affine UI Runs: <n> rows behind the records; …` line (not a FAIL); a unit line over an in-memory tree (a finished lane, a lane mid-run, a hand-written log that is not a lane, a dropped layer, a layer in a green batch, one done since, an active one, the register with a settled id that must not count); a fixture line (an identical board is not stale, a layer added is, a lane log row added is, an empty snapshot counts every row).
- `docs/registry.ts`: the row and the header comment. `docs/loops/README.md` "The run board": derived rows, the sync after `stack.mjs done`/`batch` and a lane's `finish` (diff, write each file as an update pinned to the version read, then `synced`), the layer row shape and state mapping, createOnly. `.claude/skills/build-loop/SKILL.md`: its board line says the same. `scripts/CLAUDE.md`: `board.mjs` in the list, the records item rewritten to name the board's stale line within its word budget (60 non-blank lines now, at the budget). `briefs.md` names no board write and was not changed.

## The derivation today

107 runs and 33 steps (140 documents; the count moves with the records): 105 lanes, `stack`, `register`. The stack: 33 layers (29 passed, 2 gap, L-032 building, L-033 queued), last green batch green-13. The register: 15 open ids.

- A lane: `title` (first heading of plan.md, else result.md, else the slug, verbatim), `order` (9 on, by first log time, then slug), `state` (done with a `finish` row, else running), `node` (last row's), `branch` (`loop/<slug>`), `check` (last `gate` row's result, when there is one), `updated` (last row). `step`, `steps_*`, `note`, `waiting` are left out.
- Not lanes: `headless-kit`, `token-blocks`, `radix-colours`, `records` (hand-written logs, not `scripts/loop.mjs`'s header) and `pages`, `parity`, `route-trial`, `schema-stages` (no log). No document; nothing about them is invented.
- A layer step `stack.L-nnn`: run, n, order (its number), title, state (queued; building for active; merged for done and not green; passed for green; gap for dropped), note (`in green-N`, `not yet in a green batch`, `dropped: <reason>`, else the queue's note or empty), updated (latest of its log rows and its queue times).
- `stack`: title, order, state (running while a layer is active or queued), step (active ids, or empty), steps_total (every layer, dropped too), steps_merged (done), steps_passed (done and green), node (the verb of the latest layer log row: add, start, done, batch, drop, redo, undo), check (`last green batch green-N`: no record holds the batch's figures, which are only in the tag's commit message), updated.
- `register`: title "Open decisions (the register)", order, state waiting, waiting `<n> open: Q…`. No `updated`: nothing proves when.

## Red first

Each mutation of `scripts/board.mjs` was run through `node scripts/check.mjs --static` and restored (byte-compared to a copy):

- `behind` returning nothing: the fixture line FAILs (and the real stale line vanishes).
- `behind` seeing only new rows: the fixture line FAILs (a lane log row added is not seen).
- a green layer mapped to merged: the unit line FAILs.
- a lane done without a `finish` row: the unit line FAILs.
- a log not written by `scripts/loop.mjs` counted as a lane: the unit line first passed (the fixture's hand log had no rows); the fixture now has a timestamped row, and the line FAILs.
- the real line: `node scripts/board.mjs synced` gave `0 of 140 behind` and no stale line; one hash changed to `zz` gave the shape FAIL and `stale  Affine UI Runs: 1 rows behind`; the empty snapshot was put back.

## Picks, not confirmed

- createOnly: a lane's `title` and `order`, the stack's and the register's `order`, written only when the row is new, since which eight rows exist cannot be told from the repo. A lane run never carries `note`.
- Titles verbatim from the first heading ("showcase: result"); the register's title; the stack's `node` as a verb; `check` on the stack as the tag name alone; steps_merged counting green layers too.
- schema-fix and site-faults derive as running (their logs end at `start` and `checkpoint`): the logs say so, though the state of the repo says otherwise.
- The stack's and register's order is placed after the lanes at derivation time; a lane started later gets the same number as one of them (only within-state order is affected).
- The snapshot holds hashes only: a stored waiting text would put Q ids in a registered document, which the register check scans.

- Empty strings where the records prove a field is empty: `note: ''` on a queued or building layer without a queue note, `step: ''` on the stack with no active layer. Against the brief's letter, because a merge cannot otherwise clear a value written earlier (an active layer's id would stay on the stack).
- The two entry-file lines were rewritten by script as the brief asked: `scripts/CLAUDE.md`'s `board.mjs` list line and its records item; `SKILL.md`'s run-board line under "Finishing a goal".

## Found, not changed

- **Who commits `docs/loops/board.synced.json` is open.** It is outside `docs/loops/stack`. If `synced` runs while a layer is active, that layer's `stack.mjs done` refuses it as a stray change; if it is dirty at a layer's `start`, it lands in `before` and is never committed by `done`; `batch` commits only `docs/loops/stack`, so a batch's clean snapshot reads the last committed file and prints the stale line. The orchestrator decides (a layer's scope, `stack.mjs`'s own-records rule, or a commit by hand); `scripts/stack.mjs` was not changed.
- A new lane shifts the createOnly `order` of `stack` and `register`, so the stale line then counts those two rows, which the sync must not write (their order is create-only): an overcount of two.
- The check ran while another session added L-033 and edited `docs/STATE.md`; the derivation read both.
- `docs/loops/README.md` names the step states queued … gap; nothing checks the page against them.
- A document derived once and no longer derived is listed as gone by `diff` and counted in the stale line; no write removes it.
- Lines that already ran in `check` before this layer still parse the register differently: the records line checks heads, `registerIds` only reads ids.

## Not verified

- No board row was written or read: the database and the page are out of reach, by the brief. Whether the page reads `steps/stack.L-nnn` ids and the `building` and `gap` states under a run named `stack` was not seen.
- The full check ran once (through the session's gate lock): exit 0, 6,769 passes (Chromium 2,120, Firefox 2,119, WebKit 2,119), no FAIL, no skip, three `stale` lines (the site, the demo, the Runs board at 140 rows). `node scripts/check.mjs --static`: exit 0, 410 passes.
