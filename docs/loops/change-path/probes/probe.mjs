// Reviewer's probes of the change path (kit/core/change.js, UIElement.proposeChange). Usage: node probe.mjs <worktree> [engine,...]
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const worktree = process.argv[2];
if (!worktree) { console.error('usage: node probe.mjs <worktree> [engines]'); process.exit(2); }
const { serve } = await import(pathToFileURL(join(worktree, 'scripts/serve.mjs')).href);
const pw = (await import(pathToFileURL(join(worktree, 'node_modules/playwright/index.js')).href)).default;
const wanted = (process.argv[3] ?? 'chromium,firefox,webkit').split(',');

const PAGE = `<!doctype html><meta charset="utf-8"><title>probe</title>
<link rel="stylesheet" href="/tokens/tokens.geometry.css"><link rel="stylesheet" href="/tokens/tokens.color.css"><link rel="stylesheet" href="/tokens/reset.css">
<link rel="stylesheet" href="/kit/components/field/field.css">
<style>p-toggle, p-plain { display: inline-block; width: 80px; height: 30px; background: #ccc; } label { display: inline-block; padding: 6px; background: #eee; }</style>
<body>
<div id="stage"></div>
<script type="module">
import { UIElement, define } from '/kit/core/element.js';
import { UIFormElement } from '/kit/core/form.js';
import { BEFORECHANGE, withSource, sourceOf, resolveSource } from '/kit/core/change.js';
import { press } from '/kit/components/shared.js';
import '/kit/components/field/field.define.js';
import { settled } from '/kit/core/signals.js';

class PToggle extends UIFormElement {
  static props = { checked: Boolean, value: { type: String, default: 'on' } };
  formValue() { return this.checked ? this.value : null; }
  problem() { return null; }
  connected() {
    super.connected?.();
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this.use(press);
    this.listen(this, 'click', (event) => {
      window.clicks.push({ trusted: event.isTrusted, ctor: event.constructor.name, detail: event.detail, pointerType: event.pointerType ?? null, alone: sourceOf(event) });
      this.proposeChange('checked', !this.checked, { reason: 'press', event });
    });
  }
}
define('p-toggle', PToggle);
class PPlain extends UIElement {
  static props = { value: String, level: Number, list: Array };
  // an accessor key in the manner of ui-slider: it reads snapped
  #raw = 0;
  get snapped() { return String(Math.round(this.#raw)); }
  set snapped(v) { this.#raw = Number(v); }
}
define('p-plain', PPlain);
window.clicks = [];
window.kit = { BEFORECHANGE, withSource, sourceOf, resolveSource, settled };
window.ready = true;
</script>`;

const out = {};
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
for (const name of wanted) {
  const rows = out[name] = {};
  const browser = await pw[name].launch();
  for (const touch of [false, true]) {
    if (touch && name === 'firefox' ) { /* firefox supports hasTouch in Playwright; try it */ }
    let context;
    try { context = await browser.newContext(touch ? { hasTouch: true } : {}); } catch (e) { rows['touch context'] = String(e.message).split('\n')[0]; continue; }
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.route(`${base}/__probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: PAGE }));
    await page.goto(`${base}/__probe.html`);
    await page.waitForFunction(() => window.ready);
    const mountSources = (markup) => page.evaluate(async (markup) => {
      const stage = document.getElementById('stage'); stage.innerHTML = markup; await kit.settled(); await kit.settled();
      window.clicks.length = 0; window.srcs = [];
      stage.addEventListener(kit.BEFORECHANGE, (e) => window.srcs.push(e.detail.source + (e.detail.event ? '' : '(no event)')));
    }, markup);
    const read = () => page.evaluate(() => ({ sources: window.srcs.splice(0), clicks: window.clicks.splice(0) }));
    const center = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };

    if (!touch) {
      // 1. a real mouse click on the control, on a child, on a <label for>, on a wrapping label, on ui-field's label
      await mountSources('<p-toggle id="a"><span id="in">x</span></p-toggle>');
      await page.mouse.click(...await center('#a')); rows['mouse on control'] = await read();
      await page.mouse.click(...await center('#in')); rows['mouse on child'] = await read();
      await mountSources('<label for="b" id="lb">Label</label> <p-toggle id="b"></p-toggle>');
      await page.mouse.click(...await center('#lb')); rows['mouse on <label for>'] = await read();
      await mountSources('<label id="lw"><span id="lt">Wrapping label text</span> <p-toggle id="c"></p-toggle></label>');
      await page.mouse.click(...await center('#lt')); rows['mouse on wrapping label text'] = await read();
      await mountSources('<ui-field label="Field label"><p-toggle id="d"></p-toggle></ui-field>');
      await page.mouse.click(...await center('ui-field > [data-part="label"]')); rows['mouse on ui-field label'] = await read();
      // 2. keys
      await mountSources('<p-toggle id="e"></p-toggle>');
      await page.focus('#e'); await page.keyboard.press('Space'); rows['Space'] = await read();
      await page.keyboard.press('Enter'); rows['Enter'] = await read();
      // 3. no leak after a trusted event: a timer after a key, and a script click after a mouse click
      rows['after key, in a timer, no event'] = await page.evaluate(async () => { await new Promise((r) => setTimeout(r, 20)); const el = document.getElementById('e'); el.proposeChange('checked', !el.checked, { reason: 'press' }); el.click(); return { sources: window.srcs.splice(0), bare: [kit.sourceOf(), kit.resolveSource('press')] }; });
      // 4. an untrusted click made during a trusted pointerdown and a trusted keydown, by the page
      await mountSources('<p-toggle id="f"></p-toggle><button id="btn">native</button>');
      await page.evaluate(() => { const f = document.getElementById('f'); const btn = document.getElementById('btn'); btn.addEventListener('pointerdown', () => f.click()); btn.addEventListener('keydown', () => f.click()); btn.addEventListener('click', (e) => { window.clicks.push({ native: true, trusted: e.isTrusted, detail: e.detail, pointerType: e.pointerType ?? null, alone: kit.sourceOf(e) }); }); });
      await page.mouse.click(...await center('#btn')); rows['el.click() inside a trusted pointerdown elsewhere; then the native click'] = await read();
      await page.focus('#btn'); await page.keyboard.press('Enter'); rows['el.click() inside a trusted keydown elsewhere; native button Enter click'] = await read();
      await page.keyboard.press('Space'); rows['native button Space click'] = await read();
      // 5. a trusted input event from typing into a contenteditable, and a paste
      await mountSources('<p-plain id="g"><span id="ed" contenteditable="plaintext-only" style="display:inline-block;min-width:50px">.</span></p-plain>');
      await page.evaluate(() => { const g = document.getElementById('g'); const ed = document.getElementById('ed'); ed.addEventListener('input', (event) => { window.clicks.push({ ctor: event.constructor.name, trusted: event.isTrusted, inputType: event.inputType, alone: kit.sourceOf(event) }); g.proposeChange('value', ed.textContent, { reason: 'input-change', event, announce: 'none' }); }); });
      await page.focus('#ed'); await page.keyboard.type('ab'); rows['typing: trusted InputEvent'] = await read();
      // 6. focus events: a trusted focusout passed as the event
      rows['trusted focusout as the event'] = await page.evaluate(async () => { const g = document.getElementById('g'); const ed = document.getElementById('ed'); let got; ed.addEventListener('focusout', (event) => { got = [event.isTrusted, kit.sourceOf(event), kit.resolveSource('input-change', event)]; }); ed.blur(); return got; });
    } else {
      await mountSources('<p-toggle id="t"></p-toggle><label for="t" id="tl">Label</label>');
      try { await page.touchscreen.tap(...await center('#t')); rows['touch tap on control'] = await read(); } catch (e) { rows['touch tap on control'] = String(e.message).split('\n')[0]; }
      try { await page.touchscreen.tap(...await center('#tl')); rows['touch tap on <label for>'] = await read(); } catch (e) { rows['touch tap on label'] = String(e.message).split('\n')[0]; }
      await page.mouse.click(...await center('#t')); rows['mouse click after a touch'] = await read();
    }
    if (errors.length) rows[`page errors${touch ? ' (touch)' : ''}`] = errors;
    await context.close();
  }
  await browser.close();
}
server.close();
for (const [name, rows] of Object.entries(out)) { console.log(`\n== ${name}`); for (const [k, v] of Object.entries(rows)) console.log(`${k}\n    ${JSON.stringify(v)}`); }
process.exit(0);
