// check.mjs's section "browser", the pages part: compose's exported screens drawn in an engine (L-443, closing L-421's "Not verified").
// Every page is the text of the kernel's own `export` read (compose/reads.js `page()`), never hand-written HTML: the checkout script of compose/test/
// replayed through a session, each of its screens in each of its states, and the same document in a theme with one constant changed. Each is served at
// <check server>/__compose/page.html (each in a page of its own), and everything it links (tokens/, kit/) from the check's own server, which serves the repo root after the build: base=/.
// What each page must show (its ui-* tags, its stylesheet count, the text drawn and absent, the bound email) is written in SHOWS from the script, by hand, and
// the theme's attributes and constant come from the world, so a blank body or a page that prints the wrong state cannot pass a rule read from the DOM.
import { readFile } from 'node:fs/promises';
import { at } from '../fs.mjs';
import { createSession } from '../../compose/session.js';
import { loadWorld } from '../../compose/doors/world.mjs';

const THEME = 'soft-roomy', TOKEN = '--control-margin-offset', TOKEN_TO = '2px';
/** H grows two pixels per pixel of the margin offset (H = S + 2M, docs/model.md). */
const H_PER_MARGIN_PX = 2;
/** What each screen in each state prints of the checkout script (compose/test/checkout.script.txt): text drawn, text absent. */
const SHOWS = {
  'checkout-base': { drawn: ['Checkout', '$40', 'Pay $40'], absent: ['Your card was declined', 'Try again'], email: 'ada@example.com', tags: ['ui-button', 'ui-field', 'ui-input', 'ui-stack'], links: 9, button: true },
  'checkout-declined': { drawn: ['Checkout', '$40', 'Your card was declined. Try another.', 'Try again'], absent: ['Pay $40'], email: 'ada@example.com', tags: ['ui-button', 'ui-field', 'ui-input', 'ui-stack'], links: 9, button: true },
  'done-base': { drawn: ['Thank you'], absent: ['Checkout'], email: null, tags: [], links: 4, button: false },
};

/** The exported pages, in Node: `{ pages: [{ id, html, shows }], themed: { html, attrs, constant: [name, value] }, faults }`. */
export async function composeExports() {
  const world = await loadWorld(), script = await readFile(at('compose/test/checkout.script.txt'), 'utf8'), faults = [];
  const session = (extra = '') => {
    const s = createSession({ world, caller: 'ci', surface: 'ci' });
    for (const r of s.run(script + extra)) if (!r.ok) faults.push(`${r.line}: ${r.error?.message}`);
    return s;
  };
  const exported = (s, screen, state) => { const [r] = s.run(`export @${screen} state=${state} base=/`); if (!r.ok) faults.push(`export @${screen} state=${state}: ${r.error?.message}`); return r.text ?? ''; };
  const plain = session(), pages = [];
  for (const sc of plain.doc.screens) for (const state of ['base', ...Object.keys(sc.states)]) pages.push({ id: `${sc.id}-${state}`, html: exported(plain, sc.id, state), shows: SHOWS[`${sc.id}-${state}`] });
  const themed = session(`\ntheme use ${THEME} ; token set ${TOKEN.slice(2)} ${TOKEN_TO} -- a roomier margin than the theme's own`);
  const own = world.themeConstants[THEME], constant = Object.entries(own).find(([k]) => k !== TOKEN); // a constant the theme sets that the document does not
  return { pages, faults, themed: { html: exported(themed, 'checkout', 'base'), attrs: world.themeAttributes[THEME], constant, themeOffset: own[TOKEN] } };
}

/**
 * Answers a route with the served file, its text changed by `f`. Under the full run's load the check server's socket can drop (`route.fetch: read ECONNRESET`),
 * and a throw inside a route handler is unhandled: it ended the whole check instead of failing a line. So the fetch is tried up to `tries` times, and one that
 * stays dropped aborts the request and is pushed to `errs`, a fault of that page, never an exception.
 * @param {{ fetch(): Promise<{ text(): Promise<string> }>, fulfill(o: object): Promise<void>, abort(): Promise<void>, request(): { url(): string } }} route
 * @param {(text: string) => string} f @param {string[]} errs
 */
export async function rewrite(route, f, errs, tries = 3) {
  for (let i = 1; ; i++) {
    try { const res = await route.fetch(); await route.fulfill({ response: res, body: f(await res.text()) }); return; }
    catch (e) {
      if (i < tries) continue;
      errs.push(`${new URL(route.request().url()).pathname} not served after ${tries} tries: ${String(e instanceof Error ? e.message : e).split('\n')[0]}`);
      await route.abort().catch(() => {});
      return;
    }
  }
}

/** Draws one page in `context` at 320px wide and measures it. `over` maps a served path ('/kit/components/button/button.css') to a function of its text. */
async function draw(context, base, html, shows, over = {}, fast = false, props = [TOKEN]) {
  const pg = await context.newPage(), errs = [], bad = [];
  await pg.setViewportSize({ width: 320, height: 800 });
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  pg.on('requestfailed', (r) => bad.push(`failed ${new URL(r.url()).pathname}`));
  await pg.route(`${base}/__compose/page.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  for (const [path, f] of Object.entries(over)) await pg.route(`${base}${path}`, (r) => rewrite(r, f, errs));
  try {
    await pg.goto(`${base}/__compose/page.html`);
    await pg.waitForLoadState('networkidle').catch(() => {});
    await pg.waitForFunction((list) => list.every((t) => customElements.get(t)), shows.tags, { timeout: fast ? 2500 : 15000 }).catch(() => {});
    const m = await pg.evaluate(async ({ shows, props }) => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const body = [...document.body.querySelectorAll('*')];
      const bodyTags = [...new Set(body.map((e) => e.localName).filter((t) => t.startsWith('ui-')))].sort();
      const links = [...document.querySelectorAll('link[rel=stylesheet]')];
      const emptySheets = links.filter((l) => { const h = l.getAttribute('href'); if (!l.sheet) return true; try { return h.startsWith('/tokens/') && !l.sheet.cssRules.length; } catch { return true; } }).map((l) => l.getAttribute('href'));
      const box = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length > 0 && r.width > 0 && r.height > 0; };
      const ownText = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim();
      const notDrawn = shows.drawn.filter((t) => !body.some((e) => ownText(e) === t && box(e)));
      const present = shows.absent.filter((t) => document.body.textContent.includes(t));
      const hiddenDrawn = body.filter((e) => e.hasAttribute('hidden') && (e.getClientRects().length > 0 || getComputedStyle(e).display !== 'none')).map((e) => e.localName);
      const button = body.find((e) => e.localName === 'ui-button' && !e.hasAttribute('size'));
      let height = null, want = null;
      if (button) { const probe = document.createElement('div'); probe.style.height = 'var(--control-height)'; button.parentElement.appendChild(probe); want = probe.getBoundingClientRect().height; probe.remove(); height = button.getBoundingClientRect().height; }
      const email = document.querySelector('ui-input[name=email]');
      const root = getComputedStyle(document.documentElement), attrs = Object.fromEntries([...document.documentElement.attributes].map((a) => [a.name, a.value]));
      return { bodyTags, undefinedTags: shows.tags.filter((t) => !customElements.get(t)), links: links.length, emptySheets, notDrawn, present, hiddenDrawn, height, want, button: !!button, email: email ? email.value : null,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, attrs, props: props.map((n) => root.getPropertyValue(n).trim()) };
    }, { shows, props });
    return { ...m, errs, bad };
  } finally { await pg.close(); }
}

/** The faults of one measured page against what it shows: each a short phrase, keyed by the rule it breaks. */
function faultsOf(m, shows) {
  const f = {};
  if (m.errs.length || m.bad.length) f.load = [...m.errs.slice(0, 2), ...m.bad.slice(0, 2)].join('; ');
  if (m.undefinedTags.length || m.bodyTags.join() !== shows.tags.join()) f.tags = `tags ${m.bodyTags.join(',') || 'none'}, expected ${shows.tags.join(',') || 'none'}; undefined ${m.undefinedTags.join(',') || 'none'}`;
  if (m.links !== shows.links || m.emptySheets.length) f.sheets = `${m.links} stylesheets of ${shows.links}; empty or unloaded ${m.emptySheets.join(', ') || 'none'}`;
  if (shows.button !== m.button || (m.button && m.height !== m.want)) f.height = m.button ? `a ui-button ${m.height}px tall, control height ${m.want}px` : 'no ui-button with no size';
  if (m.overflow > 0) f.overflow = `scrolls ${m.overflow}px sideways at 320px`;
  if (m.notDrawn.length || m.present.length || m.email !== shows.email) f.drawn = `not drawn: ${m.notDrawn.join(' | ') || 'none'}; present but not printed: ${m.present.join(' | ') || 'none'}; email ${m.email} of ${shows.email}`;
  if (m.hiddenDrawn.length) f.hidden = `hidden yet drawn: ${m.hiddenDrawn.join(', ')}`;
  return f;
}

/** The pass or FAIL line for one engine. `context` is that engine's browser context, `base` the check's server. */
export async function composePages({ context, base, name, check }) {
  const { pages, faults, themed } = await composeExports();
  const problems = [...faults], results = new Map();
  for (const p of pages) {
    if (!p.shows) { problems.push(`${p.id}: no SHOWS entry in scripts/check/compose-pages.mjs`); continue; }
    const m = await draw(context, base, p.html, p.shows); results.set(p.id, m);
    for (const [rule, why] of Object.entries(faultsOf(m, p.shows))) problems.push(`${p.id} (${rule}): ${why}`);
  }
  if (pages.length !== 3) problems.push(`${pages.length} exported pages, expected 3 (checkout base and declined, done)`);
  // the theme and the token: the page carries the theme's attributes, the theme's own constant and the document's changed one, and the change reaches layout
  const checkoutShows = { ...SHOWS['checkout-base'], links: 10 };
  const plainH = results.get('checkout-base')?.height ?? null;
  const themeCheck = (html) => draw(context, base, html, checkoutShows, {}, false, [TOKEN, themed.constant[0]]);
  const themedRules = (m, mNoBlock) => {
    const f = faultsOf(m, checkoutShows);
    const missing = Object.entries(themed.attrs).filter(([k, v]) => m.attrs[k] !== String(v)).map(([k]) => k);
    if (missing.length || m.props[1] !== String(themed.constant[1]).trim()) f.theme = `theme attributes missing ${missing.join(', ') || 'none'}; ${themed.constant[0]} ${m.props[1] || 'unset'}, the theme's ${themed.constant[1]}`;
    if (m.props[0] !== TOKEN_TO) f.token = `${TOKEN} ${m.props[0] || 'unset'}, set to ${TOKEN_TO}`;
    const step = H_PER_MARGIN_PX * (parseFloat(TOKEN_TO) - parseFloat(themed.themeOffset));
    if (mNoBlock && (mNoBlock.height === plainH || m.height - mNoBlock.height !== step)) f.layout = `ui-button ${plainH}px plain, ${mNoBlock.height}px in the theme alone, ${m.height}px with ${TOKEN} ${TOKEN_TO}: expected the theme to change it and the token to add ${step}px`;
    return f;
  };
  const noBlock = (h) => h.replace(/\n\s*<style>:root\[data-affine-theme=[^\n]*<\/style>/, '');
  const noThemeLink = (h) => h.replace(/\n\s*<link rel="stylesheet" href="\/tokens\/tokens\.theme-[^"]*">/, '');
  const mThemedNoBlock = await themeCheck(noBlock(themed.html));
  const mThemed = await themeCheck(themed.html);
  for (const [rule, why] of Object.entries(themedRules(mThemed, mThemedNoBlock))) problems.push(`checkout in ${THEME} with ${TOKEN} ${TOKEN_TO} (${rule}): ${why}`);
  // the negative controls: each must turn its named rule (the first of its list) red and no rule outside its list
  const byId = Object.fromEntries(pages.map((p) => [p.id, p])), cb = byId['checkout-base'], cd = byId['checkout-declined'];
  const fx = [], fxProblems = [];
  if (cb && cd) {
    /** Red for its own reason: its named rule (the first) is red, and no rule outside the list. */
    const red = (f, rules) => rules[0] in f && Object.keys(f).every((k) => rules.includes(k));
    fx.push(['a misspelt define path', faultsOf(await draw(context, base, cb.html.replace('button.define.js', 'button.defin.js'), cb.shows, {}, true), cb.shows), ['tags', 'load', 'height', 'drawn']]);
    fx.push(['a console error of the page\'s own', faultsOf(await draw(context, base, cb.html.replace('</body>', '<script>console.error("x")</script></body>'), cb.shows), cb.shows), ['load']]);
    fx.push(['an emptied button stylesheet', faultsOf(await draw(context, base, cb.html, cb.shows, { '/kit/components/button/button.css': () => '' }), cb.shows), ['height']]);
    fx.push(['an emptied token stylesheet', faultsOf(await draw(context, base, cb.html, cb.shows, { '/tokens/tokens.motion.css': () => '' }), cb.shows), ['sheets']]);
    fx.push(['a block wider than 320px', faultsOf(await draw(context, base, cb.html.replace('</body>', '<div style="inline-size: 1000px">x</div></body>'), cb.shows), cb.shows), ['overflow']]);
    fx.push(['the declined message styled away', faultsOf(await draw(context, base, cd.html.replace('<p>Your card was declined', '<p style="display: none">Your card was declined'), cd.shows), cd.shows), ['drawn']]);
    fx.push(['[hidden] drawn as a block', faultsOf(await draw(context, base, cb.html.replace('</head>', '<style>[hidden] { display: block; }</style></head>'), cb.shows), cb.shows), ['hidden']]);
    fx.push(['the token block dropped', themedRules(mThemedNoBlock, null), ['token']]);
    fx.push(['the theme alone measured as the changed token', themedRules(mThemed, mThemed), ['layout']]);
    fx.push(['the bound email emptied', faultsOf(await draw(context, base, cb.html.replace('value="ada@example.com"', 'value=""'), cb.shows), cb.shows), ['drawn']]);
    fx.push(['the declined message printed in base', faultsOf(await draw(context, base, cb.html.replace('</ui-stack>', '<p>Your card was declined</p></ui-stack>'), cb.shows), cb.shows), ['drawn']]);
    fx.push(['a stylesheet link dropped', faultsOf(await draw(context, base, cb.html.replace(/\n\s*<link rel="stylesheet" href="\/tokens\/tokens\.motion\.css">/, ''), cb.shows), cb.shows), ['sheets']]);
    fx.push(['the theme link dropped', themedRules(await themeCheck(noThemeLink(themed.html)), null), ['theme', 'sheets']]);
    for (const [what, f, rules] of fx) if (!red(f, rules)) fxProblems.push(`fixture not red for its own reason: ${what} (red: ${Object.keys(f).join(', ') || 'none'}; expected ${rules[0]} red, and none but ${rules.join(', ')})${f.load ? `: ${String(f.load).slice(0, 200)}` : ''}`);
  } else fxProblems.push('no checkout pages for the fixtures');
  check(!problems.length, `${name}: compose's exports drawn: the checkout script's ${pages.length} screens and states (checkout, checkout declined, done), each exported by the kernel with base=/ and drawn at 320px, load with no error or failed request, define each ui-* tag they print (done prints none), load every stylesheet (the token sheets with rules), draw a ui-button one control height tall, do not scroll sideways, draw the state's text and the bound email and no hidden element; the same checkout in ${THEME} with ${TOKEN} ${TOKEN_TO} carries the theme, its constant and the change, which adds its height to the button's`, problems.join(' | '));
  check(fx.length === 13 && !fxProblems.length, `${name}: compose's exports drawn: a misspelt define path, a console error, an emptied button stylesheet, an emptied token stylesheet, a stylesheet link dropped, a block wider than 320px, the declined message styled away, the declined message printed in base, the bound email emptied, [hidden] drawn as a block, the token block dropped, the theme alone measured as the changed token and the theme link dropped each turn their named rule red and no rule outside its list, on fixtures`, fxProblems.join(' | '));
  await composeAppPages({ context, base, name, check });
}

// ---- an app screen: a shell, a block and patterns (L-506) ----
// compose/test/app.script.txt replayed and exported as the checkout is: a shell-app with its sidebar, a block-dialog in the header, and the alert, table, badge, empty and
// nav-item patterns in main, in its base and its empty state. What each page holds and draws is written here from the script; the rest is read from the catalog, so a
// pattern's sheet must be linked and match an element of the page, every custom element must be defined, and the shell must fill the viewport with the sidebar beside main.

const APP_SHOWS = {
  base: { kitSheets: ['/kit/components/button/button.css', '/kit/blocks/dialog/dialog.css', '/kit/shells/app/app.css', '/kit/shells/app/components/sidebar/sidebar.css'], elements: ['block-dialog', 'shell-app', 'shell-app-sidebar', 'ui-button'], patterns: ['a.nav-item', 'dialog.dialog', 'div.alert', 'span.badge', 'table.table'], drawn: ['Shop', 'Orders', 'Customers', 'Export', 'Two orders today', 'A-1', '$40', 'Paid', 'A-2', '$12', 'Open'], absent: ['No orders yet'], rows: 2 },
  empty: { kitSheets: ['/kit/components/button/button.css', '/kit/blocks/dialog/dialog.css', '/kit/shells/app/app.css', '/kit/shells/app/components/sidebar/sidebar.css'], elements: ['block-dialog', 'shell-app', 'shell-app-sidebar', 'ui-button'], patterns: ['a.nav-item', 'dialog.dialog', 'div.empty'], drawn: ['Shop', 'Orders', 'Export', 'No orders yet', 'Orders appear here when a customer pays.'], absent: ['Two orders today', 'A-1', 'Paid'], rows: 0 },
};

/** The app script's pages, in Node: `{ pages: [{ state, html }], faults, catalog }`. */
export async function composeAppExports() {
  const world = await loadWorld(), script = await readFile(at('compose/test/app.script.txt'), 'utf8'), faults = [];
  const s = createSession({ world, caller: 'ci', surface: 'ci' });
  for (const r of s.run(script)) if (!r.ok) faults.push(`${r.line.slice(0, 60)}: ${r.error?.message}`);
  const pages = [];
  for (const sc of s.doc.screens) for (const state of ['base', ...Object.keys(sc.states)]) { const [r] = s.run(`export @${sc.id} state=${state} base=/`); if (!r.ok) faults.push(`export @${sc.id} state=${state}: ${r.error?.message}`); pages.push({ id: `${sc.id}-${state}`, state, html: r.text ?? '' }); }
  return { pages, faults, catalog: world.catalog };
}

/** Draws one app page at `width` and measures it against the catalog's files. */
async function drawApp(context, base, html, shows, catalog, width = 1024, over = {}) {
  const pg = await context.newPage(), errs = [], bad = [];
  await pg.setViewportSize({ width, height: 700 });
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  pg.on('requestfailed', (r) => bad.push(`failed ${new URL(r.url()).pathname}`));
  await pg.route(`${base}/__compose/app.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  for (const [path, f] of Object.entries(over)) await pg.route(`${base}${path}`, async (r) => { const res = await r.fetch(); r.fulfill({ response: res, body: f(await res.text()) }); });
  const sheets = Object.fromEntries(shows.patterns.map((sel) => [sel, '/' + (catalog.patterns.find((p) => p.selector === sel)?.load?.css?.[0] ?? `missing/${sel}`)]));
  try {
    await pg.goto(`${base}/__compose/app.html`);
    await pg.waitForLoadState('networkidle').catch(() => {});
    await pg.waitForFunction((list) => list.every((t) => customElements.get(t)), shows.elements, { timeout: 15000 }).catch(() => {});
    const m = await pg.evaluate(async ({ shows, sheets }) => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const body = [...document.body.querySelectorAll('*')];
      const elements = [...new Set(body.map((e) => e.localName).filter((t) => t.includes('-')))].sort();
      const undefinedTags = elements.filter((t) => !customElements.get(t));
      /** Every style rule of a sheet, through layers, media and supports. */
      const rules = (list) => [...list].flatMap((r) => (r.selectorText !== undefined ? [r, ...rules(r.cssRules ?? [])] : r.cssRules ? rules(r.cssRules) : []));
      const links = [...document.querySelectorAll('link[rel=stylesheet]')];
      // every kit sheet the page links (a component's, a block's, a shell's and its private part's) must hold a rule that applies to the page
      const kitUnapplied = links.map((l) => l.getAttribute('href')).filter((h) => h.startsWith('/kit/') && !Object.values(sheets).includes(h)).filter((h) => {
        const l = links.find((x) => x.getAttribute('href') === h);
        return !l.sheet || !rules(l.sheet.cssRules).some((r) => { try { return document.querySelector(r.selectorText) !== null; } catch { return false; } });
      });
      const unapplied = Object.entries(sheets).filter(([sel, href]) => {
        const l = links.find((x) => x.getAttribute('href') === href);
        if (!l?.sheet || !document.querySelector(sel)) return true;
        return !rules(l.sheet.cssRules).some((r) => { try { return document.querySelector(r.selectorText) !== null; } catch { return false; } });
      }).map(([sel]) => sel);
      const box = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length > 0 && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
      const ownText = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join('').trim();
      const notDrawn = shows.drawn.filter((t) => !body.some((e) => ownText(e) === t && box(e) && !e.closest('dialog:not([open])')));
      const present = shows.absent.filter((t) => body.some((e) => ownText(e) === t && box(e)));
      const hiddenDrawn = body.filter((e) => e.hasAttribute('hidden') && e.getClientRects().length > 0).map((e) => e.localName);
      const rect = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, right: r.right }; };
      return { elements, undefinedTags, unapplied, kitUnapplied, kitLinks: links.map((l) => l.getAttribute('href')).filter((h) => h.startsWith('/kit/')), notDrawn, present, hiddenDrawn, rows: document.querySelectorAll('table.table tbody tr').length,
        shell: rect('shell-app'), side: rect('shell-app-sidebar'), main: rect('main'), vw: document.documentElement.clientWidth, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    }, { shows, sheets });
    return { ...m, errs, bad };
  } finally { await pg.close(); }
}

/** The faults of one app page, keyed by the rule each breaks. */
function appFaults(m, shows) {
  const f = {};
  if (m.errs.length || m.bad.length) f.load = [...m.errs.slice(0, 2), ...m.bad.slice(0, 2)].join('; ');
  if (m.undefinedTags.length || m.elements.join() !== shows.elements.join()) f.elements = `elements ${m.elements.join(',') || 'none'}, expected ${shows.elements.join(',')}; undefined ${m.undefinedTags.join(',') || 'none'}`;
  if (m.unapplied.length) f.patterns = `no rule of the sheet applies, or the sheet is not linked: ${m.unapplied.join(', ')}`;
  const missing = (shows.kitSheets ?? []).filter((h) => !m.kitLinks.includes(h));
  if (m.kitUnapplied.length || missing.length) f.sheets = `kit sheets with no rule that applies: ${m.kitUnapplied.join(', ') || 'none'}; not linked: ${missing.join(', ') || 'none'}`;
  if (!m.shell || m.shell.x !== 0 || m.shell.y !== 0 || m.shell.w !== m.vw) f.frame = `shell-app at ${m.shell ? `${m.shell.x},${m.shell.y}, ${m.shell.w}px wide` : 'nowhere'} in a ${m.vw}px viewport: expected 0,0 and the viewport's width`;
  if (!m.side || !m.main || m.side.right > m.main.x) f.sidebar = `sidebar ${m.side ? `ends at ${m.side.right}` : 'missing'}, main ${m.main ? `starts at ${m.main.x}` : 'missing'}: expected the sidebar beside main`;
  if (m.overflow > 0) f.overflow = `scrolls ${m.overflow}px sideways`;
  if (m.notDrawn.length || m.present.length || m.rows !== shows.rows) f.drawn = `not drawn: ${m.notDrawn.join(' | ') || 'none'}; drawn but not printed: ${m.present.join(' | ') || 'none'}; ${m.rows} rows of ${shows.rows}`;
  if (m.hiddenDrawn.length) f.hidden = `hidden yet drawn: ${m.hiddenDrawn.join(', ')}`;
  return f;
}

/** The pass or FAIL lines for one engine: the app screen in its two states at 1024px and its base at 320px, then the fixtures. */
async function composeAppPages({ context, base, name, check }) {
  const { pages, faults, catalog } = await composeAppExports(), problems = [...faults];
  const byState = Object.fromEntries(pages.map((p) => [p.state, p]));
  if (pages.length !== 2 || !byState.base || !byState.empty) problems.push(`${pages.length} exported app pages (${pages.map((p) => p.id).join(', ')}), expected orders in base and empty`);
  for (const p of pages) for (const [rule, why] of Object.entries(appFaults(await drawApp(context, base, p.html, APP_SHOWS[p.state] ?? APP_SHOWS.base, catalog), APP_SHOWS[p.state] ?? APP_SHOWS.base))) problems.push(`${p.id} (${rule}): ${why}`);
  if (byState.base) for (const [rule, why] of Object.entries(appFaults(await drawApp(context, base, byState.base.html, APP_SHOWS.base, catalog, 320), APP_SHOWS.base))) problems.push(`orders-base at 320px (${rule}): ${why}`);
  const fx = [], fxProblems = [], b = byState.base?.html ?? '', e = byState.empty?.html ?? '';
  const red = (f, rules) => rules[0] in f && Object.keys(f).every((k) => rules.includes(k));
  if (b && e) {
    fx.push(['the body margin rule dropped', appFaults(await drawApp(context, base, b.replace('<style>body { margin: 0; }</style>', ''), APP_SHOWS.base, catalog), APP_SHOWS.base), ['frame', 'overflow']]);
    fx.push(['the table pattern sheet emptied', appFaults(await drawApp(context, base, b, APP_SHOWS.base, catalog, 1024, { '/kit/patterns/table/table.css': () => '' }), APP_SHOWS.base), ['patterns']]);
    fx.push(['the nav-item pattern sheet unlinked', appFaults(await drawApp(context, base, b.replace(/\n\s*<link rel="stylesheet" href="\/kit\/patterns\/nav-item\/nav-item\.css">/, ''), APP_SHOWS.base, catalog), APP_SHOWS.base), ['patterns']]);
    fx.push(['the block-dialog define misspelt', appFaults(await drawApp(context, base, b.replace('dialog.define.js', 'dialog.defin.js'), APP_SHOWS.base, catalog), APP_SHOWS.base), ['elements', 'load']]);
    fx.push(['the empty state still hidden', appFaults(await drawApp(context, base, e.replace('<div class="empty">', '<div class="empty" hidden>'), APP_SHOWS.empty, catalog), APP_SHOWS.empty), ['drawn']]);
    fx.push(['the sidebar\'s sheet unlinked', appFaults(await drawApp(context, base, b.replace(/\n\s*<link rel="stylesheet" href="\/kit\/shells\/app\/components\/sidebar\/sidebar\.css">/, ''), APP_SHOWS.base, catalog), APP_SHOWS.base), ['sheets', 'sidebar', 'drawn', 'overflow']]);
    fx.push(['the block-dialog sheet emptied', appFaults(await drawApp(context, base, b, APP_SHOWS.base, catalog, 1024, { '/kit/blocks/dialog/dialog.css': () => '' }), APP_SHOWS.base), ['sheets', 'drawn']]);
    fx.push(['the shell sheet emptied', appFaults(await drawApp(context, base, b, APP_SHOWS.base, catalog, 1024, { '/kit/shells/app/app.css': () => '' }), APP_SHOWS.base), ['sidebar', 'frame', 'drawn', 'overflow', 'sheets']]);
    for (const [what, f, rules] of fx) if (!red(f, rules)) fxProblems.push(`fixture not red for its own reason: ${what} (red: ${Object.keys(f).join(', ') || 'none'}; expected ${rules[0]} red, and none but ${rules.join(', ')})`);
  } else fxProblems.push('no app pages for the fixtures');
  check(!problems.length, `${name}: compose's exports drawn: the app script's screen (a shell-app with its sidebar, a block-dialog, and the alert, table, badge, empty and nav-item patterns), in base and empty at 1024px and in base at 320px, loads with no error, defines every custom element it prints, links each pattern's sheet and each kit sheet of its elements (the button's, the block's, the shell's and its sidebar's) with a rule that applies, fills the viewport from its corner with the sidebar beside main, draws each state's text and rows and no hidden element, and does not scroll sideways`, problems.join(' | '));
  check(fx.length === 8 && !fxProblems.length, `${name}: compose's exports drawn: the body margin rule dropped, the table pattern sheet emptied, the nav-item pattern sheet unlinked, the block-dialog define misspelt, the empty state still hidden, the sidebar's sheet unlinked, the block-dialog sheet emptied and the shell sheet emptied each turn their named rule red and no rule outside its list, on fixtures`, fxProblems.join(' | '));
}

// ---- the published package in a browser (the Compose pure-function API spec, step 5) ----
// A page with an import map that names only the built packages (dist/packages/, the CDN's stand-in) loads @affine-ui/compose's api.js and world.js, builds its world from the
// package's world.json and the catalog package, and runs the checkout script, then a line the gate must refuse, through the typed API's functions. Its digest after every line
// must be Node's for the same calls on the repo's own world (compose/api.js, compose/doors/world.mjs), and every request it makes must be a file of the packages.

/** The checkout script's lines, then one the kit's validator refuses: what both sides run. */
const apiLines = async () => [...(await readFile(at('compose/test/checkout.script.txt'), 'utf8')).split('\n').filter((l) => l.trim() && !l.startsWith('#')), 'add ui-button @loud "X" in @form variant=loud -- louder'];
/**
 * Drives the typed API with compose lines, each stage of a line a call of its command's function with the arguments `parse` reads; a fresh source of ids per line, as a door
 * that opens its file per act has. Pure over what it is handed, so the same text runs in Node and, as its source, in the page. Returns `{ line, ok, digest }` per line and the tree.
 */
function driveApi({ createCompose, world, TABLE, parse, split }, lines) {
  const counter = () => { let n = 0; return () => (n++ % 1000) / 1000 + 0.0001; };
  let random = counter();
  const api = createCompose({ world, caller: 'person', random: () => random() }), out = [];
  const camel = (w) => w[0] + w.slice(1).map((x) => x[0].toUpperCase() + x.slice(1)).join('');
  for (const line of lines) {
    random = counter();
    const [text, why] = line.split(' -- '), { stages } = split(text);
    let ok = true;
    for (const st of stages) {
      const { command, args } = parse(st.text, TABLE), row = TABLE.find((r) => r.name === command);
      const r = row.effect === 'read' ? api.read[camel(row.words)](args) : api[camel(row.words)](args, { why });
      if (!r.ok) { ok = false; break; }
    }
    out.push({ line, ok, digest: api.session.digest() });
  }
  return { trace: out, tree: api.read.tree().text };
}
/** The page: an import map onto the built packages, and the driver. `map` replaces the import map's entries (a fixture drops one). */
const apiPage = (lines, map = { '@affine-ui/compose/': '/dist/packages/compose/', '@affine-ui/catalog/': '/dist/packages/catalog/', '@affine-ui/kit/': '/dist/packages/kit/' }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>@affine-ui/compose in a page</title>
<script type="importmap">${JSON.stringify({ imports: map })}</script>
<script>addEventListener('error', (e) => { window.result ??= { error: String(e.message || e) }; });</script></head><body>
<script type="module">
import { createCompose } from '@affine-ui/compose/api.js';
import { loadWorld } from '@affine-ui/compose/world.js';
import { TABLE } from '@affine-ui/compose/session.js';
import { parse, split } from '@affine-ui/compose/spell.js';
const driveApi = ${driveApi.toString()};
try { window.result = driveApi({ createCompose, world: await loadWorld(), TABLE, parse, split }, ${JSON.stringify(lines)}); } catch (e) { window.result = { error: String(e && e.stack || e) }; }
</script></body></html>`;
/** Node's side: the repo's generated compose/api.js on the repo's world. */
async function nodeApiTrace(lines) {
  const { createCompose } = await import(at('compose/api.js')), { TABLE } = await import(at('compose/session.js')), { parse, split } = await import(at('compose/spell.js'));
  return driveApi({ createCompose, world: await loadWorld(), TABLE, parse, split }, lines);
}
/** Loads one page and reads its result and every request it made. `over` maps a served path to a function of its text. */
async function apiRun(context, base, html, over = {}) {
  const pg = await context.newPage(), errs = [], asked = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('request', (r) => asked.push(new URL(r.url()).pathname));
  await pg.route(`${base}/__compose/api.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  for (const [path, f] of Object.entries(over)) await pg.route(`${base}${path}`, (r) => rewrite(r, f, errs));
  try {
    await pg.goto(`${base}/__compose/api.html`);
    await pg.waitForFunction(() => window.result !== undefined, null, { timeout: 15000 }).catch(() => {});
    return { result: await pg.evaluate(() => window.result ?? null), errs, asked };
  } finally { await pg.close(); }
}
/** What is wrong with a page's run against Node's: an error, a request outside the packages, a line whose digest or outcome differs, a refused line applied. */
function apiFaults(run, want) {
  const out = [];
  if (!run.result || run.result.error) out.push(`the page did not run: ${run.result?.error?.split('\n')[0] ?? 'no result'}`);
  if (run.errs.length) out.push(`page errors: ${run.errs.slice(0, 2).join(' | ')}`);
  const foreign = run.asked.filter((p) => p !== '/__compose/api.html' && !p.startsWith('/dist/packages/'));
  if (foreign.length) out.push(`it asked for files outside the packages: ${[...new Set(foreign)].slice(0, 3).join(', ')}`);
  const got = run.result?.trace ?? [];
  want.trace.forEach((w, i) => { const g = got[i]; if (!g) return; if (g.digest !== w.digest || g.ok !== w.ok) out.push(`${w.line.slice(0, 50)}: the page ${g.ok ? 'applied' : 'refused'} it at ${g.digest}, Node ${w.ok ? 'applied' : 'refused'} it at ${w.digest}`); });
  if (got.length !== want.trace.length) out.push(`the page ran ${got.length} lines of ${want.trace.length}`);
  else if (run.result.tree !== want.tree) out.push('the tree differs from Node\'s');
  return out;
}
/** The browser lines of the published package: the real page, then fixtures that must each turn it red. */
export async function composeApiPages({ context, base, name, check }) {
  const lines = await apiLines(), want = await nodeApiTrace(lines);
  const sound = want.trace.slice(0, -1).every((t) => t.ok) && !want.trace.at(-1).ok && new Set(want.trace.map((t) => t.digest)).size === lines.length - 1;
  const real = apiFaults(await apiRun(context, base, apiPage(lines)), want);
  check(sound && !real.length, `${name}: @affine-ui/compose in a page, on its own data: an import map onto the built packages alone loads api.js and world.js, which builds the world from world.json and the catalog package; the checkout script's ${lines.length - 1} lines through the typed API's functions end at Node's digest after each line, its tree is Node's, a line the validator refuses is refused, and every request is a file of the packages`, [...(sound ? [] : ['Node\'s own run did not apply the script and refuse the last line']), ...real].slice(0, 6).join('; '));
  const fx = [
    ['a validator that finds nothing (the gate skipped)', apiFaults(await apiRun(context, base, apiPage(lines), { '/dist/packages/catalog/bin/validate.mjs': (t) => t.replace(/export function validate\(/, 'export function validate(markup) { return { errors: [], advice: [] }; }\nfunction validateReal(') }), want), /refused it .* page applied|the page applied it/],
    ['the API loaded from the repo, not the package', apiFaults(await apiRun(context, base, apiPage(lines).replace("from '@affine-ui/compose/api.js'", "from '/compose/api.js'")), want), /outside the packages/],
    ['no catalog in the import map', apiFaults(await apiRun(context, base, apiPage(lines, { '@affine-ui/compose/': '/dist/packages/compose/', '@affine-ui/kit/': '/dist/packages/kit/' })), want), /did not run|page errors/],
    ['one argument spelled wrong', apiFaults(await apiRun(context, base, apiPage(lines), { '/dist/packages/compose/api.js': (t) => t.replace("\"add\": (args, options) => call(\"add\", args, options)", "\"add\": (args, options) => call(\"add\", { ...args, text: args.text && args.text + '!' }, options)") }), want), /the page applied it at/],
  ];
  const missed = fx.filter(([, faults, re]) => !faults.some((f) => re.test(f))).map(([what, faults]) => `${what}: ${faults.slice(0, 2).join('; ') || 'no fault'}`);
  check(!missed.length, `${name}: @affine-ui/compose in a page: a validator that finds nothing, the API loaded from the repo, no catalog in the import map and one argument spelled wrong each turn it red (${fx.length} fixtures)`, missed.join(' | '));
}

// ---- a screen as a module (`export @screen as=module`) ----
// The checkout's screens and states drawn by their modules through the kit's own html.js, held to the same SHOWS as their pages; then one screen given new data and
// another state while a person is typing in it: what they typed, the focus and each row's elements stay, and a press says where it leads.

const LIVE = `screen add @list "List" ; screen add @done "Done" ; state add @list busy
data set title "Tasks" ; data set rows [{"id":"a","label":"One"},{"id":"b","label":"Two"},{"id":"c","label":"Three"}]
add h1 @h in @list ; bind @h text=title ; add ui-input @note in @list name=note aria-label="Note"
add ul @ul in @list ; add li @row in @ul ; bind @row each=rows ; add span @label in @row ; bind @label text=$item.label ; add ui-button @open "Open" in @row
add textarea @memo "first" in @list aria-label="Memo" ; state set @list busy @memo "second" ; state set @list busy @h "Saving" ; flow add @go from @open to @done`;

const LIVE_MOUNT = 'window.went = []; window.screenDrawn = mount(document.body, samples.base, { go: ({ to, item }) => window.went.push([to, item.id]) });';

/** A page that draws a module: the exported page's own head, its define scripts and its body gone, the module in it and `then` after. */
const moduleHtml = (page, text, then) => page.replace(/\n\s*<script type="module" src="[^"]*"><\/script>/g, '').replace(/<body>[\s\S]*<\/body>/, '<body></body>').replace('</head>', () => `<script type="module">${text}\n${then}</script></head>`);

/** The live screen driven by a person's typing and a new list. Faults, each a phrase. */
async function driveModule(context, base, html) {
  const pg = await context.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.route(`${base}/__compose/module.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  try {
    await pg.goto(`${base}/__compose/module.html`);
    await pg.waitForFunction(() => window.screenDrawn && customElements.get('ui-input') && document.querySelectorAll('li').length === 3, null, { timeout: 8000 });
    await pg.locator('ui-input').click(); await pg.keyboard.type('half a note');
    const f = await pg.evaluate(async () => {
      const out = [], tick = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), rows = () => [...document.querySelectorAll('li')], labels = () => rows().map((r) => r.querySelector('span').textContent).join();
      const [a, b, c] = rows(), input = document.querySelector('ui-input'), focus = document.activeElement, memo = document.querySelector('textarea').value;
      if (!input.contains(focus) || input.value !== 'half a note') out.push(`before the update the field holds ${JSON.stringify(input.value)} and has ${input.contains(focus) ? '' : 'no '}focus`);
      window.screenDrawn.update({ title: 'More', rows: [{ id: 'c', label: 'Three!' }, { id: 'd', label: 'Four' }, { id: 'a', label: 'One' }] }); await tick();
      const now = rows();
      if (labels() !== 'Three!,Four,One') out.push(`rows ${labels()}`);
      if (now[0] !== c || now[2] !== a || b.isConnected) out.push('a row was made again, or a gone one kept');
      if (document.querySelector('h1').textContent !== 'More') out.push('the title is not the new data\'s');
      window.screenDrawn.update(undefined, { state: 'busy' }); await tick();
      if (document.querySelector('h1').textContent !== 'Saving' || labels() !== 'Three!,Four,One') out.push('the state was not drawn over the data given');
      if (document.querySelector('ui-input') !== input || input.value !== 'half a note' || document.activeElement !== focus) out.push('what was typed, or the focus, was lost');
      now[0].querySelector('ui-button').click();
      if (memo !== 'first' || document.querySelector('textarea').value !== 'second') out.push(`the memo reads ${memo}, then ${document.querySelector('textarea').value}`);
      if (JSON.stringify(window.went) !== '[["done","c"]]') out.push(`the press went ${JSON.stringify(window.went)}`);
      window.screenDrawn.remove(); if (document.body.querySelector('*')) out.push('remove left elements');
      return out;
    });
    return [...errs.slice(0, 2), ...f];
  } catch (e) { return [...errs.slice(0, 2), String(e.message).split('\n')[0]]; } finally { await pg.close(); }
}

/**
 * The DOM a state's page parses to against the DOM its module draws in the same page, no element defined, so nothing but the two printers differs: every screen and state of
 * `s`, as phrases. `change` alters the module's text, for a control.
 */
async function moduleDom(context, base, s, change = (/** @type {string} */ t) => t) {
  const pg = await context.newPage(), out = []; let n = 0, html = '';
  await pg.route(`${base}/__compose/dom.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  pg.on('pageerror', (e) => out.push(e.message));
  const bare = (/** @type {string} */ t) => t.replace(/\n\s*<link rel="stylesheet"[^>]*>/g, '').replace(/\n\s*<script type="module" src="[^"]*"><\/script>/g, '');
  const read = () => pg.evaluate(() => { const go = (e) => { const kids = []; for (const c of e.childNodes) { if (c.nodeType === 1) kids.push(go(c)); else if (c.nodeType === 3 && c.data) { if (typeof kids.at(-1) === 'string') kids.push(kids.pop() + c.data); else kids.push(c.data); } }
    return [e.localName, Object.fromEntries([...e.attributes].map((a) => [a.name, a.value]).sort()), e.localName === 'textarea' ? [e.value] : kids.filter((k) => typeof k !== 'string' || k.trim())]; }; return JSON.stringify(go(document.body)[2]); });
  try {
    for (const sc of s.doc.screens) for (const state of ['base', ...Object.keys(sc.states)]) {
      const [p] = s.run(`export @${sc.id} state=${state} base=/`), [m] = s.run(`export @${sc.id} as=module base=/`); n++;
      if (!p.ok || !m.ok) { out.push(`@${sc.id} ${state}: ${(p.error ?? m.error)?.message}`); continue; }
      html = bare(p.text); await pg.goto(`${base}/__compose/dom.html`); const want = await read();
      html = moduleHtml(html, change(m.text).replace(/^import "[^"]*";$/gm, ''), `mount(document.body, samples[${JSON.stringify(state)}], { state: ${JSON.stringify(state)} }); window.moduleDrawn = true;`);
      await pg.goto(`${base}/__compose/dom.html`); await pg.waitForFunction(() => window.moduleDrawn, null, { timeout: 8000 }).catch(() => {}); const got = await read();
      if (got !== want) { let i = 0; while (got[i] === want[i]) i++; out.push(`@${sc.id} ${state}: the page has …${want.slice(Math.max(0, i - 40), i + 60)}… and the module …${got.slice(Math.max(0, i - 40), i + 60)}…`); }
    }
  } finally { await pg.close(); }
  return { n, out };
}

/** The pass or FAIL lines of the module export for one engine. */
export async function composeModulePages({ context, base, name, check }) {
  const world = await loadWorld(), script = await readFile(at('compose/test/checkout.script.txt'), 'utf8'), problems = [];
  const make = (text) => { const s = createSession({ world, caller: 'ci', surface: 'ci' }); for (const r of s.run(text)) if (!r.ok) problems.push(`${r.line.slice(0, 60)}: ${r.error?.message}`); return s; };
  const out = (s, line) => { const [r] = s.run(line); if (!r.ok) problems.push(`${line}: ${r.error?.message}`); return r.text ?? ''; };
  const s = make(script); let drawn = 0;
  for (const sc of s.doc.screens) for (const state of ['base', ...Object.keys(sc.states)]) {
    const id = `${sc.id}-${state}`, m = await draw(context, base, moduleHtml(out(s, `export @${sc.id} state=${state} base=/`), out(s, `export @${sc.id} as=module base=/`), `mount(document.body, samples[${JSON.stringify(state)}], { state: ${JSON.stringify(state)} });`), SHOWS[id]); drawn++;
    for (const [rule, why] of Object.entries(faultsOf(m, SHOWS[id]))) problems.push(`${id} (${rule}): ${why}`);
  }
  const l = make(LIVE), page = out(l, 'export @list base=/'), text = out(l, 'export @list as=module base=/');
  const live = (t) => driveModule(context, base, moduleHtml(page, t, LIVE_MOUNT));
  problems.push(...(await live(text)).map((f) => `live: ${f}`));
  const holes = make(await readFile(at('compose/test/holes.script.txt'), 'utf8')), app = make(await readFile(at('compose/test/app.script.txt'), 'utf8'));
  let same = 0; for (const [what, x] of [['holes', holes], ['app', app], ['checkout', s]]) { const d = await moduleDom(context, base, x); same += d.n; problems.push(...d.out.map((o) => `${what} ${o}`)); }
  // the packages by name, as the module prints them with no base: an import map onto the built ones
  const named = await driveModule(context, base, moduleHtml(page, out(l, 'export @list as=module'), LIVE_MOUNT).replace('<head>', '<head><script type="importmap">{"imports":{"@affine-ui/kit/":"/dist/packages/kit/"}}</script>'));
  problems.push(...named.map((f) => `by package name: ${f}`));
  check(drawn === 3 && same === 9 && !problems.length, `${name}: compose's module export: every state of the holes, app and checkout scripts (${same}) draws the DOM its exported page parses to; it runs from the built packages by name; the checkout's ${drawn} screens and states, each drawn by its module through the kit's html.js, show what their exported pages show; a screen given a new list and another state while a person types in it keeps the text, the focus and each row's elements, draws the new data, says where a press leads and takes itself away`, problems.slice(0, 4).join('; '));
  const fx = [
    ['rows keyed by their place', await live(text.replace('own ? ids[i] : i', 'i')), /a row was made again/],
    ['a redraw from nothing', await live(text.replace('const dispose = render(', 'target.replaceChildren(); const dispose = render(')), /typed, or the focus, was lost/],
    ['a flow that calls nothing', await live(text.replace('go({ flow', '(() => {})({ flow')), /the press went \[\]/],
  ];
  fx.push(['a value written as another', (await moduleDom(context, base, holes, (t) => t.replace(': String(v));\nconst attr', ": String(v) + '!');\nconst attr"))).out, /the page has/]);
  const missed = fx.filter(([, f, re]) => !f.some((x) => re.test(x))).map(([what, f]) => `${what}: ${f.join('; ') || 'no fault'}`);
  check(!missed.length, `${name}: compose's module export: a value written as another, rows keyed by their place, a redraw from nothing and a flow that calls nothing each turn it red (${fx.length} fixtures)`, missed.join(' | '));
}
