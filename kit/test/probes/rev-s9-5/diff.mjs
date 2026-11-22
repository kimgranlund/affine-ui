// Differential probe: the tip's bundle against edd9d8e's, three engines. Prints one line per scenario per engine per bundle.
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
const sel = (id, attrs, opts) => `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`;
const READ = `window.read = (id) => { const s = document.getElementById(id); return JSON.stringify(s.value) + '/' + JSON.stringify(s.querySelector(':scope > [data-part=value]')?.textContent) + '/' + JSON.stringify(new FormData(s.closest('form')).get(s.id)) + (s.validity && s.validity.valueMissing ? '/missing' : ''); }; window.opt = (v) => { const o = document.createElement('ui-option'); o.setAttribute('value', v); o.textContent = v.toUpperCase(); return o; }; window.listOf = (s) => s.querySelector('[data-part=list]');`;

// ---- A: static markup, four placements of the kit ----
const staticMarkup = `<form id="f">${sel('p1', 'value="b"', ['a', 'b', 'c'])}${sel('p2', 'value="c" placeholder="Pick"', ['a', 'b', 'c'])}${sel('p3', '', ['a!', 'b'])}${sel('p4', '', ['a', 'b'])}${sel('p5', 'placeholder="Pick" required', ['a', 'b'])}</form>`;
const pageA = (head, tail) => `<!doctype html><html><head>${css}<script>${READ}</script>${head}</head><body style="margin:0;font-size:14px">${staticMarkup}${tail}</body></html>`;
// ---- C: bundle at the end of body, then an inline script while the document is still loading ----
const loadingMarkup = `<form id="f">${sel('l1', 'value="b"', ['a', 'b'])}${sel('l2', '', ['a', 'b'])}${sel('l3', 'value="zzz"', ['a', 'b'])}${sel('l4', 'value="b"', ['a', 'b', 'c'])}${sel('l5', '', ['a', 'b'])}${sel('l6', 'value="b"', ['a', 'b', 'c'])}${sel('l7', '', ['a', 'b'])}${sel('l8', 'placeholder="Pick"', ['a', 'b'])}${sel('l9', '', ['a', 'b'])}${sel('l10', 'value="b"', ['a', 'b', 'c'])}</form>`;
const inline = `<script>
window.rs = document.readyState; window.early = {};
const $ = (id) => document.getElementById(id);
window.early.l2a = $('l2').value; listOf($('l2')).prepend(opt('n')); window.early.l2b = $('l2').value;
listOf($('l1')).prepend(opt('n'));
listOf($('l3')).append(opt('zzz'));
$('l4').querySelectorAll('ui-option')[1].remove();
$('l5').querySelector('ui-option').disabled = true;
$('l6').value = 'c'; listOf($('l6')).prepend(opt('n'));
$('l7').value = 'zzz'; listOf($('l7')).append(opt('zzz'));
$('l8').open = true; $('l8').querySelectorAll('ui-option')[1].click();
window.early.l9 = $('l9').value;
$('l10').setAttribute('value', 'c'); $('l10').value = 'a';
</script>`;
const pageC = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px">${loadingMarkup}<script src="${bundle}"></script>${inline}</body></html>`;
// ---- B: scenarios after load ----
const pageB = (bundle) => `<!doctype html><html><head>${css}<script>${READ}</script></head><body style="margin:0;font-size:14px"><form id="f"></form><script src="${bundle}"></script></body></html>`;

const scenariosB = async () => {
  const f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 60));
  let n = 0;
  const make = async (attrs, opts) => { const id = `s${++n}`; f.insertAdjacentHTML('beforeend', `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.replace('!', '').toUpperCase()}</ui-option>`).join('')}</div></ui-select>`); await wait(); return document.getElementById(id); };
  const read = (s) => window.read(s.id);
  const opt = window.opt, list = window.listOf;
  const pick = (s, v) => { s.open = true; s.querySelector(`ui-option[value=${v}]`).click(); };
  const out = {};
  const run = async (label, attrs, opts, steps) => {
    const s = await make(attrs, opts); const ev = []; s.addEventListener('input', () => ev.push('i')); s.addEventListener('change', () => ev.push('c'));
    const seen = [`start ${read(s)}`];
    for (const [what, fn] of steps) { let sync = ''; try { const r = await fn(s); if (typeof r === 'string') sync = ` [sync ${r}]`; } catch (e) { sync = ` [threw ${e.message}]`; } await wait(); seen.push(`${what}${sync} ${read(s)}`); }
    out[label] = seen.join(' | ') + ` | events ${ev.join('') || 'none'}`;
  };
  // revg/value.mjs, unchanged
  await run('v1 attr zzz, then option zzz appended later', 'value="zzz"', ['a', 'b'], [['append zzz', (s) => { list(s).append(opt('zzz')); }]]);
  await run('v2 attr b, b removed, a new b appended', 'value="b"', ['a', 'b'], [['remove b', (s) => { s.querySelectorAll('ui-option')[1].remove(); }], ['append b', (s) => { list(s).append(opt('b')); }]]);
  await run('v2p same with a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['remove b', (s) => { s.querySelectorAll('ui-option')[1].remove(); }], ['append b', (s) => { list(s).append(opt('b')); }]]);
  await run('v3 attr b, n prepended, then b removed', 'value="b"', ['a', 'b'], [['prepend n', (s) => { list(s).prepend(opt('n')); }], ['remove b', (s) => { s.querySelector('ui-option[value=b]').remove(); }]]);
  await run('v4 written b, n prepended, then b removed', '', ['a', 'b'], [['write b', (s) => { s.value = 'b'; }], ['prepend n', (s) => { list(s).prepend(opt('n')); }], ['remove b', (s) => { s.querySelector('ui-option[value=b]').remove(); }]]);
  await run('v4c picked b, n prepended, then b removed', '', ['a', 'b'], [['pick b', (s) => { pick(s, 'b'); }], ['prepend n', (s) => { list(s).prepend(opt('n')); }], ['remove b', (s) => { s.querySelector('ui-option[value=b]').remove(); }]]);
  await run('v5 attr b, a disabled later, then b removed', 'value="b"', ['a', 'b', 'c'], [['disable a', (s) => { s.querySelector('ui-option').disabled = true; }], ['remove b', (s) => { s.querySelector('ui-option[value=b]').remove(); }]]);
  await run('v5w attr b, a disabled later, then nope written', 'value="b"', ['a', 'b', 'c'], [['disable a', (s) => { s.querySelector('ui-option').disabled = true; }], ['write nope', (s) => { s.value = 'nope'; }]]);
  await run('v6 attr b, n prepended, then nope written', 'value="b"', ['a', 'b'], [['prepend n', (s) => { list(s).prepend(opt('n')); }], ['write nope', (s) => { s.value = 'nope'; }]]);
  await run('v7 attr b, write nope, reset', 'value="b"', ['a', 'b'], [['write nope', (s) => { s.value = 'nope'; }], ['reset', () => { f.reset(); }]]);
  await run('v9 placeholder, attr b, write "" then reset', 'value="b" placeholder="Pick" required', ['a', 'b'], [['write ""', (s) => { s.value = ''; }], ['reset', () => { f.reset(); }], ['write nope', (s) => { s.value = 'nope'; }], ['append nope', (s) => { list(s).append(opt('nope')); }]]);
  await run('v10 no attr, default a, n prepended, a removed', '', ['a', 'b'], [['prepend n', (s) => { list(s).prepend(opt('n')); }], ['remove a', (s) => { s.querySelector('ui-option[value=a]').remove(); }]]);
  // same-task sequences
  await run('t1 attr c then write a, one task', 'value="b"', ['a', 'b', 'c'], [['attr c; write a', (s) => { s.setAttribute('value', 'c'); s.value = 'a'; return read(s); }]]);
  await run('t2 attr c then pick a, one task', 'value="b"', ['a', 'b', 'c'], [['attr c; pick a', (s) => { s.setAttribute('value', 'c'); pick(s, 'a'); return read(s); }]]);
  await run('t3 pick c, then attr b (the text it has)', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { pick(s, 'c'); }], ['attr b', (s) => { s.setAttribute('value', 'b'); return read(s); }]]);
  await run('t4 write a then attr c, one task', 'value="b"', ['a', 'b', 'c'], [['write a; attr c', (s) => { s.value = 'a'; s.setAttribute('value', 'c'); return read(s); }]]);
  await run('t5 pick c then attr a, one task', 'value="b"', ['a', 'b', 'c'], [['pick c; attr a', (s) => { pick(s, 'c'); s.setAttribute('value', 'a'); return read(s); }]]);
  await run('t6 pick c, then removeAttribute(value)', 'value="b"', ['a', 'b', 'c'], [['pick c', (s) => { pick(s, 'c'); }], ['removeAttribute', (s) => { s.removeAttribute('value'); return read(s); }]]);
  await run('t6p pick c, then removeAttribute(value), a placeholder', 'value="b" placeholder="Pick"', ['a', 'b', 'c'], [['pick c', (s) => { pick(s, 'c'); }], ['removeAttribute', (s) => { s.removeAttribute('value'); return read(s); }]]);
  await run('t7 defaultValue = c (property), then pick a, then defaultValue = c again', 'value="b"', ['a', 'b', 'c'], [['defaultValue c', (s) => { s.defaultValue = 'c'; return read(s) + ' attr ' + s.getAttribute('value'); }], ['pick a', (s) => { pick(s, 'a'); }], ['defaultValue c again', (s) => { s.defaultValue = 'c'; return read(s); }], ['defaultValue ""', (s) => { s.defaultValue = ''; return read(s) + ' has ' + s.hasAttribute('value'); }]]);
  await run('t8 attr zzz and an option zzz appended, one task', 'value="b"', ['a', 'b'], [['attr zzz; append zzz', (s) => { s.setAttribute('value', 'zzz'); list(s).append(opt('zzz')); return read(s); }]]);
  await run('t8r option zzz appended and then attr zzz, one task', 'value="b"', ['a', 'b'], [['append zzz; attr zzz', (s) => { list(s).append(opt('zzz')); s.setAttribute('value', 'zzz'); return read(s); }]]);
  await run('t9 required, placeholder: attr "" set, read in the same task', 'value="b" placeholder="Pick" required', ['a', 'b'], [['attr ""', (s) => { s.setAttribute('value', ''); return read(s) + ' checkValidity ' + s.checkValidity(); }], ['attr b', (s) => { s.setAttribute('value', 'b'); return read(s) + ' checkValidity ' + s.checkValidity(); }]]);
  await run('t9z required, placeholder: attr zzz set, read in the same task', 'value="b" placeholder="Pick" required', ['a', 'b'], [['attr zzz', (s) => { s.setAttribute('value', 'zzz'); return read(s) + ' checkValidity ' + s.checkValidity(); }]]);
  await run('t10 attr c set, read in the same task', 'value="b"', ['a', 'b', 'c'], [['attr c', (s) => { s.setAttribute('value', 'c'); return read(s); }]]);
  await run('t11 no options: attr b, then options a b c appended in one task', '', [], [['attr b; fill', (s) => { s.setAttribute('value', 'b'); list(s).append(opt('a'), opt('b'), opt('c')); return read(s); }]]);
  await run('t11b no options: attr b, a task later options', '', [], [['attr b', (s) => { s.setAttribute('value', 'b'); return read(s); }], ['fill', (s) => { list(s).append(opt('a'), opt('b'), opt('c')); return read(s); }]]);
  await run('t12 no options: write b, attr c, then options, one task', '', [], [['write b; attr c; fill', (s) => { s.value = 'b'; s.setAttribute('value', 'c'); list(s).append(opt('a'), opt('b'), opt('c')); return read(s); }]]);
  await run('t12r no options: attr c, write b, then options, one task', '', [], [['attr c; write b; fill', (s) => { s.setAttribute('value', 'c'); s.value = 'b'; list(s).append(opt('a'), opt('b'), opt('c')); return read(s); }]]);
  await run('t13 options appended and attr set to b in one task (first options)', '', [], [['fill; attr b', (s) => { list(s).append(opt('a'), opt('b'), opt('c')); s.setAttribute('value', 'b'); return read(s); }]]);
  await run('t14 write a, reset', 'value="b"', ['a', 'b', 'c'], [['write a', (s) => { s.value = 'a'; }], ['reset', (s) => { f.reset(); return read(s); }]]);
  await run('t15 attr c, then reset, one task; then pick a, attr c (same text)', 'value="b"', ['a', 'b', 'c'], [['attr c; reset', (s) => { s.setAttribute('value', 'c'); f.reset(); return read(s); }], ['pick a', (s) => { pick(s, 'a'); }], ['attr c', (s) => { s.setAttribute('value', 'c'); return read(s); }]]);
  await run('t16 attr changed twice in one task, b > c > b, after a pick of a', 'value="b"', ['a', 'b', 'c'], [['pick a', (s) => { pick(s, 'a'); }], ['attr c; attr b', (s) => { s.setAttribute('value', 'c'); s.setAttribute('value', 'b'); return read(s); }]]);
  await run('t17 attr changed while the select is out of the document', 'value="b"', ['a', 'b', 'c'], [['out; attr c; back', async (s) => { s.remove(); await wait(); s.setAttribute('value', 'c'); const v = JSON.stringify(s.value); f.append(s); return 'while out ' + v; }]]);
  await run('t18 attr c on a select whose chosen option is disabled', 'value="b"', ['a', 'b', 'c!'], [['attr c', (s) => { s.setAttribute('value', 'c'); return read(s); }]]);
  await run('t19 two changes: attr c then option c removed, one task', 'value="b"', ['a', 'b', 'c'], [['attr c; remove c', (s) => { s.setAttribute('value', 'c'); s.querySelector('ui-option[value=c]').remove(); return read(s); }]]);
  await run('t20 created by script, never connected: attr and options', '', [], [['detached', async () => { const d = document.createElement('ui-select'); d.innerHTML = '<div data-part="list"><ui-option value="a">A</ui-option><ui-option value="b">B</ui-option></div>'; const r = [d.value]; d.setAttribute('value', 'b'); r.push(d.value); d.value = 'a'; r.push(d.value); d.setAttribute('value', 'b'); r.push(d.value); d.setAttribute('value', 'a'); r.push(d.value); return r.join(','); }]]);
  return out;
};

const afterC = async () => {
  const wait = () => new Promise((r) => setTimeout(r, 60));
  const ids = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10'];
  const out = {};
  out['c0 readyState when the inline script ran, and what it read'] = `${window.rs} ${JSON.stringify(window.early)}`;
  out['c1 after load'] = ids.map((id) => `${id} ${window.read(id)}`).join(' | ');
  // after load the choice is made: an option before it, and one with the attribute's value, change nothing
  for (const id of ids) window.listOf(document.getElementById(id)).prepend(window.opt('m'));
  window.listOf(document.getElementById('l3')).append(window.opt('zzz'));
  await wait();
  out['c2 after load, then m prepended to each'] = ids.map((id) => `${id} ${window.read(id)}`).join(' | ');
  return out;
};
const afterA = async () => {
  const wait = () => new Promise((r) => setTimeout(r, 60));
  const ids = ['p1', 'p2', 'p3', 'p4', 'p5'];
  const out = {};
  out['a1 after load'] = ids.map((id) => `${id} ${window.read(id)}`).join(' | ');
  for (const id of ids) window.listOf(document.getElementById(id)).prepend(window.opt('m'));
  await wait();
  out['a2 then m prepended to each (the choice is made: nothing changes)'] = ids.map((id) => `${id} ${window.read(id)}`).join(' | ');
  document.getElementById('p3').querySelector('ui-option[value=a]').disabled = false;
  document.getElementById('p5').querySelector('ui-option[value=a]').remove();
  await wait();
  out['a3 then p3 a enabled, p5 a removed'] = ['p3', 'p5'].map((id) => `${id} ${window.read(id)}`).join(' | ');
  return out;
};

for (const name of names) {
  const browser = await engines[name].launch();
  for (const [which, bundle] of [['tip', `${base}/kit/dist/affine-ui.min.js`], ['996d689', `${base}/dist-996d689.js`], ['edd9d8e', `${base}/dist-edd9d8e.js`]]) {
    const page = await (await browser.newContext()).newPage();
    page.on('pageerror', (e) => console.log(`${name} | ${which} | pageerror: ${e.message}`));
    for (const [k, body] of Object.entries(olds)) await page.route(`${base}/dist-${k}.js`, (r) => r.fulfill({ contentType: 'text/javascript', body }));
    const pages = {
      'A bundle in head': [pageA(`<script src="${bundle}"></script>`, ''), afterA],
      'A bundle at the end of body': [pageA('', `<script src="${bundle}"></script>`), afterA],
      ...(which === 'tip' ? { 'A module in head': [pageA(`<script type="module" src="${base}/kit/components/index.js"></script>`, ''), afterA] } : {}),
      'B after load': [pageB(bundle), scenariosB],
      'C bundle at the end of body, then an inline script while loading': [pageC(bundle), afterC],
    };
    let i = 0;
    for (const [label, [body, fn]] of Object.entries(pages)) {
      const url = `${base}/probe-${which}-${++i}.html`;
      await page.route(url, (r) => r.fulfill({ contentType: 'text/html', body }));
      await page.goto(url);
      await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
      await page.waitForTimeout(150);
      const res = await page.evaluate(fn);
      for (const [k, v] of Object.entries(res)) console.log(`${name} | ${label} | ${k} | ${which}: ${v}`);
    }
  }
  await browser.close();
}
server.close();
