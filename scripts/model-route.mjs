// model-route.mjs: `POST /api/model` for `npm run serve` (serve.mjs): one Messages API request for a page on this server, with the key added here (D215).
// The key is AFFINE_ANTHROPIC_API_KEY, else ANTHROPIC_API_KEY (D242, as Compose's chat reads it, D233), read from the server's environment at each request and never sent to the page (the user's rule, 2026-12-15:
// a `*_API_KEY` is for the app's run-time work, read on a server route, never in a page or in development tooling). The page runs the tool loop itself
// (its tools act on a document in the page); this route only adds the key, holds the model to MODELS, maps the page's thinking level to the API's
// settings, and refuses a request from another origin, so another site open in the same browser cannot spend the key through this server.
//   handleModel({ method, headers, body }, { env, fetch }) → { status, json }    pure but for the fetch it is given; the Node test drives it with a fake one.
//   GET answers { ready, models, thinking }: whether a key is set, never any of it
//   requestFor({ model, thinking, system, messages, tools }) → { body, beta }   the body sent upstream; throws a RouteError for a request it refuses

/** The models a page may ask for, by the composer's value. Fable is left out: the user's rule keeps it from this key. */
export const MODELS = { opus: 'claude-opus-5-5', sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5' };
/** The composer's thinking stops, in order. */
export const THINKING = ['none', 'low', 'medium', 'high'];
export const UPSTREAM = 'https://api.anthropic.com/v1/messages';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
const MAX_BODY = 4 * 1024 * 1024;

/** The key, by its two names (D242): AFFINE_ANTHROPIC_API_KEY first, so a machine whose shell holds another ANTHROPIC_API_KEY can give this server its own. */
export const keyOf = (env) => env.AFFINE_ANTHROPIC_API_KEY || env.ANTHROPIC_API_KEY || null;

/** A Host header naming this machine: 127.0.0.1, localhost or [::1], with or without a port. Anything else is a name that resolves here only by DNS rebinding, whose page could then read the key file or spend the key (the audit of PR 72, 2026-12-21). */
export const localHost = (host) => typeof host === 'string' && /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host);

export class RouteError extends Error {
  /** @param {number} status @param {string} message */
  constructor(status, message) { super(message); this.status = status; }
}

/**
 * The thinking setting per model, as the Messages API documents it (read 2026-12-15): Opus 5.5 cannot turn thinking off at any effort, so None is its
 * lowest effort; Sonnet 5.5 turns it off with `between_tools` (accepted at effort high or below, with no other field); Haiku 5.5 with `disabled`
 * (at high or below). Low, Medium and High are adaptive thinking at that effort.
 * @param {string} id @param {string} level
 */
export function thinkingFor(id, level) {
  if (level !== 'none') return { thinking: { type: 'adaptive' }, output_config: { effort: level } };
  if (id === MODELS.opus) return { output_config: { effort: 'low' } };
  if (id === MODELS.sonnet) return { thinking: { type: 'between_tools' }, output_config: { effort: 'low' } };
  return { thinking: { type: 'disabled' }, output_config: { effort: 'low' } };
}

/** @param {any} input @returns {{ body: Record<string, any>, beta: string | null }} */
export function requestFor(input) {
  const { model, thinking = 'medium', system, messages, tools } = input ?? {};
  const id = MODELS[/** @type {keyof typeof MODELS} */ (model)];
  if (!id) throw new RouteError(400, `model ${JSON.stringify(model)} is none of ${Object.keys(MODELS).join(', ')}`);
  if (!THINKING.includes(thinking)) throw new RouteError(400, `thinking ${JSON.stringify(thinking)} is none of ${THINKING.join(', ')}`);
  if (!Array.isArray(messages) || !messages.length) throw new RouteError(400, 'messages is a non-empty list');
  if (tools !== undefined && !Array.isArray(tools)) throw new RouteError(400, 'tools is a list');
  if (system !== undefined && typeof system !== 'string') throw new RouteError(400, 'system is a string');
  const body = { model: id, max_tokens: 16000, ...(system ? { system } : {}), messages, ...(tools?.length ? { tools, tool_choice: { type: 'auto' } } : {}), ...thinkingFor(id, thinking) };
  // A refusal falls back on the server where it may: Opus and Sonnet take the "default" form; not with Sonnet's between_tools, nor Haiku, which has none.
  const fallback = id !== MODELS.haiku && body.thinking?.type !== 'between_tools';
  if (fallback) body.fallbacks = 'default';
  return { body, beta: fallback ? FALLBACK_BETA : null };
}

/**
 * @param {{ method: string, headers: Record<string, string | string[] | undefined>, body: string }} req
 * @param {{ env: Record<string, string | undefined>, fetch: typeof fetch }} io
 * @returns {Promise<{ status: number, json: any }>}
 */
export async function handleModel(req, { env, fetch }) {
  try {
    if (!localHost(req.headers.host)) throw new RouteError(403, `a request for the host ${req.headers.host} is refused: this route answers 127.0.0.1, localhost and [::1] only`);
    // GET says whether a key is set, so a page can say which model answers before it spends anything; it never says more of the key.
    if (req.method === 'GET') return { status: 200, json: { ready: Boolean(keyOf(env)), models: MODELS, thinking: THINKING } };
    if (req.method !== 'POST') throw new RouteError(405, 'GET or POST only');
    const origin = req.headers.origin, host = req.headers.host;
    if (origin !== undefined && origin !== `http://${host}`) throw new RouteError(403, `a request from ${origin} is refused: only a page of this server may use the route`);
    if (req.body.length > MAX_BODY) throw new RouteError(413, 'the request is over 4 MiB');
    let input;
    try { input = JSON.parse(req.body); } catch { throw new RouteError(400, 'the body is not JSON'); }
    const { body, beta } = requestFor(input);
    const key = keyOf(env);
    if (!key) throw new RouteError(503, 'neither AFFINE_ANTHROPIC_API_KEY nor ANTHROPIC_API_KEY is set where npm run serve runs: put one in .env (npm run serve loads it) or the shell, and restart the server');
    const res = await fetch(UPSTREAM, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', ...(beta ? { 'anthropic-beta': beta } : {}) }, body: JSON.stringify(body) });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = { error: { type: 'upstream', message: text.slice(0, 500) } }; }
    return { status: res.status, json };
  } catch (error) {
    if (error instanceof RouteError) return { status: error.status, json: { error: { type: 'route', message: error.message } } };
    return { status: 502, json: { error: { type: 'route', message: `the model could not be reached: ${/** @type {Error} */ (error).message}` } } };
  }
}
