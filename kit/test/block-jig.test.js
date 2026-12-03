// Tests of the jig as a block, <block-jig> (kit/blocks/jig). The jig itself, on its page, is tested by the jig lines of `check` (jig/dist/jig.html).
// A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/jig/jig.define.js';
import { eq, test, mount, until, wait, r2 } from './harness.js';

const css = `<link rel="stylesheet" href="${new URL('../blocks/jig/jig.css', import.meta.url).href}">`;
const sheetLoaded = (link) => (link.sheet ? Promise.resolve() : new Promise((r) => { link.addEventListener('load', r, { once: true }); link.addEventListener('error', r, { once: true }); }));

/** Mounts markup, and returns the errors reported while it connected and whether window.jig is still the sentinel. */
async function quiet(markup) {
  const sentinel = { sentinel: true };
  const before = { jig: window.jig, hash: location.hash, off: document.body.classList.contains('jig-off') };
  window.jig = sentinel;
  const errors = [];
  const onError = (e) => { errors.push(String(e.message ?? e.error)); e.preventDefault(); };
  window.addEventListener('error', onError);
  try {
    const el = await mount(markup);
    return { el, errors, kept: window.jig === sentinel, hash: location.hash === before.hash, off: document.body.classList.contains('jig-off') === before.off };
  } finally {
    window.removeEventListener('error', onError);
    window.jig = before.jig;
  }
}

await test('block-jig with no regions connects with no error and does nothing', async () => {
  const r = await quiet('<block-jig></block-jig>');
  eq([r.el.localName, customElements.get('block-jig') === r.el.constructor], ['block-jig', true], 'the element is upgraded');
  eq(r.errors, [], 'errors reported while it connected');
  eq([r.kept, r.hash, r.off], [true, true, true], 'window.jig is still the sentinel, and the hash and the body class are untouched');
});

await test('block-jig with a panel but no stage, or regions that are not its children, does nothing', async () => {
  const a = await quiet('<block-jig><aside data-part="panel" data-jig="system"></aside></block-jig>');
  eq([a.errors, a.kept], [[], true], 'a panel alone');
  const b = await quiet('<block-jig><div><aside data-part="panel"></aside><main data-part="stage"><div id="host" data-jig-canvas></div></main></div></block-jig>');
  eq([b.errors, b.kept, b.el.querySelector('#host').innerHTML], [[], true, ''], 'a panel and a stage one level down');
});

await test('block-jig props, and its stylesheet gives it no box', async () => {
  const el = await mount(`${css}<block-jig sha256="abc" version="1.2.3"></block-jig>`);
  await sheetLoaded(el);
  const jig = /** @type {any} */ (el.nextElementSibling);
  eq([jig.sha256, jig.version], ['abc', '1.2.3'], 'the stamped attributes read as properties');
  const bare = /** @type {any} */ (document.createElement('block-jig'));
  eq([bare.sha256, bare.version], ['', ''], 'the defaults');
  eq(getComputedStyle(jig).display, 'contents', 'display with jig.css linked');
});

// The jig's own boxes follow the end-cell box model (D85, D86, L-102): measured on the built jig page in a frame, at two text sizes.
await test('the jig draws an icon end as a square cell inside the border and its menu rows with an empty end of H / 2, at 10 and 14px text', async () => {
  const frame = Object.assign(document.createElement('iframe'), { src: new URL('../../jig/dist/jig.html', import.meta.url).href });
  frame.style.cssText = 'position:absolute;inline-size:1280px;block-size:900px;border:0';
  document.body.append(frame);
  try {
    await new Promise((r) => { frame.addEventListener('load', r, { once: true }); });
    const win = /** @type {any} */ (frame.contentWindow), doc = frame.contentDocument;
    await until(() => win.jig && doc.querySelector('#sheet svg'), 8000);
    const num = (el, a) => parseFloat(el.getAttribute(a));
    for (const F of [10, 14]) {
      const cs = win.jig.changeSet();
      cs.context.fontSize = F;
      eq(win.jig.importSet(JSON.stringify(cs)), [], `the jig accepts ${F}px text`);
      await wait(50);
      const svg = doc.querySelector('#sheet svg');
      const edge = svg.querySelector(':scope > rect.edge'), cells = [...svg.querySelectorAll(':scope > rect.guide')], glyphs = [...svg.querySelectorAll(':scope > svg.glyph')], label = svg.querySelector(':scope > rect.em');
      const H = 4 * F - 26, B = 1, Z = num(edge, 'height') / H;
      eq(cells.length, 2, `${F}px: two end cells`);
      cells.forEach((c, i) => {
        eq([r2(num(c, 'width') / Z), r2(num(c, 'height') / Z)], [H - 2 * B, H - 2 * B], `${F}px: end cell ${i} is a square of H - 2B`);
        const g = glyphs[i];
        eq([r2(num(g, 'x') + num(g, 'width') / 2), r2(num(g, 'y') + num(g, 'height') / 2)], [r2(num(c, 'x') + num(c, 'width') / 2), r2(num(c, 'y') + num(c, 'height') / 2)], `${F}px: the glyph of end ${i} is centred in its cell`);
      });
      eq(r2((num(cells[0], 'x') - num(edge, 'x')) / Z), B, `${F}px: the leading cell sits inside the border`);
      eq(r2((num(label, 'x') - num(edge, 'x')) / Z), H - B, `${F}px: the label starts at H - B`);
    }
    const row = doc.querySelector('#menu button'), H = parseFloat(getComputedStyle(row).height);
    eq([r2(parseFloat(getComputedStyle(row).paddingLeft)), r2(parseFloat(getComputedStyle(row).paddingRight))], [r2(H / 2), r2(H / 2)], 'a menu row, which has no border, has an empty end of H / 2 on each side (the panel is fixed at 14px text)');
  } finally { frame.remove(); }
});

// L-160: the schematic is drawn on the end-cell box model and measured as the button reads it (D85, D86, D94). Each case mounts a real ui-button in the
// jig's canvas, where it reads the same tokens, and compares the drawing's dimensions with the button's own boxes.
await test('the jig schematic equals a real ui-button at 10, 14 and 22px: icon cells, empty ends, label alone, default and Editorial inputs, the share dials', async () => {
  const frame = Object.assign(document.createElement('iframe'), { src: new URL('../../jig/dist/jig.html', import.meta.url).href });
  frame.style.cssText = 'position:absolute;inline-size:1600px;block-size:900px;border:0';
  document.body.append(frame);
  try {
    await new Promise((r) => { frame.addEventListener('load', r, { once: true }); });
    const win = /** @type {any} */ (frame.contentWindow), doc = frame.contentDocument;
    await until(() => win.jig && doc.querySelector('#sheet svg'), 8000);
    const host = doc.querySelector('#host');
    const num = (el, what) => { if (!el) throw new Error(`${what}: the drawing has no such dimension`); return parseFloat(el.textContent.match(/-?[\d.]+$/)[0]); };
    // A layout box is a multiple of 1/64px, so a measured length is within that of the exact one; the drawing adds its own rounding to 0.01.
    const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: the drawing says ${a}, the button is ${b}`); };
    const SHARES = { '/end/cell-share': 1, '/end/empty-share': 0.5 };
    /** Draws the schematic for these ends, label and constants, and returns the real button's boxes beside the drawing's dimensions. */
    async function both(F, lead, trail, shares, editorial, what) {
      host.style.setProperty('--label-case', editorial ? 'uppercase' : 'none');
      host.style.setProperty('--label-tracking', editorial ? '0.12em' : '0em');
      const cs = win.jig.changeSet();
      Object.assign(cs.context, { fontSize: F, leading: lead, trailing: trail, label: 'Alerts' });
      cs.changes = Object.entries(shares).filter(([p, v]) => v !== SHARES[p]).map(([path, to]) => ({ path, from: SHARES[path], to }));
      eq(win.jig.importSet(JSON.stringify(cs)), [], `${what}: the jig accepts the set`);
      await wait(50);
      const icon = (e, n) => (e === 'none' ? '' : `<ui-icon name="${n}" size="${e}"></ui-icon>`);
      host.insertAdjacentHTML('beforeend', `<div id="l160w" style="position:absolute;display:flex"><ui-button id="l160">${icon(lead, 'bell')}Alerts${icon(trail, 'plus')}</ui-button></div>`);
      const btn = doc.querySelector('#l160');
      await until(() => btn.matches(':defined'));
      await wait(100);
      try {
        const cs2 = win.getComputedStyle(btn), b = btn.getBoundingClientRect(), B = parseFloat(cs2.borderLeftWidth);
        const text = [...btn.childNodes].find((n) => n.nodeType === 3), range = doc.createRange();
        range.selectNodeContents(text);
        const t = range.getBoundingClientRect(), ls = parseFloat(cs2.letterSpacing) || 0, indent = parseFloat(cs2.textIndent) || 0;
        const real = { lead: t.left - indent - b.left - B, trail: b.right - B - t.right, label: t.width + indent, total: b.width, H: b.height };
        const svg = doc.querySelector('#sheet svg'), dim = (k) => svg.querySelector(`text[data-dim="${k}"]`);
        const drawn = { lead: num(dim('lead'), what + ' lead'), trail: num(dim('trail'), what + ' trail'), label: num(dim('label'), what + ' label'), total: num(dim('total'), what + ' total'), H: num(dim('H'), what + ' H') };
        for (const k of Object.keys(real)) near(drawn[k], real[k], `${what}: ${k}`);
        eq([dim('lead').getAttribute('data-kind'), dim('trail').getAttribute('data-kind')], [lead === 'none' ? 'end' : 'cell', trail === 'none' ? 'end' : 'cell'], `${what}: each end is named for what it is`);
        return { real, drawn, svg, ls };
      } finally { doc.querySelector('#l160w').remove(); }
    }
    const ENDS = [['md', 'sm'], ['lg', 'md'], ['none', 'sm'], ['md', 'none'], ['none', 'none']];
    for (const editorial of [false, true]) {
      for (const F of [10, 14, 22]) {
        for (const [lead, trail] of ENDS) {
          const shares = editorial ? { '/end/empty-share': 1 } : {};
          await both(F, lead, trail, shares, editorial, `${editorial ? 'Editorial' : 'default'} ${F}px ${lead}/${trail}`);
        }
      }
    }
    // The dials move the drawing: a wider cell and a wider empty end, each as the button reads it.
    const a = await both(14, 'md', 'md', {}, false, 'cell share 1');
    const b = await both(14, 'md', 'md', { '/end/cell-share': 1.5 }, false, 'cell share 1.5');
    near(b.drawn.lead - a.drawn.lead, 15, 'a cell of 1.5 H is half an H (15px at 14px text) wider');
    const c = await both(14, 'none', 'none', {}, false, 'end share 0.5');
    const d = await both(14, 'none', 'none', { '/end/empty-share': 1.5 }, false, 'end share 1.5');
    near(d.drawn.lead - c.drawn.lead, 30, 'an empty end of 1.5 H against 0.5 H is one H wider');
    // The inside height is drawn as the cell's height, and the bands stay on the label's span.
    await both(14, 'md', 'sm', {}, false, 'cell height');
    const svg = doc.querySelector('#sheet svg');
    eq(num(svg.querySelector('text[data-dim="inside"]'), 'inside'), 28, 'the cell is the inside height tall: H - 2B at 14px');
    eq(svg.querySelectorAll('rect.guide[data-end="cell"]').length, 2, 'two end cells are drawn');
  } finally { frame.remove(); }
});
