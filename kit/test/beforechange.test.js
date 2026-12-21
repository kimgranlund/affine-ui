// The beforechange rows: every kit control's value change goes through UIElement.proposeChange (kit/core/element.js).
// Each file in ./beforechange/ is one control family. It exports `agents` (tag → what its `static agent` must hold) and
// a default array of rows. A row is data and one gesture; every assertion is here, so a rows file holds none.
//
//   name        the test's name, starting with the tag.
//   markup      mounted on the stage, fresh for each phase.
//   pick        (root) => the control; default: the root itself.
//   key         the property the control proposes (`checked`, `value`).
//   gesture     async (el) => …: a trusted gesture through drive() (a click at mid(el), focus then a key), or a script's
//               own act (el.click(), a property write, a form reset). Or, instead of a gesture:
//   action      [name, ...args]: calls el[name](...args) inside withSource(as); `as` defaults to 'agent', null is a script.
//   changes     the beforechange details expected, in order: [{ value, previous, reason, source, cancelable? }]
//               (cancelable defaults to true); [] means no beforechange.
//   state       (el) => what refusing must leave as it was (JSON-compared); default [el[key]].
//   Optional:
//   withEvent   an action that makes a click (a menu item's press): the detail carries that click.
//   returns     what an action returns; default true when `changes` is not empty.
//   log         further event types to hear on the control or inside it (`beforeinput` on a text part, `step`), in
//               the capture phase, so before the control's own listener; then `events` is required.
//   input       how each input is built: { ctor, composed, inputType, data }; default a plain Event, not composed.
//   events      the order of every event heard; default beforechange, input, change for each change.
//   refusedEvents  what is heard when every beforechange is refused; default the first beforechange alone.
//   refused     state after refusing; default the state before the gesture.
//   setup       async (el) => …, run on each fresh mount before anything is heard (a listener of the page's, typing first).
//   after       { of: (el) => …, is }: what `of` must read once an allowed run settled (JSON-compared).
//   changesState  a key the descriptor lists under `state` that the action must change (the select's `open`), for an
//               action that changes no value: such a row covers that action in the descriptor test.
//   only        'refused': the row is the refused test alone (where the allowed run differs by engine).
//
// Each row is two tests, "allowed" and "refused" (a row with no change, or with `only`, is one), and each tag one "descriptor" test, so
// every engine prints the same lines. Allowed asserts: what an action returns; each detail, its key, that it is frozen
// and the event's flags; that el[key] still reads `previous` during it; detail.event is an Event for a gesture (which
// one is not asserted), or absent for an action; the order of events; that each
// input with a new value comes after exactly one beforechange since the last input, whose detail.value is what el[key]
// reads at that input, and an input with no new value after none (a beforechange a listener of the row refused counts for
// none; a change with a new value and no input before it, a composition cut at blur, pairs as an input does); that no
// beforechange is left unannounced; `after` and `changesState`; how input
// and change are built; and that no element outside the control heard a beforechange, input or change (a control nested
// in another fires its own only). Refused asserts what is heard, what an action returns, and that state() is unchanged.
// Descriptor asserts `static agent` (`key`, if it has one, and `state` name properties; `actions` name methods), and
// that each action has an agent row on that tag that changes the value, or a key under `state` (any agent row, for a descriptor with no key). Last, every ui-<id> folder of
// kit/components/registry.ts whose class has a non-null `static agent` must be in some family's `agents`: a control's
// rows turn on when its class gains its descriptor, so a converted control cannot pass with an empty rows file.
import { stage, eq, test, mount } from './harness.js';
import { BEFORECHANGE, withSource } from '../core/change.js';
import * as toggle from './beforechange/toggle.js';
import * as text from './beforechange/text-field.js';
import * as slider from './beforechange/slider.js';
import * as select from './beforechange/select.js';
import * as radio from './beforechange/radio.js';
import { RadioContext } from '../components/radio-group/radio-group.js';
import { ContextRequestEvent } from '../core/context.js';

const families = [toggle, text, slider, select, radio];
// A component no family covers has its rows in ./beforechange/<id>.js, which imports its own define file (harness.js defines only the 18
// of FROZEN, kit/test/cases.js). check's static line fails on a class outside them whose static agent has a key and no such file.
{
  const registry = await (await fetch(new URL('../components/registry.ts', import.meta.url))).text();
  const covered = new Set(families.flatMap((f) => Object.keys(f.agents)));
  for (const [, id] of registry.matchAll(/from '\.\/([\w-]+)\/\1\.manifest\.ts'/g)) {
    if (covered.has(`ui-${id}`) || ['toggle', 'text-field', 'slider', 'select', 'radio'].includes(id)) continue;
    const url = new URL(`./beforechange/${id}.js`, import.meta.url);
    if ((await fetch(url, { method: 'HEAD' })).ok) families.push(await import(url.href));
  }
}
const CORE = [BEFORECHANGE, 'input', 'change'];
/** @type {Map<object, string>} The tag of each row's picked control, recorded when it is mounted. */
const tagOf = new Map();

/** Mounts a row and starts its logs: what the control heard, and any beforechange another element heard. */
const start = async (row) => {
  const root = await mount(row.markup);
  const el = row.pick ? row.pick(root) : root;
  tagOf.set(row, el.localName);
  if (row.setup) { await row.setup(el); await el.settled; }
  const log = [], strays = [];
  for (const type of [...CORE, ...(row.log ?? [])]) {
    el.addEventListener(type, (e) => {
      if (CORE.includes(type) ? e.target !== el : !el.contains(e.target)) return;
      log.push({ type, event: e, now: el[row.key], ctor: e.constructor.name, bubbles: e.bubbles, composed: e.composed, cancelable: e.cancelable, inputType: e.inputType ?? null, data: e.data ?? null, detail: e.detail });
    }, { capture: !CORE.includes(type) }); // a further type is heard as its dispatch starts, before the control's own listener
  }
  // Outside the control: a beforechange, an input or a change on any other element that is not inside it (a part's own native input is).
  const stray = (e) => { if (e.target !== el && !el.contains(e.target)) strays.push(`${e.type} on ${e.target.localName}`); };
  for (const type of CORE) document.addEventListener(type, stray, { capture: true });
  return { el, log, strays, stop: () => { for (const type of CORE) document.removeEventListener(type, stray, { capture: true }); } };
};

/** Runs the row's gesture or action, then waits for the control to settle. Returns what an action returned. */
const run = async (row, el) => {
  let returned;
  if (row.action) {
    const [name, ...args] = row.action;
    const call = () => el[name](...args);
    const as = 'as' in row ? row.as : 'agent';
    returned = as ? withSource(as, call) : call();
  } else await row.gesture(el);
  await el.settled;
  return returned;
};

const stateOf = (row, el) => JSON.parse(JSON.stringify(row.state ? row.state(el) : [el[row.key]]));
const plainInput = { ctor: 'Event', composed: false, inputType: null, data: null };

const allowed = async (row) => {
  const { el, log, strays, stop } = await start(row);
  try {
    let announced = el[row.key]; // the value the last input announced: before the gesture, the starting one
    const stateBefore = row.changesState ? el[row.changesState] : undefined;
    const returned = await run(row, el);
    if (row.action) eq(returned, row.returns ?? row.changes.length > 0, `${row.action[0]}() returns`);
    const proposals = log.filter((l) => l.type === BEFORECHANGE);
    eq(proposals.map(({ detail: { value, previous, reason, source } }) => ({ value, previous, reason, source })), row.changes.map(({ value, previous, reason, source }) => ({ value, previous, reason, source })), 'the beforechange details');
    proposals.forEach((p, i) => {
      eq(p.now, p.detail.previous, `el.${row.key} still reads previous during beforechange`);
      eq([p.detail.key, Object.isFrozen(p.detail), p.ctor, p.bubbles, p.composed, p.cancelable], [row.key, true, 'CustomEvent', true, true, row.changes[i].cancelable ?? true], 'its key, a frozen detail and the flags');
      const clicks = row.action && !row.withEvent; // withEvent: an action that clicks (ui-menu-item's press) passes the click it made
      eq(clicks ? p.detail.event === undefined : p.detail.event instanceof Event, true, clicks ? 'an action passes no event' : 'a gesture passes the event it handled');
    });
    eq(log.map((l) => l.type), row.events ?? row.changes.flatMap(() => CORE), 'the order of events heard');
    let pending = [];
    for (const l of log.filter((x) => CORE.includes(x.type))) {
      if (l.type === BEFORECHANGE) { if (!l.event.defaultPrevented) pending.push(l); continue; }
      if (l.type === 'change' && pending.length && !Object.is(l.now, announced)) {
        eq(pending.length, 1, `one beforechange before the change of ${JSON.stringify(l.now)}`);
        eq(pending[0].detail.value, l.now, 'detail.value is what the property reads at its change');
        announced = l.now; pending = [];
      }
      if (l.type === 'input') {
        const fresh = !Object.is(l.now, announced);
        eq(pending.length, fresh ? 1 : 0, fresh ? `one beforechange before the input of ${JSON.stringify(l.now)}` : 'no beforechange before an input that re-announces');
        if (fresh) eq(pending[0].detail.value, l.now, 'detail.value is what the property reads at its input');
        announced = l.now; pending = [];
      }
      const made = l.type === 'input' ? row.input ?? plainInput : plainInput;
      eq([l.ctor, l.bubbles, l.composed, l.inputType, l.data], [made.ctor, true, made.composed, made.inputType, made.data], `how ${l.type} is built`);
    }
    eq(pending.length, 0, 'every beforechange is announced by an input or a change');
    if (row.after) eq(JSON.parse(JSON.stringify(row.after.of(el))), row.after.is, 'what an allowed run leaves');
    if (row.changesState) eq(el[row.changesState] !== stateBefore, true, `${row.action?.[0] ?? 'the gesture'} changes ${row.changesState}`);
    eq(strays, [], 'no element outside the control heard a beforechange, input or change');
  } finally { stop(); }
};

const refused = async (row) => {
  const { el, log, stop } = await start(row);
  try {
    el.addEventListener(BEFORECHANGE, (e) => { if (e.target === el) e.preventDefault(); });
    const before = stateOf(row, el);
    const returned = await run(row, el);
    if (row.action) eq(returned, false, `${row.action[0]}() returns when refused`);
    eq(log.map((l) => l.type), row.refusedEvents ?? [...(row.events ?? CORE).slice(0, (row.events ?? CORE).indexOf(BEFORECHANGE)), BEFORECHANGE], 'what is heard when every beforechange is refused');
    eq(stateOf(row, el), row.refused ?? before, 'what refusing leaves');
  } finally { stop(); }
};

for (const family of families) {
  for (const row of family.default) {
    // A family may wrap each row (`around(fn)`): the carousel's rows ask for reduced motion, so a scroll is at once and no row waits out a glide.
    const around = family.around ?? ((fn) => fn());
    if (row.only !== 'refused') await test(`beforechange: ${row.name}, allowed`, () => around(() => allowed(row)));
    if (row.changes.length) await test(`beforechange: ${row.name}, refused`, () => around(() => refused(row)));
  }
  for (const [tag, expected] of Object.entries(family.agents)) {
    await test(`beforechange: ${tag}'s static agent, and an agent row for each of its actions`, async () => {
      const el = await mount(`<${tag}></${tag}>`);
      const descriptor = el.constructor.agent;
      eq(JSON.parse(JSON.stringify(descriptor)), expected, 'static agent');
      // A control with no value (ui-button: press) has no key; then only state and actions are checked.
      eq([...('key' in descriptor ? [descriptor.key] : []), ...(descriptor.state ?? [])].filter((p) => !(p in el)), [], 'key, if any, and state name properties');
      eq(descriptor.actions.filter((a) => typeof el[a] !== 'function'), [], 'actions name methods');
      const covered = family.default.filter((r) => r.action && ('as' in r ? r.as : 'agent') === 'agent' && tagOf.get(r) === tag && (r.changes.length || (r.changesState && descriptor.state?.includes(r.changesState)) || !('key' in descriptor))).map((r) => r.action[0]); // a value-less control's actions propose nothing
      eq(descriptor.actions.filter((a) => !covered.includes(a)), [], 'actions with no agent row on this tag that changes the value');
    });
  }
}
// RadioContext is exported and listed under the group's `provides`: a consumer's select(value), with one argument as before the
// change path, selects through it with reason `imperative` (it carries no event).
await test('beforechange: ui-radio-group: RadioContext select(value) with one argument selects', async () => {
  const group = await mount('<ui-radio-group aria-label="Plan" value="team"><ui-radio value="free">Free</ui-radio><ui-radio value="team">Team</ui-radio></ui-radio-group>');
  const heard = [];
  for (const type of CORE) group.addEventListener(type, (e) => heard.push(type === BEFORECHANGE ? [type, e.detail.value, e.detail.previous, e.detail.reason, e.detail.source] : [type]));
  let api = null;
  group.firstElementChild.dispatchEvent(new ContextRequestEvent(RadioContext, (s) => { api = s.value; }));
  eq(api !== null, true, 'the group answers a RadioContext request');
  api.select('free');
  await group.settled;
  eq([group.value, heard], ['free', [[BEFORECHANGE, 'free', 'team', 'imperative', 'programmatic'], ['input'], ['change']]], 'selected, through the change path');
});
await test('beforechange: every kit control whose static agent has a key is in a family\'s agents', async () => {
  const registry = await (await fetch(new URL('../components/registry.ts', import.meta.url))).text();
  const ids = [...registry.matchAll(/from '\.\/([\w-]+)\/\1\.manifest\.ts'/g)].map((m) => m[1]);
  eq(ids.length > 10, true, `the registry's folders are read (${ids.length})`);
  const listed = families.flatMap((f) => Object.keys(f.agents));
  const agents = ids.map((id) => `ui-${id}`).filter((tag) => customElements.get(tag)?.agent?.key != null);  // a change key: an agent with state and actions only (a popup's `open`) fires no beforechange and needs no rows
  eq(agents.filter((tag) => !listed.includes(tag)), [], 'a tag whose class has a static agent with a key and no rows family lists it');
});
stage.replaceChildren();
