# fold-wave-4: result

Status: record. The results of `carousel-fix`, `eq-nodes`, `demo-cards`, `demo-icons`, `demo-fix`, `local-site`, `parity-rest`, `spinner-fix`, `showcase` and `type-roles` are folded into the records, with the user's decisions of 2026-11-23, on `loop/fold-wave-4` from `loop/next` at 69769fc. `suite-bound` was already folded (fold-wave-3).

## Changed
- `docs/decisions.md`: five rows after D35, the user's words quoted as the brief gave them.
  - D36, the page grid: twelve equal columns sharing the page's width, the column's width the one length not a line in F; gutterless columns with the gutter on each placed element; page padding steps. Says plainly that main has a gap of 2M and the gutterless grid and padding steps are in `site-faults`.
  - D37, the site's sheets: which choices are on main (label on two columns, 3 + 3 + 4 specimens, kicker part labels, no disclosure, checked in `site/pages.mjs`) and which are in `site-faults` (quiet and faint, the rule levels, the preview beside the row).
  - D38, the site at the dev server's root (on main; `scripts/serve.mjs` checked).
  - D39, the token stack and the vocabulary, with the three names taken as accepted and not confirmed.
  - D40, the type manifest and the semantic tokens' guidance.
- `docs/STATE.md`, in place:
  - Header: D1 to D40.
  - **Works:** ten token groups with grid; the token stack (system and layers, 87 tokens with guidance in 41 entries, type roles, modifiers, faces, the catalog's Type and Colour); the vocabulary (36 terms, three renames with counts); the grid as it is on main. 45 components with `ui-spinner` and the parity audit; the recipes the showcase changed; the `avoid` resolver; `needs-name` and `aria-hidden`; the conformance gate's `[inert]` rule and `eq()`. The site as the showcase built it and served at `/`; the demo's cards, local icons and the agent test. The check line is the type-roles gate (6,522 passes, 554 s) and this tree's static count (370). Records reads `.json` status.
  - **Reviews:** carousel, demo-cards, parity-rest reviewed with fix lanes; the showcase failed, fixes in `site-faults`; type-roles out; the new never-reviewed lanes added.
  - **Not verified:** the user looked at the site and reported faults; the orchestrator's Chromium looks; screenshots by `spinner-fix` and `showcase`.
  - **Register:** Q1 gains the 45px finding; Q17 (parity's last lanes and the list "For the register"; blocks upload), Q18 (the site lanes' picks, and `site-faults`' once it lands), Q19 (the 60 guidance items and the three names; blocks the rename lane). Nothing answered, renumbered or reused (Q2, Q6, Q7 stay unused).
  - **Known gaps:** removed the carousel's three faults (and its untested label and unmutated `inert`, which `carousel-fix` covers), "No component yet for `ui-spinner`", "the demo has no card", the `avoid` limitation, nine groups, and the OTP's caret room outside its box (`demo-fix`). Reworded the conformance `[inert]` gap as the tested design it now is. Added: parity's feature gaps; what `site-faults` is fixing; the showcase review's findings with no lane; the spinner's edge, hidden running and forced colours; the token stack's Found items; the demo's agent cap of 100 and its 380px overflow; no check of component selectors; `eq()`'s JSON rules.
  - **Next:** rewritten in the brief's order; the older items kept, shortened; the Settled paragraph's pointer moved from item 4 to item 9.
- `kit/CLAUDE.md` (60 of 60 lines): the mask-and-gradient learning merged into the Stubs line, now "Stubs and paint" (66 words).
- `.claude/agents/builder.md` (40 of 60): one line under "Check": screenshots at the widths a person uses, read before reporting. It is how the role works, so the agent file is the narrowest home every builder reads; the report block is unchanged.

## Left, and why
- The showcase review's findings and the schema proposal's stages 3 to 6 are in no file on this tree: both are written from the brief. Two findings were checked here: `site/stories/every-length.mjs` holds the whole-pixel sentence, and `git log` shows a130963 set 0.32.0 while `site/news.mjs` names 93d7307. The rest are the reviewer's, not measured.
- What `site-faults` fixes is written from the brief, not from its worktree, which has no result yet.
- Q1 is still "deferred until real pages exist". The site may be that real page; whether the deferral ends is the user's.
- D1 ("every length is a line in F") and the root `CLAUDE.md`'s first line now have one exception (D36). Neither was edited: the decision row records it, and the root file is not this lane's.
- D30's "five kit-level choices" records the decision as made, and was left.
- The lanes' own picks beyond the brief (`carousel-fix`, `demo-cards`, `demo-fix`, `local-site`) were in no register entry; they are listed inside Q17 and Q18, not given new ids.
- `parity-rest` asked for "Known gaps" to carry its section 7 items; only the first (no check of component selectors) is added. The slider's manifest omission is folded into the feature-gaps sentence; the partial run's closing sentence and the plan's mark list were left as minor.
- Two learning lines, not one, at the orchestrator's request.
- Nothing committed: the orchestrator gates and commits.

## Not verified
- The counts in the token stack (87 tokens, 41 entries, 36 terms, the rename counts) are the type-roles result's and `docs/vocabulary.json`'s, not recounted here beyond the registries and the term count.
- The older "Known gaps" paragraph on the site, the index block and the trigger's panel predates the showcase and was not re-read against the site as it is now.
- No page was looked at. The full `npm run check` was not run.

## Slips and notes
- The first edit of `.claude/agents/builder.md` landed in the main checkout by a wrong path; it was reverted at once, and `git status` there shows only the user's own `.env.example`.
- The new builder line asks for screenshots, and the same file says a builder writes nothing outside its worktree, so screenshots would land in the tree the gate commits. Where they go is the orchestrator's to settle. Agent files load when a session starts.
