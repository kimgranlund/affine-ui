// check.mjs's section "browser": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readdir, readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { suiteStop, machineScale, ruleText } from './suite-bound.mjs'; // when the kit suite part has hung (L-397, D196)
import { spawnSync } from 'node:child_process';
import { inspect } from 'node:util';
import { PACKAGES_DIR } from '../build/package-paths.mjs'; // the built packages, for the kit README's loader page (L-313)
import { at, read } from '../fs.mjs';
import { elementsFrom, patternItemsFrom } from '../build/registries.mjs';
import { colorSource, colorScales } from '../build/colour.mjs';
import { serve, LIVE } from '../serve.mjs';
import { phraseLiveProblems } from './schema-rules.mjs'; // phrases (L-228, D127); a page's script (L-251)
import { elevationCasts, themeCss, themeSelector } from '../theme.mjs';
import { THEMES } from '../build/themes.mjs';
import { shardsOf, unevenSplit } from './suite-costs.mjs';
import { ICONS_REGISTERED } from '../build/pages.mjs';
import { parse as parseMarkup, tree as markupTree, validate, layoutOnly } from '../validate.mjs';
import { OWED_FLAG, owedLine, skipLine, ranProblems, exitDrained } from '../gate.mjs'; // what this check's output means to stack.mjs
import { preupgradeBrowser } from '../preupgrade-check.mjs'; // boxes before the scripts arrive (kit/test/preupgrade.js)
import { siteBrowser, heavySite, materialWalk, MATERIAL_WALK_FIXTURE } from '../site-check.mjs'; // site: the site's lines (site/CONTEXT.md)
import { topLevel } from '../token-schema.mjs'; // the token schema and the vocabulary
import { fails, notRun, onlyArg, section, checkLine, check, say, launchShared } from './shared.mjs';
import { stripCss } from '../strip.mjs';
import { publicFontLines } from './public-fonts.mjs'; // the public folder asks no font host (D263)
import { iconCspLines } from './icon-csp.mjs'; // the icons README's page under a strict content security policy (D223)
import { fromCdnText } from '../build/readme.mjs'; // a published page served offline from the built packages (L-442)
import { composePages, composeApiPages, composeModulePages } from './compose-pages.mjs'; // compose's exported screens drawn (L-443); the published package's typed API in a page

/** GET the test kit of the server at `base`: { ok, detail }, the detail what a server whose build failed answered. The suite's pages load it and print no more than a test that found no element. */
export async function testKitAnswer(base) {
  try {
    const r = await fetch(`${base}/kit/test/kit.iife.js`), body = await r.text();
    return { ok: r.status === 200, detail: r.status === 200 ? '' : `GET /kit/test/kit.iife.js answered ${r.status}: ${body.slice(0, 1000)}` };
  } catch (error) { return { ok: false, detail: `GET /kit/test/kit.iife.js: ${error.message}` }; }
}
/** page.goto with no timeout of its own (a page that hangs before load is the suite bound's to report), but a navigation the engine refuses fails at once: WebKit refuses a
 *  restricted port with only a console error and its goto never settles (Chromium and Firefox reject). A console error while the page is still about:blank is that refusal. */
export function gotoOrFail(pg, url) {
  return new Promise((resolve, reject) => {
    const early = (m) => { if (m.type() === 'error' && pg.url() === 'about:blank') { pg.off('console', early); reject(new Error(`page.goto: ${m.text()} (the navigation to ${url} was refused before the page loaded)`)); } };
    pg.on('console', early);
    pg.goto(url, { timeout: 0 }).then(resolve, reject).finally(() => pg.off('console', early));
  });
}
/** The results of the kit suite's page runs, in order, or null when a page gave none. A throw on a page is thrown on, with its text, once every run has settled: a browser still launching is not yet in the list the caller closes. */
export async function shardResults(runs) {
  const settled = await Promise.allSettled(runs);
  const thrown = settled.find((s) => s.status === 'rejected');
  if (thrown) throw thrown.reason;
  return settled.some((s) => !s.value) ? null : settled.flatMap((s) => s.value);
}

export default async function run(S) {
  const { FROZEN, PARSER_FORMS, colorGroup, cssRules, diskFs, exampleJsx, groups, kitCatalog, kitLoaderPage, layerData, list } = S;
// ---- browser: the kit's suite, the manifests against the live classes, and the jig ----
/** A page's own native control may sit in these kit elements and no others: the layout-only ones, from the registry. Layout-only (validate.mjs `layoutOnly`): kinds field, group, surface or page,
 *  and none of control, form-control, part or option; `form-control` follows the base (UIFormElement, UITextElement, UIToggleElement). Derived, so a new component is judged by its manifest. */
const NATIVE_SELECTOR = 'input, select, textarea, button';
const LAYOUT_TAGS = new Set(list.filter((c) => layoutOnly(c.kinds)).map((c) => c.tag)); // from each manifest's kinds
/** The native elements a kit component makes, the named exceptions to D22: ui-button's hidden submit, and ui-upload's created, hidden file input (D57). Each sits directly in its component. */
const MADE_NATIVE = [{ tag: 'button', type: 'submit', in: 'ui-button', created: false }, { tag: 'input', type: 'file', in: 'ui-upload', created: true }];
/** Whether a native element found inside a ui-* element is one of MADE_NATIVE: { tag, created, type, hidden, directIn }. */
const madeNative = (x) => MADE_NATIVE.some((m) => x.tag === m.tag && x.type === m.type && x.hidden && x.directIn === m.in && (!m.created || x.created));
/** The faults among the native elements found inside ui-* elements (each { tag, created, type, hidden, directIn, chain }, chain the ui-* tags above it, outermost first):
 *  inControl, a page's native control (not a button) in a kit element that is not layout-only; strays, any native element that is neither a page's in layout-only elements only nor one of MADE_NATIVE. */
function nativeFaults(nativeEls, layoutTags) {
  const inControl = nativeEls.filter((x) => !madeNative(x) && x.tag !== 'button' && x.chain.some((t) => !layoutTags.has(t))).map((x) => `${x.tag} in ${x.chain.join(' > ')}`);
  const strays = nativeEls.filter((x) => !((!x.created && x.chain.every((t) => layoutTags.has(t))) || madeNative(x))).map((x) => `${x.tag}${x.created ? ' (made by a component)' : ''}${x.type ? `[type=${x.type}]` : ''}${x.hidden ? ' (hidden)' : ''} in ${x.chain.join(' > ')}`);
  return { inControl, strays };
}
// The native-element rule (nativeFaults) on fixtures: each named exception passes, and a native control just off it fails.
{
  const layout = new Set(['ui-field']);
  const el = (o) => ({ tag: 'input', created: true, type: 'file', hidden: true, directIn: 'ui-upload', chain: ['ui-upload'], ...o });
  const cases = [
    ['ui-upload\'s created, hidden file input', el({}), false],
    ['ui-button\'s hidden submit', el({ tag: 'button', type: 'submit', directIn: 'ui-button', chain: ['ui-button'] }), false],
    ['a page\'s input in a ui-field', el({ created: false, type: null, hidden: false, directIn: 'ui-field', chain: ['ui-field'] }), false],
    ['a created text input in ui-upload', el({ type: 'text' }), true],
    ['a created file input that is drawn', el({ hidden: false }), true],
    ['a created file input in another component', el({ directIn: 'ui-input', chain: ['ui-input'] }), true],
    ['a created file input in a wrapper inside ui-upload', el({ directIn: 'span', chain: ['ui-upload'] }), true],
    ['an author\'s hidden file input in ui-upload', el({ created: false }), true],
  ];
  const wrong = cases.filter(([, x, bad]) => { const f = nativeFaults([x], layout); return (f.inControl.length + f.strays.length > 0) !== bad || (bad && !f.strays.length); }).map(([what, , bad]) => `${what}: ${bad ? 'passed' : 'failed'}`);
  check(!wrong.length, `kit: the native-element rule allows ui-button's hidden submit and ui-upload's hidden file input by name, and fails on any other (${cases.length} fixtures)`, wrong.join('; '));
}
/** The role each text control exposes, on its text part. */
const TEXT_ROLES = { 'ui-input': 'textbox', 'ui-number': 'spinbutton', 'ui-textarea': 'textbox', 'ui-slider': 'slider', 'ui-select': 'combobox' };
/** What a page's ui-input, ui-number, ui-textarea, ui-slider and ui-select elements expose as an accessible tree, and the native controls inside any ui-* element (a text control's role is on its text part; a slider and a select are their own role, read from their internals).
 *  One not on screen (a hidden tab, a hidden box) is copied into view and read there: ariaSnapshot() is empty for what is not rendered.
 *  For the slider and the select, Chromium (a CDP session passed as `cdp`) reads the browser's real accessibility tree: role, name, and not ignored. Firefox and WebKit have no CDP, so there the element is read instead: its internals role, no role attribute over it, no aria-hidden on it or above it, and a name by the accname order (aria-labelledby text, then aria-label, then label text). A name that comes only from `title` is refused in every engine. */
async function inputsOf(page, cdp = null) {
  const tags = Object.keys(TEXT_ROLES);
  const found = await page.evaluate(({ tags, NATIVE_SELECTOR }) => {
    const boxes = [...document.querySelectorAll(tags.join(', '))];
    document.getElementById('probe-host')?.remove();
    const host = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'probe-host' }));
    host.style.cssText = 'position:fixed;left:0;top:0;width:300px;font-size:14px';
    let copies = 0;
    const hiddenFromAt = [];
    boxes.forEach((box, i) => {
      const visible = box.checkVisibility({ visibilityProperty: true });
      if (visible && box.closest('[aria-hidden="true"]')) hiddenFromAt.push(i);
      const shown = visible && !box.closest('[aria-hidden="true"]');
      if (shown) { box.setAttribute('data-probe', String(i)); return; }
      const copy = box.cloneNode(true);
      copy.removeAttribute('id'); copy.removeAttribute('hidden'); copy.setAttribute('data-probe', String(i));
      host.appendChild(copy); copies++;
    });
    // Every ui-* element, and every native interactive element that sits inside one, with the ui-* elements above it (outermost first).
    // What those are is judged outside the page, against the registry.
    const ui = [...document.querySelectorAll('*')].filter((el) => el.localName.startsWith('ui-') && !el.closest('#probe-host')).length;
    const nativeEls = [...document.querySelectorAll(NATIVE_SELECTOR)].filter((el) => !el.closest('#probe-host')).map((el) => {
      const chain = []; for (let up = el.parentElement; up; up = up.parentElement) if (up.localName.startsWith('ui-')) chain.unshift(up.localName);
      return { tag: el.localName, created: el.hasAttribute('data-created'), type: el.getAttribute('type'), hidden: el.hidden && !el.checkVisibility(), directIn: el.parentElement?.localName ?? null, chain };
    }).filter((x) => x.chain.length);
    return { n: boxes.length, copies, ui, nativeEls, hiddenFromAt };
  }, { tags, NATIVE_SELECTOR });
  await page.waitForTimeout(100);
  const problems = [];
  for (let i = 0; i < found.n; i++) {
    const locator = page.locator(`[data-probe="${i}"]`).first();
    const tag = await locator.evaluate((el) => el.localName), role = TEXT_ROLES[tag];
    if (role === 'slider' || role === 'combobox') {
      // The slider and the select are their own role, set through ElementInternals; Playwright's accessibility snapshot reads only attributes and tags, so it shows nothing for them.
      // Chromium: read the real tree. Elsewhere: read the element.
      const own = await locator.evaluate((el) => {
        const text = (node) => (node?.textContent ?? '').trim();
        const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)).filter(Boolean);
        const name = (ids.length ? ids.map(text).join(' ').trim() : '') || (el.getAttribute('aria-label') ?? '').trim() || [...(el.labels ?? [])].map(text).join(' ').trim();
        return { role: el.internals?.role ?? null, override: el.getAttribute('role'), name, title: el.getAttribute('title') };
      });
      const faults = [];
      if (cdp) {
        const { result } = await cdp.send('Runtime.evaluate', { expression: `document.querySelector('[data-probe="${i}"]')` });
        const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
        const node = nodes?.[0];
        if (!node || node.ignored || node.role?.value !== role) faults.push(`the browser's tree says ${node?.ignored ? 'ignored' : JSON.stringify(node?.role?.value ?? null)}, not ${role}`);
        else if (!String(node.name?.value ?? '').trim()) faults.push('the browser gives it no name');
      }
      // The browser may name a control from its title attribute, which is a tooltip and not a label. The name must come from aria-labelledby, aria-label or a label (read from the element in every engine).
      if (!own.name) faults.push(`no name from aria-labelledby, aria-label or label text${own.title ? ` (title ${JSON.stringify(own.title)} does not count)` : ''}`);
      if (!cdp) {
        if (own.role !== role) faults.push(`role ${JSON.stringify(own.role)}`);
        if (own.override !== null && own.override !== role) faults.push(`a role attribute ${JSON.stringify(own.override)} overrides it`);
      }
      if (found.hiddenFromAt.includes(i)) faults.push('aria-hidden on it or above it');
      if (faults.length) problems.push(`${tag} ${i}: ${faults.join(', ')}`);
      continue;
    }
    const snapshot = (await locator.ariaSnapshot()).trim();
    // An affix, a key hint or a nested button shows as text or a button beside it; the box must hold exactly one control of its role, and it must be named.
    const boxes = snapshot.split('\n').filter((line) => new RegExp(`^- ${role}\\b`).test(line));
    if (boxes.length !== 1 || !new RegExp(`^- ${role} "[^"]+"(?::.*)?$`).test(boxes[0])) problems.push(`${tag} ${i}: ${JSON.stringify(snapshot)}`);
  }
  await page.evaluate(() => { document.getElementById('probe-host')?.remove(); document.querySelectorAll('[data-probe]').forEach((b) => b.removeAttribute('data-probe')); });
  // A native control a page wrote may sit in layout-only kit elements; in any other it is a fault (D22). A part a component made carries data-created (kit/core/element.js): the native things it may make are MADE_NATIVE, by name.
  const { inControl, strays } = nativeFaults(found.nativeEls, LAYOUT_TAGS);
  delete found.nativeEls;
  return { ...found, problems, inControl, strays };
}

/** Three frames: a page that measures in requestAnimationFrame has finished. */
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
/** A real drag along a slider, with the mouse: press at one share of its width, move through the middle, release at the other. Throws when it is missing or off screen; the button is let up either way. */
async function dragAlong(page, selector, from, to) {
  const el = page.locator(selector).first();
  await el.scrollIntoViewIfNeeded({ timeout: 3000 });
  const box = await el.boundingBox();
  if (!box) throw new Error(`${selector} has no box`);
  const y = box.y + box.height / 2, x = (share) => box.x + box.width * share;
  let down = false;
  try {
    await page.mouse.move(x(from), y);
    await page.mouse.down(); down = true;
    await page.mouse.move(x((from + to) / 2), y, { steps: 3 });
    await page.mouse.move(x(to), y, { steps: 3 });
  } finally { if (down) await page.mouse.up(); }
}
/** The longest a browser's kit suite may take, in ms. See scripts/CONTEXT.md for how it was picked. */
// The kit part's bounds catch a hang, not a slow suite: the suite grows with every component and a machine may be slow. The rule, its numbers and its fixtures are in scripts/check/suite-bound.mjs.
const SUITE_SCALE = machineScale();
// The kit suite runs in SUITE_SHARDS pages per engine, each its own context, each a contiguous run of kit/test/suite.js's FILES (`?only=`), so the merged results are in the unsplit order. The default is a third of the cores the process may use (a container's quota, not the host's count)
// (the three engines run at once), 1 to 3; SUITE_SHARDS=1 runs the one page of before. A --only run is never split.
const SUITE_SHARDS = Math.max(1, Math.min(8, Number(process.env.SUITE_SHARDS) || Math.min(3, Math.floor(availableParallelism() / 3))));
const suiteFiles = async () => { const text = await read('kit/test/suite.js'); return [...text.slice(text.indexOf('export const FILES = ['), text.indexOf('];', text.indexOf('export const FILES = [')) ).matchAll(/'([^']+)'/g)].map((m) => m[1]); };
/** The longest the demo and the jig may take together on one engine, in ms. */
const PAGES_BOUND_MS = 180000 * SUITE_SCALE; // every bound that catches a hang grows with the machine's smallness (suite-bound.mjs)
const first = (e) => String(e?.message ?? e).split('\n')[0];
const TIMED_OUT = Symbol('timed out');
/** Races work against a timer on this side: a page that hangs never answers Playwright, so no call on it can be trusted to return. The work is left running and its late failure is ignored.
 *  Resolves to undefined when the work finished, TIMED_OUT when the bound fired, or { error } when any call inside the work rejected (a goto that timed out, a page that closed): no rejection escapes, so the caller can fail the one engine and go on. */
const bounded = async (work, ms) => {
  let timer;
  try { return await Promise.race([work.then(() => undefined, (error) => ({ error })), new Promise((r) => { timer = setTimeout(() => r(TIMED_OUT), ms); })]); }
  finally { clearTimeout(timer); work.catch(() => {}); }
};
/** Trusted input for a test page: synthetic events are not trusted and some engines ignore them. Steps: {type}, {press}, {keydown|keyup: key}, {down|move|up|click: [x, y]}, {release: true}, {wheel: [dx, dy]} (where the mouse is).
 *  {keydown} holds a key (a Playwright key name: 'Shift', 'Space') until its {keyup}. A test that fails between a down and its up leaves the button or the key pressed (WebKit then fails the next pointer test too):
 *  the step {release: true} lets up the button and every key still held, and the suite sends it before each test. */
const exposeDrive = async (page, env = null) => {
  let held = false;
  const keys = new Set();
  // WebKit's test mouse has landed far off its coordinates while the session was locked (docs/STATE.md, Not verified), and three full checks were red on its pointer lines with the cause unseen (L-257).
  // With `env` (the engine's pointer record, see pointerEnv) every pointer step is followed by a read of where the page saw the mouse: the page keeps the last mouse event's position in window.__pointer.
  // A landing off by more than a pixel is sent again, up to three times, 100ms apart, and counted in env.resent; one that still lands off is recorded in env.faults. Nothing is thrown: the test then passes or fails on its own,
  // and a failed line of the engine says in its detail what the record holds (pointerNote), so a pointer line red by the environment is told from one red by the kit.
  if (env) await page.addInitScript(() => { const p = window.__pointer = [NaN, NaN]; for (const t of ['mousemove', 'mousedown', 'mouseup']) window.addEventListener(t, (e) => { p[0] = e.clientX; p[1] = e.clientY; }, true); });
  let dragFramed = false; // a drag that began over a frame: the frame holds the mouse until its up, so a step after it (even one over the page's <html>) is not read either
  const moveTo = async (xy, ending = false, opening = false) => {
    await page.mouse.move(...xy);
    if (!env) return;
    if (dragFramed) { env.framed++; if (ending) dragFramed = false; return; }
    // The page's own mouse listener sees nothing of an event that lands in an iframe (each frame has its window): a step over a frame is counted as not read, never as a miss.
    const framed = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'IFRAME', xy).catch(() => undefined);
    if (framed === undefined) return;
    if (framed) { env.framed++; if (opening) dragFramed = true; return; }
    env.checked++;
    let saw = null;
    for (let i = 0; i < 4; i++) {
      saw = await page.evaluate(() => window.__pointer?.slice() ?? null).catch(() => undefined);
      if (saw === undefined) return; // the page is gone or navigating: nothing to read
      if (saw && Math.abs(saw[0] - xy[0]) <= 1 && Math.abs(saw[1] - xy[1]) <= 1) { if (i) env.resent++; return; }
      if (i < 3) { await new Promise((r) => setTimeout(r, 100)); await page.mouse.move(...xy); }
    }
    env.faults.push({ at: Date.now() - env.start, sent: xy, saw, locked: env.lockedNow() });
  };
  await page.exposeFunction('drive', async (steps) => {
    for (const s of steps) {
      if ('release' in s) { if (held) { held = false; await page.mouse.up(); } dragFramed = false; for (const k of [...keys].reverse()) { keys.delete(k); await page.keyboard.up(k); } continue; }
      if ('keydown' in s) { await page.keyboard.down(s.keydown); keys.add(s.keydown); }
      else if ('keyup' in s) { await page.keyboard.up(s.keyup); keys.delete(s.keyup); }
      else if ('type' in s) await page.keyboard.type(s.type);
      else if ('press' in s) await page.keyboard.press(s.press);
      else if ('down' in s) { await moveTo(s.down, false, true); await page.mouse.down(); held = true; }
      else if ('move' in s) await moveTo(s.move);
      else if ('wheel' in s) await page.mouse.wheel(...s.wheel);
      else if ('up' in s) { await moveTo(s.up, true); await page.mouse.up(); held = false; dragFramed = false; }
      else if ('click' in s) { await moveTo(s.click); await page.mouse.down(); await page.mouse.up(); }
      else throw new Error(`drive: unknown step ${JSON.stringify(s)}`);
    }
  });
};
/** The record of one engine's pointer: how many steps were read back, how many were sent again, the ones that never landed, and whether the macOS session was locked during the run
 *  (read when asked, and every 2s). Only WebKit keeps one: it is the engine whose test mouse the session's state reaches. `screenLocked` reads the session's plist (below). */
const pointerEnv = (readLock) => {
  const env = { start: Date.now(), checked: 0, framed: 0, resent: 0, faults: [], lockedAtMs: null, timer: null, lockedNow: () => { const l = readLock(); if (l && env.lockedAtMs === null) env.lockedAtMs = Date.now() - env.start; return l; } };
  env.timer = setInterval(() => { env.lockedNow(); }, 2000); env.timer.unref();
  return env;
};
/** What a failed WebKit line says about its pointer, added to its detail: whether the test mouse landed where it was sent and whether the session locked during the run. Said even when clean, so a failure with
 *  a clean record reads as the kit's or the test's, not the environment's. */
const pointerNote = (env) => {
  if (!env) return '';
  const locked = env.lockedNow(), at = (ms) => `${(ms / 1000).toFixed(0)}s`;
  const lock = env.lockedAtMs === null ? 'the macOS session stayed unlocked' : `the macOS session was locked ${locked ? 'and still is' : 'during the run'} (first seen ${at(env.lockedAtMs)} in): the pointer lines of this run are not trustworthy, unlock the screen and run the check again`;
  const f = env.faults[0];
  return ` [the test mouse, read back after each step: ${env.checked} steps${env.framed ? ` (${env.framed} over a frame, not read)` : ''}, ${env.resent} sent again, ${env.faults.length} never landed${f ? ` (first at ${at(f.at)}: sent ${f.sent.map(Math.round)}, the page saw ${f.saw ? f.saw.map(Math.round) : 'none'})` : ''}; ${lock}]`;
};
/** The longest the page of the reach lines may take to load, and the longest one component's measuring may take, in ms. There is no bound on the whole part: a new component adds time, not a limit. */
// Components whose keymap rows cannot run with no stylesheet, each with the reason (L-283, README "headless"); none is skipped silently: the line is not printed for these.
const HEADLESS_EXCEPTIONS = {
  'ui-list': 'it scrolls: its rows move the scroll position, and the list is a scroller only because list.css gives it overflow and a bounded box; with no stylesheet it is as tall as its content, nothing overflows and no key can scroll it',
};
const REACH_BOUND_MS = 20000 * SUITE_SCALE;
/** What a reach case sets on a name, chosen by the name's suffix, first match wins. A radius takes 7px, not 3px: the nested radius is 3px at every size, so 3px would change nothing. */
// A step's sentinel is 13px, not 3px: a popup's width rounds up to whole steps, and 3px (or 7px) shares a multiple with the 30px default near a popover's width (240, 210), so content just under one (Inter at 14px) laid out the same under both (L-410).
const sentinel = (n) => (/-radius$/.test(n) ? '7px' : /-corner-shape$/.test(n) ? 'bevel' : /-scrollbar-width$/.test(n) ? 'thin' : /-focus-ring$/.test(n) ? '3px dotted rgb(1, 2, 3)' : /-(bg|fg|color|fill)$/.test(n) ? 'rgb(1, 2, 3)' : /-opacity$/.test(n) ? '0.5' : /-font-weight$/.test(n) ? '900' : /-font-style$/.test(n) ? 'italic' : /-text-transform$/.test(n) ? 'lowercase' : /-duration$/.test(n) ? '0.5s' : /-easing$/.test(n) ? 'linear' : /-font$/.test(n) ? 'serif' : /-shadow$/.test(n) ? '0px 0px 0px 3px rgb(1, 2, 3)' : /-filter$/.test(n) ? 'blur(3px)' : /-step$/.test(n) ? '13px' : /-rim$/.test(n) ? 'linear-gradient(rgb(1, 2, 3), rgb(1, 2, 3)) border-box,' : '3px');
/** Closes a browser in at most 10s. A close that does not return is left behind: the check ends with process.exit, and Playwright ends the browsers it launched then. */
/** The routes every context of the check shares: Google Fonts' stylesheet is answered empty and noted (tokens/fonts.css), its font files refused, and the icon CDN answered with one glyph, so the check stays off the network. */
const routeOffline = async (context, fontsAsked, iconAsked) => {
  await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.googleapis\.com\//i, (r) => { fontsAsked.push(r.request().url()); return r.fulfill({ contentType: 'text/css', body: '' }); });
  await context.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.gstatic\.com\//i, (r) => r.abort());
  // ui-icon loads icons from a CDN at run time. The check stays off the network: it answers each such request itself and notes what was asked.
  await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => { iconAsked(r.request().url()); return r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M0,0H256V256H0Z"/></svg>' }); });
};
const closeBrowser = async (browser) => {
  let timer;
  await Promise.race([browser.close().catch(() => {}), new Promise((r) => { timer = setTimeout(r, 10000); })]);
  clearTimeout(timer);
};

/** The kit rules that paint a rim: those whose background layers a `--_…-rim` over a ground. { file, selector, plain, drops }: `plain` the selector with no pseudo-element or state a resting element lacks, `drops` the same sheet's selectors that set a background with no rim. */
const RIM_RULES = [];
for (const dir of ['components', 'patterns', 'blocks', 'shells']) for (const e of (await readdir(at(`kit/${dir}`), { recursive: true })).filter((f) => f.endsWith('.css')).sort()) {
  const file = `kit/${dir}/${e.split('\\').join('/')}`, rules = cssRules(stripCss(await read(file))).filter((r) => r.selector);
  const grounds = rules.flatMap((r) => r.decls.filter(([k]) => k === 'background').map(([, v]) => ({ selector: r.selector, rim: /var\(\s*--_[\w-]+-rim\s*,\s*\)/.test(v) })));
  const drops = grounds.filter((g) => !g.rim && !/::/.test(g.selector)).map((g) => g.selector);
  for (const g of grounds) if (g.rim) RIM_RULES.push({ file, selector: g.selector, plain: g.selector.replace(/\[open\]|:popover-open/g, ''), drops });
}
/** Markup for the rim rules no example reaches. */
const RIM_MARKUP = [...['', ' size="sm"'].flatMap((s) => ['', ' variant="primary"'].map((v) => `<ui-button${s}${v}>A</ui-button>`)), '<ui-card level="dialog"></ui-card>'];

const partial = !!onlyArg;
let only = null, onlyFiles = [];
if (partial) {
  const files = (await readdir(at('kit/test'))).filter((f) => f.endsWith('.test.js')).map((f) => f.slice(0, -'.test.js'.length));
  const keys = [...elementsFrom(layerData).filter((e) => e.layer !== 'components').map((e) => e.key), ...patternItemsFrom(layerData.patterns).map((r) => r.key)];
  const unknown = onlyArg.filter((n) => !files.includes(n) && !list.some((c) => c.id === n) && !keys.includes(n) && n !== 'pages' && n !== 'site');
  if (!onlyArg.length || unknown.length) { console.log(`--only ${onlyArg.join(',')}: ${onlyArg.length ? `unknown ${unknown.join(', ')}` : 'names nothing'}. A name is a component id (kit/components/registry.ts), a block's, shell's or private component's tag, pattern-<id>, a file kit/test/<name>.test.js, pages (the demo and the jig), or site.`); process.exit(2); }
  only = new Set(onlyArg);
  onlyFiles = onlyArg.filter((n) => files.includes(n));
}
/** Whether a partial run names this item: a component by its id, anything else by its key (a tag, pattern-<id>); a private component also when its owner's tag is named. */
const named = (x) => !only || (x.layer === 'components' ? only.has(x.id) : only.has(x.key) || (x.layer === 'private' && only.has(`${x.owner.split('/')[0].slice(0, -1)}-${x.owner.split('/')[1]}`)));
const layerEls = elementsFrom(layerData), layerPatterns = patternItemsFrom(layerData.patterns);
/** Each tag's define file, from the root: what a frame imports for a tag in an example. */
const defineOf = Object.fromEntries(layerEls.map((e) => [e.tag, e.define]));
{
  // The dev server's kit and the lines that report it, with no browser (scripts/test/serve.test.mjs).
  const t = spawnSync(process.execPath, ['--test', '--test-force-exit', '--test-reporter=tap', at('scripts/test/serve.test.mjs')], { encoding: 'utf8', timeout: 120000 });
  const passed = /^# pass (\d+)/m.exec(t.stdout)?.[1] ?? '0';
  check(t.status === 0 && passed !== '0', `serve: the test kit and the jig bundle are built once and again after a source changes, a test kit that does not build is printed, and a throw on a suite page is one line with its text (${passed} Node tests)`, `node --test scripts/test/serve.test.mjs: ${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert/.test(l)).slice(0, 6).join(' | ')}`);
}
if (!process.argv.includes('--static')) {
  section(partial ? 'browser (partial: --only)' : 'browser');
  let pw;
  for (const from of ['playwright', '/opt/npm-tools/node_modules/playwright/index.js']) { try { pw = await import(from); break; } catch { /* next */ } }
  const engines = pw?.default ?? pw;
  if (!engines) { console.log('cannot run the browser checks: Playwright is not installed (npm install, then npx playwright install)'); process.exit(fails.length ? 1 : 2); }
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  {
    const kit = await testKitAnswer(base);
    check(kit.ok, 'serve: the test kit /kit/test/kit.iife.js, which the suite\'s parser and touch pages load, builds', kit.detail);
  }
  // The server's root is the site, generated from the source at each request (scripts/serve.mjs): the same text the build writes.
  {
    const root = await fetch(`${base}/`).then(async (r) => ({ status: r.status, type: r.headers.get('content-type') ?? '', body: await r.text() })).catch((error) => ({ status: 0, type: '', body: String(error) }));
    // The one difference by design (L-056, D71): the built file carries ICONS_REGISTERED, the page it publishes may fetch no icon; the dev server's site does not, so it loads a missing icon.
    const built = ((await diskFs.read('site/dist/site.html')) ?? '').replace(`\n${ICONS_REGISTERED}`, '');
    check(root.status === 200 && /^text\/html/.test(root.type) && root.body === built, 'serve: the root answers with the site, generated from the source (the build\'s file less its registered-icons line)',
      root.status !== 200 ? `GET / answered ${root.status}: ${root.body.slice(0, 300)}` : root.body === built ? `its content type is "${root.type}"` : 'GET / differs from site/dist/site.html less its registered-icons line: freshPage() in scripts/serve.mjs no longer calls what the build calls');
  }
  // `npm run serve` (live) answers the built demo and jig from the source at each request, as the build would write them (D63); check's own server reads what its build wrote. A fixture's generator shows which answers.
  {
    const get = (b, path) => fetch(`${b}${path}`).then(async (r) => ({ status: r.status, body: await r.text() })).catch((error) => ({ status: 0, body: String(error) }));
    const liveBad = [];
    const live = await serve(0, { live: true }), liveBase = `http://127.0.0.1:${live.address().port}`;
    for (const path of Object.keys(LIVE)) { const got = await get(liveBase, path), want = ((await diskFs.read(path.slice(1))) ?? '').replace(`\n${ICONS_REGISTERED}`, ''); if (got.status !== 200 || got.body !== want) liveBad.push(`the live server's ${path} (${got.status}) is not what the build wrote${got.status !== 200 ? `: ${got.body.slice(0, 200)}` : ''}`); }
    live.close();
    const fake = (fn) => Promise.resolve(`made by ${fn}`);
    const liveFix = await serve(0, { live: true, fresh: fake }), plainFix = await serve(0, { fresh: fake });
    for (const [path, fn] of Object.entries(LIVE)) {
      if ((await get(`http://127.0.0.1:${liveFix.address().port}`, path)).body !== `made by ${fn}`) liveBad.push(`a live server with a fixture generator does not answer ${path} from it`);
      if ((await get(`http://127.0.0.1:${plainFix.address().port}`, path)).body === `made by ${fn}`) liveBad.push(`check's server answers ${path} from a generator, not from its build`);
    }
    if ((await get(`http://127.0.0.1:${plainFix.address().port}`, '/')).body !== 'made by siteHtml') liveBad.push('the root is not generated at each request');
    liveFix.close(); plainFix.close();
    check(!liveBad.length, `serve: run as npm run serve, ${Object.keys(LIVE).join(' and ')} answer from the source at each request, as the build writes them; check's server reads its build; fixtures`, liveBad.join('; '));
  }
  // WebKit's test mouse lands far off its coordinates while the macOS session is locked, and its suite then hangs (docs/STATE.md, Not verified):
  // the lock is read from the session's own record and that engine fails at once, saying why, instead of a timeout that names a test.
  const screenLocked = (plist) => /<key>CGSSessionScreenIsLocked<\/key>\s*<true\/>/.test(plist);
  check(screenLocked('<key>CGSSessionScreenIsLocked</key>\n\t\t\t<true/>') && !screenLocked('<key>CGSSessionScreenIsLocked</key>\n\t\t\t<false/>') && !screenLocked('<key>CGSSessionOnConsoleKey</key>\n\t\t\t<true/>'),
    'browser: the locked-screen reading tells a locked session from an unlocked one and from another true key (fixtures)', 'screenLocked() in scripts/check/browser.mjs misreads its fixtures');
  // The pointer's read-back (exposeDrive, L-257), on a stand-in page whose mouse lands where a script says: a landing off is sent again and counted, one that never lands is a fault, a lock is said, a clean run says it was clean.
  {
    const run = async (landings, steps, lockReads = [false], framed = false) => {
      let sentCount = 0, drive = null;
      const page = { addInitScript: async () => {}, exposeFunction: async (n, f) => { drive = f; }, mouse: { move: async () => { sentCount++; }, down: async () => {}, up: async () => {} }, evaluate: async (fn, arg) => (arg ? (Array.isArray(framed) ? framed.shift() : framed) : landings.length > 1 ? landings.shift() : landings[0]) };
      const reads = [...lockReads], env = pointerEnv(() => reads.shift() ?? reads.at(-1) ?? false); clearInterval(env.timer);
      await exposeDrive(page, env);
      await drive(steps);
      return { env, sentCount, note: pointerNote(env) };
    };
    const right = await run([[10, 20]], [{ move: [10, 20] }]);
    const late = await run([[0, 0], [0, 0], [10.4, 19.6]], [{ click: [10, 20] }]);
    const lost = await run([[300, 300]], [{ down: [10, 20] }, { up: [10, 20] }]);
    const gone = await run([undefined], [{ move: [10, 20] }]);
    const locked = await run([[10, 20]], [{ move: [10, 20] }], [true]);
    const over = await run([[300, 300]], [{ down: [10, 20] }, { move: [30, 40] }, { up: [30, 40] }], [false], true);
    // a drag that starts over a frame and ends over the page's <html>: the move and the up are the frame's, so framed, not never-landed; the next drag is read again
    const dragOut = await run([[300, 300]], [{ down: [10, 20] }, { move: [30, 40] }, { up: [30, 40] }, { click: [5, 5] }], [false], [true, false, false, false]);
    // a drag over a frame ended by `release` (no up step): the clicks after it are read again, not counted as the frame's
    const rel = await run([[300, 300]], [{ down: [10, 20] }, { release: true }, { click: [5, 5] }, { click: [6, 6] }, { click: [7, 7] }], [false], [true, false, false, false]);
    const none = await exposeDrive({ addInitScript: async () => { throw new Error('read back without a record'); }, exposeFunction: async () => {}, mouse: {} }, null).then(() => true, () => false);
    check(right.env.checked === 1 && right.env.resent === 0 && !right.env.faults.length && right.sentCount === 1 && /1 steps, 0 sent again, 0 never landed/.test(right.note) && /stayed unlocked/.test(right.note)
      && late.env.resent === 1 && !late.env.faults.length && late.sentCount === 3 && lost.env.faults.length === 2 && lost.env.checked === 2 && /2 never landed \(first at \ds: sent 10,20, the page saw 300,300\)/.test(lost.note) && lost.sentCount === 8
      && gone.env.checked === 1 && !gone.env.faults.length && gone.sentCount === 1
      && over.env.framed === 3 && over.env.checked === 0 && !over.env.faults.length && over.sentCount === 3 && /3 over a frame, not read/.test(over.note)
      && dragOut.env.framed === 3 && dragOut.env.checked === 1 && dragOut.env.faults.length === 1
      && rel.env.framed === 1 && rel.env.checked === 3 && rel.env.faults.length === 3 &&
      locked.env.lockedAtMs !== null && /locked .*unlock the screen and run the check again/.test(locked.note) && none,
      'browser: the pointer read-back sends a mouse that landed off again and counts it, records one that never lands, reads nothing of a page that is gone or of a step over a frame, and says in a failed line whether the session locked (fixtures)',
      `right ${JSON.stringify([right.env.checked, right.env.resent, right.env.faults.length, right.sentCount])}, late ${JSON.stringify([late.env.resent, late.env.faults.length, late.sentCount])}, lost ${JSON.stringify([lost.env.faults.length, lost.env.checked, lost.sentCount, lost.note])}, gone ${JSON.stringify([gone.env.checked, gone.sentCount])}, locked ${locked.note}: exposeDrive and pointerNote in scripts/check/browser.mjs misread their fixtures`);
  }
  const readLock = () => process.platform === 'darwin' && screenLocked(spawnSync('ioreg', ['-n', 'Root', '-d1', '-a'], { encoding: 'utf8' }).stdout ?? '');
  const locked = readLock();
  // `--webkit-owed` (stack.mjs done and test pass it): only while the session is read as locked is WebKit a `skip` line, and the other engines decide the exit; unlocked, the flag changes nothing.
  const webkitOwed = process.argv.includes(OWED_FLAG);
  let ran = 0;
  // The three engines run at once (each in its own browser and context, one server): what an engine prints is held and printed together, in engine order, when all have ended, so no two engines' lines mix.
  // An engine's own `console` and `report` below shadow the global ones; `fails` is shared.
  const sink = (lines) => ({ log: (...a) => lines.push(a.map((x) => (typeof x === 'string' ? x : inspect(x))).join(' ')) });
  const outputs = {};
  const runEngine = async (name) => {
    const lines = outputs[name] = [], console = sink(lines), report = (ok, what, detail = '') => { console.log(checkLine(ok, what, detail)); if (!ok) fails.push(what); };
    const engineStart = Date.now();
    const env = name === 'webkit' ? pointerEnv(readLock) : null; // L-257: where the test mouse landed and whether the session locked mid-run, said in a failed WebKit line's detail
    if (name === 'webkit' && locked && webkitOwed) { console.log(owedLine()); notRun.push(name); return; }
    if (name === 'webkit' && locked) { report(false, 'webkit: the screen is unlocked, so its test mouse lands where it is sent', 'the macOS session is locked (CGSSessionScreenIsLocked): WebKit was not run. Unlock the screen and run the check again'); return; }
    // A part that timed out is left running on a closed browser: once it is abandoned its late lines are dropped, so they cannot read as failures of their own.
    let abandoned = false;
    // The checks after the suite beat with each line they print (D244): their bound is the quiet since the last (suite-bound.mjs), so a loaded machine's slow tail passes and a call that never returns does not.
    let tailBeat = null, tailQuiet = 0;
    const tailStep = () => { if (tailBeat === null) return; const t = Date.now(); tailQuiet = Math.max(tailQuiet, t - tailBeat); tailBeat = t; };
    const check = (...args) => { tailStep(); if (!abandoned) report(...args); };
    let browser;
    try { browser = await launchShared(name, engines); } catch { console.log(skipLine(name, 'not installed')); notRun.push(name); return; }
    ran++;
    const context = await browser.newContext();
    const fontsAsked = [];
    let iconsAsked = [];
    await routeOffline(context, fontsAsked, (u) => iconsAsked.push(u));

    // the kit's own suite
    let page = await context.newPage();
    let errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // Trusted input for the suite: synthetic events are not trusted and some engines ignore them. Steps: {type}, {press}, {keydown|keyup: key}, {down|move|up|click: [x, y]}, {release: true}.
    // A test that fails between a down and its up leaves the button or a key pressed (WebKit then fails the next pointer test too): the step {release: true} lets up the button and every held key, and the suite sends it before each test.
    await page.exposeFunction('fontsAsked', () => fontsAsked.slice());
    await exposeDrive(page, env);
    // The suite has a bound (scripts/check/suite-bound.mjs). A page that hangs never answers Playwright, so the bound is a timer on this side: when it fires the engine fails, its browser is closed and the next engine runs.
    // Everything on the suite page (goto, the wait, every evaluate) is inside kitPart, which is raced against the bound below. goto has no timeout of its own: a page that hangs before load must be reported as a timeout, not as a finished suite.
    // For the timeout's message and the `time` line: when the suite page finished, and how often it loaded (a second load is a test that navigated it, a form submit for instance, and the suite then starts over).
    // The suite page, or SUITE_SHARDS of them. The first shard is `page`, which the checks after the suite use; the others have a context each, are closed when the suite ends, and are watched by the stall bound one apiece.
    const shardList = partial ? [null] : shardsOf(await suiteFiles(), SUITE_SHARDS);
    const kitStart = Date.now(); let suiteMs = null, loads = 0, maxGap = 0;
    const ownBrowsers = [], shardMs = [], beats = shardList.map(() => Date.now()), started = shardList.map(() => false), shardDone = shardList.map(() => false), shardPages = [page];
    // The gap between two test starts on one page, for the stall bound; the first start of a page follows its load and imports, so it is no gap.
    const beatOf = (i) => () => { const t = Date.now(); if (started[i]) maxGap = Math.max(maxGap, t - beats[i]); started[i] = true; beats[i] = t; };
    await page.exposeFunction('suiteBeat', beatOf(0));
    page.on('load', () => { loads++; });
    // Each page's `given` (the files of its query) against what it says it imported: a file the page passed over is in no result, so no test line of its own could say so.
    const ranBad = [], suiteSeconds = {};
    const suiteOn = async (pg, query, given) => { await gotoOrFail(pg, `${base}/kit/test/${query}`); const h = await pg.waitForFunction(() => window.results, null, { timeout: 0 }); const r = await h.jsonValue(); ranBad.push(...ranProblems(given, await pg.evaluate(() => window.suiteRan))); Object.assign(suiteSeconds, await pg.evaluate(() => window.suiteSeconds)); return r; };
    const shardTags = new Set(); // the tags a later shard defined, which the first page imports before its manifests are read against the live classes
    const kitPart = (async () => {
    const results = await (async () => {
      if (shardList.length === 1) return suiteOn(page, partial ? `?only=${onlyFiles.join(',')}` : '', partial ? onlyFiles : shardList[0]).finally(() => { shardDone[0] = true; });
      const runs = shardList.map(async (files, i) => {
        let pg = page;
        if (i > 0) {
          // A browser of its own, not a context of the first: pages of one Firefox share a mouse-drag session, and a drag in one loses another's (seen in two of three full runs).
          const own = await engines[name].launch();
          ownBrowsers.push(own);
          const ctx = await own.newContext();
          const asked = [];
          await routeOffline(ctx, asked, () => {});
          pg = await ctx.newPage();
          shardPages[i] = pg;
          pg.on('pageerror', (e) => errors.push(e.message));
          await pg.exposeFunction('fontsAsked', () => asked.slice());
          await exposeDrive(pg, env);
          pg.on('load', () => { loads++; });
          await pg.exposeFunction('suiteBeat', beatOf(i));
        }
        try { return await suiteOn(pg, `?only=${files.join(',')}`, files); } finally { shardDone[i] = true; shardMs[i] = Date.now() - kitStart; }
      });
      const results = await shardResults(runs);
      // The runs together must be every file the suite page lists: a FILES entry the reader above did not see would run nowhere, and no line would say so.
      const listed = await page.evaluate(() => window.suiteFiles).catch(() => null);
      if (listed && JSON.stringify(listed) !== JSON.stringify(shardList.flat())) { errors.push(`the suite was split by scripts/check/browser.mjs over ${shardList.flat().length} files, kit/test/suite.js lists ${listed.length}: its FILES list is read as single-quoted names only (${listed.filter((f) => !shardList.flat().includes(f)).join(', ') || 'none missing'})`); return null; }
      return results;
    })(); // a throw rejects kitPart, so the one line for it is "kit suite failed" with its text, and nothing runs on a page that did not load
    suiteMs = Date.now() - kitStart;
    tailBeat = kitStart + suiteMs; // the tail's clock starts here and restarts at each of its lines
    if (shardList.length > 1) {
      const tags = layerEls.filter((e) => e.layer === 'components' && named(e)).map((e) => e.tag);
      for (const pg of shardPages.slice(1)) {
        for (const t of await pg.evaluate((list) => list.filter((t) => customElements.get(t)), tags).catch(() => [])) shardTags.add(t);
        await pg.context().close().catch(() => {});
      }
      for (const b of ownBrowsers) await b.close().catch(() => {});
      tailStep(); // the shard pages are closed: under load that alone can take a while, and it is progress
    }
    const uneven = results && !partial ? unevenSplit(shardList, suiteSeconds) : null;
    if (uneven) say('time', `${name}: ${uneven}`, console);
    if (results && process.env.SUITE_TIMES) { const by = {}; for (const r of results) { const k = r.name.split(/[:,]/)[0]; by[k] = (by[k] ?? 0) + (r.ms ?? 0); } say('time', `${name}: slowest groups: ${Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}s`).join(', ')}`, console); say('time', `${name}: slowest tests: ${[...results].sort((x, y) => (y.ms ?? 0) - (x.ms ?? 0)).slice(0, 12).map((r) => `${r.name.slice(0, 60)} ${r.ms}ms`).join(' | ')}`, console); }
    if (!results) check(false, `${name}: kit suite finished`, errors.join(' | '));
    else for (const r of results) check(r.ok, `${name}: ${r.name}`, r.ok ? r.error : `${r.error}${pointerNote(env)}`);
    if (results) check(!ranBad.length, `${name}: each kit suite page ran the test files it was given (${shardList.length} page${shardList.length > 1 ? 's' : ''}, ${partial ? onlyFiles.length : shardList.flat().length} files)`, `${ranBad.join('; ')}: kit/test/suite.js imports what ?only= names, every one of FILES without it, and says so in window.suiteRan`);

    // A hover that reaches the page late (L-257): apply() in kit/test/cases.js waits for the pointer's state after its driver returned, and names the wait when none comes. The stand-in driver delivers the move 300ms after it returned.
    {
      const fp = await context.newPage();
      await exposeDrive(fp, null);
      await fp.route(`${base}/pointer-fixture.html`, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"><button style="width:80px;height:40px">x</button>' }));
      let got;
      await bounded((async () => {
        await fp.goto(`${base}/pointer-fixture.html`);
        got = await fp.evaluate(async () => {
          const { apply } = await import('/kit/test/cases.js'), button = document.querySelector('button'), real = window.drive, c = { state: 'hover', name: 'fixture', tag: 'button' };
          const out = {};
          out.late = await apply(c, button, { host: document.body, drive: (steps) => { setTimeout(() => real(steps), 300); return Promise.resolve(); } }).then(() => 'reached', (e) => e.message);
          await real([{ move: [500, 500] }]);
          out.never = await apply({ ...c, name: 'never' }, button, { host: document.body, drive: () => Promise.resolve() }).then(() => 'reached', (e) => e.message);
          return out;
        });
      })(), 20000);
      const late = got?.late, never = got?.never;
      check(late === 'reached' && /^the hover driver did not produce the state on never \(button\) within 1000ms$/.test(never ?? ''), `${name}: a hover that reaches the page after its driver returned is waited for, and one that never comes fails naming the wait (fixture)`, `late: ${late}; never: ${never}: apply() in kit/test/cases.js waits PAUSE_MS for a hover or press state`);
      await fp.close();
    }
    // every manifest against its live class: components, private components, blocks and shells. The suite defines the components; the other layers' define files are imported here.
    const extra = layerEls.filter((e) => (e.layer !== 'components' && named(e)) || (e.layer === 'components' && shardTags.has(e.tag))).map((e) => `/${e.define}`);
    const importFailed = await page.evaluate(async (urls) => { const bad = []; for (const u of urls) await import(u).catch((e) => bad.push(`${u}: ${e.message}`)); return bad; }, extra);
    if (importFailed.length) check(false, `${name}: the define files of the layers above components import on the suite page`, importFailed.join(' | '));
    const live = await page.evaluate((list) => list.map((c) => {
      const ctor = customElements.get(c.tag);
      if (!ctor) return { id: c.id, problem: 'not defined' };
      const el = document.createElement(c.tag);
      const kebab = (n) => n.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase());
      const attrs = [...ctor.observedAttributes].sort(), want = c.props.filter((p) => p.attribute !== false).map((p) => p.attribute || kebab(p.name)).sort();
      if (JSON.stringify(attrs) !== JSON.stringify(want)) return { id: c.id, problem: `props differ. class: ${attrs.join(', ')}. manifest: ${want.join(', ')}` };
      const off = c.props.filter((p) => !Object.is(el[p.name], p.default) && String(el[p.name]) !== String(p.default));
      if (off.length) return { id: c.id, problem: 'defaults differ: ' + off.map((p) => `${p.name} is ${el[p.name]}, manifest says ${p.default}`).join('; ') };
      // the phrases of the class chain (kit/core/element.js merges them the same way), each as text: a function default has none to compare
      const table = {};
      const chain = [];
      for (let k = ctor; k && k !== HTMLElement; k = Object.getPrototypeOf(k)) if (Object.hasOwn(k, 'phrases')) chain.unshift(k.phrases);
      for (const t of chain) for (const [key, d] of Object.entries(t)) {
        const decl = typeof d === 'object' && d !== null && 'default' in d ? d : { default: d };
        table[key] = typeof decl.default === 'function' ? { fn: true } : { default: decl.default, ...(decl.plural !== undefined ? { plural: decl.plural } : {}) };
      }
      return { id: c.id, table };
    }), layerEls.filter(named).map((e) => ({ ...e.m, id: e.tag, props: e.m.props.map((p) => ({ ...p, default: typeof p.default === 'number' && !Number.isFinite(p.default) ? String(p.default) : p.default })) })));
    const phrasesOf = new Map(layerEls.filter(named).map((e) => [e.tag, e.m.phrases ?? []]));
    for (const r of live) { if (!r.problem && r.table) r.problem = phraseLiveProblems(phrasesOf.get(r.id), r.table).join('; '); check(!r.problem, `${name}: ${r.id} props, defaults and phrases match its manifest`, r.problem); }
    // Elevation (L-061): each cast parses as a box-shadow in this engine, with its layer count (insets inset), read where it is used in a scope at 10, 14 and 22px, so a cast resolves
    // at that scope's F: its far layer drops its coefficient times that scope's M (F − 9), and a dark scheme takes the dark alpha. The fixture declares h3's value on the root only,
    // as a cast declared where F is not set would be: in a 22px scope it keeps the root's drop and must fail.
    if (!partial || only.has('tokens')) {
      const eg = groups.find((g) => g.id === 'elevation');
      const want = elevationCasts(eg.constants).map((c) => {
        const layers = c.formula === 'none' ? [] : topLevel(c.formula);
        const far = layers.length ? Number(/^(?:inset )?0 (?:calc\((-?[\d.e-]+) \* var\(--control-margin\)\)|0)/.exec(layers[layers.length - 1])?.[1] ?? 0) : 0;
        return { name: c.name, layers: c.layers, inset: layers.filter((l) => l.startsWith('inset ')).length, far };
      });
      const measure = (casts, fixture) => page.evaluate(({ casts, fixture }) => {
        const split = (v) => { const out = []; let d = 0, cur = ''; for (const ch of v) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
        const style = document.createElement('style');
        if (fixture) style.textContent = `:root { --elevation-fixture: ${fixture}; }`;
        document.head.append(style);
        const host = document.createElement('div');
        document.body.append(host);
        const bad = [];
        for (const F of [10, 14, 22]) for (const scheme of ['light', 'dark']) {
          const scope = document.createElement('div');
          scope.className = 'scope';
          scope.style.cssText = `font-size:${F}px;color-scheme:${scheme}`;
          host.append(scope);
          for (const c of casts) {
            const probe = document.createElement('div');
            probe.style.boxShadow = `var(${c.name})`;
            scope.append(probe);
            const v = getComputedStyle(probe).boxShadow, layers = v === 'none' ? [] : split(v);
            const inset = layers.filter((l) => /\binset\b/.test(l)).length;
            const px = (l) => [...l.replace(/rgba?\([^)]*\)|color\([^)]*\)/g, '').matchAll(/(-?[\d.e-]+)px/g)].map((m) => Number(m[1]));
            const drop = layers.length ? px(layers[layers.length - 1])[1] : 0, M = F - 9;
            const alpha = layers.length ? Number(/rgba\([^)]*,\s*([\d.e-]+)\)/.exec(layers[0])?.[1] ?? 1) : null;
            if (layers.length !== c.layers || inset !== c.inset) bad.push(`${c.name} at ${F}px ${scheme}: ${layers.length} layers (${inset} inset), want ${c.layers} (${c.inset}): ${v.slice(0, 80)}`);
            else if (layers.length && Math.abs(drop - c.far * M) > 0.02) bad.push(`${c.name} at ${F}px: its far layer drops ${drop}px, want ${c.far * M}px (${c.far} M): declared where F is not set?`);
            if (layers.length) c[`alpha-${F}-${scheme}`] = alpha;
            probe.remove();
          }
        }
        for (const c of casts) if (c.layers && c['alpha-14-light'] === c['alpha-14-dark']) bad.push(`${c.name}: its first layer has alpha ${c['alpha-14-light']} in both schemes: light-dark() did not take the scheme`);
        host.remove(); style.remove();
        return bad;
      }, { casts, fixture });
      const real = await measure(want, null).catch((e) => [`threw ${first(e)}`]);
      check(!real.length, `${name}: tokens/elevation: each of the ${want.length} casts parses as a box-shadow with its layer count (insets inset), and in a scope at 10, 14 and 22px its far layer drops its share of that scope's M, in both schemes`, real.slice(0, 3).join(' | '));
      const h3 = want.find((c) => c.name === '--elevation-h3');
      const fixtureBad = await measure([{ ...h3, name: '--elevation-fixture' }], elevationCasts(eg.constants).find((c) => c.name === '--elevation-h3').formula).catch((e) => [`threw ${first(e)}`]);
      const countBad = await measure([{ ...h3, name: '--elevation-h2' }], null).catch((e) => [`threw ${first(e)}`]);
      check(fixtureBad.some((b) => b.includes('at 22px') && b.includes('declared where F is not set')) && countBad.some((b) => b.includes('--elevation-h2 at 10px light: 5 layers') && b.includes('want 6')), `${name}: tokens/elevation: the cast line bites (h3's value declared on the root only fails in a 22px scope; h2 read against h3's six layers fails on its count)`, [...fixtureBad, ...countBad].join(' | ') || 'the fixtures passed');
    }
    // The tokens as DTCG JSON (L-285, D172): each length the two files emit is what the engine computes for the same token at F = 14px, exactly. A probe's margin-left reads `var(--name)` (a negative constant stays negative; a
    // number as `scale`, which holds it as written) in a 14px scope. Each file is read from the built tokens package, the way a tool would; a fixture moves one length by 0.25 and must be named.
    if (!partial || only.has('tokens')) {
      const files = await Promise.all(['light', 'dark'].map(async (s) => [s, JSON.parse(await read(PACKAGES_DIR, 'tokens', `${s}.tokens.json`))]));
      const measured = (doc) => Object.entries(doc).filter(([k, g]) => !k.startsWith('$') && g && typeof g === 'object').flatMap(([gid, g]) => Object.entries(g).filter(([, t]) => t.$type === 'dimension' || t.$type === 'number').map(([n, t]) => ({ name: gid === 'control' && n === 'F' ? '--F' : `--${gid}-${n}`, path: `${gid}.${n}`, number: t.$type === 'number', want: t.$type === 'number' ? t.$value : t.$value.value })));
      const lengths = (list) => page.evaluate((list) => {
        const scope = document.createElement('div');
        scope.className = 'scope';
        scope.style.fontSize = '14px';
        document.body.append(scope);
        const bad = [];
        for (const t of list) {
          const probe = document.createElement('div');
          // a number is read as `scale`, which keeps it as written (a margin snaps to the engine's layout unit, 1/64px, so 0.24 reads 0.234375 in WebKit)
          probe.style.cssText = t.number ? `scale:var(${t.name})` : `display:block;margin-left:var(${t.name})`;
          scope.append(probe);
          const got = t.number ? getComputedStyle(probe).scale : getComputedStyle(probe).marginLeft;
          if (parseFloat(got) !== t.want || (!t.number && !/px$/.test(got))) bad.push(`${t.path}: the file says ${t.want}, ${name} computes ${got || 'nothing'} at F = 14px`);
          probe.remove();
        }
        scope.remove();
        return bad;
      }, list);
      const real = [];
      for (const [s, doc] of files) real.push(...(await lengths(measured(doc)).catch((e) => [`${s}: threw ${first(e)}`])).map((b) => `${s}: ${b}`));
      const total = files.map(([, d]) => measured(d).length);
      const moved = measured(files[0][1]).map((t) => (t.path === 'control.height' ? { ...t, want: t.want + 0.25 } : t));
      const caught = await lengths(moved).catch((e) => [`threw ${first(e)}`]);
      check(!real.length && total.every((n) => n > 150 && n === total[0]) && caught.length === 1 && caught[0].includes('control.height: the file says 30.25'), `${name}: tokens/DTCG: each of the ${total[0]} dimension and number tokens of light.tokens.json and of dark.tokens.json equals what the engine computes for the same custom property at F = 14px, exactly; the line bites (control-height moved by 0.25 names itself)`, real.slice(0, 3).join(' | ') || caught.join(' | ') || `${total}`);
    }
    // Touch (L-068): a context made with hasTouch (Chromium also isMobile) reports hover: none and takes taps; Firefox takes hasTouch too (Playwright does not support isMobile there),
    // reports hover: none and keeps :hover on a tapped element, as the other two do, so the line runs in all three. A ui-button is tapped and, once :active lets go, must keep its rest look,
    // its background and border colour equal to an untapped twin's. Fixture: the same tap on a button with a hover rule under `@media not (hover: hover)`, which a touch screen matches, must read as not at rest.
    if (!partial || only.has('hover-press')) {
      const touch = await browser.newContext({ hasTouch: true, ...(name === 'chromium' ? { isMobile: true } : {}) });
      try {
        await touch.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.(?:googleapis|gstatic)\.com\//i, (r) => r.abort());
        await touch.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.abort());
        const url = `${base}/kit/test/touch-fixture.html`;
        await touch.route(url, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="../../tokens/tokens.geometry.css"><link rel="stylesheet" href="../../tokens/tokens.color.css"><link rel="stylesheet" href="../../tokens/tokens.motion.css"><link rel="stylesheet" href="../../tokens/reset.css"><link rel="stylesheet" href="../components/button/button.css"><style>@layer kit { @media not (hover: hover) { ui-button.fixture:hover { background: rgb(255 0 0); } } }</style><script src="./kit.iife.js"></script><body><p><ui-button id="tap">Save</ui-button> <ui-button id="twin">Save</ui-button></p><p><ui-button id="fx" class="fixture">Save</ui-button> <ui-button id="fx-twin" class="fixture">Save</ui-button></p></body>` }));
        const tp = await touch.newPage();
        await tp.goto(url);
        await tp.waitForFunction(() => customElements.get('ui-button'));
        const media = await tp.evaluate(() => ({ none: matchMedia('(hover: none)').matches, hover: matchMedia('(hover: hover)').matches }));
        const lookAfterTap = async (id) => {
          await tp.tap(`#${id}`);
          // Chromium holds :active (the press look) for a moment after a tap; the rest look is read once it lets go, while :hover stays on the tapped element in every engine
          await tp.waitForFunction((id) => !document.getElementById(id).matches(':active'), id, { timeout: 5000 });
          return tp.evaluate((id) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => {
            const read = (el) => { for (const a of el.getAnimations({ subtree: true })) a.finish(); const s = getComputedStyle(el); return `${s.backgroundColor} / ${s.borderTopColor}`; };
            r({ tapped: read(document.getElementById(id)), twin: read(document.getElementById(`${id}-twin`) ?? document.getElementById('twin')) });
          }))), id);
        };
        const real = await lookAfterTap('tap'), fx = await lookAfterTap('fx');
        check(media.none && !media.hover && real.tapped === real.twin && fx.tapped !== fx.twin, `${name}: a tapped ui-button keeps its rest look in a touch context (hover: none), so a touch leaves no hover behind; the line bites (a hover rule under not (hover: hover) shows after the tap)`,
          !media.none || media.hover ? `the touch context reports hover: ${media.hover ? 'hover' : 'not none'}: it does not stand for a touch screen` : real.tapped !== real.twin ? `the tapped button draws ${real.tapped}, its twin ${real.twin}: a :hover rule applies on touch; keep each inside @media (hover: hover)` : `the fixture's tapped button draws ${fx.tapped} as its twin does: the tap leaves no hover, so the line reads nothing`);
      } catch (e) { check(false, `${name}: a tapped ui-button keeps its rest look in a touch context (hover: none)`, `threw ${first(e)}`); }
      finally { await touch.close(); }
    }
    // Taps on popups (2026-12-20, "Real touch" in docs/STATE.md, Not verified): in a touch context, as above, a tap opens a menu and a tapped item is clicked and closes it,
    // a tap opens a popover and one away closes it, a tap toggles a listbox option, a tap picks a tree item, and a tap on the trigger block's handle opens its panel and one away
    // closes it. Each read is taken before its tap too and must differ, so a state no tap reached fails.
    if (!partial || ['hover-press', 'button', 'input', 'menu', 'menu-item', 'popover', 'listbox', 'option', 'tree', 'tree-item', 'block-trigger', 'block-trigger-handle'].some((n) => only.has(n))) {
      const what = `${name}: a tap, in a touch context, opens a menu and clicks its item, opens and dismisses a popover and the trigger block's panel, toggles a listbox option and picks a tree item`;
      const touch = await browser.newContext({ hasTouch: true, ...(name === 'chromium' ? { isMobile: true } : {}) });
      try {
        await touch.route(/^(?:[a-z][a-z0-9+.-]*:)?\/\/fonts\.(?:googleapis|gstatic)\.com\//i, (r) => r.abort());
        await touch.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.abort());
        const ids = ['button', 'menu', 'menu-item', 'popover', 'input', 'listbox', 'option', 'tree', 'tree-item'], url = `${base}/kit/test/touch-popups.html`;
        const head = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${['geometry', 'color', 'motion'].map((g) => `<link rel="stylesheet" href="../../tokens/tokens.${g}.css">`).join('')}<link rel="stylesheet" href="../../tokens/reset.css">`
          + ids.map((i) => `<link rel="stylesheet" href="../components/${i}/${i}.css"><script type="module" src="../components/${i}/${i}.define.js"></script>`).join('')
          + '<link rel="stylesheet" href="../blocks/trigger/components/handle/handle.css"><link rel="stylesheet" href="../blocks/trigger/trigger.css"><script type="module" src="../blocks/trigger/trigger.define.js"></script>';
        const body = '<body style="margin:0"><div class="scope" style="font-size:16px;padding:16px;display:grid;gap:16px;justify-items:start">'
          + '<div><ui-button id="file-menu">File</ui-button><ui-menu for="file-menu"><ui-menu-item value="new">New</ui-menu-item><ui-menu-item value="open">Open</ui-menu-item></ui-menu></div>'
          + '<div><ui-button id="reply">Reply</ui-button><ui-popover for="reply" aria-label="Quick reply"><ui-input name="reply" aria-label="Message"></ui-input></ui-popover></div>'
          + '<ui-listbox id="lb" aria-label="Toppings" multiple><ui-option value="a">Anchovies</ui-option><ui-option value="b">Basil</ui-option></ui-listbox>'
          + '<ui-tree id="tr" aria-label="Files"><ui-tree-item value="docs" expanded>Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item><ui-tree-item value="readme">Readme</ui-tree-item></ui-tree>'
          + '<block-trigger storage-key=""><block-trigger-handle data-part="handle" aria-label="Open the menu">+</block-trigger-handle><div data-part="panel" popover aria-label="Settings"><ui-button>Theme</ui-button></div></block-trigger>'
          + '<p id="away" style="margin-block-start:12em">away</p></div>';
        await touch.route(url, (r) => r.fulfill({ contentType: 'text/html', body: head + body }));
        const tp = await touch.newPage(), errors = [];
        tp.on('pageerror', (e) => errors.push(first(e)));
        await tp.goto(url);
        await tp.waitForFunction(() => ['ui-menu', 'ui-menu-item', 'ui-popover', 'ui-listbox', 'ui-tree', 'ui-tree-item', 'block-trigger'].every((t) => customElements.get(t)), null, { timeout: 10000 });
        await tp.evaluate(() => { /** @type {any} */ (window).clicked = []; document.addEventListener('click', (e) => { const item = e.target instanceof Element ? e.target.closest('ui-menu-item') : null; if (item) /** @type {any} */ (window).clicked.push(item.getAttribute('value')); }, true); });
        const rest = () => tp.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120)))));
        const panel = '() => document.querySelector("block-trigger > [data-part=panel]").matches(":popover-open")';
        const steps = [
          ['a tap on File opens its menu', '#file-menu', () => document.querySelector('ui-menu').open, true],
          ['a tap on New clicks it and closes the menu', 'ui-menu-item[value="new"]', () => [document.querySelector('ui-menu').open, /** @type {any} */ (window).clicked.join()], [false, 'new']],
          ['a tap on Reply opens its popover', '#reply', () => document.querySelector('ui-popover').open, true],
          ['a tap away closes it', '#away', () => document.querySelector('ui-popover').open, false],
          ['a tap on Basil selects it', 'ui-option[value="b"]', () => document.querySelector('#lb').values.join(), 'b'],
          ['a second tap on Basil releases it', 'ui-option[value="b"]', () => document.querySelector('#lb').values.join(), ''],
          ['a tap on Guide picks it', 'ui-tree-item[value="guide"]', () => document.querySelector('#tr').value, 'guide'],
          ["a tap on the trigger's handle opens its panel", 'block-trigger-handle', panel, true],
          ['a tap away closes it', '#away', panel, false],
        ];
        const bad = [];
        for (const [said, target, read, want] of steps) {
          const fn = typeof read === 'string' ? read : `(${read})`;
          // oxlint-disable-next-line no-eval -- the page runs the very text of the function under test
          const before = await tp.evaluate(fn => (0, eval)(fn)(), fn);
          // The tree item holds its group: tap its own line, not the middle of its box.
          await tp.tap(target, target.startsWith('ui-tree-item') ? { position: { x: 40, y: 8 } } : undefined); await rest();
          // oxlint-disable-next-line no-eval -- the page runs the very text of the function under test
          const after = await tp.evaluate(fn => (0, eval)(fn)(), fn);
          if (JSON.stringify(after) !== JSON.stringify(want) || JSON.stringify(after) === JSON.stringify(before)) bad.push(`${said}: read ${JSON.stringify(before)} before and ${JSON.stringify(after)} after, expected ${JSON.stringify(want)}`);
        }
        check(!bad.length && !errors.length, what, [...bad, ...errors.map((e) => `page error: ${e}`)].slice(0, 4).join('; '));
      } catch (e) { check(false, what, `threw ${first(e)}`); }
      finally { await touch.close(); }
    }
    // A tooltip and a tap (2026-12-27): a press shuts it for a mouse, a pen and a key, not for a finger, since a tap is the only way to it on a touch screen.
    if (!partial || only.has('tooltip')) {
      const what = `${name}: in a touch context a tap on its trigger opens a ui-tooltip after its delay, and a second tap leaves it open; Enter there shuts it`;
      const touch = await browser.newContext({ hasTouch: true, ...(name === 'chromium' ? { isMobile: true } : {}) });
      try {
        const url = `${base}/kit/test/touch-tooltip.html`;
        await touch.route(url, (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">${['button', 'tooltip'].map((i) => `<link rel="stylesheet" href="../components/${i}/${i}.css"><script type="module" src="../components/${i}/${i}.define.js"></script>`).join('')}<div style="padding:120px 20px"><ui-button id="t">Save</ui-button><ui-tooltip for="t" delay="200">Saves the draft</ui-tooltip></div>` }));
        const tp = await touch.newPage(), errors = [];
        tp.on('pageerror', (e) => errors.push(first(e)));
        await tp.goto(url); await tp.waitForFunction(() => customElements.get('ui-tooltip') && customElements.get('ui-button'), null, { timeout: 10000 });
        const open = () => tp.evaluate(() => document.querySelector('ui-tooltip').matches(':popover-open'));
        const got = [await open()];
        await tp.tap('#t'); await tp.waitForFunction(() => document.querySelector('ui-tooltip').matches(':popover-open'), null, { timeout: 3000 }).catch(() => {}); got.push(await open());
        await tp.tap('#t'); await tp.waitForTimeout(350); got.push(await open());
        await tp.focus('#t'); await tp.keyboard.press('Enter'); await tp.waitForTimeout(50); got.push(await open());
        check(got.join() === 'false,true,true,false' && !errors.length, what, `open before, after the tap, after a second, after Enter: ${got.join()}, expected false,true,true,false; ${errors.join('; ')}`);
      } catch (e) { check(false, what, `threw ${first(e)}`); }
      finally { await touch.close(); }
    }
    // Themes (L-063): under each theme, its built file on the page and data-affine-theme on the root, every derived length of the geometry and type groups (not a shadow, D82) read in a scope
    // at 10, 14 and 22px stays whole wherever it is whole with no theme: the system's own fractions (the marks' and the range's small lengths, D35) are listed with no theme and not held.
    // The fixture is a theme whose control radius offset is −6.5px, built by themeCss: its radius is fractional at every size.
    if (!partial || only.has('tokens')) {
      const names = groups.filter((g) => g.system === 'geometry' || g.system === 'type').flatMap((g) => g.derived.map((d) => d.name)).filter((n) => !/^--elevation-/.test(n));
      const wholeUnder = (list) => page.evaluate(async ({ list, names }) => {
        const root = document.documentElement, was = root.getAttribute('data-affine-theme'), styles = [], bad = [], base = new Map(), loads = [];
        let read = 0;
        // A theme's file that opens with an @import (its faces) is held back by Firefox and WebKit until the import loads: wait for it, or the theme reads as no theme there (the L-128 review).
        for (const t of list) {
          const s = document.createElement('style'); s.textContent = t.css;
          if (/@import/.test(t.css)) loads.push(new Promise((ok) => { s.addEventListener('load', ok, { once: true }); s.addEventListener('error', ok, { once: true }); setTimeout(ok, 5000); }));
          document.head.append(s); styles.push(s);
        }
        await Promise.all(loads);
        const host = document.createElement('div');
        document.body.append(host);
        try {
          for (const t of [{ id: null }, ...list]) {
            if (t.id) root.setAttribute('data-affine-theme', t.id); else root.removeAttribute('data-affine-theme');
            for (const F of [10, 14, 22]) {
              const scope = document.createElement('div');
              scope.className = 'scope';
              scope.style.fontSize = `${F}px`;
              host.append(scope);
              // These diagnostic measures follow the theme's actual height and icon.
              // Check the exact ratios even where the result is integral.
              const lengths = new Map();
              for (const n of names) {
                const probe = document.createElement('div');
                probe.style.cssText = `display:block;margin-left:var(${n})`;
                scope.append(probe);
                const v = parseFloat(getComputedStyle(probe).marginLeft);
                lengths.set(n, v);
                if (Number.isFinite(v)) read++;
                probe.remove();
              }
              const unit = lengths.get('--control-height') / 8;
              const inset = (lengths.get('--control-height') - lengths.get('--control-icon-md')) / 2;
              const constant = (key) => parseFloat(getComputedStyle(scope).getPropertyValue(key));
              const ratios = {
                '--control-unit': unit,
                '--control-icon-padding': unit * constant('--control-icon-padding-units'),
                '--control-icon-outer-inset': inset,
                '--control-icon-clearance': inset - constant('--control-border'),
              };
              for (const [n, v] of lengths) {
                if (n in ratios) {
                  if (!(Math.abs(v - ratios[n]) < 0.01)) bad.push(`${t.id}: ${n} is ${v}px at ${F}px, expected ${ratios[n]}px`);
                } else if (Number.isFinite(v)) { if (Math.abs(v - Math.round(v)) > 0.01) { if (!t.id) base.set(`${n}@${F}`, v); else if (base.get(`${n}@${F}`) !== v) bad.push(`${t.id}: ${n} is ${v}px at ${F}px${base.has(`${n}@${F}`) ? `, ${base.get(`${n}@${F}`)}px with no theme` : ''}`); } }
              }
              scope.remove();
            }
          }
        } finally {
          host.remove(); for (const s of styles) s.remove();
          if (was === null) root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', was);
        }
        return { bad, read, base: [...base.keys()] };
      }, { list, names });
      const src = await colorSource();
      const list = await Promise.all(THEMES.map(async (t) => ({ id: t.id, css: await read(`tokens/tokens.theme-${t.id}.css`).catch(() => '') })));
      const fixtureTheme = { id: 'fixture-fraction', name: 'Fixture', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', constants: { '--radius-offset': { value: '-6.5px', reason: 'a fixture' } } };
      const real = await wholeUnder(list).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      const fixture = await wholeUnder([{ id: fixtureTheme.id, css: themeCss(fixtureTheme, { groups, src }) }]).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      check(!real.bad.length && real.read > 0, `${name}: tokens/themes: under each of the ${THEMES.length} themes every derived length of the geometry and type groups (${names.length} tokens, ${real.read} reads) at 10, 14 and 22px preserves its whole pixels or existing fractions, and the four linked measures keep their exact ratios (${real.base?.length ?? 0} fractional with none: ${(real.base ?? []).join(', ')})`, real.bad.slice(0, 4).join(' | ') + '. A fractional pixel means a theme\'s constant is wrong (Do not round)');
      check([10, 14, 22].every((F) => fixture.bad.includes(`fixture-fraction: --radius-control is ${F - 6.5}px at ${F}px`)) && fixture.bad.every((b) => b.startsWith('fixture-fraction: --')), `${name}: tokens/themes: the wholeness line bites (a theme with a −6.5px radius offset makes the control radius fractional at 10, 14 and 22px, ${fixture.bad.length} lengths in all, none of them the system's own fractions)`, fixture.bad.slice(0, 4).join(' | ') || 'the fixture passed');
      // L-135: a share of H for a button's end is whole at every size only in steps of 0.5 (H is always even): a theme that sets 1.5 and 1 passes the same line, one that sets 0.25 and 0.75 fails on --control-end-cell and --control-end-empty (0.75, since an empty end is never under two margins, D256)
      const shareTheme = (id, cell, empty) => ({ id, name: 'Fixture', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', constants: { '--control-end-cell-share': { value: cell, reason: 'a fixture' }, '--control-end-empty-share': { value: empty, reason: 'a fixture' } } });
      const halves = await wholeUnder([{ id: 'fixture-halves', css: themeCss(shareTheme('fixture-halves', '1.5', '1'), { groups, src }) }]).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      const quarters = await wholeUnder([{ id: 'fixture-quarters', css: themeCss(shareTheme('fixture-quarters', '0.25', '0.75'), { groups, src }) }]).catch((e) => ({ bad: [`threw ${first(e)}`], read: 0 }));
      check(!halves.bad.length && halves.read > 0, `${name}: tokens/themes: a theme that sets the button's end shares in steps of 0.5 (1.5 and 1) keeps every derived length whole at 10, 14 and 22px`, halves.bad.slice(0, 4).join(' | '));
      check([10, 14, 22].every((F) => [['--control-end-cell', 0.25], ['--control-end-empty', 0.75]].every(([n, share]) => quarters.bad.includes(`fixture-quarters: ${n} is ${share * (4 * F - 26)}px at ${F}px`))) && quarters.bad.every((b) => b.startsWith('fixture-quarters: --')), `${name}: tokens/themes: the wholeness line bites on shares of 0.25 and 0.75 (--control-end-cell and --control-end-empty are fractional at 14px text, ${quarters.bad.length} lengths in all)`, quarters.bad.slice(0, 4).join(' | ') || 'the fixture passed');
      // faces (L-067): the test-only theme fixture-faces (tokens/fonts.css as its faces), its built file inlined as the site inlines it, with no other stylesheet of faces on the page:
      // under its attribute the Display role takes Inter Tight and weight 800; under Affine, and with no theme, it keeps the body face. So the faces load inlined and apply under their theme only.
      const facedTheme = { id: 'fixture-faces', name: 'Fixture', sentence: 'x', status: 'experimental', colour: {}, material: 'flat', faces: { stylesheet: 'tokens/fonts.css', reason: 'a fixture' } };
      const facedCss = themeCss(facedTheme, { groups, src, faces: await read('tokens/fonts.css') });
      const faces = await page.evaluate(async (css) => {
        const root = document.documentElement, was = root.getAttribute('data-affine-theme');
        // Firefox and WebKit apply a sheet only once its @import has loaded (the check answers the font requests itself): wait for its load or error event
        const style = document.createElement('style'); const done = new Promise((r) => { style.onload = style.onerror = r; setTimeout(r, 8000); }); style.textContent = css; document.head.append(style); await done;
        const h = document.createElement('h2'); h.className = 'ty t-display'; h.textContent = 'Faces'; document.body.append(h);
        const read = (id) => { if (id) root.setAttribute('data-affine-theme', id); else root.removeAttribute('data-affine-theme'); const cs = getComputedStyle(h); return { face: cs.fontFamily, weight: cs.fontWeight }; };
        try { return { none: read(null), affine: read('affine'), faced: read('fixture-faces'), linked: [...document.querySelectorAll('link[href*="fonts.css"]')].length }; }
        finally { h.remove(); style.remove(); if (was === null) root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', was); }
      }, facedCss).catch((e) => ({ error: first(e) }));
      check(!faces.error && !faces.linked && /Inter Tight/.test(faces.faced?.face) && faces.faced?.weight === '800' && !/Inter Tight/.test(faces.none?.face) && faces.affine?.face === faces.none?.face && faces.affine?.weight === faces.none?.weight, `${name}: tokens/themes: a theme's faces load from its built file inlined, with no relative @import, and apply under that theme only (the test-only theme fixture-faces: Display in ${faces.faced?.face?.split(',')[0]} ${faces.faced?.weight}; under Affine and with none, ${faces.none?.face?.split(',')[0]} ${faces.none?.weight})`, JSON.stringify(faces));
    }
    // A component that lists `properties` must lay out the same without the tokens as with them, at 16px. See docs/model.md "Fallbacks without the tokens".
    // Two frames, each with its own registry: one links the four page files (tokens, colour, motion, reset) and the component's CSS, the example in a `.scope` at 16px; the other links the component's CSS only, at 16px.
    // The same line height and face on both, inline on the host (reset.css gives them to the first, on :root; they are not the component's), and every element's box, padding, border, radius, gap, font size and line height are compared. Each enum value and boolean is set on the root in turn.
    // A block or a shell also links what it uses and its private components; a pattern has no tag, its root is its selector.
    const headless = [...layerEls, ...layerPatterns].filter((x) => x.m.properties?.length && named(x)).map((x) => {
      const deps = x.layer === 'blocks' || x.layer === 'shells' ? [...(x.m.uses?.components ?? []).flatMap((id) => layerEls.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(x.m.uses?.patterns ?? []).flatMap((id) => layerPatterns.find((r) => r.id === id)?.css ?? []), ...layerEls.filter((p) => p.owner === `${x.layer}/${x.id}`).flatMap((p) => p.css)] : [];
      return { id: x.m.id, tag: x.tag ?? x.key, root: x.tag ?? x.m.selector, example: x.m.example, props: x.m.props ?? [], states: x.m.states ?? [], css: [...new Set([...deps, ...x.css])], defines: defineOf };
    });
    for (const c of headless) {
      const problem = await page.evaluate(async (c) => {
        const url = (path) => new URL('/' + path, location.href).href;
        const tagsIn = [...new Set([c.tag, ...[...c.example.matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)].map((m) => m[1])])].filter((t) => c.defines[t]);
        const sheet = (files) => files.map((f) => `<link rel="stylesheet" href="${url(f)}">`).join('');
        const base = '<style>body { margin: 0; width: 600px; }</style>', face = 'font-family:system-ui,sans-serif;'; // the face is inline on the host: no stylesheet linked in one frame only can outrank it
        // reset.css also gives a scope's children the scope's body line (L-033), the page base's and not the component's: the first frame takes it back in the same layer, so a scope inside an example (specimens) inherits in both frames as before
        const unscoped = '<style>@layer base { :is(.scope, ui-tier) > * { line-height: inherit; } }</style>';
        const frames = {
          with: `<!doctype html>${sheet(['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css'])}${sheet(c.css)}${base}${unscoped}<body><div class="scope" style="font-size:16px"><div id="host" style="${face}line-height:var(--type-line-body)"></div></div>`,
          without: `<!doctype html>${sheet(c.css)}${base}<body><div style="font-size:16px"><div id="host" style="${face}line-height:1.5em"></div></div>`,
        };
        const variants = [{}, ...c.props.filter((p) => p.type === 'boolean').map((p) => ({ [p.attribute || p.name.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase())]: '' })), ...c.props.filter((p) => p.type === 'enum').flatMap((p) => (p.values || []).map((v) => ({ [p.attribute || p.name.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase())]: v })))];
        const measure = async (html) => {
          const frame = document.createElement('iframe');
          frame.style.cssText = 'width:640px;height:400px;border:0;display:block';
          frame.srcdoc = html;
          document.body.append(frame);
          await new Promise((r) => frame.addEventListener('load', r, { once: true }));
          try {
            const win = frame.contentWindow, doc = frame.contentDocument, host = doc.getElementById('host');
            for (const tag of tagsIn) await win.eval(`import(${JSON.stringify(url(c.defines[tag]))})`);
            const icon = await win.eval(`import(${JSON.stringify(url('kit/components/icon/icon.js'))})`);
            icon.setIconSource(null);
            const out = [];
            const boxes = (label) => { const o = host.getBoundingClientRect(); return [...host.querySelectorAll('*')].map((el, i) => {
              const st = win.getComputedStyle(el), r = el.getBoundingClientRect();
              return { at: `${label} <${el.localName}>#${i}`, box: [r.left - o.left, r.top - o.top, r.width, r.height], padding: [st.paddingTop, st.paddingRight, st.paddingBottom, st.paddingLeft], border: [st.borderTopWidth, st.borderRightWidth, st.borderBottomWidth, st.borderLeftWidth], radius: [st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomRightRadius, st.borderBottomLeftRadius], gap: [st.rowGap, st.columnGap], fontSize: [st.fontSize], lineHeight: [st.lineHeight] };
            }); };
            for (const attrs of variants) {
              host.innerHTML = c.example;
              const root = host.querySelector(c.root);
              for (const [k, v] of Object.entries(attrs)) root.setAttribute(k, v);
              for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); // not rAF: WebKit runs none in a frame that is off screen
              out.push(boxes(JSON.stringify(attrs)));
            }
            // A popup is measured showing, not only closed (where it has no box): each `open` case of kit/test/cases.js, put in its state by its driver with trusted keys
            // (the suite page's drive; the keys reach the frame that holds focus), its popup drawn, as the reach lines do. A case that does not open is a problem of its frame.
            const paint = await win.eval(`import(${JSON.stringify(url('kit/test/cases.js'))})`);
            for (const k of paint.cases({ id: c.id, tag: c.tag, root: c.root, props: c.props, example: c.example, states: c.states, examples: [] }).filter((k) => k.state === 'open')) {
              // A case's markup may hold tags the example does not (an option's open case sits in a ui-select): their define files too.
              for (const [, t] of k.html.matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)) if (!tagsIn.includes(t) && c.defines[t]) { tagsIn.push(t); await win.eval(`import(${JSON.stringify(url(c.defines[t]))})`); }
              host.innerHTML = k.html;
              for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0));
              const root = host.querySelector(k.root);
              if (!root) { out.push({ error: `${k.name}: its markup has no ${k.root}` }); continue; }
              for (const [a, v] of Object.entries(k.attrs)) root.setAttribute(a, v);
              try { await paint.apply(k, root, { drive: window.drive, host }); out.push(boxes(k.name)); }
              catch (e) { out.push({ error: `${k.name}: ${e.message ?? e}` }); }
              finally { doc.querySelectorAll('span[data-paint]').forEach((s) => s.remove()); }
            }
            host.innerHTML = '';
            return out;
          } finally { frame.remove(); }
        };
        const a = await measure(frames.with), b = await measure(frames.without);
        const bad = [];
        const same = (x, y) => (typeof x === 'number' ? Math.abs(x - y) <= 0.01 : x === y || (parseFloat(x) === parseFloat(x) && String(x).endsWith('px') && Math.abs(parseFloat(x) - parseFloat(y)) <= 0.01));
        if (a.length !== b.length) bad.push(`${a.length} cases measured with the tokens, ${b.length} without`);
        a.forEach((vs, v) => {
          if (vs.error || b[v]?.error) { for (const [x, w] of [[vs, 'with the tokens'], [b[v], 'without']]) if (x?.error) bad.push(`${w}, ${x.error}`); return; }
          if (!b[v]) return;
          if (vs.length !== b[v].length) { bad.push(`${vs.length} elements with the tokens, ${b[v].length} without`); return; }
          vs.forEach((e, i) => { for (const k of ['box', 'padding', 'border', 'radius', 'gap', 'fontSize', 'lineHeight']) e[k].forEach((x, j) => { if (!same(x, b[v][i][k][j])) bad.push(`${e.at} ${k}[${j}]: ${x} with the tokens, ${b[v][i][k][j]} without`); }); });
        });
        return bad.slice(0, 6).join('; ') + (bad.length > 6 ? `; and ${bad.length - 6} more` : '');
      }, c);
      check(!problem, `${name}: ${c.tag} without the tokens lays out as with them at 16px`, problem + ' (a fallback in the stylesheet or the manifest differs from the token at F = 16; see docs/model.md, "Fallbacks without the tokens")');
    }
    // The schema in the browser (scripts/validate.mjs): first its parser against this engine's on the parser forms, then each component's examples mounted. Inside the kit part, so the suite's bound covers it.
    const browserTree = (markups) => page.evaluate((markups) => markups.map((markup) => {
      const t = document.createElement('template');
      t.innerHTML = markup;
      const treeOf = (nodes) => [...nodes].flatMap((n) => (n.nodeType === 1 ? [[n.localName, [...n.attributes].map((a) => [a.name, a.value]), treeOf(n.childNodes)]] : n.nodeType === 3 ? [n.data] : n.nodeType === 8 ? [{ comment: n.data }] : []));
      return treeOf(t.content.childNodes);
    }), markups);
    {
      const trees = await browserTree(PARSER_FORMS.map(([, markup]) => markup));
      const off = PARSER_FORMS.filter(([, markup], i) => JSON.stringify(markupTree(parseMarkup(markup).nodes)) !== JSON.stringify(trees[i])).map(([what, markup], i) => `${what}: validate.mjs ${JSON.stringify(markupTree(parseMarkup(markup).nodes))}, ${name} ${JSON.stringify(trees[PARSER_FORMS.findIndex(([w]) => w === what)])}`);
      check(!off.length, `${name}: validate.mjs parses each parser form as ${name}'s <template> does`, `${off.join('; ')}: change parse() in scripts/validate.mjs to read the form as the browser does`);
    }
    for (const m of list.filter((c) => named({ layer: 'components', id: c.id }))) {
      const problems = [];
      const markups = [['example', m.example], ...(m.examples ?? []).map((e) => [`example "${e.title}"`, e.markup]), ...(m.counterExamples ?? []).map((x) => [`the fix of "${x.title}"`, x.fix])];
      for (const [what, markup] of markups) {
        const before = errors.length;
        const got = await page.evaluate(async ({ markup, defines }) => {
          const t = document.createElement('template');
          t.innerHTML = markup;
          const treeOf = (nodes) => [...nodes].flatMap((n) => (n.nodeType === 1 ? [[n.localName, [...n.attributes].map((a) => [a.name, a.value]), treeOf(n.childNodes)]] : n.nodeType === 3 ? [n.data] : n.nodeType === 8 ? [{ comment: n.data }] : []));
          const tree = treeOf(t.content.childNodes);
          const tags = [...new Set([...t.content.querySelectorAll('*')].map((e) => e.localName).filter((n) => n.startsWith('ui-')))];
          const failed = [];
          for (const tag of tags) if (!customElements.get(tag) && defines[tag]) await import(new URL('/' + defines[tag], location.href).href).catch((e) => failed.push(`${tag}: ${e.message}`));
          const form = document.createElement('form');
          document.body.append(form);
          try {
            form.innerHTML = markup;
            const els = [...form.querySelectorAll('*')].filter((e) => e.localName.startsWith('ui-'));
            const undefinedTags = els.filter((e) => !customElements.get(e.localName)).map((e) => e.localName);
            const late = await Promise.race([Promise.all(els.map((e) => e.settled)).then(() => false), new Promise((r) => setTimeout(() => r(true), 5000))]);
            for (let n = 0; n < 2; n++) await new Promise((r) => setTimeout(r, 0));
            // host: the kit element it belongs to, its parent or, for a part created inside a part (the card's heading in its head), its parent's parent
            const created = [...form.querySelectorAll('[data-created]')].map((e) => ({ tag: e.localName, part: e.getAttribute('data-part'), host: (e.parentElement?.localName.includes('-') ? e.parentElement : e.parentElement?.hasAttribute('data-part') ? e.parentElement.parentElement : e.parentElement)?.localName }));
            return { tree, failed, undefinedTags, late, created, upgraded: form.innerHTML };
          } finally { form.remove(); }
        }, { markup, defines: defineOf }).catch((e) => ({ error: first(e) }));
        if (got.error) { problems.push(`${what} threw: ${got.error}`); continue; }
        if (errors.length > before) problems.push(`${what}: a page error: ${errors.slice(before).join(' | ')}`);
        if (got.failed.length) problems.push(`${what}: a define file did not import: ${got.failed.join(' | ')}`);
        if (got.undefinedTags.length) problems.push(`${what}: ${[...new Set(got.undefinedTags)].join(', ')} not defined`);
        if (got.late) problems.push(`${what}: an element did not settle in 5s`);
        const ours = markupTree(parseMarkup(markup).nodes);
        if (JSON.stringify(ours) !== JSON.stringify(got.tree)) problems.push(`${what}: validate.mjs parses it as ${JSON.stringify(ours).slice(0, 200)}, ${name} as ${JSON.stringify(got.tree).slice(0, 200)}`);
        for (const c of got.created) if (!list.find((o) => o.tag === c.host)?.children.some((ch) => ch.part && ch.part === c.part && ch.by === 'element')) problems.push(`${what}: ${c.host ?? 'no kit element'} created <${c.tag} data-part="${c.part}">, which its manifest does not declare by "element"`);
        const after = validate(got.upgraded, kitCatalog, { fragment: true, upgraded: true });
        if (after.errors.length) problems.push(`${what}, after upgrade: ${after.errors.map((e) => `${e.id} (${e.at}: ${e.message})`).join('; ')} in ${got.upgraded.slice(0, 300)}`);
      }
      check(!problems.length, `${name}: ${m.tag} examples run`, `${problems.join('; ')}. Each example, each examples[].markup and each counter-example's fix is mounted in a <form>, settled, parsed by both, and its upgraded markup validated (scripts/validate.mjs, upgraded mode): an attribute the element writes on itself that is no prop widens the global list in validate.mjs, never a manifest`);
    }
    if (named({ layer: 'components', id: 'spinner' })) {
      // Reduced motion stays with each component: a spinner's ring turns, and with the preference on it turns slower (the user's word: "A slower turn"). "Turns" is read from the running
      // animation, not from a name: one animation on the ring, running, whose keyframes rotate, and its period.
      const ringMotion = () => page.evaluate(async (define) => {
        if (!customElements.get('ui-spinner')) await import(new URL('/' + define, location.href).href);
        const s = document.createElement('ui-spinner'); s.setAttribute('aria-label', 'Saving'); document.body.append(s);
        await s.settled;
        const anims = document.getAnimations().filter((a) => a.effect?.target === s && a.effect?.pseudoElement === '::before');
        const out = { name: getComputedStyle(s, '::before').animationName, running: anims.filter((a) => a.playState === 'running').length, rotates: anims.some((a) => a.effect.getKeyframes().some((k) => /rotate|matrix/.test(String(k.transform)))), period: anims[0]?.effect.getComputedTiming().duration ?? null };
        s.remove(); return out;
      }, defineOf['ui-spinner']).catch((e) => ({ error: `threw ${first(e)}` }));
      const turning = await ringMotion();
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const slow = await ringMotion();
      await page.emulateMedia({ reducedMotion: null });
      const turns = (m) => m.running === 1 && m.rotates === true;
      check(turns(turning) && turning.period === 1000 && turns(slow) && slow.period === 3000, `${name}: ui-spinner: its ring turns, a turn a second, and slower under prefers-reduced-motion, a turn in three seconds`, `with no preference the ring has ${JSON.stringify(turning)}, with reduce ${JSON.stringify(slow)}: one running animation whose keyframes rotate, of 1000 and then 3000 ms, is wanted. The @keyframes ui-spinner-turn or the @media (prefers-reduced-motion: reduce) rule in kit/components/spinner/spinner.css is lost, or the ring no longer turns`);
      // The ring is drawn: a ring one track thick in the circle of its square, nothing in the centre, nothing in the corners of the square or outside it, at rest and at an eighth of a turn,
      // read from a screenshot of the page (a computed style cannot say what a mask paints). Also under forced colours, where a background-image may be dropped.
      const shotRing = async (size, turn, forced) => {
        const marks = await page.evaluate(async ({ define, size, turn }) => {
          if (!customElements.get('ui-spinner')) await import(new URL('/' + define, location.href).href);
          document.getElementById('spinner-shot')?.remove();
          const wrap = document.createElement('div'); wrap.id = 'spinner-shot';
          wrap.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;z-index:2147483647;background:white';
          wrap.innerHTML = `<div class="scope" style="position:absolute;left:100px;top:100px;font-size:54px"><ui-spinner ${size ? `size="${size}"` : ''} aria-label="Saving"></ui-spinner></div>`;
          document.body.append(wrap);
          const el = wrap.querySelector('ui-spinner'); await el.settled;
          const anim = document.getAnimations().find((a) => a.effect?.target === el && a.effect?.pseudoElement === '::before');
          if (anim) { anim.pause(); anim.currentTime = turn * parseFloat(getComputedStyle(el, '::before').animationDuration) * 1000; }
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const box = el.getBoundingClientRect(), st = getComputedStyle(el, '::before');
          return { cx: box.left + box.width / 2, cy: box.top + box.height / 2, h: parseFloat(st.width) / 2, boxH: box.width / 2, animated: !!anim, forced: matchMedia('(forced-colors: active)').matches };
        }, { define: defineOf['ui-spinner'], size, turn }).catch((e) => ({ error: `threw ${first(e)}` }));
        if (marks.error) return [marks.error];
        const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 300 } })).toString('base64');
        const got = await page.evaluate(async ({ png, m }) => {
          const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const cv = new OffscreenCanvas(300, 300), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const px = (x, y) => cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
          const g = px(5, 5), off = (x, y) => { const p = px(x, y); return Math.max(Math.abs(p[0] - g[0]), Math.abs(p[1] - g[1]), Math.abs(p[2] - g[2])); };
          const mid = m.h - 3; // 3px inside the ring's outer edge: on the ring, whatever its thickness (the thinnest is 2px at 14px text; here 54px text, 9px)
          const rows = [];
          for (const [what, x, y, want] of [
            ['the centre', m.cx, m.cy, false],
            ['the ring, to the right', m.cx + mid, m.cy, true], ['the ring, below', m.cx, m.cy + mid, true], ['the ring, to the left', m.cx - mid, m.cy, true], ['the ring, above', m.cx, m.cy - mid, true],
            ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [`3px inside the corner of the ring's square (${i < 0 ? 'left' : 'right'}, ${j < 0 ? 'top' : 'bottom'})`, m.cx + i * (m.h - 3), m.cy + j * (m.h - 3), false]),
            ...[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([i, j]) => [`10px outside the box (${['above', 'right', 'below', 'left'][[[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(([a, b]) => a === i && b === j)]})`, m.cx + i * (m.boxH + 10), m.cy + j * (m.boxH + 10), false]),
            ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [`10px outside the box's corner (${i < 0 ? 'left' : 'right'}, ${j < 0 ? 'top' : 'bottom'})`, m.cx + i * (m.boxH + 10), m.cy + j * (m.boxH + 10), false]),
          ]) { const d = off(x, y); if ((d > 12) !== want) rows.push(`${what} is ${want ? 'not painted' : 'painted'} (${Math.round(x)},${Math.round(y)}: ${d} from the ground)`); }
          document.getElementById('spinner-shot')?.remove();
          return rows;
        }, { png, m: marks }).catch((e) => [`threw ${first(e)}`]);
        return got;
      };
      for (const size of [null, 'lg', 'sm']) {
        for (const turn of [0, 1 / 8]) {
          const rows = await shotRing(size, turn);
          check(!rows.length, `${name}: ui-spinner${size ? ` size ${size}` : ''}: a ring, painted inside its circle only, at ${turn ? 'an eighth of a turn' : 'rest'}`, `${rows.join('; ')}. The mask in kit/components/spinner/spinner.css must cut the conic ground to a ring one track thick with a transparent stop at the circle's edge, so the corners of the square stay clear`);
        }
      }
      // Under forced colours the ring still draws (the browser may drop a background-image there): only where the engine honours the emulation.
      await page.emulateMedia({ forcedColors: 'active' }).catch(() => {});
      const isForced = await page.evaluate(() => matchMedia('(forced-colors: active)').matches).catch(() => false);
      if (isForced) {
        const rows = await shotRing(null, 0);
        check(!rows.length, `${name}: ui-spinner: under forced colours the ring is still drawn`, `${rows.join('; ')}. kit/components/spinner/spinner.css needs a @media (forced-colors: active) rule that draws the ring in system colours`);
      } else say('note', `${name}: forced colours cannot be emulated here, so the spinner's forced-colours ring is not tested`, console);
      await page.emulateMedia({ forcedColors: null }).catch(() => {});
    }
    // A state a page tells by a ground or an ink alone is lost under forced colours, where the browser replaces both: each pair below (off, on) is one element in one place, its state flipped, and the two
    // pictures must differ (the clip's text must not, so a wrong label cannot pass it). The fixture sets two inputs that would tell a state by shape (a selected row's weight, a calendar day's corner), so only
    // the forced-colours rules can. Chromium and Firefox force the palette; Playwright's WebKit matches the query and forces none, so most pairs differ there by the author's own colours.
    const forcedTags = ['checkbox', 'button', 'toggle-group', 'tab', 'tabs', 'option', 'listbox', 'select', 'combobox', 'menu', 'menu-item', 'menubar', 'calendar', 'upload', 'otp', 'input', 'textarea', 'number', 'date-picker', 'tree', 'tree-item'];
    if (!partial || [...forcedTags, 'pattern-pagination', 'pattern-nav-item', 'block-nav-menu', 'block-index', 'pattern-password'].some((n) => only.has(n))) {
      const cb = (a = '') => `<ui-checkbox ${a}>Wifi</ui-checkbox>`;
      const btn = (v, on, a = '') => `<ui-button ${v ? `variant="${v}"` : ''} aria-pressed="${on}" ${a}>Bold</ui-button>`;
      const tg = (v) => `<ui-toggle-group aria-label="s" ${v ? `value="${v}"` : ''}><ui-button value="a">One</ui-button><ui-button value="b">Two</ui-button></ui-toggle-group>`;
      const tabs = (v) => `<ui-tabs aria-label="t" value="${v}"><div data-part="list"><ui-tab value="a">General</ui-tab><ui-tab value="b">Billing</ui-tab></div><ui-tab-panel value="a">A</ui-tab-panel><ui-tab-panel value="b">B</ui-tab-panel></ui-tabs>`;
      const opts = '<ui-option value="a">Apple</ui-option><ui-option value="b">Berry</ui-option><ui-option value="c">Cherry</ui-option>';
      const lb = (a = '') => `<ui-listbox aria-label="l" ${a}>${opts}</ui-listbox>`;
      const sel = (a = '') => `<ui-select aria-label="s" ${a}><div data-part="list">${opts}</div></ui-select>`;
      const combo = `<ui-combobox aria-label="s"><div data-part="list">${opts}</div></ui-combobox>`;
      const menu = (a = '') => `<ui-button id="mb">Menu</ui-button><ui-menu for="mb"><ui-menu-item value="a" ${a}>Grid</ui-menu-item><ui-menu-item value="b">Rulers<ui-menu><ui-menu-item>Inner</ui-menu-item></ui-menu></ui-menu-item></ui-menu>`;
      const bar = '<ui-menubar aria-label="e"><ui-menu-item id="f">File</ui-menu-item><ui-menu for="f"><ui-menu-item>New</ui-menu-item></ui-menu></ui-menubar>';
      const cal = (v, a = '') => `<ui-calendar aria-label="c" value="${v}" ${a}></ui-calendar>`;
      const day = 'ui-calendar [data-part="day"]:not([aria-hidden]) >> nth=9';
      const pages = (c) => `<nav class="pagination" aria-label="p"><ul><li><a href="#1">1</a></li><li><a href="#2" ${c}>2</a></li></ul></nav>`;
      const rows = (a, on) => `<block-index><table data-part="table" class="index"><tbody><tr ${a}><td><a href="#a">Row</a></td><td>${on === undefined ? 'Two' : `<ui-button size="sm" aria-pressed="${on}">Two</ui-button>`}</td></tr></tbody></table></block-index>`;
      const focus = (s, ...keys) => async (p) => { await p.focus(s); for (const k of keys) await p.keyboard.press(k); };
      const opened = (...keys) => async (p) => { await p.click('#mb'); for (const k of keys) await p.keyboard.press(k); await p.mouse.move(399, 399); };
      const onDay = (n, attr) => async (p) => p.evaluate(({ n, attr }) => document.querySelectorAll('ui-calendar [data-part="day"]')[n].setAttribute(attr, attr === 'aria-hidden' ? 'true' : ''), { n, attr });
      const dragOver = async (p) => p.evaluate(() => { const d = new DataTransfer(); d.items.add(new File(['x'], 'x.png', { type: 'image/png' })); document.querySelector('ui-upload').dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: d })); });
      const chosen = (t) => `<ui-${t} aria-label="s" multiple><div data-part="list">${opts}</div></ui-${t}>`;
      const navItem = (c) => `<nav aria-label="n"><a class="nav-item" href="#a" ${c}><span data-part="label">Inbox</span><span data-part="meta">12</span></a></nav>`;
      const navMenu = (c) => `<block-nav-menu aria-label="m"><ul><li><a href="#h" ${c}>Home</a></li></ul></block-nav-menu>`;
      const code = '<ui-otp aria-label="o"></ui-otp>';
      const inCell = (on, ...keys) => async (p) => { await p.focus('ui-otp [data-part="text"]'); if (on) await p.keyboard.type(on); for (const k of keys) await p.keyboard.press(k); };
      // A multiple list opened with its choice already made, the first option active, then the keys.
      const picked = (t, values, ...keys) => async (p) => {
        await p.evaluate(({ t, values }) => { if (values) document.querySelector(`ui-${t}`).values = values; }, { t, values });
        if (t === 'select') { await p.focus('ui-select'); await p.keyboard.press('Enter'); await p.keyboard.press('Home'); }
        else { await p.focus('[data-part="text"]'); await p.keyboard.press('ArrowDown'); }
        for (const k of keys) await p.keyboard.press(k);
      };
      const second = { clip: 'ui-option >> nth=1' }, firstRow = { clip: 'ui-option >> nth=0', pad: 3 }, list = { clip: '[data-part="list"]' }, popup = { clip: 'ui-menu >> nth=0' };
      // [names that run it, label, off, on, { offAct, act, clip }]
      // A disabled part is told by an ink, an invalid box by its border's colour: forced colours replace both.
      const off = (on) => (on ? 'disabled' : '');
      const bulk = (d, a = '') => `<ui-listbox aria-label="l" ${a}><ui-option value="a">Apple</ui-option><ui-option value="b" ${off(d)}>Berry</ui-option></ui-listbox>`;
      const inList = (t, d) => `<ui-${t} aria-label="s" multiple><div data-part="list"><ui-option value="a">Apple</ui-option><ui-option value="b" ${off(d)}>Berry</ui-option></div></ui-${t}>`;
      const items = (d, a = '') => `<ui-button id="mb">Menu</ui-button><ui-menu for="mb"><ui-menu-item value="a">Grid</ui-menu-item><ui-menu-item value="b" ${a} ${off(d)}>Rulers</ui-menu-item></ui-menu>`;
      const tree = (d, a = '', kid = false, all = '') => `<ui-tree aria-label="t" ${a} ${all}><ui-tree-item value="p" ${off(d)} expanded>Parent<div data-part="group"><ui-tree-item value="c" ${off(kid)}>Child</ui-tree-item></div></ui-tree-item></ui-tree>`;
      const leaf = (d, a = '') => `<ui-tree aria-label="t" ${a}><ui-tree-item value="l" ${off(d)}>Leaf</ui-tree-item></ui-tree>`;
      const link = (d) => `<nav class="pagination" aria-label="p"><ul><li><a href="#1" ${d ? 'aria-disabled="true"' : ''}>Previous</a></li></ul></nav>`;
      const enter = async (p) => { await p.focus('ui-select'); await p.keyboard.press('Enter'); };
      const down = async (p) => { await p.focus('[data-part="text"]'); await p.keyboard.press('ArrowDown'); };
      const row = (n, more = {}) => ({ clip: `ui-option >> nth=${n}`, ...more });
      // [the name that runs it, its markup, where focus goes, what marks it invalid]
      const FIELDS = [
        ['input', '<ui-input aria-label="f" value="abc"></ui-input>', 'ui-input [data-part="text"]', 'ui-input'],
        ['textarea', '<ui-textarea aria-label="f" value="abc"></ui-textarea>', 'ui-textarea [data-part="text"]', 'ui-textarea'],
        ['number', '<ui-number aria-label="f" value="2" unit="px"></ui-number>', 'ui-number [data-part="text"]', 'ui-number'],
        ['select', sel(), 'ui-select', 'ui-select'],
        ['combobox', combo, 'ui-combobox [data-part="text"]', 'ui-combobox'],
        ['date-picker', '<ui-date-picker aria-label="f" value="2026-12-10"></ui-date-picker>', 'ui-date-picker [data-part="text"]', 'ui-date-picker'],
        ['listbox', lb(), 'ui-listbox', 'ui-listbox'],
        ['upload', '<ui-upload aria-label="u"></ui-upload>', 'ui-upload [data-part="button"]', 'ui-upload'],
        ['otp', code, 'ui-otp [data-part="text"]', 'ui-otp'],
        ['pattern-password', '<input class="password" type="password" aria-label="f" value="abc">', 'input.password', 'input.password'],
      ];
      const marked = (s) => async (p) => p.evaluate((s) => { const e = document.querySelector(s); if (e.markInvalid) e.markInvalid(true); else e.setAttribute('aria-invalid', 'true'); }, s);
      const both = (at, s) => async (p) => { await marked(s)(p); await p.focus(at); };
      // The whole control with the room its focus ring takes.
      const ringed = { clip: '#c > *', pad: 3 };
      const PAIRS = [
        ...FIELDS.flatMap(([id, markup, at, s]) => [
          [id, `${id} invalid`, markup, markup, { act: marked(s), ...ringed }],
          // Listbox and otp ring the control and, inside it, a row or a slot: only its end edge is compared, where the ring is alone. No such pair for upload: it rings its button, never itself, so an invalid box drawn as a ring could not look focused and the pair could not fail.
          ...(id === 'upload' ? [] : [[id, `${id} invalid against focused`, markup, markup, { offAct: focus(at), act: marked(s), ...ringed, ...(['listbox', 'otp'].includes(id) ? { edge: true, min: 40 } : { min: 200 }) }]]),
          [id, `${id} invalid and focused against focused`, markup, markup, { offAct: focus(at), act: both(at, s), ...ringed }],
        ]),
        ['otp', 'otp active slot against an invalid one', code, code, { offAct: inCell(''), act: marked('ui-otp'), clip: 'ui-otp [data-part="cell"] >> nth=0' }],
        ['otp', 'otp active and invalid slot against an invalid one', code, code, { offAct: marked('ui-otp'), act: both('ui-otp [data-part="text"]', 'ui-otp'), clip: 'ui-otp [data-part="cell"] >> nth=0' }],
        ['listbox option', 'option disabled', bulk(false), bulk(true), row(1)],
        ['listbox option', 'option disabled on a selected row', bulk(false, 'value="b"'), bulk(true, 'value="b"'), row(1)],
        ['listbox option', 'option disabled on a selected row of a flush list', bulk(false, 'flush value="b"'), bulk(true, 'flush value="b"'), row(1)],
        ['select option', 'select disabled option', inList('select', false), inList('select', true), row(1, { offAct: enter, act: enter })],
        ['combobox option', 'combobox disabled option', inList('combobox', false), inList('combobox', true), row(1, { offAct: down, act: down })],
        ['menu menu-item', 'menu item disabled', items(false), items(true), { offAct: opened(), act: opened(), clip: 'ui-menu-item[value="b"]' }],
        ['menu menu-item', 'menu item disabled while checked', items(false, 'type="checkbox" checked'), items(true, 'type="checkbox" checked'), { offAct: opened(), act: opened(), clip: 'ui-menu-item[value="b"]' }],
        ['tree tree-item', 'tree item disabled', leaf(false), leaf(true)],
        ['tree tree-item', 'tree item disabled on a selected row', leaf(false, 'value="l"'), leaf(true, 'value="l"')],
        ['tree tree-item', 'tree item disabled, a parent', tree(false), tree(true)],
        ['tree tree-item', 'tree disabled as a whole', tree(false), tree(false, '', false, 'disabled')],
        ['pattern-pagination', 'pagination link disabled', link(false), link(true)],
        ['checkbox', 'checkbox checked', cb(), cb('checked')], ['checkbox', 'checkbox mixed', cb(), cb('indeterminate')], ['checkbox', 'checkbox disabled checked', cb('disabled'), cb('checked disabled')],
        ...['', 'primary', 'quiet', 'text'].map((v) => ['button', `button ${v || 'default'} pressed`, btn(v, false), btn(v, true)]),
        ['button', 'button sm pressed', btn('', false, 'size="sm"'), btn('', true, 'size="sm"')], ['button', 'button disabled pressed', btn('', false, 'disabled'), btn('', true, 'disabled')],
        ['toggle-group', 'toggle group value', tg(''), tg('b')],
        ['tab tabs', 'tab selected', tabs('a'), tabs('b'), list],
        ['listbox option', 'listbox selected', lb(), lb('value="b"')], ['listbox option', 'listbox flush selected', lb('flush'), lb('flush value="b"')], ['listbox option', 'listbox multiple selected', lb('multiple'), lb('multiple value="b"')],
        // Four looks of one row, plain, active, selected and both, flush too: the list has focus on both sides, so only the rows' own drawing differs, and the active row is two down where it is not the row pictured. Most hold without the forced rules; 'active against selected and active' does not.
        ...['', 'flush'].flatMap((f) => [
          ['listbox option', `listbox ${f} active against selected`, lb(`${f} multiple`), lb(`${f} multiple value="a"`), { offAct: focus('ui-listbox'), act: focus('ui-listbox', 'ArrowDown', 'ArrowDown'), ...firstRow }],
          ['listbox option', `listbox ${f} selected against selected and active`, lb(`${f} multiple value="a"`), lb(`${f} multiple value="a"`), { offAct: focus('ui-listbox', 'ArrowDown', 'ArrowDown'), act: focus('ui-listbox'), ...firstRow }],
          ['listbox option', `listbox ${f} active against selected and active`, lb(`${f} multiple`), lb(`${f} multiple value="a"`), { offAct: focus('ui-listbox'), act: focus('ui-listbox'), ...firstRow }],
        ]),
        ...['select', 'combobox'].flatMap((t) => [
          [`${t} option`, `${t} multiple chosen option`, chosen(t), chosen(t), { offAct: picked(t), act: picked(t, ['b']), ...second }],
          [`${t} option`, `${t} multiple active against selected and active`, chosen(t), chosen(t), { offAct: picked(t, null, 'ArrowDown'), act: picked(t, ['b'], 'ArrowDown'), ...second }],
          [`${t} option`, `${t} multiple selected against selected and active`, chosen(t), chosen(t), { offAct: picked(t, ['b']), act: picked(t, ['b'], 'ArrowDown'), ...second }],
        ]),
        ['select option', 'select active option', sel(), sel(), { offAct: focus('ui-select', 'Enter'), act: focus('ui-select', 'Enter', 'ArrowDown'), ...list }],
        ['combobox option', 'combobox active option', combo, combo, { offAct: focus('[data-part="text"]', 'ArrowDown'), act: focus('[data-part="text"]', 'ArrowDown', 'ArrowDown'), ...list }],
        ['menu menu-item', 'menu active item', menu(), menu(), { offAct: opened(), act: opened('ArrowDown'), ...popup }],
        ['menu menu-item', 'menu item with its submenu open', menu(), menu(), { offAct: opened(), act: opened('ArrowDown', 'ArrowRight'), clip: 'ui-menu-item[value="b"]' }],
        ['menubar menu-item', 'menubar active item', bar, bar, { act: focus('#f'), clip: '#f' }],
        ['calendar', 'calendar chosen day', cal('2026-12-20'), cal('2026-12-10'), { clip: day }],
        ['calendar', 'calendar today', cal('2026-12-20'), cal('2026-12-20'), { act: onDay(10, 'data-today'), clip: 'ui-calendar [data-part="day"] >> nth=10' }],
        ['calendar', 'calendar range middle', cal('2026-12-20/2026-12-22', 'range'), cal('2026-12-08/2026-12-12', 'range'), { clip: day }],
        ['calendar', 'calendar range end against middle', cal('2026-12-08/2026-12-12', 'range'), cal('2026-12-08/2026-12-10', 'range'), { clip: day }],
        ['calendar', 'calendar day of another month', cal('2026-12-20'), cal('2026-12-20'), { act: onDay(9, 'aria-hidden'), clip: 'ui-calendar [data-part="day"] >> nth=9' }],
        ['pattern-pagination', 'pagination current page', pages(''), pages('aria-current="page"')],
        ['block-index', 'block-index previewed row', rows(''), rows('data-previewed'), { clip: 'tr' }],
        ['block-index button', 'block-index pressed button in a previewed row', rows('data-previewed', false), rows('data-previewed', true), { clip: 'ui-button' }],
        ['pattern-nav-item', 'nav item current page', navItem(''), navItem('aria-current="page"')],
        ['block-nav-menu', 'nav menu current link', navMenu(''), navMenu('aria-current="page"'), { clip: 'a' }],
        ['otp', 'otp active slot', code, code, { offAct: inCell(''), act: inCell('1'), clip: 'ui-otp [data-part="cell"] >> nth=1' }],
        ['upload', 'upload with files dragged over it', '<ui-upload aria-label="u"></ui-upload>', '<ui-upload aria-label="u"></ui-upload>', { act: dragOver }],
      ].filter(([ids]) => !partial || ids.split(' ').some((n) => only.has(n)));
      const fp = await context.newPage();
      const line = `${name}: under forced colours each state told by a ground or an ink elsewhere is still told (${PAIRS.length} pairs, off and on, painted)` + (name === 'webkit' ? ' (Playwright\'s WebKit forces no colour: there this line holds only that the rules leave each pair apart)' : '');
      const caveat = name === 'webkit' ? ' (Playwright\'s WebKit forces no colour, so the old CSS passes this here too)' : '';
      try {
        const url = `${base}/__forced-states.html`;
        const css = ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', ...['button', 'toggle-group', 'toggle', 'checkbox', 'tab', 'tab-panel', 'tabs', 'option', 'listbox', 'text-field/text-field', 'select', 'combobox', 'popover', 'menu', 'menu-item', 'menubar', 'calendar', 'upload', 'otp', 'input', 'textarea', 'number', 'date-picker', 'tree', 'tree-item']
          .map((c) => `kit/components/${c.includes('/') ? c : `${c}/${c}`}.css`), 'kit/patterns/pagination/pagination.css', 'kit/patterns/index/index.css', 'kit/blocks/index/index.css', 'kit/patterns/nav-item/nav-item.css', 'kit/blocks/nav-menu/nav-menu.css', 'kit/patterns/password/password.css', 'kit/patterns/badge/badge.css'];
        const tags = ['ui-input', 'ui-textarea', 'ui-number', 'ui-date-picker', 'ui-tree', 'ui-tree-item', 'ui-otp', 'block-nav-menu', 'ui-button', 'ui-toggle-group', 'ui-checkbox', 'ui-tab', 'ui-tab-panel', 'ui-tabs', 'ui-option', 'ui-listbox', 'ui-select', 'ui-combobox', 'ui-menu', 'ui-menu-item', 'ui-menubar', 'ui-calendar', 'ui-upload'];
        await fp.route(url, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8">' + css.map((c) => `<link rel="stylesheet" href="${base}/${c}">`).join('')
          + '<style>body { margin: 0; padding: 8px; background: Canvas; } #c { width: 300px; min-height: 40px; } ui-option { --option-selected-font-weight: 400; } a.nav-item { --pattern-nav-item-current-font-weight: 400; } block-nav-menu { --block-nav-menu-current-font-weight: 400; } ui-option { --option-disabled-fg: var(--color-ink); } ui-menu-item { --menu-item-disabled-fg: var(--color-ink); } ui-tree-item { --tree-item-disabled-fg: var(--color-ink); } nav.pagination { --pattern-pagination-disabled-fg: var(--color-ink); } ui-calendar { --calendar-radius: 0px; }</style><div id="c" class="scope" style="font-size:14px"></div>'
          + `<script type="module">${tags.map((t) => `import '${base}/${defineOf[t]}';`).join(' ')}</script>` }));
        await fp.setViewportSize({ width: 400, height: 500 });
        await fp.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' }).catch(() => {});
        await fp.goto(url, { waitUntil: 'load' });
        await fp.waitForFunction((tags) => tags.every((t) => customElements.get(t)), tags);
        if (await fp.evaluate(() => matchMedia('(forced-colors: active)').matches)) {
          const take = async (markup, act, clip = '#c', pad = 0, edge = false) => {
            await fp.evaluate(async (m) => { const c = document.getElementById('c'); c.innerHTML = m; for (const e of c.querySelectorAll('*')) if (e.localName.includes('-')) await e.settled; }, markup);
            if (act) await act(fp);
            await fp.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
            const at = fp.locator(clip).first();
            // With a pad, the room around the box too: a row's ring is drawn outside it.
            const box = pad ? await at.boundingBox() : null, shot = { animations: 'disabled', timeout: 5000 };
            const png = box ? await fp.screenshot({ ...shot, clip: edge ? { x: box.x + box.width - 1, y: box.y - pad, width: pad + 1, height: box.height + 2 * pad } : { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad } }) : await at.screenshot(shot);
            return { png, text: await at.textContent() };
          };
          // How many pixels of two pictures of one size differ.
          const differing = (a, b) => fp.evaluate(async (pngs) => {
            const [x, y] = await Promise.all(pngs.map(async (png) => { const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()); const cx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); cx.drawImage(bmp, 0, 0); return cx.getImageData(0, 0, bmp.width, bmp.height).data; }));
            let n = x.length === y.length ? 0 : Infinity;
            for (let i = 0; i < x.length && n < Infinity; i += 4) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2]) n++;
            return n;
          }, [a.toString('base64'), b.toString('base64')]);
          const same = [];
          for (const [, label, off, on, o = {}] of PAIRS) {
            try {
              const a = await take(off, o.offAct, o.clip, o.pad, o.edge), b = await take(on, o.act, o.clip, o.pad, o.edge);
              if (a.text !== b.text) same.push(`${label}: its text is "${a.text}" off and "${b.text}" on, so the fixture compares two things`);
              else if (a.png.equals(b.png)) same.push(`${label}: off and on are one picture`);
              else if (o.min && await differing(a.png, b.png) < o.min) same.push(`${label}: off and on differ by fewer than ${o.min} pixels`);
            } catch (e) { same.push(`${label}: threw ${first(e)}`); }
          }
          check(!same.length, line, `${same.join('; ')}. The component's own stylesheet needs a rule inside @media (forced-colors: active): a line or a ring in currentcolor with forced-color-adjust: none, then preserve-parent-color, for a state told by a ground, and visibility: hidden for a mark hidden by colour`);
          const twice = [await take(btn('', true), null), await take(btn('', true), null)];
          check(twice[0].png.equals(twice[1].png), `${name}: the forced-colours pictures of one element drawn twice are the same, so a difference is the state's, on fixtures${name === 'webkit' ? ' (Playwright\'s WebKit forces no colour)' : ''}`, 'two pictures of one pressed button differ: the comparison would pass any pair');
          if (!partial || only.has('listbox') || only.has('tree-item')) {
            // A disabled part in a disabled whole is dimmed once.
            const once = [];
            const same = async (what, a, b, clip) => { const x = await take(a, null, clip), y = await take(b, null, clip); if (!x.png.equals(y.png)) once.push(what); };
            await same('an option of a disabled listbox', bulk(false, 'disabled'), bulk(true, 'disabled'), 'ui-option >> nth=1');
            await same('a tree item under a disabled one', tree(false, '', true), tree(true, '', true), 'ui-tree-item >> nth=1');
            await same('an enabled tree item under a disabled one', tree(false), tree(true), 'ui-tree-item >> nth=1');
            check(!once.length, `${name}: under forced colours a disabled part in a disabled whole is dimmed once${caveat}`, `${once.join(' and ')} is drawn dimmer than the whole: kit/components/listbox/listbox.css dims its disabled option only when the list is not, and kit/components/tree-item/tree-item.css draws the letters of a disabled row's group whole again`);
          }
          {
            // A marked part is left unforced: none of the page's colours may show through it, so a page pinned light and one pinned dark are one picture. Only Chromium computes a pinned scheme under forced colours, so only there can the line fail by colour.
            const pinned = [], themed = async (theme, ...a) => { await fp.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); return take(...a); };
            const hinted = (m) => m.replace(' value="abc"', ' placeholder="Name"').replace(' value="2"', ' placeholder="Count"').replace(' value="2026-12-10"', ' placeholder="Day"');
            const LOOKS = [...FIELDS.map(([id, markup, , s]) => [id, hinted(markup), marked(s)]), ['tree tree-item', '<ui-tree aria-label="t" value="a"><ui-tree-item value="a" disabled>Leaf <span class="badge">New</span></ui-tree-item></ui-tree>', null],
              // The parts a field draws in a colour of its own: an affix, a unit's key, a placeholder.
              ['input', '<ui-input aria-label="f" value="v"><span>https://</span><kbd>K</kbd></ui-input>', marked('ui-input')],
              ['select', `<ui-select aria-label="s" placeholder="Pick one"><div data-part="list"><ui-option value="a">Apple</ui-option></div></ui-select>`, marked('ui-select')],
              ['combobox', '<ui-combobox aria-label="s" placeholder="Pick"><div data-part="list"><ui-option value="a">Apple</ui-option></div></ui-combobox>', marked('ui-combobox')],
              ['upload', '<ui-upload aria-label="u" placeholder="PNG or JPEG"><span>Images</span></ui-upload>', marked('ui-upload')]];
            for (const [ids, markup, act] of LOOKS) if (!partial || ids.split(' ').some((n) => only.has(n))) { const x = await themed('light', markup, act), y = await themed(name === 'webkit' ? 'light' : 'dark', markup, act); if (!x.png.equals(y.png)) pinned.push(ids); }
            await fp.evaluate(() => document.documentElement.removeAttribute('data-theme'));
            check(!pinned.length, `${name}: under forced colours a marked part shows no colour of the page's (a page pinned light and one pinned dark are one picture)${name === 'chromium' ? '' : ' (a line that can fail only in Chromium)'}`, `${[...new Set(pinned)].join(', ')}: a part drawn with forced-color-adjust: none keeps an author colour; give it color: inherit, background: none or forced-color-adjust: auto inside @media (forced-colors: active)`);
          }
          if (!partial || only.has('otp')) {
            // The text part lies over the slots: a plate painted behind its text cuts their borders and the active one's ring, so a filled code is the same picture with the part hidden.
            const shown = await take(code, inCell('12'), 'ui-otp [data-part="cells"]');
            await fp.evaluate(() => { document.querySelector('ui-otp > [data-part="text"]').style.opacity = '0'; });
            const hidden = await fp.locator('ui-otp [data-part="cells"]').screenshot({ animations: 'disabled', timeout: 5000 });
            check(shown.png.equals(hidden), `${name}: under forced colours the text over a ui-otp's slots paints nothing across them${caveat}`, 'the slots differ with the text part hidden: kit/components/otp/otp.css leaves [data-part="text"] unforced under forced colours, its letters clear');
          }
          if (!partial || only.has('checkbox')) {
            // The unchecked mark is an empty box: every pixel inside its border is one colour (a checked one, beside it, is not, so the reading can see a tick), and the whole mark is not (its border is drawn).
            const colours = async (markup, whole = false) => {
              await take(markup, null);
              const png = (await fp.locator('ui-checkbox > [data-part="mark"]').screenshot()).toString('base64');
              return fp.evaluate(async ({ png, whole }) => {
                const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
                const cx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); cx.drawImage(bmp, 0, 0);
                const q = whole ? 0 : Math.ceil(bmp.width / 4), d = cx.getImageData(q, q, bmp.width - 2 * q, bmp.height - 2 * q).data, seen = new Set();
                for (let i = 0; i < d.length; i += 4) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`);
                return seen.size;
              }, { png, whole });
            };
            const empty = await colours(cb()), ticked = await colours(cb('checked')), box = await colours(cb(), true);
            check(empty === 1 && ticked > 1 && box > 1, `${name}: under forced colours an unchecked ui-checkbox's mark is an empty box, and a checked one's is not empty${caveat}`, `inside its border the unchecked mark has ${empty} colours (want 1), the checked one ${ticked} (want more), the whole unchecked mark ${box} (want more: its border): under forced colours kit/components/checkbox/checkbox.css must hide the unchecked glyph with visibility: hidden and give the mark color: inherit, or Firefox draws no border`);
          }
        } else say('note', `${name}: forced colours cannot be emulated here, so the states under them are not tested`, console);
      } catch (e) { check(false, line, `threw ${first(e)}`); }
      finally { await fp.close().catch(() => {}); }
    }
    if (named({ key: 'pattern-separator', layer: 'patterns' })) {
      // A rule drawn by its ground vanishes where forced colours replace grounds, and a computed style cannot say so in every engine: read from a screenshot. Chromium and Firefox force the palette; Playwright's WebKit matches the query and forces none.
      const sp = await context.newPage();
      try {
        await sp.emulateMedia({ forcedColors: 'active' }).catch(() => {});
        await sp.setContent(['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'kit/patterns/separator/separator.css', 'kit/components/menu/menu.css'].map((p) => `<link rel="stylesheet" href="${base}/${p}">`).join('')
          + '<style>body { margin: 0; background: Canvas; } #row { display: flex; height: 40px; } ui-menu { inset: 200px auto auto 100px !important; width: 100px !important; }</style><div class="scope" style="font-size:14px;width:200px;padding:20px"><hr class="separator" id="h"><div id="row"><i style="width:20px"></i><hr class="separator" aria-orientation="vertical" id="v"></div><ui-menu popover="manual"><hr id="m"></ui-menu></div>', { waitUntil: 'load' });
        const marks = await sp.evaluate(() => (document.querySelector('ui-menu').showPopover(), { forced: matchMedia('(forced-colors: active)').matches, at: ['h', 'v', 'm'].map((id) => { const r = document.getElementById(id).getBoundingClientRect(); return { id, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }) }));
        if (marks.forced) {
          const png = (await sp.screenshot()).toString('base64');
          const lost = await sp.evaluate(async ({ png, at }) => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
            const cx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d'); cx.drawImage(bmp, 0, 0);
            const px = (x, y) => [...cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data], ground = px(1, 1);
            return at.filter((m) => px(m.x, m.y).every((v, i) => Math.abs(v - ground[i]) <= 12)).map((m) => m.id);
          }, { png, at: marks.at });
          check(!lost.length, `${name}: under forced colours the separator, level and upright, and a menu's hr are still drawn`, `not drawn: ${lost.join(', ')} (h level, v upright, m the menu's). The @media (forced-colors: active) rules in separator.css and menu.css must keep the rule's paint`);
        } else say('note', `${name}: forced colours cannot be emulated here, so the separators under them are not tested`, console);
      } finally { await sp.close().catch(() => {}); }
    }
    if (named({ key: 'pattern-table', layer: 'patterns' })) {
      // L-072: the table's marks (the sort carets, ascending, descending and unsorted, and the grabber) are masks, so a computed style cannot say what they paint. Read from a screenshot of a table at 22px
      // text, light and dark, and under forced colours (Chromium and Firefox force the palette; Playwright's WebKit matches the forced-colors query and forces no colour: there this line holds the rule's order and `currentcolor`, not the forced palette): each mark paints in its own box, as a glyph and not a filled square (a mask lost leaves a square), and nothing in the 3px beside it.
      const tp = await context.newPage();
      const shotMarks = async (scheme, forced) => {
        await tp.emulateMedia({ colorScheme: scheme, forcedColors: forced ? 'active' : null }).catch(() => {});
        const html = ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/patterns/badge/badge.css', 'kit/patterns/table/table.css'].map((p) => '<link rel="stylesheet" href="' + base + '/' + p + '">').join('')
          + '<style>html { color-scheme: ' + scheme + '; } body { margin: 0; padding: 24px; background: Canvas; }</style>'
          + '<div class="scope" style="font-size:22px;width:880px"><table class="table"><caption>Settings</caption><thead><tr><th scope="col" data-grab aria-sort="ascending" id="a"><button type="button">Name</button></th><th scope="col" aria-sort="none" id="n"><button type="button">Status</button></th><th scope="col" data-figure aria-sort="descending" id="d"><button type="button">Default</button></th></tr></thead><tbody><tr><td>size</td><td>New</td><td data-figure>14</td></tr></tbody></table></div>';
        await tp.setContent(html, { waitUntil: 'load' });
        await tp.evaluate(() => document.fonts.ready);
        const marks = await tp.evaluate(() => [['a', '::before'], ['a', '::after'], ['n', '::after'], ['d', '::after']].map(([id, ps]) => {
          const e = document.getElementById(id), c = getComputedStyle(e, ps), w = parseFloat(c.width), gap = parseFloat(ps === '::before' ? c.marginRight : c.marginLeft);
          const t = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); const tr = r.getBoundingClientRect();
          return { id, ps, w, x0: ps === '::before' ? tr.left - gap - w : tr.right + gap, top: t.top, bottom: t.bottom, content: c.content, bg: c.backgroundColor, ink: getComputedStyle(e).color, forced: matchMedia('(forced-colors: active)').matches };
        }));
        const png = (await tp.screenshot({ clip: { x: 0, y: 0, width: 1000, height: 200 } })).toString('base64');
        const rows = await tp.evaluate(async ({ png, marks }) => {
          const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
          const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const g = cx.getImageData(2, 2, 1, 1).data;
          const ink = (x, y) => { const d = cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data; return Math.max(Math.abs(d[0] - g[0]), Math.abs(d[1] - g[1]), Math.abs(d[2] - g[2])) > 12; };
          const out = [];
          for (const m of marks) {
            let inside = 0, outside = 0;
            for (let y = Math.ceil(m.top); y < m.bottom - 2; y++) for (let x = Math.floor(m.x0 - 3); x < m.x0 + m.w + 3; x++) if (ink(x, y)) { if (x < m.x0 - 0.5 || x > m.x0 + m.w + 0.5) outside++; else inside++; }
            if (m.content === 'none' || m.content === 'normal') out.push(m.id + m.ps + ' has no box (content ' + m.content + ')');
            else if (inside < m.w) out.push(m.id + m.ps + ' paints ' + inside + ' pixels in its ' + m.w + 'px box: not drawn');
            else if (inside > 0.8 * m.w * m.w) out.push(m.id + m.ps + ' paints ' + inside + ' pixels of its ' + m.w + 'px square: it is filled, not a glyph');
            if (outside) out.push(m.id + m.ps + ' paints ' + outside + ' pixels outside its box');
            if (m.forced && m.bg !== m.ink) out.push(m.id + m.ps + ' is ' + m.bg + ' under forced colours, not its heading\'s forced text colour ' + m.ink + ' (L-199)');
          }
          return { rows: out, forced: marks[0].forced };
        }, { png, marks });
        return rows;
      };
      try {
        for (const scheme of ['light', 'dark']) {
          const { rows } = await shotMarks(scheme, false);
          check(!rows.length, name + ': pattern-table: the sort carets and the grabber paint inside their box and nothing outside it, at 22px, ' + scheme, rows.join('; ') + '. The mask-image of th::after and th[data-grab]::before in kit/patterns/table/table.css is lost or leaks, or the mark has no colour');
        }
        const { rows, forced } = await shotMarks('light', true);
        if (forced) check(!rows.length, name + ': pattern-table: under forced colours each mark still paints' + (name === 'webkit' ? ' (Playwright\'s WebKit matches the forced-colors query and forces no colour: there this line holds the rule\'s order and currentcolor, not the forced palette)' : ''), rows.join('; ') + '. The @media (forced-colors: active) rule in kit/patterns/table/table.css must give each mark forced-color-adjust: none, then preserve-parent-color, color: inherit and background-color: currentcolor, and come after the rules that set the mark\'s background, or the mask is blanked or takes the page\'s ink');
        else say('note', name + ': the forced-colors query does not match here, so the table marks under forced colours are not tested', console);
      } finally { await tp.close().catch(() => {}); }
    }
    if (named({ layer: 'components', id: 'listbox' })) {
      // L-199 (D66, D115): a flush listbox's active row under forced colours. Its text and inset line must be the system's text colour (the list's own forced colour, never the page's ink: Chromium
      // keeps an author colour under `forced-color-adjust: none` unless `preserve-parent-color` follows it), and the line must paint against the row. Playwright's WebKit matches the forced-colors query and forces no colour: there this line holds the rule's order and `currentcolor`, not the forced palette; an engine whose query does not match prints a note.
      const lp = await context.newPage();
      try {
        const url = `${base}/__flush-listbox-forced.html`;
        await lp.route(url, (r) => r.fulfill({ contentType: 'text/html', body: ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/components/option/option.css', 'kit/components/listbox/listbox.css'].map((x) => `<link rel="stylesheet" href="${base}/${x}">`).join('')
          + `<style>body { margin: 0; padding: 24px; background: Canvas; }</style><div class="scope" style="font-size:22px;width:300px"><ui-listbox flush aria-label="Letters"><ui-option id="a">Alpha</ui-option><ui-option id="b" selected>Beta</ui-option><ui-option id="c">Gamma</ui-option></ui-listbox></div>`
          + `<script type="module">import '${base}/${defineOf['ui-option']}'; import '${base}/${defineOf['ui-listbox']}';</script>` }));
        const rows = []; let forced = false;
        for (const [sys, pageScheme] of [['light', 'dark'], ['dark', 'light']]) {
          await lp.emulateMedia({ colorScheme: sys, forcedColors: 'active' }).catch(() => {});
          await lp.goto(url, { waitUntil: 'load' });
          await lp.waitForFunction(() => customElements.get('ui-listbox') && customElements.get('ui-option'));
          await lp.evaluate((s) => { document.documentElement.style.colorScheme = s; }, pageScheme);
          for (const [id, keys] of [['a', ['Home']], ['b', ['Home', 'ArrowDown']]]) {
            await lp.focus('ui-listbox'); for (const k of keys) await lp.keyboard.press(k);
            await lp.waitForFunction((id) => document.getElementById(id).matches(':state(active)'), id);
            const m = await lp.evaluate((id) => {
              const o = document.getElementById(id), r = o.getBoundingClientRect(), st = getComputedStyle(o);
              return { forced: matchMedia('(forced-colors: active)').matches, color: st.color, list: getComputedStyle(o.parentElement).color, shadow: st.boxShadow, x: r.left, y: r.top + r.height / 2, w: r.width };
            }, id);
            forced = m.forced; if (!m.forced) continue;
            if (m.color !== m.list) rows.push(`${sys} system, row ${id}: its text is ${m.color}, not the list's forced ${m.list}`);
            if (!m.shadow.startsWith(m.list) || !m.shadow.includes('inset')) rows.push(`${sys} system, row ${id}: its inset line is ${m.shadow}, not ${m.list} inset`);
            const png = (await lp.screenshot({ clip: { x: 0, y: 0, width: 400, height: 300 } })).toString('base64');
            const got = await lp.evaluate(async ({ png, m }) => {
              const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
              const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
              const px = (x, y) => cx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
              const lum = (p) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(p[0]) + 0.7152 * f(p[1]) + 0.0722 * f(p[2]); };
              const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
              // the row's own ground, painted (the author's tint on a selected row, else the list's), against its text colour (its computed colour drawn on a pixel) and its inset line at the row's edge
              const ground = px(m.x + m.w - 20, m.y), ink = (() => { cx.fillStyle = m.color; cx.fillRect(0, 0, 1, 1); return cx.getImageData(0, 0, 1, 1).data; })();
              const line = px(m.x + 1, m.y);
              return { text: ratio(ink, ground), line: ratio(line, ground) };
            }, { png, m });
            if (!(got.text >= 4.5)) rows.push(`${sys} system, row ${id}: its text is ${got.text.toFixed(2)}:1 against the row's own ground, under 4.5`);
            if (!(got.line >= 3)) rows.push(`${sys} system, row ${id}: its inset line is ${got.line.toFixed(2)}:1 against the row's own ground at the row's edge, under 3`);
          }
        }
        if (forced) check(!rows.length, `${name}: ui-listbox flush: under forced colours the active row, unselected and selected, has the system's text colour and a painted inset line, whichever scheme the page pins`, `${rows.join('; ')}. The @media (forced-colors: active) rule in kit/components/listbox/listbox.css needs forced-color-adjust: none, then forced-color-adjust: preserve-parent-color (Firefox does not parse it), color: inherit an inset line in currentcolor, and a selected row with no background of its own (its tint under the other scheme's forced text colour is unreadable)`);
        else say('note', `${name}: the forced-colors query does not match here, so the flush listbox's forced-colours row is not tested`, console);
      } finally { await lp.close().catch(() => {}); }
    }
    if (named({ layer: 'components', id: 'treegrid' })) {
      // L-158: the tree grid's caret is a clip of an outline, so a box cannot say where it is drawn (a clip moved by 3px or a `top` on the rule leaves every box where it was). Read from a screenshot at 10, 14 and 22px:
      // the ink between the cell's start and its label is the caret, and its middle (the weight-centred row of its pixels) is the label's middle within half a pixel, on a row of text alone and on a line made taller by an inline-block.
      const cp = await context.newPage();
      try {
        const rows = [];
        for (const f of [10, 14, 22]) for (const [what, inner] of [['text alone', ''], ['an inline-block two lines tall', ' <span style="display:inline-block;height:2lh;width:2em"></span>']]) {
          const html = ['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.motion.css', 'tokens/reset.css', 'kit/patterns/index/index.css', 'kit/components/treegrid/treegrid.css'].map((p) => '<link rel="stylesheet" href="' + base + '/' + p + '">').join('')
            + '<style>html { color-scheme: light; } body { margin: 0; padding: 24px; background: Canvas; }</style>'
            + '<div class="scope" style="font-size:' + f + 'px;width:50em"><ui-treegrid aria-label="Files"><table class="index"><thead><tr><th>Name</th></tr></thead><tbody><tr id="kit" aria-expanded="false"><td id="c"><span id="lab">kit</span>' + inner + '</td></tr><tr aria-level="2"><td>core</td></tr></tbody></table></ui-treegrid></div>';
          await cp.setContent(html, { waitUntil: 'load' });
          await cp.evaluate(() => document.fonts.ready);
          const g = await cp.evaluate(() => { const c = document.getElementById('c').getBoundingClientRect(), l = document.getElementById('lab').getBoundingClientRect(); return { x0: c.left, x1: l.left, xr: c.right - 3, top: c.top, bottom: c.bottom, mid: l.top + l.height / 2 }; });
          const png = (await cp.screenshot({ clip: { x: 0, y: 0, width: 1300, height: 300 } })).toString('base64');
          const got = await cp.evaluate(async ({ png, g }) => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
            const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
            const bg = cx.getImageData(2, 2, 1, 1).data; let sum = 0, weighted = 0;
            const far = (y) => { const d = cx.getImageData(Math.floor(g.xr), y, 1, 1).data; return Math.max(Math.abs(d[0] - bg[0]), Math.abs(d[1] - bg[1]), Math.abs(d[2] - bg[2])) > 12; }; // a row ruled across the cell is the line, not the caret
            for (let y = Math.floor(g.top); y < Math.ceil(g.bottom); y++) if (!far(y)) for (let x = Math.ceil(g.x0 + 1); x < Math.floor(g.x1 - 1); x++) { const d = cx.getImageData(x, y, 1, 1).data, w = Math.max(Math.abs(d[0] - bg[0]), Math.abs(d[1] - bg[1]), Math.abs(d[2] - bg[2])); sum += w; weighted += w * (y + 0.5); }
            return { sum, y: sum ? weighted / sum : null };
          }, { png, g });
          // A row of pixels is centred at .5: a label whose middle falls between two rows is 0.5 from both, and a float read of it can be 0.5000x, so the bound is half a pixel and a hundredth (L-397).
          if (!got.sum) rows.push(f + 'px ' + what + ': no caret is drawn before the label');
          else if (!(Math.abs(got.y - g.mid) <= 0.5 + 0.01)) rows.push(f + 'px ' + what + ': the drawn caret is ' + (got.y - g.mid).toFixed(2) + 'px from its label\'s middle');
        }
        check(!rows.length, name + ': ui-treegrid: the caret as drawn (its painted pixels) is within half a pixel of its label\'s middle, at 10, 14 and 22px', rows.join('; ') + '. The caret rule in kit/components/treegrid/treegrid.css moves the paint (a clip, a top, a transform) off the box the layout test reads');
      } finally { await cp.close().catch(() => {}); }
    }
    if (!only || only.has('materials')) {
      // Reduced transparency: the glass materials are solid. Only Chromium's protocol sets the preference (Playwright has no option for it); the fixture is the same page without it, which must be see-through. Firefox and WebKit do not know the query (neither of its values matches, 2026-12-20): glass stays see-through there.
      const cdp = name === 'chromium' ? await context.newPage() : null;
      if (cdp) try {
        const session = await context.newCDPSession(cdp);
        await cdp.setContent(['tokens/tokens.geometry.css', 'tokens/tokens.color.css', 'tokens/tokens.theme-glass.css', 'kit/components/button/button.css', 'kit/components/card/card.css', 'kit/components/menu/menu.css'].map((p) => `<link rel="stylesheet" href="${base}/${p}">`).join('')
          + ['frosted-glass', 'liquid-glass'].map((m) => `<div class="scope" data-material="${m}" style="font-size:14px"><ui-button>Go</ui-button><ui-card>Lifted</ui-card><ui-card level="dialog">Floating</ui-card><ui-menu style="display:block">Menu</ui-menu></div>`).join(''), { waitUntil: 'load' });
        await cdp.evaluate(() => { document.documentElement.dataset.affineTheme = 'glass'; });
        const faces = async (scheme, value) => {
          await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-transparency', value }] });
          return cdp.evaluate(() => {
            const cx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
            const alpha = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return cx.getImageData(0, 0, 1, 1).data[3]; };
            return { on: matchMedia('(prefers-reduced-transparency: reduce)').matches, rows: [...document.querySelectorAll('[data-material] > *')].map((el) => { const s = getComputedStyle(el); return { what: `${el.parentElement.dataset.material} ${el.localName}${el.getAttribute('level') ? ' floating' : ''}`, alpha: alpha(s.backgroundColor), filter: s.backdropFilter }; }) };
          });
        };
        const bad = [];
        for (const scheme of ['light', 'dark']) {
          const less = await faces(scheme, 'reduce'), plain = await faces(scheme, 'no-preference');
          if (!less.on || plain.on || less.rows.length !== 8) bad.push(`${scheme}: the preference was not set, or ${less.rows.length} of 8 surfaces were read`);
          for (const r of less.rows) if (r.alpha !== 255 || r.filter !== 'none') bad.push(`${scheme}: ${r.what} has alpha ${r.alpha} of 255 and backdrop-filter ${r.filter}`);
          for (const r of plain.rows) if (r.alpha === 255) bad.push(`${scheme}: with no preference ${r.what} is already solid: the line reads nothing`);
        }
        check(!bad.length, `${name}: materials: under prefers-reduced-transparency a button, a card, a dialog surface and a menu are solid and unfiltered under both glass materials, light and dark, in the Glass theme; see-through without it`, `${bad.slice(0, 6).join('; ')}. The @media (prefers-reduced-transparency: reduce) block in tokens/materials/materials.css must come last and set the faces to the whole rung`);
      } finally { await cdp.close().catch(() => {}); }
      else say('note', `${name}: ${await page.evaluate(() => ['reduce', 'no-preference'].some((v) => matchMedia(`(prefers-reduced-transparency: ${v})`).matches)) ? 'knows prefers-reduced-transparency now and nothing here sets it: its solid glass is not tested' : 'does not know prefers-reduced-transparency, so glass stays see-through there'}`, console);
      // L-118 (D90): the rim is the border, one stroke. Read from painted pixels at 3x, each edge's midpoint (mean of five points along it) at half a border width of depth, then at 1.5 to 4.5: under each
      // lit material, in both schemes, a card, a default button and a primary button are brighter in the middle of the top and left stroke than just inside it; an input's stroke is its own edge colour; and on no edge
      // is there a second line within three border widths inside the stroke (a depth brighter, or darker, than the depths on both sides of it, or a bright one beside the stroke that ends at once where a falloff fades). The fixture draws the look before L-118 (a clear edge, an inset lit line inside it).
      const rp3 = await browser.newPage({ deviceScaleFactor: 3, viewport: { width: 640, height: 200 } });
      const rimShot = async (material, scheme, old) => {
        await rp3.evaluate(async ({ material, scheme, old }) => {
          document.documentElement.style.colorScheme = scheme;
          document.body.innerHTML = `<div id="rim" class="scope" data-material="${material}" style="position:fixed;inset:0;font-size:14px;background:var(--color-mid)">
            <ui-card id="card" style="position:absolute;left:20px;top:20px;width:120px;height:120px"></ui-card><ui-button id="button" style="position:absolute;left:180px;top:20px;width:120px">A</ui-button>
            <ui-button id="primary" variant="primary" style="position:absolute;left:180px;top:80px;width:120px">A</ui-button><ui-input id="input" aria-label="x" style="position:absolute;left:340px;top:20px;width:120px"></ui-input>
            <i id="edge" style="position:absolute;left:500px;top:20px;width:40px;height:40px;background:var(--color-edge)"></i></div>`
            + (old ? '<style>#rim > :is(ui-card, ui-button) { border-color: transparent; box-shadow: inset 1px 1px 0 var(--o), inset -1px -1px 0 var(--o2); --o: rgb(255 255 255 / 0.9); --o2: rgb(0 0 0 / 0.3); } #rim > ui-card { background: var(--color-over-1); } #rim > ui-button { background: var(--color-over-1); } #rim > ui-button[variant="primary"] { background: var(--color-accent); } #rim > ui-input { box-shadow: inset 0 0 0 1px var(--color-mid), inset 0 0 0 2px light-dark(red, white); }</style>' : '');
          await Promise.all([...document.querySelectorAll('#rim > *')].map((e) => e.settled));
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }, { material, scheme, old });
        const png = (await rp3.screenshot()).toString('base64');
        return rp3.evaluate(async ({ png }) => {
          const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob());
          const cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const at = (x, y) => [...cx.getImageData(Math.floor(x * 3), Math.floor(y * 3), 1, 1).data].slice(0, 3);
          const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
          const Y = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          const swatch = at(520, 40), out = [];
          for (const id of ['card', 'button', 'primary', 'input']) {
            const el = document.getElementById(id), b = el.getBoundingClientRect(), B = parseFloat(getComputedStyle(el).borderTopWidth), mx = b.left + b.width / 2, my = b.top + b.height / 2;
            const sides = { top: (d, o) => [mx + o, b.top + d], left: (d, o) => [b.left + d, my + o], bottom: (d, o) => [mx + o, b.bottom - d], right: (d, o) => [b.right - d, my + o] };
            for (const [side, pos] of Object.entries(sides)) {
              const depth = (k) => [-2, -1, 0, 1, 2].reduce((s, o) => s + Y(at(...pos((k + 0.5) * B, o))), 0) / 5;
              const p = [0, 1, 2, 3, 4].map(depth);
              if (id === 'input') { const c = at(...pos(0.5 * B, 0)); if (c.some((v, n) => Math.abs(v - swatch[n]) > 4)) out.push(`${id} ${side}: the stroke is rgb(${c}), not its edge rgb(${swatch})`); }
              else if (['top', 'left'].includes(side) && !(p[0] > p[1] + 0.008)) out.push(`${id} ${side}: the stroke is not the lit line (${p[0].toFixed(3)}, just inside it ${p[1].toFixed(3)})`);
              for (let k = 1; k <= 3; k++) { const u = p[k] - p[k - 1], v = p[k] - p[k + 1]; if (Math.min(Math.abs(u), Math.abs(v)) > 0.012 && u * v > 0) out.push(`${id} ${side}: a second line ${k} border width${k > 1 ? 's' : ''} inside the stroke (${p.map((x) => x.toFixed(3)).join(' ')})`); }
              if (p[1] - p[2] > 0.02 + 3 * Math.abs(p[2] - p[3])) out.push(`${id} ${side}: a line beside the stroke, which ends in one border width where a falloff fades (${p.map((x) => x.toFixed(3)).join(' ')})`);
            }
          }
          return out;
        }, { png });
      };
      try {
        await rp3.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${['card', 'button', 'input'].map((id) => `import '/kit/components/${id}/${id}.define.js';`).join('\n')}\nwindow.rimReady = true;\n` }));
        await rp3.goto(`${base}/kit/test/`); await rp3.waitForFunction(() => window.rimReady);
        const bad = [], blind = [];
        for (const material of ['physical', 'frosted-glass', 'liquid-glass']) for (const scheme of ['light', 'dark']) {
          for (const x of await rimShot(material, scheme, false)) bad.push(`${material}, ${scheme}: ${x}`);
          const seen = await rimShot(material, scheme, true);
          for (const id of ['card', 'button', 'primary', 'input']) if (!seen.some((x) => x.startsWith(`${id} `))) blind.push(`${material}, ${scheme}: the fixture's ${id} is not caught`);
        }
        check(!bad.length && !blind.length, `${name}: materials: the rim is the border, one stroke: the top and left stroke of a card, a default and a primary button is the lit line, an input's is its edge, and no second line is painted within three border widths inside, under each lit material, light and dark (24 parts, their old look caught)`, [...bad, ...blind].slice(0, 6).join('; '));
        // Forced colours (Chromium and Firefox force the palette; not run in WebKit, which prints a note: Playwright's WebKit matches the forced-colors query and forces no colour). Read first without them: the border is clear under a gradient in Chromium and two-tone with no gradient in Firefox, so a border that is only
        // "not clear" proves nothing in Firefox. With them each side of a card, a default, a primary button and an input is the engine's CanvasText, 1px solid, computed and painted, and differs from the ground inside it;
        // the engine sets a gradient's background-image to none, so Chromium paints no rim over or under it. The fixture keeps the parts' own colours (forced-color-adjust: none).
        const forcedShot = async (keep) => {
          await rimShot('physical', 'light', false);
          if (keep) await rp3.evaluate(() => document.body.append(Object.assign(document.createElement('style'), { textContent: '#rim > * { forced-color-adjust: none; }' })));
          const png = (await rp3.screenshot()).toString('base64');
          return rp3.evaluate(async ({ png }) => {
            const bmp = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), cv = new OffscreenCanvas(bmp.width, bmp.height), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
            const at = (x, y) => [...cx.getImageData(Math.floor(x * 3), Math.floor(y * 3), 1, 1).data].slice(0, 3);
            const probe = document.body.appendChild(document.createElement('i')); probe.style.cssText = 'forced-color-adjust: none; color: CanvasText'; const text = getComputedStyle(probe).color; probe.remove();
            const far = (a, b) => a.some((v, n) => Math.abs(v - b[n]) > 4), want = text.match(/\d+/g).slice(0, 3).map(Number), out = [];
            for (const id of ['card', 'button', 'primary', 'input']) {
              const el = document.getElementById(id), c = getComputedStyle(el), b = el.getBoundingClientRect(), x = b.left + b.width / 2 + 20, y = b.top + b.height / 2;
              if (c.backgroundImage !== 'none') out.push(`${id}: its background-image is ${c.backgroundImage.slice(0, 60)}`);
              for (const [side, px, inner] of [['Top', [x, b.top + 0.5], [x, b.top + 4.5]], ['Left', [b.left + 0.5, y], [b.left + 4.5, y]], ['Bottom', [x, b.bottom - 0.5], [x, b.bottom - 4.5]], ['Right', [b.right - 0.5, y], [b.right - 4.5, y]]]) {
                const said = `${c[`border${side}Width`]} ${c[`border${side}Style`]} ${c[`border${side}Color`]}`, p = at(...px), q = at(...inner);
                if (said !== `1px solid ${text}`) out.push(`${id}: its ${side.toLowerCase()} border is ${said}, not 1px solid ${text}`);
                if (far(p, want)) out.push(`${id}: its ${side.toLowerCase()} border is painted rgb(${p}), not ${text}`);
                if (!far(p, q)) out.push(`${id}: its ${side.toLowerCase()} border is painted as the ground inside it, rgb(${q})`);
              }
            }
            return { on: matchMedia('(forced-colors: active)').matches, out };
          }, { png });
        };
        const own = await forcedShot(false);
        await rp3.emulateMedia({ forcedColors: 'active' }).catch(() => {});
        const forced = await forcedShot(false), kept = forced.on ? await forcedShot(true) : null;
        const blindTo = (r) => ['card', 'button', 'primary', 'input'].filter((id) => !r.out.some((x) => x.startsWith(`${id}: its top border is painted`)) || !r.out.some((x) => x.startsWith(`${id}: its bottom border is 1px`)));
        if (forced.on && name !== 'webkit') check(!own.on && !forced.out.length && !blindTo(own).length && !blindTo(kept).length, `${name}: materials: under forced colours each side of a lit part's border is 1px of the system's text colour, computed and painted, with no gradient (without them, and with forced-color-adjust: none, all four parts are told apart)`, [...forced.out, ...blindTo(own).map((id) => `without forced colours ${id} reads the same`), ...blindTo(kept).map((id) => `with forced-color-adjust: none ${id} reads the same`)].slice(0, 6).join('; '));
        else say('note', `${name}: forced colours cannot be emulated here (this line is not run in WebKit), so the lit parts' border under forced colours is not tested`, console);
      } finally { await rp3.close().catch(() => {}); }
      // L-128: a surface that paints a rim has a ground. The list is every kit rule whose background layers a `--_…-rim` over a ground (RIM_RULES, read from the stylesheets); each must have an element on the page, made by
      // its item's examples, its private components' and RIM_MARKUP, and under each lit material, light and dark, its computed background colour must not be clear: a rim layer an engine cannot parse takes the ground with it (Firefox, the
      // drawer and the sidebar). An element that a rule of the same sheet gives a ground with no rim (a quiet button) is passed over. The fixture makes the drawer's and the sidebar's rim a layer no engine parses.
      const rp4 = await context.newPage();
      try {
        const owners = [...layerEls, ...layerPatterns].filter((x) => RIM_RULES.some((r) => x.css.includes(r.file)));
        await rp4.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.rimReady = true;\n` }));
        await rp4.goto(`${base}/kit/test/`); await rp4.waitForFunction(() => window.rimReady);
        const markup = [...owners.flatMap((x) => [x.m.example, ...(x.m.examples ?? []).map((e) => e.markup)]), ...RIM_MARKUP].filter(Boolean);
        const read = await rp4.evaluate(async ({ css, defines, markup, rules, materials }) => {
          for (const f of css) if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === new URL(`/${f}`, location.href).href)) await new Promise((r) => document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/${f}`, onload: r, onerror: r })));
          for (const d of defines) await import(`/${d}`);
          const host = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'scope' })), out = { missing: [], bare: [], fixture: [] };
          host.style.fontSize = '14px';
          host.innerHTML = markup.map((m) => `<form>${m}</form>`).join('');
          await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled));
          const held = rules.map((r) => ({ ...r, els: [...document.querySelectorAll(r.plain)].filter((e) => !r.drops.some((d) => e.matches(d))) }));
          for (const r of held) if (!r.els.length) out.missing.push(`${r.file}: no element is \`${r.selector}\``);
          const clear = (c) => /^transparent$|^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(c);
          const sweep = () => { const bad = []; for (const m of materials) for (const scheme of ['light', 'dark']) { host.dataset.material = m; host.style.colorScheme = scheme; for (const r of held) for (const e of r.els) { const c = getComputedStyle(e).backgroundColor; if (clear(c)) { bad.push(`${r.file} \`${r.selector}\`: ${c} under ${m}, ${scheme}`); break; } } } return bad; };
          out.bare = sweep();
          const st = document.head.appendChild(document.createElement('style'));
          st.textContent = 'dialog.drawer { --_pattern-drawer-rim: linear-gradient(red, red) border-box no-such-box,; } shell-app-sidebar { --_shell-app-sidebar-rim: linear-gradient(red, red) border-box no-such-box,; }';
          out.fixture = sweep(); st.remove(); host.remove();
          return out;
        }, { css: [...new Set(owners.flatMap((x) => x.css))], defines: layerEls.filter((x) => x.layer !== 'components').map((x) => x.define), markup, rules: RIM_RULES, materials: ['physical', 'frosted-glass', 'liquid-glass'] });
        const fixture = ['drawer.css', 'sidebar.css'].filter((f) => !['physical', 'frosted-glass', 'liquid-glass'].every((m) => read.fixture.some((x) => x.includes(f) && x.includes(m))));
        check(RIM_RULES.length > 0 && !read.missing.length && !read.bare.length && !fixture.length, `${name}: materials: every surface that paints a rim has a ground, opaque or translucent, under each lit material, light and dark (${RIM_RULES.length} rules of the components, patterns, blocks and shells; a fixture's lost ground is caught)`, [...read.missing, ...read.bare, ...fixture.map((f) => `the fixture's ${f} is not caught`)].slice(0, 8).join('; '));
      } finally { await rp4.close().catch(() => {}); }
    }
    if (named({ layer: 'components', id: 'progress' })) {
      // An indeterminate bar marches (the user's word: "An animated indeterminate bar"): one running animation on the fill, of the busy cycle, slower under reduced motion. The march is
      // read from the screenshot too: half a dash in is a dash and a dash and a half in a gap, and half a period on they have swapped (a computed background-position cannot say what is painted).
      const march = (half) => page.evaluate(async ({ define, half }) => {
        if (!customElements.get('ui-progress')) await import(new URL('/' + define, location.href).href);
        document.getElementById('progress-shot')?.remove();
        const wrap = document.createElement('div'); wrap.id = 'progress-shot';
        wrap.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:100px;z-index:2147483647;background:white';
        wrap.innerHTML = '<div class="scope" style="position:absolute;left:20px;top:20px;width:260px;font-size:54px"><ui-progress aria-label="Working"></ui-progress></div>';
        document.body.append(wrap);
        const el = wrap.querySelector('ui-progress'); await el.settled;
        const fill = el.querySelector('[data-part="fill"]');
        const anims = document.getAnimations().filter((a) => a.effect?.target === fill);
        const period = anims[0]?.effect.getComputedTiming().duration ?? null;
        if (anims[0]) { anims[0].pause(); anims[0].currentTime = half ? period / 2 : 0; }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const box = el.getBoundingClientRect();
        const dash = (() => { const i = document.createElement('i'); i.style.cssText = 'position:absolute;width:var(--_progress-dash)'; el.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; })();
        return { running: anims.length, period, x: box.left + dash / 2, x2: box.left + 1.5 * dash, y: box.top + box.height / 2, dash };
      }, { define: defineOf['ui-progress'], half }).catch((e) => ({ error: `threw ${first(e)}` }));
      const painted = async (m) => {
        const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 100 } })).toString('base64');
        return page.evaluate(async ({ png, m }) => {
          const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const cv = new OffscreenCanvas(300, 100), cx = cv.getContext('2d'); cx.drawImage(bmp, 0, 0);
          const at = (x) => { const p = cx.getImageData(Math.floor(x), Math.floor(m.y), 1, 1).data; return [p[0], p[1], p[2]]; };
          return [at(m.x), at(m.x2)];
        }, { png, m }).catch((e) => `threw ${first(e)}`);
      };
      const at0 = await march(false), px0 = await painted(at0);
      const atHalf = await march(true), pxHalf = await painted(atHalf);
      await page.evaluate(() => document.getElementById('progress-shot')?.remove());
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const slow = await march(false);
      await page.evaluate(() => document.getElementById('progress-shot')?.remove());
      await page.emulateMedia({ reducedMotion: null });
      // Half a dash in and a dash and a half in: a dash and a gap at the start, and the other way round half a period on (the dashes moved one dash).
      const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) > 24;
      const differ = Array.isArray(px0) && Array.isArray(pxHalf) && far(px0[0], px0[1]) && far(px0[0], pxHalf[0]) && far(px0[1], pxHalf[1]) && !far(px0[0], pxHalf[1]) && !far(px0[1], pxHalf[0]);
      check(at0.running === 1 && at0.period === 1000 && slow.running === 1 && slow.period === 3000 && differ, `${name}: ui-progress: indeterminate, its dashes march, one dash and gap a second, slower under prefers-reduced-motion, and the paint moves`, `with no preference the fill has ${JSON.stringify(at0)}, with reduce ${JSON.stringify(slow)}; half a dash and a dash and a half in, the pixels are ${JSON.stringify(px0)} at the start and ${JSON.stringify(pxHalf)} half a period on. One animation of 1000 and then 3000 ms, and a dash and a gap that have swapped, are wanted: kit/components/progress/progress.css's ui-progress-march or its reduced-motion rule is lost`);
    }
    if (!partial) {
    // Reduced motion stays with each component: with the preference on, a switch's track has no transition.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const reduced = await page.evaluate(() => { const sw = document.createElement('ui-switch'); document.body.append(sw); const track = sw.querySelector('[data-part="track"]'); const out = track ? [getComputedStyle(track).transitionDuration, getComputedStyle(track, '::before').transitionDuration] : null; sw.remove(); return out; });
    await page.emulateMedia({ reducedMotion: null });
    check(reduced?.every((d) => d === '0s') === true, `${name}: ui-switch: its transition is 0s under prefers-reduced-motion`, `the track and its thumb have transition-duration ${JSON.stringify(reduced)}: the @media (prefers-reduced-motion: reduce) rule in kit/components/switch/switch.css is lost`);
    // Only Chromium lets the check force a garbage collection, so only it prints this line. 20 plain fields are the control group: if they survive, the GC call did not work.
    if (name === 'chromium') {
      const cdp = await context.newCDPSession(page);
      await page.evaluate(() => {
        // Each group has its own host: a leaked field keeps its parent alive, and a shared host would keep the control group alive with it.
        const hosts = [document.createElement('div'), document.createElement('div')];
        document.body.append(...hosts);
        const make = (host, inner) => { const f = document.createElement('ui-field'); f.label = 'L'; f.innerHTML = inner; host.append(f); return new WeakRef(f); };
        window.leakRefs = { never: [], plain: [] };
        for (let i = 0; i < 20; i++) { window.leakRefs.never.push(make(hosts[0], '<x-never-defined></x-never-defined><ui-input name="n"></ui-input>')); window.leakRefs.plain.push(make(hosts[1], '<ui-input name="n"></ui-input>')); }
        return new Promise((r) => setTimeout(() => { for (const f of document.querySelectorAll('body > div > ui-field')) f.remove(); for (const h of hosts) h.remove(); r(); }, 50));
      });
      for (let i = 0; i < 5; i++) { await page.waitForTimeout(100); await cdp.send('HeapProfiler.collectGarbage'); }
      const left = await page.evaluate(() => ({ never: window.leakRefs.never.filter((r) => r.deref()).length, plain: window.leakRefs.plain.filter((r) => r.deref()).length }));
      check(left.never === 0 && left.plain === 0, `chromium: a removed ui-field waiting on an element that is never defined is collected (${left.never} of 20 left)`,
        left.plain ? `the control group of plain fields was not collected (${left.plain} of 20 left): the forced GC did not work, so this line proves nothing` : 'a pending customElements.whenDefined keeps the field alive: look at watch() in kit/components/field/field.js; its callback must hold only weak references');
      await cdp.detach();
    }
    }
    await page.close();
    })();
    // The bound, on this side (a hung page answers nothing): stalled, a page started over, or the checks after the suite quiet past their bound (scripts/check/suite-bound.mjs).
    let why = '';
    const kitEnd = await new Promise((done) => {
      const timer = setInterval(() => {
        why = suiteStop({ now: Date.now(), beats: beats.filter((_, i) => !shardDone[i]), suiteEnd: suiteMs === null ? null : kitStart + suiteMs, tailBeat, loads, pages: shardList.length, maxGapMs: maxGap, scale: SUITE_SCALE });
        if (why) { clearInterval(timer); done(TIMED_OUT); }
      }, 250);
      kitPart.then(() => { clearInterval(timer); done(undefined); }, (error) => { clearInterval(timer); done({ error }); });
    });
    kitPart.catch(() => {});
    if (kitEnd?.error) {
      abandoned = true;
      report(false, `${name}: kit suite failed: ${first(kitEnd.error)}`, `a call on the suite page /kit/test/ threw before the suite and its checks finished. The ${name} browser was closed and the other engines ran. ${errors.join(' | ')}`);
      for (const b of ownBrowsers) await closeBrowser(b);
      await closeBrowser(browser);
      return;
    }
    if (kitEnd === TIMED_OUT) {
      abandoned = true;
      // Where it stopped. The page may not answer, so the question has a bound of its own.
      const stalled = shardPages[beats.reduce((m, b, i) => (!shardDone[i] && (m < 0 || b < beats[m]) ? i : m), -1)] ?? page; // the page whose last test started longest ago
      const at = suiteMs !== null ? null : await Promise.race([stalled.evaluate(() => ({ running: window.running, ran: window.ran })).catch(() => null), new Promise((r) => setTimeout(() => r(null), 2000))]);
      const where = suiteMs !== null ? `The suite page finished in ${(suiteMs / 1000).toFixed(1)}s; the checks that follow it on that page did not.`
        : at?.running ? `The suite page had not finished: ${at.ran} tests were done and "${at.running}" was running.` : 'The suite page had not finished and did not answer when asked which test was running.';
      const loaded = loads > shardList.length ? ` The suite pages loaded ${loads} times for ${shardList.length}: a test navigated it (a form that was submitted, for instance), and the suite started over.` : '';
      report(false, `${name}: kit suite timed out: ${why}`, `the suite page /kit/test/ stopped: a test or a component hangs, usually a loop that never ends or a wait that is never met (${ruleText(SUITE_SCALE, maxGap)}). ${where}${loaded} The ${name} browser was closed and the other engines ran. ${errors.join(' | ')}`);
      for (const b of ownBrowsers) await closeBrowser(b);
      await closeBrowser(browser);
      return;
    }
    if (shardList.length > 1) say('time', `${name}: the kit suite ran in ${shardList.length} pages, each ended after ${shardMs.map((ms) => `${(ms / 1000).toFixed(1)}s`).join(', ')}`, console);
    say('time', `${name}: the kit suite page finished in ${(suiteMs / 1000).toFixed(1)}s and its checks ${((Date.now() - kitStart - suiteMs) / 1000).toFixed(1)}s after, at most ${(tailQuiet / 1000).toFixed(1)}s between two of their lines${loads > shardList.length ? `; the pages loaded ${loads} times` : ''}`, console);
    tailBeat = null;

    // the demo and the jig, bounded together by PAGES_BOUND_MS: a call on a hung page never returns
    const pagesPart = partial && !only.has('pages') ? Promise.resolve() : (async () => {
    // the demo: loads clean, and every ui-select on it is named and one control tall
    page = await context.newPage();
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    iconsAsked = [];
    let cdp = name === 'chromium' ? await context.newCDPSession(page) : null;
    await page.goto(`${base}/demo/`);
    await page.waitForFunction(() => customElements.get('demo-rating'), null, { timeout: 15000 }).catch(() => {});
    const demo = await page.evaluate(async () => {
      const settled = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await settled();
      const selects = [...document.querySelectorAll('ui-select')].map((box) => {
        const named = !!([...(box.labels ?? [])].find((l) => l.textContent.trim()) || box.getAttribute('aria-label')?.trim() || box.getAttribute('aria-labelledby')?.trim());
        const probe = document.createElement('div');
        probe.style.height = 'var(--control-height)';
        box.parentElement.appendChild(probe);
        const want = probe.getBoundingClientRect().height;
        probe.remove();
        return { name: box.id || box.getAttribute('name') || box.getAttribute('aria-label') || box.localName, role: box.internals?.role ?? null, options: box.querySelectorAll(':scope > [data-part="list"] ui-option').length, native: box.querySelectorAll('select').length, named, height: box.getBoundingClientRect().height, want };
      });
      const undefinedTags = [...new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t) && !customElements.get(t)))];
      return { defined: !!customElements.get('ui-field'), undefinedTags, tags: new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => t.startsWith('ui-'))).size, selects };
    });
    check(demo.defined && !demo.undefinedTags.length && !errors.length, `${name}: the demo loads with no error and defines every ui-* tag it holds (${demo.tags} tags)`, [!demo.defined && 'ui-field is not defined on /demo/', demo.undefinedTags.length && `not defined: ${demo.undefinedTags.join(', ')}: add the define import to demo/demo.js`, ...errors].filter(Boolean).join(' | '));
    const bad = demo.selects.flatMap((x) => [x.role !== 'combobox' && `${x.name}: role ${JSON.stringify(x.role)}, not combobox`, !x.options && `${x.name}: no ui-option in its list part`, x.native && `${x.name}: a native select inside`, !x.named && `${x.name}: no label text, aria-label or aria-labelledby`, x.height !== x.want && `${x.name}: ${x.height}px tall, a control is ${x.want}px`].filter(Boolean));
    check(demo.selects.length > 0 && !bad.length, `${name}: every ui-select on the demo is named and one control tall (${demo.selects.length} found)`, demo.selects.length ? bad.join(' | ') : 'no ui-select found on the demo');
    await page.waitForFunction(() => [...document.querySelectorAll('ui-icon[name]')].every((i) => i.querySelector(':scope > svg[data-part="glyph"]')), null, { timeout: 5000 }).catch(() => {});
    // Nothing changes on a page that does not load tokens/fonts.css: every role keeps the body stack, a number's text and a mono textarea the monospace fallback.
    // The demo has no .t-display and no ui-textarea[mono]: a probe stands in for each that is missing, and is removed.
    const faces = await page.evaluate(() => {
      const of = (css) => { const p = document.createElement('span'); p.style.fontFamily = css; document.body.append(p); const v = getComputedStyle(p).fontFamily; p.remove(); return v; };
      const probes = [];
      const pick = (selector, make) => { let el = document.querySelector(selector); if (!el) { el = make(); document.body.append(el); probes.push(el); } return el; };
      const span = (cls) => () => { const e = document.createElement('span'); e.className = 'ty ' + cls; return e; };
      const els = [
        ['.t-display', pick('.t-display', span('t-display')), 'body'],
        ['.t-heading', pick('.t-heading', span('t-heading')), 'body'],
        ['.t-subheading', pick('.t-subheading', span('t-subheading')), 'body'],
        ['.t-kicker', pick('.t-kicker', span('t-kicker')), 'body'],
        ['a ui-number text part', document.querySelector('ui-number > [data-part="text"]'), 'mono'],
        ['a ui-textarea[mono]', pick('ui-textarea[mono]', () => { const e = document.createElement('ui-textarea'); e.setAttribute('mono', ''); e.setAttribute('aria-label', 'probe'); return e; }), 'mono'],
      ];
      const out = { body: of('var(--type-font-body)'), mono: of('ui-monospace, Menlo, monospace'), found: els.map(([what, el, want]) => [what, el ? getComputedStyle(el).fontFamily : null, want]) };
      probes.forEach((e) => e.remove());
      return out;
    });
    const faceProblems = faces.found.map(([what, got, want]) => [what, got, faces[want]]).filter(([, got, want]) => got === null || got !== want).map(([what, got, want]) => `${what} is ${got}, expected ${want}`);
    // The page base: reset.css is linked, so the root has the mid rung, the body face and the body line. Each is compared with the token read on the page.
    const pageBase = await page.evaluate(() => {
      const of = (css, prop, host = document.body) => { const p = document.createElement('span'); p.style[prop] = css; host.append(p); const v = getComputedStyle(p)[prop]; p.remove(); return v; };
      const root = getComputedStyle(document.documentElement), body = getComputedStyle(document.body);
      return { paper: [root.backgroundColor, of('var(--color-mid)', 'backgroundColor')], line: [body.lineHeight, of('var(--type-line-body)', 'lineHeight')], family: [root.fontFamily, of('var(--type-font-body)', 'fontFamily')] };
    });
    const baseProblems = Object.entries(pageBase).filter(([, [got, want]]) => !got || got !== want).map(([what, [got, want]]) => `${what}: ${got}, expected ${want}`);
    // The command palette's trigger hugs its content (L-024: block-command is display: contents, and the section's column stretched it across the page).
    const hug = await page.evaluate(() => { const b = document.querySelector('#command [data-part="trigger"]'); const w = b.getBoundingClientRect().width; b.style.width = 'max-content'; const own = b.getBoundingClientRect().width; b.style.width = ''; return [w, own]; });
    check(Math.abs(hug[0] - hug[1]) <= 0.5, `${name}: the demo's command palette trigger is as wide as its content`, `it is ${hug[0]}px wide, its content ${hug[1]}px: the trigger's rule in demo/index.html`);
    check(!baseProblems.length, `${name}: the demo has the page base: the root background is the mid rung, its font the body face, the body line height the body line`, baseProblems.join(' | ') + '. The page must link tokens/reset.css after the token files');
    check(!faceProblems.length, `${name}: the demo keeps the body face on display, heading, subheading and kicker and the monospace fallback on a number's text and a mono textarea`, faceProblems.join(' | ') + '. The demo must not load tokens/fonts.css, --type-font-display must default to the body face, and --font-mono must be declared nowhere but tokens/fonts.css');
    const demoInputs = await inputsOf(page, cdp);
    // demo/icons.js registers every icon the demo draws and turns the CDN off (D21 stays the kit's default): a page published as one file may not reach it. The route above answers any request, so the line reads the requests and the glyphs.
    // A name with its size: each size draws its own weight (ui-icon's WEIGHTS), so a page registers each weight its icons' sizes ask for.
    const iconsOf = () => [...document.querySelectorAll('ui-icon[name]')].map((i) => ({ name: `${i.getAttribute('name')} at ${['sm', 'lg'].includes(i.getAttribute('size')) ? i.getAttribute('size') : 'md'}`, drawn: !!i.querySelector(':scope > svg[data-part="glyph"]') }));
    const iconLine = (found, asked) => [!found.length && 'the page has no ui-icon', found.some((i) => !i.drawn) && 'drawn blank: ' + [...new Set(found.filter((i) => !i.drawn).map((i) => i.name))].join(', ') + ' (add the path data of the weight that size draws in, sm bold, md regular, lg light, to registerIcons in demo/icons.js)', asked.length && 'requested from the network: ' + asked.join(', ')].filter(Boolean);
    const icons = await page.evaluate(iconsOf);
    const iconProblems = iconLine(icons, iconsAsked);
    check(!iconProblems.length, `${name}: every ui-icon on the demo is drawn from the page's own icons, and none is requested from the network (${new Set(icons.map((i) => i.name)).size} names at their sizes)`, iconProblems.join(' | '));
    // The colour scheme: no attribute follows the OS preference, and data-theme forces one whatever the OS says. The mid rung is the root's background, accent a primary button's.
    {
      const read = () => page.evaluate(() => [getComputedStyle(document.documentElement).backgroundColor, getComputedStyle(document.querySelector('ui-button[variant="primary"]')).backgroundColor]);
      // A step's colour as this engine computes the source's own css (D74: OKLCH, passed through), on a probe in the page, so the expectation is never a hand conversion.
      const src = await colorSource(), rgbOf = (m, sc, n) => page.evaluate((v) => { const i = document.createElement('i'); i.style.color = v; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, src[sc].steps[n][m].css);
      const slateBlue = [await rgbOf('light', 'slate', 2), await rgbOf('light', 'blue', 9)], sandBlue = [await rgbOf('dark', 'sand', 1), await rgbOf('dark', 'blue', 9)]; // the mid rung and accent, from the source file
      const got = [];
      try {
        for (const [scheme, theme, want, label] of [['light', null, slateBlue, 'light media'], ['dark', null, sandBlue, 'dark media'], ['dark', 'light', slateBlue, 'data-theme light under dark media'], ['light', 'dark', sandBlue, 'data-theme dark under light media']]) {
          await page.emulateMedia({ colorScheme: scheme });
          await page.evaluate((t) => (t ? document.documentElement.setAttribute('data-theme', t) : document.documentElement.removeAttribute('data-theme')), theme);
          const now = await read();
          if (now.join() !== want.join()) got.push(`${label}: ${now.join(' / ')}, expected ${want.join(' / ')}`);
          // Every link in the demo's sections (the header's are block-nav-menu's) reads accent 11 of the scheme's accent scale (L-024: the Structures grid's links had the browser's link colour).
          const link = want === slateBlue ? await rgbOf('light', 'blue', 11) : await rgbOf('dark', 'blue', 11);
          const off = await page.evaluate(() => [...document.querySelectorAll('main > section a[href]')].map((a) => [a.textContent.trim(), getComputedStyle(a).color]));
          if (!off.length) got.push(`${label}: no section holds a link`);
          for (const [text, color] of off) if (color !== link) got.push(`${label}: the link "${text}" is ${color}, expected accent 11 ${link}`);
        }
      } finally { await page.emulateMedia({ colorScheme: null }); await page.evaluate(() => document.documentElement.removeAttribute('data-theme')); }
      check(!got.length, `${name}: the colour scheme follows prefers-color-scheme and data-theme, and every link in the demo's sections reads accent 11`, got.join(' | ') + ' (the links: the demo\'s link rule in demo/index.html; the mid rung and accent of slate and blue in light, sand and blue in dark, from tokens/color/source/radix/: tokens/color/color.css)');
    }
    // The JSX example (L-297): the page the README's command bundles loads, and a ui-button, a ui-input and a ui-field are drawn at control height (30px at 14px text); with the input's stylesheet left out it is not.
    {
      const fake = 'http://affine-example.test';
      const load = async (css) => {
        const pg = await context.newPage(), errs = [];
        pg.on('pageerror', (e) => errs.push(e.message));
        await pg.route(`${fake}/**`, (r) => {
          const path = new URL(r.request().url()).pathname;
          if (path === '/index.html') return r.fulfill({ contentType: 'text/html', body: exampleJsx.index });
          if (path === '/dist/app.js') return r.fulfill({ contentType: 'text/javascript', body: exampleJsx.js });
          if (path === '/dist/styles.css') return r.fulfill({ contentType: 'text/css', body: css });
          return r.fulfill({ status: 404, body: '' });
        });
        try {
          await pg.goto(`${fake}/index.html`);
          await pg.waitForFunction(() => customElements.get('ui-input') && document.querySelector('ui-button'), null, { timeout: 15000 }).catch(() => {});
          const m = await pg.evaluate(async () => {
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            document.body.style.fontSize = '14px';
            const h = (s) => document.querySelector(s)?.getBoundingClientRect().height ?? null, w = (s) => document.querySelector(s)?.getBoundingClientRect().width ?? null;
            return { button: h('ui-button'), input: h('ui-input'), inputWidth: w('ui-input'), label: document.querySelector('ui-field')?.textContent.includes('Email') };
          });
          return { ...m, errs };
        } finally { await pg.close(); }
      };
      if (!exampleJsx) check(false, `${name}: the JSX example's bundled page loads with a ui-button and a ui-input at control height`, 'the examples section did not build the page: read its lines above');
      else {
        const good = await load(exampleJsx.css), less = await load(exampleJsx.lessCss);
        const ok = (m) => m.button === 30 && m.input === 30 && m.inputWidth > 100 && m.label && !m.errs.length;
        check(ok(good) && !ok(less), `${name}: the JSX example's page (examples/jsx/index.html over the bundle the README's command writes) draws a ui-button and a ui-input 30px tall at 14px text, and with the input's stylesheet left out it does not`, `page: button ${good.button}, input ${good.input} x ${good.inputWidth}, label ${good.label}${good.errs.length ? `, errors ${good.errs.join('; ')}` : ''}; without the input stylesheet: button ${less.button}, input ${less.input} x ${less.inputWidth} (it must not read 30 and wide)`);
      }
    }
    // The kit README's loader page (L-313): the block as the README gives it, served as a project root whose node_modules/@affine-ui/<package>/ is the built package (the CDN's stand-in), defines ui-button with no failed request
    // and a 30px button at 14px text; each of four edits the review made, which leave ui-button undefined, does not.
    {
      const fake = 'http://affine-loader.test', types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html' };
      const load = async (html) => {
        const pg = await context.newPage(), errs = [], bad = [], got = [];
        pg.on('pageerror', (e) => errs.push(e.message));
        pg.on('response', (r) => { const path = new URL(r.url()).pathname; if (r.status() >= 400) bad.push(`${r.status()} ${path}`); else got.push(path); });
        await pg.route(`${fake}/**`, async (r) => {
          const path = decodeURIComponent(new URL(r.request().url()).pathname), pkg = /^\/node_modules\/@affine-ui\/([\w-]+)\/(.+)$/.exec(path);
          if (path === '/index.html') return r.fulfill({ contentType: 'text/html', body: html });
          if (pkg && !pkg[2].includes('..')) { const body = await readFile(at(PACKAGES_DIR, pkg[1], pkg[2])).catch(() => null); if (body) return r.fulfill({ contentType: types[pkg[2].slice(pkg[2].lastIndexOf('.'))] ?? 'application/octet-stream', body }); }
          return r.fulfill({ status: 404, body: '' });
        });
        try {
          await pg.goto(`${fake}/index.html`);
          await pg.waitForLoadState('networkidle').catch(() => {});
          await pg.waitForFunction(() => customElements.get('ui-button'), null, { timeout: html === kitLoaderPage.html ? 15000 : 2500 }).catch(() => {});
          const m = await pg.evaluate(async () => {
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const b = document.querySelector('ui-button');
            return { defined: !!customElements.get('ui-button'), height: b?.getBoundingClientRect().height ?? null, font: getComputedStyle(document.body).fontSize };
          });
          return { ...m, errs, bad, loaded: ['core/loader.js', 'core/loader.data.js'].every((f) => got.includes(`/node_modules/@affine-ui/kit/${f}`)) };
        } finally { await pg.close(); }
      };
      if (!kitLoaderPage?.html) check(false, `${name}: the kit README's loader page defines ui-button`, 'the examples section found no loader block in packages/kit/README.md: read its lines above');
      else {
        const h = kitLoaderPage.html, map = /<script type="importmap">[\s\S]*?<\/script>\n?/.exec(h)?.[0] ?? '';
        // each edit leaves ui-button undefined for its own reason, which the line reads: a page error (a module script that cannot import, a specifier the map does not take), or both loader modules fetched and nothing started
        const edits = [
          ['the startLoader(table) call removed', h.replace(/ *startLoader\(table, \{ patterns: true \}\);\n/, ''), (m) => m.loaded && !m.errs.length],
          ['type="module" dropped', h.replace('<script type="module">', '<script>'), (m) => m.errs.length > 0],
          ['the import map after the module script', h.replace(map, '').replace('<ui-button', `${map}<ui-button`), (m) => m.errs.length > 0],
          ['an import map covering only loader.js', h.replace(/"@affine-ui\/kit\/": "[^"]*"/, '"@affine-ui/kit/core/loader.js": "./node_modules/@affine-ui/kit/core/loader.js"'), (m) => m.errs.length > 0],
        ].filter(([, html]) => html !== h);
        const good = await load(h), edited = await Promise.all(edits.map(async ([what, html, why]) => [what, await load(html), why]));
        const notRed = edited.filter(([, m, why]) => m.defined || !why(m)).map(([w, m]) => `${w} (defined ${m.defined}, ${m.errs.length} page errors, loader fetched ${m.loaded})`);
        check(edits.length === 4 && good.defined && good.height === 30 && !good.errs.length && !good.bad.length && !notRed.length, `${name}: the kit README's loader page, served with the built packages as node_modules/@affine-ui/, defines ui-button with no failed request and draws it 30px tall at 14px text, and each of ${edits.length} edits (the call, type="module", the map's place, a map for loader.js alone) leaves it undefined`, `defined ${good.defined}, ${good.height}px at body ${good.font}${good.errs.length ? `, errors ${good.errs.join('; ')}` : ''}${good.bad.length ? `, failed ${good.bad.join(', ')}` : ''}${notRed.length ? `; not red for its reason: ${notRed.join(', ')}` : ''}${edits.length !== 4 ? '; an edit changed nothing: the block moved' : ''}`);
      }
    }
    // The icons package under a strict content security policy (D223, scripts/check/icon-csp.mjs): run with `--only pages`.
    await iconCspLines({ browser, name, check, note: (text) => say('note', text, console) });
    // The example pages (L-442): each page index.json lists, as the package publishes it with the CDN's addresses at the version made the page's own ./node_modules/@affine-ui/ (fromCdnText), served from the built packages as the CDN's stand-in.
    // It loads with no page error, no console error and no response of 400 or more; every component, block and shell tag it uses is defined; every pattern it uses has its stylesheet loaded; and a ui-button with no size is one control height tall.
    // Each of five fixtures leaves exactly one of those red: a misspelt loader module (an error), a console error of the page's own, a loader table without its pattern rows (a sheet missing, nothing else) and an emptied button stylesheet (the height) and a block wider than 320px (a sideways scroll); every page is loaded at 320px wide and must not scroll sideways.
    {
      const fake = 'http://affine-examples.test', types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.html': 'text/html' };
      const idx = JSON.parse(await readFile(at(PACKAGES_DIR, 'catalog/index.json'), 'utf8')), version = idx.version, items = new Map(idx.items.map((i) => [i.key, i]));
      const pages = await Promise.all((idx.examples ?? []).map(async (e) => ({ ...e, html: fromCdnText(await readFile(at(PACKAGES_DIR, 'catalog', e.file), 'utf8'), version) })));
      /** `over` maps a package file ('kit/core/loader.data.js') to a function from its text to the text served. */
      const load = async (html, uses, over = {}) => {
        const pg = await context.newPage(), errs = [], bad = [], got = new Set();
        await pg.setViewportSize({ width: 320, height: 800 }); // the narrowest width a person uses: the page must not scroll sideways
        pg.on('pageerror', (e) => errs.push(e.message));
        pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
        // every request to the fake origin is answered here, so the answer is noted here: a response event is not raised for a failed module in every engine
        await pg.route(`${fake}/**`, async (r) => {
          const path = decodeURIComponent(new URL(r.request().url()).pathname), pkg = /^\/node_modules\/@affine-ui\/([\w-]+)\/(.+)$/.exec(path);
          if (path === '/index.html') return r.fulfill({ contentType: 'text/html', body: html });
          if (pkg && !pkg[2].includes('..')) {
            let body = await readFile(at(PACKAGES_DIR, pkg[1], pkg[2]), 'utf8').catch(() => null);
            if (body !== null) { const f = over[`${pkg[1]}/${pkg[2]}`]; if (f) body = f(body); got.add(path); return r.fulfill({ contentType: types[pkg[2].slice(pkg[2].lastIndexOf('.'))] ?? 'application/octet-stream', body }); }
          }
          bad.push(`404 ${path}`);
          return r.fulfill({ status: 404, body: '' });
        });
        try {
          await pg.goto(`${fake}/index.html`);
          await pg.waitForLoadState('networkidle').catch(() => {});
          const tags = uses.map((k) => items.get(k)?.tag).filter((t) => t);
          await pg.waitForFunction((list) => list.every((t) => customElements.get(t)), tags, { timeout: over.fast ? 2500 : 15000 }).catch(() => {});
          const m = await pg.evaluate(async (list) => {
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            const button = [...document.querySelectorAll('ui-button')].find((b) => !b.hasAttribute('size'));
            let height = null, want = null;
            if (button) {
              const probe = document.createElement('div');
              probe.style.height = 'var(--control-height)';
              button.parentElement.appendChild(probe);
              want = probe.getBoundingClientRect().height; probe.remove();
              height = button.getBoundingClientRect().height;
            }
            return { undefinedTags: list.filter((t) => !customElements.get(t)), height, want, button: !!button, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
          }, tags);
          const sheets = uses.filter((k) => items.get(k)?.kind === 'pattern').flatMap((k) => items.get(k).load.css.map((f) => ({ key: k, path: `/node_modules/@affine-ui/kit/${f}` })));
          return { ...m, errs, bad, missing: sheets.filter((x) => !got.has(x.path)).map((x) => `${x.key} ${x.path.split('/').pop()}`) };
        } finally { await pg.close(); }
      };
      const sound = (m) => !m.errs.length && !m.bad.length && !m.undefinedTags.length && !m.missing.length && (!m.button || m.height === m.want) && m.overflow <= 0;
      const results = [];
      for (const e of pages) results.push([e, await load(e.html, e.uses)]);
      const problems = results.flatMap(([e, m]) => (sound(m) ? [] : [`${e.kind}: ${[...m.errs.slice(0, 2), ...m.bad.slice(0, 2), ...m.undefinedTags.map((t) => `${t} undefined`), ...m.missing.map((x) => `no stylesheet for ${x}`), ...(m.overflow > 0 ? [`scrolls ${m.overflow}px sideways at 320px`] : []), ...(m.button && m.height !== m.want ? [`a ui-button ${m.height}px tall, control height ${m.want}px`] : [])].join(', ')}`]));
      // the fixtures run on the first page that holds a pattern and a ui-button with no size
      const base = results.find(([e, m]) => m.button && e.uses.some((u) => items.get(u)?.kind === 'pattern'))?.[0];
      let fixtureProblems = ['no page holds a pattern and a ui-button with no size'];
      if (base) {
        const patternKeys = new Set(idx.items.filter((i) => i.kind === 'pattern').map((i) => i.selector));
        const noPatterns = (text) => { const t = JSON.parse(text.replace(/^[^{]*/, '').replace(/;\s*$/, '')); for (const k of Object.keys(t)) if (patternKeys.has(k)) delete t[k]; return `export default ${JSON.stringify(t)};\n`; };
        const fx = [
          ['a misspelt loader module', await load(base.html.replace('loader.data.js', 'loader.dat.js'), base.uses, { fast: true }), (m) => m.errs.length > 0 || m.bad.length > 0],
          ['a console error of the page\'s own', await load(base.html.replace('</body>', '<script>console.error("x")</script></body>'), base.uses), (m) => m.errs.length > 0 && !m.bad.length && !m.undefinedTags.length && !m.missing.length && m.height === m.want],
          ['a loader table without its pattern rows', await load(base.html, base.uses, { 'kit/core/loader.data.js': noPatterns }), (m) => m.missing.length > 0 && !m.errs.length && !m.bad.length && !m.undefinedTags.length && m.height === m.want],
          ['a block wider than 320px', await load(base.html.replace('</body>', '<div style="inline-size: 1000px">x</div></body>'), base.uses), (m) => m.overflow > 0 && !m.errs.length && !m.bad.length && !m.undefinedTags.length && !m.missing.length && m.height === m.want],
          ['an emptied button stylesheet', await load(base.html, base.uses, { 'kit/components/button/button.css': () => '' }), (m) => m.height !== m.want && !m.errs.length && !m.bad.length && !m.undefinedTags.length && !m.missing.length],
        ];
        fixtureProblems = fx.filter(([, m, red]) => !red(m)).map(([w, m]) => `fixture not red for its own reason: ${w} (errors ${m.errs.length}, bad ${m.bad.length}, undefined ${m.undefinedTags.length}, missing ${m.missing.length}, height ${m.height} of ${m.want})`);
      }
      check(pages.length >= 5 && !problems.length && !fixtureProblems.length, `${name}: each of the ${pages.length} example pages of index.json, served from the built packages as the CDN's stand-in, loads with no page error, console error or response of 400 or more, defines every component, block and shell it uses, loads the stylesheet of every pattern it uses and draws a ui-button with no size one control height tall, at 320px wide and with no sideways scroll; a misspelt loader module, a console error, a loader table without its pattern rows, a block wider than 320px and an emptied button stylesheet each leave the one line red (5 fixtures)`, [...problems, ...fixtureProblems].join(' | '));
    }
    // Compose's exported screens (L-443): the kernel's own export of every screen and state, drawn from this server (scripts/check/compose-pages.mjs).
    await composePages({ context, base, name, check });
    // A screen as a module that draws live data (export as=module), through the kit's own html.js.
    await composeModulePages({ context, base, name, check });
    // The published @affine-ui/compose in a page (the Compose pure-function API spec, step 5): its typed API on its own data, at Node's digest after every line.
    await composeApiPages({ context, base, name, check });
    // The built demo, one file: nothing it needs may come from a link or a module. Same checks as the live page, and a 30px button at 14px text.
    {
      const built = await context.newPage();
      const builtErrors = [];
      built.on('pageerror', (e) => builtErrors.push(e.message));
      built.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) builtErrors.push(m.text()); });
      const requested = [];
      built.on('request', (r) => { if (/^https?:/.test(r.url()) && r.url() !== `${base}/demo/dist/demo.html`) requested.push(r.url()); });
      iconsAsked = [];
      await built.goto(`${base}/demo/dist/demo.html`);
      await built.waitForFunction(() => customElements.get('demo-rating'), null, { timeout: 15000 }).catch(() => {});
      const b = await built.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const tags = [...new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t)))];
        const scope = document.createElement('div');
        scope.style.fontSize = '14px';
        const button = document.createElement('ui-button');
        button.textContent = 'Probe';
        scope.append(button);
        document.body.append(scope);
        const height = button.getBoundingClientRect().height;
        scope.remove();
        return { tags: tags.length, undefinedTags: tags.filter((t) => !customElements.get(t)), height, links: document.querySelectorAll('link[rel="stylesheet"]').length, scripts: document.querySelectorAll('script[src]').length };
      });
      const builtProblems = [b.undefinedTags.length && `not defined: ${b.undefinedTags.join(', ')}`, b.height !== 30 && `a ui-button is ${b.height}px tall at 14px text, expected 30`, b.links && `${b.links} stylesheet links left`, b.scripts && `${b.scripts} script with a src left`, requested.length && `requested: ${requested.join(', ')}`, ...builtErrors].filter(Boolean);
      check(!builtProblems.length && b.tags > 0, `${name}: demo/dist/demo.html loads with no error, defines every ui-* tag it holds (${b.tags} tags), and a ui-button is 30px tall at 14px text`, builtProblems.join(' | ') + '. Run `npm run build`; look at demoHtml() in scripts/build/pages.mjs: every stylesheet and the script must be inlined');
      const builtIcons = iconLine(await built.evaluate(iconsOf), iconsAsked);
      check(!builtIcons.length, `${name}: demo/dist/demo.html draws every ui-icon from the page's own icons`, builtIcons.join(' | '));
      // Icons where allowed (L-056, D71): the live demo, served from the source, loads a name it has not registered from the online source (the route above answers it);
      // the built one, the file that is published, keeps the source off (the build writes <meta name="affine-icons" content="registered">), so the same name stays blank and asks nothing.
      const unregistered = async (p) => {
        const at = iconsAsked.length;
        await p.evaluate(() => { const i = document.createElement('ui-icon'); i.setAttribute('name', 'acorn'); i.id = 'l056-probe'; document.body.append(i); });
        await p.waitForFunction(() => document.querySelector('#l056-probe > svg[data-part="glyph"]'), null, { timeout: 3000 }).catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        const drawn = await p.evaluate(() => { const i = document.getElementById('l056-probe'); const d = !!i?.querySelector(':scope > svg[data-part="glyph"]'); i?.remove(); return d; });
        return { drawn, asked: iconsAsked.slice(at).filter((u) => /\/acorn/.test(u)).length > 0 };
      };
      const onLive = await unregistered(page), onBuilt = await unregistered(built);
      iconsAsked = iconsAsked.filter((u) => !/\/acorn/.test(u));
      check(onLive.drawn && onLive.asked && !onBuilt.drawn && !onBuilt.asked, `${name}: an unregistered icon loads from the online source on the live demo and stays blank, unasked, on demo/dist/demo.html`, `live: ${onLive.asked ? 'asked' : 'not asked'}, ${onLive.drawn ? 'drawn' : 'blank'}; built: ${onBuilt.asked ? 'asked' : 'not asked'}, ${onBuilt.drawn ? 'drawn' : 'blank'}. demo/icons.js turns the source off only under the build's <meta name="affine-icons" content="registered"> (demoHtml in scripts/build/pages.mjs)`);
      await built.close();
    }
    // Focus rings are not clipped on the demo, and the code field's wrapper is no stray Tab stop. At 1280 and 380px: the code field and the tab panel take focus, and the
    // outline each draws (its width and offset out from the box that owns it) lies inside the padding box of every ancestor that scrolls or clips; then Tab from the Day
    // field to the code field passes only stops that have a role and a name (a box that scrolls is a Tab stop in Firefox, so an unnamed one would show here).
    const ringProblems = [], viewport = page.viewportSize() ?? { width: 1280, height: 720 };
    for (const width of [1280, 380]) {
      await page.setViewportSize({ width, height: viewport.height });
      await frames(page);
      for (const [what, selector] of [['the code field', '#book ui-otp [data-part="text"]'], ['the tab panel', 'ui-tabs ui-tab-panel:not([hidden])']]) {
        const out = await page.evaluate((selector) => {
          const el = document.querySelector(selector);
          if (!el) return { missing: true };
          el.focus();
          let owner = el;
          while (owner && getComputedStyle(owner).outlineStyle === 'none') owner = owner.parentElement;
          if (!owner) return { noRing: true };
          const own = getComputedStyle(owner), reach = parseFloat(own.outlineWidth) + parseFloat(own.outlineOffset), b = owner.getBoundingClientRect();
          const ring = { left: b.left - reach, top: b.top - reach, right: b.right + reach, bottom: b.bottom + reach }, clipped = [];
          for (let a = owner.parentElement; a && a !== document.documentElement && a !== document.body; a = a.parentElement) {
            const s = getComputedStyle(a);
            if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
            const ab = a.getBoundingClientRect(), pad = { left: ab.left + a.clientLeft, top: ab.top + a.clientTop };
            pad.right = pad.left + a.clientWidth; pad.bottom = pad.top + a.clientHeight;
            const over = [ring.left < pad.left - 0.01 && 'left', ring.right > pad.right + 0.01 && 'right', ring.top < pad.top - 0.01 && 'top', ring.bottom > pad.bottom + 0.01 && 'bottom'].filter(Boolean);
            if (over.length) clipped.push(`${a.localName}${a.className ? '.' + a.className : ''} (overflow ${s.overflowX}/${s.overflowY}) cuts the ${over.join(', ')}`);
          }
          return { clipped, reach };
        }, selector);
        if (out.missing) ringProblems.push(`${width}px: no ${what} on the page`);
        else if (out.noRing) ringProblems.push(`${width}px: ${what} draws no outline when focused`);
        else if (out.clipped.length) ringProblems.push(`${width}px: the outline of ${what} is cut by ${out.clipped.join('; ')}`);
      }
    }
    await page.setViewportSize(viewport);
    await frames(page);
    const stops = await page.evaluate(async () => {
      const day = document.querySelector('#book ui-date-picker [data-part="text"]') ?? document.querySelector('#book ui-date-picker input, #book ui-date-picker'), code = document.querySelector('#book ui-otp [data-part="text"]');
      day.focus();
      return { code: !!code };
    });
    const named = [], tabbed = [];
    for (let n = 0; n < 12 && stops.code; n++) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return { body: true };
        const own = a.closest('[role]') ?? a, role = a.getAttribute('role') ?? a.internals?.role ?? ({ button: 'button', a: 'link', input: 'textbox' })[a.localName] ?? null;
        const ids = (a.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent ?? '').join(' ');
        const name = (a.getAttribute('aria-label') || ids || a.closest('ui-field, ui-otp, ui-date-picker')?.getAttribute('aria-label') || a.closest('ui-field')?.getAttribute('label') || (a.textContent ?? '')).replace(/\s+/g, ' ').trim();
        return { tag: `${a.localName}${a.className ? '.' + a.className : ''}${a.getAttribute('data-part') ? '[' + a.getAttribute('data-part') + ']' : ''}`, role: role ?? own.getAttribute('role'), name, code: !!a.closest('#book ui-otp') };
      });
      if (at.body) { tabbed.push('the document'); break; }
      if (at.code) { tabbed.push('the code field'); break; }
      tabbed.push(at.tag);
      if (!at.role || !at.name) named.push(`${at.tag} has ${at.role ? 'a role' : 'no role'} and ${at.name ? 'a name' : 'no name'}`);
    }
    check(!ringProblems.length && stops.code && !named.length && tabbed.at(-1) === 'the code field', `${name}: on the demo the code field's and the tab panel's focus outlines lie inside every scrolling or clipping ancestor at 1280 and 380px, and Tab from Day to the code field stops only at an element with a role and a name`, [...ringProblems, !stops.code && 'no code field in #book', ...named, tabbed.at(-1) !== 'the code field' && `Tab never reached the code field: ${tabbed.join(' > ')}`].filter(Boolean).join(' | '));
    // The page's own section rule does not reach the toast pattern's `section.toasts`: two toasts sit one gutter apart (the pattern's gap), not a surface padding.
    for (let n = 0; n < 2; n++) await page.click('#toast-btn');
    const toasts = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const region = document.querySelector('section.toasts'), items = [...region.querySelectorAll(':scope > [data-part="toast"]')].map((t) => t.getBoundingClientRect());
      const probe = document.createElement('i');
      probe.style.cssText = 'position:absolute;display:block;width:var(--control-gutter)';
      region.append(probe);
      const gutter = probe.getBoundingClientRect().width;
      probe.remove();
      const gap = items.length > 1 ? items[1].top - items[0].bottom : null, set = getComputedStyle(region).rowGap;
      // Dismiss, not strip: a stripped toast keeps its timer, the region stays open, and the timeout lands later, in another line's walk.
      // Each toast that ends writes how into #overlay-out (demo.js): both must end now, by their dismiss, so no timer is left to end one later.
      // One entry per text written, not per callback: two toasts that end in one task are delivered in one callback.
      const texts = (rs) => rs.flatMap((r) => [...r.addedNodes].map((n) => n.textContent)).concat(rs.filter((r) => r.type === 'characterData').map((r) => r.target.textContent));
      const out = document.querySelector('#overlay-out'), ended = [], watch = new MutationObserver((rs) => ended.push(...texts(rs)));
      watch.observe(out, { childList: true, characterData: true, subtree: true });
      for (const b of region.querySelectorAll(':scope > [data-part="toast"] [data-part="dismiss"]')) b.click();
      for (let t = 0; t < 50 && ended.length < items.length; t++) await new Promise((r) => setTimeout(r, 20));
      watch.disconnect();
      const said = out.textContent;
      out.textContent = '';
      // From here on any write to #overlay-out is a toast's timer ending late: the line after the theme walks reads what this records.
      const writes = window.__toastWrites = [];
      window.__toastWatch = new MutationObserver((rs) => writes.push(...texts(rs)));
      window.__toastWatch.observe(out, { childList: true, characterData: true, subtree: true });
      return { count: items.length, gap, gutter, set, open: region.matches(':popover-open'), said, ended };
    });
    check(toasts.count === 2 && toasts.gap !== null && Math.abs(toasts.gap - toasts.gutter) < 0.02, `${name}: on the demo two toasts sit one gutter apart, the toast pattern's gap, and the page's own section rule does not reach them`, `${toasts.count} toasts, ${toasts.gap}px apart (the region's row gap reads ${toasts.set}), the gutter is ${toasts.gutter}px`);
    // The toasts end before the walks below (the nightly of 2026-12-19): one left to its 8 s timeout closes the region and writes #overlay-out mid-walk, which moves boxes.
    check(!toasts.open && toasts.said === 'The toast ended by: dismiss' && toasts.ended.length === toasts.count && toasts.ended.every((w) => w === 'The toast ended by: dismiss'), `${name}: the demo's toast line leaves the page as it found it: each of its toasts ended by its dismiss, none left to a timer, and section.toasts closed (#overlay-out is read again after the theme walks)`, `section.toasts is ${toasts.open ? 'still open' : 'closed'}; ${toasts.count} toasts, #overlay-out written ${toasts.ended.length} times: ${toasts.ended.map((w) => `"${w}"`).join(', ')}`);
    // A material never moves a box (L-062): every element of the demo, its popover open inside its card, under each material as with none; a fixture that pads a button under Outline is caught.
    {
      const { MATERIALS } = await import(at('tokens/manifest.ts'));
      const args = { materials: MATERIALS, open: ['ui-popover[for="share-btn"]'] };
      const real = await page.evaluate(materialWalk(), args), fixture = await page.evaluate(materialWalk(), { ...args, extra: MATERIAL_WALK_FIXTURE });
      check(real.elements > 200 && real.opened === 1 && !real.count && fixture.count > 0 && fixture.moved.every((x) => x.startsWith('outline:')), `${name}: a material never moves a box: the demo's ${real.elements} elements, its popover open, keep their boxes under each of ${MATERIALS.join(', ')} (a fixture that pads a button under Outline moves ${fixture.count})`,
        `${real.opened === 1 ? '' : 'the demo\'s share popover did not open; '}${real.count ? `${real.count} boxes moved: ${real.moved.join(' | ')}` : ''}${fixture.count ? '' : ' the fixture moved nothing: the walk does not read the boxes'}. A material sets relief roles only (tokens/materials); a surface reads them for its ground, edge, shadow and backdrop filter, never a length`);
    }
    // Themes (L-063, D76): the demo renders under each theme in both schemes, its built file on the page and data-affine-theme on the root. Every theme is walked for boxes (every element,
    // the share popover open) and moves none, unless it changes a constant of a geometry or type group, whose lengths the wholeness line (tokens/themes, above) holds instead, or brings
    // faces, whose glyphs may move a box (L-068: the walk read a theme's shape before, so any constant, a motion one too, dropped it silently). Each scale a theme swaps repaints the first role
    // that points at one of its steps to that step of its family, read from the source's JSON in each scheme, apart from the generator.
    // Fixtures: a theme rule that pads a button (a box moves), a theme file that sets nothing (no role repaints), a swap with a motion constant and a padding rule (walked, so it moves).
    {
      const src = await colorSource();
      const roles = colorGroup.constants;
      const heldWhole = new Set(groups.filter((g) => g.id !== 'elevation' && (g.system === 'geometry' || g.system === 'type')).flatMap((g) => g.constants.map((c) => c.name)));
      /** Why a theme is not walked for boxes, or '' when it is: a geometry or type constant (the wholeness line holds it), or faces. */
      const exempt = (t) => { const k = Object.keys(t.constants ?? {}).filter((n) => heldWhole.has(n)); return k.length ? `changes ${k.join(', ')}` : t.faces ? 'brings faces' : ''; };
      const themeArgs = await Promise.all(THEMES.map(async (t) => {
        const colourOnly = !exempt(t);
        const expect = Object.entries(t.colour ?? {}).map(([scale, f]) => {
          const role = roles.find((c) => new RegExp(`^var\\(--color-${scale}-\\d+\\)$`).test(c.default));
          const n = Number(/-(\d+)\)$/.exec(role?.default ?? '')?.[1]);
          return { scale, role: role?.name, light: src[f.light]?.steps?.[n]?.light?.css, dark: src[f.dark]?.steps?.[n]?.dark?.css, kept: { light: f.light === colorScales[scale]?.[0], dark: f.dark === colorScales[scale]?.[1] } };
        });
        return { id: t.id, css: await read(`tokens/tokens.theme-${t.id}.css`).catch(() => ''), colourOnly, expect };
      }));
      const walk = (themes, extra = '') => page.evaluate(async ({ themes, extra, open }) => {
        const root = document.documentElement, wasTheme = root.getAttribute('data-affine-theme'), wasScheme = root.getAttribute('data-theme');
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const styles = [...themes.map((t) => t.css), extra].map((css) => { const s = document.createElement('style'); s.textContent = css; document.head.append(s); return s; });
        const opened = [];
        for (const sel of open) { const el = document.querySelector(sel); try { el.showPopover(); opened.push(el); } catch { /* not a popover */ } }
        const els = [...document.body.querySelectorAll('*')];
        const label = (e) => `${e.localName}${e.id ? `#${e.id}` : ''}${e.dataset?.part ? `[data-part=${e.dataset.part}]` : ''}`;
        const boxes = async () => { await frame(); for (const a of document.getAnimations()) { try { a.pause(); a.currentTime = 0; } catch { /* finished */ } } return els.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }); };
        const paint = (value) => { const p = document.createElement('i'); p.style.color = value; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; };
        const moved = [], colours = [];
        try {
          for (const scheme of ['light', 'dark']) {
            root.setAttribute('data-theme', scheme);
            root.removeAttribute('data-affine-theme');
            const base = await boxes(), before = Object.fromEntries(themes.flatMap((t) => t.expect).map((e) => [e.role, paint(`var(${e.role})`)]));
            for (const t of themes) {
              root.setAttribute('data-affine-theme', t.id);
              const got = await boxes();
              if (t.colourOnly) got.forEach((b, i) => { if (b.some((v, k) => Math.abs(v - base[i][k]) > 0.01)) moved.push(`${t.id} ${scheme}: ${label(els[i])} [${base[i].join(', ')}] to [${b.join(', ')}]`); });
              for (const e of t.expect) {
                const now = paint(`var(${e.role})`), want = paint(e[scheme]);
                if (now !== want) colours.push(`${t.id} ${scheme}: ${e.role} paints ${now}, ${e.scale}'s family paints ${want}`);
                else if (now === before[e.role] && !e.kept[scheme]) colours.push(`${t.id} ${scheme}: ${e.role} paints ${now}, as with no theme`);
              }
            }
          }
        } finally {
          if (wasTheme === null) root.removeAttribute('data-affine-theme'); else root.setAttribute('data-affine-theme', wasTheme);
          if (wasScheme === null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', wasScheme);
          for (const el of opened) { try { el.hidePopover(); } catch { /* closed */ } }
          for (const s of styles) s.remove();
          for (const a of document.getAnimations()) { try { a.play(); } catch { /* gone */ } }
        }
        return { elements: els.length, opened: opened.length, moved: moved.slice(0, 6), count: moved.length, colours: colours.slice(0, 6), colourCount: colours.length };
      }, { themes, extra, open: ['ui-popover[for="share-btn"]'] });
      const swaps = themeArgs.filter((t) => t.expect.length);
      const real = await walk(themeArgs).catch((e) => ({ error: first(e) }));
      const padded = await walk(swaps.slice(0, 1), `${themeSelector(swaps[0]?.id)} ui-button { padding-inline-start: 9px; }`).catch((e) => ({ error: first(e) }));
      const empty = await walk(swaps.slice(0, 1).map((t) => ({ ...t, css: '' }))).catch((e) => ({ error: first(e) }));
      const motion = groups.find((g) => g.id === 'motion')?.constants[0]?.name, geometry = groups.find((g) => g.id === 'radius')?.constants[0]?.name;
      const withMotion = swaps[0] && { ...THEMES.find((t) => t.id === swaps[0].id), constants: { [motion]: { value: '1ms', reason: 'a fixture' } } }, withGeometry = withMotion && { ...withMotion, constants: { [geometry]: { value: '-6px', reason: 'a fixture' } } };
      const motionArg = withMotion && { ...swaps[0], colourOnly: !exempt(withMotion) };
      const motioned = motionArg ? await walk([motionArg], `${themeSelector(motionArg.id)} ui-button { padding-inline-start: 9px; }`).catch((e) => ({ error: first(e) })) : { error: 'no swap to add a constant to' };
      const exemptBad = [!motion && 'the motion group has no constant', !geometry && 'the radius group has no constant', withGeometry && !exempt(withGeometry) && `a swap that changes ${geometry} is walked for boxes, though the wholeness line holds it`].filter(Boolean);
      check(!motioned.error && motioned.count > 0 && !exemptBad.length, `${name}: the theme walk reads every theme that keeps the geometry (L-068): a swap with a motion constant (${motion}) and a rule that pads a button moves ${motioned.count ?? 0} boxes; a swap that changes ${geometry} is left to the wholeness line`, motioned.error ?? (exemptBad.join('; ') || 'the swap with a motion constant was not walked: whether a theme moves no box is read from its shape'));
      check(!real.error && real.elements > 200 && real.opened === 1 && !real.count && !real.colourCount, `${name}: the demo renders under each of the ${THEMES.length} themes in light and dark: the ${real.elements} elements, its popover open, keep their boxes under each theme that keeps the geometry (${themeArgs.filter((t) => t.colourOnly).map((t) => t.id).join(', ') || 'none'}${THEMES.filter(exempt).length ? `; left to the wholeness line: ${THEMES.filter(exempt).map((t) => `${t.id}, which ${exempt(t)}`).join('; ')}` : ''}), and each swapped scale repaints its role to its family's step (${swaps.map((t) => `${t.id}: ${t.expect.map((e) => e.role).join(', ')}`).join('; ')})`,
        real.error ?? `${real.opened === 1 ? '' : 'the share popover did not open; '}${[...real.moved, ...real.colours].join(' | ')}. A theme sets inputs only (tokens/themes); a theme that changes no geometry or type constant moves no box`);
      check(swaps.length > 0 && !padded.error && !empty.error && padded.count > 0 && empty.colourCount > 0, `${name}: the theme walk bites (a theme rule that pads a button moves ${padded.count ?? 0} boxes; a theme file that sets nothing leaves ${empty.colourCount ?? 0} roles unpainted)`, padded.error ?? empty.error ?? 'a fixture passed');
    }
    // What the toast line left: #overlay-out written by nothing during the material and theme walks, so no toast's timer ended in them (the nightly of 2026-12-19).
    const late = await page.evaluate(() => { window.__toastWatch?.disconnect(); return { watched: !!window.__toastWatch, writes: window.__toastWrites ?? [], text: document.querySelector('#overlay-out')?.textContent ?? null }; });
    check(late.watched && !late.writes.length && late.text === '', `${name}: no toast ends during the demo's material and theme walks: #overlay-out, emptied by the toast line, is written by nothing until they end`, late.watched ? `#overlay-out was written ${late.writes.length} times (${late.writes.map((w) => `"${w}"`).join(', ')}) and reads "${late.text}"` : 'the toast line set no watch');

    // A real drag on the demo's size slider resizes its scope: the opposite state first (14px text, a 30px control), then the drag.
    const demoSize = () => page.evaluate(() => { const s = document.getElementById('size'), sc = document.getElementById('scope'), b = sc?.querySelector('ui-button'); return { value: s ? s.value : null, font: sc ? sc.style.fontSize : null, height: b ? b.getBoundingClientRect().height : null, out: document.getElementById('size-out')?.textContent ?? null }; });
    let dragged = null, dragError = '';
    const beforeDrag = await demoSize();
    try { await dragAlong(page, '#size', 0.9, 0.12); await frames(page); dragged = await demoSize(); } catch (e) { dragError = first(e); }
    const v = Number(dragged?.value);
    check(!dragError && beforeDrag.value === '14' && beforeDrag.height === 30 && v < 14 && v >= 10 && dragged.font === `${v}px` && dragged.height === 4 * v - 26 && dragged.out === `${v}px text, ${4 * v - 26}px controls`, `${name}: dragging the demo's size slider resizes its scope`, `before ${JSON.stringify(beforeDrag)}, after ${JSON.stringify(dragged)}${dragError ? ', ' + dragError : ''}. #size must exist, expected: a real drag from 0.9 to 0.12 of its width changes its value to 10 or more but under 14, and the scope's font size and its control's height (4F - 26) must follow; look at the slider's input handler in demo/ and the part positions in slider.css`);
    if (cdp) await cdp.detach();
    await page.close();

    // Every other demo/*.html (a shell's page, say): loads with no error, and every ui-, block- and shell- tag on it is defined.
    for (const f of (await readdir(at('demo'))).filter((f) => f.endsWith('.html') && f !== 'index.html').sort()) {
      const other = await context.newPage(), otherErrors = [];
      other.on('pageerror', (e) => otherErrors.push(e.message));
      other.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) otherErrors.push(m.text()); });
      iconsAsked = [];
      await other.goto(`${base}/demo/${f}`);
      const tagsOn = () => [...new Set([...document.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t)))];
      await other.waitForFunction(`(${tagsOn})().every((t) => customElements.get(t))`, null, { timeout: 5000 }).catch(() => {});
      const o = await other.evaluate(`(async () => { await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const tags = (${tagsOn})(); return { tags: tags.length, undefinedTags: tags.filter((t) => !customElements.get(t)) }; })()`);
      check(o.tags > 0 && !o.undefinedTags.length && !otherErrors.length, `${name}: demo/${f} loads with no error and defines every ui-, block- and shell- tag it holds (${o.tags} tags)`, [!o.tags && 'it holds no ui-, block- or shell- element', o.undefinedTags.length && `not defined: ${o.undefinedTags.join(', ')}: import its define file in the page's script (a block's or shell's brings what it uses)`, ...otherErrors].filter(Boolean).join(' | '));
      const otherIcons = iconLine(await other.evaluate(iconsOf), iconsAsked).filter((x) => !x.startsWith('the page has no'));
      check(!otherIcons.length, `${name}: demo/${f} draws every ui-icon from the page's own icons`, otherIcons.join(' | '));
      await other.close();
    }

    // the jig: loads clean, holds the contract's shape, an arrow key makes one change, and no rule fails across the range
    page = await context.newPage();
    errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_FAILED/.test(m.text())) errors.push(m.text()); });
    iconsAsked = [];
    cdp = name === 'chromium' ? await context.newCDPSession(page) : null;
    await page.goto(`${base}/jig/dist/jig.html`);
    await page.waitForFunction(() => window.jig, null, { timeout: 15000 }).catch(() => {});
    const jig = await page.evaluate(async () => {
      // The tags on the page that are not defined, and whether block-jig is, read first: a jig whose block never ran has no window.jig, and the line must still name block-jig.
      const tagsOn = (root) => [...new Set([...root.querySelectorAll('*')].map((e) => e.localName).filter((t) => /^(ui|block|shell)-/.test(t)))];
      const defined = () => ({ undefinedTags: tagsOn(document).filter((t) => !customElements.get(t)), blockJig: !!customElements.get('block-jig') && !!document.querySelector('block-jig') });
      if (!window.jig) return { loaded: false, ...defined() };
      const out = { loaded: true, kind: document.querySelector('[data-jig]')?.getAttribute('data-jig'), canvas: !!document.querySelector('[data-jig-canvas]'), constants: document.querySelectorAll('[data-jig-constant]').length, notNumber: [...document.querySelectorAll('[data-jig-constant]')].filter((e) => e.localName !== 'ui-number').map((e) => `${e.localName}${e.getAttribute('data-part') ? '[data-part=' + e.getAttribute('data-part') + ']' : ''} (${e.getAttribute('data-jig-constant')})`) };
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
      // Again after it has run (its canvas written, three sizes solved), and the ui- tags inside block-jig.
      Object.assign(out, defined());
      out.inBlock = tagsOn(document.querySelector('block-jig') ?? document.createElement('div')).filter((t) => t.startsWith('ui-'));
      document.querySelector('[data-jig-constant]')?.focus();
      return out;
    });
    {
      const jm = layerData.blocks.find((b) => b.id === 'jig');
      const usesTags = (jm?.uses?.components ?? []).map((id) => `ui-${id}`);
      const outside = (jig.inBlock ?? []).filter((t) => !usesTags.includes(t));
      check(jig.loaded && jig.blockJig && !(jig.undefinedTags ?? []).length && !outside.length, `${name}: the built jig defines block-jig and every ui-, block- and shell- tag on it after it has run, and each ui- tag inside block-jig is in its uses`,
        [!jig.loaded && 'the jig did not load (window.jig never set)', !jig.blockJig && 'block-jig is not defined on jig/dist/jig.html, or the page holds none: jig/kit.js imports kit/blocks/jig/jig.define.js', jig.undefinedTags?.length && `not defined: ${jig.undefinedTags.join(', ')}`, outside.length && `inside block-jig and not in kit/blocks/jig/jig.manifest.ts uses: ${outside.join(', ')}`].filter(Boolean).join(' | ') + '. Add the component to uses and its define file to kit/blocks/jig/jig.define.js, then npm run build');
    }
    check(jig.loaded && !errors.length, `${name}: the jig loads with no error`, errors.join(' | '));
    check(!iconsAsked.length, `${name}: the jig asks the network for no icon`, iconsAsked.join(' | '));
    // The jig on the kit's palette (L-056): its ground is the mid rung and its text the ink, as the source file's own css computes them in each scheme (slate 2 and 11 in light, sand 1 and 11 in dark), never a hand conversion.
    {
      const src = await colorSource(), rgbOf = (css) => page.evaluate((v) => { const i = document.createElement('i'); i.style.color = v; document.body.append(i); const c = getComputedStyle(i).color; i.remove(); return c; }, css);
      const want = { light: [await rgbOf(src.slate.steps[2].light.css), await rgbOf(src.slate.steps[11].light.css)], dark: [await rgbOf(src.sand.steps[1].dark.css), await rgbOf(src.sand.steps[11].dark.css)] };
      const got = [];
      try {
        for (const scheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme: scheme });
          const now = await page.evaluate(() => { const b = getComputedStyle(document.body); const c = document.createElement('i'); c.style.color = 'var(--color-mid)'; document.body.append(c); const paper = getComputedStyle(c).color; c.remove(); return [b.backgroundColor, b.color, paper]; });
          if (now[0] !== want[scheme][0] || now[1] !== want[scheme][1]) got.push(`${scheme}: the jig's ground ${now[0]} and text ${now[1]}, the kit's mid and ink ${want[scheme].join(' and ')}`);
        }
      } finally { await page.emulateMedia({ colorScheme: null }); }
      check(!got.length, `${name}: the jig's ground and text are the kit's mid rung and ink in light and dark (tokens/tokens.color.css inlined)`, got.join(' | ') + '. jig/jig.src.html reads var(--color-mid) and var(--color-ink); jigHtml fills /*TOKENS:color*/');
    }
    if (jig.loaded) {
      await page.keyboard.press('ArrowUp');
      const changes = await page.evaluate(() => window.jig.changeSet().changes);
      const refused = await page.evaluate(() => { const set = window.jig.changeSet(); set.base.sha256 = '0'.repeat(64); set.base.version = 'x'; return window.jig.importSet(JSON.stringify(set)).length > 0; });
      check(jig.kind === 'system' && jig.canvas && jig.constants > 0, `${name}: the jig has its markers (${jig.constants} constants)`, `kind ${jig.kind}, canvas ${jig.canvas}, ${jig.constants} data-jig-constant elements: the jig needs data-jig on its root, a data-jig-canvas, and a data-jig-constant on each constant's ui-number`);
      check(!jig.notNumber.length, `${name}: every data-jig-constant sits on a ui-number element, not on its text part`, `found on: ${jig.notNumber.join(', ')}. Put the marker on the ui-number (jig/CONTEXT.md)`);
      check(jig.clean && jig.sha, `${name}: the jig's change set is empty at load and its base hash is stamped`);
      check(changes.length === 1 && /^tokens\//.test(changes[0].home), `${name}: ArrowUp makes one change, and its home is a token file`, JSON.stringify(changes).slice(0, 200));
      check(refused, `${name}: the jig refuses a change set made against another base`);
      const jigInputs = await inputsOf(page, cdp);
      const n = demoInputs.n + jigInputs.n, ui = demoInputs.ui + jigInputs.ui, native = [...demoInputs.inControl, ...jigInputs.inControl], strays = [...demoInputs.strays, ...jigInputs.strays], copies = demoInputs.copies + jigInputs.copies;
      check(ui > 0 && native.length === 0, `${name}: no kit control holds a native input, select or textarea, at any depth, on the demo or the jig (${ui} ui-* elements inspected)`, ui ? `${native.length} found, ${[...new Set(native)].join(', ')}: no kit control holds a native input, select or textarea (decision D22) but ui-upload's hidden file input (D57). A page's own may sit only in ${[...LAYOUT_TAGS].join(', ')}` : 'no ui-* element found on either page');
      check(ui > 0 && strays.length === 0, `${name}: the only native elements a kit component makes are ui-button's hidden submit and ui-upload's hidden file input; every other native control inside a ui-* is the page's, in layout-only elements (a part a component made carries data-created)`, ui ? `${strays.length} found, ${[...new Set(strays)].join(', ')}. A native button, input, select or textarea may sit only in ${[...LAYOUT_TAGS].join(', ')}; the ones allowed in any other are a hidden button[type=submit] directly in a ui-button (decision D22) and a created, hidden input[type=file] directly in a ui-upload (D57). One marked (made by a component) was made by a kit class, whatever its parent: look for a button, input, select or textarea in a component's static parts` : 'no ui-* element found on either page');
      check(n > 0 && !demoInputs.problems.length && !jigInputs.problems.length, `${name}: every ui-input, ui-number, ui-textarea, ui-slider and ui-select on the demo and the jig exposes one named textbox, spinbutton, slider or combobox (${n}; ${copies} not on screen, read on a copy; a slider and a select are read from ${name === 'chromium' ? "the browser's accessibility tree, and the element for a name" : 'the element: only Chromium gives a page driver the accessibility tree (CDP), so Firefox and WebKit read the internals role and the accname order from the element'})`, n ? [...demoInputs.problems, ...jigInputs.problems].join(' | ') + '. Expected one named textbox, spinbutton, slider or combobox on each: give it an aria-label, an aria-labelledby or a label for it (a title does not name it); look at the element named before the colon' : 'no ui-input, ui-number, ui-textarea, ui-slider or ui-select found on either page');
      check(jig.control === 30, `${name}: a canvas button is 30px tall at 14px text`, `it is ${jig.control}`);
      check(!jig.voided.length, `${name}: every scope in the jig resolves its tokens`, `--control-height is empty on: ${jig.voided.join(', ')}. A scope must not take line-height from a token (tokens/CONTEXT.md)`);
      for (const [size, list] of Object.entries(jig.rules)) check(!list.length, `${name}: no jig rule fails at ${size}px text`, list.join(' | '));
      // Undo belongs to the text while typing in one of the jig's text controls, and to the jig otherwise. The dial change from ArrowUp above is still there.
      const note = () => page.evaluate(() => document.getElementById('note').value);
      const count = () => page.evaluate(() => window.jig.changeSet().changes.length);
      await page.evaluate(() => document.getElementById('note').focus());
      await page.keyboard.type('why');
      const typed = [await note(), await count()];
      await page.keyboard.press('ControlOrMeta+Z');
      const text = [await note(), await count()];
      check(typed[0] === 'why' && typed[1] === 1 && text[1] === 1 && text[0].length < 3, `${name}: undo while typing in the jig undoes the text, not a dial change`, `typed ${JSON.stringify(typed)}, after undo ${JSON.stringify(text)}: the jig's undo handler must leave a key in a ui-input or ui-textarea text part alone`);
      const dialFocused = await page.evaluate(() => { const d = document.querySelector('[data-jig-constant]'); if (!d) return false; d.focus(); return true; });
      if (dialFocused) await page.keyboard.press('ControlOrMeta+Z');
      const dial = await count();
      check(dialFocused && dial === 0, `${name}: undo outside a text control undoes the dial change`, dialFocused ? `${dial} changes remain after undo with a dial focused` : 'the jig has no [data-jig-constant] element to focus, so undo outside a text control was not tried. Each constant\'s ui-number needs the marker (jig/CONTEXT.md)');
      // A trusted press low in a text box, below its text, must leave focus in that box's text part (the box is a column its text part fills; a block box left the press on the element itself).
      const areas = await page.evaluate(() => { const all = [...document.querySelectorAll('ui-textarea')]; const onScreen = (a) => { const r = a.getBoundingClientRect(); return a.checkVisibility() && r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth; }; const seen = all.find(onScreen); if (seen) seen.setAttribute('data-t-area', ''); return { all: all.length, shown: !!seen }; });
      let low = null, lowError = '';
      if (areas.shown) {
        try {
          const area = page.locator('[data-t-area]');
          await page.evaluate(() => document.activeElement?.blur());
          const where = () => page.evaluate(() => { const a = document.querySelector('[data-t-area]'), part = a.querySelector(':scope > [data-part="text"]'), at = document.activeElement; return { inText: !!part && at === part, at: at ? at.localName + (at.id ? '#' + at.id : '') : null, boxHeight: a.getBoundingClientRect().height, textBottom: part ? part.getBoundingClientRect().bottom - a.getBoundingClientRect().top : null }; });
          const beforePress = await where();
          await area.scrollIntoViewIfNeeded({ timeout: 3000 });
          const box = await area.boundingBox();
          // Read focus while the button is still down: a click on the element itself would focus the text part afterwards, and hide that the press landed beside it.
          await page.mouse.move(box.x + box.width / 2, box.y + box.height - 4);
          await page.mouse.down();
          try { low = { before: beforePress, held: await where() }; } finally { await page.mouse.up(); }
          low.after = await where();
        } catch (e) { lowError = first(e); }
        await page.evaluate(() => document.querySelector('[data-t-area]')?.removeAttribute('data-t-area'));
      }
      check(areas.shown && !lowError && low && !low.before.inText && low.held.inText && low.after.inText, `${name}: a mouse press low in a jig text box leaves focus in its text part`,
        !areas.all ? 'the jig has no ui-textarea, so this line could not run. The jig needs one (its #note box)' : !areas.shown ? `the jig has ${areas.all} ui-textarea but none on screen, so this line could not press one. One must be visible at load (its #note box)`
          : `${JSON.stringify(low)}${lowError ? ', ' + lowError : ''}. A real press 4px above the bottom edge of a ui-textarea must have focus in its [data-part="text"] while the button is still down (held) and after the release (after); if it is on the box or the body, the text part does not fill the box: look at the jig's rules for ui-textarea (display must stay the kit's column, jig/jig.src.html) and at text-field.css`);
      // Solve's target is a ui-select; a pick re-solves, by mouse and by keys, and nothing else moves.
      const solveState = () => page.evaluate(() => { const isOff = (id) => { const b = document.getElementById(id); return !b || b.disabled === true || b.hasAttribute('disabled'); }; const el = document.getElementById('s-target'); return { tag: el?.localName ?? null, options: el ? el.querySelectorAll('ui-option').length : 0, native: document.querySelectorAll('select').length, value: el?.value ?? null, out: document.getElementById('s-out')?.textContent ?? null, open: el ? el.matches(':state(open)') : false, changes: window.jig.changeSet().changes.length, undoOff: isOff('undo'), redoOff: isOff('redo') }; });
      const before = await solveState();
      const target = page.locator('#s-target');
      let mouse = null, keys = null, geo = null, solveError = '';
      if (before.tag === 'ui-select' && before.options >= 2) {
        try {
          await target.scrollIntoViewIfNeeded({ timeout: 3000 });
          await target.click({ timeout: 3000 });
          const opened = await solveState();
          geo = await page.evaluate(() => { const box = document.getElementById('s-target'), probe = box.parentElement.appendChild(document.createElement('div')), margin = (probe.style.height = 'var(--control-margin)', probe.getBoundingClientRect().height); probe.remove(); const list = box.querySelector('[data-part="list"]'), row = box.querySelector('ui-option'), ref = document.getElementById('s-value'), l = list.getBoundingClientRect(), b = box.getBoundingClientRect(); return { row: row.getBoundingClientRect().height, control: ref.getBoundingClientRect().height, box: b.height, margin, below: l.top - b.bottom, above: b.top - l.bottom, side: l.top >= b.bottom - 0.5 ? 'below' : l.bottom <= b.top + 0.5 ? 'above' : 'over it', left: l.left - b.left, inside: l.top >= 0 && l.left >= 0 && l.bottom <= document.documentElement.clientHeight && l.right <= document.documentElement.clientWidth, shown: l.height > 0 }; });
          const second = page.locator('#s-target ui-option').nth(1);
          const optionValue = await second.getAttribute('value');
          await second.click({ timeout: 3000 });
          mouse = { opened: opened.open, after: await solveState(), optionValue };
          await page.mouse.move(0, 0);
          await target.focus({ timeout: 3000 });
          await page.keyboard.press('ArrowDown');
          const openedByKey = (await solveState()).open;
          await page.keyboard.press('ArrowDown');
          await page.keyboard.press('Enter');
          keys = { opened: openedByKey, after: await solveState() };
        } catch (e) { solveError = String(e.message).split('\n')[0]; }
      }
      // The buttons' disabled state is repainted only by update(); the history is what a pick must keep. The dial change undone above is in the redo list: after the picks, Redo must still bring it back.
      let history = null;
      if (!solveError && keys) {
        try {
          const changes = () => page.evaluate(() => window.jig.changeSet().changes.length);
          await page.locator('#redo').click({ timeout: 3000 });
          const redone = await changes();
          await page.locator('#undo').click({ timeout: 3000 });
          history = { redone, undone: await changes() };
        } catch (e) { solveError = String(e.message).split('\n')[0]; }
      }
      const kept = !!history && !before.redoOff && history.redone === before.changes + 1 && history.undone === before.changes;
      const solved = kept && before.tag === 'ui-select' && before.options >= 2 && before.native === 0 && before.value === '--control-height' && !!before.out && !before.open
        && !solveError && mouse && mouse.opened && mouse.after.value === mouse.optionValue && mouse.after.value !== before.value && mouse.after.out !== before.out && !mouse.after.open
        && keys && keys.opened && keys.after.value !== mouse.after.value && keys.after.out !== mouse.after.out && !keys.after.open && keys.after.changes === before.changes && mouse.after.changes === before.changes
        && mouse.after.undoOff === before.undoOff && mouse.after.redoOff === before.redoOff && keys.after.undoOff === before.undoOff && keys.after.redoOff === before.redoOff;
      check(!!geo && geo.shown && geo.row === geo.control && geo.row === geo.box && geo.inside && Math.abs(geo.left) < 1 && geo.margin > 0 && Math.abs((geo.side === 'below' ? geo.below : geo.side === 'above' ? geo.above : NaN) - geo.margin) < 0.02, `${name}: the jig's Solve list opens inside the viewport at the select, one panel margin from it, with rows one panel control tall`, `it opened ${geo?.side}: measured ${JSON.stringify(geo)}. The list must start one panel margin (--control-margin) below the select's box, or end that far above it (gap below ${geo?.below}, above ${geo?.above}, wanted ${geo?.margin}); it is a descendant of the panel and must read its tokens (row = a panel ui-number's height)`);
      check(solved, `${name}: the jig's Solve target is a ui-select, and picking one re-solves`, `before ${JSON.stringify(before)}; mouse ${JSON.stringify(mouse)}; keys ${JSON.stringify(keys)}; Redo after the picks ${JSON.stringify(history)}${solveError ? '; ' + solveError : ''}. #s-target must be a ui-select with at least two ui-option, no native select in the jig, and a pick must run solve() without opening, stepping or undoing anything else: the change count and the Undo and Redo buttons' disabled state (undoOff, redoOff) stay as they were, so a pick must not call remember(). The history itself is read too: the dial change undone before the picks must still be redoable after them (Redo brings the change count to ${before.changes + 1}), so a pick that empties the redo list fails even if the buttons were not repainted`);
      // Tab from the open list: the engine moves focus on from the select to the next control. The option is picked, the list closes, and focus must land in #s-value.
      let tab = null;
      if (before.tag === 'ui-select') {
        try {
          await page.mouse.move(0, 0);
          await target.focus({ timeout: 3000 });
          await page.keyboard.press('Escape');
          await page.keyboard.press('ArrowDown');
          const opened = (await solveState()).open;
          await page.keyboard.press('Tab');
          await frames(page);
          tab = await page.evaluate(() => { const a = document.activeElement, v = document.getElementById('s-value'); return { closed: !document.getElementById('s-target').matches(':state(open)'), inValue: !!v && (a === v || v.contains(a)), at: a ? a.localName + (a.id ? '#' + a.id : '') + (a.getAttribute('data-part') ? '[data-part=' + a.getAttribute('data-part') + ']' : '') : null }; });
          tab.opened = opened;
        } catch (e) { tab = { error: String(e.message).split('\n')[0] }; }
      }
      check(!!tab && tab.opened === true && tab.closed && tab.inValue, `${name}: Tab from the open Solve list closes it and leaves focus in the Target number beside it`, `${JSON.stringify(tab)}: with the list open by ArrowDown, a real Tab must end with focus inside #s-value; an engine that drops focus to the body (Firefox, the list hidden while it holds focus) leaves a keyboard user at the top of the page`);

      // Trusted drags and keys on the jig's own sliders. The undo above has left the change set empty; each line puts back what it moved.
      const start = await page.evaluate(() => JSON.stringify(window.jig.changeSet()));
      const view = () => page.evaluate(() => ({ f: document.getElementById('c-f')?.value ?? null, outF: document.getElementById('o-f')?.textContent ?? null, height: document.querySelector('#nest-card ui-button')?.getBoundingClientRect().height ?? null, zoom: document.getElementById('c-zoom')?.value ?? null, outZoom: document.getElementById('o-zoom')?.textContent ?? null, ctxZoom: window.jig.changeSet().context.zoom, ctxF: window.jig.changeSet().context.fontSize }));
      const view0 = await view();
      let viewError = '', viewDrag = null, zoomDrag = null, imported = null;
      try { await dragAlong(page, '#c-f', 0.3, 0.8); await frames(page); viewDrag = await view(); } catch (e) { viewError = first(e); }
      const F = Number(viewDrag?.f);
      check(!viewError && view0.f === '14' && view0.height === 30 && F > 14 && viewDrag.outF === `${F}px` && viewDrag.height === 4 * F - 26 && viewDrag.ctxF === F, `${name}: dragging the jig's font-size slider resizes the canvas`, `before ${JSON.stringify(view0)}, after ${JSON.stringify(viewDrag)}${viewError ? ', ' + viewError : ''}. Expected: a real drag on #c-f must set the font size: its read-out, the context and a canvas control's height (4F - 26)`);
      viewError = '';
      try { await dragAlong(page, '#c-zoom', 0.1, 0.9); await frames(page); zoomDrag = await view(); } catch (e) { viewError = first(e); }
      const Z = Number(zoomDrag?.zoom);
      check(!viewError && view0.zoom === '5' && view0.ctxZoom === 5 && Z > 5 && zoomDrag.outZoom === `${Z}\u00d7` && zoomDrag.ctxZoom === Z, `${name}: dragging the jig's zoom slider sets the zoom`, `before ${JSON.stringify(view0)}, after ${JSON.stringify(zoomDrag)}${viewError ? ', ' + viewError : ''}. Expected: a real drag on #c-zoom from 0.1 to 0.9 of its width raises the zoom above 5, with the read-out "N\u00d7" and the context following; look at the slider's pointer handling (kit/components/slider) and the jig's #c-zoom listener`);
      // The sliders follow the page's own state: a context set by an imported change set, and a row of the size table, write back to them.
      viewError = '';
      // The size table is on the Sizes tab: select the tab with a real click, then click the row's button the same way.
      try {
        await page.evaluate(() => { const set = window.jig.changeSet(); set.context.fontSize = 18; set.context.zoom = 7; window.jig.importSet(JSON.stringify(set)); });
        await frames(page);
        imported = await view();
        await page.locator('#tabbtn-sizes').click({ timeout: 3000 });
        const rowButton = page.locator('#matrix tr[data-n="12"] ui-button.go');
        await rowButton.scrollIntoViewIfNeeded({ timeout: 3000 });
        await rowButton.click({ timeout: 3000 });
        await frames(page);
        imported = { ...imported, row: await view() };
      } catch (e) { viewError = first(e); }
      check(!viewError && imported?.f === '18' && imported.outF === '18px' && imported.zoom === '7' && imported.outZoom === '7\u00d7' && imported.row.f === '12' && imported.row.outF === '12px', `${name}: the jig's view sliders follow an imported context and a click on a size row`, `after import ${JSON.stringify(imported)}${viewError ? ', ' + viewError : ''}. Expected: an imported fontSize 18 and zoom 7 show on #c-f and #c-zoom (value and read-out), and a real click on the Sizes tab (#tabbtn-sizes) and then on row 12's button sets them to 12. If an error is named, Playwright could not click that element: look at it being visible and unobstructed. Otherwise look at update() in jig/jig.src.html writing back to the sliders`);
      await page.evaluate((json) => window.jig.importSet(json), start);
      await frames(page);
      // One constant's slider and its number box follow each other, and the change set records it.
      const pick = await page.evaluate(() => {
        const box = [...document.querySelectorAll('[data-jig-constant]')].find((n) => n.parentElement.querySelector('ui-slider')?.checkVisibility());
        if (!box) return null;
        box.setAttribute('data-t-number', ''); box.parentElement.querySelector('ui-slider').setAttribute('data-t-slider', '');
        return box.getAttribute('data-jig-constant');
      });
      const rowState = () => page.evaluate(() => {
        const n = document.querySelector('[data-t-number]'), r = document.querySelector('[data-t-slider]');
        const t = r.querySelector('[data-part="thumb"]').getBoundingClientRect(), b = r.getBoundingClientRect(), min = Number(r.min), max = Number(r.max);
        return { number: n.value, slider: r.value, pn: Number(r.style.getPropertyValue('--pn')), want: (Number(r.value) - min) / (max - min), thumb: (t.left + t.width / 2 - b.left - t.width / 2) / (b.width - t.width), changes: window.jig.changeSet().changes.map((c) => [c.home, c.to]) };
      });
      const agree = (r) => Number(r.number) === Number(r.slider) && Math.abs(r.pn - r.want) < 1e-9 && Math.abs(r.thumb - r.want) < 1e-3;
      let rowError = '', r0 = null, r1 = null, r2 = null, r3 = null;
      if (pick) {
        try {
          r0 = await rowState();
          await dragAlong(page, '[data-t-slider]', 0.1, 0.75); await frames(page);
          r1 = await rowState();
          await page.evaluate(() => document.querySelector('[data-t-number]').focus());
          await page.keyboard.press('ArrowUp'); await frames(page);
          r2 = await rowState();
          await page.evaluate(() => document.querySelector('[data-t-slider]').focus());
          await page.keyboard.press('ArrowRight'); await frames(page);
          r3 = await rowState();
        } catch (e) { rowError = first(e); }
      }
      const moved = (a, b) => a && b && a.slider !== b.slider;
      check(pick && !rowError && r0.changes.length === 0 && agree(r0) && moved(r0, r1) && agree(r1) && r1.changes.length === 1 && r1.changes[0][1] === Number(r1.slider), `${name}: a constant's slider and its number box follow each other, and the change set records it (drag)`, `${pick ?? 'no constant has a visible slider'}: before ${JSON.stringify(r0)}, after a drag ${JSON.stringify(r1)}${rowError ? ', ' + rowError : ''}. Expected: a real drag from 0.1 to 0.75 of the slider changes its value; the number box, the --pn and the thumb position all equal it, and the change set holds one change to that value. Look at the slider's pointer handling and at the jig's slider-to-number sync`);
      check(pick && !rowError && moved(r1, r2) && agree(r2) && r2.changes[0]?.[1] === Number(r2.number), `${name}: stepping a constant's number box with a key moves its slider and thumb`, `${pick}: before ${JSON.stringify(r1)}, after ArrowUp ${JSON.stringify(r2)}${rowError ? ', ' + rowError : ''}. Expected: ArrowUp in the number box moves the slider's value, --pn and thumb, and the change set records the box's value. Look at the jig's number-to-slider sync`);
      check(pick && !rowError && moved(r2, r3) && agree(r3) && r3.changes[0]?.[1] === Number(r3.slider), `${name}: a key on a constant's slider changes the constant`, `${pick}: before ${JSON.stringify(r2)}, after ArrowRight ${JSON.stringify(r3)}${rowError ? ', ' + rowError : ''}. Expected: ArrowRight on the focused slider moves its value, the number box, --pn and thumb, and the change set records it. Look at the slider's keydown handler (kit/components/slider)`);
      await page.evaluate((json) => { document.querySelectorAll('[data-t-number], [data-t-slider]').forEach((e) => { e.removeAttribute('data-t-number'); e.removeAttribute('data-t-slider'); }); window.jig.importSet(json); }, start);
      await frames(page);
    }
    if (cdp) await cdp.detach();
    })();
    const pagesStart = Date.now();
    const pagesEnd = await bounded(pagesPart, PAGES_BOUND_MS);
    if (!partial || only.has('pages')) say('time', `${name}: the demo, the jig, the example pages and compose's exports ${pagesEnd === TIMED_OUT || pagesEnd?.error ? 'ended after' : 'took'} ${((Date.now() - pagesStart) / 1000).toFixed(1)}s`, console);
    if (pagesEnd?.error) { abandoned = true; report(false, `${name}: the demo, the jig, the example pages and compose's exports failed: ${first(pagesEnd.error)}`, `a call on /demo/, /jig/dist/jig.html, an example page or a compose export (scripts/check/compose-pages.mjs) threw before they finished (a page that does not load, or closed under the check). The ${name} browser was closed, the reach lines did not run and the other engines ran.`); }
    else if (pagesEnd === TIMED_OUT) { abandoned = true; report(false, `${name}: the demo, the jig, the example pages and compose's exports timed out after ${PAGES_BOUND_MS / 1000}s`, `/demo/, /jig/dist/jig.html, an example page or a compose export (scripts/check/compose-pages.mjs) did not finish in ${PAGES_BOUND_MS / 1000}s (a normal run takes a few seconds): a page hangs, usually a loop that never ends. Run the page in a browser and look at the console. The ${name} browser was closed, the reach lines did not run and the other engines ran.`); }
    reach: if (!abandoned) {
      // Reach (kit/test/cases.js; S3 of docs/loops/token-blocks): each listed property, set inline on the element and on a wrapper, must change a case's snapshot when it should.
      // Its own page: the suite page with its tests replaced by the kit's define files, so it has the suite's stylesheets and none of its state. Each component is one evaluate, bounded on its own.
      // A case is mounted, put in its state, made to hold still; then, with no wait, each name is set, measured and unset. A change counts only if unsetting it puts the snapshot back.
      const rerrors = [];
      const rp = await context.newPage();
      rp.on('pageerror', (e) => rerrors.push(e.message));
      await exposeDrive(rp, env);
      await rp.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.reachReady = true;\n` }));
      const loaded = await bounded((async () => { await rp.goto(`${base}/kit/test/`, { timeout: 0 }); await rp.waitForFunction(() => window.reachReady, null, { timeout: 0 }); })(), REACH_BOUND_MS);
      if (loaded) {
        abandoned = true;
        report(false, `${name}: the reach page did not load in ${REACH_BOUND_MS / 1000}s`, `${loaded === TIMED_OUT ? 'the page did not finish loading' : first(loaded.error)}: a define file in the registry failed to import, so window.reachReady was never set. ${rerrors.join(' | ')}`);
        await closeBrowser(browser);
        break reach;
      }
      await rp.bringToFront();
      const reachOf = [];
      const reachStart = Date.now();
      // Every item with properties: the components, then the private components, blocks and shells (each with the CSS of what it uses, its private components' and its own, as the headless line links them), then the patterns, whose root is their selector.
      const reachItems = [...layerEls, ...layerPatterns].filter((x) => x.m.properties?.length && named(x)).map((x) => {
        const deps = x.layer === 'blocks' || x.layer === 'shells' ? [...(x.m.uses?.components ?? []).flatMap((id) => layerEls.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(x.m.uses?.patterns ?? []).flatMap((id) => layerPatterns.find((r) => r.id === id)?.css ?? []), ...layerEls.filter((p) => p.owner === `${x.layer}/${x.id}`).flatMap((p) => p.css)] : [];
        return { x, tag: x.tag ?? x.key, root: x.tag ?? x.m.selector, css: x.layer === 'components' ? [] : [...new Set([...deps, ...x.css])], own: x.css.at(-1) };
      });
      /** The page function of one item's reach: every case, each name set inline and on a wrapper. */
      const reachPage = async (c) => {
            const now = () => performance.now();
            const paint = await import('/kit/test/cases.js'), icon = await import('/kit/components/icon/icon.js');
            // A layer item: its stylesheets linked (once, after the page's own) and the define files of its tag and of every tag in its example imported.
            for (const f of c.css) if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === new URL(`/${f}`, location.href).href)) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/${f}` }); l.dataset.reach = f; document.head.append(l); await new Promise((r) => { l.onload = r; l.onerror = r; }); }
            for (const d of c.defines) await import(`/${d}`);
            icon.registerIcons(paint.standIns([c])); icon.setIconSource(null);
            const settle = async (host) => { await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 20)); }; // 20 ms on the clock: a chain of 0 ms timers can end with no other timer fired, and a moving page then reads as still
            const out = { inline: {}, wrap: {}, tried: [], drivers: [], unsteady: [], cases: 0, ms: { waits: 0, inline: 0, wrap: 0 } };
            for (const p of c.names) { out.inline[p.name] = false; out.wrap[p.name] = false; }
            for (const k of paint.cases(c)) {
              out.cases++;
              const host = document.createElement('div');
              host.className = 'scope'; host.style.fontSize = '17px'; // not 14: a sentinel of 3px must not equal a default such as 3em / 14
              document.body.append(host);
              const start = now(), spent = { inline: 0, wrap: 0 };
              try {
                const wrap = document.createElement('div');
                host.append(wrap);
                wrap.innerHTML = k.html;
                await settle(host);
                const root = wrap.querySelector(k.root);
                if (!root) { out.drivers.push(`${c.tag}: its example has no ${k.root}`); continue; }
                // The example's own inline custom properties on the root (the App Shell's --shell-app-min-height) move to the host: unsetting a name on the root would delete them, and they would shadow the wrapper's.
                for (const n of [...root.style].filter((n) => n.startsWith('--'))) { host.style.setProperty(n, root.style.getPropertyValue(n)); root.style.removeProperty(n); }
                for (const [a, v] of Object.entries(k.attrs)) root.setAttribute(a, v);
                try { await paint.apply(k, root, { drive: window.drive, host: wrap }); } catch (e) { out.drivers.push(String(e.message ?? e)); continue; }
                // The base holds still: two snapshots a settle apart are equal, in at most three settles.
                let base = JSON.stringify(paint.snapshot(host, { drawn: true })), held = false;
                for (let n = 0; n < 3 && !held; n++) { await settle(host); const s = JSON.stringify(paint.snapshot(host, { drawn: true })); held = s === base; base = s; }
                if (!held) { out.unsteady.push(k.name); continue; }
                const found = { inline: new Set(), wrap: new Set() };
                let steady = true;
                for (const [mode, el] of [['inline', root], ['wrap', wrap]]) {
                  const t = now();
                  // A corner shape (L-091) draws nothing in an engine without corner-shape: it counts as reached there, since no style could show it.
                  if (!CSS.supports('corner-shape', 'bevel')) for (const p of c.names) if (/-corner-shape$/.test(p.name)) found[mode].add(p.name);
                  // Playwright's Firefox hides every scrollbar by a sheet of its own (scrollbar-width: none, over any author's), so no style can show the property there: counted as reached. Chromium and WebKit read it.
                  const bar = host.appendChild(document.createElement('i')); bar.style.setProperty('scrollbar-width', 'thin', 'important');
                  if (getComputedStyle(bar).scrollbarWidth === 'none') for (const p of c.names) if (/-scrollbar-width$/.test(p.name)) found[mode].add(p.name);
                  bar.remove();
                  const left = c.names.filter((p) => !out[mode][p.name]);
                  const set = (list) => list.forEach((p) => el.style.setProperty(p.name, p.value));
                  const unset = (list) => list.forEach((p) => el.style.removeProperty(p.name));
                  const snap = () => JSON.stringify(paint.snapshot(host, { drawn: true }));
                  if (left.length) {
                    set(left); const all = snap(); unset(left);
                    if (all !== base) for (const p of left) {
                      set([p]); const withIt = snap(); unset([p]);
                      if (withIt === base) continue;
                      if (snap() === base) found[mode].add(p.name); else { steady = false; break; }
                    }
                  }
                  spent[mode] = now() - t;
                  if (!steady) break;
                }
                if (!steady) { out.unsteady.push(k.name); continue; }
                out.tried.push(k.name);
                for (const mode of ['inline', 'wrap']) for (const n of found[mode]) out[mode][n] = true;
              } finally {
                await paint.letGo(host, window.drive); // a press case's button, let up while its host is mounted (L-058)
                host.remove(); document.querySelectorAll('span[data-paint]').forEach((s) => s.remove());
                out.ms.inline += spent.inline; out.ms.wrap += spent.wrap; out.ms.waits += now() - start - spent.inline - spent.wrap;
              }
            }
            await window.drive([{ move: [0, 0] }, { release: true }]); // a press case holds the button until the next case: let it up before the next item
            return out;
          };
      const reachArgs = (item) => { const c = item.x.m; const tagsIn = [...new Set([...(item.x.tag ? [item.x.tag] : []), ...[...[c.example ?? '', ...(c.examples ?? []).map((e) => e.markup)].join(' ').matchAll(/<((?:ui|block|shell)-[a-z-]+)/g)].map((m) => m[1])])].filter((t) => defineOf[t]); return { id: c.id, tag: item.tag, root: item.root, props: c.props ?? [], example: c.example, examples: item.x.layer === 'components' && FROZEN.includes(c.id) ? [] : (c.examples ?? []), states: c.states ?? [], css: item.css, defines: tagsIn.filter((t) => item.x.layer !== 'components' || t !== item.x.tag).map((t) => defineOf[t]), names: c.properties.map((p) => ({ name: p.name, value: sentinel(p.name) })) }; };
      for (const item of reachItems) {
        const c = item.x.m;
        const block = ((await read(item.own).catch(() => '')) ?? '').includes('/* tokens */');
        let res;
        const end = await bounded((async () => {
          res = await rp.evaluate(reachPage, reachArgs(item)).catch((e) => ({ error: first(e) }));
          // A property a stylesheet reads only under forced colours changes nothing outside them: an item with one left is measured again there.
          if (!res.error && (Object.values(res.inline).some((ok) => !ok) || Object.values(res.wrap).some((ok) => ok !== block))) {
            await rp.emulateMedia({ forcedColors: 'active' });
            const forced = await rp.evaluate(reachPage, reachArgs(item)).catch((e) => ({ error: first(e) }));
            await rp.emulateMedia({ forcedColors: null });
            if (forced.error) res = forced;
            else for (const way of ['inline', 'wrap']) for (const [n, ok] of Object.entries(forced[way])) if (way === 'inline' ? ok : ok === block) res[way][n] = ok;
          }
        })(), REACH_BOUND_MS);
        if (end === TIMED_OUT || end?.error) {
          abandoned = true;
          report(false, `${name}: the reach lines timed out at ${item.tag} after ${REACH_BOUND_MS / 1000}s`, `${end === TIMED_OUT ? `measuring ${item.tag} did not finish` : first(end.error)}: a state driver or a settle never returned. The ${name} browser was closed and the other engines ran. ${rerrors.join(' | ')}`);
          await closeBrowser(browser);
          break reach;
        }
        reachOf.push({ c: { ...c, tag: item.tag }, item, block, res });
      }
      // A property read only under a media feature (the slower periods of the busy marks under reduced motion) restyles nothing in the plain pass: each item with a name
      // that reached nowhere is measured again, for those names only, under prefers-reduced-motion: reduce, and a name found there counts.
      if (!abandoned) {
        await rp.emulateMedia({ reducedMotion: 'reduce' });
        for (const r of reachOf) {
          if (r.res?.error) continue;
          const left = new Set(Object.entries(r.res.inline).filter(([, ok]) => !ok).map(([n]) => n));
          if (!left.size) continue;
          const args = reachArgs(r.item);
          args.names = args.names.filter((p) => left.has(p.name));
          let again;
          const end = await bounded((async () => { again = await rp.evaluate(reachPage, args).catch((e) => ({ error: first(e) })); })(), REACH_BOUND_MS);
          if (end === TIMED_OUT || end?.error || again?.error) continue;
          for (const mode of ['inline', 'wrap']) for (const [n, ok] of Object.entries(again[mode])) if (ok) r.res[mode][n] = true;
        }
        await rp.emulateMedia({ reducedMotion: null });
      }
      say('time', `${name}: the reach lines measured ${reachItems.length} items in ${((Date.now() - reachStart) / 1000).toFixed(1)}s`, console);
      const said = (r) => (r.res.error ? `${r.c.tag}: ${r.res.error}` : null);
      const inlineBad = reachOf.flatMap((r) => { if (said(r)) return [said(r)]; const left = Object.entries(r.res.inline).filter(([, ok]) => !ok).map(([n]) => n); return left.length ? [`${left.join(', ')} on ${r.c.tag} (cases tried: ${r.res.tried.join(', ') || 'none'})`] : []; });
      check(!inlineBad.length, `${name}: every listed property restyles its component, pattern, block or shell, set on the element`, `no case's computed style or box changed when ${inlineBad.join('; ')} was set: the stylesheet does not read the property, or no case in kit/test/cases.js (a layer item's: its manifest example) puts it in the state that reads it`);
      const wrapBad = reachOf.flatMap((r) => said(r) ? [said(r)] : Object.entries(r.res.wrap).filter(([, ok]) => ok !== r.block).map(([n, ok]) => `${n} ${ok ? 'reaches' : 'does not reach'} ${r.c.tag}, whose stylesheet ${r.block ? 'has' : 'has no'} token block`));
      check(!wrapBad.length, `${name}: every listed property set on an ancestor reaches its component, pattern, block or shell`, `${wrapBad.slice(0, 6).join('; ')}${wrapBad.length > 6 ? `; and ${wrapBad.length - 6} more` : ''}`);
      const stateBad = reachOf.flatMap((r) => [...(r.res.drivers || []), ...(r.res.unsteady || []).map((n) => `${r.c.tag}: ${n} did not hold still`)]);
      check(!stateBad.length, `${name}: each case reaches its state and holds still`, `${[...new Set(stateBad)].slice(0, 6).join('; ')}: a driver in kit/test/cases.js did not produce the :state(), :focus-visible or :popover-open it claims, or a case's computed style kept changing with nothing set${pointerNote(env)}`);
      await rp.close();
    }
    conformance: if (!abandoned) {
      // The conformance gate (kit/test/conformance.js; docs/loops/parity/plan.md, L2), for every component, block, shell and private component whose manifest has a11y.keymap: its own page, the suite page with its tests
      // replaced by the kit's define files, as the reach lines have. Each row runs on a fresh mount with trusted keys, then again with `disabled` on the root where it has that prop.
      // After each row the roles are read (in Chromium also from the browser's tree, through CDP) and focus must be drawn. Each component is bounded at REACH_BOUND_MS.
      // Then every block, shell and private component with a keymap (L-021; patterns have none): after the components, so a layer's CSS and what its rows leave cannot reach their lines.
      // A layer item links the CSS of what it uses, its private components' and its own (a private component's, its owner's), and imports the define file of its tag and of every tag its example and rows write.
      const cssOf = (x) => [...new Set([...(x.m.uses?.components ?? []).flatMap((id) => layerEls.find((c) => c.layer === 'components' && c.id === id)?.css ?? []), ...(x.m.uses?.patterns ?? []).flatMap((id) => layerPatterns.find((r) => r.id === id)?.css ?? []), ...layerEls.filter((p) => p.owner === `${x.layer}/${x.id}`).flatMap((p) => p.css), ...x.css])];
      const items = [
        ...list.filter((m) => m.a11y?.keymap?.length && named({ layer: 'components', id: m.id })).map((m) => ({ m, layer: 'components', path: `kit/components/${m.id}/${m.id}.manifest.ts`, css: [], defines: [] })),
        ...layerEls.filter((x) => x.layer !== 'components' && x.m.a11y?.keymap?.length && named(x)).map((x) => {
          const owner = x.layer === 'private' ? layerEls.find((o) => `${o.layer}/${o.id}` === x.owner) : null;
          const markup = [x.m.example ?? '', ...x.m.a11y.keymap.map((r) => r.markup ?? '')].join(' ');
          const tags = [...new Set([x.tag, ...[...markup.matchAll(/<((?:block|shell)-[a-z-]+)/g)].map((t) => t[1])])].filter((t) => defineOf[t]);
          return { m: x.m, layer: x.layer, path: `${x.dir}/${x.m.id}.manifest.ts`, css: owner ? [...new Set([...cssOf(owner), ...x.css])] : cssOf(x), defines: tags.map((t) => defineOf[t]) };
        }),
      ];
      if (!items.length) break conformance;
      const cerrors = [];
      const cp = await context.newPage();
      cp.on('pageerror', (e) => cerrors.push(e.message));
      await exposeDrive(cp, env);
      await cp.route(`${base}/kit/test/suite.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.conformanceReady = true;\n` }));
      const loaded = await bounded((async () => { await cp.goto(`${base}/kit/test/`, { timeout: 0 }); await cp.waitForFunction(() => window.conformanceReady, null, { timeout: 0 }); })(), REACH_BOUND_MS);
      if (loaded) {
        abandoned = true;
        report(false, `${name}: the conformance page did not load in ${REACH_BOUND_MS / 1000}s`, `${loaded === TIMED_OUT ? 'the page did not finish loading' : first(loaded.error)}: a define file in the registry failed to import. ${cerrors.join(' | ')}`);
        await closeBrowser(browser);
        break conformance;
      }
      await cp.bringToFront();
      const ccdp = name === 'chromium' ? await context.newCDPSession(cp) : null;
      const confStart = Date.now();
      const inPage = async ({ pm, row, disabled, mark, tabs }) => {
        const conf = await import('/kit/test/conformance.js');
        let host = document.getElementById('conformance-host');
        if (!host) { host = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'conformance-host', className: 'scope' })); host.style.fontSize = '14px'; }
        if (tabs) { host.innerHTML = pm.example; await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); return conf.tabStops(host, window.drive); }
        return conf.runRow(pm, row, { host, drive: window.drive, disabled, mark });
      };
      for (const { m, layer, path, css, defines } of items) {
        const res = { keys: [], roles: new Set(), focus: [], tabs: null };
        const pm = { id: m.id, tag: m.tag, example: m.example, states: m.states };
        const counted = layer === 'components' || m.a11y.tabStops !== undefined; // a layer item's tab stops are counted only where it states them
        const end = await bounded((async () => {
          if (css.length || defines.length) await cp.evaluate(async ({ css, defines }) => {
            for (const f of css) if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((l) => l.href === new URL(`/${f}`, location.href).href)) { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `/${f}` }); l.dataset.conf = f; document.head.append(l); await new Promise((r) => { l.onload = r; l.onerror = r; }); }
            for (const d of defines) await import(`/${d}`);
          }, { css, defines });
          if (counted) res.tabs = await cp.evaluate(inPage, { pm, tabs: true });
          const withDisabled = (m.props ?? []).some((p) => p.name === 'disabled');
          for (const [i, row] of m.a11y.keymap.entries()) {
            const at = `row ${i + 1} (${row.before?.length ? `${row.before.join(' ')} then ` : ''}${row.keys.join(' ')}; says "${row.says.length > 48 ? row.says.slice(0, 48) + '…' : row.says}")`;
            for (const disabled of withDisabled ? [false, true] : [false]) {
              const r = await cp.evaluate(inPage, { pm, row, disabled, mark: !!ccdp && !disabled });
              res.keys.push(...r.keys.map((f) => `${at}${disabled ? ', disabled' : ''}: ${f}`));
              for (const f of r.roles) res.roles.add(f);
              res.focus.push(...r.focus.map((f) => `${at}: ${f}`));
              for (let k = 0; ccdp && !disabled && k < r.marked; k++) {
                const { result } = await ccdp.send('Runtime.evaluate', { expression: `document.querySelector('#conformance-host [data-conf-ax="${k}"]')` });
                const { nodes } = await ccdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false });
                const node = nodes?.[0];
                if (!node || node.ignored || !String(node.name?.value ?? '').trim()) res.roles.add(`after the keys: <${(await cp.evaluate((k) => document.querySelector(`#conformance-host [data-conf-ax="${k}"]`)?.localName, k))}> has ${node?.ignored ? 'no node (ignored)' : 'no name'} in Chromium's accessibility tree`);
              }
            }
          }
        })(), REACH_BOUND_MS);
        if (end === TIMED_OUT || end?.error) {
          abandoned = true;
          report(false, `${name}: the conformance lines timed out at ${m.tag} after ${REACH_BOUND_MS / 1000}s`, `${end === TIMED_OUT ? `the rows of ${m.tag} did not finish` : first(end.error)}: a row's keys or a settle never returned. The ${name} browser was closed and the other engines ran. ${cerrors.join(' | ')}`);
          await closeBrowser(browser);
          break conformance;
        }
        const some = (xs) => `${[...xs].slice(0, 6).join('; ')}${xs.length > 6 || xs.size > 6 ? `; and ${(xs.length ?? xs.size) - 6} more` : ''}`;
        check(!res.keys.length, `${name}: ${m.tag} keys follow its keymap`, `${some(res.keys)}. Each row is in ${path}, a11y.keymap (kit/manifest.ts, KeyRow); fix the component or the row`);
        check(!res.roles.size, `${name}: ${m.tag} roles are named and owned`, `${some(res.roles)} (kit/test/conformance.js, roles: a name from aria-labelledby, aria-label, a label or content, never title; the ARIA required owner pairs; every id an aria- attribute names)`);
        if (counted) check(res.tabs === m.a11y.tabStops, `${name}: ${m.tag} has its tab stops`, `Tab passes ${res.tabs} stops inside its example; a11y.tabStops says ${m.a11y.tabStops ?? 'nothing'}`);
        check(!res.focus.length, `${name}: ${m.tag} shows where focus is after each row`, `${some(res.focus)}: the focused element, or an ancestor inside the mount, draws an outline, or an element is :state(active)`);
        // Headless (L-283): the same rows again with every kit stylesheet off (the tokens stay: they are the system, not a component's CSS, and a page that drops a component's file still has them).
        // Keys only: roles read `checkVisibility` and focus asks for an outline, both of which need the CSS. A row's keys, values, focus moves and open states must come out as with it.
        if (layer === 'components' && !HEADLESS_EXCEPTIONS[m.tag]) {
          const hres = [];
          const hend = await bounded((async () => {
            const off = await cp.evaluate(() => { let n = 0; for (const s of document.styleSheets) if (s.href && new URL(s.href).pathname.startsWith('/kit/')) { s.disabled = true; n++; } return n; });
            if (!off) { hres.push('no kit stylesheet was found to turn off'); return; }
            try {
              const withDisabled = (m.props ?? []).some((p) => p.name === 'disabled');
              for (const [i, row] of m.a11y.keymap.entries()) {
                for (const disabled of withDisabled ? [false, true] : [false]) {
                  const r = await cp.evaluate(inPage, { pm, row, disabled });
                  hres.push(...r.keys.map((f) => `row ${i + 1} (${row.keys.join(' ')})${disabled ? ', disabled' : ''}: ${f}`));
                }
              }
            } finally { await cp.evaluate(() => { for (const s of document.styleSheets) s.disabled = false; }); }
          })(), REACH_BOUND_MS);
          if (hend === TIMED_OUT || hend?.error) {
            abandoned = true;
            report(false, `${name}: the headless lines timed out at ${m.tag} after ${REACH_BOUND_MS / 1000}s`, `${hend === TIMED_OUT ? `the rows of ${m.tag} did not finish` : first(hend.error)}. The ${name} browser was closed and the other engines ran. ${cerrors.join(' | ')}`);
            await closeBrowser(browser);
            break conformance;
          }
          check(!hres.length, `${name}: ${m.tag} keys follow its keymap with no component stylesheet`, `${some(hres)}. The same rows pass with the CSS (above), so the behaviour reads the stylesheet: fix the component, or list it in HEADLESS_EXCEPTIONS (scripts/check/browser.mjs) with the reason`);
        }
      }
      say('time', `${name}: the conformance lines ran ${items.reduce((n, { m }) => n + m.a11y.keymap.length, 0)} rows of ${items.length} components, blocks, shells and private components in ${((Date.now() - confStart) / 1000).toFixed(1)}s`, console);
      if (ccdp) await ccdp.detach();
      await cp.close();
    }
    // Before and after the scripts (scripts/preupgrade-check.mjs): each component's examples keep their boxes while its define file is late. Its own pages and its own stall bound.
    if (!abandoned) {
      const stopped = await preupgradeBrowser({ context, base, name, check, named: (m) => named({ layer: 'components', id: m.id }), log: console.log, newContext: (o) => browser.newContext(o) }).catch((error) => first(error));
      if (stopped) { abandoned = true; report(false, `${name}: the lines on boxes before the script stopped`, `${stopped} The ${name} browser was closed, the site's lines did not run and the other engines ran.`); await closeBrowser(browser); }
    }
    // site: every page of site/dist/site.html and the heavy fixture (scripts/site-check.mjs), bounded on its own
    if (!abandoned && (!partial || only.has('site'))) {
      // Like the kit part's, the site's bounds catch a hang, not a slow part: it grows with every page. It is stalled when no line and no beat is reported for SITE_STALL_MS
      // (the walks beat once a page; its longest phase without a beat, the row hovers in Firefox, takes about 20s), and has SITE_CAP_MS in all, for a page that keeps reporting and never ends.
      const SITE_STALL_MS = 120000 * SUITE_SCALE, SITE_CAP_MS = 600000 * SUITE_SCALE;
      let siteProf = Date.now(), siteBeat = Date.now(), siteLast = 'nothing yet', siteWhere = ''; const siteStart = Date.now();
      const siteCheck = (ok, what, ...rest) => { const t = Date.now(); if (process.env.SITE_PROFILE) say('time', `${name}: site +${((t - siteProf) / 1000).toFixed(1)}s ${what.slice(0, 110)}`, console); siteProf = t; siteBeat = t; siteLast = what; siteWhere = ''; return check(ok, what, ...rest); };
      // a walk over every page prints one line for all of them, so it beats once a page: a beat counts as a line for the stall and prints nothing (L-026)
      const siteBeatNow = (where) => { siteBeat = Date.now(); siteWhere = where; };
      // a context of its own for a walk (same browser), or in a browser of its own for a line that drives the mouse (pages of one Firefox share a mouse session); both answer the icon and font hosts as the first does
      const siteContext = (own) => async () => { const b = own ? await engines[name].launch() : browser; const c = await b.newContext(); await routeOffline(c, [], () => {}); return { context: c, close: () => (own ? closeBrowser(b) : c.close().catch(() => {})) }; };
      let siteWhy = '', siteWatch;
      const siteStalled = new Promise((resolve) => { siteWatch = setInterval(() => {
        const now = Date.now();
        if (now - siteBeat > SITE_STALL_MS) { siteWhy = `no line reported for ${SITE_STALL_MS / 1000}s after "${siteLast}"${siteWhere ? `, the last progress ${siteWhere}` : ''}`; resolve(TIMED_OUT); }
        else if (now - siteStart > SITE_CAP_MS) { siteWhy = `more than ${SITE_CAP_MS / 1000}s in all, the last line "${siteLast}"`; resolve(TIMED_OUT); }
      }, 1000); });
      const siteEnd = await Promise.race([siteBrowser({ context, base, name, check: siteCheck, beat: siteBeatNow, newContext: siteContext(false), ownContext: siteContext(true), derived: S.derived, heavyOf: () => (S.heavy ??= heavySite(S.derived)) }).then((v) => v, (error) => ({ error })), siteStalled]);
      clearInterval(siteWatch);
      say('time', `${name}: the site's lines ${siteEnd === TIMED_OUT || siteEnd?.error ? 'ended after' : 'finished in'} ${((Date.now() - siteStart) / 1000).toFixed(1)}s`, console);
      if (siteEnd?.error) { abandoned = true; report(false, `${name}: the site failed: ${first(siteEnd.error)}`, `a call on /site/dist/site.html or the heavy fixture threw (scripts/site-check.mjs). The ${name} browser was closed and the other engines ran.`); }
      else if (siteEnd === TIMED_OUT) { abandoned = true; report(false, `${name}: the site timed out: ${siteWhy}`, `/site/dist/site.html or the heavy fixture stopped: a page hangs, or a settled never resolves (a slow part is not a hang: the bound is ${SITE_STALL_MS / 1000}s with no line or walk beat, ${SITE_CAP_MS / 1000}s in all). Open the page in a browser and look at the console. The ${name} browser was closed and the other engines ran.`); }
    }
    // the folder GitHub Pages serves, laid out once for the engines: each page asks no Google font host and loads the folder's own faces (D263)
    if (!abandoned && (!partial || only.has('site'))) {
      await publicFontLines({ browser, name, check, routes: (c) => routeOffline(c, [], () => {}) }).catch((error) => check(false, `${name}: the public pages' fonts could not be read`, first(error)));
    }
    if (env) clearInterval(env.timer);
    await closeBrowser(browser);
    console.log(`done  ${name}: ${((Date.now() - engineStart) / 1000).toFixed(1)}s`);
  };
  const names = ['chromium', 'firefox', 'webkit'];
  const guarded = (name) => runEngine(name).catch((error) => { (outputs[name] ??= []).push(checkLine(false, `${name}: the engine's run threw: ${first(error)}`, String(error?.stack ?? error).slice(0, 600))); fails.push(`${name}: the engine's run threw`); });
  const browserStart = Date.now();
  // CHECK_SERIAL=1 runs them one after another, as before (to measure, or to rule concurrency out of a failure).
  if (process.env.CHECK_SERIAL) for (const name of names) await guarded(name); else await Promise.all(names.map(guarded));
  say('time', `the engines ran ${process.env.CHECK_SERIAL ? 'one after another' : 'at once'} in ${((Date.now() - browserStart) / 1000).toFixed(1)}s`, console);
  for (const name of names) for (const line of outputs[name] ?? []) console.log(line);
  server.close();
  if (!ran) await exitDrained(fails.length ? 1 : 2, 'cannot run the browser checks: no browser is installed (npx playwright install)');
}
  Object.assign(S, { partial, only, onlyFiles });
}
