// The one place a source text loses its comments (code rubric S5). No import: token-schema.mjs runs in the browser and scripts/theme.mjs is bundled into a published bin.

/**
 * CSS (or any text with block comments) without them. A comment ends a token, so what stays is `fill`, one space by default, so two words a comment sat between do not run together.
 * Pass '' where a caller must keep a text's length class (none does today).
 */
export const stripCss = (css, fill = ' ') => css.replace(/\/\*[\s\S]*?\*\//g, fill);

/**
 * A script without its comments: block comments, and a `//` comment to the end of its line, whether it starts the line or follows code. A `//` after a colon (a URL),
 * a quote, a word character or a backslash is not a comment (`https://`, `'//'`, a regular expression's `\//`). A comment inside a string is not told from code.
 */
export const stripJs = (src) => stripCss(src).replace(/(^|[^:'"\w\\])\/\/[^\n]*/g, '$1');
