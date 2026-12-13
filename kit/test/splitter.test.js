// Tests of ui-splitter (kit/components/splitter), of the displays family (docs/loops/parity/plan.md, F6): the APG window splitter.
// Every expected length is a probe of its token, not a literal. Keys and the mouse are trusted, through drive; touch is synthetic
// PointerEvents (drive has no touch step), as the slider's tests send it.
import '../components/splitter/splitter.define.js';
import { BEFORECHANGE } from '../core/change.js';
import { eq, test, mount, stage, drive, press, until, ringCuts } from './harness.js';

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const part = (el, name) => el.querySelector(`:scope > [data-part="${name}"]`);
const panes = '<div data-part="start">Navigation</div><div data-part="end">Content</div>';
const now = (el) => part(el, 'handle').getAttribute('aria-valuenow');
/** A splitter 400 wide (or 400 tall when vertical) in 14px type, and a log of its input and change events. */
const rig = async (attrs = '', wrap = '') => {
  const vertical = attrs.includes('vertical');
  const root = await mount(`<div class="scope" style="font-size:14px;margin:20px;${vertical ? 'width:300px' : 'width:400px'}" ${wrap}><ui-splitter aria-label="Sidebar" ${attrs} style="${vertical ? 'height:400px' : 'height:100px'}">${panes}</ui-splitter></div>`);
  const el = root.firstElementChild, handle = part(el, 'handle');
  el.scrollIntoView();
  await el.settled;
  const log = [];
  for (const type of ['input', 'change']) el.addEventListener(type, () => log.push(`${type}:${el.value}`));
  const G = token(root, '--control-gutter'), room = 400 - G;
  const mid = () => { const r = handle.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  return { el, handle, log, G, room, mid };
};
const at = (x, y) => [Math.round(x), Math.round(y)];

await test('ui-splitter geometry at 10, 14 and 22px: the handle one gutter across with a line one border thick down its middle, the start pane the value\'s share of the room', async () => {
  for (const f of [10, 14, 22]) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px;width:400px"><ui-splitter aria-label="a" style="height:100px">${panes}</ui-splitter><ui-splitter aria-label="b" value="30" orientation="vertical" style="height:300px">${panes}</ui-splitter></div>`);
    const [row, col] = wrap.children;
    const G = token(wrap, '--control-gutter'), B = token(wrap, '--control-border');
    const h = part(row, 'handle').getBoundingClientRect(), s = part(row, 'start').getBoundingClientRect(), e = part(row, 'end').getBoundingClientRect(), r = row.getBoundingClientRect();
    const room = parseFloat(getComputedStyle(row).getPropertyValue('--_splitter-ring-room'));
    eq(room > 0, true, `${f}px: the handle keeps room for its ring`);
    near(h.width, G, `${f}px: the handle is one gutter wide`); near(h.height, 100 - 2 * room, `${f}px: and as tall as the splitter less the ring room at each end (D66)`);
    near(s.width, 0.5 * (400 - G), `${f}px: the start pane is half the room the handle leaves`);
    near(e.width, 400 - G - s.width, `${f}px: the end pane the rest`);
    eq([s.left === r.left, Math.abs(h.left - s.right) < 0.02, Math.abs(e.left - h.right) < 0.02], [true, true, true], `${f}px: start, handle, end in a row`);
    eq(getComputedStyle(part(row, 'handle')).backgroundSize, `${B}px 100%`, `${f}px: the line is one border wide`);
    eq(getComputedStyle(part(row, 'handle')).backgroundPosition, '50% 50%', `${f}px: down the middle`);
    const vh = part(col, 'handle').getBoundingClientRect(), vs = part(col, 'start').getBoundingClientRect();
    near(vh.height, G, `${f}px: vertical, the handle is one gutter tall`); near(vh.width, 400 - 2 * room, `${f}px: and as wide as the splitter less the ring room at each end`);
    near(vs.height, 0.3 * (300 - G), `${f}px: vertical, the start pane is 30% of the room`);
    eq(getComputedStyle(part(col, 'handle')).backgroundSize, `100% ${B}px`, `${f}px: vertical, the line is one border tall`);
  }
});

await test('ui-splitter: the handle is a separator between the panes, with a tab stop, its values, what it controls and the element\'s name', async () => {
  const el = await mount(`<ui-splitter aria-label="Sidebar" value="30" min="10" max="80">${panes}</ui-splitter>`);
  const h = part(el, 'handle'), start = part(el, 'start');
  eq([...el.children].map((c) => c.dataset.part), ['start', 'handle', 'end'], 'the created handle sits between the panes; the panes did not move');
  eq([h.getAttribute('role'), h.tabIndex, h.getAttribute('aria-valuenow'), h.getAttribute('aria-valuemin'), h.getAttribute('aria-valuemax'), h.getAttribute('aria-orientation')], ['separator', 0, '30', '10', '80', 'vertical'], 'role, tab stop, values; panes side by side make a vertical separator');
  eq([h.getAttribute('aria-controls') === start.id, !!start.id, h.getAttribute('aria-labelledby') === el.id, !!el.id, el.internals.role], [true, true, true, true, 'group'], 'it controls the start pane and is named by the element (a group named by aria-label)');
  el.orientation = 'vertical'; await el.settled;
  eq(h.getAttribute('aria-orientation'), 'horizontal', 'stacked panes: a horizontal separator');
  const ids = [el.id, start.id];
  el.remove();
  await new Promise((r) => setTimeout(r));
  eq([el.id, start.id, h.hasAttribute('aria-labelledby'), h.hasAttribute('aria-controls')], ['', '', false, false], `the ids it made (${ids}) and what it wrote go on disconnect`);
  const own = await mount(`<ui-splitter id="mine" aria-labelledby="t"><div data-part="start" id="nav">N</div><div data-part="end">C</div></ui-splitter><span id="t">Panes</span>`);
  eq([own.id, part(own, 'start').id, part(own, 'handle').getAttribute('aria-labelledby'), part(own, 'handle').getAttribute('aria-controls')], ['mine', 'nav', 't', 'nav'], 'an author\'s ids are kept, and the element\'s aria-labelledby names the handle');
  const { createAgent } = await import('../core/agent.js');
  const named = await mount(`<ui-splitter aria-label="Sidebar">${panes}</ui-splitter>`);
  const seen = createAgent().snapshot().find((c) => c.component === 'splitter');
  eq([seen?.label, seen?.value, seen?.actions], ['Sidebar', 50, ['setValue', 'increment', 'decrement']], 'an agent names it by its aria-label');
  const r = await createAgent().act({ steps: [{ ref: 'Sidebar', action: 'setValue', args: [35] }] });
  await named.settled;
  eq([r.ok, named.value, now(named)], [true, 35, '35'], 'and moves it by name');
});

await test('ui-splitter: keys from the APG window splitter: Left and Right when side by side, mirrored right to left; Up and Down when stacked; Home and End; held in min and max', async () => {
  const keys = async (el, ...k) => { part(el, 'handle').focus(); await press(...k); return el.value; };
  {
    const { el, log } = await rig('min="20" max="70" step="5"');
    eq([el.value, now(el)], [50, '50'], 'first: the middle');
    eq(await keys(el, 'ArrowRight'), 55, 'Right one step more');
    eq(await keys(el, 'ArrowLeft', 'ArrowLeft'), 45, 'Left one step less');
    eq(await keys(el, 'ArrowUp', 'ArrowDown'), 45, 'Up and Down do nothing side by side');
    eq(await keys(el, 'End'), 70, 'End is max');
    eq(await keys(el, 'ArrowRight'), 70, 'held at max');
    eq(await keys(el, 'Home'), 20, 'Home is min');
    eq(await keys(el, 'ArrowLeft'), 20, 'held at min');
    eq(log, ['input:55', 'change:55', 'input:50', 'change:50', 'input:45', 'change:45', 'input:70', 'change:70', 'input:20', 'change:20'], 'each key that moves it: input then change; a held key nothing');
    eq(await keys(el, 'Control+ArrowRight'), 20, 'a key with Ctrl does nothing');
  }
  {
    const { el } = await rig('', 'dir="rtl"');
    eq(await keys(el, 'ArrowLeft'), 51, 'right to left: Left makes the start pane (on the right) larger');
    eq(await keys(el, 'ArrowRight', 'ArrowRight'), 49, 'right to left: Right smaller');
  }
  {
    const { el } = await rig('orientation="vertical"');
    eq(await keys(el, 'ArrowDown'), 51, 'stacked: Down one more');
    eq(await keys(el, 'ArrowUp', 'ArrowUp'), 49, 'stacked: Up one less');
    eq(await keys(el, 'ArrowLeft', 'ArrowRight'), 49, 'stacked: Left and Right do nothing, even right to left would not apply');
    eq(await keys(el, 'End', 'Home'), 0, 'stacked: End then Home');
  }
});

await test('ui-splitter: a mouse drag moves the handle with the pointer from where it was taken, input while moving, change once at the release', async () => {
  const { el, handle, log, room, mid } = await rig();
  const [x, y] = mid(), r = handle.getBoundingClientRect();
  // Taken one pixel from its edge, not at its centre: a press that jumped the handle under the pointer would move it.
  const grabX = Math.round(r.left + 1);
  await drive([{ down: at(grabX, y) }]);
  eq([el.value, log, document.activeElement === handle], [50, [], true], 'a press moves nothing and fires nothing, and focuses the handle');
  await drive([{ move: at(grabX + 40, y) }]);
  const v1 = Math.round((0.5 + 40 / room) * 100);
  eq([el.value, log, part(el, 'start').getBoundingClientRect().width.toFixed(2)], [v1, [`input:${v1}`], ((v1 / 100) * room).toFixed(2)], 'a move drags it by the pointer\'s distance, input; the start pane follows');
  await drive([{ move: at(grabX - 60, y) }, { up: at(grabX - 60, y) }]);
  const v2 = Math.round((0.5 - 60 / room) * 100);
  eq([el.value, log], [v2, [`input:${v1}`, `input:${v2}`, `change:${v2}`]], 'back the other way, and the release fires change once');
  log.length = 0;
  await drive([{ move: at(x + 100, y) }]);
  eq([el.value, log], [v2, []], 'a move after the release does nothing');
  const [x2, y2] = mid();
  const past = el.getBoundingClientRect();
  await drive([{ down: at(x2, y2) }, { move: at(past.right + 10, y2) }, { up: at(past.right + 10, y2) }]);
  eq([el.value, log.at(-1)], [100, 'change:100'], 'dragged past the end it is held at max');
  el.min = 25; await el.settled;
  const [x3, y3] = mid();
  await drive([{ down: at(x3, y3) }, { move: at(past.left - 10, y3) }, { up: at(past.left - 10, y3) }]);
  eq(el.value, 25, 'and past the start, at min');
  log.length = 0;
  const [x4, y4] = mid();
  await drive([{ down: at(x4, y4) }, { up: at(x4, y4) }]);
  eq(log, [], 'a press and a release in place fire nothing');
});

await test('ui-splitter: a press away from the handle\'s centre does not jump it: the first move carries it by the pointer\'s distance alone', async () => {
  // A step of a hundredth, so that half a handle (a few pixels of the room) is many steps: a handle that jumped its centre to the pointer would be off by that.
  // A wide handle (a page's own --splitter-handle-size), so that a press near its edge is far from its centre.
  const { el, handle, mid } = await rig('step="0.01"');
  el.style.setProperty('--splitter-handle-size', '24px');
  const room = 400 - 24;
  const [, y] = mid(), r = handle.getBoundingClientRect(), from = Math.round(r.left + 2);
  eq([r.width, r.width / 2 - (from - r.left) > 8], [24, true], 'first: the handle is 24 wide and the press is more than 8 pixels from its centre');
  await drive([{ down: [from, Math.round(y)] }, { move: [from + 40, Math.round(y)] }, { up: [from + 40, Math.round(y)] }]);
  near(el.value, 50 + (40 / room) * 100, 'the value moved by 40 pixels of the room, to a hundredth');
});

await test('ui-splitter: a drag right to left, and a stacked drag, follow the pointer', async () => {
  {
    const { el, room, mid } = await rig('', 'dir="rtl"');
    const [x, y] = mid();
    await drive([{ down: at(x, y) }, { move: at(x - 40, y) }, { up: at(x - 40, y) }]);
    eq(el.value, Math.round((0.5 + 40 / room) * 100), 'right to left: dragging left makes the start pane, on the right, larger');
    eq(part(el, 'start').getBoundingClientRect().right, el.getBoundingClientRect().right, 'the start pane is at the right');
  }
  {
    const { el, room, mid } = await rig('orientation="vertical"');
    const [x, y] = mid();
    await drive([{ down: at(x, y) }, { move: at(x, y + 40) }, { up: at(x, y + 40) }]);
    eq(el.value, Math.round((0.5 + 40 / room) * 100), 'stacked: dragging down makes the top pane larger');
  }
});

await test('ui-splitter: a refused beforechange leaves it where it was, from a key and from a drag that carries on', async () => {
  const { el, log, mid, room } = await rig();
  let refuse = true;
  const seen = [];
  el.addEventListener(BEFORECHANGE, (e) => { seen.push(e.detail.reason); if (refuse) e.preventDefault(); });
  part(el, 'handle').focus();
  await press('ArrowRight');
  eq([el.value, now(el), log, seen], [50, '50', [], ['step-key']], 'a refused key: nothing moved, nothing fired');
  const [x, y] = mid();
  await drive([{ down: at(x, y) }, { move: at(x + 40, y) }]);
  eq([el.value, log, seen.at(-1)], [50, [], 'drag'], 'a refused move: the handle stays');
  refuse = false;
  await drive([{ move: at(x + 20, y) }, { up: at(x + 20, y) }]);
  const v = Math.round((0.5 + 20 / room) * 100);
  eq([el.value, log], [v, [`input:${v}`, `change:${v}`]], 'the drag carried on: an allowed move, and the release commits it');
});

await test('ui-splitter: a cancelled touch drag puts the value back with one input and no change; a cancel before any move fires nothing', async () => {
  const { el, handle, log, mid, room } = await rig();
  const [x, y] = mid();
  const send = (type, init = {}) => handle.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, cancelable: true, pointerType: 'touch', button: 0, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1, clientX: x, clientY: y, ...init }));
  send('pointerdown'); send('pointermove', { clientX: x + 40 }); send('pointerup', { clientX: x + 40 });
  const v = Math.round((0.5 + 40 / room) * 100);
  eq([el.value, log], [v, [`input:${v}`, `change:${v}`]], 'first: a touch drag moves it and its release commits');
  log.length = 0;
  const [x2] = mid();
  send('pointerdown', { clientX: x2 }); send('pointermove', { clientX: x2 + 40 });
  const moved = el.value;
  eq([moved > v, log.length], [true, 1], 'a second touch drag has moved it, one input');
  send('pointercancel');
  eq([el.value, log], [v, [`input:${moved}`, `input:${v}`]], 'cancelled: the value is back, the last input heard carries it, no change');
  send('pointermove', { clientX: x2 + 80 }); send('pointerup', { clientX: x2 + 80 });
  eq([el.value, log.length], [v, 2], 'the drag is over: a later move and release do nothing');
  log.length = 0;
  send('pointerdown', { clientX: x2 }); send('pointercancel');
  eq(log, [], 'a cancel before any move fires nothing');
  send('pointerdown', { pointerId: 78, clientX: x2, isPrimary: false }); send('pointermove', { pointerId: 78, clientX: x2 + 40 });
  eq([el.value, log], [v, []], 'a second finger (not primary) drags nothing');
});

await test('ui-splitter: a mouse drag whose pointer is cancelled puts the value back too', async () => {
  const { el, handle, log, mid } = await rig();
  let id = null;
  handle.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  const [x, y] = mid();
  await drive([{ down: at(x, y) }, { move: at(x + 40, y) }]);
  eq([el.value > 50, log.length], [true, 1], 'first: dragged, one input');
  handle.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, isPrimary: true, bubbles: true, pointerType: 'mouse' }));
  eq([el.value, log.at(-1), log.some((l) => l.startsWith('change'))], [50, 'input:50', false], 'cancelled: back at 50, one input, no change');
  await drive([{ up: at(x + 40, y) }]);
  eq([el.value, log.some((l) => l.startsWith('change'))], [50, false], 'the real release after it commits nothing');
});

await test('ui-splitter: a key during a drag commits, and the release fires no second change for the same value', async () => {
  const { el, log, mid } = await rig();
  const [x, y] = mid();
  await drive([{ down: at(x, y) }]);
  await press('End');
  eq(log, ['input:100', 'change:100'], 'first: End during the press, input and change');
  await drive([{ up: at(x, y) }]);
  eq([el.value, log.length], [100, 2], 'the release is where the key left it: no change');
});

await test('ui-splitter: the actions step and snap; a property write fires nothing', async () => {
  const { el, log } = await rig('step="10"');
  eq([el.increment(), el.value], [true, 60], 'first: increment, one step');
  eq([el.decrement(), el.decrement(), el.value], [true, true, 40], 'decrement twice');
  eq([el.setValue(44), el.setValue(66), el.value], [false, true, 70], 'setValue snaps to a step: 44 is 40, the value it has, so no change; 66 is 70');
  eq(log.filter((l) => l.startsWith('change')).length, 4, 'one change for each that moved it');
  log.length = 0;
  el.value = 80;
  await el.settled;
  eq([el.value, now(el), log], [80, '80', []], 'a property write moves it and fires nothing');
  el.value = 7;
  eq(el.value, 10, 'read snapped to a step');
});

await test('ui-splitter: hidden hides the element and each part; the focus ring is drawn on the handle\'s edge (no offset, D66), and --splitter-focus-offset draws it inside', async () => {
  const wrap = await mount(`<div style="overflow:hidden;width:400px"><button>before</button><ui-splitter aria-label="Sidebar" style="height:100px">${panes}</ui-splitter></div>`);
  const el = wrap.querySelector('ui-splitter'), h = part(el, 'handle');
  eq([getComputedStyle(h).outlineStyle, h.matches(':focus-visible')], ['none', false], 'first: no ring');
  wrap.querySelector('button').focus();
  await press('Tab');
  const s = getComputedStyle(h);
  eq([document.activeElement === h, s.outlineStyle, s.outlineOffset], [true, 'solid', '0px'], `Tab onto the handle draws a ring on its edge (offset ${s.outlineOffset}, width ${s.outlineWidth})`);
  el.style.setProperty('--splitter-focus-offset', '-2px');
  eq(parseFloat(getComputedStyle(h).outlineOffset) + parseFloat(getComputedStyle(h).outlineWidth) <= 0, true, 'a page\'s offset of the ring\'s width, negated, draws it inside, where a clipping parent cannot cut it');
  el.style.removeProperty('--splitter-focus-offset');
  eq([h.getBoundingClientRect().width > 0, part(el, 'start').getBoundingClientRect().width > 0], [true, true], 'first: the parts are drawn');
  h.hidden = true; part(el, 'start').hidden = true;
  eq([h.getBoundingClientRect().width, part(el, 'start').getBoundingClientRect().width], [0, 0], 'a hidden handle and a hidden pane are not drawn');
  el.hidden = true;
  eq(el.getBoundingClientRect().height, 0, 'a hidden splitter is not drawn');
});

const abs = (path) => new URL(path, import.meta.url).href;
const frameOf = async (tokens, inner = `<ui-splitter aria-label="a" style="height:100px">${panes}</ui-splitter>`, read = null) => {
  const links = [...(tokens ? ['geometry', 'color', 'motion'].map((n) => `../../tokens/tokens.${n}.css`).concat('../../tokens/reset.css') : []), '../components/splitter/splitter.css'].map((h) => `<link rel="stylesheet" href="${abs(h)}">`).join('');
  const f = Object.assign(document.createElement('iframe'), { srcdoc: `<!doctype html>${links}<script type="module" src="${abs('../components/splitter/splitter.define.js')}"></script><body style="margin:0;font-size:16px"><div class="scope" style="font-size:16px;width:400px">${inner}</div>` });
  f.style.cssText = 'width:500px;height:200px;border:0;display:block';
  await new Promise((resolve) => { f.addEventListener('load', resolve, { once: true }); stage.append(f); });
  const d = f.contentDocument, w = f.contentWindow;
  await w.customElements.whenDefined('ui-splitter');
  const els = [...d.querySelectorAll('ui-splitter')];
  for (const e of els) await e.settled;
  const el = els[0];
  const h = el.querySelector('[data-part="handle"]');
  const out = read ? read(els) : [h.getBoundingClientRect().width, el.querySelector('[data-part="start"]').getBoundingClientRect().width, w.getComputedStyle(h).backgroundSize];
  f.remove();
  return out;
};
await test('ui-splitter: at 16px it measures the same with the token files and without', async () => {
  stage.replaceChildren();
  const withTokens = await frameOf(true), without = await frameOf(false);
  eq(withTokens, [7, 196.5, '1px 100%'], 'first: with the tokens, a 7px gutter, half of 393 for the start pane, a 1px line');
  eq(without, withTokens, 'without the tokens: the same');
});

await test('ui-splitter: panes with a font size of their own do not move the split, with the token files and without', async () => {
  stage.replaceChildren();
  const big = (v) => `<ui-splitter aria-label="a" value="${v}" style="height:60px"><div data-part="start" style="font-size:32px">N</div><div data-part="end" style="font-size:32px">C</div></ui-splitter>`;
  const widths = (els) => els.map((e) => ['start', 'handle', 'end'].map((n) => Math.round(e.querySelector(`:scope > [data-part="${n}"]`).getBoundingClientRect().width * 100) / 100));
  for (const tokens of [true, false]) {
    const got = await frameOf(tokens, big(100) + big(50) + big(0), widths);
    eq(got, [[393, 7, 0], [196.5, 7, 196.5], [0, 7, 393]], `${tokens ? 'with' : 'without'} the tokens, 32px panes in 16px text: at 100, 50 and 0 the panes share the 393 the 7px handle leaves`);
  }
});

await test('ui-splitter: with padding and a border on the element, the handle keeps up with the pointer', async () => {
  const root = await mount(`<div class="scope" style="font-size:14px;margin:20px;width:400px"><ui-splitter aria-label="Sidebar" step="0.01" style="height:80px;padding:0 20px;border:3px solid">${panes}</ui-splitter></div>`);
  const el = root.firstElementChild, h = part(el, 'handle');
  el.scrollIntoView(); await el.settled;
  const room = 400 - 2 * 20 - 2 * 3 - h.getBoundingClientRect().width;
  const r = h.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
  eq(Math.round(part(el, 'start').getBoundingClientRect().width * 100) / 100, Math.round(room / 2 * 100) / 100, 'first: the start pane is half the content box\'s room');
  await drive([{ down: [x, y] }, { move: [x + 100, y] }]);
  const moved = h.getBoundingClientRect().left - r.left;
  await drive([{ up: [x + 100, y] }]);
  near(el.value, 50 + (100 / room) * 100, 'the value moved by 100 pixels of the content box\'s room');
  eq(Math.abs(moved - 100) < 0.1, true, `the handle moved with the pointer: ${moved}`);
});

await test('ui-splitter: a drag across the panes selects no text, while held and after', async () => {
  getSelection().removeAllRanges();
  const root = await mount(`<div><p>Text above the splitter</p><ui-splitter aria-label="Sidebar" style="width:400px;height:60px"><div data-part="start">Navigation text here</div><div data-part="end">Content text over here and more of it</div></ui-splitter><p>Text below the splitter</p></div>`);
  const el = root.querySelector('ui-splitter'), r = part(el, 'handle').getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + 8);
  eq(getSelection().isCollapsed, true, 'first: nothing selected');
  await drive([{ down: [x, y] }, { move: [x + 60, y] }, { move: [x + 120, y + 2] }]);
  const held = [getSelection().toString(), getSelection().isCollapsed, el.value > 50];
  await drive([{ move: [x - 150, y + 2] }, { up: [x - 150, y + 2] }]);
  eq(held, ['', true, true], 'while the drag is held over the end pane: it moved, and nothing is selected');
  eq([getSelection().toString(), getSelection().isCollapsed], ['', true], 'after the release: nothing selected');
  // The guard is the drag's: a press in a pane still selects text as a page's own would.
  const t = part(el, 'end').getBoundingClientRect();
  await drive([{ down: [Math.round(t.left + 4), Math.round(t.top + 8)] }, { move: [Math.round(t.left + 80), Math.round(t.top + 8)] }, { up: [Math.round(t.left + 80), Math.round(t.top + 8)] }]);
  eq(getSelection().toString().length > 0, true, 'a drag inside a pane still selects its text');
  getSelection().removeAllRanges();
});

await test('ui-splitter: a move of another pointer during a drag moves nothing; the drag\'s own pointer still does', async () => {
  const { el, handle, log, mid, room } = await rig();
  const [x, y] = mid();
  const send = (type, init = {}) => handle.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, cancelable: true, pointerType: 'touch', button: 0, buttons: 1, clientX: x, clientY: y, ...init }));
  send('pointerdown');
  send('pointermove', { pointerId: 78, isPrimary: false, clientX: x + 40 });
  eq([el.value, log], [50, []], 'a second finger\'s move, while the first holds the drag: nothing');
  send('pointermove', { clientX: x + 40 });
  const v = Math.round((0.5 + 40 / room) * 100);
  eq([el.value, log], [v, [`input:${v}`]], 'the drag\'s own pointer moves it');
  send('pointerup', { clientX: x + 40, buttons: 0 });
});

await test('ui-splitter: the drag ends at a move with the primary button up, with one change, and a later move does nothing', async () => {
  const { el, handle, log, mid, room } = await rig();
  const [x, y] = mid();
  const send = (type, init = {}) => handle.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, cancelable: true, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y, ...init }));
  send('pointerdown'); send('pointermove', { clientX: x + 40 });
  const v = Math.round((0.5 + 40 / room) * 100);
  eq(log, [`input:${v}`], 'first: dragged, input');
  send('pointermove', { clientX: x + 80, buttons: 2 });
  eq([el.value, log], [v, [`input:${v}`, `change:${v}`]], 'a move with only another button down ends the drag: change, no following');
  send('pointermove', { clientX: x + 120 });
  eq([el.value, log.length], [v, 2], 'a later move with the button down again does nothing');
});

await test('ui-splitter: a drag whose capture is lost ends with one change, and a later move does nothing', async () => {
  const { el, handle, log, mid } = await rig();
  let id = null;
  handle.addEventListener('pointerdown', (e) => { id = e.pointerId; });
  const [x, y] = mid();
  await drive([{ down: [x, y] }, { move: [x + 40, y] }]);
  const v = el.value;
  eq([v > 50, log], [true, [`input:${v}`]], 'first: mid-drag, no change yet');
  handle.releasePointerCapture(id);
  // The browser delivers the lost capture with the next pointer event: a move that, followed, would leave the value where it is.
  await drive([{ move: [x + 40, y + 1] }]);
  await until(() => log.length === 2, 500);
  eq(log, [`input:${v}`, `change:${v}`], 'the lost capture ends the drag and commits');
  await drive([{ move: [x + 100, y] }, { up: [x + 100, y] }]);
  eq([el.value, log.length], [v, 2], 'later moves and the release do nothing');
});

await test('ui-splitter: touch-action lets a swipe along the handle scroll and keeps one across it for the drag', async () => {
  const wrap = await mount(`<ui-splitter aria-label="a">${panes}</ui-splitter><ui-splitter aria-label="b" orientation="vertical" style="height:200px">${panes}</ui-splitter>`);
  const [row, col] = stage.querySelectorAll('ui-splitter');
  eq([getComputedStyle(part(row, 'handle')).touchAction, getComputedStyle(part(col, 'handle')).touchAction], ['pan-y', 'pan-x'], 'side by side pan-y, stacked pan-x');
  void wrap;
});

// D66: the handle's ring is drawn at no offset; the handle stops --splitter-ring-room short of the element's edges along it, so a parent that clips does not cut the ring,
// and the panes keep their place.
await test('ui-splitter: the handle\'s ring, at no offset, is whole in a parent that clips, both orientations, and the panes fill the element, at 10, 14 and 22px', async () => {
  for (const f of [10, 14, 22]) for (const o of ['horizontal', 'vertical']) {
    const wrap = await mount(`<div class="scope" style="font-size:${f}px"><button>before</button><div style="overflow:hidden;width:400px;height:160px"><ui-splitter aria-label="Sidebar" orientation="${o}" style="height:160px"><div data-part="start">Nav</div><div data-part="end">Content</div></ui-splitter></div></div>`);
    const el = wrap.querySelector('ui-splitter'), h = el.querySelector('[data-part="handle"]');
    wrap.querySelector('button').focus();
    await press('Tab');
    eq(document.activeElement === h, true, `${f}px, ${o}: Tab is on the handle`);
    eq(ringCuts(h), [], `${f}px, ${o}: the ring is whole`);
    const b = el.getBoundingClientRect(), s = el.querySelector('[data-part="start"]').getBoundingClientRect(), e = el.querySelector('[data-part="end"]').getBoundingClientRect();
    eq(o === 'horizontal' ? [s.top, s.bottom, e.top, e.bottom] : [s.left, s.right, e.left, e.right], o === 'horizontal' ? [b.top, b.bottom, b.top, b.bottom] : [b.left, b.right, b.left, b.right], `${f}px, ${o}: the panes span the element`);
  }
});
