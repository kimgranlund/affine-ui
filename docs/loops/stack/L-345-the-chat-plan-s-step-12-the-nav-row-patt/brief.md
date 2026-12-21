# L-345: the nav row pattern, a.nav-item (the chat plan's step 12)

Asked: "Yes, plan them" (2026-12-11) and D162, which makes the nav row a pattern. The user marked the prototype's chat rows with "all sorts of bugs". A `ui-button` holds one centred line, so its title and time dropped below the icon (L-336).
Scope: `kit/patterns/nav-item/`, `kit/patterns/registry.ts`, `kit/test/pattern-nav-item.test.js`, `kit/test/suite.js`, `kit/choices.ts`, `docs/vocabulary.json`.

Read first:
- `kit/patterns/CLAUDE.md` (Author), all 13 steps;
- the plan's step 12 in `docs/loops/chat-parts/plan.md`;
- the prototype's sidebar (`prototypes/agent-chat/index.html` and `chat.css`), and the sidebar shell's rail (`data-rail`, L-331);
- D112 (insets), D113 (the selected row's tint), D150 (hover rules).

## Contract
- **The element:** `a.nav-item`, a native link: the `href` is the page's, and `aria-current="page"` marks the current one.
- **Parts:** an `icon` (a `ui-icon`, optional), a `label`, and a `meta` (optional, muted, never shrinks).
- **One line, one control height (H) tall.** Icon, label and meta are each centred on the row. The label ellipsizes at one line. The meta sits at the inline end.
- **Insets** follow D112's rule for a row, the way the listbox's options sit. Say which existing token each inset reads. No new constant unless one is unavoidable; if one is, it is an input named once, with its reason.
- **Grounds:**
  - `aria-current="page"` takes the selected tint, as the listbox's selected row does (D113);
  - hover and press only under `(hover: hover)`;
  - focus-visible draws the kit's ring inside the row's box, with no clipping in a scrolling nav.
- **In the sidebar's rail:** only the icon shows. The label and meta are hidden visually, never with `display: none`, so the link keeps its name. Use the rail's existing `data-rail` rule if it reaches, or say why not.
- **Selectors:** under `@layer kit`, all starting at `a.nav-item`, with `[hidden]` handled (step 10).
- **The manifest:** `status: "experimental"`, a `use`, an `avoid` (a button for an action, `ui-tabs` for panes), `a11y`, an example, and examples for current, hover and the rail.
- **`kit/choices.ts`:** add the option where a page picks how to list its places, if such a choice exists; otherwise say so.
- **The vocabulary:** add "nav row" if the vocabulary check needs it.
- **The known gap** "No component yet for sidebar nav rows" in `docs/STATE.md` is the orchestrator's to close: do not touch STATE.md.

## Proof (`pattern-nav-item.test.js`, three engines, at 10, 14 and 22px)
- **Centres:** the row is H tall, and the icon, label and meta centres equal the row's centre to 0.01px.
- **Ellipsis:** a long label ellipsizes and the meta keeps its whole width.
- **Grounds:** current takes the tint, and hover changes only the ground, never a box.
- **The rail:** in it, the row is a square of H with the icon centred, and its accessible name is the label.
- **Hidden:** a hidden root or part.
- **The headless line,** with and without the token files.
- **Mutations:** each new rule removed in turn is red.
- **The command:** `node scripts/stack.mjs test L-345 --only pattern-nav-item,site,pages`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-345` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-345/`, never under `scripts/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- If the site's pages need a file outside the scope (generated from the registries, they should not), stop and say which.
- Write `result.md` here, with each mutation and its red per engine.
