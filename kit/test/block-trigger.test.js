// Tests of <block-trigger> and its private <block-trigger-handle> (kit/blocks/trigger): geometry at F = 10, 14 and 22, drag and snap,
// the keys, the stored place (in a frame, reloaded and sandboxed), stepping aside from the focused element, and no shadow.
// A test loads its own CSS: kit/test/index.html links components only. Storage keys here are the tests' own and are removed after.
import '../blocks/trigger/trigger.define.js';
import { eq, test, mount, drive, stage, wait, until } from './harness.js';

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
    const H = token(scope, '--control-height'), S = token(scope, '--region-padding');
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
