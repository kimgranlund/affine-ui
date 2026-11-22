// Review of S9 fix 6: new probes. Three bundles (tip, dfd9af3, 996d689), three engines.
import { readFileSync } from 'node:fs';
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/loop-no-native/.claude/worktrees/no-native-rev-s9-6';
const HERE = '/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/ed9e9b8a-a830-4539-a91d-fa2244e18036/scratchpad/rev-s9-6';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import(`${WT}/node_modules/playwright/index.js`);
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const olds = { '996d689': readFileSync(`${HERE}/dist-996d689.js`, 'utf8'), 'dfd9af3': readFileSync(`${HERE}/dist-dfd9af3.js`, 'utf8') };
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
const css = `<meta charset="utf-8"><link rel="stylesheet" href="${base}/tokens/tokens.css"><link rel="stylesheet" href="${base}/kit/kit.css">`;
const sel = (id, attrs, opts) => `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o}">${o.toUpperCase()}</ui-option>`).join('')}</div></ui-select>`;
const READ = `window.read = (id) => { const s = typeof id === 'string' ? document.getElementById(id) : id; const f = s.closest('form'); return JSON.stringify(s.value) + '/' + JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent) + '/' + (f ? JSON.stringify(new FormData(f).get(s.id)) : 'noform'); }; window.opt = (v) => { const o = document.createElement('ui-option'); o.setAttribute('value', v); o.textContent = v.toUpperCase(); return o; }; window.listOf = (s) => s.querySelector('[data-part=list]');`;
const pageB = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px"><form id="f"></form><script src="${bundle}"></script></body></html>`;
// Parsing page: a select removed while the document is loading, then its attribute changed (L1); and one removed while loading and left alone (L2).
const inline = `<script>
window.rs = document.readyState; window.early = {};
const $ = (id) => document.getElementById(id);
window.L1 = $('q1'); window.L2 = $('q2');
L1.remove(); L1.setAttribute('value', 'zzz'); window.early.L1 = L1.value;
L2.remove(); window.early.L2 = L2.value;
</script>`;
const pageC = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px"><form id="f">${sel('q1', 'value="b"', ['a', 'b', 'c'])}${sel('q2', 'value="b"', ['a', 'b', 'c'])}</form><script src="${bundle}"></script>${inline}</body></html>`;

const scenarios = async () => {
  const f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 60));
  let n = 0;
  const markup = (id, attrs, opts) => `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o}">${o.toUpperCase()}</ui-option>`).join('')}</div></ui-select>`;
  const make = async (attrs, opts) => { const id = `s${++n}`; f.insertAdjacentHTML('beforeend', markup(id, attrs, opts)); await wait(); return document.getElementById(id); };
  const read = (s) => window.read(s), opt = window.opt, list = window.listOf;
  const pick = (s, v) => { s.open = true; s.querySelector(`ui-option[value=${v}]`).click(); };
  const out = {};
  const V = (s) => 'v ' + JSON.stringify(s.value);
  const run = async (label, attrs, opts, steps) => {
    const s = await make(attrs, opts); const ev = []; s.addEventListener('input', () => ev.push('i')); s.addEventListener('change', () => ev.push('c'));
    const seen = [`start ${read(s)}`];
    for (const [what, fn] of steps) { let sync = ''; try { const r = await fn(s); if (typeof r === 'string') sync = ` [${r}]`; } catch (e) { sync = ` [threw ${e.message}]`; } await wait(); seen.push(`${what}${sync} ${read(s)}`); }
    out[label] = seen.join(' | ') + ` | events ${ev.join('') || 'none'}`;
  };
  const xyz = () => [opt('x'), opt('y'), opt('z')];
  const back = ['back', async (s) => { f.append(s); }];
  const prependN = ['prepend n', (s) => { list(s).prepend(opt('n')); }];
  const disableFirst = ['disable first', (s) => { s.querySelector('ui-option').disabled = true; }];
  await run('D1 detached, no attribute change: chosen b removed; later n prepended; n disabled; back', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['b removed', (s) => { s.querySelector('ui-option[value=b]').remove(); return V(s); }], ['prepend n', (s) => { list(s).prepend(opt('n')); return V(s); }], ['disable n', (s) => { s.querySelector('ui-option').setAttribute('disabled', ''); return V(s); }], back]);
  await run('D2 detached: attr c (chosen at once); c removed; later n prepended; n disabled; back', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['attr c', (s) => { s.setAttribute('value', 'c'); return V(s); }], ['c removed', (s) => { s.querySelector('ui-option[value=c]').remove(); return V(s); }], ['prepend n', (s) => { list(s).prepend(opt('n')); return V(s); }], ['disable n', (s) => { s.querySelector('ui-option').setAttribute('disabled', ''); return V(s); }], back]);
  await run('D3 detached with no options: its first options a b arrive; later n prepended; n disabled; back', '', [], [['out', (s) => { s.remove(); }], ['options a b', (s) => { list(s).append(opt('a'), opt('b')); return V(s); }], ['prepend n', (s) => { list(s).prepend(opt('n')); return V(s); }], ['disable n', (s) => { s.querySelector('ui-option').setAttribute('disabled', ''); return V(s); }], back]);
  return out;
};
const afterC = async () => {
  const wait = () => new Promise((r) => setTimeout(r, 60));
  const out = {}, L1 = window.L1, L2 = window.L2, V = (s) => JSON.stringify(s.value), list = window.listOf, opt = window.opt;
  const seen = [`readyState at the inline script ${window.rs}, early ${JSON.stringify(window.early)}, after load L1 ${V(L1)} L2 ${V(L2)}`];
  list(L1).prepend(opt('n')); list(L2).prepend(opt('n')); await wait(); seen.push(`n prepended L1 ${V(L1)} L2 ${V(L2)}`);
  L1.querySelector('ui-option').setAttribute('disabled', ''); L2.querySelector('ui-option[value=b]').remove(); await wait(); seen.push(`L1 n disabled, L2 b removed L1 ${V(L1)} L2 ${V(L2)}`);
  out['L removed while loading (L1 then attr zzz; L2 left alone)'] = seen.join(' | ');
  return out;
};

for (const name of names) {
  const browser = await engines[name].launch();
  try {
    for (const [which, bundle] of [['tip', `${base}/kit/dist/affine-ui.min.js`], ['996d689', `${base}/dist-996d689.js`], ['dfd9af3', `${base}/dist-dfd9af3.js`]]) {
      const page = await (await browser.newContext()).newPage();
      page.on('pageerror', (e) => console.log(`${name} | ${which} | pageerror: ${e.message}`));
      for (const [k, body] of Object.entries(olds)) await page.route(`${base}/dist-${k}.js`, (r) => r.fulfill({ contentType: 'text/javascript', body }));
      let i = 0;
      for (const [label, [body, fn]] of Object.entries({ 'B after load': [pageB(bundle), scenarios] })) {
        const url = `${base}/p7-${which}-${++i}.html`;
        await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body }));
        await page.goto(url);
        await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
        await page.waitForTimeout(150);
        const res = await page.evaluate(fn);
        for (const [k, v] of Object.entries(res)) console.log(`${name} | ${label} | ${k} | ${which}: ${v}`);
      }
    }
  } finally { await browser.close(); }
}
server.close();
