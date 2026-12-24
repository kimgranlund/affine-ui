// Tests of a surface's line under Flat (D245): on the page a card, an alert, an item and the sidebar have a clear border of the same width; on any other surface, whose fill can be their own, the line.
// A test loads its own CSS: kit/test/index.html links components only.
import '../components/popover/popover.define.js';
import '../components/hover-card/hover-card.define.js';
import '../shells/app/app.define.js';
import { eq, test, mount } from './harness.js';

for (const href of ['patterns/alert/alert.css', 'patterns/item/item.css', 'patterns/empty/empty.css', 'patterns/turn/turn.css', 'patterns/dialog/dialog.css', 'patterns/drawer/drawer.css', 'patterns/toast/toast.css', 'patterns/preview/preview.css', 'shells/app/components/sidebar/sidebar.css', 'shells/app/app.css']) {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../${href}`, import.meta.url).href });
  await new Promise((resolve, reject) => { link.onload = resolve; link.onerror = () => reject(new Error(`${href} did not load`)); document.head.append(link); });
}

const CLEAR = 'rgba(0, 0, 0, 0)';
const PARTS = '<ui-card class="s"><p>Card</p></ui-card><div class="alert s"><div data-part="body">Alert</div></div><div class="item s"><div data-part="content">Item</div></div>';
const colorIn = (at, value) => { const i = document.createElement('i'); i.style.color = value; at.append(i); const c = getComputedStyle(i).color; i.remove(); return c; };
const edges = (at) => [...at.querySelectorAll('.s')].map((el) => getComputedStyle(el).borderTopColor);
/** Each ground a surface can sit on, closed popups included: a computed style needs no open popup. */
const HOSTS = {
  card: `<ui-card>${PARTS}</ui-card>`, 'a card at level dialog': `<ui-card level="dialog">${PARTS}</ui-card>`, 'a wrapper in a card': `<ui-card><div><div>${PARTS}</div></div></ui-card>`,
  alert: `<div class="alert"><div data-part="body">${PARTS}</div></div>`, item: `<div class="item"><div data-part="content">${PARTS}</div></div>`, empty: `<div class="empty">${PARTS}</div>`,
  dialog: `<dialog class="dialog">${PARTS}</dialog>`, drawer: `<dialog class="drawer">${PARTS}</dialog>`, toast: `<section class="toasts"><div data-part="toast"><div data-part="content">${PARTS}</div></div></section>`,
  preview: `<div class="preview">${PARTS}</div>`, popover: `<ui-button id="po">Open</ui-button><ui-popover for="po" aria-label="x">${PARTS}</ui-popover>`, 'hover card': `<a id="hc" href="#x">Link</a><ui-hover-card for="hc">${PARTS}</ui-hover-card>`,
  sidebar: `<shell-app style="--shell-app-min-height: 0"><shell-app-sidebar><div data-part="body">${PARTS}</div></shell-app-sidebar><main>x</main></shell-app>`,
  'a person\'s turn': `<article class="turn" data-from="person"><div data-part="body">${PARTS}</div></article>`,
};

await test('surface line: on the page, in the app shell\'s main and in a flat region a card, an alert, an item and the sidebar have a clear border as wide as before, in both schemes', async () => {
  for (const scheme of ['light', 'dark']) {
    const at = await mount(`<div class="scope" style="font-size:14px;color-scheme:${scheme}">${PARTS}<div data-material="flat">${PARTS}</div><shell-app style="--shell-app-min-height: 0"><shell-app-sidebar><div data-part="body">x</div></shell-app-sidebar><main>${PARTS}</main></shell-app></div>`);
    eq(edges(at), Array(9).fill(CLEAR), `${scheme}: clear`);
    eq([...at.querySelectorAll('.s')].map((el) => getComputedStyle(el).borderTopWidth), Array(9).fill('1px'), `${scheme}: the width stays`);
    const side = getComputedStyle(at.querySelector('shell-app-sidebar'));
    eq([side.borderInlineEndColor, side.borderInlineEndWidth], [CLEAR, '1px'], `${scheme}: the sidebar's end edge`);
  }
});

for (const [name, html] of Object.entries(HOSTS)) await test(`surface line: on ${name} each draws --color-line`, async () => {
  const at = await mount(`<div class="scope" style="font-size:14px;color-scheme:light">${html}</div>`), scope = at.matches('.scope') ? at : at.querySelector('.scope');
  eq(edges(at), Array(3).fill(colorIn(scope, 'var(--color-line)')), 'the line');
});

await test('surface line: what is no surface on the page keeps its edge: the default button, an empty\'s dashes, a toned alert, a dialog and a person\'s turn', async () => {
  const at = await mount('<div class="scope" style="font-size:14px;color-scheme:light"><ui-button>Go</ui-button><div class="empty">None</div><div class="alert" data-tone="critical">No</div><ui-card level="dialog">D</ui-card><article class="turn" data-from="person"><div data-part="body">Hi</div></article></div>');
  const scope = at.matches('.scope') ? at : at.querySelector('.scope'), edge = (sel) => getComputedStyle(at.querySelector(sel)).borderTopColor, role = (n) => colorIn(scope, `var(--color-${n})`);
  eq([edge('ui-button'), edge('.empty'), edge('.alert'), edge('ui-card'), edge('.turn > [data-part="body"]')], [role('edge'), role('line'), role('critical'), role('edge'), role('line')], 'edges');
});

await test('surface line: a page draws every line again by setting the role on its root, and a part\'s own border colour wins on the page and on a surface', async () => {
  let at = await mount(`<div class="scope" style="font-size:14px;color-scheme:light;--color-surface-line: rgb(1, 2, 3)">${PARTS}</div>`);
  eq(edges(at), Array(3).fill('rgb(1, 2, 3)'), 'the role, set by the page');
  at = await mount(`<div class="scope" style="font-size:14px;--card-border-color: rgb(4, 5, 6);--pattern-alert-border-color: rgb(4, 5, 6);--pattern-item-border-color: rgb(4, 5, 6)">${PARTS}<ui-card>${PARTS}</ui-card></div>`);
  eq(edges(at), Array(6).fill('rgb(4, 5, 6)'), 'the part\'s own property');
});

await test('surface line: a flat region inside a lit one is Flat again: clear on the page, a line on a card', async () => {
  const at = await mount(`<div class="scope" style="font-size:14px;color-scheme:light"><div data-material="physical"><div data-material="flat">${PARTS}<ui-card>${PARTS}</ui-card></div></div></div>`), scope = at.matches('.scope') ? at : at.querySelector('.scope');
  const line = colorIn(scope, 'var(--color-line)');
  eq(edges(at), [CLEAR, CLEAR, CLEAR, line, line, line], 'edges');
});
