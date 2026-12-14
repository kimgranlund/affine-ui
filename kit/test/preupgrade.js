// What moves when the kit's scripts arrive late, as a page module and as the fixtures of the line that asks it (scripts/preupgrade-check.mjs). It imports
// nothing at its top, so Node loads it too; ready() imports the icon's class.
// The page holds the kit's stylesheets and defines no tag. Every case (a manifest's example, an EXTRA) is mounted twice, in a 500px block and hugging its content in a
// baseline row, each in its own form at the same place, so no case moves another; what follows it is measured too. It is read before, after each define file, and settled.
//
//   kit/test/preupgrade/<id>.js   one component's: EXTRA [{ title, markup }], cases its manifest lacks, and MOVES [{ title, shape, engines, inside, reason }], the cases that still
//                                 move (shape "block" or "hug"; engines, all three when left out; inside, a tag: only what is in that element may, its own box and all else hold; fonts: true, it moves only with the fonts of the Mac the lists were measured on, so off macOS it may not move). No file: no extra case, and nothing moves.
//   mount(cases, opts)            mounts them; opts { size, dir }. Each case is { id, title, markup, shape, inside }.
//   read()                        every tracked node's box, relative to its case: what was in the markup, the sibling after a hugging case, the block after it.
//   ready()                       registers the cases' icons, waits for the fonts and the pictures, and takes the first read.
//   step(url), settle()           imports a define file; waits for every `settled`, the pictures and three frames. Each ends with a read, and notes what left its first box.
//   moved(), final()              [{ key, what, out }] of the cases that moved in any read since mount(), `out` what moved outside the case's `inside` (null: nothing; `what`, when
//                                 it names none); the last read's boxes.
//   stands(ids)                   before any definition: takes each selector with :defined in these components' sheets out through the CSSOM, alone, and reads that component's
//                                 cases; dead(), settled, says for each selector which cases hold their boxes only by it ({ id, selector, needs }): none, and it is dead,
//                                 unless another stands in for it until some define file has run; drop({ id, selector }) takes one out for a whole document.
//   adopt(host, c), strip()       tracks a whole page as one case; deletes every selector with :defined, for the page line's fixture.
//   FIXTURE                       three tags that each create a part: ui-prefixture-bare with no stand-in, -kept with one, -dead with one that does nothing.

/** Boxes further apart than this, in px, have moved. */
const TOLERANCE = 0.1;
const ENGINES = ['chromium', 'firefox', 'webkit'];
const SHAPES = ['block', 'hug'];

export const FIXTURE = {
  ids: ['prefixture-bare', 'prefixture-kept', 'prefixture-dead'],
  css: `@layer kit {
  ui-prefixture-bare, ui-prefixture-kept, ui-prefixture-dead { display: block; }
  ui-prefixture-kept > [data-part="box"], ui-prefixture-bare > [data-part="box"], ui-prefixture-dead > [data-part="box"],
  ui-prefixture-kept:not(:defined, :has(> [data-part="box"]))::before { content: ""; display: block; height: 2em; }
  ui-prefixture-dead:not(:defined)::before { content: none; }
}`,
  cases: ['bare', 'kept', 'dead'].flatMap((n) => SHAPES.map((shape) => ({ id: `prefixture-${n}`, title: 'example', shape, markup: `<ui-prefixture-${n}>Text</ui-prefixture-${n}>` }))),
  /** One closed panel, for the line with JavaScript off: whatever else is named, its fixture has a panel to hide. */
  closed: '<ui-disclosure><span data-part="summary">More</span><div data-part="panel">A closed panel</div></ui-disclosure>',
  define() {
    for (const n of ['bare', 'kept', 'dead']) customElements.define(`ui-prefixture-${n}`, class extends HTMLElement {
      connectedCallback() { const p = document.createElement('span'); p.dataset.part = 'box'; this.prepend(p); }
    });
  },
};

/** @type {{ host: HTMLElement, c: any, nodes: Node[], first: any[], moved: string | null, out: string | null, within: boolean[] }[]} */
let cases = [];
let before = [];

export const keyOf = (c) => `${c.id} | ${c.title} | ${c.shape}`;
const label = (n) => (n.nodeType === 3 ? `"${n.data.trim().slice(0, 16)}"` : n.localName + (n.dataset?.part ? `[${n.dataset.part}]` : '') + (n.dataset?.pre ? `.${n.dataset.pre}` : ''));

export function mount(list, { size = 14, dir = 'ltr' } = {}) {
  const style = document.createElement('style');
  style.dataset.pre = 'fixture'; style.textContent = FIXTURE.css;
  document.head.append(style);
  // No motion and no caret: what is measured is the layout.
  const still = document.createElement('style');
  still.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }';
  document.head.append(still);
  for (const c of list) {
    const form = document.createElement('form');
    form.className = 'scope'; form.dir = dir;
    form.style.cssText = `position: absolute; top: 20px; left: 20px; width: 500px; font-size: ${size}px;`;
    const at = form.appendChild(document.createElement('div'));
    if (c.shape === 'hug') at.style.cssText = 'display: inline-flex; align-items: baseline; max-width: 500px;';
    at.innerHTML = c.markup;
    if (c.shape === 'hug') { const b = at.appendChild(document.createElement('b')); b.textContent = 'base'; b.dataset.pre = 'base'; }
    const after = form.appendChild(document.createElement('div'));
    after.textContent = 'after'; after.dataset.pre = 'after';
    document.body.append(form);
    adopt(form, c);
  }
}
/** Tracks what a host holds now: a case's form, or a whole page's body. */
export function adopt(host, c) {
  const nodes = [], walk = document.createTreeWalker(host, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 && n.localName === 'svg' ? NodeFilter.FILTER_REJECT : n.nodeType === 3 && !/\S/.test(n.data) ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT) });
  while (walk.nextNode()) nodes.push(walk.currentNode);
  cases.push({ host, c, nodes, first: [], moved: null, out: null, within: nodes.map((n) => !!c.inside && !!n.parentElement?.closest(c.inside)) });
}
/** Deletes every selector with :defined from the kit's sheets: the page as it was without them (a fixture). */
export function strip() {
  for (const sheet of document.styleSheets) for (const rule of rulesIn(sheet.cssRules)) if (/:defined/i.test(rule.selectorText)) rule.selectorText = listOf(rule.selectorText).filter((x) => !/:defined/i.test(x)).join(', ') || 'ui-prefixture-none';
}
/** A node's box relative to its case, null when it is not drawn; undefined for a text the script replaced, which the box around it stands for. */
function boxOf(n, o) {
  if (!n.isConnected) return n.nodeType === 3 ? undefined : null;
  let r;
  if (n.nodeType === 3) { if (!n.parentElement.checkVisibility()) return null; const g = document.createRange(); g.selectNodeContents(n); r = g.getBoundingClientRect(); }
  else { if (!n.checkVisibility()) return null; r = n.getBoundingClientRect(); }
  return [r.x - o.x, r.y - o.y, r.width, r.height].map((v) => Math.round(v * 100) / 100);
}
const sameBox = (a, b) => a === undefined || b === undefined || (!a && !b) || (a && b && a.every((v, k) => Math.abs(v - b[k]) <= TOLERANCE));
const boxesOf = (x) => { const o = x.host.getBoundingClientRect(); return x.nodes.map((n) => boxOf(n, o)); };
const say = (b) => (b ? b.map((v) => +v.toFixed(1)).join(',') : 'not drawn');

export function read(where = '') {
  for (const x of cases) {
    const now = boxesOf(x);
    if (!x.first.length) x.first = now;
    x.last = now;
    const told = (i) => (i < 0 ? null : `${label(x.nodes[i])} ${say(x.first[i])} to ${say(now[i])}${where ? ` ${where}` : ''}`);
    x.moved ??= told(now.findIndex((b, k) => !sameBox(x.first[k], b)));
    x.out ??= told(now.findIndex((b, k) => !x.within[k] && !sameBox(x.first[k], b)));
  }
}
export const moved = () => cases.filter((x) => x.moved).map((x) => ({ key: keyOf(x.c), what: x.moved, out: x.out }));
export const final = () => Object.fromEntries(cases.map((x) => [keyOf(x.c), x.last]));
const task = () => new Promise((r) => setTimeout(r, 0));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));

/** The pictures and the icons first: whether one is there is the network's, not the script's. */
export async function ready() {
  // An icon is drawn when its tag is defined, never by the network: every name a case writes is registered (importing the class defines nothing).
  const { registerIcons, setIconSource } = await import('/kit/components/icon/icon.js');
  registerIcons(Object.fromEntries(cases.flatMap((x) => [...x.c.markup.matchAll(/<ui-icon\b[^>]*?\bname="([^"]+)"/g)].map((m) => [m[1], 'M0,0H256V256H0Z']))));
  setIconSource(null);
  await document.fonts.ready;
  await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
  await frame(); await frame();
  read();
}
export async function step(url) { await import(url); await task(); read(`after ${url.split('/').slice(-2)[0]}`); }
export async function fixture() { FIXTURE.define(); await task(); read('after the fixture'); }
export async function settle() {
  await Promise.all(cases.flatMap((x) => [...x.host.querySelectorAll('*')].map((el) => el.settled)));
  await frame(); await frame(); await frame();
  read('settled');
}

/** Splits a selector list at its top-level commas. */
const listOf = (sel) => { const out = []; let d = 0, q = '', s = ''; for (const ch of sel) { if (q) { if (ch === q) q = ''; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; if (ch === ',' && !d && !q) { out.push(s.trim()); s = ''; } else s += ch; } out.push(s.trim()); return out; };
/** Every style rule of a sheet this engine applies: an @supports it does not support is passed over, and so is a page's own media. */
function* rulesIn(list) { for (const r of list) { if (typeof CSSSupportsRule !== 'undefined' && r instanceof CSSSupportsRule && !CSS.supports(r.conditionText)) continue; if (r instanceof CSSStyleRule) yield r; else if (r.cssRules) yield* rulesIn(r.cssRules); } }

/** Every selector with :defined of these components' sheets and the fixture's: { id, sel, rule, without }, `without` the rule's selector text less this one. */
function* selectorsOf(ids) {
  for (const sheet of document.styleSheets) {
    const id = sheet.href ? /\/components\/([\w-]+)\/[\w-]+\.css$/.exec(new URL(sheet.href).pathname)?.[1] : null;
    if (!(id && ids.includes(id)) && !sheet.ownerNode?.dataset?.pre) continue;
    for (const rule of rulesIn(sheet.cssRules)) {
      const all = listOf(rule.selectorText);
      for (const sel of all) if (/:defined/i.test(sel)) yield { id: id ?? FIXTURE.ids.find((f) => sel.startsWith(`ui-${f}`)), sel, rule, without: all.filter((s) => s !== sel).join(', ') || 'ui-prefixture-none' };
    }
  }
}
/** For each selector with :defined of these components, the boxes of that component's cases without it. Taken before any definition, compared by dead(). */
export function stands(ids) {
  before = [];
  for (const { id, sel, rule, without } of [...selectorsOf(ids)]) {
    const text = rule.selectorText;
    rule.selectorText = without;
    before.push({ id, selector: sel, boxes: cases.filter((x) => x.c.id === id).map((x) => ({ x, boxes: boxesOf(x) })) });
    rule.selectorText = text;
  }
}
/** Takes one selector out of a component's sheet, for the rest of the document. */
export function drop({ id, selector }) {
  for (const s of [...selectorsOf([id])]) if (s.id === id && s.sel === selector) s.rule.selectorText = s.without;
}
/** Each selector of stands(), with the cases of its component that held their boxes (outside their `inside`) through every read and would not without it. */
export const dead = () => before.map((b) => ({ id: b.id, selector: b.selector, needs: b.boxes.filter(({ x, boxes }) => !x.out && boxes.some((v, k) => !x.within[k] && !sameBox(v, x.last[k]))).map(({ x }) => keyOf(x.c)) }));

/** Node's side: what a component's lists and what moved say of each other. `cases` the component's, `moves` its MOVES, `movedNow` a map of key to what moved, `outside` the same of what moved outside an entry's `inside`, in `engine`. */
/** `platform` is Node's (the lists were measured on 'darwin'); an entry with `fonts: true` moves only with the fonts of that machine, so on another platform it may stand and not move, and still fails on darwin (L-397, D196). */
export function movesProblems(id, cases, moves, movedNow, engine, outside = movedNow, platform = globalThis.process?.platform) {
  const out = [], listed = new Set();
  for (const m of moves) {
    const at = `kit/test/preupgrade/${id}.js: "${m.title}" ${m.shape}`;
    if (!SHAPES.includes(m.shape) || !String(m.reason ?? '').trim() || (m.engines ?? []).some((e) => !ENGINES.includes(e)) || (m.inside !== undefined && !/^ui-[a-z-]+$/.test(m.inside)) || (m.fonts !== undefined && m.fonts !== true)) { out.push(`${at}: an entry is { title, shape: block or hug, engines: of ${ENGINES.join(', ')}, inside: a tag, fonts: true, reason }`); continue; }
    const of = cases.filter((c) => c.title === m.title && c.shape === m.shape);
    if (!of.length) { out.push(`${at}: the component has no such example or EXTRA`); continue; }
    if (!(m.engines ?? ENGINES).includes(engine)) continue;
    for (const c of of) { const k = keyOf(c); if (listed.has(k)) out.push(`${at}: listed twice`); listed.add(k); if (!movedNow.has(k)) { if (!(m.fonts && platform !== 'darwin')) out.push(`${at}: no longer moves in ${engine}: delete the entry (or the engine)`); } else if (m.inside && outside.has(k)) out.push(`${at}: ${outside.get(k)}: more than what is inside ${m.inside} moves`); }
  }
  for (const c of cases) { const k = keyOf(c); if (movedNow.has(k) && !listed.has(k)) out.push(`"${c.title}" ${c.shape}: ${movedNow.get(k)}`); }
  return out;
}
