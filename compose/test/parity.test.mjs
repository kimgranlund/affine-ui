// C1, parity (the Compose pure-function API spec, step 4): the same compose lines through the three doors, the CLI (argv), the MCP server (JSON-RPC tool calls) and the
// typed JS API (function calls), end at the same document after every line, print the same result, and refuse the same lines with the same code, message and corrected line,
// leaving each document as it was. A door is driven as its user drives it: the CLI and the MCP server open the file for each act, the JS API holds one session.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cli } from '../doors/cli.mjs';
import { createMcp } from '../doors/mcp.mjs';
import { open, save } from '../doors/store.mjs';
import { loadWorld } from '../doors/world.mjs';
import { render, TABLE } from '../session.js';
import { split, parse } from '../spell.js';
import { parityFaults } from './rules.mjs';

const world = await loadWorld();
const dir = mkdtempSync(join(tmpdir(), 'compose-parity-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const built = existsSync(new URL('../api.js', import.meta.url));
const { createCompose } = built ? await import('../api.js') : { createCompose: null };
/** A fresh source of ids for each act, as a door that opens the file for each act has: the same line mints the same ids in every door. */
const counter = () => { let n = 0; return () => (n++ % 1000) / 1000 + 0.0001; };
const SCRIPT = readFileSync(new URL('./checkout.script.txt', import.meta.url), 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('#'));
/** Lines each door must refuse whole, after the script: an unknown id, a node with no place, an added validator error, and a line missing its text. */
const REFUSED = ['remove @nope -- tidy', 'add p @q "Q" -- a note', 'add ui-button @loud "X" in @form variant=loud -- louder', 'text @pay -- shorter'];
/** The JS call for a line that does not parse, so that no adapter can read it: a function given too little, as a program would call it. */
const CALLS = { 'text @pay -- shorter': (/** @type {any} */ api, /** @type {any} */ o) => api.text({ id: 'pay' }, o) };
const camel = (/** @type {string[]} */ w) => w[0] + w.slice(1).map((x) => x[0].toUpperCase() + x.slice(1)).join('');
const body = (/** @type {string} */ line) => line.split(' -- ')[0], why = (/** @type {string} */ line) => line.split(' -- ')[1] ?? 'from the brief';
const digestOf = (/** @type {string} */ file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).digest : null);

/** The CLI, as a person drives it: one run per line, the file opened and saved by each. */
function cliDoor(name) {
  const file = join(dir, `${name}.json`);
  return async (/** @type {string} */ line) => { let out = '', err = ''; await cli([file, `${body(line)} -- ${why(line)}`], { world, out: (s) => { out += s; }, err: (s) => { err += s; }, random: counter() }); return { digest: digestOf(file), text: (out + err).trimEnd() }; };
}
/** The MCP server, as an agent drives it: an edit tool call per line, its stages as lines and its why apart. `skipGate` is the negative control: a door whose world has no validator. */
function mcpDoor(name, { skipGate = false } = {}) {
  const file = join(dir, `${name}.json`), w = skipGate ? { ...world, validate: undefined } : world;
  const mcp = createMcp({ version: 't', call(tool, input) { const { session } = open(file, { world: w, caller: 'agent', surface: 'mcp', random: counter() }), before = session.script(), r = session.dispatch(tool, input); if (session.script() !== before) save(file, session); return r; } });
  let id = 0;
  return async (/** @type {string} */ line) => { const r = /** @type {any} */ (mcp.handle({ jsonrpc: '2.0', id: ++id, method: 'tools/call', params: { name: 'edit', arguments: { lines: body(line).split(' ; '), why: why(line) } } })); return { digest: digestOf(file), text: r.result.content[0].text }; };
}
/** The JS API, as a program drives it: each stage of a line is a call of its command's function, with the arguments parse reads from it. `wrong` is the negative control: a function that spells one argument wrong. */
function jsDoor(caller, { wrong = false } = {}) {
  let random = counter();
  const api = createCompose({ world, caller, random: () => random() });
  return async (/** @type {string} */ line) => {
    random = counter();
    if (Object.hasOwn(CALLS, line)) { const r = /** @type {any} */ (CALLS)[line](api, { why: why(line) }); return { digest: api.session.digest(), text: render(r) }; }
    const { stages } = split(body(line)), results = [];
    for (const st of stages) {
      const { command, args } = parse(st.text, TABLE), row = TABLE.find((r) => r.name === command), fn = row.effect === 'read' ? api.read[camel(row.words)] : api[camel(row.words)];
      if (wrong && command === 'add' && args.text) args.text = args.text.toUpperCase();
      const r = row.effect === 'read' ? fn(args) : fn(args, { why: why(line) }); results.push(r);
      if (!r.ok) break;
    }
    return { digest: api.session.digest(), text: stages.length === 1 ? render(results[0]) : undefined };
  };
}
/** Every door's trace of the same lines. @param {Record<string, (line: string) => Promise<{ digest: string, text?: string }>>} doors @param {string[]} lines */
async function traces(doors, lines) {
  const out = /** @type {Record<string, any[]>} */ ({});
  for (const [name, door] of Object.entries(doors)) { out[name] = []; for (const line of lines) out[name].push({ line, ...(await door(line)) }); }
  return out;
}

test('the typed JS API is built: npm run build writes compose/api.js', () => { assert.ok(built); });
test('C1 every line of the checkout script through the CLI, the MCP server and the JS API ends at the same digest after each line, each single-command line printing the same result', async () => {
  const t = await traces({ cli: cliDoor('c1-cli'), mcp: mcpDoor('c1-mcp'), js: jsDoor('person'), jsAgent: jsDoor('agent') }, SCRIPT);
  assert.deepEqual(parityFaults({ cli: t.cli, js: t.js }), []);
  assert.deepEqual(parityFaults({ mcp: t.mcp, jsAgent: t.jsAgent }), []);
  assert.deepEqual(parityFaults({ cli: t.cli.map(({ line, digest }) => ({ line, digest })), mcp: t.mcp }), [], 'the person\'s and the agent\'s documents are one');
  assert.equal(new Set(t.cli.map((x) => x.digest)).size, SCRIPT.length, 'every line changed the document');
  const script = (/** @type {string} */ n) => JSON.parse(readFileSync(join(dir, `${n}.json`), 'utf8')).script;
  assert.ok(script('c1-mcp').includes('# by agent') && !script('c1-cli').includes('# by agent'), 'the script says which door\'s caller applied a line');
});
test('C1 refusals: an unknown id, a node with no place, an added validator error and a line missing its text give the same code, message and corrected line in each door, and leave each document as it was', async () => {
  const doors = { cli: cliDoor('r-cli'), mcp: mcpDoor('r-mcp'), js: jsDoor('person'), jsAgent: jsDoor('agent') };
  const t = await traces(doors, [...SCRIPT, ...REFUSED]);
  const tail = (/** @type {any[]} */ x) => x.slice(SCRIPT.length);
  for (const [door, trace] of Object.entries(t)) for (const r of tail(trace)) { assert.ok(r.text.startsWith('refused ('), `${door}: ${r.line}: ${r.text}`); assert.equal(r.digest, trace[SCRIPT.length - 1].digest, `${door}: ${r.line} changed the document`); }
  const codes = tail(t.js).map((r) => /^refused \(([\w-]+)\)/.exec(r.text)?.[1]);
  assert.deepEqual(codes, ['unknown-id', 'place', 'invalid', 'parse'], 'four different refusals');
  assert.deepEqual(parityFaults({ cli: tail(t.cli), mcp: tail(t.mcp), js: tail(t.js), jsAgent: tail(t.jsAgent) }), []);
});
test('C1 an agent\'s removal of a screen is a proposal in the MCP server and in the JS API alike, and leaves each document as it was; a person\'s, in the CLI and in the JS API, is applied alike', async () => {
  const line = 'screen remove @done -- one screen is enough';
  const agents = await traces({ mcp: mcpDoor('p-mcp'), jsAgent: jsDoor('agent') }, [...SCRIPT, line]);
  assert.deepEqual(parityFaults(agents), []);
  assert.ok(agents.mcp.at(-1).text.startsWith('proposed as p1'), agents.mcp.at(-1).text); assert.equal(agents.mcp.at(-1).digest, agents.mcp.at(-2).digest);
  const people = await traces({ cli: cliDoor('p-cli'), js: jsDoor('person') }, [...SCRIPT, line]);
  assert.deepEqual(parityFaults(people), []); assert.notEqual(people.cli.at(-1).digest, people.cli.at(-2).digest);
});
test('C1 negative controls: a JS function that spells one argument wrong, and a door that skips the gate, each turn parity red; parityFaults itself names a line run out of turn', async () => {
  const wrong = await traces({ cli: cliDoor('n-cli'), js: jsDoor('person', { wrong: true }) }, SCRIPT);
  assert.ok(parityFaults(wrong).some((f) => /js ends at/.test(f)), 'a misspelt argument');
  const gate = await traces({ mcp: mcpDoor('n-mcp'), skip: mcpDoor('n-skip', { skipGate: true }) }, [...SCRIPT, REFUSED[2]]);
  assert.ok(parityFaults(gate).some((f) => f.startsWith('add ui-button @loud') && /skip ends at/.test(f)), 'a door with no gate applies what the others refuse');
  assert.ok(parityFaults({ a: [{ line: 'x', digest: '1' }], b: [{ line: 'y', digest: '1' }] })[0].includes('line 1: b ran "y"'));
  assert.ok(parityFaults({ a: [{ line: 'x', digest: '1', text: 'refused (a): m' }], b: [{ line: 'x', digest: '1', text: 'refused (b): m' }] }).length === 1, 'the same digest, another refusal');
});
