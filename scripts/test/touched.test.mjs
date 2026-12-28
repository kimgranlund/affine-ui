// The check of what a pull request touched (scripts/touched.mjs, D237): each kind of path maps to its names, and a path no name covers asks for the full check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { touchedFrom } from '../touched.mjs';

const names = { files: ['button', 'select', 'templates', 'beforechange', 'block-trigger'], components: ['button', 'select', 'upload'], keys: ['pattern-table', 'block-command', 'shell-app', 'block-trigger', 'block-trigger-handle'] };
const plan = (...files) => touchedFrom(files, names);

test('records, agents, GitHub and the stack scripts need the static check alone', () => assert.deepEqual(plan('docs/STATE.md', 'AGENTS.md', '.claude/skills/x/SKILL.md', '.github/workflows/check.yml', 'scripts/stack.mjs', 'scripts/test/renumber.test.mjs'), { mode: 'static', names: [], why: [] }));
test("the public chat's server needs the static check alone, which runs its tests; the model route it starts from, which serve.mjs imports, asks for the full check", () => {
  assert.deepEqual(plan('scripts/proxy/worker.mjs', 'scripts/proxy/entry.mjs', 'scripts/proxy/wrangler.toml', 'scripts/test/proxy.test.mjs'), { mode: 'static', names: [], why: [] });
  assert.deepEqual(plan('scripts/proxy/worker.mjs', 'scripts/model-route.mjs').why, ['scripts/model-route.mjs']);
});
test("a component's files run it and its own test file; a manifest adds the site", () => {
  assert.deepEqual(plan('kit/components/button/button.css', 'kit/components/upload/upload.js').names, ['button', 'upload']);
  assert.deepEqual(plan('kit/components/upload/upload.manifest.ts').names, ['site', 'upload']);
});
test('a test file, a pattern, a block, a shell, the demo and the site each map to their name', () => {
  assert.deepEqual(plan('kit/test/templates.test.js', 'kit/patterns/table/table.css', 'kit/blocks/command/command.js', 'kit/shells/app/app.css', 'demo/demo.html', 'site/news.mjs', 'docs/registry.ts'), { mode: 'only', names: ['block-command', 'pages', 'pattern-table', 'shell-app', 'site', 'templates'], why: [] });
});
test('a fixture runs the test that reads it: beforechange its test file, preupgrade its component, trigger.html the trigger block', () => {
  assert.deepEqual(plan('kit/test/beforechange/select.js').names, ['beforechange']);
  assert.deepEqual(plan('kit/test/preupgrade/button.js').names, ['button']);
  assert.deepEqual(plan('kit/test/trigger.html').names, ['block-trigger']);
});
test("a block's private component runs its own name and its owner's", () => assert.deepEqual(plan('kit/blocks/trigger/components/handle/handle.css').names, ['block-trigger', 'block-trigger-handle']));
test('a path no name covers asks for the full check, and says which', () => {
  for (const f of ['kit/core/popup.js', 'tokens/geometry/geometry.css', 'kit/components/shared.js', 'kit/components/registry.ts', 'kit/manifest.ts', 'kit/test/suite.js', 'kit/test/parse.html', 'scripts/check/browser.mjs', 'scripts/check.mjs', 'scripts/validate.mjs', 'scripts/build/site.mjs', 'package.json', 'kit/components/gone/gone.js', 'compose/kernel.js']) {
    const v = plan('kit/components/button/button.css', f);
    assert.deepEqual([v.mode, v.why], ['full', [f]], f);
  }
});
// Each script's direct importers, as `importersOf()` reads them: a shared module stands for every script that imports it, directly or through another (D243).
const importers = {
  'kit/core/roving.js': ['kit/components/select/select.js', 'kit/core/popup.js'],
  'kit/core/popup.js': ['kit/patterns/table/table.js', 'kit/test/harness.js'],
  'kit/test/harness.js': ['kit/test/button.test.js'],
  'kit/core/lonely.js': ['kit/test/harness.js'],
  'kit/core/solo.js': ['kit/components/button/button.js'],
};
test('a shared module maps to its importers, transitively; the harness is not walked through, and a module no importer maps asks for the full check', () => {
  assert.deepEqual(touchedFrom(['kit/core/solo.js'], names, importers), { mode: 'only', names: ['button'], why: [] });
  assert.deepEqual(touchedFrom(['kit/core/popup.js'], names, importers), { mode: 'only', names: ['pattern-table'], why: [] });
  assert.deepEqual(touchedFrom(['kit/core/roving.js'], names, importers).names, ['pattern-table', 'select'], 'select directly, the table through popup.js');
  for (const f of ['kit/core/lonely.js', 'kit/core/unread.js', 'kit/test/harness.js', 'tokens/geometry/geometry.css']) assert.deepEqual(touchedFrom([f], names, importers), { mode: 'full', names: [], why: [f] }, f);
  assert.deepEqual(touchedFrom(['kit/core/popup.js'], names).why, ['kit/core/popup.js'], 'without the graph, the old rule');
});
test('importersOf reads imports by parsing: a commented-out one is none; relative, root-relative, package and literal import() specifiers each resolve', async () => {
  const { importersOf } = await import('../touched.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'affine-importers-'));
  try {
    const put = (f, text) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); };
    put('kit/core/a.js', 'export const a = 1;\n');
    put('kit/core/b.js', "export { a } from './a.js';\n");
    put('kit/components/x/x.js', "import { a } from '../../core/a.js';\n// import '../../core/c.js';\n/* import('../../core/c.js') */\nconst s = \"import '../../core/c.js'\";\nexport const x = () => import('../../core/b.js');\n");
    put('site/s.js', "import { a } from '@affine-ui/kit/core/a.js';\nimport '/kit/core/b.js';\n");
    spawnSync('git', ['init', '-q'], { cwd: dir });
    const g = await importersOf(dir);
    if (!g) return; // esbuild is not installed: the static check says so
    assert.deepEqual(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, [...v].sort()]).sort()), { 'kit/core/a.js': ['kit/components/x/x.js', 'kit/core/b.js', 'site/s.js'], 'kit/core/b.js': ['kit/components/x/x.js', 'site/s.js'] });
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
