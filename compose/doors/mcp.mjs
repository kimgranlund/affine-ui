// @ts-check
/**
 * mcp.mjs: the MCP door: JSON-RPC messages in, the session's four tools out. It imports session.js for the tool list and nothing else of
 * compose/; it holds no rule about the document, the policy or the kit.
 *
 *   createMcp({ call, version }) → { handle(message) → reply | null }
 *   serveStdio(mcp, { input, output })      one JSON-RPC message per line, as the stdio transport frames them
 *
 * `call(tool, input) → Result` is the session's `dispatch`, wrapped by the caller so each act opens and saves the file (store.mjs);
 * the caller kind is `agent`, set there. A refused act is a tool result with `isError: true` and the teaching text, which a model can
 * correct; an unknown tool or a malformed request is a JSON-RPC error (-32602), which it cannot.
 * It serves both eras of the protocol (modelcontextprotocol.io, specification 2026-07-28, read 2026-12-15): a client of 2026-07-28 sends
 * its version in every request's `_meta` and may call `server/discover`; an earlier client opens with `initialize` (2025-11-25 and the
 * two before it). A request that names a version it does not speak gets -32022 with the supported list. It sends no request of its own.
 */
import { TOOLS, render } from '../session.js';

export const MODERN = ['2026-07-28'];
export const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26'];
const VERSION_KEY = 'io.modelcontextprotocol/protocolVersion';
const INSTRUCTIONS = 'Affine UI compose: one design document (screens, states, flows, theme, sample data) edited by command lines. Call describe first; it lists every command. Read with read, try with plan, change with edit. Every edit is checked against the kit\'s manifests and refused whole if it adds an error.';

/** @param {{ call: (tool: string, input: any) => any, version: string }} options */
export function createMcp({ call, version }) {
  const info = { name: 'affine-ui-compose', version };
  /** @param {any} m @returns {object | null} */
  function handle(m) {
    if (m === null || typeof m !== 'object' || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return { jsonrpc: '2.0', id: m?.id ?? null, error: { code: -32600, message: 'not a JSON-RPC 2.0 request' } };
    if (m.id === undefined) return null; // a notification: initialized, cancelled; nothing here runs long enough to cancel
    const reply = (/** @type {object} */ result) => ({ jsonrpc: '2.0', id: m.id, result });
    const fail = (/** @type {number} */ code, /** @type {string} */ message, /** @type {object | undefined} */ data = undefined) => ({ jsonrpc: '2.0', id: m.id, error: { code, message, ...(data ? { data } : {}) } });
    const asked = m.params?._meta?.[VERSION_KEY], modern = asked !== undefined;
    if (modern && !MODERN.includes(asked)) return fail(-32022, 'Unsupported protocol version', { supported: [...MODERN, ...LEGACY], requested: asked });
    const done = (/** @type {object} */ result) => reply(modern || m.method === 'server/discover' ? { resultType: 'complete', ...result } : result);
    if (m.method === 'server/discover') return done({ supportedVersions: [...MODERN, ...LEGACY], capabilities: { tools: {} }, _meta: { 'io.modelcontextprotocol/serverInfo': info }, instructions: INSTRUCTIONS });
    if (m.method === 'initialize') return reply({ protocolVersion: LEGACY.includes(m.params?.protocolVersion) ? m.params.protocolVersion : LEGACY[0], capabilities: { tools: {} }, serverInfo: info, instructions: INSTRUCTIONS });
    if (m.method === 'ping') return done({});
    if (m.method === 'tools/list') return done({ tools: TOOLS });
    if (m.method === 'tools/call') {
      const name = m.params?.name, args = m.params?.arguments ?? {};
      if (!TOOLS.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
      if (args === null || typeof args !== 'object' || Array.isArray(args)) return fail(-32602, 'arguments is an object');
      /** @type {any} */ let r;
      try { r = call(name, args); } catch (e) { return done({ content: [{ type: 'text', text: `refused (${/** @type {any} */ (e).code ?? 'error'}): ${/** @type {any} */ (e).message}` }], isError: true }); }
      return done({ content: [{ type: 'text', text: render(r) }], isError: !r.ok });
    }
    return fail(-32601, `Method not found: ${m.method}`);
  }
  return { handle };
}

/** @param {{ handle: (m: any) => object | null }} mcp @param {{ input: NodeJS.ReadableStream, output: { write: (s: string) => any } }} io @returns {Promise<void>} resolves when the input ends */
export function serveStdio(mcp, { input, output }) {
  return new Promise((resolve) => {
    let buffer = '';
    const line = (/** @type {string} */ text) => {
      if (!text.trim()) return;
      /** @type {any} */ let m;
      try { m = JSON.parse(text); } catch { output.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n'); return; }
      for (const one of Array.isArray(m) ? m : [m]) { const out = mcp.handle(one); if (out) output.write(JSON.stringify(out) + '\n'); }
    };
    input.setEncoding?.('utf8');
    input.on('data', (chunk) => { buffer += chunk; for (let i = buffer.indexOf('\n'); i >= 0; i = buffer.indexOf('\n')) { line(buffer.slice(0, i)); buffer = buffer.slice(i + 1); } });
    input.on('end', () => { line(buffer); resolve(); });
  });
}
