// D167 (L-412): a contained element's corner falls to half its container's, then grows back with the inset:
// r = 0 where the inset is 0, else clamp(R / 2, max(R - inset, inset), R). One table over every site that nests a corner, at 10, 14 and 22px:
// each reads the site's computed corner, its container's radius and its inset, and asserts the rule's value; an inset-0 case for each rule's source.
import '../components/button/button.define.js';
import '../components/checkbox/checkbox.define.js';
import '../components/radio/radio.define.js';
import '../components/switch/switch.define.js';
import '../components/menu/menu.define.js';
import '../components/menu-item/menu-item.define.js';
import '../components/listbox/listbox.define.js';
import '../components/option/option.define.js';
import '../components/select/select.define.js';
import '../components/combobox/combobox.define.js';
import '../components/tree/tree.define.js';
import '../components/tree-item/tree-item.define.js';
import '../blocks/nav-menu/nav-menu.define.js';
import { eq, test, mount, task } from './harness.js';

// A test loads its own CSS: kit/test/index.html links components only.
for (const href of ['../components/disclosure/disclosure.css', '../patterns/dialog/dialog.css', '../blocks/nav-menu/nav-menu.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(href, import.meta.url).href });
  document.head.append(link);
  await new Promise((resolve) => { link.onload = link.onerror = resolve; });
}

const px = (v) => parseFloat(v);
const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
const settle = async (root) => { await Promise.all([...root.querySelectorAll('*')].map((e) => e.settled)); await task(); await task(); };
/** The rule: 0 at inset 0, else the container's radius less the inset, never under the inset or half the radius, never over the radius. */
const nested = (R, inset) => (inset === 0 ? 0 : Math.min(R, Math.max(R / 2, Math.max(R - inset, inset))));
const corner = (el, pseudo = null) => px(getComputedStyle(el, pseudo).borderTopLeftRadius);
/** A container's radius and its inset, as computed: its corner, and its padding plus border at the start edge. */
const box = (el) => { const s = getComputedStyle(el); return { R: px(s.borderTopLeftRadius), inset: px(s.paddingLeft) + px(s.borderLeftWidth) }; };

const menu = (f, vars = '') => `<div class="scope" style="font-size:${f}px;padding:20px;${vars}"><ui-button id="t">View</ui-button><ui-menu id="m" for="t"><ui-menu-item id="row" value="a">Reload</ui-menu-item><ui-menu-item value="b">Grid</ui-menu-item></ui-menu></div>`;
const listbox = (f, vars = '') => `<div class="scope" style="font-size:${f}px;padding:20px"><ui-listbox id="lb" aria-label="Pick" style="${vars}"><ui-option id="row" value="a">One</ui-option><ui-option value="b">Two</ui-option></ui-listbox></div>`;
const select = (f, vars = '') => `<div class="scope" style="font-size:${f}px;padding:20px"><ui-select id="sel" name="s" aria-label="Pick" style="${vars}"><div data-part="list"><ui-option id="row" value="a">One</ui-option><ui-option value="b">Two</ui-option></div></ui-select></div>`;
const combobox = (f, vars = '') => `<div class="scope" style="font-size:${f}px;padding:20px"><ui-combobox id="cb" name="c" aria-label="Pick" style="${vars}"><div data-part="list"><ui-option id="row" value="a">One</ui-option><ui-option value="b">Two</ui-option></div></ui-combobox></div>`;
const tree = (f) => `<div class="scope" style="font-size:${f}px"><ui-tree aria-label="Files" value="a"><ui-tree-item id="row" value="a">Readme</ui-tree-item></ui-tree></div>`;
const nav = (f, vars = '') => `<div class="scope" style="font-size:${f}px;${vars}"><block-nav-menu aria-label="Main"><ul><li><ui-disclosure open><button data-part="summary" type="button">Products</button><ul data-part="panel"><li><a id="row" href="#one">One</a></li><li><a href="#two">Two</a></li></ul></ui-disclosure></li></ul></block-nav-menu></div>`;
const marks = (f) => `<div class="scope" style="font-size:${f}px"><ui-checkbox id="cbx">A</ui-checkbox><ui-radio id="rad" name="r">B</ui-radio><ui-switch id="sw">C</ui-switch></div>`;

/** Each site: how to mount it at F, and what its corner, its container's box and its row are. `vars` zeroes the container's padding and border (the inset-0 case). */
const SITES = [
  { id: 'menu row', make: menu, zero: '--menu-padding:0px;--menu-border-width:0px', open: (w) => { w.querySelector('#m').open = true; }, row: (w) => w.querySelector('#row'), container: (w) => w.querySelector('#m') },
  { id: 'listbox row', make: listbox, zero: '--listbox-padding:0px;--listbox-border-width:0px', row: (w) => w.querySelector('#row'), container: (w) => w.querySelector('#lb') },
  { id: 'select row', make: select, zero: '--select-list-padding:0px;--select-border-width:0px', open: (w) => { w.querySelector('#sel').open = true; }, row: (w) => w.querySelector('#row'), container: (w) => w.querySelector('#sel [data-part="list"]') },
  { id: 'combobox row', make: combobox, zero: '--combobox-list-padding:0px;--combobox-border-width:0px', open: (w) => { w.querySelector('#cb').open = true; }, row: (w) => w.querySelector('#row'), container: (w) => w.querySelector('#cb [data-part="list"]') },
  { id: 'nav-menu panel link', make: nav, zero: '--block-nav-menu-panel-padding:0px;--block-nav-menu-panel-border-width:0px', row: (w) => w.querySelector('#row'), container: (w) => w.querySelector('ui-disclosure > [data-part="panel"]') },
];

for (const f of [10, 14, 22]) {
  for (const site of SITES) {
    for (const zero of [false, true]) {
      await test(`nested corner (D167): ${site.id} at ${f}px${zero ? ', the container with no padding and no border: 0' : ''}`, async () => {
        const w = await mount(site.make(f, zero ? site.zero : ''));
        site.open?.(w);
        await settle(w);
        const { R, inset } = box(site.container(w));
        if (zero) eq(inset, 0, 'the fixture has no inset');
        else eq(inset > 0 && R > 0, true, `the container has a corner and an inset (R ${R}, inset ${inset})`);
        near(corner(site.row(w)), nested(R, inset), `${site.id} at ${f}px (container ${R}, inset ${inset})`);
      });
    }
  }

  await test(`nested corner (D167): the nested token at ${f}px is the rule over the control radius and one margin, and 0 at margin 0`, async () => {
    const w = await mount(`<div class="scope" style="font-size:${f}px"></div>`);
    const R = token(w, '--radius-control'), M = token(w, '--control-margin');
    near(token(w, '--radius-nested'), nested(R, M), `r ${R}, M ${M}`);
    near(token(w, '--radius-nested'), { 10: 3, 14: 5, 22: 13 }[f], 'the pinned values at the defaults: 3, 5, 13');
    const z = await mount(`<div class="scope" style="font-size:${f}px;--control-margin:0px"></div>`);
    near(token(z, '--radius-nested'), 0, 'no margin, no corner');
  });

  await test(`nested corner (D167): a tree row's ground at ${f}px nests in the row's corner by its 2px inset`, async () => {
    const w = await mount(tree(f));
    await settle(w);
    const row = w.querySelector('#row'), R = token(w, '--radius-control');
    near(corner(row, '::before'), nested(R, 2), `ground at ${f}px (row ${R}, inset 2)`);
  });

  await test(`nested corner (D167): the small button, the kbd's cousins and the three marks' rows read the nested token at ${f}px`, async () => {
    const w = await mount(`<div class="scope" style="font-size:${f}px"><ui-button id="sm" size="sm">Go</ui-button>${marks(f)}</div>`);
    await settle(w);
    const want = nested(token(w, '--radius-control'), token(w, '--control-margin'));
    for (const id of ['sm', 'cbx', 'rad', 'sw']) near(corner(w.querySelector(`#${id}`)), want, `#${id} at ${f}px`);
  });
}
