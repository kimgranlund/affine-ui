# L-365: the chat demo page (the chat plan's step 16)

Built: `demo/chat.html`, `demo/chat.js`, icons in `demo/icons.js` (arrow-down, chat-circle, check, copy, file, lightbulb, stop, warning-circle, three weights, Phosphor 2.1.1), the file list in `demo/CLAUDE.md`, and the prototype `agent-chat` set to `promoted` (`became: kit/blocks/transcript`, 2026-12-12) with a line in its page's comment.

## Seen (screenshots at 390 and 1200, light and dark, three engines; Chromium read)
- 1200 wide: docked sidebar with four `a.nav-item` rows (the current one tinted), header with the title, turns at the measure, the person's turns as lifted surfaces at the end, the answer from `renderProse` (list, link, inline code, code figure with Copy, table), the trace (thinking open, read_file done, apply_patch failed with its badge), the composer in the sticky dock.
- 390 wide: the sidebar is the rail (icons only), the composer's model label compacts to a caret-width-limited button ("Claud..."), no sideways overflow in any engine.
- Scrolled up: the header stays at the top (top 0 in three engines) and Jump to latest shows just above the dock.
- The person's bubble is tall for a one-line message (the turn pattern's own padding); not changed here.

## Driven (a script in the scratchpad, Chromium, Firefox and WebKit, all alike)
Send: person turn added, composer and transcript busy, `end` with `done`. Enter while busy: `:state(queued)`, then after the end a second person turn and a new reply. Stop: `end` with `stopped`, the hidden "Stopped" status, composer not busy.

## Picks for the user
- `became` is `kit/blocks/transcript` (the check wants one item folder; the chat is also composer, turn, trace and prose).
- The jump button's offset is the dock's measured height: `chat.js` writes `--block-transcript-jump-offset` as `calc(<height>px + var(--margin))`, a measured value, not a typed one.
- A trace step's Copy buttons are wired by the page (`copyCode`), as the renderer wires its own.

## Outside the scope
- "Recent builds" card on `demo/index.html` (demo/CLAUDE.md asks for it): not added.
- `scripts/check/schema.mjs` lines 669, 679 and 699 name `demo/shell.html`: `chat.html` is not validated by the check until extended (`npm run validate -- --fresh demo/chat.html` by hand: 0 errors).
- A send and Stop line is not in the check: it belongs in the `demo/*.html` loop of `scripts/check/browser.mjs` (about line 1518) or a `kit/test` file.
