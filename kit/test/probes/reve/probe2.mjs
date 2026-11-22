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
</div><script type="module" src="/kit/components/index.js"></script>`;
const mode = process.argv[2];
for (const name of process.argv.slice(3)) {
  for (let run = 0; run < 3; run++) {
    const browser = await engines[name].launch();
    const page = await (await browser.newContext()).newPage();
    await page.route(`${base}/probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
    await page.goto(`${base}/probe.html`);
    await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
    await page.waitForTimeout(200);
    const active = () => page.evaluate(() => { const s = document.getElementById('long'); const a = s.getAttribute('aria-activedescendant'); return a ? document.getElementById(a).value : null; });
    await page.evaluate(() => { window.moves = []; document.getElementById('long').addEventListener('pointermove', (e) => { const o = e.target.closest?.('ui-option'); if (o) window.moves.push(`${o.value}@${e.clientX},${e.clientY} m${e.movementX},${e.movementY} ${e.pointerType}${e.isTrusted ? "" : " synthetic"}`); }, true); });
    await page.mouse.move(3, 3);
    if (mode === 'wheel') {
      await page.evaluate(() => { window.wheels = []; addEventListener('wheel', (e) => window.wheels.push(e.target.localName + (e.target.closest?.('[data-part=list]') ? ' in list' : '')), true); document.getElementById('long').open = true; });
      await page.waitForTimeout(150);
      const p = await page.evaluate(() => { const l = document.getElementById('long').querySelector('[data-part=list]'); const r = l.getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; });
      await page.mouse.move(...p);
      await page.mouse.wheel(0, 60); await page.waitForTimeout(300);
      const mid = await page.evaluate(() => [document.getElementById('long').querySelector('[data-part=list]').scrollTop, window.scrollY, document.getElementById('long').open]);
      await page.evaluate(() => { const l = document.getElementById('long').querySelector('[data-part=list]'); l.scrollTop = l.scrollHeight; });
      await page.waitForTimeout(200);
      const end = await page.evaluate(() => { const l = document.getElementById('long').querySelector('[data-part=list]'); return [l.scrollTop, l.scrollHeight - l.clientHeight, getComputedStyle(l).overscrollBehaviorY]; });
      for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(300); }
      console.log(`${name} run ${run} wheel: after 60 in mid-list [list.scrollTop, scrollY, open] ${JSON.stringify(mid)}; at end [scrollTop, max, overscroll] ${JSON.stringify(end)}; after 3 wheels at end [scrollY, open] ${JSON.stringify(await page.evaluate(() => [window.scrollY, document.getElementById('long').open]))}; wheel targets ${JSON.stringify(await page.evaluate(() => window.wheels))}`);
    } else {
      const at = await page.evaluate(async () => { const s = document.getElementById('long'); s.open = true; await new Promise((r) => setTimeout(r, 100)); const r = s.querySelectorAll('ui-option')[3].getBoundingClientRect(); s.open = false; await new Promise((r) => setTimeout(r, 100)); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (mode === 'hovered-before') {
        // The pointer was over an option once, at another point, in an earlier opening; then it moved while the list was closed.
        await page.mouse.click(at[0], 50);
        await page.waitForTimeout(100);
        await page.mouse.move(at[0] + 40, at[1] + 30);
        await page.waitForTimeout(100);
        await page.keyboard.press('Escape');
        await page.mouse.move(3, 3);
        await page.evaluate(() => { window.moves.length = 0; });
      }
      await page.mouse.move(...at);
      await page.evaluate(() => document.getElementById('long').focus());
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(400);
      const a0 = await active();
      const seen = [];
      for (let i = 0; i < 12; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(60); seen.push(await active()); }
      await page.waitForTimeout(600);
      const settled = await active();
      await page.keyboard.press('Enter');
      console.log(`${name} run ${run} ${mode}: open on ${a0}; steps ${seen.join(' ')}; settled on ${settled} (want v12); Enter picked ${await page.evaluate(() => document.getElementById('long').value)}; option pointermoves ${JSON.stringify(await page.evaluate(() => window.moves))}`);
    }
    await browser.close();
  }
}
server.close();
