# L-332: ui-list follow

Status: result. Built 2026-12-11.

## Built
- `follow` (boolean, config) and the state `following` on `ui-list`. Decided in `fit.js`'s `neutral` step (before the read), so the list's write never reaches its own verdict.
- The reader's scroll is told from the list's own by position: the list keeps where it last saw the scroll and its end; a move it did not make (`look()`, in the scroll event, after a key and at the start of each fit) sets "pinned" by whether the reader is within 2px of the end it saw. So a reader's scroll and an append in one frame, before the scroll event, still counts as the reader's.
- The write is `scrollTo({ top, behavior: 'instant' })`, so `scroll-behavior: smooth` on the list or the page cannot read as leaving.
- Focus on a descendant: no follow and `following` off; on focusout to outside the list it catches up.
- No box (hidden, closed dialog): `neutral` does nothing; a list shown later starts at its end.
- Horizontal and rtl follow too.

## The measure claim
The prototype's claim is false for a vertical list: `list.css` caps children only when horizontal; a vertical child is as wide as the list inside its padding (tested at 2000px). The manifest's behaviour says so.

## Picks, not confirmed
- 2px of tolerance for "at the end" when the reader scrolls (the at-end state keeps 0.5).
- `following` is off while focus is inside, not only the writing.
- A list that follows is at its end at mount.
- No live region: announcing is the block's (step 13). Screen readers not listened to.

## Mutations (in a snapshot copy, `check.mjs --only list`)
| Mutation | Red |
|---|---|
| `look()` never updates `pinned` (the reader-scroll guard) | the scroll-up/End test and the one-frame test, in chromium, firefox, webkit |
| the focus guard `!inside()` dropped from the write | the focus test, in chromium, firefox, webkit |
| `behavior: 'instant'` dropped | the smooth-scrolling test, in chromium, firefox, webkit |

## Check
`node scripts/stack.mjs test L-332 --only list` green: 695 passes, WebKit run (screen unlocked). The test of the focus case first failed in WebKit only because focusing the first child made WebKit scroll to it later; the fixture's button is now last.
