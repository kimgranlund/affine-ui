// Checks markup against the kit's catalog (kit/catalog.json, made by scripts/lib.mjs `catalog()` from the manifests; the schema is kit/manifest.ts).
// Pure ES, no dependency: `parse` and `validate` import nothing; check.mjs runs them on every example and counter-example, and the CLI below runs them by hand.
//
// npm run validate -- [--fragment] [--fresh] <file|->
//   reads the file (or stdin for -) and kit/catalog.json, or with --fresh the manifests in memory. Prints one `error <id>` or `advice <id>` line each, with a `fix:` line
//   from the catalog's corrections when a counter-example of that tag broke the same rule. Exit 0: no error. 1: an error. 2: it could not run (no input, no catalog).
//
// parse(markup) → { nodes, errors }: a fragment parser for the HTML the kit is written in. Tags and attribute names in lower case, entities decoded (the five XML ones, &nbsp; and
//   numeric references; any other is left as written), the first of two equal attributes kept, `<br>` and the other void tags, raw text in script and style, a textarea's text,
//   a <p> closed by a block as the browser closes it. It recovers as the browser does where it can and reports `parse`: an unclosed tag (closed at the end), an end tag that closes
//   nothing (dropped) or closes an open ancestor (everything inside it closed), a self-closed custom element (left open), a duplicate attribute. A table is not modelled: `parse`.
//   The check compares its tree with each engine's <template> parse (`tree`), so a form it reads differently is red there.
// validate(markup, catalog, { fragment, upgraded }) → { errors, advice }, each { id, tag, at, message }.
//   Errors (fail check): parse, unknown-tag (a ui-* tag the catalog lacks), unknown-attribute (on a kit element: not a prop and not id class style title lang dir hidden tabindex inert
//   autofocus role aria-* data-*; every on* is one), enum-value, boolean-value ("" or the attribute's own name), number-value, missing-prop (a prop marked required),
//   unknown-part, part-twice, accepts (interactive content a part does not accept), count, within, context (not reported where `within` already is), native-control (a native
//   input, select, textarea or button inside a kit element that is not layout-only; not where `accepts` already is), created-part (upgraded mode only: a data-created element whose
//   part its kit parent does not declare by "element"), and the seven named rules in RULES, applied to the tags whose manifest lists them.
//   Advice (does not fail): content that is not interactive and not accepted (`accepts`), a broken `order`, a data-part under an element that is not a kit element (`stray-part`),
//   a block or shell tag (`layer-tag`: the validator does not look inside it), an experimental component (`experimental`).
//   Interactive: a kit element of kind action, form-control, control or option, or a native a button details embed iframe input label select textarea.
//   accepts: kinds, `text` (text and PHRASING) or native tags; a kind wins over a native tag of the same name (`option`). It applies to the direct children: the unmarked ones for
//   part "", the part element's for a named part. A schema manifest with no part "" accepts nothing unmarked; one off the schema (`legacy` in the catalog) accepts anything.
//   Modes: a fragment (fragment: true, for `example` and `examples`) may be placed anywhere, so an upward check (within, context, a name) that reaches its root passes. A document
//   (the default: counter-examples, fixes, generated markup) is all there is. upgraded: the markup is a live element's innerHTML after upgrade, created parts included.
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style']);
const RCDATA = new Set(['textarea', 'title']);
const NOT_MODELLED = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'colgroup']);
// A start tag of one of these closes an open <p> (HTML's "close a p element"); a scope boundary stops the search.
const CLOSES_P = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'dialog', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hgroup', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'summary', 'ul']);
const SCOPE = new Set(['button', 'html', 'table', 'td', 'th', 'caption', 'marquee', 'object', 'applet', 'template']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const PHRASING = ['abbr', 'b', 'bdi', 'bdo', 'br', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's', 'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var', 'wbr'];
const PHRASE = new Set(PHRASING);
const INTERACTIVE_KINDS = ['action', 'form-control', 'control', 'option'];
const INTERACTIVE_TAGS = new Set(['a', 'button', 'details', 'embed', 'iframe', 'input', 'label', 'select', 'textarea']);
const NATIVE_CONTROLS = new Set(['input', 'select', 'textarea', 'button']);
const GLOBAL = new Set(['id', 'class', 'style', 'title', 'lang', 'dir', 'hidden', 'tabindex', 'inert', 'autofocus', 'role']);
/** The rules a manifest may list by id. */
export const RULES = ['icon-only-needs-name', 'needs-name', 'needs-text', 'field-needs-label', 'field-one-control', 'nests-small-controls', 'join-needs-joinable'];
/** The errors every markup is checked for; a manifest's rule may not take one of these ids, a counter-example may break one. */
export const BUILT_IN = ['parse', 'unknown-tag', 'unknown-attribute', 'enum-value', 'boolean-value', 'number-value', 'missing-prop', 'unknown-part', 'part-twice', 'accepts', 'count', 'within', 'context', 'native-control', 'created-part'];
export const ADVICE = ['accepts', 'order', 'stray-part', 'layer-tag', 'experimental'];
/** A kit element may sit around a page's own native control when its kinds are these. */
export const layoutOnly = (kinds) => kinds.some((k) => ['field', 'group', 'surface', 'page'].includes(k)) && !kinds.some((k) => ['control', 'form-control', 'part', 'option'].includes(k));

/** Entities as the browser decodes them, for the forms the kit writes. */
export const decode = (s) => s.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (m, n) => {
  if (n[0] === '#') { const cp = n[1] === 'x' || n[1] === 'X' ? parseInt(n.slice(2), 16) : parseInt(n.slice(1), 10); return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '�'; }
  return ENTITIES[n] ?? m;
});

export function parse(input) {
  const src = String(input).replace(/\r\n?/g, '\n');
  const errors = [];
  const root = { type: 'root', tag: null, attrs: [], children: [], parent: null };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  const lineAt = (i) => src.slice(0, i).split('\n').length;
  const fail = (i, message, tag = null) => errors.push({ id: 'parse', tag, at: `line ${lineAt(i)}`, message });
  const addText = (text, i) => {
    if (!text) return;
    const parent = top(), last = parent.children.at(-1);
    if (last?.type === 'text') last.text += text; else parent.children.push({ type: 'text', text, parent, line: lineAt(i) });
  };
  const closeP = (i, tag) => {
    for (let k = stack.length - 1; k > 0; k--) {
      const t = stack[k].tag;
      if (t === 'p') { if (k !== stack.length - 1) fail(i, `<${tag}> closes the open <p>, and with it ${stack.slice(k + 1).map((e) => `<${e.tag}>`).join(', ')}`, tag); stack.length = k; return; }
      if (SCOPE.has(t)) return;
    }
  };
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt < 0) { addText(decode(src.slice(i)), i); break; }
    const next = src[lt + 1] ?? '';
    if (!/[a-zA-Z/!]/.test(next)) { addText(decode(src.slice(i, lt + 1)), i); i = lt + 1; continue; }
    if (lt > i) addText(decode(src.slice(i, lt)), i);
    i = lt;
    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      if (end < 0) fail(i, 'a comment is not closed');
      top().children.push({ type: 'comment', text: src.slice(i + 4, end < 0 ? src.length : end), parent: top(), line: lineAt(i) });
      i = end < 0 ? src.length : end + 3;
      continue;
    }
    if (next === '!') {
      const end = src.indexOf('>', i);
      const body = src.slice(i + 2, end < 0 ? src.length : end);
      if (!/^doctype\b/i.test(body)) { fail(i, `<!${body}> is not a comment or a doctype`); top().children.push({ type: 'comment', text: body, parent: top(), line: lineAt(i) }); }
      i = end < 0 ? src.length : end + 1;
      continue;
    }
    if (next === '/') {
      const m = /^<\/([a-zA-Z][^\s/>]*)[^>]*>/.exec(src.slice(i));
      if (!m) { fail(i, 'an end tag with no name'); const end = src.indexOf('>', i); i = end < 0 ? src.length : end + 1; continue; }
      const tag = m[1].toLowerCase();
      i += m[0].length;
      let k = stack.length - 1;
      while (k > 0 && stack[k].tag !== tag) k--;
      if (k === 0) {
        if (tag === 'p') { fail(i - m[0].length, '</p> with no open <p>: the browser adds an empty one', 'p'); top().children.push({ type: 'element', tag: 'p', attrs: [], children: [], parent: top(), line: lineAt(i) }); }
        else fail(i - m[0].length, `</${tag}> closes nothing`, tag);
        continue;
      }
      if (k !== stack.length - 1) fail(i - m[0].length, `${stack.slice(k + 1).map((e) => `<${e.tag}>`).join(', ')} not closed before </${tag}>`, stack.at(-1).tag);
      stack.length = k;
      continue;
    }
    // a start tag
    const start = i;
    const nameMatch = /^<([a-zA-Z][^\s/>]*)/.exec(src.slice(i));
    const tag = nameMatch[1].toLowerCase();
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
    if (NOT_MODELLED.has(tag)) fail(start, `<${tag}>: the validator does not model table markup; the browser may reorder it`, tag);
    if (CLOSES_P.has(tag)) closeP(start, tag);
    const el = { type: 'element', tag, attrs, children: [], parent: top(), line: lineAt(start) };
    top().children.push(el);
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
  for (const el of stack.slice(1).reverse()) fail(src.length, `<${el.tag}> (line ${el.line}) is not closed`, el.tag);
  return { nodes: root.children, errors, root };
}

/** A parse as plain data, for the parity line: an element is [tag, [[name, value]…], children], a text node its text, a comment { comment }. */
export const tree = (nodes) => nodes.map((n) => (n.type === 'element' ? [n.tag, n.attrs.map((a) => [a.name, a.value]), tree(n.children)] : n.type === 'text' ? n.text : { comment: n.text }));

const attr = (el, name) => el.attrs.find((a) => a.name === name)?.value;
const has = (el, name) => el.attrs.some((a) => a.name === name);
const kebab = (n) => n.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
const blank = (n) => n.type === 'comment' || (n.type === 'text' && !n.text.trim());
const elementsOf = (node) => node.children.filter((n) => n.type === 'element');
function* walk(node) { for (const n of node.children) if (n.type === 'element') { yield n; yield* walk(n); } }

export function validate(markup, catalog, { fragment = false, upgraded = false } = {}) {
  const { errors: parseErrors, root } = parse(markup);
  const errors = [...parseErrors], advice = [];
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
  const named = (n) => !!(attr(n, 'aria-label')?.trim() || attr(n, 'aria-labelledby')?.trim());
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
  const labelled = new Set([...walk(root)].filter((n) => n.tag === 'label' && attr(n, 'for')).map((n) => attr(n, 'for')));

  const rules = {
    'icon-only-needs-name': (n, c) => {
      const unmarked = n.children.filter((x) => !blank(x) && !(x.type === 'element' && has(x, 'data-part')));
      if (unmarked.some((x) => kit(x)?.kinds.includes('icon')) && !unmarked.map(textOf).join('').trim() && !named(n)) mark('icon-only-needs-name', n, `${n.tag} holds an icon and no text: give it aria-label`);
    },
    'needs-name': (n) => {
      if (named(n) || (attr(n, 'id') && labelled.has(attr(n, 'id')))) return;
      for (const a of ancestors(n)) {
        if (a.tag === 'label') return;
        if (kindsOf(a).includes('field') && controlsIn(a)[0] === n) return;
      }
      if (!fragment) mark('needs-name', n, `${n.tag} has no name: put it in a ui-field with a label, or give it aria-label or aria-labelledby (a placeholder or a title is not a name)`);
    },
    'needs-text': (n) => { if (!textOf(n).trim()) mark('needs-text', n, `${n.tag} has no text: write its text inside it`); },
    'field-needs-label': (n) => {
      const part = elementsOf(n).find((x) => attr(x, 'data-part') === 'label');
      if (!attr(n, 'label')?.trim() && !(part && textOf(part).trim())) mark('field-needs-label', n, `${n.tag} has no label: set label (with layout="hidden" to hide it), never a placeholder in its place`);
    },
    'field-one-control': (n) => { const cs = controlsIn(n); if (cs.length > 1) mark('field-one-control', n, `${n.tag} holds ${cs.length} controls (${cs.map((x) => x.tag).join(', ')}): a field names one; give each its own field`); },
    'nests-small-controls': (n) => {
      for (const x of elementsOf(n)) {
        const size = kit(x)?.props.find((p) => p.name === 'size' && p.type === 'enum' && p.values?.includes('sm'));
        if (size && attr(x, size.attribute || 'size') !== 'sm') mark('nests-small-controls', x, `${x.tag} inside ${n.tag} must be small: set size="sm"`, n.tag);
      }
    },
    'join-needs-joinable': (n) => { for (const x of elementsOf(n)) if (kit(x) && !kit(x).joinable) mark('join-needs-joinable', x, `${x.tag} cannot be joined: its stylesheet does not read --radius-start, so its corners stay round in ${n.tag}`, n.tag); },
  };

  const experimental = new Set();
  const elements = [];
  const collect = (node) => {
    for (const n of elementsOf(node)) {
      if (/^(block|shell)-/.test(n.tag)) { adv('layer-tag', n, `${n.tag} is a block or a shell: the validator does not look inside it`); continue; }
      elements.push(n);
      collect(n);
    }
  };
  collect(root);

  for (const n of elements) {
    const c = kit(n);
    if (n.tag.startsWith('ui-') && !c) { err('unknown-tag', n, `${n.tag} is not a kit component`); continue; }
    if (has(n, 'data-part') && !kit(n.parent)) {
      if (!upgraded || ![...ancestors(n)].some((a) => kit(a)?.children.some((ch) => ch.part === attr(n, 'data-part')))) adv('stray-part', n, `data-part="${attr(n, 'data-part')}" sits in <${n.parent.tag ?? 'the root'}>, which is not a kit element: a part is a direct child of its component`);
    }
    if (!c) continue;
    if (c.status === 'experimental' && !experimental.has(n.tag)) { experimental.add(n.tag); adv('experimental', n, `${n.tag} is experimental: its markup may change`); }
    // attributes
    for (const a of n.attrs) {
      const p = c.props.find((p) => p.attribute !== false && (p.attribute || kebab(p.name)) === a.name);
      if (!p) {
        if (!(GLOBAL.has(a.name) || a.name.startsWith('aria-') || a.name.startsWith('data-'))) err('unknown-attribute', n, a.name.startsWith('on') ? `${a.name}: an event handler attribute; add a listener in script` : `${a.name} is not a prop of ${n.tag} and not a global attribute`);
        continue;
      }
      if (p.type === 'enum' && !p.values.includes(a.value)) err('enum-value', n, `${a.name}="${a.value}" is not one of ${p.values.join(', ')}`);
      if (p.type === 'boolean' && a.value !== '' && a.value.toLowerCase() !== a.name) err('boolean-value', n, `${a.name}="${a.value}": a boolean is on when present; write ${a.name}, or leave it out for off`);
      if (p.type === 'number' && !(a.value.trim() !== '' && Number.isFinite(Number(a.value)))) err('number-value', n, `${a.name}="${a.value}" is not a number`);
    }
    for (const p of c.props) if (p.required && p.attribute !== false && !has(n, p.attribute || kebab(p.name))) err('missing-prop', n, `${n.tag} needs ${p.attribute || kebab(p.name)}`);
    // parts
    const kids = n.children.filter((x) => !blank(x));
    const seen = new Map();
    for (const x of elementsOf(n)) {
      if (!has(x, 'data-part')) continue;
      const part = attr(x, 'data-part'), decl = c.children.find((ch) => ch.part === part && part !== '');
      if (!decl) err('unknown-part', x, `data-part="${part}" is not a part of ${n.tag}${c.children.some((ch) => ch.part) ? ` (its parts: ${c.children.filter((ch) => ch.part).map((ch) => ch.part).join(', ')})` : ''}`);
      else if (seen.has(part)) err('part-twice', x, `${n.tag} has two data-part="${part}"`);
      seen.set(part, x);
      if (created(x) && decl?.by !== 'element') err('created-part', x, `${n.tag} created data-part="${part}", which its manifest does not declare by "element"`);
    }
    if (upgraded) for (const x of elementsOf(n)) if (has(x, 'data-created') && !has(x, 'data-part')) err('created-part', x, `${n.tag} created a <${x.tag}> that is no part`);
    // accepts, count, order
    const entries = [...c.children];
    if (!c.legacy && !entries.some((ch) => ch.part === '')) entries.push({ part: '', accepts: [] });
    for (const ch of entries) {
      if (!ch.accepts) continue;
      const holders = ch.part === '' ? [n] : elementsOf(n).filter((x) => attr(x, 'data-part') === ch.part);
      for (const h of holders) {
        const pool = h === n ? kids.filter((x) => !(x.type === 'element' && has(x, 'data-part'))) : h.children.filter((x) => !blank(x));
        const sig = h === n ? kids : pool;
        const hit = [];
        for (const x of pool) {
          if (x.type === 'element' && x.tag.startsWith('ui-') && !kit(x)) continue;
          if (x.type === 'element' && created(x)) continue;
          if (ch.accepts.some((t) => matches(x, t))) { hit.push(x); continue; }
          const where = ch.part === '' ? n.tag : `${n.tag}'s ${ch.part}`;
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
  // native controls: a page's own sits only in layout-only kit elements
  for (const n of elements) {
    if (!NATIVE_CONTROLS.has(n.tag) || flaggedWith(n, 'accepts')) continue;
    const parent = kit(n.parent);
    if (created(n) && parent?.children.some((ch) => ch.part === attr(n, 'data-part') && ch.by === 'element')) continue;
    const holder = [...ancestors(n)].find((a) => kit(a) && !layoutOnly(kindsOf(a)));
    if (holder) err('native-control', n, `a native <${n.tag}> inside ${holder.tag}: no kit control holds a native control (decision D22); a page's own sits only in layout-only elements`);
  }
  return { errors, advice };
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
  const fragment = args.includes('--fragment'), fresh = args.includes('--fresh');
  const file = args.filter((a) => !a.startsWith('--') || a === '-').at(-1);
  const { readFile } = await import('node:fs/promises');
  const usage = 'usage: npm run validate -- [--fragment] [--fresh] <file|->';
  if (!file) { console.log(usage); process.exit(2); }
  let markup, catalog;
  try {
    if (file === '-') { const chunks = []; for await (const c of process.stdin) chunks.push(c); markup = Buffer.concat(chunks).toString('utf8'); }
    else markup = await readFile(file, 'utf8');
  } catch (e) { console.log(`cannot read ${file}: ${e.message}`); process.exit(2); }
  try {
    if (fresh) catalog = await (await import('./lib.mjs')).catalog();
    else catalog = JSON.parse(await readFile(new URL('../kit/catalog.json', import.meta.url), 'utf8'));
  } catch (e) { console.log(`cannot read the catalog: ${e.message.split('\n')[0]}. Run npm run build, or pass --fresh to read the manifests.`); process.exit(2); }
  const result = validate(markup, catalog, { fragment });
  for (const line of report(result, catalog)) console.log(line);
  console.log(`(${fragment ? 'as a fragment' : 'as a document'}, ${fresh ? 'the manifests' : 'kit/catalog.json'})`);
  process.exit(result.errors.length ? 1 : 0);
}
