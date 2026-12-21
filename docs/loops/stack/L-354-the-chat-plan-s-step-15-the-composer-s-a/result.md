# L-354: the composer's attachments part

Built: `<div data-part="attachments">` in `block-composer`, first in the box, optional; the page writes `span.chip`s and removes them.

- **Drawn only when present:** CSS, `:has(> .chip)`; no script (empty, `display: none`, so neither height nor gap). A `hidden` part is also not drawn.
- **Layout:** a wrapping flex line, gap `--block-composer-attachments-gap` (default `--margin`), one gap under it before the text; its inline padding is `--_block-composer-text-inset` (M), so a chip starts where the text's first character does (2.5M from the outer edge, D112, D121).
- **Focus:** a `MutationObserver` on the part; `focusin` records the focused chip and the chips in order. A removal that leaves focus on the body sends it to the next chip's remove button, else the previous chip's, else the text. Focus outside the block, or a chip that no longer holds focus, is not taken. The part is read at connect (a part added later is not watched).
- **Add files:** no block code; the manifest's notes show the page's `tool` handler calling `upload.pick()` on a hidden `ui-upload`. A markup-only example cannot hold the call, so the test does it.

## Measured (Chromium and Firefox; the same in both; px)
| F | box, none | box, one chip | part | H | gap (M) | chip start from box | row end from box end |
|---|---|---|---|---|---|---|---|
| 10 | 45 | 60 | 14 | 14 | 1 | 2.5 | 1.5 |
| 14 | 105 | 140 | 30 | 30 | 5 | 12.5 | 7.5 |
| 22 | 225 | 300 | 62 | 62 | 13 | 32.5 | 19.5 |

Growth = part + gap: 15, 35, 75. Empty part: the box equals the box without the part, 0.02px.

## Mutations (each red; Chromium and Firefox, WebKit owed: the screen was locked)
- Empty-part rule removed: geometry and "last chip removed" tests. `[hidden]` rule removed: "last chip removed / hidden".
- Inline padding, the gap under the part, `flex-wrap`, the flex `gap`: each the geometry test.
- Next branch, previous branch, text fallback, the observer: each the focus test. Previous before next: the focus test.
- The "focus is on the body" guard removed, and the stale-chip clear removed: "does not hold focus".

## Picks and gaps for the user
- `uses.patterns` is `[]`, not `["chip"]`: with it the layer check fails `demo/index.html` (it uses block-composer and must link `kit/patterns/chip/chip.css`), outside this scope. To flip: add that link to `demo/index.html` (and `prototypes/agent-chat/index.html` if checked), then `patterns: ["chip"]` in the manifest.
- Gap below the part is the box's `--margin`, as the bar's gap; the part adds no top padding (the box's padding is the chips' top edge).
