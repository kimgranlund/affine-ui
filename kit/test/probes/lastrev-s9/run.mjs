// Runs the kit suite the way scripts/check.mjs drives it, in the engines named (default all), and prints FAIL lines and a count.
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-lastrev-s9';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import(`${WT}/node_modules/playwright/index.js`);
const engines = pw.default ?? pw;
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
for (const name of names) await (async () => {
  const browser = await engines[name].launch();
  const context = await browser.newContext();
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let held = false;
  await page.exposeFunction('drive', async (steps) => {
    for (const s of steps) {
      if ('release' in s) { if (held) { held = false; await page.mouse.up(); } continue; }
      if ('type' in s) await page.keyboard.type(s.type);
      else if ('press' in s) await page.keyboard.press(s.press);
      else if ('down' in s) { await page.mouse.move(...s.down); await page.mouse.down(); held = true; }
      else if ('move' in s) await page.mouse.move(...s.move);
      else if ('up' in s) { await page.mouse.move(...s.up); await page.mouse.up(); held = false; }
      else if ('click' in s) await page.mouse.click(...s.click);
      else throw new Error(`drive: unknown step ${JSON.stringify(s)}`);
    }
  });
  await page.goto(`${base}/kit/test/`);
  const results = await page.waitForFunction(() => window.results, null, { timeout: 170000 }).then((h) => h.jsonValue()).catch(() => null);
  if (!results) console.log(`FAIL  ${name}: kit suite finished ${errors.join(' | ')}`);
  else {
    for (const r of results) if (!r.ok) console.log(`FAIL  ${name}: ${r.name}\n      ${r.error}`);
    console.log(`${name}: ${results.filter((r) => r.ok).length} pass, ${results.filter((r) => !r.ok).length} fail`);
  }
  await browser.close();
})();
server.close();
