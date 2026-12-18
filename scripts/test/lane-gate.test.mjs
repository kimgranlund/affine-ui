// The lane gate's verdicts (scripts/lane-gate.mjs, D226): each rule passes its good case and holds its planted fault.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decide, summary, AUDIT_NOTE, AUDIT_LABEL } from '../lane-gate.mjs';

const P = 'aaaaaaaaaaaa1111', R = 'bbbbbbbbbbbb2222';
const code = (over = {}) => ({
  base: 'main', body: 'Lane: standard\n\nwhat it does', labels: [], files: ['kit/components/button/button.css', 'docs/STATE.md'],
  commits: [
    { sha: P, parents: ['0000'], subject: 'L-477: the button', files: ['kit/components/button/button.css'] },
    { sha: R, parents: [P], subject: `green-162: the full check at ${P.slice(0, 7)}, 11500 passes`, files: ['docs/loops/stack/queue.json'] },
  ],
  greenTags: { 'green-161': 'cccc' }, ...over,
});
const held = (v, re) => assert.ok(!v.ok && v.reasons.some((r) => re.test(r)), JSON.stringify(v));

test('a standard pull request ending in its green record passes', () => assert.deepEqual(decide(code()), { ok: true, lane: 'standard', audit: false, reasons: [] }));
test('a record-only quick pull request needs no batch', () => assert.ok(decide(code({ body: 'Lane: quick', files: ['docs/STATE.md'], commits: [{ sha: P, parents: ['0'], subject: 'records', files: ['docs/STATE.md'] }] })).ok));
test('no lane line holds', () => held(decide(code({ body: 'nothing' })), /no lane/));
test('an unknown lane holds', () => held(decide(code({ body: 'Lane: fast' })), /no lane/));
test('a base other than main holds', () => held(decide(code({ base: 'loop/next' })), /not main/));
test('the deep lane merges without Kim and is marked for audit (D232)', () => {
  const v = decide(code({ body: 'Lane: deep' }));
  assert.ok(v.ok && v.audit, JSON.stringify(v));
});
test('an audit path merges without Kim and is marked for audit, in each lane and with any labels (D232)', () => {
  const files = ['.github/workflows/check.yml', '.github/rulesets/main.json', 'package.json', 'package-lock.json', 'packages/kit/package.json', 'scripts/stack.mjs', 'scripts/renumber.mjs', 'scripts/gate.mjs', 'scripts/check.mjs', 'scripts/lane-gate.mjs', 'scripts/check/agents.mjs', 'kit/core/signals.js', 'tokens/geometry/geometry.css', 'compose/kernel.js', '.claude/settings.json'];
  for (const f of files) for (const lane of ['standard', 'deep']) for (const labels of [[], ['human-ok']]) {
    const v = decide(code({ body: `Lane: ${lane}`, labels, files: [f], commits: [{ sha: P, parents: ['0'], subject: 'x', files: [f] }, { sha: R, parents: [P], subject: `green-162: the full check at ${P}`, files: [] }] }));
    assert.ok(v.ok && v.audit, `${f} ${lane} ${labels}: ${JSON.stringify(v)}`);
  }
  for (const f of files) assert.ok(decide(code({ body: 'Lane: quick', files: [f], commits: [{ sha: P, parents: ['0'], subject: 'x', files: [f] }, { sha: R, parents: [P], subject: `green-162: the full check at ${P}`, files: [] }] })).audit, `${f} quick`);
});
test('the command prints the note lane.yml greps, and lane.yml labels with the label audit.yml lists', () => {
  assert.equal(summary({ lane: 'deep', audit: true }), `lane: deep, ${AUDIT_NOTE}`);
  assert.equal(summary({ lane: 'standard', audit: false }), 'lane: standard');
  const lane = readFileSync(new URL('../../.github/workflows/lane.yml', import.meta.url), 'utf8');
  const audit = readFileSync(new URL('../../.github/workflows/audit.yml', import.meta.url), 'utf8');
  assert.ok(lane.includes(`grep -q '${AUDIT_NOTE}'`), 'lane.yml greps the note');
  assert.ok(lane.includes(`labels[]=${AUDIT_LABEL}`), 'lane.yml adds the label');
  assert.ok(audit.includes(`label:${AUDIT_LABEL}`), 'audit.yml lists the label');
});
test('Markdown under an audit path is a record, not audited', () => {
  for (const f of ['.github/CONTEXT.md', '.github/pull_request_template.md', 'packages/kit/README.md', 'tokens/CONTEXT.md']) assert.ok(!decide(code({ files: [f], commits: [] })).audit, f);
});
test('a compose test, or a file deeper in compose/, is not an audit path', () => {
  for (const f of ['compose/test/ops.test.mjs', 'compose/doors/mcp.js', 'scripts/gates.mjs', 'packaged.json']) assert.ok(!decide(code({ files: [f] })).audit, f);
});
test('a quick lane of more than three files holds', () => held(decide(code({ body: 'Lane: quick', files: ['docs/a.md', 'docs/b.md', 'docs/c.md', 'docs/d.md'], commits: [] })), /at most three/));
test('code with no green record holds', () => held(decide(code({ commits: [code().commits[0]] })), /no green batch/));
test('a record that is not on the commit it names holds', () => held(decide(code({ commits: [code().commits[0], { ...code().commits[1], parents: ['dddddddd'] }] })), /sits on/));
test('a green number main already has on another commit holds', () => held(decide(code({ greenTags: { 'green-162': 'eeeeeeee' } })), /already main's tag/));
test('the same green number on the same commit passes', () => assert.ok(decide(code({ greenTags: { 'green-162': P } })).ok));
test('code after the record holds; a record after it passes', () => {
  held(decide(code({ commits: [...code().commits, { sha: 'f1f1f1f1f1f1', parents: [R], subject: 'fix', files: ['kit/a.js'] }] })), /after green-162, which did not check it/);
  assert.ok(decide(code({ commits: [...code().commits, { sha: 'f1f1f1f1f1f1', parents: [R], subject: 'records', files: ['docs/STATE.md'] }] })).ok);
});
test('a merge after the record holds', () => held(decide(code({ commits: [...code().commits, { sha: 'f2f2f2f2f2f2', parents: [R, 'main1'], subject: 'Merge main', files: [] }] })), /merge after green-162/));
