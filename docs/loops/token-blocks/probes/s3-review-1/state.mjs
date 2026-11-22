// Usage: node state.mjs <worktree>
// On a page set up as scripts/check.mjs sets up its reach page, for every case of every component with properties, in each engine:
//   A. is the case's state still there AFTER the hold-still settles (check.mjs tests the claim once, inside apply, before them)?
//      Stricter than cases.js's claims: focus must be inside the case's root (or be the root), the option's list must be open.
//   B. per listed name: the cases whose snapshot it changes when set inline, and whether any change is on an element that is rendered
//      (has a client rect) or all of them are on elements that draw nothing (display: none, a closed popover).
import { createRequire } from 'node:module';
import { join } from 'node:path';
const tree = process.argv[2];
if (!tree) { console.log('usage: node state.mjs <worktree>'); process.exit(2); }
const pw = createRequire(join(tree, 'package.json'))('playwright');
const { serve } = await import(join(tree, 'scripts/serve.mjs'));
const list = (await import(join(tree, 'kit/components/registry.ts'))).default;
const src = (await import('node:fs')).readFileSync(join(tree, 'scripts/check.mjs'), 'utf8');
const line = src.split('\n').find((l) => l.startsWith('const sentinel'));
const sentinel = new Function('return ' + line.slice(line.indexOf('(n) =>')).replace(/;\s*$/, ''))();
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
for (const name of ['chromium', 'firefox', 'webkit']) {
  const browser = await pw[name].launch();
  const context = await browser.newContext();
  await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M0,0H256V256H0Z"/></svg>' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  const rp = await context.newPage();
  const errors = [];
  rp.on('pageerror', (e) => errors.push(e.message));
  await rp.exposeFunction('drive', async (steps) => { for (const s of steps) { if ('press' in s) await rp.keyboard.press(s.press); else if ('type' in s) await rp.keyboard.type(s.type); } });
  await rp.route(`${base}/kit/test/browser.test.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.reachReady = true;\n` }));
  await rp.goto(`${base}/kit/test/`);
  await rp.waitForFunction(() => window.reachReady);
  await rp.bringToFront();
  const lost = [], unrendered = [], stats = { cases: 0, stateCases: 0 };
  for (const c of list.filter((m) => m.properties?.length)) {
    const res = await rp.evaluate(async (c) => {
      const paint = await import('/kit/test/cases.js'), icon = await import('/kit/components/icon/icon.js');
      icon.registerIcons(paint.standIns([c])); icon.setIconSource(null);
      const settle = async (host) => { await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); };
      const strict = (k, root, host) => {
        const sel = root.closest('ui-select') ?? root, listOpen = () => !!sel.querySelector('[data-part="list"]:popover-open');
        const a = document.activeElement;
        switch (k.state) {
          case 'pressed': return root.matches('[aria-pressed="true"]');
          case 'user-invalid': return root.matches(':state(user-invalid)');
          case 'invalid': return root.matches(':state(invalid)');
          case 'open': return sel.matches(':state(open)') && listOpen();
          case 'active': return root.matches(':state(active)') && listOpen();
          case 'selected': return root.matches(':state(selected)') && listOpen();
          case 'focus-visible': return !!a && a !== document.body && host.contains(a) && (a === root || root.contains(a)) && a.matches(':focus-visible');
          default: return k.id === 'option' ? listOpen() : true;
        }
      };
      const out = { lost: [], names: {}, cases: 0, stateCases: 0 };
      for (const p of c.names) out.names[p.name] = { rendered: [], unrenderedOnly: [] };
      for (const k of paint.cases(c)) {
        out.cases++;
        const host = document.createElement('div');
        host.className = 'scope'; host.style.fontSize = '17px';
        document.body.append(host);
        try {
          const wrap = document.createElement('div');
          host.append(wrap);
          wrap.innerHTML = k.html;
          await settle(host);
          const root = wrap.querySelector(k.root);
          for (const [a, v] of Object.entries(k.attrs)) root.setAttribute(a, v);
          try { await paint.apply(k, root, { drive: window.drive, host: wrap }); } catch (e) { out.lost.push(`${k.name}: driver threw: ${e.message}`); continue; }
          if (k.state || k.id === 'option') out.stateCases++;
          const atApply = strict(k, root, host);
          let b = JSON.stringify(paint.snapshot(host)), held = false, settles = 0;
          for (let n = 0; n < 3 && !held; n++) { await settle(host); settles++; const s = JSON.stringify(paint.snapshot(host)); held = s === b; b = s; }
          const atMeasure = strict(k, root, host);
          if (!atApply || !atMeasure) out.lost.push(`${k.name}: strict state after apply ${atApply}, after ${settles} settle(s) ${atMeasure}; active element <${document.activeElement?.localName}${document.activeElement?.dataset?.part ? ` data-part=${document.activeElement.dataset.part}` : ''}>`);
          const baseSnap = paint.snapshot(host), els = [...host.querySelectorAll('*')];
          for (const p of c.names) {
            root.style.setProperty(p.name, p.value);
            const s = paint.snapshot(host);
            root.style.removeProperty(p.name);
            let any = false, seen = false;
            s.items.forEach((it, i) => {
              const o = baseSnap.items[i];
              if (JSON.stringify(it) === JSON.stringify(o)) return;
              any = true;
              if (els[i].getClientRects().length && getComputedStyle(els[i]).visibility !== 'hidden') seen = true;
            });
            if (any) out.names[p.name][seen ? 'rendered' : 'unrenderedOnly'].push(k.name);
          }
        } finally { host.remove(); document.querySelectorAll('span[data-paint]').forEach((s) => s.remove()); }
      }
      return out;
    }, { id: c.id, tag: c.tag, props: c.props, example: c.example, names: c.properties.map((p) => ({ name: p.name, value: sentinel(p.name) })) });
    stats.cases += res.cases; stats.stateCases += res.stateCases;
    for (const l of res.lost) lost.push(`${c.tag} · ${l}`);
    for (const [n, v] of Object.entries(res.names)) {
      if (!v.rendered.length && v.unrenderedOnly.length) unrendered.push(`${n}: changes only elements that draw nothing, in ${v.unrenderedOnly.length} case(s), e.g. "${v.unrenderedOnly[0]}"`);
      if (!v.rendered.length && !v.unrenderedOnly.length) unrendered.push(`${n}: changes nothing in any case`);
    }
  }
  console.log(`${name}: ${stats.cases} cases, ${stats.stateCases} in a state; page errors: ${errors.length ? errors.join(' | ') : 'none'}`);
  console.log(`  A. state not strictly there after apply or at measuring time: ${lost.length}`);
  for (const l of lost) console.log(`     ${l}`);
  console.log(`  B. names with no change on a rendered element: ${unrendered.length}`);
  for (const l of unrendered) console.log(`     ${l}`);
  await browser.close();
}
server.close();
