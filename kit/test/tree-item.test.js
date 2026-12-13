// Tests of ui-tree-item (kit/components/tree-item) on its own: its parts, its actions and its row's geometry. The keys are the tree's: ./tree.test.js.
import '../components/tree/tree.define.js';
import '../components/tree-item/tree-item.define.js';
import { stage, eq, test, mount } from './harness.js';

const TREE = '<ui-tree aria-label="Files" value="readme"><ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item><ui-tree-item value="readme">Readme</ui-tree-item></ui-tree>';
const item = (v) => /** @type {any} */ (stage.querySelector(`ui-tree-item[value="${v}"]`));

await test('ui-tree-item: creates its toggle part at its start, on a parent and on a leaf', async () => {
  await mount(TREE);
  eq([item('docs').firstElementChild.getAttribute('data-part'), item('docs').firstElementChild.hasAttribute('data-created'), item('docs').firstElementChild.getAttribute('aria-hidden'), item('readme').firstElementChild.getAttribute('data-part')], ['toggle', true, 'true', 'toggle'], 'the toggle parts');
  eq([getComputedStyle(item('docs').firstElementChild, '::before').visibility, getComputedStyle(item('readme').firstElementChild, '::before').visibility], ['visible', 'hidden'], 'a caret on the parent, none on the leaf');
});

await test('ui-tree-item: toggle, expand and collapse open a parent and turn its caret; a leaf takes none', async () => {
  await mount(TREE);
  const docs = item('docs'), caret = () => getComputedStyle(docs.firstElementChild, '::before').transform;
  const closed = caret();
  eq([docs.expanded, docs.getAttribute('aria-expanded'), docs.matches(':state(expanded)')], [false, 'false', false], 'closed at first');
  eq(docs.expand(), true, 'expand returns true');
  await docs.settled;
  eq([docs.expanded, docs.getAttribute('aria-expanded'), docs.matches(':state(expanded)'), docs.hasAttribute('expanded'), caret() !== closed], [true, 'true', true, true, true], 'open, the attribute reflected, the caret turned');
  eq([docs.expand(), docs.collapse(), docs.toggle()], [false, true, true], 'expand again is no change; collapse and toggle change it');
  eq([item('readme').toggle(), item('readme').expanded, item('readme').hasAttribute('aria-expanded')], [false, false, false], 'a leaf');
});

await test('ui-tree-item: outside a tree it is a leaf, neither selected nor active', async () => {
  const el = await mount('<ui-tree-item value="a">A</ui-tree-item>');
  eq([el.firstElementChild.getAttribute('data-part'), el.hasAttribute('aria-selected'), el.matches(':state(active)'), el.toggle()], ['toggle', false, false, false], 'alone');
});

const token = (at, name) => { const i = document.createElement('i'); i.style.cssText = `position:absolute;display:block;width:var(${name})`; at.append(i); const w = i.getBoundingClientRect().width; i.remove(); return w; };
const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.02)) throw new Error(`${what}: expected ${b}, got ${a}`); };
await test('ui-tree-item: geometry at 10, 14 and 22px: the row a control height; its ground one --tree-item-ground-inset in from each edge (room for the focus ring, D66), its corner the control radius less that; the caret an icon-sm square', async () => {
  for (const f of [10, 14, 22]) {
    await mount(`<div class="scope" style="font-size:${f}px;width:30em">${TREE.replace('value="docs">', 'value="docs" expanded>')}</div>`);
    const w = stage.firstElementChild, H = token(w, '--control-height'), R = token(w, '--radius-control'), I = token(w, '--control-icon-sm');
    for (const v of ['docs', 'readme']) {
      const g = getComputedStyle(item(v), '::before'), G = parseFloat(getComputedStyle(item(v)).getPropertyValue('--_tree-item-ground-inset')), box = item(v).getBoundingClientRect();
      eq(G > 0, true, `${f}px: ${v}'s ground has an inset`);
      near(parseFloat(g.height), H - 2 * G, `${f}px: ${v}'s ground height`);
      near(parseFloat(g.top), G, `${f}px: ${v}'s ground top`);
      near(parseFloat(g.left), G, `${f}px: ${v}'s ground start`);
      near(parseFloat(g.width), box.width - 2 * G, `${f}px: ${v}'s ground width`);
      near(parseFloat(g.borderTopLeftRadius), R - G, `${f}px: ${v}'s ground radius`);
      near(item(v).getBoundingClientRect().width, w.getBoundingClientRect().width, `${f}px: ${v}'s row spans the tree`);
    }
    near(parseFloat(getComputedStyle(item('docs').firstElementChild, '::before').width), I, `${f}px: the caret`);
    eq([getComputedStyle(item('readme'), '::before').backgroundColor !== getComputedStyle(item('docs'), '::before').backgroundColor], [true], `${f}px: the selected row has its own ground`);
    near(item('docs').getBoundingClientRect().height, 2 * H, `${f}px: an open parent is its row and its child's`);
  }
});
stage.replaceChildren();
