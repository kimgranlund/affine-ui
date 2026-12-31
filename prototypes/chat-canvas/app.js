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
import '../../kit/components/popover/popover.define.js';
import '../../kit/components/radio/radio.define.js';
import '../../kit/components/radio-group/radio-group.define.js';
import '../../kit/components/avatar/avatar.define.js';
import '../../kit/components/disclosure/disclosure.define.js';
import '../../kit/components/list/list.define.js';
import '../../kit/blocks/transcript/transcript.define.js';
import '../../kit/blocks/composer/composer.define.js';
import { loadWorld, makeSession, FIXTURE, FIRST_ASK, FIRST_SAY, node, nameOf, summary, descendants, siblings, touched, addedIds, SCREEN } from './doc.js';
import { Canvas } from './canvas.js';
import { renderProse } from '../../kit/core/prose.js';
import { makeTree } from './tree.js';
import { answer, ModelError, NoRoute } from './model.js';
import { pack, settle, tabStore, unpack } from './turns.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const icon = (name, size = '') => `<ui-icon name="${name}"${size ? ` size="${size}"` : ''}></ui-icon>`;

// ---- state ----
const world = await loadWorld();
const root = document.getElementById('app');
const store = tabStore('affine-chat-canvas-tab'), kept = unpack(world, store.read());
const v = {
  s: kept?.s ?? makeSession(world), sel: [], ghost: [], canvas: null,
  select(ids) { this.sel = ids.filter((id) => node(this.s, id)); this.canvas?.paint(); onSelect(); },
};
/** Context a person adds besides the selection: components of the kit and constants of the token system. */
const EXTRAS = [
  { kind: 'component', value: 'ui-switch', name: 'Switch', icon: 'cube' },
  { kind: 'component', value: 'ui-text', name: 'Note text', icon: 'cube' },
  { kind: 'token', value: 'radius-surface-factor', name: 'Corner roundness', icon: 'palette' },
  { kind: 'token', value: 'levels-group-gap-factor', name: 'Space between groups', icon: 'palette' },
];
const history = kept?.history ?? []; // the conversation as the model reads it: text turns only
const log = kept?.log ?? []; // the chat as drawn, after its first two turns (turns.js)
/** The message being answered: its entry and its context, until the answer ends. */
let asking = null;
/** From a send until its answer is here: the suggestions are gone. */
let waiting = false;
let extras = EXTRAS.filter((x) => kept?.extras.includes(x.value)), dismissed = null, live = false, busy = null;
/** The last answer that added elements: its ids and the history length it left, so Discard undoes only it. */
let pending = null;

// ---- the chat's parts ----
const feed = root.querySelector('.cc-feed'), comp = root.querySelector('block-composer'), att = comp.querySelector('[data-part="attachments"]'), ta = comp.querySelector('ui-textarea');
/** "You could ask": the prompts that fit, always the feed's last child; not announced, since it changes with every selection. */
const asks = h('<div class="cc-asks" role="group" aria-labelledby="cc-asks" aria-live="off"></div>');
feed.append(asks);
function turn(from, html) {
  const a = h(`<article class="turn" data-from="${from}" aria-label="${from === 'agent' ? 'Assistant said' : 'You said'}">${from === 'agent' ? '<ui-avatar data-part="avatar" aria-label="Assistant"><span data-part="fallback">A</span></ui-avatar>' : ''}<div data-part="body">${html}</div></article>`);
  feed.insertBefore(a, asks); return a;
}
/** An answer's words as the kit's prose (kit/core/prose.js): the model writes Markdown (lists, bold, code), which a paragraph printed as raw marks. */
const sayProse = (from, say, tail = '') => { const a = turn(from, `<div class="prose" data-say></div>${tail}`); renderProse(a.querySelector('[data-say]'), say); return a; };
const linesHtml = (lines) => `<pre class="cc-lines">${lines.map(esc).join('\n')}</pre>`;
const folded = (lines, label) => `<ui-disclosure class="cc-cmds"><span data-part="summary">${label ?? `${lines.length} command${lines.length === 1 ? '' : 's'}`}</span><div data-part="panel">${linesHtml(lines)}</div></ui-disclosure>`;
const refusal = (error) => `<p class="cc-refused">${icon('warning', 'sm')} The kit refused it: ${esc(error.message)}${error.teach ? ` · try <code>${esc(error.teach)}</code>` : ''}</p>`;
const chip = (x, { removable = true, live: on = false } = {}) => `<span class="chip${on ? ' cc-live' : ''}" data-kind="${x.kind}" data-value="${esc(x.value)}"><ui-icon data-part="media" name="${x.icon}"></ui-icon><span data-part="name">${esc(x.name)}</span>${x.meta ? `<span data-part="meta">${esc(x.meta)}</span>` : ''}${removable ? `<button type="button" data-part="remove" aria-label="Remove ${esc(x.name)}"><ui-icon name="x"></ui-icon></button>` : ''}</span>`;
/** One entry of the log, drawn. */
function drawEntry(e) {
  if (e.from === 'gesture') {
    const g = h(`<div class="cc-gesture">${e.refused ? refusal(e.refused) : `<span>${icon(e.how === 'tree' ? 'tree-structure' : 'dots-six-vertical', 'sm')} You ${esc(e.words)}</span><code>${esc(e.line)}</code>`}</div>`);
    feed.insertBefore(g, asks);
    return g;
  }
  if (e.from === 'person') return turn('person', `<p>${esc(e.text)}</p>${e.with.length ? `<p class="cc-with">${icon('cursor-click', 'sm')} With: ${e.with.map(esc).join(' · ')}</p>` : ''}`);
  let tail = '';
  if (e.lines.length) tail += folded(e.lines);
  if (e.refused) tail += refusal(e.refused);
  for (const p of e.proposals) tail += `<div class="cc-proposal" data-id="${esc(p.id)}"${p.done ? ' data-closed' : ''}><span>${icon('warning', 'sm')} A proposal, ${esc(p.id)}: nothing changes until you accept it.</span><code>${esc(p.line)}</code><div><ui-button size="sm" variant="primary" class="ok">Accept</ui-button><ui-button size="sm" variant="quiet" class="no">Reject</ui-button></div>${p.done ? `<p class="cc-note">${esc(p.done)}</p>` : ''}</div>`;
  if (e.bad) tail += `<p class="cc-refused">${esc(e.bad)}</p>`;
  if (e.note) tail += `<p class="cc-note">${esc(e.note)}</p>`;
  return e.say ? sayProse('agent', e.say, tail) : turn('agent', tail);
}
const record = (e) => { log.push(e); return drawEntry(e); };
const agentEntry = (more) => ({ from: 'agent', say: '', lines: [], refused: null, proposals: [], bad: '', note: '', spent: false, ...more });
/** The box's whole text, written so that the composer reads it; the caret after it when the box has focus. */
function setText(text) {
  ta.value = text;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  if (ta.contains(document.activeElement)) { getSelection().selectAllChildren(document.activeElement); getSelection().collapseToEnd(); }
}
/** Words into the box where the caret is, as if typed: what was there stays, and Undo takes them out. */
function putText(text) {
  if (!ta.contains(document.activeElement)) ta.focus();
  document.execCommand('insertText', false, `${ta.value && !/\s$/.test(ta.value) ? ' ' : ''}${text}`);
}

/** Prompts that fit the selection (spec, behaviour 5): picked by the selected tags. */
function suggestions() {
  const s = v.s, sel = v.sel, tags = new Set([...sel, ...sel.flatMap((id) => descendants(s, id))].map((id) => node(s, id)?.tag));
  const out = [];
  if (tags.has('ui-field') || sel.includes('form')) out.push('Add a promo code above Pay', 'Add a note under this');
  if (tags.has('ui-button')) out.push('Make this quieter');
  if (sel.length) out.push('Add a gift wrap switch here', 'Remove this');
  else out.push('Add a gift wrap switch', 'Make the corners rounder', 'Tighten the space between groups');
  return out;
}

// ---- the panes ----
/** A gesture's line, run by the person, recorded in the chat as words with the line beneath (spec, behaviour 6). */
function gesture(line, why, how) {
  const results = v.s.run(`${line} -- ${why}`), bad = results.find((r) => !r.ok);
  changed(results);
  const words = line.replace(/^(\w+) /, (m, w) => ({ move: 'moved ', set: 'set ', text: 'changed the text of ' })[w] ?? m).replace(/@([\w-]+)/g, (_, id) => nameOf(v.s, id));
  record({ from: 'gesture', line, words, how, refused: bad?.error ?? null });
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
  record(agentEntry({ note: 'Discarded: the answer was undone.' }));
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
root.querySelector('.cc-chat-close').addEventListener('click', () => { root.classList.remove('chat-open'); setup.open = false; root.querySelector('.cc-chat-toggle').focus(); });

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

// ---- the composer's context: the live chip and the added ones ----
function draw() {
  const on = v.sel.length && dismissed !== v.sel.join() ? [{ kind: 'selection', value: v.sel.join(' '), name: summary(v.s, v.sel), meta: v.sel.length > 1 ? 'selected' : '', icon: 'cursor-click' }] : [];
  att.innerHTML = on.map((x) => chip(x, { live: true })).join('') + extras.map((x) => chip(x)).join('');
  att.hidden = !att.children.length;
  drawMatches(); drawAsks();
  tree.draw();
}
function onSelect() { if (dismissed && dismissed !== v.sel.join()) dismissed = null; draw(); }
att.addEventListener('click', (e) => {
  const b = e.target.closest('[data-part="remove"]'); if (!b) return;
  const c = b.closest('.chip');
  if (c.dataset.kind === 'selection') dismissed = v.sel.join(); else extras = extras.filter((x) => x.value !== c.dataset.value);
  draw();
});

// ---- the model and the thinking: the header's panel, the rows under "/", and the composer's two props, which submit carries ----
const MODELS = [{ value: 'sonnet', name: 'Sonnet 5.6', note: 'Everyday work' }, { value: 'haiku', name: 'Haiku 5.5', note: 'Fastest' }];
const STEPS = ['None', 'Low', 'Medium', 'High'], THINKING = { None: 'none', Low: 'low', Medium: 'medium', High: 'high' };
const setupButton = root.querySelector('#cc-setup'), setup = root.querySelector('.cc-setup');
const [modelSet, thinkingSet] = ['model', 'thinking'].map((n) => setup.querySelector(`[data-set="${n}"]`));
modelSet.innerHTML = MODELS.map((m) => `<ui-radio value="${m.value}">${m.name}, ${m.note.toLowerCase()}</ui-radio>`).join('');
thinkingSet.innerHTML = STEPS.map((name, i) => `<ui-radio value="${i}">${name}</ui-radio>`).join('');
function setModel({ model = comp.model, effort = comp.effort }) {
  comp.model = model; comp.effort = effort;
  const words = `${MODELS.find((m) => m.value === model).name} · ${STEPS[effort]}`;
  setupButton.firstChild.data = words; setupButton.setAttribute('aria-label', `Model and thinking: ${words}`);
  modelSet.value = model; thinkingSet.value = String(effort);
  drawMatches();
}
modelSet.addEventListener('change', () => setModel({ model: modelSet.value }));
thinkingSet.addEventListener('change', () => setModel({ effort: Number(thinkingSet.value) }));

// ---- the composer's list: "@" adds context; "/" sets the model or the thinking, or picks a suggestion ----
const matches = comp.querySelector('[data-part="matches"]');
const row = (value, iconName, name, note = '', { used = false, off = false } = {}) => `<ui-option value="${esc(value)}"${used ? ' aria-selected="true"' : ''}${off ? ' disabled' : ''}>${icon(iconName)}<span data-part="label">${esc(name)}</span>${note ? `<span data-part="end">${esc(note)}</span>` : ''}</ui-option>`;
const group = (trigger, label, rows) => `<div role="group" data-trigger="${trigger}"><span data-part="label">${esc(label)}</span>${rows.join('')}</div>`;
let drawn = '';
function drawMatches() {
  const html = group('@', 'Add context', EXTRAS.map((x) => { const on = extras.includes(x); return row(x.value, x.icon, x.name, on ? 'Added' : x.kind === 'component' ? 'Component' : 'Token', { off: on }); }))
    + group('/', 'Model', MODELS.map((m) => { const used = m.value === comp.model; return row(`model:${m.value}`, 'cpu', m.name, used ? 'In use' : m.note, { used }); }))
    + group('/', 'Thinking', STEPS.map((name, i) => { const used = i === comp.effort; return row(`think:${i}`, 'brain', `Think: ${name}`, used ? 'In use' : '', { used }); }))
    + group('/', 'You could ask', suggestions().map((words) => row(`ask:${words}`, 'sparkle', words)));
  if (html !== drawn) matches.innerHTML = drawn = html;
}
comp.addEventListener('pick', (e) => {
  const { trigger, value } = e.detail;
  if (trigger === '@') { extras.push(EXTRAS.find((x) => x.value === value)); draw(); return; }
  const [what, rest] = [value.slice(0, value.indexOf(':')), value.slice(value.indexOf(':') + 1)];
  if (what === 'model') setModel({ model: rest }); else if (what === 'think') setModel({ effort: Number(rest) }); else putText(rest);
});

/** The suggestions after the last answer; gone while one is running. */
function drawAsks() {
  asks.hidden = waiting;
  asks.innerHTML = `<span class="cc-asks-h" id="cc-asks">You could ask</span>${suggestions().map((words) => `<button type="button">${icon('sparkle')}<span>${esc(words)}</span></button>`).join('')}`;
}
asks.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) putText(b.textContent); });

// ---- asking and answers ----
comp.addEventListener('submit', (e) => { if (busy) { e.preventDefault(); return; } send(e.detail.text, e.detail.model || 'sonnet', THINKING[e.detail.effort] ?? 'medium'); });
comp.addEventListener('stop', () => busy?.abort());

async function send(text, model, thinking) {
  text = text.trim(); if (!text) return;
  // a failure whose message went back to the box gives way to the next one
  const over = log.at(-1)?.spent ? asks.previousElementSibling : null;
  if (over) log.pop();
  const sel = dismissed === v.sel.join() ? [] : [...v.sel], ctx = { sel, extras: [...extras] };
  const entry = { from: 'person', text, with: [...(sel.length ? [summary(v.s, sel)] : []), ...extras.map((x) => x.name)] };
  asking = { entry, ctx, el: record(entry), read: history.length };
  extras = [];
  if (pending) keep();
  const wait = turn('agent', `<p class="cc-note">${live ? `Asking ${model === 'haiku' ? 'Haiku' : 'Sonnet'}…` : 'The stand-in is answering…'}</p>`);
  // Here and as the answer ends, what comes is added before what goes: a feed that shrinks and grows again loses its reader's end in WebKit.
  over?.remove();
  busy = new AbortController(); waiting = true; comp.setAttribute('busy', ''); draw();
  // What the answer brings is on the page before busy ends: a message queued meanwhile is sent as it ends (D159), and its turn comes after.
  try { await answered({ text, ctx, model, thinking }); }
  catch (error) {
    const known = busy.signal.aborted || error instanceof ModelError;
    if (!known) console.error(error);
    history.length = asking.read; // nothing of it is read again
    unanswered({ words: busy.signal.aborted ? 'Stopped.' : known ? error.message : 'Something went wrong in the page while answering.' });
  } finally { wait.remove(); busy = asking = null; keepTab(); comp.removeAttribute('busy'); }
}
/** An answer that did not end well (turns.js): the message and the context it carried go back to the box, or stay where they are. */
function unanswered(end, entry = agentEntry()) {
  waiting = false; drawAsks();
  const { back, note } = settle({ ...end, box: comp.text });
  record({ ...entry, bad: note, spent: back });
  if (back) {
    log.splice(log.indexOf(asking.entry), 1); asking.el.remove();
    setText(asking.entry.text);
    extras = EXTRAS.filter((x) => extras.includes(x) || asking.ctx.extras.includes(x)); draw();
  }
}
async function answered({ text, ctx, model, thinking }) {
  let r;
  try { r = await answer({ world, s: v.s, text, ctx, model, thinking, history, signal: busy.signal, live }); }
  catch (error) {
    if (!(error instanceof NoRoute)) throw error;
    live = false; status(error.message); r = await answer({ world, s: v.s, text, ctx, model, thinking, history, live: false });
  }
  if (!r.left) { unanswered({ words: r.cut, cut: true }); return; }
  // The answer's part of the agent session's script, replayed into the person's: its lines keep `by agent`, its proposals wait for a person.
  const before = new Set(v.s.proposals().map((p) => p.id)), hist = v.s.history().length;
  const results = r.tail.trim() ? v.s.replay(r.tail) : [];
  const entries = v.s.history().length - hist, added = addedIds(v.s, results);
  const lines = r.steps.filter((x) => x.tool === 'edit' && x.ok && x.kind === 'applied').flatMap((x) => x.input.lines);
  const refused = r.steps.filter((x) => !x.ok && x.error);
  const fresh = v.s.proposals().filter((p) => !before.has(p.id));
  const entry = agentEntry({
    say: r.say, lines, refused: refused.length && !lines.length ? refused.at(-1).error : null, proposals: fresh.map((p) => ({ id: p.id, line: p.line, done: '' })),
    note: r.source === 'stand-in' ? `The stand-in answered${statusEl.title ? `: ${statusEl.title}` : ''}.` : '',
  });
  if (r.cut) unanswered({ words: r.cut, cut: true, left: true, changed: lines.length > 0 }, entry); else record(entry);
  waiting = false;
  if (added.length && entries) { v.ghost = added; pending = { end: v.s.history().length, entries }; }
  changed(results);
}
feed.addEventListener('click', (e) => {
  const b = e.target.closest('.cc-proposal ui-button'); if (!b) return;
  const card = b.closest('.cc-proposal'), id = card.dataset.id;
  const results = v.s.run(b.classList.contains('ok') ? `accept ${id}` : `reject ${id}`), bad = results.find((x) => !x.ok);
  const done = bad ? bad.error.message : b.classList.contains('ok') ? 'Accepted.' : 'Rejected.';
  for (const p of log.flatMap((x) => x.proposals ?? [])) if (p.id === id) p.done = done;
  card.dataset.closed = '';
  card.append(h(`<p class="cc-note">${esc(done)}</p>`));
  changed(results);
});

/** Keeps the chat and the screen for this tab, and says so under the box. A message still being answered is kept as a failure, which is what a reload makes of it. */
let left = false;
function keepTab() {
  if (left) return;
  let now = { log, extras, draft: comp.text };
  if (asking) {
    const { back, note } = settle({ words: 'The page was left before the answer ended.', box: now.draft });
    now = {
      log: [...log.filter((e) => !back || e !== asking.entry), agentEntry({ bad: note, spent: back })],
      extras: back ? EXTRAS.filter((x) => extras.includes(x) || asking.ctx.extras.includes(x)) : extras,
      draft: back ? asking.entry.text : now.draft,
    };
  }
  const ok = store.write(pack({ s: v.s, history, ...now }));
  const line = root.querySelector('.cc-kept');
  line.className = `cc-kept ${ok ? 'cc-note' : 'cc-refused'}`;
  line.textContent = ok ? 'The chat and the screen stay until you close this tab.' : 'This browser keeps nothing for the page: a reload clears the chat and the screen.';
}
// Once, as the page is left: the browser then drops the request, and the failure that makes is not what happened.
addEventListener('pagehide', () => { keepTab(); left = true; });
addEventListener('pageshow', () => { left = false; });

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
log.forEach(drawEntry);
setModel({}); draw();
if (kept?.draft) setText(kept.draft);
keepTab();
// For the trial's checks: the state, and a way to drive an answer.
window.__cc = { v, send, keep, world, get pending() { return pending; }, siblings, SCREEN };
