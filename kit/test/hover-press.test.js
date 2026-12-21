// Hover and press (L-058): every interactive component draws the scale's hover step under a real pointer and its press step while the button is held,
// a disabled one neither, each read through the colour role the component's property defaults to (tokens/color: --color-hover, --color-press,
// --color-edge-hover, --color-accent-hover). One row a component; the pointer is trusted (window.drive), released away from the control so nothing is clicked.
// That hover sits only under `@media (hover: hover)`, required by the query itself, is a static line of scripts/check.mjs; this suite's context has no touch, so a touch is the browser
// line "a tapped ui-button keeps its rest look" there, which taps a button in a context made with hasTouch (hover: none) in each engine (L-068).
import { eq, test, mount, drive, mid } from './harness.js';
import '../components/tab/tab.define.js';
import '../components/tabs/tabs.define.js';
import '../components/tab-panel/tab-panel.define.js';
import '../components/tree/tree.define.js';
import '../components/tree-item/tree-item.define.js';
import '../components/disclosure/disclosure.define.js';
import '../components/calendar/calendar.define.js';
import '../components/combobox/combobox.define.js';
import '../components/otp/otp.define.js';
import '../components/date-picker/date-picker.define.js';
import '../components/upload/upload.define.js';
import '../components/toggle-group/toggle-group.define.js';
import '../components/carousel/carousel.define.js';
import '../components/splitter/splitter.define.js';
import '../blocks/nav-menu/nav-menu.define.js';
import '../blocks/command/command.define.js';
import '../blocks/composer/composer.define.js';
import '../components/listbox/listbox.define.js';

/** Each stylesheet a row needs beyond kit/test/index.html's (a pattern's or a block's), loaded once. */
const sheets = new Set();
const link = (href) => sheets.has(href) ? null : new Promise((resolve, reject) => {
  sheets.add(href);
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  l.addEventListener('load', resolve, { once: true });
  l.addEventListener('error', () => reject(new Error(`${href} did not load`)), { once: true });
  document.head.append(l);
});

/** A role's colour where `at` sits, as the computed value of `prop` (background-color, border-top-color, or background-image as the splitter's line draws it). */
const roleAt = (at, name, prop) => {
  const i = document.createElement('i');
  i.style.cssText = prop === 'background-image' ? `background-image: linear-gradient(var(${name}), var(${name}))` : prop === 'background-color' ? `background-color: var(${name})` : `border: 1px solid var(${name})`;
  at.append(i);
  const c = getComputedStyle(i).getPropertyValue(prop);
  i.remove();
  return c;
};
const finish = (el) => { for (const a of el.getAnimations({ subtree: true })) a.finish(); };
/** The value a row reads: `prop` of `read` (an element, or [element, '::before']). */
const look = ([el, pseudo], prop) => { finish(el); return getComputedStyle(el, pseudo ?? null).getPropertyValue(prop); };
const away = [1, 1];
/** Lets the button up so that nothing is clicked: away from the control, or, on a link (which Firefox starts to drag when a held pointer leaves it, and keeps :active), in place with the click cancelled. */
const letGo = async (root, el) => {
  if (!el.closest('a[href]')) { await drive([{ move: away }, { up: away }]); return; }
  const stop = (e) => e.preventDefault();
  root.addEventListener('click', stop, true);
  await drive([{ up: mid(el) }]);
  root.removeEventListener('click', stop, true);
};

/**
 * A row: `markup` (the mount, light scheme at 14px), `at` the element the pointer goes to, `read` what is read ([element] or [element, pseudo]), `prop` the property,
 * `hover` and `press` the roles drawn (null: that look is not drawn by this component), `off` the markup disabled (null: it has no disabled state).
 */
const q = (sel) => (root) => root.querySelector(sel);
const before = (sel) => (root) => [root.querySelector(sel), '::before'];
const H = '--color-hover', FH = '--color-field-hover', P = '--color-press', E = '--color-edge-hover', A = '--color-accent-hover';
const TABS = (extra = '') => `<ui-tabs aria-label="Settings" value="general"><div data-part="list"><ui-tab value="general">General</ui-tab><ui-tab value="privacy"${extra}>Privacy</ui-tab></div><ui-tab-panel value="general"><p>Name.</p></ui-tab-panel><ui-tab-panel value="privacy"><p>Who.</p></ui-tab-panel></ui-tabs>`;
const TREE = (extra = '') => `<ui-tree aria-label="Files" value="docs"><ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item><ui-tree-item value="readme"${extra}>Readme</ui-tree-item></ui-tree>`;
const CAL = (extra = '') => `<div lang="en"><ui-calendar aria-label="Departure" value="2026-11-18"${extra}></ui-calendar></div>`;
const RADIOS = (extra = '') => `<ui-radio-group aria-label="Plan" value="a"${extra}><ui-radio value="a">A</ui-radio><ui-radio value="b">B</ui-radio></ui-radio-group>`;
const SLIDES = (extra = '') => `<ui-carousel aria-label="Photos" value="a"${extra}><div data-part="slides"><figure value="a"><p>One.</p></figure><figure value="b"><p>Two.</p></figure></div></ui-carousel>`;
const PAGES = '<nav class="pagination" aria-label="Pagination"><ul><li><a href="#p1" aria-label="Previous page" aria-disabled="true">&lt;</a></li><li><a href="#p1" aria-current="page">1</a></li><li><a href="#p2">2</a></li></ul></nav>';
const ROW = '<table class="index"><tbody><tr><td><a href="#x">Alpha</a></td><td>One</td></tr></tbody></table>';
const NAV = '<block-nav-menu aria-label="Main"><ul><li><a href="#home" aria-current="page">Home</a></li><li><a href="#about">About</a></li><li><ui-disclosure><button data-part="summary" type="button">Products</button><ul data-part="panel"><li><a href="#alpha">Alpha</a></li></ul></ui-disclosure></li></ul></block-nav-menu>';
const escape = async () => { await drive([{ press: 'Escape' }]); };

/**
 * A row: `markup` (the mount, light scheme at 14px), `at` the element the pointer goes to (default the first element), `read` what is read ([element] or [element, pseudo]), `prop`
 * the property (default background-color), `hover` and `press` the roles drawn (null: not drawn by this row), `off` the markup disabled (null: none), `offAt` where the pointer goes then,
 * `css` stylesheets to load first, `after` what closes what a press opened.
 */
export const ROWS = [
  { id: 'ui-button', markup: '<ui-button>Save</ui-button>', hover: H, press: P, off: '<ui-button disabled>Save</ui-button>' },
  { id: 'ui-button variant=primary', markup: '<ui-button variant="primary">Save</ui-button>', hover: A, press: A, off: '<ui-button variant="primary" disabled>Save</ui-button>' },
  { id: 'ui-button variant=primary, its border', markup: '<ui-button variant="primary">Save</ui-button>', prop: 'border-top-color', hover: A, press: A, off: '<ui-button variant="primary" disabled>Save</ui-button>' },
  { id: 'ui-button variant=quiet', markup: '<ui-button variant="quiet">Save</ui-button>', hover: H, press: P, off: '<ui-button variant="quiet" disabled>Save</ui-button>' },
  { id: 'ui-button in a ui-toggle-group', markup: '<ui-toggle-group aria-label="Align" value="left"><ui-button value="left">Left</ui-button><ui-button value="right">Right</ui-button></ui-toggle-group>', at: q('ui-button[value="right"]'), hover: H, press: P, off: '<ui-toggle-group aria-label="Align" value="left" disabled><ui-button value="left">Left</ui-button><ui-button value="right">Right</ui-button></ui-toggle-group>' },
  { id: 'ui-tab', markup: TABS(), at: q('ui-tab[value="privacy"]'), hover: H, press: P, off: TABS(' disabled') },
  { id: 'ui-tree-item', markup: TREE(), at: q('ui-tree-item[value="readme"]'), read: before('ui-tree-item[value="readme"]'), hover: H, press: P, off: TREE(' disabled') },
  { id: 'ui-tree-item, a parent while its child is under the pointer', markup: TREE(), at: q('ui-tree-item[value="guide"]'), read: before('ui-tree-item[value="docs"]'), hover: null, press: null, still: true },
  { id: 'ui-disclosure', markup: '<ui-disclosure><span data-part="summary">Shipping</span><div data-part="panel"><p>Two days.</p></div></ui-disclosure>', at: q('[data-part="summary"]'), hover: H, press: P, off: '<ui-disclosure disabled><span data-part="summary">Shipping</span><div data-part="panel"><p>Two days.</p></div></ui-disclosure>' },
  { id: 'ui-calendar, a day', markup: CAL(), at: q('[data-part="day"][data-date="2026-11-10"]'), hover: H, press: P, off: CAL(' disabled') },
  { id: 'ui-calendar, the next month', markup: CAL(), at: q('[data-part="next"]'), hover: H, press: P, off: CAL(' disabled') },
  { id: 'ui-select, its ground', markup: '<ui-select aria-label="Region"><div data-part="list"><ui-option value="eu">Europe</ui-option></div></ui-select>', hover: FH, press: P, after: escape, off: '<ui-select aria-label="Region" disabled><div data-part="list"><ui-option value="eu">Europe</ui-option></div></ui-select>' },
  { id: 'ui-combobox', markup: '<ui-combobox aria-label="City"><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox>', hover: FH, press: null, after: escape, off: '<ui-combobox aria-label="City" disabled><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox>' },
  { id: 'ui-input', markup: '<ui-input aria-label="Email"></ui-input>', hover: FH, press: null, off: '<ui-input aria-label="Email" disabled></ui-input>' },
  { id: 'ui-number', markup: '<ui-number aria-label="Slope" value="2"></ui-number>', hover: FH, press: null, off: '<ui-number aria-label="Slope" value="2" disabled></ui-number>' },
  { id: 'ui-textarea', markup: '<ui-textarea aria-label="Note"></ui-textarea>', hover: FH, press: null, off: '<ui-textarea aria-label="Note" disabled></ui-textarea>' },
  { id: 'ui-otp', markup: '<ui-otp aria-label="Code" length="4"></ui-otp>', read: (root) => [root.querySelector('[data-part="cell"]:last-child')], hover: FH, press: null, off: '<ui-otp aria-label="Code" length="4" disabled></ui-otp>' },
  { id: 'ui-date-picker', markup: '<ui-date-picker aria-label="Departure"></ui-date-picker>', hover: FH, press: null, after: escape, off: '<ui-date-picker aria-label="Departure" disabled></ui-date-picker>' },
  { id: 'ui-combobox, its border stays clear under Flat', markup: '<ui-combobox aria-label="City"><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox>', at: q('ui-combobox'), prop: 'border-top-color', hover: null, press: null, still: true, after: escape },
  { id: 'ui-combobox, its border under Physical', markup: '<div data-material="physical"><ui-combobox aria-label="City"><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox></div>', at: q('ui-combobox'), prop: 'border-top-color', hover: E, press: null, after: escape },
  { id: 'ui-input, its border stays clear under Flat', markup: '<ui-input aria-label="Email"></ui-input>', at: q('ui-input'), prop: 'border-top-color', hover: null, press: null, still: true },
  { id: 'ui-input, its border under Physical', markup: '<div data-material="physical"><ui-input aria-label="Email"></ui-input></div>', at: q('ui-input'), prop: 'border-top-color', hover: E, press: null },
  { id: 'ui-number, its border stays clear under Flat', markup: '<ui-number aria-label="Slope" value="2"></ui-number>', at: q('ui-number'), prop: 'border-top-color', hover: null, press: null, still: true },
  { id: 'ui-number, its border under Physical', markup: '<div data-material="physical"><ui-number aria-label="Slope" value="2"></ui-number></div>', at: q('ui-number'), prop: 'border-top-color', hover: E, press: null },
  { id: 'ui-textarea, its border stays clear under Flat', markup: '<ui-textarea aria-label="Note"></ui-textarea>', at: q('ui-textarea'), prop: 'border-top-color', hover: null, press: null, still: true },
  { id: 'ui-textarea, its border under Physical', markup: '<div data-material="physical"><ui-textarea aria-label="Note"></ui-textarea></div>', at: q('ui-textarea'), prop: 'border-top-color', hover: E, press: null },
  { id: 'ui-otp, its border stays clear under Flat', markup: '<ui-otp aria-label="Code" length="4"></ui-otp>', read: (root) => [root.querySelector('[data-part="cell"]:last-child')], prop: 'border-top-color', hover: null, press: null, still: true },
  { id: 'ui-otp, its border under Physical', markup: '<div data-material="physical"><ui-otp aria-label="Code" length="4"></ui-otp></div>', at: q('ui-otp'), read: (root) => [root.querySelector('[data-part="cell"]:last-child')], prop: 'border-top-color', hover: E, press: null },
  { id: 'ui-date-picker, its border stays clear under Flat', markup: '<ui-date-picker aria-label="Departure"></ui-date-picker>', at: q('ui-date-picker'), prop: 'border-top-color', hover: null, press: null, still: true, after: escape },
  { id: 'ui-date-picker, its border under Physical', markup: '<div data-material="physical"><ui-date-picker aria-label="Departure"></ui-date-picker></div>', at: q('ui-date-picker'), prop: 'border-top-color', hover: E, press: null, after: escape },
  { id: 'ui-slider', markup: '<ui-slider aria-label="Size" min="10" max="22" value="14"></ui-slider>', read: (root) => [root.querySelector('[data-part="thumb"]')], hover: A, press: A, off: '<ui-slider aria-label="Size" min="10" max="22" value="14" disabled></ui-slider>' },
  { id: 'ui-checkbox', markup: '<ui-checkbox>Updates</ui-checkbox>', read: (root) => [root.querySelector('[data-part="mark"]')], hover: H, press: P, off: '<ui-checkbox disabled>Updates</ui-checkbox>' },
  { id: 'ui-checkbox, checked', markup: '<ui-checkbox checked>Updates</ui-checkbox>', read: (root) => [root.querySelector('[data-part="mark"]')], hover: A, press: A, off: '<ui-checkbox checked disabled>Updates</ui-checkbox>' },
  { id: 'ui-radio', markup: RADIOS(), at: q('ui-radio[value="b"]'), read: (root) => [root.querySelector('ui-radio[value="b"] > [data-part="mark"]')], hover: H, press: P, off: RADIOS(' disabled') },
  { id: 'ui-radio, checked', markup: RADIOS(), at: q('ui-radio[value="a"]'), read: (root) => [root.querySelector('ui-radio[value="a"] > [data-part="mark"]')], hover: A, press: A, off: RADIOS(' disabled') },
  { id: 'ui-switch', markup: '<ui-switch>Public</ui-switch>', read: (root) => [root.querySelector('[data-part="track"]')], hover: P, press: P, off: '<ui-switch disabled>Public</ui-switch>' },
  { id: 'ui-switch, checked', markup: '<ui-switch checked>Public</ui-switch>', read: (root) => [root.querySelector('[data-part="track"]')], hover: A, press: A, off: '<ui-switch checked disabled>Public</ui-switch>' },
  { id: 'ui-upload, its button', markup: '<ui-upload aria-label="Files"></ui-upload>', at: q('[data-part="button"]'), hover: H, press: P, off: '<ui-upload aria-label="Files" disabled></ui-upload>' },
  { id: 'ui-carousel, its next control', markup: SLIDES(), at: q('[data-part="next"]'), hover: H, press: P, off: SLIDES(' disabled') },
  { id: 'ui-carousel, a dot', markup: SLIDES(), at: q('[data-part="picker"] > [role="tab"]:nth-child(2)'), read: before('[data-part="picker"] > [role="tab"]:nth-child(2)'), hover: P, press: P, off: SLIDES(' disabled') },
  { id: 'ui-splitter, its handle', markup: '<ui-splitter aria-label="Sidebar" style="height:60px"><div data-part="start">A</div><div data-part="end">B</div></ui-splitter>', at: q('[data-part="handle"]'), prop: 'background-image', hover: E, press: E, off: null },
  { id: 'nav.pagination', css: ['../patterns/pagination/pagination.css'], markup: PAGES, at: q('a[href="#p2"]'), hover: H, press: P, off: PAGES, offAt: q('a[aria-disabled="true"]') },
  { id: 'section.toasts', css: ['../patterns/toast/toast.css'], markup: '<section class="toasts" aria-label="Notifications"><div data-part="toast"><div data-part="content">Saved.</div><button type="button" data-part="action">Undo</button></div></section>', at: q('button'), hover: H, press: P, off: null },
  { id: 'table.index, a row that links', css: ['../patterns/index/index.css'], markup: ROW, at: q('td:last-child'), hover: H, press: P, off: null },
  { id: 'block-nav-menu, a link', css: ['../blocks/nav-menu/nav-menu.css', '../components/disclosure/disclosure.css'], markup: NAV, at: q('a[href="#about"]'), hover: H, press: P, off: null },
  { id: 'block-nav-menu, a summary', css: ['../blocks/nav-menu/nav-menu.css'], markup: NAV, at: q('[data-part="summary"]'), hover: H, press: P, off: null },
];

const wrap = (inner) => `<div class="scope" style="font-size:14px;color-scheme:light;padding:40px">${inner}</div>`;

for (const row of ROWS) {
  await test(`${row.id}: under a trusted pointer it draws ${row.still ? 'nothing' : `the ${[row.hover && `hover role (${row.hover})`, row.press && `press role (${row.press})`].filter(Boolean).join(' and held the ')}`}${row.off ? ', disabled neither' : ''}`, async () => {
    for (const s of row.css ?? []) await link(s);
    const prop = row.prop ?? 'background-color';
    const at = (root, off) => (off && row.offAt ? row.offAt(root) : row.at ? row.at(root) : root.firstElementChild);
    const read = (root, off) => (row.read ? row.read(root) : [at(root, off)]);
    await drive([{ move: away }]);
    const root = await mount(wrap(row.markup));
    const rest = look(read(root), prop);
    const want = (name) => roleAt(read(root)[0].parentElement ?? root, name, prop);
    for (const name of [row.hover, row.press].filter(Boolean)) eq(rest === want(name), false, `at rest it is not already ${name}`);
    await drive([{ move: mid(at(root)) }]);
    eq(look(read(root), prop), row.hover ? want(row.hover) : rest, row.hover ? `under the pointer: ${row.hover}` : 'under the pointer: unchanged');
    await drive([{ down: mid(at(root)) }]);
    eq(look(read(root), prop), row.press ? want(row.press) : row.hover && !row.still ? want(row.hover) : rest, row.press ? `held: ${row.press}` : 'held: no press look');
    await letGo(root, at(root));
    await row.after?.();
    await drive([{ move: away }]);
    document.activeElement?.blur?.(); // a press focuses what it lands on; a focused code box marks its active box
    eq(look(read(root), prop), rest, 'the pointer gone, it is back at rest');
    if (row.off) {
      const off = await mount(wrap(row.off));
      const still = look(read(off, true), prop);
      await drive([{ move: mid(at(off, true)) }]);
      eq(look(read(off, true), prop), still, 'disabled, under the pointer: no hover');
      await drive([{ down: mid(at(off, true)) }]);
      eq(look(read(off, true), prop), still, 'disabled, held: no press');
      await letGo(off, at(off, true));
      await row.after?.();
    }
  });
}

// L-320, the review of L-315: a field's hover and press rules do not outrank a block's or a page's rule that strips or sets its ground, and a page's own ground holds
// under the pointer. Read as computed values under a trusted pointer, not as rules.
const CLEAR = 'rgba(0, 0, 0, 0)';
const FIELDS = [
  ['input', '<ui-input aria-label="Email"></ui-input>', 'ui-input'],
  ['number', '<ui-number aria-label="Slope" value="2"></ui-number>', 'ui-number'],
  ['textarea', '<ui-textarea aria-label="Note"></ui-textarea>', 'ui-textarea'],
  ['select', '<ui-select aria-label="Region"><div data-part="list"><ui-option value="eu">Europe</ui-option></div></ui-select>', 'ui-select'],
  ['combobox', '<ui-combobox aria-label="City"><div data-part="list"><ui-option>Bern</ui-option></div></ui-combobox>', 'ui-combobox'],
  ['otp', '<ui-otp aria-label="Code" length="4"></ui-otp>', '[data-part="cell"]:last-child'],
  ['date-picker', '<ui-date-picker aria-label="Departure"></ui-date-picker>', 'ui-date-picker'],
];
const withStyle = (markup, style) => markup.replace(/^<([\w-]+)/, `<$1 style="${style}"`);
/** The ground of `sel` in `root` under the pointer, and the pointer sent away again. */
const hovered = async (root, host, sel) => {
  const at = root.querySelector(host);
  const el = root.querySelector(sel);
  await drive([{ move: mid(at) }]);
  const bg = getComputedStyle(el).backgroundColor;
  await drive([{ move: away }]);
  document.activeElement?.blur?.();
  return bg;
};

await test('hover: a page\'s own --<id>-hover-bg wins under the pointer on the seven fields, under Flat, Physical and Outline (L-320)', async () => {
  const own = 'rgb(250, 10, 10)', hov = 'rgb(10, 10, 250)';
  for (const material of [null, 'physical', 'outline']) for (const [id, markup, sel] of FIELDS) {
    await drive([{ move: away }]);
    const root = await mount(wrap(material ? `<div data-material="${material}">${withStyle(markup, `--${id}-bg:${own};--${id}-hover-bg:${hov}`)}</div>` : withStyle(markup, `--${id}-bg:${own};--${id}-hover-bg:${hov}`)));
    eq(await hovered(root, `ui-${id}`, sel), hov, `${id} under ${material ?? 'Flat'}: its own hover ground wins under the pointer`);
  }
});

// L-321 (D145, D146): a page's own --<id>-bg, set alone, is still the ground under the pointer. Set inline on the element, so no layer order can hide a failure.
await test('hover: a page\'s own --<id>-bg alone keeps its ground under the pointer on the seven fields, under Flat and Physical (L-321)', async () => {
  const own = 'rgb(250, 10, 10)';
  for (const material of [null, 'physical']) for (const [id, markup, sel] of FIELDS) {
    await drive([{ move: away }]);
    const root = await mount(wrap(material ? `<div data-material="${material}">${withStyle(markup, `--${id}-bg:${own}`)}</div>` : withStyle(markup, `--${id}-bg:${own}`)));
    eq(await hovered(root, `ui-${id}`, sel), own, `${id} under ${material ?? 'Flat'}: its own ground, set alone, stays under the pointer`);
  }
});

// L-327 (D150): a page's own --<id>-border-color, set alone, is still the edge under the pointer, as its ground is (D145). Inline on the element, so no layer order can hide a failure.
await test('hover: a page\'s own --<id>-border-color alone keeps its edge under the pointer on the seven fields, under Flat, Physical and Outline (L-327)', async () => {
  const own = 'rgb(250, 10, 10)';
  for (const material of [null, 'physical', 'outline']) for (const [id, markup, sel] of FIELDS) {
    await drive([{ move: away }]);
    const style = `--${id}-border-color:${own}`;
    const root = await mount(wrap(material ? `<div data-material="${material}">${withStyle(markup, style)}</div>` : withStyle(markup, style)));
    const edge = async () => { const el = root.querySelector(sel); return getComputedStyle(el).borderTopColor; };
    eq(await edge(), own, `${id} under ${material ?? 'Flat'}: its own edge at rest`);
    await drive([{ move: mid(root.querySelector(`ui-${id}`)) }]);
    const under = await edge();
    await drive([{ move: away }]);
    document.activeElement?.blur?.();
    eq(under, own, `${id} under ${material ?? 'Flat'}: its own edge, set alone, stays under the pointer`);
  }
});

await test('hover: a rule that strips a field\'s ground, of the palette\'s weight wins under the pointer on the seven fields (L-320)', async () => {
  const sheet = Object.assign(document.createElement('style'), { textContent: '@layer kit { .l320-bare > div > :is(ui-input, ui-number, ui-textarea, ui-select, ui-combobox, ui-date-picker), .l320-bare > div > ui-otp > [data-part="cells"] > [data-part="cell"] { background: none; } }' });
  document.head.append(sheet);
  try {
    for (const [id, markup, sel] of FIELDS) {
      await drive([{ move: away }]);
      const root = await mount(wrap(`<div class="l320-bare"><div>${markup}</div></div>`));
      eq(await hovered(root, `ui-${id}`, sel), CLEAR, `${id}: stripped by a page rule of one class and two tags (the palette's weight), it stays bare under the pointer`);
    }
  } finally { sheet.remove(); }
});

await test('hover: the command palette\'s bare field and the composer\'s text area draw no ground under the pointer (L-320)', async () => {
  for (const s of ['../components/combobox/combobox.css', '../components/option/option.css', '../components/button/button.css', '../components/icon/icon.css', '../patterns/dialog/dialog.css', '../blocks/command/command.css', '../components/text-field/text-field.css', '../components/textarea/textarea.css', '../blocks/composer/composer.css']) await link(s);
  await drive([{ move: away }]);
  const pal = await mount(wrap('<block-command id="bc"><button data-part="trigger" type="button">Commands</button><dialog data-part="dialog" class="dialog" aria-label="Commands"><ui-combobox aria-label="Command"><ui-option value="new">New file</ui-option></ui-combobox></dialog></block-command>'));
  const bc = pal.querySelector('block-command');
  bc.open();
  await bc.querySelector('ui-combobox').settled;
  eq(getComputedStyle(bc.querySelector('ui-combobox')).backgroundColor, CLEAR, 'the palette\'s field at rest is bare');
  eq(await hovered(pal, 'ui-combobox', 'ui-combobox'), CLEAR, 'the palette\'s field stays bare under the pointer (it drew a tint band at 0,2,1)');
  bc.close?.();
  const comp = await mount(wrap('<block-composer id="bc2"><ui-textarea data-part="input" aria-label="Message" rows="1"></ui-textarea><div data-part="bar"><ui-button data-part="add" variant="quiet" aria-label="Add">+</ui-button></div></block-composer>'));
  eq(await hovered(comp, 'ui-textarea', 'ui-textarea'), CLEAR, 'the composer\'s text area stays bare under the pointer');
});

await test('hover: the listbox\'s ground and border follow the material, and every material\'s hover roles are drawn on a text box (L-320)', async () => {
  const at = (root, value, prop) => { const i = document.createElement('i'); i.style[prop] = value; root.append(i); const c = getComputedStyle(i)[prop]; i.remove(); return c; };
  for (const scheme of ['light', 'dark']) {
    const root = await mount(`<div class="scope" style="font-size:14px;color-scheme:${scheme};padding:40px"><div id="n"><ui-listbox aria-label="L"><ui-option value="a">A</ui-option></ui-listbox></div>${['physical', 'frosted-glass', 'liquid-glass', 'outline'].map((m) => `<div data-material="${m}"><ui-listbox aria-label="L"><ui-option value="a">A</ui-option></ui-listbox><ui-input aria-label="x"></ui-input></div>`).join('')}</div>`);
    const lb = (m) => getComputedStyle((m ? root.querySelector(`[data-material="${m}"]`) : root.querySelector('#n')).querySelector('ui-listbox'));
    eq([lb().backgroundColor, lb().borderTopColor], [at(root, 'var(--color-field)', 'backgroundColor'), CLEAR], `${scheme}: a listbox under Flat is flat filled, its border clear`);
    for (const m of ['physical', 'frosted-glass', 'liquid-glass']) eq([lb(m).backgroundColor, lb(m).borderTopColor], [at(root, 'var(--color-mid)', 'backgroundColor'), at(root, 'var(--color-edge)', 'borderTopColor')], `${scheme}: a listbox under ${m} keeps its old ground and edge`);
    eq([lb('outline').backgroundColor, lb('outline').borderTopColor], [CLEAR, at(root, 'var(--color-muted)', 'borderTopColor')], `${scheme}: a listbox under Outline has no ground and the outline line`);
    for (const m of ['physical', 'frosted-glass', 'liquid-glass', 'outline']) {
      const input = root.querySelector(`[data-material="${m}"] > ui-input`);
      await drive([{ move: mid(input) }]);
      const st = getComputedStyle(input);
      eq([st.backgroundColor, st.borderTopColor], [m === 'outline' ? CLEAR : at(root, 'var(--color-mid)', 'backgroundColor'), at(root, 'var(--color-edge-hover)', 'borderTopColor')], `${scheme}: under ${m} a hovered text box draws ${m === 'outline' ? 'no ground' : 'its rest ground'} and the hovered edge`);
      await drive([{ move: away }]);
    }
  }
});
