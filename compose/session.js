// @ts-check
/**
 * session.js: one document being worked on, and the one facade every door calls. It imports every other module of compose/ but the doors.
 *
 *   createSession({ world?, doc?, caller?, surface?, settings?, random?, script?, readFile? }) → Session
 *   TABLE                      every command row: the edits (commands.js), the reads (reads.js) and the session's own
 *   TOOLS                      the four tools a model gets: describe, read, plan, edit: { name, description, inputSchema, annotations }
 *   render(result) → string    a result as the text a person or a model reads
 *   tableHash()                16 hex digits over every row's spelling: a script made under another hash may parse differently
 *
 * Session: `doc` (the document now), `digest()`, `run(text, { plan? }) → Result[]` (one per line), `dispatch(tool, input) → Result`,
 * `script()` (the session as text that replays), `history()`, `proposals()`, `handles`, `save()` (`{ format, ops, commands, digest, document, script }`: the script is the record, the document its result).
 *
 * A line is one transaction: its stages (`a ; b`, `find … | set $_ …`) are all parsed before any runs, compiled to primitive steps and
 * applied to a copy; then the gate (gate.js) refuses it whole if it adds an error the kit's validator names, and the policy (policy.js)
 * says whether this caller's act is applied, kept as a proposal, or refused. Applied, it is one history entry labelled with its why, and
 * one undo. A refused line changes nothing: no document, no history, no handle, and it is written to the script as a comment.
 * A pipe hands the ids of the stage before it to the next as `$_`; a pipeline holds at most one stage that writes.
 * `import` reads a page that may move or change, so the script keeps what it compiled to, not its line: a replay needs no file (`keeps`, commands.js).
 * What it left out of the page is the Result's `left`. `readFile(path)` is a door's to give; without it only a page in quotes is read.
 * `--plan` (or `run(text, { plan: true })`, the `plan` tool) runs the line the same way and keeps nothing: the result says what would
 * differ and whether it would be applied or proposed. Its diff is the applied one's: both are computed from the two documents.
 * Ids: a command that needs one takes it from `mint`, which draws from `random`; the script writes `# ids a b` ahead of the line, and a
 * replay hands the same ids back, so a replay on a fresh session ends at the same digest. `undo`, `redo`, `accept` and `reject` are lines too.
 * The caller comes from the surface and from nowhere else. In a replay (`script` given, or `replay(text)`) the policy is not asked again:
 * the script holds only what was applied, and `# by agent` ahead of a line says who applied it.
 */
import { empty, digest, Refusal, refuse, holds, hash, canonical } from './document.js';
import { OPS, applyAll, registryHash } from './ops.js';
import { split, parse } from './spell.js';
import { EDITS, lineFor } from './commands.js';
import { READS, clip } from './reads.js';
import { added, findings } from './gate.js';
import { diff, diffLines, size } from './diff.js';
import { decide, actOf, missing, surfacesWith, SETTINGS } from './policy.js';

/** @typedef {import('./document.js').Doc} Doc @typedef {import('./ops.js').Step} Step */
/** @typedef {{ ok: boolean, line: string, kind: 'read' | 'applied' | 'proposed' | 'plan' | 'refused' | 'undone' | 'redone', text?: string, ids?: string[], data?: any, diff?: any, steps?: Step[], would?: string, reason?: string, proposal?: string, minted?: string[], left?: string[], error?: { code: string, message: string, teach?: string }, findings?: any[] }} Result   what every command returns, at every door; `teach` is a line that would have worked */

/** The session's own rows: they act on the history and the proposals, not on the document through a compile. */
const OWN = [
  { name: 'undo', words: ['undo'], effect: 'history', summary: 'Take back the last applied transaction, whoever made it: a person\'s to run.', example: 'undo' },
  { name: 'redo', words: ['redo'], effect: 'history', summary: 'Apply again the transaction the last undo took back: a person\'s to run.', example: 'redo' },
  { name: 'history', words: ['history'], effect: 'read', summary: 'The applied transactions, oldest first: who, why and the line.', example: 'history' },
  { name: 'script', words: ['script'], effect: 'read', summary: 'The session as a script: every applied line, with the ids it minted; it replays to the same document.', example: 'script' },
  { name: 'proposals', words: ['proposals'], effect: 'read', summary: 'The proposals waiting for a person, each with what it would change.', example: 'proposals' },
  { name: 'accept', words: ['accept'], effect: 'accept', summary: 'Apply a proposal, whole. A person\'s to do.', params: [{ name: 'proposal', kind: /** @type {const} */ ('word') }], example: 'accept p1' },
  { name: 'reject', words: ['reject'], effect: 'reject', summary: 'Drop a proposal.', params: [{ name: 'proposal', kind: /** @type {const} */ ('word') }], example: 'reject p1' },
];
/** @type {any[]} */
export const TABLE = [...EDITS, ...READS, ...OWN].map((r) => (r.effect === 'read' ? r : { ...r, flags: { .../** @type {any} */ (r).flags, plan: 'boolean' } }));
export const tableHash = () => hash(canonical(TABLE.map((r) => [r.name, r.words, r.params ?? [], r.preps ?? {}, r.keys ?? {}, r.rest ?? null, r.flags ?? {}])));

export const SCRIPT_HEAD = '# affine-ui compose script 1';
export const FILE_FORMAT = 'affine-ui.compose/1';

/** @param {{ world?: any, doc?: Doc, caller?: string, surface?: string, settings?: Partial<typeof SETTINGS>, random?: () => number, script?: string, readFile?: (path: string) => string }} [options] */
export function createSession({ world = {}, doc = empty(), caller = 'person', surface = 'kernel', settings = {}, random = Math.random, script, readFile } = {}) {
  const set = { ...SETTINGS, ...settings };
  /** @type {{ line: string, why: string, by: string, steps: Step[], inverse: Step[], diff: any }[]} */ let past = [];
  /** @type {typeof past} */ let future = [];
  /** @type {Record<string, string[]>} */ let handles = {};
  /** @type {Map<string, { id: string, line: string, why: string, by: string, steps: Step[], diff: any, minted: string[] }>} */ const pending = new Map();
  /** @type {string[]} */ const lines = [];
  /** @type {string[]} */ let fed = [];
  let proposalCount = 0, replaying = false, author = 'person', written = 'person'; // author: who a replayed line was applied by; written: the last `# by` the script holds
  /** @type {string[]} */ const notes = [];

  /** @param {{ doc: Doc }} scratch @param {string[]} minted */
  const minter = (scratch, minted) => () => {
    for (let n = 0; n < 1000; n++) {
      const id = fed.length ? /** @type {string} */ (fed.shift()) : `n${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
      if (!holds(scratch.doc, id) && !minted.includes(id)) { minted.push(id); return id; }
    }
    return refuse('mint', 'no free id could be made');
  };

  /** One line. @param {string} line @param {boolean} plan @returns {Result} */
  function runLine(line, plan) {
    const { stages, why } = split(line);
    if (!stages.length) refuse('parse', 'the line names no command');
    const parsed = stages.map((st) => { const p = parse(st.text, TABLE); return { ...p, pipe: st.pipe, row: TABLE.find((r) => r.name === p.command) }; });
    if (parsed.some((p) => p.args.plan)) plan = true;
    for (const p of parsed) { delete p.args.plan; const lack = missing(surface, p.row.needs); if (lack.length) refuse('needs', `${p.command} needs ${lack.join(' and ')}, which the ${surface} surface lacks; ${surfacesWith(lack[0]).join(', ')} ${surfacesWith(lack[0]).length === 1 ? 'has' : 'have'} it`); }
    const own = parsed.filter((p) => ['history', 'accept', 'reject'].includes(p.row.effect));
    for (const p of own) allowed(p, p.command === 'undo' || p.command === 'redo' ? p.command : line);
    if (own.length && parsed.length > 1) refuse('parse', `${own[0].command} stands alone on its line`, own[0].row.example);
    for (let i = 0, writes = 0; i < parsed.length; i++) { if (!parsed[i].pipe) writes = 0; if (parsed[i].row.effect === 'edit' && ++writes > 1) refuse('pipe', 'a pipeline holds one stage that writes: join edits with ; and pipe only reads into one', 'find @home >> ui-button | set $_ variant=quiet'); if (parsed[i].pipe && i === 0) refuse('parse', 'a line cannot start with |'); }
    if (own.length) return ownLine(own[0], line, plan);

    const scratch = { doc }, minted = /** @type {string[]} */ ([]), scratchHandles = { ...handles }, mint = minter(scratch, minted);
    /** @type {Step[]} */ const steps = []; /** @type {Step[]} */ let inverse = [];
    /** @type {string[]} */ const texts = []; /** @type {string[] | undefined} */ let lastIds; let data; let named = false; /** @type {string[]} */ const left = [];
    for (const p of parsed) {
      if (p.pipe) { if (!lastIds) refuse('pipe', `the stage before | names no nodes, so ${p.command} has no $_ to read: pipe from a find`, 'find @home >> ui-button | set $_ variant=quiet'); scratchHandles._ = lastIds; }
      const ctx = { doc: scratch.doc, world, mint, handles: scratchHandles, table: TABLE, ops: OPS, session: api, left, readFile };
      if (p.row.effect === 'read') {
        const out = p.row.run ? p.row.run(p.args, ctx) : ownRead(p.command);
        texts.push(out.text); lastIds = out.ids; data = out.data;
        if (p.args.as) { scratchHandles[p.args.as] = out.ids ?? []; named = true; }
      } else {
        const made = p.row.compile(p.args, ctx), r = applyAll(scratch.doc, made, world);
        scratch.doc = r.doc; steps.push(...made); inverse = [...r.inverse, ...inverse];
        lastIds = undefined;
      }
    }
    if (!steps.length) {
      if (!plan) { handles = Object.fromEntries(Object.entries(scratchHandles).filter(([k]) => k !== '_')); if (named) lines.push(line); }
      return { ok: true, line, kind: 'read', text: texts.join('\n'), ids: lastIds, data };
    }
    if (!why && !replaying && set.why.includes(/** @type {any} */ (caller))) refuse('why', `say why after -- : the reason is the history's label and the undo's name`, `${line} -- the reason, in the requester's words`);
    const bad = added(doc, scratch.doc, world);
    if (bad.length) { const e = new Refusal('invalid', `the kit refuses it: ${bad.slice(0, 3).map((f) => `${f.node ? `@${f.node} ` : ''}${f.message}${f.state === 'base' ? '' : ` (state ${f.state})`}`).join('; ')}${bad.length > 3 ? `; and ${bad.length - 3} more` : ''}`, bad[0].fixes[0]?.fix ? `markup that passes: ${bad[0].fixes[0].fix}` : bad[0].tag ? `describe ${bad[0].tag}` : undefined); /** @type {any} */ (e).findings = bad; throw e; }
    const d = diff(doc, scratch.doc), act = actOf(steps, size(d), set);
    const verdict = replaying ? { verdict: 'direct', reason: 'a replay applies what was applied' } : decide(caller, act, set);
    if (verdict.verdict === 'refuse') refuse('policy', `refused: ${verdict.reason}`);
    const said = left.length ? { left } : {};
    if (plan) return { ok: true, line, kind: 'plan', would: verdict.verdict === 'direct' ? 'apply' : 'propose', reason: verdict.reason, diff: d, steps, text: texts.join('\n'), ...said };
    const asSteps = parsed.some((p) => p.row.keeps === 'steps'); // the line the script keeps, and the label where no reason was given
    if (asSteps && named) refuse('parse', 'a line that imports a page names no handle: name it on a line of its own', 'find @home >> ui-button --as=$buttons');
    const label = asSteps && !why ? stages.map((s) => (s.text.includes('<') ? s.text.split(/\s/, 1)[0] : s.text)).join(' ; ') : why;
    const keptLine = asSteps ? `${steps.map(lineFor).join(' ; ')} -- ${label}` : line, keptIds = asSteps ? [] : minted;
    if (verdict.verdict === 'propose') {
      const id = `p${++proposalCount}`;
      pending.set(id, { id, line: keptLine, why: label, by: caller, steps, diff: d, minted: keptIds });
      lines.push(`# proposed ${id} by ${caller}: ${keptLine}`);
      return { ok: true, line, kind: 'proposed', proposal: id, reason: verdict.reason, diff: d, steps, minted, ...said };
    }
    commit({ line: keptLine, why: label, by: replaying ? author : caller, steps, inverse, diff: d }, keptIds);
    handles = Object.fromEntries(Object.entries(scratchHandles).filter(([k]) => k !== '_'));
    doc = scratch.doc;
    return { ok: true, line, kind: 'applied', diff: d, steps, minted, text: texts.join('\n'), ...said };
  }
  /** @param {(typeof past)[number]} entry @param {string[]} minted */
  function commit(entry, minted) { past.push(entry); future = []; if (entry.by !== written) { lines.push(`# by ${entry.by}`); written = entry.by; } if (minted.length) lines.push(`# ids ${minted.join(' ')}`); lines.push(entry.line); }

  /** Refuses an own line this caller may not run. @param {any} p @param {string} line */
  function allowed(p, line) {
    const act = p.row.effect, verdict = replaying ? { verdict: 'direct', reason: '' } : decide(caller, act, set);
    if (verdict.verdict !== 'direct') refuse('policy', `refused: ${verdict.reason}${act === 'accept' ? `; ask a person to run: ${line}` : act === 'history' ? `; make an edit that reverses it, or ask a person to run: ${line}` : ''}`);
  }
  /** @param {any} p @param {string} line @param {boolean} plan @returns {Result} */
  function ownLine(p, line, plan) {
    allowed(p, line);
    if (p.command === 'undo' || p.command === 'redo') {
      const undo = p.command === 'undo', entry = undo ? past.at(-1) : future.at(-1);
      if (!entry) refuse('history', undo ? 'there is nothing to undo' : 'there is nothing to redo');
      const r = applyAll(doc, undo ? entry.inverse : entry.steps, world), d = diff(doc, r.doc);
      if (plan) return { ok: true, line, kind: 'plan', would: 'apply', diff: d, reason: `${p.command} of: ${entry.why || entry.line}` };
      doc = r.doc; if (undo) { past.pop(); future.push(entry); } else { future.pop(); past.push(entry); }
      lines.push(p.command);
      return { ok: true, line, kind: undo ? 'undone' : 'redone', diff: d, text: `${undo ? 'undid' : 'redid'}: ${entry.why || entry.line}` };
    }
    const prop = pending.get(p.args.proposal) ?? refuse('proposal', `${p.args.proposal} is no open proposal${pending.size ? `: the open ones are ${[...pending.keys()].join(', ')}` : ': none is open'}`);
    if (p.command === 'reject') { if (!plan) { pending.delete(prop.id); lines.push(`# rejected ${prop.id}`); } return { ok: true, line, kind: 'read', text: `rejected ${prop.id}: ${prop.why || prop.line}` }; }
    const r = applyAll(doc, prop.steps, world), bad = added(doc, r.doc, world);
    if (bad.length) refuse('invalid', `${prop.id} no longer applies cleanly: ${bad[0].message}`);
    const d = diff(doc, r.doc);
    if (plan) return { ok: true, line, kind: 'plan', would: 'apply', diff: d, steps: prop.steps };
    commit({ line: prop.line, why: prop.why, by: prop.by, steps: prop.steps, inverse: r.inverse, diff: d }, prop.minted);
    doc = r.doc; pending.delete(prop.id); lines.push(`# accepted ${prop.id}`);
    return { ok: true, line, kind: 'applied', diff: d, steps: prop.steps, minted: prop.minted, text: `accepted ${prop.id}` };
  }
  /** @param {string} command */
  function ownRead(command) {
    if (command === 'history') return { text: past.length ? past.map((e, i) => `${i + 1}. ${e.why || '(no reason given)'} [${e.by}] ${clip(e.line.split(' -- ')[0], 160)}`).join('\n') : 'nothing applied yet', data: past.map(({ line, why, by }) => ({ line, why, by })) };
    if (command === 'script') return { text: api.script() };
    return { text: pending.size ? [...pending.values()].flatMap((p) => [`${p.id} by ${p.by}: ${p.why || p.line}`, ...diffLines(p.diff).map((l) => '  ' + l)]).join('\n') : 'no open proposal', data: [...pending.values()].map(({ id, line, why, by, diff }) => ({ id, line, why, by, diff })) };
  }

  /** A proposal a replayed script holds open: compiled again on the document as it stands, under its old name. @param {string} id @param {string} by @param {string} line */
  function reopen(id, by, line) {
    try {
      const { stages, why } = split(line), scratch = { doc }, minted = /** @type {string[]} */ ([]), mint = minter(scratch, minted);
      /** @type {Step[]} */ const steps = [];
      for (const st of stages) { const p = parse(st.text, TABLE), row = TABLE.find((r) => r.name === p.command); delete p.args.plan; if (row.effect !== 'edit') continue; const made = row.compile(p.args, { doc: scratch.doc, world, mint, handles, table: TABLE, ops: OPS, session: api, left: [] }); scratch.doc = applyAll(scratch.doc, made, world).doc; steps.push(...made); }
      pending.set(id, { id, line, why, by, steps, diff: diff(doc, scratch.doc), minted });
      proposalCount = Math.max(proposalCount, Number(id.slice(1)));
      lines.push(`# proposed ${id} by ${by}: ${line}`);
    } catch (e) { if (!(e instanceof Refusal)) throw e; notes.push(`the proposal ${id} no longer applies and was dropped: ${e.message}`); }
  }

  /** A line that starts with #. `# ids` feeds the mint for the next line, from anyone. The rest is read only in a replay: the head (another set of ops is a note), who applied what follows, the proposals, and any other comment, which is kept. @param {string} line */
  function comment(line) {
    const ids = /^# ids (.+)$/.exec(line);
    if (ids) { fed = ids[1].trim().split(/\s+/); return; }
    if (!replaying) return;
    if (line.startsWith(SCRIPT_HEAD)) { const ops = / ops=(\w+)/.exec(line)?.[1], cmds = / commands=(\w+)/.exec(line)?.[1]; if ((ops && ops !== registryHash()) || (cmds && cmds !== tableHash())) notes.push(`the script was made under another set of ${ops !== registryHash() ? 'ops' : 'commands'}: a line may replay differently now`); return; }
    const by = /^# by (\w+)$/.exec(line), prop = /^# proposed (p\d+) by (\w+): (.+)$/.exec(line), closed = /^# (?:accepted|rejected) (p\d+)$/.exec(line);
    if (by) { author = by[1]; return; }
    if (prop) { reopen(prop[1], prop[2], prop[3]); return; }
    if (closed) pending.delete(closed[1]);
    lines.push(line);
  }

  /** @param {string} text @param {{ plan?: boolean }} [options] @returns {Result[]} */
  function run(text, { plan = false } = {}) {
    /** @type {Result[]} */ const out = [];
    for (const raw of String(text).split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith('#')) { comment(line); continue; }
      try { out.push(runLine(line, plan)); } catch (e) {
        if (!(e instanceof Refusal)) throw e;
        if (!plan) lines.push(`# refused (${e.code}): ${line}`);
        out.push({ ok: false, line, kind: 'refused', error: { code: e.code, message: e.message, ...(e.teach ? { teach: e.teach } : {}) }, .../** @type {any} */ (e).findings ? { findings: /** @type {any} */ (e).findings } : {} });
      }
      fed = [];
    }
    return out;
  }

  const api = {
    get doc() { return doc; },
    get handles() { return handles; },
    get caller() { return caller; },
    get notes() { return notes; },
    digest: () => digest(doc),
    run,
    /** Runs a script's lines with the policy off: they were applied once already. @param {string} text */
    replay(text) { replaying = true; try { return run(text); } finally { replaying = false; } },
    script: () => [`${SCRIPT_HEAD} ops=${registryHash()} commands=${tableHash()}`, ...lines].join('\n') + '\n',
    history: () => past.map((e) => ({ line: e.line, why: e.why, by: e.by, steps: e.steps.map(lineFor), inverse: e.inverse.map(lineFor) })),
    proposals: () => [...pending.values()].map((p) => ({ id: p.id, line: p.line, why: p.why, by: p.by, diff: p.diff })),
    findings: () => findings(doc, world),
    save: () => ({ format: FILE_FORMAT, ops: registryHash(), commands: tableHash(), digest: digest(doc), document: doc, script: api.script() }),
    /** A tool call: the same lines, by name. @param {string} tool @param {any} input @returns {Result} */
    dispatch(tool, input = {}) {
      const bad = (/** @type {string} */ code, /** @type {string} */ message, /** @type {string} */ teach) => /** @type {Result} */ ({ ok: false, line: '', kind: 'refused', error: { code, message, teach } });
      if (tool === 'describe') { const topic = typeof input.topic === 'string' ? input.topic.trim() : ''; return /[\n\r;|]/.test(topic) ? bad('parse', 'a topic is one command, tag or selector, not a line', '{ "topic": "add" }') : run(`describe ${topic}`.trim())[0]; }
      const list = (Array.isArray(input.lines) ? input.lines : [input.line ?? input.lines]).filter((l) => typeof l === 'string' && l.trim()).map((l) => l.trim());
      if (!list.length) return bad('parse', `${tool} needs a line`, tool === 'read' ? '{ "line": "tree" }' : '{ "lines": ["add ui-button @save \\"Save\\" in @home"], "why": "the main action" }');
      if (list.some((l) => l.includes('\n'))) return bad('parse', 'a line holds no line break: give each line as its own item', '{ "lines": ["…", "…"] }');
      if (tool === 'read') {
        try { const { stages } = split(list.join(' ; ')); for (const st of stages) { const p = parse(st.text, TABLE), row = TABLE.find((r) => r.name === p.command); if (row.effect !== 'read') return bad('read-only', `${p.command} changes the document, and read does not: ${row.effect === 'edit' ? 'send it to edit, or to plan to see what it would do' : 'it is a line of its own, for a person to run'}`, '{ "lines": ["…"], "why": "…" }'); } } catch (e) { if (!(e instanceof Refusal)) throw e; return { ok: false, line: list.join(' ; '), kind: 'refused', error: { code: e.code, message: e.message, ...(e.teach ? { teach: e.teach } : {}) } }; }
        return run(list.join(' ; '))[0];
      }
      if (tool !== 'edit' && tool !== 'plan') return bad('unknown-tool', `${JSON.stringify(tool)} is no tool: the tools are ${TOOLS.map((t) => t.name).join(', ')}`, 'describe');
      if (list.some((l) => split(l).why)) return bad('parse', 'give the reason once, as why, not after -- in a line: the lines are one transaction with one reason', '{ "lines": ["…"], "why": "…" }');
      const why = typeof input.why === 'string' ? input.why.replace(/\s+/g, ' ').trim() : '';
      return run(`${list.join(' ; ')}${why ? ` -- ${why}` : ''}`, { plan: tool === 'plan' })[0];
    },
  };
  if (script) api.replay(script);
  return api;
}

const lineItems = { type: 'array', items: { type: 'string' }, minItems: 1, description: 'Command lines, in order. They are one transaction: all are applied, or none.' };
/** The tools a model gets. Names and one-liners only: arguments, examples and the kit load on demand through describe. */
export const TOOLS = [
  { name: 'describe', description: 'Learn the commands and the kit. No topic: every command in a line. A command name: its spelling. A tag: what the kit says of it.', inputSchema: { type: 'object', properties: { topic: { type: 'string' } }, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'read', description: 'Run a line that only reads: tree, show, find, check, screens, states, flows, data, theme, tokens, catalog, choose, history, export.', inputSchema: { type: 'object', properties: { line: { type: 'string' } }, required: ['line'], additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'plan', description: 'See what lines would change, and whether they would be applied or proposed, without changing anything.', inputSchema: { type: 'object', properties: { lines: lineItems, why: { type: 'string' } }, required: ['lines'], additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: 'edit', description: 'Change the document: lines applied as one transaction with one reason, refused whole if the kit\'s validator names a new error.', inputSchema: { type: 'object', properties: { lines: lineItems, why: { type: 'string', description: 'The reason, in the requester\'s words: the history\'s label.' } }, required: ['lines', 'why'], additionalProperties: false }, annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false } },
];

/** @param {Result} r @returns {string} */
export function render(r) {
  if (!r.ok) return [`refused (${r.error?.code}): ${r.error?.message}`, ...(r.error?.teach ? [`  try: ${r.error.teach}`] : [])].join('\n');
  const d = [...(r.left?.length ? [`left out: ${r.left.join(', ')}`] : []), ...(r.diff ? diffLines(r.diff) : [])], n = d.length - (r.left?.length ? 1 : 0);
  if (r.kind === 'read') return r.text ?? '';
  if (r.kind === 'plan') return [`plan: it would ${r.would === 'apply' ? 'be applied' : 'become a proposal'}${r.reason ? ` (${r.reason})` : ''}; nothing was changed`, ...d].join('\n');
  if (r.kind === 'proposed') return [`proposed as ${r.proposal} (${r.reason}); nothing is changed until a person runs: accept ${r.proposal}`, ...d].join('\n');
  return [...(r.text ? [r.text] : []), `${r.kind}: ${n} change${n === 1 ? '' : 's'}`, ...d].join('\n');
}
