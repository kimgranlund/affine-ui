# L-367: the review's fixes for L-363 (renderProse)

The user's standing word is "Yes, build fixes", one round. Scope: `kit/core/prose.js`, `kit/test/prose-render.test.js`, `kit/patterns/prose/prose.manifest.ts`.
PROBES (read-only): `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-363-probes/` (`bang.js`, `dos.js`, `tablebomb.js`, `subset.js`, `runner.mjs`, `common.js`).

## Findings (the reviewer's words, shortened)
1. **`prose.js:399, 433, 468-474`.** Every `!` that does not open an image is replaced by a newline, or by a `<br>` after two spaces. `special` holds `!`, and a `!` not before `[` falls through to the last `else`, the newline branch.
   - `Hello! world` gives `<p>Hello↵ world</p>`.
   - `a != b` reads "a = b".
   - `# Great!` gives `<h3>Great↵</h3>`.
2. **`prose.js:345-349, 459`.** Three inline shapes are quadratic, at ms for 10,000 then 100,000 characters:
   - Triple-star openers then single closers, `'***a '`×n/2 then `'a* '`×n/2: 6 → 560 in Chromium.
   - Emphasis pairs past 12 deep, `'*a _a '`×k, `x`, `' a_ a*'`×k: 10 → 902.
   - Open brackets then links, `'['`×n/2 then `'[a](u)'` repeated: 13 → 222, and Firefox 2,157.
   - Also super-linear: open images then links, and emphasis pairs round a 12-deep run with open brackets.
   - Causes: `wrap` walks the span before it tests the limit and budget, and a refused wrap leaves the span for the next pair; line 459 walks every open bracket on each link.
3. **`prose.js:574-577`.** A table's cells are columns times rows: `'|a'`×n/8, `'|-'`×n/8, then `'x\n'`×n/4 gives 3,125,000 `td` from 10,002 characters.
4. **`prose.js:457`.** A link whose text nests past the limit loses its text: a link round twelve nested emphases, then ` tail`, gives `<p> tail</p>`. The header says "their text kept".
6. **Sentence, `prose.manifest.ts:21`.** Say that the output holds `ui-button` and `ui-icon`. A page that renders code or tables links `kit/patterns/code/code.css` and `kit/patterns/table/table.css`, and loads the define files and CSS of `ui-button` and `ui-icon`; without the button's, Copy answers a pointer only.
7. **Sentence.** Write "The time is linear" only once it is true for findings 2 and 3, and say what bounds it.

## DONE (what a test observes)
- `!` outside `![` renders as `!`, in a paragraph, a heading, inline and before a newline. `<!-- c -->` shows as written.
- Each shape in finding 2, and its two variants, grows about 10× from 10,000 to 100,000 characters in each engine, not 100×. Add them to `PATHOLOGICAL`, with the time ratio asserted.
- A table's cell count is bounded by the source: say the bound (columns capped, or rows not padded past a cap, or the header's width capped) and test the bomb shape.
- Every character of a link's text nested past the limit reaches the page as text.
- Every test that fixes a finding fails on f0e3b2bc's `prose.js`. Show both runs.
- Add a corpus row with `HTTP://EXAMPLE.COM` accepted, and one with white space inside a scheme refused, so the two surviving mutations of `safeHref` (the strip and the case fold) go red.

## KEEP
The 18 existing tests, the injection lists, streaming identity and its exception, and the look test.

## DO NOT
- Widen: notes 8 and 10 to 13 (the stripped address set, the write count, `highlight` identity, a moved block, the raw marks in a table's label) are recorded, not yours.
- Run `npm ci` or `npm install` in a snapshot copy.
- Commit, or write to git by hand.
- Open, read or grep the dotfiles the settings deny.

Run `node scripts/stack.mjs test L-367 --only prose-render,pattern-prose,site,pages` and `--static`. Write `result.md` here.
