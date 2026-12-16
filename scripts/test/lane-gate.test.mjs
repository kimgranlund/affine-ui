// The lane gate's verdicts (scripts/lane-gate.mjs, D226): each rule passes its good case and holds its planted fault.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../lane-gate.mjs';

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

test('a standard pull request ending in its green record passes', () => assert.deepEqual(decide(code()), { ok: true, lane: 'standard', human: false, reasons: [] }));
test('a record-only quick pull request needs no batch', () => assert.ok(decide(code({ body: 'Lane: quick', files: ['docs/STATE.md'], commits: [{ sha: P, parents: ['0'], subject: 'records', files: ['docs/STATE.md'] }] })).ok));
test('no lane line holds', () => held(decide(code({ body: 'nothing' })), /no lane/));
test('an unknown lane holds', () => held(decide(code({ body: 'Lane: fast' })), /no lane/));
test('a base other than main holds', () => held(decide(code({ base: 'loop/next' })), /not main/));
test('the deep lane waits on Kim, and human-ok lets it go', () => {
  held(decide(code({ body: 'Lane: deep' })), /waiting on Kim \(the deep lane/);
  assert.ok(decide(code({ body: 'Lane: deep', labels: ['human-ok'] })).ok);
});
test('a human path waits on Kim whatever the lane', () => {
  for (const f of ['.github/workflows/check.yml', 'package.json', 'scripts/stack.mjs', 'scripts/check/agents.mjs', 'kit/core/signals.js', 'tokens/geometry/geometry.css', 'compose/kernel.js', '.claude/settings.json']) {
    const v = decide(code({ files: [f], commits: [{ sha: P, parents: ['0'], subject: 'x', files: [f] }, { sha: R, parents: [P], subject: `green-162: the full check at ${P}`, files: [] }] }));
    assert.ok(v.human, f); held(v, /waiting on Kim/);
  }
});
test('compose tests and docs are not human paths', () => assert.ok(!decide(code({ files: ['compose/test/ops.test.mjs'] })).human));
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
