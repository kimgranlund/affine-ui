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
