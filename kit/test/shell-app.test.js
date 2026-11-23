// Tests of the App Shell, <shell-app> and its private <shell-app-sidebar> (kit/shells/app), measured at F = 10, 14 and 22.
// A test loads its own CSS: kit/test/index.html links components only.
import '../shells/app/app.define.js';
import { eq, test, mount, pageSheets } from './harness.js';

for (const href of ['../shells/app/components/sidebar/sidebar.css', '../shells/app/app.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const near = (a, b, what) => { if (Math.abs(a - b) > 0.01) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** A token's length at an element's scope, as the browser computes it. */
const token = (el, name) => { const p = el.appendChild(document.createElement('i')); p.style.cssText = `position:absolute;width:var(${name})`; const w = p.getBoundingClientRect().width; p.remove(); return w; };
const shellAt = (size, sidebar = true, extra = '') => mount(`<div class="scope" style="font-size:${size}px"><shell-app style="--shell-app-min-height:auto;${extra}">${sidebar ? '<shell-app-sidebar><div data-part="head"><div style="width:120px;height:20px"></div></div><nav data-part="body"><div style="height:30px"></div></nav><div data-part="foot"><div style="height:20px"></div></div></shell-app-sidebar>' : ''}<main><div>One</div><div>Two</div><div>Three</div></main></shell-app></div>`);

for (const size of [10, 14, 22]) {
  await test(`shell-app at F ${size}: the regions touch, the parts and main's children are one token from their edges`, async () => {
    const scope = await shellAt(size), shell = scope.firstElementChild;
    const side = shell.querySelector('shell-app-sidebar'), main = shell.querySelector('main');
    const rp = token(shell, '--region-padding'), pm = token(shell, '--page-margin');
    if (!(rp > 0 && pm > 0)) throw new Error('a token measured 0');
    const s = side.getBoundingClientRect(), m = main.getBoundingClientRect();
    near(s.right, m.left, 'the sidebar touches main');
    const [head, body, foot] = ['head', 'body', 'foot'].map((p) => side.querySelector(`[data-part="${p}"]`).getBoundingClientRect());
    near(head.left - s.left, rp, 'head from the start edge');
    near(head.top - s.top, rp, 'head from the top');
    near(s.right - head.right, rp, 'head from the end edge, border included');
    near(body.top - head.bottom, rp, 'head to body');
    near(foot.top - body.bottom, rp, 'body to foot');
    near(s.bottom - foot.bottom, rp, 'foot from the bottom');
    const kids = [...main.children].map((c) => c.getBoundingClientRect());
    near(kids[0].left - m.left, pm, 'a child from main\'s start edge');
    near(kids[0].top - m.top, pm, 'a child from main\'s top');
    near(m.right - kids[0].right, pm, 'a child from main\'s end edge');
    near(kids[1].top - kids[0].bottom, pm, 'first to second child');
    near(kids[2].top - kids[1].bottom, pm, 'second to third child');
    near(m.bottom - kids[2].bottom, pm, 'the last child from main\'s bottom');
  });
}

await test('shell-app: the sidebar is as wide as its content plus padding, and its width property sets it', async () => {
  const scope = await shellAt(14), shell = scope.firstElementChild, side = shell.querySelector('shell-app-sidebar');
  near(side.getBoundingClientRect().width, 120 + 2 * token(shell, '--region-padding'), 'content plus both paddings');
  shell.style.setProperty('--shell-app-sidebar-width', '200px');
  eq(side.getBoundingClientRect().width, 200, 'the property on an ancestor');
  scope.style.setProperty('--shell-app-sidebar-width', '250px');
  shell.style.removeProperty('--shell-app-sidebar-width');
  eq(side.getBoundingClientRect().width, 250, 'the property set higher up');
});

await test('shell-app: with no sidebar main fills the shell', async () => {
  const scope = await shellAt(14, false), shell = scope.firstElementChild, main = shell.querySelector('main');
  const s = shell.getBoundingClientRect(), m = main.getBoundingClientRect();
  eq([m.left, m.width], [s.left, s.width], 'main spans the shell');
});

await test('shell-app: the sidebar is sticky: after a scroll of twice the frame it is still at the top', async () => {
  const stage = await mount(`<iframe style="width:600px;height:400px;border:0" srcdoc="${`<!doctype html><html><head>${pageSheets()}<style>body{margin:0}</style></head><body><shell-app><shell-app-sidebar><div data-part="head">Head</div><nav data-part="body">Body</nav></shell-app-sidebar><main><div style="height:3000px">Tall</div></main></shell-app></body></html>`.replaceAll('"', '&quot;')}"></iframe>`);
  await new Promise((resolve) => { if (stage.contentDocument?.readyState === 'complete' && stage.contentDocument.querySelector('shell-app')) resolve(); else stage.onload = resolve; });
  const win = stage.contentWindow, side = stage.contentDocument.querySelector('shell-app-sidebar');
  eq(win.innerHeight, 400, 'the frame is 400 tall');
  win.scrollTo(0, 800);
  await new Promise((r) => win.requestAnimationFrame(() => r()));
  eq([win.scrollY, side.getBoundingClientRect().top], [800, 0], 'scrolled twice the frame, the sidebar is at the top');
  eq(side.getBoundingClientRect().height <= 400, true, 'at most the frame tall');
});
