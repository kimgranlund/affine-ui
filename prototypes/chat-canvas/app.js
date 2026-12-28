// The page's script: option F of the Chat and Canvas exploration (spec: the trial's index.html, "What was built"). Sections: imports, state, the
// chat's parts, the panes (canvas, tree, resizers, narrow windows), asking, answers, start.
// ---- imports: icons first (nothing is fetched), then each define file the page uses ----
import './icons.js';
import '../../kit/components/icon/icon.define.js';
import '../../kit/components/button/button.define.js';
import '../../kit/components/card/card.define.js';
import '../../kit/components/stack/stack.define.js';
import '../../kit/components/text/text.define.js';
import '../../kit/components/field/field.define.js';
import '../../kit/components/input/input.define.js';
import '../../kit/components/checkbox/checkbox.define.js';
import '../../kit/components/switch/switch.define.js';
import '../../kit/components/select/select.define.js';
import '../../kit/components/option/option.define.js';
import '../../kit/components/avatar/avatar.define.js';
import '../../kit/components/disclosure/disclosure.define.js';
import '../../kit/blocks/composer/composer.define.js';
import { loadWorld, makeSession, FIXTURE, FIRST_ASK, FIRST_SAY, node, nameOf, summary, descendants, siblings, touched, addedIds, SCREEN } from './doc.js';
import { Canvas } from './canvas.js';
import { renderProse } from '../../kit/core/prose.js';
import { makeTree } from './tree.js';
import { answer, NoRoute } from './model.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const icon = (name, size = '') => `<ui-icon name="${name}"${size ? ` size="${size}"` : ''}></ui-icon>`;

// ---- state ----
const world = await loadWorld();
const root = document.getElementById('app');
const v = {
  s: makeSession(world), sel: [], ghost: [], canvas: null,
  select(ids) { this.sel = ids.filter((id) => node(this.s, id)); this.canvas?.paint(); onSelect(); },
};
/** Context a person adds besides the selection: components of the kit and constants of the token system. */
const EXTRAS = [
  { kind: 'component', value: 'ui-switch', name: 'Switch', icon: 'cube' },
  { kind: 'component', value: 'ui-text', name: 'Note text', icon: 'cube' },
  { kind: 'token', value: 'radius-surface-factor', name: 'Corner roundness', icon: 'palette' },
  { kind: 'token', value: 'levels-group-gap-factor', name: 'Space between groups', icon: 'palette' },
];
const history = []; // the conversation as the model reads it: text turns only
let extras = [], dismissed = null, live = false, busy = null;
/** The last answer that added elements: its ids and the history length it left, so Discard undoes only it. */
let pending = null;

// ---- the chat's parts ----
const feed = root.querySelector('.cc-feed'), comp = root.querySelector('block-composer'), att = comp.querySelector('[data-part="attachments"]'), ta = comp.querySelector('ui-textarea');
function turn(from, html) {
  const a = h(`<article class="turn" data-from="${from}" aria-label="${from === 'agent' ? 'Assistant said' : 'You said'}">${from === 'agent' ? '<ui-avatar data-part="avatar" aria-label="Assistant"><span data-part="fallback">A</span></ui-avatar>' : ''}<div data-part="body">${html}</div></article>`);
  feed.append(a); feed.scrollTop = feed.scrollHeight; return a;
}
/** An answer's words as the kit's prose (kit/core/prose.js): the model writes Markdown (lists, bold, code), which a paragraph printed as raw marks. */
const sayProse = (from, say, tail = '') => { const a = turn(from, `<div class="prose" data-say></div>${tail}`); renderProse(a.querySelector('[data-say]'), say); feed.scrollTop = feed.scrollHeight; return a; };
const linesHtml = (lines) => `<pre class="cc-lines">${lines.map(esc).join('\n')}</pre>`;
const folded = (lines, label) => `<ui-disclosure class="cc-cmds"><span data-part="summary">${label ?? `${lines.length} command${lines.length === 1 ? '' : 's'}`}</span><div data-part="panel">${linesHtml(lines)}</div></ui-disclosure>`;
const refusal = (error) => `<p class="cc-refused">${icon('warning', 'sm')} The kit refused it: ${esc(error.message)}${error.teach ? ` · try <code>${esc(error.teach)}</code>` : ''}</p>`;
const chip = (x, { removable = true, live: on = false } = {}) => `<span class="chip${on ? ' cc-live' : ''}" data-kind="${x.kind}" data-value="${esc(x.value)}"><ui-icon data-part="media" name="${x.icon}"></ui-icon><span data-part="name">${esc(x.name)}</span>${x.meta ? `<span data-part="meta">${esc(x.meta)}</span>` : ''}${removable ? `<button type="button" data-part="remove" aria-label="Remove ${esc(x.name)}"><ui-icon name="x"></ui-icon></button>` : ''}</span>`;
function setText(text) { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); }

/** A small menu of plain buttons in the composer's bar (the kit's ui-menu would do: a kit gap the findings name). */
function menu(host, label, iconName, items, onPick) {
  const wrap = h(`<span class="cc-addmenu"><ui-button variant="quiet" size="sm" aria-expanded="false">${icon(iconName)}${label}</ui-button><span class="cc-menu" role="menu" aria-label="${label}" hidden></span></span>`);
  const btn = wrap.querySelector('ui-button'), list = wrap.querySelector('.cc-menu');
  const close = () => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => {
    if (list.hidden) { const { head, rows } = items(); list.innerHTML = `${head ? `<span class="cc-menu-h">${esc(head)}</span>` : ''}${rows.map((r, i) => `<button type="button" role="menuitem" data-i="${i}">${icon(r.icon)}<span>${esc(r.label)}</span></button>`).join('')}`; list._rows = rows; }
    list.hidden = !list.hidden; btn.setAttribute('aria-expanded', String(!list.hidden)); if (!list.hidden) list.querySelector('button')?.focus();
  });
  list.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; onPick(list._rows[+b.dataset.i]); close(); });
  list.addEventListener('keydown', (e) => {
    const all = [...list.querySelectorAll('button')], i = all.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.stopPropagation(); close(); btn.focus(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length]?.focus(); }
  });
  document.addEventListener('pointerdown', (e) => { if (!wrap.contains(e.target)) close(); });
  host.append(wrap);
}

/** Prompts that fit the selection (spec, behaviour 5): picked by the selected tags. */
function suggestions() {
  const s = v.s, sel = v.sel, tags = new Set([...sel, ...sel.flatMap((id) => descendants(s, id))].map((id) => node(s, id)?.tag));
  const out = [];
  if (tags.has('ui-field') || sel.includes('form')) out.push('Add a promo code field like this one, above Pay', 'Add a note under this');
  if (tags.has('ui-button')) out.push('Make this quieter');
  if (sel.length) out.push('Add a gift wrap switch here', 'Remove this');
  else out.push('Add a gift wrap switch', 'Make the corners rounder', 'Tighten the space between groups');
  return { head: `For ${sel.length ? summary(s, sel) : 'the whole screen'}`, rows: out.map((label) => ({ label, icon: 'sparkle' })) };
}

// ---- the panes ----
/** A gesture's line, run by the person, recorded in the chat as words with the line beneath (spec, behaviour 6). */
function gesture(line, why, how) {
  const results = v.s.run(`${line} -- ${why}`), bad = results.find((r) => !r.ok);
  changed(results);
  const words = line.replace(/^(\w+) /, (m, w) => ({ move: 'moved ', set: 'set ', text: 'changed the text of ' })[w] ?? m).replace(/@([\w-]+)/g, (_, id) => nameOf(v.s, id));
  const g = h(`<div class="cc-gesture">${bad ? refusal(bad.error) : `<span>${icon(how === 'tree' ? 'tree-structure' : 'dots-six-vertical', 'sm')} You ${esc(words)}</span><code>${esc(line)}</code>`}</div>`);
  feed.append(g); feed.scrollTop = feed.scrollHeight;
}
/** After any change: drop gone ids, redraw, flash what moved. A change after an answer keeps the answer (Discard would undo the wrong thing). */
function changed(results) {
  v.sel = v.sel.filter((id) => node(v.s, id));
  if (pending && v.s.history().length !== pending.end) keep();
  v.canvas.render(touched(results));
  draw();
}
const ask = () => {
  root.classList.add('chat-open');
  ta.focus();
  att.querySelector('.cc-live')?.animate?.([{ transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 300 });
};
const keepBox = h(`<div class="cv-keep" hidden><span>New from the chat</span><ui-button size="sm" variant="primary" class="k">${icon('check')}Keep</ui-button><ui-button size="sm" variant="quiet" class="d">Discard</ui-button></div>`);
v.canvas = new Canvas(v, root.querySelector('.cc-canvas'), {
  onLine: (line, how) => gesture(line, how === 'drag' ? 'dragged on the canvas' : 'moved with the keys', 'canvas'),
  dragLabel: (line) => line,
  onEnter(e) { e.preventDefault(); ask(); },
  tagHtml: (words) => `<span>${esc(words)}</span><button type="button" class="cc-tagask">${icon('sparkle', 'sm')}Ask</button>`,
  paint() {
    const last = v.ghost.map((id) => v.canvas.el(id)).filter(Boolean).at(-1);
    keepBox.hidden = !last;
    if (last) { const r = v.canvas.at(last.getBoundingClientRect()); const right = r.left + r.width + 12 + keepBox.offsetWidth <= v.canvas.pane.scrollWidth; Object.assign(keepBox.style, right ? { left: `${r.left + r.width + 12}px`, top: `${r.top}px` } : { left: `${r.left}px`, top: `${r.top + r.height + 10}px` }); }
  },
});
v.canvas.pane.append(keepBox);
keepBox.addEventListener('pointerdown', (e) => e.stopPropagation());
v.canvas.tag.addEventListener('pointerdown', (e) => e.stopPropagation());
v.canvas.tag.addEventListener('click', (e) => { if (e.target.closest('.cc-tagask')) ask(); });
function keep() { v.ghost = []; pending = null; v.canvas.render(); }
keepBox.querySelector('.k').addEventListener('click', keep);
keepBox.querySelector('.d').addEventListener('click', () => {
  if (!pending || v.s.history().length !== pending.end) return keep();
  const results = []; for (let i = 0; i < pending.entries; i++) results.push(...v.s.run('undo'));
  v.ghost = []; pending = null; changed(results);
  turn('agent', '<p class="cc-note">Discarded: the answer was undone.</p>');
});
const tree = makeTree(v, root.querySelector('.cc-tree-pane'), (line, id, why) => gesture(line, why ?? 'set in the outline', 'tree'), world.catalog);

/** Undo stops at the generated screen (spec, behaviour 11). */
root.querySelector('.undo').addEventListener('click', () => { if (v.s.history().length > v.s.base) { v.ghost = []; pending = null; changed(v.s.run('undo')); } });
const tt = root.querySelector('.tt');
const narrow = matchMedia('(max-width: 1100px)');
const treeShown = () => (narrow.matches ? root.classList.contains('tree-open') : !root.classList.contains('no-tree'));
const syncTree = () => tt.setAttribute('aria-pressed', String(treeShown()));
tt.addEventListener('click', () => { if (narrow.matches) root.classList.toggle('tree-open'); else root.classList.toggle('no-tree'); syncTree(); requestAnimationFrame(() => v.canvas.paint()); });
narrow.addEventListener('change', syncTree); syncTree();
root.querySelector('.cc-chat-toggle').addEventListener('click', () => root.classList.toggle('chat-open'));
root.querySelector('.cc-chat-close').addEventListener('click', () => root.classList.remove('chat-open'));

/** A side pane's width, dragged or set with the arrow keys (spec: tree 220 to 360, chat 280 to 480). ui-splitter holds a share in percent, not a length. */
function resizer(handle, name, min, max, sign) {
  const get = () => parseFloat(getComputedStyle(root).getPropertyValue(name));
  const set = (w) => { const c = Math.min(max, Math.max(min, Math.round(w))); root.style.setProperty(name, `${c}px`); handle.setAttribute('aria-valuenow', String(c)); v.canvas.paint(); };
  Object.assign(handle, { tabIndex: 0 }); handle.setAttribute('role', 'separator'); handle.setAttribute('aria-orientation', 'vertical'); handle.setAttribute('aria-valuemin', String(min)); handle.setAttribute('aria-valuemax', String(max)); handle.setAttribute('aria-valuenow', String(get()));
  handle.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); set(get() + (e.key === 'ArrowRight' ? 10 : -10) * sign); } });
  handle.addEventListener('pointerdown', (e) => {
    e.preventDefault(); handle.setPointerCapture(e.pointerId); handle.classList.add('on');
    const x0 = e.clientX, w0 = get();
    const move = (m) => set(w0 + (m.clientX - x0) * sign);
    const up = () => { handle.classList.remove('on'); handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up);
  });
}
resizer(root.querySelector('.cc-resize[data-for="tree"]'), '--tree-w', 220, 360, 1);
resizer(root.querySelector('.cc-resize[data-for="chat"]'), '--chat-w', 280, 480, -1);

// ---- the composer's context: the live chip, added chips, menus ----
function draw() {
  const on = v.sel.length && dismissed !== v.sel.join() ? [{ kind: 'selection', value: v.sel.join(' '), name: summary(v.s, v.sel), meta: v.sel.length > 1 ? 'selected' : '', icon: 'cursor-click' }] : [];
  att.innerHTML = on.map((x) => chip(x, { live: true })).join('') + extras.map((x) => chip(x)).join('');
  att.hidden = !att.children.length;
  tree.draw();
}
function onSelect() { if (dismissed && dismissed !== v.sel.join()) dismissed = null; draw(); }
att.addEventListener('click', (e) => {
  const b = e.target.closest('[data-part="remove"]'); if (!b) return;
  const c = b.closest('.chip');
  if (c.dataset.kind === 'selection') dismissed = v.sel.join(); else extras = extras.filter((x) => x.value !== c.dataset.value);
  draw();
});
const adds = comp.querySelector('.cc-adds');
menu(adds, 'Context', 'plus', () => ({ rows: EXTRAS.map((x) => ({ ...x, label: `${x.kind === 'component' ? 'Component' : 'Token'}: ${x.name}` })) }), (x) => { if (!extras.some((y) => y.value === x.value)) extras.push(x); draw(); });
menu(adds, 'Suggestions', 'sparkle', suggestions, (r) => setText(r.label));

// ---- asking and answers ----
const THINKING = { None: 'none', Low: 'low', Medium: 'medium', High: 'high' };
comp.addEventListener('submit', (e) => { if (busy) { e.preventDefault(); return; } send(e.detail.text, e.detail.model || 'sonnet', THINKING[e.detail.effort] ?? 'medium'); });
comp.addEventListener('stop', () => busy?.abort());

async function send(text, model, thinking) {
  text = text.trim(); if (!text) return;
  const sel = dismissed === v.sel.join() ? [] : [...v.sel], ctx = { sel, extras: [...extras] };
  const withWords = [...(sel.length ? [summary(v.s, sel)] : []), ...extras.map((x) => x.name)];
  turn('person', `<p>${esc(text)}</p>${withWords.length ? `<p class="cc-with">${icon('cursor-click', 'sm')} With: ${withWords.map(esc).join(' · ')}</p>` : ''}`);
  extras = []; draw();
  if (pending) keep();
  busy = new AbortController(); comp.setAttribute('busy', '');
  const wait = turn('agent', `<p class="cc-note">${live ? `Asking ${model === 'haiku' ? 'Haiku' : 'Sonnet'}…` : 'The stand-in is answering…'}</p>`);
  let r;
  try { r = await answer({ world, s: v.s, text, ctx, model, thinking, history, signal: busy.signal, live }); }
  catch (error) {
    if (error instanceof NoRoute) { live = false; status(error.message); r = await answer({ world, s: v.s, text, ctx, model, thinking, history, live: false });  }
    else { wait.remove(); turn('agent', `<p class="cc-refused">${busy.signal.aborted ? 'Stopped.' : `The model could not answer: ${esc(error.message)}`}</p>`); busy = null; comp.removeAttribute('busy'); return; }
  } finally { busy = null; comp.removeAttribute('busy'); }
  wait.remove();
  // The answer's part of the agent session's script, replayed into the person's: its lines keep `by agent`, its proposals wait for a person.
  const before = new Set(v.s.proposals().map((p) => p.id)), hist = v.s.history().length;
  const results = r.tail.trim() ? v.s.replay(r.tail) : [];
  const entries = v.s.history().length - hist, added = addedIds(v.s, results);
  const lines = r.steps.filter((x) => x.tool === 'edit' && x.ok && x.kind === 'applied').flatMap((x) => x.input.lines);
  const refused = r.steps.filter((x) => !x.ok && x.error);
  const fresh = v.s.proposals().filter((p) => !before.has(p.id));
  let tail = '';
  if (lines.length) tail += folded(lines);
  if (refused.length && !lines.length) tail += refusal(refused.at(-1).error);
  for (const p of fresh) tail += `<div class="cc-proposal" data-id="${p.id}"><span>${icon('warning', 'sm')} A proposal, ${esc(p.id)}: nothing changes until you accept it.</span><code>${esc(p.line)}</code><div><ui-button size="sm" variant="primary" class="ok">Accept</ui-button><ui-button size="sm" variant="quiet" class="no">Reject</ui-button></div></div>`;
  if (r.source === 'stand-in') tail += `<p class="cc-note">The stand-in answered${statusEl.title ? `: ${esc(statusEl.title)}` : ''}.</p>`;
  sayProse('agent', r.say, tail);
  if (added.length && entries) { v.ghost = added; pending = { end: v.s.history().length, entries }; }
  changed(results);
}
feed.addEventListener('click', (e) => {
  const b = e.target.closest('.cc-proposal ui-button'); if (!b) return;
  const card = b.closest('.cc-proposal'), id = card.dataset.id;
  const results = v.s.run(b.classList.contains('ok') ? `accept ${id}` : `reject ${id}`), bad = results.find((x) => !x.ok);
  card.dataset.closed = '';
  card.append(h(`<p class="cc-note">${bad ? esc(bad.error.message) : b.classList.contains('ok') ? 'Accepted.' : 'Rejected.'}</p>`));
  changed(results);
});

// ---- start ----
const statusEl = document.querySelector('.cc-status');
function status(why) { statusEl.dataset.live = String(live); statusEl.title = why ?? ''; statusEl.innerHTML = live ? `${icon('chat-circle', 'sm')} Live model` : `${icon('warning', 'sm')} Stand-in model`; }
try {
  const res = await fetch('/api/model');
  const json = res.ok ? await res.json() : null;
  live = Boolean(json?.ready);
  status(json ? (live ? '' : 'this server was started without an Anthropic API key: with AFFINE_ANTHROPIC_API_KEY in .env, start it again with npm run serve') : 'this server has no model route; open the page from npm run serve');
} catch { status('this server has no model route'); }
turn('person', `<p>${esc(FIRST_ASK)}</p>`);
sayProse('agent', FIRST_SAY, folded(FIXTURE.split('\n'), '15 commands, one screen'));
draw();
// For the trial's checks: the state, and a way to drive an answer.
window.__cc = { v, send, keep, world, get pending() { return pending; }, siblings, SCREEN };
