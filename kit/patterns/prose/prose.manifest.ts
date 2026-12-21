import { definePattern } from '../../manifest.ts';

const CODE = '<figure class="code" data-language="js"><figcaption data-part="bar"><span data-part="label" id="prose-code-label">JavaScript</span></figcaption><pre data-part="pre" tabindex="0" aria-labelledby="prose-code-label"><code>npm run check</code></pre></figure>';
const TABLE = '<div data-part="scroll" role="region" aria-label="Checks by engine" tabindex="0"><table class="table"><thead><tr><th scope="col">Engine</th><th scope="col" data-figure>Passes</th></tr></thead><tbody><tr><td>Chromium</td><td data-figure>2,983</td></tr><tr><td>Firefox</td><td data-figure>2,982</td></tr></tbody></table></div>';
const FULL = `<div class="prose"><p>The build is <strong>green</strong>: every check passed, as <em>noted</em> in <a href="https://example.com/checks">the checks page</a>, and <code>npm run check</code> exits 0.</p><h3>What ran</h3><ul><li>Tokens<ul><li>Geometry</li><li>Colour</li></ul></li><li>Kit</li></ul><ol><li>Build</li><li>Check</li></ol><h4>Details</h4><blockquote><p>Nothing is rounded.</p></blockquote><h5>Command</h5>${CODE}<h6>Results</h6>${TABLE}<hr><p>That is all.</p></div>`;

/** <div class="prose">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "prose",
  summary: "Generated or rich text set as plain HTML: paragraphs, lists, h3 to h6, quotes, rules, links, inline code, strong and em, with a code block and a table nested. Blocks are a group gap apart, a heading takes the section gap above, a list's text starts one slot in.",
  use: "For rich text a page or a renderer writes as plain HTML, many paragraphs, lists and headings: an agent's reply, a document, an article body. It styles D154's subset whole, so the renderer's output needs no other CSS. It sets no width: the container it sits in does, a turn's body, for one.",
  avoid: [
    { when: "One line or one short paragraph of interface text in a type role", instead: "ui-text", why: "A ui-text is an element an agent writes by variant; prose is a container of many plain elements." },
  ],
  status: "experimental",
  element: "div",
  selector: "div.prose",
  css: "prose.css",
  script: "kit/core/prose.js",
  exports: [
    { name: "renderProse", signature: "renderProse(target, source, options?) → void", what: "Writes Markdown into target, a div.prose, as the plain elements this pattern styles, replacing what it holds. Every character of the source reaches the page as text (createElement, textContent, a closed list of elements and attributes): raw HTML, autolinks, bare addresses, footnotes, task lists and maths show as text. Subset: paragraphs, hard breaks, headings (# is h3, deeper marks shift and stop at h6), emphasis, strong, inline code, links, lists nested to 3, block quotes, fenced code as figure.code (a caption with the language and a Copy button the script wires), GitHub tables in the scroll part (a column ruled ---: is a figure column), rules; an image is a link with its alt. A link's address is read after decoding entities and removing white space and control characters; only http, https, mailto and relative addresses become an href (others leave the link's text), http, https and // ones get rel=\"noopener noreferrer\", none opens a tab. options.headingLevel (3 to 6, default 3), options.highlight(code, language) → a Node (appended) or a string (set as text, never parsed), options.idPrefix (the code captions' ids are <prefix>-code-<n> in document order; default the target's id, else one prefix per target). Called again on the same target it keeps the node of every block whose lines the new source repeats, from the first block that differs it rebuilds, so a stream rebuilds the last block (the block before it too when the new last line joins it, as a list's next item); an open fence or list renders as it stands. Lists and quotes inside one another stop at 3, emphasis and links nest to 12, a link address is read to 2048 characters. The time is linear, and what bounds it: the inline marks of a line share a work budget of 32 steps a character (past it marks are dropped and their text kept), and a table's cells are at most twice the characters of its source (a short row is padded only while they last); a 1 MB source takes about a tenth of a second. The output holds ui-button and ui-icon (a code block's Copy button): a page that renders code or tables links kit/patterns/code/code.css and kit/patterns/table/table.css, and loads the define files and CSS of ui-button and ui-icon, because without the button's, Copy answers a pointer only." },
  ],
  children: [
    { part: "scroll", by: "author", what: "A div marked data-part=\"scroll\" holding one table.table, directly in the prose: it scrolls sideways when the table is wider than the prose and is a tab stop (tabindex=\"0\"), so it has role=\"region\" and an aria-label naming the table." },
  ],
  tokens: ["--control-border", "--levels-group-gap", "--control-inset", "--type-leading", "--radius-nested", "--type-line-body", "--control-margin", "--levels-section-gap", "--control-slot", "--control-text-edge", "--type-label", "--type-subheading", "--type-title"],
  colors: ["--color-field", "--color-ink", "--color-line", "--color-link", "--color-muted", "--color-strong"],
  properties: [
    { name: "--pattern-prose-line", default: "var(--type-line-body, 1.5em)", note: "The body's line, one --type-line-body step." },
    { name: "--pattern-prose-gap", default: "var(--levels-group-gap, 1.1875em)", note: "Between blocks, and below a heading: the group gap." },
    { name: "--pattern-prose-section-gap", default: "var(--levels-section-gap, 1.5em)", note: "Above an h5 or h6: the section gap." },
    { name: "--pattern-prose-h3-section-gap", default: "var(--levels-section-gap, calc(1.5em / 1.375))", note: "Above an h3: the section gap; the fallback is over h3's size at 16px, because it resolves on the heading." },
    { name: "--pattern-prose-h4-section-gap", default: "var(--levels-section-gap, calc(1.5em / 1.125))", note: "Above an h4, likewise over its size." },
    { name: "--pattern-prose-h3-size", default: "var(--type-subheading, 1.375em)", note: "An h3 is the sub-heading role." },
    { name: "--pattern-prose-h4-size", default: "var(--type-title, 1.125em)", note: "An h4 is the title role; h5 and h6 are the body's size." },
    { name: "--pattern-prose-h3-line", default: "calc(var(--type-subheading, 1em) + var(--type-leading, calc(0.5em / 1.375)))", note: "An h3's line is its size plus the leading, as the body's is; a line-height's em is the heading's own, so the fallback is over its size." },
    { name: "--pattern-prose-h4-line", default: "calc(var(--type-title, 1em) + var(--type-leading, calc(0.5em / 1.125)))", note: "An h4's line likewise." },
    { name: "--pattern-prose-heading-weight", default: "600", note: "The weight of the type roles' headings." },
    { name: "--pattern-prose-strong-weight", default: "600" },
    { name: "--pattern-prose-list-indent", default: "var(--control-slot, 1.5em)", note: "A list's text starts one slot in, S: the room an icon takes in a row, so a bullet or number takes the room an icon would. It is not the text edge, 2M (D112), which at 10px text is 2px and cannot hold a marker. A pick, not confirmed. A nested list is indented once more." },
    { name: "--pattern-prose-item-gap", default: "var(--control-margin, 0.4375em)", note: "Between list items, and between the blocks inside one." },
    { name: "--pattern-prose-quote-padding", default: "calc(var(--control-text-edge, 0.875em) - var(--control-border, 1px))", note: "A quote's text starts at the text edge, 2M (D112): its rule and this." },
    { name: "--pattern-prose-border-width", default: "var(--control-border, 1px)", note: "A quote's rule and a horizontal rule." },
    { name: "--pattern-prose-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-prose-code-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--pattern-prose-code-size", default: "var(--type-label, 0.875em)", note: "Inline code is the label size." },
    { name: "--pattern-prose-code-padding", default: "var(--control-inset, calc(0.375em / 0.875))", note: "At each side of inline code; the fallback is over the code's size at 16px." },
    { name: "--pattern-prose-code-radius", default: "var(--radius-nested, calc(0.4375em / 0.875))", note: "One level in (D167): inline code sits inside the line, its corner nested in the control radius by the margin." },
    { name: "--pattern-prose-code-bg", default: "var(--color-field, gainsboro)", note: "The field ground, which is neutral alpha 2 (D170): a quiet ground that differs from the page's own in both schemes." },
    { name: "--pattern-prose-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-prose-heading-fg", default: "var(--color-strong, black)" },
    { name: "--pattern-prose-muted-fg", default: "var(--color-muted, dimgray)", note: "An h6 and a quote." },
    { name: "--pattern-prose-link-fg", default: "var(--color-link, steelblue)", note: "A link: accent 11 (D161)." },
    { name: "--pattern-prose-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)", note: "A link's ring and the scroll part's." },
    { name: "--pattern-prose-focus-offset", default: "0px", note: "On the edge (D66)." },
  ],
  a11y: { role: null, name: "A container with no role of its own. Its headings start at h3, under the page's h2; a link is named by its text, so write the text to say where it goes; the scroll part has role region and an aria-label naming its table, because a scrolling box is a tab stop.", keys: ["Tab reaches each link and the scroll part in order (the browser's); arrows scroll the part sideways when it has focus"] },
  example: FULL,
  examples: [
    { title: "A heading first, a link focused", markup: '<div class="prose"><h3>Heading</h3><p>See <a href="https://example.com/a">the page</a>.</p></div>', state: "focus-visible" },
    { title: "A long address wraps", markup: '<div class="prose"><p>Read https://example.com/a/very/long/address/that/has/no/break/at/all/and/runs/on/and/on/and/on/and/on/and/on and then stop.</p></div>' },
  ],
  notes: [
    "The container never sets a width: a turn's body, a column or a page does. It is a block that shrinks to its content and never past what holds it, so a wide table scrolls in its part and does not widen the prose.",
    "Only a top margin is set, on every block but the first: the first child's top and the last child's bottom are the container's, so the prose sits flush in a turn's body. A list's bullet hangs in the room of one slot; a number of two digits at 10px text is wider than it and hangs a few pixels past the container's start (seen in the L-355 shots at 10px).",
    "A figure.code nested directly in the prose keeps its own look and takes only the gap; a table's scroll part is a direct child, and a word in a cell does not wrap there, so a wide table scrolls.",
    "Headings h3 and h4 are the sub-heading and title roles, h5 and h6 the body's size in the heading's weight, h6 muted; they are bigger or heavier, not louder, so a heading never competes with the page's own h2.",
  ],
});
