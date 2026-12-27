// @ts-check
/**
 * prose.js: renderProse, the script of the prose pattern (kit/patterns/prose). It imports copy.js.
 * Markdown to the plain elements div.prose styles (D152, D153, D154). The first parser of untrusted text in the kit, so it is escape-first:
 * a character of the source reaches the page only as a text node or the textContent of an element this file creates by a name from a closed list,
 * or as an attribute from a closed list; href is set from the one function that reads it (safeHref). No markup is ever parsed from a string.
 *
 *   renderProse(target, source, options?)            → nothing
 *   options.headingLevel   the element a `#` becomes, 1 to 6 (default 3, under a page's own h1 and h2; deeper marks shift and stop at h6). A heading keeps the look of its mark:
 *                          where the element's number is not the mark's, `data-heading` holds the mark's, 1 to 6, so the six stay apart at any headingLevel
 *   options.highlight      (code, language) → a Node (page's own: appended as it is) or a string (set as text, never parsed); an exception is caught
 *   options.idPrefix       the prefix of each code caption's id: `<prefix>-code-<n>`, n the code block's place among the code blocks of the target,
 *                          counted in document order. Default: the target's own id, else `prose-<n>` once for the target. Two targets on one
 *                          page need two prefixes; the default gives them.
 *
 * Subset (D154, D247): paragraphs, hard breaks (two spaces or a backslash, then a newline; a single newline is kept as a newline in the text), # headings and a
 * paragraph underlined with `=` (a `#`; one underlined with `-` is a paragraph and a rule), emphasis, strong, ~~struck~~ (two tildes; one is text), inline code, links,
 * <autolinks> of an accepted scheme or an email, bare http and https addresses, lists (ordered and not) nested to 3, task items (`[ ]`, `[x]`: a named ui-icon in the
 * marker's room, nothing to press), block quotes, fenced code (figure.code with a Copy button this file wires), tables (GitHub: a column ruled `---:` is a figure column,
 * `:---:` is centred), thematic rules. An image is a link whose text is its alt. Everything else, raw HTML, footnotes, maths, indented code, reference links, shows as text.
 * A quote line needs its own `>`, and an item's later lines their indent (no lazy continuation). A tab at a line start counts four columns.
 *
 * Links: the address is read after entities and backslash escapes are decoded, white space, control and format characters removed, as the browser
 * reads it, and that string is what is set. A colon before any `/`, `?`, `#` or backslash makes what is before it the scheme: only http, https and
 * mailto pass (case folded); no colon is a relative address. Anything else, an empty address or a destination over 2048 characters, is not a link:
 * the link's text stays, as plain text. http, https and `//host` links get rel="noopener noreferrer"; none opens a new tab. A title is read and dropped.
 *
 * Streaming: a call keeps, in the target, the source of each top-level block. A block is finished when the new source gives, at its place, the
 * same lines as the last call did; every finished block keeps its node, and from the first block that differs on, the nodes are rebuilt.
 * An open fence, list or quote renders as it stands. A block is a function of its lines, the options and its place, so a stream and a one-shot agree.
 * Called on a target whose children are not what the last call left, or with other options, it rebuilds all.
 *
 * Limits: lists and quotes inside one another stop at 3 (the next marker is text, in the line of the item it is in); emphasis and links nest to 12
 * (deeper marks are dropped, their text kept, a link's too); a link destination is read up to 2048 characters. Each is what keeps the time linear:
 * the backtick closers are looked up, not rescanned, the emphasis match keeps its lower bounds, no pattern has two open quantifiers on a line,
 * the open brackets are made inactive by one number, and the work of wrapping and of making links is one budget of 32 steps a character of the line
 * (a refused wrap spends it too; past it marks are dropped and their text kept). A table's cells are at most twice the characters of its source:
 * a short row is padded to the header's width only while the table's characters last.
 */
import { copyCode } from './copy.js';

const MAX_NEST = 3;
const MAX_WRAP = 12;
const MAX_DEST = 2048;
const ELEMENTS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'br', 'blockquote', 'ul', 'ol', 'li', 'em', 'strong', 'del', 'code', 'a', 'figure', 'figcaption', 'span', 'pre', 'div', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'ui-button', 'ui-icon']);
const ATTRIBUTES = new Set(['href', 'rel', 'start', 'data-language', 'data-part', 'data-figure', 'data-align', 'data-heading', 'data-task', 'id', 'aria-labelledby', 'aria-label', 'tabindex', 'role', 'scope', 'variant', 'size', 'name']);
const SCHEMES = new Set(['http', 'https', 'mailto']);
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

// ---- the line helpers: columns, with a tab to the next multiple of four ----

let at = 0;
/** Columns of white space at the start of a line; `at` is left at the index of the first other character. @param {string} line */
function lead(line) {
  let col = 0, i = 0;
  for (const n = line.length; i < n; i++) { const c = line.charCodeAt(i); if (c === 32) col++; else if (c === 9) col += 4 - (col & 3); else break; }
  at = i;
  return col;
}
/** The line without its first n columns (a tab cut in two leaves its spaces). @param {string} line @param {number} n */
function strip(line, n) {
  if (n <= 0) return line;
  let col = 0, i = 0;
  while (i < line.length && col < n) { col += line.charCodeAt(i) === 9 ? 4 - (col & 3) : 1; i++; }
  return col > n ? ' '.repeat(col - n) + line.slice(i) : line.slice(i);
}
/** @param {string} line */
const blank = (line) => { lead(line); return at === line.length; };

// ---- block starts ----

/** @param {string} line */
function fence(line) {
  const col = lead(line);
  if (col > 3) return null;
  const ch = line[at];
  if (ch !== '`' && ch !== '~') return null;
  let j = at;
  while (line[j] === ch) j++;
  if (j - at < 3) return null;
  const info = line.slice(j).trim();
  if (ch === '`' && info.includes('`')) return null;
  return { ch, n: j - at, col, info };
}
/** @param {string} line @param {{ ch: string, n: number }} f */
function closes(line, f) {
  if (lead(line) > 3 || line[at] !== f.ch) return false;
  let j = at;
  while (line[j] === f.ch) j++;
  if (j - at < f.n) return false;
  for (; j < line.length; j++) if (line[j] !== ' ' && line[j] !== '\t') return false;
  return true;
}
/** @param {string} line */
function atx(line) {
  if (lead(line) > 3 || line[at] !== '#') return null;
  let j = at;
  while (line[j] === '#') j++;
  const n = j - at;
  if (n > 6 || (j < line.length && line[j] !== ' ' && line[j] !== '\t')) return null;
  let text = line.slice(j).trim(), k = text.length;
  while (k > 0 && text[k - 1] === '#') k--;
  if (k === 0) text = '';
  else if (k < text.length && (text[k - 1] === ' ' || text[k - 1] === '\t')) text = text.slice(0, k).trimEnd();
  return { n, text };
}
/** The line under a paragraph that makes it a heading: `=` alone. @param {string} line */
const underline = (line) => lead(line) <= 3 && /^=+[ \t]*$/.test(line.slice(at));
/** @param {string} line */
function rule(line) {
  if (lead(line) > 3) return false;
  const ch = line[at];
  if (ch !== '-' && ch !== '*' && ch !== '_') return false;
  let count = 0;
  for (let i = at; i < line.length; i++) { const c = line[i]; if (c === ch) count++; else if (c !== ' ' && c !== '\t') return false; }
  return count >= 3;
}
/** @param {string} line */
const quoteStart = (line) => lead(line) <= 3 && line[at] === '>';
/** @param {string} line */
function unquote(line) {
  lead(line);
  let j = at + 1;
  if (line[j] === ' ' || line[j] === '\t') j++;
  return line.slice(j);
}
/** A list marker at a line's start: where its text starts (offset, in columns) and whether it has any. @param {string} line */
function marker(line) {
  const col = lead(line);
  if (col > 3) return null;
  let j = at, ordered = false, num = 0, ch = line[j];
  if (ch === '-' || ch === '+' || ch === '*') j++;
  else {
    let k = j;
    while (k < line.length && k - j < 9 && line.charCodeAt(k) >= 48 && line.charCodeAt(k) <= 57) k++;
    if (k === j || (line[k] !== '.' && line[k] !== ')')) return null;
    num = Number(line.slice(j, k)); ch = line[k]; ordered = true; j = k + 1;
  }
  if (j < line.length && line[j] !== ' ' && line[j] !== '\t') return null;
  const c0 = col + (j - at);
  let c = c0;
  while (j < line.length && (line[j] === ' ' || line[j] === '\t')) { c += line[j] === '\t' ? 4 - (c & 3) : 1; j++; }
  const empty = j >= line.length;
  return { ordered, ch, num, empty, offset: empty ? c0 + 1 : c - c0 > 4 ? c0 + 1 : c };
}
/** What ends a paragraph or a table's rows, other than a blank line. @param {string} line @param {number} depth */
function starts(line, depth) {
  if (fence(line) || atx(line) || rule(line)) return true;
  if (depth >= MAX_NEST) return false;
  if (quoteStart(line)) return true;
  const m = marker(line);
  return !!m && !m.empty && (!m.ordered || m.num === 1);
}

// ---- tables ----

/** The cells of a table row; `\|` is a pipe in a cell, and so is one in a code span. @param {string} line */
function splitRow(line) {
  let s = line.trim();
  if (s[0] === '|') s = s.slice(1);
  const cells = [];
  let cur = '', from = 0, i = 0;
  const n = s.length;
  while (i < n) {
    const c = s[i];
    if (c === '\\' && i + 1 < n) {
      if (s[i + 1] === '|') { cur += s.slice(from, i) + '|'; from = i + 2; }
      i += 2;
    } else if (c === '|') { cells.push((cur + s.slice(from, i)).trim()); cur = ''; from = ++i; }
    else i++;
  }
  if (from < n) cells.push((cur + s.slice(from)).trim());
  return cells;
}
/** The columns of a delimiter row, each 'right', 'center' or '', or null. @param {string} line */
function delimiter(line) {
  if (lead(line) > 3 || !line.includes('|')) return null;
  const cells = splitRow(line);
  if (!cells.length) return null;
  const align = [];
  for (const cell of cells) {
    if (!/^:?-+:?$/.test(cell)) return null;
    align.push(!cell.endsWith(':') ? '' : cell.startsWith(':') ? 'center' : 'right');
  }
  return align;
}
/** @param {string[]} lines @param {number} i */
function tableAt(lines, i) {
  if (i + 1 >= lines.length || !lines[i].includes('|') || lead(lines[i]) > 3) return null;
  const align = delimiter(lines[i + 1]);
  if (!align) return null;
  const head = splitRow(lines[i]);
  return head.length === align.length ? { head, align } : null;
}

// ---- blocks ----

/** @typedef {{ t: string, s?: number, e?: number, [k: string]: any }} Block */
/** @param {string[]} lines @param {number} depth @returns {Block[]} */
function parseBlocks(lines, depth) {
  /** @type {Block[]} */
  const out = [];
  const n = lines.length;
  let i = 0;
  while (i < n) {
    const line = lines[i];
    if (blank(line)) { i++; continue; }
    const s = i;
    /** @type {Block} */
    let b;
    let f, h, m, tb;
    if ((f = fence(line))) {
      const body = [];
      i++;
      while (i < n) { if (closes(lines[i], f)) { i++; break; } body.push(strip(lines[i], f.col)); i++; }
      b = { t: 'code', info: f.info, text: body.join('\n') };
    } else if ((h = atx(line))) { b = { t: 'h', n: h.n, text: h.text }; i++; }
    else if (rule(line)) { b = { t: 'hr' }; i++; }
    else if (depth < MAX_NEST && quoteStart(line)) {
      const inner = [];
      while (i < n && quoteStart(lines[i])) inner.push(unquote(lines[i++]));
      b = { t: 'quote', kids: parseBlocks(inner, depth + 1) };
    } else if (depth < MAX_NEST && (m = marker(line))) {
      const items = [], head = m;
      let used = i;
      while (m) {
        const content = [strip(lines[i], m.offset)];
        i++; used = i;
        let pending = 0;
        while (i < n) {
          const l = lines[i];
          if (blank(l)) { pending++; i++; continue; }
          if (lead(l) < m.offset) break;
          for (; pending; pending--) content.push('');
          content.push(strip(l, m.offset));
          i++; used = i;
        }
        items.push(parseBlocks(content, depth + 1));
        const next = i < n && !rule(lines[i]) ? marker(lines[i]) : null;
        m = next && next.ordered === head.ordered && next.ch === head.ch ? next : null;
      }
      b = { t: 'list', ordered: head.ordered, start: head.num, items };
      b.s = s; b.e = used; out.push(b);
      continue;
    } else if ((tb = tableAt(lines, i))) {
      const rows = [];
      i += 2;
      while (i < n && !blank(lines[i]) && !starts(lines[i], depth)) rows.push(splitRow(lines[i++]));
      let size = 0;
      for (let k = s; k < i; k++) size += lines[k].length;
      b = { t: 'table', head: tb.head, align: tb.align, rows, size };
    } else {
      lead(line);
      const parts = [line.slice(at)];
      let title = false;
      i++;
      while (i < n && !(title = underline(lines[i])) && !blank(lines[i]) && !starts(lines[i], depth) && !tableAt(lines, i)) { lead(lines[i]); parts.push(lines[i].slice(at)); i++; }
      parts[parts.length - 1] = parts[parts.length - 1].trimEnd();
      if (title) { b = { t: 'h', n: 1, text: parts.join('\n') }; i++; } else b = { t: 'p', text: parts.join('\n') };
    }
    b.s = s; b.e = i;
    out.push(b);
  }
  return out;
}

// ---- inline: a linked list of nodes, delimiters and brackets as in CommonMark, so the emphasis match is linear ----

/** @typedef {{ t: string, s?: string, href?: string, first?: any, last?: any, prev?: any, next?: any, lvl?: number }} Node_ */
const PUNCT = /^[\p{P}\p{S}]$/u;
const SPACE = /^\s$/u;
const ESCAPABLE = /[!-/:-@[-`{-~]/;
const ENTITY = /&(?:#[xX]([0-9a-fA-F]{1,6})|#([0-9]{1,7})|(amp|lt|gt|quot|apos|nbsp));/y;
const ESCAPED_OR_ENTITY = /\\([!-/:-@[-`{-~])|&(?:#[xX]([0-9a-fA-F]{1,6})|#([0-9]{1,7})|(amp|lt|gt|quot|apos|nbsp));/g;

/** @param {string | undefined} hex @param {string | undefined} dec @param {string | undefined} name */
function entity(hex, dec, name) {
  if (name) return NAMED[/** @type {keyof typeof NAMED} */ (name)];
  const cp = hex ? parseInt(hex, 16) : parseInt(/** @type {string} */ (dec), 10);
  return cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff) ? '�' : String.fromCodePoint(cp);
}
/** A string as written, its backslash escapes and entities read. @param {string} raw */
const decode = (raw) => raw.replace(ESCAPED_OR_ENTITY, (_, ch, hex, dec, name) => ch ?? entity(hex, dec, name));
/** The destination of a link as a person wrote it, decoded: the one place an address is read. @param {string} raw */
function safeHref(raw) {
  const decoded = decode(raw);
  const url = decoded.replace(/[\s\p{Cc}\p{Cf}]+/gu, '');
  if (!url) return null;
  const colon = url.indexOf(':'), stop = url.search(/[/?#\\]/);
  if (colon !== -1 && (stop === -1 || colon < stop)) {
    const scheme = url.slice(0, colon).toLowerCase();
    if (!SCHEMES.has(scheme)) return null;
  }
  return url;
}
/** `<scheme:address>` or `<a@b.c>`; a `<` ends the reading, so many of them cost no more than their length. */
const ANGLE = /<(?:([a-z][a-z0-9+.-]{1,31}:[^\s<>]+)|([\w.+-]+@[\w-]+(?:\.[\w-]+)+))>/iy;
/** A bare address to its end: white space, `<`, a backtick or a square bracket (so code, and a link's text or destination, is never swallowed). */
const BARE = /https?:\/\/[\p{L}\p{N}][^\s<[\]`]*/iuy;
/** The length of a bare address without what a sentence puts after it: marks, an entity (`&lt;`), a backslash, and a `)` the address did not open. @param {string} s */
function bareEnd(s) {
  let open = 0, n = s.length;
  for (const c of s) if (c === '(') open++; else if (c === ')') open--;
  for (; n > 0; n--) { const c = s[n - 1]; if (c === ')' && open < 0) open++; else if (c === ';') { let k = n - 1; while (k > 0 && n - k < 34 && /[a-z0-9#]/i.test(s[k - 1])) k--; if (k < n - 1 && s[k - 1] === '&') n = k; } else if (!'?!.,:*_~\'"\\'.includes(c)) break; }
  return n;
}
/** @param {string} s @param {number} i @param {number} lim */
function skipSpace(s, i, lim) { while (i < lim && (s[i] === ' ' || s[i] === '\t' || s[i] === '\n')) i++; return i; }
/** `(destination "title")` from the character after the paren; null when it is not one. @param {string} s @param {number} p */
function linkTail(s, p) {
  const lim = Math.min(s.length, p + MAX_DEST);
  let i = skipSpace(s, p, lim), j = i, dest;
  if (s[i] === '<') {
    j = i + 1;
    while (j < lim && s[j] !== '>' && s[j] !== '\n' && s[j] !== '<') j += s[j] === '\\' ? 2 : 1;
    if (s[j] !== '>') return null;
    dest = s.slice(i + 1, j);
    i = j + 1;
  } else {
    let depth = 0;
    while (j < lim) {
      const c = s.charCodeAt(j);
      if (c <= 32 || c === 127) break;
      if (c === 92 && ESCAPABLE.test(s[j + 1] ?? '')) { j += 2; continue; }
      if (c === 40) { if (++depth > 32) return null; } else if (c === 41) { if (depth === 0) break; depth--; }
      j++;
    }
    if (depth !== 0 || (j >= lim && lim < s.length)) return null;
    dest = s.slice(i, j);
    i = j;
  }
  i = skipSpace(s, i, lim);
  const q = s[i];
  if (q === '"' || q === "'" || q === '(') {
    const close = q === '(' ? ')' : q;
    j = i + 1;
    while (j < lim && s[j] !== close) j += s[j] === '\\' ? 2 : 1;
    if (j >= lim) return null;
    i = skipSpace(s, j + 1, lim);
  }
  return s[i] === ')' ? { end: i + 1, dest } : null;
}
/** @param {string} s @param {number} i @returns {number} the code point before index i, or -1 */
const before = (s, i) => (i <= 0 ? -1 : s.codePointAt(i - 1 > 0 && (s.charCodeAt(i - 1) & 0xfc00) === 0xdc00 ? i - 2 : i - 1) ?? -1);
/** @param {string} s @param {number} i */
const after = (s, i) => (i >= s.length ? -1 : s.codePointAt(i) ?? -1);
const isSpace = (/** @type {number} */ cp) => cp === -1 || SPACE.test(String.fromCodePoint(cp));
const isPunct = (/** @type {number} */ cp) => cp !== -1 && PUNCT.test(String.fromCodePoint(cp));

/** @param {string} text @returns {Node_ | null} the first node */
function parseInline(text) {
  const root = /** @type {Node_} */ ({ t: 'root' });
  let tail = root, budget = 32 * text.length + 256;
  const add = (/** @type {Node_} */ n) => { n.prev = tail; tail.next = n; tail = n; return n; };
  const addText = (/** @type {string} */ s) => add({ t: 'text', s });
  const unlink = (/** @type {Node_} */ n) => { n.prev.next = n.next; if (n.next) n.next.prev = n.prev; if (n === tail) tail = n.prev; };
  // delimiters: a doubly linked list under a sentinel
  const dRoot = /** @type {any} */ ({ prev: null, next: null });
  let dTail = dRoot;
  const dRemove = (/** @type {any} */ d) => { d.prev.next = d.next; if (d.next) d.next.prev = d.prev; else dTail = d.prev; };
  const brackets = /** @type {any[]} */ ([]);
  let dead = 0; // the brackets below this place in the stack are inactive (a link was made after them), kept as one number so a link costs no walk of the stack
  /** @type {Map<number, { pos: number[], k: number }> | null} */
  let runs = null;
  let from = 0, i = 0;
  const flush = (/** @type {number} */ to) => { if (to > from) addText(text.slice(from, to)); from = to; };

  /** Put the nodes between a and b in a wrapper, unless that nests too deep. */
  function wrap(/** @type {Node_} */ a, /** @type {Node_} */ b, /** @type {string} */ type) {
    if (budget < 0) return;
    let lvl = 0, count = 0;
    // the walk stops where the budget would run out, so a refused wrap costs no more than the budget it spends
    for (let n = a.next; n && n !== b; n = n.next) { if (++count >= budget) { budget = -1; return; } if ((n.lvl ?? 0) > lvl) lvl = n.lvl ?? 0; }
    budget -= count + 1;
    if (lvl >= MAX_WRAP) return;
    const w = /** @type {Node_} */ ({ t: type, lvl: lvl + 1, first: null, last: null, prev: a, next: b });
    if (a.next !== b) { w.first = a.next; w.last = b.prev; w.first.prev = null; w.last.next = null; }
    a.next = w; b.prev = w;
  }
  function emphasis(/** @type {any} */ bottom) {
    const floor = new Map();
    let closer = bottom.next;
    while (closer) {
      if (!closer.close) { closer = closer.next; continue; }
      const key = closer.c + (closer.open ? 1 : 0) + (closer.o % 3);
      const stop = floor.get(key) ?? -1; // a place, not a delimiter: one that is matched leaves the list, and a walk that looked for it would run to the bottom
      let opener = closer.prev, found = false;
      while (opener && opener !== bottom && opener.at > stop) {
        if (opener.c === closer.c && opener.open && !((closer.open || opener.close) && closer.o % 3 !== 0 && (opener.o + closer.o) % 3 === 0)) { found = true; break; }
        opener = opener.prev;
      }
      const old = closer;
      if (found) {
        const use = closer.n >= 2 && opener.n >= 2 ? 2 : 1;
        wrap(opener.node, closer.node, closer.c === '~' ? 'del' : use === 2 ? 'strong' : 'em');
        opener.n -= use; closer.n -= use;
        opener.node.s = opener.node.s.slice(0, opener.n); closer.node.s = closer.node.s.slice(use);
        opener.next = closer; closer.prev = opener;
        if (opener.n === 0) { unlink(opener.node); dRemove(opener); }
        if (closer.n === 0) { unlink(closer.node); const nx = closer.next; dRemove(closer); closer = nx; }
      } else {
        closer = closer.next;
        floor.set(key, old.prev === bottom ? -1 : old.prev.at);
        if (!old.open) dRemove(old);
      }
    }
    dTail = bottom; bottom.next = null;
  }
  function closer(/** @type {number} */ n, /** @type {number} */ p) {
    if (!runs) {
      runs = new Map();
      for (const m of text.matchAll(/`+/g)) {
        const len = m[0].length;
        let r = runs.get(len);
        if (!r) runs.set(len, r = { pos: [], k: 0 });
        r.pos.push(/** @type {number} */ (m.index));
      }
    }
    const r = runs.get(n);
    if (!r) return -1;
    while (r.k < r.pos.length && r.pos[r.k] < p) r.k++;
    return r.k < r.pos.length ? r.pos[r.k] : -1;
  }

  /** An address written as itself: a link whose text it is. False when it is no safe address, and it stays text. */
  const addAddress = (/** @type {number} */ p, /** @type {number} */ end, /** @type {string} */ dest, /** @type {string} */ shown) => {
    const href = dest.length > MAX_DEST ? null : safeHref(dest);
    if (href === null) return false;
    flush(p);
    const t = { t: 'text', s: decode(shown), prev: null, next: null };
    add({ t: 'a', href, lvl: 1, first: t, last: t });
    from = end;
    return true;
  };

  const special = /[\\`*_~[\]!&\n<]|https?:\/\//gi;
  for (;;) {
    special.lastIndex = i;
    const m = special.exec(text);
    if (!m) break;
    const p = m.index, ch = text[p];
    if (ch === '\\') {
      const nx = text[p + 1];
      if (nx === '\n') { flush(p); add({ t: 'br' }); i = from = p + 2; }
      else if (nx !== undefined && ESCAPABLE.test(nx)) { flush(p); from = p + 1; i = p + 2; }
      else i = p + 1;
    } else if (ch === '`') {
      let e = p;
      while (text[e] === '`') e++;
      const n = e - p, q = closer(n, e);
      if (q === -1) { i = e; continue; }
      flush(p);
      let s = text.slice(e, q).replace(/\n/g, ' ');
      if (s.length > 1 && s[0] === ' ' && s[s.length - 1] === ' ' && s.trim() !== '') s = s.slice(1, -1);
      add({ t: 'code', s });
      i = from = q + n;
    } else if (ch === '<') {
      ANGLE.lastIndex = p;
      const e = ANGLE.exec(text);
      i = p + 1;
      if (e && (e[2] || SCHEMES.has(e[1].slice(0, e[1].indexOf(':')).toLowerCase())) && addAddress(p, p + e[0].length, e[2] ? `mailto:${e[2]}` : e[1], e[1] ?? e[2])) i = from;
    } else if (ch === 'h' || ch === 'H') {
      // Read only at the start of a word, and once: past an address that is refused, so a long one costs its length and no more.
      const cb = before(text, p);
      BARE.lastIndex = p;
      const e = cb !== -1 && /[\p{L}\p{N}]/u.test(String.fromCodePoint(cb)) ? null : BARE.exec(text);
      if (!e) { i = p + m[0].length; continue; }
      const end = p + bareEnd(e[0]), dest = text.slice(p, end);
      i = addAddress(p, end, dest, dest) ? end : p + e[0].length;
    } else if (ch === '*' || ch === '_' || ch === '~') {
      let e = p;
      while (text[e] === ch) e++;
      if (ch === '~' && e - p !== 2) { i = e; continue; }
      const cb = before(text, p), ca = after(text, e);
      const wb = isSpace(cb), wa = isSpace(ca), pb = isPunct(cb), pa = isPunct(ca);
      const left = !wa && (!pa || wb || pb), right = !wb && (!pb || wa || pa);
      const open = ch === '_' ? left && (!right || pb) : left, close = ch === '_' ? right && (!left || pa) : right;
      if (!open && !close) { i = e; continue; }
      flush(p);
      const node = addText(text.slice(p, e));
      const d = { c: ch, at: p, n: e - p, o: e - p, open, close, node, prev: dTail, next: null };
      dTail.next = d; dTail = d;
      i = from = e;
    } else if (ch === '[' || (ch === '!' && text[p + 1] === '[')) {
      flush(p);
      const image = ch === '!';
      brackets.push({ node: addText(image ? '![' : '['), image, d: dTail });
      i = from = p + (image ? 2 : 1);
    } else if (ch === ']') {
      flush(p);
      const op = brackets.pop();
      i = p + 1;
      if (!op) continue;
      const place = brackets.length, live = op.image || place >= dead; // a link deactivates the `[` openers below it, not the `![` ones (CommonMark)
      if (dead > place) dead = place;
      if (!live) continue;
      const r = text[p + 1] === '(' ? linkTail(text, p + 2) : null;
      if (!r) continue;
      emphasis(op.d);
      const href = safeHref(r.dest), open = op.node;
      if (href === null) unlink(open);
      else {
        const kids = open.next;
        let lvl = 0, count = 0, over = budget < 0;
        for (let n = kids; n && !over; n = n.next) { if (++count > budget) { over = true; break; } if ((n.lvl ?? 0) > lvl) lvl = n.lvl ?? 0; }
        if (over) budget = -1; else budget -= count;
        if (over || lvl >= MAX_WRAP) { open.t = 'text'; open.s = ''; } // too deep or too much work: the link goes, its text stays where it is
        else {
          open.t = 'a'; open.href = href; open.lvl = lvl + 1;
          if (kids) { open.first = kids; open.last = tail; kids.prev = null; tail.next = null; }
          else open.first = open.last = { t: 'text', s: href, prev: null, next: null };
          delete open.s; open.next = null; tail = open;
        }
      }
      if (!op.image) dead = brackets.length;
      i = from = r.end;
    } else if (ch === '&') {
      ENTITY.lastIndex = p;
      const e = ENTITY.exec(text);
      if (!e) { i = p + 1; continue; }
      flush(p);
      addText(entity(e[1], e[2], e[3]));
      i = from = p + e[0].length;
    } else if (ch === '\n') {
      let e = p;
      while (e > from && text[e - 1] === ' ') e--;
      if (e > from) addText(text.slice(from, e));
      if (p - e >= 2) add({ t: 'br' }); else addText('\n');
      i = from = p + 1;
    } else i = p + 1; // a `!` that opens no image is text
  }
  flush(text.length);
  emphasis(dRoot);
  return root.next ?? null;
}

// ---- the writer: the only code that makes an element or sets an attribute ----

/** @param {string} name */
function el(name) {
  if (!ELEMENTS.has(name)) throw new Error(`prose: ${name} is not an element of the subset`);
  return document.createElement(name);
}
/** @param {Element} e @param {string} name @param {string} value */
function attr(e, name, value) {
  if (!ATTRIBUTES.has(name)) throw new Error(`prose: ${name} is not an attribute of the subset`);
  e.setAttribute(name, value);
}
/** @param {Node} parent @param {Node_ | null | undefined} first @param {number} depth @param {boolean} [inLink] a link or an image is open: no `a` is written inside an `a`, the inner one is its text only */
function emit(parent, first, depth, inLink = false) {
  let buf = '';
  const drain = () => { if (buf) { parent.appendChild(document.createTextNode(buf)); buf = ''; } };
  for (let n = first; n; n = n.next) {
    if (n.t === 'text') { buf += n.s; continue; }
    drain();
    if (n.t === 'br') parent.appendChild(el('br'));
    else if (n.t === 'code') { const c = el('code'); c.textContent = n.s ?? ''; parent.appendChild(c); }
    else if (n.t === 'a' && inLink) { drain(); emit(parent, n.first, depth + 1, true); }
    else {
      const w = el(n.t);
      if (n.t === 'a') {
        attr(w, 'href', /** @type {string} */ (n.href));
        if (/^(?:https?:|[/\\]{2})/i.test(/** @type {string} */ (n.href))) attr(w, 'rel', 'noopener noreferrer');
      }
      emit(w, n.first, depth + 1, inLink || n.t === 'a');
      parent.appendChild(w);
    }
  }
  drain();
}
/** @param {Node} parent @param {string} text */
function inline(parent, text) { emit(parent, parseInline(text), 0); }

/** A cell of a figure column, or of a centred one. @param {Element} cell @param {string} align */
function column(cell, align) { if (align === 'right') attr(cell, 'data-figure', ''); else if (align) attr(cell, 'data-align', align); }

/** @typedef {{ prefix: string, headingLevel: number, highlight: ((code: string, language: string) => Node | string) | undefined, code: number }} Context */
/** @param {Block} b @param {Context} ctx @returns {Node} */
function blockNode(b, ctx) {
  switch (b.t) {
    case 'p': { const e = el('p'); inline(e, b.text); return e; }
    case 'h': { const n = Math.min(6, ctx.headingLevel + b.n - 1), e = el(`h${n}`); if (n !== b.n) attr(e, 'data-heading', String(b.n)); inline(e, b.text); return e; }
    case 'hr': return el('hr');
    case 'quote': { const e = el('blockquote'); for (const k of b.kids) e.appendChild(blockNode(k, ctx)); return e; }
    case 'list': {
      const e = el(b.ordered ? 'ol' : 'ul');
      if (b.ordered && b.start !== 1) attr(e, 'start', String(b.start));
      for (const item of b.items) {
        const li = el('li');
        let kids = item;
        if (kids[0]?.t === 'p') {
          let text = kids[0].text;
          const task = /^\[([ xX])\][ \t\n]+(?=\S)/.exec(text);
          if (task) {
            const done = task[1] !== ' ', mark = el('ui-icon');
            attr(li, 'data-task', done ? 'done' : 'open');
            attr(mark, 'data-part', 'task'); attr(mark, 'name', done ? 'check-square' : 'square'); attr(mark, 'aria-label', done ? 'Done' : 'To do');
            li.appendChild(mark);
            text = text.slice(task[0].length);
          }
          // text followed by a block that a gap alone sets apart is a paragraph of its own (a task's mark is that first element already)
          const loose = !task && ['p', 'h', 'hr'].includes(kids[1]?.t), first = loose ? li.appendChild(el('p')) : li;
          inline(first, text); kids = kids.slice(1);
        }
        for (const k of kids) li.appendChild(blockNode(k, ctx));
        e.appendChild(li);
      }
      return e;
    }
    case 'code': {
      const word = b.info.split(/\s/, 1)[0] ?? '';
      const language = /^[A-Za-z0-9_+#.-]{1,32}$/.test(word) ? word : '';
      const id = `${ctx.prefix}-code-${ctx.code++}`;
      const figure = el('figure');
      figure.className = 'code';
      if (language) attr(figure, 'data-language', language);
      const bar = el('figcaption'); attr(bar, 'data-part', 'bar');
      const label = el('span'); attr(label, 'data-part', 'label'); attr(label, 'id', id);
      label.textContent = language || 'Code';
      const action = el('ui-button');
      attr(action, 'data-part', 'action'); attr(action, 'variant', 'quiet'); attr(action, 'size', 'sm'); attr(action, 'aria-label', 'Copy code');
      const icon = el('ui-icon'); attr(icon, 'name', 'copy');
      action.append(icon, document.createTextNode('Copy'));
      bar.append(label, action);
      const pre = el('pre');
      attr(pre, 'data-part', 'pre'); attr(pre, 'tabindex', '0'); attr(pre, 'aria-labelledby', id);
      const code = el('code');
      let out;
      if (ctx.highlight) { try { out = ctx.highlight(b.text, language); } catch { out = undefined; } }
      if (out instanceof Node) code.appendChild(out);
      else if (typeof out === 'string') code.textContent = out;
      else code.textContent = b.text;
      pre.appendChild(code);
      figure.append(bar, pre);
      return figure;
    }
    default: { // a table
      const scroll = el('div');
      attr(scroll, 'data-part', 'scroll'); attr(scroll, 'role', 'region'); attr(scroll, 'tabindex', '0');
      attr(scroll, 'aria-label', `Table: ${b.head.join(', ')}`.slice(0, 120));
      const table = el('table'); table.className = 'table';
      const head = el('tr');
      b.head.forEach((cell, c) => { const th = el('th'); attr(th, 'scope', 'col'); column(th, b.align[c]); inline(th, cell); head.appendChild(th); });
      const thead = el('thead'); thead.appendChild(head); table.appendChild(thead);
      if (b.rows.length) {
        const tbody = el('tbody');
        let room = b.size; // padding a short row to the header's width draws on this: a table's cells are at most twice the characters of its source
        for (const row of b.rows) {
          const tr = el('tr');
          const own = Math.min(row.length, b.head.length), gap = b.head.length - own;
          const width = gap <= room ? b.head.length : own;
          if (gap <= room) room -= gap;
          for (let c = 0; c < width; c++) { const td = el('td'); column(td, b.align[c]); inline(td, row[c] ?? ''); tr.appendChild(td); }
          tbody.appendChild(tr);
        }
        table.appendChild(tbody);
      }
      scroll.appendChild(table);
      return scroll;
    }
  }
}

// ---- the target ----

/** @typedef {{ src: string[], nodes: Node[], codeAt: number[], key: string, highlight: any, fallback: string }} State */
const states = /** @type {WeakMap<Element, State>} */ (new WeakMap());
let serial = 0;

/** The Copy button of a code block this file made: one listener on the target. @param {Event} e */
function onCopy(e) {
  const t = e.target;
  if (!(t instanceof Element)) return;
  const action = t.closest('figure.code [data-part="action"]');
  const figure = action?.closest('figure.code');
  if (figure && /** @type {Node} */ (e.currentTarget).contains(figure)) copyCode(/** @type {HTMLElement} */ (figure));
}

/**
 * @param {HTMLElement} target a div.prose
 * @param {string} source
 * @param {{ headingLevel?: number, highlight?: (code: string, language: string) => Node | string, idPrefix?: string }} [options]
 */
export function renderProse(target, source, options = {}) {
  let st = states.get(target);
  if (!st) {
    st = { src: [], nodes: [], codeAt: [0], key: '', highlight: undefined, fallback: `prose-${++serial}` };
    states.set(target, st);
    target.addEventListener('click', onCopy);
  }
  const prefix = String(options.idPrefix ?? (target.id || st.fallback)).replace(/\s+/g, '-');
  const headingLevel = Math.min(6, Math.max(1, Math.trunc(Number(options.headingLevel ?? 3)) || 3));
  const key = `${prefix}\n${headingLevel}`;
  const text = String(source ?? '').replace(/\r\n?/g, '\n').replace(/\0/g, '�');
  const lines = text.split('\n');
  const blocks = parseBlocks(lines, 0);
  const src = blocks.map((b) => lines.slice(/** @type {number} */ (b.s), /** @type {number} */ (b.e)).join('\n'));

  const live = target.childNodes;
  const intact = st.key === key && st.highlight === options.highlight && live.length === st.nodes.length && st.nodes.every((n, i) => live[i] === n);
  let keep = 0;
  if (intact) while (keep < st.src.length && keep < src.length && st.src[keep] === src[keep]) keep++;
  else target.replaceChildren();
  for (let i = st.nodes.length - 1; i >= keep; i--) st.nodes[i].parentNode?.removeChild(st.nodes[i]);

  /** @type {Context} */
  const ctx = { prefix, headingLevel, highlight: options.highlight, code: st.codeAt[keep] ?? 0 };
  const codeAt = st.codeAt.slice(0, keep + 1);
  const fresh = document.createDocumentFragment();
  for (let i = keep; i < blocks.length; i++) { fresh.appendChild(blockNode(blocks[i], ctx)); codeAt.push(ctx.code); }
  target.appendChild(fresh);
  st.src = src; st.nodes = [...target.childNodes]; st.codeAt = codeAt; st.key = key; st.highlight = options.highlight;
}
