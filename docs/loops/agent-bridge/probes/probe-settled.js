// Does act wait for el.settled? A fixture whose action holds a 40 ms promise that writes a marker when it ends.
import { createAgent, mount, wait, record, done, stage } from '/__fixtures.js';
import { UIElement, define } from '/kit/core/element.js';
class PHeld extends UIElement {
  static props = { value: String };
  static agent = { component: 'input', key: 'value', actions: ['setValue'] };
  setValue(v) { const ok = this.proposeChange('value', v, { reason: 'imperative' }); this.hold(wait(40).then(() => { this.dataset.late = v; })); return ok; }
}
define('p-held', PHeld);
await record('act resolves after a hold the action made (el.settled)', async () => {
  await mount('<p-held aria-label="H"></p-held>');
  const r = await createAgent().act({ steps: [{ ref: 'H', action: 'setValue', args: ['v'] }] });
  return { ok: r.ok, lateAtResolve: stage.firstElementChild.dataset.late ?? null };
});
done();
