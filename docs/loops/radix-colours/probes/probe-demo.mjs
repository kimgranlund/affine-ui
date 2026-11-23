// The demo, live and built: component colours in both schemes, the scheme select driven by real clicks and keys,
// a Tab focus ring, a failed submit. node probe-demo.mjs <worktree>
import { wt, pw, serve, expected, say, done } from './lib.mjs';
const server = await serve(); const base = `http://127.0.0.1:${server.address().port}`;
const readAll = () => {
  const cs = (el, pseudo) => el ? getComputedStyle(el, pseudo) : null;
  const q = (s) => document.querySelector(s);
  const primary = cs(q('ui-button[variant="primary"]')), plain = cs(q('#scheme ~ .bar ui-button:not([variant])')), input = cs(q('ui-input')), sel = cs(q('ui-select'));
  const sw = q('ui-switch[checked]'), swOff = q('ui-switch:not([checked])'), cb = q('ui-checkbox[checked]');
  return {
    theme: document.documentElement.getAttribute('data-theme'),
    paper: cs(document.documentElement).backgroundColor, ink: cs(document.body).color,
    primaryBg: primary.backgroundColor, primaryFg: primary.color, primaryBorder: primary.borderTopColor,
    plainBg: plain.backgroundColor, plainBorder: plain.borderTopColor, plainFg: plain.color,
    inputBorder: input.borderTopColor, inputBg: input.backgroundColor, selectBorder: sel.borderTopColor,
    switchOn: cs(sw.querySelector('[data-part="track"]')).backgroundColor, switchThumb: cs(sw.querySelector('[data-part="track"]'), '::before').backgroundColor,
    switchOff: cs(swOff.querySelector('[data-part="track"]')).backgroundColor,
    checkBg: cs(cb.querySelector('[data-part="mark"]')).backgroundColor, checkFg: cs(cb.querySelector('[data-part="mark"]')).color,
    link: cs(q('.builds a')).color, how: cs(q('.how')).color,
  };
};
const wantOf = (mode) => { const e = expected(mode); return { paper: e['--color-paper'], ink: e['--color-ink'], primaryBg: e['--color-accent'], primaryFg: e['--color-on-accent'], primaryBorder: e['--color-accent'], plainBg: e['--color-bench'], plainBorder: e['--color-edge'], plainFg: e['--color-ink'], inputBorder: e['--color-edge'], inputBg: e['--color-paper'], selectBorder: e['--color-edge'], switchOn: e['--color-accent'], switchThumb: e['--color-bench'], switchOff: e['--color-track'], checkBg: e['--color-accent'], checkFg: e['--color-on-accent'], link: e['--accent-11'], how: e['--color-muted'] }; };
const cmp = (got, want) => Object.keys(want).filter((k) => got[k] !== want[k]).map((k) => `${k}: got ${got[k]}, want ${want[k]}`);
for (const engine of ['chromium', 'firefox', 'webkit']) {
  const browser = await pw[engine].launch();
  for (const [label, path] of [['live', '/demo/'], ['built', '/demo/dist/demo.html']]) {
    const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
    await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M0,0H256V256H0Z"/></svg>' }));
    await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    const page = await context.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.|ERR_FAILED|Failed to load resource|is not focusable/.test(m.text())) errors.push(m.text()); });
    const tag = `${engine} ${label}`;
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(base + path); await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-button'));
    await page.evaluate(() => document.querySelector('#scheme').settled);
    for (const media of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: media }); await page.waitForTimeout(400);
      const bad = cmp(await page.evaluate(readAll), wantOf(media));
      say(!bad.length, `${tag}: ${media} media: the components read the ${media} roles`, bad.join('; '));
    }
    // the scheme select, by real clicks
    const pick = async (text) => { const s = page.locator('#scheme'); await s.scrollIntoViewIfNeeded(); await s.click(); await page.locator('#scheme ui-option', { hasText: text }).click(); await page.waitForTimeout(400); };
    await page.emulateMedia({ colorScheme: 'light' });
    say((await page.evaluate(() => document.querySelector('#scheme').value)) === 'system', `${tag}: the scheme select starts on System`);
    await pick('Dark');
    { const got = await page.evaluate(readAll); const bad = cmp(got, wantOf('dark')); say(got.theme === 'dark' && !bad.length, `${tag}: a click on Dark under light media sets data-theme=dark and the page is Sand and Blue`, `theme ${got.theme}; ${bad.join('; ')}`); }
    // the open list in dark: its ground and an active option
    { await page.locator('#scheme').click(); await page.locator('#scheme ui-option', { hasText: 'Light' }).hover();
      const got = await page.evaluate(() => { const l = document.querySelector('#scheme [data-part="list"]'), o = [...document.querySelectorAll('#scheme ui-option')].find((x) => x.textContent.trim() === 'Light'); return [getComputedStyle(l).backgroundColor, getComputedStyle(l).color, getComputedStyle(o).backgroundColor, getComputedStyle(l).borderTopColor]; });
      const e = expected('dark'); say(got[0] === e['--color-paper'] && got[1] === e['--color-ink'] && got[2] === e['--color-tint'] && got[3] === e['--color-edge'], `${tag}: the open list in dark is paper, ink, edge, and the hovered option tint`, got.join(' / '));
      await page.keyboard.press('Escape'); }
    await page.emulateMedia({ colorScheme: 'dark' }); await page.waitForTimeout(400);
    await pick('Light');
    { const got = await page.evaluate(readAll); const bad = cmp(got, wantOf('light')); say(got.theme === 'light' && !bad.length, `${tag}: a click on Light under dark media sets data-theme=light and the page is Slate and Sky`, `theme ${got.theme}; ${bad.join('; ')}`); }
    await pick('System');
    { const got = await page.evaluate(readAll); const bad = cmp(got, wantOf('dark')); say(got.theme === null && !bad.length, `${tag}: a click on System removes data-theme and the page follows dark media`, `theme ${got.theme}; ${bad.join('; ')}`); }
    // by keyboard: focus, ArrowDown twice from System... use typeahead "D" then Enter
    await page.locator('#scheme').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(50);
    { const got = await page.evaluate(() => [document.querySelector('#scheme').value, document.documentElement.getAttribute('data-theme')]); say(got[0] === got[1] || (got[0] === 'system' && got[1] === null), `${tag}: a keyboard pick keeps the select and data-theme in step`, got.join(' / ')); }
    await page.evaluate(() => { document.documentElement.removeAttribute('data-theme'); });
    // a Tab focus ring, in each mode
    for (const media of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: media });
      await page.locator('#scheme').focus(); await page.keyboard.press('Tab');
      const got = await page.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return [a.tagName, a.matches(':focus-visible'), `${s.outlineColor} ${s.outlineStyle} ${s.outlineWidth}`]; });
      say(got[1] && got[2] === expected(media).ring, `${tag}: Tab onto ${got[0]} in ${media} draws the ring in accent 8`, got.join(' / '));
    }
    // a failed submit: the invalid help and border are the bad role
    for (const media of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: media });
      const got = await page.evaluate(async () => {
        const f = document.querySelector('ui-field:state(invalid) > [data-part="help"]'), c = document.querySelector('ui-input:state(user-invalid), ui-select:state(user-invalid), ui-number:state(user-invalid), ui-textarea:state(user-invalid)');
        return [f ? getComputedStyle(f).color : 'no invalid field', c ? getComputedStyle(c).borderTopColor : 'no user-invalid control'];
      });
      if (got[0] === 'no invalid field' && media === 'light') { const b = page.locator('form ui-button[type="submit"]').first(); if (await b.count()) { await b.scrollIntoViewIfNeeded(); await b.click(); await page.waitForTimeout(100); } }
      const got2 = await page.evaluate(() => { const f = document.querySelector('ui-field:state(invalid) > [data-part="help"]'), c = document.querySelector('ui-input:state(user-invalid), ui-select:state(user-invalid), ui-number:state(user-invalid), ui-textarea:state(user-invalid)'); return [f ? getComputedStyle(f).color : 'no invalid field', c ? getComputedStyle(c).borderTopColor : 'no user-invalid control']; });
      const bad = expected(media)['--color-bad'];
      say(got2[0] === bad && got2[1] === bad, `${tag}: after a failed submit, ${media}: the help and the border are the bad role`, got2.join(' / ') + ' want ' + bad);
    }
    // a kit card in a dark subtree of the light page
    await page.emulateMedia({ colorScheme: 'light' });
    { const got = await page.evaluate(() => { const c = document.querySelector('ui-card'); c.style.colorScheme = 'dark'; const h = c.querySelector('[data-part="heading"]') ?? c.firstElementChild; const r = [getComputedStyle(c).backgroundColor, getComputedStyle(h).color, h.tagName + '.' + (h.dataset.part ?? '')]; c.style.colorScheme = ''; return r; });
      console.log(`info ${tag}: a ui-card with color-scheme:dark in the light page: ground ${got[0]}, its ${got[2]} text ${got[1]}`); }
    say(!errors.length, `${tag}: no page error`, errors.slice(0, 3).join(' | '));
    await context.close();
  }
  await browser.close();
}
server.close(); done();
