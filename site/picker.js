// @ts-check
/** An entry's picker, the code of what is picked, and its measured drawing (D260): what site/pickers.mjs says of the entry shown, wired. site/pages.mjs builds each in its first state; nothing here names an entry.
 *  The state is read from the controls each time and kept nowhere, so a page a browser gives back with its own values draws those. */
import { mount } from '@affine-ui/kit/core/jsx.js';
import { buttonDrawing } from '@affine-ui/kit/blocks/jig/jig.view.js';
import { PICKERS } from './pickers.mjs';
import { printed, waysOf } from './ways.mjs';

const ZOOM = 4; // how many px of the drawing are one of the button's, the jig's own first zoom
const px = (/** @type {string} */ v) => parseFloat(v) || 0;
const round = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** A token's value in px, as the browser computes it in `scope`: a margin of var(name), or of the name times 1px for a unitless one. @param {Element} scope @param {string} name */
export function read(scope, name) {
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;visibility:hidden';
  scope.append(probe);
  try {
    probe.style.marginLeft = `var(${name})`;
    const a = parseFloat(getComputedStyle(probe).marginLeft);
    probe.style.marginLeft = `calc(var(${name}) * 1px)`;
    const b = parseFloat(getComputedStyle(probe).marginLeft);
    return a !== 0 ? a : b;
  } finally { probe.remove(); }
}

/** @param {import('./ways.mjs').Node} node */
function build(node) {
  const el = document.createElement(node.tag);
  for (const [k, v] of Object.entries(node.attrs)) el.setAttribute(k, v === true ? '' : v);
  el.append(...node.children.map((c) => (typeof c === 'string' ? c : build(c))));
  return el;
}
/** What the controls of a part say, by the pick each is. @param {Element} part @returns {Record<string, string>} */
const stateIn = (part) => Object.fromEntries([...part.querySelectorAll('[data-pick]')].map((c) => [c.getAttribute('data-pick'), String(/** @type {any} */ (c).value)]));

/** A sentence in a paragraph, what stands between backticks as code. @param {Element | null | undefined} p @param {string} text */
const say = (p, text) => p?.replaceChildren(...text.split('`').map((t, i) => (i % 2 ? Object.assign(document.createElement('code'), { textContent: t }) : t)));
/** Draws the picked state in the Example part: the one live element, and each form of its code. @param {Element} part @param {import('./ways.mjs').Entry} entry */
function example(part, entry) {
  const state = stateIn(part), live = part.querySelector('[data-specimen] > *');
  live?.replaceWith(build(entry.node(state)));
  const pattern = part.querySelector('.site-ways section.story');
  for (const way of waysOf(entry, state)) {
    const panel = part.querySelector(`.site-ways > ui-tab-panel[value="${way.id}"]`);
    let code = panel?.querySelector('section.story') ?? null, gap = panel?.querySelector('[data-gap]') ?? null;
    say(panel?.querySelector(':scope > p:not([data-gap])'), way.note);
    if (way.text === null) {
      code?.remove();
      if (!gap) { gap = document.createElement('p'); gap.setAttribute('data-gap', ''); panel?.append(gap); }
      say(gap, way.gap);
      continue;
    }
    gap?.remove();
    if (!code && pattern) { code = /** @type {Element} */ (pattern.cloneNode(true)); code.setAttribute('aria-label', `The example in ${way.label}`); code.querySelector('pre')?.setAttribute('aria-label', `Example, ${way.label}`); panel?.append(code); }
    const pre = code?.querySelector('pre[data-part="code"]');
    if (pre) pre.textContent = printed(way.text);
    code?.querySelector('[data-part="copy"]')?.setAttribute('data-source', way.text);
  }
}

/** The lengths of a live button, each from its own box: the ends are what is left between the border and the label's letters. A length with no box of its own (`line`, its label's slot and inset) is the token's, as the browser computes it there.
 *  @param {HTMLElement} button @param {{ inset: string, slot: string } | null} line */
function measure(button, line) {
  const cs = getComputedStyle(button), box = button.getBoundingClientRect(), border = px(cs.borderInlineStartWidth), track = px(cs.letterSpacing);
  const text = /** @type {Text} */ ([...button.childNodes].find((n) => n.nodeType === 3 && n.textContent?.trim())), range = document.createRange();
  range.selectNodeContents(text);
  const label = range.getBoundingClientRect(), from = label.left - track, icons = [...button.querySelectorAll(':scope > ui-icon')];
  const end = (/** @type {number} */ width, /** @type {Element | undefined} */ icon) => {
    const svg = icon?.querySelector('svg');
    return { kind: /** @type {'cell' | 'end'} */ (icon ? 'cell' : 'end'), width, icon: svg ? { name: 'icon', size: svg.getBoundingClientRect().width, path: svg.querySelector('path')?.getAttribute('d') ?? '' } : undefined };
  };
  const after = (/** @type {Element} */ i) => !!(text.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_FOLLOWING);
  return {
    text: px(cs.fontSize), label: text.data.trim(), labelWidth: label.right - from, track, upper: cs.textTransform === 'uppercase', height: box.height, radius: Math.min(px(cs.borderTopLeftRadius), box.height / 2), border,
    slot: line ? read(button, line.slot) : null, inset: line ? read(button, line.inset) : 0, width: box.width,
    ends: [end(from - box.left - border, icons.find((i) => !after(i))), end(box.right - border - label.right, icons.find(after))],
  };
}

let stop = () => {};
/** Wires the page shown: its drawing follows its button, whatever moves it (a pick, the text size, the theme, a font that arrives). @param {Element} main @param {string} path */
export function pickers(main, path) {
  stop();
  stop = () => {};
  const drawing = PICKERS[path]?.drawing, part = main.querySelector('section[data-section="geometry"]'), scope = /** @type {HTMLElement | null} */ (part?.querySelector('[data-drawn]') ?? null), sheet = part?.querySelector('[data-drawing]');
  if (!drawing || !part || !scope || !sheet) return;
  let last = () => {}, gone = false, was = '';
  const draw = () => {
    const button = /** @type {HTMLElement | null} */ (scope.querySelector(':scope > :not(i)'));
    if (gone || !button || !button.getBoundingClientRect().width) return;
    const m = measure(button, drawing.line(stateIn(part))), [start, end] = m.ends.map((e) => `${e.icon ? 'icon cell' : 'empty end'} ${round(e.width)}`);
    const from = document.createDocumentFragment(), before = last;
    last = mount(buttonDrawing({ ...m, zoom: ZOOM, says: `The button with its lengths in pixels: width ${round(m.width)}, height ${round(m.height)}, border ${round(m.border)}, ${start}, label ${round(m.labelWidth)}, ${end}.` }), from);
    before();
    sheet.replaceChildren(from);
  };
  const redraw = async () => { await Promise.all([...scope.querySelectorAll('*')].map((e) => /** @type {any} */ (e).settled)); draw(); };
  const sizes = new ResizeObserver(() => requestAnimationFrame(redraw)), // a frame later: a drawing made while the browser hands out sizes changes more of them (WebKit reports it as an error)
    look = new MutationObserver(redraw);
  /** Puts the picked button in, at the picked text size. */
  const put = () => {
    const state = stateIn(part), button = build(drawing.node(state)), field = part.querySelector('[data-pick="text"]')?.closest('ui-field');
    scope.style.fontSize = `${state.text}px`;
    field?.setAttribute('help', `${state.text}px`);
    if (button.outerHTML !== was) { was = button.outerHTML; scope.replaceChildren(button); sizes.disconnect(); sizes.observe(button); }
    draw(); // at once, its icons still to come, so the page below stands where it will stay when a part's address is shown
    redraw();
  };
  look.observe(document.documentElement, { attributes: true });
  document.fonts?.addEventListener('loadingdone', redraw);
  part.addEventListener('input', put);
  put();
  stop = () => { gone = true; last(); sizes.disconnect(); look.disconnect(); document.fonts?.removeEventListener('loadingdone', redraw); part.removeEventListener('input', put); };
}
/** Loads the state a comparison's button stands for (`data-load`, site/pages.mjs) into the picks and draws it; gives what the example then shows, in words. @param {Element} part @param {string} path @param {string} load */
export function loaded(part, path, load) {
  const entry = PICKERS[path], state = Object.fromEntries(load.split(' ').map((x) => x.split('=')));
  if (!entry) return '';
  for (const c of part.querySelectorAll('[data-pick]')) /** @type {any} */ (c).value = state[c.getAttribute('data-pick') ?? ''];
  example(part, entry);
  return `The example shows ${entry.picks.map((p) => `${p.label.toLowerCase()} ${p.values.find(([v]) => v === state[p.id])?.[1].toLowerCase()}`).join(', ')}.`;
}
/** A pick in the Example part, or a page given back by the browser with its picks kept. @param {Element | null} part @param {string} path */
export function picked(part, path) { const entry = PICKERS[path]; if (part && entry) example(part, entry); }
