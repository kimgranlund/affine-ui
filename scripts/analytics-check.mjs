// The lines on what the public site counts (D262, site/analytics.js, site/consent.js, jig/count.js): a static one for the site's section of check, and one set per engine, which the site's browser lines run beside their own.
// Nothing here reaches Google: the built files are answered at the public address from memory, a stand-in answers for Google's library and notes each command it is given as the request it would be, and every other request is refused and noted.
//   node scripts/analytics-check.mjs [chromium|firefox|webkit …] [--shots <folder>]    runs both by hand, after npm run build
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { at, read, root } from './fs.mjs';
import { PUBLIC } from './public-pages.mjs';
import { stripCss, stripJs } from './strip.mjs';

const ID = 'G-EXQ1CNXK0K', KEY = 'affine-ui-site-visits';
/** Kim's words and list (D262), written here a second time on purpose: the module and this agree, or the check fails. */
const TEXT = 'May we count visits? With your yes, Google Analytics sets cookies and records which pages are opened and three actions: copying code, opening the packages, copying a theme. It never records what you type. You can change this in Settings.';
const ALLOWED = { page_view: [], code_copy: ['entry'], packages_open: ['where'], theme_copy: [] };
/** What Google's library is told of the page with each request. */
const ABOUT = ['page_location', 'page_referrer', 'page_title'];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const GOOGLE = /(^|\.)(googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net)$/;

/** Stands in for Google's library. It is told of the page as the real one is, falls back to the address bar as the real one does, sets the cookies where it is told to, and sends whatever it is given, even while it is switched off: so a command our code should not have given is seen. */
const LIBRARY = `(() => {
  const about = {}, id = ${JSON.stringify(ID)};
  const send = (name, params) => fetch('https://www.google-analytics.com/g/collect', { method: 'POST', mode: 'no-cors', keepalive: true, body: JSON.stringify({ name, params, off: window['ga-disable-' + id] === true, about: { page_location: location.href, page_referrer: document.referrer, page_title: document.title, ...about } }) });
  window.given = 0;
  const run = ([what, a, b]) => {
    window.given++;
    if (what === 'set') Object.assign(about, a);
    if (what === 'config') { for (const n of ['_ga', '_ga_' + id.slice(2)]) document.cookie = n + '=1; Path=/; Domain=' + b.cookie_domain + '; ' + b.cookie_flags; if (b.send_page_view !== false) send('page_view', {}); }
    if (what === 'event') send(a, b ?? {});
  };
  const wait = window.dataLayer.splice(0);
  window.dataLayer.push = (a) => run([...a]);
  wait.forEach((a) => run([...a]));
})();`;

/** The static line: the list is the list, one module speaks to Google, the build wrote the one address in, and no built page holds the question without a script. */
export async function analyticsStatic({ check }) {
  const bad = [], src = await read('site/analytics.js');
  globalThis.location ??= /** @type {any} */ ({ hostname: '' });
  const { EVENTS, count } = await import('../site/analytics.js');
  const got = Object.fromEntries(Object.entries(EVENTS).map(([k, v]) => [k, Object.keys(v)])), want = Object.fromEntries(Object.entries(ALLOWED).filter(([k]) => k !== 'page_view'));
  if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`the events are ${JSON.stringify(got)}, Kim's list is ${JSON.stringify(want)}`);
  for (const [name, params] of [['page_scroll', {}], ['toString', {}], ['theme_copy', { theme: 'x' }], ['code_copy', { entry: 'a sentence typed' }], ['code_copy', { entry: 'components/button?x=1' }], ['packages_open', { where: 'elsewhere' }], ['code_copy', { entry: 'home', text: 'x' }]]) {
    let threw = false; try { count(name, params); } catch { threw = true; }
    if (!threw) bad.push(`count('${name}', ${JSON.stringify(params)}) was taken`);
  }
  if (!src.includes(`'${ID}'`)) bad.push(`the measurement ID is not ${ID}`);
  if (stripJs(src).includes(new URL(PUBLIC).hostname)) bad.push('site/analytics.js types the address itself: it is PUBLIC, written in by the build');
  const speaks = /googletagmanager|google-analytics|\bdataLayer\b|\bgtag\b|G-EXQ1CNXK0K/, hits = [];
  for (const dir of ['site', 'jig', 'kit', 'demo', 'prototypes', 'examples', 'compose']) for (const f of await readdir(at(dir), { recursive: true })) {
    if (!/\.(m?js|html|ts)$/.test(f) || /(^|\/)(dist|node_modules)\//.test(f)) continue;
    const text = await read(`${dir}/${f}`);
    if (speaks.test(/\.m?js$/.test(f) ? stripJs(text) : text)) hits.push(`${dir}/${f}`);
  }
  if (hits.join() !== 'site/analytics.js') bad.push(`Google Analytics is named in ${hits.join(', ') || 'no file'}: only site/analytics.js may`);
  for (const f of ['site/dist/site.js', 'site/dist/site.html', 'jig/dist/jig.html']) if (!(await read(f)).includes(PUBLIC) || !(await read(f)).includes(ID)) bad.push(`${f} lacks the address or the ID`);
  if ((await read('demo/dist/demo.html')).includes(ID)) bad.push('the demo holds the ID');
  for (const f of ['site/dist/site.html', 'site/dist/components/button.html']) if ((await read(f)).replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/data-srcdoc="[^"]*"/g, '').includes('May we count')) bad.push(`${f} holds the question in its markup: with scripts off it would show`);
  const css = stripCss(await read('site/consent.css')).replace(/@media[^{]*\{/g, '{');
  if (/\d(?:px|em|rem)\b/.test(css.replace(/, (?:1rem|0px)\)/g, ')'))) bad.push('site/consent.css holds a length of its own: read a token');
  check(!bad.length, `site: what the public site may count is Kim's list and no more, each parameter held to its form, only site/analytics.js speaks to Google Analytics, at the one address of scripts/public-pages.mjs, and no page holds the question in its markup (D262)`, bad.join('; '));
}

/** The file an address of the public site serves, as scripts/public-pages.mjs lays them out: the pages these lines open. */
const fileOf = (path) => (path === '' ? 'site/dist/site.html' : path === 'jig/' ? 'jig/dist/jig.html' : path === 'demo/' ? 'demo/dist/demo.html' : `site/dist/${path}`);

/** @param {{ newContext: () => Promise<{ context: any, close: () => Promise<any> }>, base: string, name: string, check: Function, beat?: (where: string) => void, shots?: string }} o `base` is a local server's address, where nothing may be asked */
export async function analyticsBrowser({ newContext, base, name, check, beat = () => {}, shots }) {
  const elsewhere = 'https://copy.example/';
  /** Waits until `fn` holds, five seconds at most: a busy machine is late, not wrong. What it waits for is read again after it. */
  const until = async (fn) => { const end = Date.now() + 5000; while (!(await fn()) && Date.now() < end) await new Promise((r) => setTimeout(r, 50)); };
  /** A visitor of their own: storage, cookies and every request noted. */
  const visitor = async (run) => {
    const { context, close } = await newContext();
    const google = [], other = [], errors = [];
    await context.route(/^https?:\/\//, async (route) => {
      const r = route.request(), u = new URL(r.url());
      if (GOOGLE.test(u.hostname)) { google.push({ url: r.url(), ...(u.pathname.endsWith('/collect') ? JSON.parse(r.postData() ?? '{}') : { library: true }) }); return route.fulfill(u.pathname.endsWith('/gtag/js') ? { contentType: 'text/javascript', body: LIBRARY } : { status: 204 }); }
      if (r.url().startsWith(base)) return route.continue();
      const start = [PUBLIC, elsewhere].find((s) => r.url().startsWith(s));
      if (start) { const file = at(fileOf(u.pathname.slice(1))); try { return await route.fulfill({ contentType: TYPES[extname(file)] ?? 'text/plain', body: await readFile(file) }); } catch { return route.fulfill({ status: 404, body: '' }); } }
      if (u.hostname === 'from.example') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta name="referrer" content="unsafe-url"><a href="${PUBLIC}">go</a>` });
      if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return route.abort();
      other.push(r.url());
      return route.fulfill({ status: 204 });
    });
    const go = async (url, page) => {
      const tab = page ?? await context.newPage();
      if (!page) tab.on('pageerror', (e) => errors.push(e.message));
      await tab.goto(url);
      await tab.waitForFunction(() => customElements.get('shell-app') || customElements.get('block-jig'), null, { timeout: 15000 });
      return tab;
    };
    const settle = async (tab) => { await tab.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await new Promise((r) => setTimeout(r, 150)); };
    const hits = () => google.filter((g) => !g.library).map((g) => ({ name: g.name, params: g.params, about: g.about, off: g.off }));
    const cookies = async () => (await context.cookies()).filter((c) => /^_g/.test(c.name)).map((c) => `${c.name} ${c.domain}${c.path}`).sort();
    const to = async (tab, hash) => { await tab.evaluate((h) => { location.hash = h; }, hash); await settle(tab); };
    const clip = (tab) => tab.evaluate(() => { for (const w of [window, ...[...document.querySelectorAll('iframe')].map((f) => f.contentWindow)]) try { Object.defineProperty(w.navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } }); } catch { /* another origin's */ } });
    const copyCode = async (tab) => { await clip(tab); await tab.locator('main [data-part="copy"]').first().click(); await settle(tab); };
    const copyTheme = async (tab, where = tab) => { await where.locator('#more').click(); await clip(tab); await where.locator('#copy-prompt').click(); await settle(tab); };
    /** A press on a link that does not leave the page. */
    const pressLink = async (tab, which) => { await tab.evaluate(() => addEventListener('click', (e) => { if (e.target instanceof Element && e.target.closest('a[data-packages]')) e.preventDefault(); })); await tab.locator(`a[data-packages="${which}"]`).click(); await settle(tab); };
    /** Settings' switch, pressed. */
    const flip = async (tab) => { await tab.click('#site-bar-settings'); await tab.click('ui-switch[data-site="visits"]'); await settle(tab); const s = await tab.evaluate(() => document.querySelector('ui-switch[data-site="visits"]').checked); await tab.keyboard.press('Escape'); return s; };
    const asked = (tab) => tab.locator('.site-consent').count();
    const kept = (tab) => tab.evaluate((k) => localStorage.getItem(k), KEY);
    /** Every action there is, on every kind of page. */
    const everything = async (first) => {
      const tab = await go(first ?? PUBLIC);
      await pressLink(tab, 'npm'); await to(tab, '#/components/button'); await copyCode(tab);
      const own = await go(`${PUBLIC}components/button.html`); await copyCode(own); await own.close();
      const jig = await go(`${PUBLIC}jig/`); await copyTheme(jig); await jig.close();
      return tab;
    };
    try { return await run({ context, go, settle, google, other, errors, hits, cookies, to, copyCode, copyTheme, pressLink, flip, asked, kept, everything }); } catch (e) { check(false, `${name}: site: a line on what the site counts ran to its end`, `${String(e.message).split('\n').slice(0, 3).join(' / ')}. In analyticsBrowser, scripts/analytics-check.mjs`); } finally { beat('what the site counts'); await close(); }
  };
  const quiet = async (v, bad, when) => {
    if (v.google.length) bad.push(`${v.google.length} requests to Google ${when}: ${v.google.map((g) => g.name ?? 'the library').join(', ')}`);
    const c = await v.cookies(); if (c.length) bad.push(`cookies ${when}: ${c.join(', ')}`);
  };
  const say = (bad, v) => { bad.push(...v.errors.map((e) => `error: ${e}`), ...v.other.map((u) => `requested ${u}`)); };

  // 1. nothing before a yes, and nothing after a no, which is kept
  await visitor(async (v) => {
    const bad = [], tab = await v.everything();
    await quiet(v, bad, 'before an answer');
    if (await v.kept(tab) !== null) bad.push('an answer is kept before one was given');
    if (!(await v.asked(tab))) bad.push('the question is not shown');
    const own = await v.go(`${PUBLIC}components/button.html`);
    const s = await own.evaluate(() => { const e = document.querySelector('.site-consent'); return { text: e?.querySelector('p')?.textContent, role: e?.localName, label: e?.getAttribute('aria-label'), buttons: [...(e?.querySelectorAll('ui-button') ?? [])].map((b) => b.textContent), looks: new Set([...(e?.querySelectorAll('ui-button') ?? [])].map((b) => { const c = getComputedStyle(b); return [c.backgroundColor, c.color, c.borderColor, c.fontWeight, b.getBoundingClientRect().height, b.getBoundingClientRect().width].join(); })).size, focus: document.activeElement?.localName, modal: !!document.querySelector(':modal') }; });
    if (s.text !== TEXT || s.buttons?.join('|') !== 'Yes, count visits|No thanks') bad.push(`an entry's own page asks "${s.text}" with ${s.buttons}`);
    if (s.looks !== 1) bad.push('the two answers do not look alike');
    if (s.role !== 'section' || !s.label || s.focus !== 'body' || s.modal) bad.push(`it is a ${s.role} named "${s.label}", the focus on ${s.focus}, modal ${s.modal}`);
    // two presses of Tab reach "Skip to the page" and then the yes; WebKit's Tab leaves links out, so the first press may be it
    for (let i = 0; i < 4 && !(await own.evaluate(() => document.activeElement?.getAttribute('data-answer') === 'no')); i++) await own.keyboard.press('Tab');
    await own.keyboard.press('Enter'); await v.settle(own); await until(async () => !(await v.asked(tab)));
    if (await v.kept(own) !== 'no') bad.push(`Tab and Enter on "No thanks" kept ${await v.kept(own)}`);
    if (await v.asked(own) || await v.asked(tab)) bad.push('the question stays after a no, here or in another tab');
    if ((await own.evaluate(() => document.activeElement?.id)) !== 'site-bar-settings') bad.push('after the answer the focus is not on Settings');
    await own.close(); await tab.close();
    const again = await v.everything();
    if (await v.asked(again)) bad.push('the question is shown again after a no');
    await quiet(v, bad, 'after a no'); say(bad, v);
    check(!bad.length, `${name}: site: before an answer and after a no nothing is asked of Google Analytics and no cookie set, on the site, an entry's own page and the jig; the question is a named strip that takes no focus, reached by Tab, its two answers alike, and a no is kept`, `${bad.join(' | ')}. site/consent.js asks, site/analytics.js counts`);
  });

  // 2. after a yes: a page view a page, each event once, with nothing but its parameter; then a withdrawal
  await visitor(async (v) => {
    const bad = [], tab = await v.go(`${PUBLIC}?mail=secret@example.com#/secret-word`);
    await tab.click('[data-answer="yes"]'); await until(() => v.hits().length); await v.settle(tab);
    if (await v.kept(tab) !== 'yes' || await v.asked(tab)) bad.push('a yes is not kept, or the question stays');
    if (v.google.filter((g) => g.library).length !== 1) bad.push(`the library was asked for ${v.google.filter((g) => g.library).length} times`);
    const host = new URL(PUBLIC).hostname, cookies = await v.cookies(), where = cookies.map((c) => c.split(' ')[1]);
    if (cookies.length !== 2 || where.some((c) => c.replace(/^\./, '') !== `${host}/`)) bad.push(`the cookies are ${cookies.join(', ')}`);
    await v.to(tab, '#/components/button'); await v.to(tab, '#/components/button/settings'); await v.to(tab, '#/components/button/secret-part'); await v.to(tab, '#/tokens'); await v.to(tab, '#secret-name'); await v.to(tab, '#/');
    await until(() => v.hits().length >= 4); await v.settle(tab);
    const views = v.hits(), at = (p) => PUBLIC + p, want = [['', ''], ['components/button', at('')], ['tokens', at('components/button')], ['', at('tokens')]];
    if (JSON.stringify(views.map((h) => [h.name, h.about.page_location, h.about.page_referrer])) !== JSON.stringify(want.map(([p, r]) => ['page_view', at(p), r]))) bad.push(`the page views are ${views.map((h) => `${h.name} ${h.about.page_location} from ${h.about.page_referrer || 'nowhere'}`).join(', ')}; expected ${want.map(([p]) => `/${p}`).join(', ')}, one each`);
    const did = async (what, run, name, params, location) => { const n = v.hits().length; await run(); await until(() => v.hits().length > n); await v.settle(tab); const got = v.hits().slice(n); if (got.length !== 1 || got[0].name !== name || JSON.stringify(got[0].params) !== JSON.stringify(params) || (location !== undefined && got[0].about.page_location !== at(location))) bad.push(`${what} sent ${JSON.stringify(got)}; expected ${name} ${JSON.stringify(params)} once${location === undefined ? '' : ` at /${location}`}`); };
    await did('the npm link', () => v.pressLink(tab, 'npm'), 'packages_open', { where: 'npm' }, '');
    await did('the GitHub link', () => v.pressLink(tab, 'github'), 'packages_open', { where: 'github' }, '');
    await v.to(tab, '#/patterns/dialog');
    await did('a code sample', () => v.copyCode(tab), 'code_copy', { entry: 'patterns/dialog' }, 'patterns/dialog');
    await tab.evaluate(() => /** @type {any} */ (document.querySelector('[data-site="tune"]')).click());
    const frame = tab.frameLocator('dialog.site-tune iframe'); await frame.locator('#more').waitFor(); await tab.waitForFunction(() => /** @type {any} */ (document.querySelector('dialog.site-tune iframe')).contentDocument?.readyState === 'complete');
    await did('a theme copied in Tune', () => v.copyTheme(tab, frame), 'theme_copy', {}, 'patterns/dialog');
    await tab.evaluate(() => /** @type {any} */ (document.querySelector('dialog.site-tune')).close());
    let own; await did("an entry's own page", async () => { own = await v.go(`${PUBLIC}components/button.html?q=secret#settings`); await v.settle(own); }, 'page_view', {}, 'components/button');
    await did('a code sample there', () => v.copyCode(own), 'code_copy', { entry: 'components/button' }, 'components/button');
    const asks = v.google.length, jig = await v.go(`${PUBLIC}jig/?q=secret`); await v.settle(jig);
    if (v.google.length !== asks) bad.push('the jig\'s own page asked Google before a theme was copied');
    if (await v.asked(jig)) bad.push('the jig asks the question');
    await did("a theme copied on the jig's own page", () => v.copyTheme(jig), 'theme_copy', {}, 'jig/');
    // the jig's entry on a page of its own frames the jig's public page, which has the public host too: the page around it counts, once
    const entry = await v.go(`${PUBLIC}blocks/jig.html`); await entry.locator('iframe[data-frame="jig"]').first().scrollIntoViewIfNeeded(); const within = entry.frameLocator('iframe[data-frame="jig"]').first(); await within.locator('#more').waitFor(); await entry.waitForFunction(() => /** @type {any} */ (document.querySelector('iframe[data-frame="jig"]')).contentDocument?.readyState === 'complete');
    await until(() => v.hits().at(-1)?.about.page_location === at('blocks/jig')); await v.settle(entry);
    await did("a theme copied in the jig's entry", () => v.copyTheme(entry, within), 'theme_copy', {}, 'blocks/jig'); await entry.close();
    const n = v.google.length, demo = await v.context.newPage(); await demo.goto(`${PUBLIC}demo/`); await v.settle(demo); if (v.google.length !== n) bad.push('the demo asked Google'); await demo.close();
    for (const h of v.hits()) { if (!Object.hasOwn(ALLOWED, h.name)) bad.push(`${h.name} is not on the list`); const more = [...Object.keys(h.params).filter((k) => !ALLOWED[h.name]?.includes(k)), ...Object.keys(h.about).filter((k) => !ABOUT.includes(k))]; if (more.length) bad.push(`${h.name} carries ${more.join(', ')}`); }
    if (/secret/.test(JSON.stringify(v.google))) bad.push('a query, an unknown address or an unknown part went out');
    if (v.hits().some((h) => h.off)) bad.push('something was sent while the library is switched off');
    say(bad, v);
    check(!bad.length, `${name}: site: after a yes each page is counted once, by its route alone (a part, an unknown address and a query never), copied code by its entry's name, a link to the packages by which of the two, and a copied theme by nothing more, on the site, in Tune, on an entry's own page and on the jig's`, `${bad.join(' | ')}. The list is EVENTS in site/analytics.js`);

    // the same visitor takes the yes back, in one tab of several
    const back = [], sent = v.google.length, tabs = [tab, own, jig], given = () => Promise.all(tabs.map((t) => t.evaluate(() => /** @type {any} */ (window).given))), told = await given();
    if (await v.flip(own)) back.push('the switch is still on');
    if (await v.kept(own) !== 'no') back.push(`"${await v.kept(own)}" is kept`);
    await until(async () => (await Promise.all(tabs.map((t) => t.evaluate((id) => /** @type {any} */ (window)[`ga-disable-${id}`], ID)))).every(Boolean));
    await v.to(tab, '#/tokens'); await v.to(tab, '#/patterns/dialog'); await v.copyCode(tab); await v.copyTheme(jig); await v.copyCode(own);
    if ((await v.cookies()).length) back.push(`the cookies stay: ${await v.cookies()}`);
    if ((await given()).join() !== told.join()) back.push(`the library was still given commands: ${told} before, ${await given()} after`);
    // what the library held back before the no, it may try to send after it, by any of its three ways
    for (const t of tabs) await t.evaluate(() => { const u = 'https://www.google-analytics.com/g/collect'; fetch(u, { method: 'POST', mode: 'no-cors', body: '{"name":"held back"}' }).catch(() => {}); try { navigator.sendBeacon(u, '{"name":"held back"}'); } catch { /* refused */ } new Image().src = u; });
    await v.settle(tab);
    for (const t of tabs) if (!(await t.evaluate((id) => /** @type {any} */ (window)[`ga-disable-${id}`], ID))) back.push(`Google's own switch is not off at ${t.url()}`);
    await own.reload(); await v.settle(own);
    if (await v.asked(own)) back.push('it asks again after the page loads again');
    const later = await v.everything(); await later.close();
    if (v.google.length !== sent) back.push(`${v.google.length - sent} requests after it: ${v.google.slice(sent).map((g) => g.name ?? 'the library').join(', ')}`);
    // on, off and on again in one page: the page loads anew and counts itself once
    if (!(await v.flip(own))) back.push('the switch does not turn on again');
    await v.flip(own); const n1 = v.hits().length; await own.click('#site-bar-settings'); await Promise.all([own.waitForEvent('load'), own.click('ui-switch[data-site="visits"]')]); await until(() => v.hits().length > n1); await v.settle(own);
    if (v.hits().length !== n1 + 1 || await v.kept(own) !== 'yes') back.push(`a yes, a no and a yes in one page sent ${v.hits().length - n1} page views`);
    if (v.hits().at(-1)?.name !== 'page_view' || v.google.length === sent) back.push('a new yes in Settings counts nothing');
    say(back, v);
    check(!back.length, `${name}: site: a yes taken back in Settings stops every open tab and the jig at once, removes the cookies and is kept, and Settings turns it on again`, `${back.join(' | ')}. stop() in site/analytics.js`);
  });

  // 2b. every other way an answer changes
  /** The switch, its help, the kept answer and Google's own switch, as a tab has them. */
  const state = (tab) => tab.evaluate(([id, k]) => { const s = /** @type {any} */ (document.querySelector('ui-switch[data-site="visits"]')); return { on: s.checked, help: s.closest('ui-field').getAttribute('help'), kept: localStorage.getItem(k), off: /** @type {any} */ (window)[`ga-disable-${id}`] === true }; }, [ID, KEY]);
  const names = (list) => list.map((h) => `${h.name}${h.off ? ' with the library switched off' : ''}`).join(', ') || 'nothing';
  await visitor(async (v) => {
    const bad = [], tab = await v.go(PUBLIC), other = await v.go(PUBLIC);
    await tab.click('[data-answer="no"]'); await until(async () => (await state(other)).off); await v.settle(other);
    if (!(await state(tab)).off || !(await state(other)).off) bad.push('a no does not throw Google\'s own switch in both tabs');
    await v.flip(tab); await until(() => v.hits().length >= 2); await v.settle(other);
    if (names(v.hits()) !== 'page_view, page_view') bad.push(`a no and then a yes in one page, heard in a second tab, sent ${names(v.hits())}; expected a page view of each`);
    for (const [t, what] of [[tab, 'the page that said it'], [other, 'the tab that heard it']]) { const n = v.hits().length; await v.to(t, '#/components/button'); await v.copyCode(t); await until(() => v.hits().length > n + 1); if (!v.hits().slice(n).length || v.hits().slice(n).some((h) => h.off) || (await state(t)).off) bad.push(`after a no and a yes ${what} sent ${names(v.hits().slice(n))}, Google's switch off ${(await state(t)).off}`); }
    // both count now: off and on in one, and the other, stopped behind its wall, stays so and says it
    await v.flip(tab); await until(async () => (await state(other)).off);
    await tab.click('#site-bar-settings'); await Promise.all([tab.waitForEvent('load'), tab.click('ui-switch[data-site="visits"]')]); await until(async () => (await state(other)).on); await v.settle(tab);
    const n = v.hits().length; await v.to(other, '#/tokens'); await v.to(other, '#/components/button'); await v.copyCode(other);
    const s = await state(other);
    if (v.hits().length !== n || !s.off) bad.push(`a tab that was stopped sent ${names(v.hits().slice(n))} after a yes elsewhere, Google's switch off ${s.off}`);
    if (!s.on || s.help !== 'Reload this page to count here again') bad.push(`its switch is on ${s.on} and says "${s.help}"`);
    await other.reload(); await until(() => v.hits().length > n); await v.settle(other);
    const after = await state(other); if (names(v.hits().slice(n)) !== 'page_view' || after.off || after.help !== 'Google Analytics, with cookies') bad.push(`loaded again it sent ${names(v.hits().slice(n))} and says "${after.help}"`);
    say(bad, v);
    check(!bad.length, `${name}: site: a no and then a yes counts at once, in that page and in a tab that heard both, with the library's own switch back on; a tab that had counted before the no stays stopped until it is loaded again, and its switch says so`, `${bad.join(' | ')}. start(), stop() and waits() in site/analytics.js`);
  });
  await visitor(async (v) => {
    const bad = [], fresh = async (path = '') => { const t = await v.go(PUBLIC + path); await t.evaluate((k) => localStorage.setItem(k, 'yes'), KEY); const n = v.hits().length; await t.reload(); await until(() => v.hits().length > n); await v.settle(t); return t; };
    const stopped = async (t, what) => { const s = await state(t), c = await v.cookies(); if (!s.off || s.on || c.length) bad.push(`${what}: Google's switch off ${s.off}, Settings on ${s.on}, cookies ${c.join(', ') || 'none'}`); };
    // emptied in another tab: one event, with no key
    let tab = await fresh(); const other = await v.context.newPage(); await other.goto(`${PUBLIC}demo/`); await other.evaluate(() => localStorage.clear()); await until(async () => (await state(tab)).off); await stopped(tab, 'storage emptied in another tab'); await other.close(); await tab.close();
    // emptied in the counting tab: no event, so the next page or press stops it
    for (const [what, act] of [['the next page', (t) => v.to(t, '#/tokens')], ['the next press', (t) => v.copyCode(t)]]) { tab = await fresh('#/components/button'); const n = v.hits().length; await tab.evaluate(() => localStorage.clear()); await act(tab); await stopped(tab, `storage emptied in the tab itself, at ${what}`); if (v.hits().length !== n) bad.push(`${what} after it sent ${names(v.hits().slice(n))}`); await tab.close(); }
    // a page the browser kept whole and shows again: the answer changed behind it, with no event
    tab = await fresh(); await tab.evaluate((k) => { localStorage.setItem(k, 'no'); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }, KEY); await v.settle(tab); await stopped(tab, 'a kept page shown again after a no'); await tab.close();
    // Back to an entry's own page, a no said meanwhile: a page loaded anew gets its controls' old states from the browser
    tab = await fresh('components/button.html'); await tab.evaluate((k) => localStorage.removeItem(k), KEY); await tab.reload(); await v.settle(tab); await tab.click('[data-answer="yes"]'); await v.settle(tab);
    await v.go(`${PUBLIC}components/switch.html`, tab); await v.settle(tab); const said = await v.go(PUBLIC); await v.flip(said); await said.close();
    await tab.goBack(); await tab.waitForFunction(() => customElements.get('shell-app')); await until(async () => !(await state(tab)).on); await v.settle(tab);
    const s = await state(tab); if (s.on || s.kept !== 'no') bad.push(`Back to a page left at yes, after a no: Settings on ${s.on}, "${s.kept}" kept`);
    say(bad, v);
    check(!bad.length, `${name}: site: an answer that goes any other way stops the page too: storage emptied in another tab, or in this one by its next page or press, and a page shown again by Back, where Settings' switch says the answer kept`, `${bad.join(' | ')}. follow() and may() in site/analytics.js, the switch in site/consent.js`);
  });
  await visitor(async (v) => {
    const bad = [], tab = await v.go(PUBLIC); await tab.evaluate((k) => localStorage.setItem(k, 'yes'), KEY);
    const shown = async (what, go, want) => { const n = v.hits().length; await go(); await until(() => v.hits().length > n); await v.settle(tab); const h = v.hits().slice(n); if (h.length !== 1 || !want.includes(h[0].about.page_referrer)) bad.push(`${what} sent ${JSON.stringify(h.map((x) => x.about))}`); return tab.evaluate(() => document.referrer); };
    await tab.goto('https://from.example/inbox?q=secret'); await shown('a visit from a link on another site', () => tab.click('a'), ['https://from.example/inbox', 'https://from.example/']); // an engine may cut it to the origin itself
    const from = await shown("an entry's own page from an address with a query", async () => { await tab.evaluate((u) => { history.replaceState(null, '', '/?mail=secret'); location.href = u; }, `${PUBLIC}components/button.html`); }, [PUBLIC]);
    if (!from.includes('secret')) bad.push(`the browser itself gave the referrer as "${from}", so this proves nothing`);
    if (/secret/.test(JSON.stringify(v.google))) bad.push('a query of the page before went out');
    // the clipboard refused is no copy; a fault in the counting is no failed copy
    const copy = async (works) => { await tab.evaluate((ok) => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { if (!ok) throw new Error('refused'); } } }); }, works); await tab.locator('main [data-part="copy"]').first().click(); await v.settle(tab); return tab.evaluate(() => document.querySelector('[data-kit-live="polite"]')?.textContent ?? ''); };
    const n = v.hits().length, refused = await copy(false);
    if (v.hits().length !== n || !refused.startsWith('Copy failed')) bad.push(`a copy the browser refused sent ${names(v.hits().slice(n))} and said "${refused}"`);
    await tab.evaluate(() => { /** @type {any} */ (window).dataLayer.push = () => { throw new Error('planted'); }; }); const threw = await copy(true);
    if (!threw.startsWith('Copied: ')) bad.push(`a copy whose counting threw said "${threw}"`);
    if (!v.errors.some((e) => e.includes('planted'))) bad.push('the planted fault was not reached'); v.errors.splice(0, v.errors.length, ...v.errors.filter((e) => !e.includes('planted')));
    say(bad, v);
    check(!bad.length, `${name}: site: the page before is sent without its query, from another site and from this one; a copy the browser refused is not counted, and a fault in the counting does not call a copy failed`, `${bad.join(' | ')}. bare() in site/analytics.js, the Copy button in site/site.js`);
  });

  // 3. storage refused, and any other address
  await visitor(async (v) => {
    const bad = [];
    await v.context.addInitScript(() => { for (const f of ['getItem', 'setItem', 'removeItem']) Storage.prototype[f] = () => { throw new DOMException('refused', 'SecurityError'); }; });
    const tab = await v.go(PUBLIC);
    if (!(await v.asked(tab))) bad.push('the question is not shown');
    await tab.click('[data-answer="yes"]'); await v.settle(tab); await v.to(tab, '#/components/button'); await v.copyCode(tab);
    if (await v.flip(tab)) bad.push('the switch says yes though nothing was kept');
    await quiet(v, bad, 'after a yes the browser would not keep'); say(bad, v);
    check(!bad.length, `${name}: site: where the browser refuses storage a yes is no answer: nothing is asked of Google Analytics`, bad.join(' | '));
  });
  await visitor(async (v) => {
    const bad = [], file = pathToFileURL(resolve(root, 'site/dist/site.html')).href;
    await v.context.addInitScript((k) => { try { localStorage.setItem(k, 'yes'); } catch { /* refused */ } }, KEY);
    for (const url of [elsewhere, `${elsewhere}components/button.html`, `${base}/site/dist/site.html`, file]) {
      const tab = await v.go(url); if (!url.endsWith('button.html')) await v.to(tab, '#/components/button'); await v.copyCode(tab);
      const n = await tab.evaluate(() => document.querySelectorAll('.site-consent, [data-site="visits"]').length); if (n) bad.push(`${url} shows ${n} of the strip and the row`);
      await tab.close();
    }
    const jig = await v.go(`${elsewhere}jig/`); await v.copyTheme(jig); await jig.close();
    await quiet(v, bad, 'away from the public address, a yes in store');
    // the same stored yes counts at the public address, so the silence above is the address's
    const tab = await v.go(PUBLIC); await until(() => v.hits().length); await v.settle(tab); if (v.hits().length !== 1) bad.push(`a stored yes sent ${v.hits().length} page views at the public address`);
    say(bad, v);
    check(!bad.length, `${name}: site: at any other address, on a local server and as a file there is no strip, no row in Settings and no request, though a yes is in store`, bad.join(' | '));
  });

  // 4. the strip's place
  await visitor(async (v) => {
    const bad = [], tab = await v.go(PUBLIC);
    for (const [width, height, size, route] of [[320, 640, 14, '/components/button'], [320, 640, 22, '/'], [380, 800, 14, '/'], [1232, 800, 14, '/components/button'], [1232, 800, 22, '/tokens'], [640, 360, 14, '/components/button'], [160, 320, 14, '/']]) {
      await tab.setViewportSize({ width, height }); await v.to(tab, `#${route}`);
      await tab.evaluate((s) => { document.documentElement.style.fontSize = `${s}px`; }, size); await v.settle(tab);
      const m = await tab.evaluate(async () => {
        const e = document.querySelector('.site-consent'), r = () => e.getBoundingClientRect(), fixed = getComputedStyle(e).position === 'fixed', b = [...e.querySelectorAll('ui-button')].map((x) => x.getBoundingClientRect());
        const wide = e.scrollWidth > e.clientWidth + 1 || [...e.querySelectorAll('p, ui-button')].some((x) => x.getBoundingClientRect().right > innerWidth + 0.5 || x.scrollWidth > x.clientWidth + 1), share = r().height / innerHeight;
        window.scrollTo(0, document.documentElement.scrollHeight); await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
        const over = fixed ? document.querySelector('main').getBoundingClientRect().bottom - r().top : 0, list = document.querySelector('.site-list'), under = fixed && list?.clientHeight ? list.getBoundingClientRect().bottom - r().top : 0, bottom = r().bottom;
        window.scrollTo(0, 0);
        return { fixed, wide, share, over, under, bottom, inner: innerHeight, b: b.map((x) => [x.width, x.height]) };
      });
      const where = `${width} by ${height} at ${size}px`;
      if (m.wide) bad.push(`${where}: something is wider than the strip`);
      if (m.fixed !== height >= 576) bad.push(`${where}: over the page ${m.fixed}`);
      if (m.fixed && (m.share > 0.5 || Math.abs(m.bottom - m.inner) > 0.5)) bad.push(`${where}: it takes ${Math.round(m.share * 100)}% of the window, its end at ${m.bottom}`);
      if (!m.fixed && m.bottom > 0) bad.push(`${where}: in the flow it did not scroll away`);
      if (m.over > 0.5 || m.under > 0.5) bad.push(`${where}: scrolled to its end the page lies ${m.over}px under it, the list ${m.under}px`);
      if (Math.abs(m.b[0][0] - m.b[1][0]) > 0.5 || Math.abs(m.b[0][1] - m.b[1][1]) > 0.5) bad.push(`${where}: the answers are ${JSON.stringify(m.b)}`);
    }
    await tab.evaluate(() => { document.documentElement.style.fontSize = ''; });
    if (shots) for (const width of [320, 1232]) for (const colorScheme of ['light', 'dark']) { await tab.emulateMedia({ colorScheme }); await tab.setViewportSize({ width, height: width === 320 ? 640 : 800 }); await v.to(tab, '#/components/button'); await tab.screenshot({ path: join(shots, `strip-${width}-${colorScheme}.png`) }); }
    say(bad, v);
    check(!bad.length, `${name}: site: the strip fits 320px and a 200% zoom of it, its answers are of one size, at 14 and 22px text; it hides no end of the page or its list, and in a low window it stands in the page and scrolls away`, `${bad.join(' | ')}. site/consent.css`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), i = args.indexOf('--shots'), shots = i < 0 ? undefined : args.splice(i, 2)[1];
  const engines = await import('playwright'), { serve } = await import('./serve.mjs');
  let failed = 0;
  const check = (ok, what, why) => { if (!ok) failed++; console.log(ok ? `pass  ${what}` : `FAIL  ${what}\n      ${why}`); };
  await analyticsStatic({ check });
  const server = await serve(), base = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`;
  for (const name of args.length ? args : ['chromium', 'firefox', 'webkit']) {
    const browser = await engines[name].launch();
    await analyticsBrowser({ base, name, check, shots: name === 'chromium' ? shots : undefined, newContext: async () => { const context = await browser.newContext(); return { context, close: () => context.close() }; } });
    await browser.close();
  }
  server.close();
  process.exitCode = failed ? 1 : 0;
}
