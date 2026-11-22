// Review-g probe: scenarios the table cannot see. One line per scenario per engine. No pointer input.
import { readFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/no-native-review-g';
const HERE = '/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/revg';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/tokens/tokens.css"><link rel="stylesheet" href="/kit/kit.css">
<body style="margin:0;font-size:14px"><form id="f"></form><div id="other"></div><script type="module" src="/kit/components/index.js"></script>`;
const markup = `<form id="f">
<ui-select id="p1" name="p1" value="b"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select>
<ui-select id="p2" name="p2" value="c" placeholder="Pick"><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div></ui-select>
<ui-select id="p3" name="p3"><div data-part="list"><ui-option value="a" disabled>A</ui-option><ui-option value="b">B</ui-option></div></ui-select>
</form>`;
const parsed = (script) => `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/tokens/tokens.css"><link rel="stylesheet" href="/kit/kit.css">${script}</head><body style="margin:0;font-size:14px">${markup}</body></html>`;
const oldDist = readFileSync(`${HERE}/old-dist.js`, 'utf8');
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
for (const name of names) {
  const browser = await engines[name].launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`${name} pageerror: ${e.message}`));
  await page.route(`${base}/probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.route(`${base}/old-dist.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: oldDist }));
  await page.route(`${base}/parsed-head-dist.html`, (r) => r.fulfill({ contentType: 'text/html', body: parsed('<script src="/kit/dist/affine-ui.min.js"></script>') }));
  await page.route(`${base}/parsed-head-old.html`, (r) => r.fulfill({ contentType: 'text/html', body: parsed('<script src="/old-dist.js"></script>') }));
  await page.route(`${base}/parsed-head-module.html`, (r) => r.fulfill({ contentType: 'text/html', body: parsed('<script type="module" src="/kit/components/index.js"></script>') }));
  // Markup parsed after the kit is defined.
  for (const p of ['parsed-head-dist', 'parsed-head-old', 'parsed-head-module']) {
    await page.goto(`${base}/${p}.html`);
    await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => ['p1', 'p2', 'p3'].map((id) => { const s = document.getElementById(id); return `${id} ${JSON.stringify(s.value)}/${JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent)}/${JSON.stringify(new FormData(document.getElementById('f')).get(id))}`; }).join(' | '));
    console.log(`${name} | PARSE ${p} (want p1 "b", p2 "c", p3 "b"): ${r}`);
  }
  await page.goto(`${base}/probe.html`);
  await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
  const res = await page.evaluate(async () => {
    const f = document.getElementById('f'), other = document.getElementById('other'), wait = () => new Promise((r) => setTimeout(r, 60));
    let n = 0;
    const make = async (attrs, opts) => { const id = `s${++n}`; f.insertAdjacentHTML('beforeend', `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => typeof o === 'string' ? `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.replace('!', '').toUpperCase()}</ui-option>` : o.html).join('')}</div></ui-select>`); await wait(); return document.getElementById(id); };
    const read = (s) => `${JSON.stringify(s.value)}/${JSON.stringify(s.querySelector(':scope > [data-part=value]').textContent)}/${JSON.stringify(new FormData(f).get(s.id))}${s.validity.valueMissing ? '/missing' : ''}/sel=${[...s.querySelectorAll('ui-option')].map((o) => o.matches(':state(selected)') ? 1 : 0).join('')}`;
    const opt = (v, d) => Object.assign(document.createElement('ui-option'), { value: v, textContent: v.toUpperCase(), disabled: !!d });
    const list = (s) => s.querySelector('[data-part=list]');
    const o = (s, v) => [...s.querySelectorAll('ui-option')].find((x) => x.value === v);
    const out = {};
    const run = async (label, attrs, opts, steps) => { const s = await make(attrs, opts); const seen = [`start ${read(s)}`]; for (const [what, fn] of steps) { const sync = await fn(s); await wait(); seen.push(`${what}${sync !== undefined ? ` [sync ${JSON.stringify(sync)}]` : ''} ${read(s)}`); } out[label] = seen.join(' | '); };
    await run('A same-value setAttribute after a write (want c: no change of the attribute)', 'value="b"', ['a', 'b', 'c'], [['write c', (s) => { s.value = 'c'; }], ['setAttribute value=b again', (s) => { s.setAttribute('value', 'b'); }]]);
    await run('A2 same-value setAttribute after a pick', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { s.open = true; o(s, 'c').click(); }], ['setAttribute value=b again', (s) => { s.setAttribute('value', 'b'); }]]);
    await run('A3 defaultValue = same after a pick', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { s.open = true; o(s, 'c').click(); }], ['defaultValue=b again', (s) => { s.defaultValue = 'b'; }]]);
    await run('B attribute then write in one task (want a: the write is later)', 'value="b"', ['a', 'b', 'c'], [['attr c; write a', (s) => { s.setAttribute('value', 'c'); s.value = 'a'; return s.value; }]]);
    await run('B2 write then attribute in one task (want c)', 'value="b"', ['a', 'b', 'c'], [['write a; attr c', (s) => { s.value = 'a'; s.setAttribute('value', 'c'); return s.value; }]]);
    await run('B3 attribute then pick in one task (want a)', 'value="b"', ['a', 'b', 'c'], [['attr c; pick a', (s) => { s.setAttribute('value', 'c'); s.open = true; o(s, 'a').click(); return s.value; }]]);
    await run('C sync read after setAttribute c', 'value="b"', ['a', 'b', 'c'], [['attr c', (s) => { s.setAttribute('value', 'c'); return [s.value, new FormData(f).get(s.id)]; }]]);
    await run('D defaultValue = c', 'value="b"', ['a', 'b', 'c'], [['defaultValue c', (s) => { s.defaultValue = 'c'; return s.value; }], ['removeAttribute', (s) => { s.removeAttribute('value'); }]]);
    await run('E attribute changed while detached', 'value="b"', ['a', 'b', 'c'], [['detach, attr c, attach', (s) => { s.remove(); s.setAttribute('value', 'c'); f.append(s); }]]);
    await run('E2 attribute changed and select moved in one task', 'value="b"', ['a', 'b', 'c'], [['attr c, move', (s) => { s.setAttribute('value', 'c'); f.append(s); }]]);
    await run('L pick c, then move the select to another parent', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { s.open = true; o(s, 'c').click(); }], ['move', (s) => { f.prepend(s); }]]);
    await run('F valueless option, multi-space text, chosen by attribute', 'value="Two  words"', [{ html: '<ui-option>One</ui-option>' }, { html: '<ui-option>  Two \n  words </ui-option>' }], []);
    await run('F2 valueless options, chosen by attribute text; relabel the chosen one', 'value="Two"', [{ html: '<ui-option>One</ui-option>' }, { html: '<ui-option>Two</ui-option>' }], [['relabel Two>Deux', (s) => { s.querySelectorAll('ui-option')[1].textContent = 'Deux'; }]]);
    await run('F3 valued option relabelled', 'value="b"', ['a', 'b'], [['relabel b', (s) => { o(s, 'b').textContent = 'Bee'; }]]);
    await run('H pick c, empty the list, later refill (attr b)', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { s.open = true; o(s, 'c').click(); }], ['empty', (s) => { list(s).replaceChildren(); }], ['refill', (s) => { list(s).append(opt('a'), opt('b'), opt('c')); }]]);
    await run('H2 pick c, re-render the list in one task (attr b)', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { s.open = true; o(s, 'c').click(); }], ['rerender', (s) => { list(s).replaceChildren(opt('a'), opt('b'), opt('c')); }]]);
    await run('H3 write c, re-render the list in one task, placeholder', 'placeholder="Pick"', ['a', 'b', 'c'], [['write c', (s) => { s.value = 'c'; }], ['rerender', (s) => { list(s).replaceChildren(opt('a'), opt('b'), opt('c')); }]]);
    await run('I all disabled, then one enabled, then one appended', '', ['a!', 'b!'], [['enable b', (s) => { o(s, 'b').disabled = false; }], ['append c', (s) => { list(s).append(opt('c')); }]]);
    await run('J pick a later duplicate whose first twin is disabled', '', ['a', 'x!', 'x'], [['pick 2nd x', (s) => { s.open = true; s.querySelectorAll('ui-option')[2].click(); }]]);
    await run('K move the chosen option to the end, one task', 'value="b"', ['a', 'b', 'c'], [['move b', (s) => { list(s).append(o(s, 'b')); }]]);
    await run('K2 remove the chosen option, re-append the same element a task later', 'value="b"', ['a', 'b', 'c'], [['remove b', (s) => { s._b = o(s, 'b'); s._b.remove(); }], ['re-append the same b', (s) => { list(s).append(s._b); }]]);
    await run('M remove chosen then read at once, then prepend n in the same task', 'value="b"', ['a', 'b'], [['remove b; read; prepend n', (s) => { o(s, 'b').remove(); const v = s.value; list(s).prepend(opt('n')); return v; }]]);
    await run('N write before options; attribute change discards; options arrive', 'value="b"', [], [['write c', (s) => { s.value = 'c'; return s.value; }], ['attr a', (s) => { s.setAttribute('value', 'a'); }], ['fill', (s) => { list(s).append(opt('a'), opt('b'), opt('c')); }]]);
    await run('O required, placeholder, attr b: unknown write clears and is missing; empty write too', 'value="b" placeholder="Pick" required', ['a', 'b'], [['write nope', (s) => { s.value = 'nope'; return [s.value, s.validity.valueMissing]; }], ['write b', (s) => { s.value = 'b'; }], ['write ""', (s) => { s.value = ''; return [s.value, s.validity.valueMissing]; }]]);
    await run('P options one at a time, each in its own task (attr b)', 'value="b"', [], [['append a', (s) => { list(s).append(opt('a')); }], ['append b', (s) => { list(s).append(opt('b')); }]]);
    await run('Q placeholder removed while none chosen; placeholder added while a chosen', 'placeholder="Pick"', ['a', 'b'], [['remove placeholder', (s) => { s.removeAttribute('placeholder'); }], ['write nope', (s) => { s.value = 'nope'; }], ['add placeholder', (s) => { s.setAttribute('placeholder', 'Pick'); }]]);
    await run('R events: a pick fires input+change once, writes and resolves fire none', 'value="b"', ['a', 'b', 'c'], [['listen, write a, remove a, attr c', async (s) => { s._log = []; s.addEventListener('input', () => s._log.push('input')); s.addEventListener('change', () => s._log.push('change')); s.value = 'a'; await wait(); o(s, 'a').remove(); await wait(); s.setAttribute('value', 'c'); await wait(); return s._log.join(','); }], ['pick b', async (s) => { s.open = true; o(s, 'b').click(); await wait(); return s._log.join(','); }]]);
    return out;
  });
  for (const [k, v] of Object.entries(res)) console.log(`${name} | ${k}: ${v}`);
  await browser.close();
}
server.close();
