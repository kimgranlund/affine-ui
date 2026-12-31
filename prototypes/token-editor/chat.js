// The chat, in the window chat-window.js moves: the transcript, the composer and the tool loop. The model is reached through a server that holds the key:
// /api/model on `npm run serve`, or on GitHub Pages the public one, whose address the page's chat-server tag holds. With neither, or no key there, the view says so
// and there is no stand-in. editor.js owns the design.
import { renderProse } from '../../kit/core/prose.js';
import { emptyDesign } from '../../tokens/design.js';
import { MAX_TURNS, SHOW, TOOL, applyInput, contrast, latest, moved, record, showSchema, snapshot, systemPrompt, toolSchema, undo, userMessage } from './chat-design.js';
import { ending, historyOf, pack, settle, spent, tabStore, unpack } from './chat-turns.js';

const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

/** A failure the chat says in one sentence. `gone`: the route or its key is not there. `outcome`: 'cut' where the reply ended before its time. */
class Failed extends Error {
  constructor(message, { gone = false, outcome = 'failed' } = {}) { super(message); this.gone = gone; this.outcome = outcome; }
}

/** Where a model answers: { url, models (the values it takes), open (on the public server) }, or null. A GET says whether a key is set and spends nothing. */
async function findModel() {
  const ask = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const given = document.querySelector('meta[name="chat-server"]')?.getAttribute('content'); // empty in the repo, written when the page is published
  const open = Boolean(given) || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const url = given || (open ? '' : '/api/model');
  const said = url ? await ask(url) : null;
  return said?.ready ? { url, open, models: Array.isArray(said.models) ? said.models : Object.keys(said.models) } : null;
}

async function call(server, body, signal) {
  let res, json;
  try {
    res = await fetch(server.url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal });
    json = await res.json().catch(() => null);
  } catch (e) {
    if (!signal.aborted) await new Promise((done) => { setTimeout(done, 500); }); // a page being left drops its request first and says so after: let it go before this is called a failure
    if (signal.aborted) throw e;
    throw new Failed(server.open ? 'The model could not be reached: check that you are online and send again.' : 'The model could not be reached: check that npm run serve is still running and that you are online.');
  }
  if (json?.error?.type === 'count') throw new Failed('The chat could not answer just now: send again in a moment.');
  if (res.status === 404 || res.status === 405 || res.status === 503) throw new Failed('The model route or its key is gone.', { gone: true });
  if (json?.error?.type === 'limit') throw new Failed(json.error.message);
  if (res.status === 413) throw new Failed('This grew too long for the public chat: send a shorter message.');
  if (res.status === 429) throw new Failed('The model is rate limited: wait a moment and send again.');
  if (res.status === 529) throw new Failed('The model is overloaded: wait a moment and send again.');
  if (!res.ok) throw new Failed(`The model could not answer (${res.status}): ${String(json?.error?.message ?? 'no reason given').split('\n')[0].slice(0, 200)}`);
  if (!Array.isArray(json?.content)) throw new Failed('The model\'s reply could not be read.');
  return json;
}

/**
 * `editor`: { sys, design(), draw(keys), adopt(design), kept(ok), brief(), sizes(), colours(), copyBrief(box, field), status(state), places(), show(input) }.
 */
export async function startChat(editor) {
  const { sys } = editor;
  const feed = $('chat-feed'), transcript = $('chat-transcript'), composer = $('chat-composer'), empty = $('chat-empty');
  const store = tabStore('affine-token-editor-tab');
  let turns = []; // the exchanges (chat-turns.js), the one being answered last
  /** `seen`: the design as the model last read it. `running`: the exchange being answered, with `before` and `now`, that design before it and since. */
  let busy = null, seen = null, running = null;

  /** Writes to the box as if typed, so the composer reads it; the caret after it when the box has focus. */
  function write(text) {
    const input = composer.querySelector('[data-part="input"]');
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (input.contains(document.activeElement)) { getSelection().selectAllChildren(document.activeElement); getSelection().collapseToEnd(); }
  }

  /** Keeps the conversation and its design for this tab. One still being answered is kept as a failure, which is what a reload makes of it. */
  let left = false;
  function keep() {
    if (left) return;
    let kept = { turns, seen, draft: composer.text };
    if (running) {
      const ended = settle(running.turn, { outcome: 'failed', words: 'The page was left before the answer ended.', box: kept.draft, before: running.before, now: running.now });
      kept = { turns: [...turns.slice(0, -1), ended.turn], seen: ended.seen, draft: ended.draft ?? kept.draft };
    }
    editor.kept(store.write(pack(sys, { ...kept, design: editor.design() })));
    sayKept();
  }
  /** Said before the first message, and whenever it stops being true. */
  function sayKept() { $('chat-kept').hidden = composer.hidden || (feed.children.length > 0 && $('chat-kept').dataset.tone !== 'critical'); }

  function unavailable() {
    $('chat-none').hidden = false;
    composer.hidden = true;
    empty.hidden = true;
    sayKept();
  }
  $('chat-brief-copy').addEventListener('click', () => editor.copyBrief($('chat-brief-msg'), $('chat-brief')));

  /** A turn of the feed: its body. */
  function say(who, ...children) {
    const agent = who === 'agent';
    const body = el('div', { 'data-part': 'body' }, ...children);
    const article = el('article', { class: 'turn', 'aria-label': agent ? 'Assistant said' : 'You said' }, body);
    article.dataset.from = who;
    if (agent) article.prepend(el('ui-avatar', { 'data-part': 'avatar', 'aria-label': 'Assistant' }, el('span', { 'data-part': 'fallback' }, 'A')));
    feed.append(article);
    empty.hidden = true;
    return body;
  }

  const lockUndo = (on) => { for (const b of feed.querySelectorAll('.chat-undo')) b.toggleAttribute('disabled', on); };

  /** The answer's list of old and new values, and its Undo, or what its Undo did. */
  function listChanges(body, turn) {
    const { changes } = turn;
    if (!changes.size) return;
    const rows = [...changes].map(([key, c]) => el('li', {}, el('code', {}, key), el('span', {}, `${c.was} \u2192 ${c.now}`)));
    const button = el('ui-button', { size: 'sm', class: 'chat-undo' }, el('ui-icon', { name: 'arrow-counter-clockwise' }), 'Undo');
    const box = el('div', { class: 'chat-result' }, el('ul', { class: 'chat-changes', 'aria-label': 'What changed' }, ...rows), button);
    body.append(box);
    const undone = () => {
      const note = el('p', { class: 'chat-note', role: 'status', tabindex: '-1' }, turn.undone.words);
      button.replaceWith(note);
      box.toggleAttribute('data-undone', Boolean(turn.undone.some));
      return note;
    };
    if (turn.undone) { undone(); return; }
    button.addEventListener('click', () => {
      if (busy) return;
      const later = turns.slice(turns.indexOf(turn) + 1).filter((t) => t.changes.size && !t.undone);
      const { restored, left } = undo(editor.design(), changes, later.map((t) => t.changes));
      editor.draw(restored);
      const words = !left.length ? 'Undone.' : restored.length ? `Undone, except ${left.join(', ')}, changed since this answer.` : `Nothing to undo: ${left.join(', ')} changed since this answer.`;
      turn.undone = { words, some: restored.length > 0 };
      undone().focus({ preventScroll: true });
    });
  }

  /** Under an answer's words, once it has ended: the page's note, and what changed. */
  function drawEnd(body, turn) {
    if (turn.note) { const note = el('p', { class: 'chat-note' }, turn.note); if (turn.bad) note.dataset.tone = 'critical'; body.append(note); }
    listChanges(body, turn);
  }
  /** An exchange a reload brought back. */
  function drawKept(turn) {
    if (turn.text) say('person', el('p', {}, turn.text));
    const prose = el('div', { class: 'prose' });
    if (turn.say) renderProse(prose, turn.say);
    drawEnd(say('agent', prose), turn);
  }

  /** One tool call, on the design as it stands now, drawn at once. `unread`: told when the input is no object at all, which the person is told too. */
  function runTool(use, changes, unread) {
    if (use.name === SHOW) {
      const { shown, skipped } = editor.show(use.input);
      return { content: JSON.stringify({ shown, skipped }), ...(shown.length ? {} : { is_error: true }) };
    }
    if (use.name !== TOOL) return { is_error: true, content: `There is no tool ${use.name}; the tools are ${TOOL} and ${SHOW}.` };
    const design = editor.design(), { applied, skipped, notes } = applyInput(sys, design, use.input);
    record(changes, applied);
    if (!use.input || typeof use.input !== 'object' || Array.isArray(use.input)) unread();
    editor.draw(applied.map((a) => a.key));
    const colours = editor.colours();
    const contrasts = Object.fromEntries(Object.entries(colours).map(([scheme, c]) => [scheme, { textOnAccent: contrast(c.onAccent, c.accent), accentOnPage: contrast(c.accent, c.page) }]));
    const result = { applied: Object.fromEntries(applied.map((a) => [a.key, `${a.was} -> ${a.now}`])), skipped, notes, sizesInPx: editor.sizes(), contrast: contrasts, design: sys.json(design) };
    return { content: JSON.stringify(result), ...(skipped.length && !applied.length ? { is_error: true } : {}) };
  }

  async function send(text, model) {
    text = String(text).trim();
    if (!text || busy) return;
    const over = spent(turns.at(-1)) ? feed.lastElementChild : null;
    if (over) turns.pop();
    const history = historyOf(turns);
    const asked = say('person', el('p', {}, text)).parentElement;
    const prose = el('div', { class: 'prose' }), wait = el('p', { class: 'chat-note' }, 'Working\u2026');
    const body = say('agent', prose, wait);
    over?.remove(); // added first, then removed: a feed that shrinks and grows again loses its reader's end in WebKit
    const { signal } = (busy = new AbortController());
    composer.setAttribute('busy', '');
    transcript.setAttribute('busy', '');
    lockUndo(true);
    editor.status('working');

    const now = snapshot(sys, editor.design()), hand = seen && moved(seen, now);
    const system = systemPrompt(editor.brief()), tools = [toolSchema(sys), showSchema(editor.places())];
    const messages = [...(server.open ? latest(history) : history), { role: 'user', content: userMessage(text, sys.json(editor.design()), hand) }];
    const turn = { text, say: '', note: '', bad: false, changes: new Map() }, said = [];
    turns.push(turn);
    running = { turn, before: seen, now };
    let end = { outcome: 'done' }, gone = false;
    try {
      for (let i = 0; ; i++) {
        if (i === MAX_TURNS) throw new Failed(`The answer was stopped after ${MAX_TURNS} requests without finishing.`, { outcome: 'cut' });
        const reply = await call(server, { model, system, messages, tools }, signal);
        signal.throwIfAborted();
        const spoken = reply.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
        if (spoken) { said.push(spoken); turn.say = said.join('\n\n'); renderProse(prose, turn.say); }
        const early = ending(reply.stop_reason);
        if (early) throw new Failed(early.words, early);
        const uses = reply.content.filter((b) => b.type === 'tool_use');
        if (reply.stop_reason !== 'tool_use' || !uses.length) break;
        messages.push({ role: 'assistant', content: reply.content });
        messages.push({ role: 'user', content: uses.map((use) => ({ type: 'tool_result', tool_use_id: use.id, ...runTool(use, turn.changes, () => { turn.note = 'A change the model sent could not be read, so it was not applied.'; }) })) });
        running.now = snapshot(sys, editor.design());
      }
    } catch (error) {
      gone = Boolean(error.gone);
      end = signal.aborted ? { outcome: 'stopped', words: 'Stopped.' } : error instanceof Failed ? { outcome: error.outcome, words: error.message } : { outcome: 'failed', words: 'Something went wrong in the page while answering.' };
      if (!signal.aborted && !(error instanceof Failed)) console.error(error);
    }
    // with the route gone the box goes too, so the words stay where they can be read
    const ended = settle(turn, { ...end, box: gone ? text : composer.text, before: running.before, now: running.now });
    Object.assign(turn, ended.turn);
    seen = ended.seen;
    busy = running = null;
    drawEnd(body, turn);
    wait.remove();
    if (ended.draft !== null) { asked.remove(); write(ended.draft); }
    lockUndo(false);
    keep();
    editor.status(turn.bad ? 'failed' : 'done');
    transcript.end(end.outcome === 'cut' ? 'failed' : end.outcome);
    if (gone) unavailable();
    composer.removeAttribute('busy'); // last: a message queued meanwhile is sent now
  }

  composer.addEventListener('submit', (e) => { if (busy) e.preventDefault(); else send(e.detail.text, e.detail.model || 'sonnet'); });
  composer.addEventListener('stop', () => busy?.abort());
  for (const b of empty.querySelectorAll('[data-prompt]')) b.addEventListener('click', () => send(b.textContent, composer.model || 'sonnet'));

  const kept = unpack(sys, emptyDesign, store.read());
  if (kept) {
    editor.adopt(kept.design);
    ({ turns, seen } = kept);
    if (kept.draft) write(kept.draft);
  }
  // Once, as the page is left: the browser then drops the request, and the failure that makes is not what happened.
  addEventListener('pagehide', () => { keep(); left = true; });
  addEventListener('pageshow', () => { left = false; });
  keep();
  const server = await findModel();
  if (!server) { turns.forEach(drawKept); return unavailable(); }
  for (const item of composer.querySelectorAll('[data-part="models"] ui-menu-item')) if (!server.models.includes(item.value ?? item.getAttribute('value'))) item.remove();
  $('chat-open-note').hidden = !server.open;
  composer.hidden = false;
  turns.forEach(drawKept); // with the composer in its place, since the feed follows its end in the room it finds
  empty.hidden = feed.children.length > 0;
  sayKept();
}
