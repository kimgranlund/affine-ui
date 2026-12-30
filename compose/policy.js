// @ts-check
/**
 * policy.js: who may do what, decided in one place. It imports nothing. No door holds a rule of its own, and none can skip this one.
 *
 *   CALLERS, ACTS, POLICY, SETTINGS
 *   decide(caller, act, settings?) → { verdict: 'direct' | 'propose' | 'refuse', reason }
 *   actOf(steps, touched, settings?) → an act, from what a transaction would do
 *   SURFACES, CAPABILITIES, missing(surface, needs) → the capabilities a surface lacks
 *
 * A caller is set by the surface that made the session (the CLI: person; the MCP server: agent; a replay in a check: ci), never by a line:
 * no command and no flag names one. `propose` keeps the transaction as a proposal a person accepts or rejects whole; nothing changes until then.
 * The table is data: `settings.policy` replaces cells, `settings.largeEdit` moves the line between an edit and a large one (how many
 * screens, nodes, states and flows it touches), `settings.why` says which callers must give a reason after ` -- `.
 * A surface says what it can do; a command that `needs` a capability the surface lacks is refused before it starts, naming one that has it.
 */

export const CALLERS = /** @type {const} */ (['person', 'agent', 'ci']);
export const ACTS = /** @type {const} */ (['read', 'edit', 'large-edit', 'remove-screen', 'history', 'accept', 'reject']);
/** @typedef {(typeof CALLERS)[number]} Caller @typedef {(typeof ACTS)[number]} Act @typedef {'direct' | 'propose' | 'refuse'} Verdict */

/** @type {Record<Caller, Record<Act, Verdict>>} */
export const POLICY = {
  person: { read: 'direct', edit: 'direct', 'large-edit': 'direct', 'remove-screen': 'direct', history: 'direct', accept: 'direct', reject: 'direct' },
  agent: { read: 'direct', edit: 'direct', 'large-edit': 'propose', 'remove-screen': 'propose', history: 'refuse', accept: 'refuse', reject: 'direct' },
  ci: { read: 'direct', edit: 'direct', 'large-edit': 'direct', 'remove-screen': 'direct', history: 'refuse', accept: 'refuse', reject: 'refuse' },
};
export const SETTINGS = { largeEdit: 40, why: /** @type {Caller[]} */ (['agent']), policy: /** @type {Partial<Record<Caller, Partial<Record<Act, Verdict>>>>} */ ({}) };

const WHY = {
  'large-edit': (/** @type {any} */ s) => `it touches more than ${s.largeEdit} things at once`,
  'remove-screen': () => 'it removes a screen',
  history: () => 'undo and redo are a person\'s to do',
  accept: () => 'accepting a proposal is a person\'s to do',
  reject: () => 'rejecting a proposal is not this caller\'s to do',
};

/** @param {string} caller @param {Act} act @param {Partial<typeof SETTINGS>} [settings] @returns {{ verdict: Verdict, reason: string }} */
export function decide(caller, act, settings = {}) {
  const s = { ...SETTINGS, ...settings };
  if (!CALLERS.includes(/** @type {any} */ (caller))) return { verdict: 'refuse', reason: `${JSON.stringify(caller)} is no caller: a surface is a person, an agent or ci` };
  const c = /** @type {Caller} */ (caller), verdict = s.policy?.[c]?.[act] ?? POLICY[c][act];
  const because = /** @type {any} */ (WHY)[act]?.(s);
  return { verdict, reason: verdict === 'direct' ? `${c} may ${act} directly` : verdict === 'propose' ? `${because ?? `it is a ${act}`}, so from ${c === 'agent' ? 'an agent' : c} it is a proposal for a person to accept` : `${because ?? `${act} is not ${c}'s to do`}` };
}

/** @param {{ op: string }[]} steps @param {number} touched @param {Partial<typeof SETTINGS>} [settings] @returns {Act} */
export const actOf = (steps, touched, settings = {}) => (steps.some((x) => x.op === 'removeScreen') ? 'remove-screen' : touched > (settings.largeEdit ?? SETTINGS.largeEdit) ? 'large-edit' : 'edit');

export const CAPABILITIES = /** @type {const} */ (['files', 'catalog', 'tokens']);
/** What each surface can do: files (read and write the disk), catalog (the kit's manifests, so the gate judges markup), tokens (the constants and themes). */
export const SURFACES = /** @type {Record<string, Record<(typeof CAPABILITIES)[number], boolean>>} */ ({
  kernel: { files: false, catalog: false, tokens: false },
  cli: { files: true, catalog: true, tokens: true },
  mcp: { files: true, catalog: true, tokens: true },
  ci: { files: true, catalog: true, tokens: true },
  api: { files: false, catalog: true, tokens: true }, // the typed JS door (api.js): the world its caller hands in, no disk
});
/** @param {string} surface @param {string[]} [needs] @returns {string[]} */
export const missing = (surface, needs = []) => needs.filter((n) => !SURFACES[surface]?.[/** @type {(typeof CAPABILITIES)[number]} */ (n)]);
/** The surfaces that have a capability. @param {string} capability */
export const surfacesWith = (capability) => Object.entries(SURFACES).filter(([, c]) => /** @type {any} */ (c)[capability]).map(([n]) => n);
