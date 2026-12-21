// Tests of the code block pattern (kit/patterns/code, kit/core/copy.js), the chat plan's step 7 (L-350).
// A test loads its own CSS: kit/test/index.html links components only. Input is trusted (drive); the clipboard is stubbed on navigator and restored.
import { copyCode } from '../core/copy.js';
import { UIElement, define } from '../core/element.js';
import { provideLocale } from '../core/locale.js';
import '../components/button/button.define.js';
import { eq, test, mount, drive, until, wait } from './harness.js';
import { ringCuts, ringOf } from './harness.js';

for (const href of ['../patterns/code/code.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

const TEXT = 'export function parseDuration(text) {\n  return 0;\n}';
const LONG = 'const message = "a line of code that is far longer than the block it sits in, because a code block scrolls sideways and never wraps it onto a second line, however long it runs on and on and on";';
const fig = ({ code = TEXT, attrs = '', bar = '' } = {}) => `<figure id="f" class="code" data-language="js" ${attrs}><figcaption id="bar" data-part="bar" ${bar}><span id="l" data-part="label">JavaScript</span><ui-button id="b" data-part="action" variant="quiet" size="sm" aria-label="Copy code"><ui-icon id="i" name="copy"></ui-icon>Copy</ui-button></figcaption><pre id="p" data-part="pre" tabindex="0" aria-labelledby="l"><code id="c">${code}</code></pre></figure>`;
const markup = (f, inner, { width = 360, dir = 'ltr' } = {}) => `<div class="scope" dir="${dir}" style="font-size:${f}px"><div id="w" style="width:${width}px">${inner}</div></div>`;
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const textRange = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
const mid = (el) => { const b = el.getBoundingClientRect(); return b.top + b.height / 2; };
const scopeOf = () => $('w').parentElement;
const live = (p) => document.querySelector(`[data-kit-live="${p}"]`)?.textContent ?? null;

class CodeLocale extends UIElement {
  #stop = new AbortController();
  connected() { provideLocale(this, { phrases: { fr: { copied: 'Copié', copyFailed: 'Échec de la copie' } } }, this.#stop.signal); }
  disconnected() { this.#stop.abort(); }
}
define('code-locale', CodeLocale);

/** Stubs navigator.clipboard for one call of `fn`; `write` is its writeText. */
const withClipboard = async (write, fn) => {
  const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: write ? { writeText: write } : undefined });
  try { return await fn(); } finally { if (own) Object.defineProperty(navigator, 'clipboard', own); else delete navigator.clipboard; }
};

for (const f of [10, 14, 22]) {
  await test(`pattern-code: geometry at 10, 14 and 22px (${f}px): the bar is H tall, the label and the button centred on it, the label and the code start on one line`, async () => {
    await mount(markup(f, fig()));
    const H = token(scopeOf(), '--control-height'), E = token(scopeOf(), '--control-text-edge'), M = token(scopeOf(), '--control-margin'), box = $('f').getBoundingClientRect();
    const bar = $('bar').getBoundingClientRect(), centre = bar.top + bar.height / 2;
    near(bar.height, H, 'bar height');
    near(mid($('l')), centre, 'label centre'); near(mid($('b')), centre, 'button centre');
    const label = textRange($('l')).left, code = textRange($('c')).left;
    near(label, code, 'label start equals code start');
    near(label - box.left, E + parseFloat(getComputedStyle($('f')).borderLeftWidth), 'text starts one text edge inside the border');
    near(bar.right - $('b').getBoundingClientRect().right, M, 'button end one margin from the bar end');
    eq($('p').getBoundingClientRect().top >= bar.bottom - 0.01, true, 'the pre is under the bar');
    near(parseFloat(getComputedStyle($('p')).paddingTop), E, 'the pre is padded by the text edge');
  });
}
await test('pattern-code: under rtl the label, the code and the button mirror', async () => {
  await mount(markup(14, fig(), { dir: 'rtl' }));
  const box = $('f').getBoundingClientRect(), E = token(scopeOf(), '--control-text-edge'), M = token(scopeOf(), '--control-margin'), bw = parseFloat(getComputedStyle($('f')).borderLeftWidth);
  near(box.right - textRange($('l')).right, E + bw, 'label from the right');
  near(box.right - textRange($('c')).right, E + bw, 'code from the right');
  near($('b').getBoundingClientRect().left - $('bar').getBoundingClientRect().left, M, 'button one margin from the left');
  // The code itself reads left to right: its first word is left of its last, and the closing punctuation stays at the line's end.
  const text = $('c').firstChild, at = (a, b) => { const r = document.createRange(); r.setStart(text, a); r.setEnd(text, b); return r.getBoundingClientRect(); };
  eq(at(0, 6).left < at(TEXT.indexOf('text'), TEXT.indexOf('text') + 4).left, true, 'export is left of text');
  eq(at(TEXT.indexOf('{'), TEXT.indexOf('{') + 1).left > at(TEXT.indexOf('text'), TEXT.indexOf('text') + 4).left, true, 'the brace follows the word');
});

for (const f of [10, 14, 22]) {
  await test(`pattern-code: the pre scrolls sideways and never wraps; its focus ring is whole at ${f}px`, async () => {
    await mount(markup(f, fig({ code: LONG }), { width: 20 * f }));
    const p = $('p'), s = getComputedStyle(p);
    eq([p.scrollWidth > p.clientWidth, s.whiteSpace, s.overflowX], [true, 'pre', 'auto'], 'scrolls sideways, no wrap');
    eq(textRange($('c')).height < 2 * parseFloat(s.lineHeight === 'normal' ? s.fontSize : s.lineHeight) * 1.5, true, 'one line');
    eq($('f').getBoundingClientRect().width <= $('w').getBoundingClientRect().width + 0.01, true, 'the figure stays in its container');
    const probe = document.createElement('i'); probe.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; $('w').append(probe);
    eq([s.fontFamily, getComputedStyle($('c')).fontFamily], [getComputedStyle(probe).fontFamily, getComputedStyle(probe).fontFamily], 'the mono face of the type tokens, in the pre and in its code'); probe.remove();
    near(parseFloat(s.borderTopWidth), token(scopeOf(), '--control-border'), 'the rule between the bar and the code is a --control-border');
    p.focus({ focusVisible: true });
    if (p.matches(':focus-visible')) {
      eq([getComputedStyle(p).outlineStyle, parseFloat(getComputedStyle(p).outlineOffset)], ['solid', 0], 'the kit\'s ring, on the pre\'s edge');
      eq(ringOf(p) !== null, true, 'a ring is drawn');
      eq(ringCuts(p), [], 'no ancestor cuts the ring');
      const ring = ringOf(p), fb = $('f').getBoundingClientRect(), edge = parseFloat(getComputedStyle($('f')).borderLeftWidth), w = parseFloat(getComputedStyle(p).outlineWidth);
      near(fb.left - ring.left, w - edge, 'the ring reaches past the figure by its width less the border (on the pre\'s edge, D66)');
      near(ring.right - fb.right, w - edge, 'and the same at the end');
      eq(getComputedStyle($('f')).overflow, 'visible', 'the figure clips nothing');
      near($('bar').getBoundingClientRect().height, token(scopeOf(), '--control-height'), 'the ring changes no box');
    }
    p.blur();
  });
}

await test('pattern-code: the pre is a tab stop and its name is the label', async () => {
  await mount(markup(14, fig({ code: LONG }), { width: 280 }));
  const p = $('p');
  eq(p.tabIndex, 0, 'tab stop');
  const ids = p.getAttribute('aria-labelledby').split(' ');
  eq(ids.map((id) => document.getElementById(id).textContent), ['JavaScript'], 'its name is the label text');
  const named = p.computedName;
  if (named !== undefined) eq(named, 'JavaScript', 'the engine computes the same name');
  if (window.drive) {
    $('b').focus();
    await drive([{ press: 'Tab' }]);
    eq(document.activeElement, p, 'Tab from Copy reaches the pre');
  }
});

await test('pattern-code: copyCode writes the text, also after a highlighter rewrites the children, and announces Copied', async () => {
  await mount(markup(14, fig()));
  let got = null;
  eq(await withClipboard(async (t) => { got = t; }, () => copyCode($('f'))), true, 'true');
  eq(got, TEXT, 'text written');
  eq(live('polite'), 'Copied', 'Copied, polite');
  $('c').innerHTML = '<span class="k">export</span> <span class="k">function</span> <span class="f">parseDuration</span>(text) {\n  <span class="k">return</span> <span class="n">0</span>;\n}';
  got = null;
  eq(await withClipboard(async (t) => { got = t; }, () => copyCode($('f'))), true, 'true after rewrite');
  eq(got, TEXT, 'the same text after a rewrite into spans');
});

await test('pattern-code: a refused clipboard gives false and "Copy failed" in the polite region, and never throws', async () => {
  await mount(markup(14, fig()));
  eq(await withClipboard(async () => { throw new DOMException('no', 'NotAllowedError'); }, () => copyCode($('f'))), false, 'rejected write');
  eq(live('polite'), 'Copy failed', 'announced');
  await mount(markup(14, fig()));
  eq(await withClipboard(() => { throw new Error('sync'); }, () => copyCode($('f'))), false, 'a write that throws');
  eq(await withClipboard(null, () => copyCode($('f'))), false, 'no clipboard');
  let wrote = false;
  await mount(markup(14, '<figure id="f" class="code"><pre data-part="pre" tabindex="0"></pre></figure>'));
  eq(await withClipboard(async () => { wrote = true; }, () => copyCode($('f'))), false, 'no code');
  eq([wrote, live('polite')], [false, 'Copy failed'], 'nothing written, failure announced');
  await mount(markup(14, fig()));
  await withClipboard(async () => {}, () => copyCode($('f')));
  eq(live('polite'), 'Copied', 'a later success replaces it');
});

await test('pattern-code: the phrases follow the page\'s locale', async () => {
  await mount(`<code-locale lang="fr">${markup(14, fig())}</code-locale>`);
  await withClipboard(async () => {}, () => copyCode($('f')));
  eq(live('polite'), 'Copié', 'copied in French');
  await withClipboard(async () => { throw new Error('x'); }, () => copyCode($('f')));
  eq(live('polite'), 'Échec de la copie', 'failed in French');
});

await test('pattern-code: a hidden root, bar or action is display none and takes no height; the rest stays', async () => {
  await mount(markup(14, fig({ attrs: 'hidden' })));
  eq([getComputedStyle($('f')).display, $('f').getBoundingClientRect().height], ['none', 0], 'hidden root');
  await mount(markup(14, fig()));
  $('bar').hidden = true;
  eq([getComputedStyle($('bar')).display, $('bar').getBoundingClientRect().height], ['none', 0], 'hidden bar');
  $('bar').hidden = false;
  for (const id of ['l', 'b']) { $(id).hidden = true; eq([getComputedStyle($(id)).display, $(id).getBoundingClientRect().height], ['none', 0], `hidden ${id}`); }
  near($('bar').getBoundingClientRect().height, token(scopeOf(), '--control-height'), 'the bar stays H tall');
  await mount(markup(14, fig()));
  $('p').hidden = true;
  eq([getComputedStyle($('p')).display, $('p').getBoundingClientRect().height], ['none', 0], 'hidden pre');
});

await test('pattern-code: a public property set on an ancestor reaches it', async () => {
  await mount(`<div class="scope" style="font-size:14px;--pattern-code-bar-height:60px;--pattern-code-text-edge:21px;--pattern-code-bg:rgb(1, 2, 3)"><div id="w" style="width:360px">${fig()}</div></div>`);
  eq([$('bar').getBoundingClientRect().height, getComputedStyle($('f')).backgroundColor, Math.round(textRange($('c')).left - $('f').getBoundingClientRect().left - 1)], [60, 'rgb(1, 2, 3)', 21], 'set properties');
});
