// The doors (D2): the CLI, the MCP server and the file between them. A door translates into lines and holds no rule; the same script
// through either door ends at the same document; a file that does not replay to its digest is refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { cli } from '../doors/cli.mjs';
import { createMcp, serveStdio, MODERN, LEGACY } from '../doors/mcp.mjs';
import { open, save } from '../doors/store.mjs';
import { loadWorld } from '../doors/world.mjs';
import { TOOLS } from '../session.js';
import { doorFaults } from './rules.mjs';

const world = await loadWorld();
const dir = mkdtempSync(join(tmpdir(), 'compose-doors-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const counter = () => { let n = 0; return () => (n++ % 1000) / 1000 + 0.0001; };
/** One CLI run: its exit code and what it wrote. */
const run = async (argv, extra = {}) => { let out = '', err = ''; const code = await cli(argv, { world, out: (s) => { out += s; }, err: (s) => { err += s; }, random: counter(), ...extra }); return { code, out, err }; };
const CHECKOUT = readFileSync(new URL('./checkout.script.txt', import.meta.url), 'utf8');
const V = 'io.modelcontextprotocol/protocolVersion';

test('D2 a door holds no rule: none applies steps, decides policy or reads the op table; one that does is named', () => {
  const at = new URL('../doors/', import.meta.url), files = Object.fromEntries(readdirSync(at).filter((f) => f !== 'world.mjs').map((f) => [`compose/doors/${f}`, readFileSync(new URL(f, at), 'utf8')]));
  assert.deepEqual(Object.keys(files).sort(), ['compose/doors/cli.mjs', 'compose/doors/mcp.mjs', 'compose/doors/store.mjs']);
  assert.deepEqual(doorFaults(files), []);
  assert.equal(doorFaults({ 'compose/doors/x.mjs': 'import { decide } from \'../policy.js\';\nif (decide(caller, act).verdict) applyAll(doc, steps);' }).length, 3);
  for (const [path, text] of Object.entries(files)) assert.ok(text.split('\n').length < 90, `${path} is ${text.split('\n').length} lines: a door stays small`);
});
test('the CLI: a line in, the diff out, exit 0; a refused line exits 1 with a line that works, and the file is as it was', async () => {
  const file = join(dir, 'a.compose.json');
  assert.equal((await run([file, 'screen add @home "Home"'])).code, 0);
  const added = await run([file, 'add ui-button @go "Go" in @home variant=primary -- the way on']);
  assert.equal(added.code, 0); assert.ok(added.out.includes('+ @go ui-button in @home'));
  const kept = readFileSync(file, 'utf8');
  const bad = await run([file, 'add ui-button @x "X" in @home variant=loud']);
  assert.equal(bad.code, 1); assert.ok(bad.err.includes('refused (invalid)') && bad.err.includes('try: describe ui-button')); assert.equal(bad.out, '');
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).digest, JSON.parse(kept).digest);
  const plan = await run([file, '--plan', 'remove @go']); assert.ok(plan.out.startsWith('plan: it would be applied')); assert.equal(JSON.parse(readFileSync(file, 'utf8')).digest, JSON.parse(kept).digest);
  assert.ok((await run([file, 'undo'])).out.includes('undid: the way on'), 'undo reaches across runs: the history is rebuilt from the script');
  assert.equal((await run([file, 'tree'])).out, '@home screen "Home"\n');
  assert.equal((await run([])).code, 2); assert.equal((await run([file])).code, 2);
  assert.ok((await run(['describe', 'wrap'])).out.startsWith('wrap: '));
});
test('C1 the same script through the CLI and through the MCP server ends at the same document', async () => {
  const a = join(dir, 'cli.json'), b = join(dir, 'mcp.json');
  assert.equal((await run([a, '-'], { stdin: () => CHECKOUT })).code, 0);
  const mcp = createMcp({ version: 'test', call(tool, input) { const { session } = open(b, { world, caller: 'agent', surface: 'mcp', random: counter() }), r = session.dispatch(tool, input); save(b, session); return r; } });
  let id = 0;
  for (const line of CHECKOUT.split('\n').filter((l) => l.trim() && !l.startsWith('#'))) {
    const [body, why] = line.split(' -- ');
    const out = mcp.handle({ jsonrpc: '2.0', id: ++id, method: 'tools/call', params: { name: 'edit', arguments: { lines: body.split(' ; '), why: why ?? 'from the brief' }, _meta: { [V]: MODERN[0] } } });
    assert.equal(out.result.isError, false, out.result.content[0].text); assert.equal(out.result.resultType, 'complete');
  }
  const A = JSON.parse(readFileSync(a, 'utf8')), B = JSON.parse(readFileSync(b, 'utf8'));
  assert.equal(A.digest, B.digest); assert.deepEqual(A.document, B.document);
  assert.ok(B.script.includes('# by agent') && !A.script.includes('# by agent'), 'the script says which door\'s caller applied a line');
});
test('the MCP door: both eras, a refusal a model can correct, and errors only for what it cannot', async () => {
  const file = join(dir, 'm.json');
  const mcp = createMcp({ version: '9.9.9', call(tool, input) { const { session } = open(file, { world, caller: 'agent', surface: 'mcp', random: counter() }), before = session.script(), r = session.dispatch(tool, input); if (session.script() !== before) save(file, session); return r; } });
  const ask = (method, params, id = 1) => mcp.handle({ jsonrpc: '2.0', id, method, params });
  const found = ask('server/discover', { _meta: { [V]: MODERN[0] } }).result;
  assert.deepEqual(found.supportedVersions, [...MODERN, ...LEGACY]); assert.deepEqual(found.capabilities, { tools: {} }); assert.equal(found._meta['io.modelcontextprotocol/serverInfo'].version, '9.9.9'); assert.equal(found.resultType, 'complete');
  const old = ask('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } }).result;
  assert.equal(old.protocolVersion, '2025-06-18'); assert.equal(old.serverInfo.name, 'affine-ui-compose'); assert.equal(old.resultType, undefined);
  assert.equal(ask('initialize', { protocolVersion: '1999-01-01' }).result.protocolVersion, LEGACY[0]);
  assert.equal(mcp.handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assert.deepEqual(ask('tools/list', {}).result.tools, TOOLS); assert.deepEqual(ask('tools/list', {}).result.tools.map((t) => t.name), ['describe', 'read', 'plan', 'edit']);
  assert.deepEqual(ask('tools/list', { _meta: { [V]: '1999-01-01' } }).error, { code: -32022, message: 'Unsupported protocol version', data: { supported: [...MODERN, ...LEGACY], requested: '1999-01-01' } });
  assert.equal(ask('tools/call', { name: 'shell', arguments: {} }).error.code, -32602);
  assert.equal(ask('resources/list', {}).error.code, -32601);
  assert.equal(mcp.handle({ id: 1, method: 'ping' }).error.code, -32600);
  const call = (name, args) => ask('tools/call', { name, arguments: args }).result;
  assert.equal(call('edit', { lines: ['screen add @home "Home"'], why: 'start' }).isError, false);
  const refused = call('edit', { lines: ['add ui-button @b "Go" in @home variant=loud'], why: 'try' });
  assert.equal(refused.isError, true); assert.ok(refused.content[0].text.includes('variant="loud" is not one of default, primary, quiet, text'));
  assert.equal(call('edit', { lines: ['add ui-button @b "Go" in @home'] }).isError, true, 'an agent gives a reason');
  assert.equal(call('read', { line: 'screen remove @home' }).isError, true);
  assert.ok(call('plan', { lines: ['screen remove @home'], why: 'x' }).content[0].text.startsWith('plan: it would become a proposal'));
  assert.ok(call('edit', { lines: ['screen remove @home'], why: 'x' }).content[0].text.startsWith('proposed as p1'));
  assert.equal(call('edit', { lines: ['accept p1'], why: 'x' }).isError, true, 'the agent cannot accept its own proposal');
  assert.ok((await run([file, 'accept p1'])).out.includes('- screen @home'), 'a person at the CLI accepts it on the same file');
  assert.equal(call('read', { line: 'screens' }).content[0].text.startsWith('no screen yet'), true);
});
test('the stdio framing: one JSON message per line in, one per line out, nothing else on the output, a parse error answered', async () => {
  let out = '';
  const mcp = createMcp({ version: 't', call: () => ({ ok: true, kind: 'read', line: '', text: 'two\nlines' }) });
  await serveStdio(mcp, { input: Readable.from(['{"jsonrpc":"2.0","id":1,"method":"ping"}\n{"jsonrpc":"2.0","method":"notifications/initialized"}\nnot json\n{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"read","arguments":{"line":"tree"}}}']), output: { write: (s) => { out += s; } } });
  const lines = out.split('\n'); assert.equal(lines.pop(), '');
  assert.deepEqual(lines.map((l) => JSON.parse(l)).map((m) => m.id), [1, null, 2]);
  assert.equal(JSON.parse(lines[1]).error.code, -32700); assert.equal(JSON.parse(lines[2]).result.content[0].text, 'two\nlines');
});
test('the file: the script is the record, and a document edited by hand does not open; a path with no file is a new document', async () => {
  const file = join(dir, 'f.json');
  await run([file, '-'], { stdin: () => CHECKOUT });
  const good = JSON.parse(readFileSync(file, 'utf8'));
  assert.deepEqual(Object.keys(good), ['format', 'ops', 'commands', 'digest', 'document', 'script']);
  assert.equal(open(file, { world, caller: 'person', surface: 'cli' }).session.digest(), good.digest);
  const edited = structuredClone(good); edited.document.nodes.pay.attrs.variant = 'quiet'; edited.digest = 'ffffffffffffffff';
  writeFileSync(file, JSON.stringify(edited));
  const r = await run([file, 'tree']); assert.equal(r.code, 2); assert.ok(r.err.includes('refused (file)') && r.err.includes('edited by hand'));
  writeFileSync(file, JSON.stringify({ ...good, format: 'other' })); assert.equal((await run([file, 'tree'])).code, 2);
  writeFileSync(file, 'not json'); assert.equal((await run([file, 'tree'])).code, 2);
  assert.equal(open(join(dir, 'none.json'), { world, caller: 'person', surface: 'cli' }).existed, false);
});
