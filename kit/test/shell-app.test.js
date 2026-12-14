// Tests of the App Shell, <shell-app> and its private <shell-app-sidebar> (kit/shells/app), measured at F = 10, 14 and 22: the regions, the docked sidebar and the rail, the header, the tier, the narrow page.
// A test loads its own CSS: kit/test/index.html links components only.
import '../shells/app/app.define.js';
import { eq, test, mount, pageSheets } from './harness.js';
import { settled } from '../core/signals.js';

for (const href of ['../shells/app/components/sidebar/sidebar.css', '../shells/app/app.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const near = (a, b, what) => { if (Math.abs(a - b) > 0.01) throw new Error(`${what}: expected ${b}, got ${a}`); };
/** An element's content box: the body's own box reaches past its content, so its parts are measured by what it holds. */
const content = (el) => { const r = el.getBoundingClientRect(), c = getComputedStyle(el), p = (n) => parseFloat(c[n]); return { left: r.left + p('paddingLeft'), right: r.right - p('paddingRight'), top: r.top + p('paddingTop'), bottom: r.bottom - p('paddingBottom') }; };
/** A token's length at an element's scope, as the browser computes it. */
const token = (el, name) => { const p = el.appendChild(document.createElement('i')); p.style.cssText = `position:absolute;width:var(${name})`; const w = p.getBoundingClientRect().width; p.remove(); return w; };
/** A shell 2000px wide, wider than the dock width at every size tested (1460 at F = 22), so the sidebar is docked unless a test sets a width. */
const shellAt = (size, sidebar = true, extra = '', width = 2000) => mount(`<div class="scope" style="font-size:${size}px"><shell-app style="--shell-app-min-height:auto;width:${width}px;${extra}">${sidebar ? '<shell-app-sidebar><div data-part="head"><div style="width:120px;height:20px"></div></div><nav data-part="body"><div style="height:30px"></div></nav><div data-part="foot"><div style="height:20px"></div></div></shell-app-sidebar>' : ''}<main><div>One</div><div>Two</div><div>Three</div></main></shell-app></div>`);

for (const size of [10, 14, 22]) {
  await test(`shell-app at F ${size}: the regions touch, the parts and main's children are one token from their edges`, async () => {
    const scope = await shellAt(size), shell = scope.firstElementChild;
    const side = shell.querySelector('shell-app-sidebar'), main = shell.querySelector('main');
    const rp = token(shell, '--levels-region-padding'), pm = token(shell, '--page-margin');
    if (!(rp > 0 && pm > 0)) throw new Error('a token measured 0');
    const s = side.getBoundingClientRect(), m = main.getBoundingClientRect();
    near(s.right, m.left, 'the sidebar touches main');
    const [head, body, foot] = ['head', 'body', 'foot'].map((p) => content(side.querySelector(`[data-part="${p}"]`)));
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

for (const size of [10, 14, 22]) {
  await test(`shell-app at F ${size}: the sidebar is as tall as a taller main, its body fills, its foot stays one padding from the bottom`, async () => {
    const scope = await shellAt(size), shell = scope.firstElementChild, side = shell.querySelector('shell-app-sidebar');
    shell.querySelector('main').append(Object.assign(document.createElement('div'), { style: 'height:300px' }));
    const rp = token(shell, '--levels-region-padding'), s = side.getBoundingClientRect();
    near(s.height, shell.getBoundingClientRect().height, 'the sidebar is the shell\'s height');
    const body = side.querySelector('[data-part="body"]'), foot = content(side.querySelector('[data-part="foot"]'));
    near(s.bottom - foot.bottom, rp, 'foot from the bottom');
    if (!(content(body).bottom - content(body).top > 100)) throw new Error('the body did not take the space left');
  });
  await test(`shell-app at F ${size}: a control filling the body sits at least 4px inside its scroll box on every side`, async () => {
    const scope = await shellAt(size), side = scope.firstElementChild.querySelector('shell-app-sidebar'), body = side.querySelector('[data-part="body"]');
    body.replaceChildren(Object.assign(document.createElement('ui-button'), { style: 'display:flex;width:100%;height:100%', textContent: 'Edge' }));
    scope.firstElementChild.querySelector('main').append(Object.assign(document.createElement('div'), { style: 'height:300px' }));
    await settled();
    const b = body.getBoundingClientRect(), c = body.firstElementChild.getBoundingClientRect();
    for (const [n, v] of [['start', c.left - b.left], ['end', b.right - c.right], ['top', c.top - b.top], ['bottom', b.bottom - c.bottom]]) if (!(v >= 4)) throw new Error(`${n}: ${v}px inside the scroll box, less than a focus ring`);
  });
}

await test('shell-app: with no sidebar main spans the shell width', async () => {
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
  eq(side.getBoundingClientRect().height, 400, 'the sidebar is the frame\'s height');
});

await test('shell-app: a body taller than the frame: the sidebar is the frame tall, the body scrolls, the foot stays in view', async () => {
  const stage = await mount(`<iframe style="width:600px;height:400px;border:0" srcdoc="${`<!doctype html><html><head>${pageSheets()}<style>body{margin:0}</style></head><body><shell-app><shell-app-sidebar><div data-part="head">Head</div><nav data-part="body"><div style="height:1500px">Long</div></nav><div data-part="foot">Foot</div></shell-app-sidebar><main><div style="height:3000px">Tall</div></main></shell-app></body></html>`.replaceAll('"', '&quot;')}"></iframe>`);
  await new Promise((resolve) => { if (stage.contentDocument?.readyState === 'complete' && stage.contentDocument.querySelector('shell-app')) resolve(); else stage.onload = resolve; });
  const win = stage.contentWindow, doc = stage.contentDocument, side = doc.querySelector('shell-app-sidebar'), body = side.querySelector('[data-part="body"]'), foot = side.querySelector('[data-part="foot"]');
  // The frame is laid out before the scroll (WebKit on Linux, loaded, reads 0 for a while after the load event: L-397): the line below then says what the scroll did.
  for (let n = 0; n < 120 && side.getBoundingClientRect().height !== 400; n++) await new Promise((r) => setTimeout(r, 25));
  eq(side.getBoundingClientRect().height, 400, 'the sidebar is the frame\'s height before a scroll');
  win.scrollTo(0, 1600);
  await new Promise((r) => win.requestAnimationFrame(() => r()));
  eq(side.getBoundingClientRect().height, 400, 'the sidebar is the frame\'s height after a scroll');
  eq(body.scrollHeight > body.clientHeight, true, 'the body overflows');
  body.scrollTop = 200;
  eq(body.scrollTop, 200, 'the body scrolls');
  const f = foot.getBoundingClientRect(), s = side.getBoundingClientRect();
  eq([f.top >= s.top, f.bottom <= s.bottom, f.bottom <= 400], [true, true, true], 'the foot is inside the sidebar and the frame');
});

// The lengths, each a line in F, worked out by hand: docked 16F + 16, rail 8F - 42 (H + 2S), header 6F - 34 (H + S), dock width 68F - 36 at the product tier.
const lines = { 10: { dock: 176, rail: 38, header: 26, bp: 644 }, 14: { dock: 240, rail: 70, header: 50, bp: 916 }, 22: { dock: 368, rail: 134, header: 98, bp: 1460 } };
const sidebarWidth = async (shell, width) => { shell.style.width = `${width}px`; await settled(); return shell.querySelector('shell-app-sidebar').getBoundingClientRect().width; };

for (const size of [10, 14, 22]) {
  const l = lines[size];
  await test(`shell-app at F ${size}: docked (${l.dock}px) at the dock width + 1px, the rail (${l.rail}px) at the dock width (${l.bp}px) and 1px below`, async () => {
    const scope = await shellAt(size, true, '', l.bp + 1), shell = scope.firstElementChild;
    near(token(shell, '--layout-dock-width'), l.bp, 'the dock width token is 68F - 36');
    near(await sidebarWidth(shell, l.bp + 1), l.dock, 'at the dock width + 1px the sidebar is docked, 16F + 16');
    near(await sidebarWidth(shell, l.bp), l.rail, 'at the dock width the sidebar is the rail, 8F - 42');
    near(await sidebarWidth(shell, l.bp - 1), l.rail, '1px below the dock width the sidebar is the rail');
    near(shell.querySelector('main').getBoundingClientRect().left - shell.getBoundingClientRect().left, l.rail, 'main starts where the rail ends');
  });
  await test(`shell-app at F ${size}: a header is at least 6F - 34 (${l.header}px) tall, over main and beside the sidebar, with a line under it`, async () => {
    const scope = await shellAt(size), shell = scope.firstElementChild, main = shell.querySelector('main'), side = shell.querySelector('shell-app-sidebar');
    const header = shell.insertBefore(Object.assign(document.createElement('header'), { innerHTML: '<strong>Title</strong>' }), main);
    await settled();
    const h = header.getBoundingClientRect(), m = main.getBoundingClientRect(), s = side.getBoundingClientRect();
    near(h.height, l.header, 'a one-line header is the header height');
    near(h.left, s.right, 'the header starts at the sidebar');
    near(m.top, h.bottom, 'main starts under the header');
    near(s.top, h.top, 'the sidebar runs from the top, beside the header');
    eq(getComputedStyle(header).borderBottomStyle, 'solid', 'a line under the header');
    header.querySelector('strong').style.cssText = 'display:block;height:300px';
    near(header.getBoundingClientRect().height, 300 + parseFloat(getComputedStyle(header).borderBottomWidth), 'a taller header grows with its content, its line under it');
  });
  await test(`shell-app at F ${size}: data-rail="hide" is shown docked, and in the rail hidden visually with its text still in the name`, async () => {
    const scope = await shellAt(size, true, '', l.bp + 1), shell = scope.firstElementChild, nav = shell.querySelector('nav');
    nav.innerHTML = '<a href="#x" id="go"><i style="display:inline-block;width:1em;height:1em"></i><span data-rail="hide">Reports</span></a>';
    await settled();
    const label = nav.querySelector('[data-rail="hide"]'), go = nav.querySelector('#go');
    const seen = () => { const c = getComputedStyle(label), r = label.getBoundingClientRect(); return { w: r.width, clip: c.clipPath, pos: c.position }; };
    const docked = seen();
    if (!(docked.w > 10) || docked.clip !== 'none' || docked.pos !== 'static') throw new Error(`docked: the label is not shown: ${JSON.stringify(docked)}`);
    await sidebarWidth(shell, l.bp);
    const rail = seen();
    if (!(rail.w <= 1) || rail.clip === 'none' || rail.pos !== 'absolute') throw new Error(`rail: the label is not hidden: ${JSON.stringify(rail)}`);
    // What keeps it in the accessible name: still rendered (not display: none, not visibility: hidden), not aria-hidden, its text in the link. The browser's accessibility tree is not read here: a test page has no CDP.
    const c = getComputedStyle(label);
    eq([c.display !== 'none', c.visibility, label.closest('[aria-hidden="true"]'), go.textContent.trim(), label.getClientRects().length > 0], [true, 'visible', null, 'Reports', true], 'in the rail the label is rendered, not hidden from the tree, and in the link text');
    await sidebarWidth(shell, l.bp + 1);
    eq(seen().pos, 'static', 'docked again, it is shown again');
  });
}

for (const size of [10, 14, 22]) {
  const l = lines[size];
  await test(`shell-app at F ${size}: in the rail data-rail="remove" takes a control out of the page (no box, no focus) and "hide" keeps it, docked both show`, async () => {
    const scope = await shellAt(size, true, '', l.bp + 1), shell = scope.firstElementChild, nav = shell.querySelector('nav');
    nav.innerHTML = '<label id="k" data-rail="hide">Keep <input id="ki"></label><label id="r" data-rail="remove">Drop <input id="ri"></label>';
    await settled();
    const ki = nav.querySelector('#ki'), ri = nav.querySelector('#ri'), k = nav.querySelector('#k'), r = nav.querySelector('#r');
    const focusable = (el) => { el.focus(); const on = document.activeElement === el; el.blur(); return on; };
    eq([focusable(ki), focusable(ri), r.getClientRects().length > 0], [true, true, true], 'docked, both are shown and focusable');
    await sidebarWidth(shell, l.bp);
    eq([getComputedStyle(r).display, ri.getClientRects().length, focusable(ri)], ['none', 0, false], 'in the rail the removed control has no box and takes no focus');
    const c = getComputedStyle(k);
    eq([c.display !== 'none', c.visibility, k.closest('[aria-hidden="true"]'), focusable(ki), k.textContent.trim()], [true, 'visible', null, true, 'Keep'], 'in the rail the hidden control keeps its focus and its name');
    await sidebarWidth(shell, l.bp + 1);
    eq(getComputedStyle(r).display !== 'none', true, 'docked again, the removed control is shown again');
  });
}

await test('shell-app in a content tier at F 14: the dock width follows the tier\'s page margin (272 + 704 + 2 x 57 = 1090, not 68F - 36 = 1052)', async () => {
  const scope = await mount('<div class="scope" style="font-size:14px"><div class="scope tier-content"><shell-app style="--shell-app-min-height:auto;width:1091px"><shell-app-sidebar><nav data-part="body">x</nav></shell-app-sidebar><main><div>One</div></main></shell-app></div></div>');
  const shell = scope.querySelector('shell-app');
  near(token(shell, '--page-margin'), 57, 'the content tier\'s page margin is 1.5 H at 16px text');
  near(await sidebarWidth(shell, 1091), 272, 'at 1091px the sidebar is docked, 16F + 16 at F 16');
  near(await sidebarWidth(shell, 1090), 86, 'at 1090px it is the rail, 8F - 42 at F 16');
  near(await sidebarWidth(shell, 1053), 86, 'at 1053px, above the product line 68F - 36, it is still the rail');
});

await test('shell-app: in the rail, sixty hidden labels in a long nav scroll with the body and add no height to the page', async () => {
  const rows = Array.from({ length: 60 }, (_, i) => `<a href="#r${i}" style="display:block;height:30px"><span data-rail="hide">Row ${i}</span></a>`).join('');
  const stage = await mount(`<iframe style="width:600px;height:400px;border:0" srcdoc="${`<!doctype html><html><head>${pageSheets()}<style>body{margin:0}</style></head><body><shell-app><shell-app-sidebar><div data-part="head">H</div><nav data-part="body">${rows}</nav></shell-app-sidebar><main><div>Short</div></main></shell-app></body></html>`.replaceAll('"', '&quot;')}"></iframe>`);
  await new Promise((resolve) => { if (stage.contentDocument?.readyState === 'complete' && stage.contentDocument.querySelector('shell-app')) resolve(); else stage.onload = resolve; });
  const win = stage.contentWindow, doc = stage.contentDocument, label = doc.querySelector('[data-rail="hide"]');
  await new Promise((r) => win.requestAnimationFrame(() => r()));
  eq(getComputedStyle(label).position, 'absolute', 'the frame is the rail and the labels are hidden');
  eq([doc.documentElement.scrollHeight, doc.documentElement.scrollWidth], [400, 600], 'the page is the frame\'s size');
});

await test('shell-app: a child wider than main does not widen main: main is the shell less the sidebar, with or without a sidebar', async () => {
  for (const sidebar of [true, false]) {
    const scope = await shellAt(14, sidebar, '', 600), shell = scope.firstElementChild, main = shell.querySelector('main');
    main.append(Object.assign(document.createElement('div'), { style: 'width:3000px;height:10px' }));
    await settled();
    const side = sidebar ? 70 : 0;
    near(main.getBoundingClientRect().width, 600 - side, `main's width ${sidebar ? 'beside the rail' : 'alone'}`);
  }
});

await test('shell-app: demo/shell.html at 380px and 22px text is the rail and does not scroll sideways', async () => {
  const stage = await mount(`<iframe style="width:380px;height:600px;border:0" src="${new URL('../../demo/shell.html', import.meta.url).href}"></iframe>`);
  await new Promise((resolve) => { if (stage.contentDocument?.readyState === 'complete' && stage.contentDocument.querySelector('shell-app')) resolve(); else stage.onload = resolve; });
  const doc = stage.contentDocument, win = stage.contentWindow;
  doc.documentElement.style.fontSize = '22px';
  await win.customElements.whenDefined('shell-app');
  await new Promise((r) => win.requestAnimationFrame(() => win.requestAnimationFrame(() => r())));
  eq(win.innerWidth, 380, 'the frame is 380 wide');
  near(doc.querySelector('shell-app-sidebar').getBoundingClientRect().width, 134, 'the sidebar is the rail, 8F - 42 at F 22');
  const over = [...doc.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > 380.5 && !e.closest('[data-rail="hide"]')).map((e) => e.localName + (e.getAttribute('data-part') ? `[${e.getAttribute('data-part')}]` : ''));
  eq([doc.documentElement.scrollWidth, over], [380, []], 'the page is no wider than the frame, and nothing reaches past its end');
});

await test('shell-app: a hidden sidebar reserves no column: main spans the shell, docked width and rail width alike', async () => {
  for (const width of [2000, 700]) {
    const scope = await shellAt(14, true, '', width), shell = scope.firstElementChild;
    shell.querySelector('shell-app-sidebar').hidden = true;
    await settled();
    const s = shell.getBoundingClientRect(), m = shell.querySelector('main').getBoundingClientRect();
    eq([m.left, m.width], [s.left, s.width], `main spans a ${width}px shell`);
  }
});

await test('shell-app: a hidden header takes no space and main sits at the top; a hidden main takes no space', async () => {
  const scope = await shellAt(14, true), shell = scope.firstElementChild, main = shell.querySelector('main');
  const header = shell.insertBefore(Object.assign(document.createElement('header'), { innerHTML: '<strong>Title</strong>' }), main);
  await settled();
  header.hidden = true;
  await settled();
  eq([header.getBoundingClientRect().height, main.getBoundingClientRect().top], [0, shell.getBoundingClientRect().top], 'no header: main at the top');
  main.hidden = true;
  await settled();
  eq(main.getBoundingClientRect().height, 0, 'a hidden main takes no space');
});

await test('shell-app: a header\'s content is vertically centred in it', async () => {
  const scope = await shellAt(14, true), shell = scope.firstElementChild, main = shell.querySelector('main');
  const header = shell.insertBefore(Object.assign(document.createElement('header'), { innerHTML: '<strong style="display:block;height:10px">T</strong>' }), main);
  await settled();
  const h = header.getBoundingClientRect(), c = header.firstElementChild.getBoundingClientRect(), line = parseFloat(getComputedStyle(header).borderBottomWidth);
  near(c.top - h.top, h.bottom - line - c.bottom, 'equal space above and below the content');
  const m = main.getBoundingClientRect(), s = shell.getBoundingClientRect(), side = shell.querySelector('shell-app-sidebar').getBoundingClientRect();
  eq([h.left, h.right, m.left, m.right], [side.right, s.right, side.right, s.right], 'header and main share the second column');
});

await test('shell-app: landmarks: the sidebar is complementary where the shell is the page\'s frame, and has no role inside a page\'s own landmark; header and main stay native', async () => {
  const sidebar = '<shell-app-sidebar><div data-part="head">Affine</div><nav data-part="body" aria-label="Sections">Home</nav><div data-part="foot">Help</div></shell-app-sidebar>';
  const top = await mount(`<div><shell-app style="--shell-app-min-height:auto">${sidebar}<header>Overview</header><main>One</main></shell-app></div>`);
  const side = top.querySelector('shell-app-sidebar');
  eq([side.internals.role, side.hasAttribute('role'), top.querySelector('shell-app').internals.role ?? null], ['complementary', false, null], 'at the top: the sidebar is complementary through its internals; the shell has no role');
  eq([top.querySelector('shell-app > header').localName, top.querySelector('shell-app > main').localName, !!top.querySelector('shell-app > header').closest('article, aside, main, nav, section')], ['header', 'main', false], 'the header is a header in no sectioning element, so the page\'s banner, and main is main');
  for (const outer of ['main', 'article', 'section', 'nav', 'aside', 'div role="region" aria-label="R"', 'div role="main"']) {
    const tag = outer.split(' ')[0];
    const inside = await mount(`<${outer}><shell-app style="--shell-app-min-height:auto">${sidebar}<header>Overview</header><main>One</main></shell-app></${tag}>`);
    eq(inside.querySelector('shell-app-sidebar').internals.role ?? null, null, `inside ${outer}: no role, as a header there is no banner`);
  }
  const own = await mount(`<div><shell-app style="--shell-app-min-height:auto">${sidebar.replace('<shell-app-sidebar>', '<shell-app-sidebar role="navigation" aria-label="App">')}<main>One</main></shell-app></div>`);
  eq(own.querySelector('shell-app-sidebar').getAttribute('role'), 'navigation', 'an author\'s own role is the one exposed (an attribute beats the internals)');
  // Moved into a main in one task, it drops the role; back at the top it takes it again.
  const again = await mount(`<div><shell-app style="--shell-app-min-height:auto">${sidebar}<main>One</main></shell-app><main id="into"></main></div>`);
  const into = again.querySelector('#into');
  eq(again.querySelector('shell-app-sidebar').internals.role, 'complementary', 'first: at the top');
  into.append(again.querySelector('shell-app')); await settled();
  eq(into.querySelector('shell-app-sidebar').internals.role ?? null, null, 'moved into a main: no role');
  again.prepend(into.querySelector('shell-app')); await settled();
  eq(again.querySelector(':scope > shell-app > shell-app-sidebar').internals.role, 'complementary', 'moved back: complementary again');
});

await test('shell-app: the sidebar\'s head reads strong, not the ink it would inherit (L-196, D113)', async () => {
  const scope = await shellAt(14), head = scope.querySelector('shell-app-sidebar > [data-part="head"]');
  const role = (name) => { const i = document.createElement('i'); i.style.color = `var(${name})`; scope.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
  eq([getComputedStyle(head).color, role('--color-strong') === role('--color-ink')], [role('--color-strong'), false], 'strong, which differs from ink');
});
