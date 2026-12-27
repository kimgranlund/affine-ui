import { definePattern } from '../../manifest.ts';

const CODE = '<figure class="code" data-language="js"><figcaption data-part="bar"><span data-part="label" id="prose-code-label">JavaScript</span></figcaption><pre data-part="pre" tabindex="0" aria-labelledby="prose-code-label"><code>npm run check</code></pre></figure>';
const TABLE = '<div data-part="scroll" role="region" aria-label="Checks by engine" tabindex="0"><table class="table"><thead><tr><th scope="col">Engine</th><th scope="col" data-figure>Passes</th></tr></thead><tbody><tr><td>Chromium</td><td data-figure>2,983</td></tr><tr><td>Firefox</td><td data-figure>2,982</td></tr></tbody></table></div>';
const FULL = `<div class="prose"><p>The build is <strong>green</strong>: every check passed, as <em>noted</em> in <a href="https://example.com/checks">the checks page</a>, and <code>npm run check</code> exits 0.</p><h3>What ran</h3><ul><li>Tokens<ul><li>Geometry</li><li>Colour</li></ul></li><li>Kit</li></ul><ol><li>Build</li><li>Check</li></ol><h4>Details</h4><blockquote><p>Nothing is rounded.</p></blockquote><h5>Command</h5>${CODE}<h6>Results</h6>${TABLE}<hr><p>That is all.</p></div>`;

/** <div class="prose">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "prose",
  summary: "Generated or rich text set as plain HTML: paragraphs, lists, task items, h1 to h6, quotes, rules, links, inline code, strong, em and del, with a code block and a table nested. Blocks are a group gap apart, a heading takes the section gap above, a list's text starts one slot in.",
  use: "For rich text a page or a renderer writes as plain HTML, many paragraphs, lists and headings: an agent's reply, a document, an article body. It styles the renderer's subset (D154, D247) whole, so the renderer's output needs no other CSS. It sets no width: the container it sits in does, a turn's body, for one.",
  avoid: [
    { when: "One line or one short paragraph of interface text in a type role", instead: "ui-text", why: "A ui-text is an element an agent writes by variant; prose is a container of many plain elements." },
  ],
  status: "experimental",
  element: "div",
  selector: "div.prose",
  css: "prose.css",
  script: "kit/core/prose.js",
  exports: [
    { name: "renderProse", signature: "renderProse(target, source, options?) → void", what: "Writes Markdown into target, a div.prose, as the plain elements this pattern styles, replacing what it holds. Every character of the source reaches the page as text (createElement, textContent, a closed list of elements and attributes): raw HTML, footnotes and maths show as text. Subset: paragraphs, hard breaks, headings (# or a paragraph underlined with =; # is an h3, deeper marks shift and stop at h6, and data-heading keeps the mark's own number, so the six look apart), emphasis, strong, ~~struck~~ as del, inline code, links, <autolinks> and bare http and https addresses, lists nested to 3, task items (li with data-task open or done, its mark a named ui-icon and not a control), block quotes, fenced code as figure.code (a caption with the language and a Copy button the script wires), GitHub tables in the scroll part (a column ruled ---: is a figure column, :---: is centred), rules; an image is a link with its alt. A link's address is read after decoding entities and removing white space and control characters; only http, https, mailto and relative addresses become an href (others leave the link's text), http, https and // ones get rel=\"noopener noreferrer\", none opens a tab. options.headingLevel (1 to 6, default 3), options.highlight(code, language) → a Node (appended) or a string (set as text, never parsed), options.idPrefix (the code captions' ids are <prefix>-code-<n> in document order; default the target's id, else one prefix per target). Called again on the same target it keeps the node of every block whose lines the new source repeats, from the first block that differs it rebuilds, so a stream rebuilds the last block (the block before it too when the new last line joins it, as a list's next item); an open fence or list renders as it stands. Lists and quotes inside one another stop at 3, emphasis and links nest to 12, a link address is read to 2048 characters. The time is linear, and what bounds it: the inline marks of a line share a work budget of 32 steps a character (past it marks are dropped and their text kept), and a table's cells are at most twice the characters of its source (a short row is padded only while they last); a 1 MB source takes a few tenths of a second at most. The output holds ui-button and ui-icon (a code block's Copy button, a task's mark): a page that renders code, tables or task items links kit/patterns/code/code.css and kit/patterns/table/table.css, and loads the define files and CSS of ui-button and ui-icon, because without the button's, Copy answers a pointer only." },
  ],
  children: [
    { part: "task", by: "author", what: "The mark of a task item, a named ui-icon that is the first child of an li with data-task (open or done): it takes the marker's room. Nothing to press: a list to tick is a ui-checkbox each." },
    { part: "scroll", by: "author", what: "A div marked data-part=\"scroll\" holding one table.table, in the prose, a list item or a quote: it scrolls sideways when the table is wider than the prose and is a tab stop (tabindex=\"0\"), so it has role=\"region\" and an aria-label naming the table." },
  ],
  tokens: ["--control-border", "--levels-group-gap", "--control-inset", "--type-leading", "--radius-nested", "--type-line-body", "--control-margin", "--levels-section-gap", "--control-slot", "--control-text-edge", "--type-label", "--type-body", "--type-title"],
  colors: ["--color-field", "--color-ink", "--color-line", "--color-link", "--color-muted", "--color-strong"],
  properties: [
    { name: "--pattern-prose-line", default: "var(--type-line-body, 1.5em)", note: "The body's line, one --type-line-body step." },
    { name: "--pattern-prose-gap", default: "var(--levels-group-gap, 1.1875em)", note: "Between blocks, and below a heading: the group gap." },
    { name: "--pattern-prose-section-gap", default: "var(--levels-section-gap, 1.5em)", note: "Above a heading of rank 4 or 5: the section gap." },
    { name: "--pattern-prose-h1-section-gap", default: "var(--levels-section-gap, calc(1.5em / 1.375))", note: "Above a heading of rank 1: the section gap; the fallback is over its size at 16px, because it resolves on the heading." },
    { name: "--pattern-prose-h2-section-gap", default: "var(--levels-section-gap, calc(1.5em / 1.25))", note: "Above a heading of rank 2: the section gap; the fallback is over its size at 16px, because it resolves on the heading." },
    { name: "--pattern-prose-h3-section-gap", default: "var(--levels-section-gap, calc(1.5em / 1.125))", note: "Above a heading of rank 3: the section gap; the fallback is over its size at 16px, because it resolves on the heading." },
    { name: "--pattern-prose-h6-section-gap", default: "var(--levels-section-gap, calc(1.5em / 0.875))", note: "Above a heading of rank 6: the section gap; the fallback is over its size at 16px, because it resolves on the heading." },
    { name: "--pattern-prose-h1-size", default: "calc(3 * var(--type-title, 1.125em) - 2 * var(--type-body, 1em))", note: "Rank 1 is the body plus three steps, a step being the title role less the body (D247)." },
    { name: "--pattern-prose-h2-size", default: "calc(2 * var(--type-title, 1.125em) - var(--type-body, 1em))", note: "Rank 2 is the body plus two steps." },
    { name: "--pattern-prose-h3-size", default: "var(--type-title, 1.125em)", note: "Rank 3 is the title role, the body plus one step; ranks 4 and 5 are the body's size." },
    { name: "--pattern-prose-h6-size", default: "var(--type-label, 0.875em)", note: "Rank 6 is the label role." },
    { name: "--pattern-prose-h1-line", default: "calc(1em + var(--type-leading, calc(0.5em / 1.375)))", note: "Its line is its size plus the leading, as the body's is; a line-height's em is the heading's own." },
    { name: "--pattern-prose-h2-line", default: "calc(1em + var(--type-leading, calc(0.5em / 1.25)))", note: "Its line is its size plus the leading, as the body's is; a line-height's em is the heading's own." },
    { name: "--pattern-prose-h3-line", default: "calc(1em + var(--type-leading, calc(0.5em / 1.125)))", note: "Its line is its size plus the leading, as the body's is; a line-height's em is the heading's own." },
    { name: "--pattern-prose-h6-line", default: "calc(1em + var(--type-leading, calc(0.5em / 0.875)))", note: "Its line is its size plus the leading, as the body's is; a line-height's em is the heading's own." },
    { name: "--pattern-prose-heading-weight", default: "600", note: "The weight of the type roles' headings." },
    { name: "--pattern-prose-strong-weight", default: "600" },
    { name: "--pattern-prose-list-indent", default: "var(--control-slot, 1.5em)", note: "A list's text starts one slot in, S: the room an icon takes in a row, so a bullet or number takes the room an icon would. It is not the text edge, 2M (D112), which at 10px text is 2px and cannot hold a marker. A pick, not confirmed. A nested list is indented once more." },
    { name: "--pattern-prose-item-gap", default: "var(--control-margin, 0.4375em)", note: "Between list items, and between the blocks inside one; an item's text that a paragraph, a heading or a rule follows is a p." },
    { name: "--pattern-prose-quote-padding", default: "calc(var(--control-text-edge, 0.875em) - var(--control-border, 1px))", note: "A quote's text starts at the text edge, 2M (D112): its rule and this." },
    { name: "--pattern-prose-border-width", default: "var(--control-border, 1px)", note: "A quote's rule and a horizontal rule." },
    { name: "--pattern-prose-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-prose-code-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--pattern-prose-code-size", default: "var(--type-label, 0.875em)", note: "Inline code is the label size." },
    { name: "--pattern-prose-heading-code-size", default: "calc(1em - var(--type-body, 1em) + var(--type-label, 0.875em))", note: "Inline code in a heading of rank 1 to 3: as much under the heading as it is under the body." },
    { name: "--pattern-prose-code-padding", default: "var(--control-inset, calc(0.375em / 0.875))", note: "At each side of inline code; the fallback is over the code's size at 16px." },
    { name: "--pattern-prose-code-radius", default: "var(--radius-nested, calc(0.4375em / 0.875))", note: "One level in (D167): inline code sits inside the line, its corner nested in the control radius by the margin." },
    { name: "--pattern-prose-code-bg", default: "var(--color-field, gainsboro)", note: "The field ground, which is neutral alpha 2 (D170): a quiet ground that differs from the page's own in both schemes." },
    { name: "--pattern-prose-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-prose-heading-fg", default: "var(--color-strong, black)" },
    { name: "--pattern-prose-muted-fg", default: "var(--color-muted, dimgray)", note: "Headings of rank 5 and 6, a quote and a task's mark." },
    { name: "--pattern-prose-link-fg", default: "var(--color-link, steelblue)", note: "A link: accent 11 (D161)." },
    { name: "--pattern-prose-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "A link's ring and the scroll part's." },
    { name: "--pattern-prose-focus-offset", default: "0px", note: "On the edge (D66)." },
  ],
  a11y: { role: null, name: "A container with no role of its own. A page writes the headings its outline needs, h3 and down under its own h2; a renderer that moves a heading down the outline keeps its look by data-heading; a link is named by its text, so write the text to say where it goes; the scroll part has role region and an aria-label naming its table, because a scrolling box is a tab stop.", keys: ["Tab reaches each link and the scroll part in order (the browser's); arrows scroll the part sideways when it has focus"] },
  example: FULL,
  examples: [
    { title: "The first two ranks, moved down the outline", markup: '<div class="prose"><p>Text.</p><h3 data-heading="1">The <code>build</code></h3><p>Text.</p><h4 data-heading="2">What ran</h4><p>Text, some of it <del>struck</del>.</p></div>' },
    { title: "A heading first, a link focused", markup: '<div class="prose"><h3>Heading</h3><p>See <a href="https://example.com/a">the page</a>.</p></div>', state: "focus-visible" },
    { title: "A long address wraps", markup: '<div class="prose"><p>Read https://example.com/a/very/long/address/that/has/no/break/at/all/and/runs/on/and/on/and/on/and/on/and/on and then stop.</p></div>' },
  ],
  notes: [
    "The container never sets a width: a turn's body, a column or a page does. It is a block that shrinks to its content and never past what holds it, so a wide table scrolls in its part and does not widen the prose.",
    "Only a top margin is set, on every block but the first: the first child's top and the last child's bottom are the container's, so the prose sits flush in a turn's body. A list's bullet hangs in the room of one slot; a number of two digits at 10px text is wider than it and hangs a few pixels past the container's start (seen in the L-355 shots at 10px).",
    "A figure.code nested directly in the prose keeps its own look and takes only the gap; a table's scroll part scrolls at any depth, and a word in a cell does not wrap there, so a wide table scrolls.",
    "A heading's look is its rank: its element's number, or data-heading (1 to 6) where the element had to move down the outline. Ranks 1 to 3 are the body plus three, two and one steps (20, 18 and 16px on 14px text), 4 and 5 the body's size, 5 muted, 6 the label's, muted: close to the text at every size, so a heading never competes with the page's own h2 (D247).",
  ],
});
