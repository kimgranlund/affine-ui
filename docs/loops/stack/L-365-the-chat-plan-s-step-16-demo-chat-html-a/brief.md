# L-365: the chat demo page (the chat plan's step 16)

Asked: "Yes, plan them" (2026-12-11). This is the last chat step before the release ("Wait for full chat").
Scope: `demo/chat.html`, `demo/chat.js`, `demo/icons.js` (icons the page draws, three weights), `demo/CLAUDE.md` (its file list), `prototypes/registry.ts` and `prototypes/agent-chat/index.html` (status `promoted`, `became`, the date, and one line in its prose saying where the chat now lives).

Read first:
- `demo/CLAUDE.md`, `demo/shell.html` and `shell.js` (a second demo page and how `check` loads it), `prototypes/CLAUDE.md` (Promote).
- `kit/catalog.md`: build the page only from what the catalog lists. Read the manifests of `shell-app`, `block-transcript`, `block-composer`, and the patterns `turn`, `prose` (its script `renderProse` in `kit/core/prose.js`), `code`, `trace`, `chip` and `nav-item`.
- `prototypes/agent-chat/`, the chat the user has seen and approved bit by bit. Match its layout and behaviour, but with no page CSS that reaches past a component's parts.
- Decisions D152 to D166 in `docs/decisions.md`. D164: the page scrolls, with the header sticky at the top and the dock with the composer at the bottom. D159: Enter while busy queues. D165: the composer's model and effort triggers are text buttons. D166: the menu's kicker.

## Contract
- **The page:** a `shell-app` with a sidebar of `a.nav-item` conversations and a main.
  - The main holds a sticky header with the conversation's title.
  - It holds a `block-transcript` with a person turn, an agent turn whose body `renderProse` writes from a Markdown source (a paragraph, a list, a link, inline code, a fenced code block, a table), and an agent turn with a trace (thinking opened, a done tool step with a `figure.code`, a failed one).
  - A sticky dock holds the `block-composer`.
- **Behaviour:**
  - Sending a message adds a person turn, then an agent turn whose prose streams in: `renderProse` is called again on each chunk, on a timer, from a fixed source. The composer is `busy` while it streams, Stop ends it with `end('stopped')`, and the end is `end('done')`.
  - Enter while busy queues (D159).
  - "Jump to latest" shows after a scroll up.
- **Light and dark:** the page follows the person's setting (no `data-theme`).
- **No length literals** in `chat.html` or `chat.js`. Link each component's and pattern's CSS as the demo pages do, and register the icons the page draws in `icons.js`.
- **Recent builds:** if `demo/CLAUDE.md`'s rule asks for a card on `index.html`, it is outside the scope. Say so, and I add it.

## Proof
- `check` loads `demo/chat.html` clean in three engines: no error, every tag defined, no blank icon. If the page line does not pick it up by itself, say which line to extend.
- A test or a check line drives one send to its end, and one Stop. If that needs a file outside the scope, say which.
- Screenshots at 390 and 1200 wide, light and dark; look at them.
- Run `node scripts/stack.mjs test L-365 --only pages,site,demo`, then `--static`. Read every non-pass line.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-365` copies, and never run `npm ci` or `npm install` there. Remove only your own copies.
- Touch nothing outside the scope, and kill only your own processes, by PID.
- A reviewer is running a full check in its own clone at the same time: do not run a full `npm run check`.
- Scratch goes in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-365/`. Every `cd` ends `|| exit 1`.
- Write `result.md` here, with what you saw on the screenshots and any pick for the user.
