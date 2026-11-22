# No lingering questions, no stale files

Recorded 2026-11-22, to build right after the headless restructure merges, before the colour goal (it changes `scripts/check.mjs` and `docs/STATE.md`). Nothing here is built.

## What leaked on 2026-11-22

| Leak | Where it showed |
|---|---|
| Open questions lived in six places | `docs/STATE.md`, `docs/manifest-review.md`, `docs/agent-bridge.md`, the run board's `waiting` field, the roadmap page's "Still open" list, and two session transcripts |
| Answers were recorded but not committed | One session's edits to `docs/STATE.md` sat uncommitted on `main` |
| One file diverged | `docs/STATE.md` on `main` and on the loop's branch each closed decisions the other still listed |
| A page went stale within minutes | The roadmap page was republished by hand a dozen times in a day; the jig and demo pages were stale for a day |
| Nothing says what a document is | A dated record, a maintained file and a deliberately unmaintained folder look alike |

## Where each guarantee lives

Put a rule where its cause is defined, and have `npm run check` enforce it.

| Guarantee | Declared in | Enforced by |
|---|---|---|
| One register for questions: a question is open only in `docs/STATE.md`; every other file refers to it by id | `docs/STATE.md`: each entry has an id, the date asked, what it blocks, and an answer or "deferred until …" | `check`: an open-question marker outside the register with no matching id fails |
| A session leaves none behind: every question raised is answered and recorded, or in the register | Root `CLAUDE.md`, "Before you say a change is done" | The loop's Finishing step; `check` fails on an "In progress" section left on `main` |
| A decision is recorded when it is committed | Root `CLAUDE.md` | A rule for sessions; `check` cannot see it |
| Every document says what it is | A status line at the top of each file under `docs/`: `maintained`, `record of <date>`, or `superseded by <path>` | `check`: every file under `docs/` is in a docs registry with a status; a `maintained` file names no path, script or count that does not exist; a `record` carries its date |
| A record does not rot quietly | The docs registry names the goal each record waits for | The loop's Finishing step, when that goal is done |
| Every published page has a declared kind | "Outside this repo" in `docs/STATE.md`: address, source, and live, generated or snapshot | `check` compares a recorded "published at commit" stamp with the last commit that touched the source |

## Three kinds of published page

- **Live:** reads a database, never republished. The run board.
- **Generated:** built from repo files by a script, so republishing is mechanical and a stamp proves whether it is current.
- **Snapshot:** hand-written, dated on its face.

The roadmap page is a snapshot used as if it were live. Split it: status and open questions move into the run board's database, written by the session that records a decision; the narrative stays a snapshot.

## What cannot be guaranteed

- A question that exists only in a conversation is invisible to `check`.
- `check` never reaches the network: it can verify a stamp, not a page.

## Constraint

The root `CLAUDE.md` is near its line budget, so its rules are one or two lines that point at the docs registry.

## The user's decisions, 2026-11-22

- **Committing a record:** a session may commit a change that only records the user's decision in `docs/`, without asking, adding files by path, and says so in its report. In force now (root `CLAUDE.md`).
- **Stale:** `check` prints a `stale` line that must be read, as a `skip` line is; it does not fail.
- **How long a question may stay open:** no clock. It is answered or marked "deferred until …" before the goal it blocks starts, and the loop's planner checks that.
- **A record whose goal is done:** deleted. Git keeps the history.
