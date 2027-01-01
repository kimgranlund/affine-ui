// The rendering cases for one component, as a page module: what to mount, how to put it in a state, and how to measure it.
// Used by docs/loops/token-blocks/paint.mjs, which renders two trees with it and compares them. The module reads nothing from a tree
// (it imports nothing), so the same file serves both; a page passes in what the tree provides.
//
//   FROZEN                               the 18 components built before the conformance gate (kit/manifest.ts, A11y), less each given a keymap since (K12): a list that may only shrink.
//                                        A component outside it adds each of its `examples` as a case, as a layer item does.
//   cases(manifest)                      the cases of one component, pattern, block, shell or private component (a pattern passes `root`, its selector, for a tag
//                                        it lacks; STATES and EXTRA hold ui- components only, LAYER_EXTRA the layer items' extras): its example, each boolean on and each enum value, each crossed
//                                        with the states that apply to it (STATES below). No cross product of two props. Then its fixed
//                                        extra cases (EXTRA below): markup the example lacks, a part or a chosen, focused radio. The
//                                        reach lines of scripts/check.mjs and `paint` both read them, so each is drawn by both. A component with an
//                                        `open` state also opens each of its examples that names no state (not a disabled or time-only one), so a popup's example is measured drawn.
//   apply(case, root, { drive, host })   puts the root in the case's state with trusted keys (the mouse only for hover and press, which only it makes),
//                                        first pressing a case's own `prepare` keys (as a State.drive) when it has them, then checks the state
//                                        is there, and throws when a driver did not produce it. An `open` case is there only when its popup is
//                                        drawn (the root or an element in it :popover-open, or an open dialog), so no case measures a closed one. `drive` is the
//                                        suite page's `window.drive(steps)`.
//   letGo(host, drive)                   lets up the button a press case holds, away from the host, before the host goes.
//   snapshot(host, { drawn })            every element under the host: its box relative to the host and every computed longhand
//                                        (custom properties left out), and the same for each ::before and ::after that generates a box.
//                                        With `drawn` (the reach lines), an element in a closed popup (a popover not showing, a dialog not open) is
//                                        left out, and so are the margins of a dialog out of the flow, so a popup's property reaches only in a case that shows it; `paint` reads every element.
//   standIns(manifests)                  extra, beside the three (it scans the extras' markup too): { name: pathData } for every icon name in a manifest example, to hand
//                                        to the tree's own registerIcons, so glyphs exist with setIconSource(null).

export const FROZEN = ['icon', 'button', 'field', 'field-group', 'input', 'option', 'number', 'textarea', 'slider', 'checkbox', 'switch', 'radio', 'stack', 'card', 'join', 'tier'];

const kebab = (n) => n.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const attrOf = (p) => (typeof p.attribute === 'string' ? p.attribute : kebab(p.name));

/** States a driver can produce, by component id. A disabled root is crossed only with the states that need no interaction (see allowed). */
const STATES = {
  button: ['pressed', 'focus-visible', 'hover', 'press'],
  field: ['invalid'],
  input: ['user-invalid', 'focus-visible', 'hover'],
  number: ['user-invalid', 'focus-visible', 'hover'],
  textarea: ['user-invalid', 'focus-visible', 'hover'],
  select: ['open', 'user-invalid', 'focus-visible', 'hover', 'press'],
  option: ['open', 'active', 'selected'],
  slider: ['focus-visible', 'hover', 'press'],
  checkbox: ['focus-visible', 'hover', 'press'],
  switch: ['focus-visible', 'hover', 'press'],
  'radio-group': ['focus-visible'],
  radio: ['hover', 'press'],
  tree: ['focus-visible'],
  grid: ['focus-visible'],
  treegrid: ['focus-visible'],
  disclosure: ['focus-visible', 'hover', 'press'],
  tab: ['focus-visible'],
  carousel: ['focus-visible', 'hover', 'press'],
  listbox: ['focus-visible', 'user-invalid'],
  'context-menu': ['focus-visible'],
  splitter: ['focus-visible', 'hover', 'press'],
  combobox: ['open', 'user-invalid', 'focus-visible', 'hover'],
  calendar: ['hover', 'focus-visible', 'press'],
  otp: ['user-invalid', 'focus-visible', 'hover'],
  'date-picker': ['open', 'user-invalid', 'focus-visible', 'hover'],
  upload: ['focus-visible', 'user-invalid', 'over', 'hover', 'press'],
  tooltip: ['open'],
  'hover-card': ['open'],
};
/** Popups that a key's focus on their trigger opens at once (their manifests: "focus on the trigger"): the open driver only tabs to the trigger. */
const OPEN_ON_FOCUS = new Set(['tooltip', 'hover-card']);
/** A popup is drawn: the root or an element in it is an open popover, or an open dialog. */
const shows = (root) => root.matches(':popover-open, dialog[open]') || !!root.querySelector(':popover-open, dialog[open]');
/** Where a hover or press case of a component points, by id, when it is not the first drawn link or button or the root (L-058): a part the component draws, one that takes the look. */
const POINT = { calendar: '[data-part="day"]:not([aria-selected="true"], [aria-hidden="true"])', carousel: '[data-part="next"]', splitter: '[data-part="handle"]', upload: '[data-part="button"]', disclosure: '[data-part="summary"]' };
/** Components that are only seen in a state: an option is not drawn until its list is open. */
const ALWAYS_IN_A_STATE = new Set(['option']);
/** Controls a readonly attribute keeps shut: their list or calendar never opens (D69, L-040). */
const READONLY_SHUT = new Set(['combobox', 'date-picker']);
const NEEDS_INTERACTION = new Set(['focus-visible', 'user-invalid', 'open', 'active', 'selected', 'over', 'hover', 'press']);

/** Fixed markup the crossed cases do not reach, by component id: a part the example lacks, an unchecked box, a radio chosen and focused (which only its group makes). `state` as in STATES. */
const EXTRA = {
  // No value, so the month shown is this one and today is drawn in it: the examples show November 2026, which today left on 2026-12-01.
  calendar: [{ name: 'extra · today', html: '<ui-calendar aria-label="Departure"></ui-calendar>' }],
  // L-118: a small button that is not primary (the example is), so --button-sm-rim has a case that draws it.
  button: [{ name: 'extra · linked', html: '<div class="scope" data-profile="linked"><ui-button aria-label="Choose"><ui-icon name="plus"></ui-icon>Choose</ui-button></div>' },
    { name: 'extra · linked size="sm"', html: '<div class="scope" data-profile="linked"><ui-button aria-label="Choose" size="sm"><ui-icon name="plus"></ui-icon>Choose</ui-button></div>' },
    { name: 'extra · small, default', html: '<ui-button size="sm">Go</ui-button>' }],
  // A nested switch at the default size, md (--input-switch-margin), and one at sm (--input-switch-sm-margin).
  input: [{ name: 'extra · linked', html: '<div class="scope" data-profile="linked"><ui-input aria-label="Choose"><ui-icon name="plus"></ui-icon></ui-input></div>' },
    { name: 'extra · affix, kbd and switch', html: '<ui-input name="k" aria-label="Site"><span>https://</span><span data-part="text"></span><kbd>K</kbd><ui-switch aria-label="Exact"></ui-switch></ui-input>' },
    // L-092: a nested button with text and an icon button, so --input-button-margin-inline, -cell-width and -radius have a case that draws them.
    { name: 'extra · a nested button with text and an icon button', html: '<ui-input name="k" aria-label="Site"><span data-part="text"></span><ui-button size="sm">Go</ui-button><ui-button size="sm" aria-label="Clear"><ui-icon name="x" size="sm"></ui-icon></ui-button></ui-input>' },
    { name: 'extra · a small switch', html: '<ui-input name="k" aria-label="Site"><span data-part="text"></span><ui-switch size="sm" aria-label="Exact"></ui-switch></ui-input>' }],
  number: [{ name: 'extra · icon', html: '<ui-number name="n" value="1" aria-label="Slope"><ui-icon name="plus"></ui-icon></ui-number>' }],
  radio: [{ name: 'extra · chosen, focus-visible', state: 'focus-visible', html: '<ui-radio-group value="team" aria-label="Plan"><ui-radio value="team">Team</ui-radio></ui-radio-group>' }],
  stack: [{ name: 'extra · row and a gap', html: '<ui-stack row gap="section"><span>One</span><span>Two</span></ui-stack>' }],
  option: [{ name: 'extra · icon', state: 'open', root: 'ui-option[value="eu"]', html: '<ui-select aria-label="Region"><div data-part="list"><ui-option value="us">United States</ui-option><ui-option value="eu"><ui-icon name="globe"></ui-icon>Europe</ui-option></div></ui-select>' },
    // L-074's end part, so --option-end-gap has a case that reads it (two kbds, the gap between them).
    { name: 'extra · end part', state: 'open', root: 'ui-option[value="new"]', html: '<ui-select aria-label="File"><div data-part="list"><ui-option value="new"><span data-part="label">New file</span><span data-part="end"><kbd class="kbd">Ctrl</kbd><kbd class="kbd">N</kbd></span></ui-option></div></ui-select>' }],
  // At 10px text the inset is under the ring's width, so --listbox-ring-room is the padding there and the sentinel moves it.
  listbox: [{ name: 'extra · at 10px, the ring room the padding', root: 'ui-listbox', html: '<div class="scope" style="font-size:10px"><ui-listbox aria-label="Pick"><ui-option value="a">A</ui-option></ui-listbox></div>' }],
  checkbox: [{ name: 'extra · unchecked', html: '<ui-checkbox name="updates">Email me updates</ui-checkbox>' }],
  // In the 17px host the small track is (17 - 8) / 3 = 3px, the reach sentinel itself: at 16px it is 8 / 3.
  slider: [{ name: 'extra · sm at 16px', root: 'ui-slider', html: '<div class="scope" style="font-size:16px"><ui-slider name="zoom" size="sm" aria-label="Zoom"></ui-slider></div>' }],
  // As the slider's: at the 17px host the small ring's width is (17 - 8) / 3 = 3px, the sentinel itself.
  spinner: [{ name: 'extra · sm at 16px', root: 'ui-spinner', html: '<div class="scope" style="font-size:16px"><ui-spinner size="sm" aria-label="Checking"></ui-spinner></div>' }],
  // A list wider than its narrow box: its width is its content's in steps, not the box's (--select-list-step, --select-list-cap; D59).
  select: [{ name: 'extra · linked', html: '<div class="scope" data-profile="linked"><ui-select aria-label="Choose"><ui-icon name="plus"></ui-icon><div data-part="list"><ui-option value="a">One</ui-option></div></ui-select></div>' },
    { name: 'extra · flush, options in groups', state: 'open', html: '<ui-select aria-label="City" flush><div data-part="list"><div role="group"><div data-part="label">Europe</div><ui-option value="ams">Amsterdam</ui-option></div></div></ui-select>' },
    { name: 'extra · a list wider than its box', state: 'open', html: '<ui-select aria-label="Region" style="width:4em"><div data-part="list"><ui-option value="emea">Europe, the Middle East and Africa</ui-option></div></ui-select>' },
    // A chosen row that is not the active one, for its ground: a disabled option is chosen and never active.
    { name: 'extra · multiple, a chosen row', state: 'open', html: '<ui-select aria-label="Days" value="mon" multiple><div data-part="list"><ui-option value="mon" disabled>Monday</ui-option><ui-option value="tue">Tuesday</ui-option></div></ui-select>' }],
  combobox: [{ name: 'extra · linked', html: '<div class="scope" data-profile="linked" style="--control-icon-padding-units:0;--control-part-gap-units:0"><ui-combobox aria-label="Choose"><ui-icon name="plus"></ui-icon><div data-part="list"><ui-option>One</ui-option></div></ui-combobox></div>' },
    { name: 'extra · flush, options in groups', state: 'open', html: '<ui-combobox aria-label="City" flush><div data-part="list"><div role="group"><div data-part="label">Europe</div><ui-option>Amsterdam</ui-option></div></div></ui-combobox>' },
    { name: 'extra · a list wider than its box', state: 'open', html: '<ui-combobox aria-label="Region" style="width:4em"><div data-part="list"><ui-option>Europe, Middle East and Africa</ui-option></div></ui-combobox>' },
    // The rest of the match, drawn after what is typed.
    { name: 'extra · complete, typed', state: 'open', drive: { keys: ['a', 'm'] }, html: '<ui-combobox aria-label="City" complete><div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option></div></ui-combobox>' },
    // Multiple (L-082): one value chosen, so a chip is drawn, and the list open on the next row, so the chosen one shows its own ground (it is not the active one).
    { name: 'extra · multiple, one chosen, open', state: 'chosen', drive: { keys: ['ArrowDown', 'Enter', 'ArrowDown'] }, html: '<ui-combobox aria-label="Cities" multiple><div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option></div></ui-combobox>' },
    // A chip under the pointer: `prepare` chooses one first, then the hover driver points at the chip.
    { name: 'extra · multiple, a chip, hover', state: 'hover', prepare: { keys: ['ArrowDown', 'Enter', 'Escape'] }, point: '[data-part="chips"] > [role="button"]', html: '<ui-combobox aria-label="Cities" multiple><div data-part="list"><ui-option>Amsterdam</ui-option><ui-option>Berlin</ui-option></div></ui-combobox>' }],
  // A size crossed with checked, which the cases do not cross: each size's on thumb has its own travel.
  switch: [{ name: 'extra · sm, checked', html: '<ui-switch name="public" size="sm" checked>Public profile</ui-switch>' }, { name: 'extra · lg, checked', html: '<ui-switch name="public" size="lg" checked>Public profile</ui-switch>' },
    // A checked switch under the pointer and held (L-058): the example is unchecked.
    { name: 'extra · checked, hover', state: 'hover', html: '<ui-switch name="public" checked>Public profile</ui-switch>' }, { name: 'extra · checked, press', state: 'press', html: '<ui-switch name="public" checked>Public profile</ui-switch>' }],
};
// L-058: the look under the pointer and held where the example shows none: an unchecked box (the example is checked), a chosen radio, a tab and a tree item that are not selected
// (the examples' first is), a carousel's dot that is not selected. `point` is where the pointer goes.
const POINTED = {
  checkbox: ['hover', 'press'].map((state) => ({ name: `extra · unchecked, ${state}`, state, html: '<ui-checkbox name="updates">Email me updates</ui-checkbox>' })),
  radio: ['hover', 'press'].map((state) => ({ name: `extra · chosen, ${state}`, state, html: '<ui-radio-group value="team" aria-label="Plan"><ui-radio value="team">Team</ui-radio></ui-radio-group>' })),
  tab: ['hover', 'press'].map((state) => ({ name: `extra · a tab not selected, ${state}`, state, root: 'ui-tab:not([value="general"])', ex: true })),
  'tree-item': ['hover', 'press'].map((state) => ({ name: `extra · a row not selected, ${state}`, state, root: 'ui-tree-item[value="readme"]', ex: true })),
  carousel: ['hover', 'press'].map((state) => ({ name: `extra · a dot not selected, ${state}`, state, point: '[data-part="picker"] > [role="tab"]:not([aria-selected="true"])', ex: true })),
};
for (const [id, list] of Object.entries(POINTED)) EXTRA[id] = [...(EXTRA[id] ?? []), ...list];

// An item is drawn only in its open menu, and holds no state that opens it: `holder` is the menu, driven open and claimed in the root's place. The item is the root, so a name set on it is read by it.
const IN_OPEN_MENU = { state: 'open', holder: 'ui-menu', drive: { keys: ['ArrowDown'] } };
EXTRA['menu-item'] = [
  { name: 'extra · disabled, in its open menu', ...IN_OPEN_MENU, root: 'ui-menu-item[disabled]', ex: true },
  { name: 'extra · with a submenu, in its open menu', ...IN_OPEN_MENU, root: 'ui-menu-item[value="share"]', html: '<div><ui-button id="case-send">Send</ui-button><ui-menu for="case-send"><ui-menu-item value="share">Share to<ui-menu><ui-menu-item value="mail">Mail</ui-menu-item></ui-menu></ui-menu-item></ui-menu></div>' },
];
/** As EXTRA, for a layer item, by tag: a panel its own cases leave closed. Its `drive` is the case's own, so an example without the part is never driven. */
const LAYER_EXTRA = {
  'block-trigger': [{ name: 'extra · its panel open', state: 'open', drive: { start: 'block-trigger-handle', keys: ['Enter'] }, html: '<block-trigger storage-key=""><block-trigger-handle data-part="handle" aria-label="Open the settings">+</block-trigger-handle><div data-part="panel" popover aria-label="Settings"><p>Theme, text size and zoom.</p></div></block-trigger>' }],
  'block-composer': [{ name: 'extra · the effort panel open', state: 'open', drive: { start: 'ui-button[data-part="effort"]', keys: ['Enter'] }, ex: true },
    { name: 'extra · the list of matches open', state: 'open', drive: { start: '[data-part="text"]', keys: ['/'] }, html: '<block-composer><ui-textarea data-part="input" aria-label="Message" rows="1"></ui-textarea><div data-part="bar"><ui-button data-part="send" variant="primary" aria-label="Send" disabled>Send</ui-button></div><div data-part="matches" aria-label="Matches"><div role="group" data-trigger="/"><span data-part="label">Model</span><ui-option value="sonnet" aria-selected="true"><span data-part="label">Sonnet</span><span data-part="end">In use</span></ui-option><ui-option value="haiku">Haiku</ui-option></div></div></block-composer>' }],
};

const optionList = (example) => `<ui-option value="us">United States</ui-option>${example}`;

export function cases(manifest) {
  const component = /^ui-/.test(manifest.tag ?? ''); // STATES and EXTRA are by component id: a layer item that shares an id (a block's private `card`) takes none of them
  const root = manifest.root ?? manifest.tag;
  const flag = (p) => ({ [attrOf(p)]: '' });
  const variants = [
    { label: 'default', attrs: {} },
    ...(manifest.props ?? []).filter((p) => p.type === 'boolean' && p.attribute !== false).map((p) => ({ label: attrOf(p), attrs: flag(p) })),
    ...(manifest.props ?? []).filter((p) => p.type === 'enum' && p.attribute !== false).flatMap((p) => (p.values || []).map((v) => ({ label: `${attrOf(p)}=${v}`, attrs: { [attrOf(p)]: v } }))),
  ];
  // A state with a `drive` in the manifest (kit/manifest.ts, State) is driven by it when STATES has no entry for the component.
  const driven = Object.fromEntries((manifest.states ?? []).filter((s) => s && typeof s === 'object' && s.drive).map((s) => [s.name, s.drive]));
  const own = (component && STATES[manifest.id]) || Object.keys(driven);
  const out = [];
  for (const v of variants) {
    const disabled = 'disabled' in v.attrs;
    const readonly = 'readonly' in v.attrs;
    const states = component && ALWAYS_IN_A_STATE.has(manifest.id) ? [] : [null];
    for (const s of own) {
      if (disabled && (manifest.id === 'option' ? s !== 'open' : NEEDS_INTERACTION.has(s) || (driven[s] && 'keys' in driven[s]))) continue;
      if (readonly && s === 'user-invalid') continue; // a read-only control is never invalid
      if (readonly && s === 'open' && READONLY_SHUT.has(manifest.id)) continue; // nor open, for these (D69)
      if (manifest.id === 'date-picker' && s === 'open' && v.attrs.mode === 'time') continue; // a time-only picker has no calendar to open (L-083)
      states.push(s);
    }
    for (const s of states) {
      const c = { id: manifest.id, tag: manifest.tag ?? root, name: s ? `${v.label} · ${s}` : v.label, attrs: v.attrs, state: s, html: manifest.example, root, ...(s && !(component && STATES[manifest.id]) && driven[s] ? { drive: driven[s] } : {}) };
      if (component && manifest.id === 'option') {
        // The option sits in an opened select. The first option is the chosen one at mount; the root is the second. For `selected` the
        // driver picks the root with the keys, so the claim cannot hold unless it ran.
        c.html = `<ui-select aria-label="Region"><div data-part="list">${optionList(manifest.example)}</div></ui-select>`;
        c.root = 'ui-option[value="eu"]';
      }
      out.push(c);
    }
  }
  for (const { ex, ...e } of (component ? EXTRA[manifest.id] : LAYER_EXTRA[manifest.tag]) || []) out.push({ id: manifest.id, tag: manifest.tag, attrs: {}, state: null, root, ...(ex ? { html: manifest.example } : {}), ...e });
  if (component) for (const c of out) if (!c.point && POINT[manifest.id] && (c.state === 'hover' || c.state === 'press')) c.point = POINT[manifest.id];
  // A layer item's other examples are its variants and states: each is a case, driven into `state` (hover, focus-visible) when it names one.
  if (!component || !FROZEN.includes(manifest.id)) for (const e of manifest.examples ?? []) {
    out.push({ id: manifest.id, tag: manifest.tag ?? root, attrs: {}, state: e.state ?? null, root, name: `example · ${e.title}${e.state ? ` · ${e.state}` : ''}`, html: e.markup });
    // What is under the pointer can be held down too (L-058): a hover example is also a press case, on the same target.
    if (e.state === 'hover') out.push({ id: manifest.id, tag: manifest.tag ?? root, attrs: {}, state: 'press', root, name: `example · ${e.title} · press`, html: e.markup });
    // A popup's example is drawn only open: a component with an `open` state also opens each example that names no state, by the same driver as its own open case,
    // but not one whose root is disabled or a time-only date picker (they open nothing, as the crossed cases above skip them). Not a layer item: a block's open
    // driver starts on a part an example may lack.
    const shut = /^\s*<[^>]*\sdisabled[\s>=]/.test(e.markup) || (manifest.id === 'date-picker' && /\smode="time"/.test(e.markup));
    if (component && !e.state && !shut && own.includes('open')) out.push({ id: manifest.id, tag: manifest.tag ?? root, attrs: {}, state: 'open', root, name: `example · ${e.title} · open`, html: e.markup, ...(!(component && STATES[manifest.id]) && driven.open ? { drive: driven.open } : {}) });
  }
  return out;
}

const later = async (host) => {
  await Promise.all([...host.querySelectorAll('*')].map((e) => e.settled));
  for (let n = 0; n < 3; n++) await new Promise((r) => setTimeout(r, 0)); // not rAF: WebKit runs none in a frame that is off screen
};

/** Moves focus to the host's first tab stop with the Tab key, from a span before it, so the browser calls it :focus-visible. */
async function tab(host, drive) {
  const before = host.ownerDocument.createElement('span');
  before.tabIndex = 0;
  before.dataset.paint = '';
  host.before(before);
  before.focus();
  await drive([{ press: 'Tab' }]);
  await later(host);
  // WebKit's Tab passes over a link (macOS: links take Option+Tab), so a host whose first stop is a link is still unfocused: go again with the modifier.
  if (!host.contains(host.ownerDocument.activeElement)) {
    before.focus();
    await drive([{ press: 'Alt+Tab' }]);
    await later(host);
  }
}

/** The root in a form that has run a failed submit, `invalid` cancelled (the suite's way: no bubble, no focus move). */
async function failSubmit(host, root, clear) {
  const doc = host.ownerDocument;
  const form = doc.createElement('form');
  form.addEventListener('invalid', (e) => e.preventDefault(), true);
  root.before(form);
  form.append(root);
  await later(host);
  if (clear) { root.required = true; root.value = ''; }
  await later(host);
  form.requestSubmit();
  await later(host);
}

/** How long a hover or press state may take to appear after its move or press was delivered. */
const PAUSE_MS = 1000;
let hovered = false; // the pointer rests where a hover case left it: the next case moves it away first
let held = false; // the button is held where a press case left it: the next case moves away and lets it up first
/** What a pointer case points at: its `point` in the host, else the first drawn link or button that can be pressed (a hidden submit part has no box), else the root. */
let pointed = null;
const pointAt = (c, root, host) => {
  const t = (c.point && host.querySelector(c.point)) || [...host.querySelectorAll('a[href]:not([aria-disabled="true"]):not([aria-current]), button:not([disabled])')].find((e) => e.getBoundingClientRect().width > 0) || root;
  pointed = t;
  t.scrollIntoView({ block: 'center' });
  const r = t.getBoundingClientRect();
  return [r.x + r.width / 2, r.y + r.height / 2];
};
const drivers = {
  // The pointer over the first link or button that can be pressed, or over the root.
  hover: async (c, root, host, drive) => { const at = pointAt(c, root, host); hovered = true; await drive([{ move: at }]); },
  // The mouse button held down there (:active), let up only by the next case, away from it, so nothing is clicked.
  press: async (c, root, host, drive) => { const at = pointAt(c, root, host); held = true; hovered = true; await drive([{ down: at }]); },
  pressed: async (c, root) => { root.setAttribute('aria-pressed', 'true'); },
  'user-invalid': (c, root, host) => failSubmit(host, root, true),
  invalid: (c, root, host) => failSubmit(host, root, false),
  open: async (c, root, host, drive) => { await tab(host, drive); if (!OPEN_ON_FOCUS.has(c.id)) await drive([{ press: 'ArrowDown' }]); },
  active: async (c, root, host, drive) => { await tab(host, drive); await drive([{ press: 'ArrowDown' }, { press: 'ArrowDown' }]); },
  // Open, move the active row onto the root, pick it (which closes the list), open again: the root is the chosen option in an open list.
  selected: async (c, root, host, drive) => { await tab(host, drive); await drive([{ press: 'ArrowDown' }, { press: 'ArrowDown' }, { press: 'Enter' }, { press: 'ArrowDown' }]); },
  'focus-visible': async (c, root, host, drive) => { await tab(host, drive); },
  // Files dragged over a drop area (ui-upload): no engine lets a test drive a real drag, so a dragenter carrying a file is dispatched.
  over: async (c, root) => {
    const win = root.ownerDocument.defaultView, dt = new win.DataTransfer();
    dt.items.add(new win.File(['x'], 'x.txt', { type: 'text/plain' }));
    root.dispatchEvent(new win.DragEvent('dragenter', { dataTransfer: dt, bubbles: true, cancelable: true }));
  },
};

/** What each state says about itself. Independent of the drivers: a driver that does nothing fails here. */
const claims = {
  hover: (root) => root.matches(':hover') || !!root.querySelector(':hover') || !!pointed?.matches(':hover'),
  press: (root) => root.matches(':active') || !!root.querySelector(':active') || !!pointed?.matches(':active'),
  pressed: (root) => root.matches('[aria-pressed="true"]'),
  'user-invalid': (root) => root.matches(':state(user-invalid)'),
  invalid: (root) => root.matches(':state(invalid)'),
  open: (root) => root.matches(':state(open)') && (root.matches(':popover-open') || !!root.querySelector('[data-part="list"]:popover-open, [data-part="calendar"]:popover-open')),
  active: (root) => root.matches(':state(active)'),
  selected: (root) => root.matches(':state(selected)') && !!root.closest('ui-select')?.matches(':state(open)'),
  'focus-visible': (root) => { const f = root.ownerDocument.querySelector(':focus-visible'); return !!f && f !== root.ownerDocument.body && !f.hasAttribute('data-paint'); },
  over: (root) => root.matches(':state(over)'),
};

/** A manifest's own driver (kit/manifest.ts, State.drive): attributes on the root, or keys after a Tab into the case or a focus on `start`. */
async function driveState(d, root, host, drive) {
  if ('attrs' in d) { for (const [a, v] of Object.entries(d.attrs)) root.setAttribute(a, v); return; }
  if (d.start) host.querySelector(d.start)?.focus(); else await tab(host, drive);
  await drive(d.keys.map((k) => ({ press: k })));
}

/** A point of the viewport outside the host, where a pointer let go of the last case rests: a corner the new mount does not cover (at [0, 0] it may, and then draws its hover). */
const away = (host) => {
  const win = host.ownerDocument.defaultView, w = win.innerWidth - 1, h = win.innerHeight - 1;
  return [[0, 0], [w, h], [w, 0], [0, h]].find(([x, y]) => { const e = host.ownerDocument.elementFromPoint(x, y); return !e || !host.contains(e); }) ?? [0, 0];
};
/** Lets up a button a press case holds, away from the host, while the host is still mounted: WebKit leaves the next mount :active when the pressed element goes first. */
export async function letGo(host, drive) {
  if (!held) return;
  held = false; hovered = false;
  await drive([{ move: away(host) }, { release: true }]);
}
export async function apply(c, root, { drive, host = root.parentElement }) {
  if (c.state === 'open' && c.id === 'option') root = root.closest('ui-select');
  if (c.holder) root = root.closest(c.holder);
  if (held) { held = false; hovered = false; await drive([{ move: away(host) }, { release: true }]); }
  if (hovered && c.state !== 'hover') { hovered = false; await drive([{ move: away(host) }]); }
  // A case may first be put somewhere by keys of its own (`prepare`, as a State.drive), then driven into its state.
  if (c.prepare) { await driveState(c.prepare, root, host, drive); await later(host); }
  if (c.state) {
    if (c.drive) await driveState(c.drive, root, host, drive);
    else await drivers[c.state]?.(c, root, host, drive);
    await later(host);
  }
  if (c.state) {
    // A manifest's own `open` (ui-popover, ui-menu, the dialog blocks) must draw its popup too: a state with nothing shown would measure the popup closed.
    const reached = () => (c.drive ? root.matches(`:state(${c.state})`) && (c.state !== 'open' || shows(root)) : claims[c.state]?.(root));
    // The pointer's states are the browser's to apply after the move or the press reaches the page, and a busy machine can make that late (L-257: three full checks, WebKit, hover and press on a check box and a switch):
    // wait for it, in timers (WebKit runs no rAF in a frame that is off screen), up to PAUSE_MS. This waits for the same move or press, it sends nothing again: a driver that produces no state still fails, a second later.
    if (!reached() && (c.state === 'hover' || c.state === 'press') && !c.drive) for (let waited = 0; waited < PAUSE_MS && !reached(); waited += 20) await new Promise((r) => setTimeout(r, 20));
    if (!reached()) throw new Error(`the ${c.state} driver did not produce the state on ${c.name} (${c.tag})${c.state === 'hover' || c.state === 'press' ? ` within ${PAUSE_MS}ms` : ''}`);
  }
}

/** Every longhand of a computed style, values only, in the order of `names`. */
const valuesOf = (st, names) => names.map((n) => st.getPropertyValue(n));
/** A shown dialog out of the flow: its margins are left out of a drawn snapshot. Chromium gives an auto one as 0px until the next layout and then its used length, with the box in the same place;
 *  a margin that does something moves the box, which is read. */
const outOfFlowDialog = (el, st) => el.localName === 'dialog' && (st.position === 'fixed' || st.position === 'absolute');

/** In a closed popup: the element is, or is inside, a popover that is not showing or a dialog that is not open. Nothing of it is drawn. */
const inClosedPopup = (el) => !!el.closest('[popover]:not(:popover-open), dialog:not([open])');

export function snapshot(host, { drawn = false } = {}) {
  const doc = host.ownerDocument, win = doc.defaultView;
  const o = host.getBoundingClientRect();
  // Transitions and animations are finished first, so a value is the one the element rests at, not one a frame along the way.
  // An infinite animation (ui-spinner's ring) has no end, so it is read paused at its start: two snapshots then agree, as they do for one that ends.
  host.getBoundingClientRect();
  for (const a of doc.getAnimations()) { try { a.finish(); } catch { a.pause(); a.currentTime = 0; } }
  const names = [];
  const probe = win.getComputedStyle(host);
  for (let i = 0; i < probe.length; i++) if (!probe[i].startsWith('--')) names.push(probe[i]);
  const items = [...host.querySelectorAll('*')].map((el, i) => [el, i]).filter(([el]) => !drawn || !inClosedPopup(el)).map(([el, i]) => {
    const r = el.getBoundingClientRect();
    const own = win.getComputedStyle(el), noMargin = drawn && outOfFlowDialog(el, own);
    const item = { at: `<${el.localName}>#${i}`, box: [r.left - o.left, r.top - o.top, r.width, r.height], values: valuesOf(own, noMargin ? names.filter((n) => !n.startsWith('margin-')) : names) };
    for (const pseudo of ['::before', '::after']) {
      const st = win.getComputedStyle(el, pseudo);
      if (st.content !== 'none' && st.content !== 'normal') (item.pseudo ??= {})[pseudo] = valuesOf(st, names);
    }
    // A native text box's placeholder has no content to read, and a stylesheet may colour it (the password pattern).
    if (el.matches('input, textarea')) (item.pseudo ??= {})['::placeholder'] = valuesOf(win.getComputedStyle(el, '::placeholder'), names);
    return item;
  });
  return { names, items };
}

/** A stand-in path for every icon name a manifest example uses (a plain square), so a glyph exists and has the same box in both trees. */
export function standIns(manifests) {
  const out = {};
  for (const m of manifests) for (const [, name] of [m.example ?? '', ...((/^ui-/.test(m.tag ?? '') && EXTRA[m.id]) || []).map((e) => e.html)].join('\n').matchAll(/<ui-icon\b[^>]*\bname="([^"]+)"/g)) out[name] = 'M32,32H224V224H32Z';
  return out;
}
