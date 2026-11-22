// New probes for this review: three bundles (tip, 996d689, edd9d8e), three engines.
import { readFileSync } from 'node:fs';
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
const sel = (id, attrs, opts) => `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`;
const READ = `window.read = (id) => { const s = typeof id === 'string' ? document.getElementById(id) : id; const f = s.closest('form'); return JSON.stringify(s.value) + '/' + JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent) + '/' + (f ? JSON.stringify(new FormData(f).get(s.id)) : 'noform') + (s.validity && s.validity.valueMissing ? '/missing' : ''); }; window.opt = (v) => { const o = document.createElement('ui-option'); o.setAttribute('value', v); o.textContent = v.toUpperCase(); return o; }; window.listOf = (s) => s.querySelector('[data-part=list]');`;
const pageB = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px"><form id="f"></form><script src="${bundle}"></script></body></html>`;
// Parsing page: bundle at the end of body, then an inline script while the document is still loading.
const loadingMarkup = `<form id="f">${sel('q1', 'value="b"', ['a', 'b', 'c'])}${sel('q2', 'value="b"', ['a', 'b', 'c'])}${sel('q3', 'value="b"', ['a', 'b', 'c'])}${sel('q4', '', ['a', 'b', 'c'])}${sel('q5', 'value="b"', ['a', 'b', 'c'])}</form>`;
const inline = `<script>
window.rs = document.readyState; window.early = {};
const $ = (id) => document.getElementById(id);
// q1: attribute then the list rebuilt, while loading
$('q1').setAttribute('value', 'y'); listOf($('q1')).replaceChildren(opt('x'), opt('y'), opt('z')); window.early.q1 = $('q1').value;
// q2: a pick while loading, then the attribute changes
$('q2').open = true; $('q2').querySelector('ui-option[value=a]').click(); window.early.q2a = $('q2').value; $('q2').setAttribute('value', 'c'); window.early.q2b = $('q2').value;
// q3: attribute then a write
$('q3').setAttribute('value', 'c'); $('q3').value = 'a'; window.early.q3 = $('q3').value;
// q4: a pick of b while loading, then an option prepended: the pick made the choice
$('q4').open = true; $('q4').querySelector('ui-option[value=b]').click(); listOf($('q4')).prepend(opt('n')); window.early.q4 = $('q4').value;
// q5: the attribute set to the text it has, after a write
$('q5').value = 'c'; $('q5').setAttribute('value', 'b'); window.early.q5 = $('q5').value;
</script>`;
const pageC = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px">${loadingMarkup}<script src="${bundle}"></script>${inline}</body></html>`;

const scenarios = async () => {
  const f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 60));
  let n = 0;
  const markup = (id, attrs, opts) => `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`;
  const make = async (attrs, opts) => { const id = `s${++n}`; f.insertAdjacentHTML('beforeend', markup(id, attrs, opts)); await wait(); return document.getElementById(id); };
  const read = (s) => window.read(s), opt = window.opt, list = window.listOf;
  const pick = (s, v) => { s.open = true; s.querySelector(`ui-option[value=${v}]`).click(); };
  const out = {};
  const run = async (label, attrs, opts, steps) => {
    const s = await make(attrs, opts); const ev = []; s.addEventListener('input', () => ev.push('i')); s.addEventListener('change', () => ev.push('c'));
    const seen = [`start ${read(s)}`];
    for (const [what, fn] of steps) { let sync = ''; try { const r = await fn(s); if (typeof r === 'string') sync = ` [${r}]`; } catch (e) { sync = ` [threw ${e.message}]`; } await wait(); seen.push(`${what}${sync} ${read(s)}`); }
    out[label] = seen.join(' | ') + ` | events ${ev.join('') || 'none'}`;
  };
  const xyz = () => [opt('x'), opt('y'), opt('z')];
  // one task, two microtask checkpoints
  await run('n1 attr y; await null; list rebuilt x y z', 'value="b"', ['a', 'b', 'c'], [['split by await', async (s) => { s.setAttribute('value', 'y'); await null; list(s).replaceChildren(...xyz()); }]]);
  await run('n1q attr y; queueMicrotask(list rebuilt x y z)', 'value="b"', ['a', 'b', 'c'], [['split by queueMicrotask', (s) => { s.setAttribute('value', 'y'); queueMicrotask(() => list(s).replaceChildren(...xyz())); }]]);
  await run('n1r list rebuilt x y z; await null; attr y', 'value="b"', ['a', 'b', 'c'], [['split by await, list first', async (s) => { list(s).replaceChildren(...xyz()); await null; s.setAttribute('value', 'y'); }]]);
  await run('n1a attr zzz; await null; append zzz', 'value="b"', ['a', 'b'], [['split by await', async (s) => { s.setAttribute('value', 'zzz'); await null; list(s).append(opt('zzz')); }]]);
  await run('n1t attr y; a task later (setTimeout 0) list rebuilt x y z', 'value="b"', ['a', 'b', 'c'], [['two tasks', async (s) => { s.setAttribute('value', 'y'); await new Promise((r) => setTimeout(r, 0)); list(s).replaceChildren(...xyz()); }]]);
  // reset
  await run('n2 pick a; then reset and list rebuilt x y z, one task (attr y)', 'value="y"', ['a', 'y'], [['pick a', (s) => { pick(s, 'a'); }], ['reset; rebuild', (s) => { f.reset(); list(s).replaceChildren(...xyz()); return 'sync ' + read(s); }]]);
  await run('n2r pick a; then list rebuilt x y z and reset, one task (attr y)', 'value="y"', ['a', 'y'], [['pick a', (s) => { pick(s, 'a'); }], ['rebuild; reset', (s) => { list(s).replaceChildren(...xyz()); f.reset(); return 'sync ' + read(s); }]]);
  await run('n2z pick a; then reset and option zzz appended, one task (attr zzz)', 'value="zzz"', ['a', 'b'], [['pick b', (s) => { pick(s, 'b'); }], ['reset; append zzz', (s) => { f.reset(); list(s).append(opt('zzz')); return 'sync ' + read(s); }]]);
  // detached
  await run('n3 out of the document: attr zzz, a task later n prepended, then back', 'value="b"', ['a', 'b', 'c'], [['out', async (s) => { s.remove(); await wait(); return 'out ' + JSON.stringify(s.value); }], ['attr zzz', async (s) => { s.setAttribute('value', 'zzz'); await wait(); return 'out ' + JSON.stringify(s.value); }], ['prepend n', async (s) => { list(s).prepend(opt('n')); await wait(); return 'out ' + JSON.stringify(s.value); }], ['disable n', async (s) => { s.querySelector('ui-option').setAttribute('disabled', ''); await wait(); return 'out ' + JSON.stringify(s.value); }], ['back', async (s) => { f.append(s); await wait(); }], ['enable n', async (s) => { s.querySelector('ui-option').removeAttribute('disabled'); s.querySelector('ui-option').disabled = false; }]]);
  await run('n3c out of the document: attr c, a task later c2 (value c) prepended, then back', 'value="b"', ['a', 'b', 'c'], [['out', async (s) => { s.remove(); await wait(); }], ['attr c', async (s) => { s.setAttribute('value', 'c'); await wait(); return 'out ' + JSON.stringify(s.value) + ' ' + s.selected?.textContent; }], ['prepend another c', async (s) => { const o = opt('c'); o.textContent = 'C2'; list(s).prepend(o); await wait(); return 'out ' + JSON.stringify(s.value) + ' ' + s.selected?.textContent; }], ['back', async (s) => { f.append(s); await wait(); return 'selected ' + s.selected?.textContent; }]]);
  await run('n3n out of the document, no attribute change: n prepended, then back (control)', 'value="b"', ['a', 'b', 'c'], [['out', async (s) => { s.remove(); await wait(); }], ['prepend n; remove b', async (s) => { list(s).prepend(opt('n')); await wait(); return 'out ' + JSON.stringify(s.value); }], ['back', async (s) => { f.append(s); await wait(); }]]);
  await run('n3s attr c and removed in one task, then back later', 'value="b"', ['a', 'b', 'c'], [['attr c; remove', async (s) => { s.setAttribute('value', 'c'); s.remove(); await wait(); return 'out ' + JSON.stringify(s.value); }], ['prepend n', async (s) => { list(s).prepend(opt('n')); await wait(); return 'out ' + JSON.stringify(s.value); }], ['c removed', async (s) => { s.querySelector('ui-option[value=c]').remove(); await wait(); return 'out ' + JSON.stringify(s.value); }], ['back', async (s) => { f.append(s); await wait(); }]]);
  // the attribute, then the list changed in the same task
  await run('n4 attr zzz; first option disabled, one task', 'value="b"', ['a', 'b', 'c'], [['attr zzz; disable a', (s) => { s.setAttribute('value', 'zzz'); s.querySelector('ui-option').disabled = true; return 'sync ' + read(s); }]]);
  await run('n4p attr zzz; n prepended, one task', 'value="b"', ['a', 'b', 'c'], [['attr zzz; prepend n', (s) => { s.setAttribute('value', 'zzz'); list(s).prepend(opt('n')); return 'sync ' + read(s); }]]);
  await run('n4d attr c; another option with value c prepended, one task', 'value="b"', ['a', 'b', 'c'], [['attr c; prepend c2', (s) => { s.setAttribute('value', 'c'); const o = opt('c'); o.textContent = 'C2'; list(s).prepend(o); return 'sync ' + read(s); }]]);
  // moved in the same task
  await run('n6 attr y; select moved (appended again); list rebuilt, one task', 'value="b"', ['a', 'b', 'c'], [['attr; move; rebuild', (s) => { s.setAttribute('value', 'y'); f.append(s); list(s).replaceChildren(...xyz()); return 'sync ' + read(s); }]]);
  await run('n6b attr y; list rebuilt; select moved, one task', 'value="b"', ['a', 'b', 'c'], [['attr; rebuild; move', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); f.append(s); return 'sync ' + read(s); }]]);
  // connected and changed in one task
  { const s = document.createElement('ui-select'); s.id = s.name = 'k8'; s.setAttribute('name', 'k8'); s.setAttribute('aria-label', 'k8'); s.innerHTML = '<div data-part="list"><ui-option value="x">X</ui-option></div>'; f.append(s); s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); const sync = read(s); await wait(); out['n8 created, connected with option x, attr y, list rebuilt x y z, one task'] = `[sync ${sync}] ${read(s)}`; }
  { const s = document.createElement('ui-select'); s.id = 'k9'; s.setAttribute('name', 'k9'); s.setAttribute('aria-label', 'k9'); s.setAttribute('value', 'y'); s.innerHTML = '<div data-part="list"><ui-option value="x">X</ui-option></div>'; f.append(s); list(s).append(opt('y'), opt('z')); const sync = read(s); await wait(); out['n9 created with attr y and option x, connected, then y z appended, one task (no attribute change after connect)'] = `[sync ${sync}] ${read(s)}`; }
  // write, attribute, rebuild
  await run('n10 write a; attr y; list rebuilt, one task', 'value="b"', ['a', 'b', 'c'], [['write; attr; rebuild', (s) => { s.value = 'a'; s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); return 'sync ' + read(s); }]]);
  await run('n11 attr y; list rebuilt; write z, one task', 'value="b"', ['a', 'b', 'c'], [['attr; rebuild; write z', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); s.value = 'z'; return 'sync ' + read(s); }]]);
  await run('n12 attr y; list rebuilt; pick z, one task', 'value="b"', ['a', 'b', 'c'], [['attr; rebuild; pick z', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); pick(s, 'z'); return 'sync ' + read(s); }]]);
  await run('n13 attr y; write z (no such option yet); list rebuilt x y z, one task', 'value="b"', ['a', 'b', 'c'], [['attr; write z; rebuild', (s) => { s.setAttribute('value', 'y'); s.value = 'z'; list(s).replaceChildren(...xyz()); return 'sync ' + read(s); }]]);
  await run('n14 removeAttribute; list rebuilt x y z, one task; placeholder', 'value="b" placeholder="Pick"', ['a', 'b', 'c'], [['removeAttribute; rebuild', (s) => { s.removeAttribute('value'); list(s).replaceChildren(...xyz()); return 'sync ' + read(s); }]]);
  await run('n15 required placeholder: attr y; list rebuilt x y z; validity', 'value="b" placeholder="Pick" required', ['a', 'b', 'c'], [['attr; rebuild', (s) => { s.setAttribute('value', 'y'); list(s).replaceChildren(...xyz()); return 'sync ' + read(s) + ' valid ' + s.checkValidity(); }], ['later', (s) => 'valid ' + s.checkValidity()]]);
  await run('n16 open list: attr c; later Enter-less pick of a', 'value="b"', ['a', 'b', 'c'], [['open; attr c', (s) => { s.open = true; s.setAttribute('value', 'c'); return 'sync ' + read(s) + ' open ' + s.open; }], ['state', (s) => 'open ' + s.open + ' selected ' + [...s.querySelectorAll('ui-option')].filter((o) => o.matches(':state(selected)')).map((o) => o.value).join(',')], ['pick a', (s) => { s.querySelector('ui-option[value=a]').click(); }]]);
  // a later option with the attribute's value, a task after the attribute changed: does not take over
  await run('n17 attr zzz, a task later zzz appended', 'value="b"', ['a', 'b'], [['attr zzz', (s) => { s.setAttribute('value', 'zzz'); }], ['append zzz', (s) => { list(s).append(opt('zzz')); }], ['prepend n', (s) => { list(s).prepend(opt('n')); }], ['disable a', (s) => { s.querySelector('ui-option[value=a]').disabled = true; }]]);
  // an ancestor of the select marked data-part="value"
  { const w = document.createElement('span'); w.setAttribute('data-part', 'value'); f.append(w); w.innerHTML = markup('k21', 'value="b"', ['a', 'b', 'c']); await wait(); const s = document.getElementById('k21'); const seen = [`start ${read(s)}`]; s.setAttribute('value', 'zzz'); await wait(); seen.push(`attr zzz ${read(s)}`); list(s).prepend(opt('n')); await wait(); seen.push(`prepend n ${read(s)}`); out['n21 a select inside an element marked data-part=value'] = seen.join(' | '); }
  // the kit's templates, split
  const A = window.AffineUI;
  if (A && A.html && A.render && A.signal) {
    const host = document.createElement('div'); f.append(host);
    const v = A.signal('b'), opts = A.signal(['a', 'b', 'c']);
    A.render(A.html`<ui-select id="tq" name="tq" aria-label="tq" value=${() => v.value}><div data-part="list">${() => opts.value.map((x) => A.html`<ui-option value=${x}>${x.toUpperCase()}</ui-option>`)}</div></ui-select>`, host); await wait();
    const seen = [`first ${read('tq')}`];
    v.value = 'y'; await null; opts.value = ['x', 'y', 'z']; await wait();
    seen.push(`value y; await null; options x y z ${read('tq')}`);
    opts.value = ['a', 'b', 'c']; await null; v.value = 'c'; await wait();
    seen.push(`options a b c; await null; value c ${read('tq')}`);
    v.value = 'q'; opts.value = ['p', 'q']; await wait();
    seen.push(`value q and options p q in one task ${read('tq')}`);
    out['n30 kit signals in the holes, written either side of an await'] = seen.join(' | ');
  }
  return out;
};
const afterC = async () => {
  const wait = () => new Promise((r) => setTimeout(r, 60));
  const ids = ['q1', 'q2', 'q3', 'q4', 'q5'];
  const out = {};
  out['c0 readyState when the inline script ran, and what it read'] = `${window.rs} ${JSON.stringify(window.early)}`;
  out['c1 after load'] = ids.map((id) => `${id} ${window.read(id)}`).join(' | ');
  for (const id of ids) window.listOf(document.getElementById(id)).prepend(window.opt('m'));
  await wait();
  out['c2 after load, then m prepended to each'] = ids.map((id) => `${id} ${window.read(id)}`).join(' | ');
  return out;
};

for (const name of names) {
  const browser = await engines[name].launch();
  try {
    for (const [which, bundle] of [['tip', `${base}/kit/dist/affine-ui.min.js`], ['996d689', `${base}/dist-996d689.js`], ['edd9d8e', `${base}/dist-edd9d8e.js`]]) {
      const page = await (await browser.newContext()).newPage();
      page.on('pageerror', (e) => console.log(`${name} | ${which} | pageerror: ${e.message}`));
      for (const [k, body] of Object.entries(olds)) await page.route(`${base}/dist-${k}.js`, (r) => r.fulfill({ contentType: 'text/javascript', body }));
      let i = 0;
      for (const [label, [body, fn]] of Object.entries({ 'B after load': [pageB(bundle), scenarios], 'C inline script while loading': [pageC(bundle), afterC] })) {
        const url = `${base}/new-${which}-${++i}.html`;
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
