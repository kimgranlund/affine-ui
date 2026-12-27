// Tests of the prose pattern (kit/patterns/prose), the chat plan's step 9 (L-355).
// A test loads its own CSS: kit/test/index.html links components only. The container is always wider than the content where a rule's width matters.
import { color, drive, eq, test, mount, pageSheets, ringCuts, ringOf } from './harness.js';

for (const href of ['../patterns/code/code.css', '../patterns/table/table.css', '../patterns/prose/prose.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

// one word with no slash or hyphen in it: Firefox breaks a line after a slash, so an address with slashes wraps there without the rule
const WORD = 'https:example.com' + 'a1b2c3d4e5'.repeat(12);
const SENTENCE = 'The build is green and every check passed in three engines.';
const table = (cols = 3, wide = false) => `<div id="sc" data-part="scroll" role="region" aria-label="Checks" tabindex="0"><table id="tb" class="table"><thead><tr>${Array.from({ length: cols }, (_, i) => `<th scope="col">Column ${i}</th>`).join('')}</tr></thead><tbody><tr>${Array.from({ length: cols }, (_, i) => `<td>${wide ? 'Unbreakable' + 'Word'.repeat(4) + i : 'v' + i}</td>`).join('')}</tr></tbody></table></div>`;
const code = '<figure id="fg" class="code" data-language="js"><figcaption data-part="bar"><span data-part="label" id="cl">JS</span></figcaption><pre data-part="pre" tabindex="0" aria-labelledby="cl"><code>npm run check</code></pre></figure>';
/** One block per id, in order: a paragraph, h3, a paragraph, a list with a nested one, an ordered list, h4, a quote, h5, a code block, h6, a table, a rule, a last paragraph. */
const doc = ({ first = '<p id="p1">' + SENTENCE + '</p>', tail = '<p id="p9">The last paragraph.</p>', tbl = table(), attrs = '' } = {}) =>
  `<div id="pr" class="prose" ${attrs}>${first}<h3 id="h3">A heading</h3><p id="p2">After a heading.</p><ul id="ul"><li id="l1">One<ul id="nu"><li id="n1">Nested</li><li id="n2">Nested two</li></ul></li><li id="l2">Two</li></ul><ol id="ol"><li id="o1">First</li><li id="o2">Second</li></ol><h4 id="h4">A sub heading</h4><blockquote id="bq"><p id="q1">Nothing is rounded.</p><p id="q2">Not once.</p></blockquote><h5 id="h5">Five</h5>${code}<h6 id="h6">Six</h6>${tbl}<hr id="hr">${tail}</div>`;
const markup = (f, inner, { width = 1200, dir = 'ltr' } = {}) => `<div class="scope" dir="${dir}" style="font-size:${f}px"><div id="w" style="width:${width}px">${inner}</div></div>`;
const $ = (id) => document.getElementById(id);
const R = (id) => $(id).getBoundingClientRect();
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const scopeOf = () => $('w').parentElement;
const T = (name) => token(scopeOf(), name);
const textLeft = (el) => { const r = document.createRange(); r.setStart(el.firstChild, 0); r.setEnd(el.firstChild, 1); return r.getBoundingClientRect().left; };

for (const f of [10, 14, 22]) {
  await test(`pattern-prose: geometry at 10, 14 and 22px (${f}px): blocks are a group gap apart, a heading has the section gap above and the group gap below, the ends are flush`, async () => {
    await mount(markup(f, doc()));
    const gap = T('--levels-group-gap'), section = T('--levels-section-gap'), item = T('--control-margin');
    const order = ['p1', 'h3', 'p2', 'ul', 'ol', 'h4', 'bq', 'h5', 'fg', 'h6', 'sc', 'hr', 'p9'];
    const headings = new Set(['h3', 'h4', 'h5', 'h6']);
    near(R('p1').top, R('pr').top, 'the first child starts at the container');
    near(R('p9').bottom, R('pr').bottom, 'the last child ends at the container');
    for (let i = 1; i < order.length; i++) {
      const a = R(order[i - 1]), b = R(order[i]), want = headings.has(order[i]) ? section : gap;
      near(b.top - a.bottom, want, `${order[i - 1]} to ${order[i]}`);
    }
    near(R('l2').top - R('l1').bottom, item, 'list items are a margin apart');
    // The item's text is one line, as tall as that line is laid out here: --type-line-body in Chromium and WebKit, and a pixel more in Firefox with some fonts (a Linux machine's, L-397, D196), so
    // it is read from a lone item of the same text and size, not assumed. Where the engine lays the line out at the token, the two agree and the assertion is as before.
    const probe = document.createElement('div'); probe.className = 'prose'; probe.innerHTML = '<ul><li>One</li></ul>'; $('w').append(probe);
    const line = probe.querySelector('li').getBoundingClientRect().height; probe.remove();
    if (Math.abs(line - T('--type-line-body')) > 0.01 && !(/Firefox/.test(navigator.userAgent) && !/Mac/.test(navigator.platform))) throw new Error(`a one-line item is ${line} tall, not the line height ${T('--type-line-body')}`);
    near(R('nu').top - (R('l1').top + line), item, 'a nested list is a margin under its item\'s text');
    near(R('hr').height, T('--control-border'), 'a rule is one border tall');
    near(R('q2').top - R('q1').bottom, gap, 'blocks inside a quote are a group gap apart');
    near(R('q1').top, R('bq').top, 'a quote\'s first child is flush'); near(R('q2').bottom, R('bq').bottom, 'and its last');
    near(R('fg').left, R('pr').left, 'a code block is at the start'); near(R('sc').left, R('pr').left, 'a table part is at the start');
    for (const id of ['p1', 'p2', 'p9']) near(R(id).height, T('--type-line-body'), `${id} is one body line`);
  });
  await test(`pattern-prose: the roles of the headings and the line of each (${f}px)`, async () => {
    await mount(markup(f, doc()));
    const lead = T('--type-leading'), cs = (id) => getComputedStyle($(id));
    near(parseFloat(cs('h3').fontSize), T('--type-title'), 'h3 is the title size');
    for (const id of ['h4', 'h5']) near(parseFloat(cs(id).fontSize), T('--type-body'), `${id} is the body size`);
    near(parseFloat(cs('h6').fontSize), T('--type-label'), 'h6 is the label size');
    near(R('h3').height, T('--type-title') + lead, 'h3 is its size plus the leading');
    near(R('h4').height, T('--type-line-body'), 'h4 is a body line');
    near(R('h6').height, T('--type-label') + lead, 'h6 is its size plus the leading');
    // The six ranks (D247): a step is the title less the body; the element's own number, or the mark's where a renderer moved it, gives the same look; and no two ranks look alike.
    const body = T('--type-body'), step = T('--type-title') - body, sizes = [body + 3 * step, body + 2 * step, body + step, body, body, T('--type-label')];
    const look = (e) => { const s = getComputedStyle(e); return [s.fontSize, s.lineHeight, s.color, s.fontWeight, s.marginTop].join(' '); };
    const ranks = (html) => { const d = document.createElement('div'); d.className = 'prose'; d.innerHTML = '<p>a</p>' + html; $('w').append(d); return [...d.querySelectorAll('h1,h2,h3,h4,h5,h6')]; };
    const own = ranks([1, 2, 3, 4, 5, 6].map((n) => `<h${n}>Rank <code>x</code></h${n}>`).join('')), moved = ranks([1, 2, 3, 4, 5, 6].map((n) => `<h${Math.min(6, n + 2)} data-heading="${n}">Rank <code>x</code></h${Math.min(6, n + 2)}>`).join(''));
    own.forEach((h, i) => {
      const s = getComputedStyle(h);
      near(parseFloat(s.fontSize), sizes[i], `rank ${i + 1}'s size`);
      near(h.getBoundingClientRect().height, sizes[i] + lead, `rank ${i + 1} is one line of its size plus the leading, code and all`);
      near(parseFloat(s.marginTop), T('--levels-section-gap'), `rank ${i + 1} has the section gap above`);
      eq([s.fontWeight, s.color === color(i < 4 ? 'var(--color-strong)' : 'var(--color-muted)')], ['600', true], `rank ${i + 1}'s weight and colour`);
      if (i < 3) near(parseFloat(getComputedStyle(h.querySelector('code')).fontSize), sizes[i] - body + T('--type-label'), `code in rank ${i + 1} is as much under it as under the body`);
    });
    eq(moved.map(look), own.map(look), 'a heading moved down the outline keeps the look of its mark');
    eq(new Set(own.map(look)).size, 6, 'the six ranks differ');
  });
  await test(`pattern-prose: a list's text starts at the slot, a nested list one more, and a quote's at the text edge (${f}px)`, async () => {
    await mount(markup(f, doc()));
    const slot = T('--control-slot'), left = R('pr').left;
    near(R('l1').left, left + slot, 'a list item starts one slot in');
    near(textLeft($('l1')), left + slot, 'the text of a list item starts there');
    near(R('n1').left, left + 2 * slot, 'a nested list is one slot more');
    near(textLeft($('n1')), left + 2 * slot, 'the nested text');
    near(R('o1').left, left + slot, 'an ordered list too');
    near(textLeft($('q1')), left + T('--control-text-edge'), 'a quote\'s text starts at the text edge');
    near(parseFloat(getComputedStyle($('bq')).borderLeftWidth), T('--control-border'), 'with a rule of one border');
    eq(getComputedStyle($('bq')).color === color('var(--color-muted)'), true, 'a quote is muted');
    near(R('bq').height, R('q1').height + R('q2').height + T('--levels-group-gap'), 'a quote is its blocks and their gap');
    eq(getComputedStyle($('ul')).listStyleType !== 'none' && getComputedStyle($('ul')).listStylePosition, 'outside', 'a bullet hangs outside the text');
    await mount(markup(f, doc(), { dir: 'rtl' }));
    near(R('pr').right - R('l1').right, T('--control-slot'), 'under rtl the list indents from the right');
    near(R('pr').right - R('bq').right, 0, 'a quote is at the right'); near(parseFloat(getComputedStyle($('bq')).borderRightWidth), T('--control-border'), 'its rule is on the right');
  });
  await test(`pattern-prose: a block after an item's text is an item gap under it, a table in an item or a quote scrolls, a task's mark takes the marker's room (${f}px)`, async () => {
    const item = (inner) => `<li>Text${inner}</li>`, lone = '<li id="lone">Text</li>';
    for (const dir of ['ltr', 'rtl']) {
      await mount(markup(f, `<div id="pr" class="prose"><ul>${lone}${item(code)}${item('<blockquote>Quote</blockquote>')}${item(table(12, true))}</ul><blockquote>${table(12, true).replace(/ id="[^"]*"/g, '')}</blockquote><ul><li id="t1" data-task="done"><ui-icon id="mk" data-part="task" name="check-square" aria-label="Done"></ui-icon>Done <em>so</em></li></ul></div>`, { width: 24 * f, dir }));
      const line = R('lone').height, gap = T('--control-margin');
      for (const li of $('pr').querySelectorAll('ul > li:not([id])')) near(li.firstElementChild.getBoundingClientRect().top - li.getBoundingClientRect().top - line, gap, `${dir}: ${li.firstElementChild.localName} under an item's text`);
      const parts = [...$('pr').querySelectorAll('[data-part="scroll"]')];
      eq([parts.length, parts.every((p) => getComputedStyle(p).overflowX === 'auto' && p.scrollWidth > p.clientWidth + 1 && p.getBoundingClientRect().width <= p.parentElement.getBoundingClientRect().width + 0.01), $('pr').scrollWidth <= $('pr').clientWidth + 0.01], [2, true, true], `${dir}: both tables scroll in their part`);
      near(R('t1').height, line, `${dir}: a task item is one line`);
      near(dir === 'rtl' ? R('mk').left - R('t1').right : R('t1').left - R('mk').right, 0, `${dir}: the mark ends where the text starts`);
      near(R('mk').width, T('--control-slot'), `${dir}: and is a slot wide, the marker's room`);
      eq([Math.abs((R('mk').top + R('mk').bottom) / 2 - (R('t1').top + R('t1').bottom) / 2) <= 1, getComputedStyle($('t1')).listStyleType], [true, 'none'], `${dir}: it is centred on the line, with no bullet`);
    }
  });
  await test(`pattern-prose: a long address wraps inside the prose, a wide table scrolls in its part and the prose does not widen (${f}px)`, async () => {
    const width = 24 * f;
    await mount(markup(f, doc({ first: `<p id="p1">${WORD}</p>`, tbl: table(12, true) }), { width }));
    const pr = $('pr');
    eq([R('pr').width <= width + 0.01, pr.scrollWidth <= pr.clientWidth + 0.01, R('p1').height > 2 * f], [true, true, true], 'the address wraps in a prose no wider than its container');
    eq([$('sc').scrollWidth > $('sc').clientWidth + 1, R('sc').width <= R('pr').width + 0.01, $('w').scrollWidth <= $('w').clientWidth + 0.01], [true, true, true], 'the table scrolls inside its part');
    eq([getComputedStyle($('sc')).overflowX, $('sc').tabIndex], ['auto', 0], 'the part scrolls and is a tab stop');
    // a flex item that shrinks to its content: the way a turn's body holds it
    await mount(markup(f, `<div id="col" style="display:flex;flex-direction:column;align-items:flex-start;max-inline-size:100%">${doc({ first: `<p id="p1">${WORD}</p>`, tbl: table(12, true) })}</div>`, { width }));
    eq([R('pr').width <= width + 0.01, $('sc').scrollWidth > $('sc').clientWidth + 1, $('w').scrollWidth <= $('w').clientWidth + 0.01], [true, true, true], 'held by a column that shrinks to its content, it still does not widen');
    await mount(markup(f, `<div id="col" style="display:flex;flex-direction:column;align-items:flex-start">${doc({ first: '<p id="p1">Short</p>', tbl: table(2), tail: '<p id="p9">Short</p>' })}</div>`));
    near(R('sc').width, R('pr').width, 'a small table fills the prose, which is as wide as its widest block');
  });
  await test(`pattern-prose: inline code is mono on a quiet ground and costs no line height, and a link has the link colour and a whole ring (${f}px)`, async () => {
    await mount(markup(f, doc({ first: '<p id="p1">Run <code id="c1">npm run check</code> now, and <strong id="st">this</strong> and <em id="em">that</em>, see <a id="a1" href="#x">the page</a>.</p>' })));
    near(R('p1').height, T('--type-line-body'), 'a line with code, strong, em and a link is one line');
    const c = getComputedStyle($('c1'));
    const probe = document.createElement('i'); probe.style.fontFamily = 'var(--font-mono, ui-monospace, Menlo, monospace)'; scopeOf().append(probe); const mono = getComputedStyle(probe).fontFamily; probe.remove();
    eq([c.fontFamily === mono, c.backgroundColor === color('var(--color-neutral-a2)'), c.whiteSpace], [true, true, 'normal'], 'code on neutral alpha 2 (D170)');
    for (const scheme of ['light', 'dark']) {
      scopeOf().style.colorScheme = scheme;
      const probe2 = document.createElement('i'); probe2.style.background = 'var(--color-neutral-a2)'; probe2.style.color = 'var(--color-under-1)'; scopeOf().append(probe2);
      const a2 = getComputedStyle(probe2).backgroundColor, under = getComputedStyle(probe2).color; probe2.remove();
      const cc = getComputedStyle($('c1')), ground = getComputedStyle($('pr')).backgroundColor;
      eq([cc.backgroundColor === a2, cc.backgroundColor !== under, cc.backgroundColor !== ground, cc.color !== a2], [true, true, true, true], `${scheme}: inline code is on neutral alpha 2, which is neither the page ground (--color-under-1) nor the prose's, and its text differs from it`);
    }
    scopeOf().style.colorScheme = '';
    near(parseFloat(c.fontSize), T('--type-label'), 'inline code is the label size');
    near(parseFloat(c.paddingLeft), T('--control-inset'), 'padded by the inset');
    eq(getComputedStyle($('c1')).fontFamily !== getComputedStyle($('p1')).fontFamily, true, 'its face is not the paragraph\'s');
    await mount(markup(f, doc()));
    const fc = getComputedStyle(document.querySelector('#fg code')), fcp = parseFloat(fc.paddingLeft);
    eq([fc.backgroundColor, fcp, fc.borderTopLeftRadius], ['rgba(0, 0, 0, 0)', 0, '0px'], 'the code in a code block is not styled as inline code');
    await mount(markup(f, doc({ first: '<p id="p1">Run <code id="c1">npm run check</code> now, and <strong id="st">this</strong> and <em id="em">that</em>, see <a id="a1" href="#x">the page</a>.</p>' })));
    eq([getComputedStyle($('st')).fontWeight, getComputedStyle($('em')).fontStyle], ['600', 'italic'], 'strong and em');
    const a = getComputedStyle($('a1'));
    eq([a.color === color('var(--color-link)'), a.textDecorationLine], [true, 'underline'], 'a link is the link colour and underlined');
    $('a1').focus({ focusVisible: true });
    await drive([{ press: 'Tab' }]);
    $('a1').focus();
    eq(ringOf($('a1')) !== null, true, 'a ring is drawn');
    eq(ringCuts($('a1')), [], 'and no ancestor cuts it');
    { const want = document.createElement('i'); want.style.outline = 'var(--color-focus-ring)'; scopeOf().append(want); const w = getComputedStyle(want), g = getComputedStyle($('a1')); eq([g.outlineStyle, g.outlineWidth, g.outlineColor], [w.outlineStyle, w.outlineWidth, w.outlineColor], 'the kit\'s focus ring'); want.remove(); }
    // a word of code that fits the next line moves whole
    await mount(markup(f, doc({ first: `<p id="p1">${'word '.repeat(5)}<code id="c1">fits_on_the_next_line</code></p>` }), { width: 15 * f }));
    const rects = [...$('c1').getClientRects()];
    eq(rects.length, 1, 'code that fits a line alone is not broken');
    await mount(markup(f, doc({ first: `<p id="p1"><code id="c1">${WORD}</code></p>` }), { width: 15 * f }));
    eq([$('c1').getClientRects().length > 1, $('pr').scrollWidth <= $('pr').clientWidth + 0.01], [true, true], 'code wider than a line breaks inside the prose');
  });
  await test(`pattern-prose: the scroll part is a tab stop with a whole ring on its edge, and a code block keeps its own look (${f}px)`, async () => {
    await mount(markup(f, doc({ tbl: table(12, true) }), { width: 24 * f }));
    $('sc').focus({ focusVisible: true });
    await drive([{ press: 'Tab' }]);
    $('sc').focus();
    const ringStyle = (el) => { const s = getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.outlineOffset]; };
    const want = document.createElement('i'); want.style.outline = 'var(--color-focus-ring)'; want.style.outlineOffset = '0px'; scopeOf().append(want); const wantRing = ringStyle(want); want.remove();
    eq(ringOf($('sc')) !== null, true, 'the part has a ring');
    eq(ringStyle($('sc')), wantRing, 'the kit\'s focus ring, on the edge');
    eq(ringCuts($('sc')), [], 'which no ancestor cuts');
    near(parseFloat(getComputedStyle($('fg')).borderTopLeftRadius), T('--radius-surface'), 'a code block keeps its own radius');
    near(parseFloat(getComputedStyle($('fg')).marginLeft), 0, 'with no margin at its sides');
  });
}

await test('pattern-prose: a hidden root or part is display none with no height', async () => {
  await mount(markup(14, doc({ attrs: 'hidden' })));
  eq([getComputedStyle($('pr')).display, R('pr').height], ['none', 0], 'hidden root');
  await mount(markup(14, doc()));
  $('sc').hidden = true;
  eq([getComputedStyle($('sc')).display, R('sc').height], ['none', 0], 'hidden part');
});

await test('pattern-prose: a public property set on an ancestor reaches it', async () => {
  await mount(`<div class="scope" style="font-size:14px;--pattern-prose-gap:30px;--pattern-prose-list-indent:50px"><div id="w" style="width:900px">${doc()}</div></div>`);
  near(R('h3').top - R('p1').bottom, T('--levels-section-gap'), 'the section gap is its own');
  near(R('ul').top - R('p2').bottom, 30, 'gap'); near(R('l1').left - R('pr').left, 50, 'indent');
  const ranks = [1, 2, 3, 4, 5, 6].map((n) => `<h${n}>H <code>c</code></h${n}><h${Math.min(6, n + 2)} data-heading="${n}">H</h${Math.min(6, n + 2)}>`).join('');
  await mount(`<div class="scope" style="font-size:14px;--pattern-prose-gap:30px;--pattern-prose-item-gap:20px"><div id="pr" class="prose"><blockquote><p>a</p>${ranks}</blockquote><ul><li><p>a</p>${ranks}</li></ul></div></div>`);
  eq(['blockquote', 'li'].map((p) => [...$('pr').querySelectorAll(`${p} > :is(h1, h2, h3, h4, h5, h6)`)].map((h) => getComputedStyle(h).marginTop)), [Array(12).fill('30px'), Array(12).fill('20px')], 'the gap in a quote and in an item reaches a heading of every rank, by its element and by data-heading');
});

// Every length with no token file is what the tokens make it at 16px (kit/patterns/CONTEXT.md, 6), in a heading too, where an em is the heading's own. Not held: for ranks 1, 2, 3 and 6 the gap in a quote or an item, and the code anywhere (D247).
await test('pattern-prose: with no token file, at 16px, the headings have the sizes, the lines and the section gaps they have with them', async () => {
  const ranks = [1, 2, 3, 4, 5, 6];
  const h = (n) => `<h${n}>H <code>c</code></h${n}>`;
  const body = `<div class="prose"><p>a</p>${ranks.map(h).join('')}<blockquote><p>a</p>${ranks.map(h).join('')}</blockquote><ul><li><p>a</p>${ranks.map(h).join('')}</li></ul></div>`;
  const read = async (sheets) => {
    const frame = await mount('<iframe style="width:800px;height:600px"></iframe>');
    await new Promise((resolve) => { frame.addEventListener('load', resolve, { once: true }); frame.srcdoc = `<!doctype html><html style="font-size:16px">${sheets}<body class="scope" style="font-size:16px">${body}`; });
    const css = (el, ...props) => props.map((p) => Math.round(parseFloat(frame.contentWindow.getComputedStyle(el)[p]) * 1000) / 1000);
    return [...frame.contentDocument.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((el) => [el.parentElement.localName, el.localName, ...css(el, 'fontSize', 'lineHeight', 'marginTop'), ...css(el.firstElementChild, 'fontSize', 'paddingLeft', 'borderTopLeftRadius')]);
  };
  const own = `<link rel="stylesheet" href="${new URL('../patterns/prose/prose.css', import.meta.url).href}">`;
  const bare = await read(own), full = await read(pageSheets());
  eq(bare.length, 18, 'every heading is read');
  eq(full[0].slice(2, 4), [22, 30], 'with the tokens: rank 1 is 22px on a line of 30');
  const held = (rows) => rows.map((r) => (/[45]/.test(r[1]) ? r : r.slice(0, r[0] === 'div' ? 5 : 4)));
  eq(held(bare), held(full), 'with no token file');
});

await test('pattern-prose: a centred column is centred, and a paragraph after an item\'s text is an item gap under it', async () => {
  await mount(markup(14, '<div id="pr" class="prose"><table class="table"><thead><tr><th scope="col">a</th><th id="ch" data-align="center" scope="col">b</th></tr></thead><tbody><tr><td id="c0">1</td><td id="c1" data-align="center">2</td></tr></tbody></table><ul><li><p id="i1">a</p><p id="i2">b</p></li></ul></div>'));
  eq(['c0', 'ch', 'c1'].map((id) => getComputedStyle($(id)).textAlign === 'center'), [false, true, true], 'only the marked cells');
  near(R('i2').top - R('i1').bottom, T('--control-margin'), 'the paragraph');
});
