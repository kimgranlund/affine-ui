// usage: node parity.mjs <worktree> [engine…] — validate.mjs's parse tree against each engine's <template> parse, on awkward input. Prints each form that differs, and the parse errors ours reports.
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const wt = process.argv[2];
const engines = process.argv.slice(3).length ? process.argv.slice(3) : ['chromium', 'firefox', 'webkit'];
const { parse, tree } = await import(pathToFileURL(join(wt, 'scripts/validate.mjs')).href);
const pw = createRequire(join(wt, 'package.json'))('playwright');
const forms = [
  ['comment', '<!-- a --><ui-button>x</ui-button><!---->'],
  ['empty comment <!-->', '<!--><ui-button>x</ui-button>'],
  ['comment with -- inside', '<!-- a -- b --><p>x</p>'],
  ['bogus comment <?x?>', '<?xml version="1.0"?><p>x</p>'],
  ['bogus end tag </ x>', '<p>x</ x></p>'],
  ['upper-case', '<UI-BUTTON VARIANT="Primary" ARIA-LABEL=X>Save</UI-BUTTON>'],
  ['unquoted with slash', '<a href=/x/y>l</a><ui-button variant=primary/>x</ui-button>'],
  ['unquoted before self-close', '<img src=a.png/><br/>'],
  ['bare attrs and space around =', '<ui-button  disabled   variant = "primary"\n\ttype=\'submit\'>x</ui-button>'],
  ['attr with no space after quote', '<ui-button variant="primary"disabled>x</ui-button>'],
  ['void elements', '<img src="a"><hr><input name=a><wbr><br><source>'],
  ['void with end tag </br>', 'a</br>b'],
  ['entities', '<p title="a &amp; b &lt; &quot;c&quot; &#65;&#x42; &nbsp;">&amp;&lt;&gt;&quot;&apos;&nbsp;&#169;</p>'],
  ['named entities beyond the five', '<p>&copy; &mdash; &rarr; &hellip; &eacute;</p>'],
  ['&amp with no semicolon', '<p title="a&ampb &amp c">R&ampD &amp x &lt 3</p>'],
  ['bare & and unknown entity', '<p>a & b &foo; &#; &#x;</p>'],
  ['> in quotes', '<ui-button aria-label="a > b" title=\'c > d\'>x</ui-button>'],
  ['< in text', '<p>a < b <3 a<b</p>'],
  ['text between elements', 'one <b>two</b> three\n<i>four</i>\n'],
  ['unclosed tag', '<ui-button>Save'],
  ['unclosed nested', '<div><span>a</div>b'],
  ['stray end tag', 'a</div>b</span>c'],
  ['unclosed p, li', '<ul><li>a<li>b</ul><p>x<p>y'],
  ['p closed by div/ul/h2', '<p>a<div>b</div><p>c<ul><li>d</li></ul><p>e<h2>f</h2>'],
  ['p in button scope', '<p>a<button><div>b</div></button>c</p>'],
  ['</p> alone', 'a</p>b'],
  ['dd dt option optgroup', '<dl><dt>a<dd>b<dt>c</dl><select><option>a<option>b</select>'],
  ['nested a', '<a href=1>x<a href=2>y</a></a>'],
  ['nested button', '<button>a<button>b</button></button>'],
  ['formatting misnest', '<b>a<i>b</b>c</i>'],
  ['heading in heading', '<h1>a<h2>b</h2></h1>'],
  ['template', '<template><ui-button>x</ui-button></template><p>after</p>'],
  ['svg self-closed path', '<ui-icon><svg viewBox="0 0 256 256" preserveAspectRatio="none"><path d="M0 0"/><circle cx="1" cy="1" r="1"/></svg></ui-icon>'],
  ['svg closed path', '<svg viewBox="0 0 1 1"><path d="M0 0"></path></svg>'],
  ['svg linearGradient', '<svg><defs><linearGradient id="g"></linearGradient></defs></svg>'],
  ['math', '<math><mi>x</mi></math>'],
  ['self-closed div and custom', '<div/>a<ui-icon name="x"/>b'],
  ['script and style', '<style>a > b { color: red }</style><script>if (a < b && c) { x = "</p>"; }</script><p>x</p>'],
  ['textarea and title', '<textarea>\n<b>x</b> &amp;</textarea><title><i>&lt;</i></title>'],
  ['pre leading newline', '<pre>\nx</pre><pre>\n\ny</pre>'],
  ['listing/textarea newline', '<textarea>\n\nx</textarea>'],
  ['table', '<table><tr><td>a</td></tr></table>'],
  ['doctype', '<!DOCTYPE html><p>x</p>'],
  ['html head body', '<html><head><title>t</title></head><body class="a"><p>x</p></body></html>'],
  ['duplicate attr', '<ui-button variant="a" VARIANT="b" variant="c">x</ui-button>'],
  ['attr name oddities', '<p =a "b" c=">x</p><p a=b=c d="">y</p>'],
  ['newline in attr, CRLF', '<p title="a\r\nb">x\r\ny\rz</p>'],
  ['null and tabs', '<p\tclass=a\n>x</p>'],
  ['end tag with attrs', '<p>x</p class="a"><div>y</div/>'],
  ['unclosed attr quote', '<p title="a>x</p>'],
  ['unclosed start tag', '<p>a</p><ui-button variant="primary"'],
  ['eof in comment', '<p>a</p><!-- b'],
  ['cdata', '<p><![CDATA[x]]></p>'],
  ['noscript iframe xmp plaintext', '<iframe><b>x</b></iframe><noscript><b>y</b></noscript>'],
  ['form in form, label', '<form><form><input></form></form><label>a<label>b</label></label>'],
  ['li closes li in different lists', '<ul><li>a<ul><li>b</ul><li>c</ul>'],
  ['image tag', '<image src="a">'],
  ['numeric entity edge', '<p>&#0;&#128;&#xD800;&#x110000;&#38;</p>'],
  ['entity in unquoted attr', '<a href=?a=1&amp;b=2&copy=3>x</a>'],
];
const mine = forms.map(([, m]) => { try { const r = parse(m); return { t: tree(r.nodes), e: r.errors.map((e) => e.message) }; } catch (e) { return { t: `THREW ${e.message}`, e: [] }; } });
for (const name of engines) {
  let browser;
  try { browser = await pw[name].launch(); } catch (e) { console.log(`${name}: cannot launch: ${e.message.split('\n')[0]}`); continue; }
  const page = await browser.newPage();
  const theirs = await page.evaluate((markups) => markups.map((markup) => {
    const t = document.createElement('template');
    t.innerHTML = markup;
    const treeOf = (nodes) => [...nodes].flatMap((n) => (n.nodeType === 1 ? [[n.localName, [...n.attributes].map((a) => [a.name, a.value]), treeOf(n.childNodes)]] : n.nodeType === 3 ? [n.data] : n.nodeType === 8 ? [{ comment: n.data }] : []));
    return treeOf(t.content.childNodes);
  }), forms.map(([, m]) => m));
  await browser.close();
  let same = 0;
  forms.forEach(([what, markup], i) => {
    if (JSON.stringify(mine[i].t) === JSON.stringify(theirs[i])) { same++; if (name === engines[0] && mine[i].e.length) console.log(`  same tree, ours reports parse: ${what}: ${mine[i].e.join(' | ')}`); return; }
    console.log(`${name} DIFFERS: ${what}${mine[i].e.length ? `  [ours reports parse: ${mine[i].e.length}]` : '  [OURS REPORTS NO PARSE ERROR]'}\n    markup  ${JSON.stringify(markup)}\n    ours    ${JSON.stringify(mine[i].t)}\n    browser ${JSON.stringify(theirs[i])}`);
  });
  console.log(`${name}: ${same} of ${forms.length} the same`);
}
