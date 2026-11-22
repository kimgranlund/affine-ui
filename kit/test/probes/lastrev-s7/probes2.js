// ---- reviewer probes 2 (scratch) ----
await test('INFO effect: a page effect that writes disabled, run counts', async () => {
  const row = await mount('<fieldset id="fs" style="border:0;padding:0;margin:0"><div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig"></ui-slider></div></fieldset>');
  const a = row.querySelector('#a');
  const locked = signal(false);
  let runs = 0;
  const stop = effect(() => { runs++; a.disabled = locked.value; });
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
