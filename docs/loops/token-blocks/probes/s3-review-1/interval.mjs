// Usage: node interval.mjs <worktree> [repeats] [floor-ms]
// With floor-ms, the settle of the hold-still loop also waits that long in real time (a what-if, not what check.mjs does).
// The hold-still loop of scripts/check.mjs (snapshot, settle, snapshot, at most three settles), run on its reach page against a case that
// never holds still: something changes the host's padding on a timer. Prints, per engine, case and kind of timer, how often the loop says "held"
// (a miss), the ticks that fired during each settle and how long a settle took.
import { createRequire } from 'node:module';
import { join } from 'node:path';
const tree = process.argv[2], repeats = Number(process.argv[3] ?? 10), floor = Number(process.argv[4] ?? 0);
if (!tree) { console.log('usage: node interval.mjs <worktree> [repeats]'); process.exit(2); }
const pw = createRequire(join(tree, 'package.json'))('playwright');
const { serve } = await import(join(tree, 'scripts/serve.mjs'));
const list = (await import(join(tree, 'kit/components/registry.ts'))).default;
const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
const picks = [['card', 'default'], ['button', 'default'], ['join', 'default'], ['input', 'default · focus-visible'], ['select', 'default · open']];
for (const name of ['chromium', 'firefox', 'webkit']) {
  const browser = await pw[name].launch();
  const context = await browser.newContext();
  await context.route(/^https:\/\/cdn\.jsdelivr\.net\//, (r) => r.fulfill({ contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><path d="M0,0H256V256H0Z"/></svg>' }));
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  const rp = await context.newPage();
  await rp.exposeFunction('drive', async (steps) => { for (const s of steps) if ('press' in s) await rp.keyboard.press(s.press); });
  await rp.route(`${base}/kit/test/browser.test.js`, (r) => r.fulfill({ contentType: 'text/javascript', body: `${list.map((m) => `import '/kit/components/${m.id}/${m.id}.define.js';`).join('\n')}\nwindow.reachReady = true;\n` }));
  await rp.goto(`${base}/kit/test/`);
  await rp.waitForFunction(() => window.reachReady);
  await rp.bringToFront();
  for (const [id, caseName] of picks) for (const kind of ['interval 0', 'interval 4', 'timeout chain 0', 'interval 50']) {
    const c = list.find((m) => m.id === id);
    const res = await rp.evaluate(async ({ c, caseName, kind, repeats, floor }) => {
      const paint = await import('/kit/test/cases.js'), icon = await import('/kit/components/icon/icon.js');
      icon.registerIcons(paint.standIns([c])); icon.setIconSource(null);
      const settle = async (host) => { await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled)); for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); };
      const k = paint.cases(c).find((x) => x.name === caseName);
      const out = { missed: 0, runs: [] };
      for (let i = 0; i < repeats; i++) {
        const host = document.createElement('div');
        host.className = 'scope'; host.style.fontSize = '17px';
        document.body.append(host);
        let pad = 0, ticks = 0, stop = false;
        const tick = () => { host.style.padding = `${++pad}px`; ticks++; };
        let iv;
        if (kind.startsWith('interval')) iv = setInterval(tick, Number(kind.split(' ')[1]));
        else { const again = () => { if (stop) return; tick(); setTimeout(again, 0); }; setTimeout(again, 0); }
        try {
          const wrap = document.createElement('div');
          host.append(wrap);
          wrap.innerHTML = k.html;
          await settle(host);
          const root = wrap.querySelector(k.root);
          for (const [a, v] of Object.entries(k.attrs)) root.setAttribute(a, v);
          await paint.apply(k, root, { drive: window.drive, host: wrap });
          let b = JSON.stringify(paint.snapshot(host)), held = false;
          const per = [];
          for (let n = 0; n < 3 && !held; n++) { const t = performance.now(), before = ticks; await settle(host); if (floor) await new Promise((r) => setTimeout(r, floor)); per.push(`${ticks - before} tick(s) in ${(performance.now() - t).toFixed(1)}ms`); const s = JSON.stringify(paint.snapshot(host)); held = s === b; b = s; }
          if (held) out.missed++;
          if (i < 2) out.runs.push(`${held ? 'HELD (missed)' : 'not held (caught)'}: ${per.join(', ')}`);
        } finally { stop = true; clearInterval(iv); host.remove(); document.querySelectorAll('span[data-paint]').forEach((s) => s.remove()); }
      }
      return out;
    }, { c: { id: c.id, tag: c.tag, props: c.props, example: c.example }, caseName, kind, repeats, floor });
    console.log(`${name}  ${c.tag} · ${caseName}  ${kind}: missed ${res.missed} of ${repeats}   first runs: ${res.runs.join(' || ')}`);
  }
  await browser.close();
}
server.close();
