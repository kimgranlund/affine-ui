// @ts-check
/**
 * copy.js: copyCode, the script of the code block pattern (kit/patterns/code). It imports live.js and locale.js.
 *
 *   <figure class="code" data-language="js">…<pre data-part="pre" tabindex="0"><code>…</code></pre></figure>
 *   copyButton.addEventListener('click', () => copyCode(figure));       // the page wires the button, one call
 *
 * copyCode(figure) → Promise<boolean>
 *   - Writes the textContent of the figure's `code` (the first `pre code`) to the clipboard, so a page's highlighter may rewrite the code's
 *     children into spans and the text copied is the same. Resolves true when the clipboard took it.
 *   - Resolves false, never rejects, when the clipboard refuses (a rejected write, no `navigator.clipboard`, a throw) or the figure holds no `code`.
 *   - Announces through announce() (kit/core/live.js), polite, and resolves after the announcement: "Copied" on true, "Copy failed" on false.
 *     Both are phrases (`copied`, `copyFailed`), English or the page's table for the language at the figure, read at the call.
 *   - It changes nothing in the figure: the button's own look (a "Copied" label for a moment) is the page's.
 */
import { announce } from './live.js';
import { phraseAt } from './locale.js';

const PHRASES = { copied: 'Copied', copyFailed: 'Copy failed' };

/** @param {Element} figure @returns {Promise<boolean>} */
export async function copyCode(figure) {
  const code = figure.querySelector('pre code');
  let ok = false;
  if (code) {
    const text = code.textContent ?? '';
    try { await navigator.clipboard.writeText(text); ok = true; } catch { ok = false; }
  }
  await announce(phraseAt(figure, ok ? 'copied' : 'copyFailed', undefined, PHRASES)).settled;
  return ok;
}
