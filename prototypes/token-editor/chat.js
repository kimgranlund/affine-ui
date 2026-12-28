// The chat, in the window chat-window.js moves: the transcript, the composer and the tool loop. The model is reached through a server that holds the key:
// /api/model on `npm run serve`, or on GitHub Pages the public one, whose address the page's chat-server tag holds. With neither, or no key there, the view says so
// and there is no stand-in. editor.js owns the design.
import { renderProse } from '../../kit/core/prose.js';
import { SHOW, TOOL, applyInput, contrast, moved, record, showSchema, snapshot, systemPrompt, toolSchema, undo, userMessage } from './chat-design.js';

/** Requests one answer may take: a change, a correction of what was skipped, and the closing words, twice over. */
const MAX_TURNS = 6;
/** Characters of earlier messages the public server is sent, since it takes a short request. */
const PUBLIC_HISTORY = 20000;
/** The latest questions with their answers that fit. Settled once an answer starts: the model signs its thinking for the messages before it. */
function latest(history) {
  let from = history.length, size = 0;
  while (from > 0 && (size += history[from - 1].content.length + history[from - 2].content.length) <= PUBLIC_HISTORY) from -= 2;
  return history.slice(from);
}
const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...children);
  return e;
}

/** A failure the chat says in one sentence. `gone`: the route or its key is not there. */
class Failed extends Error {
  constructor(message, gone = false) { super(message); this.gone = gone; }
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
    if (signal.aborted) throw e;
    throw new Failed(server.open ? 'The model could not be reached: check that you are online and send again.' : 'The model could not be reached: check that npm run serve is still running and that you are online.');
  }
  if (json?.error?.type === 'count') throw new Failed('The chat could not answer just now: send again in a moment.');
  if (res.status === 404 || res.status === 405 || res.status === 503) throw new Failed('The model route or its key is gone.', true);
  if (json?.error?.type === 'limit') throw new Failed(json.error.message);
  if (res.status === 413) throw new Failed('This grew too long for the public chat: send a shorter message.');
  if (res.status === 429) throw new Failed('The model is rate limited: wait a moment and send again.');
  if (res.status === 529) throw new Failed('The model is overloaded: wait a moment and send again.');
  if (!res.ok) throw new Failed(`The model could not answer (${res.status}): ${String(json?.error?.message ?? 'no reason given').split('\n')[0].slice(0, 200)}`);
  if (!Array.isArray(json?.content)) throw new Failed('The model\'s reply could not be read.');
  return json;
}

/**
 * `editor`: { sys, design(), draw(keys), brief(), sizes(), colours(), copyBrief(box, field), status(state), places(), show(input) }.
 */
export async function startChat(editor) {
  const { sys } = editor;
  const feed = $('chat-feed'), transcript = $('chat-transcript'), composer = $('chat-composer'), empty = $('chat-empty');
  const history = []; // the conversation as the model reads it across answers: words only
  const answers = []; // { changes, box }, those that changed something, in order; an undone one leaves
  const server = await findModel();
  let busy = null, seen = null;

  function unavailable() {
    $('chat-none').hidden = false;
    composer.hidden = true;
    empty.hidden = true;
  }
  $('chat-brief-copy').addEventListener('click', () => editor.copyBrief($('chat-brief-msg'), $('chat-brief')));

  function turn(who, ...children) {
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

  /** The answer's list of old and new values, and its Undo. */
  function listChanges(body, changes) {
    if (!changes.size) return;
    const rows = [...changes].map(([key, c]) => el('li', {}, el('code', {}, key), el('span', {}, `${c.was} \u2192 ${c.now}`)));
    const button = el('ui-button', { size: 'sm', class: 'chat-undo' }, el('ui-icon', { name: 'arrow-counter-clockwise' }), 'Undo');
    const box = el('div', { class: 'chat-result' }, el('ul', { class: 'chat-changes', 'aria-label': 'What changed' }, ...rows), button);
    const answer = { changes };
    answers.push(answer);
    body.append(box);
    button.addEventListener('click', () => {
      if (busy) return;
      const at = answers.indexOf(answer);
      const { restored, left } = undo(editor.design(), changes, answers.slice(at + 1).map((a) => a.changes));
      answers.splice(at, 1);
      editor.draw(restored);
      const words = !left.length ? 'Undone.' : restored.length ? `Undone, except ${left.join(', ')}, changed since this answer.` : `Nothing to undo: ${left.join(', ')} changed since this answer.`;
      const note = el('p', { class: 'chat-note', role: 'status', tabindex: '-1' }, words);
      button.replaceWith(note);
      box.toggleAttribute('data-undone', restored.length > 0);
      note.focus({ preventScroll: true });
    });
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
    const words = el('p', {}, text);
    turn('person', words);
    const prose = el('div', { class: 'prose' }), note = el('p', { class: 'chat-note' }, 'Working\u2026');
    const body = turn('agent', prose, note);
    const { signal } = (busy = new AbortController());
    composer.setAttribute('busy', '');
    transcript.setAttribute('busy', '');
    lockUndo(true);
    editor.status('working');

    const now = snapshot(sys, editor.design()), hand = seen && moved(seen, now);
    const system = systemPrompt(editor.brief()), tools = [toolSchema(sys), showSchema(editor.places())];
    const messages = [...(server.open ? latest(history) : history), { role: 'user', content: userMessage(text, sys.json(editor.design()), hand) }];
    const changes = new Map(), said = [];
    let failed = '', gone = false, read = now, unread = false;
    try {
      for (let i = 0; ; i++) {
        if (i === MAX_TURNS) throw new Failed(`The answer was stopped after ${MAX_TURNS} requests without finishing.`);
        const reply = await call(server, { model, system, messages, tools }, signal);
        signal.throwIfAborted();
        const spoken = reply.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
        if (spoken) { said.push(spoken); renderProse(prose, said.join('\n\n')); }
        if (reply.stop_reason === 'refusal') throw new Failed('The model declined this request.');
        if (reply.stop_reason === 'max_tokens') throw new Failed('The reply was cut off before it finished.');
        const uses = reply.content.filter((b) => b.type === 'tool_use');
        if (reply.stop_reason !== 'tool_use' || !uses.length) break;
        messages.push({ role: 'assistant', content: reply.content });
        messages.push({ role: 'user', content: uses.map((use) => ({ type: 'tool_result', tool_use_id: use.id, ...runTool(use, changes, () => { unread = true; }) })) });
        read = snapshot(sys, editor.design());
      }
    } catch (error) {
      gone = Boolean(error.gone);
      failed = signal.aborted ? 'Stopped.' : error instanceof Failed ? error.message : 'Something went wrong in the page while answering.';
      if (!signal.aborted && !(error instanceof Failed)) console.error(error);
    }
    busy = null;
    seen = read;
    if (failed) note.textContent = changes.size ? `${failed} What had already changed is listed here, with Undo.` : failed;
    else if (!said.length) note.textContent = changes.size ? 'Done.' : 'The model changed nothing and said nothing.';
    else note.remove();
    if (failed) note.dataset.tone = 'critical';
    if (unread) body.append(el('p', { class: 'chat-note' }, 'A change the model sent could not be read, so it was not applied.'));
    listChanges(body, changes);
    lockUndo(false);
    composer.removeAttribute('busy');
    editor.status(failed ? 'failed' : 'done');
    transcript.end(signal.aborted ? 'stopped' : failed ? 'failed' : 'done');
    // words alone go on: the next message carries the design itself
    history.push({ role: 'user', content: text }, { role: 'assistant', content: said.join('\n\n') || failed || '(no words)' });
    if (gone) unavailable();
  }

  composer.addEventListener('submit', (e) => { if (busy) e.preventDefault(); else send(e.detail.text, e.detail.model || 'sonnet'); });
  composer.addEventListener('stop', () => busy?.abort());
  for (const b of empty.querySelectorAll('[data-prompt]')) b.addEventListener('click', () => send(b.textContent, composer.model || 'sonnet'));

  if (!server) return unavailable();
  for (const item of composer.querySelectorAll('[data-part="models"] ui-menu-item')) if (!server.models.includes(item.value ?? item.getAttribute('value'))) item.remove();
  $('chat-open-note').hidden = !server.open;
  composer.hidden = false;
  empty.hidden = feed.children.length > 0;
}
