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
  // P1: out of the document (connected before): the attribute, then the list rebuilt in the same synchronous run
  await run('P1 detached: attr y; list rebuilt x y z, one sync run; then back', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['attr y; rebuild', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); return V(s); }], back, prependN]);
  await run('P1p detached, placeholder: attr y; list rebuilt x y z, one sync run; then back', 'value="b" placeholder="Pick"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['attr y; rebuild', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); return V(s); }], back, prependN]);
  await run('P1r detached: list rebuilt x y z; attr y, one sync run; then back', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['rebuild; attr y', (s) => { list(s).replaceChildren(...xyz()); s.setAttribute('value', 'y'); return V(s); }], back, prependN]);
  await run('P1m remove; attr y; list rebuilt; append back: all one sync run', 'value="b"', ['a', 'b', 'c'], [['remove; attr; rebuild; back', (s) => { s.remove(); s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); f.append(s); return V(s); }], prependN]);
  await run('P1a detached: attr zzz; option zzz appended, one sync run; then back', 'value="b"', ['a', 'b'], [['out', (s) => { s.remove(); }], ['attr zzz; append zzz', (s) => { s.setAttribute('value', 'zzz'); list(s).append(opt('zzz')); return V(s); }], back]);
  // P1k: the kit's own templates on a host that was connected, then removed
  const A = window.AffineUI;
  for (const [lab, ph] of [['P1k', ''], ['P1kp', 'Pick']]) {
    const host = document.createElement('div'); f.append(host);
    const v = A.signal('b'), opts = A.signal(['a', 'b', 'c']);
    const id = lab.toLowerCase();
    A.render(A.html`<ui-select id=${id} name=${id} aria-label=${id} placeholder=${ph} value=${() => v.value}><div data-part="list">${() => opts.value.map((x) => A.html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`, host); await wait();
    const s = host.querySelector('ui-select');
    const seen = [`first ${read(s)}`];
    host.remove(); await wait();
    v.value = 'y'; opts.value = ['x', 'y', 'z']; const sync = `attr ${s.getAttribute('value')} options ${[...s.querySelectorAll('ui-option')].map((o) => o.getAttribute('value')).join('')} ${V(s)}`; await wait();
    seen.push(`host out; value y and options x y z in one task [sync ${sync}] ${V(s)}`);
    f.append(host); await wait();
    seen.push(`host back ${read(s)}`);
    out[`${lab} kit template${ph ? ', placeholder' : ''}: host removed, then value y and options x y z in one task, host back`] = seen.join(' | ');
  }
  // P2: never connected
  { const s = document.createElement('ui-select'); s.id = 'k2'; s.setAttribute('name', 'k2'); s.setAttribute('value', 'b'); s.innerHTML = '<div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option><ui-option value="c">C</ui-option></div>'; await wait();
    const seen = [`has options, never connected ${V(s)}`]; s.setAttribute('value', 'zzz'); await wait(); seen.push(`attr zzz ${V(s)}`); list(s).prepend(opt('n')); await wait(); seen.push(`prepend n ${V(s)}`); s.querySelector('ui-option').setAttribute('disabled', ''); await wait(); seen.push(`disable n ${V(s)}`);
    f.append(s); await wait(); seen.push(`connected ${read(s)}`); s.querySelector('ui-option').removeAttribute('disabled'); s.querySelector('ui-option').disabled = false; await wait(); seen.push(`enable n ${read(s)}`);
    out['P2 never connected, created with options a b c and attr b'] = seen.join(' | '); }
  { const s = document.createElement('ui-select'); s.id = 'k3'; s.setAttribute('name', 'k3'); s.innerHTML = '<div data-part="list"></div>'; await wait();
    const seen = [`no options, never connected ${V(s)}`]; list(s).append(opt('a'), opt('b')); await wait(); seen.push(`first options a b ${V(s)}`); list(s).prepend(opt('n')); await wait(); seen.push(`prepend n ${V(s)}`); s.querySelector('ui-option').setAttribute('disabled', ''); await wait(); seen.push(`disable n ${V(s)}`);
    out['P2e never connected, created empty, then its first options arrive, then more'] = seen.join(' | '); }
  // P3: the attribute changed in the document, and the select removed in the same synchronous run
  await run('P3 attr zzz; remove, one sync run; later n prepended, disabled; back', 'value="b"', ['a', 'b', 'c'], [['attr zzz; remove', (s) => { s.setAttribute('value', 'zzz'); s.remove(); return V(s); }], ['prepend n', (s) => { list(s).prepend(opt('n')); return V(s); }], ['disable n', (s) => { s.querySelector('ui-option').setAttribute('disabled', ''); return V(s); }], back]);
  await run('P3c attr c; remove, one sync run; later another c prepended; back', 'value="b"', ['a', 'b', 'c'], [['attr c; remove', (s) => { s.setAttribute('value', 'c'); s.remove(); return V(s) + ' ' + s.selected?.textContent; }], ['prepend c2', (s) => { const o = opt('c'); o.textContent = 'C2'; list(s).prepend(o); return V(s) + ' ' + s.selected?.textContent; }], back]);
  // P4: microtasks already queued when the attribute changes
  await run('P4 queueMicrotask(list rebuilt x y z) queued first; then attr y', 'value="b"', ['a', 'b', 'c'], [['microtask queued before the attribute', (s) => { queueMicrotask(() => list(s).replaceChildren(...xyz())); s.setAttribute('value', 'y'); }]]);
  await run('P4a two async functions: a() awaits once then attr y; b() awaits once then rebuilds', 'value="b"', ['a', 'b', 'c'], [['a(); b()', (s) => { (async () => { await null; s.setAttribute('value', 'y'); })(); (async () => { await null; list(s).replaceChildren(...xyz()); })(); }]]);
  await run('P4b two async functions: a() awaits once then attr y; b() awaits twice then rebuilds', 'value="b"', ['a', 'b', 'c'], [['a(); b()', (s) => { (async () => { await null; s.setAttribute('value', 'y'); })(); (async () => { await null; await null; list(s).replaceChildren(...xyz()); })(); }]]);
  await run('P4c an earlier mutation pending: option appended; queueMicrotask(rebuild); attr y', 'value="b"', ['a', 'b', 'c'], [['append; queue; attr', (s) => { list(s).append(opt('q')); queueMicrotask(() => list(s).replaceChildren(...xyz())); s.setAttribute('value', 'y'); }]]);
  // P6: out of the document, the earlier fixes
  await run('P6 detached: attr c; write a, one run', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['attr c; write a', (s) => { s.setAttribute('value', 'c'); s.value = 'a'; return V(s); }], back]);
  await run('P6s detached: write c; attr set to the text it has (b)', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['write c; attr b again', (s) => { s.value = 'c'; s.setAttribute('value', 'b'); return V(s); }], back]);
  await run('P6r detached: removeAttribute, placeholder', 'value="b" placeholder="Pick"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['removeAttribute', (s) => { s.removeAttribute('value'); return V(s); }], prependN, back]);
  await run('P6n detached: removeAttribute, no placeholder; later n prepended', 'value="b"', ['a', 'b', 'c'], [['out', (s) => { s.remove(); }], ['removeAttribute', (s) => { s.removeAttribute('value'); return V(s); }], ['prepend n', (s) => { list(s).prepend(opt('n')); return V(s); }], back]);
  await run('P6e detached with no options: attr zzz; later options a zzz arrive; then n prepended', 'value="b"', [], [['out', (s) => { s.remove(); }], ['attr zzz', (s) => { s.setAttribute('value', 'zzz'); return V(s); }], ['options arrive', (s) => { list(s).append(opt('a'), opt('zzz')); return V(s); }], ['prepend n', (s) => { list(s).prepend(opt('n')); return V(s); }], back]);
  // P7: a form out of the document, reset
  { const g = document.createElement('form'); f.after(g); g.innerHTML = markup('k7', 'value="b"', ['a', 'b', 'c']); await wait(); const s = g.querySelector('ui-select'); pick(s, 'c'); await wait(); const seen = [`picked ${read(s)}`]; g.remove(); await wait(); g.reset(); list(s).prepend(opt('n')); await wait(); seen.push(`form out; reset; n prepended ${read(s)}`); s.setAttribute('value', 'zzz'); await wait(); seen.push(`attr zzz ${read(s)}`); document.body.append(g); await wait(); seen.push(`back ${read(s)}`); out['P7 a form out of the document: reset, then the attribute'] = seen.join(' | '); }
  // P8: own()
  { const w = document.createElement('span'); w.setAttribute('data-part', 'chevron'); f.append(w); w.innerHTML = markup('k8', 'value="b"', ['a', 'b', 'c']); await wait(); const s = document.getElementById('k8'); const seen = [`start ${read(s)}`]; s.querySelector('ui-option[value=b]').remove(); await wait(); seen.push(`chosen removed ${read(s)}`); s.querySelector('ui-option').textContent = 'Alpha'; await wait(); seen.push(`relabelled ${read(s)}`); out['P8 a select inside an element marked data-part=chevron'] = seen.join(' | '); }
  { f.insertAdjacentHTML('beforeend', `<ui-select id="k9" name="k9" aria-label="k9" value="b"><span data-part="value"></span><div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div></ui-select>`); await wait(); const s = document.getElementById('k9'); const seen = [`start ${read(s)} parts ${s.querySelectorAll(':scope > [data-part=value]').length}`]; s.querySelector('ui-option[value=b]').remove(); await wait(); seen.push(`chosen removed ${read(s)}`); out['P9 an author-written value part'] = seen.join(' | '); }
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
      for (const [label, [body, fn]] of Object.entries({ 'B after load': [pageB(bundle), scenarios], 'C inline script while loading': [pageC(bundle), afterC] })) {
        const url = `${base}/p6-${which}-${++i}.html`;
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
