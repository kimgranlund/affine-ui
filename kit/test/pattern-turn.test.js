// Tests of the turn pattern (kit/patterns/turn), the chat plan's step 6 (L-353).
// A test loads its own CSS: kit/test/index.html links components only. The container is always wider than the measure where a rule's width matters.
import '../components/avatar/avatar.define.js';
import { eq, test, mount } from './harness.js';

for (const href of ['../components/avatar/avatar.css', '../patterns/turn/turn.css']) {
  await new Promise((resolve, reject) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
    link.addEventListener('load', resolve, { once: true });
    link.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
    document.head.append(link);
  });
}

const WORD = 'Supercalifragilisticexpialidocious'.repeat(8);
const TEXT = 'Is the build green? Every check passed in three engines, and the page is published.';
const avatar = '<ui-avatar id="a" data-part="avatar" aria-label="Assistant"><span data-part="fallback">A</span></ui-avatar>';
const actions = '<div id="x" data-part="actions"><button id="b1" type="button" aria-label="Copy">C</button><button id="b2" type="button" aria-label="Edit">R</button></div>';
const turn = ({ from = 'agent', text = TEXT, av = from === 'agent', act = false, attrs = '' } = {}) => `<article id="t" class="turn" data-from="${from}" aria-label="x" ${attrs}>${av ? avatar : ''}<div id="d" data-part="body"><span id="s">${text}</span></div>${act ? actions : ''}</article>`;
const markup = (f, inner, { width = 1200, dir = 'ltr' } = {}) => `<div class="scope" dir="${dir}" style="font-size:${f}px"><div id="w" style="width:${width}px">${inner}</div></div>`;
const $ = (id) => document.getElementById(id);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.01)) throw new Error(`${what}: expected ${b}, got ${a}`); };
// A text range ends on the engine's text advance, not on a box edge: WebKit lays glyphs out in 1/64px steps, so a range edge reads up to one layout unit (0.0137px measured) off the exact length.
const LAYOUT_UNIT = 1 / 64;
const nearText = (a, b, what) => { if (!(Math.abs(a - b) <= LAYOUT_UNIT)) throw new Error(`${what}: expected ${b}, got ${a} (to one layout unit, 1/64px)`); };
const firstLine = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getClientRects()[0]; };
/** The first line box of `el`: a probe as tall as the line, aligned to the line top, is exactly the line box. */
const lineBox = (el) => { const p = document.createElement("i"); p.style.cssText = "display:inline-block;width:1px;vertical-align:top;height:var(--type-line-body)"; el.prepend(p); const r = p.getBoundingClientRect(); p.remove(); return r; };
const scopeOf = () => $('w').parentElement;
const R = (id) => $(id).getBoundingClientRect();

for (const f of [10, 14, 22]) {
  await test(`pattern-turn: geometry at 10, 14 and 22px (${f}px): a person's body is flush to the inline end, at most the measure; a short one is as wide as its text`, async () => {
    await mount(markup(f, turn({ from: 'person', text: TEXT.repeat(6) })));
    const measure = token(scopeOf(), '--layout-measure'), box = R('t'), body = R('d');
    near(measure, 44 * f, 'the measure is 44F');
    near(body.right, box.right, 'flush to the inline end');
    eq(body.width <= measure + 0.01, true, 'at most the measure');
    near(body.width, measure, 'a long message fills the measure when the turn is wider');
    await mount(markup(f, turn({ from: 'person', text: 'Hi' })));
    const pad = parseFloat(getComputedStyle($('d')).paddingLeft), edge = parseFloat(getComputedStyle($('d')).borderLeftWidth);
    nearText(R("d").width, firstLine($("s")).width + 2 * (pad + edge), 'a short message is its text plus padding and border');
    near(pad + edge, token(scopeOf(), '--levels-surface-padding'), 'padded by the surface padding');
    near(parseFloat(getComputedStyle($('d')).borderTopLeftRadius), token(scopeOf(), '--radius-surface'), 'rounded by the surface radius');
    eq(getComputedStyle($('d')).backgroundColor !== 'rgba(0, 0, 0, 0)', true, 'a lifted ground');
    await mount(markup(f, turn({ from: 'person', act: true })));
    near(R('b2').right, R('d').right, 'its buttons end at its inline end');
    eq(R('x').top >= R('d').bottom - 0.01, true, 'under the body');
    await mount(markup(f, turn({ from: 'person', text: TEXT }), { width: 20 * f }));
    eq(R('d').width <= R('t').width + 0.01 && R('t').width <= 20 * f + 0.01, true, 'never past the turn');
  });
  await test(`pattern-turn: the agent's body is at most the measure with no surface, and the avatar's centre is the first line's centre (${f}px)`, async () => {
    await mount(markup(f, turn({ text: TEXT.repeat(6), act: true })));
    const measure = token(scopeOf(), '--layout-measure'), H = token(scopeOf(), '--control-height'), gap = token(scopeOf(), '--control-row-gap'), body = R('d'), av = R('a');
    near(body.width, measure, 'a long message is one measure wide');
    near(av.width, H, 'the avatar is H'); near(av.left, R('t').left, 'avatar at the start');
    near(body.left - av.right, gap, 'a row gap between');
    eq([getComputedStyle($('d')).backgroundColor, getComputedStyle($('d')).borderTopWidth], ['rgba(0, 0, 0, 0)', '0px'], 'no surface');
    const line = lineBox($("s")); near(line.top + line.height / 2, av.top + av.height / 2, 'avatar centre equals first line centre');
    near(R('b1').left, body.left, 'buttons start at the body');
    eq(R('x').top >= body.bottom - 0.01, true, 'actions under the body');
    window.__turn = { f, measure, body: body.width, centre: av.top + av.height / 2, line: line.top + line.height / 2 };
    await mount(markup(f, turn({ text: 'Short' })));
    const l2 = lineBox($("s")); near(l2.top + l2.height / 2, R('a').top + R('a').height / 2, 'a short message too');
    await mount(markup(f, turn({ av: false })));
    near(R('d').left, R('t').left, 'with no avatar the body starts at the start');
  });
  // The manifest's own example writes its message in a p, whose browser margins (1em each side) a flex column does not collapse: the screenshot pass of 2026-12-15 found the first line one F below the avatar's centre.
  await test(`pattern-turn: a body of paragraphs keeps the avatar on its first line, ends at its last line and spaces its parts by the body gap alone, the browser's p margins dropped (${f}px)`, async () => {
    const paras = (from) => `<article id="t" class="turn" data-from="${from}" aria-label="x">${from === 'agent' ? avatar : ''}<div id="d" data-part="body"><p id="p1">${TEXT}</p><p id="p2">${TEXT}</p></div></article>`;
    await mount(markup(f, paras('agent')));
    const line = lineBox($('p1')), av = R('a');
    near(line.top + line.height / 2, av.top + av.height / 2, 'agent: avatar centre equals the first line centre');
    near(R('p2').bottom, R('d').bottom, 'agent: the body ends at its last paragraph');
    near(R('p2').top - R('p1').bottom, token(scopeOf(), '--levels-group-gap'), 'between paragraphs, the body gap alone');
    await mount(markup(f, paras('person')));
    const pad = parseFloat(getComputedStyle($('d')).paddingTop) + parseFloat(getComputedStyle($('d')).borderTopWidth);
    near(R('p1').top - R('d').top, pad, 'person: the first paragraph starts at the padding');
    near(R('d').bottom - R('p2').bottom, pad, 'person: the last paragraph ends at the padding');
  });
  // The fifth review (Fable, PR 8): zeroing every part's margin also zeroed a popup's or a dialog's, which is what places it.
  await test(`pattern-turn: a popover or a dialog written straight in the body keeps the margin that places it (${f}px)`, async () => {
    await mount(markup(f, `<article id="t" class="turn" data-from="agent" aria-label="x">${avatar}<div id="d" data-part="body"><p>${TEXT}</p><div id="pp" popover>Pop</div><dialog id="dl">Dlg</dialog></div></article>`));
    const pp = $('pp'), dl = /** @type {HTMLDialogElement} */ ($('dl'));
    pp.showPopover();
    eq(getComputedStyle(pp).marginTop !== '0px', true, 'the popover keeps its auto margin');
    eq(pp.getBoundingClientRect().top > 1, true, 'the popover is centred, not at the top edge');
    pp.hidePopover();
    dl.showModal();
    eq(getComputedStyle(dl).marginTop !== '0px', true, 'the dialog keeps its auto margin');
    eq(dl.getBoundingClientRect().top > 1, true, 'the modal dialog is centred, not at the top edge');
    dl.close();
  });
  await test(`pattern-turn: a long word wraps inside the body and the turn never overflows its container (${f}px)`, async () => {
    for (const from of ['person', 'agent']) {
      await mount(markup(f, turn({ from, text: WORD, act: true }), { width: 24 * f }));
      const w = R('w'), t = R('t'), d = R('d');
      eq([t.right <= w.right + 0.01, t.left >= w.left - 0.01, d.right <= t.right + 0.01, $('t').scrollWidth <= $('t').clientWidth + 0.01], [true, true, true, true], `${from}: inside`);
      eq([R("s").right <= d.right + 0.01, $("d").scrollWidth <= $("d").clientWidth + 0.01], [true, true], `${from}: the text stays inside its body`);
      eq(R('d').height > 2 * f, true, `${from}: the word wrapped onto lines`);
      eq($('w').scrollWidth <= $('w').clientWidth + 0.01, true, `${from}: the container does not scroll`);
    }
  });
  await test(`pattern-turn: under rtl a person's turn is at the inline end, the left, and an agent's avatar at the right (${f}px)`, async () => {
    await mount(markup(f, turn({ from: 'person', act: true }), { dir: 'rtl' }));
    near(R('d').left, R('t').left, 'person: flush to the left, the inline end');
    near(R('b2').left, R('d').left, 'buttons end there');
    await mount(markup(f, turn({ act: true }), { dir: 'rtl' }));
    near(R('a').right, R('t').right, 'agent: avatar at the right');
    near(R('d').right, R('a').left - token(scopeOf(), '--control-row-gap'), 'body beside it');
    near(R('b1').right, R('d').right, 'buttons at the body start');
    const line = lineBox($("s")); near(line.top + line.height / 2, R('a').top + R('a').height / 2, 'centres equal');
  });
}

await test('pattern-turn: a hidden root, avatar, body or actions is display none; the body of a turn without its avatar fills the start', async () => {
  await mount(markup(14, turn({ attrs: 'hidden' })));
  eq([getComputedStyle($('t')).display, R('t').height], ['none', 0], 'hidden root');
  for (const id of ['a', 'd', 'x']) {
    await mount(markup(14, turn({ act: true })));
    $(id).hidden = true;
    eq([getComputedStyle($(id)).display, R(id).height], ['none', 0], `hidden ${id}`);
  }
  await mount(markup(14, turn({ act: true })));
  $('a').hidden = true;
  near(R('d').left, R('t').left, 'with the avatar hidden the body starts at the start');
});

await test('pattern-turn: a public property set on an ancestor reaches it', async () => {
  await mount(`<div class="scope" style="font-size:14px;--pattern-turn-measure:300px;--pattern-turn-gap:30px"><div id="w" style="width:1000px">${turn({ text: TEXT.repeat(6) })}</div></div>`);
  near(R('d').width, 300, 'measure'); near(R('d').left - R('a').right, 30, 'gap');
});
