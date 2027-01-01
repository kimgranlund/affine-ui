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
    const SHARES = { '/end/cell-share': 1, '/end/empty-share': 0 };
    /** Draws the schematic for these ends, label and constants, and returns the real button's boxes beside the drawing's dimensions. */
    async function both(F, lead, trail, shares, editorial, what, word = 'Alerts') {
      host.style.setProperty('--type-label-case', editorial ? 'uppercase' : 'none');
      host.style.setProperty('--type-label-tracking', editorial ? '0.12em' : '0em');
      const cs = win.jig.changeSet();
      Object.assign(cs.context, { fontSize: F, leading: lead, trailing: trail, label: word });
      cs.changes = Object.entries(shares).filter(([p, v]) => v !== SHARES[p]).map(([path, to]) => ({ path, from: SHARES[path], to }));
      eq(win.jig.importSet(JSON.stringify(cs)), [], `${what}: the jig accepts the set`);
      await wait(50);
      const icon = (e, n) => (e === 'none' ? '' : `<ui-icon name="${n}" size="${e}"></ui-icon>`);
      host.insertAdjacentHTML('beforeend', `<div id="l160w" style="position:absolute;display:flex"><ui-button id="l160">${icon(lead, 'bell')}${word}${icon(trail, 'plus')}</ui-button></div>`);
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
    const c = await both(14, 'none', 'none', {}, false, 'end share 0');
    const d = await both(14, 'none', 'none', { '/end/empty-share': 1.5 }, false, 'end share 1.5');
    near(d.drawn.lead - c.drawn.lead, 35, 'an empty end of 1.5 H (45px at 14px text) against two margins (10px) is 35px wider');
    // One letter: the button is as wide as it is tall and the letter centred (D256), and so is the drawing.
    for (const F of [10, 14, 22]) await both(F, 'none', 'none', {}, false, `one letter ${F}px`, 'I');
    // The inside height is drawn as the cell's height, and two end cells are drawn.
    await both(14, 'md', 'sm', {}, false, 'cell height');
    const svg = doc.querySelector('#sheet svg');
    eq(num(svg.querySelector('text[data-dim="inside"]'), 'inside'), 28, 'the cell is the inside height tall: H - 2B at 14px');
    eq(svg.querySelectorAll('rect.guide[data-end="cell"]').length, 2, 'two end cells are drawn');
  } finally { frame.remove(); }
});

// L-163: what the review of L-160 found held by nothing, and the four end buttons on one line. Each assertion below is red on its own mutation of jig.js (the record lists them).
const framed = async (width = 1600) => {
  const frame = Object.assign(document.createElement('iframe'), { src: new URL('../../jig/dist/jig.html', import.meta.url).href });
  frame.style.cssText = `position:absolute;inline-size:${width}px;block-size:900px;border:0`;
  document.body.append(frame);
  await new Promise((r) => { frame.addEventListener('load', r, { once: true }); });
  const win = /** @type {any} */ (frame.contentWindow), doc = frame.contentDocument;
  await until(() => win.jig && doc.querySelector('#sheet svg'), 8000);
  return { frame, win, doc };
};
const setContext = (win, context, changes = []) => {
  const cs = win.jig.changeSet();
  Object.assign(cs.context, context);
  cs.changes = changes;
  return win.jig.importSet(JSON.stringify(cs));
};
const attr = (el, a) => parseFloat(el.getAttribute(a));
const closeTo = (a, b, what, tol = 0.02) => { if (!(Math.abs(a - b) <= tol)) throw new Error(`${what}: ${a}, expected ${b}`); };

await test('the jig panel offers none beside the icon sizes, the four end buttons sit on one line, and an end with none is drawn as the button draws it', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    for (const width of [1600, 400]) {
      frame.style.inlineSize = `${width}px`;
      await wait(100);
      for (const id of ['c-lead', 'c-trail']) {
        const buttons = [...doc.querySelectorAll(`#${id} ui-button`)], tops = buttons.map((b) => b.getBoundingClientRect().top);
        eq(buttons.map((b) => b.getAttribute('data-v')), ['sm', 'md', 'lg', 'none'], `${width}px: the buttons of ${id}`);
        eq(Math.max(...tops) - Math.min(...tops) <= 1, true, `${width}px: the four buttons of ${id} share one line (tops ${tops.map((t) => Math.round(t))})`);
      }
    }
    // Pressing none draws the button with no icon at that end, and the drawing with the button's empty end.
    const hero = doc.querySelector('#hero');
    eq(hero.querySelectorAll('ui-icon').length, 2, 'two icons to start with');
    doc.querySelector('#c-lead ui-button[data-v="none"]').click();
    await wait(60);
    eq([win.jig.changeSet().context.leading, hero.querySelectorAll('ui-icon').length], ['none', 1], 'none at the leading end: the context says so and the real button loses that icon');
    doc.querySelector('#c-trail ui-button[data-v="none"]').click();
    await wait(60);
    eq([win.jig.changeSet().context.trailing, hero.querySelectorAll('ui-icon').length], ['none', 0], 'none at both ends: a label alone');
    const svg = doc.querySelector('#sheet svg'), ends = [...svg.querySelectorAll(':scope > rect.guide[data-end="end"]')], edge = svg.querySelector(':scope > rect.edge');
    const Z = attr(edge, 'height') / hero.getBoundingClientRect().height, dim = (k) => parseFloat(svg.querySelector(`text[data-dim="${k}"]`).textContent.match(/[\d.]+$/)[0]);
    eq(ends.length, 2, 'an empty end is drawn at each end');
    closeTo(attr(ends[0], 'width') / Z, dim('lead'), 'the leading empty end is as wide as its dimension says');
    closeTo(attr(ends[1], 'width') / Z, dim('trail'), 'the trailing empty end is as wide as its dimension says');
    eq(svg.querySelectorAll(':scope > svg.glyph').length, 0, 'no glyph in an empty end');
  } finally { frame.remove(); }
});

await test('the jig schematic: the bands run the label, each glyph is the size and place the button draws it at under any cell share, and the label takes the theme\'s case, tracking and indent', async () => {
  const { frame, win, doc } = await framed(1600);
  const host = doc.querySelector('#host'), hero = doc.querySelector('#hero');
  try {
    const svgOf = () => doc.querySelector('#sheet svg');
    // The bands describe the label's line, so they run the label's span and no further.
    eq(setContext(win, { fontSize: 14, leading: 'md', trailing: 'sm', label: 'Alerts', zoom: 5 }), [], 'accepted');
    await wait(60);
    const em = svgOf().querySelector(':scope > rect.em'), bands = [...svgOf().querySelectorAll('rect.band')];
    eq(bands.length, 2, 'two bands');
    bands.forEach((b, i) => { closeTo(attr(b, 'x'), attr(em, 'x'), `band ${i} starts where the label does`); closeTo(attr(b, 'width'), attr(em, 'width'), `band ${i} is as wide as the label`); });
    // A glyph is the size the button draws it at (a cell narrower than the icon squeezes it), centred in its cell, and its dimension says that size.
    for (const share of [0.5, 1, 2]) {
      for (const F of [10, 14, 22]) {
        eq(setContext(win, { fontSize: F, leading: 'lg', trailing: 'md', label: 'Alerts', zoom: 5 }, share === 1 ? [] : [{ path: '/end/cell-share', from: 1, to: share }]), [], `share ${share} at ${F}px accepted`);
        await wait(60);
        const svg = svgOf(), edge = svg.querySelector(':scope > rect.edge'), Z = attr(edge, 'height') / hero.getBoundingClientRect().height;
        const cells = [...svg.querySelectorAll(':scope > rect.guide[data-end="cell"]')], glyphs = [...svg.querySelectorAll(':scope > svg.glyph')];
        const real = [...hero.querySelectorAll('ui-icon')].map((i) => (i.querySelector('svg') ?? i).getBoundingClientRect());
        const said = [...svg.querySelectorAll('text')].map((t) => t.textContent.match(/^icon-(sm|md|lg) ([\d.]+)$/)).filter(Boolean).map((m) => parseFloat(m[2]));
        eq([cells.length, glyphs.length, real.length], [2, 2, 2], `share ${share}, ${F}px: two cells, two glyphs`);
        glyphs.forEach((g, i) => {
          const c = cells[i], size = Math.min(real[i].width, real[i].height), what = `share ${share}, ${F}px, end ${i}`;
          closeTo(attr(g, 'width') / Z, size, `${what}: the glyph is the size the button draws it at`, 0.05);
          closeTo(attr(g, 'height') / Z, size, `${what}: the glyph is square`, 0.05);
          closeTo(attr(g, 'x') + attr(g, 'width') / 2, attr(c, 'x') + attr(c, 'width') / 2, `${what}: the glyph is centred across its cell`, 0.05);
          closeTo(attr(g, 'y') + attr(g, 'height') / 2, attr(c, 'y') + attr(c, 'height') / 2, `${what}: the glyph is centred down its cell`, 0.05);
          closeTo(said[i], size, `${what}: the dimension names the size drawn`, 0.05);
        });
      }
    }
    // The label as the button sets it: the theme's case and tracking, and the indent the tracking gives.
    host.style.setProperty('--type-label-case', 'uppercase');
    host.style.setProperty('--type-label-tracking', '0.12em');
    eq(setContext(win, { fontSize: 14, leading: 'md', trailing: 'sm', label: 'Alerts', zoom: 5 }), [], 'accepted');
    await wait(60);
    let label = svgOf().querySelector(':scope > text.label'), cs = win.getComputedStyle(label), e2 = svgOf().querySelector(':scope > rect.em');
    eq(cs.textTransform, 'uppercase', 'the drawn label is in capitals');
    closeTo(parseFloat(cs.letterSpacing), 0.12 * 14 * 5, 'the drawn label is tracked 0.12em at the zoom', 0.05);
    closeTo(attr(label, 'x') - attr(e2, 'x'), 0.12 * 14 * 5, 'the drawn label starts indented by its tracking', 0.05);
    host.style.setProperty('--type-label-case', 'none');
    host.style.setProperty('--type-label-tracking', '0em');
    eq(setContext(win, { fontSize: 14, leading: 'md', trailing: 'sm', label: 'Alerts', zoom: 5 }), [], 'accepted');
    await wait(60);
    label = svgOf().querySelector(':scope > text.label'); cs = win.getComputedStyle(label); e2 = svgOf().querySelector(':scope > rect.em');
    eq([cs.textTransform, parseFloat(cs.letterSpacing) || 0, attr(label, 'x') - attr(e2, 'x')], ['none', 0, 0], 'untracked, the label is as written and starts where its box does');
  } finally { frame.remove(); }
});

// L-163: the theme picker. A theme applies to the jig's canvas as a page applying it on its root would, and the drawing still equals the button.
await test('the jig offers every theme of the registry, Affine first; a theme reaches the canvas, the drawing and the dials, and a change set names it', async () => {
  const { frame, win, doc } = await framed(1600);
  const host = doc.querySelector('#host'), hero = doc.querySelector('#hero'), picker = doc.querySelector('#c-theme');
  try {
    // The registry's themes, read from its source: a file per theme, named by its id.
    const source = await (await fetch(new URL('../../tokens/themes/registry.ts', import.meta.url).href)).text();
    const ids = [...source.matchAll(/^import \w+ from '\.\/([\w-]+)\.theme\.ts';/gm)].map((m) => m[1]);
    eq(ids[0], 'affine', 'the registry starts with Affine');
    eq([...doc.querySelectorAll('#c-theme ui-option')].map((o) => o.getAttribute('value')), ids, 'the picker lists every theme of the registry in its order');
    eq([picker.value, host.hasAttribute('data-affine-theme'), doc.documentElement.hasAttribute('data-affine-theme'), win.jig.changeSet().context.theme], ['affine', false, false, 'affine'], 'Affine is the default and puts no attribute on the page');
    eq(doc.querySelector('#theme-tokens').textContent.includes('@import'), false, 'a theme\'s faces are not fetched: the page carries no @import for a theme');
    const cs = (el) => win.getComputedStyle(el);
    const px = (v) => parseFloat(v) || 0;
    /** The drawing's four lengths and the real button's, from the hero. */
    const equal = (what) => {
      const b = hero.getBoundingClientRect(), s = cs(hero), B = px(s.borderLeftWidth), text = [...hero.childNodes].find((n) => n.nodeType === 3), range = doc.createRange();
      range.selectNodeContents(text);
      const t = range.getBoundingClientRect(), indent = px(s.textIndent), svg = doc.querySelector('#sheet svg');
      const dim = (k) => parseFloat(svg.querySelector(`text[data-dim="${k}"]`).textContent.match(/-?[\d.]+$/)[0]);
      closeTo(dim('lead'), t.left - indent - b.left - B, `${what}: the leading length`);
      closeTo(dim('trail'), b.right - B - t.right, `${what}: the trailing length`);
      closeTo(dim('label'), t.width + indent, `${what}: the label`);
      closeTo(dim('total'), b.width, `${what}: the width`);
    };
    equal('Affine');
    eq([cs(hero).textTransform, px(cs(hero).letterSpacing)], ['none', 0], 'Affine: a label as written');
    // Pick Editorial through the picker.
    picker.value = 'editorial';
    picker.dispatchEvent(new win.Event('change', { bubbles: true }));
    await wait(100);
    eq([host.getAttribute('data-affine-theme'), doc.documentElement.getAttribute('data-affine-theme'), win.jig.changeSet().context.theme], ['editorial', 'editorial', 'editorial'], 'Editorial is on the canvas and the root, and in the context');
    eq(cs(hero).textTransform, 'uppercase', 'Editorial: the button\'s label is in capitals');
    closeTo(px(cs(hero).letterSpacing), 0.12 * 14, 'Editorial: tracked 0.12em', 0.01);
    equal('Editorial, both ends icons');
    const label = doc.querySelector('#sheet svg > text.label');
    eq(win.getComputedStyle(label).textTransform, 'uppercase', 'Editorial: the drawn label is in capitals too');
    eq(win.jig.changeSet().changes, [], 'the dials start from the theme: Editorial\'s empty end of a whole H is no change');
    const row = doc.querySelector('[data-jig-constant="/end/empty-share"]');
    eq(parseFloat(row.value), 1, 'the empty end dial reads the theme\'s 1');
    doc.querySelector('#c-lead ui-button[data-v="none"]').click();
    doc.querySelector('#c-trail ui-button[data-v="none"]').click();
    await wait(80);
    equal('Editorial, empty ends');
    const svg = doc.querySelector('#sheet svg'), H = hero.getBoundingClientRect().height;
    closeTo(parseFloat(svg.querySelector('text[data-dim="lead"]').textContent.match(/[\d.]+$/)[0]), H - 1, 'Editorial: an empty end is a whole H less a border');
    // The dials tune on top of the theme: a change names the theme's value as its from.
    eq(setContext(win, { leading: 'md', trailing: 'sm' }, [{ path: '/end/cell-share', from: 1, to: 1.5 }]), [], 'a change from the theme\'s base is accepted');
    await wait(80);
    equal('Editorial, cell share 1.5');
    eq(win.jig.changeSet().changes.map((c) => [c.path, c.from, c.to]), [['/end/cell-share', 1, 1.5]], 'the change set holds the dial against the theme');
    eq(setContext(win, {}, [{ path: '/end/empty-share', from: 0, to: 1.5 }]).length > 0, true, 'a change from Affine\'s value is refused under Editorial');
    // An import names a theme; an unknown one is refused and applies nothing.
    const before = win.jig.changeSet().context.theme;
    eq(setContext(win, { theme: 'no-such-theme' }).length > 0, true, 'an unknown theme is refused');
    eq([win.jig.changeSet().context.theme, host.getAttribute('data-affine-theme')], [before, 'editorial'], 'the refusal changed nothing');
    eq(setContext(win, { theme: 'affine' }), [], 'importing Affine');
    await wait(80);
    eq([picker.value, host.hasAttribute('data-affine-theme'), doc.documentElement.hasAttribute('data-affine-theme'), cs(hero).textTransform], ['affine', false, false, 'none'], 'Affine is back: the picker, the attributes and the label');
    equal('Affine again');
    // A colour theme reaches the roles; a material theme reaches the canvas.
    const accent = () => cs(doc.documentElement).getPropertyValue('--color-accent-9');
    const was = accent();
    picker.value = 'mauve-violet'; picker.dispatchEvent(new win.Event('change', { bubbles: true }));
    await wait(80);
    eq(accent() !== was, true, 'a colour theme changes the root\'s accent steps');
    picker.value = 'glass'; picker.dispatchEvent(new win.Event('change', { bubbles: true }));
    await wait(80);
    eq(host.getAttribute('data-material') !== null, true, 'a theme with a material puts it on the canvas');
    equal('Glass');
  } finally { frame.remove(); }
});

// L-165: a theme is the base the dials start from, so a switch keeps what was done on top of it.
await test('switching theme keeps a moved dial and the overrides, gives an unmoved dial the new theme\'s value, keeps the history and is one step Undo reverses', async () => {
  const { frame, win, doc } = await framed(1600);
  const picker = doc.querySelector('#c-theme'), undo = doc.querySelector('#undo'), redo = doc.querySelector('#redo');
  const dial = (p) => parseFloat(doc.querySelector(`[data-jig-constant="${p}"]`).value);
  const pick = async (id) => { picker.value = id; picker.dispatchEvent(new win.Event('change', { bubbles: true })); await wait(100); };
  const override = () => win.jig.changeSet().overrides.map((o) => [o.target, o.to, o.reason]);
  try {
    // On Affine: move the cell share (Editorial's is the same 1) and pin the card padding with a reason.
    const cs0 = win.jig.changeSet();
    cs0.changes = [{ path: '/end/cell-share', from: 1, to: 1.5 }];
    cs0.overrides = [{ target: "--levels-surface-padding", to: 37, at: 'x', reason: 'roomier' }];
    eq(win.jig.importSet(JSON.stringify(cs0)), [], 'the edits on Affine are accepted');
    await wait(80);
    eq([dial('/end/cell-share'), dial('/end/empty-share')], [1.5, 0], 'Affine: the moved dial and the unmoved one');
    const mine = override();
    await pick('editorial');
    eq([dial('/end/cell-share'), dial('/end/empty-share')], [1.5, 1], 'the moved dial keeps its value, the unmoved one reads Editorial\'s');
    eq(override(), mine, 'the override and its reason are kept');
    eq(win.jig.changeSet().changes.map((c) => [c.path, c.from, c.to]), [['/end/cell-share', 1, 1.5]], 'the exported change is the moved dial, read from Editorial\'s base');
    eq([undo.disabled, redo.disabled], [false, true], 'Undo is enabled after the switch');
    undo.click(); await wait(100);
    eq([picker.value, win.jig.changeSet().context.theme, doc.documentElement.hasAttribute('data-affine-theme')], ['affine', 'affine', false], 'one Undo is back on Affine');
    eq([dial('/end/cell-share'), dial('/end/empty-share')], [1.5, 0], 'with the moved dial still moved and the other Affine\'s');
    eq(override(), mine, 'and the override');
    eq(win.jig.changeSet().changes.map((c) => [c.path, c.from, c.to]), [['/end/cell-share', 1, 1.5]], 'Affine\'s changes again');
    eq(redo.disabled, false, 'Redo is enabled');
    redo.click(); await wait(100);
    eq([picker.value, win.jig.changeSet().context.theme, dial('/end/cell-share'), dial('/end/empty-share')], ['editorial', 'editorial', 1.5, 1], 'Redo returns to Editorial');
    // The history survived the switch: the import's own step is still below it.
    undo.click(); await wait(80); undo.click(); await wait(100);
    eq([dial('/end/cell-share'), override().length], [1, 0], 'two Undos reach the state before the edits: the history was kept');
  } finally { frame.remove(); }
});

// L-169, L-170: a dial the user touched keeps its value across a switch there and back, even when the value equals the other theme's base. Four tests read the dial where the touched set decides it, on the other theme and back, with Affine's 0 and Editorial's 1 for the empty end share; the export test reads text and the Reset test reads Soft and Roomy's card factor. Each mutation the record lists is red on a line here.
const EMPTY = '/end/empty-share', CELL = '/end/cell-share';
/** Runs one scenario in a jig of its own. */
const scenario = async (fn) => {
  const { frame, win, doc } = await framed(1600);
  try {
    const picker = doc.querySelector('#c-theme');
    await fn({
      win, doc,
      dial: (p) => parseFloat(doc.querySelector(`[data-jig-constant="${p}"]`).value),
      pick: async (id) => { picker.value = id; picker.dispatchEvent(new win.Event('change', { bubbles: true })); await wait(100); },
      type: async (p, v) => { const n = doc.querySelector(`[data-jig-constant="${p}"]`); n.value = String(v); n.dispatchEvent(new win.Event('change', { bubbles: true })); await wait(80); },
      click: async (sel) => { doc.querySelector(sel).click(); await wait(100); },
      changes: () => win.jig.changeSet().changes.map((c) => [c.path, c.from, c.to]),
    });
  } finally { frame.remove(); }
};

await test('a dial typed to Editorial\'s base value survives Affine, Editorial, Affine', async () => {
  await scenario(async ({ dial, pick, type, click, changes }) => {
    await type(EMPTY, 1);
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'typed 1 on Affine (default 0)');
    await pick('editorial');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 1, 1]]], 'on Editorial it is Editorial\'s own value and still a change, from equal to to (D103)');
    await pick('affine');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'back on Affine the touched dial is still 1 and still a change');
    await pick('editorial'); await pick('affine');
    eq(dial(EMPTY), 1, 'and again');
    // Undo of the last two switches lands on the state before the first, where the dial is touched: Undo restores the set with the values.
    await click('#undo'); await click('#undo');
    eq(dial(EMPTY), 1, 'Undo twice: the dial still reads 1');
    await pick('editorial'); await pick('affine');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'after Undo, there and back: the dial is still touched');
  });
});

await test('Undo and Redo give back the touched set they stamped, and a dial left untouched follows the theme', async () => {
  await scenario(async ({ dial, pick, type, click, changes }) => {
    await type(EMPTY, 0.75); await click('#undo');
    eq(dial(EMPTY), 0, 'edit, Undo: the dial reads Affine\'s');
    await pick('editorial');
    eq([dial(EMPTY), changes()], [1, []], 'Undo restored the empty set: the dial follows Editorial');
    await pick('affine');
    eq([dial(EMPTY), changes()], [0, []], 'and Affine again');
  });
  await scenario(async ({ dial, pick, type, click, changes }) => {
    await type(EMPTY, 1); await click('#undo'); await click('#redo');
    await pick('editorial'); await pick('affine');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'edit, Undo, Redo, there and back: Redo restored the touched dial');
  });
});

await test('Reset all clears the touched set, and Undo of it gives the set back', async () => {
  await scenario(async ({ dial, pick, type, click, changes }) => {
    await type(EMPTY, 0.75); await click('#reset-all');
    eq(dial(EMPTY), 0, 'Reset all: Affine\'s');
    await pick('editorial');
    eq([dial(EMPTY), changes()], [1, []], 'after Reset all no dial is touched: the dial reads Editorial\'s 1, not a kept 0');
    await pick('affine');
    eq([dial(EMPTY), changes()], [0, []], 'and Affine\'s on the way back');
  });
  await scenario(async ({ dial, pick, type, click, changes }) => {
    await type(EMPTY, 1); await click('#reset-all'); await click('#undo');
    eq(dial(EMPTY), 1, 'edit, Reset all, Undo: the dial is back');
    await pick('editorial'); await pick('affine');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'and still touched: Undo restored the set');
  });
});

await test('an import replaces the touched set with its own changes', async () => {
  await scenario(async ({ win, dial, pick, type, changes }) => {
    await type(EMPTY, 1);
    const cs = win.jig.changeSet(); cs.changes = [{ path: CELL, from: 1, to: 1.5 }];
    eq(win.jig.importSet(JSON.stringify(cs)), [], 'an import with one change');
    await wait(100);
    eq([dial(EMPTY), dial(CELL)], [0, 1.5], 'the import went onto the base: the typed dial is gone, the imported one is set');
    await pick('editorial');
    eq([dial(EMPTY), dial(CELL), changes()], [1, 1.5, [[CELL, 1, 1.5]]], 'the earlier touched dial is cleared (it follows Editorial), the imported one is kept');
    await pick('affine');
    eq([dial(EMPTY), dial(CELL), changes()], [0, 1.5, [[CELL, 1, 1.5]]], 'and on the way back');
  });
});

// L-172 (D103): a touched dial at the picked theme's own value is a change: a row, a Reset, an export entry with from equal to to.
const rowOf = (doc, p) => doc.querySelector(`[data-jig-constant="${p}"]`).closest('.k');
const wasText = (doc, p) => { const w = rowOf(doc, p).querySelector('.was'); return w.hidden ? null : w.querySelector('span').textContent; };

await test('a dial set to the picked theme\'s own value has a row, a Reset and an export entry, and typing it again keeps it', async () => {
  await scenario(async ({ doc, dial, pick, type, changes }) => {
    await type(EMPTY, 1); await pick('editorial');
    eq([dial(EMPTY), wasText(doc, EMPTY), changes()], [1, 'was 1, now 1', [[EMPTY, 1, 1]]], 'on Editorial: a row reading was 1, now 1, and an entry with from equal to to');
    await type(EMPTY, 1);
    eq([wasText(doc, EMPTY), changes()], ['was 1, now 1', [[EMPTY, 1, 1]]], 'typing the same value again does not hide it');
    await pick('affine'); await pick('editorial'); await pick('affine');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'and it is touched still');
  });
  await scenario(async ({ doc, dial, pick, type, changes }) => {
    await type(EMPTY, 1); await type(EMPTY, 0);
    eq([wasText(doc, EMPTY), changes()], ['was 0, now 0', [[EMPTY, 0, 0]]], 'a dial typed back to the base is a set too: only a Reset untouches it');
    await pick('editorial');
    eq([dial(EMPTY), changes()], [0, [[EMPTY, 1, 0]]], 'so it keeps 0 on Editorial');
  });
});

await test('a dial\'s own Reset and Reset all untouch a dial at the theme\'s own value, and each is exactly one Undo step (a third Undo reaches the step before it)', async () => {
  await scenario(async ({ doc, dial, pick, type, click, changes }) => {
    const theme = () => doc.querySelector('#c-theme').value;
    await type(EMPTY, 1); await pick('editorial');
    doc.querySelector(`[data-jig-constant="${EMPTY}"]`).closest('.k').querySelector('.was ui-button').click(); await wait(100);
    eq([wasText(doc, EMPTY), changes()], [null, []], 'its Reset takes the row and the entry away');
    await pick('affine');
    eq(dial(EMPTY), 0, 'and the dial follows the theme again');
    await click('#undo'); await click('#undo');
    eq([wasText(doc, EMPTY), changes()], ['was 1, now 1', [[EMPTY, 1, 1]]], 'two Undos (the switch back, the Reset): the touched dial is back');
    await click('#undo');
    eq(theme(), 'affine', 'a third Undo undoes the switch to Editorial: the Reset took exactly one step');
  });
  await scenario(async ({ doc, dial, pick, type, click, changes }) => {
    const theme = () => doc.querySelector('#c-theme').value;
    await type(EMPTY, 1); await pick('editorial'); await click('#reset-all');
    eq([wasText(doc, EMPTY), changes()], [null, []], 'Reset all takes the row away');
    await pick('affine');
    eq(dial(EMPTY), 0, 'and the dial follows the theme');
    await click('#undo');
    await click('#undo');
    eq(changes(), [[EMPTY, 1, 1]], 'Undo of the Reset all gives it back');
    await click('#undo');
    eq(theme(), 'affine', 'a third Undo undoes the switch to Editorial: Reset all took exactly one step');
  });
});

await test('the export lists a change whose from equals its to, the import brings it back touched, and Copy as prompt carries it', async () => {
  await scenario(async ({ win, doc, dial, pick, type, click, changes }) => {
    await type(EMPTY, 1); await pick('editorial');
    const cs = win.jig.changeSet();
    eq(cs.changes.map((c) => [c.path, c.from, c.to]), [[EMPTY, 1, 1]], 'the export names it');
    let got = '';
    Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { got = t; return Promise.resolve(); } } });
    await click('#copy-prompt');
    eq(JSON.parse(/```json\n([\s\S]*?)```/.exec(got)[1]).changes.map((c) => [c.path, c.from, c.to]), [[EMPTY, 1, 1]], 'the prompt carries it');
    await click('#reset-all'); await pick('affine');
    eq([dial(EMPTY), changes()], [0, []], 'cleared, on Affine');
    eq(win.jig.importSet(JSON.stringify(cs)), [], 'the import accepts it');
    await wait(100);
    eq([win.jig.changeSet().context.theme, dial(EMPTY), wasText(doc, EMPTY), changes()], ['editorial', 1, 'was 1, now 1', [[EMPTY, 1, 1]]], 'it is back, on Editorial, as a change');
    await pick('affine');
    eq([dial(EMPTY), changes()], [1, [[EMPTY, 0, 1]]], 'and touched: it kept its value to Affine');
  });
});

await test('an import that switches theme keeps the history, and is one Undo step that restores the theme, the dials and the touched set', async () => {
  await scenario(async ({ win, doc, dial, pick, type, click, changes }) => {
    await type(CELL, 1.5); await type(EMPTY, 0.75);
    const was = changes();
    const cs = win.jig.changeSet(); cs.context.theme = 'editorial'; cs.changes = [{ path: EMPTY, from: 1, to: 1.5 }];
    eq(win.jig.importSet(JSON.stringify(cs)), [], 'an import that names Editorial');
    await wait(100);
    eq([win.jig.changeSet().context.theme, doc.querySelector('#undo').disabled, changes()], ['editorial', false, [[EMPTY, 1, 1.5]]], 'Editorial is picked and Undo is enabled');
    await click('#undo');
    eq([win.jig.changeSet().context.theme, doc.querySelector('#c-theme').value, changes(), dial(CELL), dial(EMPTY)], ['affine', 'affine', was, 1.5, 0.75], 'one Undo restores the theme, the dials and the touched set');
    await click('#undo');
    eq([changes(), dial(EMPTY)], [[[CELL, 1, 1.5]], 0], 'the history below the import is kept: a second Undo undoes the edit before it');
    await click('#redo'); await click('#redo');
    eq([win.jig.changeSet().context.theme, changes()], ['editorial', [[EMPTY, 1, 1.5]]], 'Redo twice is the import again');
  });
});

await test('the export\'s base.source says a theme\'s constants are in its file under tokens/themes/, and the prompt\'s step 1 reads base.source and each change\'s home; the same text under Affine and Editorial', async () => {
  await scenario(async ({ win, pick, click }) => {
    let got = '';
    Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { got = t; return Promise.resolve(); } } });
    for (const id of ['affine', 'editorial']) {
      await pick(id);
      const source = win.jig.changeSet().base.source;
      eq([id, source.includes('tokens/themes/'), source.includes('context.theme')], [id, true, true], `${id}: base.source says a theme's constants are in its file under tokens/themes/, and when`);
      got = ''; await click('#copy-prompt');
      eq([id, got.includes('1. base.source and each change\'s home name where the constants live.')], [id, true], `${id}: the prompt's step 1 reads base.source and each change's home`);
      const at2 = got.indexOf('\n2. '), at3 = got.indexOf('\n3. '), step2 = got.slice(at2, at3); // step 2 alone, so a copy of the sentence elsewhere in the prompt cannot hold this
      eq([id, at2 >= 0 && at3 > at2, step2.includes('(skip one whose from equals its to: it moved nothing')], [id, true, true], `${id}: the prompt's step 2 tells an agent to skip a change whose from equals its to (D105)`);
    }
  });
});

await test('a dial\'s own Reset returns it to the theme\'s base whatever the snap stops, Snap on', async () => {
  await scenario(async ({ win, doc, dial, pick, type, changes }) => {
    const CARD = '/surface/card-factor';
    await pick('soft-roomy');
    const base = dial(CARD);
    await type(CARD, 1);
    eq([base !== 1, dial(CARD)], [true, 1], 'Soft and Roomy\'s card factor is off 1 and 1 is typed');
    doc.querySelector(`[data-jig-constant="${CARD}"]`).closest('.k').querySelector('.was ui-button').click();
    await wait(100);
    eq([dial(CARD), changes()], [base, []], 'its Reset returns it to the theme\'s base, not to the nearest snap stop');
    // Undo after the Reset undoes the Reset and only it; a second Undo undoes the typing.
    doc.querySelector('#undo').click(); await wait(100);
    eq(dial(CARD), 1, 'Undo after the Reset is back on the typed value');
    doc.querySelector('#undo').click(); await wait(100);
    eq(dial(CARD), base, 'a second Undo undoes the typing: the Reset was exactly one step');
    doc.querySelector('#redo').click(); await wait(100);
    eq(dial(CARD), 1, 'the first Redo is the typing again');
    doc.querySelector('#redo').click(); await wait(100);
    eq(dial(CARD), base, 'the second Redo is the Reset again');
    // A Reset untouches the dial, so it follows the other theme.
    await pick('affine');
    eq([dial(CARD), changes()], [1, []], 'after the Reset, Affine leaves the dial at its own 1 with no change');
  });
});

// L-167 (D101): a change set made under a theme applies to that theme's file, and the notes of the review of L-162 to L-164. Each block is red on its own mutation of jig.js (the record lists them).
const THEMES_JSON = (doc) => JSON.parse(doc.querySelector('[data-part="themes"]').textContent);
const pickTheme = async (win, doc, id) => { const p = doc.querySelector('#c-theme'); p.value = id; p.dispatchEvent(new win.Event('change', { bubbles: true })); await wait(100); };
const dialOf = (doc, p) => parseFloat(doc.querySelector(`[data-jig-constant="${p}"]`).value);
const importAs = (win, theme, changes, extra = {}) => {
  const cs = win.jig.changeSet();
  cs.context.theme = theme;
  cs.changes = changes;
  Object.assign(cs, extra);
  return win.jig.importSet(JSON.stringify(cs));
};
/** Starts the block again in the same document, with its themes part as given (null removes it). */
const reconnect = async (doc, themesText) => {
  const block = doc.querySelector('block-jig'), parent = block.parentNode, next = block.nextSibling, part = block.querySelector('[data-part="themes"]');
  if (part && themesText === null) part.remove(); else if (part) part.textContent = themesText;
  block.remove();
  await wait(50);
  parent.insertBefore(block, next);
  await until(() => doc.querySelector('#sheet svg'), 8000);
  await wait(200);
};

await test('an import that names a theme reads from against that theme, makes it the base the dials start from, and keeps the history', async () => {
  const { frame, win, doc } = await framed(1600);
  const undo = doc.querySelector('#undo');
  try {
    eq(setContext(win, {}, [{ path: '/end/cell-share', from: 1, to: 1.5 }]), [], 'an edit on Affine');
    await wait(60);
    eq(undo.disabled, false, 'it is a step of history');
    // Editorial's empty end is 1, Affine's 0.
    eq(importAs(win, 'editorial', [{ path: '/end/empty-share', from: 0, to: 1.5 }]).length > 0, true, 'a from that is Affine\'s value is refused under Editorial');
    eq(win.jig.changeSet().context.theme, 'affine', 'and the refusal switched nothing');
    eq(importAs(win, 'editorial', [{ path: '/end/empty-share', from: 1, to: 1.5 }]), [], 'a from that is Editorial\'s value is accepted');
    await wait(80);
    eq(win.jig.changeSet().context.theme, 'editorial', 'the set\'s theme is picked');
    eq([dialOf(doc, '/end/empty-share'), dialOf(doc, '/end/cell-share')], [1.5, 1], 'the moved dial is the set\'s, the other reads Editorial\'s base, not the edits made on Affine');
    eq(win.jig.changeSet().changes.map((c) => [c.path, c.from, c.to]), [['/end/empty-share', 1, 1.5]], 'the exported from is the theme\'s value');
    eq(undo.disabled, false, 'the history before it is kept (D104)');
    // Without a change, the dial reads the theme's own value.
    eq(importAs(win, 'affine', []), [], 'back to Affine');
    await wait(80);
    eq(importAs(win, 'editorial', []), [], 'Editorial with no change');
    await wait(80);
    eq([dialOf(doc, '/end/empty-share'), win.jig.changeSet().changes], [1, []], 'an unmoved dial reads Editorial\'s 1 and is no change');
    // The same theme keeps the history.
    eq(importAs(win, 'editorial', [{ path: '/end/empty-share', from: 1, to: 1.5 }]), [], 'an import onto the theme already picked');
    await wait(60);
    eq(undo.disabled, false, 'is a step');
  } finally { frame.remove(); }
});

await test('a refused import that names another theme leaves the dials\' inline styles and the picked theme as they were', async () => {
  const { frame, win, doc } = await framed(1600);
  const host = doc.querySelector('#host'), root = doc.documentElement;
  try {
    eq(setContext(win, {}, [{ path: '/end/cell-share', from: 1, to: 1.5 }]), [], 'a moved dial on Affine');
    await wait(60);
    const inline = () => host.style.getPropertyValue('--control-end-cell-share');
    eq(inline() !== '', true, 'the dial is written on the canvas');
    const was = inline();
    eq(importAs(win, 'editorial', [{ path: '/no/such/constant', from: 0, to: 1 }]).length > 0, true, 'a set naming Editorial and a constant that is none is refused');
    eq(inline(), was, 'the moved dial is still written on the canvas');
    eq([host.hasAttribute('data-affine-theme'), root.hasAttribute('data-affine-theme'), win.jig.changeSet().context.theme], [false, false, 'affine'], 'Affine is still the theme read, on the canvas and the root');
    await pickTheme(win, doc, 'editorial');
    eq(importAs(win, 'mauve-violet', [{ path: '/no/such/constant', from: 0, to: 1 }]).length > 0, true, 'a refusal naming a third theme');
    eq([host.getAttribute('data-affine-theme'), root.getAttribute('data-affine-theme'), win.jig.changeSet().context.theme], ['editorial', 'editorial', 'editorial'], 'Editorial stays on the canvas, the root and in the context');
    eq(inline() !== '', true, 'the dial\'s inline style survived this one too');
  } finally { frame.remove(); }
});

await test('the picker\'s sentence is the picked theme\'s, and a block that starts again starts from Affine\'s base whatever the last start left', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    const note = doc.querySelector('#theme-note');
    const themes = THEMES_JSON(doc);
    eq(themes.length > 1, true, 'themes to pick');
    for (const t of themes) {
      await pickTheme(win, doc, t.id);
      eq([note.textContent, note.textContent.length > 0], [t.sentence, true], `${t.id}: the sentence under the picker`);
    }
    // Editorial is on, a dial moved: the block starts again, and its base is Affine's.
    await pickTheme(win, doc, 'editorial');
    eq(setContext(win, {}, [{ path: '/end/cell-share', from: 1, to: 1.5 }]), [], 'a moved dial under Editorial');
    await wait(60);
    await reconnect(doc, doc.querySelector('[data-part="themes"]').textContent);
    const host = doc.querySelector('#host');
    eq([host.hasAttribute('data-affine-theme'), doc.documentElement.hasAttribute('data-affine-theme'), doc.querySelector('#c-theme').value, win.jig.changeSet().context.theme], [false, false, 'affine', 'affine'], 'Affine again');
    eq([dialOf(doc, '/end/empty-share'), dialOf(doc, '/end/cell-share'), win.jig.changeSet().changes], [0, 1, []], 'the base was read as Affine\'s: no theme\'s constants, no moved dial');
  } finally { frame.remove(); }
});

await test('the block always accepts its own export: with a themes part that is empty, invalid, removed or whole', async () => {
  const { frame, doc } = await framed(1600);
  try {
    const whole = doc.querySelector('[data-part="themes"]').textContent;
    for (const [what, text] of [['empty', ''], ['an empty list', '[]'], ['not JSON', 'not json'], ['removed', null], ['whole', whole]]) {
      await reconnect(doc, text);
      const w = doc.defaultView;
      const set = w.jig.changeSet();
      eq(set.context.theme, 'affine', `${what}: the export names Affine`);
      eq(w.jig.importSet(JSON.stringify(set)), [], `${what}: the block accepts its own export`);
    }
  } finally { frame.remove(); }
});

await test('no shipped theme with no change fails a rule of the contract or a proposed rule', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    for (const t of THEMES_JSON(doc)) {
      await pickTheme(win, doc, t.id);
      const cs = win.jig.changeSet();
      eq([t.id, cs.changes.length, cs.checks.contract.failures, cs.checks.proposed.failures, cs.checks.proposed.passed], [t.id, 0, [], [], true], `${t.id}: no change, no failed rule of the contract and none proposed`);
    }
  } finally { frame.remove(); }
});

await test('the four end buttons sit on one line at the width of the site\'s Tune at a 400px window (a 278px frame)', async () => {
  const { frame, doc } = await framed(278);
  try {
    const panel = doc.querySelector('aside.jig').getBoundingClientRect();
    for (const id of ['c-lead', 'c-trail']) {
      const rects = [...doc.querySelectorAll(`#${id} ui-button`)].map((b) => b.getBoundingClientRect());
      eq(rects.length, 4, `${id}: four buttons`);
      eq(Math.max(...rects.map((r) => r.top)) - Math.min(...rects.map((r) => r.top)) <= 1, true, `${id}: one line (tops ${rects.map((r) => Math.round(r.top))})`);
      eq(Math.max(...rects.map((r) => r.right)) <= panel.right + 0.5, true, `${id}: the last button ends inside the panel (${Math.round(Math.max(...rects.map((r) => r.right)))} of ${Math.round(panel.right)})`);
    }
  } finally { frame.remove(); }
});

await test('the jig\'s own stage tabs keep their case and tracking under a theme that sets them, while the canvas\'s buttons take the theme', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    await pickTheme(win, doc, 'editorial');
    const cs = (el) => win.getComputedStyle(el);
    eq(cs(doc.querySelector('#hero')).textTransform, 'uppercase', 'the canvas\'s button is in capitals');
    const tabs = [...doc.querySelectorAll('#tabs ui-button[role="tab"]')];
    eq(tabs.length > 1, true, 'the stage tabs');
    for (const t of tabs) eq([cs(t).textTransform, parseFloat(cs(t).letterSpacing) || 0], ['none', 0], `the tab ${t.textContent.trim()} is as written`);
  } finally { frame.remove(); }
});

await test('Copy as prompt names the group stylesheet under Affine and the theme\'s file under another theme, never both', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    let got = '';
    Object.defineProperty(win.navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { got = t; return Promise.resolve(); } } });
    const prompt = async () => { got = ''; doc.querySelector('#copy-prompt').click(); await wait(60); return got; };
    const sheets = (text) => text.match(/tokens\/[\w-]+\/[\w.-]+\.css/g) ?? [];
    eq(setContext(win, {}, [{ path: '/end/cell-share', from: 1, to: 1.5 }]), [], 'a change on Affine');
    await wait(60);
    let text = await prompt();
    eq([sheets(text).length > 0, text.includes('.theme.ts')], [true, false], 'Affine: the group stylesheet in home, and no theme file');
    eq(text.includes('manifest'), true, 'Affine: the manifest default is named');
    await pickTheme(win, doc, 'editorial');
    eq(setContext(win, {}, [{ path: '/end/cell-share', from: 1, to: 1.5 }]), [], 'a change on Editorial');
    await wait(60);
    text = await prompt();
    eq(text.includes('tokens/themes/editorial.theme.ts'), true, 'Editorial: the theme\'s file is named');
    eq(sheets(text), [], 'Editorial: no group stylesheet is named');
    eq(JSON.parse(/```json\n([\s\S]*?)```/.exec(text)[1]).changes.map((c) => c.home), ['tokens/themes/editorial.theme.ts --control-end-cell-share'], 'each change\'s home is the theme\'s file and the property');
    eq(/If the value there is not from, stop/.test(text), true, 'the guard stays: against the theme\'s value');
    eq([/no group stylesheet or token manifest/.test(text), text.includes('that group\'s token manifest')], [true, false], 'Editorial: the prompt says to edit no group stylesheet or token manifest');
  } finally { frame.remove(); }
});

const PANEL_SNAPSHOT = `
<div id="constants">
<div class="kgroup">
<div class="kg-title">Slot</div>
<p class="kg-note">Moves every size of every component.</p>
<div class="k">
<label for="k-slot-slope" title="Drag to scrub">Slope</label>
<ui-slider id="k-slot-slope-range" min="1" max="3" step="0.05" aria-label="Slot, Slope slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-slot-slope" min="1" max="3" step="0.05" unit="×F" aria-label="Slot, Slope" data-jig-constant="/slot/slope">
<span data-part="unit" data-created="" aria-hidden="true">×F</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Slot, Slope" aria-valuemin="1" aria-valuemax="3" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Slot, Slope" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-slot-offset" title="Drag to scrub">Offset</label>
<ui-slider id="k-slot-offset-range" min="-24" max="8" step="1" aria-label="Slot, Offset slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-slot-offset" min="-24" max="8" step="1" unit="px" aria-label="Slot, Offset" data-jig-constant="/slot/offset">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Slot, Offset" aria-valuemin="-24" aria-valuemax="8" inputmode="decimal" aria-valuenow="-8">-8</span>
</ui-number>
<div class="was" hidden="">
<span>was -8, now -8</span>
<ui-button aria-label="Reset Slot, Offset" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Stroke</div>
<p class="kg-note">A fixed length. It does not scale with the font size.</p>
<div class="k">
<label for="k-border-width" title="Drag to scrub">Width</label>
<ui-slider id="k-border-width-range" min="0" max="4" step="0.5" aria-label="Stroke, Width slider" data-tabindex="kit" tabindex="0" style="--pn: 0.25;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-border-width" min="0" max="4" step="0.5" unit="px" aria-label="Stroke, Width" data-jig-constant="/border-width">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Stroke, Width" aria-valuemin="0" aria-valuemax="4" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Stroke, Width" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Margins &amp; gutters</div>
<p class="kg-note">The space around and between parts. One amount scales both.</p>
<div class="k">
<label for="k-mg-amount" title="Drag to scrub">Amount</label>
<ui-slider id="k-mg-amount-range" min="0" max="4" step="0.05" aria-label="Margins &amp; gutters, Amount slider" data-tabindex="kit" tabindex="0" style="--pn: 0.25;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-mg-amount" min="0" max="4" step="0.05" unit="" aria-label="Margins &amp; gutters, Amount" data-jig-constant="/mg/amount">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Margins &amp; gutters, Amount" aria-valuemin="0" aria-valuemax="4" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× (S − F + offset)</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Margins &amp; gutters, Amount" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-mg-margin-offset" title="Drag to scrub">Offset</label>
<ui-slider id="k-mg-margin-offset-range" min="-8" max="8" step="0.5" aria-label="Margins &amp; gutters, Offset slider" data-tabindex="kit" tabindex="0" style="--pn: 0.4375;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-mg-margin-offset" min="-8" max="8" step="0.5" unit="px" aria-label="Margins &amp; gutters, Offset" data-jig-constant="/mg/margin-offset">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Margins &amp; gutters, Offset" aria-valuemin="-8" aria-valuemax="8" inputmode="decimal" aria-valuenow="-1">-1</span>
</ui-number>
<div class="was" hidden="">
<span>was -1, now -1</span>
<ui-button aria-label="Reset Margins &amp; gutters, Offset" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Radius</div>
<p class="kg-note">The control corner as its own line in F, capped at a pill. A card's corner is a share of H; a dialog adds one corner step: nested, control, card, dialog.</p>
<div class="k">
<label for="k-radius-slope" title="Drag to scrub">Slope</label>
<ui-slider id="k-radius-slope-range" min="0" max="3" step="0.05" aria-label="Radius, Slope slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-radius-slope" min="0" max="3" step="0.05" unit="×F" aria-label="Radius, Slope" data-jig-constant="/radius/slope">
<span data-part="unit" data-created="" aria-hidden="true">×F</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Radius, Slope" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Radius, Slope" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-radius-offset" title="Drag to scrub">Offset</label>
<ui-slider id="k-radius-offset-range" min="-24" max="24" step="1" aria-label="Radius, Offset slider" data-tabindex="kit" tabindex="0" style="--pn: 0.375;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-radius-offset" min="-24" max="24" step="1" unit="px" aria-label="Radius, Offset" data-jig-constant="/radius/offset">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Radius, Offset" aria-valuemin="-24" aria-valuemax="24" inputmode="decimal" aria-valuenow="-6">-6</span>
</ui-number>
<div class="was" hidden="">
<span>was -6, now -6</span>
<ui-button aria-label="Reset Radius, Offset" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-surface-radius-factor" title="Drag to scrub">Card corner ƒ</label>
<ui-slider id="k-surface-radius-factor-range" min="0" max="1" step="0.5" aria-label="Radius, Card corner ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-surface-radius-factor" min="0" max="1" step="0.5" unit="" aria-label="Radius, Card corner ƒ" data-jig-constant="/surface/radius-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Radius, Card corner ƒ" aria-valuemin="0" aria-valuemax="1" inputmode="decimal" aria-valuenow="0.5">0.5</span>
</ui-number>
<div class="hint">× height · 0.5 is H ÷ 2; share × H must be whole</div>
<div class="was" hidden="">
<span>was 0.5, now 0.5</span>
<ui-button aria-label="Reset Radius, Card corner ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-surface-corner-factor" title="Drag to scrub">Corner step</label>
<ui-slider id="k-surface-corner-factor-range" min="0" max="3" step="0.25" aria-label="Radius, Corner step slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-surface-corner-factor" min="0" max="3" step="0.25" unit="" aria-label="Radius, Corner step" data-jig-constant="/surface/corner-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Radius, Corner step" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× margin · a dialog's corner over a card's</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Radius, Corner step" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Type</div>
<p class="kg-note">Six roles, each a line in F. sm and lg are the same scale read at smaller and larger text, so roles never collide within a size.</p>
<div class="k">
<label for="k-type-size-step" title="Drag to scrub">Size step</label>
<ui-slider id="k-type-size-step-range" min="0" max="4" step="1" aria-label="Type, Size step slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-size-step" min="0" max="4" step="1" unit="px" aria-label="Type, Size step" data-jig-constant="/type/size-step">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type, Size step" aria-valuemin="0" aria-valuemax="4" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="hint">sm = the scale at F − step, lg at F + step</div>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Type, Size step" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-type-role-gap" title="Drag to scrub">Role gap</label>
<ui-slider id="k-type-role-gap-range" min="0" max="6" step="1" aria-label="Type, Role gap slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-role-gap" min="0" max="6" step="1" unit="px" aria-label="Type, Role gap" data-jig-constant="/type/role-gap">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type, Role gap" aria-valuemin="0" aria-valuemax="6" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="hint">least distance between neighbouring roles</div>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Type, Role gap" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-type-floor" title="Drag to scrub">Floor</label>
<ui-slider id="k-type-floor-range" min="6" max="14" step="1" aria-label="Type, Floor slider" data-tabindex="kit" tabindex="0" style="--pn: 0.375;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-floor" min="6" max="14" step="1" unit="px" aria-label="Type, Floor" data-jig-constant="/type/floor">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type, Floor" aria-valuemin="6" aria-valuemax="14" inputmode="decimal" aria-valuenow="9">9</span>
</ui-number>
<div class="hint">no text is set smaller</div>
<div class="was" hidden="">
<span>was 9, now 9</span>
<ui-button aria-label="Reset Type, Floor" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Space tiers</div>
<p class="kg-note">A tier does two things. It sets the text larger, so everything derived from F grows. And it multiplies the space around content: in full at the page, by half inside a card.</p>
<div class="k">
<label for="k-tier-content" title="Drag to scrub">Content</label>
<ui-slider id="k-tier-content-range" min="1" max="8" step="0.5" aria-label="Space tiers, Content slider" data-tabindex="kit" tabindex="0" style="--pn: 0.07142857142857142;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-tier-content" min="1" max="8" step="0.5" unit="×" aria-label="Space tiers, Content" data-jig-constant="/tier/content">
<span data-part="unit" data-created="" aria-hidden="true">×</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Space tiers, Content" aria-valuemin="1" aria-valuemax="8" inputmode="decimal" aria-valuenow="1.5">1.5</span>
</ui-number>
<div class="was" hidden="">
<span>was 1.5, now 1.5</span>
<ui-button aria-label="Reset Space tiers, Content" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-tier-brand" title="Drag to scrub">Brand</label>
<ui-slider id="k-tier-brand-range" min="1" max="8" step="0.5" aria-label="Space tiers, Brand slider" data-tabindex="kit" tabindex="0" style="--pn: 0.14285714285714285;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-tier-brand" min="1" max="8" step="0.5" unit="×" aria-label="Space tiers, Brand" data-jig-constant="/tier/brand">
<span data-part="unit" data-created="" aria-hidden="true">×</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Space tiers, Brand" aria-valuemin="1" aria-valuemax="8" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Space tiers, Brand" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-tier-content-text" title="Drag to scrub">Content text</label>
<ui-slider id="k-tier-content-text-range" min="0" max="8" step="1" aria-label="Space tiers, Content text slider" data-tabindex="kit" tabindex="0" style="--pn: 0.25;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-tier-content-text" min="0" max="8" step="1" unit="+px" aria-label="Space tiers, Content text" data-jig-constant="/tier/content-text">
<span data-part="unit" data-created="" aria-hidden="true">+px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Space tiers, Content text" aria-valuemin="0" aria-valuemax="8" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="hint">F on a content page = product F + this</div>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Space tiers, Content text" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-tier-brand-text" title="Drag to scrub">Brand text</label>
<ui-slider id="k-tier-brand-text-range" min="0" max="8" step="1" aria-label="Space tiers, Brand text slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-tier-brand-text" min="0" max="8" step="1" unit="+px" aria-label="Space tiers, Brand text" data-jig-constant="/tier/brand-text">
<span data-part="unit" data-created="" aria-hidden="true">+px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Space tiers, Brand text" aria-valuemin="0" aria-valuemax="8" inputmode="decimal" aria-valuenow="4">4</span>
</ui-number>
<div class="hint">F on a brand page = product F + this</div>
<div class="was" hidden="">
<span>was 4, now 4</span>
<ui-button aria-label="Reset Space tiers, Brand text" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<details id="tune" class="tune">
<summary>Fine tuning<span>18 dials that adjust the system without defining it</span>
</summary>
<div class="kgroup">
<div class="kg-title">Gaps</div>
<p class="kg-note">Gaps inside a control and between controls in a row.</p>
<div class="k">
<label for="k-mg-gutter-factor" title="Drag to scrub">Gutter ƒ</label>
<ui-slider id="k-mg-gutter-factor-range" min="0" max="3" step="0.25" aria-label="Gaps, Gutter ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-mg-gutter-factor" min="0" max="3" step="0.25" unit="" aria-label="Gaps, Gutter ƒ" data-jig-constant="/mg/gutter-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Gaps, Gutter ƒ" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× margin · between parts inside a control</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Gaps, Gutter ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-mg-row-gap-factor" title="Drag to scrub">Row gap ƒ</label>
<ui-slider id="k-mg-row-gap-factor-range" min="0" max="6" step="0.5" aria-label="Gaps, Row gap ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-mg-row-gap-factor" min="0" max="6" step="0.5" unit="" aria-label="Gaps, Row gap ƒ" data-jig-constant="/mg/row-gap-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Gaps, Row gap ƒ" aria-valuemin="0" aria-valuemax="6" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="hint">× margin · between controls side by side</div>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Gaps, Row gap ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-mg-row-gap-floor" title="Drag to scrub">Row gap floor</label>
<ui-slider id="k-mg-row-gap-floor-range" min="0" max="12" step="1" aria-label="Gaps, Row gap floor slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-mg-row-gap-floor" min="0" max="12" step="1" unit="px" aria-label="Gaps, Row gap floor" data-jig-constant="/mg/row-gap-floor">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Gaps, Row gap floor" aria-valuemin="0" aria-valuemax="12" inputmode="decimal" aria-valuenow="4">4</span>
</ui-number>
<div class="hint">side-by-side controls never sit closer</div>
<div class="was" hidden="">
<span>was 4, now 4</span>
<ui-button aria-label="Reset Gaps, Row gap floor" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Control proportions</div>
<p class="kg-note">The look inside a control, not its size or spacing.</p>
<div class="k">
<label for="k-icon-md-blend" title="Drag to scrub">Icon Md</label>
<ui-slider id="k-icon-md-blend-range" min="0" max="1.5" step="0.05" aria-label="Control proportions, Icon Md slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-icon-md-blend" min="0" max="1.5" step="0.05" unit="" aria-label="Control proportions, Icon Md" data-jig-constant="/icon-md-blend">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Control proportions, Icon Md" aria-valuemin="0" aria-valuemax="1.5" inputmode="decimal" aria-valuenow="0.5">0.5</span>
</ui-number>
<div class="hint">0 = sm | 1 = lg</div>
<div class="was" hidden="">
<span>was 0.5, now 0.5</span>
<ui-button aria-label="Reset Control proportions, Icon Md" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-end-cell-share" title="Drag to scrub">Button cell ƒ</label>
<ui-slider id="k-end-cell-share-range" min="0" max="2" step="0.5" aria-label="Control proportions, Button cell ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-end-cell-share" min="0" max="2" step="0.5" unit="" aria-label="Control proportions, Button cell ƒ" data-jig-constant="/end/cell-share">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Control proportions, Button cell ƒ" aria-valuemin="0" aria-valuemax="2" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× height · a button's icon end; steps of 0.5 keep it whole</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Control proportions, Button cell ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-end-empty-share" title="Drag to scrub">Button end ƒ</label>
<ui-slider id="k-end-empty-share-range" min="0" max="2" step="0.5" aria-label="Control proportions, Button end ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-end-empty-share" min="0" max="2" step="0.5" unit="" aria-label="Control proportions, Button end ƒ" data-jig-constant="/end/empty-share">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Control proportions, Button end ƒ" aria-valuemin="0" aria-valuemax="2" inputmode="decimal" aria-valuenow="0">0</span>
</ui-number>
<div class="hint">× height · a button's empty end, two margins at the least; steps of 0.5 keep it whole</div>
<div class="was" hidden="">
<span>was 0, now 0</span>
<ui-button aria-label="Reset Control proportions, Button end ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Type roles</div>
<p class="kg-note">Where each role's line sits. Body is F.</p>
<div class="k">
<label for="k-type-title-step" title="Drag to scrub">Title</label>
<ui-slider id="k-type-title-step-range" min="0" max="8" step="1" aria-label="Type roles, Title slider" data-tabindex="kit" tabindex="0" style="--pn: 0.25;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-title-step" min="0" max="8" step="1" unit="+px" aria-label="Type roles, Title" data-jig-constant="/type/title-step">
<span data-part="unit" data-created="" aria-hidden="true">+px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type roles, Title" aria-valuemin="0" aria-valuemax="8" inputmode="decimal" aria-valuenow="2">2</span>
</ui-number>
<div class="hint">card and dialog titles = F + step</div>
<div class="was" hidden="">
<span>was 2, now 2</span>
<ui-button aria-label="Reset Type roles, Title" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-type-label-step" title="Drag to scrub">Label</label>
<ui-slider id="k-type-label-step-range" min="-6" max="0" step="1" aria-label="Type roles, Label slider" data-tabindex="kit" tabindex="0" style="--pn: 0.6666666666666666;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-label-step" min="-6" max="0" step="1" unit="px" aria-label="Type roles, Label" data-jig-constant="/type/label-step">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type roles, Label" aria-valuemin="-6" aria-valuemax="0" inputmode="decimal" aria-valuenow="-2">-2</span>
</ui-number>
<div class="hint">labels, help text, nested controls = F + step</div>
<div class="was" hidden="">
<span>was -2, now -2</span>
<ui-button aria-label="Reset Type roles, Label" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-type-subheading-offset" title="Drag to scrub">Sub-head</label>
<ui-slider id="k-type-subheading-offset-range" min="-12" max="12" step="1" aria-label="Type roles, Sub-head slider" data-tabindex="kit" tabindex="0" style="--pn: 0.4166666666666667;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-subheading-offset" min="-12" max="12" step="1" unit="px" aria-label="Type roles, Sub-head" data-jig-constant="/type/subheading-offset">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type roles, Sub-head" aria-valuemin="-12" aria-valuemax="12" inputmode="decimal" aria-valuenow="-2">-2</span>
</ui-number>
<div class="hint">sub-heading = S + offset</div>
<div class="was" hidden="">
<span>was -2, now -2</span>
<ui-button aria-label="Reset Type roles, Sub-head" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-type-heading-offset" title="Drag to scrub">Heading</label>
<ui-slider id="k-type-heading-offset-range" min="-12" max="12" step="1" aria-label="Type roles, Heading slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-heading-offset" min="-12" max="12" step="1" unit="px" aria-label="Type roles, Heading" data-jig-constant="/type/heading-offset">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type roles, Heading" aria-valuemin="-12" aria-valuemax="12" inputmode="decimal" aria-valuenow="0">0</span>
</ui-number>
<div class="hint">heading = S + offset</div>
<div class="was" hidden="">
<span>was 0, now 0</span>
<ui-button aria-label="Reset Type roles, Heading" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-type-display-offset" title="Drag to scrub">Display</label>
<ui-slider id="k-type-display-offset-range" min="-30" max="30" step="1" aria-label="Type roles, Display slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-type-display-offset" min="-30" max="30" step="1" unit="px" aria-label="Type roles, Display" data-jig-constant="/type/display-offset">
<span data-part="unit" data-created="" aria-hidden="true">px</span>
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Type roles, Display" aria-valuemin="-30" aria-valuemax="30" inputmode="decimal" aria-valuenow="-10">-10</span>
</ui-number>
<div class="hint">display = 2 × S + offset</div>
<div class="was" hidden="">
<span>was -10, now -10</span>
<ui-button aria-label="Reset Type roles, Display" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Small controls</div>
<p class="kg-note">Checkbox, radio and switch. A mark is an icon size (sm, md, lg the default), so it has no dial of its own: the corner is its one constant. A nested control needs no constants: it is the slot.</p>
<div class="k">
<label for="k-mark-corner" title="Drag to scrub">Corner ƒ</label>
<ui-slider id="k-mark-corner-range" min="0" max="0.5" step="0.05" aria-label="Small controls, Corner ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.5;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-mark-corner" min="0" max="0.5" step="0.05" unit="" aria-label="Small controls, Corner ƒ" data-jig-constant="/mark/corner">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Small controls, Corner ƒ" aria-valuemin="0" aria-valuemax="0.5" inputmode="decimal" aria-valuenow="0.25">0.25</span>
</ui-number>
<div class="hint">checkbox corner × mark</div>
<div class="was" hidden="">
<span>was 0.25, now 0.25</span>
<ui-button aria-label="Reset Small controls, Corner ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Level 1 · Field</div>
<p class="kg-note">A label, a control and its help text.</p>
<div class="k">
<label for="k-field-gap-factor" title="Drag to scrub">Gap ƒ</label>
<ui-slider id="k-field-gap-factor-range" min="0" max="4" step="0.25" aria-label="Level 1 · Field, Gap ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.25;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-field-gap-factor" min="0" max="4" step="0.25" unit="" aria-label="Level 1 · Field, Gap ƒ" data-jig-constant="/field/gap-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Level 1 · Field, Gap ƒ" aria-valuemin="0" aria-valuemax="4" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× margin</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Level 1 · Field, Gap ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Level 2 · Group</div>
<p class="kg-note">Fields that belong together.</p>
<div class="k">
<label for="k-group-gap-factor" title="Drag to scrub">Gap ƒ</label>
<ui-slider id="k-group-gap-factor-range" min="0" max="2" step="0.05" aria-label="Level 2 · Group, Gap ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.25;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-group-gap-factor" min="0" max="2" step="0.05" unit="" aria-label="Level 2 · Group, Gap ƒ" data-jig-constant="/group/gap-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Level 2 · Group, Gap ƒ" aria-valuemin="0" aria-valuemax="2" inputmode="decimal" aria-valuenow="0.5">0.5</span>
</ui-number>
<div class="hint">× height</div>
<div class="was" hidden="">
<span>was 0.5, now 0.5</span>
<ui-button aria-label="Reset Level 2 · Group, Gap ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Level 3 · Surface</div>
<p class="kg-note">Cards and dialogs: their padding, and the gap between groups inside.</p>
<div class="k">
<label for="k-surface-card-factor" title="Drag to scrub">Card ƒ</label>
<ui-slider id="k-surface-card-factor-range" min="0" max="3" step="0.05" aria-label="Level 3 · Surface, Card ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-surface-card-factor" min="0" max="3" step="0.05" unit="" aria-label="Level 3 · Surface, Card ƒ" data-jig-constant="/surface/card-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Level 3 · Surface, Card ƒ" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× slot</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Level 3 · Surface, Card ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-surface-dialog-factor" title="Drag to scrub">Dialog ƒ</label>
<ui-slider id="k-surface-dialog-factor-range" min="0" max="3" step="0.05" aria-label="Level 3 · Surface, Dialog ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-surface-dialog-factor" min="0" max="3" step="0.05" unit="" aria-label="Level 3 · Surface, Dialog ƒ" data-jig-constant="/surface/dialog-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Level 3 · Surface, Dialog ƒ" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× height</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Level 3 · Surface, Dialog ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
<div class="kgroup">
<div class="kg-title">Levels 4–5 · Region &amp; page</div>
<p class="kg-note">The sidebar, and the content area next to it.</p>
<div class="k">
<label for="k-region-padding-factor" title="Drag to scrub">Region ƒ</label>
<ui-slider id="k-region-padding-factor-range" min="0" max="3" step="0.25" aria-label="Levels 4–5 · Region &amp; page, Region ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-region-padding-factor" min="0" max="3" step="0.25" unit="" aria-label="Levels 4–5 · Region &amp; page, Region ƒ" data-jig-constant="/region/padding-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Levels 4–5 · Region &amp; page, Region ƒ" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× slot</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Levels 4–5 · Region &amp; page, Region ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
<div class="k">
<label for="k-page-margin-factor" title="Drag to scrub">Page ƒ</label>
<ui-slider id="k-page-margin-factor-range" min="0" max="3" step="0.25" aria-label="Levels 4–5 · Region &amp; page, Page ƒ slider" data-tabindex="kit" tabindex="0" style="--pn: 0.3333333333333333;">
<span data-part="track" data-created="" aria-hidden="true">
</span>
<span data-part="thumb" data-created="" aria-hidden="true">
</span>
</ui-slider>
<ui-number class="num" id="k-page-margin-factor" min="0" max="3" step="0.25" unit="" aria-label="Levels 4–5 · Region &amp; page, Page ƒ" data-jig-constant="/page/margin-factor">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Levels 4–5 · Region &amp; page, Page ƒ" aria-valuemin="0" aria-valuemax="3" inputmode="decimal" aria-valuenow="1">1</span>
</ui-number>
<div class="hint">× height</div>
<div class="was" hidden="">
<span>was 1, now 1</span>
<ui-button aria-label="Reset Levels 4–5 · Region &amp; page, Page ƒ" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
</div>
</div>
</details>
</div>
<div id="derived">
<div class="read">
<span>Slot (S)<span class="f">slot-slope × F + slot-offset</span>
<span class="f ln">= 2F − 8</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Margin (edge to slot)<span class="f">amount × (S − F + margin offset), at least B</span>
<span class="f ln">= F − 9 (before its floor or cap)</span>
</span>
<output>5 px</output>
</div>
<div class="read">
<span>Inset (I)<span class="f">margin − B</span>
<span class="f ln">= F − 10 (before its floor or cap)</span>
</span>
<output>4 px</output>
</div>
<div class="read">
<span>Gutter<span class="f">gutter factor × margin</span>
<span class="f ln">= F − 9</span>
</span>
<output>5 px</output>
</div>
<div class="read">
<span>Gap between controls<span class="f">row gap ƒ × margin, at least the floor</span>
<span class="f ln">= 2F − 18</span>
</span>
<output>10 px</output>
</div>
<div class="read">
<span>Control height (H)<span class="f">S + 2 × I + 2 × B</span>
<span class="f ln">= 4F − 26</span>
</span>
<output>30 px</output>
</div>
<div class="read">
<span>Icon sm<span class="f">F</span>
<span class="f ln">= F</span>
</span>
<output>14 px</output>
</div>
<div class="read">
<span>Icon md<span class="f">F + blend × (S − F)</span>
<span class="f ln">= 1.5F − 4</span>
</span>
<output>17 px</output>
</div>
<div class="read">
<span>Icon lg<span class="f">S</span>
<span class="f ln">= 2F − 8</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Edge to text<span class="f">2 × margin</span>
<span class="f ln">= 2F − 18</span>
</span>
<output>10 px</output>
</div>
<div class="read">
<span>Label size<span class="f">F + label step, at least the floor</span>
<span class="f ln">= F − 2</span>
</span>
<output>12 px</output>
</div>
<div class="read">
<span>Title size<span class="f">F + title step</span>
<span class="f ln">= F + 2</span>
</span>
<output>16 px</output>
</div>
<div class="read">
<span>Sub-heading size<span class="f">S + offset, at least title + role gap</span>
<span class="f ln">= 2F − 10</span>
</span>
<output>18 px</output>
</div>
<div class="read">
<span>Heading size<span class="f">S + offset, at least sub-heading + role gap</span>
<span class="f ln">= 2F − 8</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Display size<span class="f">tier × (2 × S + offset), at least heading + 2 × role gap</span>
<span class="f ln">= 4F − 26</span>
</span>
<output>30 px</output>
</div>
<div class="read">
<span>Leading<span class="f">S − F, added to every size for its line height</span>
<span class="f ln">= F − 8</span>
</span>
<output>6 px</output>
</div>
<div class="read">
<span>Mark sm<span class="f">icon sm: F</span>
<span class="f ln">= F</span>
</span>
<output>14 px</output>
</div>
<div class="read">
<span>Mark md, the default<span class="f">icon md: F + blend × (S − F)</span>
<span class="f ln">= 1.5F − 4</span>
</span>
<output>17 px</output>
</div>
<div class="read">
<span>Mark lg<span class="f">icon lg: S</span>
<span class="f ln">= 2F − 8</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Switch width lg<span class="f">2 × mark lg − 4 × B</span>
<span class="f ln">= 4F − 20</span>
</span>
<output>36 px</output>
</div>
<div class="read">
<span>Nested control height<span class="f">S</span>
<span class="f ln">= 2F − 8</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Nested control radius<span class="f">radius − margin, at least margin and radius ÷ 2 (0 at no margin)</span>
<span class="f ln">
</span>
</span>
<output>5 px</output>
</div>
<div class="read">
<span>Radius<span class="f">radius slope × F + radius offset, capped at H ÷ 2</span>
<span class="f ln">= F − 6 (before its floor or cap)</span>
</span>
<output>8 px</output>
</div>
<div class="read">
<span>Field gap<span class="f">field gap ƒ × margin</span>
<span class="f ln">= F − 9</span>
</span>
<output>5 px</output>
</div>
<div class="read">
<span>Group gap<span class="f">group gap ƒ × H</span>
<span class="f ln">= 2F − 13</span>
</span>
<output>15 px</output>
</div>
<div class="read">
<span>Card radius<span class="f">card corner ƒ × H</span>
<span class="f ln">
</span>
</span>
<output>15 px</output>
</div>
<div class="read">
<span>Dialog radius<span class="f">card radius + corner step × margin</span>
<span class="f ln">
</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Dialog padding<span class="f">dialog ƒ × H</span>
<span class="f ln">= 4F − 26</span>
</span>
<output>30 px</output>
</div>
<div class="read">
<span>Sidebar padding<span class="f">region ƒ × S</span>
<span class="f ln">= 2F − 8</span>
</span>
<output>20 px</output>
</div>
<div class="read">
<span>Page margin<span class="f">page ƒ × H</span>
<span class="f ln">= 4F − 26</span>
</span>
<output>30 px</output>
</div>
<div class="k norange">
<label for="o-levels-surface-padding" title="Drag to scrub">Card padding</label>
<ui-number class="num" id="o-levels-surface-padding" min="0" max="96" step="1" unit="" aria-label="Card padding">
<span data-part="text" data-created="" role="spinbutton" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" aria-label="Card padding" aria-valuemin="0" aria-valuemax="96" inputmode="decimal" aria-valuenow="20">20</span>
</ui-number>
<div class="hint">card ƒ × S · pin to override</div>
<div class="was" hidden="">
<span>
</span>
<ui-button aria-label="Reset Card padding" data-tabindex="kit" tabindex="0">Reset</ui-button>
</div>
<ui-input class="reason" hidden="" placeholder="Why this one differs" aria-label="Reason for the Card padding override">
<span data-part="text" data-created="" role="textbox" aria-multiline="false" contenteditable="plaintext-only" data-tabindex="kit" tabindex="0" data-placeholder="Why this one differs" aria-placeholder="Why this one differs" aria-label="Reason for the Card padding override">
</span>
</ui-input>
</div>
</div>`;

// J7 (D125, D128): the dials, groups, "Fine tuning" disclosure and read-outs are drawn by jig.view.js. The panel's markup is what it was, attribute for attribute.
// The snapshot is the constants and derived panels of the built page as the string-built code made them (read in Chromium, Firefox and WebKit: equal), with the view's marker comments left out and one tag a line.
const panelMarkup = (doc) => (doc.getElementById('constants').outerHTML + '\n' + doc.getElementById('derived').outerHTML).replace(/<!---->/g, '').replace(/></g, '>\n<');
await test('the jig panel\'s dials, groups and read-outs are the markup they were, attribute for attribute', async () => {
  const { frame, doc } = await framed(1600);
  try {
    const got = panelMarkup(doc).split('\n'), want = PANEL_SNAPSHOT.trim().split('\n');
    const at = got.findIndex((line, i) => line !== want[i]);
    eq(at < 0 && got.length === want.length ? 'same' : `line ${at < 0 ? want.length : at}: ${got[at < 0 ? want.length : at]} (wanted ${want[at < 0 ? want.length : at]})`, 'same', 'the panel markup');
  } finally { frame.remove(); }
});

await test('a read-out keeps its text node when its value moves, and shows what it was beside it', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    const outs = [...doc.querySelectorAll('#derived .read output')];
    eq(outs.length > 10, true, 'the derived lines');
    const text = (o) => [...o.childNodes].find((n) => n.nodeType === 3);
    const before = outs.map(text), was = outs.map((o) => o.textContent);
    eq(before.every(Boolean) && outs.every((o) => !o.querySelector('i')), true, 'each read-out holds its text and no "was" at the base');
    eq(setContext(win, {}, [{ path: '/slot/slope', from: 2, to: 2.5 }]), [], 'a change to the slot slope');
    await until(() => outs[0].textContent !== was[0], 2000);
    await wait(50);
    eq(outs.every((o, i) => text(o) === before[i]), true, 'every read-out keeps its text node');
    eq(outs.map((o) => o.textContent).some((t, i) => t !== was[i]), true, 'a value moved');
    const moved = outs.filter((o) => o.querySelector('i'));
    eq(moved.length > 0 && moved.every((o) => /^was [\d.]+ ?\S*$/.test(o.querySelector('i').textContent)), true, 'a moved read-out says what it was');
    eq(outs.every((o) => o.querySelectorAll('i').length <= 1), true, 'one "was" at most');
  } finally { frame.remove(); }
});



// J8 (D125, D128): the canvas button's content, the container levels' rows and the schematic are drawn by jig.view.js and jig.js through h().
// The snapshots are what the string-built code made at the base and with the leading end "none", the trailing end lg and a label that needs escaping (read in Chromium, Firefox and WebKit: equal),
// one tag a line, the view's marker comments left out. The schematic's numbers are replaced by # because its label width is the engine's own (39.16, 39.14px); the drawn dimensions are held by the schematic tests above.
const tidy = (markup) => markup.replace(/<!---->/g, '').replace(/></g, '>\n<');
const SCHEMATIC_BASE = `<svg xmlns="http://www.w#.org/#/svg" width="#" height="#" viewBox="# # # #" role="img" aria-label="Dimensioned drawing of the button">
<defs>
<clipPath id="clip">
<rect x="#" y="#" width="#" height="#" rx="#">
</rect>
</clipPath>
</defs>
<rect class="edge" x="#" y="#" width="#" height="#" rx="#">
</rect>
<rect class="body" x="#" y="#" width="#" height="#" rx="#">
</rect>
<g clip-path="url(#clip)">
<rect class="band" x="#" y="#" width="#" height="#">
</rect>
<rect class="band" x="#" y="#" width="#" height="#">
</rect>
</g>
<rect class="guide" data-end="cell" x="#" y="#" width="#" height="#">
</rect>
<svg class="glyph" x="#" y="#" width="#" height="#" viewBox="# # # #">
<path d="M#,#C#,#,#,#,#,#a#,#,#,#,##,#c#,##,##,#A#,#,#,#,#,#,#,#,#,#,#,#,#,#H#a#,#,#,#,#,#,#H#a#,#,#,#,#,##A#,#,#,#,#,#,#ZM#,#a#,#,#,#,###h#A#,#,#,#,#,#,#ZM#,#C#,#,#,#,#,#a#,#,#,#,#,#,#c#,#,#,#,#,#Z">
</path>
</svg>
<rect class="em" x="#" y="#" width="#" height="#">
</rect>
<text class="label" x="#" y="#" dominant-baseline="central" style="font-size:#px;letter-spacing:#px">Alerts</text>
<rect class="guide" data-end="cell" x="#" y="#" width="#" height="#">
</rect>
<svg class="glyph" x="#" y="#" width="#" height="#" viewBox="# # # #">
<path d="M#,#a#,#,#,#,##,#H#v#a#,#,#,#,##,#V#H#a#,#,#,#,#,##h#V#a#,#,#,#,#,#,#v#h#A#,#,#,#,#,#,#Z">
</path>
</svg>
<path class="dim" d="M# #V#M# #H#M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">icon-md #</text>
<path class="dim" d="M# #V#M# #H#M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">label · #px text</text>
<path class="dim" d="M# #V#M# #H#M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">icon-sm #</text>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">#</text>
<text data-dim="lead" data-kind="cell" x="#" y="#" text-anchor="middle">cell #</text>
<text data-dim="label" x="#" y="#" text-anchor="middle">label #</text>
<text data-dim="trail" data-kind="cell" x="#" y="#" text-anchor="middle">cell #</text>
<text x="#" y="#" text-anchor="middle">#</text>
<path class="ext" d="M# #V#M# #V#">
</path>
<path class="dim" d="M# #H#M# #V#M# #V#">
</path>
<text class="strong" data-dim="total" x="#" y="#" text-anchor="middle">width #</text>
<path class="dim" d="M# #V#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<text x="#" y="#" text-anchor="end" dominant-baseline="central">border #</text>
<text data-dim="inside" x="#" y="#" text-anchor="end" dominant-baseline="central">cell #</text>
<text x="#" y="#" text-anchor="end" dominant-baseline="central">border #</text>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<text x="#" y="#" dominant-baseline="central">inset #</text>
<text x="#" y="#" dominant-baseline="central">slot #</text>
<text x="#" y="#" dominant-baseline="central">inset #</text>
<path class="dim" d="M# #V#M# #H#M# #H#">
</path>
<text class="strong" data-dim="H" x="#" y="#" dominant-baseline="central">H #</text>
</svg>`;
const SCHEMATIC_ALT = `<svg xmlns="http://www.w#.org/#/svg" width="#" height="#" viewBox="# # # #" role="img" aria-label="Dimensioned drawing of the button">
<defs>
<clipPath id="clip">
<rect x="#" y="#" width="#" height="#" rx="#">
</rect>
</clipPath>
</defs>
<rect class="edge" x="#" y="#" width="#" height="#" rx="#">
</rect>
<rect class="body" x="#" y="#" width="#" height="#" rx="#">
</rect>
<g clip-path="url(#clip)">
<rect class="band" x="#" y="#" width="#" height="#">
</rect>
<rect class="band" x="#" y="#" width="#" height="#">
</rect>
</g>
<rect class="guide" data-end="end" x="#" y="#" width="#" height="#" style="opacity:.#">
</rect>
<rect class="em" x="#" y="#" width="#" height="#">
</rect>
<text class="label" x="#" y="#" dominant-baseline="central" style="font-size:#px;letter-spacing:#px">A &amp; "B" &lt;c&gt;</text>
<rect class="guide" data-end="cell" x="#" y="#" width="#" height="#">
</rect>
<svg class="glyph" x="#" y="#" width="#" height="#" viewBox="# # # #">
<path d="M#,#a#,#,#,#,##,#H#v#a#,#,#,#,##,#V#H#a#,#,#,#,#,##h#V#a#,#,#,#,#,#,#v#h#A#,#,#,#,#,#,#Z">
</path>
</svg>
<path class="dim" d="M# #V#M# #H#M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">label · #px text</text>
<path class="dim" d="M# #V#M# #H#M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">icon-lg #</text>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #V#">
</path>
<path class="dim" d="M# #V#">
</path>
<text x="#" y="#" text-anchor="middle">#</text>
<text data-dim="lead" data-kind="end" x="#" y="#" text-anchor="middle">end #</text>
<text data-dim="label" x="#" y="#" text-anchor="middle">label #</text>
<text data-dim="trail" data-kind="cell" x="#" y="#" text-anchor="middle">cell #</text>
<text x="#" y="#" text-anchor="middle">#</text>
<path class="ext" d="M# #V#M# #V#">
</path>
<path class="dim" d="M# #H#M# #V#M# #V#">
</path>
<text class="strong" data-dim="total" x="#" y="#" text-anchor="middle">width #</text>
<path class="dim" d="M# #V#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<text x="#" y="#" text-anchor="end" dominant-baseline="central">border #</text>
<text data-dim="inside" x="#" y="#" text-anchor="end" dominant-baseline="central">cell #</text>
<text x="#" y="#" text-anchor="end" dominant-baseline="central">border #</text>
<path class="dim" d="M# #V#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<path class="ext" d="M# #H#">
</path>
<path class="dim" d="M# #H#">
</path>
<text x="#" y="#" dominant-baseline="central">inset #</text>
<text x="#" y="#" dominant-baseline="central">slot #</text>
<text x="#" y="#" dominant-baseline="central">inset #</text>
<path class="dim" d="M# #V#M# #H#M# #H#">
</path>
<text class="strong" data-dim="H" x="#" y="#" dominant-baseline="central">H #</text>
</svg>`;
const HERO_BASE = `<ui-icon name="bell" size="md" aria-hidden="true">
<svg data-part="glyph" viewBox="0 0 256 256" aria-hidden="true">
<path d="M221.8,175.94C216.25,166.38,208,139.33,208,104a80,80,0,1,0-160,0c0,35.34-8.26,62.38-13.81,71.94A16,16,0,0,0,48,200H88.81a40,40,0,0,0,78.38,0H208a16,16,0,0,0,13.8-24.06ZM128,216a24,24,0,0,1-22.62-16h45.24A24,24,0,0,1,128,216ZM48,184c7.7-13.24,16-43.92,16-80a64,64,0,1,1,128,0c0,36.05,8.28,66.73,16,80Z">
</path>
</svg>
</ui-icon>Alerts<ui-icon name="plus" size="sm" aria-hidden="true">
<svg data-part="glyph" viewBox="0 0 256 256" aria-hidden="true">
<path d="M228,128a12,12,0,0,1-12,12H140v76a12,12,0,0,1-24,0V140H40a12,12,0,0,1,0-24h76V40a12,12,0,0,1,24,0v76h76A12,12,0,0,1,228,128Z">
</path>
</svg>
</ui-icon>`;
const HERO_ALT = `A &amp; "B" &lt;c&gt;<ui-icon name="plus" size="lg" aria-hidden="true">
<svg data-part="glyph" viewBox="0 0 256 256" aria-hidden="true">
<path d="M222,128a6,6,0,0,1-6,6H134v82a6,6,0,0,1-12,0V134H40a6,6,0,0,1,0-12h82V40a6,6,0,0,1,12,0v82h82A6,6,0,0,1,222,128Z">
</path>
</svg>
</ui-icon>`;
const LEVELS_BASE = `<tr>
<th scope="row">0 · Control</th>
<td>5 px</td>
<td>5 px inside, 10 px between controls</td>
<td>8 px</td>
<td>margin 1 px, height 4 px</td>
</tr>
<tr>
<th scope="row">1 · Field</th>
<td>none</td>
<td>5 px</td>
<td>none</td>
<td>1 px</td>
</tr>
<tr>
<th scope="row">2 · Group</th>
<td>none</td>
<td>15 px</td>
<td>none</td>
<td>2 px</td>
</tr>
<tr>
<th scope="row">3 · Card</th>
<td>20 px</td>
<td>20 px</td>
<td>15 px</td>
<td>2 px</td>
</tr>
<tr>
<th scope="row">3 · Dialog</th>
<td>30 px</td>
<td>20 px</td>
<td>20 px</td>
<td>4 px</td>
</tr>
<tr>
<th scope="row">4 · Sidebar</th>
<td>20 px</td>
<td>20 px rail to list</td>
<td>none</td>
<td>2 px</td>
</tr>
<tr>
<th scope="row">5 · Page (content area)</th>
<td>30 px</td>
<td>30 px between surfaces</td>
<td>none</td>
<td>4 px</td>
</tr>`;
const firstDifference = (got, wanted) => {
  const a = got.split('\n'), b = wanted.trim().split('\n');
  const at = a.findIndex((line, i) => line !== b[i]);
  return at < 0 && a.length === b.length ? 'same' : `line ${at < 0 ? b.length : at}: ${a[at < 0 ? b.length : at]} (wanted ${b[at < 0 ? b.length : at]})`;
};
await test('the canvas button, the levels table and the schematic are the markup they were', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    const read = () => ({ hero: tidy(doc.getElementById('hero').innerHTML), levels: tidy(doc.getElementById('levels').innerHTML), sheet: tidy(doc.getElementById('sheet').innerHTML).replace(/-?\d+(\.\d+)?/g, '#') });
    let got = read();
    eq(firstDifference(got.hero, HERO_BASE), 'same', 'the button at the base');
    eq(firstDifference(got.levels, LEVELS_BASE), 'same', 'the levels rows at the base');
    eq(firstDifference(got.sheet, SCHEMATIC_BASE), 'same', 'the schematic at the base');
    eq(setContext(win, { leading: 'none', trailing: 'lg', label: 'A & "B" <c>' }), [], 'the context');
    await until(() => doc.getElementById('hero').textContent.includes('A &'), 2000);
    await wait(50);
    got = read();
    eq(firstDifference(got.hero, HERO_ALT), 'same', 'the button with its own ends and label');
    eq(firstDifference(got.sheet, SCHEMATIC_ALT), 'same', 'the schematic with its own ends and label');
  } finally { frame.remove(); }
});

await test('the canvas button keeps its label node and its icons when only the label or an icon size moves', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    const hero = doc.getElementById('hero');
    const textNode = () => [...hero.childNodes].find((n) => n.nodeType === 3);
    const icons = () => [...hero.querySelectorAll('ui-icon')];
    const label = textNode(), [lead, trail] = icons();
    eq([label.data, lead.getAttribute('size'), trail.getAttribute('size')], ['Alerts', 'md', 'sm'], 'the base button');
    eq(setContext(win, { label: 'Alerts, all of them' }), [], 'a label edit');
    await until(() => label.data !== 'Alerts', 2000);
    eq([textNode() === label, label.data, icons()[0] === lead, icons()[1] === trail], [true, 'Alerts, all of them', true, true], 'the label is written in its node, the icons stay');
    eq(setContext(win, { leading: 'lg', trailing: 'md' }), [], 'new icon sizes');
    await until(() => lead.getAttribute('size') === 'lg', 2000);
    eq([icons()[0] === lead, icons()[1] === trail, lead.getAttribute('size'), trail.getAttribute('size'), textNode() === label], [true, true, 'lg', 'md', true], 'an icon is resized in place');
    eq(setContext(win, { leading: 'none' }), [], 'no leading icon');
    await until(() => icons().length === 1, 2000);
    eq([icons()[0] === trail, textNode() === label], [true, true], 'the trailing icon and the label stay when the leading one goes');
  } finally { frame.remove(); }
});

await test('a levels cell keeps its text node when its value moves', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    const cells = [...doc.querySelectorAll('#levels td')];
    const text = (c) => [...c.childNodes].find((n) => n.nodeType === 3);
    const before = cells.map(text), was = cells.map((c) => c.textContent);
    eq(cells.length, 28, 'seven rows of four cells');
        eq(setContext(win, {}, [{ path: '/surface/card-factor', from: Number(doc.getElementById('k-surface-card-factor').value), to: 3 }]), [], 'a larger card padding');
    await until(() => cells.some((c, i) => c.textContent !== was[i]), 2000);
    await wait(50);
    eq(cells.every((c, i) => text(c) === before[i]), true, 'every cell keeps its text node');
    eq(cells.some((c, i) => c.textContent !== was[i]), true, 'a value moved');
  } finally { frame.remove(); }
});


// J9 (D125, D128): the stage's canvas, the option lists, the check lists, Solve's rows, the import's errors and the lint lines are drawn by jig.view.js. They are the markup they were.
// The snapshots are what the string-built code made (read in Chromium, Firefox and WebKit: equal), one tag a line, the view's marker comments left out, an option's generated id left out.
import { h as hJsx, mount as mountJsx } from '../core/jsx.js';
import { signal } from '../core/signals.js';
import { Canvas, Options } from '../blocks/jig/jig.view.js';
const CANVAS_SNAPSHOT = `<div class="tabs" role="tablist" aria-label="Showcases" id="tabs">
<ui-button variant="quiet" role="tab" id="tabbtn-control" aria-controls="tab-control" data-tab="control">Control</ui-button>
<ui-button variant="quiet" role="tab" id="tabbtn-type" aria-controls="tab-type" data-tab="type">Type</ui-button>
<ui-button variant="quiet" role="tab" id="tabbtn-controls" aria-controls="tab-controls" data-tab="controls">Controls</ui-button>
<ui-button variant="quiet" role="tab" id="tabbtn-layout" aria-controls="tab-layout" data-tab="layout">Layout</ui-button>
<ui-button variant="quiet" role="tab" id="tabbtn-tiers" aria-controls="tab-tiers" data-tab="tiers">Tiers</ui-button>
<ui-button variant="quiet" role="tab" id="tabbtn-sizes" aria-controls="tab-sizes" data-tab="sizes">Sizes</ui-button>
</div>
<div class="panel" role="tabpanel" id="tab-control" aria-labelledby="tabbtn-control">
<section id="linked-preview" hidden="">
<h3>Linked controls</h3>
<div class="showrow">
<ui-button id="linked-button">
<ui-icon name="plus" size="md">
</ui-icon>
<span>Add item</span>
</ui-button>
<ui-button>Cancel</ui-button>
</div>
<output id="linked-measured" aria-live="polite">
</output>
<h3>Toolbar</h3>
<div class="scope showrow" id="linked-toolbar" data-affine-spacing="toolbar">
<ui-button>
<ui-icon name="download" size="md">
</ui-icon>
<span>Download</span>
</ui-button>
<ui-button>Share</ui-button>
</div>
<output id="toolbar-measured">
</output>
</section>
<section>
<h3>Schematic</h3>
<div class="viewing" id="viewing" style="margin-top:2px">
</div>
<div class="sheet" id="sheet">
</div>
</section>
</div>
<div class="panel" role="tabpanel" id="tab-type" aria-labelledby="tabbtn-type">
<section>
<h3>Tier</h3>
<p class="lede">A tier sets the text size for a kind of page, and every role follows. Pick one to see the scale a product screen, a content page or a brand page works with.</p>
<div class="bar tool" role="group" aria-label="Tier" data-tierpick="">
<ui-button data-v="product">Product</ui-button>
<ui-button data-v="content">Content</ui-button>
<ui-button data-v="brand">Brand</ui-button>
<span class="viewing" data-tiernote="">
</span>
</div>
</section>
<div id="type-tier" class="tierwrap scope tier-product">
<section>
<h3>Type scale</h3>
<p class="lede">Six roles in three sizes. sm is the whole scale at text one step smaller, lg at one step larger, so the roles keep their order in every column. From Title up, a role stays at least the role gap above the one below, which only matters under 14px text. Under each sample is its size and line height, measured from the page. Subtitle and Kicker are styles that reuse the Body and Label sizes.</p>
<div class="scroll">
<table class="tyt">
<thead>
<tr>
<th>Role</th>
<th>sm</th>
<th>md</th>
<th>lg</th>
<th>md as a line, from 14px</th>
</tr>
</thead>
<tbody id="type-rows">
<tr>
<th scope="row">Display</th>
<td>
<span class="ty t-display sm" data-ty="">Aa</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-display" data-ty="">Aa</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-display lg" data-ty="">Aa</span>
<span class="rd">
</span>
</td>
<td class="ln" data-line="display">
</td>
</tr>
<tr>
<th scope="row">Heading</th>
<td>
<span class="ty t-heading sm" data-ty="">Team settings</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-heading" data-ty="">Team settings</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-heading lg" data-ty="">Team settings</span>
<span class="rd">
</span>
</td>
<td class="ln" data-line="heading">
</td>
</tr>
<tr>
<th scope="row">Sub-heading</th>
<td>
<span class="ty t-subheading sm" data-ty="">Members and roles</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-subheading" data-ty="">Members and roles</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-subheading lg" data-ty="">Members and roles</span>
<span class="rd">
</span>
</td>
<td class="ln" data-line="sub">
</td>
</tr>
<tr>
<th scope="row">Title</th>
<td>
<span class="ty t-title sm" data-ty="">Account details</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-title" data-ty="">Account details</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-title lg" data-ty="">Account details</span>
<span class="rd">
</span>
</td>
<td class="ln" data-line="title">
</td>
</tr>
<tr>
<th scope="row">Body</th>
<td>
<span class="ty t-body sm" data-ty="">How people find you.</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-body" data-ty="">How people find you.</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-body lg" data-ty="">How people find you.</span>
<span class="rd">
</span>
</td>
<td class="ln" data-line="F">
</td>
</tr>
<tr>
<th scope="row">Label</th>
<td>
<span class="ty t-label sm" data-ty="">Updated today</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-label" data-ty="">Updated today</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-label lg" data-ty="">Updated today</span>
<span class="rd">
</span>
</td>
<td class="ln" data-line="label">
</td>
</tr>
<tr>
<th scope="row">Subtitle</th>
<td>
<span class="ty t-body t-subtitle sm" data-ty="">What changed this month.</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-body t-subtitle" data-ty="">What changed this month.</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-body t-subtitle lg" data-ty="">What changed this month.</span>
<span class="rd">
</span>
</td>
<td class="ln">
</td>
</tr>
<tr>
<th scope="row">Kicker</th>
<td>
<span class="ty t-label t-kicker sm" data-ty="">Release notes</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-label t-kicker" data-ty="">Release notes</span>
<span class="rd">
</span>
</td>
<td>
<span class="ty t-label t-kicker lg" data-ty="">Release notes</span>
<span class="rd">
</span>
</td>
<td class="ln">
</td>
</tr>
</tbody>
</table>
</div>
</section>
<section>
<h3>In use</h3>
<div class="spec">
<div class="textblock">
<span class="ty t-label t-kicker">Release notes</span>
<span class="ty t-display">Faster invites</span>
<span class="ty t-body lg t-subtitle">What changed this month, and what it means for your team.</span>
<span class="ty t-heading" style="margin-top:var(--levels-surface-base)">Invite by link</span>
<span class="ty t-body">Share one link with the whole team instead of adding people one by one. A link expires after seven days, and you can turn it off at any time.</span>
<span class="ty t-subheading" style="margin-top:var(--levels-surface-base)">Who can create links</span>
<span class="ty t-body">Owners and admins. Members can ask for one from the team page.</span>
<span class="ty t-title" style="margin-top:var(--levels-surface-base)">Limits</span>
<span class="ty t-body">Up to 50 people can join from one link.</span>
<span class="ty t-label t-subtitle">Updated today</span>
</div>
</div>
</section>
</div>
</div>
<div class="panel" role="tabpanel" id="tab-controls" aria-labelledby="tabbtn-controls">
<section>
<h3>Buttons</h3>
<p class="lede">The first button follows the Leading and Trailing choices in the View.</p>
<div class="showrow" style="line-height:var(--type-line-body)">
<ui-button id="hero">
</ui-button>
<ui-button variant="primary">Save changes</ui-button>
<ui-button>Cancel</ui-button>
<ui-button variant="quiet">Skip</ui-button>
<ui-button aria-label="Download, large icon">
<ui-icon name="download" size="lg">
</ui-icon>
</ui-button>
<ui-button aria-label="Download, medium icon">
<ui-icon name="download" size="md">
</ui-icon>
</ui-button>
<ui-button aria-label="Download, small icon">
<ui-icon name="download" size="sm">
</ui-icon>
</ui-button>
<ui-button variant="primary">
<ui-icon name="plus" size="md">
</ui-icon>New member</ui-button>
</div>
</section>
<section>
<h3>Small, nested and joined</h3>
<div class="pgx" style="padding:0;background:none">
<ui-card id="small-card" heading="Small, nested and joined controls">
<div data-part="head">
<p data-part="description">Marks sit in a slot box, at the icon sizes sm, md and lg. A nested control is the slot.</p>
</div>
<ui-stack>
<div class="row" style="column-gap:var(--levels-surface-padding)">
<ui-checkbox checked="">Email me updates</ui-checkbox>
<ui-checkbox>Weekly digest</ui-checkbox>
<ui-radio-group value="monthly" aria-label="Billing period" style="flex-direction:row;gap:var(--levels-surface-padding)">
<ui-radio value="monthly">Monthly</ui-radio>
<ui-radio value="yearly">Yearly</ui-radio>
</ui-radio-group>
<ui-switch checked="">Public profile</ui-switch>
<ui-switch>Beta features</ui-switch>
</div>
<div class="row" id="mark-sizes" style="column-gap:var(--levels-surface-padding)">
<ui-checkbox size="sm" checked="">sm</ui-checkbox>
<ui-checkbox checked="">md</ui-checkbox>
<ui-checkbox size="lg" checked="">lg</ui-checkbox>
<ui-switch size="sm" checked="">sm</ui-switch>
<ui-switch checked="">md</ui-switch>
<ui-switch size="lg" checked="">lg</ui-switch>
</div>
<ui-input id="n-invite" type="text" aria-label="Invite link" value="northwind.example/join/rana" readonly="">
<ui-icon name="user" size="md">
</ui-icon>
<span data-part="text">
</span>
<ui-button size="sm" id="nested-btn">Copy</ui-button>
</ui-input>
<ui-input id="n-filter" type="search" aria-label="Filter members" value="design">
<ui-icon name="search" size="md">
</ui-icon>
<span data-part="text">
</span>
<ui-button size="sm" variant="quiet" aria-label="Clear the filter">
<ui-icon name="x" size="sm">
</ui-icon>
</ui-button>
</ui-input>
<ui-input id="n-notify" type="text" aria-label="Notifications" value="Notify me about replies" readonly="">
<ui-icon name="bell" size="md">
</ui-icon>
<span data-part="text">
</span>
<ui-switch checked="" aria-label="Notify me about replies">
</ui-switch>
</ui-input>
<ui-join>
<ui-input id="n-email" type="email" aria-label="Email to invite" placeholder="name@company.com">
<ui-icon name="user" size="md">
</ui-icon>
</ui-input>
<ui-button variant="primary">Invite</ui-button>
</ui-join>
<ui-join style="align-self:flex-start">
<ui-button aria-pressed="true">Day</ui-button>
<ui-button aria-pressed="false">Week</ui-button>
<ui-button aria-pressed="false">Month</ui-button>
</ui-join>
</ui-stack>
</ui-card>
</div>
</section>
</div>
<div class="panel" role="tabpanel" id="tab-layout" aria-labelledby="tabbtn-layout">
<section>
<h3>Nested levels at this view</h3>
<p class="lede">Real components, from a control out to the page edge. The dashed frame stands in for the page body; the sidebar and the content area sit flush inside it, and the content area takes the page margin. Turn on Bands in the View to highlight the margins and gutter of the sidebar.</p>
<div class="pg" id="nest">
<nav class="side" aria-label="Sample sidebar">
<div class="side-head">
<span class="side-title">Massimo</span>
<span class="row">
<ui-icon name="search" size="md">
</ui-icon>
<ui-icon name="sidebar" size="md">
</ui-icon>
</span>
</div>
<div class="rail">
<ui-button variant="quiet" aria-pressed="true" aria-label="Home">
<ui-icon name="house" size="lg">
</ui-icon>
</ui-button>
<ui-button variant="quiet" aria-pressed="false" aria-label="Alerts">
<ui-icon name="bell" size="lg">
</ui-icon>
</ui-button>
<ui-button variant="quiet" aria-pressed="false" aria-label="People">
<ui-icon name="user" size="lg">
</ui-icon>
</ui-button>
<ui-button variant="quiet" aria-pressed="false" aria-label="Favourites">
<ui-icon name="heart" size="lg">
</ui-icon>
</ui-button>
</div>
<div class="navcol">
<span class="nav">
<ui-icon name="house" size="md">
</ui-icon>
<span class="lbl">Nav group</span>
<ui-icon name="caret-right" size="sm">
</ui-icon>
</span>
<span class="nav">
<ui-icon name="user" size="md">
</ui-icon>
<span class="lbl">Nav group</span>
<ui-icon name="caret-right" size="sm">
</ui-icon>
</span>
<div class="nav-rule">
</div>
<span class="kicker">Group kicker</span>
<span class="nav on">
<ui-icon name="bell" size="md">
</ui-icon>
<span class="lbl">Nav group</span>
<ui-icon name="caret-down" size="sm">
</ui-icon>
</span>
<div class="nav-sub">
<span>Nav item</span>
<span>Nav item</span>
<span>Nav item</span>
</div>
</div>
</nav>
<div class="rg main">
<div class="textblock">
<span class="ty t-label t-kicker">Workspace</span>
<span class="ty t-heading">Team settings</span>
<span class="ty t-body t-subtitle">Manage who is on the team and how you are billed.</span>
</div>
<div class="row" id="nest-bar">
<ui-button variant="primary">
<ui-icon name="plus" size="md">
</ui-icon>New member</ui-button>
<ui-button aria-label="Download">
<ui-icon name="download" size="lg">
</ui-icon>
</ui-button>
</div>
<ui-card id="nest-card" heading="Account details">
<div data-part="head">
<p data-part="description">How people find you and pay you.</p>
</div>
<ui-stack id="nest-grp">
<ui-input id="f-user" type="text" aria-label="Username" placeholder="Username">
<ui-icon name="user" size="md">
</ui-icon>
</ui-input>
<ui-field id="nest-field" label="Website" layout="hidden" help="We check that the site is reachable.">
<ui-input id="f-url-box" type="text" aria-label="Website" placeholder="yoursite.com">
<span class="affix">http://</span>
</ui-input>
</ui-field>
<ui-input id="f-search" type="search" aria-label="Search" placeholder="Search…">
<ui-icon name="search" size="md">
</ui-icon>
<span data-part="text">
</span>
<kbd aria-hidden="true">⌘S</kbd>
</ui-input>
<ui-input id="f-amount" type="text" aria-label="Amount" placeholder="0.00">
<span class="affix">$</span>
<span data-part="text">
</span>
<span class="pick" style="padding-inline-end:0">USD<ui-icon name="caret-down" size="sm">
</ui-icon>
</span>
</ui-input>
<ui-input id="f-phone" type="tel" aria-label="Phone number" placeholder="Phone number">
<span class="pick">US +1<ui-icon name="caret-down" size="sm">
</ui-icon>
</span>
</ui-input>
</ui-stack>
<div data-part="actions">
<ui-button variant="primary">Save</ui-button>
<ui-button>Cancel</ui-button>
</div>
</ui-card>
<ui-card level="dialog" id="nest-dialog" heading="Remove Rana from the team?">
<div data-part="head">
<p data-part="description">She loses access to every project straight away.</p>
</div>
<div data-part="actions">
<ui-button variant="primary">Remove</ui-button>
<ui-button>Keep</ui-button>
</div>
</ui-card>
</div>
</div>
<div class="scroll" style="margin-top:12px">
<table class="lv">
<thead>
<tr>
<th>Level</th>
<th>Margin (edge to content)</th>
<th>Gutter (between children)</th>
<th>Radius</th>
<th>Grows per px of text</th>
</tr>
</thead>
<tbody id="levels">
</tbody>
</table>
</div>
</section>
</div>
<div class="panel" role="tabpanel" id="tab-tiers" aria-labelledby="tabbtn-tiers">
<section>
<h3>Space tiers</h3>
<p class="lede">Three kinds of page built from the same tokens. A tier does two things. It sets the text size: Product at F, Content 2px larger, Brand 4px larger, so 14, 16 and 18 at the default. Every control, gap and type role follows from that. Display is the one role a tier also multiplies, so a brand headline is 92px where a product one is 30. Pick a tier to see a page of that kind. A tier also multiplies the space around content, by 1.5 for Content and 2 for Brand: in full at the page edge and between sections, by half inside a card, and not at all inside a group or a control.</p>
</section>
<div class="bar tool" role="group" aria-label="Tier" data-tierpick="">
<ui-button data-v="product">Product</ui-button>
<ui-button data-v="content">Content</ui-button>
<ui-button data-v="brand">Brand</ui-button>
<span class="viewing" data-tiernote="">
</span>
</div>
<div id="tier-base" style="display:contents">
<figure class="tier" id="tier-fig-product">
<figcaption>
<strong>Product</strong>
<span>application screens</span>
<span class="mono" id="tier-read-product">
</span>
</figcaption>
<div class="scope tier-product pgx" id="tier-product">
<div class="textblock">
<span class="ty t-label t-kicker">Workspace</span>
<span class="ty t-heading">Team settings</span>
<span class="ty t-body t-subtitle">Manage who is on the team and how you are billed.</span>
</div>
<ui-card heading="Invite by link">
<div data-part="head">
<p data-part="description">Share one link with the whole team. It expires after seven days.</p>
</div>
<ui-stack class="grp">
<ui-input id="tier-product-email" type="email" aria-label="Work email, Product tier" placeholder="Work email">
<ui-icon name="user" size="md">
</ui-icon>
</ui-input>
<ui-input id="tier-product-team" type="search" aria-label="Team, Product tier" placeholder="Find a team">
<ui-icon name="search" size="md">
</ui-icon>
</ui-input>
</ui-stack>
<div data-part="actions">
<ui-button variant="primary">Create link</ui-button>
<ui-button>Cancel</ui-button>
</div>
</ui-card>
<ui-card heading="Billing">
<div data-part="head">
<p data-part="description">Invoices list each seat on its own line.</p>
</div>
<div data-part="actions">
<ui-button>View invoices</ui-button>
</div>
</ui-card>
</div>
</figure>
<figure class="tier" id="tier-fig-content">
<figcaption>
<strong>Content</strong>
<span>reading and documentation</span>
<span class="mono" id="tier-read-content">
</span>
</figcaption>
<div class="scope tier-content pgx" id="tier-content">
<div class="prose">
<div class="textblock">
<span class="ty t-label t-kicker">Guide</span>
<span class="ty t-heading">Invite your team</span>
<span class="ty t-body t-subtitle">Two ways to bring people in, and who is allowed to use each.</span>
</div>
<span class="ty t-subheading">Invite by link</span>
<span class="ty t-body">Share one link with the whole team instead of adding people one by one. Anyone who opens it joins as a member. A link expires after seven days, and you can turn it off at any time.</span>
<ui-card heading="Try it">
<div data-part="head">
<p data-part="description">Send yourself an invite to see what a teammate gets.</p>
</div>
<ui-join>
<ui-input id="tier-content-email" type="email" aria-label="Work email, Content tier" placeholder="Work email">
<ui-icon name="user" size="md">
</ui-icon>
</ui-input>
<ui-button variant="primary">Create link</ui-button>
</ui-join>
</ui-card>
<span class="ty t-subheading">Who can create links</span>
<span class="ty t-body">Owners and admins. Members can ask for one from the team page, and an owner approves it.</span>
<span class="ty t-body">Up to 50 people can join from one link. After that, create a new one.</span>
</div>
</div>
</figure>
<figure class="tier" id="tier-fig-brand">
<figcaption>
<strong>Brand</strong>
<span>marketing and landing pages</span>
<span class="mono" id="tier-read-brand">
</span>
</figcaption>
<div class="scope tier-brand pgx" id="tier-brand">
<div class="hero">
<div class="textblock" style="align-items:center">
<span class="ty t-label t-kicker">New this month</span>
<span class="ty t-display">One link. The whole team.</span>
<span class="ty t-title t-subtitle" style="font-weight:400;max-inline-size:28em">Stop adding people one by one. Share a link and everyone is in before the meeting starts.</span>
</div>
<ui-join>
<ui-input id="tier-brand-email" type="email" aria-label="Work email, Brand tier" placeholder="Work email">
<ui-icon name="user" size="md">
</ui-icon>
</ui-input>
<ui-button variant="primary">Get started</ui-button>
</ui-join>
</div>
<div class="feats">
<ui-card>
<div class="feat">
<ui-icon name="bell" size="lg">
</ui-icon>
<strong>Know who joined</strong>
<p>A note the moment someone accepts.</p>
</div>
</ui-card>
<ui-card>
<div class="feat">
<ui-icon name="user" size="lg">
</ui-icon>
<strong>Roles built in</strong>
<p>Everyone starts as a member.</p>
</div>
</ui-card>
<ui-card>
<div class="feat">
<ui-icon name="heart" size="lg">
</ui-icon>
<strong>Off in one click</strong>
<p>Links expire after seven days.</p>
</div>
</ui-card>
</div>
</div>
</figure>
</div>
</div>
<div class="panel" role="tabpanel" id="tab-sizes" aria-labelledby="tabbtn-sizes">
<section>
<h3>Every size</h3>
<p class="lede">Every font size as a real button, with H, S and I measured from the page. Select a row to make it the view.</p>
<div class="scroll">
<table>
<thead>
<tr>
<th>F</th>
<th>Rendering</th>
<th>H</th>
<th>S</th>
<th>I</th>
<th>B</th>
</tr>
</thead>
<tbody id="matrix">
<tr data-n="10">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 10 pixel text">10</ui-button>
</th>
<td>
<div class="scope" style="font-size:10px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="11">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 11 pixel text">11</ui-button>
</th>
<td>
<div class="scope" style="font-size:11px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="12">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 12 pixel text">12</ui-button>
</th>
<td>
<div class="scope" style="font-size:12px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="13">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 13 pixel text">13</ui-button>
</th>
<td>
<div class="scope" style="font-size:13px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="14">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 14 pixel text">14</ui-button>
</th>
<td>
<div class="scope" style="font-size:14px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="15">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 15 pixel text">15</ui-button>
</th>
<td>
<div class="scope" style="font-size:15px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="16">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 16 pixel text">16</ui-button>
</th>
<td>
<div class="scope" style="font-size:16px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="17">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 17 pixel text">17</ui-button>
</th>
<td>
<div class="scope" style="font-size:17px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="18">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 18 pixel text">18</ui-button>
</th>
<td>
<div class="scope" style="font-size:18px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="19">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 19 pixel text">19</ui-button>
</th>
<td>
<div class="scope" style="font-size:19px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="20">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 20 pixel text">20</ui-button>
</th>
<td>
<div class="scope" style="font-size:20px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="21">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 21 pixel text">21</ui-button>
</th>
<td>
<div class="scope" style="font-size:21px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
<tr data-n="22">
<th scope="row">
<ui-button class="go" variant="quiet" aria-label="View 22 pixel text">22</ui-button>
</th>
<td>
<div class="scope" style="font-size:22px">
<ui-button>
<ui-icon name="bell" size="md">
</ui-icon>Alerts<ui-icon name="plus" size="sm">
</ui-icon>
</ui-button>
</div>
</td>
<td class="num" data-k="H">
</td>
<td class="num" data-k="S">
</td>
<td class="num" data-k="I">
</td>
<td class="num" data-k="B">
</td>
</tr>
</tbody>
</table>
</div>
</section>
<section>
<h3>Check a table</h3>
<p class="lede">Paste a table that has a font size column named F. Every other column is fitted to a line, and rows that fall off it are listed.</p>
<div class="tool">
<ui-textarea mono="" rows="9" id="lint-in" spellcheck="false" aria-label="Table to check">
</ui-textarea>
</div>
<div class="bar tool" style="margin-top:15px">
<ui-button id="lint-go">Fit lines</ui-button>
</div>
<ul class="checks tool" id="lint-out" style="margin-top:15px">
</ul>
</section>
</div>
<div class="jig-probe" id="probe">
</div>
<span class="jig-probe" id="probe-text" style="white-space:pre;font-weight:500;line-height:1;text-transform:var(--type-label-case,none);letter-spacing:var(--type-label-tracking,0em)">
</span>`;
const LIST_SNAPSHOT = {"theme":["<ui-option value=\"affine\">Affine</ui-option>","<ui-option value=\"mauve-violet\">Mauve and Violet</ui-option>","<ui-option value=\"sage-teal\">Sage and Teal</ui-option>","<ui-option value=\"square-dense\">Square and Dense</ui-option>","<ui-option value=\"soft-roomy\">Soft and Roomy</ui-option>","<ui-option value=\"editorial\">Editorial</ui-option>","<ui-option value=\"glass\">Glass</ui-option>"],"target":["<ui-option value=\"--control-slot\">Slot (S)</ui-option>","<ui-option value=\"--control-margin\">Margin (edge to slot)</ui-option>","<ui-option value=\"--control-inset\">Inset (I)</ui-option>","<ui-option value=\"--control-gutter\">Gutter</ui-option>","<ui-option value=\"--control-row-gap\">Gap between controls</ui-option>","<ui-option value=\"--control-height\">Control height (H)</ui-option>","<ui-option value=\"--control-icon-sm\">Icon sm</ui-option>","<ui-option value=\"--control-icon-md\">Icon md</ui-option>","<ui-option value=\"--control-icon-lg\">Icon lg</ui-option>","<ui-option value=\"--control-text-edge\">Edge to text</ui-option>","<ui-option value=\"--type-label\">Label size</ui-option>","<ui-option value=\"--type-title\">Title size</ui-option>","<ui-option value=\"--type-subheading\">Sub-heading size</ui-option>","<ui-option value=\"--type-heading\">Heading size</ui-option>","<ui-option value=\"--type-display\">Display size</ui-option>","<ui-option value=\"--type-leading\">Leading</ui-option>","<ui-option value=\"--small-mark-sm\">Mark sm</ui-option>","<ui-option value=\"--small-mark-md\">Mark md, the default</ui-option>","<ui-option value=\"--small-mark-lg\">Mark lg</ui-option>","<ui-option value=\"--small-switch-width-lg\">Switch width lg</ui-option>","<ui-option value=\"--small-nested-height\">Nested control height</ui-option>","<ui-option value=\"--radius-nested\">Nested control radius</ui-option>","<ui-option value=\"--radius-control\">Radius</ui-option>","<ui-option value=\"--levels-field-gap\">Field gap</ui-option>","<ui-option value=\"--levels-group-gap\">Group gap</ui-option>","<ui-option value=\"--radius-surface\">Card radius</ui-option>","<ui-option value=\"--radius-dialog\">Dialog radius</ui-option>","<ui-option value=\"--levels-dialog-padding\">Dialog padding</ui-option>","<ui-option value=\"--levels-region-padding\">Sidebar padding</ui-option>","<ui-option value=\"--page-margin\">Page margin</ui-option>","<ui-option value=\"--levels-surface-padding\">Card padding</ui-option>"],"contract":"<li data-state=\"pass\">Holds: R1 H = S + 2 × I + 2 × B</li>\n<li data-state=\"pass\">Holds: R2 Icon sizes ascend and icon-lg is the slot</li>\n<li data-state=\"pass\">Holds: R3 The slot is never smaller than the text, from 10px to 22px</li>","proposed":"<li data-state=\"pass\">Holds: P2 H, S and I are whole pixels at every whole font size</li>\n<li data-state=\"pass\">Holds: P5 Leading text in an input sits at its end's edge (a prefix one margin in), and help text lines up with the input's outer edge</li>\n<li data-state=\"pass\">Holds: P7 A mark never outgrows the slot, from 10px to 22px</li>\n<li data-state=\"pass\">Holds: P8 A nested control sits one margin from the top, side and bottom of its host</li>\n<li data-state=\"pass\">Holds: P9 No two type roles share a size within sm, md or lg, from 12px to 22px</li>\n<li data-state=\"pass\">Holds: P10 Tier multipliers are whole or half numbers and ascend from 1</li>\n<li data-state=\"note\">Note: N1 8 of 13 sizes are under a 44px touch target</li>","cross":"<li data-state=\"note\">Note: Padding reaches zero at 10px text</li>\n<li data-state=\"note\">Note: The slot equals the text at 8px text</li>\n<li data-state=\"note\">Note: Controls reach a 44px touch target at 17.5px text, so from 18px up</li>\n<li data-state=\"note\">Note: Label text reaches 10px at 12px text; below that it is smaller</li>\n<li data-state=\"note\">Note: Sub-heading equals Title at 12px text; below that the heading roles bunch up</li>\n<li data-state=\"note\">Note: A medium mark fills the slot at 8px text</li>\n<li data-state=\"note\">Note: The radius equals a pill at 7px text; smaller sizes are capped at a pill</li>","solve":{"--control-height|40":"<li>\n<span>Slot, Slope<span class=\"m\">2 → 2.238</span>\n</span>\n<button class=\"b\" type=\"button\" aria-label=\"Set Slot, Slope to 2.238\">Apply</button>\n</li>\n<li>\n<span>Slot, Offset<span class=\"m\">-8 → -4.667</span>\n</span>\n<button class=\"b\" type=\"button\" aria-label=\"Set Slot, Offset to -4.667\">Apply</button>\n</li>\n<li>\n<span>Margins &amp; gutters, Amount<span class=\"m\">1 → 2</span>\n</span>\n<button class=\"b\" type=\"button\" aria-label=\"Set Margins &amp; gutters, Amount to 2\">Apply</button>\n</li>\n<li>\n<span>Margins &amp; gutters, Offset<span class=\"m\">-1 → 4</span>\n</span>\n<button class=\"b\" type=\"button\" aria-label=\"Set Margins &amp; gutters, Offset to 4\">Apply</button>\n</li>","--type-label|40":"<li>\n<span>Type roles, Label<span class=\"m warn\">needs 26, outside its range</span>\n</span>\n</li>","--control-icon-sm|40":"<li>No constant moves this value at this view.</li>","--control-slot|":"<li>\n<span>Slot, Slope<span class=\"m\">+14 px per 1</span>\n</span>\n</li>\n<li>\n<span>Slot, Offset<span class=\"m\">+1 px per 1px</span>\n</span>\n</li>"},"lint":{"ok":"<li data-state=\"pass\">Z = 0.5F − 4. 3 of 3 rows are on the line. Fractional slope or offset: not whole at every size.</li>","mixed":"<li data-state=\"pass\">H = 2F. 4 of 4 rows are on the line. The jig has 4F − 26.</li>\n<li data-state=\"pass\">S = 2F − 8. 4 of 4 rows are on the line. Same as the jig.</li>\n<li data-state=\"fail\">Q = 0.5F. 3 of 4 rows are on the line; off it: F 14 has 99, the line gives 7. Fractional slope or offset: not whole at every size.</li>","none":"<li data-state=\"fail\">No column named F. Name the font size column F in the header row.</li>","few":"<li data-state=\"pass\">H = 0.5F − 4. 2 of 2 rows are on the line. The jig has 4F − 26. Fractional slope or offset: not whole at every size.</li>"},"imp":"<li>Not a jig change set: $schema is not jig.changeset/1.</li>"};
const plain = (markup) => tidy(markup).replace(/ id="ui-option-\d+"/g, '');
const firstDiff = (got, want) => { const at = got.findIndex((line, i) => line !== want[i]); return at < 0 && got.length === want.length ? 'same' : `line ${at < 0 ? want.length : at}: ${got[at < 0 ? want.length : at]} (wanted ${want[at < 0 ? want.length : at]})`; };

await test('the jig canvas is the markup it was, attribute for attribute', async () => {
  const from = document.createDocumentFragment(), stop = mountJsx(hJsx(Canvas, null), from);
  try {
    const got = tidy([...from.childNodes].map((n) => n.outerHTML ?? '').join('')).split('\n');
    eq(firstDiff(got, CANVAS_SNAPSHOT.split('\n')), 'same', 'the canvas markup');
  } finally { stop(); }
});

await test('a list of options keeps the element of each id when it is rebuilt with the same ids', async () => {
  const box = document.createElement('div'), items = signal([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]);
  document.body.append(box);
  const stop = mountJsx(hJsx(Options, { items }), box);
  try {
    const first = [...box.querySelectorAll('ui-option')];
    eq(first.map((o) => [o.getAttribute('value'), o.textContent]), [['a', 'A'], ['b', 'B']], 'the options as written');
    items.value = [{ id: 'b', label: 'B' }, { id: 'a', label: 'A' }, { id: 'c', label: 'C' }];
    await wait(50);
    const next = [...box.querySelectorAll('ui-option')];
    eq(next.map((o) => o.getAttribute('value')), ['b', 'a', 'c'], 'the new order');
    eq([next[0] === first[1], next[1] === first[0]], [true, true], 'each id keeps its element');
  } finally { stop(); box.remove(); }
});

const drive = async (win, doc, target, value) => {
  const sel = doc.querySelector('#s-target'), inp = doc.querySelector('#s-value');
  sel.value = target; sel.dispatchEvent(new win.Event('change', { bubbles: true }));
  inp.value = value; inp.dispatchEvent(new win.Event('input', { bubbles: true }));
  await wait(20);
};
await test('the jig\'s option lists, check lists, Solve rows, import errors and lint lines are the markup they were', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    const list = (id) => plain(doc.querySelector(`#${id} [data-part="list"]`).innerHTML);
    eq(firstDiff(list('c-theme').split('\n'), LIST_SNAPSHOT.theme), 'same', 'the theme options');
    eq(firstDiff(list('s-target').split('\n'), LIST_SNAPSHOT.target), 'same', 'the Solve target options');
    for (const id of ['contract', 'proposed', 'cross']) eq(firstDiff(plain(doc.getElementById(id).innerHTML).split('\n'), LIST_SNAPSHOT[id].split('\n')), 'same', `the ${id} list`);
    for (const [key, want] of Object.entries(LIST_SNAPSHOT.solve)) {
      const [target, value] = key.split('|');
      await drive(win, doc, target, value);
      eq(firstDiff(plain(doc.getElementById('s-out').innerHTML).split('\n'), want.split('\n')), 'same', `Solve rows for ${key}`);
    }
    for (const [text, name] of [['F Z\n10 1\n12 2\n14 3', 'ok'], ['F H S Q\n10 20 12 5\n12 24 16 6\n14 28 20 99\n16 32 24 8', 'mixed'], ['H S\n1 2\n3 4\n5 6', 'none'], ['F H\n10 1\n12 2', 'few']]) {
      doc.getElementById('lint-in').value = text; doc.getElementById('lint-go').click();
      eq(firstDiff(plain(doc.getElementById('lint-out').innerHTML).split('\n'), LIST_SNAPSHOT.lint[name].split('\n')), 'same', `lint lines: ${name}`);
    }
    doc.getElementById('import-open').click(); doc.getElementById('imp-text').value = '{}'; doc.getElementById('imp-apply').click();
    eq(firstDiff(plain(doc.getElementById('imp-errs').innerHTML).split('\n'), [LIST_SNAPSHOT.imp]), 'same', 'the import\'s errors');
  } finally { frame.remove(); }
});

await test('a Solve row\'s Apply button sets the constant it names', async () => {
  const { frame, win, doc } = await framed(1600);
  try {
    await drive(win, doc, '--control-height', '40');
    const b = doc.querySelector('#s-out button.b');
    eq(/^Set .+ to [\d.]+$/.test(b.getAttribute('aria-label')), true, `the button is named for its move: ${b.getAttribute('aria-label')}`);
    eq(win.jig.changeSet().changes.length, 0, 'no change yet');
    b.click();
    await wait(50);
    eq(win.jig.changeSet().changes.length, 1, 'the click moved one constant');
  } finally { frame.remove(); }
});

/** Loads the built jig in a frame (by its address, or from `srcdoc` when given), runs `run(win, doc)` once the block has run, and removes the frame. */
async function onJig(run, srcdoc) {
  const frame = Object.assign(document.createElement('iframe'), srcdoc ? { srcdoc } : { src: new URL('../../jig/dist/jig.html', import.meta.url).href });
  frame.style.cssText = 'position:absolute;inline-size:1280px;block-size:900px;border:0';
  const loaded = new Promise((r) => { frame.addEventListener('load', r, { once: true }); });
  document.body.append(frame);
  try {
    await loaded;
    const win = /** @type {any} */ (frame.contentWindow), doc = /** @type {Document} */ (frame.contentDocument);
    eq(await until(() => win.jig && doc.querySelector('#sheet svg'), 8000), true, 'the jig ran');
    await run(win, doc);
  } finally { frame.remove(); }
}

await test('a jig tab change adds no history entry: two changes call no pushState and fire no hashchange, and the hash names the tab', async () => {
  await onJig(async (win, doc) => {
    // Spies, not history.length: a long suite fills the history (50 entries), and a full one hides an added one. A hash assignment fires hashchange; replaceState does not.
    let pushed = 0, changed = 0;
    const push = win.history.pushState;
    win.history.pushState = (...args) => { pushed += 1; return push.apply(win.history, args); };
    win.addEventListener('hashchange', () => { changed += 1; });
    const tab = (id) => /** @type {HTMLElement} */ (doc.querySelector(`#tabs ui-button[data-tab="${id}"]`));
    tab('type').click();
    tab('controls').click();
    await wait(200);
    eq([pushed, changed, win.location.hash, tab('controls').getAttribute('aria-selected')], [0, 0, '#controls', 'true'], 'pushState calls, hashchange events, the hash and the selected tab');
  });
});

await test('a jig in a srcdoc frame, as the site\'s Tune loads it, keeps the chosen tab across a reconnect', async () => {
  const text = await (await fetch(new URL('../../jig/dist/jig.html', import.meta.url))).text();
  await onJig(async (win, doc) => {
    const selected = () => doc.querySelector('#tabs [aria-selected="true"]')?.getAttribute('data-tab');
    /** @type {HTMLElement} */ (doc.querySelector('#tabs ui-button[data-tab="type"]')).click();
    eq(selected(), 'type', 'the chosen tab before the reconnect');
    const block = /** @type {Element} */ (doc.querySelector('block-jig')), parent = /** @type {Node} */ (block.parentNode), next = block.nextSibling;
    block.remove();
    await wait(50);
    parent.insertBefore(block, next);
    await wait(200);
    eq([selected(), win.location.hash], ['type', '#type'], 'the selected tab and the hash after the reconnect');
  }, text);
});

await test('opening the jig leaves jig-collapsed out of storage; a press writes it, and a stored 1 opens collapsed', async () => {
  const kept = localStorage.getItem('jig-collapsed');
  try {
    localStorage.removeItem('jig-collapsed');
    await onJig(async (win, doc) => {
      eq(localStorage.getItem('jig-collapsed'), null, 'storage after opening');
      /** @type {HTMLElement} */ (doc.querySelector('#jig-collapse')).click();
      eq([localStorage.getItem('jig-collapsed'), doc.body.classList.contains('jig-off')], ['1', true], 'a press collapses and writes');
    });
    await onJig(async (win, doc) => {
      const b = /** @type {HTMLElement} */ (doc.querySelector('#jig-collapse'));
      eq([doc.body.classList.contains('jig-off'), b.textContent, b.getAttribute('aria-expanded')], [true, 'Show', 'false'], 'a stored 1 opens collapsed');
      b.click();
      eq(localStorage.getItem('jig-collapsed'), '0', 'a press expands and writes');
    });
  } finally {
    if (kept === null) localStorage.removeItem('jig-collapsed'); else localStorage.setItem('jig-collapsed', kept);
  }
});

await test('on the jig page a kit button and a native control draw the kit focus ring, at no offset', async () => {
  await onJig(async (win, doc) => {
    const probe = doc.body.appendChild(doc.createElement('i'));
    probe.style.outline = 'var(--color-focus-ring)';
    const of = (el) => { const s = win.getComputedStyle(el); return [s.outlineStyle, s.outlineWidth, s.outlineColor]; };
    const kit = of(probe);
    probe.remove();
    eq(kit[0], 'solid', 'the kit ring resolves on the jig page');
    for (const sel of ['#jig-collapse', 'details.tune > summary']) {
      const el = /** @type {HTMLElement} */ (doc.querySelector(sel));
      el.focus();
      eq(el.matches(':focus-visible'), true, `${sel} is focus-visible`);
      eq([...of(el), win.getComputedStyle(el).outlineOffset], [...kit, '0px'], `${sel}: ring and offset`);
    }
  });
});

await test('the built jig hints no preconnect, and still links its faces', async () => {
  await onJig(async (win, doc) => {
    eq([doc.querySelectorAll('link[rel="preconnect"]').length, doc.querySelectorAll('link[rel="stylesheet"][href^="https://fonts.googleapis.com/"]').length], [0, 1], 'preconnect links and font stylesheet links');
  });
});

await test('the jig takes the type roles from the kit: its source declares no .ty or .t-* rule, the built page has them only from tokens/type/type-roles.css, and its text takes their sizes and colours', async () => {
  const role = /^(?:\.host\s+)?\.(?:ty|t-[a-z]+)(?:\.(?:sm|lg))?$/;
  const src = await (await fetch(new URL('../../jig/jig.src.html', import.meta.url).href)).text();
  const own = [...src.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1].replace(/\/\*[\s\S]*?\*\//g, ' ')).join('\n');
  const ownRoles = [...own.matchAll(/([^{}]+)\{/g)].flatMap((m) => m[1].split(',').map((s) => s.trim())).filter((s) => role.test(s));
  eq(ownRoles, [], 'jig/jig.src.html declares no role rule of its own');
  const kitFile = (await (await fetch(new URL('../../tokens/type/type-roles.css', import.meta.url).href)).text()).replace(/\/\*[\s\S]*?\*\//g, ' ');
  await onJig(async (win, doc) => {
    /** @type {string[]} */ const where = [];
    const walk = (/** @type {CSSRuleList} */ rules, /** @type {string} */ owner) => { for (const r of rules) { if (r instanceof win.CSSStyleRule && r.selectorText.split(',').some((s) => role.test(s.trim()))) where.push(owner); if ('cssRules' in r) walk(/** @type {any} */ (r).cssRules, owner); } };
    // Only the page's own <style> sheets: the font host's linked sheet is cross-origin and its rules cannot be read.
    for (const s of doc.styleSheets) if (s.ownerNode instanceof win.HTMLStyleElement) walk(s.cssRules, s.ownerNode.id || '(none)');
    eq([where.length > 0, [...new Set(where)]], [true, ['type-roles']], 'every role rule of the built jig is in style#type-roles');
    eq(doc.querySelector('#type-roles')?.textContent?.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\s+/g, ' ').trim(), kitFile.replace(/\s+/g, ' ').trim(), 'style#type-roles is tokens/type/type-roles.css');
    const probe = (/** @type {Element} */ near, /** @type {string} */ css) => { const p = doc.createElement('div'); p.style.cssText = css; near.parentElement?.append(p); const s = win.getComputedStyle(p); const v = [s.fontSize, s.color]; p.remove(); return v; };
    for (const [sel, size, colour] of [['.ty.t-heading', '--type-heading', '--color-strong'], ['.ty.t-display', '--type-display', '--color-strong'], ['.ty.t-kicker', '--type-kicker', '--color-muted'], ['.ty.t-body.t-subtitle', '--type-body', '--color-muted']]) {
      const el = doc.querySelector(`[data-jig-canvas] ${sel}:not(.sm, .lg)`); // the md size, which var(--type-…) names
      eq(!!el, true, `the canvas has a ${sel}`);
      if (!el) continue;
      const s = win.getComputedStyle(el), want = probe(el, `font-size: var(${size}); color: var(${colour})`);
      eq([s.fontSize, s.color], want, `${sel} takes ${size} and ${colour}`);
    }
  });
});

await test('linked jig: height presets and capped radius, measured preview, toolbar inheritance and history', async () => {
  const { frame, win, doc } = await framed();
  const el = (id) => doc.getElementById(id);
  const change = (id, value, event = 'change') => {
    el(id).value = String(value);
    el(id).dispatchEvent(new win.Event(event, { bubbles: true }));
  };
  const gap = () => parseFloat(getComputedStyle(el('linked-toolbar').firstElementChild).columnGap);
  try {
    eq(setContext(win, { fontSize: 16 }), [], 'start on Affine');
    eq(win.jig.changeSet().context.profile, 'classic', 'installed theme');
    doc.querySelector('#profile [data-v="linked"]').click();
    change('s-value', 39, 'input');
    eq(el('s-out').textContent.includes('40px · residual +1px'), true, 'residual before applying');
    eq(el('linked-button').getBoundingClientRect().height, 32, 'no implicit change');
    el('s-out').querySelector('button').click();
    eq(el('linked-measured').textContent, 'Measured 40px high · 10px text padding · 10px part gap · 8px between controls', 'actual values');
    eq(el('linked-path').textContent.includes('10 = 40px height ÷ 8 = 5px unit'), true, 'calculation');
    change('s-target', '--radius-control');
    change('s-value', 30, 'input');
    eq(el('s-out').textContent.includes('20px · residual -10px'), true, 'radius caps before solving');
    el('s-out').querySelector('button').click();
    el('thirds').click();
    eq(el('linked-measured').textContent.includes('20px text padding · 10px part gap'), true, 'thirds only at text');
    change('iconPaddingUnits', 1);
    eq(parseFloat(getComputedStyle(el('linked-button')).paddingInlineStart), 5, 'icon ratio is independent');
    change('toolbarGapUnits', 3);
    eq(gap(), 15, 'local override');
    const saved = win.jig.changeSet();
    el('reset-toolbar').click();
    eq(gap(), 10, 'inherits again');
    change('partGapUnits', 1);
    eq(gap(), 5, 'responds to parent');
    eq(win.jig.importSet(JSON.stringify(saved)), [], 'import');
    eq(gap(), 15, 'restored');
    el('undo').click();
    eq(gap(), 5, 'undo import');
    el('redo').click();
    eq(gap(), 15, 'redo import');
    saved.context.spacing.heightSteps = 11;
    eq(win.jig.importSet(JSON.stringify(saved)).length > 0, true, 'unsupported count');
    eq(gap(), 15, 'refusal atomic');
    el('reset-all').click();
    eq(win.jig.changeSet().context.profile, 'classic', 'reset');
    el('undo').click();
    eq(gap(), 15, 'undo reset');
  } finally { frame.remove(); }
});
