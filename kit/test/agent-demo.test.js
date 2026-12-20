// Lane C, step C2 (docs/loops/agent-bridge/plan.md): the demo is agent-ready. An iframe loads /demo/ and the bridge
// (kit/core/agent.js) runs on its document, imported in the frame's own realm: a copy from this page would have its own
// change.js (withSource('agent') would never reach the demo's controls) and its own Element and Node.
// The frame sits outside #stage, which test() clears, and is the demo's own markup with one classic script first that
// hears console.error, error and unhandledrejection from before any module runs (srcdoc with <base href="/demo/">).
// demo-rating and demo-tier-note are the page's own elements and out of scope.
import { eq, test } from './harness.js';

const started = performance.now();

/** What each kind lets an agent do, written out: a descriptor that loses an action fails here, not silently. */
const ACTIONS = {
  input: ['setValue', 'clear'], textarea: ['setValue', 'clear'], 'number-input': ['setValue', 'increment', 'decrement', 'clear'],
  select: ['setValue', 'setValues', 'setOpen', 'close'], slider: ['setValue', 'increment', 'decrement'], checkbox: ['setChecked', 'toggle'], switch: ['setChecked', 'toggle'],
  'radio-group': ['setValue', 'select'], button: ['press'],
  // The kinds of the sections since (menus to the command palette): what each lets an agent do, as its descriptor says today.
  disclosure: ['setOpen', 'toggle'], 'menu-item': ['setChecked', 'press'], tabs: ['setValue', 'select'], carousel: ['setValue', 'select'], listbox: ['setValue', 'setValues'],
  combobox: ['setValue', 'clear', 'setValues'], 'checkbox-group': ['setValues'], 'toggle-group': ['setValue', 'setValues', 'press'], tree: ['setValue', 'select'], 'tree-item': ['toggle', 'expand', 'collapse'],
  calendar: ['setValue', 'clear'], 'date-picker': ['setValue', 'clear'], otp: ['setValue', 'clear'], treegrid: ['expand', 'collapse', 'toggle'], splitter: ['setValue', 'increment', 'decrement'], upload: ['clear'],
};
/** The kinds whose role this file reads from the DOM (OPERABLE below), so that "a person can operate it" is judged for them; the others are held to count, order, label and actions. */
const ROLE_KINDS = new Set(['input', 'textarea', 'number-input', 'select', 'slider', 'checkbox', 'switch', 'radio-group', 'button']);
/** The kit tags that carry a value an agent can change, and the property it lives in. */
const KEYED = { 'ui-input': 'value', 'ui-textarea': 'value', 'ui-number': 'value', 'ui-select': 'value', 'ui-slider': 'value', 'ui-checkbox': 'checked', 'ui-switch': 'checked', 'ui-radio-group': 'value' };
/** Roles a person operates. A text control's role is on its text part, a radio's belongs to its group. */
const OPERABLE = new Set(['button', 'checkbox', 'switch', 'radiogroup', 'combobox', 'slider', 'textbox', 'spinbutton']);
const BY_CONTENT = new Set(['button', 'checkbox', 'switch', 'radio', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'treeitem']);

const html = await (await fetch('/demo/')).text();
const prelude = `<base href="${new URL('/demo/', location.href).href}"><script>window.__heard = []; window.__early = document.readyState;
const e0 = console.error.bind(console); console.error = (...a) => { window.__heard.push('console.error: ' + a.map(String).join(' ')); e0(...a); };
addEventListener('error', (e) => window.__heard.push('error: ' + (e.message || e.target?.src || e.target?.href || e.type)), true);
addEventListener('unhandledrejection', (e) => window.__heard.push('unhandledrejection: ' + (e.reason?.message ?? e.reason)));
addEventListener('invalid', (e) => e.preventDefault(), true);</script>`;
const frame = Object.assign(document.createElement('iframe'), { srcdoc: html.replace(/<head>/i, `<head>${prelude}`) });
frame.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:900px;border:0;opacity:0;pointer-events:none';
const loaded = new Promise((r) => frame.addEventListener('load', r, { once: true }));
document.body.append(frame);
await loaded;
const win = /** @type {any} */ (frame.contentWindow), doc = /** @type {Document} */ (frame.contentDocument);
const later = (ms = 0) => new Promise((r) => win.setTimeout(r, ms));
// Every kit tag the demo uses is defined, then the frame's own settle.
for (const tag of ['ui-input', 'ui-select', 'ui-slider', 'ui-radio-group', 'ui-button']) await win.customElements.whenDefined(tag);
for (let n = 0; n < 3; n++) await later();
const { createAgent } = await win.eval(`import(${JSON.stringify(new URL('/kit/core/agent.js', location.href).href)})`);
// The whole page: the default limit of 100 would cut it, and this test reads every control. The default's own behaviour is the last test.
const agent = createAgent({ root: doc, limit: Infinity });

/** The node that carries the role, and the role. */
const roleNode = (el) => {
  const part = el.querySelector(':scope > [data-part="text"]');
  if (part) return { node: part, role: part.getAttribute('role') };
  return { node: el, role: el.getAttribute('role') ?? el.internals?.role ?? null };
};
/** The accessible name as accname 1.2 orders it, from the role-bearing node: labelledby, aria-label, labels, content. */
const accName = (el) => {
  const { node, role } = roleNode(el);
  const text = (n) => {
    let s = '';
    for (const c of n.childNodes) if (c.nodeType === 3) s += c.data; else if (c.nodeType === 1 && c.getAttribute('aria-hidden') !== 'true' && !c.hidden) s += text(c);
    return s;
  };
  const tidy = (s) => s.replace(/\s+/g, ' ').trim();
  const ids = (node.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean).map((id) => doc.getElementById(id)).filter(Boolean);
  if (ids.length) return tidy(ids.map(text).join(' '));
  if (node.getAttribute('aria-label')?.trim()) return tidy(node.getAttribute('aria-label'));
  const labels = [...(node.labels ?? el.labels ?? [])];
  if (labels.length) return tidy(labels.map(text).join(' '));
  return BY_CONTENT.has(role) ? tidy(text(node)) : '';
};
/** Outside an open modal dialog: the platform makes it inert. */
const blocked = (el) => [...doc.querySelectorAll('dialog')].some((d) => d.matches(':modal') && !d.contains(el));
/** The kit controls a person can operate, found by role and visibility, not by the bridge's descriptors. */
const operable = () => {
  const out = new Set();
  for (const el of doc.querySelectorAll('*')) {
    if (!el.localName.startsWith('ui-') || !el.checkVisibility({ visibilityProperty: true }) || el.closest('[inert]') || blocked(el)) continue;
    if (el.constructor.agent?.component === 'button' && ownerOf(el)) continue; // a button of another listed element is that element's, as the bridge reads it
    const { role } = roleNode(el);
    if (OPERABLE.has(role)) out.add(el);
  }
  return out;
};
/** The closest ancestor with a descriptor: the bridge's own rule (kit/core/agent.js `owner`) for a button that is part of another element. */
const ownerOf = (el) => { for (let n = el.parentElement; n; n = n.parentElement) if (n.constructor.agent) return n; return null; };
/** Every kit element with a descriptor, rendered or not, that is not a button inside another listed element. */
const described = () => [...doc.querySelectorAll('*')].filter((el) => el.constructor.agent && !(el.constructor.agent.component === 'button' && ownerOf(el)));
/** The snapshot, and each entry's element, matched by document order: the rendered ones (the bridge lists in order). */
const listed = () => {
  const snap = agent.snapshot();
  const els = described().filter((el) => el.checkVisibility({ visibilityProperty: true }));
  return { snap, els, entry: new Map(els.map((el, i) => [el, snap[i]])) };
};

await test('agent-demo: the frame was heard from before any module ran, and the bridge loads in its realm', async () => {
  eq(win.__early, 'loading', 'the listeners were attached while the document was loading');
  eq(typeof createAgent, 'function', 'createAgent from the frame');
});

const { snap, els, entry } = listed();
const dialog = doc.querySelector('#demo-dialog');
const inDialog = [...dialog.querySelectorAll('ui-button')];
/** Whether a snapshot holds exactly the operable controls, in order: the problems, or []. */
const exactly = ({ snap, els, entry }) => {
  const bad = [];
  if (snap.length !== els.length) bad.push(`${snap.length} entries for ${els.length} rendered kit elements`);
  els.forEach((el, i) => { if (snap[i]?.component !== el.constructor.agent.component) bad.push(`entry ${i} is not ${el.localName}`); });
  const want = operable();
  for (const el of want) if (!entry.has(el)) bad.push(`missing ${el.localName} ${accName(el)}`);
  for (const el of els) if (ROLE_KINDS.has(entry.get(el)?.component) && !want.has(el) && entry.get(el)?.actions.length) bad.push(`${el.localName} ${accName(el)} takes ${entry.get(el).actions} but a person cannot operate it`);
  return bad;
};

await test('agent-demo: snapshot lists every operable kit control, in document order, no more entry, and not the closed dialog\'s buttons', async () => {
  eq(snap.some((c) => c.ref === 'more'), false, 'no more entry');
  eq(exactly({ snap, els, entry }), [], 'snapshot against the operable controls');
  eq(snap.some((c) => c.label === 'Delete'), false, 'the closed dialog\'s Delete is not listed');
  eq(inDialog.every((b) => !els.includes(b)), true, 'none of the closed dialog\'s buttons is a rendered element');
  eq(els.filter((el) => el.closest('[hidden]')).length, 0, 'nothing listed sits inside [hidden]');
  eq(els.some((el) => el.closest('demo-rating, demo-tier-note')), false, 'the page\'s own elements are not listed');
});

await test('agent-demo: the default limit of 100 still ends the list in a more entry past 100, or lists all', async () => {
  const cut = createAgent({ root: doc }).snapshot();
  const count = els.length;
  if (count > 100) eq([cut.length, cut.at(-1).component, cut.at(-1).more], [101, 'more', count - 100], `${count} controls: the default cuts at 100 and counts the rest`);
  else eq([cut.length, cut.some((c) => c.ref === 'more')], [count, false], `${count} controls: the default lists all`);
});

await test('agent-demo: every listed component has a non-empty label equal to its accessible name', async () => {
  const bad = els.map((el) => [el, entry.get(el).label, accName(el)]).filter(([, label, name]) => !label || label !== name).map(([el, label, name]) => `${el.localName}: label ${JSON.stringify(label)}, name ${JSON.stringify(name)}`);
  eq(bad, [], 'labels that are empty or not the accessible name');
});

await test('agent-demo: each kind\'s actions are the ones written out here', async () => {
  const bad = els.filter((el) => !el.isDisabled && !el.disabled).map((el) => entry.get(el)).filter((c) => JSON.stringify(c.actions) !== JSON.stringify(ACTIONS[c.component])).map((c) => `${c.ref} ${c.component}: ${c.actions.join(',')} (written out: ${ACTIONS[c.component]?.join(',')})`);
  eq(bad, [], 'actions that differ');
  eq(Object.keys(ACTIONS).every((k) => snap.some((c) => c.component === k)), true, 'every kind is on the demo');
});

await test('agent-demo: query finds a control by its label', async () => {
  for (const [el, text] of [[doc.querySelector('#scheme'), 'Scheme'], [doc.querySelector('#size'), 'Font size'], [doc.querySelector('ui-textarea[name=note]'), 'Note'], [doc.querySelector('ui-number[name=replicas]'), 'Replicas']]) {
    const found = await agent.query({ text });
    eq(Array.isArray(found) && found.some((c) => c.ref === entry.get(el).ref), true, `query "${text}" holds ${entry.get(el).ref}`);
  }
});

/** The arguments for one action that changes this element now; null when the element cannot be changed by it. */
const argsFor = (el, action) => {
  const key = KEYED[el.localName], v = el[key];
  if (action === 'clear') return [];
  if (action === 'setOpen') return [true];
  if (action === 'setChecked') return [!v];
  if (action === 'toggle' || action === 'increment' || action === 'decrement') return [];
  if (el.localName === 'ui-select' || el.localName === 'ui-radio-group') {
    const other = el.items().find((i) => i.value !== v && !i.disabled);
    return action === 'select' ? [other.value] : [other.label];
  }
  if (el.localName === 'ui-number' || el.localName === 'ui-slider') return [String(Math.min(Number(el.max), Number(v || el.min) + 2 * (Number(el.step) || 1)))];
  return [el.getAttribute('type') === 'email' ? 'agent@example.com' : 'Typed by an agent'];
};

await test('agent-demo: one act per action changes each keyed control, and a beforechange with source agent is heard on it', async () => {
  const bad = [];
  for (const el of els.filter((e) => KEYED[e.localName])) {
    const key = KEYED[el.localName], { ref } = entry.get(el);
    for (const action of ACTIONS[entry.get(el).component]) {
      if (action === 'setValues' && el.multiple === false) continue; // a control of one value refuses it, as its manifest says; the rows of beforechange drive it with `multiple`
      const args = argsFor(el, action), before = el[key];
      const states = el.constructor.agent.state ?? [], stateBefore = Object.fromEntries(states.map((k) => [k, el[k]]));
      const heard = [];
      const hear = (e) => { if (e.target === el) heard.push(e.detail); };
      doc.addEventListener('beforechange', hear, true);
      const out = await agent.act({ steps: [{ ref, action, args }] });
      doc.removeEventListener('beforechange', hear, true);
      const what = `${el.localName} ${ref} ${action}(${args.join(',')})`;
      if (!out.ok) { bad.push(`${what}: ${out.error.message}`); continue; }
      const changes = out.steps[0]?.changes ?? [];
      // The descriptor says which: an action that changes its `key` is a value action; one that changes a key under `state` changes that state and asks no beforechange.
      const stateKey = changes.find((c) => c.key !== key && states.includes(c.key))?.key;
      if (stateKey && !changes.some((c) => c.key === key)) {
        if (Object.is(el[stateKey], stateBefore[stateKey])) bad.push(`${what}: ${stateKey} still ${JSON.stringify(stateBefore[stateKey])}`);
        if (!changes.some((c) => c.key === stateKey && JSON.stringify(c.value) === JSON.stringify(el[stateKey]))) bad.push(`${what}: changes ${JSON.stringify(changes)}, ${stateKey} reads ${JSON.stringify(el[stateKey])}`);
        if (heard.length) bad.push(`${what}: a state change heard beforechange ${JSON.stringify(heard.map((d) => d.key))}`);
        if (!Object.is(el[key], before)) bad.push(`${what}: ${key} changed too`);
        continue;
      }
      if (Object.is(el[key], before)) bad.push(`${what}: ${key} still ${JSON.stringify(before)}`);
      if (!heard.some((d) => d.source === 'agent' && d.key === key && d.reason === 'imperative')) bad.push(`${what}: heard ${JSON.stringify(heard.map((d) => [d.key, d.source, d.reason]))}`);
      if (!changes.some((c) => c.key === key && JSON.stringify(c.value) === JSON.stringify(el[key]))) bad.push(`${what}: changes ${JSON.stringify(out.steps[0]?.changes)}`);
    }
  }
  eq(bad, [], 'acts that did not change their control');
});

/** One cheap, safe act for some of the kinds of the sections since: the action, its arguments, how the page reads the change, and the call that puts it back. */
const LATER = [
  ['otp', 'ui-otp', 'setValue', ['654321'], (el) => el.value, '654321', ['setValue', ['']]],
  ['date-picker', 'ui-date-picker', 'setValue', ['2026-12-10'], (el) => el.value, '2026-12-10', ['clear', []]],
  ['calendar', 'ui-calendar', 'setValue', ['2026-12-09'], (el) => el.value, '2026-12-09', ['setValue', ['2026-12-04']]],
  ['tabs', 'ui-tabs', 'select', ['team'], (el) => el.value, 'team', ['select', ['overview']]],
  ['disclosure', 'ui-disclosure:not([open]):not(ui-accordion *):not(header *)', 'toggle', [], (el) => el.open, true, ['toggle', []]],
];
await test('agent-demo: one act on the date, code, tab and disclosure kinds changes the control, and the same act puts it back', async () => {
  const bad = [];
  for (const [kind, selector, action, args, read, want, [undo, undoArgs]] of LATER) {
    const el = doc.querySelector(selector);
    if (!el) { bad.push(`${kind}: no element for ${selector}`); continue; }
    const ref = entry.get(el)?.ref;
    if (!ref) { bad.push(`${kind}: not listed`); continue; }
    const out = await agent.act({ steps: [{ ref, action, args }] });
    if (!out.ok) { bad.push(`${kind} ${action}: ${out.error.message}`); continue; }
    if (JSON.stringify(read(el)) !== JSON.stringify(want)) bad.push(`${kind} ${action}(${args}) reads ${JSON.stringify(read(el))}, not ${JSON.stringify(want)}`);
    const back = await agent.act({ steps: [{ ref, action: undo, args: undoArgs }] });
    if (!back.ok) bad.push(`${kind} ${undo}: ${back.error.message}`);
  }
  eq(bad, [], 'acts that did not change their control, or did not put it back');
  eq(listed().snap.length, snap.length, 'the page is back to the same entries');
});

await test('agent-demo: a refused beforechange fails the step and leaves each keyed control as it was', async () => {
  const bad = [];
  const refuse = (e) => e.preventDefault();
  doc.addEventListener('beforechange', refuse, true);
  try {
    for (const el of els.filter((e) => KEYED[e.localName])) {
      const key = KEYED[el.localName], { ref } = entry.get(el), action = ACTIONS[entry.get(el).component][0];
      const args = argsFor(el, action), before = el[key], formBefore = el.form ? [...new FormData(el.form)].join('&') : null;
      const events = [];
      const note = (e) => { if (e.target === el) events.push(e.type); };
      for (const t of ['input', 'change']) doc.addEventListener(t, note, true);
      const out = await agent.act({ steps: [{ ref, action, args }] });
      for (const t of ['input', 'change']) doc.removeEventListener(t, note, true);
      const what = `${el.localName} ${ref} ${action}`;
      if (out.ok || out.error?.message !== `The app refused ${action} on ${ref}.`) bad.push(`${what}: ${JSON.stringify(out.error ?? 'ok')}`);
      if (!Object.is(el[key], before)) bad.push(`${what}: ${key} ${JSON.stringify(before)} became ${JSON.stringify(el[key])}`);
      if (el.form && [...new FormData(el.form)].join('&') !== formBefore) bad.push(`${what}: the form's data changed`);
      if (events.length) bad.push(`${what}: fired ${events.join(', ')}`);
    }
  } finally { doc.removeEventListener('beforechange', refuse, true); }
  eq(bad, [], 'refusals that did not hold');
});

await test('agent-demo: press on each button clicks it; the dialog opens modal, lists its two buttons and nothing behind it acts; Cancel closes it and the page is back', async () => {
  const bad = [];
  const opener = doc.querySelector('#open-dialog');
  // The page's own buttons; the buttons of the sections since open a drawer, the palette, a menu, a popover or a toast, which this test does not close.
  const afterwards = '#menus, #overlays, #views, #pickers, #dates, #structures, #displays, #command, header';
  for (const el of els.filter((e) => e.localName === 'ui-button' && !e.closest(afterwards))) {
    const { ref } = entry.get(el);
    let clicks = 0;
    const hear = (e) => { if (e.target === el) clicks++; };
    doc.addEventListener('click', hear, true);
    const out = await agent.act({ steps: [{ ref, action: 'press' }] });
    doc.removeEventListener('click', hear, true);
    if (!out.ok || clicks !== 1) bad.push(`${ref} ${accName(el)}: ${out.ok ? `${clicks} clicks` : out.error.message}`);
    if (el === opener) {
      if (!dialog.open || !dialog.matches(':modal')) bad.push('the dialog did not open modal');
      if (!inDialog.every((b) => operable().has(b))) bad.push('the open dialog\'s buttons are not operable');
      const open = listed();
      bad.push(...exactly(open).map((p) => `while open: ${p}`));
      const seen = inDialog.map((b) => open.entry.get(b));
      if (JSON.stringify(seen.map((c) => [c?.label, c?.actions])) !== JSON.stringify([['Cancel', ['press']], ['Delete', ['press']]])) bad.push(`the open dialog lists ${JSON.stringify(seen)}`);
      if (!open.snap.filter((c) => !seen.includes(c)).every((c) => c.disabled === true && c.actions.length === 0)) bad.push('a control behind the modal still takes actions');
      if (!out.appeared?.some((c) => c.ref === seen[1]?.ref)) bad.push('Delete is not in appeared');
      const scheme = doc.querySelector('#scheme'), was = scheme.value;
      const behind = await agent.act({ steps: [{ ref: open.entry.get(scheme).ref, action: 'setValue', args: ['Dark'] }] });
      if (behind.ok || scheme.value !== was) bad.push(`a step behind the modal ran: ${JSON.stringify(behind.error)}, ${scheme.value}`);
      const cancel = await agent.act({ steps: [{ ref: seen[0].ref, action: 'press' }] });
      // The demo writes the answer once openDialog's promise resolves, after the close event.
      for (let n = 0; n < 50 && doc.querySelector('#dialog-answer').textContent === ''; n++) await later(10);
      if (!cancel.ok || dialog.open) bad.push(`Cancel: ${cancel.ok ? 'the dialog is still open' : cancel.error.message}`);
      if (doc.querySelector('#dialog-answer').textContent !== 'Answer: cancel') bad.push(`the answer reads ${JSON.stringify(doc.querySelector('#dialog-answer').textContent)}`);
      const shut = listed();
      bad.push(...exactly(shut).map((p) => `shut again: ${p}`));
      if (shut.snap.length !== snap.length || shut.snap.some((c) => c.label === 'Delete' || c.disabled)) bad.push('after Cancel the dialog\'s buttons are still listed, or the page is not back');
      if (inDialog.some((b) => shut.entry.has(b))) bad.push('a dialog button is still mapped');
    }
  }
  eq(bad, [], 'presses that did not click');
});

await test('agent-demo: no console error, error or unhandled rejection in the frame', async () => {
  await later();
  eq(win.__heard, [], 'heard in the frame');
});

frame.remove();
const took = (performance.now() - started) / 1000;
await test(`agent-demo: took ${took.toFixed(1)} s, under 10 s`, async () => { if (took >= 10) throw new Error(`${took.toFixed(1)} s`); });
