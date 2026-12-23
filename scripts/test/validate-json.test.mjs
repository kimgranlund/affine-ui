// scripts/validate.mjs --json, run as a command: the repo's and the package's (dist/packages/catalog, built first).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { at, root } from '../fs.mjs';

const PACKED = at('dist/packages/catalog/bin/validate.mjs');
const run = (file, args, input = '') => { const r = spawnSync(process.execPath, [file, ...args], { cwd: root, input, encoding: 'utf8' }); return { status: r.status, data: JSON.parse(r.stdout), stderr: r.stderr }; };

for (const [what, bin] of [['the repo', at('scripts/validate.mjs')], ['the package', PACKED]]) {
  test(`${what}: findings are data, with their line, tag, rule and fixes, and the exit code of the sentences`, () => {
    const bad = run(bin, ['--fragment', '--json', '-'], '<ui-button variant="loud">Save</ui-button>\n\n<ui-button><ui-icon name="plus"></ui-icon></ui-button>\n<ui-nope></ui-nope>');
    assert.equal(bad.status, 1); assert.equal(bad.stderr, '');
    assert.deepEqual(Object.keys(bad.data), ['ok', 'file', 'fragment', 'catalog', 'errors', 'advice']);
    assert.deepEqual([bad.data.ok, bad.data.file, bad.data.fragment], [false, '-', true]);
    assert.deepEqual(bad.data.errors.map((e) => [e.id, e.tag, e.line]), [['enum-value', 'ui-button', 1], ['icon-only-needs-name', 'ui-button', 3], ['unknown-tag', 'ui-nope', 4]]);
    const [loud, icon] = bad.data.errors;
    assert.match(loud.message, /^variant="loud" is not one of default, primary/); assert.equal(loud.at, 'line 1 <ui-button>');
    assert.ok(icon.fixes.length && icon.fixes.every((f) => f.title && f.fix.includes('aria-label')), JSON.stringify(icon.fixes));
    assert.deepEqual(bad.data.errors[2].fixes, []);
  });
  test(`${what}: markup that passes is ok, advice alone keeps it so, and a parse error has a line`, () => {
    const good = run(bin, ['--json', '--fragment', '-'], '<ui-button>Save</ui-button>');
    assert.deepEqual([good.status, good.data.ok, good.data.errors, good.data.advice], [0, true, [], []]);
    const advice = run(bin, ['--json', '--fragment', '-'], '<div>\n<i data-part="x"></i></div>');
    assert.deepEqual([advice.status, advice.data.ok, advice.data.advice.map((a) => [a.id, a.line])], [0, true, [['stray-part', 2]]]);
    const open = run(bin, ['--json', '--fragment', '-'], '\n<div>');
    assert.deepEqual([open.status, open.data.errors.map((e) => [e.id, e.line])], [1, [['parse', 2]]]);
  });
  test(`${what}: what could not run is JSON too, exit 2`, () => {
    for (const [args, why] of [[['--json'], /^usage: /], [['--json', '--nope', '-'], /^unknown flag --nope; usage: /], [['--json', 'no/such/file.html'], /^cannot read no\/such\/file\.html: /]]) {
      const r = run(bin, args);
      assert.equal(r.status, 2); assert.deepEqual(Object.keys(r.data), ['ok', 'failed']); assert.equal(r.data.ok, false); assert.match(r.data.failed, why);
    }
  });
}
test('the package with no catalog beside it says so as JSON', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'affine-json-'));
  try {
    await mkdir(join(dir, 'bin')); await cp(PACKED, join(dir, 'bin/validate.mjs'));
    const r = run(join(dir, 'bin/validate.mjs'), ['--json', '-'], '<p>x</p>');
    assert.equal(r.status, 2); assert.match(r.data.failed, /catalog\.json is missing beside bin\//);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test('a long result is whole through a pipe', () => {
  const r = run(PACKED, ['--fragment', '--json', '-'], '<ui-nope></ui-nope>\n'.repeat(3000));
  assert.deepEqual([r.status, r.data.errors.length, r.data.errors.at(-1).line], [1, 3000, 3000]);
});
