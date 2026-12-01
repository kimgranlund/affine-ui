// The lines that hold the kit's boxes still while its scripts are late (kit/test/preupgrade.js): the static line's rule and the browser part. check.mjs calls both.
import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { at, components } from './lib.mjs';
import { FIXTURE, movesProblems, keyOf } from '../kit/test/preupgrade.js';

/** One component's lists, by id: { EXTRA, MOVES }. The file is kit/test/preupgrade/<id>.js; a component without one has neither. */
export async function preupgradeLists() {
  const out = {};
  for (const f of (await readdir(at('kit/test/preupgrade')).catch(() => [])).filter((n) => n.endsWith('.js')).sort()) out[f.slice(0, -3)] = await import(pathToFileURL(at(`kit/test/preupgrade/${f}`)).href);
  return out;
}

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');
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
  const c = ['block', 'hug'].map((shape) => ({ id: 'x', title: 'example', shape })), moves = (list, moving, engine = 'chromium') => movesProblems('x', c, list, new Map(moving.map((s) => [`x | example | ${s}`, 'ui-x 0 to 1'])), engine);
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
    ['a case listed twice', moves([entry, entry], ['hug']), 'listed twice'],
  ];
  const missed2 = lists2.filter(([, got, want]) => (want === null ? got.length : !got.some((p) => p.includes(want)))).map(([what, got]) => `${what}: ${got.join(', ') || 'nothing'}`);
  check(!missed2.length, `kit: the lists' rules bite (${lists2.length} fixtures)`, missed2.join('; '));
}
/** Every component with its cases (its manifest's, then its EXTRA, each in both shapes) and its MOVES, in registry order. */
async function casesOf(lists) {
  return (await components()).map((m) => {
    const titled = [['example', m.example], ...(m.examples ?? []).map((x) => [x.title, x.markup]), ...(lists[m.id]?.EXTRA ?? []).map((x) => [x.title, x.markup])];
    return { m, MOVES: lists[m.id]?.MOVES ?? [], cases: titled.flatMap(([title, markup]) => ['block', 'hug'].map((shape) => ({ id: m.id, title, markup, shape }))) };
  });
}

/** The documents: the text size and direction every case is mounted at, and whether the define files run in reverse order. Each is a page of its own, since a tag is defined once. */
const DOCS = [{ size: 14, dir: 'ltr' }, { size: 14, dir: 'ltr', reverse: true }, { size: 10, dir: 'ltr' }, { size: 22, dir: 'ltr' }, { size: 14, dir: 'rtl' }];
/** The longest one document may take without finishing a step, in ms (a whole one takes 1 to 3s). */
const STALL_MS = 20000;

/** The browser part, for the components `named` takes. Returns null, or why it stopped (the caller then closes the browser). */
export async function preupgradeBrowser({ context, base, name, check, named, log }) {
  const all = await casesOf(await preupgradeLists()), items = all.filter(({ m }) => named(m));
  if (!items.length) return null;
  const start = Date.now(), defines = all.map(({ m }) => `/kit/components/${m.id}/${m.id}.define.js`);
  const movedNow = new Map(), needs = new Map();
  let fixture = [];
  for (const doc of DOCS) {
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
      await call('mounting', async ({ cases, doc, ids, first }) => { const p = await import('/kit/test/preupgrade.js'); p.mount(cases, doc); await p.ready(); if (first) p.stands(ids); },
        { cases: [...items.flatMap((x) => x.cases), ...FIXTURE.cases], doc, ids: items.map((x) => x.m.id), first: doc === DOCS[0] });
      for (const url of doc.reverse ? [...defines].reverse() : defines) await call(url, async (u) => (await import('/kit/test/preupgrade.js')).step(u), url);
      await call('the fixture', async () => (await import('/kit/test/preupgrade.js')).fixture());
      return call('settling', async () => { const p = await import('/kit/test/preupgrade.js'); await p.settle(); return { moved: p.moved(), dead: p.dead() }; });
    };
    const r = await Promise.race([run().catch((e) => ({ error: String(e?.message ?? e).split('\n')[0] })), stalled]);
    clearInterval(watch);
    if (r === 'stalled' || r.error) return `${at}, ${where}: ${r.error ?? `no step finished in ${STALL_MS / 1000}s`}. ${errors.join(' | ')}`;
    for (const m of r.moved) if (!movedNow.has(m.key)) movedNow.set(m.key, `${m.what} (${at})`);
    if (doc === DOCS[0]) { for (const d of r.dead) needs.set(`${d.id} ${d.selector}`, d); }
    fixture.push([at, r.moved.filter((m) => m.key.startsWith('prefixture-')).map((m) => m.key).sort().join('; ')]);
    await page.close();
  }
  for (const { m, cases, MOVES } of items) {
    const bad = movesProblems(m.id, cases, MOVES, movedNow, name);
    check(!bad.length, `${name}: <${m.tag}> examples keep their boxes before and after the script`, `${bad.slice(0, 6).join('; ')}${bad.length > 6 ? `; and ${bad.length - 6} more` : ''}. Give the element a stand-in under :not(:defined) in its stylesheet, or list the case with its reason in kit/test/preupgrade/${m.id}.js`);
  }
  // Each selector with :defined, taken out alone through the CSSOM, makes a case move that no list names: else no case would miss it, and the component would not be reported.
  const own = [...needs.values()].filter((d) => !d.id.startsWith('prefixture-')), idle = own.filter((d) => !d.needs.some((k) => !movedNow.has(k)));
  check(!idle.length, `${name}: with any one rule for an element before its script deleted, its component's boxes move (${own.length} selectors)`, `${idle.slice(0, 6).map((d) => `kit/components/${d.id}/${d.id}.css \`${d.selector}\``).join('; ')}${idle.length > 6 ? `; and ${idle.length - 6} more` : ''}: no case that holds its boxes needs it: add one to EXTRA in kit/test/preupgrade, or delete the rule`);
  const wants = ['bare', 'dead'].flatMap((n) => ['block', 'hug'].map((s) => `prefixture-${n} | example | ${s}`)).join('; ');
  const fixDead = [...needs.values()].filter((d) => d.id.startsWith('prefixture-')).map((d) => `${d.id} ${d.needs.length ? 'needed' : 'dead'}`).sort().join('; ');
  const wrong = [...fixture.filter(([, got]) => got !== wants).map(([at, got]) => `${at}: moved ${got || 'nothing'}`), ...(fixDead === 'prefixture-dead dead; prefixture-kept needed' ? [] : [`the rules read ${fixDead || 'nothing'}`])];
  check(!wrong.length, `${name}: an element that creates a part with no stand-in moves, one with it does not, and a stand-in that does nothing is found (fixtures)`, wrong.join('; '));
  log(`time  ${name}: ${items.reduce((n, x) => n + x.cases.length, 0)} cases before and after the script, in ${DOCS.length} documents, ${items.reduce((n, x) => n + x.cases.filter((c) => !movedNow.has(keyOf(c))).length, 0)} unmoved, took ${((Date.now() - start) / 1000).toFixed(1)}s`);
  return null;
}
