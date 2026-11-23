// Tests of the jig as a block, <block-jig> (kit/blocks/jig). The jig itself, on its page, is tested by the jig lines of `check` (jig/dist/jig.html).
// A test loads its own CSS: kit/test/index.html links components only.
import '../blocks/jig/jig.define.js';
import { eq, test, mount } from './harness.js';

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
