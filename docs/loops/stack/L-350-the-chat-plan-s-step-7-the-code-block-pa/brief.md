# L-350: the code block pattern, figure.code (the chat plan's step 7)

Asked: "Yes, plan them" (2026-12-11). Three decisions apply:
- D152 names `figure.code`;
- D155: highlighting is a page's hook, with no highlighter in the kit;
- D158: the transcript announces everything, so a copy's result is spoken.

The prototype's `figure.codeblock` (L-336, L-337), in `prototypes/agent-chat/`, is the model. The user marked its bar: "geometry check".
Scope: `kit/patterns/code/`, `kit/patterns/registry.ts`, `kit/core/copy.js`, `kit/test/pattern-code.test.js`, `kit/test/suite.js`, `scripts/check/packages.mjs` (only if a core file needs `CORE_PUBLIC`).

Read first:
- `kit/patterns/CLAUDE.md` (Author), all 13 steps, steps 5, 6 and 11 especially;
- the plan's step 7 and its risks, in `docs/loops/chat-parts/plan.md`;
- `kit/core/live.js` (`announce`);
- `kit/patterns/toast/toast.manifest.ts` and `kit/core/toast.js`, a pattern whose script is in core;
- `kit/patterns/chip/` and `kit/patterns/nav-item/`, the newest patterns.

## Contract
- **Markup:** `<figure class="code" data-language="js">` holds:
  - a `bar` part, a `figcaption` holding the language label and a Copy button (a quiet small `ui-button`, or the kit's own icon button; say which and why);
  - a `pre` part with `<code>` inside.
- **The bar:** one control height tall. The label's start inset is the `pre`'s text edge, so the label and the code start on one line (D112). The button's end inset is `--margin`. No new constant.
- **The pre:**
  - `tabindex="0"`, because it can scroll, written by the page as the example shows;
  - scrolls sideways and never wraps;
  - its focus ring is not clipped (rule 11);
  - padded by the text edge;
  - monospace from the type tokens.
- **The script, `copyCode(figure)`, in `kit/core/copy.js`:**
  - writes the `code`'s textContent to the clipboard;
  - announces "Copied" (polite) or "Copy failed" through `announce`;
  - returns a Promise of true or false;
  - never throws on a refused clipboard.

  Wiring the button stays the page's: one call in its click handler, as the example shows. The pattern's manifest names the script and its exports. The package file-set line must ship `copy.js`; use `CORE_PUBLIC` with its reason only if nothing shipped imports it.
- **The hook:** `data-language` is the only hook. A page highlighter may rewrite the `code`'s children, and Copy still copies the text. Say so in the manifest's `use`.
- **The manifest:**
  - `status: "experimental"`, a `use` and an `avoid` (inline `code` in prose for a word, `kbd` for keys);
  - `a11y`: the pre is a named tab stop, its name being the figure's caption, by `aria-labelledby` or by the figure; say which the test proves;
  - an example, and examples for a long line and a hidden bar.

## Proof (`pattern-code.test.js`, three engines, at 10, 14 and 22px)
- **The bar:** it is H tall; the label's and the button's centres equal the bar's; the label's start equals the code text's start, to 0.01px.
- **The pre:** a long line scrolls sideways (scrollWidth > clientWidth) and never wraps. The focus ring is drawn whole in the figure.
- **Copy:**
  - a stubbed clipboard receives the text, including after a highlighter-like rewrite into spans;
  - a refused one gives false and "Copy failed" in the polite region;
  - success gives "Copied".
- **Hidden:** a hidden root or part; the headless line, with and without the token files.
- **Mutations:** each rule and each branch of `copyCode` removed in turn is red. The package file-set line is red without `copy.js`.
- **The command:** `node scripts/stack.mjs test L-350 --only pattern-code,packages,site,pages`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-350` copies; remove only your own.
- Kill only your own processes. Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-350/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- If the site's pages or the catalog need a file outside the scope, stop and say which.
- Write `result.md` here, with the measured centres, each mutation's red per engine, and any pick for the user.
