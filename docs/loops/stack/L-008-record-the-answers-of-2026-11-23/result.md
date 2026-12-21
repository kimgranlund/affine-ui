# L-008 result: record the answers of 2026-11-23

Status: record.

The user's words, as the brief gave them: "Confirm all three names; Yes, the programme; guidance: only the conflicts; row rules one step up", with the answers on the grid, the page padding, the top of the page, the four text colours and how work is run. Edited only under `docs/`. Nothing committed; no build run.

## What changed

- `docs/decisions.md`: D36 (the grid, now on main and in `green-1`, with "keep text flush with the rule ends"), D37 (four text roles built; the preview not built, L-004), D39 (the three names confirmed), D40 (175 sentences, D47) brought up to what was built. New rows:
  - **D41** the page padding: the slot on `<main>` and the header by one rule, the compact step below 72F (L-003).
  - **D42** no negative margins in the kit, its pages or the page base (queued as L-006, not built), with the count of what remains.
  - **D43** a fact appears once on a screen: the bar, no sheet numbers or kickers, the trigger moved into the bar as Settings (L-010), the sheet body (L-011).
  - **D44** row rules one step up: rows line, head edge (L-007).
  - **D45** the vocabulary's three names, confirmed; the rename is L-009, not done.
  - **D46** the lineage: the programme strand ("Yes, the programme").
  - **D47** guidance: only the conflicts are put to the user.
  - **D48** the layer stack (`scripts/stack.mjs`) and its first batch, `green-1`.
- `docs/STATE.md`, in place: the decisions range; the token stack's guidance counts (89 tokens in 43 entries, read from the manifests); the vocabulary (confirmed, not renamed, counts left to `check`); the grid and padding tokens; four text roles; the recipes' new parts; the site as it is after L-010 and L-011; the demo's published state; `npm run check` (`green-1`: 6,586 passes, 0 FAIL, no per-engine figures recorded; L-011 after the tag, in no green batch; L-004 and L-008 in progress); a bullet for the layer stack; reviews; "Not verified"; Known gaps (the fixed site faults removed, the rest kept, what the layers recorded added); Next.
- The register: **Q10 deleted** (answered, D46); **Q1** corrected (L-003 measured 30 and 60px at every tier, not 45; Q1 stays open); **Q18** extended with the picks of `site-faults` and L-001 to L-011, the sheet letters and the bar's 380px wrap removed (both gone); **Q19** amended to the sixteen conflicts, no longer blocking the rename; **Q20** new, the questions of the day not yet asked (the 20px on `main`'s top and bottom, the column count at narrow widths, the folded Settings spans, the spinner's ring width with its period pointed at Q17, where screenshots are kept, the pair "on-accent on track").
- `docs/lineage.md`: status line and first paragraph say the user chose the programme on 2026-11-23; the table rows for the grid, the measure, colour by role (thirteen roles and the focus ring, from the HCT export) and contrast corrected to what is built; the "grid and measure" gap removed. `docs/registry.ts`: its row's date and `waitsFor` changed with it.

## For the orchestrator: `.claude/CLAUDE.md` and the build-loop skill

Both are outside this layer's scope. Sentences they need, to place as fits their budgets:

- `.claude/CLAUDE.md`, Consume: "**Sequential work the user is waiting on** runs as layers in the main checkout, the tree the dev server serves, through `node scripts/stack.mjs` (its header lists the commands; D48). A layer has a folder under `docs/loops/stack/`, a declared scope and one commit; two layers are active together only when their scopes do not overlap. `batch` runs the full check on a clean snapshot of HEAD and tags it `green-<n>`; publish only from a green tag. Lanes and worktrees remain for work the user is not waiting on."
- `.claude/CLAUDE.md`, the file list or Author: "A layer writes only its scope and its own folder; the stack's records (the queue, every brief and log) go in with whichever layer finishes next. A shared record (`docs/STATE.md`, `docs/decisions.md`, a registry) is written by a layer whose scope is `docs`, as L-008 was."
- `.claude/skills/build-loop/SKILL.md`: a row in its table of kinds of work: "a small change the user is waiting on, one purpose, in the served tree → a layer (`scripts/stack.mjs add`, `start`, `done`), not a lane; a batch at a pause gives the full check and the tag to publish from". And at its start: "Before starting a lane, ask whether the user is waiting on the result: if so it is a layer."

## Differences from the brief, recorded as the sources say

- **Grid widths.** The brief said eight; `GRID_WIDTHS` at HEAD has nine (L-003 added 320).
- **Contrast.** The line role, now the rows' rule, is under Lc 30 on paper in both schemes (27.1 / 21.4), not in dark only; D44 says so.
- **Rule levels.** Since L-007 a table's head rule and a part's rule are both the edge role; rows are the line role. STATE says three levels, told apart by colour, space and extent.
- **Negative margins.** The brief's count is the orchestrator's and predates L-011: `sheet.css` at HEAD holds four negative margin declarations (L-011 added the pair's) and a negative `inset-inline-start`. Two more at HEAD are not in it: `dialog.site-everything > block-index` in `site/site.css` (L-003 recorded it) and `ui-join`'s overlap of one border (`kit/components/join/join.css`). Both are named in D42.
- **Guidance marks.** The brief says "the four that contradict the pages". `docs/loops/type-roles/result.md` marks five items "The tree disagrees", which are `schema-fix`'s four disagreements (the kicker is two items, 61 and 62); one, `--leading`'s use (item 11), is with the stylesheets, not a page. Q19 holds all four, so nothing the user called a conflict is dropped. "The twelve tokens" are twelve entries, three of which are sets of tokens.
- **The Rams review.** No file under `docs/` records it. STATE says so, and says nothing about its findings beyond what L-010 and L-011 built at the user's word.
- **`site-faults`** reached main from checkpoint commits and a plain merge, not a gate; its last full check ran before its last two edits. STATE now says the first full check of that tree is `green-1`.
- **The folded Settings table's narrow Note column** comes from the brief, not from a layer result: L-011 records the spans (3 + 2 + 2 + 5), not the observation. Attributed to the orchestrator, in Known gaps and Q20.
- **Queue commit ids** (`queue.json`'s `commit` fields) differ from `git log` (for L-001, 1859171 against a606133). I cited no layer commit id, only f8e4000 for `green-1`, which is the tag's commit.
- **"Specimen and markup beside Use"** is not built as worded: L-011 put them in one part after Use. STATE's Next says so, not that it is done.
- **The lineage document's new status** ("record of 2026-11-23, waits for the derivations it lists as gaps") is my wording, a pick.

## Not changed

- `docs/loops/README.md` describes lane folders only and does not name `docs/loops/stack/`; the stack's folders are described by the header of `scripts/stack.mjs`. A line for it is the orchestrator's call, with the guide changes above.

## Not verified

- The rename counts in `docs/vocabulary.json` print `stale`, as they did before this layer. I left them: the other agent's edits move them, and L-009 recounts them.
- The registry's published hashes print `stale` for the site and the demo (L-011 moved their sources after `green-1`). Left alone.
- Facts about the site come from the layers' results and from HEAD (`git grep … HEAD`), not from the working tree, which holds L-004's unfinished edits. I did not look at the site.
- The guidance counts (89 tokens in 43 entries) were read from the working tree's token manifests, which no active layer's scope includes.
