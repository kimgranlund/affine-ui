#!/usr/bin/env node
// Checks markup against the kit's catalog (kit/catalog.json, made by `catalog()` in scripts/build/catalog.mjs from the manifests, which scripts/lib.mjs re-exports; the schema is kit/manifest.ts).
// Pure ES, no dependency: `parse` and `validate` import nothing; check.mjs runs them on every example and counter-example, and the CLI below runs them by hand.
//
// npm run validate -- [--fragment] [--fresh] [--json] <file|->
//   reads the file (or stdin for -) and kit/catalog.json, or with --fresh, or when it is not built, the manifests in memory. Prints one `error <id>` or `advice <id>` line each, with a `fix:` line
//   from the catalog's corrections when a counter-example of that tag broke the same rule. Exit 0: no error. 1: an error. 2: it could not run (no input, no catalog).
//   --json prints one JSON object instead, whatever happens: { ok, file, fragment, catalog, errors, advice }, the findings as `findings` below gives them; { ok: false, failed } with exit 2.
//   Run it through npx or `node scripts/validate.mjs`: npm run writes its own lines first.
//
// parse(markup) → { nodes, errors, notes }: a fragment parser for the HTML the kit is written in, read as a <template> reads it. Tags and attribute names in lower case (in an svg, the
//   browser's camel case: viewBox, linearGradient), entities decoded (the five XML ones, &nbsp; and numeric references as the browser maps them; any other is left as written), the
//   first of two equal attributes kept, `<br>` and the other void tags, raw text in script, style, xmp, iframe, noembed and noframes, a textarea's and a title's text. It closes what
//   the browser closes without a word: a <p> at a block, an <li>, <dt>, <dd>, <option> or <optgroup> at the next one or at its parent's end, any of those at the end of input; it
//   adds a table's tbody and tr and closes a cell at the next. Inside an svg or a math an element may close itself (<path/>). It reports `parse` and recovers as the browser does:
//   an unclosed tag (closed at the end), an end tag that closes nothing (dropped) or closes an open ancestor (everything inside it closed), an end tag the browser ignores because a
//   <div> or another special element is open in its element, a self-closed element that is not void (left open), custom or not, outside svg and math, an HTML tag that ends an svg,
//   a nested <a>, <button> or <form>, a heading in a heading, a duplicate attribute. `notes` are advice `parse`: an end tag ignored while a <p> or <li> is open in its element when
//   nothing lands inside after it (if something does, it is an error), and what it does not model (text or an element moved out of a table, a cell outside one, noscript,
//   html, head and body). It reads a <template>'s content as the template's children, as its tree does; validate() takes it apart.
//   The check compares its tree with each engine's <template> parse (`tree`), so a form in the parser forms or in a manifest's examples that it reads differently is red there; other
//   forms are not compared.
// validate(markup, catalog, { fragment, upgraded }) → { errors, advice }, each { id, tag, at, message }.
//   Errors (fail check): parse, unknown-tag (a ui-* tag the catalog lacks), unknown-attribute (on a kit element: not a prop and not one of GLOBAL, aria-* or data-*, nor `form` on
//   one of kind form-control; every on* is one), enum-value, boolean-value ("" or the attribute's own name), number-value, missing-prop (a prop marked required),
//   unknown-part, part-twice (not for a part whose manifest says `repeats: true`), accepts (interactive content a part does not accept: a direct child, or, in an interactive kit element, one held at any depth by elements that are
//   neither kit elements nor interactive), count, within, context (not reported where `within` already is), native-control (a native input, select, textarea or button inside a kit
//   element that is not layout-only; not where `accepts` or `nested-interactive` already is), nested-interactive (interactive content in a native <a> or <button>, at any depth through
//   elements that are not kit elements), created-part (upgraded mode only: a data-created element whose part its kit parent does not declare by "element"), pattern-not-loaded (a document, not a fragment,
//   whose every stylesheet, linked, preloaded as a style or @imported by an inline style, is a tokens or kit file, with no script from a file and no inline script that imports a module other than a kit file or makes a link, that starts no loader with { patterns: true } (startLoader or an import of core/loader.js, L-461), using a pattern whose stylesheet it does not link; templates included, D218), and the named rules
//   in RULES, applied to the tags and patterns whose manifest lists them (head-holds-title: a heading or description part directly in the surface, not in its head part; needs-alt: no alt attribute, alt="" being decorative, in a fragment too; sortable-heading-holds-button: a th with aria-sort holds one native button and nothing else). Of those, nests-small-controls and icon-only-needs-name look through the same wrappers; needs-text takes aria-label as
//   the name of any tag but one of kind option (ui-option, ui-radio: their text alone); field-needs-label applies to a field that holds a control.
//   Advice (does not fail): parse (above), content that is not interactive and not accepted (`accepts`), a broken `order`, a data-part under an element that is not a kit element
//   (`stray-part`; not for a part inside a part of a kit element that declares both, as the card's head holds its description, nor for a layer's part),
//   an experimental component (`experimental`).
//   Layers (D55): a pattern is its element with its class among others (`dialog.dialog` is <dialog class="… dialog …">), a block, shell or private component its tag; none is a kit element (kinds,
//   accepts, count and native-control stay the components'). Inside each the markup is validated as any other. A data-part directly in one that its `children` do not declare is unknown-part,
//   one it declares is its part, and so at any depth through its declared parts (a part that is a kit element, pattern or block holds its own); a deeper undeclared one is stray-part advice.
//   A block's or shell's attributes are checked against its props as a component's; each layer's `rules` run with the fault owned by its selector or tag. A block or shell tag the catalog lacks is unknown-tag.
//   Interactive: a kit element of kind action, form-control, control or option, or a native a button details embed iframe input label select textarea.
//   accepts: kinds, `text` (text and PHRASING) or native tags; a kind wins over a native tag of the same name (`option`). It applies to the direct children: the unmarked ones for
//   part "", the part element's for a named part. A part inside a part that the element also declares by the author (the card's description in its head) counts as its part, for accepts and part-twice. A schema manifest with no part "" accepts nothing unmarked.
//   Modes: a fragment (fragment: true, for `example` and `examples`) may be placed anywhere, so an upward check (within, context, a name) that reaches its root passes. A document
//   (the default: counter-examples, fixes, generated markup) is all there is. upgraded: the markup is a live element's innerHTML after upgrade, created parts included.
//   A <template>'s content, at any depth and in either mode, is validated as a fragment of its own and never upgraded: it is inert and inserted elsewhere (L-047).
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'xmp', 'iframe', 'noembed', 'noframes']);
const RCDATA = new Set(['textarea', 'title']);
// A start tag of one of these closes an open <p> in button scope (HTML's "close a p element").
const CLOSES_P = new Set(['address', 'article', 'aside', 'blockquote', 'center', 'details', 'dialog', 'dir', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr', 'listing', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'search', 'section', 'summary', 'table', 'ul', 'li', 'dd', 'dt']);
// HTML's scopes: "in scope" stops at these; button scope adds button, list item scope ol and ul, table scope is html, table and template alone.
const SCOPE = new Set(['applet', 'caption', 'html', 'table', 'td', 'th', 'marquee', 'object', 'template']);
const BUTTON_SCOPE = new Set([...SCOPE, 'button']), LIST_SCOPE = new Set([...SCOPE, 'ol', 'ul']), TABLE_SCOPE = new Set(['html', 'table', 'template']);
// The special category: an end tag of another element stops at one of these and is ignored.
const SPECIAL = new Set(['address', 'applet', 'area', 'article', 'aside', 'base', 'basefont', 'bgsound', 'blockquote', 'body', 'br', 'button', 'caption', 'center', 'col', 'colgroup', 'dd', 'details', 'dir', 'div', 'dl', 'dt', 'embed', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'frame', 'frameset',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'header', 'hgroup', 'hr', 'html', 'iframe', 'img', 'input', 'keygen', 'li', 'link', 'listing', 'main', 'marquee', 'menu', 'meta', 'nav', 'noembed', 'noframes', 'noscript', 'object', 'ol', 'p', 'param', 'plaintext', 'pre', 'script', 'search', 'section', 'select', 'source',
  'style', 'summary', 'table', 'tbody', 'td', 'template', 'textarea', 'tfoot', 'th', 'thead', 'title', 'tr', 'track', 'ul', 'wbr', 'xmp']);
// Elements whose end tag may be left out: closed without a word at a parent's end tag and at the end (HTML's "generate implied end tags", and the end of input).
const IMPLIED = new Set(['dd', 'dt', 'li', 'optgroup', 'option', 'p', 'rb', 'rp', 'rt', 'rtc']);
const TABLE_PARTS = new Set(['caption', 'colgroup', 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th']);
const SECTIONS = new Set(['tbody', 'thead', 'tfoot']), TABLE_CONTEXT = new Set(['table', 'tbody', 'thead', 'tfoot', 'tr']);
const BLOCK_END = new Set(['address', 'article', 'aside', 'blockquote', 'button', 'center', 'details', 'dialog', 'dir', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer', 'header', 'hgroup', 'listing', 'main', 'menu', 'nav', 'ol', 'pre', 'search', 'section', 'summary', 'ul']);
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
// Foreign content (svg, math): the browser's case for SVG element and attribute names (checked against the three engines), and the HTML tags that end an svg or a math.
const SVG_TAGS = new Map('altGlyph altGlyphDef altGlyphItem animateColor animateMotion animateTransform clipPath feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence foreignObject glyphRef linearGradient radialGradient textPath'.split(' ').map((t) => [t.toLowerCase(), t]));
const SVG_ATTRS = new Map('attributeName attributeType baseFrequency baseProfile calcMode clipPathUnits diffuseConstant edgeMode filterUnits glyphRef gradientTransform gradientUnits kernelMatrix kernelUnitLength keyPoints keySplines keyTimes lengthAdjust limitingConeAngle markerHeight markerUnits markerWidth maskContentUnits maskUnits numOctaves pathLength patternContentUnits patternTransform patternUnits pointsAtX pointsAtY pointsAtZ preserveAlpha preserveAspectRatio primitiveUnits refX refY repeatCount repeatDur requiredExtensions requiredFeatures specularConstant specularExponent spreadMethod startOffset stdDeviation stitchTiles surfaceScale systemLanguage tableValues targetX targetY textLength viewBox viewTarget xChannelSelector yChannelSelector zoomAndPan'.split(' ').map((t) => [t.toLowerCase(), t]));
const BREAKOUT = new Set(['b', 'big', 'blockquote', 'body', 'br', 'center', 'code', 'dd', 'div', 'dl', 'dt', 'em', 'embed', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'head', 'hr', 'i', 'img', 'li', 'listing', 'menu', 'meta', 'nobr', 'ol', 'p', 'pre', 'ruby', 's', 'small', 'span', 'strong', 'strike', 'sub', 'sup', 'table', 'tt', 'u', 'ul', 'var']);
// Inside these foreign elements the content is HTML again.
const HTML_POINT = (el) => (el.ns === 'svg' && ['foreignObject', 'desc', 'title'].includes(el.tag)) || (el.ns === 'math' && ['mi', 'mo', 'mn', 'ms', 'mtext', 'annotation-xml'].includes(el.tag));
// Numeric references the browser maps (HTML's table for 0x80–0x9F); a surrogate, 0 or one past U+10FFFF is U+FFFD.
const C1 = { 0x80: 0x20ac, 0x82: 0x201a, 0x83: 0x192, 0x84: 0x201e, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021, 0x88: 0x2c6, 0x89: 0x2030, 0x8a: 0x160, 0x8b: 0x2039, 0x8c: 0x152, 0x8e: 0x17d, 0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201c, 0x94: 0x201d, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014, 0x98: 0x2dc, 0x99: 0x2122, 0x9a: 0x161, 0x9b: 0x203a, 0x9c: 0x153, 0x9e: 0x17e, 0x9f: 0x178 };
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const PHRASING = ['abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr'];
const PHRASE = new Set(PHRASING);
const INTERACTIVE_KINDS = ['action', 'form-control', 'control', 'option'];
const INTERACTIVE_TAGS = new Set(['a', 'button', 'details', 'embed', 'iframe', 'input', 'label', 'select', 'textarea']);
const NATIVE_CONTROLS = new Set(['input', 'select', 'textarea', 'button']);
// HTML's global attributes the kit's pages may write (text controls mirror inputmode, enterkeyhint, autocapitalize, autocorrect and spellcheck to their text part), and popovertarget, which the platform reads on a button.
export const GLOBAL = new Set(['id', 'class', 'style', 'title', 'lang', 'dir', 'hidden', 'tabindex', 'inert', 'accesskey', 'translate', 'draggable', 'popover', 'popovertarget', 'part', 'inputmode', 'enterkeyhint', 'autocapitalize', 'autocorrect', 'spellcheck', 'autofocus', 'role']);
// On a form-associated element (kind form-control), the platform honours `form`.
export const FORM_GLOBAL = new Set(['form']);
// Native interactive elements that may not hold interactive content (a label may hold its control; details holds anything).
const NATIVE_HOLDERS = new Set(['a', 'button']);
/** The rules a manifest may list by id. */
export const RULES = ['icon-only-needs-name', 'needs-name', 'needs-text', 'field-needs-label', 'field-one-control', 'nests-small-controls', 'join-needs-joinable', 'head-holds-title', 'option-label-in-part', 'needs-alt', 'sortable-heading-holds-button', 'locale-phrases-json', 'locale-not-between'];
/** The rules of RULES that give advice and never an error (L-077): a counter-example of one draws that advice alone, and no error. */
export const ADVICE_RULES = ['option-label-in-part'];
/** The errors every markup is checked for; a manifest's rule may not take one of these ids, a counter-example may break one. */
/**
 * Each loader start in a script's code (comments stripped), as whether it may load patterns (L-467): the calls of `startLoader` and of each name it is imported as. A call is false only when the parse
 * proves the option off: one argument, or a second that is an object literal with no `patterns` key or one whose value is false, !1 or 0. A script that imports core/loader.js and makes no call it can
 * read counts as one start that may (true). @param {string} t @returns {boolean[]}
 */
function loaderStarts(t) {
  const names = new Set(['startLoader']);
  for (const m of t.matchAll(/\bstartLoader\s+as\s+([A-Za-z_$][\w$]*)/g)) names.add(m[1]);
  const out = [];
  for (const m of t.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
    if (!names.has(m[1]) || /\bfunction\s*$/.test(t.slice(0, m.index))) continue;
    // the arguments, split at the commas outside brackets and strings
    const args = []; let depth = 0, cur = '', i = m.index + m[0].length, q = '';
    for (; i < t.length; i++) {
      const c = t[i];
      if (q) { cur += c; if (c === '\\') { cur += t[++i] ?? ''; continue; } if (c === q) q = ''; continue; }
      if (c === '"' || c === "'" || c === '`') { q = c; cur += c; continue; }
      if (c === '(' || c === '{' || c === '[') depth++;
      if (c === ')' || c === '}' || c === ']') { if (depth === 0) break; depth--; }
      if (c === ',' && depth === 0) { args.push(cur.trim()); cur = ''; continue; }
      cur += c;
    }
    if (cur.trim()) args.push(cur.trim());
    if (args.length < 2) { out.push(false); continue; }
    const opt = args[1];
    if (!/^\{[\s\S]*\}$/.test(opt)) { out.push(true); continue; }
    const body = opt.slice(1, -1);
    if (/\.\.\./.test(body)) { out.push(true); continue; }
    const key = /(?:^|,)\s*(?:patterns|"patterns"|'patterns')\s*(?::\s*([^,]*?)\s*)?(?=,|$)/.exec(body);
    out.push(!!key && !(key[1] !== undefined && /^(false|!1|0)$/.test(key[1])));
  }
  return out.length ? out : [true];
}

export const BUILT_IN = ['parse', 'unknown-tag', 'unknown-attribute', 'enum-value', 'boolean-value', 'number-value', 'missing-prop', 'unknown-part', 'part-twice', 'accepts', 'count', 'within', 'context', 'native-control', 'nested-interactive', 'created-part', 'pattern-not-loaded'];
export const ADVICE = ['parse', 'accepts', 'order', 'stray-part', 'experimental'];
/** A kit element may sit around a page's own native control when its kinds are these. */
export const layoutOnly = (kinds) => kinds.some((k) => ['field', 'group', 'surface', 'page'].includes(k)) && !kinds.some((k) => ['control', 'form-control', 'part', 'option'].includes(k));

/** Entities as the browser decodes them, for the forms the kit writes. */
export const decode = (s) => s.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (m, n) => {
  if (n[0] === '#') { const cp = n[1] === 'x' || n[1] === 'X' ? parseInt(n.slice(2), 16) : parseInt(n.slice(1), 10); return cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(C1[cp] ?? cp) : '�'; }
  return ENTITIES[n] ?? m;
});

export function parse(input) {
  const src = String(input).replace(/\r\n?/g, '\n');
  const errors = [], notes = [];
  const root = { type: 'root', tag: null, ns: 'html', attrs: [], children: [], parent: null };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  // The line of offset i: one more than the newlines before it. The newline offsets are listed once and searched, so a long page costs n log n, not n squared.
  const breaks = []; for (let n = src.indexOf('\n'); n >= 0; n = src.indexOf('\n', n + 1)) breaks.push(n);
  const lineAt = (i) => {
    if (!Number.isInteger(i) || i < 0) return src.slice(0, i).split('\n').length;
    let lo = 0, hi = breaks.length; // the count of breaks below i
    while (lo < hi) { const mid = (lo + hi) >> 1; if (breaks[mid] < i) lo = mid + 1; else hi = mid; }
    return lo + 1;
  };
  const fail = (i, message, tag = null) => errors.push({ id: 'parse', tag, at: `line ${lineAt(i)}`, message });
  const note = (i, message, tag = null) => notes.push({ id: 'parse', tag, at: `line ${lineAt(i)}`, message });
  const html = (e, set) => e.ns === 'html' && set.has(e.tag);
  const foreign = () => top().ns !== 'html' && !HTML_POINT(top());
  const tableContext = () => html(top(), TABLE_CONTEXT);
  // An end tag the browser ignored because a <p>, <li>, <dd> or <dt> was still open inside its element: harmless when nothing more lands inside, an error when something does.
  const ignored = [];
  const landed = (i) => { for (const g of ignored) if (!g.reported && stack.includes(g.el)) { g.reported = true; fail(i, `</${g.el.tag}> (line ${g.line}) was ignored: a <${g.blocker}> was open inside it, so the browser puts what follows inside the <${g.blocker}>; close the <${g.blocker}> first`, g.el.tag); } };
  const addText = (text, i) => {
    if (!text) return;
    if (text.trim()) { landed(i); if (tableContext()) note(i, `text directly in <${top().tag}>: the browser moves it before the table; the validator does not model this`, top().tag); }
    const parent = top(), last = parent.children.at(-1);
    if (last?.type === 'text') last.text += text; else parent.children.push({ type: 'text', text, parent, line: lineAt(i) });
  };
  const insert = (tag, attrs, i, ns = 'html') => { landed(i); const el = { type: 'element', ns, tag, attrs, children: [], parent: top(), line: lineAt(i) }; top().children.push(el); return el; };
  // The index of the nearest open element that `match` takes, or -1 when a boundary of `scope` comes first.
  const inScope = (match, scope) => {
    for (let k = stack.length - 1; k > 0; k--) { const e = stack[k]; if (e.ns === 'html' && match(e)) return k; if (e.ns === 'html' ? scope.has(e.tag) : HTML_POINT(e)) return -1; }
    return -1;
  };
  const last = (tag) => { for (let k = stack.length - 1; k > 0; k--) if (stack[k].ns === 'html' && stack[k].tag === tag) return k; return -1; };
  // Close everything above k (k stays open): an element whose end tag may be left out goes without a word, any other is a `parse` error.
  const popAbove = (k, i, say, silent = IMPLIED) => {
    const bad = stack.slice(k + 1).filter((e) => !html(e, silent) && !e.endIgnored);
    if (bad.length) fail(i, say(bad.map((e) => `<${e.tag}>`).join(', ')), bad.at(-1).tag);
    stack.length = k + 1;
  };
  const close = (k, i, say, silent) => { popAbove(k, i, say, silent); stack.length = k; };
  const TABLE_SILENT = new Set([...IMPLIED, ...TABLE_PARTS]);
  const closeP = (i, tag) => {
    const k = inScope((e) => e.tag === 'p', BUTTON_SCOPE);
    if (k >= 0) close(k, i, (bad) => `<${tag}> closes the open <p>, and with it ${bad}`);
  };
  const endTag = (tag, at) => {
    const notClosed = (bad) => `${bad} not closed before </${tag}>`;
    if (top().ns !== 'html') {
      for (let k = stack.length - 1; k > 0 && stack[k].ns !== 'html'; k--) if (stack[k].tag.toLowerCase() === tag) return close(k, at, notClosed, new Set());
    }
    if (tag === 'br') { fail(at, '</br> is read as <br>', 'br'); if (stack.length > 1) insert('br', [], at); return; }
    let k = null, silent = IMPLIED;
    if (tag === 'p') {
      k = inScope((e) => e.tag === 'p', BUTTON_SCOPE);
      if (k < 0) { fail(at, '</p> with no open <p>: the browser adds an empty one', 'p'); if (stack.length > 1) insert('p', [], at); return; }
    } else if (tag === 'li') k = inScope((e) => e.tag === 'li', LIST_SCOPE);
    else if (tag === 'dd' || tag === 'dt') k = inScope((e) => e.tag === tag, SCOPE);
    else if (HEADINGS.has(tag)) k = inScope((e) => HEADINGS.has(e.tag), SCOPE);
    else if (BLOCK_END.has(tag) || tag === 'form') k = inScope((e) => e.tag === tag, SCOPE);
    else if (tag === 'table' || TABLE_PARTS.has(tag)) { k = inScope((e) => e.tag === tag, TABLE_SCOPE); silent = TABLE_SILENT; }
    if (k !== null) { if (k < 0) fail(at, `</${tag}> closes nothing`, tag); else close(k, at, notClosed, silent); return; }
    // any other end tag: the nearest open element of that name, unless a special element (a <div>, a <p>…) comes first, which makes the browser ignore it
    for (let j = stack.length - 1; j > 0; j--) {
      const e = stack[j];
      if (e.ns === 'html' && e.tag === tag) return close(j, at, notClosed);
      if (html(e, SPECIAL)) {
        const t = last(tag);
        if (t < 0) break;
        const inside = stack.slice(t + 1).filter((x) => !x.endIgnored);
        if (inside.every((x) => html(x, IMPLIED))) { stack[t].endIgnored = true; ignored.push({ el: stack[t], blocker: inside.at(-1).tag, line: lineAt(at) }); }
        else fail(at, `</${tag}> is ignored: ${inside.filter((x) => !html(x, IMPLIED)).map((x) => `<${x.tag}>`).join(', ')} is open inside it; close it first`, tag);
        return;
      }
    }
    fail(at, `</${tag}> closes nothing`, tag);
  };
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt < 0) { addText(decode(src.slice(i)), i); break; }
    const next = src[lt + 1] ?? '';
    if (!/[a-zA-Z/!?]/.test(next)) { addText(decode(src.slice(i, lt + 1)), i); i = lt + 1; continue; }
    if (lt > i) addText(decode(src.slice(i, lt)), i);
    i = lt;
    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      if (end < 0) fail(i, 'a comment is not closed');
      top().children.push({ type: 'comment', text: src.slice(i + 4, end < 0 ? src.length : end), parent: top(), line: lineAt(i) });
      i = end < 0 ? src.length : end + 3;
      continue;
    }
    if (foreign() && src.startsWith('<![CDATA[', i)) {
      const end = src.indexOf(']]>', i + 9);
      addText(src.slice(i + 9, end < 0 ? src.length : end), i);
      i = end < 0 ? src.length : end + 3;
      continue;
    }
    if (next === '!' || next === '?') {
      const end = src.indexOf('>', i);
      const body = src.slice(i + (next === '!' ? 2 : 1), end < 0 ? src.length : end);
      if (next === '?' || !/^doctype\b/i.test(body)) { fail(i, `<${next === '!' ? '!' : ''}${body}> is not a comment or a doctype`); top().children.push({ type: 'comment', text: body, parent: top(), line: lineAt(i) }); }
      i = end < 0 ? src.length : end + 1;
      continue;
    }
    if (next === '/') {
      const m = /^<\/([a-zA-Z][^\s/>]*)[^>]*>/.exec(src.slice(i));
      if (!m) { fail(i, 'an end tag with no name'); const end = src.indexOf('>', i); i = end < 0 ? src.length : end + 1; continue; }
      i += m[0].length;
      endTag(m[1].toLowerCase(), i - m[0].length);
      continue;
    }
    // a start tag
    const start = i;
    const nameMatch = /^<([a-zA-Z][^\s/>]*)/.exec(src.slice(i));
    let tag = nameMatch[1].toLowerCase();
    i += nameMatch[0].length;
    const attrs = [];
    let selfClosed = false, ended = false;
    while (i < src.length) {
      while (/\s/.test(src[i] ?? '')) i++;
      if (src[i] === '>') { i++; ended = true; break; }
      if (src.startsWith('/>', i)) { i += 2; selfClosed = true; ended = true; break; }
      if (src[i] === '/') { i++; continue; }
      const an = /^[^\s/>][^\s/>=]*/.exec(src.slice(i));
      if (!an) break;
      const name = an[0].toLowerCase();
      i += an[0].length;
      let j = i;
      while (/\s/.test(src[j] ?? '')) j++;
      let value = '';
      if (src[j] === '=') {
        j++;
        while (/\s/.test(src[j] ?? '')) j++;
        const q = src[j];
        if (q === '"' || q === "'") {
          const end = src.indexOf(q, j + 1);
          if (end < 0) { fail(start, `<${tag}>: the value of ${name} is not closed`, tag); value = src.slice(j + 1); j = src.length; }
          else { value = src.slice(j + 1, end); j = end + 1; }
        } else {
          const uv = /^[^\s>]*/.exec(src.slice(j))[0];
          value = uv; j += uv.length;
        }
        i = j;
      }
      if (attrs.some((a) => a.name === name)) fail(start, `<${tag}> has ${name} twice: the browser keeps the first`, tag);
      else attrs.push({ name, value: decode(value) });
    }
    if (!ended) { fail(start, `<${tag} is not closed by >`, tag); break; }
    // foreign content: an HTML tag of BREAKOUT ends the svg or math; any other tag is an element of its namespace, with the browser's case, and may close itself
    if (foreign() && (BREAKOUT.has(tag) || (tag === 'font' && attrs.some((a) => ['color', 'face', 'size'].includes(a.name))))) {
      fail(start, `<${tag}> inside <${top().tag}>: the browser ends the ${top().ns} there`, tag);
      while (stack.length > 1 && top().ns !== 'html' && !HTML_POINT(top())) stack.pop();
    }
    if (foreign() || tag === 'svg' || tag === 'math') {
      if (tableContext()) note(start, `<${tag}> directly in <${top().tag}>: the browser moves it before the table; the validator does not model this`, tag);
      const ns = foreign() ? top().ns : tag;
      const el = insert(ns === 'svg' ? SVG_TAGS.get(tag) ?? tag : tag, attrs.map((a) => ({ name: ns === 'svg' ? SVG_ATTRS.get(a.name) ?? a.name : ns === 'math' && a.name === 'definitionurl' ? 'definitionURL' : a.name, value: a.value })), start, ns);
      if (!selfClosed) stack.push(el);
      continue;
    }
    if (tag === 'image') { fail(start, '<image> is read as <img>', tag); tag = 'img'; }
    // tables: the browser adds the tbody and tr a row or a cell needs, and closes an open cell, row or section
    const t = inScope((e) => e.tag === 'table', TABLE_SCOPE);
    if (TABLE_PARTS.has(tag) || tag === 'col') {
      if (t < 0) note(start, `<${tag}> outside a <table>: the browser drops the tag; the validator does not model this`, tag);
      else {
        const near = (set) => { for (let k = stack.length - 1; k > t; k--) if (html(stack[k], set)) return k; return -1; };
        const say = (bad) => `${bad} not closed before <${tag}>`;
        const synth = (name) => { const el = insert(name, [], start); stack.push(el); };
        const toSection = () => { const s = near(SECTIONS); if (s >= 0) popAbove(s, start, say, TABLE_SILENT); else { popAbove(t, start, say, TABLE_SILENT); synth('tbody'); } };
        if (tag === 'tr') toSection();
        else if (tag === 'td' || tag === 'th') { const r = near(new Set(['tr'])); if (r >= 0) popAbove(r, start, say, TABLE_SILENT); else { toSection(); synth('tr'); } }
        else if (tag === 'col') { const c = near(new Set(['colgroup'])); if (c >= 0) popAbove(c, start, say, TABLE_SILENT); else { popAbove(t, start, say, TABLE_SILENT); synth('colgroup'); } }
        else popAbove(t, start, say, TABLE_SILENT);
      }
    } else if (tableContext() && !['script', 'style', 'template', 'form', 'input'].includes(tag)) note(start, `<${tag}> directly in <${top().tag}>: the browser moves it before the table; the validator does not model this`, tag);
    if (tag === 'li' || tag === 'dd' || tag === 'dt') {
      const same = tag === 'li' ? ['li'] : ['dd', 'dt'];
      for (let k = stack.length - 1; k > 0; k--) {
        const e = stack[k];
        if (e.ns === 'html' && same.includes(e.tag)) { close(k, start, (bad) => `${bad} not closed before <${tag}>`); break; }
        if (html(e, SPECIAL) && !['address', 'div', 'p'].includes(e.tag)) break;
      }
    }
    if (CLOSES_P.has(tag)) closeP(start, tag);
    if (HEADINGS.has(tag) && html(top(), HEADINGS)) { fail(start, `<${tag}> inside <${top().tag}>: the browser closes the <${top().tag}>`, tag); stack.pop(); }
    if (tag === 'button') { const k = inScope((e) => e.tag === 'button', SCOPE); if (k >= 0) { fail(start, '<button> inside <button>: the browser closes the first', tag); stack.length = k; } }
    if (tag === 'a') { const k = last('a'); if (k >= 0) { fail(start, '<a> inside <a>: the browser closes the first', tag); stack.length = k; } }
    if ((tag === 'option' || tag === 'optgroup') && html(top(), new Set(['option']))) stack.pop();
    if (tag === 'optgroup' && html(top(), new Set(['optgroup']))) stack.pop();
    if (tag === 'form' && last('form') >= 0) { fail(start, '<form> inside <form>: the browser drops the inner one', tag); continue; }
    if (tag === 'html' || tag === 'head' || tag === 'body') note(start, `<${tag}>: the validator reads a fragment, where the browser drops this tag; it does not model this`, tag);
    if (tag === 'noscript') note(start, '<noscript>: the validator reads its content as children; the browser may read it as text, so the validator does not model this', tag);
    const el = insert(tag, attrs, start);
    if (VOID.has(tag)) continue;
    if (selfClosed) fail(start, `<${tag}/>: a ${tag.includes('-') ? 'custom ' : ''}element cannot close itself; write <${tag}></${tag}>`, tag);
    if (RAW.has(tag) || RCDATA.has(tag)) {
      const close = new RegExp(`</${tag}[\\s/>]`, 'i').exec(src.slice(i));
      const end = close ? i + close.index : src.length;
      let text = src.slice(i, end);
      if (tag === 'textarea' && text.startsWith('\n')) text = text.slice(1);
      if (text) el.children.push({ type: 'text', text: RCDATA.has(tag) ? decode(text) : text, parent: el, line: lineAt(i) });
      if (!close) { fail(start, `<${tag}> is not closed`, tag); i = src.length; break; }
      i = end + src.slice(end).indexOf('>') + 1;
      continue;
    }
    stack.push(el);
    if (tag === 'pre' && src[i] === '\n') i++;
  }
  for (const g of ignored) if (!g.reported) note(src.length, `</${g.el.tag}> (line ${g.line}) is ignored by the browser while the <${g.blocker}> inside it is open. Nothing follows, so the tree is the same; still, close the <${g.blocker}> before it`, g.el.tag);
  const EOF_OK = new Set([...IMPLIED, 'tbody', 'thead', 'tfoot', 'tr', 'td', 'th']);
  for (const el of stack.slice(1).reverse()) if (!html(el, EOF_OK) && !el.endIgnored) fail(src.length, `<${el.tag}> (line ${el.line}) is not closed`, el.tag);
  return { nodes: root.children, errors, notes, root };
}

/** The flags the command accepts; anything else starting `--` is refused (exit 2), and `check` reads this list. */
export const FLAGS = ['--fragment', '--fresh', '--json'];
/** A parse as plain data, for the parity line: an element is [tag, [[name, value]…], children], a text node its text, a comment { comment }. */
export const tree = (nodes) => nodes.map((n) => (n.type === 'element' ? [n.tag, n.attrs.map((a) => [a.name, a.value]), tree(n.children)] : n.type === 'text' ? n.text : { comment: n.text }));

const attr = (el, name) => el.attrs.find((a) => a.name === name)?.value;
const has = (el, name) => el.attrs.some((a) => a.name === name);
const kebab = (n) => n.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
const blank = (n) => n.type === 'comment' || (n.type === 'text' && !n.text.trim());
const elementsOf = (node) => node.children.filter((n) => n.type === 'element');
function* walk(node) { for (const n of node.children) if (n.type === 'element') { yield n; yield* walk(n); } }

export function validate(markup, catalog, { fragment = false, upgraded = false } = {}) {
  const { errors: parseErrors, notes, root } = parse(markup);
  const errors = [...parseErrors], advice = [...notes];
  const byTag = new Map(catalog.components.map((c) => [c.tag, c]));
  const kindSet = new Set(catalog.kinds);
  const kit = (n) => (n?.type === 'element' ? byTag.get(n.tag) ?? null : null);
  const kindsOf = (n) => kit(n)?.kinds ?? [];
  const at = (n) => `line ${n.line} <${n.tag}>`;
  const err = (id, n, message) => errors.push({ id, tag: n.tag, at: at(n), message });
  const adv = (id, n, message) => advice.push({ id, tag: n.tag, at: at(n), message });
  const flagged = new Map(); // element → ids already reported on it
  // owner: the tag whose manifest the fault belongs to, when it is reported on a child (accepts, nests-small-controls, join-needs-joinable), so the CLI finds that manifest's fix.
  const mark = (id, n, message, owner = n.tag) => { errors.push({ id, tag: owner, at: at(n), message }); if (!flagged.has(n)) flagged.set(n, new Set()); flagged.get(n).add(id); };
  const flaggedWith = (n, id) => flagged.get(n)?.has(id);
  const ancestors = function* (n) { for (let p = n.parent; p && p.type !== 'root'; p = p.parent) yield p; };
  const interactive = (n) => n.type === 'element' && (kit(n) ? kindsOf(n).some((k) => INTERACTIVE_KINDS.includes(k)) : INTERACTIVE_TAGS.has(n.tag));
  const created = (n) => upgraded && has(n, 'data-created');
  const textOf = (n) => (n.type === 'text' ? n.text : n.type === 'element' && !created(n) ? n.children.map(textOf).join('') : '');
  const matches = (n, token) => {
    if (token === 'text') return n.type === 'text' || PHRASE.has(n.tag);
    if (n.type !== 'element') return false;
    if (kindSet.has(token)) return kindsOf(n).includes(token);
    return !n.tag.includes('-') && n.tag === token;
  };
  // What n holds as if they were its children: each kit element and each native interactive element in its unmarked content, reached through elements that are neither (a <span>, a <div>).
  const reached = (n, marked = false) => {
    const out = [];
    const go = (node, first) => { for (const x of elementsOf(node)) { if (created(x) || (first && !marked && has(x, 'data-part'))) continue; if (kit(x) || interactive(x)) out.push(x); else go(x, false); } };
    go(n, true);
    return out;
  };
  const named = (n) => !!(attr(n, 'aria-label')?.trim() || attr(n, 'aria-labelledby')?.trim());
  // A kit element's parts: its children marked data-part, and inside each, the children marked with a part it also declares by the author (the card's description in its head;
  // a part the element makes inside another, as the calendar's rows in its grid, is its own business and not read here).
  const partsOf = (n, c) => elementsOf(n).filter((x) => has(x, 'data-part')).flatMap((x) => [x, ...elementsOf(x).filter((y) => c.children.some((ch) => ch.part !== '' && ch.by === 'author' && ch.part === attr(y, 'data-part')))]);
  // The layers (D55): a pattern by its element and class (its selector, `dialog.dialog`), a block, a shell and their private components by tag. Each is `{ entry, owner, what }`:
  // its catalog entry, the name a fault is owned by (the selector or the tag, the key of its corrections) and how a message names it. Never a kit element: kit() stays the components'.
  const patternList = (catalog.patterns ?? []).flatMap((p) => { const m = /^([a-z][a-z0-9]*)\.([A-Za-z_][\w-]*)$/.exec(p.selector ?? ''); return m ? [{ entry: p, el: m[1], cls: m[2], owner: p.selector, what: `<${m[1]} class="${m[2]}">` }] : []; });
  const layerTags = new Map();
  for (const b of [...(catalog.blocks ?? []), ...(catalog.shells ?? [])]) { layerTags.set(b.tag, { entry: b, owner: b.tag, what: b.tag }); for (const x of b.private ?? []) layerTags.set(x.tag, { entry: x, owner: x.tag, what: x.tag }); }
  const layerOf = (n) => {
    if (n?.type !== 'element' || byTag.has(n.tag)) return null;
    if (n.tag.includes('-')) return layerTags.get(n.tag) ?? null;
    const cls = (attr(n, 'class') ?? '').split(/\s+/);
    return patternList.find((p) => p.el === n.tag && cls.includes(p.cls)) ?? null;
  };
  // A field's control: the first native input (not hidden), select or textarea, or the first form-associated element that is not an action, outside any field nested in it.
  const controlsIn = (field) => {
    const out = [];
    const go = (node) => {
      for (const c of elementsOf(node)) {
        if (created(c)) continue;
        if (kindsOf(c).includes('field')) continue;
        const k = kindsOf(c);
        if (k.includes('form-control') && !k.includes('action')) { out.push(c); continue; }
        if ((c.tag === 'input' && attr(c, 'type')?.toLowerCase() !== 'hidden') || c.tag === 'select' || c.tag === 'textarea') { out.push(c); continue; }
        go(c);
      }
    };
    go(field);
    return out;
  };
  let labelled = new Set();

  // Each rule is (n, c, o): the element, its manifest's catalog entry, and the name that owns the fault, its tag or, on a pattern, its selector (`nav.breadcrumb`).
  const rules = {
    'icon-only-needs-name': (n, c, o = n.tag) => {
      const unmarked = n.children.filter((x) => !blank(x) && !(x.type === 'element' && has(x, 'data-part')));
      if (reached(n).some((x) => kindsOf(x).includes('icon')) && !unmarked.map(textOf).join('').trim() && !named(n)) mark('icon-only-needs-name', n, `${o} holds an icon and no text: give it aria-label`, o);
    },
    // A label element, and a field, name only a form-associated element (kind form-control); any other tag (a toggle group, tabs, a progress bar, a pattern's nav or dialog) is named by aria-label or aria-labelledby alone.
    'needs-name': (n, c, o = n.tag) => {
      const labelable = kindsOf(n).includes('form-control');
      // An element hidden from the accessibility tree is read by nobody, so it needs no name (a decorative spinner beside the text that says what is going on).
      if (attr(n, 'aria-hidden')?.trim() === 'true') return;
      if (named(n) || (labelable && attr(n, 'id') && labelled.has(attr(n, 'id')))) return;
      for (const a of ancestors(n)) {
        if (labelable && a.tag === 'label') return;
        if (kindsOf(a).includes('field') && controlsIn(a)[0] === n) return;
      }
      if (!fragment) mark('needs-name', n, `${o} has no name: ${labelable ? 'put it in a ui-field with a label, or give it' : kit(n) ? 'a ui-field or a label element does not name it; give it' : 'give it'} aria-label or aria-labelledby (a placeholder or a title is not a name)`, o);
    },
    // An option (kind option: ui-option, ui-radio) is named by its text alone; any other tag with this rule (a checkbox, a switch) also by aria-label on the element, as their manifests say.
    'needs-text': (n) => { if (!textOf(n).trim() && (kindsOf(n).includes('option') || !attr(n, 'aria-label')?.trim())) mark('needs-text', n, `${n.tag} has no text: write its text inside it${kindsOf(n).includes('option') ? '' : ', or give it aria-label'}`); },
    'field-needs-label': (n) => {
      const part = elementsOf(n).find((x) => attr(x, 'data-part') === 'label');
      if (controlsIn(n).length && !attr(n, 'label')?.trim() && !(part && textOf(part).trim())) mark('field-needs-label', n, `${n.tag} has no label: set label (with layout="hidden" to hide it), never a placeholder in its place`);
    },
    'field-one-control': (n) => { const cs = controlsIn(n); if (cs.length > 1) mark('field-one-control', n, `${n.tag} holds ${cs.length} controls (${cs.map((x) => x.tag).join(', ')}): a field names one; give each its own field`); },
    // A nested control is never the largest of its sizes nor above its default: a button (default md, its largest) must be sm; a mark (default md, under lg) may be md or sm.
    'nests-small-controls': (n) => {
      const order = ['sm', 'md', 'lg'];
      for (const x of reached(n)) {
        if (!interactive(x)) continue;
        const size = kit(x)?.props.find((p) => p.name === 'size' && p.type === 'enum' && p.values?.includes('sm'));
        if (!size) continue;
        const rank = (v) => order.indexOf(v), top = Math.max(...size.values.map(rank)), most = Math.min(rank(size.default), top - 1);
        const value = attr(x, size.attribute || 'size') ?? size.default;
        const fits = size.values.filter((v) => rank(v) <= most);
        if (!fits.includes(value)) mark('nests-small-controls', x, `${x.tag} inside ${n.tag} is too large at size ${value}: ${fits.length > 1 ? `leave its default (${size.default}) or set size="sm"` : 'set size="sm"'}`, n.tag);
      }
    },
    // An option with an end part is a flex row, whose bare text is an anonymous item that no ellipsis reaches (L-074): the label goes in its own part. Advice, not an error: the row still renders, clipped.
    'option-label-in-part': (n) => {
      if (!elementsOf(n).some((x) => attr(x, 'data-part') === 'end')) return;
      const bare = n.children.some((x) => (x.type === 'text' ? x.text.trim() : x.type === 'element' && !created(x) && !['label', 'end'].includes(attr(x, 'data-part')) && textOf(x).trim()));
      if (bare) adv('option-label-in-part', n, `${n.tag} has an end part and text outside a label part: write the label in span[data-part="label"] so it ends in an ellipsis`);
    },
    // An image says what it shows in alt, or is marked decorative by alt="" (written, so present): an absent alt is an error, in a fragment too. One hidden from the accessibility tree is read by nobody.
    'needs-alt': (n) => { if (!has(n, 'alt') && attr(n, 'aria-hidden')?.trim() !== 'true') mark('needs-alt', n, `${n.tag} has no alt: write what the picture shows, or alt="" when it is decorative`); },
    // A sortable heading is operable by a button that holds its label (the APG sortable table): the th keeps aria-sort, the button is its one Tab stop, and its text alone is the name. A caret with no button cannot be reached from the keyboard; text or a second element beside the button would join the name.
    'sortable-heading-holds-button': (n, c, o = n.tag) => {
      for (const x of walk(n)) {
        if (x.tag !== 'th' || !has(x, 'aria-sort')) continue;
        const kids = x.children.filter((k) => (k.type === 'text' ? k.text.trim() : k.type === 'element'));
        if (!(kids.length === 1 && kids[0].type === 'element' && kids[0].tag === 'button')) mark('sortable-heading-holds-button', x, `th with aria-sort must hold one <button> and nothing else (the button's text is the heading's name): <th aria-sort="…"><button type="button">Name</button></th>`, o);
      }
    },
    // The markup form of a locale table (D127): a script of type application/json whose text parses to { language: { key: text | { category: text } } }. A table that does not is ignored by the element, so it is an error here.
    'locale-phrases-json': (n, c, o = n.tag) => {
      for (const x of elementsOf(n)) {
        if (x.tag !== 'script' || attr(x, 'data-part') !== 'phrases') continue;
        const problem = (() => {
          if (!/^application\/json\s*(;|$)/i.test(attr(x, 'type') ?? '')) return 'its type is not application/json';
          let table;
          try { table = JSON.parse(x.children.map((k) => (k.type === 'text' ? k.text : '')).join('')); } catch (e) { return `its text is not JSON (${e.message})`; }
          const obj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
          if (!obj(table)) return 'it is not an object keyed by language tag';
          for (const [lang, keys] of Object.entries(table)) {
            if (!obj(keys)) return `"${lang}" is not an object of phrases`;
            for (const [key, v] of Object.entries(keys)) if (!(typeof v === 'string' || (obj(v) && Object.values(v).every((t) => typeof t === 'string')))) return `"${lang}.${key}" is neither text nor an object of text by plural category`;
          }
          return '';
        })();
        if (problem) mark('locale-phrases-json', x, `the phrases part of ${o} is ignored: ${problem}`, o);
      }
    },
    // A locale between a kit element and its direct children or parts would hide them from the element that reads them by where they sit (ui-select > ui-locale > ui-option).
    'locale-not-between': (n, c, o = n.tag) => {
      const holder = n.parent?.type === 'element' && kit(n.parent) && !layoutOnly(kindsOf(n.parent)) ? n.parent : null;
      if (holder && elementsOf(n).some((x) => x.tag !== 'script')) mark('locale-not-between', n, `${o} sits between ${holder.tag} and what it holds: put it around ${holder.tag}, not inside it`, o);
    },
    'join-needs-joinable': (n) => { for (const x of elementsOf(n)) if (kit(x) && !kit(x).joinable) mark('join-needs-joinable', x, `${x.tag} cannot be joined: its stylesheet does not read --radius-start, so its corners stay round in ${n.tag}`, n.tag); },
    // The title and its sentence sit together in the head part (D51): a heading or a description written directly in the surface stands one gap from the next.
    'head-holds-title': (n, c, o = n.tag) => { for (const x of elementsOf(n)) if (['heading', 'description'].includes(attr(x, 'data-part'))) mark('head-holds-title', x, `data-part="${attr(x, 'data-part')}" sits directly in ${o}: put it inside its <div data-part="head">, where the heading and its description sit with no gap between them`, o); },
  };

  const experimental = new Set();
  // A <template>'s content is inert and apart, a fragment inserted elsewhere (L-047): each is cut from the tree here, at any depth, and validated after the document as a fragment of
  // its own, never upgraded, its root the template's content. So nothing above a template reaches into it (a field's control, a label's for, a holder of a native control), and
  // nothing in it looks up past it (needs-name, within, context pass at its root, as in any fragment).
  const contents = [];
  const cut = (node) => {
    for (const n of elementsOf(node)) {
      if (n.ns === 'html' && n.tag === 'template') {
        const content = { type: 'root', tag: null, ns: 'html', attrs: [], children: n.children, parent: null };
        for (const c of content.children) c.parent = content;
        n.children = [];
        contents.push(content);
        cut(content);
      } else cut(n);
    }
  };
  // pattern-not-loaded (D218): a document (never a fragment) that loads the kit by <link> (a tokens or kit stylesheet) must load each pattern it uses: its stylesheet linked, or the loader
  // started by a script with { patterns: true } (startLoader, comments stripped; D224), which links it when the pattern appears. A page that inlines its CSS cannot be judged, so it is not. Templates count: their
  // content is inserted into this document, so a pattern in one needs this document's stylesheet; read before they are cut out below.
  if (!fragment) {
    const all = [...walk(root)];
    const block = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');
    const code = (t) => block(t).replace(/(^|[^:'"\w\\])\/\/[^\n]*/g, '$1');
    const textOf = (n) => n.children.map((c) => c.text ?? '').join('');
    const bare = (h) => h.split(/[?#]/)[0];
    // What loads a stylesheet that a parse can see (L-460): a stylesheet link, a link preloaded as a style (a page switches its rel on load), and an inline style's @import.
    const hrefs = [
      ...all.filter((n) => n.tag === 'link' && (/(^|\s)stylesheet(\s|$)/i.test(attr(n, 'rel') ?? '') || (/(^|\s)preload(\s|$)/i.test(attr(n, 'rel') ?? '') && /^style$/i.test(attr(n, 'as') ?? '')))).map((n) => bare(attr(n, 'href') ?? '')),
      ...all.filter((n) => n.tag === 'style').flatMap((n) => [...block(textOf(n)).matchAll(/@import\s*(?:url\(\s*)?["']?([^"')\s;]+)/gi)].map((m) => bare(m[1]))),
    ];
    // Judged only when every stylesheet is a tokens or kit file and no script comes from a file, or imports a module that is not a kit file, or makes a link: a bundle, an external
    // module or a script may load the pattern where this parse cannot see.
    const affine = (h) => /@affine-ui\/(kit|tokens)[@/]|(^|\/)tokens\/.*\.css$|(^|\/)(components|patterns|blocks|shells)\/[^/]+\/[^/]+\.css$/.test(h);
    // A kit module: the package's specifier, or a repo or built package path under kit/ (a page's own ./components/app.js is not one).
    const kitModule = (s) => /@affine-ui\/kit[@/]|(^|\/)kit\/(components|patterns|blocks|shells|core)\/[^'"]+\.js$/.test(s);
    const hidden = (t) => /\bimport\s*\(/.test(t) || /createElement\s*\(\s*['"`]link['"`]|<link\b|adoptedStyleSheets/i.test(t)
      || [...t.matchAll(/\bimport\b\s*(?:[^'"`;]*?\bfrom\s*)?['"`]([^'"`]+)['"`]/g)].some((m) => !kitModule(m[1]));
    const scripts = all.filter((n) => n.tag === 'script');
    const judged = hrefs.length > 0 && hrefs.every(affine) && !scripts.some((n) => has(n, 'src') || hidden(code(textOf(n))));
    // The loader links a pattern's sheet only when started with { patterns: true } (D224). A start counts as loading patterns unless the parse proves it does not (L-467):
    // a call with one argument, or a second that is an object literal with no `patterns` key or one set to false, !1 or 0. Options it cannot read (a variable, a shorthand, a name) count.
    const loader = scripts.some((n) => { const t = code(textOf(n)); return /\bstartLoader\s*\(|core\/loader\.js['"]/.test(t) && loaderStarts(t).some((on) => on); });
    if (judged && !loader) {
      const told = new Set();
      for (const n of all) {
        const P = layerOf(n);
        if (!P || !P.el || told.has(P.owner)) continue;
        const want = (P.entry.load?.css ?? []).map((f) => f.slice(f.indexOf('patterns/')));
        const missing = want.filter((w) => !hrefs.some((h) => h.endsWith(w)));
        if (!missing.length) continue;
        told.add(P.owner);
        err('pattern-not-loaded', n, `${P.what} is the pattern ${P.owner}, and the page links none of ${missing.join(', ')}: link it from the pattern's load (index.json), or start the loader with { patterns: true }, which links it when the pattern appears`);
      }
    }
  }
  cut(root);
  for (const [scope, i] of [[root, -1], ...contents.map((c, i) => [c, i])]) {
    if (i >= 0) { fragment = true; upgraded = false; }
    labelled = new Set([...walk(scope)].filter((n) => n.tag === 'label' && attr(n, 'for')).map((n) => attr(n, 'for')));
    const elements = [];
    const collect = (node) => { for (const n of elementsOf(node)) { elements.push(n); collect(n); } };
    collect(scope);
    // A layer's parts (D55): its children marked data-part with a part its manifest declares, and inside each, at any depth through declared parts, the same; a part that is itself a
    // kit element, a pattern or a block holds its own parts. A direct child marked with a part the layer does not declare is unknown-part; a deeper one is left to stray-part.
    const layerParts = new Map();
    const claim = (L, node, top) => {
      for (const x of elementsOf(node)) {
        if (!has(x, 'data-part')) continue;
        const part = attr(x, 'data-part');
        if (part && (L.entry.children ?? []).some((ch) => ch.part === part)) { layerParts.set(x, L); if (!kit(x) && !layerOf(x)) claim(L, x, false); }
        else if (top) { layerParts.set(x, L); err('unknown-part', x, `data-part="${part}" is not a part of ${L.owner}${(L.entry.children ?? []).some((ch) => ch.part) ? ` (its parts: ${L.entry.children.filter((ch) => ch.part).map((ch) => ch.part).join(', ')})` : ''}`); }
      }
    };
    for (const n of elements) { const L = layerOf(n); if (L) claim(L, n, true); }
    /** The attributes of n against the props of c (a component's or a block's or shell's catalog entry). */
    const attributes = (n, c) => {
      for (const a of n.attrs) {
        const p = c.props.find((p) => p.attribute !== false && (p.attribute || kebab(p.name)) === a.name);
        if (!p) {
          if (!(GLOBAL.has(a.name) || (FORM_GLOBAL.has(a.name) && kindsOf(n).includes('form-control')) || a.name.startsWith('aria-') || a.name.startsWith('data-'))) err('unknown-attribute', n, a.name.startsWith('on') ? `${a.name}: an event handler attribute; add a listener in script` : `${a.name} is not a prop of ${n.tag} and not a global attribute`);
          continue;
        }
        if (p.type === 'enum' && !p.values.includes(a.value)) err('enum-value', n, `${a.name}="${a.value}" is not one of ${p.values.join(', ')}`);
        if (p.type === 'boolean' && a.value !== '' && a.value.toLowerCase() !== a.name) err('boolean-value', n, `${a.name}="${a.value}": a boolean is on when present; write ${a.name}, or leave it out for off`);
        if (p.type === 'number' && !(a.value.trim() !== '' && Number.isFinite(Number(a.value)))) err('number-value', n, `${a.name}="${a.value}" is not a number`);
      }
      for (const p of c.props) if (p.required && p.attribute !== false && !has(n, p.attribute || kebab(p.name))) err('missing-prop', n, `${n.tag} needs ${p.attribute || kebab(p.name)}`);
    };

    for (const n of elements) {
      const c = kit(n), L = layerOf(n);
      if (n.tag.startsWith('ui-') && !c) { err('unknown-tag', n, `${n.tag} is not a kit component`); continue; }
      if (/^(block|shell)-/.test(n.tag) && !L) { err('unknown-tag', n, `${n.tag} is not a kit block, shell or private component`); continue; }
      // A part inside a part (the card's description in its head) is no stray when the kit element that holds that part declares it too; nor is a layer's part.
      const inPart = n.parent?.type === 'element' && has(n.parent, 'data-part') && kit(n.parent.parent)?.children.some((ch) => ch.part === attr(n, 'data-part'));
      if (has(n, 'data-part') && !kit(n.parent) && !inPart && !layerParts.has(n)) {
        if (!upgraded || ![...ancestors(n)].some((a) => kit(a)?.children.some((ch) => ch.part === attr(n, 'data-part')))) adv('stray-part', n, `data-part="${attr(n, 'data-part')}" sits in <${n.parent.tag ?? 'the root'}>, which is not a kit element: a part is a direct child of its component`);
      }
      if (L) {
        // a block's or shell's attributes, as a component's (a private component's props are not in the catalog); then the layer's own rules
        if (L.entry.props) attributes(n, L.entry);
        for (const r of L.entry.rules ?? []) rules[r.id]?.(n, L.entry, L.owner);
      }
      if (!c) continue;
      if (c.status === 'experimental' && !experimental.has(n.tag)) { experimental.add(n.tag); adv('experimental', n, `${n.tag} is experimental: its markup may change`); }
      attributes(n, c);
      // parts
      const kids = n.children.filter((x) => !blank(x));
      const seen = new Map();
      for (const x of partsOf(n, c)) {
        const part = attr(x, 'data-part'), decl = c.children.find((ch) => ch.part === part && part !== '');
        if (!decl) err('unknown-part', x, `data-part="${part}" is not a part of ${n.tag}${c.children.some((ch) => ch.part) ? ` (its parts: ${c.children.filter((ch) => ch.part).map((ch) => ch.part).join(', ')})` : ''}`);
        else if (seen.has(part) && !decl.repeats) err('part-twice', x, `${n.tag} has two data-part="${part}"`);
        seen.set(part, x);
        if (created(x) && decl?.by !== 'element') err('created-part', x, `${n.tag} created data-part="${part}", which its manifest does not declare by "element"`);
      }
      if (upgraded) for (const x of elementsOf(n)) if (has(x, 'data-created') && !has(x, 'data-part')) err('created-part', x, `${n.tag} created a <${x.tag}> that is no part`);
      // accepts, count, order
      const entries = [...c.children];
      if (!entries.some((ch) => ch.part === '')) entries.push({ part: '', accepts: [] });
      for (const ch of entries) {
        if (!ch.accepts) continue;
        const holders = ch.part === '' ? [n] : partsOf(n, c).filter((x) => attr(x, 'data-part') === ch.part);
        for (const h of holders) {
          const pool = h === n ? kids.filter((x) => !(x.type === 'element' && has(x, 'data-part'))) : h.children.filter((x) => !blank(x));
          const sig = h === n ? kids : pool;
          const hit = [];
          for (const x of pool) {
            if (x.type === 'element' && x.tag.startsWith('ui-') && !kit(x)) continue;
            if (x.type === 'element' && created(x)) continue;
            const where = ch.part === '' ? n.tag : `${n.tag}'s ${ch.part}`;
            // In an interactive kit element, a wrapper that is neither a kit element nor interactive (a <span>) hides nothing: what it holds is judged as the part's own content.
            if (x.type === 'element' && !kit(x) && !interactive(x) && interactive(n)) {
              for (const d of reached(x, true)) {
                if (!interactive(d) || NATIVE_CONTROLS.has(d.tag) || ch.accepts.some((t) => matches(d, t))) continue;
                mark('accepts', d, `<${d.tag}> inside <${x.tag}> in ${where}, which accepts ${ch.accepts.length ? ch.accepts.join(', ') : 'nothing'}: a wrapper does not change what nests`, n.tag);
              }
            }
            if (ch.accepts.some((t) => matches(x, t))) { hit.push(x); continue; }
            const what = x.type === 'text' ? `the text "${x.text.trim().slice(0, 20)}"` : `<${x.tag}>`;
            const said = `${what} in ${where}, which accepts ${ch.accepts.length ? ch.accepts.join(', ') : 'nothing'}`;
            if (interactive(x)) mark('accepts', x, said, n.tag); else advice.push({ id: 'accepts', tag: n.tag, at: x.type === 'text' ? `line ${x.line}` : at(x), message: said });
          }
          const count = ch.count ?? 'many';
          if ((count === 'one' && hit.length !== 1) || (count === 'optional' && hit.length > 1)) err('count', n, `${ch.part === '' ? n.tag : `${n.tag}'s ${ch.part}`} holds ${hit.length} of ${ch.accepts.join(', ')}; it takes ${count === 'one' ? 'exactly one' : 'at most one'}`);
          if (hit.length && (ch.order === 'first' || ch.order === 'last')) {
            const idx = hit.map((x) => sig.indexOf(x)), others = sig.map((x, i) => (hit.includes(x) || (x.type === 'element' && created(x)) ? -1 : i)).filter((i) => i >= 0);
            if (others.length && (ch.order === 'first' ? Math.max(...idx) > Math.min(...others) : Math.min(...idx) < Math.max(...others))) adv('order', n, `in ${n.tag}, ${ch.accepts.join(', ')} goes ${ch.order}`);
          }
        }
      }
      // within, context
      if (c.within?.length) {
        const ok = [...ancestors(n)].some((a) => c.within.some((w) => { const m = /^([a-z][a-z0-9-]*)(?:\s*>\s*\[data-part=["']?([\w-]+)["']?\])?$/.exec(w); return m && (m[2] ? attr(a, 'data-part') === m[2] && a.parent?.tag === m[1] : a.tag === m[1]); }));
        if (!ok && !fragment) mark('within', n, `${n.tag} works only inside ${c.within.join(' or ')}`);
      }
      for (const need of c.needs ?? []) {
        if (flaggedWith(n, 'within')) break;
        if (![...ancestors(n)].some((a) => need.from.includes(a.tag)) && !fragment) err('context', n, `${n.tag} needs ${need.context} from ${need.from.join(' or ')} above it`);
      }
      for (const r of c.rules ?? []) rules[r.id]?.(n, c);
    }
    // interactive content in a native <a> or <button>, at any depth through elements that are not kit elements
    for (const n of elements) {
      if (kit(n) || !NATIVE_HOLDERS.has(n.tag) || created(n)) continue;
      for (const d of reached(n, true)) if (interactive(d)) mark('nested-interactive', d, `<${d.tag}> inside a native <${n.tag}>: interactive content does not nest; ${n.tag === 'a' ? 'put the link beside it' : 'make it one control'}`);
    }
    // native controls: a page's own sits only in layout-only kit elements
    for (const n of elements) {
      if (!NATIVE_CONTROLS.has(n.tag) || flaggedWith(n, 'accepts') || flaggedWith(n, 'nested-interactive')) continue;
      const parent = kit(n.parent);
      if (created(n) && parent?.children.some((ch) => ch.part === attr(n, 'data-part') && ch.by === 'element')) continue;
      const holder = [...ancestors(n)].find((a) => kit(a) && !layoutOnly(kindsOf(a)));
      if (holder) err('native-control', n, `a native <${n.tag}> inside ${holder.tag}: no kit control holds a native control (decision D22); a page's own sits only in layout-only elements`);
    }
  }
  return { errors, advice };
}

/**
 * A result of `validate` as the CLI's --json gives it: each finding with its line as a number, and each error with the fixes the catalog's corrections know for the tag that owns the fault ([] where none).
 * @returns {{ errors: { id: string, tag: string | null, line: number, at: string, message: string, fixes: { title: string, fix: string }[] }[], advice: { id: string, tag: string | null, line: number, at: string, message: string }[] }}
 */
export function findings({ errors, advice }, catalog) {
  const row = ({ id, tag, at, message }) => ({ id, tag: tag ?? null, line: Number(/^line (\d+)/.exec(at)[1]), at, message });
  return { errors: errors.map((e) => ({ ...row(e), fixes: (catalog.corrections?.[e.tag]?.[e.id] ?? []).map(({ title, fix }) => ({ title, fix })) })), advice: advice.map(row) };
}

/** The CLI's lines for a result: one per error, each followed by a `fix:` from the catalog's corrections of the tag that owns the fault, one per advice, and a count. */
export function report({ errors, advice }, catalog) {
  const out = [];
  for (const e of errors) {
    out.push(`error  ${e.id}  ${e.at}: ${e.message}`);
    for (const fix of catalog.corrections?.[e.tag]?.[e.id] ?? []) out.push(`  fix: ${fix.title}: ${fix.fix}`);
  }
  for (const a of advice) out.push(`advice ${a.id}  ${a.at}: ${a.message}`);
  out.push(`${errors.length} error${errors.length === 1 ? '' : 's'}, ${advice.length} advice`);
  return out;
}

// ---- the CLI ----
const isMain = await (async () => {
  if (typeof process === 'undefined' || !process.argv?.[1]) return false;
  const { fileURLToPath } = await import('node:url');
  const { realpathSync } = await import('node:fs');
  try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
})();
if (isMain) {
  const args = process.argv.slice(2);
  const fragment = args.includes('--fragment'), fresh = args.includes('--fresh'), json = args.includes('--json');
  const file = args.filter((a) => !a.startsWith('-') || a === '-').at(-1);
  const { readFile } = await import('node:fs/promises');
  // In the @affine-ui/catalog package (D123) this file is bin/validate.mjs: no lib.mjs beside it, no npm script, no --fresh.
  const packaged = !(await import('node:fs')).existsSync(new URL('./lib.mjs', import.meta.url));
  const usage = packaged ? 'usage: affine-ui-validate [--fragment] [--json] <file|->' : 'usage: npm run validate -- [--fragment] [--fresh] [--json] <file|->';
  const stop = (...lines) => { console.log(json ? JSON.stringify({ ok: false, failed: lines.join('; ') }, null, 2) : lines.join('\n')); process.exit(2); }; // it could not run
  const unknown = args.filter((a) => a.startsWith('-') && a !== '-' && !FLAGS.includes(a));
  if (unknown.length) stop(`unknown flag ${unknown[0]}`, usage);
  if (packaged && fresh) stop('affine-ui-validate has no --fresh: it reads catalog.json beside bin/');
  if (!file) stop(usage);
  let markup, catalog, missing = false, from = 'kit/catalog.json';
  try {
    if (file === '-') { const chunks = []; for await (const c of process.stdin) chunks.push(c); markup = Buffer.concat(chunks).toString('utf8'); }
    else markup = await readFile(file, 'utf8');
  } catch (e) { stop(`cannot read ${file}: ${e.message}`); }
  try {
    // kit/catalog.json is generated and not in git (D63): a clone that has not built reads the manifests, as --fresh does. In the @affine-ui/catalog package (D123) this file is bin/validate.mjs and the catalog is catalog.json beside the bin's folder.
    let text = null, unreadable = null;
    if (!fresh) for (const rel of ['../kit/catalog.json', '../catalog.json']) {
      text = await readFile(new URL(rel, import.meta.url), 'utf8').catch((e) => { if (e.code !== 'ENOENT') unreadable = e; return null; });
      if (text !== null) { from = rel.replace('../', ''); break; }
      if (unreadable) break;
    }
    missing = !fresh && text === null && !unreadable;
    const notCatalog = (c) => !c || typeof c !== 'object' || Array.isArray(c) || !Array.isArray(c.components);
    if (packaged && unreadable) stop(`cannot read the catalog: catalog.json beside bin/ cannot be read (${unreadable.code}). Reinstall @affine-ui/catalog.`);
    if (packaged && text === null) stop('cannot read the catalog: catalog.json is missing beside bin/. Reinstall @affine-ui/catalog.');
    if (packaged) {
      try { catalog = JSON.parse(text); } catch { stop('cannot read the catalog: catalog.json is not valid JSON. Reinstall @affine-ui/catalog.'); }
      if (notCatalog(catalog)) stop('cannot read the catalog: catalog.json is not a catalog. Reinstall @affine-ui/catalog.');
    } else {
      if (unreadable) throw new Error(`${from} cannot be read (${unreadable.code})`);
      catalog = text === null ? await (await import('./lib.mjs')).catalog() : JSON.parse(text);
      if (notCatalog(catalog)) throw new Error(`${from} is not a catalog`);
    }
  } catch (e) { stop(`cannot read the catalog: ${e.message.split('\n')[0]}. Run npm run build, or pass --fresh to read the manifests.`); }
  const result = validate(markup, catalog, { fragment });
  const source = fresh ? 'the manifests' : missing ? 'the manifests: kit/catalog.json is not built (npm run build)' : from;
  if (json) console.log(JSON.stringify({ ok: !result.errors.length, file, fragment, catalog: source, ...findings(result, catalog) }, null, 2));
  else for (const line of [...report(result, catalog), `(${fragment ? 'as a fragment' : 'as a document'}, ${source})`]) console.log(line);
  process.exitCode = result.errors.length ? 1 : 0; // not process.exit(): a piped stdout is flushed before the process ends
}
