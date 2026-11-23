// act (stop, refusal, timeout, abort), refs, ambiguity, snapshot's cap, subscribe, registerTools.
import { createAgent, registerTools, agentTools, BEFORECHANGE, mount, wait, field, record, done, stage } from '/__fixtures.js';
const msg = (r) => (r.ok ? 'OK-RAN' : r.error.message);
const never = () => new Promise(() => {});

await record('a1 stop at a throwing step; later steps do not run', async () => {
  await mount(`${field('A')}${field('B')}<p-list aria-label="L" items="X|Y"></p-list>`);
  const r = await createAgent().act({ steps: [{ ref: 'A', action: 'setValue', args: ['1'] }, { ref: 'L', action: 'setValue', args: ['nope'] }, { ref: 'B', action: 'setValue', args: ['2'] }] });
  return { ok: r.ok, error: r.error, steps: r.steps.length, values: [...stage.children].map((e) => e.value) };
});
await record('a2 allow answers after the timeout: the action never runs', async () => {
  await mount(field('Slow'));
  let release;
  const r = await createAgent({ allow: () => new Promise((res) => { release = res; }), timeout: 30 }).act({ steps: [{ ref: 'Slow', action: 'setValue', args: ['x'] }] });
  release(true); await wait(20);
  return { msg: msg(r), value: stage.firstElementChild.value };
});
await record('a3 abort while allow waits, allow then says yes: not run; second step not run', async () => {
  await mount(field('Slow'));
  let release; const c = new AbortController();
  const p = createAgent({ allow: () => new Promise((res) => { release = res; }) }).act({ steps: [{ ref: 'Slow', action: 'setValue', args: ['x'] }, { ref: 'Slow', action: 'setValue', args: ['y'] }] }, { signal: c.signal });
  await wait(5); c.abort(); const r = await p; release(true); await wait(20);
  return { msg: msg(r), value: stage.firstElementChild.value, steps: r.steps };
});
await record('a4 abort between steps: step 1 ran, step 2 cancelled', async () => {
  await mount(`${field('A')}${field('B')}`);
  const c = new AbortController();
  stage.firstElementChild.addEventListener('change', () => c.abort());
  const r = await createAgent().act({ steps: [{ ref: 'A', action: 'setValue', args: ['1'] }, { ref: 'B', action: 'setValue', args: ['2'] }] }, { signal: c.signal });
  return { error: r.error, values: [...stage.children].map((e) => e.value) };
});
await record('a5 a step disables the next one\'s target; a refused nested change', async () => {
  await mount(`${field('A')}${field('B')}`);
  const [a, b] = stage.children;
  a.addEventListener('change', () => { b.disabled = true; });
  const r = await createAgent().act({ steps: [{ ref: 'A', action: 'setValue', args: ['1'] }, { ref: 'B', action: 'setValue', args: ['2'] }] });
  return { error: r.error, b: b.value };
});
await record('a6 odd input: no steps, steps not an array, a step with no ref, action constructor/remove', async () => {
  await mount(field('A'));
  const agent = createAgent();
  return [await agent.act({}), await agent.act({ steps: 'x' }), msg(await agent.act({ steps: [null] })), msg(await agent.act({ steps: [{ ref: 'A', action: 'remove' }] })), msg(await agent.act({ steps: [{ ref: 'A', action: 'constructor' }] })), stage.children.length].map((x) => (typeof x === 'object' ? JSON.stringify(x) : x));
});
await record('r1 refs: stable across snapshots, a move, removal and re-adding; a removed ref is gone and never given to a new element', async () => {
  await mount(`<div id="one">${field('A')}${field('B')}</div><div id="two"></div>`);
  const agent = createAgent();
  const [ra, rb] = agent.snapshot().map((c) => c.ref);
  const a = stage.querySelector('p-field');
  stage.querySelector('#two').append(a);
  const moved = agent.snapshot().map((c) => `${c.ref}:${c.label}`);
  a.remove();
  const gone = await agent.act({ steps: [{ ref: ra, action: 'setValue', args: ['x'] }] });
  stage.querySelector('#one').insertAdjacentHTML('beforeend', field('New'));
  const fresh = agent.snapshot().map((c) => `${c.ref}:${c.label}`);
  stage.querySelector('#one').prepend(a);
  const back = agent.snapshot().map((c) => `${c.ref}:${c.label}`);
  const again = await agent.act({ steps: [{ ref: ra, action: 'setValue', args: ['x'] }] });
  return { ra, rb, moved, gone: [gone.error, gone.steps], fresh, back, again: again.ok, other: createAgent().snapshot().map((c) => c.ref) };
});
await record('r2 ambiguity by label, by item and by kind lists every ref; by ref beats a label that looks like a ref', async () => {
  await mount(`${field('Ship to')}${field('Ship from')}${field('Ship')}<p-list aria-label="One" items="Red|Blue"></p-list><p-list aria-label="Two" items="Red|Green"></p-list><p-range aria-label="R1"></p-range><p-range aria-label="R2"></p-range>`);
  const agent = createAgent();
  const refs = agent.snapshot().map((c) => c.ref);
  return { refs, label: msg(await agent.act({ steps: [{ ref: 'ship', action: 'setValue', args: ['x'] }] })), item: msg(await agent.act({ steps: [{ ref: 'red', action: 'setValue', args: ['Red'] }] })), kind: msg(await agent.act({ steps: [{ ref: 'slider', action: 'setValue', args: [3] }] })), values: [...stage.children].map((e) => e.value) };
});
await record('r3 ambiguity: one of two is disabled (the able one is taken?)', async () => {
  await mount(`${field('Ship to', 'disabled')}${field('Ship from')}`);
  const r = await createAgent().act({ steps: [{ ref: 'ship', action: 'setValue', args: ['x'] }] });
  return { msg: msg(r), values: [...stage.children].map((e) => e.value) };
});
await record('s1 snapshot past 100: three open lists after position 100 are kept', async () => {
  await mount(`${Array.from({ length: 120 }, (_, i) => field(`F${i}`)).join('')}<p-list aria-label="O1" open items="A"></p-list>${field('Tail')}<p-list aria-label="O2" open items="A"></p-list><p-list aria-label="Closed" items="A"></p-list>`);
  const s = createAgent().snapshot();
  return { length: s.length, last: s.at(-1), tail: s.slice(-4, -1).map((c) => c.label), firstCut: s[97].label };
});
await record('u1 subscribe: one per gesture; refused: none; two subscribers; a throwing listener', async () => {
  await mount(`<p-toggle aria-label="T"></p-toggle>${field('N')}`);
  const [t, n] = stage.children;
  const agent = createAgent();
  const one = [], two = [];
  const off1 = agent.subscribe((c) => { one.push(c); throw new Error('listener boom'); });
  const off2 = agent.subscribe((c) => two.push(c));
  t.click(); await wait(0);
  const refuse = (e) => e.preventDefault();
  stage.addEventListener(BEFORECHANGE, refuse);
  t.click(); n.setValue('zzz');
  const viaAgent = await agent.act({ steps: [{ ref: 'N', action: 'setValue', args: ['q'] }] });
  await wait(0);
  stage.removeEventListener(BEFORECHANGE, refuse);
  const afterRefusals = [one.length, two.length];
  n.setValue('a'); n.setValue('b'); await wait(0);
  off1(); off2();
  return { afterRefusals, viaAgent: msg(viaAgent), one: one.map((c) => [c.key, c.previous, c.value]), two: two.map((c) => [c.key, c.previous, c.value]) };
});
await record('u2 subscribe on a commits key: all moves refused then released; a restore with no change, a property write, then a drag', async () => {
  await mount(`<p-range aria-label="Level" value="1"></p-range>`);
  const range = stage.firstElementChild;
  const heard = [];
  const off = createAgent().subscribe((c) => heard.push([c.previous, c.value, c.reason]));
  const refuse = (e) => e.preventDefault();
  stage.addEventListener(BEFORECHANGE, refuse);
  range.move(2); range.move(3); range.release(); await wait(0);
  stage.removeEventListener(BEFORECHANGE, refuse);
  const refused = heard.splice(0);
  range.move(2); range.move(1, false); await wait(0); // a cancelled drag: restored, no change event
  range.value = 50; // a script write, silent
  await wait(0);
  range.move(60); range.release(); await wait(0);
  return { refused, afterCancelledDrag: heard };
});
await record('w1 registerTools: the client signal cancels; unregister; order of the two allows; no agent allow and a confirm', async () => {
  await mount(`<div data-agent-confirm="Sends it">${field('To')}</div>${field('Free')}`);
  const tools = [];
  Object.defineProperty(document, 'modelContext', { configurable: true, value: { registerTool: (tool, options) => { tools.push([tool, options]); return Promise.resolve(); } } });
  const out = {};
  try {
    const order = [];
    const agent = createAgent({ allow: (s) => { order.push('agent'); return true; } });
    const un = registerTools(agent, { allow: (s) => { order.push(`tool:${s.confirm ?? ''}`); return true; } });
    const act = tools.find(([t]) => t.name === 'act')[0];
    out.ran = msg(await act.execute({ steps: [{ ref: 'To', action: 'setValue', args: ['x'] }] }, {}));
    out.order = order;
    out.direct = msg(await agent.act({ steps: [{ ref: 'Free', action: 'setValue', args: ['d'] }] }));
    out.orderAfterDirect = [...order];
    const bare = createAgent();
    registerTools(bare, { allow: () => never() });
    const act2 = tools.filter(([t]) => t.name === 'act')[1][0];
    const c = new AbortController();
    const p = act2.execute({ steps: [{ ref: 'To', action: 'setValue', args: ['y'] }] }, { signal: c.signal });
    await wait(5); c.abort();
    out.cancelled = msg(await p);
    out.bareDirect = msg(await bare.act({ steps: [{ ref: 'To', action: 'setValue', args: ['z'] }] }));
    out.snapshotIsArray = Array.isArray(tools[0][0].execute({}));
    out.keys = Object.keys(tools[0][0]);
    un(); out.aborted = tools[0][1].signal.aborted;
    out.to = stage.querySelector('p-field').value;
  } finally { delete document.modelContext; }
  return out;
});
done();
