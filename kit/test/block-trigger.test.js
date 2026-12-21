// Tests of <block-trigger> and its private <block-trigger-handle> (kit/blocks/trigger): geometry at F = 10, 14 and 22, drag and snap,
// the keys, the stored place (in a frame, reloaded and sandboxed), stepping aside from the focused element, no shadow, and the panel
// (its side and caps at the eight places, focus on Escape, a press outside and after a modal dialog, a select's Escape, a drag closing it).
// A test loads its own CSS: kit/test/index.html links components only. Storage keys here are the tests' own and are removed after.
import '../blocks/trigger/trigger.define.js';
import '../components/select/select.define.js';
import '../components/option/option.define.js';
import { eq, test, mount, drive, stage, wait, until, selectKit, listOf } from './harness.js';
import { openDialog } from '../core/dialog.js';

for (const href of ['../blocks/trigger/components/handle/handle.css', '../blocks/trigger/trigger.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const PLACES = ['top-left', 'top', 'top-right', 'right', 'bottom-right', 'bottom', 'bottom-left', 'left'];
const KEY = 'affine-ui-trigger-test', FRAME_KEY = 'affine-ui-trigger-test-frame';
const near = (a, b, what) => { if (Math.abs(a - b) > 0.02) throw new Error(`${what}: expected ${b}, got ${a}`); };
const token = (el, name) => { const p = el.appendChild(document.createElement('i')); p.style.cssText = `position:absolute;width:var(${name})`; const w = p.getBoundingClientRect().width; p.remove(); return w; };
const view = () => [document.documentElement.clientWidth, document.documentElement.clientHeight];
const handleOf = (t) => t.querySelector(':scope > [data-part="handle"]');
const statesOf = (t) => [...PLACES, 'dragging'].filter((s) => t.matches(`:state(${s})`));
const centreOf = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; };
const at = async (size, attrs = 'storage-key=""') => {
  const scope = await mount(`<div class="scope" style="font-size:${size}px"><block-trigger ${attrs}><block-trigger-handle data-part="handle" aria-label="Open the menu">+</block-trigger-handle></block-trigger></div>`);
  const t = scope.firstElementChild, log = { placed: [], clicks: 0 };
  t.addEventListener('placed', (e) => log.placed.push(e.detail));
  handleOf(t).addEventListener('click', () => log.clicks++);
  return { scope, t, h: handleOf(t), log };
};
const forget = () => { try { localStorage.removeItem(KEY); localStorage.removeItem(FRAME_KEY); } catch { /* none */ } };

for (const size of [10, 14, 22]) {
  await test(`block-trigger at F ${size}: the handle is H square and one inset from the edges at each of the 8 places, in the top layer`, async () => {
    const { scope, t, h } = await at(size);
    const H = token(scope, '--control-height'), S = token(scope, '--levels-region-padding');
    near(H, 4 * size - 26, 'H is 4F - 26');
    near(S, 2 * size - 8, 'S is 2F - 8');
    eq([t.matches(':popover-open'), t.getAttribute('popover'), t.place, statesOf(t)], [true, 'manual', 'bottom-right', ['bottom-right']], 'a manual popover, open, at the default place');
    const [w, vh] = view();
    for (const p of ['top-left', ...PLACES.filter((x) => x !== 'top-left')]) {
      if (p !== 'bottom-right') eq(statesOf(t).includes(p), false, `${p} is not yet shown`);
      t.place = p;
      eq(statesOf(t), [p], `the states name ${p}`);
      const r = h.getBoundingClientRect();
      near(r.width, H, `${p}: width`);
      near(r.height, H, `${p}: height`);
      const col = p.endsWith('left') ? 0 : p.endsWith('right') ? 2 : 1, row = p.startsWith('top') ? 0 : p.startsWith('bottom') ? 2 : 1;
      near(col === 0 ? r.left : col === 2 ? w - r.right : r.left + r.width / 2, col === 1 ? w / 2 : S, `${p}: across`);
      near(row === 0 ? r.top : row === 2 ? vh - r.bottom : r.top + r.height / 2, row === 1 ? vh / 2 : S, `${p}: down`);
    }
  });
}

await test('block-trigger: no shadow on the trigger or the handle; the handle is a button with a tab stop', async () => {
  const { t, h } = await at(14);
  eq([getComputedStyle(t).boxShadow, getComputedStyle(h).boxShadow], ['none', 'none'], 'box-shadow');
  eq([h.tabIndex, h.matches(':state(held)')], [0, false], 'a tab stop, not held');
  eq([h.internals.role, h.getAttribute('aria-label')], ['button', 'Open the menu'], 'the role is button and the name comes from aria-label');
});

/** Where a release at (x, y) snaps, by the rule in the manifest: the cell of the 3×3 thirds; the centre cell to the nearest edge's centre. */
const expected = (x, y) => {
  const [w, h] = view(), c = Math.min(2, Math.floor((3 * x) / w)), r = Math.min(2, Math.floor((3 * y) / h));
  if (c === 1 && r === 1) { const d = { left: x, right: w - x, top: y, bottom: h - y }; return Object.keys(d).sort((a, b) => d[a] - d[b])[0]; }
  return [['top-left', 'top', 'top-right'], ['left', null, 'right'], ['bottom-left', 'bottom', 'bottom-right']][r][c];
};

await test('block-trigger: a pointer drag to each third snaps, the centre goes to the nearest edge, and swallows its click', async () => {
  const { t, h, log } = await at(14);
  const [w, vh] = view();
  const targets = [[1 / 6, 1 / 6], [1 / 2, 1 / 6], [5 / 6, 1 / 6], [5 / 6, 1 / 2], [5 / 6, 5 / 6], [1 / 2, 5 / 6], [1 / 6, 5 / 6], [1 / 6, 1 / 2], [1 / 2, 0.36], [0.62, 1 / 2], [1 / 2, 0.64], [0.38, 1 / 2]];
  for (const [fx, fy] of targets) {
    const x = Math.round(fx * w), y = Math.round(fy * vh), want = expected(x, y), before = t.place;
    if (want === before) { t.place = want === 'top' ? 'bottom' : 'top'; } // the opposite state first
    const from = t.place;
    eq(from !== want, true, `not already at ${want}`);
    const [sx, sy] = centreOf(h);
    log.placed.length = 0;
    await drive([{ down: [sx, sy] }, { move: [x, y] }]);
    eq([statesOf(t).includes('dragging'), !!t.style.translate], [true, true], `dragging toward ${want}, following the pointer`);
    await drive([{ up: [x, y] }]);
    eq([t.place, statesOf(t), t.style.translate, log.clicks], [want, [want], '', 0], `released at ${fx.toFixed(2)}, ${fy.toFixed(2)} of the viewport`);
    eq(log.placed, [{ place: want, previous: from, source: 'pointer' }], `placed for ${want}`);
  }
  await wait(0);
  // A press and release that never leave the box is a click, and moves nothing.
  const [cx, cy] = centreOf(h), place = t.place;
  log.placed.length = 0;
  await drive([{ down: [cx, cy] }, { move: [cx + 3, cy + 2] }, { up: [cx + 3, cy + 2] }]);
  eq([log.clicks, t.place, log.placed.length, statesOf(t).includes('dragging')], [1, place, 0, false], 'a move inside the box is a click');
});

await test('block-trigger: Space held and the arrows move one place over the centre, Escape puts it back, a Space tap and Enter activate', async () => {
  forget();
  const { t, h, log } = await at(14, `storage-key="${KEY}"`);
  h.focus();
  eq([t.place, document.activeElement === h], ['bottom-right', true], 'at bottom-right, the handle focused');
  await drive([{ keydown: 'Space' }]);
  eq(h.matches(':state(held)'), true, 'Space is held');
  await drive([{ press: 'ArrowLeft' }]);
  eq([t.place, log.placed], ['bottom', [{ place: 'bottom', previous: 'bottom-right', source: 'keyboard' }]], 'one place left');
  await drive([{ press: 'ArrowLeft' }, { press: 'ArrowUp' }, { press: 'ArrowRight' }]);
  eq([t.place, log.placed.map((d) => d.place)], ['right', ['bottom', 'bottom-left', 'left', 'right']], 'from left, right skips the centre');
  await drive([{ keyup: 'Space' }]);
  eq([log.clicks, h.matches(':state(held)'), localStorage.getItem(KEY)], [0, false, 'right'], 'the Space release after a move does not activate; the place is stored');
  await drive([{ press: 'Space' }]);
  eq([log.clicks, t.place], [1, 'right'], 'a Space tap activates once');
  await drive([{ press: 'Enter' }]);
  eq(log.clicks, 2, 'Enter activates');
  await drive([{ keydown: 'Space' }, { press: 'ArrowUp' }, { press: 'ArrowLeft' }]);
  eq(t.place, 'top', 'moved twice in one hold');
  log.placed.length = 0;
  await drive([{ press: 'Escape' }]);
  eq([t.place, log.placed, localStorage.getItem(KEY)], ['right', [{ place: 'right', previous: 'top', source: 'keyboard' }], 'right'], 'Escape while held puts the place back');
  await drive([{ keyup: 'Space' }]);
  eq(log.clicks, 2, 'and that Space release does not activate');
  forget();
});

await test('block-trigger: a stored place wins over the attribute at connect; an empty key stores nothing', async () => {
  forget();
  let { t } = await at(14, `storage-key="${KEY}" place="top"`);
  eq([t.place, statesOf(t)], ['top', ['top']], 'with nothing stored, the attribute');
  localStorage.setItem(KEY, 'left');
  ({ t } = await at(14, `storage-key="${KEY}" place="top"`));
  eq([t.place, statesOf(t)], ['left', ['left']], 'the stored place');
  localStorage.setItem(KEY, 'nowhere');
  ({ t } = await at(14, `storage-key="${KEY}" place="top"`));
  eq(t.place, 'top', 'a stored value that is no place is ignored');
  ({ t } = await at(14, 'storage-key="" place="top"'));
  const all = () => JSON.stringify(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).sort().map((k) => [k, localStorage.getItem(k)]));
  const before = all();
  handleOf(t).focus();
  await drive([{ keydown: 'Space' }, { press: 'ArrowLeft' }, { keyup: 'Space' }]);
  eq([t.place, all()], ['top-left', before], 'moved, nothing stored');
  forget();
});

/** A frame on kit/test/trigger.html; resolves to its next report. */
const report = (frame, ms = 5000) => new Promise((resolve) => {
  const timer = setTimeout(() => { removeEventListener('message', on); resolve(null); }, ms);
  const on = (e) => { if (e.source !== frame.contentWindow || !e.data?.trigger) return; clearTimeout(timer); removeEventListener('message', on); resolve(e.data.trigger); };
  addEventListener('message', on);
});

await test('block-trigger: the place survives a reload of its frame; a sandboxed frame, whose storage throws, starts from the attribute with no error', async () => {
  forget();
  const frame = Object.assign(document.createElement('iframe'), { src: new URL(`trigger.html?key=${FRAME_KEY}&place=top-left`, import.meta.url).href });
  frame.style.cssText = 'display:block;width:480px;height:360px;border:0';
  let got = report(frame);
  stage.append(frame);
  let r = await got;
  if (!r) throw new Error('the frame never reported: kit/test/trigger.html did not load the test kit');
  eq([r.defined, r.place, r.shown, r.open, r.storage, r.errors], [true, 'top-left', 'top-left', true, 'ok', []], 'the frame starts at its attribute');
  const doc = frame.contentDocument, fr = frame.getBoundingClientRect();
  const hr = doc.querySelector('block-trigger-handle').getBoundingClientRect();
  const sx = Math.round(fr.left + hr.left + hr.width / 2), sy = Math.round(fr.top + hr.top + hr.height / 2);
  const ex = Math.round(fr.left + 480 * 0.9), ey = Math.round(fr.top + 360 * 0.9);
  await drive([{ down: [sx, sy] }, { move: [ex, ey] }, { up: [ex, ey] }]);
  eq(doc.querySelector('block-trigger').place, 'bottom-right', 'dragged to the bottom right of the frame');
  got = report(frame);
  frame.contentWindow.location.reload();
  r = await got;
  eq([r?.place, r?.shown, r?.errors], ['bottom-right', 'bottom-right', []], 'after the reload, the stored place');
  const boxed = Object.assign(document.createElement('iframe'), { src: new URL(`trigger.html?key=${FRAME_KEY}&place=left`, import.meta.url).href });
  boxed.setAttribute('sandbox', 'allow-scripts');
  got = report(boxed);
  stage.append(boxed);
  r = await got;
  if (!r) throw new Error('the sandboxed frame never reported');
  eq([r.defined, r.storage, r.place, r.open, r.errors], [true, 'SecurityError', 'left', true, []], 'sandboxed: storage throws, the attribute\'s place, no error');
  // In the sandboxed frame the place is stored nowhere: a move by drag and by keys must still work and throw nothing.
  const ask = async () => { const next = report(boxed); boxed.contentWindow.postMessage('report', '*'); return next; };
  const bx = boxed.getBoundingClientRect(), hb = (await ask()).handle;
  const bsx = Math.round(bx.left + hb.left + hb.width / 2), bsy = Math.round(bx.top + hb.top + hb.height / 2);
  const bex = Math.round(bx.left + 480 * 0.9), bey = Math.round(bx.top + 360 * 0.9);
  await drive([{ down: [bsx, bsy] }, { move: [bex, bey] }, { up: [bex, bey] }]);
  r = await ask();
  eq([r.place, r.shown, r.errors], ['bottom-right', 'bottom-right', []], 'sandboxed: a drag moves it and throws nothing');
  await drive([{ keydown: 'Space' }, { press: 'ArrowLeft' }, { keyup: 'Space' }]);
  r = await ask();
  eq([r.place, r.shown, r.errors], ['bottom', 'bottom', []], 'sandboxed: Space and an arrow move it and throw nothing');
  forget();
});

await test('block-trigger: it steps aside from a focused element it covers, stores nothing, and returns when focus leaves', async () => {
  forget();
  localStorage.setItem(KEY, 'bottom-right');
  const { t, log } = await at(14, `storage-key="${KEY}"`);
  const button = stage.appendChild(Object.assign(document.createElement('button'), { textContent: 'Under' }));
  button.style.cssText = 'position:fixed;right:0;bottom:0;width:30vw;height:30vh';
  const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  eq([t.shown, statesOf(t), over(t.getBoundingClientRect(), button.getBoundingClientRect())], ['bottom-right', ['bottom-right'], true], 'before focus: at its place, over the button');
  button.focus();
  await wait(0);
  const shown = t.shown;
  eq([shown !== 'bottom-right', statesOf(t), t.place, localStorage.getItem(KEY), over(t.getBoundingClientRect(), button.getBoundingClientRect())], [true, [shown], 'bottom-right', 'bottom-right', false], 'focused: shown elsewhere, place and store kept');
  eq(['bottom', 'right'].includes(shown), true, `the nearest free place (${shown})`);
  eq(log.placed, [{ place: shown, previous: 'bottom-right', source: 'avoid' }], 'placed, by avoid');
  button.blur();
  await until(() => t.shown === 'bottom-right', 1000);
  eq([t.shown, statesOf(t), log.placed.at(-1)], ['bottom-right', ['bottom-right'], { place: 'bottom-right', previous: shown, source: 'avoid' }], 'back when focus leaves');
  forget();
});

await test('block-trigger: dragged onto a focused element (focus kept off the handle), it stores the place and steps aside once', async () => {
  forget();
  const { t, h, log } = await at(14, `storage-key="${KEY}"`);
  const button = stage.appendChild(Object.assign(document.createElement('button'), { textContent: 'Under' }));
  button.style.cssText = 'position:fixed;left:0;top:0;width:30vw;height:30vh';
  h.addEventListener('mousedown', (e) => e.preventDefault()); // focus stays on the button, as after a touch drag
  button.focus();
  await wait(0);
  eq([t.shown, document.activeElement === button], ['bottom-right', true], 'at bottom-right, the button focused');
  log.placed.length = 0;
  const [sx, sy] = centreOf(h), [w, vh] = view();
  await drive([{ down: [sx, sy] }, { move: [Math.round(w / 6), Math.round(vh / 6)] }, { up: [Math.round(w / 6), Math.round(vh / 6)] }]);
  await wait(0);
  const shown = t.shown;
  eq([document.activeElement === button, t.place, localStorage.getItem(KEY)], [true, 'top-left', 'top-left'], 'the place is the drop, stored');
  eq([shown !== 'top-left', statesOf(t)], [true, [shown]], 'the states and shown agree on a place off the button');
  eq(log.placed, [{ place: 'top-left', previous: 'bottom-right', source: 'pointer' }, { place: shown, previous: 'top-left', source: 'avoid' }], 'placed: the drop, then the step aside');
  forget();
});

/** A trigger at bottom-right stepped aside from a button it covers; the button is fixed under it. */
const stepped = async () => {
  forget();
  const w = await at(14, `storage-key="${KEY}"`);
  const button = stage.appendChild(Object.assign(document.createElement('button'), { textContent: 'Under' }));
  button.style.cssText = 'position:fixed;right:0;bottom:0;width:30vw;height:30vh';
  button.focus();
  await wait(0);
  eq([w.t.shown !== 'bottom-right', w.t.place], [true, 'bottom-right'], 'stepped aside, place kept');
  return { ...w, button };
};

await test('block-trigger: a click on the handle while stepped aside, a script focus() and Tab all bring it home once the handle has focus', async () => {
  let { t, h, log, button } = await stepped();
  const [sx, sy] = centreOf(h);
  await drive([{ down: [sx, sy] }]);
  await wait(80);
  await drive([{ up: [sx, sy] }]);
  await wait(150);
  eq([document.activeElement === h, log.clicks, t.place, t.shown, statesOf(t)], [true, 1, 'bottom-right', 'bottom-right', ['bottom-right']], 'a click on the handle: home');
  button.remove();
  ({ t, h, log, button } = await stepped());
  h.focus();
  await wait(0);
  eq([t.shown, statesOf(t)], ['bottom-right', ['bottom-right']], 'a script focus() on the handle: home');
  button.focus();
  await wait(0);
  eq(t.shown !== 'bottom-right', true, 'stepped aside again');
  await drive([{ press: 'Tab' }]);
  await until(() => document.activeElement !== button, 1000);
  await wait(30);
  if (document.activeElement === h) eq(t.shown, 'bottom-right', 'Tab onto the handle: home');
  forget();
});

await test('block-trigger: a keyboard move while stepped aside steps one cell from where it shows, fires placed, and stores what shows', async () => {
  let { t, h, log, button } = await stepped();
  // A click that keeps the handle from taking focus leaves it stepped aside; the keys then come from a handle focused by a script inside a press.
  const from = t.shown;
  const cell = { 'bottom-right': [2, 2], bottom: [1, 2], right: [2, 1] }[from];
  eq(Boolean(cell), true, `stepped aside to a neighbour (${from})`);
  const [sx, sy] = centreOf(h);
  await drive([{ down: [sx, sy] }]); // #press is set: dodging waits for the release
  eq([document.activeElement === h, t.shown], [true, from], 'handle focused, still stepped aside during the press');
  log.placed.length = 0;
  await drive([{ keydown: 'Space' }, { press: from === 'right' ? 'ArrowUp' : 'ArrowLeft' }]);
  const want = from === 'right' ? 'top-right' : 'bottom-left';
  eq([t.shown, t.place, log.placed.at(-1)], [want, want, { place: want, previous: from, source: 'keyboard' }].slice(0, 3), 'one cell from where it shows, placed fired');
  await drive([{ keyup: 'Space' }, { up: [sx, sy] }]);
  eq([localStorage.getItem(KEY), statesOf(t).length], [t.place, 1], 'stored matches what shows');
  button.remove();
  forget();
});

await test('block-trigger: moved to another parent in one task, it is still shown', async () => {
  const { scope, t } = await at(14);
  const other = stage.appendChild(document.createElement('div'));
  other.append(t);
  await wait(30);
  eq([t.isConnected, t.matches(':popover-open'), statesOf(t)], [true, true, ['bottom-right']], 'still open after the move');
  scope.remove();
});

// The panel. A page writes a div[popover] after the handle; the handle opens it beside itself, away from the nearest edge.
const withPanel = async (size, inner) => {
  const scope = await mount(`<div class="scope" style="font-size:${size}px"><button id="before">Before</button><block-trigger storage-key=""><block-trigger-handle data-part="handle" aria-label="Open the settings">+</block-trigger-handle><div data-part="panel" popover aria-label="Settings">${inner}</div></block-trigger></div>`);
  const t = scope.querySelector('block-trigger');
  return { scope, t, h: handleOf(t), panel: t.querySelector(':scope > [data-part="panel"]'), before: scope.querySelector('#before') };
};
const isOpen = (panel) => panel.matches(':popover-open');
const shape = (t, h, panel) => [isOpen(panel), t.matches(':state(open)'), h.getAttribute('aria-expanded')];
/** Where the panel lies from each place: its side ('below', 'above', 'right of', 'left of') and the handle edge it lines up with. */
const SIDE = {
  'top-left': ['below', 'left'], top: ['below', 'left'], 'top-right': ['below', 'right'], right: ['left of', 'top'],
  'bottom-right': ['above', 'right'], bottom: ['above', 'left'], 'bottom-left': ['above', 'left'], left: ['right of', 'top'],
};

for (const size of [10, 14, 22]) {
  await test(`block-trigger panel at F ${size}: from each of the 8 places it opens inside the viewport, one margin from the handle on the side away from the edge, at most 12H wide, with no shadow`, async () => {
    const { scope, t, h, panel } = await withPanel(size, `<p>${'Wide words that want one long line, '.repeat(40)}</p>`);
    const H = token(scope, '--control-height'), M = token(scope, '--control-margin'), S = token(scope, '--levels-region-padding');
    near(M, token(t, '--control-margin'), 'M at the trigger');
    eq([panel.getAttribute('popover'), panel.getAttribute('role'), h.getAttribute('aria-controls') === panel.id, shape(t, h, panel)], ['manual', 'dialog', true, [false, false, 'false']], 'closed: a manual popover, a dialog, controlled by the handle');
    const [w, vh] = view();
    for (const p of PLACES) {
      t.place = p;
      h.focus();
      await drive([{ press: 'Enter' }]);
      await until(() => isOpen(panel), 1000);
      eq(shape(t, h, panel), [true, true, 'true'], `${p}: open`);
      const r = panel.getBoundingClientRect(), b = h.getBoundingClientRect(), [side, edge] = SIDE[p];
      if (r.left < -0.5 || r.top < -0.5 || r.right > w + 0.5 || r.bottom > vh + 0.5) throw new Error(`${p}: the panel leaves the viewport (${w}×${vh}): ${JSON.stringify(r)}`);
      if (r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom) throw new Error(`${p}: the panel covers the handle`);
      const gap = { below: r.top - b.bottom, above: b.top - r.bottom, 'right of': r.left - b.right, 'left of': b.left - r.right }[side];
      near(gap, M, `${p}: ${side} the handle, one margin from it`);
      near({ left: r.left - b.left, right: r.right - b.right, top: r.top - b.top }[edge], 0, `${p}: lined up with the handle's ${edge} edge`);
      const room = { left: w - b.left - S, right: b.right - S, top: side === 'right of' ? w - b.right - M - S : b.left - M - S }[edge];
      if (r.width > 12 * H + 0.02) throw new Error(`${p}: ${r.width} wide, over 12H (${12 * H})`);
      near(r.width, Math.min(12 * H, room), `${p}: as wide as 12H or the room to one inset from the far edge`);
      eq([getComputedStyle(panel).boxShadow, getComputedStyle(panel).borderTopStyle], ['none', 'solid'], `${p}: an edge, no shadow`);
      await drive([{ press: 'Enter' }]);
      await until(() => !isOpen(panel), 1000);
      eq([shape(t, h, panel), document.activeElement === h], [[false, false, 'false'], true], `${p}: Enter closes it, focus on the handle`);
    }
  });
}

await test('block-trigger panel: a click opens it with focus inside; Escape closes it with focus on the handle; a second click closes it; a press outside returns focus', async () => {
  const { t, h, panel, before } = await withPanel(14, '<button id="first">First</button><button>Second</button>');
  const first = panel.querySelector('#first');
  before.focus();
  const [x, y] = centreOf(h);
  await drive([{ down: [x, y] }, { up: [x, y] }]);
  await until(() => isOpen(panel), 1000);
  eq([shape(t, h, panel), document.activeElement === first], [[true, true, 'true'], true], 'a click opens it, focus on its first control');
  await drive([{ press: 'Escape' }]);
  await until(() => !isOpen(panel), 1000);
  await wait(30);
  eq([shape(t, h, panel), document.activeElement === h], [[false, false, 'false'], true], 'Escape closes it, focus on the handle');
  await drive([{ down: [x, y] }, { up: [x, y] }]);
  await until(() => isOpen(panel), 1000);
  eq(document.activeElement === first, true, 'open again');
  await drive([{ down: [x, y] }, { up: [x, y] }]);
  await wait(60);
  eq([shape(t, h, panel), document.activeElement === h], [[false, false, 'false'], true], 'a second click on the handle closes it and does not open it again');
  await drive([{ down: [x, y] }, { up: [x, y] }]);
  await until(() => isOpen(panel), 1000);
  const [w, vh] = view();
  await drive([{ down: [Math.round(w / 2), Math.round(vh / 2)] }, { up: [Math.round(w / 2), Math.round(vh / 2)] }]);
  await until(() => !isOpen(panel), 1000);
  await wait(30);
  eq([shape(t, h, panel), document.activeElement === h], [[false, false, 'false'], true], 'a press outside, on nothing focusable, closes it with focus on the handle');
});

await test('block-trigger panel: Escape under two stacked modal dialogs, the panel in the lower one, belongs to the top dialog: it closes, and the panel stays open', async () => {
  const A = await mount('<dialog id="A"><block-trigger storage-key=""><block-trigger-handle data-part="handle" aria-label="Open the settings">+</block-trigger-handle><div data-part="panel" popover aria-label="Settings"><button id="in">In</button></div></block-trigger></dialog><dialog id="B"><button id="b1">In B</button></dialog>');
  const B = stage.querySelector('#B'), t = A.querySelector('block-trigger'), h = handleOf(t), panel = t.querySelector(':scope > [data-part="panel"]');
  A.showModal();
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  B.showModal();
  B.querySelector('#b1').focus();
  await wait(60);
  eq([A.open, B.open, isOpen(panel)], [true, true, true], 'both dialogs open, the panel open beneath the top one');
  await drive([{ press: 'Escape' }]);
  await wait(100);
  eq([B.open, A.open, isOpen(panel)], [false, true, true], 'Escape closed the top dialog and left the panel');
  A.close();
});

await test('block-trigger panel: a modal dialog opened from inside leaves the panel open beneath; when the dialog closes focus is back inside the panel, and the panel still closes as before', async () => {
  const { t, h, panel } = await withPanel(14, '<button id="first">First</button><button id="show">Show everything</button>');
  const dialog = stage.appendChild(Object.assign(document.createElement('dialog'), { className: 'dialog', innerHTML: '<p>Everything</p><button id="inside">Inside</button><button id="inside2">Also inside</button>' }));
  panel.querySelector('#show').addEventListener('click', () => dialog.showModal());
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  panel.querySelector('#show').focus();
  eq(document.activeElement?.id, 'show', 'open, focus on its second button');
  await drive([{ press: 'Enter' }]);
  await until(() => dialog.open, 1000);
  await wait(60);
  eq([dialog.open, dialog.contains(document.activeElement), shape(t, h, panel)], [true, true, [true, true, 'true']], 'the dialog is open with focus inside; the panel is still open beneath it');
  const [w, vh] = view();
  dialog.querySelector('#inside2').focus(); await wait(30);
  eq([document.activeElement?.id, isOpen(panel)], ['inside2', true], 'focus moving inside the dialog dismisses nothing');
  await drive([{ press: 'Escape' }]);
  await until(() => !dialog.open, 1000);
  await until(() => document.activeElement?.id === 'show', 1000);
  eq([dialog.open, document.activeElement?.id, isOpen(panel)], [false, 'show', true], 'the dialog closed: focus back in the panel on the button that opened it, the panel open');
  await drive([{ press: 'Escape' }]);
  await until(() => !isOpen(panel), 1000);
  await wait(30);
  eq([shape(t, h, panel), document.activeElement === h], [[false, false, 'false'], true], 'then Escape closes the panel, focus on the handle');
  // Opened again, a dialog that a script opens and closes: focus that the dialog's close leaves on the body comes back to the panel's last control.
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  panel.querySelector('#first').focus();
  dialog.showModal(); await wait(30);
  eq([dialog.contains(document.activeElement), isOpen(panel)], [true, true], 'a script\'s showModal: the panel stays open');
  // Focus coming back is no sign that the dismissal is: Chromium and Firefox return it inside close() itself, and the panel mounts its dismissal again
  // a task after the dialog's close event (#under). A press sent before that lands on no dismiss layer (green-160, green-172, PR 34): wait for the close
  // event, then for the block's held work, the remount among it.
  const shut = new Promise((resolve) => dialog.addEventListener('close', resolve, { once: true }));
  document.activeElement.blur(); dialog.close();
  await shut;
  await t.settled;
  await until(() => document.activeElement?.id === 'first', 1000);
  eq([document.activeElement?.id, isOpen(panel)], ['first', true], 'closed with focus on nothing: focus is back on the last control in the panel');
  const [x, y] = [Math.round(w / 2), Math.round(vh / 2)];
  await drive([{ down: [x, y] }, { up: [x, y] }]);
  await until(() => !isOpen(panel), 1000);
  eq(isOpen(panel), false, 'and a press outside closes it again: the dismissal is back');
  // A backdrop click closes an openDialog() modal (L-042): the panel beneath stays open, and focus comes back to the control that opened it.
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  panel.querySelector('#show').focus();
  const closed = openDialog(dialog);
  await wait(30);
  eq([dialog.open, isOpen(panel)], [true, true], 'an openDialog() modal over the open panel');
  const box = dialog.getBoundingClientRect(), [bx, by] = [Math.round(box.left / 2), Math.round(box.top + box.height / 2)];
  await drive([{ down: [bx, by] }, { up: [bx, by] }]);
  await closed;
  await until(() => document.activeElement?.id === 'show', 1000);
  eq([dialog.open, isOpen(panel), document.activeElement?.id], [false, true, 'show'], 'a backdrop click closed the dialog; the panel is open with focus on its control');
  dialog.remove();
});

/** The panel open with focus on its second button, under a modal dialog a script opened. */
const underModal = async () => {
  const { t, h, panel } = await withPanel(14, '<button id="first">First</button><button id="show">Show everything</button>');
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  panel.querySelector('#show').focus();
  const box = stage.appendChild(document.createElement('div'));
  const dialog = box.appendChild(Object.assign(document.createElement('dialog'), { innerHTML: '<button id="inside">Inside</button>' }));
  dialog.showModal();
  await until(() => dialog.contains(document.activeElement), 1000);
  await wait(30);
  eq([dialog.contains(document.activeElement), isOpen(panel)], [true, true], 'the dialog holds focus; the panel is open beneath it');
  return { t, h, panel, dialog };
};
// A dialog taken out of the document while open fires no close event.
for (const [how, take] of /** @type {const} */ ([
  ['removed', (dialog) => dialog.remove()],
  ['removed with what holds it', (dialog) => dialog.parentElement.remove()],
  ['moved, which ends its being modal', (dialog) => stage.prepend(dialog)],
])) await test(`block-trigger panel: an open modal dialog ${how} gives the panel its focus and its dismissal back, as a close does`, async () => {
  const { t, panel, dialog } = await underModal();
  take(dialog);
  await until(() => document.activeElement?.id === 'show', 1000);
  await t.settled;
  eq([document.activeElement?.id, isOpen(panel)], ['show', true], 'focus is back on the last control in the panel, the panel open');
  dialog.remove();
  const [w, vh] = view(), [x, y] = [Math.round(w / 2), Math.round(vh / 2)];
  await drive([{ down: [x, y] }, { up: [x, y] }]);
  await until(() => !isOpen(panel), 1000);
  eq(isOpen(panel), false, 'a press outside closes the panel');
});

await test('block-trigger panel: closed under a modal dialog, it gives focus to the handle when that dialog is removed', async () => {
  const { t, h, panel, dialog } = await underModal();
  h.click();
  await until(() => !isOpen(panel), 1000);
  await t.settled;
  eq([isOpen(panel), dialog.open], [false, true], 'a script closed the panel; the dialog is still open');
  dialog.remove();
  await until(() => document.activeElement === h, 1000);
  eq(document.activeElement === h, true, 'the dialog is gone: focus is on the handle');
});

await test('block-trigger panel: Escape closes it with focus on nothing, after a press on its text', async () => {
  const { t, h, panel } = await withPanel(14, '<p id="words">Words in the panel</p><button>Inside</button>');
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  const words = panel.querySelector('#words').getBoundingClientRect();
  await drive([{ down: [Math.round(words.left + 4), Math.round(words.top + words.height / 2)] }, { up: [Math.round(words.left + 4), Math.round(words.top + words.height / 2)] }]);
  await wait(30);
  eq([isOpen(panel), panel.contains(document.activeElement) && document.activeElement !== panel ? 'a control' : 'nothing'], [true, 'nothing'], 'first: a press on the text, the panel open, focus on nothing in it');
  await drive([{ press: 'Escape' }]);
  await until(() => !isOpen(panel), 1000);
  eq(shape(t, h, panel), [false, false, 'false'], 'Escape closed it');
});

await test('block-trigger panel: under rtl the top and bottom middles open to the left of the handle, the corners and the side middles as in ltr, in every engine', async () => {
  for (const dir of ['ltr', 'rtl']) {
    const { scope, t, h, panel } = await withPanel(14, `<p>${'Wide words that want one long line, '.repeat(40)}</p>`);
    scope.setAttribute('dir', dir);
    const M = token(scope, '--control-margin'), H = token(scope, '--control-height'), S = token(scope, '--levels-region-padding');
    const [w, vh] = view();
    for (const p of PLACES) {
      t.place = p;
      h.focus();
      await drive([{ press: 'Enter' }]);
      await until(() => isOpen(panel), 1000);
      const r = panel.getBoundingClientRect(), b = h.getBoundingClientRect();
      if (r.left < -0.5 || r.top < -0.5 || r.right > w + 0.5 || r.bottom > vh + 0.5) throw new Error(`${dir} ${p}: the panel leaves the viewport (${w}×${vh}): ${JSON.stringify(r)}`);
      if (r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom) throw new Error(`${dir} ${p}: the panel covers the handle`);
      const [side, edge0] = SIDE[p];
      const edge = dir === 'rtl' && (p === 'top' || p === 'bottom') ? 'right' : edge0;
      const gap = { below: r.top - b.bottom, above: b.top - r.bottom, 'right of': r.left - b.right, 'left of': b.left - r.right }[side];
      near(gap, M, `${dir} ${p}: ${side} the handle, one margin from it`);
      near({ left: r.left - b.left, right: r.right - b.right, top: r.top - b.top }[edge], 0, `${dir} ${p}: lined up with the handle's ${edge} edge`);
      const room = { left: w - b.left - S, right: b.right - S, top: side === 'right of' ? w - b.right - M - S : b.left - M - S }[edge];
      near(r.width, Math.min(12 * H, room), `${dir} ${p}: as wide as 12H or the room to one inset from the far edge`);
      if (side === 'below') near(r.bottom, Math.min(vh - S, r.bottom), `${dir} ${p}: one inset from the bottom at most`);
      await drive([{ press: 'Enter' }]);
      await until(() => !isOpen(panel), 1000);
    }
  }
});

await test('block-trigger panel: a ui-select open inside keeps its Escape; the second Escape closes the panel', async () => {
  const { t, h, panel } = await withPanel(14, selectKit('theme', 'Theme', [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']]));
  const box = panel.querySelector('ui-select');
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  eq(document.activeElement === box, true, 'open, focus on the select');
  await drive([{ press: 'Enter' }]);
  await until(() => !!listOf(box)?.matches(':popover-open'), 1000);
  eq([box.open, isOpen(panel)], [true, true], 'the select\'s list is open inside the open panel');
  await drive([{ press: 'Escape' }]);
  await wait(60);
  eq([box.open, isOpen(panel), document.activeElement === box], [false, true, true], 'the first Escape closes the list only');
  await drive([{ press: 'Escape' }]);
  await until(() => !isOpen(panel), 1000);
  await wait(30);
  eq([shape(t, h, panel), document.activeElement === h], [[false, false, 'false'], true], 'the second closes the panel, focus on the handle');
});

await test('block-trigger panel: a drag closes it at its first move, before the release', async () => {
  const { t, h, panel } = await withPanel(14, '<button>Inside</button>');
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  const [sx, sy] = centreOf(h), [w, vh] = view();
  await drive([{ down: [sx, sy] }, { move: [Math.round(w / 6), Math.round(vh / 6)] }]);
  await wait(30);
  eq([statesOf(t).includes('dragging'), isOpen(panel), t.matches(':state(open)')], [true, false, false], 'dragging: the panel is closed before the release');
  await drive([{ up: [Math.round(w / 6), Math.round(vh / 6)] }]);
  await wait(60);
  eq([t.place, isOpen(panel)], ['top-left', false], 'dropped at the top left, the panel still closed');
});

await test('block-trigger panel: moved to another parent in one task while open, it is closed, says so, and the next Enter opens it', async () => {
  const { t, h, panel } = await withPanel(14, '<p>No control</p>');
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  stage.appendChild(document.createElement('div')).append(t);
  await wait(60);
  eq(shape(t, h, panel), [false, false, 'false'], 'closed by the move, and the state and aria-expanded follow');
  h.focus();
  await drive([{ press: 'Enter' }]);
  await until(() => isOpen(panel), 1000);
  eq(shape(t, h, panel), [true, true, 'true'], 'the first Enter after the move opens it');
});
