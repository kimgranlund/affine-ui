# L-363: renderProse, the prose pattern's script (the chat plan's step 14)

Asked: "Yes, plan them" (2026-12-11). Decisions D153 (a small renderer, escape-first, no dependency, createElement and textContent only, never innerHTML), D154 (the subset), D155 (highlighting is the page's hook). This is the kit's first parser of untrusted text: a high-risk review follows.
Scope: `kit/core/prose.js`, `kit/patterns/prose/prose.manifest.ts` (its `script` and `exports`), `kit/test/prose-render.test.js`, `kit/test/suite.js`, `scripts/check/packages.mjs` (`CORE_PUBLIC`, so the package ships the script; give its reason as the others do).

Read first: `kit/patterns/CLAUDE.md` (a pattern's script, step 5), `kit/patterns/prose/` (what the CSS styles: the renderer's output needs no other CSS), `kit/patterns/code/` and `kit/core/copy.js` (`figure.code`'s markup, `data-language`, the Copy button), `kit/core/jsx.js` for house style, `kit/patterns/table/` for `table.table` and the prose's `data-part="scroll"` region.

## Contract
- `renderProse(target, source, options?)`: writes the rendered blocks into `target` (a `div.prose`), replacing what it holds; returns nothing or a handle (say which). `options`: `headingLevel` (default 3: `#` becomes h3, deeper levels shift and stop at h6), `highlight(code, language)` returning a Node or a string set as text (never parsed as HTML), and an id prefix for the code captions' `aria-labelledby` (say how ids stay unique).
- **Subset (D154):** paragraphs, hard line breaks, headings, emphasis, strong, inline code, links, lists (ordered and not) nested to 3, block quotes, fenced code as `figure.code` (caption with the language and Copy, `pre` a tab stop), GitHub tables as `table.table` in the scroll part (named, a tab stop), thematic rules. Raw HTML shows as text. An image `![alt](url)` becomes a link with the alt as its text, under the same scheme rule. No footnotes, task lists or maths: their source shows as text.
- **Links:** `href` is set only for http, https, mailto and relative URLs (decide and say how a scheme is read: after trimming and removing control characters and whitespace, case-insensitive, so `JaVa\tScript:` and `&#106;avascript:` fail). Any other is text. External links get `rel="noopener noreferrer"`; say whether they open in a new tab (default: no).
- **Escape-first:** every character of the source reaches the page only through `textContent`, a text node or an attribute set by `setAttribute` on a known-safe name. The file has no `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `DOMParser`, `createContextualFragment`, `document.write` or `on*` attribute; `check`'s refusal line for blocks covers the view and class, so add a test that greps this file too.
- **Streaming:** called again on the same target with a source that extends the last, it keeps every finished block node (identity kept) and rebuilds only the last block and any block whose source changed. An open fence or list in the tail renders as it stands, and closes later without the earlier blocks moving. Say the rule for "finished".
- **Limits:** nesting deeper than 3 is flattened (say how); input of 1 MB renders in under a set time in each engine (measure and state it); pathological inputs (10,000 `*`, 10,000 `[`, 10,000 backticks, 10,000 `>`) are linear, not quadratic: time them.

## Proof (`prose-render.test.js`, three engines)
- **The corpus:** 40 sources, each with the DOM it must give (as a serialized tree from your own walker, not innerHTML). Cover each construct, their nestings, the edge cases (an unclosed emphasis, a link with brackets in its text, a fence inside a list, a table with a pipe in code, a heading with trailing #s, CRLF), and the hostile ones: `<script>`, `<img onerror>`, `javascript:`, `data:`, `vbscript:`, an entity-encoded scheme, a scheme with a tab or newline, a `[x](  javascript:…)`, an autolink, a NUL.
- **Every prefix:** for each corpus source, render every prefix in turn into one target as a stream, and assert after each: no element outside the subset's tags, no attribute outside a fixed allow-list, no `href` with a disallowed scheme, and the final tree equals the one-shot render. Assert that finished blocks keep their node identity.
- **No script runs:** a global flag a payload would set stays unset; no `<script>`, no `on*` attribute anywhere in any output.
- **Look:** the rendered FULL example from the prose manifest equals the manifest's hand-written markup in the gaps the prose tests measure (reuse its measurement helpers if you can), so the renderer's output needs no other CSS.
- **Timings:** the 1 MB and pathological inputs, per engine.
- **Mutations:** removing the scheme check, the text-only highlight path, and the prefix-stability rule each turns a test red.
- **Commands:** `node scripts/stack.mjs test L-363 --only prose-render,pattern-prose,site,pages`, then `--static`.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-363` copies, and never run `npm ci` or `npm install` there: a copy shares the main tree's `node_modules`. Remove only your own copies.
- Touch nothing outside the scope, and kill only your own processes, by PID.
- Scratch goes in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-363/`. Every `cd` ends `|| exit 1`.
- Write `result.md` here, with the corpus summary, the timings, each mutation's red per engine, and any pick for the user.
