# Language rubric

Status: maintained.

How each kind of text in this repo is phrased, so a reader, human or agent, takes one meaning from it. It applies to what agents read and act on: rules, instructions, manifests, decisions, comments in `kit/core` and the READMEs. The words themselves have one meaning each by `docs/vocabulary.json` (D80); this file holds the sentence forms. The rows come from the language pass of the architecture review of 2026-12-12 (`docs/loops/arch-review/result.md`, its probes beside it).

## Everywhere

- One sentence, one claim. A number where a boundary is meant: "at most eight rows", never "a few".
- Present tense for a fact, the imperative for a duty. A duty names who carries it ("the orchestrator writes", "a builder never commits").
- No "should": state the fact or the duty. No hedges ("usually", "simply", "basically"), no "note that", no "please".
- "layer", "level" and "tier" only in the senses the vocabulary gives them; a retired label only when it is quoted as the old name.

## By kind of text

| Kind | Form | Breach | Probe | Held by |
|---|---|---|---|---|
| A rule line (`.claude/rules/`) | "When X, do Y, because Z." (root `CLAUDE.md`, Learning) | no trigger; no "because" | each bullet against `/^- When .+, because /` | queued check (5 of 17 lines breach it today) |
| An instruction (`CLAUDE.md`, an agent, a skill) | the imperative, or a present-tense fact | "should"; a duty in the passive with no doer | `grep -rn "\bshould\b"` over the entry files | review |
| A manifest's `use`, an `avoid`'s `when` | a noun phrase naming the situation; an `instead` is exactly a choice's `use` | a boundary in words with no number ("a few", "many", "short") | the vague-quantity probe over `use` and `when` | register question on `kit/choices.ts`, then check |
| A manifest note | "The <thing>: <fact>." with its decision or stack layer id | bare "layer", "level" or "tier" | `bareLayerProblems` and `WORD_RULES` (`scripts/check/vocabulary.mjs`) | check over the entry files today; manifests queued |
| A decision row (`docs/decisions.md`) | four cells: the decision, why (who, when, their words), what it cost | a short row; a status in the Cost cell; an unescaped pipe in a cell | cell count per `\| D<n> \|` row | queued check (38 of 172 rows breach it today) |
| A `kit/core` module header | "`<file>.js`: <what it does>. It imports <exactly its imports>." | an import the sentence does not name | the sentence against the `import` lines | queued check (`popup.js`, `toast.js`, `agent.js` breach it) |
| A README | second person, present tense; the result stated as a fact ("You see …") | "You should see" | `grep -n "should" README.md packages/*/README.md` | queued rewrite |

## How to add a row

A row is added from a finding: a breach counted with its probe, in a review or a failed check. Its probe goes in the table, and it moves to "check" when a check line holds it with a case that must fail.
