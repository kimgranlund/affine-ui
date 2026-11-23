import { settled } from '../core/signals.js';
import { setIconSource, PHOSPHOR } from '../components/icon/icon.js';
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

await test('ui-icon: setIconSource(PHOSPHOR) restores the default, which asks for the bold file of a name', async () => {
  const real = window.fetch, urls = [];
  window.fetch = (url) => { urls.push(String(url)); return Promise.resolve(new Response('', { status: 404 })); };
  try {
    setIconSource(null);
    setIconSource(PHOSPHOR);
    await mount('<ui-icon name="restore-probe"></ui-icon>');
    await until(() => urls.length > 0);
    eq(urls, ['https://cdn.jsdelivr.net/npm/@phosphor-icons/core@2.1.1/assets/bold/restore-probe-bold.svg'], 'the restored source asks for <name>-bold.svg in the pinned bold folder, not <name>.svg');
  } finally { window.fetch = real; setIconSource(null); }
});
