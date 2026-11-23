// Runs the kit's browser suite page in three engines and prints its "tokens:" lines only (no drive, so pointer tests are not meaningful here).
// node run-kit-tokens-tests.mjs <worktree>
import { pw, serve } from './lib.mjs';
const server = await serve(); const base = `http://127.0.0.1:${server.address().port}`;
let red = 0;
for (const engine of ['chromium', 'firefox', 'webkit']) {
  const browser = await pw[engine].launch(); const context = await browser.newContext();
  await context.route(/fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net/, (r) => r.abort());
  const page = await context.newPage();
  await page.exposeFunction('fontsAsked', () => []);
  await page.goto(`${base}/kit/test/`);
  const results = await (await page.waitForFunction(() => window.results && window.results.some((r) => r.name.startsWith('tokens: the roles')) && window.results, null, { timeout: 90000 })).jsonValue();
  for (const r of results.filter((r) => /^tokens: (the roles|each token file)/.test(r.name))) { if (!r.ok) red++; console.log(`${r.ok ? 'pass' : 'FAIL'}  ${engine}: ${r.name.slice(0, 60)}…${r.ok ? '' : '\n      ' + r.error.slice(0, 300)}`); }
  await browser.close();
}
server.close(); console.log(red ? `${red} red` : 'all green'); process.exit(0);
