// The 24 aliases, the 11 roles and the focus ring, in three engines, by prefers-color-scheme and by data-theme,
// in subtrees with their own color-scheme, and with a page's remap. node probe-values.mjs <worktree>
import { wt, pw, serve, expected, swatches, readSwatches, diff, say, done } from './lib.mjs';
const server = await serve(); const base = `http://127.0.0.1:${server.address().port}`;
const link = '<link rel="stylesheet" href="/tokens/tokens.color.css">';
const pageOf = ({ theme, before = '', after = '', body = swatches }) => `<!doctype html><html${theme ? ` data-theme="${theme}"` : ''}><head>${before}${link}${after}</head><body><div id="main">${body}</div></body></html>`;
for (const engine of ['chromium', 'firefox', 'webkit']) {
  const browser = await pw[engine].launch(); const context = await browser.newContext(); const page = await context.newPage();
  let html = '';
  await page.route(`${base}/__probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  const show = async (media, opts) => { html = pageOf(opts); await page.emulateMedia({ colorScheme: media }); await page.goto(`${base}/__probe.html`); };
  // 1. four states
  for (const [media, theme, mode] of [['light', null, 'light'], ['dark', null, 'dark'], ['dark', 'light', 'light'], ['light', 'dark', 'dark']]) {
    await show(media, { theme });
    const bad = diff(await page.evaluate(readSwatches('#main')), expected(mode));
    say(!bad.length, `${engine}: media ${media}, data-theme ${theme ?? 'none'}: 24 aliases, 11 roles, ring are the package's ${mode} values`, bad.join('; '));
  }
  // 1b. switching live, without a reload
  await show('light', {});
  await page.emulateMedia({ colorScheme: 'dark' });
  say(!diff(await page.evaluate(readSwatches('#main')), expected('dark')).length, `${engine}: a live change of media to dark moves every value`);
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
  say(!diff(await page.evaluate(readSwatches('#main')), expected('light')).length, `${engine}: a live data-theme=light under dark media moves every value back`);
  // 2. subtrees
  for (const [media, sub, mode] of [['light', 'dark', 'dark'], ['dark', 'light', 'light']]) {
    await show(media, { body: `<div id="sub" style="color-scheme:${sub}">${swatches}</div>` });
    const bad = diff(await page.evaluate(readSwatches('#sub')), expected(mode));
    say(!bad.length, `${engine}: a color-scheme:${sub} subtree in a ${media} page reads every ${mode} value`, bad.join('; '));
  }
  // 2b. data-theme on a subtree (not the root) does nothing: the rule is :root[data-theme]
  await show('light', { body: `<div id="sub" data-theme="dark">${swatches}</div>` });
  say(!diff(await page.evaluate(readSwatches('#sub')), expected('light')).length, `${engine}: data-theme on a subtree changes nothing (root only)`);
  // 3. remap under media alone, placed after and before the tokens link
  const remap = '<style>:root { --accent-9: light-dark(#ff0000, #00ff00); --accent-8: light-dark(#010203, #040506); --neutral-12: light-dark(#0000ff, #ffff00); }</style>';
  for (const where of ['after', 'before']) for (const media of ['light', 'dark']) {
    await show(media, { [where]: remap });
    const want = { ...expected(media), '--accent-9': media === 'light' ? 'rgb(255, 0, 0)' : 'rgb(0, 255, 0)', '--accent-8': media === 'light' ? 'rgb(1, 2, 3)' : 'rgb(4, 5, 6)', '--neutral-12': media === 'light' ? 'rgb(0, 0, 255)' : 'rgb(255, 255, 0)' };
    want['--color-accent'] = want['--accent-9']; want['--color-ink'] = want['--neutral-12']; want.ring = `${want['--accent-8']} solid 2px`;
    const bad = diff(await page.evaluate(readSwatches('#main')), want);
    say(!bad.length, `${engine}: remap on :root ${where} the tokens link, ${media} media: accent, ink and ring move, nothing else`, bad.join('; '));
  }
  // 3b. a plain (one-value) remap applies in both modes
  for (const media of ['light', 'dark']) {
    await show(media, { after: '<style>:root { --accent-9: #123456; }</style>' });
    const got = await page.evaluate(readSwatches('#main'));
    say(got['--color-accent'] === 'rgb(18, 52, 86)', `${engine}: a one-value remap of --accent-9 is the accent in ${media}`, got['--color-accent']);
  }
  // 3c. a remap on a subtree does not reach the roles (the manifest/D26 say so)
  await show('light', { body: `<div id="sub" style="--accent-9:#ff0000">${swatches}</div>` });
  { const got = await page.evaluate(readSwatches('#sub')); say(got['--accent-9'] === 'rgb(255, 0, 0)' && got['--color-accent'] === expected('light')['--color-accent'], `${engine}: an alias remapped on a subtree moves the alias there, not the role`, `${got['--accent-9']} / ${got['--color-accent']}`); }
  // 4. inherited colour in a dark subtree of a light page with reset.css: does text flip?
  html = `<!doctype html><html><head>${link}<link rel="stylesheet" href="/tokens/reset.css"></head><body><div id="sub" style="color-scheme:dark;background:var(--color-paper)"><p id="t">text</p></div></body></html>`;
  await page.emulateMedia({ colorScheme: 'light' }); await page.goto(`${base}/__probe.html`);
  { const got = await page.evaluate(() => [getComputedStyle(document.getElementById('sub')).backgroundColor, getComputedStyle(document.getElementById('t')).color]);
    console.log(`info ${engine}: dark subtree in a light page with reset.css: background ${got[0]}, inherited text ${got[1]} (dark ink is ${expected('dark')['--color-ink']})`); }
  await browser.close();
}
server.close(); done();
