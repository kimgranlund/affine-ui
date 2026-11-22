const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
const browser = await engines.webkit.launch();
const page = await (await browser.newContext()).newPage();
await page.setContent('<body style="margin:0"><div id="d" style="width:200px;height:200px;background:#ccc"></div>');
console.log(JSON.stringify(await page.evaluate(() => ({ screenX, screenY, sw: screen.width, sh: screen.height, aw: screen.availWidth, ah: screen.availHeight, dpr: devicePixelRatio, iw: innerWidth, ih: innerHeight, ow: outerWidth, oh: outerHeight, vv: visualViewport.scale, hidden: document.hidden, focus: document.hasFocus() }))));
await page.evaluate(() => { window.log = []; for (const t of ['pointerdown', 'pointermove']) addEventListener(t, (e) => window.log.push(`${t}@${e.clientX},${e.clientY} screen ${e.screenX},${e.screenY}`), true); });
for (const p of [[0, 0], [100, 0], [0, 100], [900, 600]]) { await page.mouse.click(...p); }
await page.waitForTimeout(200);
console.log(JSON.stringify(await page.evaluate(() => window.log), null, 1));
await browser.close();
