// Extra probes: template re-render, list rebuilt after the attribute in one task, same-task form value, and markup that streams in across tasks.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-rev-s9-5';
const HERE = '/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/rev-s9-5';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import(`${WT}/node_modules/playwright/index.js`);
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const olds = { '996d689': readFileSync(`${HERE}/dist-996d689.js`, 'utf8'), 'edd9d8e': readFileSync(`${HERE}/dist-edd9d8e.js`, 'utf8') };
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
const css = `<meta charset="utf-8"><link rel="stylesheet" href="${base}/tokens/tokens.css"><link rel="stylesheet" href="${base}/kit/kit.css">`;
const READ = `window.read = (id) => { const s = document.getElementById(id); return JSON.stringify(s.value) + '/' + JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent) + '/' + JSON.stringify(new FormData(s.closest('form')).get(s.id)) + (s.validity && s.validity.valueMissing ? '/missing' : ''); }; window.opt = (v) => { const o = document.createElement('ui-option'); o.setAttribute('value', v); o.textContent = v.toUpperCase(); return o; }; window.listOf = (s) => s.querySelector('[data-part=list]');`;
const pageB = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px"><form id="f"></form><script src="${bundle}"></script></body></html>`;

// A second server that sends one page in parts, each part when the test opens its gate.
let gates = [], parts = [];
const slow = createServer(async (req, res) => {
  res.writeHead(200, { 'content-type': 'text/html' });
  for (let i = 0; i < parts.length; i++) { res.write(parts[i]); await gates[i].promise; }
  res.end();
});
await new Promise((r) => slow.listen(0, '127.0.0.1', r));
const slowBase = `http://127.0.0.1:${slow.address().port}`;
const o = (v, off) => `<ui-option value="${v}"${off ? ' disabled' : ''}>${v.toUpperCase()}</ui-option>`;
const pad = `<!-- ${'x'.repeat(2048)} -->`;
const streamParts = (bundle) => [
  `<!doctype html><html><head>${css}<script>${READ}</script><script src="${bundle}"></script></head><body style="margin:0;font-size:14px"><form id="f"><ui-select id="st1" name="st1" aria-label="st1" value="c"><div data-part="list">${o('a')}${pad}`,
  `${o('b')}${pad}`,
  `${o('c')}</div></ui-select><ui-select id="st2" name="st2" aria-label="st2"><div data-part="list">${o('a', true)}${pad}`,
  `${o('b')}${pad}`,
  `${o('c')}</div></ui-select><ui-select id="st3" name="st3" aria-label="st3" value="b"><div data-part="list">${o('a')}${o('b')}${pad}`,
  `${o('c')}</div></ui-select><ui-select id="st4" name="st4" aria-label="st4" value="c" placeholder="Pick" required><div data-part="list">${o('a')}${pad}`,
  `${o('b')}${o('c')}</div></ui-select></form></body></html>`,
];

const scenarios = async () => {
  const f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 60));
  let n = 0;
  const make = async (attrs, opts) => { const id = `s${++n}`; f.insertAdjacentHTML('beforeend', `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`); await wait(); return document.getElementById(id); };
  const read = (s) => window.read(s.id), opt = window.opt, list = window.listOf;
  const out = {};
  const run = async (label, attrs, opts, steps) => {
    const s = await make(attrs, opts); const seen = [`start ${read(s)}`];
    for (const [what, fn] of steps) { let sync = ''; try { const r = await fn(s); if (typeof r === 'string') sync = ` [sync ${r}]`; } catch (e) { sync = ` [threw ${e.message}]`; } await wait(); seen.push(`${what}${sync} ${read(s)}`); }
    out[label] = seen.join(' | ');
  };
  await run('r2 attr y, then the list rebuilt with x y z, one task', 'value="b"', ['a', 'b', 'c'], [['attr y; replaceChildren', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(opt('x'), opt('y'), opt('z')); return read(s); }]]);
  await run('r2r the list rebuilt with x y z, then attr y, one task', 'value="b"', ['a', 'b', 'c'], [['replaceChildren; attr y', (s) => { list(s).replaceChildren(opt('x'), opt('y'), opt('z')); s.setAttribute('value', 'y'); return read(s); }]]);
  await run('r3 attr y, then list.innerHTML, one task', 'value="b"', ['a', 'b', 'c'], [['attr y; innerHTML', (s) => { s.setAttribute('value', 'y'); list(s).innerHTML = '<ui-option value="x">X</ui-option><ui-option value="y">Y</ui-option>'; return read(s); }]]);
  await run('r3e attr y, the list emptied, then filled, one task', 'value="b"', ['a', 'b', 'c'], [['attr y; empty; fill', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(); list(s).append(opt('x'), opt('y')); return read(s); }]]);
  await run('r3k attr c (an option that stays), then the list rebuilt with fresh a b c, one task', 'value="b"', ['a', 'b', 'c'], [['attr c; rebuild', (s) => { s.setAttribute('value', 'c'); list(s).replaceChildren(opt('a'), opt('b'), opt('c')); return read(s); }]]);
  await run('r4 required, placeholder: the chosen option removed, read in the same task', 'value="b" placeholder="Pick" required', ['a', 'b'], [['remove b', (s) => { s.querySelector('ui-option[value=b]').remove(); return read(s) + ' checkValidity ' + s.checkValidity(); }]]);
  await run('r5 the chosen option revalued, read in the same task', 'value="b"', ['a', 'b'], [['b > bb', (s) => { s.querySelector('ui-option[value=b]').value = 'bb'; return read(s); }]]);
  // the kit's own templates
  const A = window.AffineUI;
  if (A && A.html && A.render) {
    const host = document.createElement('div'); f.append(host);
    const tpl = (v, opts) => A.html`<ui-select id="tp" name="tp" aria-label="tp" value=${v}><div data-part="list">${opts.map((x) => A.html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`;
    A.render(tpl('b', ['a', 'b', 'c']), host); await wait();
    const seen = [`first ${window.read('tp')}`];
    A.render(tpl('y', ['x', 'y', 'z']), host); const sync = window.read('tp'); await wait();
    seen.push(`rendered again with value y and options x y z [sync ${sync}] ${window.read('tp')}`);
    A.render(tpl('c', ['a', 'b', 'c']), host); await wait();
    seen.push(`again with value c and options a b c ${window.read('tp')}`);
    out['r1 html/render: the value attribute and the options rendered again together'] = seen.join(' | ');
    const host2 = document.createElement('div'); f.append(host2);
    const v = A.signal('b'), opts = A.signal(['a', 'b', 'c']);
    A.render(A.html`<ui-select id="tq" name="tq" aria-label="tq" value=${v}><div data-part="list">${() => opts.value.map((x) => A.html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`, host2); await wait();
    const seen2 = [`first ${window.read('tq')}`];
    v.value = 'y'; opts.value = ['x', 'y', 'z']; await wait();
    seen2.push(`signals: value y and options x y z written in one task ${window.read('tq')}`);
    opts.value = ['a', 'b', 'c']; v.value = 'c'; await wait();
    seen2.push(`signals: options a b c then value c ${window.read('tq')}`);
    out['r1s html/render with signals in the holes'] = seen2.join(' | ');
  } else out['r1'] = 'window.AffineUI has no html/render';
  return out;
};

for (const name of names) {
  const browser = await engines[name].launch();
  for (const [which, bundle] of [['tip', `${base}/kit/dist/affine-ui.min.js`], ['996d689', `${base}/dist-996d689.js`], ['edd9d8e', `${base}/dist-edd9d8e.js`]]) {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', (e) => console.log(`${name} | ${which} | pageerror: ${e.message}`));
    for (const [k, body] of Object.entries(olds)) await page.route(`${base}/dist-${k}.js`, (r) => r.fulfill({ contentType: 'text/javascript', body }));
    const url = `${base}/extra-${which}.html`;
    await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body: pageB(bundle) }));
    await page.goto(url);
    await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
    await page.waitForTimeout(150);
    const res = await page.evaluate(scenarios);
    for (const [k, v] of Object.entries(res)) console.log(`${name} | ${k} | ${which}: ${v}`);

    // the page that arrives in parts
    parts = streamParts(bundle); gates = parts.map(() => { let open; const promise = new Promise((r) => { open = r; }); return { promise, open }; });
    const p2 = await (await browser.newContext()).newPage();
    p2.on('pageerror', (e) => console.log(`${name} | ${which} | stream pageerror: ${e.message}`));
    for (const [k, body] of Object.entries(olds)) await p2.route(`${base}/dist-${k}.js`, (r) => r.fulfill({ contentType: 'text/javascript', body }));
    const going = p2.goto(`${slowBase}/stream.html`, { waitUntil: 'load' });
    const log = [];
    const at = async (sel, fn, label) => { await p2.waitForSelector(sel, { state: 'attached', timeout: 15000 }); await p2.waitForTimeout(120); log.push(`${label}: ${await p2.evaluate(fn)}`); };
    await at('#st1 ui-option[value=a]', () => `${document.readyState} st1 ${window.read('st1')}`, 'st1 has a (attr c)'); gates[0].open();
    await at('#st1 ui-option[value=b]', () => `${document.readyState} st1 ${window.read('st1')}`, 'st1 has a b'); gates[1].open();
    await at('#st2 ui-option[value=a]', () => `${document.readyState} st1 ${window.read('st1')} st2 ${window.read('st2')}`, 'st1 complete, st2 has a (disabled)'); gates[2].open();
    await at('#st2 ui-option[value=b]', () => { const s = document.getElementById('st2'); const before = window.read('st2'); const ev = []; s.addEventListener('change', () => ev.push('c')); s.open = true; s.querySelector('ui-option[value=b]').click(); window.__ev = ev; return `${document.readyState} st2 ${before}, then a pick of b ${window.read('st2')} change events ${ev.length}`; }, 'st2 has a! b'); gates[3].open();
    await at('#st3 ui-option[value=b]', () => { const s = document.getElementById('st3'); const before = window.read('st3'); s.value = 'a'; return `${document.readyState} st2 ${window.read('st2')} st3 ${before}, then a written ${window.read('st3')}`; }, 'st2 complete, st3 has a b (attr b)'); gates[4].open();
    await at('#st4 ui-option[value=a]', () => `${document.readyState} st3 ${window.read('st3')} st4 ${window.read('st4')}`, 'st3 complete, st4 has a (attr c, placeholder, required)'); gates[5].open();
    gates[6].open();
    await going; await p2.waitForTimeout(150);
    log.push(`loaded: ${await p2.evaluate(() => `${document.readyState} ` + ['st1', 'st2', 'st3', 'st4'].map((id) => `${id} ${window.read(id)}`).join(' '))}`);
    log.push(`then m prepended to each and st4's c removed and a new c appended: ${await p2.evaluate(async () => { for (const id of ['st1', 'st2', 'st3', 'st4']) window.listOf(document.getElementById(id)).prepend(window.opt('m')); await new Promise((r) => setTimeout(r, 60)); return ['st1', 'st2', 'st3', 'st4'].map((id) => `${id} ${window.read(id)}`).join(' '); })}`);
    for (const l of log) console.log(`${name} | stream, bundle in head | ${l.split(': ')[0]} | ${which}: ${l.split(': ').slice(1).join(': ')}`);
    await p2.context().close();
  }
  await browser.close();
}
server.close(); slow.close();
