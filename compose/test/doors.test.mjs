// The doors (D2): the CLI, the MCP server and the file between them. A door translates into lines and holds no rule; the same script
// through either door ends at the same document; a file that does not replay to its digest is refused.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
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
  const at = new URL('../doors/', import.meta.url), files = Object.fromEntries(readdirSync(at).filter((f) => f.endsWith('.mjs') && f !== 'world.mjs').map((f) => [`compose/doors/${f}`, readFileSync(new URL(f, at), 'utf8')]));
  assert.deepEqual(Object.keys(files).sort(), ['compose/doors/chat.mjs', 'compose/doors/cli.mjs', 'compose/doors/mcp.mjs', 'compose/doors/model.mjs', 'compose/doors/preview.mjs', 'compose/doors/store.mjs']);
  assert.deepEqual(doorFaults(files), []);
  assert.equal(doorFaults({ 'compose/doors/x.mjs': 'import { decide } from \'../policy.js\';\nif (decide(caller, act).verdict) applyAll(doc, steps);' }).length, 3);
  for (const [path, text] of Object.entries(files)) assert.ok(text.split('\n').length < 90, `${path} is ${text.split('\n').length} lines: a door stays small`);
});
test('the CLI: --help is one form a line, describe first', async () => {
  const { code, out } = await run(['--help']), lines = out.trim().split('\n');
  assert.equal(code, 0); assert.ok(lines.length > 5 && lines.every((l) => l.startsWith('affine-ui-compose ') && !l.includes(' | '))); assert.match(lines[0], / describe /);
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
test('--json: one object on the standard output whatever happens, the exit codes as without it, and each result the one the session returns', async () => {
  const file = join(dir, 'j.json'), json = async (argv, extra) => { const r = await run([...argv, '--json'], extra); assert.equal(r.err, '', argv.join(' ')); return { exit: r.code, ...JSON.parse(r.out) }; };
  const made = await json([file, '-'], { stdin: () => 'screen add @home "Home"\n\nadd ui-button @go "Go" in @home variant=primary -- the way on\n' });
  assert.deepEqual([made.exit, made.ok, made.file, made.results.map((r) => r.kind)], [0, true, file, ['applied', 'applied']]);
  assert.equal(made.digest, JSON.parse(readFileSync(file, 'utf8')).digest, 'the digest is the saved file\'s');
  assert.deepEqual(made.results[1].diff.nodes.added[0], { id: 'go', tag: 'ui-button', parent: 'home' });
  const plan = await json([file, '--plan', 'remove @go']); assert.deepEqual([plan.exit, plan.results[0].kind, plan.results[0].would, plan.digest], [0, 'plan', 'apply', made.digest]);
  const bad = await json([file, '-'], { stdin: () => 'tree\nadd ui-button @x "X" in @home variant=loud\ntree' });
  assert.deepEqual([bad.exit, bad.ok, bad.results.length, bad.results[1].error.code, bad.results[1].findings[0].code, bad.digest], [1, false, 2, 'invalid', 'enum-value', made.digest], 'it stops at the refused line, and keeps the result before it');
  const direct = JSON.parse(JSON.stringify(open(file, { world, caller: 'person', surface: 'cli' }).session.run('tree')));
  assert.deepEqual((await json([file, 'tree'])).results, direct);
  assert.deepEqual([(await json(['describe', 'wrap'])).results[0].data[0].name, (await json(['describe', 'nope'])).exit], ['wrap', 1]);
  assert.equal((await json([file])).exit, 2); assert.equal((await json([])).exit, 2);
  for (const door of ['mcp', 'preview', 'chat']) assert.ok((await json([file, door])).failed.startsWith(`${door} serves until`));
  writeFileSync(file, 'not json'); const broken = await json([file, 'tree']); assert.deepEqual([broken.exit, broken.ok, broken.code, broken.failed.includes('is not JSON')], [2, false, 'file', true]);
});
test('a read gives its answer as data: the whole of it, a copy the document does not share; one whose text is the value gives none', async () => {
  const file = join(dir, 'r.json'); await run([file, '-'], { stdin: () => CHECKOUT });
  const { session } = open(file, { world, caller: 'person', surface: 'cli' }), read = (line) => { const [r] = session.run(line); assert.ok(r.ok, `${line}: ${r.error?.message}`); return r; };
  for (const line of ['tree', 'screens', 'flows', 'theme', 'tokens', 'data', 'check', 'catalog', 'choose', 'describe', 'describe ui-button', 'history', 'proposals', `states @${session.doc.screens[0].id}`, `find @${session.doc.screens[0].id} >> ui-button`]) assert.notEqual(read(line).data, undefined, line);
  for (const line of ['script', `show @${session.doc.screens[0].id}`]) assert.equal(read(line).data, undefined, line);
  const count = (nodes) => nodes.reduce((n, x) => n + 1 + count(x.children ?? []), 0), before = session.digest(), tree = read('tree').data;
  assert.equal(tree.reduce((n, s) => n + count(s.children), 0), Object.keys(session.doc.nodes).length, 'every node, once');
  assert.deepEqual(read('screens').data.map((s) => s.nodes), tree.map((s) => count(s.children)));
  assert.equal(read('tokens').data.length, world.constants.length, 'the text is capped, the data is not');
  tree[0].children[0].tag = 'x-changed'; read('theme').data.tokens['--x'] = '1'; for (const s of Object.values(read(`states @${session.doc.screens[0].id}`).data)) s.patches.x = {};
  assert.equal(session.digest(), before, 'changing what a read gave changes no document');
});
test('a refused line makes no file where there was none, from a person or an agent; one that applies or proposes does, and a file that is there keeps its refusals', async () => {
  const file = join(dir, 'typo.json');
  assert.equal((await run([file, 'nonsense here'])).code, 1); assert.equal(existsSync(file), false);
  const rpc = (tool, args) => Readable.from([JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }) + '\n']), sink = { write: () => true };
  await run([file, 'mcp'], { input: rpc('edit', { lines: ['nonsense here'], why: 'x' }), output: sink }); assert.equal(existsSync(file), false);
  await run([file, 'mcp'], { input: rpc('edit', { lines: ['screen add @home "Home"'], why: 'start' }), output: sink }); assert.equal(existsSync(file), true);
  await run([file, 'nonsense here']); assert.ok(JSON.parse(readFileSync(file, 'utf8')).script.includes('# refused (unknown-command): nonsense here'));
});
test('diff: two files\' documents compared whole, exit 0 either way; it writes neither, and a file that is not there is refused, not taken as empty', async () => {
  const a = join(dir, 'before.json'), b = join(dir, 'after.json');
  await run([a, '-'], { stdin: () => CHECKOUT }); writeFileSync(b, readFileSync(a));
  const same = await run(['diff', a, b]); assert.deepEqual([same.code, same.out, same.err], [0, `${a} → ${b}: the same document\n`, '']);
  await run([b, '-'], { stdin: () => ['screen add @extra "Extra"', ...Array.from({ length: 45 }, (_, i) => `add p @p${i} in @extra`)].join('\n') });
  const bytes = [a, b].map((f) => readFileSync(f, 'utf8')), text = await run(['diff', a, b]);
  assert.equal(text.code, 0); assert.ok(text.out.startsWith(`${a} → ${b}: 46 changes\n+ screen @extra "Extra"\n`), text.out); assert.ok(text.out.includes('+ @p44 p in @extra') && !text.out.includes('… and'), 'no entry is cut');
  const back = JSON.parse((await run(['diff', b, a, '--json'])).out);
  assert.deepEqual([back.ok, back.same, back.files.map((f) => f.file), back.diff.screens.removed.map((s) => s.id), back.diff.nodes.removed.length], [true, false, [b, a], ['extra'], 45]);
  assert.deepEqual(back.files.map((f) => f.digest), [b, a].map((f) => JSON.parse(readFileSync(f, 'utf8')).digest));
  assert.deepEqual([a, b].map((f) => readFileSync(f, 'utf8')), bytes);
  const none = join(dir, 'nowhere.json');
  for (const argv of [['diff', a, none], ['diff', none, a], ['diff', a], ['diff'], ['diff', a, b, a]]) { const r = await run(argv), j = await run([...argv, '--json']); assert.deepEqual([r.code, r.out, j.code, JSON.parse(j.out).ok, j.err], [2, '', 2, false, ''], argv.join(' ')); }
  assert.equal(existsSync(none), false);
});
// C1, the same lines through every door, is parity.test.mjs: the CLI, the MCP server and the typed JS API.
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
