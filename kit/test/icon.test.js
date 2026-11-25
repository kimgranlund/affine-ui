import { settled } from '../core/signals.js';
import { setIconSource, registerIcons, PHOSPHOR, WEIGHTS } from '../components/icon/icon.js';
import { icons } from './icons.js';
import { eq, test, mount, soon, data, wait, until, raceTimer } from './harness.js';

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
