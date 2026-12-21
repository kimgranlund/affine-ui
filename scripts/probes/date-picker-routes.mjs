#!/usr/bin/env node
// The date picker's route matrix: the same input routes driven in two trees, in Chromium, Firefox and WebKit, and only the rows that differ printed.
// A probe, run by hand by a reviewer (never by `check`, never in a stack layer's proof): since L-271 each review of the picker rebuilt this matrix, and it found
// the faults of L-271, L-273, L-274, L-275, L-300 and L-305.
//
//   node scripts/probes/date-picker-routes.mjs --head <tree> --base <tree> [--langs en,de,...] [--modes date,datetime,time] [--engines chromium,firefox,webkit]
//        [--routes "touch,erase"] [--to de,ky,en-US] [--extra routes.json] [--show 40] [--pages 3] [--list]
//
// --pages is the workers (a context and page each) per tree and engine; the two trees and the engines run at once, so 2 x engines x pages pages are open together: keep it small on a shared machine.
// <tree> is a built checkout of the repo (`node scripts/stack.mjs snapshot <id>`, `git -C <copy> checkout <commit>` in your own copy, `npm run build` in it: the page needs
// tokens/tokens.*.css). The script serves each tree with its own scripts/serve.mjs and loads the locale, calendar, date picker and upload define files on a bare page.
// A row is language x mode x route (a route that changes the language runs once per --to language). A route is a list of steps run on a picker in a form, in a
// <ui-locale dates="locale"> over a <div lang>. Its row reads: value, validity, the text shown, the form's value and the events fired (beforechange, input, change, in order), at the
// end and at each `read` step. A row differs when any of those differs between the trees, in a given engine; the script prints "engine | row" with the base's reading and the head's.
// A row whose steps threw reads "THREW ..."; two trees that throw alike read equal, so each engine prints how many rows threw in each tree and the first few. Exit 0 when nothing differs, 1 when something does, 2 on a bad argument or tree.
//
// Steps (data, so a JSON file can add routes with --extra: [{ "name", "steps": [...], "modes", "to", "dates", "locAttrs", "attrs" }]):
//   "focus" "blur" "touch" (focus, End, type 1, Backspace: one character of the text edited) "selectAll" "reset" "remount" "mode" (mode toggled and back) "read"
//   {key}  a key press, "Mod" is Meta or Control   {type}  typed text   {typeOver}  select all then typed   {retype: true}  select all then the text shown at the mount
//   {lang} the div's lang ("@to" is the --to language)   {loc: [name, value]}  an attribute of <ui-locale> (null removes it)   {write}  el.value =   {attr}  setAttribute('value')
//   {textFor}  el.textFor(text) ("@value" the picker's value)   {editMinute: "5"}  caret after the last minutes, Backspace, one digit
// In `write`, `attr`, `type`, `typeOver`: "@value" is the mount's value, "@typed" an ISO text of a different day (date 2026-10-12, datetime 2026-10-12T21:35, time 9:35 PM),
// "@local" a text in the form most languages read (12.10.2026, 12.10.2026 21:35, 21:35).
//
// Cannot see: a real Safari, IME, touch or a pen, a real clipboard, a drag; Playwright's Chromium lacks some languages' data (ky, kk-Arab and as read as the fallback there; Firefox and WebKit have them,
// so a year-day-month fault shows in those two); the painted caret; forced colours. A row whose text is the same in both trees can still differ in what a person sees.
import { pathToFileURL } from 'node:url';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright';

const ENGINES = { chromium, firefox, webkit };
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const flag = (n) => process.argv.includes(`--${n}`);
const die = (m) => { console.error(m); process.exit(2); };
const list = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);

const LANGS = list(arg('langs', 'en,en-GB,de,fr,sv,fi,ko,ja,zh,ar,he,fa,ky,kk-Arab,as,oc'));
const MODES = list(arg('modes', 'date,datetime,time'));
const ENGINE_NAMES = list(arg('engines', 'chromium,firefox,webkit'));
const TO = list(arg('to', 'de,ky,en-US'));
const SHOW = +arg('show', 40);
const PAGES = +arg('pages', 3);
for (const m of MODES) if (!['date', 'datetime', 'time'].includes(m)) die(`--modes: ${m} is not date, datetime or time`);
for (const e of ENGINE_NAMES) if (!ENGINES[e]) die(`--engines: ${e} is not chromium, firefox or webkit`);

const V = { date: '2026-12-10', datetime: '2026-12-10T21:30', time: '21:30' };
const TYPED = { date: '2026-10-12', datetime: '2026-10-12T21:35', time: '9:35 PM' };
const LOCAL = { date: '12.10.2026', datetime: '12.10.2026 21:35', time: '21:35' };
const touchBlur = ['touch', 'blur'];
const DEFAULT_ROUTES = {
  'touch': { steps: touchBlur },
  'focus blur': { steps: ['focus', 'blur'] },
  'focus blur, touch': { steps: ['focus', 'blur', 'touch', 'blur'] },
  'touch, touch': { steps: ['touch', 'blur', 'touch', 'blur'] },
  'erase, undo': { steps: ['selectAll', { key: 'Backspace' }, { key: 'Mod+z' }, 'blur'] },
  'erase, retype shown text': { steps: ['selectAll', { key: 'Backspace' }, { retype: true }, 'blur'] },
  'typed over ISO': { steps: [{ typeOver: '@typed' }, 'read', 'blur'] },
  'typed over local form': { steps: [{ typeOver: '@local' }, 'read', 'blur'] },
  'typed over, erased': { steps: [{ typeOver: '@typed' }, 'selectAll', { key: 'Backspace' }, 'blur'] },
  'edit one minute': { steps: [{ editMinute: '5' }, 'read', 'blur'] },
  'written ISO': { steps: [{ write: '@typed' }, 'read', 'touch', 'blur'] },
  'written text shown, touch': { steps: [{ write: '@value' }, 'touch', 'blur'] },
  'set by attribute': { steps: [{ attr: '@typed' }, 'read', 'touch', 'blur'] },
  'same value written, touch': { steps: [{ write: '@value' }, { attr: '@value' }, 'touch', 'blur'] },
  'reset, touch': { steps: ['reset', 'touch', 'blur'] },
  'focus blur, reset, touch': { steps: ['focus', 'blur', 'reset', 'touch', 'blur'] },
  'picked shown day': { steps: ['focus', { key: 'ArrowDown' }, 'read', { key: 'Enter' }, 'blur'] },
  'dates off on, touch': { steps: [{ loc: ['dates', 'iso'] }, { loc: ['dates', 'locale'] }, 'touch', 'blur'] },
  'focused dates off on, touch': { steps: ['focus', { loc: ['dates', 'iso'] }, { loc: ['dates', 'locale'] }, 'touch', 'blur'] },
  'no opt-in, typed over': { dates: null, steps: [{ typeOver: '@typed' }, 'blur'] },
  'hour-cycle h12, touch': { steps: [{ loc: ['hour-cycle', 'h12'] }, 'touch', 'blur'] },
  'hour-cycle h12 to h23, edit minute': { locAttrs: ' hour-cycle="h12"', steps: [{ loc: ['hour-cycle', 'h23'] }, { editMinute: '5' }, 'read', 'blur'] },
  'focused hour-cycle h12 to h23, edit minute': { locAttrs: ' hour-cycle="h12"', steps: ['focus', { loc: ['hour-cycle', 'h23'] }, { editMinute: '5' }, 'read', 'blur'] },
  'focused hour-cycle h23, blur, touch': { steps: ['focus', { loc: ['hour-cycle', 'h23'] }, 'blur', 'touch', 'blur'] },
  'mode toggled, touch': { steps: ['mode', 'touch', 'blur'] },
  'textFor(abc), touch': { steps: [{ textFor: 'abc' }, 'touch', 'blur'] },
  'textFor(own value), touch': { steps: [{ textFor: '@value' }, 'touch', 'blur'] },
  'removed and appended, touch': { steps: ['remount', 'touch', 'blur'] },
  'lang change, touch': { to: true, steps: [{ lang: '@to' }, 'touch', 'blur'] },
  'lang change, focus blur, touch': { to: true, steps: [{ lang: '@to' }, 'focus', 'blur', 'touch', 'blur'] },
  'focused lang change, blur, touch': { to: true, steps: ['focus', { lang: '@to' }, 'blur', 'touch', 'blur'] },
  'lang change, retype shown text': { to: true, steps: [{ lang: '@to' }, { retype: true }, 'read', 'blur'] },
  'lang change, typed over local form': { to: true, steps: [{ lang: '@to' }, { typeOver: '@local' }, 'read', 'blur'] },
  'lang change, erase, undo': { to: true, steps: [{ lang: '@to' }, 'selectAll', { key: 'Backspace' }, { key: 'Mod+z' }, 'blur'] },
};
let ROUTES = { ...DEFAULT_ROUTES };
if (arg('extra')) {
  let extra; try { extra = JSON.parse(readFileSync(resolve(arg('extra')), 'utf8')); } catch (e) { die(`--extra: ${e.message}`); }
  if (!Array.isArray(extra)) die('--extra: a JSON array of { name, steps, ... }');
  for (const r of extra) { if (!r.name || !Array.isArray(r.steps)) die('--extra: each route needs a name and steps'); ROUTES[r.name] = r; }
}
if (arg('routes')) { const want = list(arg('routes')); ROUTES = Object.fromEntries(Object.entries(ROUTES).filter(([k]) => want.some((w) => k.includes(w)))); }
if (flag('list')) { for (const [k, r] of Object.entries(ROUTES)) console.log(k, JSON.stringify(r.steps)); process.exit(0); }
if (!Object.keys(ROUTES).length) die('--routes matches no route (--list prints them)');

const headDir = arg('head') && resolve(arg('head')), baseDir = arg('base') && resolve(arg('base'));
if (!headDir || !baseDir) die('usage: node scripts/probes/date-picker-routes.mjs --head <tree> --base <tree> [--langs ...] [--modes ...] [--engines ...] [--routes ...] [--extra file.json]');
for (const t of [headDir, baseDir]) {
  if (!existsSync(`${t}/scripts/serve.mjs`)) die(`${t}: not a repo tree (no scripts/serve.mjs)`);
  if (!existsSync(`${t}/tokens/tokens.geometry.css`)) die(`${t}: not built: run npm run build in it`);
  if (!existsSync(`${t}/kit/components/date-picker/date-picker.define.js`)) die(`${t}: has no date picker`);
}

const CSS = ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/components/button/button.css', 'kit/components/text-field/text-field.css', 'kit/components/calendar/calendar.css', 'kit/components/date-picker/date-picker.css', 'kit/components/locale/locale.css', 'kit/components/upload/upload.css'];
const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>probe</title>
${CSS.map((h) => `<link rel="stylesheet" href="/${h}">`).join('')}
<body style="padding:40px"><div id="root"></div>
<script type="module">
import '/kit/components/locale/locale.define.js';
import '/kit/components/calendar/calendar.define.js';
import '/kit/components/date-picker/date-picker.define.js';
import '/kit/components/upload/upload.define.js';
window.settle = async () => { for (let i = 0; i < 3; i++) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); } };
window.ready = true;
</script>`;

/** One tree in one engine: a server, a browser, and `pages` workers, each its own context and page with the operations a route's steps name. */
async function open(tree, engine, pages) {
  const { serve } = await import(pathToFileURL(`${tree}/scripts/serve.mjs`).href);
  const server = await serve(0);
  const browser = await ENGINES[engine].launch();
  const mod = process.platform === 'darwin' ? 'Meta' : 'Control';
  const worker = async () => {
    const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 } })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/__p/page.html', (route) => route.fulfill({ contentType: 'text/html; charset=utf-8', body: PAGE }));
    await page.goto(`http://127.0.0.1:${server.address().port}/__p/page.html`);
    await page.waitForFunction(() => window.ready === true);
    const settle = () => page.evaluate(() => window.settle());
    const P = {
      errors,
      mount: (lang, mode, dates, attrs, locAttrs) => page.evaluate(async ([lang, mode, dates, attrs, locAttrs]) => {
        window.ac?.abort(); window.ac = new AbortController();
        const root = document.getElementById('root');
        root.innerHTML = `<ui-locale${dates ? ` dates="${dates}"` : ''}${locAttrs}><div lang="${lang}" id="w"><form><ui-date-picker aria-label="At" name="at"${mode === 'date' ? '' : ` mode="${mode}"`}${attrs}></ui-date-picker><button type="reset" id="rb">R</button></form></div></ui-locale>`;
        await window.settle();
        const el = window.el = root.querySelector('ui-date-picker'); window.loc = root.querySelector('ui-locale'); window.log = [];
        el.closest('form').addEventListener('submit', (e) => { e.preventDefault(); window.log.push('submit'); }, { signal: window.ac.signal });
        for (const t of ['beforechange', 'input', 'change']) el.addEventListener(t, (e) => { if (e.target === el) window.log.push(t === 'beforechange' ? `bc:${e.detail?.value}` : `${t}:${el.value}`); }, { signal: window.ac.signal });
      }, [lang, mode, dates, attrs, locAttrs]),
      read: () => page.evaluate(async () => {
        await window.settle(); const el = window.el;
        const s = `${el.value} | "${el.querySelector('[data-part="text"]').textContent.replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/gu, '')}" ${el.validity.valid ? 'valid' : el.validity.badInput ? 'badInput' : 'invalid'} form=${new FormData(el.closest('form')).get('at')} ev=[${window.log.join(' ')}]`;
        window.log.length = 0; return s;
      }),
      text: () => page.evaluate(() => window.el.querySelector('[data-part="text"]').textContent),
      focus: () => page.evaluate(() => window.el.focus()),
      blur: () => page.evaluate(async () => { window.el.querySelector('[data-part="text"]').blur(); await window.settle(); }),
      selectAll: async () => { await page.evaluate(() => { window.el.focus(); const p = window.el.querySelector('[data-part="text"]'); const r = document.createRange(); r.selectNodeContents(p); getSelection().removeAllRanges(); getSelection().addRange(r); }); },
      key: async (k) => { await page.keyboard.press(k.replace('Mod', mod)); await settle(); },
      type: async (t) => { await page.keyboard.type(t); await settle(); },
      touch: async () => { await P.focus(); await page.keyboard.press('End'); await page.keyboard.type('1'); await page.keyboard.press('Backspace'); await settle(); },
      js: (fn, a) => page.evaluate(fn, a),
      editMinute: async (digit) => {
        await page.evaluate(() => { const p = window.el.querySelector('[data-part="text"]'); window.el.focus(); const s = p.textContent; const ms = [...s.matchAll(/\d{1,2}\D{1,8}?(\d{2})(?!\d)/gu)]; const m = ms.at(-1); if (!m) return; const i = m.index + m[0].length; const r = document.createRange(); r.setStart(p.firstChild, i); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r); });
        await P.key('Backspace'); await P.type(digit);
      },
    };
    return P;
  };
  const workers = [];
  for (let i = 0; i < pages; i++) workers.push(await worker());
  return { workers, close: async () => { await browser.close(); server.close(); } };
}

const expand = (s, mode, shown) => s === '@value' ? V[mode] : s === '@typed' ? TYPED[mode] : s === '@local' ? LOCAL[mode] : s;

/** Runs one route's steps; the readings are the row. */
async function runRow(P, lang, mode, route, to) {
  const dates = route.dates === undefined ? 'locale' : route.dates;
  const attrs = route.attrs ?? (route.noValue ? '' : ` value="${V[mode]}"`);
  await P.mount(lang, mode, dates, attrs, route.locAttrs ?? '');
  await P.read(); const shown0 = await P.text();
  const trace = [];
  const ex = (s) => expand(s, mode);
  try {
    for (const step of route.steps) {
      if (step === 'read') trace.push(await P.read());
      else if (step === 'focus') await P.focus();
      else if (step === 'blur') await P.blur();
      else if (step === 'touch') await P.touch();
      else if (step === 'selectAll') await P.selectAll();
      else if (step === 'reset') await P.js(() => window.el.closest('form').reset());
      else if (step === 'remount') await P.js(async () => { const f = window.el.parentElement; const b = f.querySelector('#rb'); window.el.remove(); await window.settle(); f.insertBefore(window.el, b); await window.settle(); });
      else if (step === 'mode') await P.js(async (m) => { const el = window.el; el.setAttribute('mode', m === 'date' ? 'datetime' : 'date'); await window.settle(); if (m === 'date') el.removeAttribute('mode'); else el.setAttribute('mode', m); await window.settle(); }, mode);
      else if ('key' in step) await P.key(step.key);
      else if ('type' in step) await P.type(ex(step.type));
      else if ('typeOver' in step) { await P.selectAll(); await P.type(ex(step.typeOver)); }
      else if ('retype' in step) { await P.selectAll(); await P.type(shown0.replace(/[‎‏؜‪-‮⁦-⁩]/gu, '')); }
      else if ('lang' in step) await P.js(async (l) => { document.getElementById('w').setAttribute('lang', l); await window.settle(); }, step.lang === '@to' ? to : step.lang);
      else if ('loc' in step) await P.js(async ([n, v]) => { if (v === null) window.loc.removeAttribute(n); else window.loc.setAttribute(n, v); await window.settle(); }, step.loc);
      else if ('write' in step) await P.js(async (v) => { window.el.value = v; await window.settle(); }, ex(step.write));
      else if ('attr' in step) await P.js(async (v) => { window.el.setAttribute('value', v); await window.settle(); }, ex(step.attr));
      else if ('textFor' in step) await P.js((v) => { window.el.textFor(v === '@value' ? window.el.value : v); }, step.textFor);
      else if ('editMinute' in step) await P.editMinute(step.editMinute);
      else throw new Error(`unknown step ${JSON.stringify(step)}`);
    }
    trace.push(await P.read());
  } catch (e) { trace.push(`THREW ${String(e.message).split('\n')[0]}`); }
  return trace.join(' ## ');
}

/** Every row of one tree in one engine: key -> reading, the rows shared out between the workers. */
async function matrix(tree, engine) {
  const { workers, close } = await open(tree, engine, PAGES);
  const jobs = [];
  for (const mode of MODES) for (const lang of LANGS) for (const [name, route] of Object.entries(ROUTES)) {
    if (route.modes && !route.modes.includes(mode)) continue;
    for (const to of route.to ? TO.filter((t) => t !== lang) : [null]) jobs.push({ key: `${mode} | ${lang}${to ? ` > ${to}` : ''} | ${name}`, mode, lang, route, to });
  }
  const rows = {};
  let next = 0;
  await Promise.all(workers.map(async (P) => { for (let j = next++; j < jobs.length; j = next++) rows[jobs[j].key] = await runRow(P, jobs[j].lang, jobs[j].mode, jobs[j].route, jobs[j].to); }));
  const ordered = Object.fromEntries(jobs.map((j) => [j.key, rows[j.key]]));
  const errors = workers.reduce((n, P) => n + P.errors.length, 0);
  await close();
  return { rows: ordered, errors };
}

const results = await Promise.all(ENGINE_NAMES.map(async (engine) => {
  const [base, head] = await Promise.all([matrix(baseDir, engine), matrix(headDir, engine)]);
  return { engine, base, head };
}));

let differing = 0;
for (const { engine, base, head } of results) {
  const keys = [...new Set([...Object.keys(base.rows), ...Object.keys(head.rows)])];
  const diff = keys.filter((k) => base.rows[k] !== head.rows[k]);
  differing += diff.length;
  console.log(`${engine}: ${keys.length} rows, ${diff.length} differ; page errors base ${base.errors}, head ${head.errors}${head.errors !== base.errors ? ' (DIFFER)' : ''}`);
  if (head.errors !== base.errors) differing++;
  // A row whose steps threw reads "THREW ..." in its tree; two trees throwing alike read equal, so they are counted here and never pass for a clean row (L-326).
  const threw = (rows) => Object.values(rows).filter((r) => r.includes('THREW')).length, tb = threw(base.rows), th = threw(head.rows);
  console.log(`${engine}: rows that threw: base ${tb}, head ${th}${tb || th ? ' (a row that throws in both trees is not a difference, and is not a reading either)' : ''}`);
  for (const k of keys.filter((k) => /THREW/.test(head.rows[k] ?? '') || /THREW/.test(base.rows[k] ?? '')).slice(0, SHOW)) console.log(`  ${engine} | threw | ${k}: ${(head.rows[k] ?? base.rows[k]).match(/THREW[^#]*/)?.[0]}`);
  for (const k of diff.slice(0, SHOW)) console.log(`  ${engine} | ${k}\n      base: ${base.rows[k]}\n      head: ${head.rows[k]}`);
  if (diff.length > SHOW) console.log(`  ... ${diff.length - SHOW} more (--show ${diff.length})`);
}
console.log(differing ? `${differing} rows differ: exit 1` : 'nothing differs: exit 0');
process.exit(differing ? 1 : 0);
