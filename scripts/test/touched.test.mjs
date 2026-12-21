// The check of what a pull request touched (scripts/touched.mjs, D237): each kind of path maps to its names, and a path no name covers asks for the full check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { touchedFrom } from '../touched.mjs';

const names = { files: ['button', 'select', 'templates', 'beforechange', 'block-trigger'], components: ['button', 'select', 'upload'], keys: ['pattern-table', 'block-command', 'shell-app', 'block-trigger', 'block-trigger-handle'] };
const plan = (...files) => touchedFrom(files, names);

test('records, agents, GitHub and the stack scripts need the static check alone', () => assert.deepEqual(plan('docs/STATE.md', 'AGENTS.md', '.claude/skills/x/SKILL.md', '.github/workflows/check.yml', 'scripts/stack.mjs', 'scripts/test/renumber.test.mjs'), { mode: 'static', names: [], why: [] }));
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
