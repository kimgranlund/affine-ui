// @ts-check
/**
 * rules.mjs: what the tests hold the declarations to, as functions that return faults. A test runs each on the real tables, where it
 * must find nothing, and on a broken fixture, where it must find the fault: a rule that cannot fail proves nothing.
 *
 *   freeze(value)                 deep-freezes plain data, so a write to it throws
 *   opFaults(ops)                 an op without a summary, a schema, hints or an example; an add without an inverse that is an op
 *   rowFaults(table, ops)         a row without a summary, an effect or an example that parses; an op no row mirrors
 *   nameFaults(ops)               an op name that is not verbNoun from VERBS
 *   writeFaults(files)            a module other than ops.js that makes a document (spreads one)
 *   doorFaults(files)             a door that applies steps, decides policy or reads the op table
 *   budgetFaults(tools, index)    a tool description over its budget or holding an example, an index over its budget
 *   apiFaults(api, commands)      the row-function bijection of api.js: a command with no function, a function with no command
 *   parityFaults(traces)          doors that differ on one compose line: its digest after, or its text where both doors printed one
 *   registryFaults(reg, table, ops, hashes)   compose/registry.json against the table and OPS: a command or step missing, extra or out of order, a field that differs, a hash that is not the session's
 */
import { parse } from '../spell.js';

export const VERBS = ['insert', 'remove', 'move', 'set', 'add', 'rename'];
export const BUDGET = { tool: 220, tools: 1600, index: 6000 };

/** @param {any} v @returns {any} */
export const freeze = (v) => { if (v !== null && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const x of Object.values(v)) freeze(x); } return v; };

/** @param {Record<string, any>} ops */
export function opFaults(ops) {
  const out = [];
  for (const [name, op] of Object.entries(ops)) {
    if (!op.summary?.trim()) out.push(`${name} has no summary`);
    if (op.args?.type !== 'object' || !op.args.properties || op.args.additionalProperties !== false) out.push(`${name} has no closed argument schema`);
    if (typeof op.hints?.destructive !== 'boolean' || typeof op.hints?.idempotent !== 'boolean' || op.hints?.readOnly !== false) out.push(`${name} has no effect hints`);
    if (op.example?.op !== name) out.push(`${name} has no example of itself`);
    if (/^(?:add|insert)/.test(name) && !Object.hasOwn(ops, op.inverse ?? '')) out.push(`${name} adds and names no inverse op`);
  }
  return out;
}
/** @param {any[]} table @param {Record<string, any>} ops */
export function rowFaults(table, ops) {
  const out = [];
  for (const r of table) {
    if (!r.summary?.trim()) out.push(`${r.name} has no summary`);
    if (!['edit', 'read', 'history', 'accept', 'reject'].includes(r.effect)) out.push(`${r.name} has no effect class`);
    try { const p = parse(r.example.split(' -- ')[0], table); if (p.command !== r.name) out.push(`${r.name}: its example is a ${p.command}`); } catch (e) { out.push(`${r.name}: its example does not parse: ${/** @type {any} */ (e).message}`); }
    if (r.effect === 'edit' && typeof r.compile !== 'function') out.push(`${r.name} edits and has no compile`);
    if (r.op && (!Object.hasOwn(ops, r.op) || typeof r.from !== 'function')) out.push(`${r.name} mirrors ${r.op}, which is no op, or has no from`);
  }
  for (const name of Object.keys(ops)) if (!table.some((r) => r.op === name)) out.push(`no row mirrors the op ${name}, so it has no text spelling`);
  return out;
}
/** @param {Record<string, any>} ops */
export const nameFaults = (ops) => Object.keys(ops).filter((n) => !new RegExp(`^(?:${VERBS.join('|')})[A-Z][A-Za-z]+$`).test(n)).map((n) => `${n} is not verbNoun with a verb of ${VERBS.join(', ')}`);
/** @param {Record<string, string>} files path → source */
export const writeFaults = (files) => Object.entries(files).filter(([path, text]) => !path.endsWith('/ops.js') && /\{\s*\.\.\.(?:doc|scratch\.doc|after|before)\s*,/.test(text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))).map(([path]) => `${path} makes a document: only ops.js may`);
/** @param {Record<string, string>} files */
export const doorFaults = (files) => Object.entries(files).flatMap(([path, text]) => [...text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').matchAll(/\b(applyAll|apply|decide|actOf|OPS|EDITS|added|findings)\s*\(|from '\.\.\/(ops|policy|gate|commands)\.js'/g)].map((m) => `${path} reaches into the kernel (${m[1] ?? m[2]}): a door translates into lines and nothing else`));
/** @param {any[]} tools @param {string} index */
export function budgetFaults(tools, index) {
  const out = [];
  for (const t of tools) { if (t.description.length > BUDGET.tool) out.push(`the tool ${t.name}'s description is ${t.description.length} characters, over ${BUDGET.tool}`); if (/@\w|--\s|"\w+"/.test(t.description)) out.push(`the tool ${t.name}'s description holds an example: examples load through describe`); }
  if (JSON.stringify(tools).length > BUDGET.tools * 2) out.push(`the tool list is ${JSON.stringify(tools).length} characters, over ${BUDGET.tools * 2}`);
  if (index.length > BUDGET.index) out.push(`the describe index is ${index.length} characters, over ${BUDGET.index}`);
  return out;
}
/**
 * compose/registry.json against the live table, read field by field here and not through the build's code: every row is a command in the same order with the same
 * spelling (words, params, preps, keys, rest, flags), effect, summary, needs, example and op; every op a step with the same summary, args, hints, inverse and example.
 * @param {any} reg @param {any[]} table @param {Record<string, any>} ops @param {{ tableHash: string, opsHash: string }} hashes
 */
export function registryFaults(reg, table, ops, hashes) {
  const out = [], same = (/** @type {any} */ a, /** @type {any} */ b) => JSON.stringify(a) === JSON.stringify(b);
  if (reg?.tableHash !== hashes.tableHash) out.push(`tableHash is ${reg?.tableHash}, the session's is ${hashes.tableHash}`);
  if (reg?.opsHash !== hashes.opsHash) out.push(`opsHash is ${reg?.opsHash}, the ops' is ${hashes.opsHash}`);
  const cmds = reg?.commands ?? [], steps = reg?.ops ?? [];
  if (!same(cmds.map((/** @type {any} */ c) => c.name), table.map((r) => r.name))) out.push(`the commands are not the table's rows in order: ${table.map((r) => r.name).filter((n) => !cmds.some((/** @type {any} */ c) => c.name === n)).join(', ') || 'order or extras differ'}`);
  for (const r of table) {
    const c = cmds.find((/** @type {any} */ x) => x.name === r.name);
    if (!c) continue;
    for (const f of ['words', 'effect', 'summary', 'needs', 'params', 'preps', 'keys', 'rest', 'flags', 'example', 'op']) if (!same(c[f], r[f])) out.push(`${r.name}: ${f} is ${JSON.stringify(c[f])}, the row's is ${JSON.stringify(r[f])}`);
  }
  if (!same(steps.map((/** @type {any} */ s) => s.name), Object.keys(ops))) out.push(`the ops are not OPS in order: ${Object.keys(ops).filter((n) => !steps.some((/** @type {any} */ s) => s.name === n)).join(', ') || 'order or extras differ'}`);
  for (const [name, op] of Object.entries(ops)) {
    const s = steps.find((/** @type {any} */ x) => x.name === name);
    if (!s) continue;
    for (const f of ['summary', 'args', 'hints', 'inverse', 'example']) if (!same(s[f], op[f])) out.push(`the step ${name}: ${f} differs from OPS`);
  }
  return out;
}
/**
 * api.js against the registry's commands: each command that reads is a function under `read`, each other one a function at the top, named by its words in camel case,
 * and nothing else is a function there (`session` is the one other key). Derived here, not by the generator's `jsName`.
 * @param {any} api a Compose from createCompose @param {{ name: string, words: string[], effect: string }[]} commands
 */
export function apiFaults(api, commands) {
  const out = [], camel = (/** @type {string[]} */ w) => w[0] + w.slice(1).map((x) => x[0].toUpperCase() + x.slice(1)).join('');
  const want = { top: commands.filter((c) => c.effect !== 'read').map((c) => [camel(c.words), c.name]), read: commands.filter((c) => c.effect === 'read').map((c) => [camel(c.words), c.name]) };
  for (const [where, list] of Object.entries(want)) {
    const holder = where === 'top' ? api : api.read ?? {};
    for (const [fn, name] of list) if (typeof holder[fn] !== 'function') out.push(`the command ${name} has no function ${where === 'top' ? '' : 'read.'}${fn}`);
    for (const [k, v] of Object.entries(holder)) if (!(where === 'top' && ['session', 'read', 'transaction'].includes(k)) && !list.some(([fn]) => fn === k)) out.push(`${where === 'top' ? '' : 'read.'}${k}${typeof v === 'function' ? ' is a function with no command' : ' is no command'}`);
  }
  return out;
}
/**
 * The doors' traces of the same compose lines, `{ door: [{ line, digest, text? }] }`, against the first door's: the same lines in order, the same digest after each, and,
 * where both carry one, the same text (the rendered result: a diff, or a refusal's code, message and corrected line).
 * @param {Record<string, { line: string, digest: string, text?: string }[]>} traces
 */
export function parityFaults(traces) {
  const out = [], [[first, base], ...rest] = Object.entries(traces);
  for (const [door, trace] of rest) {
    if (trace.length !== base.length) { out.push(`${door} ran ${trace.length} lines, ${first} ${base.length}`); continue; }
    trace.forEach((t, i) => {
      if (t.line !== base[i].line) out.push(`line ${i + 1}: ${door} ran ${JSON.stringify(t.line)}, ${first} ${JSON.stringify(base[i].line)}`);
      else if (t.digest !== base[i].digest) out.push(`${t.line}: ${door} ends at ${t.digest}, ${first} at ${base[i].digest}`);
      else if (t.text !== undefined && base[i].text !== undefined && t.text !== base[i].text) out.push(`${t.line}: ${door} says ${JSON.stringify(t.text.slice(0, 120))}, ${first} ${JSON.stringify(base[i].text.slice(0, 120))}`);
    });
  }
  return out;
}
