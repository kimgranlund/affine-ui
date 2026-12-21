# L-362: the transcript block, block-transcript (the chat plan's step 13)

Asked: "Yes, plan them" (2026-12-11). Decisions:
- D152 names `block-transcript` with `end(outcome)`.
- D158 (the user, against the planner): the feed is a polite live log that reads each message as it is written, streamed words included.
- D164: the page scrolls, not the feed; `ui-list follow` follows in the nearest scrolling box.

Scope: `kit/blocks/transcript/`, `kit/blocks/registry.ts`, `kit/test/block-transcript.test.js`, `kit/test/suite.js`, and `site/site.js` only to register an icon the site page draws (Phosphor from @phosphor-icons/core 2.1.1 on jsDelivr, bold, regular and light, as the others).

Read first:
- `kit/blocks/CLAUDE.md` (Author), all its steps; a block that draws markup uses `h()` in a view (step 10);
- `ui-list`'s manifest: `follow` and `following`, and how a script learns the reader left the end;
- `kit/blocks/composer/`, the newest block;
- the patterns `kit/patterns/turn/`, `prose/`, `code/`, `trace/`;
- `prototypes/agent-chat/chat.js` and `index.html`, the transcript as the user has seen it.

## Contract
- **Regions:** the page writes a `data-part="feed"` `ui-list follow` (or the block makes one; say which) holding `article.turn`s, and the block wires it. `role="log"`, `aria-live="polite"`, named by the page (`aria-label` on the block or the feed; say which). The relevant setting announces additions (D158); say whether text changes inside a turn are read, as streaming writes them, and how (`aria-relevant`, or the turn as its own polite region). That is proven in the DOM only: no screen reader was run.
- **Jump to latest:** a `ui-button` the block shows only while the feed is not following and there is content after the view; pressing it scrolls to the end and follows again. It is sticky at the feed's bottom edge, above the page's dock, and leaves focus where the person can continue (say where). It is hidden when following, and from the accessibility tree.
- **`busy` (a boolean prop):** set while a reply is written; it sets `aria-busy` on the last turn, not on the log (a busy log is not read). Say why, in a note.
- **`end(outcome)`:** `outcome` is "done", "stopped" or "failed". It clears `busy` and fires an `end` event with `{ outcome }`. On stopped or failed, it adds one short visually hidden status to the turn ("Stopped" or "Failed") so the outcome is in the text.
- **Focus:** a new turn never moves focus, and focus on a control in an older turn stays put while turns are added and the feed follows. `ui-list`'s rule that focus on a child stops following is kept, and the jump button is how to resume.
- **Manifest:** `status: "experimental"`, `use`, `regions`, `uses` (components and patterns), props `busy`, a method `end`, an event `end`, `a11y` notes, and an example with a person turn, an agent turn holding prose and a trace, within the site's width.

## Proof (`block-transcript.test.js`, three engines)
- **Following:** a feed at its end that gets a new turn stays at the end, with the document as the scrolling box, as D164 has it.
- **Jump:** after a scroll up, the jump button shows and is named; pressing it reaches the end and following resumes; the button then hides and leaves the tree.
- **Live region:** the feed has `role=log` and `aria-live=polite`; `busy` sets `aria-busy` on the last turn only; `end('stopped')` and `end('failed')` add the hidden status, `end('done')` none; `end` fires once with its outcome.
- **Focus:** with focus on a button in an older turn, five added turns leave `document.activeElement` unchanged.
- **Hidden:** the hidden root, the headless line, and the keymap line where one applies.
- **Mutations:** each new rule removed in turn is red.
- **Commands:** `node scripts/stack.mjs test L-362 --only block-transcript,site,pages`, then `--static`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-362` copies, and never run `npm ci` or `npm install` there: a copy shares the main tree's `node_modules`. Remove only your own copies.
- Touch nothing outside the scope, and kill only your own processes, by PID.
- Scratch goes in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-362/`. Every `cd` ends `|| exit 1`.
- A text range's edge compares within 1/64px (WebKit's layout unit); a box's within 0.01px.
- Write `result.md` here, with the measurements, each mutation's red per engine, and any pick for the user.
