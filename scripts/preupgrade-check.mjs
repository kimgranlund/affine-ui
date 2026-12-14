// The lines that hold the kit's boxes still while its scripts are late (kit/test/preupgrade.js): the static line's rule and the browser part. check.mjs calls both.
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { at } from './fs.mjs';
import { components } from './build/registries.mjs';
import { stripCss as stripComments } from './strip.mjs';
import { FIXTURE, movesProblems, keyOf } from '../kit/test/preupgrade.js';
import { machineScale } from './check/suite-bound.mjs'; // a bound that catches a hang grows with the machine's smallness (L-397, D196)

/** One component's lists, by id: { EXTRA, MOVES }. The file is kit/test/preupgrade/<id>.js; a component without one has neither. */
export async function preupgradeLists() {
  const out = {};
  for (const f of (await readdir(at('kit/test/preupgrade')).catch(() => [])).filter((n) => n.endsWith('.js')).sort()) out[f.slice(0, -3)] = await import(pathToFileURL(at(`kit/test/preupgrade/${f}`)).href);
  return out;
}

const splitTop = (text, sep) => { const out = []; let d = 0, q = '', s = ''; for (const ch of text) { if (q) { if (ch === q) q = ''; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === sep && !d && !q) { out.push(s); s = ''; } else s += ch; } out.push(s); return out.map((x) => x.trim()).filter(Boolean); };
/** The rules of a stylesheet, comments gone: { selector, body }, at-rules entered; a nested rule's selector is its own text. */
function rules(css) {
  const out = [];
  const walk = (text) => {
    let start = 0, k = 0, q = '', own = '';
    while (k < text.length) {
      const ch = text[k];
      if (q) { if (ch === q) q = ''; k++; continue; }
      if (ch === '"' || ch === "'") { q = ch; k++; continue; }
      if (ch === ';') { own += text.slice(start, k + 1); start = k + 1; }
      if (ch === '{') {
        let d = 1, j = k + 1, inner = '';
        while (j < text.length && d) { const c = text[j]; if (inner) { if (c === inner) inner = ''; } else if (c === '"' || c === "'") inner = c; else if (c === '{') d++; else if (c === '}') d--; j++; }
        const prelude = text.slice(start, k).trim(), body = text.slice(k + 1, j - 1), decls = walk(body);
        if (!prelude.startsWith('@')) out.push({ selector: prelude, body: decls });
        k = start = j; continue;
      }
      k++;
    }
    return own + text.slice(start);
  };
  walk(stripComments(css));
  return out;
}
/** What paints: a stand-in reserves room or draws text, it draws no surface. */
const PAINTS = /^(background(-.+)?|border(-(top|right|bottom|left|block|inline)(-(start|end))?)?(-color)?|border-image(-.+)?|box-shadow|text-shadow|filter|backdrop-filter|-webkit-backdrop-filter|outline(-color)?)$/i;
/**
 * What is wrong with the `:defined` selectors of one component's stylesheet: each starts at the component's own tag, holds :defined only inside a :not() of its own, so it
 * is dead once the tags are defined, and its rule sets no ground, border colour or shadow.
 */
export function definedProblems(file, css, tag) {
  const out = [];
  for (const { selector, body } of rules(css)) {
    if (!/:defined(?![\w-])/i.test(selector)) continue;
    for (const sel of splitTop(selector, ',')) {
      if (!/:defined(?![\w-])/i.test(sel)) continue;
      if (!(sel.toLowerCase().startsWith(tag) && !/^[\w-]/.test(sel.slice(tag.length)))) out.push(`${file}: \`${sel}\` does not start at ${tag}`);
      const stack = [];
      for (let k = 0; k < sel.length; k++) {
        if (sel[k] === '(') stack.push((/:?:?[\w-]*$/.exec(sel.slice(0, k)) ?? [''])[0].toLowerCase());
        else if (sel[k] === ')') stack.pop();
        else if (/^:defined(?![\w-])/i.test(sel.slice(k)) && !(stack.length === 1 && stack[0] === ':not')) out.push(`${file}: \`${sel}\` uses :defined outside a :not() of its own`);
      }
    }
    for (const d of splitTop(body, ';')) { const name = d.slice(0, d.indexOf(':')).trim(); if (PAINTS.test(name)) out.push(`${file}: \`${selector}\` sets ${name}: a stand-in draws no ground, border colour or shadow`); }
  }
  return out;
}
/** The static line: every component's own stylesheet, and the fixtures. */
export async function preupgradeStatic(check, read) {
  const bad = [];
  let found = 0;
  for (const m of await components()) { const file = `kit/components/${m.id}/${m.id}.css`, css = await read(file).catch(() => null); if (css) { bad.push(...definedProblems(file, css, m.tag)); found += (stripComments(css).match(/:defined(?![\w-])/gi) ?? []).length; } }
  for (const base of ['toggle', 'text-field']) { const file = `kit/components/${base}/${base}.css`; if (/:defined(?![\w-])/i.test(stripComments(await read(file)))) bad.push(`${file}: a base's stylesheet has no tag of its own: put a :defined rule in the component's`); }
  check(!bad.length, `kit: a rule for an element before its script (${found} uses of :defined) starts at its own tag, uses only :not(:defined …), and sets no ground, border colour or shadow`, bad.join('; '));
  const one = (css, want) => { const got = definedProblems('x.css', `@layer kit { ${css} }`, 'ui-x'); return want === null ? got.length === 0 : got.some((p) => p.includes(want)); };
  const fix = [
    ['a sound rule', 'ui-x:not(:defined, :has(> [data-part="y"]))::before { content: ""; width: var(--_x-size); }', null],
    ['a sound rule, joined and in a media query', '@media (scripting: enabled) { ui-x > [data-part="y"], ui-x:not(:defined)::after { display: none } }', null],
    ['a rule that starts at another tag', 'ui-y:not(:defined) > ui-x { display: none }', 'does not start at ui-x'],
    ['a rule that starts at a longer tag', 'ui-x-row:not(:defined) { display: none }', 'does not start at ui-x'],
    ['a rule that starts at :is()', ':is(ui-x, ui-y):not(:defined) { display: none }', 'does not start at ui-x'],
    ['the second selector of a list', 'ui-x { color: red } ui-x:not(:defined), .x ui-x:not(:defined) { display: none }', 'does not start at ui-x'],
    ['a positive :defined', 'ui-x:defined { display: none }', 'outside a :not()'],
    ['a :not() in a :not()', 'ui-x:not(:not(:defined)) { display: none }', 'outside a :not()'],
    ['a :defined in an :is() in the :not()', 'ui-x:not(:is(:defined, .a)) { display: none }', 'outside a :not()'],
    ['an upper-case, spaced positive form', 'UI-X:DEFINED\n  > b { display: none }', 'outside a :not()'],
    ['a form split by a comment', 'ui-x/* a */:defined { display: none }', 'outside a :not()'],
    ['a ground', 'ui-x:not(:defined)::before { content: ""; background: red }', 'sets background'],
    ['a ground, upper case and spaced', 'ui-x:not( :DEFINED )::before { BACKGROUND-COLOR : red }', 'sets BACKGROUND-COLOR'],
    ['a border', 'ui-x:not(:defined)::before { border: 1px solid }', 'sets border'],
    ['a border colour of a side', 'ui-x:not(:defined)::before { border-inline-start-color: red }', 'sets border-inline-start-color'],
    ['a shadow', 'ui-x:not(:defined)::before { box-shadow: 0 0 1px red }', 'sets box-shadow'],
    ['a border width, no colour', 'ui-x:not(:defined)::before { border-width: 1px; border-radius: 1px }', null],
    ['a rule in a comment', '/* ui-y:defined { background: red } */ ui-x { color: red }', null],
    ['a ground in another rule', 'ui-x { background: red } ui-x:not(:defined) { display: block }', null],
    ['a brace in a string', 'ui-x:not(:defined)::before { content: "}"; background: red }', 'sets background'],
  ];
  const missed = fix.filter(([, css, want]) => !one(css, want)).map(([what]) => what);
  check(!missed.length, `kit: the rule on :defined bites (${fix.length} fixtures)`, missed.join('; '));
  // The lists against the registry and each other, with no browser: an entry's shape, its example, and a mover that stopped or that no entry names.
  const lists = await preupgradeLists(), ids = new Set((await components()).map((m) => m.id));
  const stray = [...Object.keys(lists).filter((id) => !ids.has(id)).map((id) => `kit/test/preupgrade/${id}.js: no component ${id}`),
    ...(await casesOf(lists)).flatMap(({ m, cases, MOVES }) => [...cases.map(keyOf).filter((k, i, all) => all.indexOf(k) !== i).map((k) => `${k}: two cases of one title`), ...movesProblems(m.id, cases, MOVES, new Map(), 'no engine')])];
  check(!stray.length, 'kit: each list in kit/test/preupgrade names a component, its examples, a shape and a reason', stray.join('; '));
  const c = ['block', 'hug'].map((shape) => ({ id: 'x', title: 'example', shape })), told = (shapes) => new Map(shapes.map((s) => [`x | example | ${s}`, 'ui-x 0 to 1'])), moves = (list, moving, engine = 'chromium', out = moving) => movesProblems('x', c, list, told(moving), engine, told(out));
  const entry = { title: 'example', shape: 'hug', reason: 'because' };
  const lists2 = [
    ['nothing moves, nothing listed', moves([], []), null],
    ['a mover no entry names', moves([], ['hug']), '"example" hug: ui-x 0 to 1'],
    ['a mover its entry names', moves([entry], ['hug']), null],
    ['an entry of the other shape', moves([entry], ['block']), '"example" block: ui-x'],
    ['an entry that no longer moves', moves([entry], []), 'no longer moves in chromium'],
    ['an entry that does not name this engine', moves([{ ...entry, engines: ['firefox'] }], []), null],
    ['a mover in an engine its entry does not name', moves([{ ...entry, engines: ['firefox'] }], ['hug']), '"example" hug: ui-x'],
    ['an entry that names a missing example', moves([{ ...entry, title: 'gone' }], []), 'no such example or EXTRA'],
    ['an entry with no reason', moves([{ ...entry, reason: ' ' }], ['hug']), 'an entry is {'],
    ['an entry with another shape', moves([{ ...entry, shape: 'row' }], []), 'an entry is {'],
    ['an entry with another engine', moves([{ ...entry, engines: ['chrome'] }], []), 'an entry is {'],
    ['an entry whose inside alone moves', moves([{ ...entry, inside: 'ui-x' }], ['hug'], 'chromium', []), null],
    ['an entry whose box moves and not its inside alone', moves([{ ...entry, inside: 'ui-x' }], ['hug']), 'more than what is inside ui-x moves'],
    ['an entry whose inside is no tag', moves([{ ...entry, inside: '*' }], ['hug'], 'chromium', []), 'an entry is {'],
    ['a case listed twice', moves([entry, entry], ['hug']), 'listed twice'],
  ];
  const missed2 = lists2.filter(([, got, want]) => (want === null ? got.length : !got.some((p) => p.includes(want)))).map(([what, got]) => `${what}: ${got.join(', ') || 'nothing'}`);
  check(!missed2.length, `kit: the lists' rules bite (${lists2.length} fixtures)`, missed2.join('; '));
}
/** Every component with its cases (its manifest's, then its EXTRA, each in both shapes) and its MOVES, in registry order. */
async function casesOf(lists) {
  return (await components()).map((m) => {
    const titled = [['example', m.example], ...(m.examples ?? []).map((x) => [x.title, x.markup]), ...(lists[m.id]?.EXTRA ?? []).map((x) => [x.title, x.markup])];
    return { m, MOVES: lists[m.id]?.MOVES ?? [], cases: titled.flatMap(([title, markup]) => ['block', 'hug'].map((shape) => ({ id: m.id, title, markup, shape, inside: lists[m.id]?.MOVES?.find((x) => x.title === title && x.shape === shape)?.inside }))) };
  });
}

/** The documents: the text size and direction every case is mounted at, and whether the define files run in reverse order. Each is a page of its own, since a tag is defined once. */
const DOCS = [{ size: 14, dir: 'ltr' }, { size: 14, dir: 'ltr', reverse: true }, { size: 10, dir: 'ltr' }, { size: 22, dir: 'ltr' }, { size: 14, dir: 'rtl' }];
/** The longest one document may take without finishing a step, in ms (a whole one takes 1 to 3s). */
// Mounting every example is one step: WebKit takes 11s of it alone on four cores and 52s with the other two engines busy (L-397), so the bound is 60s, and 2 x that on four cores.
const STALL_MS = 60000 * machineScale();

/** The parts of a closed view (D91): a page without scripting draws each, whatever its state. */
const CLOSED = 'ui-disclosure > [data-part="panel"], ui-tabs > ui-tab-panel, ui-treegrid > table > tbody > tr';

/** The page line's page: three times a labelled input with help, a labelled select and a check box, text between; and the define files it needs. */
const PAGE = { ids: ['field', 'input', 'select', 'option', 'checkbox'], markup: ['<ui-field label="Name" help="As on your card"><ui-input placeholder="Name"></ui-input></ui-field>', `<ui-field label="Plan"><ui-select><div data-part="list">${[1, 2, 3, 4, 5].map((n) => `<ui-option value="${n}">Option ${n}</ui-option>`).join('')}</div></ui-select></ui-field>`, '<ui-checkbox>Agree</ui-checkbox>'].join('<p>text after</p>').repeat(3) + '<p>end</p>' };

/** The browser part, for the components `named` takes. Returns null, or why it stopped (the caller then closes the browser). */
export async function preupgradeBrowser({ context, base, name, check, named, log, newContext }) {
  const all = await casesOf(await preupgradeLists()), items = all.filter(({ m }) => named(m));
  if (!items.length) return null;
  const start = Date.now(), defines = all.map(({ m }) => `/kit/components/${m.id}/${m.id}.define.js`);
  const movedNow = new Map(), outside = new Map(), needs = new Map(), fixture = [], counts = [];
  /** One document of these cases: { moved, dead }, or { stopped }, why. `drop` takes one selector out of its stylesheet for the whole of it; `ids` asks which selectors each case needs. */
  const measure = async (doc, cases, { ids = null, drop = null } = {}) => {
    const at = `${doc.size}px ${doc.dir}${doc.reverse ? ', defined in reverse' : ''}`;
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    let beat = Date.now(), where = 'loading', watch;
    const stalled = new Promise((r) => { watch = setInterval(() => { if (Date.now() - beat > STALL_MS) r('stalled'); }, 500); });
    const run = async () => {
      // The suite page with its tests gone: the kit's stylesheets, and no tag defined.
      await page.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.preupgradeReady = true;' }));
      await page.goto(`${base}/kit/test/`, { timeout: 0 });
      const call = async (what, fn, arg) => { where = what; const r = await page.evaluate(fn, arg); beat = Date.now(); return r; };
      await call('mounting', async ({ cases, doc, ids, drop }) => { const p = await import('/kit/test/preupgrade.js'); p.mount(cases, doc); if (drop) p.drop(drop); await p.ready(); if (ids) p.stands(ids); }, { cases: [...cases, ...FIXTURE.cases], doc, ids, drop });
      for (const url of doc.reverse ? [...defines].reverse() : defines) await call(url, async (u) => (await import('/kit/test/preupgrade.js')).step(u), url);
      await call('the fixture', async () => (await import('/kit/test/preupgrade.js')).fixture());
      return call('settling', async () => { const p = await import('/kit/test/preupgrade.js'); await p.settle(); return { moved: p.moved(), dead: p.dead() }; });
    };
    const r = await Promise.race([run().catch((e) => ({ error: String(e?.message ?? e).split('\n')[0] })), stalled]);
    clearInterval(watch);
    if (r === 'stalled' || r.error) return { stopped: `${at}, ${where}: ${r.error ?? `no step finished in ${STALL_MS / 1000}s`}. ${errors.join(' | ')}` };
    await page.close();
    return { ...r, at };
  };
  for (const doc of DOCS) {
    const first = doc === DOCS[0], r = await measure(doc, items.flatMap((x) => x.cases), { ids: first ? items.map((x) => x.m.id) : null });
    if (r.stopped) return r.stopped;
    for (const m of r.moved) { if (!movedNow.has(m.key)) movedNow.set(m.key, `${m.what} (${r.at})`); if (m.out && !outside.has(m.key)) outside.set(m.key, `${m.out} (${r.at})`); }
    const left = items.flatMap((x) => x.cases.filter((c) => !r.moved.some((m) => m.key === keyOf(c))));
    counts.push(`${left.length} at ${r.at}`);
    if (first) for (const d of r.dead) needs.set(`${d.id} ${d.selector}`, d);
    fixture.push([r.at, r.moved.filter((m) => m.key.startsWith('prefixture-')).map((m) => m.key).sort().join('; ')]);
  }
  for (const { m, cases, MOVES } of items) {
    const bad = movesProblems(m.id, cases, MOVES, movedNow, name, outside);
    check(!bad.length, `${name}: <${m.tag}> examples keep their boxes before and after the script`, `${bad.slice(0, 6).join('; ')}${bad.length > 6 ? `; and ${bad.length - 6} more` : ''}. Give the element a stand-in under :not(:defined) in its stylesheet, or list the case with its reason in kit/test/preupgrade/${m.id}.js`);
  }
  // Each selector with :defined, taken out alone through the CSSOM, makes a case move that no list names: else no case would miss it, and the component would not be reported.
  // One that another stands in for until some define file has run (tabs.css and tab-panel.css) is taken out of a whole document, in either order.
  const own = [...needs.values()].filter((d) => !d.id.startsWith('prefixture-')), idle = [];
  for (const d of own.filter((x) => !x.needs.some((k) => !outside.has(k)))) {
    let found = false;
    for (const doc of DOCS.slice(0, 2)) {
      const r = await measure(doc, items.find((x) => x.m.id === d.id).cases, { drop: { id: d.id, selector: d.selector } });
      if (r.stopped) return r.stopped;
      if ((found ||= r.moved.some((m) => !m.key.startsWith('prefixture-') && m.out && !outside.has(m.key)))) break;
    }
    if (!found) idle.push(d);
  }
  check(!idle.length, `${name}: with any one rule for an element before its script deleted, its component's boxes move (${own.length} selectors)`, `${idle.slice(0, 6).map((d) => `kit/components/${d.id}/${d.id}.css \`${d.selector}\``).join('; ')}${idle.length > 6 ? `; and ${idle.length - 6} more` : ''}: no case that holds its boxes needs it: add one to EXTRA in kit/test/preupgrade, or delete the rule`);
  const wants = ['bare', 'dead'].flatMap((n) => ['block', 'hug'].map((s) => `prefixture-${n} | example | ${s}`)).join('; ');
  const fixDead = [...needs.values()].filter((d) => d.id.startsWith('prefixture-')).map((d) => `${d.id} ${d.needs.length ? 'needed' : 'dead'}`).sort().join('; ');
  const wrong = [...fixture.filter(([, got]) => got !== wants).map(([at, got]) => `${at}: moved ${got || 'nothing'}`), ...(fixDead === 'prefixture-dead dead; prefixture-kept needed' ? [] : [`the rules read ${fixDead || 'nothing'}`])];
  check(!wrong.length, `${name}: an element that creates a part with no stand-in moves, one with it does not, and a stand-in that does nothing is found (fixtures)`, wrong.join('; '));
  // A whole page: a form of labelled fields, its scripts 0.7s late. Its body's height and every box hold and, where the engine reports layout shifts (Chromium), they sum to 0.
  // The same page with every rule for an element before its script deleted moves (the fixture).
  if (items.some(({ m }) => PAGE.ids.includes(m.id))) {
    const links = (await readFile(at('kit/test/index.html'), 'utf8')).match(/<link[^>]*>/g).join('');
    const late = async (strip) => {
      const page = await context.newPage();
      await page.route(`${base}/kit/test/preupgrade-page.html`, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html>${links}<body style="max-width: 500px"><main>${PAGE.markup}</main>` }));
      await page.goto(`${base}/kit/test/preupgrade-page.html`, { timeout: STALL_MS });
      const end = await Promise.race([page.evaluate(async ({ urls, strip }) => {
        const p = await import('/kit/test/preupgrade.js');
        if (strip) p.strip();
        p.adopt(document.body, { id: 'page', title: 'example', shape: 'block', markup: '' });
        await p.ready();
        const from = performance.now(), height = document.body.scrollHeight;
        let shift = null;
        if (PerformanceObserver.supportedEntryTypes.includes('layout-shift')) { shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.startTime >= from) shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); }
        await new Promise((r) => setTimeout(r, 700));
        await Promise.all(urls.map((u) => import(u)));
        await p.settle();
        await new Promise((r) => setTimeout(r, 300)); // the observer's entries come a task after the frame
        return { moved: p.moved()[0]?.what ?? null, height: [height, document.body.scrollHeight], shift, undefined: document.querySelectorAll(':not(:defined)').length };
      }, { urls: PAGE.ids.map((id) => `/kit/components/${id}/${id}.define.js`), strip }), new Promise((r) => setTimeout(() => r(null), STALL_MS))]);
      await page.close();
      return end;
    };
    const held = await late(false), bare = await late(true);
    if (!held || !bare) return `the page line: the page did not settle in ${STALL_MS / 1000}s`;
    const bad = [...(held.undefined ? [`${held.undefined} elements were never defined: the line proves nothing`] : []), ...(held.moved ? [held.moved] : []), ...(held.height[0] === held.height[1] ? [] : [`the body is ${held.height.join(' then ')}px tall`]), ...(held.shift ? [`its layout shifts sum to ${held.shift.toFixed(4)}`] : []),
      ...(bare.moved && bare.height[0] !== bare.height[1] && (bare.shift === null || bare.shift > 0.01) ? [] : [`fixture: with the rules deleted it holds still (${JSON.stringify(bare)})`])];
    check(!bad.length, `${name}: a page of labelled fields, its scripts 0.7s late, keeps its height, its boxes and a layout shift of 0 where the engine reports one (a fixture without the rules)`, bad.join('; '));
    if (held.shift !== null) log(`time  ${name}: the field page's layout shift ${held.shift.toFixed(4)} (without the rules ${bare.shift.toFixed(4)}), its height ${held.height.join(' to ')} (${bare.height.join(' to ')})`);
  }
  // No script at all: a context with JavaScript off, the same stylesheets and cases. Every panel and row is drawn; the same selector outside its media query hides one (the fixture).
  const off = await newContext({ javaScriptEnabled: false });
  try {
    const page = await off.newPage(), links = (await readFile(at('kit/test/index.html'), 'utf8')).match(/<link[^>]*>/g).join('');
    await page.route(`${base}/kit/test/preupgrade-off.html`, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html>${links}<body>${items.flatMap((x) => x.cases.filter((c) => c.shape === 'block').map((c) => `<form class="scope">${c.markup}</form>`)).join('')}${FIXTURE.closed}<script>document.title = 'ran'</script>` }));
    await page.goto(`${base}/kit/test/preupgrade-off.html`, { timeout: STALL_MS });
    const read = () => page.evaluate((sel) => ({ ran: document.title === 'ran', scripting: matchMedia('(scripting: enabled)').matches, of: document.querySelectorAll(sel).length,
      hidden: [...document.querySelectorAll(sel)].filter((e) => !e.closest('[hidden]') && !(e.checkVisibility() && e.getBoundingClientRect().height > 0)).map((e) => `${e.parentElement.closest('ui-disclosure, ui-tabs, ui-treegrid').localName}: ${e.textContent.trim().slice(0, 30)}`) }), CLOSED);
    const r = await read();
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = '@layer kit { ui-disclosure:not(:defined, [open]) > [data-part="panel"] { display: none; } }'; document.head.append(s); });
    const f = await read();
    const bad = [...(r.ran || r.scripting ? ['a script ran, or the engine says scripting is enabled: the line proves nothing'] : []), ...(r.of ? [] : ['it found no panel or row']), ...r.hidden, ...(f.hidden.some((h) => h.startsWith('ui-disclosure')) ? [] : ['fixture: a panel hidden with no media query is not found'])];
    check(!bad.length, `${name}: with JavaScript off every panel, tab panel and tree-grid row is drawn (${r.of} of them; a fixture)`, bad.slice(0, 6).join('; '));
  } finally { await off.close(); }
  log(`time  ${name}: ${items.reduce((n, x) => n + x.cases.length, 0)} cases before and after the script, in ${DOCS.length} documents, ${items.reduce((n, x) => n + x.cases.filter((c) => !movedNow.has(keyOf(c))).length, 0)} unmoved (${counts.join(', ')}), took ${((Date.now() - start) / 1000).toFixed(1)}s`);
  return null;
}
