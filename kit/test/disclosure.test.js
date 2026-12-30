// Tests of ui-disclosure (kit/components/disclosure), the pilot of the disclosure views (docs/loops/parity/plan.md, F3).
// Every expected length is a probe of its token, not a literal. Keys and the pointer are trusted, through drive.
import '../components/disclosure/disclosure.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, drive, mid, press, near, token } from './harness.js';

const summaryOf = (el) => /** @type {HTMLElement} */ (el.querySelector('[data-part="summary"]'));
const panelOf = (el) => /** @type {HTMLElement} */ (el.querySelector(':scope > [data-part="panel"]'));
/** What a person and assistive technology meet: open, aria-expanded, the panel hidden, :state(open). */
const shape = (el) => [el.open, summaryOf(el).getAttribute('aria-expanded'), panelOf(el).hidden, el.matches(':state(open)')];
const CLOSED = [false, 'false', true, false], OPEN = [true, 'true', false, true];
const body = '<span data-part="summary">Shipping</span><div data-part="panel"><p>Two days.</p></div>';
const abs = (path) => new URL(path, import.meta.url).href;
const changes = (el) => { const log = []; el.addEventListener('change', (e) => { if (e.target === el) log.push(el.open); }); return log; };

await test('ui-disclosure geometry at 10, 14 and 22px: the summary is H tall, the caret a slot one margin in, the text and the panel one gutter after it', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:30em"><ui-disclosure open>${body}</ui-disclosure></div>`);
    const el = wrap.firstElementChild, s = summaryOf(el), caret = el.querySelector(':scope > [data-part="caret"]'), p = panelOf(el);
    const S = token(wrap, '--control-slot'), M = token(wrap, '--control-margin'), G = token(wrap, '--control-gutter'), H = token(wrap, '--control-height');
    const rs = s.getBoundingClientRect(), rc = caret.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(s);
    const text = range.getBoundingClientRect(), content = p.firstElementChild.getBoundingClientRect();
    near(rs.height, H, `${f}px: summary height`);
    near(rc.width, S, `${f}px: caret width`); near(rc.height, S, `${f}px: caret height`);
    near(rc.left - rs.left, M, `${f}px: caret from the start`);
    near(rc.top - rs.top, (H - S) / 2, `${f}px: caret centred in the row`);
    near(text.left - rs.left, M + S + G, `${f}px: text after the caret`);
    near(content.left - rs.left, M + S + G, `${f}px: panel content under the text`);
    near(parseFloat(getComputedStyle(p).paddingBottom), M, `${f}px: panel's end padding`);
    near(parseFloat(getComputedStyle(caret.firstElementChild).width), token(wrap, '--control-icon-sm'), `${f}px: caret glyph`);
  }
});

// L-117: a caret is the small icon size (F), a square, centred on the summary's line and in the caret's slot box. Fails on the md glyph (md: 11, 17 and 29 at 10, 14, 22px).
await test('ui-disclosure carets at the small icon size at 10, 14 and 22px: the glyph is F square, centred in its slot and on the summary row, closed and open', async () => {
  for (const f of [10, 14, 22]) for (const open of ['', ' open']) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:30em"><ui-disclosure${open}>${body}</ui-disclosure></div>`);
    const el = wrap.firstElementChild, s = summaryOf(el), caret = el.querySelector(':scope > [data-part="caret"]'), svg = caret.querySelector('svg');
    const F = token(wrap, '--control-icon-sm'), rs = s.getBoundingClientRect(), g = svg.getBoundingClientRect(), c = caret.getBoundingClientRect();
    near(F, f, `${f}px: the small icon is F`);
    near(g.width, F, `${f}px${open}: glyph width is the small icon`); near(g.height, F, `${f}px${open}: glyph height is the small icon`);
    near(g.left + g.width / 2, c.left + c.width / 2, `${f}px${open}: glyph centred in its slot, across`); near(g.top + g.height / 2, c.top + c.height / 2, `${f}px${open}: glyph centred in its slot, down`);
    near(g.top + g.height / 2, rs.top + rs.height / 2, `${f}px${open}: glyph centred on the summary row`);
  }
});

await test('ui-disclosure: the summary is a named button that controls the panel; the panel is hidden while closed', async () => {
  const el = await mount(`<ui-disclosure>${body}</ui-disclosure>`);
  const s = summaryOf(el), p = panelOf(el);
  eq(shape(el), CLOSED, 'closed at mount');
  eq([s.getAttribute('role'), s.tabIndex, s.getAttribute('aria-controls') === p.id && !!p.id, p.checkVisibility()], ['button', 0, true, false], 'role, tab stop, aria-controls, panel not shown');
  eq([el.firstElementChild.dataset.part, el.firstElementChild.getAttribute('aria-hidden'), el.firstElementChild.hasAttribute('data-created')], ['caret', 'true', true], 'the caret is created first, hidden from AT');
  el.open = true;
  await el.settled;
  eq([...shape(el), p.checkVisibility()], [...OPEN, true], 'a property write shows the panel');
});

await test('ui-disclosure: Enter, Space and a mouse click open and close it, one change each', async () => {
  const el = await mount(`<ui-disclosure>${body}</ui-disclosure>`);
  const log = changes(el);
  eq(shape(el), CLOSED, 'closed first');
  summaryOf(el).focus();
  await press('Enter'); await el.settled;
  eq(shape(el), OPEN, 'Enter opens');
  await press('Space'); await el.settled;
  eq(shape(el), CLOSED, 'Space closes');
  await drive([{ click: mid(summaryOf(el)) }]); await el.settled;
  eq(shape(el), OPEN, 'a click opens');
  await drive([{ click: mid(el.querySelector(':scope > [data-part="caret"]')) }]); await el.settled;
  eq(shape(el), CLOSED, 'a click on the caret closes');
  eq(log, [true, false, true, false], 'one change per press');
});

await test('ui-disclosure: a refused beforechange leaves it as it was, from a key and from the pointer', async () => {
  const el = await mount(`<ui-disclosure>${body}</ui-disclosure>`);
  const heard = [];
  for (const type of [BEFORECHANGE, 'input', 'change']) el.addEventListener(type, (e) => { heard.push(type); if (type === BEFORECHANGE) e.preventDefault(); });
  summaryOf(el).focus();
  await press('Enter'); await el.settled;
  eq([shape(el), heard], [CLOSED, [BEFORECHANGE]], 'after Enter: still closed; no input, no change');
  await drive([{ click: mid(summaryOf(el)) }]); await el.settled;
  eq([shape(el), heard], [CLOSED, [BEFORECHANGE, BEFORECHANGE]], 'after a click: still closed; no input, no change');
});

await test('ui-disclosure: a summary inside a heading is the button; the heading keeps its role', async () => {
  const el = await mount('<ui-disclosure><h3><span data-part="summary">Returns</span></h3><div data-part="panel"><p>Thirty days.</p></div></ui-disclosure>');
  const h = el.querySelector('h3');
  eq([shape(el), summaryOf(el).getAttribute('role'), h.hasAttribute('role'), summaryOf(el).parentElement === h], [CLOSED, 'button', false, true], 'closed, the span is the button, inside the heading');
  summaryOf(el).focus();
  await press('Space'); await el.settled;
  eq(shape(el), OPEN, 'Space opens');
  await drive([{ click: mid(summaryOf(el)) }]); await el.settled;
  eq(shape(el), CLOSED, 'a click closes');
});

await test('ui-disclosure: a disclosure with no summary of its own never takes a nested one\'s summary or panel', async () => {
  const el = await mount(`<ui-disclosure><div data-part="panel"><ui-disclosure>${body}</ui-disclosure></div></ui-disclosure>`);
  const inner = panelOf(el).firstElementChild, s = summaryOf(inner);
  eq([el.querySelector(':scope > [data-part="caret"]'), el.hasAttribute('aria-labelledby'), s.getAttribute('aria-controls') === panelOf(inner).id], [null, false, true], 'the outer made nothing; the inner summary controls the inner panel');
  await drive([{ click: mid(s) }]); await el.settled;
  eq([el.open, inner.open], [false, true], 'a click opens the inner only');
});

await test('ui-disclosure: a native button summary keeps its role and toggles once per Enter and per Space', async () => {
  const el = await mount('<ui-disclosure><button type="button" data-part="summary">More</button><div data-part="panel"><p>Advanced.</p></div></ui-disclosure>');
  const log = changes(el), s = summaryOf(el);
  eq([shape(el), s.hasAttribute('role'), s.hasAttribute('tabindex')], [CLOSED, false, false], 'closed; no role or tabindex written');
  s.focus();
  await press('Enter'); await el.settled;
  eq(shape(el), OPEN, 'Enter opens');
  await press('Space'); await el.settled;
  eq([shape(el), log], [CLOSED, [true, false]], 'Space closes; one change each');
});

await test('ui-disclosure: disabled, Tab passes it, and a click, a key and an action do nothing', async () => {
  const wrap = await mount(`<div><span tabindex="0" id="before">Before</span><ui-disclosure disabled>${body}</ui-disclosure><span tabindex="0" id="after">After</span></div>`);
  const el = wrap.querySelector('ui-disclosure'), s = summaryOf(el);
  const heard = []; for (const type of [BEFORECHANGE, 'input', 'change']) el.addEventListener(type, () => heard.push(type));
  eq([shape(el), s.getAttribute('aria-disabled'), s.tabIndex, el.matches(':state(disabled)')], [CLOSED, 'true', -1, true], 'closed, aria-disabled, no tab stop');
  wrap.querySelector('#before').focus();
  await press('Tab');
  eq(document.activeElement?.id, 'after', 'Tab passes the summary');
  await drive([{ click: mid(s) }]);
  s.focus();
  await press('Enter'); await press('Space');
  eq([el.setOpen(true), el.toggle()], [false, false], 'the actions refuse');
  await el.settled;
  eq([shape(el), heard], [CLOSED, []], 'still closed, nothing heard');
  el.disabled = false;
  await el.settled;
  eq([s.hasAttribute('aria-disabled'), s.tabIndex], [false, 0], 'enabled again: aria-disabled gone, the tab stop back');
});
// Its beforechange rows and its static agent are run by beforechange.test.js, from ./beforechange/disclosure.js.

await test('ui-disclosure: closed, the caret points to the inline end in LTR and in RTL; open, down in both', async () => {
  // Where the glyph's tip lands: caret-down's tip is straight down; `scale` applies before `rotate` on one element.
  const tip = (caret) => {
    const st = getComputedStyle(caret);
    const deg = st.rotate === 'none' ? 0 : parseFloat(st.rotate);
    const [sx, sy = sx] = st.scale === 'none' ? [1, 1] : st.scale.split(' ').map(Number);
    const y = sy, r = (deg * Math.PI) / 180;
    return [Math.round(-y * Math.sin(r)), Math.round(y * Math.cos(r))];
  };
  for (const dir of ['ltr', 'rtl']) {
    const wrap = await mount(`<div dir="${dir}"><ui-disclosure>${body}</ui-disclosure></div>`);
    const el = wrap.firstElementChild, caret = el.querySelector(':scope > [data-part="caret"]');
    for (const a of el.getAnimations({ subtree: true })) a.finish();
    eq(tip(caret), [dir === 'ltr' ? 1 : -1, 0], `${dir}, closed: the tip points to the inline end`);
    eq(caret.getBoundingClientRect()[dir === 'ltr' ? 'left' : 'right'] === el.getBoundingClientRect()[dir === 'ltr' ? 'left' : 'right'] + (dir === 'ltr' ? 1 : -1) * parseFloat(getComputedStyle(caret).marginInlineStart), true, `${dir}: the caret sits at the inline start`);
    el.open = true; await el.settled;
    for (const a of el.getAnimations({ subtree: true })) a.finish();
    eq(tip(caret), [0, 1], `${dir}, open: the tip points down`);
  }
});

// A heading gives structure, not size: an h1, h2 or h3 around the summary lays out as a bare summary, with and without the token files.
const frameOf = async (inner, tokens) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../components/disclosure/disclosure.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<script type="module" src="${abs('../components/disclosure/disclosure.define.js')}"></script><body style="margin:0"><div class="scope" style="font-size:16px;width:600px"><ui-disclosure open>${inner}<div data-part="panel"><p style="margin:0">Body</p></div></ui-disclosure></div>` });
  f.style.cssText = 'width:800px;height:300px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  await w.customElements.whenDefined('ui-disclosure');
  const el = d.querySelector('ui-disclosure'); await el.settled;
  const r = (x) => x.getBoundingClientRect(), s = el.querySelector('[data-part="summary"]'), c = el.querySelector(':scope > [data-part="caret"]'), o = r(el);
  const range = d.createRange(); range.selectNodeContents(s); const t = range.getBoundingClientRect();
  const out = { row: r(s).height, caretTop: r(c).top - o.top, textStart: t.left - o.left, fontSize: parseFloat(w.getComputedStyle(s).fontSize), panelTop: r(el.querySelector('[data-part="panel"]')).top - o.top };
  f.remove();
  return out;
};
await test('ui-disclosure: a summary inside an h1, h2 or h3 lays out as a bare one at 16px, with the token files and without', async () => {
  for (const tokens of [true, false]) {
    const bare = await frameOf('<span data-part="summary">Returns</span>', tokens);
    eq([bare.row, bare.fontSize], [38, 16], `${tokens ? 'with' : 'without'} the tokens: a bare summary is 38 tall in 16px type`);
    for (const h of ['h1', 'h2', 'h3']) eq(await frameOf(`<${h}><span data-part="summary">Returns</span></${h}>`, tokens), bare, `${tokens ? 'with' : 'without'} the tokens: inside an ${h}`);
  }
});

await test('ui-disclosure: disabled, Enter and Space on a span summary make no click', async () => {
  const el = await mount(`<ui-disclosure disabled>${body}</ui-disclosure>`);
  const s = summaryOf(el); let clicks = 0;
  s.addEventListener('click', () => clicks++);
  s.focus();
  await press('Enter'); await press('Space');
  eq([clicks, s.hasAttribute('data-active')], [0, false], 'press is held off by disabled, not only the toggle');
  el.disabled = false; await el.settled;
  await press('Enter');
  eq(clicks, 1, 'enabled again: Enter clicks');
});

await test('ui-disclosure: an agent finds it by its summary\'s text and opens it', async () => {
  const { createAgent } = await import('../core/agent.js');
  const el = await mount(`<ui-disclosure>${body}</ui-disclosure>`);
  eq([el.getAttribute('aria-labelledby') === summaryOf(el).id, !!summaryOf(el).id], [true, true], 'named by the summary');
  const agent = createAgent();
  const seen = agent.snapshot().find((c) => c.component === 'disclosure');
  eq([seen?.label, seen?.open], ['Shipping', false], 'snapshot: its label and open');
  const r = await agent.act({ steps: [{ ref: 'Shipping', action: 'setOpen', args: [true] }] });
  await el.settled;
  eq([r.ok, el.open], [true, true], 'acted on by label');
  const named = await mount(`<ui-disclosure aria-label="Delivery">${body}</ui-disclosure>`);
  eq([named.getAttribute('aria-label'), named.hasAttribute('aria-labelledby')], ['Delivery', false], 'an author\'s aria-label is kept, and no aria-labelledby is written');
});

await test('ui-disclosure: a panel written hidden="until-found" is found while closed and opens at a match; a refusal and disabled keep it shut', async () => {
  const markup = '<span data-part="summary">Shipping</span><div data-part="panel" hidden="until-found"><p>Two days.</p></div>';
  const el = await mount(`<ui-disclosure>${markup}</ui-disclosure>`), p = panelOf(el), log = changes(el);
  const match = () => p.dispatchEvent(new Event('beforematch', { bubbles: true }));
  eq([p.getAttribute('hidden'), p.firstElementChild.checkVisibility({ contentVisibilityAuto: true }), p.getBoundingClientRect().height], ['until-found', false, 0], 'closed: the browser may search it, nothing is drawn and it takes no room');
  match(); await el.settled;
  eq([shape(el), p.hasAttribute('hidden'), log], [OPEN, false, [true]], 'a match opens it, one change');
  await drive([{ click: mid(summaryOf(el)) }]); await el.settled;
  eq([el.open, p.getAttribute('hidden')], [false, 'until-found'], 'closed again, it may be searched again');
  const stop = (e) => e.preventDefault(); el.addEventListener(BEFORECHANGE, stop);
  match(); await el.settled;
  eq([el.open, p.getAttribute('hidden')], [false, ''], 'refused: still closed, and plainly hidden, so the browser shows nothing');
  const off = await mount(`<ui-disclosure disabled>${markup}</ui-disclosure>`);
  eq(panelOf(off).getAttribute('hidden'), '', 'disabled: plainly hidden');
});

// The browser's own jump, not an event a test sends: what the browser does to `hidden` after `beforematch` is its own (Firefox takes it off whatever a listener wrote).
await test('ui-disclosure: a link to an id inside a closed hidden="until-found" panel opens it; refused, it stays shut and undrawn', async () => {
  const was = location.href, frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 50))));
  const make = (id) => mount(`<ui-disclosure><span data-part="summary">Shipping</span><div data-part="panel" hidden="until-found"><p id="${id}">Two days.</p></div></ui-disclosure>`);
  try {
    const el = await make('jump-open'), log = changes(el);
    location.hash = '#jump-open'; await frames(); await el.settled;
    eq([shape(el), panelOf(el).hasAttribute('hidden'), log], [OPEN, false, [true]], 'the jump opens it, one change');
    const shut = await make('jump-shut'), p = panelOf(shut); let asked = 0;
    shut.addEventListener(BEFORECHANGE, (e) => { asked++; e.preventDefault(); });
    location.hash = '#jump-shut'; await frames(); await shut.settled;
    eq([asked, shut.open, p.getAttribute('hidden'), p.getBoundingClientRect().height, summaryOf(shut).getAttribute('aria-expanded')], [1, false, '', 0, 'false'], 'refused: asked once, closed, hidden and not drawn');
  } finally { history.replaceState(null, '', was); }
});
