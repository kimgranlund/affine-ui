// A blank page with no project code: do trusted mouse events reach WebKit on this machine right now?
const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
for (const name of process.argv.slice(2)) {
  const browser = await engines[name].launch();
  const page = await (await browser.newContext()).newPage();
  await page.setContent('<body style="margin:0"><div id="d" style="width:200px;height:200px;background:#ccc"></div>');
  await page.evaluate(() => { window.log = []; for (const t of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'click']) addEventListener(t, (e) => window.log.push(`${t}@${e.clientX},${e.clientY}`), true); });
  const t0 = Date.now();
  let err = '';
  try { await page.mouse.move(50, 50); await page.mouse.down(); await page.mouse.up(); await page.mouse.click(60, 60); } catch (e) { err = String(e).slice(0, 200); }
  await page.waitForTimeout(200);
  console.log(name, engines[name].name(), browser.version(), `${Date.now() - t0}ms`, JSON.stringify(await page.evaluate(() => window.log)), err);
  await browser.close();
}
