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
for (const name of process.argv.slice(2)) {
  for (const mode of ['wheel to the end, pause 2.5 s, wheel on', 'scrollTop set to the end, pause 0.5 s, wheel', 'opened with a click, wheel to the end, pause 2.5 s, wheel on']) {
    const browser = await engines[name].launch();
    const page = await (await browser.newContext()).newPage();
    await page.route(`${base}/probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
    await page.goto(`${base}/probe.html`);
    await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
    await page.waitForTimeout(200);
    const read = () => page.evaluate(() => { const s = document.getElementById('long'), l = s.querySelector('[data-part=list]'); return { listTop: l.scrollTop, max: l.scrollHeight - l.clientHeight, pageY: window.scrollY, open: s.open }; });
    await page.mouse.move(3, 3);
    if (mode.startsWith('opened with a click')) { const b = await page.evaluate(() => { const r = document.getElementById('long').getBoundingClientRect(); return [r.left + 30, r.top + r.height / 2]; }); await page.mouse.click(...b); }
    else await page.evaluate(() => { document.getElementById('long').open = true; });
    await page.waitForTimeout(200);
    const p = await page.evaluate(() => { const r = document.getElementById('long').querySelector('[data-part=list]').getBoundingClientRect(); return [r.left + 20, r.top + r.height / 2]; });
    await page.mouse.move(...p);
    await page.waitForTimeout(200);
    if (mode.startsWith('scrollTop')) { await page.evaluate(() => { const l = document.getElementById('long').querySelector('[data-part=list]'); l.scrollTop = l.scrollHeight; }); await page.waitForTimeout(500); }
    else { for (let i = 0; i < 5; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(100); } await page.waitForTimeout(2500); }
    const before = await read();
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(200); }
    await page.waitForTimeout(300);
    console.log(`${name} | ${mode} | before ${JSON.stringify(before)} | after 3 more wheels ${JSON.stringify(await read())}`);
    await browser.close();
  }
}
server.close();
