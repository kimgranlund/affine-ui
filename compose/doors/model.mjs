// @ts-check
/**
 * model.mjs: the chat's model loop (D233): a person's words in, the Messages API's tool loop over the session's four tools, the answer out. It
 * imports store.mjs and session.js for the tool list; it holds no rule about the document: every act is a tool call the session dispatches as
 * the `agent` caller (so the policy holds, D211), and the file is opened and saved for each act, as the MCP door does.
 *
 *   keyFrom(env) → string | null                    AFFINE_ANTHROPIC_API_KEY, else ANTHROPIC_API_KEY: read here, in the local process, never sent to a page
 *   createChat({ file, world, key, model?, effort?, fetch?, random? }) → { ask(text, { onStep? }) → Promise<{ say, steps, source }>, busy() }
 *
 * One `ask` is one turn of the conversation, which the chat keeps (each answer's whole content, so thinking blocks go back as they came). A
 * refusal ends the turn with the words "The model declined this request."; an answer the API refuses throws a ChatError with its message.
 * The request (Messages API, read 2026-12-18): adaptive thinking at an effort, server-side fallbacks on Opus and Sonnet, `tool_choice` auto.
 */
import { open, save } from './store.mjs';
import { TOOLS, render } from '../session.js';
import { Refusal } from '../document.js';

export const MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5', haiku: 'claude-haiku-5-5' };
export const EFFORTS = ['low', 'medium', 'high'];
export const UPSTREAM = 'https://api.anthropic.com/v1/messages';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
const MAX_TURNS = 12, BUDGET = 400000; // characters of conversation before the next message starts it fresh
/** A chat that cannot start or answer: a Refusal, so a door reports it as one (code `chat`). */
export class ChatError extends Refusal { /** @param {string} message */ constructor(message) { super('chat', message); } }

export const SYSTEM = `You design user interfaces in one Compose document of Affine UI, a kit of light-DOM web components. A person watches every screen in every state redraw in a live preview as you edit.
Tools: describe (the commands and the kit; call it first), read (lines that only read: tree, show, check, catalog, choose), plan (what lines would do) and edit (lines applied as one transaction with one reason).
- Make each request's changes in as few edit calls as you can, with why set to the person's request in a few words.
- Give every new element an @id of plain words, and refer to elements by their @id.
- Choose elements with choose and describe <tag>; use only what the kit has. If an edit is refused, read its message and its try line, fix the lines and try again.
- A large edit, or one that removes a screen, becomes a proposal the person accepts; say so when it happens.
- Then answer in one or two plain sentences: what you changed and where. No markdown.`;

/** @param {Record<string, string | undefined>} env */
export const keyFrom = (env) => env.AFFINE_ANTHROPIC_API_KEY || env.ANTHROPIC_API_KEY || null;

/** @param {{ file: string, world: any, key: string, model?: string, effort?: string, fetch?: typeof fetch, random?: () => number }} options */
export function createChat({ file, world, key, model = 'sonnet', effort = 'medium', fetch: send = fetch, random }) {
  const id = MODELS[/** @type {keyof typeof MODELS} */ (model)];
  if (!id) throw new ChatError(`model ${JSON.stringify(model)} is none of ${Object.keys(MODELS).join(', ')}`);
  if (!EFFORTS.includes(effort)) throw new ChatError(`effort ${JSON.stringify(effort)} is none of ${EFFORTS.join(', ')}`);
  const tools = TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
  const fallback = id !== MODELS.haiku;
  /** @type {any[]} */ const messages = [];
  let running = false;
  /** One tool call on the file, as the MCP door makes it. @param {string} name @param {any} input */
  const act = (name, input) => { const { session } = open(file, { world, caller: 'agent', surface: 'mcp', random }), before = session.script(), r = session.dispatch(name, input ?? {}); if (session.script() !== before) save(file, session); return r; };
  /** @param {string} text @param {{ onStep?: (step: any) => void }} [options] */
  async function ask(text, { onStep } = {}) {
    if (running) throw new ChatError('the model is still answering the last message');
    running = true;
    // A long conversation starts fresh: the document is the state, so the model reads it again through its tools (the review of L-494).
    const fresh = JSON.stringify(messages).length > BUDGET && messages.splice(0).length > 0;
    const start = messages.length, steps = [], note = fresh ? '(The conversation had grown long, so it starts fresh; the document keeps everything.)\n' : '';
    try {
      messages.push({ role: 'user', content: text });
      let say = '';
      for (let turn = 0; turn < MAX_TURNS; turn++) {
        const body = { model: id, max_tokens: 16000, system: SYSTEM, messages, tools, tool_choice: { type: 'auto' }, thinking: { type: 'adaptive' }, output_config: { effort }, ...(fallback ? { fallbacks: 'default' } : {}) };
        const res = await send(UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', ...(fallback ? { 'anthropic-beta': FALLBACK_BETA } : {}) }, body: JSON.stringify(body) });
        const r = await res.json().catch(() => ({ error: { message: `the API answered ${res.status} with no JSON` } }));
        if (!res.ok) throw new ChatError(`the API answered ${res.status}: ${r.error?.message ?? 'no message'}`);
        if (!Array.isArray(r.content)) throw new ChatError(`the API answered ${res.status} with no content`);
        // A reply that ends without tool_use keeps no tool call (one cut off by max_tokens has no result), and an empty one is not kept: either would make every later request invalid.
        const kept = r.stop_reason === 'tool_use' ? r.content : r.content.filter((/** @type {any} */ b) => b.type !== 'tool_use');
        if (kept.some((/** @type {any} */ b) => b.type !== 'thinking')) messages.push({ role: 'assistant', content: kept }); // a lone thinking block is no answer
        const cut = r.stop_reason === 'max_tokens' && r.content.some((/** @type {any} */ b) => b.type === 'tool_use');
        say = r.content.filter((/** @type {any} */ b) => b.type === 'text').map((/** @type {any} */ b) => b.text).join('\n').trim() || say;
        if (r.stop_reason === 'refusal') return { say: `${note}The model declined this request.`, steps, source: r.model ?? id };
        if (r.stop_reason !== 'tool_use') return { say: note + (cut ? `${say ? `${say}\n` : ''}(the answer was cut off before its edit ran: ask again, perhaps for less at once)` : say || 'Done.'), steps, source: r.model ?? id };
        const results = [];
        for (const b of r.content.filter((/** @type {any} */ x) => x.type === 'tool_use')) {
          /** @type {any} */ let out;
          try { out = act(b.name, b.input); } catch (e) { out = { ok: false, error: { code: /** @type {any} */ (e).code ?? 'error', message: /** @type {any} */ (e).message } }; }
          const step = { tool: b.name, input: b.input, ok: out.ok, kind: out.kind, text: render(out) };
          steps.push(step); onStep?.(step);
          results.push({ type: 'tool_result', tool_use_id: b.id, content: step.text, ...(out.ok ? {} : { is_error: true }) });
        }
        messages.push({ role: 'user', content: results });
      }
      return { say: `${note}${say ? `${say}\n` : ''}(stopped after ${MAX_TURNS} rounds of tool calls)`, steps, source: id };
    } catch (e) {
      messages.length = start; // a turn that failed leaves no half of itself in the conversation
      throw e;
    } finally { running = false; }
  }
  return { ask, busy: () => running };
}
