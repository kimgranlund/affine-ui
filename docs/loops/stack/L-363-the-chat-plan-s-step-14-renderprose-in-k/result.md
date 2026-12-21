# L-363 result: renderProse (chat plan step 14)

Status: built, blocked at the gate by one line outside the scope (below).

Built: `kit/core/prose.js` (the renderer), the manifest's `script` and `exports`, `kit/test/prose-render.test.js` (66-source corpus), `kit/test/suite.js`, `CORE_PUBLIC` in `scripts/check/packages.mjs`.

## Picks (not confirmed by the user)
- Returns nothing; state is kept per target in a WeakMap. Copy is wired by the script (one click listener on the target, calling copyCode).
- Refused link (other scheme, empty, over 2048 characters): its text stays, as plain text. No autolinks or bare addresses. No new tab. A link title is dropped.
- A table's region is named "Table: <header cells>". A `---:` column is a figure column.
- headingLevel is clamped to 3 to 6 (the pattern styles h3 to h6). Code caption ids: `<prefix>-code-<n>`, prefix = options.idPrefix, else the target's id, else one `prose-<n>` per target.
- "Finished": a block whose lines the new source repeats at its place; from the first that differs on, rebuilt. The block before the last may be rebuilt when the new last line joins it (a list's next item): found by the every-prefix test, so the identity assertion allows it only when the block count falls.
- No lazy continuation, no indented code, no setext headings, no reference links; labels (Copy, Code) are English.

## Timings (this machine, ms)
1 MB: Chromium 83, Firefox 148, WebKit 115. One more character on 0.5 MB: 4 to 5. 32 pathological inputs at 10,000 and 80,000 characters: the worst is a run of fences (Chromium 6.6 and 56.5, Firefox 13 and 121, WebKit 9 and 72), all linear (8x input, about 8x time).

## Mutations (in the suite, each engine passes the test that requires them red)
Scheme check removed, text-only highlight made a parse, prefix-stability rule removed: each gives its own finding in Chromium, Firefox and WebKit (the real file gives none).

## Not done
`node scripts/stack.mjs test L-363 --static` and `--only ...` both refuse on one FAIL: `kit/blocks/transcript: uses names the pattern prose and kit/blocks/transcript/transcript.define.js does not bundle its script kit/core/prose.js`. The fix is in `kit/blocks/transcript/` (its define file imports `renderProse`, or its `uses.patterns` drops prose): outside this scope.

## Orchestrator

`block-transcript` no longer lists `prose` in `uses.patterns`: it hosts turns and renders no Markdown, and a block that names a pattern with a script must bundle it. The scope gained `kit/blocks/transcript/transcript.manifest.ts`.
