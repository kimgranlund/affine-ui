// One command that says whether the repo is sound. Exit 0: every check passed. Exit 1: a check failed. Exit 2: it could not run.
// node scripts/check.mjs            everything
// node scripts/check.mjs --static   skip the browser (no Playwright needed)
import { readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { at, read, root, tokenGroups, components, manifestFolders, sections, tokensCss, kitBundle, jigHtml } from './lib.mjs';
import { serve } from './serve.mjs';

const fails = [];
const section = (name) => console.log(`\n${name}`);
const check = (ok, what, detail = '') => { console.log(`${ok ? 'pass' : 'FAIL'}  ${what}${ok || !detail ? '' : '\n        ' + detail}`); if (!ok) fails.push(what); };
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const diff = (a, b) => `only in the first: ${[...a].filter((x) => !b.includes(x)).join(', ') || 'none'}; only in the second: ${[...b].filter((x) => !a.includes(x)).join(', ') || 'none'}`;

// ---- tokens: each manifest matches its stylesheet, the registry is complete, the generated file is current ----
section('tokens');
const groups = await tokenGroups();
const groupFolders = await manifestFolders('tokens');
check(same(groups.map((g) => g.id), groupFolders), 'tokens/registry.ts lists every group folder', diff(groups.map((g) => g.id), groupFolders));
const declared = (block) => [...block.matchAll(/^\s*(--[\w-]+):\s*(.+?);/gm)].map((m) => [m[1], m[2]]);
const declaredAnywhere = (block) => [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]);
const allTokens = new Set();
for (const g of groups) {
  const css = await read('tokens', g.id, g.files[0]);
  const s = g.id === 'color' ? { constants: css, derived: '' } : sections(css);
  const constants = g.id === 'color' ? [...new Map(declaredAnywhere(css).reverse())].reverse() : [...new Map(declared(s.constants))];
  const derived = declared(s.derived);
  for (const [name] of [...constants, ...derived]) allTokens.add(name);
  const cOk = same(constants.map(([n]) => n), g.constants.map((c) => c.name));
  const dOk = same(derived.map(([n]) => n), g.derived.map((d) => d.name));
  const values = g.id === 'color' || g.constants.every((c) => constants.find(([n]) => n === c.name)?.[1] === c.default);
  const formulas = g.derived.every((d) => derived.find(([n]) => n === d.name)?.[1] === d.formula);
  check(cOk && dOk && values && formulas, `tokens/${g.id}: the manifest matches ${g.files[0]}`,
    !cOk ? 'constants: ' + diff(constants.map(([n]) => n), g.constants.map((c) => c.name)) : !dOk ? 'derived: ' + diff(derived.map(([n]) => n), g.derived.map((d) => d.name)) : !values ? 'a constant\'s default differs from the stylesheet' : 'a derived formula differs from the stylesheet');
}
check((await read('tokens/tokens.css').catch(() => '')) === await tokensCss(), 'tokens/tokens.css is current', 'run `npm run build`');

// ---- kit: each manifest matches its source, the registry is complete ----
section('kit');
const list = await components();
const folders = await manifestFolders('kit/components');
check(same(list.map((c) => c.id), folders), 'kit/components/registry.ts lists every component folder', diff(list.map((c) => c.id), folders));
const index = await read('kit/components/index.js');
for (const c of list) {
  let source = await read('kit/components', c.id, c.file);
  if (c.base === 'UIToggleElement') source += await read('kit/components/toggle/toggle.js');
  const used = [...new Set([...source.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]))];
  const geometry = used.filter((n) => allTokens.has(n) && !n.startsWith('--color-') && !n.startsWith('--font-') && n !== '--focus-ring');
  const colors = used.filter((n) => n.startsWith('--color-'));
  const problems = [];
  if (c.tag !== `ui-${c.id}`) problems.push(`tag is ${c.tag}, expected ui-${c.id}`);
  if (!source.includes(`define('${c.tag}', ${c.class})`)) problems.push(`${c.file} does not define('${c.tag}', ${c.class})`);
  if (!index.includes(`./${c.id}/${c.file}`)) problems.push('not exported from kit/components/index.js');
  if (!same(geometry, c.tokens)) problems.push('tokens: ' + diff(geometry, c.tokens));
  if (!same(colors, c.colors)) problems.push('colors: ' + diff(colors, c.colors));
  for (const m of source.matchAll(/(?<![\w-])(\d+(?:\.\d+)?)px/g)) if (!['0', '1', '2'].includes(m[1])) problems.push(`a ${m[1]}px literal: lengths come from tokens`);
  check(!problems.length, `kit/${c.id}: the manifest matches ${c.file}`, problems.join('; '));
}
const node = spawnSync(process.execPath, ['--test', at('kit/test/signals.test.mjs')], { encoding: 'utf8' });
check(node.status === 0, 'kit: signals tests (Node)', node.stdout.split('\n').filter((l) => /^not ok/.test(l)).join(' | '));

// ---- generated files are current ----
section('generated');
let kit = '';
try { kit = await kitBundle(); } catch (error) { check(false, 'kit bundle builds', error.message); }
if (kit) {
  check((await read('kit/dist/affine-ui.min.js').catch(() => '')).trim() === kit, 'kit/dist/affine-ui.min.js is current', 'run `npm run build`');
  check((await read('jig/dist/jig.html').catch(() => '')) === await jigHtml(kit), 'jig/dist/jig.html is current', 'run `npm run build`');
}

// ---- browser: the kit's suite, the manifests against the live classes, and the jig ----
if (!process.argv.includes('--static')) {
  section('browser');
  let pw;
  for (const from of ['playwright', '/opt/npm-tools/node_modules/playwright/index.js']) { try { pw = await import(from); break; } catch { /* next */ } }
  const engines = pw?.default ?? pw;
  if (!engines) { console.log('cannot run the browser checks: Playwright is not installed (npm install, then npx playwright install)'); process.exit(fails.length ? 1 : 2); }
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  let ran = 0;
  for (const name of ['chromium', 'firefox', 'webkit']) {
    let browser;
    try { browser = await engines[name].launch(); } catch { console.log(`skip  ${name} (not installed)`); continue; }
    ran++;
    const context = await browser.newContext();
    await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());

    // the kit's own suite
    let page = await context.newPage();
    let errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/kit/test/`);
    const results = await page.waitForFunction(() => window.results, null, { timeout: 30000 }).then((h) => h.jsonValue()).catch(() => null);
    if (!results) check(false, `${name}: kit suite finished`, errors.join(' | '));
    else for (const r of results) check(r.ok, `${name}: ${r.name}`, r.error);

    // every manifest against its live class
    const live = await page.evaluate((list) => list.map((c) => {
      const ctor = customElements.get(c.tag);
      if (!ctor) return { id: c.id, problem: 'not defined' };
      const el = document.createElement(c.tag);
      const kebab = (n) => n.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
      const attrs = [...ctor.observedAttributes].sort(), want = c.props.map((p) => kebab(p.name)).sort();
      if (JSON.stringify(attrs) !== JSON.stringify(want)) return { id: c.id, problem: `props differ. class: ${attrs.join(', ')}. manifest: ${want.join(', ')}` };
      const off = c.props.filter((p) => !Object.is(el[p.name], p.default) && String(el[p.name]) !== String(p.default));
      return { id: c.id, problem: off.length ? 'defaults differ: ' + off.map((p) => `${p.name} is ${el[p.name]}, manifest says ${p.default}`).join('; ') : '' };
    }), list.map((c) => ({ ...c, props: c.props.map((p) => ({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default })) })));
    for (const r of live) check(!r.problem, `${name}: ui-${r.id} props and defaults match its manifest`, r.problem);
    await page.close();

    // the jig: loads clean, holds the contract's shape, an arrow key makes one change, and no rule fails across the range
    page = await context.newPage();
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    await page.goto(`${base}/jig/dist/jig.html`);
    await page.waitForFunction(() => window.jig, null, { timeout: 15000 }).catch(() => {});
    const jig = await page.evaluate(async () => {
      if (!window.jig) return { loaded: false };
      const out = { loaded: true, kind: document.querySelector('[data-jig]')?.getAttribute('data-jig'), canvas: !!document.querySelector('[data-jig-canvas]'), constants: document.querySelectorAll('[data-jig-constant]').length };
      out.clean = window.jig.changeSet().changes.length === 0;
      out.sha = /^[0-9a-f]{64}$/.test(window.jig.changeSet().base.sha256);
      const fails = () => [...document.querySelectorAll('.checks li[data-state="fail"]')].map((e) => e.textContent.trim().slice(0, 90));
      out.rules = {};
      const slider = document.getElementById('c-f');
      for (const size of [10, 14, 22]) { slider.value = String(size); slider.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); out.rules[size] = fails(); }
      slider.value = '14'; slider.dispatchEvent(new Event('input', { bubbles: true }));
      const button = document.querySelector('#nest-card ui-button');
      out.control = button ? button.getBoundingClientRect().height : 0;
      out.voided = [...document.querySelectorAll('.host, .scope, ui-tier')].filter((el) => !getComputedStyle(el).getPropertyValue('--control-height')).map((el) => el.id || el.className || el.localName);
      document.querySelector('[data-jig-constant]').focus();
      return out;
    });
    check(jig.loaded && !errors.length, `${name}: the jig loads with no error`, errors.join(' | '));
    if (jig.loaded) {
      await page.keyboard.press('ArrowUp');
      const changes = await page.evaluate(() => window.jig.changeSet().changes);
      const refused = await page.evaluate(() => { const set = window.jig.changeSet(); set.base.sha256 = '0'.repeat(64); set.base.version = 'x'; return window.jig.importSet(JSON.stringify(set)).length > 0; });
      check(jig.kind === 'system' && jig.canvas && jig.constants > 0, `${name}: the jig has its markers (${jig.constants} constants)`);
      check(jig.clean && jig.sha, `${name}: the jig's change set is empty at load and its base hash is stamped`);
      check(changes.length === 1 && /^tokens\//.test(changes[0].home), `${name}: ArrowUp makes one change, and its home is a token file`, JSON.stringify(changes).slice(0, 200));
      check(refused, `${name}: the jig refuses a change set made against another base`);
      check(jig.control === 30, `${name}: a canvas button is 30px tall at 14px text`, `it is ${jig.control}`);
      check(!jig.voided.length, `${name}: every scope in the jig resolves its tokens`, `--control-height is empty on: ${jig.voided.join(', ')}. A scope must not take line-height from a token (tokens/CLAUDE.md)`);
      for (const [size, list] of Object.entries(jig.rules)) check(!list.length, `${name}: no jig rule fails at ${size}px text`, list.join(' | '));
    }
    await browser.close();
  }
  server.close();
  if (!ran) { console.log('cannot run the browser checks: no browser is installed (npx playwright install)'); process.exit(fails.length ? 1 : 2); }
}

console.log(fails.length ? `\n${fails.length} failed:\n  ${fails.join('\n  ')}` : '\nall checks passed');
process.exit(fails.length ? 1 : 0);
