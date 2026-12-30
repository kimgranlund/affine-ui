import { definePattern } from '../../manifest.ts';

const figure = (inner: string, language = 'js') => `<figure class="code" data-language="${language}"><figcaption data-part="bar"><span data-part="label" id="code-label">JavaScript</span><ui-button data-part="action" variant="quiet" size="sm" aria-label="Copy code"><ui-icon name="copy"></ui-icon>Copy</ui-button></figcaption><pre data-part="pre" tabindex="0" aria-labelledby="code-label"><code>${inner}</code></pre></figure>`;
const SHORT = 'export function parseDuration(text) {\n  return 0;\n}';
const LONG = 'const message = &quot;a line of code longer than a block, which scrolls sideways and never wraps onto a second line&quot;;';

/** <figure class="code">. Authoring and consuming rules: ../CONTEXT.md */
export default definePattern({
  id: "code",
  summary: "A block of code: a bar one control height tall holding the language and a Copy button, over a pre that scrolls sideways and never wraps. `await copyCode(figure)` writes the code's text to the clipboard and announces \"Copied\" or \"Copy failed\".",
  use: "For lines of code or a command a person may copy, set apart from the prose around it: a snippet in an answer, a file's contents. Highlighting is the page's own: it may rewrite the `code`'s children into spans, and Copy still copies the text; `data-language` on the figure is the one hook it needs, the kit has no highlighter.",
  avoid: [
    { when: "A word or a short expression inside a line of prose", instead: "span.tag", why: "A tag is a name in the mono face that sits inside a body line; a code block is a block of its own." },
    { when: "A key or a shortcut", instead: "kbd.kbd", why: "A kbd is a key hint drawn as a key." },
  ],
  status: "experimental",
  element: "figure",
  selector: "figure.code",
  css: "code.css",
  script: "kit/core/copy.js",
  exports: [
    { name: "copyCode", signature: "copyCode(figure) → Promise<boolean>", what: "Writes the textContent of the figure's first `pre code` to the clipboard, so the text is the same after a page's highlighter has rewritten the code's children into spans. Announces \"Copied\" (polite) and resolves true, or announces \"Copy failed\" and resolves false when the clipboard refuses, is missing, or the figure holds no code; it never rejects. The page calls it once from its Copy button's click handler: the pattern wires nothing." },
  ],
  children: [
    { part: "bar", by: "author", what: "A figcaption marked data-part=\"bar\", first: one control height tall, holding the label and the action." },
    { part: "label", by: "author", what: "Inside the bar: a span marked data-part=\"label\" with an id, the language as a person reads it (\"JavaScript\"). Its text starts where the code's does." },
    { part: "action", by: "author", what: "Inside the bar, after the label: the Copy button, a quiet small ui-button holding a ui-icon and the word \"Copy\", with aria-label \"Copy code\". The page wires its click to copyCode(figure). A ui-button, not the icon button: its text shows what it does, and it brings the kit's focus ring, hover and press. Optional: a hidden bar or action leaves a plain block." },
    { part: "pre", by: "author", what: "A pre marked data-part=\"pre\" with tabindex=\"0\" (it can scroll, so the keyboard must reach it) and aria-labelledby naming the label's id, holding one `code`." },
  ],
  tokens: ["--control-border", "--control-height", "--control-gutter", "--control-margin", "--radius-surface", "--control-text-edge", "--type-label"],
  colors: ["--color-ink", "--color-line", "--color-muted", "--color-under-1"],
  properties: [
    { name: "--pattern-code-bar-height", default: "var(--control-height, 2.375em)", note: "The bar: one control height." },
    { name: "--pattern-code-text-edge", default: "var(--control-text-edge, 0.875em)", note: "Where the label's text and the code's start, from the figure's edge: one line, both." },
    { name: "--pattern-code-bar-end", default: "var(--control-margin, 0.4375em)", note: "From the Copy button to the figure's inline end." },
    { name: "--pattern-code-gap", default: "var(--control-gutter, 0.4375em)", note: "Between the label and the button." },
    { name: "--pattern-code-border-width", default: "var(--control-border, 1px)", note: "The figure's edge and the rule between the bar and the code." },
    { name: "--pattern-code-border-color", default: "var(--color-line, gainsboro)" },
    { name: "--pattern-code-radius", default: "var(--radius-surface, 1.1875em)" },
    { name: "--pattern-code-bg", default: "var(--color-under-1, gainsboro)" },
    { name: "--pattern-code-fg", default: "var(--color-ink, black)" },
    { name: "--pattern-code-label-fg", default: "var(--color-muted, dimgray)" },
    { name: "--pattern-code-label-font-size", default: "var(--type-label, 0.875em)", note: "The label's own size." },
    { name: "--pattern-code-letter-spacing", default: "normal", note: "Its own, never the tracking of a label it sits in." },
    { name: "--pattern-code-font", default: "var(--font-mono, ui-monospace, Menlo, monospace)" },
    { name: "--pattern-code-focus-ring", default: "var(--color-focus-ring, 2px solid steelblue)" },
    { name: "--pattern-code-focus-offset", default: "0px", note: "The ring on the pre's edge; nothing around the pre clips it. A negative value draws it inside." },
  ],
  phrases: [
    { key: "copied", default: "Copied" },
    { key: "copyFailed", default: "Copy failed" },
  ],
  a11y: { role: "figure (the native element); the pre is a tab stop, since it can scroll", name: "The pre's name is the label's text, by aria-labelledby naming the label's id (the test proves it); the Copy button's is its aria-label. The result of a copy is announced through kit/core/live.js, polite.", keys: ["Tab reaches Copy, then the pre", "Arrow keys scroll the focused pre (the browser's)", "Enter or Space on Copy (the browser's)"] },
  example: figure(SHORT),
  examples: [
    { title: "A long line", markup: figure(LONG) },
    { title: "A hidden bar", markup: figure(SHORT).replace('<figcaption data-part="bar">', '<figcaption data-part="bar" hidden>') },
    { title: "The pre with keyboard focus", markup: figure(SHORT).replace('<figcaption data-part="bar">', '<figcaption data-part="bar" hidden>'), state: "focus-visible" },
  ],
  notes: [
    "Wire Copy in one line: `button.addEventListener('click', () => copyCode(figure))`, importing `copyCode` from `kit/core/copy.js`. It resolves to whether the clipboard took the text; show a \"Copied\" state on the button from that if the page wants one.",
    "The bar is exactly one control height: the rule under it is the pre's own top border, so the label and the button are centred on the bar's middle. The label's and the code's text start at --control-text-edge from the figure's edge, inside the same border.",
    "The pre is the scroll part and the figure clips nothing, so its focus ring is drawn whole. A page that sets overflow on the figure takes the ring's room away.",
    "Under right to left the bar and the pre mirror together; code itself stays left to right in its own text.",
  ],
  decisions: {
    use: ["D155"],
    "properties.--pattern-code-text-edge": ["D112"],
    "properties.--pattern-code-letter-spacing": ["D96"],
    "properties.--pattern-code-focus-offset": ["D66"],
  },
});
