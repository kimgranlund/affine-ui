// Tests of renderProse (kit/core/prose.js), the chat plan's step 14 (L-363): the kit's first parser of untrusted text.
// A corpus of sources with the tree each must give, every prefix of each rendered as a stream, the hostile ones, the look against the pattern's hand-written
// markup, the time of a 1 MB source and of pathological ones, and five mutations of the source itself, each of which must turn a test red.
// The manifest's markup cannot be imported here (it is a .ts), so the example's text is copied below and held to the manifest by a fetch.
import { eq, test, mount, until, wait } from './harness.js';
import { renderProse } from '../core/prose.js';

for (const href of ['../patterns/code/code.css', '../patterns/table/table.css', '../patterns/prose/prose.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

// ---- our own walker: a tree as text, adjacent text nodes joined, attributes in name order, a newline shown as a return arrow ----
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '↵');
const VOID = new Set(['hr', 'br']);
function ser(node) {
  let out = '', text = '';
  for (const c of node.childNodes) {
    if (c.nodeType === 3) { text += c.data; continue; }
    out += esc(text); text = '';
    const attrs = [...c.attributes].sort((a, b) => (a.name < b.name ? -1 : 1)).map((a) => ` ${a.name}="${a.value}"`).join('');
    out += VOID.has(c.localName) ? `<${c.localName}${attrs}>` : `<${c.localName}${attrs}>${ser(c)}</${c.localName}>`;
  }
  return out + esc(text);
}
const ID = 'p';
const render = (source, options = {}, mod) => { const t = document.createElement('div'); t.className = 'prose'; (mod?.renderProse ?? renderProse)(t, source, { idPrefix: ID, ...options }); return t; };
const FIG = (lang, n, code) => `<figure class="code"${lang ? ` data-language="${lang}"` : ''}><figcaption data-part="bar"><span data-part="label" id="${ID}-code-${n}">${lang || 'Code'}</span><ui-button aria-label="Copy code" data-part="action" size="sm" variant="quiet"><ui-icon name="copy"></ui-icon>Copy</ui-button></figcaption><pre aria-labelledby="${ID}-code-${n}" data-part="pre" tabindex="0"><code>${code}</code></pre></figure>`;
const TBL = (label, head, rows) => `<div aria-label="Table: ${label}" data-part="scroll" role="region" tabindex="0"><table class="table"><thead><tr>${head}</tr></thead>${rows ? `<tbody>${rows}</tbody>` : ''}</table></div>`;
const EXT = ' rel="noopener noreferrer"';

/** [name, source, the tree it must give] */
const CORPUS = [
  ['a paragraph', 'Hello world', '<p>Hello world</p>'],
  ['two paragraphs', 'a\n\nb', '<p>a</p><p>b</p>'],
  ['a soft break stays a newline', 'a\nb', '<p>a↵b</p>'],
  ['a hard break of two spaces', 'a  \nb', '<p>a<br>b</p>'],
  ['a hard break of a backslash', 'a\\\nb', '<p>a<br>b</p>'],
  ['CRLF and a lone CR', 'a\r\nb\r\n\r\nc\rd', '<p>a↵b</p><p>c↵d</p>'],
  ['headings shift and stop at h6', '# T\n## U\n###### V', '<h3>T</h3><h4>U</h4><h6>V</h6>'],
  ['a heading with trailing hashes, and a name that ends in one', '# Title #\n\n# C#', '<h3>Title</h3><h3>C#</h3>'],
  ['a hash without a space is text', '#nope', '<p>#nope</p>'],
  ['emphasis', '*a* _b_', '<p><em>a</em> <em>b</em></p>'],
  ['strong', '**a** __b__', '<p><strong>a</strong> <strong>b</strong></p>'],
  ['strong inside emphasis', '***a***', '<p><em><strong>a</strong></em></p>'],
  ['an unclosed emphasis stays text', '*a **b', '<p>*a **b</p>'],
  ['an underscore inside a word is text', 'snake_case_name', '<p>snake_case_name</p>'],
  ['an escaped star', '\\*not em\\*', '<p>*not em*</p>'],
  ['inline code keeps its marks', '`a *b*` c', '<p><code>a *b*</code> c</p>'],
  ['a double-tick code span holds a tick', '`` a`b ``', '<p><code>a`b</code></p>'],
  ['an unmatched tick is text', 'a ` b', '<p>a ` b</p>'],
  ['a link', '[a](https://example.com/x)', `<p><a href="https://example.com/x"${EXT}>a</a></p>`],
  ['a mailto and a relative link', '[m](mailto:a@b.c) [r](/docs/a?x=1#h)', '<p><a href="mailto:a@b.c">m</a> <a href="/docs/a?x=1#h">r</a></p>'],
  ['a scheme-relative link is external', '[x](//example.com/a)', `<p><a href="//example.com/a"${EXT}>x</a></p>`],
  ['a backslash host is external', '[x](/\\\\evil.com)', `<p><a href="/\\evil.com"${EXT}>x</a></p>`],
  ['a link with brackets in its text', '[a [b] c](/u)', '<p><a href="/u">a [b] c</a></p>'],
  ['a link with emphasis in its text', '[*a*](/u)', '<p><a href="/u"><em>a</em></a></p>'],
  ['a link title is dropped', '[a](/u "t")', '<p><a href="/u">a</a></p>'],
  ['an image is a link with its alt', '![alt text](/img.png)', '<p><a href="/img.png">alt text</a></p>'],
  ['an image inside a link is its alt only (L-370)', '[![build](https://ci/badge.svg)](https://ci/run)', `<p><a href="https://ci/run"${EXT}>build</a></p>`],
  ['a link inside an image is text in it; an image opener outlives a link inside it (L-370)', '![a [b](u)](v)', '<p><a href="v">a b</a></p>'],
  ['an unordered list', '- a\n- b', '<ul><li>a</li><li>b</li></ul>'],
  ['an ordered list with a start', '3. a\n4. b', '<ol start="3"><li>a</li><li>b</li></ol>'],
  ['lists nested to 3', '- a\n  - b\n    - c', '<ul><li>a<ul><li>b<ul><li>c</li></ul></li></ul></li></ul>'],
  ['a fourth list is text in its item', '- a\n  - b\n    - c\n      - d', '<ul><li>a<ul><li>b<ul><li>c↵- d</li></ul></li></ul></li></ul>'],
  ['a fence inside a list', '- a\n\n  ```js\n  x\n  ```\n- b', `<ul><li>a${FIG('js', 0, 'x')}</li><li>b</li></ul>`],
  ['a different marker starts another list', '- a\n* b', '<ul><li>a</li></ul><ul><li>b</li></ul>'],
  ['a block quote', '> a\n> b\n>\n> c', '<blockquote><p>a↵b</p><p>c</p></blockquote>'],
  ['a nested quote', '> > a', '<blockquote><blockquote><p>a</p></blockquote></blockquote>'],
  ['fenced code with a language', '```js\nlet a = 1;\n  let b;\n```', FIG('js', 0, 'let a = 1;↵  let b;')],
  ['an open fence renders as it stands', '```\nx', FIG('', 0, 'x')],
  ['a tilde fence holds backticks', '~~~\n```\n~~~', FIG('', 0, '```')],
  ['two fences number their captions', '```a\n1\n```\n\n```b\n2\n```', FIG('a', 0, '1') + FIG('b', 1, '2')],
  ['a table with a figure column', '| a | b |\n|---|--:|\n| 1 | 2 |', TBL('a, b', '<th scope="col">a</th><th data-figure="" scope="col">b</th>', '<tr><td>1</td><td data-figure="">2</td></tr>')],
  ['a pipe in code is escaped', '| a | b |\n|---|---|\n| `x\\|y` | z |', TBL('a, b', '<th scope="col">a</th><th scope="col">b</th>', '<tr><td><code>x|y</code></td><td>z</td></tr>')],
  ['a short row is padded', 'a | b\n--|--\n1', TBL('a, b', '<th scope="col">a</th><th scope="col">b</th>', '<tr><td>1</td><td></td></tr>')],
  ['a table after a paragraph line', 'Here:\n| a |\n| - |', `<p>Here:</p>${TBL('a', '<th scope="col">a</th>', '')}`],
  ['a thematic rule', 'a\n\n---\n\nb\n\n***', '<p>a</p><hr><p>b</p><hr>'],
  ['a rule ends a paragraph', 'Foo\n---', '<p>Foo</p><hr>'],
  ['entities decode to text', '&lt;b&gt; &amp; &#65; &bogus;', '<p>&lt;b&gt; &amp; A &amp;bogus;</p>'],
  ['footnote, task list and maths are text', '- [ ] todo\n\n[^1]: note\n\n$x^2$', '<ul><li>[ ] todo</li></ul><p>[^1]: note</p><p>$x^2$</p>'],
  ['a NUL becomes the replacement character', 'a\0b', '<p>a�b</p>'],
  // hostile
  ['raw HTML is text', '<b>x</b> & <script>alert(1)</script>', '<p>&lt;b&gt;x&lt;/b&gt; &amp; &lt;script&gt;alert(1)&lt;/script&gt;</p>'],
  ['an img with onerror is text', '<img src=x onerror="window.__proseHit=1">', '<p>&lt;img src=x onerror="window.__proseHit=1"&gt;</p>'],
  ['a script in a heading is text', '# <script>window.__proseHit=1</script>', '<h3>&lt;script&gt;window.__proseHit=1&lt;/script&gt;</h3>'],
  ['markup in link text is text', '[<img src=x onerror=window.__proseHit=1>](/u)', '<p><a href="/u">&lt;img src=x onerror=window.__proseHit=1&gt;</a></p>'],
  ['a javascript link is its text', '[x](javascript:window.__proseHit=1)', '<p>x</p>'],
  ['a javascript link in capitals', '[x](JAVASCRIPT:window.__proseHit=1)', '<p>x</p>'],
  ['a data link is its text', '[x](data:text/html;base64,PHNjcmlwdD4=)', '<p>x</p>'],
  ['a vbscript link is its text', '[x](vbscript:msgbox(1))', '<p>x</p>'],
  ['a decimal entity scheme', '[x](&#106;avascript:window.__proseHit=1)', '<p>x</p>'],
  ['a hex entity scheme', '[x](&#x6A;avascript:window.__proseHit=1)', '<p>x</p>'],
  ['a tab in the scheme ends the link', '[x](java\tscript:window.__proseHit=1)', '<p>[x](java\tscript:window.__proseHit=1)</p>'],
  ['a tab in an angle destination', '[x](<java\tscript:window.__proseHit=1>)', '<p>x</p>'],
  ['a newline in an angle destination ends the link', '[x](<java\nscript:window.__proseHit=1>)', '<p>[x](&lt;java↵script:window.__proseHit=1&gt;)</p>'],
  ['an entity tab in the scheme', '[x](java&#9;script:window.__proseHit=1)', '<p>x</p>'],
  ['spaces before the scheme', '[x](  javascript:window.__proseHit=1)', '<p>x</p>'],
  ['a zero-width character in the scheme', '[x](java​script:window.__proseHit=1)', '<p>x</p>'],
  ['an autolink is text', '<javascript:window.__proseHit=1> and <https://example.com>', '<p>&lt;javascript:window.__proseHit=1&gt; and &lt;https://example.com&gt;</p>'],
  ['an image with a javascript address is its alt', '![alt](javascript:window.__proseHit=1)', '<p>alt</p>'],
  ['an empty address is not a link', '[x]()', '<p>x</p>'],
  // the address's reading: the case fold and the strip (L-367)
  ['a scheme in capitals is accepted', '[x](HTTP://EXAMPLE.COM)', `<p><a href="HTTP://EXAMPLE.COM"${EXT}>x</a></p>`],
  ['white space inside an accepted scheme is removed, as the browser reads it', '[x](<ht\ttp://example.com>)', `<p><a href="http://example.com"${EXT}>x</a></p>`],
  ['white space inside a scheme that is not accepted is refused', '[x](<java script:window.__proseHit=1>)', '<p>x</p>'],
  // a `!` that opens no image is text (L-367)
  ['an exclamation mark in a paragraph', 'Hello! world', '<p>Hello! world</p>'],
  ['a not-equal sign', 'a != b', '<p>a != b</p>'],
  ['an exclamation mark ends a heading', '# Great!', '<h3>Great!</h3>'],
  ['an exclamation mark before a newline and before a hard break', 'Wow!\nnext!  \nlast!', '<p>Wow!↵next!<br>last!</p>'],
  ['an exclamation mark beside an image, a bracket and itself', '!! ![a](/i.png)! ![b', '<p>!! <a href="/i.png">a</a>! ![b</p>'],
  ['an HTML comment shows as written', '<!-- c -->', '<p>&lt;!-- c --&gt;</p>'],
  ['an exclamation mark in a link text and in emphasis', '[hi!](/u) *wow!*', '<p><a href="/u">hi!</a> <em>wow!</em></p>'],
];

const TAGS = new Set(['p', 'h3', 'h4', 'h5', 'h6', 'hr', 'br', 'blockquote', 'ul', 'ol', 'li', 'em', 'strong', 'code', 'a', 'figure', 'figcaption', 'span', 'pre', 'div', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'ui-button', 'ui-icon']);
const ATTRS = new Set(['href', 'rel', 'start', 'class', 'data-language', 'data-part', 'data-figure', 'id', 'aria-labelledby', 'aria-label', 'tabindex', 'role', 'scope', 'variant', 'size', 'name']);
const OK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', location.protocol]);

/** What is wrong with a rendered tree, judged by the browser: an element, an attribute or an address outside the subset. */
function treeProblems(root) {
  const bad = [];
  for (const e of root.querySelectorAll('*')) {
    if (!TAGS.has(e.localName)) bad.push(`an element ${e.localName}`);
    for (const a of e.attributes) {
      if (!ATTRS.has(a.name) || /^on/i.test(a.name)) bad.push(`an attribute ${a.name} on ${e.localName}`);
      if (a.name === 'class' && !((e.localName === 'figure' && a.value === 'code') || (e.localName === 'table' && a.value === 'table'))) bad.push(`a class ${a.value}`);
    }
    if (e.localName === 'a') {
      if (e.parentElement?.closest('a')) bad.push('an a inside an a');
      const href = e.getAttribute('href');
      let protocol = '';
      try { protocol = new URL(href, document.baseURI).protocol; } catch { protocol = 'unparsable'; }
      if (!OK_PROTOCOLS.has(protocol)) bad.push(`an address ${href} that the browser reads as ${protocol}`);
    }
  }
  return bad;
}
const depthOf = (root) => { let max = 0; const stack = [[root, 0]]; while (stack.length) { const [n, d] = stack.pop(); if (d > max) max = d; for (const c of n.children) stack.push([c, d + 1]); } return max; };

await test('prose-render: the corpus, each source gives the tree it must (sources: ' + CORPUS.length + ')', async () => {
  const wrong = [];
  for (const [name, source, want] of CORPUS) {
    const got = ser(render(source));
    if (got !== want) wrong.push(`${name}:\n   want ${want}\n   got  ${got}`);
  }
  if (wrong.length) throw new Error(`${wrong.length} of ${CORPUS.length} differ:\n${wrong.join('\n')}`);
  eq(CORPUS.length >= 40, true, 'the corpus holds at least 40 sources');
});

/** Render every prefix of a source into one target, as a stream; report what breaks the contract. */
function streamProblems(source, mod) {
  const bad = [];
  const target = document.createElement('div');
  let prev = [];
  for (let n = 0; n <= source.length; n++) {
    const prefix = source.slice(0, n);
    (mod?.renderProse ?? renderProse)(target, prefix, { idPrefix: ID });
    const cur = [...target.children];
    bad.push(...treeProblems(target).map((p) => `at ${n}: ${p}`));
    const once = ser(render(prefix, {}, mod));
    if (ser(target) !== once) bad.push(`at ${n}: the stream differs from the one-shot render:\n   stream ${ser(target)}\n   once   ${once}`);
    // finished: every block but the last of the last call. The block before it may be rebuilt only when the new last line joined it (the next item of a list): the count then falls.
    const finished = cur.length < prev.length ? prev.length - 2 : prev.length - 1;
    for (let k = 0; k < finished; k++) if (cur[k] !== prev[k]) { bad.push(`at ${n}: finished block ${k} was rebuilt`); break; }
    prev = cur;
  }
  return bad;
}
await test('prose-render: every prefix of every source, as a stream: only the subset, a safe address, the one-shot tree, finished blocks kept', async () => {
  const bad = [];
  for (const [name, source] of CORPUS) bad.push(...streamProblems(source).map((p) => `${name}: ${p}`));
  if (bad.length) throw new Error(`${bad.length} problems; first: ${bad.slice(0, 3).join('\n')}`);
});

await test('prose-render: nothing a source carries runs: no script, no handler, no flag set, after every hostile source and its prefixes', async () => {
  window.__proseHit = 0;
  const host = document.createElement('div');
  document.body.append(host);
  try {
    for (const [, source] of CORPUS) for (let n = 0; n <= source.length; n += 1) { const t = render(source.slice(0, n)); host.append(t); }
    await wait(150);
    eq(window.__proseHit, 0, 'a payload ran');
    eq([host.querySelectorAll('script, img, iframe, object, embed, svg, style, link, meta').length, [...host.querySelectorAll('*')].filter((e) => [...e.attributes].some((a) => /^on/i.test(a.name))).length], [0, 0], 'no script, no image, no handler attribute');
  } finally { host.remove(); }
});

// ---- the options ----
await test('prose-render: headingLevel shifts the marks and stops at h6; an out-of-range one is the nearest the pattern styles', async () => {
  const src = '# a\n## b\n### c\n#### d\n##### e\n###### f';
  eq(ser(render(src)), '<h3>a</h3><h4>b</h4><h5>c</h5><h6>d</h6><h6>e</h6><h6>f</h6>', 'default 3');
  eq(ser(render(src, { headingLevel: 4 })), '<h4>a</h4><h5>b</h5><h6>c</h6><h6>d</h6><h6>e</h6><h6>f</h6>', '4');
  eq(ser(render('# a', { headingLevel: 1 })), '<h3>a</h3>', '1 is 3');
  eq(ser(render('# a', { headingLevel: 'x' })), '<h3>a</h3>', 'not a number is 3');
  eq(ser(render('# a', { headingLevel: 9 })), '<h6>a</h6>', '9 is 6');
});
await test('prose-render: highlight: a Node is appended, a string is text, a throw falls back to the plain code, the language is passed', async () => {
  const seen = [];
  const node = render('```js\nlet a;\n```', { highlight: (code, lang) => { seen.push([code, lang]); const s = document.createElement('span'); s.textContent = code; return s; } });
  eq(seen, [['let a;', 'js']], 'called with the text and the language');
  eq(node.querySelector('pre code').innerHTML.length > 0 && node.querySelector('pre code > span')?.textContent, 'let a;', 'a Node is appended');
  eq(ser(render('```\nx<b>\n```', { highlight: () => '<i>y</i>' })), FIG('', 0, '&lt;i&gt;y&lt;/i&gt;'), 'a string is text');
  eq(ser(render('```\nx\n```', { highlight: () => { throw new Error('no'); } })), FIG('', 0, 'x'), 'a throw is the plain code');
  eq(render('```\nx\n```', { highlight: () => 'only text' }).querySelector('pre code').textContent, 'only text', 'copy reads the text');
  eq(seen.length, 1, 'once');
});
await test('prose-render: the language in data-language is one safe word; the caption ids number the code blocks of a target under its prefix', async () => {
  eq(render('```a" onclick="x\n1\n```').querySelector('figure').getAttribute('data-language'), null, 'a word with a quote is not a language');
  eq(render('```c++ {x}\n1\n```').querySelector('figure').getAttribute('data-language'), 'c++', 'the first word');
  const a = document.createElement('div'), b = document.createElement('div');
  renderProse(a, '```\n1\n```'); renderProse(b, '```\n1\n```');
  const ids = [...a.querySelectorAll('[id]'), ...b.querySelectorAll('[id]')].map((e) => e.id);
  eq(new Set(ids).size, 2, 'two targets with no prefix get two prefixes');
  b.id = 'mine';
  const c = document.createElement('div'); c.id = 'mine2'; renderProse(c, '```\n1\n```\n\n- ```\n  2\n  ```');
  eq([...c.querySelectorAll('[id]')].map((e) => e.id), ['mine2-code-0', 'mine2-code-1'], 'a target\'s own id is the prefix, in document order');
  eq([...c.querySelectorAll('pre')].map((p) => p.getAttribute('aria-labelledby')), ['mine2-code-0', 'mine2-code-1'], 'each pre names its caption');
});

// ---- streaming ----
await test('prose-render: streaming keeps the finished blocks and rebuilds the rest; other options or a changed target rebuild all', async () => {
  const t = document.createElement('div');
  renderProse(t, 'one\n\ntwo\n\n```js\nlet', { idPrefix: ID });
  const a = [...t.children];
  renderProse(t, 'one\n\ntwo\n\n```js\nlet a = 1;\n```\n\nafter', { idPrefix: ID });
  const b = [...t.children];
  eq([b.length, b[0] === a[0], b[1] === a[1], b[2] === a[2]], [4, true, true, false], 'the open fence closed: the first two kept, the fence rebuilt');
  renderProse(t, 'one\n\ntwo\n\n```js\nlet a = 1;\n```\n\nafter more', { idPrefix: ID });
  const c = [...t.children];
  eq([c[0] === b[0], c[1] === b[1], c[2] === b[2], c[3] === b[3]], [true, true, true, false], 'only the last paragraph is rebuilt');
  renderProse(t, 'one\n\ntwo\n\n```js\nlet a = 1;\n```\n\nafter more', { idPrefix: ID });
  eq([...t.children].every((n, i) => n === c[i]), true, 'the same source rebuilds nothing');
  renderProse(t, 'one\n\ntwo\n\n```js\nlet a = 1;\n```\n\nafter more', { idPrefix: 'other' });
  eq([[...t.children][0] === c[0], t.querySelector('figure span').id], [false, 'other-code-0'], 'another prefix rebuilds all');
  t.append(document.createElement('hr'));
  renderProse(t, 'x', { idPrefix: 'other' });
  eq(ser(t), '<p>x</p>', 'a target that was changed from outside is rebuilt');
  renderProse(t, 'x\n\ny');
  renderProse(t, '');
  eq(t.childNodes.length, 0, 'an empty source empties it');
});
await test('prose-render: a block in the middle that changes rebuilds the blocks after it, so the caption numbers follow', async () => {
  const t = document.createElement('div');
  renderProse(t, '```\n1\n```\n\ntext\n\n```\n2\n```', { idPrefix: ID });
  renderProse(t, '```\n1\n```\n\n```\nnew\n```\n\ntext\n\n```\n2\n```', { idPrefix: ID });
  eq([...t.querySelectorAll('figure span')].map((s) => s.id), [`${ID}-code-0`, `${ID}-code-1`, `${ID}-code-2`], 'ids follow the document order');
  eq(ser(t), ser(render('```\n1\n```\n\n```\nnew\n```\n\ntext\n\n```\n2\n```')), 'the same as a one-shot');
});

// ---- Copy ----
await test('prose-render: the Copy button of a code block copies the code through copyCode, from one listener on the target', async () => {
  let got = null;
  const real = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  try {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { got = t; } } });
    const host = await mount('<div id="pr" class="prose"></div>');
    renderProse(host, '> ```js\n> let a = 1;\n> ```', { idPrefix: ID });
    host.querySelector('[data-part="action"]').click();
    await until(() => got !== null);
    eq(got, 'let a = 1;', 'the code text');
    got = null;
    host.querySelector('pre').click();
    await wait(50);
    eq(got, null, 'a click elsewhere copies nothing');
  } finally { if (real) Object.defineProperty(navigator, 'clipboard', real); else delete navigator.clipboard; }
});

// ---- the file itself ----
const FILE = await (await fetch(new URL('../core/prose.js', import.meta.url))).text();
await test('prose-render: the script names no API that parses markup from a string and writes no handler attribute', async () => {
  const forbidden = /\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bDOMParser\b|\bcreateContextualFragment\b|document\s*\.\s*write\b|\beval\s*\(|\bnew\s+Function\b|\bsrcdoc\b|\bsetHTML/;
  eq(FILE.match(forbidden)?.[0] ?? null, null, 'a forbidden name (comments count)');
  eq(FILE.match(/['"`]on[a-z]+['"`]|\.\s*on[a-z]+\s*=[^=]/)?.[0] ?? null, null, 'a handler attribute');
  const calls = [...FILE.matchAll(/\.setAttribute\(\s*([^,)]*)/g)].map((m) => m[1]);
  eq([calls, FILE.indexOf('ATTRIBUTES.has(name)') < FILE.indexOf('.setAttribute(')], [['name'], true], 'the one setAttribute takes a name its closed list holds');
  eq(FILE.match(/\bimport\s*\(|\bfetch\b|XMLHttpRequest/)?.[0] ?? null, null, 'no dynamic import or request');
  const sets = [...FILE.matchAll(/\.(?:setAttribute|appendChild|append|textContent|createElement|createTextNode)\b/g)].length;
  eq(sets > 10, true, 'the file writes only through these');
});

// ---- the look ----
const CODE = '<figure class="code" data-language="js"><figcaption data-part="bar"><span data-part="label" id="prose-code-label">JavaScript</span></figcaption><pre data-part="pre" tabindex="0" aria-labelledby="prose-code-label"><code>npm run check</code></pre></figure>';
const TABLE = '<div data-part="scroll" role="region" aria-label="Checks by engine" tabindex="0"><table class="table"><thead><tr><th scope="col">Engine</th><th scope="col" data-figure>Passes</th></tr></thead><tbody><tr><td>Chromium</td><td data-figure>2,983</td></tr><tr><td>Firefox</td><td data-figure>2,982</td></tr></tbody></table></div>';
const PIECES = ['<p>The build is <strong>green</strong>: every check passed, as <em>noted</em> in <a href="https://example.com/checks">the checks page</a>, and <code>npm run check</code> exits 0.</p><h3>What ran</h3><ul><li>Tokens<ul><li>Geometry</li><li>Colour</li></ul></li><li>Kit</li></ul><ol><li>Build</li><li>Check</li></ol><h4>Details</h4><blockquote><p>Nothing is rounded.</p></blockquote><h5>Command</h5>', '<h6>Results</h6>', '<hr><p>That is all.</p>'];
const HAND = `<div id="pr" class="prose">${PIECES[0]}${CODE}${PIECES[1]}${TABLE}${PIECES[2]}</div>`;
const MARKDOWN = `The build is **green**: every check passed, as *noted* in [the checks page](https://example.com/checks), and \`npm run check\` exits 0.

# What ran

- Tokens
  - Geometry
  - Colour
- Kit

1. Build
2. Check

## Details

> Nothing is rounded.

### Command

\`\`\`js
npm run check
\`\`\`

#### Results

| Engine | Passes |
|---|--:|
| Chromium | 2,983 |
| Firefox | 2,982 |

---

That is all.`;
await test('prose-render: the manifest\'s example is the hand-written markup these tests measure', async () => {
  const man = await (await fetch(new URL('../patterns/prose/prose.manifest.ts', import.meta.url))).text();
  for (const piece of [...PIECES, CODE, TABLE]) eq(man.includes(piece), true, `the manifest holds ${piece.slice(0, 40)}`);
});
for (const f of [10, 14, 22]) {
  await test(`prose-render: the rendered example lays out as the hand-written one: gaps, heights and starts of every block, and of the list's items (${f}px)`, async () => {
    const wrap = (inner) => `<div class="scope" style="font-size:${f}px"><div style="width:${40 * f}px">${inner}</div></div>`;
    const measure = async (inner) => {
      const pr = await mount(wrap(inner)).then((s) => s.querySelector('.prose'));
      const kids = [...pr.children], top = pr.getBoundingClientRect();
      const rows = kids.map((k) => { const r = k.getBoundingClientRect(); return [k.localName, r.top - top.top, r.height, r.left - top.left]; });
      const items = [...pr.querySelectorAll('li')].map((li) => { const r = li.getBoundingClientRect(); return [r.top - top.top, r.left - top.left, r.height]; });
      return { rows, items, h: top.height };
    };
    const hand = await measure(HAND);
    const host = document.createElement('div'); host.className = 'prose';
    renderProse(host, MARKDOWN, { idPrefix: 'prose-code' });
    const got = await measure(host.outerHTML.replace('class="prose"', 'id="pr" class="prose"'));
    const near = (a, b) => Math.abs(a - b) < 0.01;
    const bad = [];
    hand.rows.forEach((r, i) => { const g = got.rows[i]; if (!g || g[0] !== r[0] || !g.slice(1).every((v, k) => near(v, r[k + 1]))) bad.push(`block ${i} ${r.join(' ')} against ${g?.join(' ')}`); });
    if (hand.rows.length !== got.rows.length) bad.push(`${hand.rows.length} blocks against ${got.rows.length}`);
    hand.items.forEach((r, i) => { if (!got.items[i] || !r.every((v, k) => near(v, got.items[i][k]))) bad.push(`item ${i}`); });
    if (!near(hand.h, got.h)) bad.push(`height ${hand.h} against ${got.h}`);
    if (bad.length) throw new Error(bad.slice(0, 4).join('; '));
  });
}

// ---- time ----
const time = (fn) => { const t = performance.now(); fn(); return performance.now() - t; };
const median = (fn) => { fn(); const a = [time(fn), time(fn), time(fn)].sort((x, y) => x - y); return a[1]; };
const sized = (unit, n) => unit.repeat(Math.ceil(n / unit.length)).slice(0, n);
const PATHOLOGICAL = [
  ['stars', (n) => '*'.repeat(n)], ['openers', (n) => sized('*a ', n)], ['closers', (n) => sized('a* ', n)], ['both flanks', (n) => sized('a*b', n)],
  ['underscores', (n) => sized('_a_', n)], ['nested emphasis', (n) => '*'.repeat(n / 2) + 'a' + '*'.repeat(n / 2)], ['nested strong', (n) => '**'.repeat(n / 4) + 'a' + '**'.repeat(n / 4)],
  ['open brackets', (n) => '['.repeat(n)], ['close brackets', (n) => ']'.repeat(n)], ['link starts', (n) => sized('[a](', n)], ['nested brackets', (n) => '['.repeat(n / 2) + ']'.repeat(n / 2)], ['bracket then paren', (n) => '['.repeat(n / 2) + '](x)'.repeat(n / 8)],
  ['backticks', (n) => '`'.repeat(n)], ['tick runs of every length', (n) => { let s = ''; for (let k = 1; s.length < n; k++) s += '`'.repeat(k) + 'a '; return s; }], ['ticks and letters', (n) => sized('`a', n)],
  ['quotes', (n) => '>'.repeat(n)], ['quotes and spaces', (n) => '> '.repeat(n / 2)], ['quote lines', (n) => '>\n'.repeat(n / 2)], ['bullets', (n) => '- '.repeat(n / 2)], ['numbers', (n) => '1. '.repeat(n / 3)], ['indented items', (n) => sized(' - a\n', n)],
  ['hashes', (n) => '#'.repeat(n)], ['pipes', (n) => '|'.repeat(n)], ['table', (n) => sized('| a ', n / 2) + '\n' + sized('|-', n / 2) + '\n' + sized('| b ', n / 2)], ['rows', (n) => '| a |\n| - |\n' + sized('| b |\n', n)],
  ['backslashes', (n) => '\\'.repeat(n)], ['entities', (n) => sized('&#1;', n)], ['ampersands', (n) => '&'.repeat(n)], ['lines', (n) => sized('a\n', n)], ['fences', (n) => sized('```\n', n)], ['spaces', (n) => ' '.repeat(n) + 'a'], ['blank lines', (n) => '\n'.repeat(n) + 'a'],
  // the review's shapes (L-367): each was quadratic
  ['triple-star openers, then single closers', (n) => sized('***a ', n / 2) + sized('a* ', n / 2)],
  ['emphasis pairs past 12 deep', (n) => { const k = Math.floor(n / 12); return '*a _a '.repeat(k) + 'x' + ' a_ a*'.repeat(k); }],
  ['open brackets, then links', (n) => '['.repeat(n / 2) + sized('[a](u)', n / 2)],
  ['open images, then links', (n) => '!['.repeat(n / 4) + sized('[a](u)', n / 2)],
  ['emphasis pairs round a 12-deep run and open brackets', (n) => { const k = Math.floor(n / 24); return '*a _a '.repeat(k) + '*a _a '.repeat(6) + 'x' + ' a_ a*'.repeat(6) + '['.repeat(n / 2) + ' a_ a*'.repeat(k); }],
  ['links nested past 12', (n) => '['.repeat(n / 8) + 'a' + '](u)'.repeat(n / 8)],
];
for (const [name, make] of PATHOLOGICAL) {
  await test(`prose-render: pathological source, ${name}: ten times the input takes within thirty times the time`, async () => {
    const small = make(10000), big = make(100000);
    const t1 = median(() => renderProse(document.createElement('div'), small));
    const t10 = Math.min(time(() => renderProse(document.createElement('div'), big)), time(() => renderProse(document.createElement('div'), big)));
    console.log(`prose-render timing, ${name}: ${t1.toFixed(1)} ms at 10,000, ${t10.toFixed(1)} ms at 100,000`);
    if (t10 > 30 * Math.max(t1, 4) + 50 || t10 > 2500) throw new Error(`${t1.toFixed(1)}ms at 10,000 and ${t10.toFixed(1)}ms at 100,000`);
  });
}
await test('prose-render: a table\'s cells are at most twice the characters of its source, however wide the header and many the short rows', async () => {
  for (const n of [1000, 4000]) { // the old renderer made 312 million cells at 100,000: the bomb is sized so the test fails there and does not hang
    const source = '|a'.repeat(Math.floor(n / 8)) + '\n' + '|-'.repeat(Math.floor(n / 8)) + '\n' + 'x\n'.repeat(Math.floor(n / 4));
    const cells = render(source).querySelectorAll('th, td').length;
    if (cells > 2 * source.length) throw new Error(`${cells} cells from ${source.length} characters`);
  }
  eq(ser(render('a | b\n--|--\n1')), TBL('a, b', '<th scope="col">a</th><th scope="col">b</th>', '<tr><td>1</td><td></td></tr>'), 'a short row of an ordinary table is still padded');
});
await test('prose-render: every character of a link\'s text reaches the page, however deep the text nests', async () => {
  const deep = '*a _a '.repeat(6) + 'x' + ' a_ a*'.repeat(6);
  eq(render(`[${deep}](/u) tail`).textContent, render(`${deep} tail`).textContent, 'twelve nested emphases in a link');
  eq(render(`[${deep}](/u) tail`).textContent.includes('x'), true, 'the middle of the text');
});
await test('prose-render: nesting is bounded: the depth of the tree stays small for 5,000 marks', async () => {
  const cases = [['emphasis', '*'.repeat(5000) + 'a' + '*'.repeat(5000), 40], ['strong and emphasis', '***'.repeat(2000) + 'a' + '***'.repeat(2000), 40], ['quotes', '> '.repeat(5000) + 'a', 12], ['bullets', '- '.repeat(5000) + 'a', 12], ['links', '[a'.repeat(5000) + '](/u)'.repeat(5000), 40]];
  for (const [name, source, max] of cases) { const d = depthOf(render(source)); if (d > max) throw new Error(`${name}: depth ${d} over ${max}`); }
});
await test('prose-render: a 1 MB source renders in under 3 seconds', async () => {
  const unit = '# A heading\n\nA paragraph with **strong**, *em*, `code`, a [link](https://example.com/a?b=c) and some words to make a line, again and again.\n\n- one\n  - two\n- three\n\n> a quote\n\n```js\nlet a = 1;\n```\n\n| a | b |\n|---|--:|\n| 1 | 2 |\n\n';
  const source = unit.repeat(Math.ceil(1048576 / unit.length)).slice(0, 1048576);
  eq(source.length, 1048576, '1 MB');
  const ms = time(() => renderProse(document.createElement('div'), source));
  console.log(`prose-render timing: 1 MB in ${ms.toFixed(0)} ms`);
  if (ms > 3000) throw new Error(`${ms.toFixed(0)}ms`);
  const t = document.createElement('div');
  const half = source.slice(0, 524288);
  renderProse(t, half);
  const again = time(() => renderProse(t, half + 'x'));
  console.log(`prose-render timing: one more character on 0.5 MB in ${again.toFixed(0)} ms`);
  if (again > 3000) throw new Error(`a stream step took ${again.toFixed(0)}ms`);
});

// ---- the mutations: the source itself, changed, must turn a test red ----
const MUTANTS = [
  ['the scheme check removed', 'if (!SCHEMES.has(scheme)) return null;', '', 'address'],
  ['the text-only highlight path made a parse', "else if (typeof out === 'string') code.textContent = out;", "else if (typeof out === 'string') code.innerHTML = out;", 'highlight'],
  ['the prefix-stability rule removed', 'st.src[keep] === src[keep]', 'false', 'stream'],
  ['the scheme\'s case fold removed', '.toLowerCase()', '', 'corpus'],
  ['the white-space strip removed', "const url = decoded.replace(/[\\s\\p{Cc}\\p{Cf}]+/gu, '');", 'const url = decoded;', 'corpus'],
];
const HOSTILE_LINKS = ['javascript:window.__proseHit=1', 'JaVa\tScript:1', '&#106;avascript:1', 'data:text/html,x', 'vbscript:1'].map((u) => `[x](<${u}>)`).join('\n\n');
async function load(text) {
  const url = URL.createObjectURL(new Blob([text.replace("from './copy.js'", `from '${new URL('../core/copy.js', import.meta.url).href}'`)], { type: 'text/javascript' }));
  try { return await import(url); } finally { URL.revokeObjectURL(url); }
}
/** What each kind of proof finds in a build of the renderer: the address, the highlight and the stream. */
async function findings(mod) {
  window.__proseHit = 0;
  const out = { address: treeProblems(render(HOSTILE_LINKS, {}, mod)), highlight: [], stream: [], corpus: CORPUS.filter(([, source, want]) => ser(render(source, {}, mod)) !== want).map(([name]) => name) };
  const host = document.createElement('div'); document.body.append(host);
  try {
    const t = render('```js\nx\n```', { highlight: () => '<img src=x onerror="window.__proseHit=1">' }, mod);
    host.append(t);
    await wait(100);
    if (t.querySelector('code').children.length || window.__proseHit) out.highlight.push('a string highlight was parsed');
  } finally { host.remove(); }
  out.stream = streamProblems('para one\n\n# head\n\n- a\n- b\n\n```js\ncode\n```\n\nlast para', mod);
  return out;
}
await test('prose-render: the renderer as written has no finding, and each of five mutations of it has its own', async () => {
  const real = await findings(await load(FILE));
  eq([real.address, real.highlight, real.stream, real.corpus], [[], [], [], []], 'the renderer as written');
  const missed = [];
  for (const [name, from, to, kind] of MUTANTS) {
    if (!FILE.includes(from)) throw new Error(`the mutation "${name}" does not apply: the source has no ${from}`);
    const found = await findings(await load(FILE.replace(from, to)));
    if (!found[kind].length) missed.push(name);
  }
  eq(missed, [], 'a mutation no test noticed');
});
