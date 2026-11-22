// Calibrate the WebKit mouse mapping on this machine (screen locked) and see whether compensated coordinates give exact, hit-tested, trusted events.
const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
const browser = await engines.webkit.launch();
const page = await (await browser.newContext()).newPage();
await page.setContent('<body style="margin:0"><div id="d" style="position:absolute;left:100px;top:100px;width:200px;height:200px;background:#ccc"></div>');
await page.evaluate(() => { window.log = []; for (const t of ['pointerdown', 'pointermove', 'pointerup', 'click']) addEventListener(t, (e) => window.log.push([t, e.clientX, e.clientY, e.target.id || e.target.localName, e.isTrusted, e.movementX, e.movementY]), true); });
await page.mouse.click(0, 0); await page.mouse.click(1000, 1000);
const [a, , , b] = await page.evaluate(() => window.log.splice(0).filter((l) => l[0] === 'pointerdown' || l[0] === 'click'));
const cal = await page.evaluate(() => 0); // noop
const log0 = [a, b];
console.log('raw', JSON.stringify(log0));
const kx = (b[1] - a[1]) / 1000, ky = (b[2] - a[2]) / 1000, ox = a[1], oy = a[2];
console.log('scale', kx, ky, 'offset', ox, oy);
const fix = (x, y) => [(x - ox) / kx, (y - oy) / ky];
await page.mouse.move(...fix(50, 50));
await page.mouse.move(...fix(150, 160));
await page.mouse.down(); await page.mouse.up();
await page.mouse.click(...fix(299, 299));
await page.mouse.click(...fix(301, 301));
await page.waitForTimeout(200);
console.log(JSON.stringify(await page.evaluate(() => window.log)));
await browser.close();
