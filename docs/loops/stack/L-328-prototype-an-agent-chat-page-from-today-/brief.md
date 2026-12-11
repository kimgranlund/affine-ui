# L-328: prototype, an agent chat built from affine-ui parts

Asked: "do we have all the necessary components and patterns for an agent chat system built entirely from affine-ui parts?", then "yes, do it" (2026-12-11), to a prototype that finds the gaps before anything is built into the kit.
Scope: `prototypes/agent-chat/` and `prototypes/registry.ts`, nothing else. Read `prototypes/CLAUDE.md` first and follow it: a prototype links kit and token files by `../../`, and nothing outside the folder points in.

## Build
One page, `prototypes/agent-chat/index.html`, plus its own CSS and JS in the folder. Use only kit parts: `kit/choices.ts` and `kit/catalog.md` say which, and `npm run validate` checks the markup.

1. **Frame:** `shell-app` with its sidebar:
   - a "New chat" button and a search field;
   - a list of about eight past chats with titles and relative times, one current;
   - a footer with the user's avatar.
2. **Transcript:** the main column, with a realistic conversation of about eight turns about a real task (for example, fixing a failing test in a small repo). Include:
   - user turns, one with an attached image and a file;
   - assistant turns in rich text: a heading, a list, a table and inline code;
   - a code block with Copy;
   - a collapsible "thinking" section;
   - two tool calls (one done with its result, one failed with an error), each collapsible, with name, status, input and output;
   - a source link with a hover card;
   - message actions (copy, retry, thumbs up and down);
   - an error notice and a retry.
3. **Live behaviour, in the page's own script:**
   - a "Stream a reply" control that appends an assistant message word by word at a steady rate, with a Stop button while streaming;
   - the transcript stays at the bottom unless the reader has scrolled up, then a "Jump to latest" button shows;
   - the composer's `submit` adds a user turn and starts a stream.
4. **States** reachable from a small control strip at the top: empty new chat (the empty pattern), loading (skeleton), offline (alert), and narrow width (the sidebar becomes its rail).
5. **Light and dark, and one material other than Flat,** toggled from the same strip.

## The record
`prototypes/registry.ts` gets an entry with status `trial`. `result.md` here lists every gap you hit, one line each, in this shape: what the page needed, what you used instead, how it failed or what it cost (page CSS or JS written, an accessibility hole, a validator error), and the kit part that would close it. Expect at least: a message or turn, the transcript's scroll and live announcements, prose for generated rich text, a code block, streaming and stop, a tool call, sidebar nav rows, and attachment chips. Confirm or disprove each, and add what you find. Say how many lines of page CSS and JS the page needed, and which of them a kit part would remove.

Screenshots: light and dark, 1280 and 390 wide, in Chromium, in the `shots` folder beside this record. Look at them, and say what looks wrong.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-328` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Other builders (L-322, L-323) work in the same tree. Kill only your own processes, by PID.
- Scratch scripts: `l328-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-328 --only prototypes,pages`, plus `npm run validate` on the page. Write `result.md` here.
