# L-353: the turn pattern, article.turn (the chat plan's step 6)

Asked: "Yes, plan them" (2026-12-11).
- D152 names `article.turn` with `data-from="person|agent"`.
- D157 sets a person's message at most 44F wide, the shell's measure: `--shell-measure` in `tokens/shell/shell.css`, with no new input.

The prototype's `.turn`, `.bubble` and `.body` in `prototypes/agent-chat/chat.css` are the model. The user marked its rows "spacing / margins bugs" and its avatars "too small"; L-342 set them at the default size.
Scope: `kit/patterns/turn/`, `kit/patterns/registry.ts`, `kit/test/pattern-turn.test.js`, `kit/test/suite.js`.

Read first:
- `kit/patterns/CLAUDE.md` (Author), all 13 steps;
- the plan's step 6 in `docs/loops/chat-parts/plan.md`;
- `ui-avatar`'s manifest;
- `tokens/shell/`;
- the surface tokens (`--surface-padding`, `--surface-radius`, the over and lift grounds);
- `kit/patterns/chip/` and `kit/patterns/code/`, the newest patterns;
- the L-345 and L-350 learnings in their `result.md`. Before choosing a long example, check the site's specimen width rule (`scripts/site-check.mjs`): a new row shifts the hover check's middle row.

## Contract
- **Markup:** `<article class="turn" data-from="person|agent">` holds:
  - an `avatar` part: optional, a `ui-avatar`; an agent's turn shows it, a person's does not by default;
  - a `body` part: a column holding the message, which may be `div.prose`, `figure.code`, `ol.trace` or plain text, none of which this pattern styles;
  - an `actions` part: optional, a row of quiet icon buttons under the body (copy, retry), which the page wires.
- **A person's turn:** the body is a lifted surface at the inline end:
  - its width is its content's, at most `--shell-measure` and never past the turn;
  - it is padded and rounded by the surface tokens;
  - its actions sit under it, at its inline end.
- **An agent's turn:** the avatar, then the body as a column at most `--shell-measure` wide, with no surface.
  - The avatar's centre is on the first line's centre of the body's text. Say how; the line box is one `--line-height` step, from the type tokens.
  - The gap between avatar and body is a kit gap token (`--gutter` or `--gap`; say which and why, D112).
- **Gaps:** the parts inside the body are a column with the kit's group gap; the pattern does not space the turns themselves (the transcript, step 13, does). No new constant.
- **rtl:** mirrors; the person's turn sits at the inline end in both directions.
- **The manifest:**
  - `status: "experimental"`, a `use` and an `avoid`: a `ui-card` for a record, and a comment thread in the listing patterns if one exists, else say so;
  - `a11y`: an article per turn, named by the page (`aria-label` "You said", or `aria-labelledby` a visually hidden author), and the actions' buttons named;
  - examples: person, agent, agent with actions, a long word that must wrap without widening the turn.

## Proof (`pattern-turn.test.js`, three engines, at 10, 14 and 22px)
- **Width:** the person's body is at most the measure, flush to the inline end; a short message is only as wide as its text plus padding. The agent's body is at most the measure.
- **The avatar:** its centre equals the first text line's centre to 0.01px.
- **Overflow:** a long unbroken word wraps inside the body, and the turn never overflows its container. rtl mirrors.
- **Hidden:** a hidden root or part; the headless line, with and without the token files.
- **Mutations:** each new rule removed in turn is red, with the fixture's container wider than the measure.
- **The command:** `node scripts/stack.mjs test L-353 --only pattern-turn,site,pages`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-353` copies, and remove only your own.
- Kill only your own processes. Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-353/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- If a site check needs a change outside the scope, stop and say which line and why.
- Write `result.md` here, with the measured widths and centres, each mutation's red per engine, and any pick for the user.
