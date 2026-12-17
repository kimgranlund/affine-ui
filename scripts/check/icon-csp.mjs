// The icons package under a strict content security policy (D223, issue #1): the page the icons README gives, served with a policy that lets a page load scripts and styles from
// jsDelivr's /npm/ and fetch nothing but its own origin, draws ui-icon from @affine-ui/icons modules with no icon fetch and no violation. Not a section: browser.mjs calls it, once per engine.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { at } from '../fs.mjs';
import { PACKAGES_DIR } from '../build/package-paths.mjs';

const ORIGIN = 'http://affine-csp.test';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const POLICY = (connect) => `default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/; style-src 'unsafe-inline' https://cdn.jsdelivr.net/npm/; connect-src ${connect}`;
/** The two policies: (A) and (B) allow a fetch of the page's own origin only; (C) is (B) with one token more, jsDelivr. */
const CONNECT_SELF = "'self'", CONNECT_CDN = "'self' https://cdn.jsdelivr.net";
/** The browser's own record of a policy violation, kept on the page before any script of it runs. */
const COLLECT = () => {
  window.__csp = [];
  document.addEventListener('securitypolicyviolation', (e) => window.__csp.push({ directive: e.effectiveDirective, blocked: e.blockedURI, source: e.sourceFile ?? '' }));
};

/** The first html block of a README's text. */
const htmlBlock = (text) => /```html\n([\s\S]*?)```/.exec(text)?.[1] ?? null;
/** The d a built icon module exports, read from its text (never by importing it). */
const dOf = (text) => /^export const d = "([^"]*)";$/m.exec(text)?.[1] ?? null;
const SETTER = "  setIconSource('module');\n";
const MAP_LINE = /"@affine-ui\/icons\/":/;
/** The kit's import map entry, and the icons entry (E) adds beside it at a version no release has, so a request shows which address was read. */
const KIT_ENTRY = /"@affine-ui\/kit\/": "[^"]*"/, MAPPED = '0.0.0-mapped';

/**
 * Runs the lines in one engine. `browser` is the engine's browser (a context of its own is made here: the check's shared routes answer every jsDelivr URL with one SVG);
 * `check(ok, what, detail)` prints a line, `note(text)` prints a line that does not fail.
 * @param {{ browser: any, name: string, check: Function, note: (text: string) => void }} o
 */
export async function iconCspLines({ browser, name, check, note }) {
  const kit = join(at(PACKAGES_DIR), 'kit'), iconsDir = join(at(PACKAGES_DIR), 'icons');
  const readme = await readFile(join(iconsDir, 'README.md'), 'utf8').catch(() => '');
  const page = htmlBlock(readme);
  if (!page || !page.includes(SETTER) || MAP_LINE.test(page) || !KIT_ENTRY.test(page)) { check(false, `${name}: the icons README's loader page draws ui-icon under a strict content security policy`, "dist/packages/icons/README.md has no html block with setIconSource('module'); and the kit's import map entry and none for @affine-ui/icons/, which the page no longer needs (D231) (npm run build)"); return; }
  const kitVersion = /@affine-ui\/kit@([\w.+-]+)\//.exec(page)?.[1];
  const want = {};
  for (const w of ['bold', 'regular', 'light']) want[w] = dOf(await readFile(join(iconsDir, w, 'user.js'), 'utf8').catch(() => ''));
  const distinct = new Set(Object.values(want)).size === 3 && Object.values(want).every(Boolean);
  if (!distinct) { check(false, `${name}: the icons package's user.js modules hold three distinct d values`, `bold, regular and light user.js export ${JSON.stringify(Object.values(want).map((d) => d?.slice(0, 20)))}`); return; }
  const iconSource = await readFile(join(kit, 'components/icon/icon.js'), 'utf8');
  const patches = {
    'asked guard removed': iconSource.replace("  if (asked.has(`${weight}/${name}`)) return;\n  asked.add(`${weight}/${name}`);\n  try {", '  try {'),
    'module branch removed': iconSource.replace("  if (source === 'module') return loadModule(name, weight);\n", ''),
    'beside fallback removed': iconSource.replace('mapped || !BESIDE ? MODULES : BESIDE', 'MODULES'),
  };
  const unpatched = Object.entries(patches).filter(([, text]) => text === iconSource).map(([what]) => what);
  if (unpatched.length) { check(false, `${name}: the icon.js fixtures patch the built file`, `${unpatched.join(', ')} changed nothing: kit/components/icon/icon.js no longer holds the lines the fixture removes (scripts/check/icon-csp.mjs)`); return; }

  let viaMeta = false;
  /** Loads `html` under `connect` (null: no policy) in a context of its own and reports what drew, what was asked of jsDelivr and what the browser said. `again`: after the first settle, runs in the page and settles again. */
  const load = async (html, { connect = CONNECT_SELF, patch = null, again = null } = {}) => {
    const context = await browser.newContext(), seen = { modules: [], versions: [], svg: [], other: [], missing: [] };
    try {
      const doc = connect && viaMeta ? html.replace('<!doctype html>', `<!doctype html>\n<meta http-equiv="Content-Security-Policy" content="${POLICY(connect)}">`) : html;
      await context.route('**/*', async (r) => {
        const url = new URL(r.request().url());
        const cors = { 'access-control-allow-origin': '*' };
        if (url.origin === ORIGIN) {
          if (url.pathname === '/index.html') return r.fulfill({ contentType: 'text/html', headers: connect && !viaMeta ? { 'content-security-policy': POLICY(connect) } : {}, body: doc });
          seen.other.push(r.request().url());
          return r.fulfill({ status: 404, body: '' });
        }
        const pkg = url.hostname === 'cdn.jsdelivr.net' ? /^\/npm\/(@affine-ui\/[\w-]+)@([\w.+-]+)\/(.+)$/.exec(url.pathname) : null;
        if (pkg) {
          const [, scope, version, rest] = pkg, folder = scope.slice('@affine-ui/'.length);
          if (folder === 'icons' && rest !== 'registry.json') { seen.modules.push(rest); seen.versions.push(version); }
          let body = rest.includes('..') ? null : await readFile(join(at(PACKAGES_DIR), folder, rest), 'utf8').catch(() => null);
          if (body === null) { if (folder === 'icons') seen.missing.push(rest); return r.fulfill({ status: 404, headers: cors, body: '' }); }
          if (patch && folder === 'kit' && rest === 'components/icon/icon.js') body = patch;
          return r.fulfill({ contentType: TYPES[rest.slice(rest.lastIndexOf('.'))] ?? 'application/octet-stream', headers: cors, body });
        }
        const svg = url.hostname === 'cdn.jsdelivr.net' ? /^\/npm\/@phosphor-icons\/core@[\w.+-]+\/assets\/(.+\.svg)$/.exec(url.pathname) : null;
        if (svg) {
          seen.svg.push(svg[1]);
          const body = await readFile(at('node_modules/@phosphor-icons/core/assets', svg[1]), 'utf8').catch(() => null);
          return r.fulfill(body === null ? { status: 404, headers: cors, body: '' } : { contentType: 'image/svg+xml', headers: cors, body });
        }
        seen.other.push(r.request().url());
        return r.abort();
      });
      const pg = await context.newPage(), errors = [];
      await pg.addInitScript(COLLECT);
      pg.on('pageerror', (e) => errors.push(e.message));
      await pg.goto(`${ORIGIN}/index.html`);
      const settle = async () => {
        await pg.waitForFunction(() => customElements.get('ui-icon'), null, { timeout: 15000 }).catch(() => {});
        await pg.waitForLoadState('networkidle').catch(() => {});
        await pg.waitForTimeout(600);
        await pg.waitForLoadState('networkidle').catch(() => {});
      };
      await settle();
      let extra = null;
      if (again) { extra = await pg.evaluate(again); await settle(); }
      const read = await pg.evaluate(() => ({
        glyphs: [...document.querySelectorAll('ui-icon')].map((i) => ({ name: i.getAttribute('name'), size: i.getAttribute('size'), d: i.querySelector(':scope > svg[data-part="glyph"] > path')?.getAttribute('d') ?? null, author: !!i.querySelector(':scope > svg:not([data-part])') })),
        violations: window.__csp, defined: !!customElements.get('ui-icon'),
      }));
      return { ...read, seen, errors, extra };
    } finally { await context.close().catch(() => {}); }
  };
  const drawn = (r, size, weight) => r.glyphs.filter((g) => g.size === size && g.name === 'user').every((g) => g.d === want[weight]) && r.glyphs.some((g) => g.size === size && g.name === 'user' && g.d);
  const none = (r) => r.glyphs.every((g) => !g.d);
  const closed = (r) => r.violations.filter((v) => v.directive === 'connect-src' || v.directive === 'script-src');
  const cdnBlocked = (r) => r.violations.filter((v) => v.directive === 'connect-src' && /cdn\.jsdelivr\.net/.test(v.blocked));
  const stripSetter = page.replace(SETTER, '');
  const icons = '<ui-icon name="user" size="sm"></ui-icon>\n<ui-icon name="user" size="md"></ui-icon>\n<ui-icon name="user" size="lg"></ui-icon>';
  if (!page.includes(icons)) { check(false, `${name}: the icons README's page holds the three icons the line reads`, 'the html block no longer ends with ui-icon user at sm, md and lg'); return; }

  // Does this engine enforce a policy that arrives as a fulfilled response header? Asked of the page whose icons must be refused (B): if the SVG was fetched and no violation was seen, it did not, and the policy is a <meta> from then on.
  let b = await load(stripSetter);
  if (!cdnBlocked(b).length && b.seen.svg.length) { viaMeta = true; note(`${name}: icon-csp needed the <meta> fallback: this engine ignored a content security policy on a fulfilled response header`); b = await load(stripSetter); }

  // (A) the page as the README gives it
  const a = await load(page);
  const aIcons = a.seen.modules.filter((f) => /^(bold|regular|light)\/user\.js$/.test(f));
  check(drawn(a, 'sm', 'bold') && drawn(a, 'md', 'regular') && drawn(a, 'lg', 'light') && a.seen.modules.length === 3 && !!kitVersion && a.seen.versions.every((v) => v === kitVersion) && aIcons.length === 3 && new Set(aIcons).size === 3 && !a.seen.svg.length && !a.seen.other.length && !closed(a).length && !a.errors.length,
    `${name}: the icons README's page, served with a policy that fetches only its own origin (connect-src 'self', scripts and styles from jsDelivr's /npm/), draws ui-icon user in bold at sm, regular at md and light at lg from the d of the package's modules, with no import map entry for them: 3 module requests of @affine-ui/icons at the kit's version (D231), no SVG request and no connect-src or script-src violation`,
    `sm ${drawn(a, 'sm', 'bold')}, md ${drawn(a, 'md', 'regular')}, lg ${drawn(a, 'lg', 'light')}; module requests ${JSON.stringify(a.seen.modules)} at ${JSON.stringify(a.seen.versions)} (the kit's ${kitVersion}), svg ${JSON.stringify(a.seen.svg)}, others ${JSON.stringify(a.seen.other)}; violations ${JSON.stringify(a.violations)}; page errors ${JSON.stringify(a.errors)}`);

  // (B) without setIconSource('module'): the default source fetches SVG from jsDelivr, which the policy refuses; (C) the same policy with jsDelivr in connect-src, one token more: it draws
  const c = await load(stripSetter, { connect: CONNECT_CDN });
  check(none(b) && cdnBlocked(b).length > 0 && !b.seen.modules.length && !b.seen.svg.length && !c.violations.some((v) => v.directive === 'connect-src') && c.seen.svg.length > 0 && c.glyphs.every((g) => g.d),
    `${name}: the same page without setIconSource('module') draws nothing under the policy and the browser reports a connect-src violation of jsDelivr; with https://cdn.jsdelivr.net added to connect-src, and nothing else changed, it draws from SVG files`,
    `without: glyphs drawn ${b.glyphs.filter((g) => g.d).length}, connect-src violations of jsDelivr ${cdnBlocked(b).length}, svg requests ${b.seen.svg.length}${viaMeta ? ' (policy by <meta>)' : ''}; with jsDelivr allowed: violations ${JSON.stringify(c.violations)}, svg requests ${c.seen.svg.length}, glyphs drawn ${c.glyphs.filter((g) => g.d).length} of ${c.glyphs.length}`);

  // (D) a name the package does not hold: one request (a 404), nothing drawn, the author's own svg kept, even when the icon asks again; a name that is no icon name asks for nothing
  const unknownPage = page.replace(icons, `${icons}\n<ui-icon name="no-such-icon" size="md"><svg viewBox="0 0 8 8"><path d="M0 0h8v8z"/></svg></ui-icon>\n<ui-icon name="../user" size="md"></ui-icon>\n<ui-icon name="User" size="md"></ui-icon>\n<ui-icon name="user/../x" size="lg"></ui-icon>`);
  const again = async () => {
    // a second ask: another icon of the same name and size, and a registration that makes every undrawn icon draw again
    const second = document.createElement('ui-icon'); second.setAttribute('name', 'no-such-icon'); second.setAttribute('size', 'md'); document.body.append(second);
    const { registerIcons } = await import('@affine-ui/kit/components/icon/icon.js');
    registerIcons({ 'another-icon': 'M0 0h8v8z' });
    return true;
  };
  const d = await load(unknownPage, { again });
  const unknownAsked = d.seen.modules.filter((f) => /no-such-icon/.test(f)), strayAsked = d.seen.modules.filter((f) => /user\/|\.\.|User/.test(f));
  const ownDrawn = d.glyphs.find((g) => g.name === 'no-such-icon');
  check(unknownAsked.length === 1 && !strayAsked.length && d.glyphs.filter((g) => g.name === 'no-such-icon' || g.name === '../user' || g.name === 'User' || g.name === 'user/../x').every((g) => !g.d) && !!ownDrawn?.author && d.seen.modules.length === 4 && !d.errors.length && !closed(d).length,
    `${name}: a name the package does not hold is asked for once (a 404) and draws nothing, still once after a second icon of that name and a registration make it ask again, and keeps the author's own svg; ../user, User and user/../x ask for nothing`,
    `requests for no-such-icon ${JSON.stringify(unknownAsked)}, for the other names ${JSON.stringify(strayAsked)}, all module requests ${JSON.stringify(d.seen.modules)}; the author's svg kept ${!!ownDrawn?.author}; page errors ${JSON.stringify(d.errors)}; violations ${JSON.stringify(d.violations)}`);

  // (E) with an import map entry for @affine-ui/icons/: the map wins over the folder beside the kit, so every module is asked at the mapped address
  const withMap = page.replace(KIT_ENTRY, (m) => `${m}, "@affine-ui/icons/": "https://cdn.jsdelivr.net/npm/@affine-ui/icons@${MAPPED}/"`);
  const e = await load(withMap);
  check(withMap !== page && drawn(e, 'sm', 'bold') && drawn(e, 'md', 'regular') && drawn(e, 'lg', 'light') && e.seen.modules.length === 3 && e.seen.versions.every((v) => v === MAPPED) && !e.errors.length && !e.seen.svg.length && !closed(e).length,
    `${name}: the page with an import map entry for @affine-ui/icons/ draws the same three icons from the mapped address, never the one beside the kit`,
    `glyphs drawn ${e.glyphs.filter((g) => g.d).length}, module requests ${JSON.stringify(e.seen.modules)} at ${JSON.stringify(e.seen.versions)} (mapped ${MAPPED}), page errors ${JSON.stringify(e.errors)}, svg requests ${JSON.stringify(e.seen.svg)}, violations ${JSON.stringify(e.violations)}`);

  // Fixtures: icon.js served with one guard removed. Without the module branch (A) must go red; without the asked guard (D) goes red where the engine asks the module again, and where its module map keeps
  // a failed import (whatwg/html#6768) it does not: that engine's outcome is printed, never claimed.
  const noBranch = await load(page, { patch: patches['module branch removed'] });
  check(!(drawn(noBranch, 'sm', 'bold') && drawn(noBranch, 'md', 'regular') && drawn(noBranch, 'lg', 'light') && noBranch.seen.modules.length === 3),
    `${name}: with the module branch removed from the served icon.js, the page of (A) no longer draws from the modules (a fixture)`, `the page still drew three icons from three module requests: (A) cannot fail`);
  const noBeside = await load(page, { patch: patches['beside fallback removed'] });
  check(none(noBeside) && !noBeside.seen.modules.length,
    `${name}: with the fallback beside the kit removed from the served icon.js, the page of (A), which has no import map entry for the icons, draws nothing (a fixture)`, `it drew ${noBeside.glyphs.filter((g) => g.d).length} icons from ${JSON.stringify(noBeside.seen.modules)}: (A) cannot fail for the folder beside the kit`);
  const noGuard = await load(unknownPage, { patch: patches['asked guard removed'], again });
  const guardAsked = noGuard.seen.modules.filter((f) => /no-such-icon/.test(f)).length, guardRed = guardAsked !== 1;
  note(`${name}: icon-csp fixture "asked guard removed" ${guardRed ? `went red (no-such-icon asked ${guardAsked} times)` : 'did NOT go red here: the engine asked for no-such-icon once, so its module map keeps a failed import (whatwg/html#6768) and the asked set is not proven in this engine'}`);
}
