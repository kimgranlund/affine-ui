import { effect as probeEffect } from '../core/signals.js';
// ---- reviewer probes (scratch; never committed) ----
const probeRig = async (markup) => {
  const row = await mount(markup);
  const a = row.querySelector('#a'), thumb = a.querySelector('[data-part="thumb"]');
  a.scrollIntoView();
  await settled();
  const log = [];
  for (const type of ['input', 'change']) a.addEventListener(type, () => log.push(type + ':' + a.value));
  const box = a.getBoundingClientRect(), tw = thumb.getBoundingClientRect().width, y = Math.round(box.top + box.height / 2);
  const at = (x) => Math.round(Math.min(1, Math.max(0, (x - box.left - tw / 2) / (box.width - tw))) * 100);
  return { row, a, log, box, y, at, x: (n) => Math.round(box.left + n) };
};
const PLAIN = '<div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig"></ui-slider></div>';
const FS = '<fieldset id="fs" style="border:0;padding:0;margin:0"><div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig"></ui-slider></div></fieldset>';
const freshDrag = async (r) => {
  const { a, log, y, x, at } = r;
  const n = log.length;
  await drive([{ down: [x(20), y] }, { move: [x(45), y] }, { up: [x(45), y] }]);
  eq([a.value, log.slice(n)], [String(at(x(45))), ['input:' + at(x(20)), 'input:' + at(x(45)), 'change:' + at(x(45))]], 'a fresh drag after it: input, input, change');
};
const dragThen = async (r, between) => {
  const { a, log, y, x, at } = r;
  let pid = null;
  a.addEventListener('pointerdown', (e) => (pid = e.pointerId));
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  eq([log, a.hasPointerCapture(pid)], [['input:' + at(x(30)), 'input:' + at(x(60))], true], 'first: the press and a move fired input, and the pointer is captured');
  await between(pid);
  await drive([{ move: [x(100), y] }, { up: [x(120), y] }]);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'the drag ended at the disable: the move and the release fire nothing');
  await freshDrag(r);
};

await test('PROBE fieldset: disable and re-enable in one task between two pointer events ends the drag', async () => {
  const r = await probeRig(FS);
  await dragThen(r, async (pid) => {
    r.row.disabled = true;
    const mid = [r.a.isDisabled, r.a.hasPointerCapture(pid)];
    r.row.disabled = false;
    eq([mid, r.a.isDisabled], [[true, false], false], 'disabled in between with the capture let go, enabled after');
  });
});

await test('PROBE fieldset: the same with a settle after', async () => {
  const r = await probeRig(FS);
  await dragThen(r, async () => { r.row.disabled = true; r.row.disabled = false; await settled(); });
});

await test('PROBE fieldset attribute: setAttribute then removeAttribute on the fieldset ends the drag', async () => {
  const r = await probeRig(FS);
  await dragThen(r, async () => { r.row.setAttribute('disabled', ''); r.row.removeAttribute('disabled'); });
});

await test('PROBE fieldset: disabled across a move and a settle, enabled before the release', async () => {
  const r = await probeRig(FS);
  const { a, log, y, x, at } = r;
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  r.row.disabled = true;
  await settled();
  await drive([{ move: [x(100), y] }]);
  r.row.disabled = false;
  await settled();
  await drive([{ move: [x(110), y] }, { up: [x(120), y] }]);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'nothing more fires');
  await freshDrag(r);
});

await test('PROBE attribute: setAttribute then removeAttribute on the slider ends the drag', async () => {
  const r = await probeRig(PLAIN);
  await dragThen(r, async (pid) => {
    r.a.setAttribute('disabled', '');
    const mid = [r.a.isDisabled, r.a.hasPointerCapture(pid)];
    r.a.removeAttribute('disabled');
    eq([mid, r.a.isDisabled], [[true, false], false], 'disabled in between with the capture let go, enabled after');
  });
});

await test('PROBE property: no settle between the toggle and the next pointer event', async () => {
  const r = await probeRig(PLAIN);
  await dragThen(r, async (pid) => {
    r.a.disabled = true;
    const mid = r.a.hasPointerCapture(pid);
    r.a.disabled = false;
    eq(mid, false, 'the capture is let go at the disable');
  });
});

await test('PROBE listener: the press\'s own input listener disables and re-enables', async () => {
  const r = await probeRig(PLAIN);
  const { a, log, y, x, at } = r;
  a.addEventListener('input', () => { a.disabled = true; a.disabled = false; }, { once: true });
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }, { up: [x(60), y] }]);
  eq([a.value, log], [String(at(x(30))), ['input:' + at(x(30))]], 'the drag ended inside the press: the move and the release fire nothing');
  await freshDrag(r);
});

await test('PROBE listener: a move\'s input listener disables and re-enables', async () => {
  const r = await probeRig(PLAIN);
  const { a, log, y, x, at } = r;
  await drive([{ down: [x(30), y] }]);
  a.addEventListener('input', () => { a.disabled = true; a.disabled = false; }, { once: true });
  await drive([{ move: [x(60), y] }, { move: [x(100), y] }, { up: [x(110), y] }]);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'the drag ended inside the move: later moves and the release fire nothing');
  await freshDrag(r);
});

await test('PROBE listener: a move\'s input listener disables and re-enables the fieldset', async () => {
  const r = await probeRig(FS);
  const { a, log, y, x, at } = r;
  await drive([{ down: [x(30), y] }]);
  a.addEventListener('input', () => { r.row.disabled = true; r.row.disabled = false; }, { once: true });
  await drive([{ move: [x(60), y] }, { move: [x(100), y] }, { up: [x(110), y] }]);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'the drag ended inside the move: later moves and the release fire nothing');
  await freshDrag(r);
});

await test('PROBE key: a key during the drag, then disable and re-enable: the release fires no second change', async () => {
  const r = await probeRig(PLAIN);
  const { a, log, y, x, at } = r;
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  a.disabled = true; a.disabled = false;
  if (document.activeElement !== a) a.focus();
  await drive([{ press: 'ArrowRight' }]);
  const v = at(x(60)) + 1;
  eq([a.value, log.slice(2)], [String(v), ['input:' + v, 'change:' + v]], 'a key after the ended drag still steps and commits');
  await drive([{ move: [x(100), y] }, { up: [x(120), y] }]);
  eq([a.value, log.length], [String(v), 4], 'and the move and the release fire nothing');
  await freshDrag(r);
});

await test('PROBE stays disabled: nothing fires, the dragged value stays, and enabling later does not revive the drag', async () => {
  const r = await probeRig(PLAIN);
  const { a, log, y, x, at } = r;
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  a.disabled = true;
  await settled();
  await drive([{ move: [x(100), y] }]);
  a.disabled = false;
  await settled();
  await drive([{ move: [x(110), y] }, { up: [x(120), y] }]);
  eq([a.value, log], [String(at(x(60))), ['input:' + at(x(30)), 'input:' + at(x(60))]], 'nothing more fires');
  await freshDrag(r);
});
await test('INFO focus after a disable and re-enable in one task during a drag', async () => {
  const r = await probeRig(PLAIN);
  const { a, y, x } = r;
  await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
  const before = document.activeElement === a;
  a.disabled = true; a.disabled = false;
  const after = document.activeElement === a;
  await drive([{ up: [x(60), y] }]);
  throw new Error('focused before the toggle: ' + before + ', after: ' + after);
});
// ---- end of reviewer probes ----

// ---- reviewer probes 2 (scratch) ----
await test('INFO effect: a page effect that writes disabled, run counts', async () => {
  const row = await mount('<fieldset id="fs" style="border:0;padding:0;margin:0"><div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig"></ui-slider></div></fieldset>');
  const a = row.querySelector('#a');
  const locked = signal(false);
  let runs = 0;
  const stop = probeEffect(() => { runs++; a.disabled = locked.value; });
  await settled();
  const seen = ['start ' + runs];
  locked.value = true; await settled(); seen.push('locked ' + runs + ' ' + a.disabled);
  a.disabled = false; await settled(); seen.push('other writer set false ' + runs + ' ' + a.disabled);
  locked.value = false; await settled(); seen.push('unlocked ' + runs + ' ' + a.disabled);
  row.disabled = true; await settled(); seen.push('fieldset on ' + runs + ' ' + a.isDisabled);
  row.disabled = false; await settled(); seen.push('fieldset off ' + runs + ' ' + a.isDisabled);
  a.value = '10'; await settled(); seen.push('value written ' + runs);
  if (typeof stop === 'function') stop();
  throw new Error(seen.join(' | '));
});

await test('PROBE cancel and lost capture after a disable and re-enable: nothing fires, the dragged value stays', async () => {
  const synth = (a, type, init = {}) => a.dispatchEvent(new PointerEvent(type, { pointerId: 77, isPrimary: true, bubbles: true, pointerType: 'touch', ...init }));
  for (const next of ['pointercancel', 'lostpointercapture', 'pointerup']) {
    const r = await probeRig(PLAIN);
    const { a, log, y, x, at } = r;
    synth(a, 'pointerdown', { button: 0, buttons: 1, clientX: x(30), clientY: y });
    synth(a, 'pointermove', { buttons: 1, clientX: x(60), clientY: y });
    const first = [...log];
    a.disabled = true; a.disabled = false;
    synth(a, next);
    eq([first, log.slice(first.length), a.value], [['input:' + at(x(30))], [], String(at(x(30)))], next + ' after the toggle (a synthetic pointer holds no capture, so its move is not followed)');
    await freshDrag(r);
  }
  {
    const r = await probeRig(PLAIN);
    const { a, log, y, x, at } = r;
    await drive([{ down: [x(30), y] }, { move: [x(60), y] }]);
    a.disabled = true; a.disabled = false;
    a.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, isPrimary: true, bubbles: true }));
    eq([log, a.value], [['input:' + at(x(30)), 'input:' + at(x(60))], String(at(x(60)))], 'a real drag, the toggle, then a cancel: no input for a restored value, and the dragged value stays');
    await drive([{ up: [x(60), y] }]);
    eq(log.length, 2, 'and the release fires nothing');
    await freshDrag(r);
  }
});

await test('PROBE before connect and markup: a disabled slider made every way does not throw and is disabled', async () => {
  const made = document.createElement('ui-slider');
  made.disabled = true;
  made.setAttribute('aria-label', 'Made');
  stage.replaceChildren(made);
  await settled();
  const row = await mount('<fieldset disabled><ui-slider id="a" aria-label="In"></ui-slider><ui-slider id="b" aria-label="Own" disabled></ui-slider></fieldset>');
  eq([made.isDisabled, row.querySelector('#a').isDisabled, row.querySelector('#b').isDisabled, row.querySelector('#a').matches(':state(disabled)')], [true, true, true, true], 'all disabled');
});
// ---- end of reviewer probes 2 ----
