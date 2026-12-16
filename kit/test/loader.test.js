// Tests of kit/core/loader.js (L-208): a tag that appears after load is defined and styled, and each file is fetched once.
// The suite page links nearly every stylesheet and defines most tags, so each case runs in a fresh frame that has the token files and nothing else, and loads the built runtime package's loader and table
// (`npm run build` writes dist/packages/kit/): the files a consumer gets.
import { eq, test, wait } from './harness.js';

const pkg = (path) => new URL(`../../dist/packages/kit/${path}`, import.meta.url).href;
const tokenPkg = (path) => new URL(`../../dist/packages/tokens/${path}`, import.meta.url).href; // the token files are their own package (D137)
const tokens = ['geometry.css', 'color.css', 'motion.css', 'reset.css'].map((f) => `<link rel="stylesheet" href="${tokenPkg(f)}">`).join('');

/** A frame with the tokens, `body` in it and `window.start()`, which starts the loader on the frame's document. */
async function frame(body) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;inset-block-start:0;inset-inline-start:0;inline-size:600px;block-size:400px;border:0';
  f.srcdoc = `<!doctype html><meta charset="utf-8">${tokens}<body>${body}<script type="module">
    window.start = async (options) => { const [{ startLoader }, { default: table }] = await Promise.all([import('${pkg('core/loader.js')}'), import('${pkg('core/loader.data.js')}')]); return (window.loader = startLoader(table, options)); };
    window.ready = true;
  </script>`;
  const loaded = new Promise((r) => f.addEventListener('load', r, { once: true }));
  document.body.append(f);
  await loaded;
  while (!f.contentWindow.ready) await wait(10);
  return f;
}
const fetched = (f, part) => f.contentWindow.performance.getEntriesByType('resource').filter((r) => r.name.includes(part)).length;
const links = (f, part) => [...f.contentDocument.querySelectorAll('link[rel=stylesheet]')].filter((l) => l.href.includes(part)).length;

await test('loader: a tag in the markup is undefined and unstyled until the loader runs, then defined and styled', async () => {
  const f = await frame('<ui-button id="b">Save</ui-button>');
  try {
    const d = f.contentDocument, b = d.getElementById('b');
    eq([f.contentWindow.customElements.get('ui-button'), f.contentWindow.getComputedStyle(b).display], [undefined, 'inline'], 'before: undefined and unstyled');
    const loader = await f.contentWindow.start();
    await loader.idle();
    eq(!!f.contentWindow.customElements.get('ui-button'), true, 'after: defined');
    eq(b.matches(':defined'), true, 'the element is upgraded');
    eq(f.contentWindow.getComputedStyle(b).display !== 'inline', true, 'after: styled by button.css');
    eq(f.contentWindow.getComputedStyle(b).height !== 'auto', true, 'a control height from the tokens');
  } finally { f.remove(); }
});

await test('loader: a tag inserted later, and one inside an inserted subtree, loads its files; a container brings its items', async () => {
  const f = await frame('');
  try {
    const d = f.contentDocument, w = f.contentWindow, loader = await w.start();
    await loader.idle();
    eq(w.customElements.get('ui-select'), undefined, 'nothing loaded for a page with no kit tag');
    const holder = d.createElement('div');
    holder.innerHTML = '<section><ui-select name="r" aria-label="Region"><div data-part="list"><ui-option value="a">A</ui-option></div></ui-select></section>';
    d.body.append(holder);
    await loader.idle();
    eq(['ui-select', 'ui-option'].map((t) => !!w.customElements.get(t)), [true, true], 'the select, nested two deep in what was inserted, and its option');
    eq(links(f, 'option/option.css') === 1 && links(f, 'select/select.css') === 1, true, 'each stylesheet is linked');
    eq(w.getComputedStyle(d.querySelector('ui-select')).display !== 'inline', true, 'the select is styled');
  } finally { f.remove(); }
});

await test('loader: a container brings its items before any item exists (the `with` list)', async () => {
  const f = await frame('');
  try {
    const w = f.contentWindow, loader = await w.start();
    f.contentDocument.body.append(f.contentDocument.createElement('ui-tabs'));
    await loader.idle();
    eq(['ui-tabs', 'ui-tab', 'ui-tab-panel'].map((t) => !!w.customElements.get(t)), [true, true, true], 'tabs, tab and panel');
  } finally { f.remove(); }
});

await test('loader: each file is fetched and linked once, however many tags use it, in the base-first order the table gives', async () => {
  const f = await frame('<ui-input aria-label="a"></ui-input>');
  try {
    const d = f.contentDocument, w = f.contentWindow, loader = await w.start();
    await loader.idle();
    for (let i = 0; i < 4; i++) { const b = d.createElement('ui-button'); b.textContent = 'x'; d.body.append(b); }
    d.body.insertAdjacentHTML('beforeend', '<div><ui-button>y</ui-button><ui-input aria-label="b"></ui-input><ui-number aria-label="n"></ui-number></div>');
    await loader.idle();
    await wait(50);
    eq([fetched(f, 'button/button.css'), fetched(f, 'button/button.define.js'), links(f, 'button/button.css')], [1, 1, 1], 'button: one fetch of each file, one link');
    eq([fetched(f, 'text-field/text-field.css'), links(f, 'text-field/text-field.css'), fetched(f, 'input/input.css')], [1, 1, 1], 'the text-field base, shared by the input and the number, once');
    const order = [...d.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href).filter((h) => /text-field\.css|input\.css|number\.css/.test(h));
    eq(order.findIndex((h) => h.includes('text-field.css')) < order.findIndex((h) => h.includes('input/input.css')), true, 'a base before its component');
  } finally { f.remove(); }
});

await test('loader: a stylesheet the page already links is not linked again; a stopped loader loads nothing more', async () => {
  const f = await frame('');
  try {
    const d = f.contentDocument, w = f.contentWindow;
    const own = d.createElement('link'); own.rel = 'stylesheet'; own.href = pkg('components/button/button.css'); d.head.append(own);
    const loader = await w.start();
    d.body.append(d.createElement('ui-button'));
    await loader.idle();
    eq(links(f, 'button/button.css'), 1, 'the page\'s own link stands alone');
    eq(!!w.customElements.get('ui-button'), true, 'the define file still loads');
    loader.stop();
    d.body.append(d.createElement('ui-switch'));
    await wait(100);
    eq(w.customElements.get('ui-switch'), undefined, 'a stopped loader loads nothing');
  } finally { f.remove(); }
});

await test('loader: a define file is imported only after the tag\'s stylesheets have loaded (a tag is never defined before it is styled)', async () => {
  const f = await frame('<ui-button id="b">Save</ui-button>');
  try {
    const d = f.contentDocument, w = f.contentWindow;
    // Hold the loader's links out of the document, so no stylesheet can load until the test lets them in.
    const held = [], attach = d.head.append.bind(d.head);
    d.head.append = (...nodes) => { held.push(...nodes); };
    const loader = await w.start();
    await wait(400);
    eq(held.length > 0 && held.every((l) => l.rel === 'stylesheet'), true, 'the loader made its stylesheet links and they are held');
    eq([w.customElements.get('ui-button'), fetched(f, 'button/button.define.js')], [undefined, 0], 'with its sheets not loaded the define file is neither imported nor defined');
    held.forEach((l) => attach(l));
    await loader.idle();
    eq([!!w.customElements.get('ui-button'), fetched(f, 'button/button.define.js')], [true, 1], 'once they load it is imported and defined');
    eq(w.getComputedStyle(d.getElementById('b')).height !== 'auto', true, 'and styled');
  } finally { f.remove(); }
});

await test('loader: without { patterns: true } (L-444, Kim\'s pick) a pattern\'s element links nothing, in the markup, inserted later or given its class later; a tag still loads', async () => {
  const f = await frame('<span class="badge">New</span><table class="table"><tr><td>1</td></tr></table>');
  try {
    const d = f.contentDocument, w = f.contentWindow;
    const loader = await w.start();
    d.body.insertAdjacentHTML('beforeend', '<div class="alert">a</div><kbd id="k">x</kbd><ui-button>Save</ui-button>');
    d.getElementById('k').classList.add('kbd');
    await loader.idle(); await wait(50);
    eq(['badge', 'table', 'alert', 'kbd'].map((p) => links(f, `patterns/${p}/${p}.css`)), [0, 0, 0, 0], 'no pattern sheet is linked');
    eq([...loader.loaded].some((k) => k.includes('.')), false, 'loaded holds no selector');
    eq(!!w.customElements.get('ui-button'), true, 'a tag is still defined');
  } finally { f.remove(); }
});

await test('loader: a pattern (D218) in the markup, inserted later, or given its class later, links its stylesheet once; a class no pattern has links nothing', async () => {
  const f = await frame('<span class="badge" id="a">New</span>');
  try {
    const d = f.contentDocument, w = f.contentWindow;
    eq(links(f, 'patterns/badge/badge.css'), 0, 'before: no badge sheet');
    const loader = await w.start({ patterns: true });
    await loader.idle();
    eq(links(f, 'patterns/badge/badge.css'), 1, 'a pattern in the markup at the start');
    d.body.insertAdjacentHTML('beforeend', '<div><table class="table"><tr><td>1</td></tr></table><span class="badge">2</span></div>');
    await loader.idle();
    eq([links(f, 'patterns/table/table.css'), links(f, 'patterns/badge/badge.css')], [1, 1], 'one inserted later, two deep, and a second badge links nothing more');
    const k = d.createElement('kbd'); d.body.append(k);
    await loader.idle();
    eq(links(f, 'patterns/kbd/kbd.css'), 0, 'a kbd with no class is no pattern');
    const before = d.querySelectorAll('link[rel=stylesheet]').length;
    k.className = 'nothing-here'; d.getElementById('a').classList.add('other');
    await loader.idle(); await wait(50);
    eq(d.querySelectorAll('link[rel=stylesheet]').length, before, 'a class change that makes no pattern links nothing');
    k.classList.add('kbd');
    await loader.idle();
    eq(links(f, 'patterns/kbd/kbd.css'), 1, 'the element that gains the pattern\'s class later');
    eq([...loader.loaded].includes('kbd.kbd'), true, 'loaded holds the selector');
  } finally { f.remove(); }
});

await test('loader: a pattern a block already brings is linked once (by URL), and a pattern element on a block page links nothing twice', async () => {
  const f = await frame('');
  try {
    const d = f.contentDocument, w = f.contentWindow, loader = await w.start({ patterns: true });
    d.body.insertAdjacentHTML('beforeend', '<block-index></block-index><table class="index"><tr><td>x</td></tr></table>');
    await loader.idle();
    eq(links(f, 'patterns/index/index.css'), 1, 'block-index uses the index pattern; its sheet is linked once');
  } finally { f.remove(); }
});
