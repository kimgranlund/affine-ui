import { effect as probeEffect } from '../core/signals.js';
await test('INFO effect2: does an effect that wrote disabled re-run when the slider value is written', async () => {
  const row = await mount('<div class="scope" style="font-size:14px;margin:20px"><ui-slider id="a" aria-label="Rig"></ui-slider></div>');
  const a = row.querySelector('#a');
  const locked = signal(false);
  let runs = 0;
  const stop = probeEffect(() => { runs++; a.disabled = locked.value; });
  await settled();
  const seen = ['start ' + runs];
  locked.value = true; await settled(); seen.push('locked ' + runs + ' ' + a.disabled);
  a.value = '10'; await settled(); seen.push('value written ' + runs + ' ' + a.disabled);
  a.disabled = false; await settled(); seen.push('other writer set false ' + runs + ' ' + a.disabled);
  a.value = '20'; await settled(); seen.push('value written again ' + runs + ' ' + a.disabled);
  stop();
  throw new Error(seen.join(' | '));
});

