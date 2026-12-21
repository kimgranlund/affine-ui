// The lane gate's verdicts (scripts/lane-gate.mjs, D226, D237): each rule passes its good case and holds its planted fault.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decide, summary, AUDIT_NOTE, AUDIT_LABEL } from '../lane-gate.mjs';

const P = 'aaaaaaaaaaaa1111', R = 'bbbbbbbbbbbb2222';
const code = (over = {}) => ({
  base: 'main', body: 'Lane: standard\n\nwhat it does', labels: [], files: ['kit/components/button/button.css', 'docs/STATE.md'],
  commits: [{ sha: P, parents: ['0000'], subject: 'L-477: the button' }, { sha: R, parents: [P], subject: 'L-478: the button\'s review notes' }], ...over,
});
const held = (v, re) => assert.ok(!v.ok && v.reasons.some((r) => re.test(r)), JSON.stringify(v));

test('a standard pull request of code passes with no green record (D237: the session ran the tests of what it touched)', () => assert.deepEqual(decide(code()), { ok: true, lane: 'standard', audit: false, reasons: [] }));
test('a record-only quick pull request passes', () => assert.ok(decide(code({ body: 'Lane: quick', files: ['docs/STATE.md'], commits: [{ sha: P, parents: ['0'], subject: 'records' }] })).ok));
test('no lane line holds', () => held(decide(code({ body: 'nothing' })), /no lane/));
test('an unknown lane holds', () => held(decide(code({ body: 'Lane: fast' })), /no lane/));
test('a base other than main holds', () => held(decide(code({ base: 'loop/next' })), /not main/));
test('the deep lane merges without Kim and is marked for audit (D232)', () => {
  const v = decide(code({ body: 'Lane: deep' }));
  assert.ok(v.ok && v.audit, JSON.stringify(v));
});
test('an audit path merges without Kim and is marked for audit, in each lane and with any labels (D232)', () => {
  const files = ['.github/workflows/check.yml', '.github/rulesets/main.json', 'package.json', 'package-lock.json', 'packages/kit/package.json', 'scripts/stack.mjs', 'scripts/renumber.mjs', 'scripts/gate.mjs', 'scripts/check.mjs', 'scripts/lane-gate.mjs', 'scripts/touched.mjs', 'scripts/check/agents.mjs', 'kit/core/signals.js', 'tokens/geometry/geometry.css', 'compose/kernel.js', '.claude/settings.json'];
  for (const f of files) for (const lane of ['standard', 'deep']) for (const labels of [[], ['human-ok']]) {
    const v = decide(code({ body: `Lane: ${lane}`, labels, files: [f], commits: [{ sha: P, parents: ['0'], subject: 'x' }] }));
    assert.ok(v.ok && v.audit, `${f} ${lane} ${labels}: ${JSON.stringify(v)}`);
  }
  for (const f of files) assert.ok(decide(code({ body: 'Lane: quick', files: [f], commits: [{ sha: P, parents: ['0'], subject: 'x' }] })).audit, `${f} quick`);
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
test('a renumbered history merged back into the old branch holds (PR 39, D227)', () => {
  const twice = [
    { sha: 'a1', parents: ['0'], subject: "L-516: Facts: Fable's monthly cap" },
    { sha: 'a2', parents: ['a1'], subject: "L-518: Facts: Fable's monthly cap" },
    { sha: 'a3', parents: ['a1'], subject: 'sync: origin/main (2774efd) into x-r3; renumbered L-515 → L-516, L-516 → L-518 (D227)' },
    { sha: 'a4', parents: ['a1', 'a2'], subject: 'Merge the D227 renumbered history (x-r3) into x' },
  ];
  held(decide(code({ commits: twice })), /L-518 and L-516 are the same stack layer.*close this one/);
  assert.ok(decide(code({ commits: twice.slice(0, 1).concat([{ sha: 'a2', parents: ['a1'], subject: 'L-517: another layer' }]) })).ok, 'two layers with different titles pass');
  assert.ok(decide(code({ commits: [twice[0], { ...twice[0], sha: 'a5', parents: ['a1'] }] })).ok, 'the same number twice (a commit and its cherry-pick) is not a renumbering');
  assert.ok(decide(code({ commits: [{ sha: 'u1', parents: ['0'], subject: 'L-530: undone, back in the queue' }, { sha: 'u2', parents: ['u1'], subject: 'L-531: undone, back in the queue' }] })).ok, 'two undos share a subject by design');
  assert.ok(decide(code({ commits: twice.slice(0, 2) })).ok, 'a title used again with no sync that renumbered it is not held');
});
test('a green record under a number main tagged elsewhere holds; on the same commit it passes', () => {
  const rec = [{ sha: P, parents: ['0'], subject: 'L-477: the button' }, { sha: R, parents: [P], subject: `green-162: the full check at ${P.slice(0, 7)}, 11500 passes` }];
  held(decide(code({ commits: rec, greenTags: { 'green-162': 'eeeeeeee' } })), /already main's tag/);
  assert.ok(decide(code({ commits: rec, greenTags: { 'green-162': P } })).ok);
  assert.ok(decide(code({ commits: rec, greenTags: { 'green-161': 'eeeeeeee' } })).ok);
});
test('a merge of main into the branch passes (D237: no record to void)', () => assert.ok(decide(code({ commits: [...code().commits, { sha: 'f2f2f2f2f2f2', parents: [R, 'main1'], subject: 'Merge main' }] })).ok));
test("PR 39's real history, in its own order (newer numbers first), holds each renumbered pair once", () => {
  const subjects = [
    'L-516: Popups never cover their anchors', 'L-515: Popups never cover their anchors', 'L-513: Popups never cover their anchors',
    "L-518: Facts: Fable's monthly cap", "L-517: Facts: Fable's monthly cap", "L-516: Facts: Fable's monthly cap", "L-515: Facts: Fable's monthly cap",
    'sync: origin/main (3298fab) into x; renumbered L-500 → L-513, L-501 → L-514, L-502 → L-515, L-503 → L-516, D234 → D236, green-176 → green-181 (D227)',
    'sync: origin/main (2774efd) into x-r2; renumbered L-513 → L-515, L-514 → L-516, L-515 → L-517, L-516 → L-518, green-181 → green-182 (D227)',
    'sync: origin/main (8def0a9) into x-r3; renumbered L-515 → L-516, L-516 → L-517, L-517 → L-518, L-518 → L-519 (D227)',
  ];
  const v = decide(code({ commits: subjects.map((subject, i) => ({ sha: `c${i}`, parents: [i ? `c${i - 1}` : '0'], subject })) }));
  held(v, /L-515 and L-516 are the same stack layer \("Popups/);
  held(v, /L-517 and L-518 are the same stack layer \("Facts/);
  assert.equal(v.reasons.filter((r) => /same stack layer/.test(r)).length, new Set(v.reasons).size, 'no pair said twice');
  assert.ok(!decide(code({ commits: [{ sha: 'n1', parents: ['0'], subject: 'L-500: a' }, { sha: 'n2', parents: ['n1'], subject: 'L-51: a' }, { sha: 'n3', parents: ['n2'], subject: 'sync: x; renumbered L-500 → L-513 (D227)' }] })).reasons.length, 'a prefix of a number is not that number');
});
test('a renumbered title that names another stack layer is still seen twice; a superseded record is never a taken number', () => {
  const v = decide(code({ commits: [
    { sha: 'r1', parents: ['0'], subject: 'L-514: Review fixes, L-513: x' },
    { sha: 'r2', parents: ['r1'], subject: 'sync: origin/main (aaa) into x-r2; renumbered L-513 → L-515, L-514 → L-516 (D227)' },
    { sha: 'r3', parents: ['r2'], subject: 'L-516: Review fixes, L-515: x' },
  ] }));
  held(v, /L-516 and L-514 are the same stack layer/);
  assert.ok(decide(code({ commits: [{ sha: P, parents: ['0'], subject: 'green-190 (superseded by sync, D227): the full check at 43252a45' }], greenTags: { 'green-190': 'eeeeeeee' } })).ok);
});
