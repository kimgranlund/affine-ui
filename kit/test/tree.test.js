// Tests of ui-tree with ui-tree-item (kit/components/tree, kit/components/tree-item): the pilot of the structures family in
// docs/loops/parity/plan.md. Keys and clicks are trusted, through drive(). Each assertion states the opposite first where there is one.
// Last, the beforechange rows of ./beforechange/tree.js and tree-item.js, run here until beforechange.test.js imports them by id.
import '../components/tree/tree.define.js';
import '../components/tree-item/tree-item.define.js';
import { stage, eq, test, mount, drive, mid } from './harness.js';
import { BEFORECHANGE, withSource } from '../core/change.js';
import * as treeRows from './beforechange/tree.js';
import * as itemRows from './beforechange/tree-item.js';

const FILES = '<ui-tree aria-label="Files" value="docs" id="t"><ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide<div data-part="group"><ui-tree-item value="deep">Deep</ui-tree-item></div></ui-tree-item><ui-tree-item value="api">API</ui-tree-item></div></ui-tree-item><ui-tree-item value="readme">Readme</ui-tree-item><ui-tree-item value="license">License</ui-tree-item></ui-tree>';
const around = (inner) => `<div><span tabindex="0" id="before">Before</span>${inner}<span tabindex="0" id="after">After</span></div>`;
const $ = (sel) => /** @type {any} */ (stage.querySelector(sel));
const item = (v) => $(`ui-tree-item[value="${v}"]`);
/** The value of the active item: what :state(active) is on, and what aria-activedescendant names. */
const active = () => { const on = [...stage.querySelectorAll('ui-tree-item')].filter((i) => i.matches(':state(active)')); const t = $('ui-tree'); return [on.map((i) => i.getAttribute('value')).join(','), t.getAttribute('aria-activedescendant') === (on[0]?.id ?? null)]; };
const at = (v) => [v, true];
const into = async () => { $('#before').focus(); await drive([{ press: 'Tab' }]); await $('ui-tree').settled; };
const keys = async (...ks) => { await drive(ks.map((k) => ({ press: k }))); await $('ui-tree').settled; };
const changes = (el) => { const log = []; el.addEventListener('change', (e) => log.push(e.target.localName === 'ui-tree' ? 't' : e.target.getAttribute('value'))); return log; };

await test('ui-tree: one tab stop, on the tree; the items have none', async () => {
  await mount(around(FILES));
  eq(document.activeElement === $('ui-tree'), false, 'not focused before Tab');
  await into();
  eq([document.activeElement === $('ui-tree'), $('ui-tree').tabIndex, [...stage.querySelectorAll('ui-tree-item')].map((i) => i.hasAttribute('tabindex'))], [true, 0, [false, false, false, false, false, false]], 'Tab lands on the tree, and no item is a tab stop');
  await keys('ArrowDown');
  await drive([{ press: 'Tab' }]);
  eq(document.activeElement?.id, 'after', 'the next Tab leaves the tree');
  await drive([{ press: 'Shift+Tab' }]);
  eq([document.activeElement === $('ui-tree'), active()], [true, at('readme')], 'Shift+Tab comes back to the tree, its active item kept');
});

await test('ui-tree: aria-level, aria-setsize and aria-posinset, and role group on each group part', async () => {
  await mount(FILES);
  const read = (v) => ['aria-level', 'aria-setsize', 'aria-posinset'].map((a) => item(v).getAttribute(a));
  eq([read('docs'), read('guide'), read('deep'), read('api'), read('readme'), read('license')],
    [['1', '3', '1'], ['2', '2', '1'], ['3', '1', '1'], ['2', '2', '2'], ['1', '3', '2'], ['1', '3', '3']], 'each item\'s level, set size and position');
  eq([...stage.querySelectorAll('[data-part="group"]')].map((g) => g.getAttribute('role')), ['group', 'group'], 'the group parts are groups');
  eq([item('docs').getAttribute('aria-expanded'), item('readme').hasAttribute('aria-expanded'), item('docs').getAttribute('aria-selected'), item('readme').getAttribute('aria-selected')], ['false', false, 'true', 'false'], 'a parent says expanded, a leaf does not; the selected item says so');
});

await test('ui-tree: Down and Up over the visible items, without wrapping; Home and End', async () => {
  await mount(around(FILES));
  await into();
  eq(active(), at('docs'), 'the selected item is active at first');
  await keys('ArrowDown');
  eq(active(), at('readme'), 'Down passes over the children of a closed item');
  await keys('ArrowDown', 'ArrowDown');
  eq(active(), at('license'), 'Down stops at the last item: no wrap');
  await keys('ArrowUp');
  eq(active(), at('readme'), 'Up');
  await keys('Home');
  eq(active(), at('docs'), 'Home');
  await keys('ArrowUp');
  eq(active(), at('docs'), 'Up stops at the first item: no wrap');
  await keys('End');
  eq(active(), at('license'), 'End');
});

await test('ui-tree: Right opens a closed item, then moves to its first child; a leaf does nothing', async () => {
  await mount(around(FILES));
  const heard = changes($('ui-tree'));
  await into();
  eq([item('docs').getAttribute('aria-expanded'), item('docs').matches(':state(expanded)'), getComputedStyle(item('docs').querySelector('[data-part="group"]')).display], ['false', false, 'none'], 'closed: its group is not shown');
  await keys('ArrowRight');
  eq([item('docs').getAttribute('aria-expanded'), item('docs').matches(':state(expanded)'), getComputedStyle(item('docs').querySelector('[data-part="group"]')).display !== 'none', active(), heard], ['true', true, true, at('docs'), ['docs']], 'Right opens it, and the active item stays');
  await keys('ArrowRight');
  eq(active(), at('guide'), 'Right again moves to its first child');
  await keys('ArrowDown', 'ArrowRight');
  eq([active(), item('api').hasAttribute('aria-expanded'), heard], [at('api'), false, ['docs']], 'Down passes over closed guide\'s child; Right on a leaf does nothing');
});

await test('ui-tree: Left closes an open item, else moves to its parent; at the top it does nothing', async () => {
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>')));
  const heard = changes($('ui-tree'));
  await into();
  await keys('ArrowDown', 'ArrowDown');
  eq(active(), at('api'), 'on a child');
  await keys('ArrowLeft');
  eq([active(), item('docs').getAttribute('aria-expanded')], [at('docs'), 'true'], 'Left on a child moves to its parent');
  await keys('ArrowLeft');
  eq([active(), item('docs').getAttribute('aria-expanded'), heard], [at('docs'), 'false', ['docs']], 'Left on an open item closes it');
  await keys('ArrowLeft');
  eq([active(), item('docs').getAttribute('aria-expanded'), heard], [at('docs'), 'false', ['docs']], 'Left on a closed top-level item does nothing');
});

await test('ui-tree: Enter and Space select the active item; the arrows do not', async () => {
  await mount(around(FILES));
  const t = $('ui-tree'), heard = changes(t);
  await into();
  await keys('ArrowDown');
  eq([t.value, item('readme').getAttribute('aria-selected'), item('readme').matches(':state(selected)'), heard], ['docs', 'false', false, []], 'an arrow moves and selects nothing');
  await keys('Enter');
  eq([t.value, item('readme').getAttribute('aria-selected'), item('readme').matches(':state(selected)'), item('docs').getAttribute('aria-selected'), heard], ['readme', 'true', true, 'false', ['t']], 'Enter selects it');
  await keys('End', 'Space');
  eq([t.value, heard], ['license', ['t', 't']], 'Space selects it');
});

await test('ui-tree: typeahead reaches a visible item by its own label', async () => {
  await mount(around(FILES));
  await into();
  await keys('l');
  eq(active(), at('license'), 'l reaches License');
  await new Promise((r) => setTimeout(r, 600));
  await keys('g');
  eq(active(), at('license'), 'g reaches nothing: Guide is under a closed item');
  await new Promise((r) => setTimeout(r, 600));
  await keys('Home', 'ArrowRight');
  await new Promise((r) => setTimeout(r, 600));
  await keys('g');
  eq(active(), at('guide'), 'with Docs open, g reaches Guide (Docs\' own label does not hold its children\'s text)');
  await new Promise((r) => setTimeout(r, 600));
  await keys('d');
  eq(active(), at('docs'), 'd reaches Docs, not Deep, which is closed');
});

await test('ui-tree: a refused beforechange leaves the value and expanded as they were', async () => {
  await mount(around(FILES));
  const t = $('ui-tree'), heard = changes(t);
  t.addEventListener(BEFORECHANGE, (e) => e.preventDefault());
  await into();
  await keys('ArrowRight');
  eq([item('docs').expanded, item('docs').getAttribute('aria-expanded'), active()], [false, 'false', at('docs')], 'Right refused: still closed');
  await keys('ArrowDown', 'Enter');
  eq([t.value, item('readme').getAttribute('aria-selected'), active(), heard], ['docs', 'false', at('readme'), []], 'Enter refused: the value stays; the active item stays where the key moved it');
});

await test('ui-tree: a disabled item is skipped, never selected and never opened; a disabled tree has no tab stop', async () => {
  await mount(around(FILES.replace('value="readme">', 'value="readme" disabled>').replace('value="docs">', 'value="docs" disabled>')));
  const t = $('ui-tree'), heard = changes(t);
  eq([item('readme').getAttribute('aria-disabled'), item('readme').matches(':state(disabled)'), item('license').hasAttribute('aria-disabled')], ['true', true, false], 'disabled items say so');
  await into();
  eq(active(), at('license'), 'the selected item is disabled: the first enabled one is active');
  await keys('ArrowUp', 'Home');
  eq(active(), at('license'), 'Up and Home pass over the disabled items');
  await drive([{ click: mid(item('readme')) }]);
  await drive([{ click: mid(item('docs').querySelector('[data-part="toggle"]')) }]);
  await t.settled;
  eq([t.value, item('docs').expanded, heard, active()], ['docs', false, [], at('license')], 'a click on a disabled item selects and opens nothing');
  t.disabled = true;
  await t.settled;
  eq([t.tabIndex, t.matches(':state(disabled)'), item('license').getAttribute('aria-disabled')], [-1, true, 'true'], 'a disabled tree has no tab stop, and its items read as disabled');
  $('#before').focus();
  await drive([{ press: 'Tab' }]);
  eq(document.activeElement?.id, 'after', 'Tab passes over a disabled tree');
  t.focus();
  await keys('ArrowDown', 'Enter', 'l');
  eq([t.value, heard], ['docs', []], 'keys on a disabled tree change nothing');
});

await test('ui-tree: items added and removed after connect take their place in the structure and the keys', async () => {
  await mount(around(FILES));
  const t = $('ui-tree');
  eq(item('license').getAttribute('aria-setsize'), '3', 'three at the top');
  t.insertAdjacentHTML('beforeend', '<ui-tree-item value="later">Later</ui-tree-item>');
  await t.settled;
  eq([item('license').getAttribute('aria-setsize'), item('later').getAttribute('aria-posinset'), item('later').getAttribute('aria-level')], ['4', '4', '1'], 'an added item counts');
  await into();
  await keys('End');
  eq(active(), at('later'), 'End reaches the added item');
  item('later').remove();
  await t.settled;
  eq([item('license').getAttribute('aria-setsize'), active()], ['3', at('docs')], 'removing the active item: the selected item is active');
  item('api').insertAdjacentHTML('afterend', '<ui-tree-item value="extra">Extra</ui-tree-item>');
  await t.settled;
  eq([item('extra').getAttribute('aria-level'), item('extra').getAttribute('aria-posinset'), item('api').getAttribute('aria-setsize')], ['2', '3', '3'], 'an item added to a group');
  item('readme').insertAdjacentHTML('beforeend', '<div data-part="group"><ui-tree-item value="new">New</ui-tree-item></div>');
  await t.settled;
  eq([item('readme').getAttribute('aria-expanded'), item('new').getAttribute('aria-level')], ['false', '2'], 'a group added to a leaf makes it a parent');
});

await test('ui-tree: a click selects its row and makes it active; a click on the toggle part opens and closes instead', async () => {
  await mount(around(FILES));
  const t = $('ui-tree');
  await drive([{ click: mid(item('readme')) }]);
  await t.settled;
  eq([t.value, active(), document.activeElement === t], ['readme', at('readme'), true], 'a click on a row');
  await drive([{ click: mid(item('docs').querySelector('[data-part="toggle"]')) }]);
  await t.settled;
  eq([t.value, item('docs').expanded, active()], ['readme', true, at('docs')], 'a click on the toggle part opens, and selects nothing');
  await drive([{ click: mid(item('guide')) }]);
  await t.settled;
  eq([t.value, item('docs').expanded], ['guide', true], 'a click on a child row selects the child, not its parent');
});

await test('ui-tree: when the active item is hidden, the nearest visible item above it is active', async () => {
  await mount(around(FILES.replace('value="docs">', 'value="docs" expanded>').replace('value="docs" id="t"', 'value="license" id="t"')));
  await into();
  await keys('Home', 'ArrowDown');
  eq(active(), at('guide'), 'on a child (the selected item is License)');
  item('docs').expanded = false;
  await $('ui-tree').settled;
  eq(active(), at('docs'), 'its parent closed by a script: the parent is active');
  item('readme').hidden = true;
  await $('ui-tree').settled;
  await keys('ArrowDown');
  eq(active(), at('license'), 'a hidden item is skipped');
});

/** The indent of one level, and the row, read from probes of the tokens. */
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const textLeft = (el) => { const n = [...el.childNodes].find((x) => x.nodeType === 3 && x.textContent.trim()); const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect().left; };
await test('ui-tree: geometry at 10, 14 and 22px: a control-height row, the toggle a slot one margin in, one slot and a gutter per level', async () => {
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:30em">${FILES.replace(/value="(docs|guide)">/g, 'value="$1" expanded>')}</div>`);
    const w = stage.firstElementChild, H = token(w, '--control-height'), S = token(w, '--slot'), M = token(w, '--margin'), G = token(w, '--gutter');
    const box = (el) => el.getBoundingClientRect(), tog = (v) => box(item(v).querySelector(':scope > [data-part="toggle"]'));
    for (const v of ['docs', 'guide', 'deep', 'readme']) {
      near(tog(v).height + 2 * M, H, `${f}px: ${v}'s row is the control height`);
      near(tog(v).width, S, `${f}px: ${v}'s toggle is a slot wide`);
      near(tog(v).left - box(item(v)).left, M, `${f}px: ${v}'s toggle is one margin from its start edge`);
      near(textLeft(item(v)) - box(item(v)).left, S + 2 * M, `${f}px: ${v}'s label sits after the toggle and its margins`);
      near(parseFloat(getComputedStyle(item(v), '::before').height), H, `${f}px: ${v}'s row ground is the control height`);
    }
    near(box(item('guide')).top - box(item('docs')).top, H, `${f}px: a child row starts one row below its parent's`);
    near(box(item('guide')).left - box(item('docs')).left, S + G, `${f}px: level 2 is one slot and a gutter in`);
    near(box(item('deep')).left - box(item('guide')).left, S + G, `${f}px: level 3 is one more slot and gutter in`);
    near(textLeft(item('deep')) - textLeft(item('docs')), 2 * (S + G), `${f}px: two levels move the label by two indents`);
    near(box(item('readme')).left, box(item('docs')).left, `${f}px: a top-level sibling is not indented`);
  }
});

// ---- the beforechange rows: a short runner of the shape of ../beforechange.test.js (details, the order heard, nothing outside, a refusal changes nothing) ----
const CORE = [BEFORECHANGE, 'input', 'change'];
const start = async (row) => {
  const root = await mount(row.markup);
  const el = row.pick ? row.pick(root) : root;
  const log = [], strays = [];
  for (const type of CORE) el.addEventListener(type, (e) => { if (e.target === el) log.push({ type, detail: e.detail, now: el[row.key], cancelable: e.cancelable }); });
  const stray = (e) => { if (e.target !== el && !el.contains(e.target)) strays.push(`${e.type} on ${e.target.localName}`); };
  for (const type of CORE) document.addEventListener(type, stray, { capture: true });
  return { el, log, strays, stop: () => { for (const type of CORE) document.removeEventListener(type, stray, { capture: true }); } };
};
const run = async (row, el) => {
  let returned;
  if (row.action) { const [name, ...args] = row.action; const call = () => el[name](...args); const as = 'as' in row ? row.as : 'agent'; returned = as ? withSource(as, call) : call(); }
  else await row.gesture(el);
  await el.settled;
  return returned;
};
for (const family of [treeRows, itemRows]) {
  for (const row of family.default) {
    await test(`beforechange: ${row.name}, allowed`, async () => {
      const { el, log, strays, stop } = await start(row);
      try {
        const returned = await run(row, el);
        if (row.action) eq(returned, row.returns ?? row.changes.length > 0, `${row.action[0]}() returns`);
        const proposals = log.filter((l) => l.type === BEFORECHANGE);
        eq(proposals.map(({ detail: { value, previous, reason, source } }) => ({ value, previous, reason, source })), row.changes, 'the beforechange details');
        for (const p of proposals) eq([p.detail.key, Object.isFrozen(p.detail), p.cancelable, p.now === p.detail.previous, row.action ? p.detail.event === undefined : p.detail.event instanceof Event], [row.key, true, true, true, true], 'key, frozen, cancelable, previous during it, the event');
        eq(log.map((l) => l.type), row.changes.flatMap(() => CORE), 'the order of events heard');
        eq(strays, [], 'no element outside the control heard a beforechange, input or change');
      } finally { stop(); }
    });
    if (row.changes.length) await test(`beforechange: ${row.name}, refused`, async () => {
      const { el, log, stop } = await start(row);
      try {
        el.addEventListener(BEFORECHANGE, (e) => { if (e.target === el) e.preventDefault(); });
        const before = JSON.stringify(row.state(el));
        const returned = await run(row, el);
        if (row.action) eq(returned, false, `${row.action[0]}() returns when refused`);
        eq(log.map((l) => l.type), [BEFORECHANGE], 'only the beforechange is heard');
        eq(JSON.stringify(row.state(el)), before, 'what refusing leaves');
      } finally { stop(); }
    });
  }
  for (const [tag, expected] of Object.entries(family.agents)) {
    await test(`beforechange: ${tag}'s static agent, and an agent row for each of its actions`, async () => {
      const el = await mount(`<${tag}></${tag}>`);
      const d = el.constructor.agent;
      eq(JSON.parse(JSON.stringify(d)), expected, 'static agent');
      eq([d.key, ...(d.state ?? [])].filter((p) => !(p in el)), [], 'key and state name properties');
      eq(d.actions.filter((a) => typeof el[a] !== 'function'), [], 'actions name methods');
      const covered = family.default.filter((r) => r.action && ('as' in r ? r.as : 'agent') === 'agent' && r.changes.length).map((r) => r.action[0]);
      eq(d.actions.filter((a) => !covered.includes(a)), [], 'actions with no agent row that changes the value');
    });
  }
}
stage.replaceChildren();
