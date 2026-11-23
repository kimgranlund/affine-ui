// Reviewer's probes, part 2: re-entrancy, accessor keys, a disconnected element, a throwing write or listener, what a label's forwarded click looks like.
// Usage: node probe2.mjs <worktree> [engine,...]
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const worktree = process.argv[2];
if (!worktree) { console.error('usage: node probe2.mjs <worktree> [engines]'); process.exit(2); }
const { serve } = await import(pathToFileURL(join(worktree, 'scripts/serve.mjs')).href);
const pw = (await import(pathToFileURL(join(worktree, 'node_modules/playwright/index.js')).href)).default;
const wanted = (process.argv[3] ?? 'chromium,firefox,webkit').split(',');

const PAGE = `<!doctype html><meta charset="utf-8"><title>probe2</title>
<style>p-plain, p-form { display: inline-block; width: 80px; height: 30px; background: #ccc; } label { display: inline-block; padding: 6px; background: #eee; }</style>
<body><div id="stage"></div>
<script type="module">
import { UIElement, define } from '/kit/core/element.js';
import { UIFormElement } from '/kit/core/form.js';
import { BEFORECHANGE, withSource, sourceOf, resolveSource } from '/kit/core/change.js';
import { settled } from '/kit/core/signals.js';
class PPlain extends UIElement {
  static props = { value: String, level: Number, list: Array, tone: { type: String, values: ['a', 'b'], default: 'a' } };
  #raw = 0;
  get snapped() { return String(Math.round(this.#raw)); }
  set snapped(v) { this.#raw = Number(v); }
}
define('p-plain', PPlain);
class PForm extends UIFormElement { static props = { checked: Boolean }; formValue() { return this.checked ? 'on' : null; } problem() { return null; } }
define('p-form', PForm);
window.kit = { BEFORECHANGE, withSource, sourceOf, resolveSource, settled, PPlain };
window.ready = true;
</script>`;

const probes = async () => {
  const { BEFORECHANGE, withSource, resolveSource } = window.kit;
  const stage = document.getElementById('stage');
  const out = {};
  const make = (attrs = 'value="a"') => { stage.innerHTML = `<p-plain ${attrs}></p-plain>`; return stage.firstElementChild; };
  const rec = (el, key = 'value') => { const log = []; for (const t of [BEFORECHANGE, 'input', 'change']) el.addEventListener(t, (e) => log.push(t === BEFORECHANGE ? `before(${e.detail.previous}>${e.detail.value})@${el[key]}` : `${t}@${el[key]}`)); return log; };
  const run = (name, fn) => { try { out[name] = fn(); } catch (e) { out[name] = 'THREW ' + e.message; } };

  run('reentry: listener proposes the same value again', () => {
    const el = make(), log = rec(el); let depth = 0, inner;
    el.addEventListener(BEFORECHANGE, () => { if (depth++ === 0) inner = el.proposeChange('value', 'b', { reason: 'input-change' }); });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, inner, value: el.value, log };
  });
  run('reentry: listener proposes a different value', () => {
    const el = make(), log = rec(el); let depth = 0, inner;
    el.addEventListener(BEFORECHANGE, () => { if (depth++ === 0) inner = el.proposeChange('value', 'c', { reason: 'input-change' }); });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, inner, value: el.value, log };
  });
  run('reentry: listener writes the property to the proposed value', () => {
    const el = make(), log = rec(el);
    el.addEventListener(BEFORECHANGE, () => { el.value = 'b'; });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, value: el.value, log };
  });
  run('reentry: refuse, then propose a corrected value from the listener', () => {
    const el = make(), log = rec(el); let depth = 0, inner;
    el.addEventListener(BEFORECHANGE, (e) => { if (depth++ === 0) { e.preventDefault(); inner = el.proposeChange('value', 'B', { reason: 'input-change' }); } });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, inner, value: el.value, log };
  });
  run('reentry: an input listener proposes again (a chain)', () => {
    const el = make(), log = rec(el); let n = 0;
    el.addEventListener('input', () => { if (n++ < 2) el.proposeChange('value', el.value + '!', { reason: 'input-change' }); });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, value: el.value, log };
  });
  run('listener removes the element', () => {
    const el = make(), log = rec(el); const up = [];
    stage.addEventListener('input', () => up.push('input at stage'), { once: true });
    el.addEventListener(BEFORECHANGE, () => el.remove());
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, value: el.value, connected: el.isConnected, log, up };
  });
  run('a disconnected element', () => {
    const el = make(), log = rec(el); el.remove();
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    const refused = (el.addEventListener(BEFORECHANGE, (e) => e.preventDefault()), el.proposeChange('value', 'c', { reason: 'input-change' }));
    return { outer, refused, value: el.value, log };
  });
  run('never connected (document.createElement)', () => {
    const el = document.createElement('p-plain'), log = rec(el);
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    return { outer, value: el.value, log };
  });
  run('a write that throws: the scope is restored', () => {
    const el = make(); let threw = '';
    try { withSource('pen', () => el.proposeChange('value', 'b', { reason: 'drag', write: () => { throw new Error('w'); } })); } catch (e) { threw = e.message; }
    return { threw, after: resolveSource('drag'), value: el.value };
  });
  run('a listener that throws: the change goes on', () => {
    const el = make(), log = rec(el);
    const quiet = (e) => e.preventDefault(); window.addEventListener('error', quiet);
    el.addEventListener(BEFORECHANGE, () => { throw new Error('listener'); });
    const outer = el.proposeChange('value', 'b', { reason: 'input-change' });
    window.removeEventListener('error', quiet);
    return { outer, value: el.value, log, after: resolveSource('drag') };
  });
  run('an accessor key that snaps: detail.value against what the property reads', () => {
    const el = make(); const seen = [];
    el.snapped = '3';
    el.addEventListener(BEFORECHANGE, (e) => seen.push([e.detail.previous, e.detail.value]));
    const same = el.proposeChange('snapped', 3.2, { reason: 'drag', announce: 'none' });
    return { same, seen, reads: el.snapped };
  });
  run('a prop with values: an invalid proposal', () => {
    const el = make(), log = rec(el, 'tone');
    const r = el.proposeChange('tone', 'zzz', { reason: 'imperative' });
    return { r, tone: el.tone, log };
  });
  run('an Array prop: a fresh equal array', () => {
    const el = make(); el.list = [1]; const log = rec(el, 'list');
    return { r: el.proposeChange('list', [1], { reason: 'imperative' }), n: log.length };
  });
  run('missing options object', () => { const el = make(); return el.proposeChange('value', 'b'); });
  run('no reason', () => { const el = make(); let d; el.addEventListener(BEFORECHANGE, (e) => { d = e.detail; }); const r = el.proposeChange('value', 'b', {}); return { r, reason: String(d.reason), source: d.source, hasEvent: 'event' in d, event: String(d.event) }; });
  run('announce: an unknown mode', () => { const el = make(), log = rec(el); el.proposeChange('value', 'b', { reason: 'drag', announce: 'both' }); return log; });
  run('refusal by a listener up the tree, and by a capture listener on window', () => {
    const el = make(), log = rec(el);
    const stop = (e) => e.preventDefault();
    stage.addEventListener(BEFORECHANGE, stop);
    const a = el.proposeChange('value', 'b', { reason: 'input-change' });
    stage.removeEventListener(BEFORECHANGE, stop);
    window.addEventListener(BEFORECHANGE, stop, true);
    const b = el.proposeChange('value', 'c', { reason: 'input-change' });
    window.removeEventListener(BEFORECHANGE, stop, true);
    return { a, b, value: el.value, log };
  });
  run('stopPropagation on beforechange does not refuse', () => {
    const el = make(), log = rec(el);
    el.addEventListener(BEFORECHANGE, (e) => e.stopImmediatePropagation(), true);
    return { r: el.proposeChange('value', 'b', { reason: 'input-change' }), value: el.value };
  });
  run('agent scope: an untrusted click event, a synthetic pointer, an inner pen scope with an event', () => {
    const el = make(); const seen = []; el.addEventListener(BEFORECHANGE, (e) => seen.push(e.detail.source));
    withSource('agent', () => { el.proposeChange('value', '1', { reason: 'press', event: new MouseEvent('click') }); withSource('pen', () => el.proposeChange('value', '2', { reason: 'press', event: new MouseEvent('click') })); });
    // a change made by a listener of an agent change, with an event of its own
    const other = stage.appendChild(document.createElement('p-plain')); const os = []; other.addEventListener(BEFORECHANGE, (e) => os.push(e.detail.source));
    el.addEventListener('input', () => other.proposeChange('value', el.value, { reason: 'drag', event: new PointerEvent('pointermove', { pointerType: 'touch' }) }));
    withSource('agent', () => el.proposeChange('value', '3', { reason: 'imperative' }));
    return { seen, listenerWithEvent: os };
  });
  run('agent scope does not cross an await', () => 'see async');
  out['agent scope does not cross an await'] = await (async () => {
    const el = make(); const seen = []; el.addEventListener(BEFORECHANGE, (e) => seen.push(e.detail.source));
    await withSource('agent', async () => { el.proposeChange('value', '1', { reason: 'imperative' }); await null; el.proposeChange('value', '2', { reason: 'imperative' }); });
    return seen;
  })();
  run('untrusted events as the event: click MouseEvent, PointerEvent click with a pointerType, KeyboardEvent, InputEvent, pointerdown without a type', () => {
    const { sourceOf } = window.kit;
    return [sourceOf(new MouseEvent('click')), sourceOf(new PointerEvent('click', { pointerType: 'pen' })), sourceOf(new KeyboardEvent('keydown', { key: 'a' })), sourceOf(new InputEvent('input', { inputType: 'insertText' })), sourceOf(new PointerEvent('pointerdown')), sourceOf(new PointerEvent('pointerdown', { pointerType: 'mouse' })), sourceOf(new PointerEvent('pointermove', { pointerType: 'eraser' })), sourceOf(new MouseEvent('mousedown'))];
  });
  run('form-associated fixture: the form value follows a proposed change', () => {
    stage.innerHTML = '<form><p-form name="n"></p-form></form>'; const el = stage.querySelector('p-form'); const got = [];
    el.addEventListener('input', () => got.push(new FormData(el.form).get('n')));
    el.proposeChange('checked', true, { reason: 'press' });
    return { atInput: got, after: new FormData(el.form).get('n') };
  });
  return out;
};

const out = {};
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
for (const name of wanted) {
  const browser = await pw[name].launch();
  const page = await (await browser.newContext()).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route(`${base}/__probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
  await page.goto(`${base}/__probe.html`);
  await page.waitForFunction(() => window.ready);
  out[name] = await page.evaluate(probes);
  // the label's forwarded click: what the engine gives a fix to work with
  await page.evaluate(() => {
    const stage = document.getElementById('stage');
    stage.innerHTML = '<label for="x" id="lx">Label</label> <p-form id="x"></p-form>';
    const seen = window.seenClicks = []; let first = null;
    window.addEventListener('click', (e) => { if (!first) first = e; }, true);
    document.getElementById('x').addEventListener('click', (e) => seen.push({ trusted: e.isTrusted, detail: e.detail, pointerType: e.pointerType, sameAsLabels: e === first, labelsPhaseNow: first?.eventPhase, labels: first && [first.detail, first.pointerType, first.target.id], sameStamp: first?.timeStamp === e.timeStamp, stampGap: e.timeStamp - first?.timeStamp, screen: [e.screenX === first?.screenX, e.clientX, e.clientY] }));
  });
  const b = await page.locator('#lx').boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  out[name]['label forwarded click, raw'] = await page.evaluate(() => window.seenClicks);
  if (errors.length) out[name]['page errors'] = errors;
  await browser.close();
}
server.close();
const names = Object.keys(out);
for (const k of Object.keys(out[names[0]])) {
  const vals = names.map((n) => JSON.stringify(out[n][k]));
  console.log(`\n${k}`);
  if (vals.every((v) => v === vals[0])) console.log(`  all: ${vals[0]}`); else names.forEach((n, i) => console.log(`  ${n}: ${vals[i]}`));
}
process.exit(0);
