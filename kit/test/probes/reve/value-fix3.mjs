// Value scenarios the suite does not cover. Prints one line per scenario per engine. No pointer input.
const WT = '/Users/kimba/Projects/affine-ui/.claude/worktrees/no-native-select-fix3';
const { serve } = await import(`${WT}/scripts/serve.mjs`);
const pw = await import('/Users/kimba/Projects/affine-ui/node_modules/playwright/index.js');
const engines = pw.default ?? pw;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/tokens/tokens.css"><link rel="stylesheet" href="/kit/kit.css">
<body style="margin:0;font-size:14px"><form id="f"></form><script type="module" src="/kit/components/index.js"></script>`;
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit'];
for (const name of names) {
  const browser = await engines[name].launch();
  const page = await (await browser.newContext()).newPage();
  page.on('pageerror', (e) => console.log(`${name} pageerror: ${e.message}`));
  await page.route(`${base}/probe.html`, (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto(`${base}/probe.html`);
  await page.waitForFunction(() => customElements.get('ui-select') && customElements.get('ui-option'));
  const res = await page.evaluate(async () => {
    const f = document.getElementById('f'), wait = () => new Promise((r) => setTimeout(r, 60));
    let n = 0;
    const make = async (attrs, opts) => { const id = `s${++n}`; f.insertAdjacentHTML('beforeend', `<ui-select id="${id}" name="${id}" aria-label="${id}" ${attrs}><div data-part="list">${opts.map((o) => `<ui-option value="${o.replace('!', '')}"${o.endsWith('!') ? ' disabled' : ''}>${o.toUpperCase()}</ui-option>`).join('')}</div></ui-select>`); await wait(); return document.getElementById(id); };
    const read = (s) => `${JSON.stringify(s.value)}/${JSON.stringify(s.querySelector(':scope > [data-part=value]').textContent)}/${JSON.stringify(new FormData(f).get(s.id))}${s.validity.valueMissing ? '/missing' : ''}`;
    const opt = (v) => Object.assign(document.createElement('ui-option'), { value: v, textContent: v.toUpperCase() });
    const list = (s) => s.querySelector('[data-part=list]');
    const out = {};
    const run = async (label, attrs, opts, steps) => { const s = await make(attrs, opts); const seen = [`start ${read(s)}`]; for (const [what, fn] of steps) { await fn(s); await wait(); seen.push(`${what} ${read(s)}`); } out[label] = seen.join(' | '); };
    await run('1 attr zzz, then option zzz appended later', 'value="zzz"', ['a', 'b'], [['append zzz', (s) => list(s).append(opt('zzz'))]]);
    await run('2 attr b, b removed, a new b appended', 'value="b"', ['a', 'b'], [['remove b', (s) => s.querySelectorAll('ui-option')[1].remove()], ['append b', (s) => list(s).append(opt('b'))]]);
    await run('2p same with a placeholder', 'value="b" placeholder="Pick"', ['a', 'b'], [['remove b', (s) => s.querySelectorAll('ui-option')[1].remove()], ['append b', (s) => list(s).append(opt('b'))]]);
    await run('3 attr b, n prepended, then b removed (manifest: the first enabled option)', 'value="b"', ['a', 'b'], [['prepend n', (s) => list(s).prepend(opt('n'))], ['remove b', (s) => s.querySelector('ui-option[value=b]').remove()]]);
    await run('4 written b, n prepended, then b removed (manifest: the first enabled option)', '', ['a', 'b'], [['write b', (s) => { s.value = 'b'; }], ['prepend n', (s) => list(s).prepend(opt('n'))], ['remove b', (s) => s.querySelector('ui-option[value=b]').remove()]]);
    await run('4c picked b by click, n prepended, then b removed', '', ['a', 'b'], [['pick b', (s) => { s.open = true; s.querySelector('ui-option[value=b]').click(); }], ['prepend n', (s) => list(s).prepend(opt('n'))], ['remove b', (s) => s.querySelector('ui-option[value=b]').remove()]]);
    await run('5 attr b, a disabled later, then b removed (manifest: the first ENABLED option, c)', 'value="b"', ['a', 'b', 'c'], [['disable a', (s) => { s.querySelector('ui-option').disabled = true; }], ['remove b', (s) => s.querySelector('ui-option[value=b]').remove()]]);
    await run('5w attr b, a disabled later, then nope written', 'value="b"', ['a', 'b', 'c'], [['disable a', (s) => { s.querySelector('ui-option').disabled = true; }], ['write nope', (s) => { s.value = 'nope'; }]]);
    await run('6 attr b, n prepended, then nope written (manifest: the first enabled option)', 'value="b"', ['a', 'b'], [['prepend n', (s) => list(s).prepend(opt('n'))], ['write nope', (s) => { s.value = 'nope'; }]]);
    await run('7 attr b, write nope, reset', 'value="b"', ['a', 'b'], [['write nope', (s) => { s.value = 'nope'; }], ['reset', () => f.reset()]]);
    await run('8 two options with the same value: which is selected', 'value="b"', ['a', 'b', 'b'], [['states', (s) => { out['8 states'] = [...s.querySelectorAll('ui-option')].map((o) => o.matches(':state(selected)')).join(','); }]]);
    await run('9 placeholder, attr b, write "" then reset', 'value="b" placeholder="Pick" required', ['a', 'b'], [['write ""', (s) => { s.value = ''; }], ['reset', () => f.reset()], ['write nope', (s) => { s.value = 'nope'; }], ['append nope', (s) => list(s).append(opt('nope'))]]);
    await run('10 no attr, default a, n prepended, a removed', '', ['a', 'b'], [['prepend n', (s) => list(s).prepend(opt('n'))], ['remove a', (s) => s.querySelector('ui-option[value=a]').remove()]]);
    // Native select for reference: selected attribute on b.
    f.insertAdjacentHTML('beforeend', '<select id="nat" name="nat"><option value="a">A</option><option value="b" selected>B</option></select>');
    const nat = document.getElementById('nat'); const nseen = [nat.value];
    nat.prepend(new Option('N', 'n')); nseen.push('prepend n ' + nat.value);
    nat.querySelector('option[value=b]').remove(); nseen.push('remove b ' + nat.value);
    out['native select: b selected, n prepended, b removed'] = nseen.join(' | ');
    f.insertAdjacentHTML('beforeend', '<select id="nat2" name="nat2"><option value="a">A</option><option value="b" selected>B</option><option value="c">C</option></select>');
    const nat2 = document.getElementById('nat2'); nat2.options[0].disabled = true; nat2.options[1].remove();
    out['native select: b selected, a disabled, b removed'] = nat2.value;
    return out;
  });
  for (const [k, v] of Object.entries(res)) console.log(`${name} | ${k}: ${v}`);
  await browser.close();
}
server.close();
