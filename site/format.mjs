// Markup as the site prints it: formatMarkup(source) → text, one element a line, children two spaces in, short text on its element's line.
// Pure, no dependency: site/pages.mjs prints with it and scripts/site-check.mjs derives the same text with it, and proves it lossless (parsing the output gives the DOM of the source, up to white space between and around text).
//
//   formatMarkup('<ui-tabs aria-label="Plan"><ui-tab value="a">Billing</ui-tab></ui-tabs>')
//   →  <ui-tabs aria-label="Plan">
//        <ui-tab value="a">Billing</ui-tab>
//      </ui-tabs>
//
// Rules: an element with children that are elements or comments opens on a line, each child on its own line at depth + 1, and closes on a line. An element whose children are text only (or none) is one line when
// it fits the measure, else its text is wrapped on lines of their own. Text is its words with single spaces: a line break or a run of spaces in the source is one space. The attributes stay on the tag's line; when the tag passes
// the measure they are packed onto further lines, each indented one level and two spaces beyond the tag, and never split. An attribute is kept as the source wrote it (quotes, entities, order). Void elements have no
// end tag. Script, style, textarea and pre keep their content exactly as written. What a markup holds that is not an element, a comment or text (a doctype) is a line of its own. Text is never decoded: `&lt;` stays `&lt;`.
// The measure is an input of this site, named once: 80 columns, the width a code sample is read at on a desktop; a narrower screen wraps text at its words and scrolls a token it cannot break (kit/patterns/story).

/** The columns a printed line may run to before its attributes or its text wrap. */
export const MEASURE = 80;
const INDENT = '  ';
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'textarea', 'pre', 'title']);

/** Whether a sample is markup: it starts with a tag, a comment or a doctype. Others (a declaration, a list of files) are printed as written. */
export const isMarkup = (text) => /^\s*<[a-zA-Z!/]/.test(String(text));

/** Reads markup into nodes: `{ type: 'text' | 'comment' | 'raw' | 'el', ... }`. A tag with no open element to close is dropped into the text as it is; an element left open is closed at the end. */
function parse(source) {
  const root = { type: 'el', name: '#root', attrs: [], children: [] };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  let i = 0;
  const n = source.length;
  const text = (t) => { if (t) top().children.push({ type: 'text', text: t }); };
  while (i < n) {
    const lt = source.indexOf('<', i);
    if (lt === -1) { text(source.slice(i)); break; }
    if (lt > i) text(source.slice(i, lt));
    i = lt;
    if (source.startsWith('<!--', i)) {
      const end = source.indexOf('-->', i + 4);
      const stop = end === -1 ? n : end + 3;
      top().children.push({ type: 'comment', text: source.slice(i, stop) });
      i = stop;
      continue;
    }
    if (source[i + 1] === '!' || source[i + 1] === '?') {
      const end = source.indexOf('>', i);
      const stop = end === -1 ? n : end + 1;
      top().children.push({ type: 'comment', text: source.slice(i, stop) });
      i = stop;
      continue;
    }
    if (source[i + 1] === '/') {
      const end = source.indexOf('>', i);
      const stop = end === -1 ? n : end + 1;
      const name = source.slice(i + 2, stop - 1).trim().toLowerCase();
      const at = stack.map((e) => e.name).lastIndexOf(name);
      if (at > 0) stack.length = at; else text(source.slice(i, stop));
      i = stop;
      continue;
    }
    const m = /^<([a-zA-Z][^\s/>]*)/.exec(source.slice(i));
    if (!m) { text('<'); i += 1; continue; }
    const name = m[1].toLowerCase();
    let j = i + m[0].length;
    const attrs = [];
    let selfClose = false;
    while (j < n) {
      while (j < n && /\s/.test(source[j])) j++;
      if (source[j] === '>') { j++; break; }
      if (source[j] === '/' && source[j + 1] === '>') { selfClose = true; j += 2; break; }
      if (source[j] === '/') { j++; continue; }
      const start = j;
      while (j < n && !/[\s=>]/.test(source[j]) && !(source[j] === '/' && source[j + 1] === '>')) j++;
      while (j < n && /\s/.test(source[j])) j++;
      if (source[j] === '=') {
        j++;
        while (j < n && /\s/.test(source[j])) j++;
        const q = source[j];
        if (q === '"' || q === "'") { const close = source.indexOf(q, j + 1); j = close === -1 ? n : close + 1; } else while (j < n && !/[\s>]/.test(source[j])) j++;
      }
      attrs.push(source.slice(start, j).trim().replace(/\s*=\s*/, '='));
    }
    const el = { type: 'el', name, attrs, children: [], selfClose };
    top().children.push(el);
    if (VOID.has(name) || selfClose) { el.void = true; i = j; continue; }
    if (RAW.has(name)) {
      const close = new RegExp(`</${name}\\s*>`, 'i').exec(source.slice(j));
      const stop = close ? j + close.index : n;
      el.raw = source.slice(j, stop);
      i = close ? stop + close[0].length : n;
      continue;
    }
    stack.push(el);
    i = j;
  }
  return root;
}

const words = (t) => t.replace(/\s+/g, ' ').trim();

/** `<name a b>` and the lines it takes: one when it fits, else the attributes packed. @returns {string[]} */
function openTag(el, depth, tail = '') {
  const pad = INDENT.repeat(depth);
  const head = `<${el.name}`;
  const end = el.void && el.selfClose ? '/>' : '>';
  const one = `${pad}${[head, ...el.attrs].join(' ')}${end}${tail}`;
  if (!el.attrs.length || one.length <= MEASURE || el.attrs.length === 1) return [one];
  const hang = pad + INDENT + '  ';
  const lines = [`${pad}${head}`];
  for (const a of el.attrs) {
    const last = lines[lines.length - 1];
    if (lines.length > 1 && last.length + 1 + a.length <= MEASURE) lines[lines.length - 1] = `${last} ${a}`;
    else if (lines.length === 1 && last.length + 1 + a.length <= MEASURE) lines[0] = `${last} ${a}`;
    else lines.push(`${hang}${a}`);
  }
  lines[lines.length - 1] += end + tail;
  return lines;
}

/** Text on lines of its own, wrapped at its words to the measure. @returns {string[]} */
function wrap(text, depth) {
  const pad = INDENT.repeat(depth);
  const out = [];
  let line = '';
  for (const w of words(text).split(' ')) {
    if (line && pad.length + line.length + 1 + w.length > MEASURE) { out.push(pad + line); line = w; } else line = line ? `${line} ${w}` : w;
  }
  if (line) out.push(pad + line);
  return out;
}

// the elements a sentence holds: beside one, a space that the source does not have shows on the page
const PHRASE = new Set(['ui-icon', 'a', 'abbr', 'b', 'cite', 'code', 'del', 'em', 'i', 'ins', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var']);
const phrase = (c) => c?.type === 'el' && PHRASE.has(c.name);
const joined = (node) => node.children.some((c, i) => { const next = node.children[i + 1]; return next && (phrase(c) || phrase(next)) && [c, next].every((x) => phrase(x) || x.type === 'text') && !(c.type === 'text' && /\s$/.test(c.text)) && !(next.type === 'text' && /^\s/.test(next.text)); });
/** A node on one line, no space added. */
const inline = (node) => (node.type !== 'el' ? node.text.replace(/\s+/g, ' ') : `${openTag(node, 0).map((l) => l.trim()).join(' ')}${node.void ? '' : `${node.raw ?? node.children.map(inline).join('')}</${node.name}>`}`);

/** @returns {string[]} */
function lines(node, depth, exact = false) {
  const pad = INDENT.repeat(depth);
  if (node.type === 'text') return words(node.text) ? wrap(node.text, depth) : [];
  if (node.type === 'comment') return [`${pad}${node.text.trim()}`];
  if (node.void) return openTag(node, depth);
  if (node.raw !== undefined) {
    const open = openTag(node, depth);
    if (!node.raw.includes('\n')) { open[open.length - 1] += `${node.raw}</${node.name}>`; return open; }
    return [...open.slice(0, -1), `${open[open.length - 1]}${node.raw}</${node.name}>`];
  }
  if (exact && joined(node)) return [`${pad}${inline(node)}`];
  const kids = node.children.filter((c) => c.type !== 'text' || words(c.text));
  if (kids.every((c) => c.type === 'text')) {
    const t = kids.map((c) => words(c.text)).join(' ');
    const one = openTag(node, depth, `${t}</${node.name}>`);
    if (one.length === 1 && one[0].length <= MEASURE) return one;
    const open = openTag(node, depth);
    return [...open, ...(t ? wrap(t, depth + 1) : []), `${pad}</${node.name}>`];
  }
  return [...openTag(node, depth), ...kids.flatMap((c) => lines(c, depth + 1, exact)), `${pad}</${node.name}>`];
}

/** `exact` adds no white space where a `span`, a `strong`, a `ui-icon` or the like touches text or another such element: the element that holds them stays on one line. Beside any other element (a block, a cell, two buttons) a line break is still added where the source has none; between two elements drawn in a line of text, such as two buttons, it shows as a space. @param {string} source @param {{ exact?: boolean }} [options] @returns {string} */
export function formatMarkup(source, { exact = false } = {}) {
  const root = parse(String(source));
  return exact && joined(root) ? inline({ ...root, name: '', attrs: [] }).slice(2, -3) : root.children.flatMap((c) => lines(c, 0, exact)).join('\n');
}
