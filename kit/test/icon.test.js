import { settled } from '../core/signals.js';
import { setIconSource, registerIcons, PHOSPHOR, WEIGHTS, ICONS, iconsBeside } from '../components/icon/icon.js';
import { icons } from './icons.js';
import { eq, test, mount, soon, data, wait, until, raceTimer, stage, pageSheets } from './harness.js';

await test('ui-icon: an unregistered name is loaded once from the icon source, a registered one asks nothing, and a failed one draws nothing', async () => {
  const asked = [], pending = [], real = window.fetch;
  window.fetch = (url, ...rest) => { asked.push(String(url).split('/').pop()); const p = real(url, ...rest); pending.push(p.then((r) => r.clone().text()).catch(() => {})); return p; };
  // Every response asked for so far has been read in full, and the loader has had its turn after that.
  const landed = async () => { await Promise.all(pending); await soon(); await soon(); };
  const until = async (fn) => { for (let i = 0; i < 200 && !fn(); i++) await new Promise((r) => setTimeout(r, 10)); };
  try {
    setIconSource(new URL('./icons/', import.meta.url).href);
    const el = await mount('<div><ui-icon name="fixture-bell" id="a"></ui-icon><ui-icon name="fixture-bell" id="b"></ui-icon><ui-icon name="plus" id="c"></ui-icon><ui-icon name="no-such-icon" id="d"><svg id="own"></svg></ui-icon><ui-icon name="../icons/fixture-bell" id="e"></ui-icon><ui-icon name="Fixture-Bell" id="f"></ui-icon></div>');
    const d = (id) => el.querySelector(`#${id} > svg[data-part="glyph"] > path`)?.getAttribute('d') ?? null;
    eq([d('a'), d('c') === icons.plus], [null, true], 'first: a registered icon is drawn at once, a loaded one not yet');
    await until(() => d('a') && d('b'));
    await landed();
    eq([d('a') === icons.bell, d('b') === icons.bell], [true, true], 'both icons draw the path of the file');
    eq([...asked].sort(), ['fixture-bell.svg', 'no-such-icon.svg'], 'one request per name, and none for a registered name or for a name that is not an icon name');
    eq([d('d'), !!el.querySelector('#d > #own'), d('e'), d('f')], [null, true, null, null], 'a failed load draws nothing and leaves the children alone');
    setIconSource((name) => new URL(`./icons/fixture-bell.svg?as=${name}`, import.meta.url).href);
    const other = await mount('<ui-icon name="by-function"></ui-icon>');
    await until(() => other.querySelector('path'));
    eq([other.querySelector('path')?.getAttribute('d') === icons.bell, asked.at(-1)], [true, 'fixture-bell.svg?as=by-function'], 'a source can be a function from a name to a URL');
    setIconSource(null);
    asked.length = 0;
    const off = await mount('<ui-icon name="never-asked"></ui-icon>');
    await landed();
    eq([asked.length, off.children.length], [0, 0], 'with no source nothing is asked for');
  } finally { window.fetch = real; setIconSource(null); }
});

await test('ui-icon: settled does not wait for an icon file that never arrives', async () => {
  const real = window.fetch;
  window.fetch = () => new Promise(() => {});
  try {
    setIconSource('https://icons.invalid/');
    const icon = await mount('<ui-icon name="settled-never-arrives"></ui-icon>');
    eq(await raceTimer(icon.settled), 'settled', 'settled beats a 200 ms timer while the fetch is open');
  } finally { window.fetch = real; setIconSource(null); }
});

await test('ui-icon: setIconSource(PHOSPHOR) restores the default, which asks for the file of the weight each size draws in', async () => {
  const real = window.fetch, urls = [];
  window.fetch = (url) => { urls.push(String(url)); return Promise.resolve(new Response('', { status: 404 })); };
  try {
    setIconSource(null);
    setIconSource(PHOSPHOR);
    await mount('<div><ui-icon name="restore-probe" size="sm"></ui-icon><ui-icon name="restore-probe"></ui-icon><ui-icon name="restore-probe" size="lg"></ui-icon></div>');
    await until(() => urls.length >= 3);
    const at = 'https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/';
    eq([...urls].sort(), [`${at}bold/restore-probe-bold.svg`, `${at}light/restore-probe-light.svg`, `${at}regular/restore-probe.svg`], 'sm asks for <name>-bold.svg, md (the default) for regular/<name>.svg with no suffix, lg for <name>-light.svg, each in its pinned folder');
    eq(PHOSPHOR('x'), `${at}bold/x-bold.svg`, 'PHOSPHOR with no weight is the bold file, as before');
  } finally { window.fetch = real; setIconSource(null); }
});

// The user, 2026-11-24: "icon-sm: bold; icon-md: regular; icon-lg: light" (L-039).
await test('ui-icon: the weight follows the size: sm draws bold, md regular, lg light, and a change of size redraws', async () => {
  eq({ ...WEIGHTS }, { sm: 'bold', md: 'regular', lg: 'light' }, 'the table of size to weight');
  // Three different paths, one per weight, under one name; and a name registered with no weight.
  registerIcons({ 'weight-probe': 'M0 0h1v1z' }, 'bold');
  registerIcons({ 'weight-probe': 'M0 0h2v2z' }, 'regular');
  registerIcons({ 'weight-probe': 'M0 0h3v3z' }, 'light');
  registerIcons({ 'weight-any': 'M0 0h9v9z', 'weight-probe': 'M0 0h8v8z' });
  const el = await mount('<div><ui-icon name="weight-probe" size="sm" id="s"></ui-icon><ui-icon name="weight-probe" id="m"></ui-icon><ui-icon name="weight-probe" size="lg" id="l"></ui-icon><ui-icon name="weight-any" size="sm" id="as"></ui-icon><ui-icon name="weight-any" size="lg" id="al"></ui-icon></div>');
  const d = (id) => el.querySelector(`#${id} > svg[data-part="glyph"] > path`)?.getAttribute('d') ?? null;
  eq([d('s'), d('m'), d('l')], ['M0 0h1v1z', 'M0 0h2v2z', 'M0 0h3v3z'], 'each size draws the path registered for its weight, over the one with no weight');
  eq([d('as'), d('al')], ['M0 0h9v9z', 'M0 0h9v9z'], 'a name registered with no weight draws at every size');
  const m = el.querySelector('#m');
  m.setAttribute('size', 'lg'); await m.settled;
  eq(d('m'), 'M0 0h3v3z', 'md made lg redraws in light');
  m.removeAttribute('size'); await m.settled;
  eq(d('m'), 'M0 0h2v2z', 'back to md, regular again');
});

await test('ui-icon: with the source off, a name registered only in another weight draws nothing at this size', async () => {
  setIconSource(null);
  registerIcons({ 'bold-only-probe': 'M0 0h4v4z' }, 'bold');
  const el = await mount('<div><ui-icon name="bold-only-probe" size="sm" id="s"></ui-icon><ui-icon name="bold-only-probe" id="m"></ui-icon></div>');
  const drawn = (id) => !!el.querySelector(`#${id} > svg[data-part="glyph"]`);
  eq([drawn('s'), drawn('m')], [true, false], 'bold draws at sm; md asks for regular, which no one registered, and is blank');
});

await test('ui-icon: a base URL source serves one file for every weight, asked for once', async () => {
  const real = window.fetch, urls = [];
  window.fetch = (url) => { urls.push(String(url)); return Promise.resolve(new Response('', { status: 404 })); };
  try {
    setIconSource('https://icons.invalid/');
    await mount('<div><ui-icon name="base-probe" size="sm"></ui-icon><ui-icon name="base-probe"></ui-icon><ui-icon name="base-probe" size="lg"></ui-icon></div>');
    await until(() => urls.length > 0); await soon(); await soon();
    eq(urls, ['https://icons.invalid/base-probe.svg'], 'one request for the three sizes');
  } finally { window.fetch = real; setIconSource(null); }
});

// The name a control takes from its content, by the accname walk: a hidden subtree adds nothing, an aria-label or an alt or an svg title names its node.
const fromContent = (n) => {
  if (n.nodeType === 3) return n.data;
  if (n.nodeType !== 1 || n.getAttribute('aria-hidden') === 'true') return '';
  const label = n.getAttribute('aria-label');
  if (label) return label;
  if (n.localName === 'img') return n.getAttribute('alt') ?? '';
  const title = n.localName === 'svg' ? n.querySelector(':scope > title') : null;
  if (title) return title.textContent;
  return [...n.childNodes].map(fromContent).join('');
};
/** The computed accessible name where the engine has it, else the walk above. @param {Element} el */
const computedName = (el) => ((/** @type {any} */ (el)).computedName ?? fromContent(el)).replace(/\s+/g, ' ').trim();

const EXPOSED = [
  ['text', '<ui-icon name="x">Close</ui-icon>'], ['a character', '<ui-icon>&times;</ui-icon>'],
  ['clipped text', '<ui-icon name="x"><span style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden">Close</span></ui-icon>'],
  ['an img with alt', '<ui-icon><img alt="Close" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></ui-icon>'],
  ['svg text', '<ui-icon><svg viewBox="0 0 10 10"><text x="0" y="8">Tx</text></svg></ui-icon>'],
  ['an svg title', '<ui-icon><svg viewBox="0 0 10 10"><title>Close</title><path d="M0 0h10v10z"/></svg></ui-icon>'],
  ['aria-label', '<ui-icon name="x" aria-label="Close"></ui-icon>'], ['aria-labelledby', '<ui-icon name="x" aria-labelledby="l319-by"></ui-icon>'],
  ['title', '<ui-icon name="x" title="Close"></ui-icon>'],
  ['aria-label inside', '<ui-icon><svg viewBox="0 0 10 10" role="img" aria-label="Close"></svg></ui-icon>'],
  ['aria-labelledby inside', '<ui-icon><svg viewBox="0 0 10 10" aria-labelledby="l319-by"></svg></ui-icon>'],
  ['title inside', '<ui-icon><svg viewBox="0 0 10 10" title="Close"></svg></ui-icon>'],
  ['a tabindex', '<ui-icon name="x" tabindex="0"></ui-icon>'], ['a tabindex inside', '<ui-icon><svg viewBox="0 0 10 10" tabindex="0"></svg></ui-icon>'],
  ['a role', '<ui-icon name="x" role="img"></ui-icon>'], ['aria-describedby', '<ui-icon name="x" aria-describedby="l319-by"></ui-icon>'],
  // L-327 (the review of L-319): what a person can reach or be told of, with no name of its own
  ['aria-description', '<ui-icon name="x" aria-description="Closes the panel"></ui-icon>'],
  ['a link inside', '<ui-icon><a href="#l327"></a></ui-icon>'], ['a button inside', '<ui-icon><button type="button"></button></ui-icon>'],
  ['an input inside', '<ui-icon><input type="checkbox"></ui-icon>'], ['an image input with alt inside', '<ui-icon><input type="image" alt="Close" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></ui-icon>'],
];
const HIDDEN = [
  ['a registered name', '<ui-icon name="x"></ui-icon>'], ['no name and no content', '<ui-icon></ui-icon>'], ['white space', '<ui-icon name="x">  </ui-icon>'],
  ['an empty aria-label', '<ui-icon name="x" aria-label=""></ui-icon>'], ['an empty title', '<ui-icon name="x" title=""></ui-icon>'],
  ['an img with an empty alt', '<ui-icon><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></ui-icon>'],
  ['an svg of the author\'s own, with no text', '<ui-icon><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0h10v10z"/></svg></ui-icon>'],
];

await test('ui-icon: it is hidden from assistive technology only when nothing about it can name it or reach it; each of text, alt, svg text and title, a label, a tab stop, a role and a description keeps it exposed', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount(`<div><span id="l319-by">By</span>${[...EXPOSED, ...HIDDEN].map(([, m]) => m).join('')}</div>`);
  const icons = [...wrap.querySelectorAll('ui-icon')];
  eq(icons.length, EXPOSED.length + HIDDEN.length, 'every row mounted');
  const got = icons.map((el) => el.getAttribute('aria-hidden'));
  EXPOSED.forEach(([what], i) => eq([what, got[i]], [what, null], `an icon with ${what} is exposed`));
  HIDDEN.forEach(([what], i) => eq([what, got[EXPOSED.length + i]], [what, 'true'], `an icon with ${what} is hidden`));
});

await test('ui-icon: a button named by what its icon holds keeps its name, and a hidden icon adds none', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const cases = [
    ['svg text', '<ui-icon><svg viewBox="0 0 10 10"><text x="0" y="8">Tx</text></svg></ui-icon>', 'Tx'], ['a character', '<ui-icon>&times;</ui-icon>', '×'],
    ['clipped text', '<ui-icon name="x"><span style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden">Close</span></ui-icon>', 'Close'],
    ['an img alt', '<ui-icon><img alt="Close" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></ui-icon>', 'Close'],
    ['a registered glyph', '<ui-icon name="x"></ui-icon>Add', 'Add'],
  ];
  const wrap = await mount(`<div>${cases.map(([, icon]) => `<ui-button>${icon}</ui-button>`).join('')}</div>`);
  cases.forEach(([what, , name], i) => eq([what, computedName(wrap.children[i])], [what, name], `the button's name from ${what}`));
});

await test('ui-icon: a name, a tab stop, a role or a description that arrives later exposes it, in each place it can arrive', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><span id="l319-by">By</span><ui-icon name="x" id="a"></ui-icon><ui-icon name="x" id="b"></ui-icon><ui-icon name="x" id="c"></ui-icon><ui-icon name="x" id="d"></ui-icon><ui-icon name="x" id="e"></ui-icon><ui-icon name="x" id="f"></ui-icon><ui-icon name="x" id="g"> </ui-icon><ui-icon name="x" id="h"></ui-icon><ui-icon name="x" id="i"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="></ui-icon><ui-icon name="x" id="j"><svg viewBox="0 0 10 10"></svg></ui-icon></div>');
  const $ = (id) => wrap.querySelector(`#${id}`), hidden = (id) => $(id).getAttribute('aria-hidden');
  eq(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map(hidden), Array(10).fill('true'), 'all hidden at first');
  $('a').setAttribute('aria-label', 'L'); $('b').setAttribute('aria-labelledby', 'l319-by'); $('c').setAttribute('title', 'T');
  $('d').setAttribute('tabindex', '0'); $('e').setAttribute('role', 'img'); $('f').setAttribute('aria-describedby', 'l319-by');
  $('g').lastChild.data = '×'; // a text node's data: no attribute and no child changes
  $('h').append(Object.assign(document.createElement('span'), { textContent: 'Close' })); // a child added
  $('i').querySelector('img').setAttribute('alt', 'Close'); // an alt inside
  $('j').querySelector('svg:not([data-part])').setAttribute('aria-label', 'Close'); // a name inside, deeper than a child
  await soon();
  eq(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map(hidden), Array(10).fill(null), 'each exposes the icon: aria-label, aria-labelledby, title, tabindex, role, aria-describedby, text data, a child, an alt, a name inside');
  $('a').removeAttribute('aria-label'); $('g').lastChild.data = ' ';
  await soon();
  eq([hidden('a'), hidden('g')], ['true', 'true'], 'losing the name, or the text, hides it again');
});

await test('ui-icon: a link inside that gains an href exposes the icon and loses it again, and an input inside whose type changes to and from hidden does the same (L-351)', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><ui-icon name="x" id="a"><a></a></ui-icon><ui-icon name="x" id="b"><input type="hidden"></ui-icon></div>');
  const $ = (id) => wrap.querySelector(`#${id}`), hidden = (id) => $(id).getAttribute('aria-hidden');
  eq([hidden('a'), hidden('b')], ['true', 'true'], 'an a with no href and a hidden input leave it hidden');
  $('a').querySelector('a').setAttribute('href', '#l351'); $('b').querySelector('input').setAttribute('type', 'checkbox');
  await soon();
  eq([hidden('a'), hidden('b')], [null, null], 'an href and a visible type expose it');
  $('a').querySelector('a').removeAttribute('href'); $('b').querySelector('input').setAttribute('type', 'hidden');
  await soon();
  eq([hidden('a'), hidden('b')], ['true', 'true'], 'losing the href, or the type becoming hidden, hides it again');
});

await test('ui-icon: an aria-hidden the page wrote is kept in every order, and the element\'s own write is the only one it removes', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><ui-icon name="x" id="a"></ui-icon><ui-icon name="x" id="b"></ui-icon><ui-icon name="x" id="c"></ui-icon><ui-icon name="x" id="d"><svg viewBox="0 0 10 10"></svg></ui-icon></div>');
  const $ = (id) => wrap.querySelector(`#${id}`), hidden = (id) => $(id).getAttribute('aria-hidden');
  eq(['a', 'b', 'c', 'd'].map(hidden), ['true', 'true', 'true', 'true'], 'hidden by the element');
  $('a').setAttribute('aria-hidden', 'true'); // the page writes over the element's, the same value
  $('b').setAttribute('aria-hidden', 'false');
  $('d').querySelector('svg:not([data-part])').setAttribute('aria-hidden', 'true'); // the author's own svg: not the host's attribute
  await soon();
  $('a').setAttribute('aria-label', 'Named later'); $('b').setAttribute('aria-label', 'Named later'); $('d').setAttribute('aria-label', 'Named later');
  await soon();
  eq([hidden('a'), hidden('b'), hidden('d')], ['true', 'false', null], 'the page\'s own value is kept after the icon is named; an attribute on an svg inside is not the page\'s on the host');
  $('c').removeAttribute('aria-hidden'); // the page removes what the element wrote
  await soon();
  eq(hidden('c'), 'true', 'an unnamed icon the page unhid is hidden again by the element');
  $('c').setAttribute('aria-hidden', 'false'); $('c').removeAttribute('aria-hidden'); $('c').setAttribute('aria-label', 'Named');
  await soon();
  eq(hidden('c'), null, 'a page that removed its own aria-hidden from a named icon leaves it exposed');
});

await test('ui-icon: an aria-description, a link, a button or an input that arrives later exposes it (L-327)', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><ui-icon name="x" id="a"></ui-icon><ui-icon name="x" id="b"></ui-icon><ui-icon name="x" id="c"></ui-icon><ui-icon name="x" id="d"></ui-icon></div>');
  const $ = (id) => wrap.querySelector(`#${id}`), hidden = (id) => $(id).getAttribute('aria-hidden');
  eq(['a', 'b', 'c', 'd'].map(hidden), Array(4).fill('true'), 'hidden at first');
  $('a').setAttribute('aria-description', 'D'); $('b').append(Object.assign(document.createElement('a'), { href: '#l327' }));
  $('c').append(document.createElement('button')); $('d').append(Object.assign(document.createElement('input'), { type: 'checkbox' }));
  await soon();
  eq(['a', 'b', 'c', 'd'].map(hidden), Array(4).fill(null), 'each exposes the icon: aria-description, a link, a button, an input');
});

// The drain at the head of the naming effect (icon.js): a page's aria-hidden written one microtask after the icon is named is its own and is kept. Without the drain the effect
// reads the page's write as its own and removes it.
await test('ui-icon: a page\'s aria-hidden written one microtask after the icon is named is kept (L-327)', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><ui-icon name="x" id="a"></ui-icon></div>');
  const a = wrap.querySelector('#a');
  eq(a.getAttribute('aria-hidden'), 'true', 'hidden by the element');
  a.setAttribute('aria-label', 'Named');
  Promise.resolve().then(() => a.setAttribute('aria-hidden', 'true'));
  await soon();
  eq(a.getAttribute('aria-hidden'), 'true', 'the page\'s write one microtask after the naming is kept');
});

await test('ui-icon: a copy of an upgraded unnamed icon carries the element\'s aria-hidden with no memory, so naming the copy does not expose it (the stated limit)', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><ui-icon name="x" id="a"></ui-icon></div>');
  const copy = wrap.querySelector('#a').cloneNode(true);
  copy.id = 'b';
  wrap.append(copy);
  await soon();
  copy.setAttribute('aria-label', 'Named');
  await soon();
  eq([wrap.querySelector('#a').getAttribute('aria-hidden'), copy.getAttribute('aria-hidden')], ['true', 'true'], 'the copy keeps it as the page\'s');
});

await test('ui-icon: a page\'s aria-hidden survives a move in one task, and a write made while the icon is detached for longer', async () => {
  registerIcons({ x: 'M0 0h256v256z' });
  const wrap = await mount('<div><ui-icon name="x" id="a"></ui-icon><ui-icon name="x" id="b"></ui-icon><ui-icon name="x" id="c"></ui-icon><section id="to"></section></div>');
  const [a, b, c] = ['a', 'b', 'c'].map((id) => wrap.querySelector(`#${id}`));
  a.setAttribute('aria-hidden', 'true'); // the page writes over the element's, then moves the icon in the same task
  wrap.querySelector('#to').append(a);
  b.remove(); c.remove();
  await soon(); // out of the document for a whole task: the element has torn down and its observer is gone
  b.setAttribute('aria-hidden', 'false'); // written while detached
  wrap.append(b, c); // c is a plain move: nothing of the page's
  await soon();
  for (const el of [a, b, c]) el.setAttribute('aria-label', 'Named');
  await soon();
  eq([a, b, c].map((el) => el.getAttribute('aria-hidden')), ['true', 'false', null], 'the page\'s write in the move\'s task and the one made detached are kept; the element\'s own write is removed when a moved icon is named');
});

// Issue #1: under a CSP whose connect-src leaves jsDelivr out and whose script-src names the kit's host (a Claude artifact's), fetch is blocked and import() is not.
// Each case is a fresh frame, so its icon.js is a module of its own with an empty registry. The frame's CSP allows scripts from this origin, which serves
// the kit and the built icons/ (the repo's stand-in for jsDelivr's @affine-ui/kit@X beside @affine-ui/icons@X); jsDelivr is not in it, so the default source is refused.
const cspFrame = async (call, body) => {
  const icon = new URL('../components/icon/icon.js', import.meta.url).href, define = new URL('../components/icon/icon.define.js', import.meta.url).href;
  // The host is named, as an artifact names jsDelivr: Firefox does not take 'self' in a srcdoc frame for its parent's origin, and refuses the kit's own modules.
  const csp = `default-src 'self'; connect-src ${location.origin}; script-src ${location.origin} 'unsafe-inline'; style-src 'self' 'unsafe-inline'`;
  const frame = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html><meta http-equiv="Content-Security-Policy" content="${csp}">${pageSheets()}<script>window.blocked = []; document.addEventListener('securitypolicyviolation', (e) => window.blocked.push(e.effectiveDirective));</script><script type="module">import { setIconSource } from '${icon}'; ${call}; await import('${define}'); window.ready = true;</script><body><div class="scope" style="font-size:16px">${body}</div>` });
  stage.replaceChildren(frame);
  await until(() => frame.contentWindow?.ready, 5000);
  return frame;
};
const glyphs = (frame) => [...frame.contentDocument.querySelectorAll('ui-icon')].map((i) => i.querySelector(':scope > svg[data-part="glyph"] > path')?.getAttribute('d') ?? null);
const importsOf = (frame) => frame.contentWindow.performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith(ICONS));

await test("ui-icon: setIconSource('module') draws each size in its weight from @affine-ui/icons where a CSP blocks fetch, and the default source draws nothing there", async () => {
  eq(ICONS, new URL('/icons/', location.href).href, "in the repo the modules are the built icons/ beside kit/");
  const want = await Promise.all(['bold', 'regular', 'light'].map(async (w) => (await import(`${ICONS}${w}/user.js`)).d));
  eq([want[1] === icons.user, want[0] !== want[1], want[2] !== want[1]], [true, true, true], 'the regular module is Phosphor\'s regular user (the hand-copied path in icons.js), and bold and light differ from it');
  const three = '<ui-icon name="user" size="sm"></ui-icon><ui-icon name="user"></ui-icon><ui-icon name="user" size="lg"></ui-icon>';
  const fetched = await cspFrame('', three);
  try {
    eq(await until(() => fetched.contentWindow.blocked.includes('connect-src')), true, 'the default source asks jsDelivr, and the CSP blocks it');
    await wait(100);
    eq(glyphs(fetched), [null, null, null], 'negative control: with the default source nothing draws');
  } finally { fetched.remove(); }
  const imported = await cspFrame("setIconSource('module')", three);
  try {
    await until(() => glyphs(imported).every(Boolean));
    eq(glyphs(imported).map((d) => want.indexOf(d)), [0, 1, 2], "with 'module': sm draws the bold module, md the regular, lg the light");
    eq([imported.contentWindow.blocked.filter((d) => /^(connect|script)-src/.test(d)).length, importsOf(imported).map((n) => n.slice(ICONS.length)).sort()], [0, ['bold/user.js', 'light/user.js', 'regular/user.js']], 'one import per weight, and nothing the CSP blocks');
  } finally { imported.remove(); }
});

await test("ui-icon: with setIconSource('module') a name that is no icon draws nothing, makes one import request and is not retried", async () => {
  const frame = await cspFrame("setIconSource('module')", '<ui-icon name="no-such-icon"><svg id="own"></svg></ui-icon><ui-icon name="no-such-icon"></ui-icon>');
  try {
    await until(() => importsOf(frame).length > 0);
    await wait(150);
    const doc = frame.contentDocument;
    doc.querySelector('.scope').insertAdjacentHTML('beforeend', '<ui-icon name="no-such-icon"></ui-icon>');
    await wait(150);
    eq([importsOf(frame).map((n) => n.slice(ICONS.length)), glyphs(frame), !!doc.querySelector('ui-icon > #own')], [['regular/no-such-icon.js'], [null, null, null], true], 'two icons and a third added after the failure: one request, nothing drawn, the author\'s children kept');
  } finally { frame.remove(); }
});

await test('ui-icon: the icons package is found beside the kit at the kit\'s version, wherever the kit is served from', async () => {
  const at = (root) => iconsBeside(`${root}components/icon/icon.js`);
  eq([
    at('https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.46.0/'),
    at('https://unpkg.com/@affine-ui/kit@0.46.0/'),
    at('http://localhost:5173/node_modules/@affine-ui/kit/'),
    at('http://127.0.0.1:8080/kit/'),
    at('https://example.com/assets/'),
  ], [
    'https://cdn.jsdelivr.net/npm/@affine-ui/icons@0.46.0/',
    'https://unpkg.com/@affine-ui/icons@0.46.0/',
    'http://localhost:5173/node_modules/@affine-ui/icons/',
    'http://127.0.0.1:8080/icons/',
    'https://example.com/icons/',
  ], 'kit@<v> becomes icons@<v>, kit becomes icons, and any other root a sibling icons/');
});
