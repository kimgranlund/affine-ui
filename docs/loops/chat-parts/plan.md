# The chat kit parts: the planner's plan

Status: plan. 2026-12-11: asked "Yes, plan them". The record it rests on is `docs/loops/stack/L-328-prototype-an-agent-chat-page-from-today-/result.md` with `nowind.md` beside it. Answered 2026-12-11 in D152 to D162; where the user chose against a recommendation (D156 thinking opens to text, D158 the log announces everything, D159 Enter while busy queues), the step follows the decision.

## What each candidate becomes
- **New patterns:**
  - a turn (the message), `article.turn`;
  - prose, `div.prose`;
  - a code block, `figure.code`, with `kit/core/copy.js`;
  - a trace of steps, `ol.trace`;
  - a nav row, `a.nav-item`;
  - an attachment chip, `span.chip`.
- **A new block:** the transcript, `block-transcript`.
- **Additions to what exists:**
  - an actions part on the alert;
  - an opt-in `contained` on `shell-app`, where main fills the page, and `data-rail="remove"` on the sidebar;
  - `follow` on `ui-list`, to stay at the end;
  - `busy`, `disabled`, a `stop` part and event, and an `attachments` part on `block-composer`;
  - `pick()` on `ui-upload`.
- **New `ui-*` tags:** none.
- **Nothing new for:** thinking, which is one more trace step, and the hover card, which worked as is.
- **The prototype's record corrected:** `ui-list` caps its children only when horizontal (`list.css`). Step 3 measures it before saying so.

## Steps, each one stack layer
1. **The alert's actions part:** `data-part="actions"` in the body, last; `--pattern-alert-actions-gap`, the row gap; a "Critical, with Retry" example; geometry at 10, 14 and 22px. It needs no answer.
2. **`data-rail="remove"`** on the sidebar (display none, out of the tree) beside `"hide"`. `contained` is dropped: the chat scrolls the page (D164), its header sticky at the top and its dock with the composer sticky at the bottom, as the prototype does with page CSS (L-340).
3. **`ui-list follow`:**
   - **Following:** a list at its end follows appended content, immediately. A reader's scroll away stops it; End or a scroll back starts it.
   - **No follow while focus is inside.**
   - **Its own writes** never count as the reader's.
   - **Measured** through `fit.js`, under `.claude/rules/measured-states.md` in full: transform, zoom, the WebKit sweep, shown late.
   - **State:** `following` (D152).
   - **The page scrolls (D164):** when the list does not scroll itself, it follows in the nearest box that does, the document in a chat, with the same guards. Built for the list's own box in L-332; the scrolling ancestor is L-341.
4. **The composer: `busy`, `disabled`, `stop`:**
   - **While busy:** stop replaces send and voice in the same box; focus moves between them across the swap; the `stop` event fires.
   - **Enter while busy:** per Q63 (i).
   - **While disabled:** everything is disabled and no event fires.
   - Blocked by Q63 (i) and Q66.
5. **`ui-upload pick()`:** opens the picker under a user activation, does nothing while disabled, and works while hidden. Blocked by Q63 (ii).
6. **The turn pattern:** `article.turn[data-from=person|agent]`, with avatar, body and actions parts.
   - **A person's turn:** a lifted surface at the inline end, as wide as Q61 says.
   - **An agent's turn:** the avatar, then a column at the measure.
   - Blocked by Q61 and Q66.
7. **The code block pattern:** `figure.code`, with a caption row (language, Copy) above a `pre` that is a tab stop and scrolls sideways.
   - **Copy:** `copyCode()` in `kit/core/copy.js` writes the text and announces "Copied" or "Copy failed", both phrases.
   - **No highlighter** (Q59); `data-language` is a hook for one.
   - Blocked by Q59 and Q66.
8. **`--color-link`:** accent 11 in both schemes, with pairs and guidance, a target of 45 and a named fallback. Only if Q64 = a; after L-324.
9. **The prose pattern (styles):**
   - **Covers:** p, lists, h3 to h6, blockquote, hr, links, inline code, `figure.code`, and `table.table` in a scroll part.
   - **Spacing picks:** group gap, section gap, the disclosure's text indent.
   - **Wired in:** a "words" choice option, and an avoid on `ui-text`.
   - Blocked by Q64 and Q66.
10. **The trace pattern:**
    - **Steps:** each `li` has `data-progress` running, done, failed or stopped.
    - **The row:** icon or spinner, name, outcome badge, time.
    - **The detail:** `figure.code`, or muted prose per Q60.
    - First confirm `ui-disclosure`'s summary takes a row with a badge; otherwise that is its own step.
    - **The caret** is at the row's trailing end, pointing down when closed and up when open (D163); `ui-disclosure` keeps its leading caret elsewhere. The prototype's override (L-337) shows it: the summary's padding swapped and the caret's slot at the end.
    - Decided in D152 and D156.
11. **The chip pattern:** `span.chip`, with media, name (ellipsis), meta and a remove button; one control height tall, the end-cell model. Blocked by Q66.
12. **The nav row pattern:**
    - **Shape:** `a.nav-item` with icon, label and meta, one control height tall.
    - **Grounds:** `aria-current` takes the tint, with hover and press under `(hover: hover)`.
    - **In the rail:** the icon alone.
    - Blocked by Q65 and Q66.
13. **The transcript block:** `block-transcript`, a feed (`ui-list follow`, `role="log"`) of turns.
    - **jump:** "Jump to latest", shown while not following.
    - **`busy` and `end(outcome)`:** live policy per Q62; one announcement as each reply ends.
    - **Focus:** never moved by new turns.
    - Blocked by Q62 and Q66.
14. **The prose renderer `renderProse`:** `kit/core/prose.js`.
    - **Built from** the subset Q58 sets, with createElement and textContent only, never innerHTML.
    - **Allowed link schemes:** http, https, mailto and relative.
    - **Streaming:** it rebuilds only the changed or last block.
    - **Proof:** a 40-source corpus at every prefix.
    - **High-risk review.** Only if Q57 = b. Blocked by Q57, Q58 and Q59.
15. **The composer's attachments part:** chips above the text, drawn only when present; focus to the text when the last is removed. Blocked by Q63 (ii).
16. **A chat demo page:** `demo/chat.html`, built only from the catalog; the prototype marked promoted.

**What runs in parallel:**
- Steps 1 to 5 share no file.
- Step 8 runs after L-324, and step 15 after step 4.
- Steps 6, 7, 9 to 14 share `kit/test/suite.js` and the patterns registry, so they run one at a time.
- Step 16 runs last.

## Risks
- **Screen readers:** never listened to, so step 13's live policy is proven in the DOM only.
- **Step 3** writes the scroll it measures, so it can flip.
- **Step 4:** hiding a focused button drops focus to the body.
- **Steps 7 and 14:** a new core script ships only if the package file-set line reaches it (`CORE_PUBLIC`).
- **Step 14** is the kit's first parser of untrusted text.
- **Step 10** may need a `ui-disclosure` change.
- **Step 11:** the combo box's own chips will look different until they share tokens.
- **Step 2** must keep the sidebar's sticky 100dvh.

The planner's full report, with every contract and proof, is in this session's transcript. Each step's brief is written from it when the step starts.
