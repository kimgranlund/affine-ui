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
