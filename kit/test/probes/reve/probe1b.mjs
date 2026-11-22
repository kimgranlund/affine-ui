const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/no-native-review-e';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const many = (n) => Array.from({ length: n }, (_, i) => `<ui-option value="v${i}">Option ${i}</ui-option>`).join('');
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/tokens/tokens.css"><link rel="stylesheet" href="/kit/kit.css">
<body style="margin:0;font-size:14px"><div style="padding:40px;width:300px;height:3000px">
<ui-select id="long" aria-label="Long"><div data-part="list">${many(20)}</div></ui-select>
<div style="height:20px"></div>
<form id="f">
<ui-select id="attr" name="attr" aria-label="Attr" value="zzz"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
<ui-select id="gone" name="gone" aria-label="Gone" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
<ui-select id="clr" name="clr" aria-label="Clr" value="b" placeholder="Pick" required><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
</form>
<ui-select id="ax" aria-label="Ax" value="b"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Bravo</ui-option></div></ui-select>
<ui-select id="axp" aria-label="Axp" placeholder="Pick one"><div data-part="list"><ui-option value="a">Alpha</ui-option><ui-option value="b">Bravo</ui-option></div></ui-select>
<div id="m1"><ui-select id="mv" aria-label="Mv"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select></div><div id="m2" style="margin-top:60px"></div>
<ui-select id="rep" aria-label="Rep"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
<ui-select id="short" aria-label="Short"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
</div><script type="module" src="/kit/components/index.js"></script>`;
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
for (const name of names) {
  const browser = await engines[name].launch();
  const context = await browser.newContext(name === 'firefox' ? {} : { hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`${name} pageerror: ${e.message}`));
  await page.route(`${base}/probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(`${base}/probe.html`);
  await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
  await page.waitForTimeout(200);
  const out = (label, v) => console.log(`${name} ${label}: ${JSON.stringify(v)}`);
  const active = (id) => page.evaluate((id) => { const s = document.getElementById(id); const a = s.getAttribute('aria-activedescendant'); return a ? document.getElementById(a).value : null; }, id);

  // A. Pointer parked where a row will appear, never moved over an option; the list opened and scrolled by keys.
  await page.mouse.move(3, 3);
  const at = await page.evaluate(async () => { const s = document.getElementById('long'); s.open = true; await new Promise((r) => setTimeout(r, 100)); const r = s.querySelectorAll('ui-option')[3].getBoundingClientRect(); s.open = false; await new Promise((r) => setTimeout(r, 100)); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.move(...at);
  await page.evaluate(() => document.getElementById('long').focus());
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(400);
  const a0 = await active('long');
  const seen = [];
  for (let i = 0; i < 12; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60); seen.push(await active('long')); }
  await page.waitForTimeout(500);
  out('A parked pointer, never moved over an option: after open', a0);
  out('A after 12 Downs (want v12), read each step', seen);
  out('A after settling (want v12)', await active('long'));
  await page.keyboard.press('Escape');
  await page.mouse.move(3, 3);

  // B, C. The value rules with a value attribute.
  out('B value attr no option has, then an option prepended (manifest: a shown value changes only by pick, write, reset or its option going)', await page.evaluate(async () => {
    const s = document.getElementById('attr'), f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 50));
    const before = [s.value, s.querySelector('[data-part=value]').textContent, new FormData(f).get('attr')];
    s.querySelector('[data-part=list]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await wait();
    return { before, after: [s.value, s.querySelector('[data-part=value]').textContent, new FormData(f).get('attr')] };
  }));
  out('B2 value attr b, its option removed, then an option prepended', await page.evaluate(async () => {
    const s = document.getElementById('gone'), wait = () => new Promise((r) => setTimeout(r, 50));
    const first = s.value; s.querySelectorAll('ui-option')[1].remove(); await wait(); const removed = s.value;
    s.querySelector('[data-part=list]').prepend(Object.assign(document.createElement('ui-option'), { value: 'n', textContent: 'N' })); await wait();
    return { first, removed, prepended: s.value };
  }));
  out('C value="b" placeholder required: write "" then "nope" (manifest: a value no option has becomes "" with a placeholder)', await page.evaluate(async () => {
    const s = document.getElementById('clr'), f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 50));
    const read = () => [s.value, s.querySelector('[data-part=value]').textContent, new FormData(f).get('clr'), s.validity.valueMissing, s.matches(':state(placeholder)')];
    const first = read(); s.value = ''; await wait(); const empty = read(); s.value = 'a'; await wait(); const a = read(); s.value = 'nope'; await wait(); const nope = read();
    return { first, afterEmptyWrite: empty, afterA: a, afterNope: nope };
  }));

  // G. A real held key: a second down of a held key is a trusted repeat.
  await page.evaluate(() => document.getElementById('rep').focus());
  await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter');
  await page.waitForTimeout(100);
  const heldEnter = await page.evaluate(() => document.getElementById('rep').open);
  await page.keyboard.up('Enter'); await page.keyboard.press('Escape');
  await page.keyboard.down(' '); await page.keyboard.down(' '); await page.keyboard.down(' ');
  await page.waitForTimeout(100);
  const heldSpace = await page.evaluate(() => document.getElementById('rep').open);
  await page.keyboard.up(' '); await page.keyboard.press('Escape');
  out('G held Enter (down x4) leaves it open; held Space (down x3) leaves it open', [heldEnter, heldSpace]);

  // H. A wheel at the end of an open list: does the page scroll?
  for (const id of ['long', 'short']) {
    await page.evaluate((id) => { window.scrollTo(0, 0); document.getElementById(id).open = true; }, id);
    await page.waitForTimeout(150);
    const p = await page.evaluate((id) => { const l = document.getElementById(id).querySelector('[data-part=list]'); const r = l.getBoundingClientRect(); l.scrollTop = l.scrollHeight; return [r.left + 20, r.top + r.height / 2]; }, id);
    await page.mouse.move(...p);
    out('H pre ' + id, await page.evaluate((id) => { const s = document.getElementById(id), l = s.querySelector('[data-part=list]'); return [s.open, l.matches(':popover-open'), l.scrollTop, l.scrollHeight - l.clientHeight, document.activeElement?.id, document.elementFromPoint(0,0)?.localName]; }, id).catch(String));
    for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(150); out('H step', await page.evaluate((id) => [window.scrollY, document.getElementById(id).open, document.getElementById(id).querySelector('[data-part=list]').scrollTop], id)); }
    await page.waitForTimeout(300);
    out(`H wheel x4 over the ${id} list at its end: page scrollY, still open`, await page.evaluate((id) => [window.scrollY, document.getElementById(id).open], id));
    await page.evaluate((id) => { document.getElementById(id).open = false; window.scrollTo(0, 0); }, id);
    await page.mouse.move(3, 3);
  }

  // E. moveBefore: a move with no disconnect.
  out('E moveBefore while open', await page.evaluate(async () => {
    const s = document.getElementById('mv'), m2 = document.getElementById('m2'), wait = () => new Promise((r) => setTimeout(r, 100));
    if (!m2.moveBefore) return 'no moveBefore in this engine';
    s.open = true; await wait();
    const l = s.querySelector('[data-part=list]');
    m2.moveBefore(s, null); await wait();
    const b = s.getBoundingClientRect(), r = l.getBoundingClientRect();
    return { open: s.open, showing: l.matches(':popover-open'), expanded: s.getAttribute('aria-expanded'), gap: Math.round((r.top - b.bottom) * 100) / 100 };
  }));
  await page.evaluate(() => { document.getElementById('mv').open = false; });

  if (name === 'chromium') {
    const cdp = await context.newCDPSession(page);
    const ax = async (id) => { const { result } = await cdp.send('Runtime.evaluate', { expression: `document.getElementById('${id}')` }); const { nodes } = await cdp.send('Accessibility.getPartialAXTree', { objectId: result.objectId, fetchRelatives: false }); const n = nodes[0]; return { role: n.role?.value, name: n.name?.value, value: n.value?.value ?? null, props: Object.fromEntries((n.properties ?? []).map((p) => [p.name, p.value?.value ?? p.value?.relatedNodes?.length])) }; };
    out('D tree, closed, value b', await ax('ax'));
    out('D tree, closed, placeholder', await ax('axp'));
    await page.evaluate(() => { document.getElementById('ax').open = true; }); await page.waitForTimeout(150);
    out('D tree, open, value b', await ax('ax'));
    const full = await cdp.send('Accessibility.getFullAXTree');
    out('D listbox nodes while open', full.nodes.filter((n) => n.role?.value === 'listbox').map((n) => ({ name: n.name?.value, ignored: n.ignored })));
    await page.evaluate(() => { document.getElementById('ax').open = false; document.getElementById('ax').required = true; }); await page.waitForTimeout(150);
    out('D tree, closed, required', await ax('ax'));

    // F. Real touch: a scroll gesture that starts on the box, then a tap.
    await page.evaluate(() => window.scrollTo(0, 0));
    const box = await page.evaluate(() => { const r = document.getElementById('short').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const log = await page.evaluate(() => { window.plog = []; const s = document.getElementById('short'); for (const t of ['pointerdown', 'pointerup', 'pointercancel']) s.addEventListener(t, (e) => window.plog.push(`${t}:${e.pointerType}`), true); return true; });
    await cdp.send('Input.synthesizeScrollGesture', { x: box[0], y: box[1], yDistance: -200, gestureSourceType: 'touch', speed: 800 });
    await page.waitForTimeout(300);
    out('F touch scroll that starts on the box: events, scrollY, open', await page.evaluate(() => [window.plog.splice(0), window.scrollY, document.getElementById('short').open]));
    const box2 = await page.evaluate(() => { const r = document.getElementById('short').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.touchscreen.tap(...box2);
    await page.waitForTimeout(300);
    out('F tap on the box: events, open, focused', await page.evaluate(() => [window.plog.splice(0), document.getElementById('short').open, document.activeElement?.id]));
    const o = await page.evaluate(() => { const r = document.getElementById('short').querySelectorAll('ui-option')[1].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.touchscreen.tap(...o);
    await page.waitForTimeout(300);
    out('F tap on option B: value, open', await page.evaluate(() => [document.getElementById('short').value, document.getElementById('short').open]));
  }
  await browser.close();
}
server.close();
