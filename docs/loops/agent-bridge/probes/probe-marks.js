// The three marks: confirm (bare, on a pressed button, by ref and kind), secret (errors, state, changes), hidden (text in names).
import { createAgent, BEFORECHANGE, mount, wait, field, record, done, stage } from '/__fixtures.js';
const msg = (r) => (r.ok ? 'OK-RAN' : r.error.message);

await record('1 bare data-agent-confirm, no allow', async () => {
  await mount(`<div data-agent-confirm>${field('Name')}</div>`);
  const agent = createAgent();
  const snap = agent.snapshot()[0];
  const r = await agent.act({ steps: [{ ref: 'Name', action: 'setValue', args: ['x'] }] });
  return { confirmInSnapshot: snap.confirm ?? null, act: msg(r), valueNow: stage.querySelector('p-field').value };
});
await record('1b data-agent-confirm="" and "  ", no allow', async () => {
  await mount(`<div data-agent-confirm="">${field('A')}</div><div data-agent-confirm="  ">${field('B')}</div>`);
  const agent = createAgent();
  const r1 = await agent.act({ steps: [{ ref: 'A', action: 'setValue', args: ['x'] }] });
  const r2 = await agent.act({ steps: [{ ref: 'B', action: 'setValue', args: ['x'] }] });
  return { A: msg(r1), B: msg(r2), snap: agent.snapshot().map((c) => c.confirm ?? null) };
});
await record('2 confirm on the pressed button itself, owner unmarked, no allow', async () => {
  await mount(`<p-box aria-label="Tools"><p-button>Save</p-button><p-button data-agent-confirm="Deletes the project">Delete</p-button></p-box>`);
  const agent = createAgent();
  const r = await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Delete'] }] });
  return { act: msg(r), presses: stage.querySelectorAll('p-button')[1].presses ?? 0, snapshotConfirm: agent.snapshot()[0].confirm ?? null };
});
await record('2b confirm on a wrapper between owner and button, no allow', async () => {
  await mount(`<p-box aria-label="Tools"><p-button>Save</p-button><div data-agent-confirm="Deletes the project"><p-button>Delete</p-button></div></p-box>`);
  const agent = createAgent();
  const r = await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Delete'] }] });
  return { act: msg(r), presses: stage.querySelectorAll('p-button')[1].presses ?? 0 };
});
await record('2c the same with an allow: is it told confirm?', async () => {
  await mount(`<p-box aria-label="Tools"><div data-agent-confirm="Deletes the project"><p-button>Delete</p-button></div></p-box>`);
  const asked = [];
  const r = await createAgent({ allow: (s) => { asked.push(s); return true; } }).act({ steps: [{ ref: 'Tools', action: 'press', args: ['Delete'] }] });
  return { act: msg(r), asked };
});
await record('3 confirm by ref, by kind, by item, all without allow', async () => {
  await mount(`<div data-agent-confirm="Careful">${field('Name')}<p-range aria-label="Level" value="1"></p-range><p-list aria-label="Plan" items="Free|Pro"></p-list><p-button>Go</p-button></div>`);
  const agent = createAgent();
  const s = agent.snapshot();
  const out = {};
  out.byRef = msg(await agent.act({ steps: [{ ref: s[0].ref, action: 'setValue', args: ['x'] }] }));
  out.byKind = msg(await agent.act({ steps: [{ ref: 'slider', action: 'setValue', args: [5] }] }));
  out.byItem = msg(await agent.act({ steps: [{ ref: 'pro', action: 'setValue', args: ['Pro'] }] }));
  out.button = msg(await agent.act({ steps: [{ ref: 'Go', action: 'press' }] }));
  out.values = [...stage.querySelectorAll('p-field,p-range,p-list')].map((e) => e.value);
  out.presses = stage.querySelector('p-button').presses ?? 0;
  return out;
});
await record('4 secret: an action that throws with the value in its message', async () => {
  await mount(`<div data-agent-secret>${field('Token', 'value="hunter2"')}</div>`);
  const r = await createAgent().act({ steps: [{ ref: 'Token', action: 'check' }] });
  return r.error;
});
await record('4b secret: a state key that repeats the value (errors)', async () => {
  await mount(`<div data-agent-secret>${field('Token', 'value="hunter2" show-errors')}</div>${field('Other')}`);
  const agent = createAgent();
  const snap = agent.snapshot()[0];
  const r = await agent.act({ steps: [{ ref: 'Token', action: 'setValue', args: ['abc'] }] });
  return { snapshot: snap, changes: r.steps[0]?.changes, values: r.values };
});
await record('4c secret: an action that returns the value (result)', async () => {
  await mount(`<div data-agent-secret>${field('Token', 'value="hunter2"')}</div>`);
  const r = await createAgent().act({ steps: [{ ref: 'Token', action: 'echo' }] });
  return r.steps;
});
await record('5 secret: a filled value changed to another filled value', async () => {
  await mount(`${field('Pass', 'autocomplete="current-password" value="old"')}`);
  const r = await createAgent().act({ steps: [{ ref: 'Pass', action: 'setValue', args: ['new'] }] });
  return { ok: r.ok, steps: r.steps, now: stage.querySelector('p-field').value };
});
await record('5b secret patterns', async () => {
  await mount(`${field('a', 'type="password" value="v"')}${field('b', 'autocomplete="cc-number" value="v"')}${field('c', 'autocomplete="section-pay NEW-PASSWORD" value="v"')}${field('d', 'autocomplete="username" value="v"')}${field('e', 'autocomplete="one-time-code" value="v"')}${field('f', 'type="text" autocomplete="off" value="v"')}`);
  return createAgent().snapshot().map((c) => `${c.label}=${c.value}`);
});
await record('6 hidden text inside a name: aria-labelledby into a hidden region; a hidden span in a label; in a button', async () => {
  await mount(`<section data-agent-hidden><span id="hid">Salary of Ada 90000</span></section><p-field aria-labelledby="hid"></p-field>
    <span id="lab">Notes <span data-agent-hidden>internal: fire Bob</span></span><p-field aria-labelledby="lab"></p-field>
    <p-box aria-label="Tools"><p-button>Send <span data-agent-hidden>to legal</span></p-button></p-box>
    <p-button>Alone <span data-agent-hidden>hidden words</span></p-button>`);
  const s = createAgent().snapshot();
  return s.map((c) => ({ label: c.label ?? null, buttons: c.buttons }));
});
await record('6b hidden: by kind, by item, press of a hidden button, root inside hidden, subscribe', async () => {
  await mount(`<section data-agent-hidden><p-range aria-label="Level" value="1"></p-range><p-list aria-label="Plan" items="Free|Pro"></p-list></section>
    <p-box aria-label="Tools"><p-button data-agent-hidden>Nuke</p-button><div data-agent-hidden><p-button>Wipe</p-button>${field('Inside box')}</div></p-box>`);
  const agent = createAgent();
  const out = {};
  out.snapshot = agent.snapshot();
  out.byKind = msg(await agent.act({ steps: [{ ref: 'slider', action: 'setValue', args: [5] }] }));
  out.byItem = msg(await agent.act({ steps: [{ ref: 'pro', action: 'setValue', args: ['Pro'] }] }));
  out.press = msg(await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Nuke'] }] }));
  out.press2 = msg(await agent.act({ steps: [{ ref: 'Tools', action: 'press', args: ['Wipe'] }] }));
  out.within = await agent.query({ within: 'Plan' });
  out.inner = createAgent({ root: stage.querySelector('section p-list') }).snapshot();
  out.innerRoot = createAgent({ root: stage.querySelector('section') }).snapshot();
  const heard = [];
  const off = agent.subscribe((c) => heard.push(c));
  const range = stage.querySelector('p-range');
  range.move(2); range.release();
  stage.querySelector('p-list').setValue('pro');
  await wait(0);
  off();
  out.heard = heard;
  out.values = [range.value, stage.querySelector('p-list').value, [...stage.querySelectorAll('p-button')].map((b) => b.presses ?? 0)];
  return out;
});
await record('6c hidden while a drag is under way: reported at change?', async () => {
  await mount(`<section><p-range aria-label="Level" value="1"></p-range>${field('F')}</section>`);
  const agent = createAgent();
  const heard = [];
  const off = agent.subscribe((c) => heard.push(c));
  const range = stage.querySelector('p-range');
  range.move(2);
  await wait(0);
  stage.querySelector('section').setAttribute('data-agent-hidden', '');
  range.move(3); range.release();
  stage.querySelector('p-field').setValue('typed while hidden');
  await wait(0);
  off();
  return heard;
});
done();
