# How nowind built its agent chat (nowind-main's report, 2026-12-11)

Read-only, asked at the user's word ("check with nowind-main how they built the chat UI and managing context, catalogs, generation workflows"). Paths are in /Users/kimba/Projects/nowind. A summary in my words; the session's full message is in this session's transcript.

## Chat UI (site/playground/agent-chat/chat.js; contracts/components/{message,composer,trace,tool-call,code-block,citation,attachment,response-actions}.json)
- **Transcript:**
  - `[data-feed]` with `role="log"` and `aria-live="polite"`.
  - Each turn is `role="article"`, labelled "You" or the agent's name. User turns sit at the end, at the text measure; agent turns are full width.
  - Pinning is naive: `scrollTop = scrollHeight` on every delta, with no at-bottom test and no jump-to-latest. Nowind's own known gap.
  - The log announces everything politely, which is chatty. Also a known gap.
- **Streaming:**
  - The gateway streams JSON lines. Each `delta` re-renders the turn's markdown, `step` updates a Trace, and `ui` mounts an A2UI surface.
  - Stop is an AbortController in the composer. On stop, running steps become "stopped". Errors render inline as `role="alert"`.
- **Thinking and tool calls:**
  - One "Trace" per turn: a collapsible summary ("Read 4 sources, drew X …") with one step per item (label, status, time, detail).
  - Tool calls are steps, not bubbles. Raw thinking is never shown.
- **Composer:**
  - a textarea with `field-sizing: content`, Enter to send;
  - attachment chips: a pill with an info popover giving source and size, and a remove button;
  - an "Add context" menu;
  - one model-and-thinking trigger, whose popover holds two listboxes;
  - a dictate/send swap.
- **Chat list:**
  - None on the chat page.
  - The studio keeps threads with `root.chat.use(id)`, status and history. Each thread's state shows as a badge on its frame.
- **Focus:** the composer keeps focus after send. There is no focus management per turn.

## Rich content
- **Markdown:** a hand-written `md()` in chat.js with no dependency. It escapes everything first, then handles paragraphs, lists, headings, inline code, bold and fenced code. It sanitises by construction: there is no raw HTML.
- **Code:** fenced code is a Code block figure, a caption with the language and Copy over a mono `pre`.
- **No highlighting, deliberately.** Citations have a contract but are not emitted yet.

## Context
- **Files:** each playground has `context.json` (sources), `session.json` and `gateway.json`, each schema-checked.
- **Sources:**
  - Each source is files projected to text (classes, components, catalog, json or text), hard-cut at `maxChars`.
  - The studio uses about 110k to 180k characters a source.
- **The gateway:**
  - builds the system prompt and marks its last block `cache_control: ephemeral`;
  - keeps the key server-side.
- **History:**
  - The full history is resent each turn, with no summarising.
  - Page context is stripped from all but the newest user message.
  - Drawings become short notes (`[Drew surface X]`).
  - Tool results are not carried across turns.

## Catalogs
- **The catalog:** `contracts/a2ui.catalog.json` is generated from the component contracts. It holds a JSON Schema per component (literal or `{path}` props, child ids, actions), plus worked patterns, blocks and widget trees. About 440 KB.
- **What the model gets:** a projection of names, props, short descriptions and "use X instead when …" alternatives, plus the trees, capped at 180k characters.
- **Validation (`checkSurface`):**
  - every component exists and matches its schema;
  - ids are unique, a root exists, and every child id resolves;
  - composition rules are code checks: a chart only in a widget, page model, navbar crowding, Stat label lengths.
- **The runtime** (`site/shared/a2ui.js`) validates again on apply.

## Generation
- **Tools:** `render_ui` (a whole surface) and `update_ui` (changed or new components and removals, merged into the last surface, then the whole result checked).
- **Repair loop:** problems return as `is_error` tool results, at most 12 listed, for up to 4 rounds. A passing surface streams as A2UI messages.
- **No partial UI:** no surface is drawn from token-level partial JSON.
- **The browser's second loop:**
  - It renders each drawing in an iframe at a real width, scheme and tier.
  - It runs type, geometry and layout audits plus a scope check (changes outside the user's pick), and sends findings back, at most 2 rounds.
- **Eval:** `scripts/studio-eval.mjs`, 34 prompts with holdouts, rendered headless and audited; an advisory judge over screenshots.
- **What worked:**
  - catalog-shaped tools with code-checked rules, which beat prose;
  - error tool results, which fix most problems in 1 or 2 rounds;
  - worked trees as starting points;
  - `update_ui` for scoped edits;
  - rendering at real widths.
- **What failed:**
  - prose rules ignored until they were code checks;
  - full surface JSON in history, which bloated it;
  - repair thrash on a wrong baseline;
  - parallel threads, which needed a cap counted at scheduling.

## Chose against
- a markdown or highlighting library;
- free-form HTML generation;
- token-level partial JSON;
- summarising history;
- a server session store;
- showing raw thinking.

## Gaps Nowind shares
- pinning with jump-to-latest;
- a live-region policy per message;
- a chat list component.

## Against Affine
- Affine has `kit/core/a2ui.js`, a catalog package with JSON Schemas and a prompt-sized index, and a validator module (L-208).
- Affine has no gateway, no repair loop, no render-and-audit loop and no eval of generated UI.
