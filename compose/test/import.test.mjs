// `import`: a whole page as a screen. What a document may not hold is left out and named; the script keeps what was made, never the page or its file's name,
// so a replay needs no file; the gate still judges the whole; only the person's CLI reads a file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cli } from '../doors/cli.mjs';
import { open } from '../doors/store.mjs';
import { loadWorld } from '../doors/world.mjs';
import { createSession, render } from '../session.js';
import { readPage } from '../page.js';
import { REFUSED_TAGS } from '../ops.js';

const world = await loadWorld();
const dir = mkdtempSync(join(tmpdir(), 'compose-import-'));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const run = async (argv) => { let out = '', err = ''; const code = await cli(argv, { world, out: (s) => { out += s; }, err: (s) => { err += s; } }); return { code, out, err }; };
const session = (options = {}) => createSession({ world, surface: 'cli', ...options });
const quoted = (html) => JSON.stringify(html);
const HOSTILE = `<!doctype html>
<html lang="en"><head><title>Q3 &amp; plans</title><style>p{color:red}</style></head>
<body onload="go()">
<h1 style="color:red" onclick="x()">Plans</h1>
<a href=" java
script:go()">Go</a> <a href="/ok">Fine</a>
<p @click="go">Text -- with ; "marks" <b>bold</b></p>
<script>if (a < b) alert(1)</script>
<iframe srcdoc="<p>x</p>"></iframe>
<pre>  a
  b</pre>
<script>2</script>
</body></html>`;

test('every example page of the repo imports, passes the check and exports', async () => {
  const at = new URL('../../examples/pages/', import.meta.url), files = readdirSync(at).filter((f) => f.endsWith('.html')), file = join(dir, 'pages.json');
  assert.ok(files.length >= 5);
  for (const f of files) { const r = await run([file, 'import', new URL(f, at).pathname]); assert.equal(r.code, 0, `${f}: ${r.err}`); assert.match(r.out, /left out: .*<script> \(lines? \d+/); }
  const { session: s } = open(file, { world, caller: 'ci', surface: 'ci' });
  assert.equal(s.doc.screens.length, files.length);
  assert.deepEqual(s.findings().filter((f) => f.severity === 'error'), []);
  const form = s.run('export @create-a-project')[0]; assert.ok(form.ok && /<h1 class="ty t-heading">Create a project<\/h1>/.test(form.text) && /<ui-checkbox name="terms" required>/.test(form.text));
});

test('what a document may not hold is left out, each thing named with its line; the rest is as written', () => {
  const s = session(), r = s.run(`import ${quoted(HOSTILE)}`)[0];
  assert.ok(r.ok, r.error?.message);
  assert.equal(s.doc.screens[0].id, 'q3-plans'); assert.equal(s.doc.screens[0].name, 'Q3 & plans');
  assert.deepEqual(r.left, ['lang="en" on <html> (line 2)', '<style> (line 2)', 'onload="go()" on <body> (line 3)', 'style on <h1> (line 4)', 'onclick on <h1> (line 4)', 'href on <a> (line 5)', '@click on <p> (line 7)', '<script> (lines 8, 12)', '<iframe> (line 9)']);
  assert.ok(render(r).includes('left out: lang="en"'));
  const shown = s.run('show @q3-plans')[0].text;
  assert.ok(shown.includes('<h1>Plans</h1>') && shown.includes('<a>Go</a>') && shown.includes('<a href="/ok">Fine</a>') && shown.includes('<pre>  a\n  b</pre>') && shown.includes('Text -- with ; "marks" <b>bold</b>'));
  assert.ok(!/script|alert|style|onclick|iframe/.test(shown));
  // each refused tag, in a body of its own: gone and named
  for (const tag of REFUSED_TAGS.filter((t) => !['html', 'body', 'head', 'frame', 'frameset'].includes(t))) {
    const one = session(), got = one.run(`import ${quoted(`<p>a</p><${tag}></${tag}>`)}`)[0];
    if (!got.ok) { assert.equal(got.error.code, 'markup', tag); continue; } // an end tag a void element has not
    assert.deepEqual(got.left, [`<${tag}> (line 1)`], tag); assert.equal(one.run('show @untitled')[0].text, '<p>a</p>');
  }
  assert.equal(session().run('import "<p>a</p>"')[0].left, undefined); // a clean page says nothing
  const same = `${'<br>\n'.repeat(2)}<script></script><script></script>${'\n<script></script>'.repeat(9)}`; // two on a line are counted, past eight lines the rest are
  assert.deepEqual(session().run(`import ${quoted(same)}`)[0].left, ['<script> ×11 (lines 3, 4, 5, 6, 7, 8, 9, 10 and 2 more)']);
});

test('the script keeps the steps: it replays, undoes and redoes with no page, and holds none of what was left out', () => {
  let reads = 0; const s = session({ readFile: () => { reads++; return HOSTILE; } });
  assert.ok(s.run('import plans.html')[0].ok);
  const script = s.script(), digest = s.digest();
  assert.ok(!/alert|onclick|<script|color:red/.test(script)); assert.match(script, / -- import plans\.html\n/);
  const again = createSession({ world, surface: 'cli', script }); // no readFile
  assert.equal(again.digest(), digest); assert.equal(reads, 1); assert.equal(s.history()[0].why, 'import plans.html');
  again.run('undo'); assert.equal(again.doc.screens.length, 0); again.run('redo'); assert.equal(again.digest(), digest);
  assert.ok(s.run('history')[0].text.length < 260);
});

test('beside other edits it is one transaction that replays; beside a named handle it is refused, since the script would lose the name', () => {
  const s = session(); assert.ok(s.run('theme use glass ; import "<title>A</title><p>x</p>" ; screen rename @a "B" -- both')[0].ok);
  assert.equal(s.history().length, 1); assert.equal(session({ script: s.script() }).digest(), s.digest()); assert.equal(s.doc.screens[0].name, 'B');
  const r = s.run('find @a >> p --as=$ps ; import "<p>y</p>"')[0]; assert.equal(r.ok, false); assert.match(r.error.message, /names no handle/);
});

test('an agent\'s large page waits as a proposal, reopens without the page and is accepted as it was', () => {
  const page = `<title>Long</title>${'<p>x</p>'.repeat(60)}`, s = createSession({ world, caller: 'agent', surface: 'mcp' });
  const r = s.dispatch('edit', { lines: [`import ${quoted(page)}`], why: 'the page we have' });
  assert.equal(r.kind, 'proposed');
  const person = session({ script: s.script() }); assert.equal(person.proposals().length, 1);
  assert.ok(person.run('accept p1')[0].ok); assert.equal(person.doc.screens[0].children.length, 60);
  assert.equal(session({ script: person.script() }).digest(), person.digest());
});

test('names and ids: the title, else the first h1, else Untitled; as and a quoted name win; a taken id is never reused', () => {
  const s = session(), last = () => s.doc.screens.at(-1);
  s.run('import "<main><h1>Big <b>sale</b></h1></main>"'); assert.deepEqual([last().id, last().name], ['big-sale', 'Big sale']);
  s.run('import "<svg><title>Dot</title></svg><p>x</p>"'); assert.deepEqual([last().id, last().name], ['untitled', 'Untitled']);
  s.run('import "<title>T</title><p>x</p>" "Mine" as @mine'); assert.deepEqual([last().id, last().name], ['mine', 'Mine']);
  s.run('import "<title>Mine</title><p data-node=mine>x</p>"'); assert.notEqual(last().id, 'mine'); assert.equal(s.doc.screens.length, 4);
  const r = s.run('import "<title>Twin</title><p data-node=twin>x</p>"')[0]; assert.ok(r.ok, r.error?.message); assert.equal(last().id, 'twin'); assert.notEqual(last().children[0], 'twin');
  assert.equal(s.run('import "<p>x</p>" as @mine')[0].error.code, 'id-taken');
  s.run('import "<p>x</p>" as @front before @mine'); assert.equal(s.doc.screens.findIndex((x) => x.id === 'front') + 1, s.doc.screens.findIndex((x) => x.id === 'mine'));
});

test('refused whole, and the document as it was: a page that does not parse, one the kit refuses, one with nothing in it', () => {
  const s = session(), at = s.digest();
  const bad = (line) => { const r = s.run(line)[0]; assert.equal(r.ok, false, line); assert.equal(s.digest(), at); return r.error; };
  assert.match(bad(`import ${quoted('<p>a</p>\n<div><b>u</div>')}`).message, /line 2: /);
  assert.equal(bad('import "<ui-button variant=loud>x</ui-button>"').code, 'invalid');
  assert.match(bad('import "<script>x</script>"').message, /left out: <script> \(line 1\)/);
});

test('files: only the person\'s CLI reads one; a missing one is refused and leaves no design behind; a plan keeps nothing', async () => {
  const page = join(dir, 'my page.html'), file = join(dir, 'files.json'); writeFileSync(page, HOSTILE);
  const miss = await run([file, 'import', join(dir, 'none.html')]); assert.equal(miss.code, 1); assert.match(miss.err, /none\.html cannot be read: ENOENT/); assert.ok(!existsSync(file));
  const plan = await run([file, '--plan', `import "${page}"`]); assert.equal(plan.code, 0); assert.ok(plan.out.includes('left out: ')); assert.ok(!existsSync(file));
  const json = JSON.parse((await run([file, '--json', `import "${page}"`])).out); assert.ok(json.ok && json.results[0].left.length === 9 && !json.results[0].line.includes('<'));
  rmSync(page); const again = await run([file, 'screens']); assert.equal(again.code, 0); assert.ok(again.out.includes('@q3-plans')); assert.ok(!readFileSync(file, 'utf8').includes('alert(1)'));
  const agent = open(file, { world, caller: 'agent', surface: 'mcp' }).session, r = agent.dispatch('edit', { lines: [`import ${file}`], why: 'x' });
  assert.equal(r.error.code, 'needs'); assert.match(r.error.message, /reads no files/);
});

test('readPage: a fragment passes as it is, and its input is not written to', () => {
  const nodes = world.parse('<p class="a">x</p><!-- c -->').nodes, before = nodes.length, got = readPage(nodes);
  assert.equal(got.title, ''); assert.equal(got.nodes.length, 1); assert.deepEqual(got.nodes[0].attrs.map((a) => a.name), ['class']); assert.deepEqual(got.left, ['comment (line 1)']); assert.equal(nodes.length, before);
});
