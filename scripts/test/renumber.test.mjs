// Renumber on sync (D227): the pure rules of scripts/renumber.mjs, each fault planted, and `node scripts/stack.mjs sync` end to end in a throwaway repo of two branches that took the same numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, realpathSync, readdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renumberMap, mapText, mapQueue, mergeQueues, joinAdditions, decisionIds, greenIds, layerNumbers, isRecord } from '../renumber.mjs';

const scripts = join(dirname(fileURLToPath(import.meta.url)), '..');

test('own numbers all past main\'s highest are kept, gaps and all', () => assert.equal(renumberMap([6, 8], [1, 2, 4]).size, 0));
// Id-shaped fixtures stay below the base's counters when it was written: a sync rewrites the branch's own files, this one too.
test('own numbers that main took move, in order, past main\'s highest', () => assert.deepEqual([...renumberMap([3, 4], [1, 2, 3, 4, 5])], [[3, 6], [4, 7]]));
test('an own number below main\'s highest moves though main never used it', () => assert.deepEqual([...renumberMap([3, 9], [1, 2, 7])], [[3, 8], [9, 9]].filter(([a, b]) => a !== b)));
test('no own numbers, no map', () => assert.equal(renumberMap([], [1, 2]).size, 0));

const maps = { L: new Map([[97, 101], [98, 102]]), D: new Map([[33, 36]]), green: new Map([[71, 73]]) };
test('a text\'s own ids are replaced in one pass, never twice', () => {
  const m = { L: new Map([[97, 98], [98, 99]]), D: new Map(), green: new Map() };
  assert.equal(mapText('L-097 then L-098', m), 'L-098 then L-099');
});
test('each kind is replaced where it stands as a word: a folder, a tag, a row', () => {
  assert.equal(mapText('docs/loops/stack/L-097-renumber/ and .green/green-71/ and | D33 | and D33\'s and (L-098)', maps), 'docs/loops/stack/L-101-renumber/ and .green/green-73/ and | D36 | and D36\'s and (L-102)');
});
test('an id inside a longer word or number is left alone', () => {
  for (const s of ['#D33AA', 'L-0970', 'XL-097', 'D330', 'agreen-71', 'green-1710', 'ID33']) assert.equal(mapText(s, maps), s, s);
});
test('a number not in the map is left alone', () => assert.equal(mapText('L-096 D32 green-70', maps), 'L-096 D32 green-70'));

const layer = (id, over = {}) => ({ id, slug: id.toLowerCase(), title: id, files: [], after: [], state: 'done', ...over });
test('a queue is mapped: ids, after, green marks, the counters and the commits', () => {
  const q = { next: 99, green: 71, layers: [layer('L-096', { green: 'green-70' }), layer('L-097', { commit: 'aaaaaaa', green: 'green-71' }), layer('L-098', { after: ['L-097'], commit: 'bbbbbbb' })] };
  const out = JSON.parse(mapQueue(JSON.stringify(q, null, 2) + '\n', maps, new Map([['aaaaaaa0000', 'ccccccc1111']])));
  assert.deepEqual(out.layers.map((l) => l.id), ['L-096', 'L-101', 'L-102']);
  assert.equal(out.next, 103); assert.equal(out.green, 73);
  assert.deepEqual(out.layers[2].after, ['L-101']); assert.equal(out.layers[1].green, 'green-73'); assert.equal(out.layers[0].green, 'green-70');
  assert.equal(out.layers[1].commit, 'ccccccc', 'a commit the rewrite moved is named by its new hash, as short');
  assert.equal(out.layers[2].commit, 'bbbbbbb', 'a commit the rewrite did not see is kept');
  const gone = JSON.parse(mapQueue(JSON.stringify(q), maps, new Map(), new Set([73])));
  assert.equal(gone.layers[1].green, undefined, 'a superseded record\'s mark is dropped'); assert.equal(gone.layers[0].green, 'green-70', 'another is kept');
});
test('a queue with nothing to map keeps its counters', () => {
  const q = { next: 98, green: 70, layers: [layer('L-097')] };
  assert.deepEqual(JSON.parse(mapQueue(JSON.stringify(q), { L: new Map(), D: new Map(), green: new Map() }, new Map())), q);
});

test('queues merge: main\'s layers, then the branch\'s own; counters and counts the highest', () => {
  const base = { next: 97, green: 70, layers: [layer('L-096')] };
  const theirs = { next: 99, green: 72, greenPlatform: 'linux', greenCounts: { total: 5, linux: { total: 10, chromium: 4 } }, layers: [layer('L-096'), layer('L-097'), layer('L-098')] };
  const ours = { next: 101, green: 73, greenPlatform: 'linux', greenCounts: { total: 6, linux: { total: 9, chromium: 5 } }, layers: [layer('L-096'), layer('L-099'), layer('L-100')] };
  const { queue, conflicts } = mergeQueues(base, ours, theirs);
  assert.deepEqual(queue.layers.map((l) => l.id), ['L-096', 'L-097', 'L-098', 'L-099', 'L-100']);
  assert.equal(queue.next, 101); assert.equal(queue.green, 73); assert.deepEqual(conflicts, []);
  assert.deepEqual(queue.greenCounts, { total: 6, linux: { total: 10, chromium: 5 } });
});
test('the stored counts merge three ways: a side that kept the base\'s takes the other\'s, so a count main lowered on purpose stays lowered', () => {
  const q = (n, counts) => ({ next: 1, green: n, layers: [], greenCounts: counts });
  assert.deepEqual(mergeQueues(q(1, { total: 100 }), q(1, { total: 100 }), q(2, { total: 90 })).queue.greenCounts, { total: 90 });
  assert.deepEqual(mergeQueues(q(1, { total: 100 }), q(3, { total: 80 }), q(2, { total: 100 })).queue.greenCounts, { total: 80 });
});
test('a base-era layer is merged three ways: the side that changed it wins, main when both did', () => {
  const base = { next: 3, green: 0, layers: [layer('L-001'), layer('L-002'), layer('L-003')] };
  const ours = { next: 3, green: 0, layers: [layer('L-001', { green: 'green-1' }), layer('L-002'), layer('L-003', { note: 'ours' })] };
  const theirs = { next: 3, green: 0, layers: [layer('L-001'), layer('L-002', { note: 'main' }), layer('L-003', { note: 'main' })] };
  const { queue, conflicts } = mergeQueues(base, ours, theirs);
  assert.equal(queue.layers[0].green, 'green-1'); assert.equal(queue.layers[1].note, 'main'); assert.equal(queue.layers[2].note, 'main');
  assert.deepEqual(conflicts, ['L-003']);
});
test('an own layer whose id main holds is refused, not dropped', () => {
  const base = { next: 1, green: 0, layers: [] };
  assert.throws(() => mergeQueues(base, { ...base, layers: [layer('L-001')] }, { ...base, layers: [layer('L-001')] }), /L-001/);
});

const conflict = (ours, base, theirs) => `a\n<<<<<<< ours\n${ours}||||||| base\n${base}=======\n${theirs}>>>>>>> theirs\nz\n`;
test('a conflict that only adds lines on both sides is joined, main\'s first', () => assert.equal(joinAdditions(conflict('| D36 |\n', '', '| D33 |\n| D34 |\n')), 'a\n| D33 |\n| D34 |\n| D36 |\nz\n'));
test('a conflict that edits a line is left for a person', () => assert.equal(joinAdditions(conflict('x2\n', 'x\n', 'x3\n')), null));
test('a file without a conflict is returned as it is', () => assert.equal(joinAdditions('a\nb\n'), 'a\nb\n'));

test('the ids are read where they are defined', () => {
  assert.deepEqual(decisionIds('| D1 | a |\n| D22 | b |\nsee D9\n'), [1, 22]);
  assert.deepEqual(greenIds(['green-3: the full check at abcdef0, 1 passes', 'L-004: green-9 talk', 'green-x']), [3]);
  assert.deepEqual(layerNumbers({ layers: [layer('L-002'), layer('L-010')] }), [2, 10]);
  assert.ok(isRecord('green-12: the full check at 0123abc, 5 passes') && !isRecord('L-012: green-12: the full check at 0123abc'));
});

// End to end: main and a branch both took L-003, D2 and green-1 after the base; the branch syncs.
const repoWith = ({ mainBatch = true } = {}) => {
  const repo = realpathSync(mkdtempSync(join(tmpdir(), 'affine-sync-')));
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_') && k !== 'CLAUDE_CODE_REMOTE')), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.com', STACK_ROOT: repo };
  const sh = (c, args) => spawnSync(c, args, { cwd: repo, encoding: 'utf8', env });
  const git = (...a) => { const r = sh('git', a); if (r.status) throw new Error(`git ${a.join(' ')}: ${r.stderr}`); return r.stdout.trim(); };
  const put = (p, text) => { mkdirSync(dirname(join(repo, p)), { recursive: true }); writeFileSync(join(repo, p), text); };
  const get = (p) => readFileSync(join(repo, p), 'utf8');
  const stack = (...a) => sh('node', [join(scripts, 'stack.mjs'), ...a]);
  const queue = (q) => put('docs/loops/stack/queue.json', JSON.stringify(q, null, 2) + '\n');
  const commit = (m) => { git('add', '-A'); git('commit', '-qm', m); return git('rev-parse', 'HEAD'); };
  put('scripts/state-digest.mjs', readFileSync(join(scripts, 'state-digest.mjs'), 'utf8'));
  put('package.json', '{"version":"1.0.0"}\n'); put('.gitignore', '.claude/worktrees/\nnode_modules/\n.green/\n');
  put('docs/STATE.md', '# S\n\n## Open decisions (r)\n\n- none\n\n## Known gaps\n\n### Tracked (t)\n\n- a\n');
  put('docs/decisions.md', '# D\n\n| Id | What |\n|---|---|\n| D1 | first |\n');
  put('code.txt', 'one\ntwo\nthree\n'); put('future.txt', 'L-003 is planned\n');
  const l1 = layer('L-001', { files: ['code.txt'] }), l2 = layer('L-002', { files: ['code.txt'] });
  queue({ next: 3, green: 0, layers: [l1, l2] }); put('docs/loops/stack/L-001-l-001/log.md', '| x | added |\n'); put('docs/loops/stack/L-002-l-002/log.md', '| x | added |\n');
  sh('node', ['scripts/state-digest.mjs']); git('init', '-q', '-b', 'main'); commit('base');
  // main: L-003, D2, green-1
  put('main.txt', 'L-003 is main\'s\n'); put('docs/decisions.md', `${get('docs/decisions.md')}| D2 | main's |\n`);
  put('docs/loops/stack/L-003-main/log.md', '| x | main\'s L-003 |\n'); queue({ next: 4, green: 0, layers: [l1, l2, layer('L-003', { slug: 'main', files: ['main.txt'] })] });
  const m3 = commit('L-003: main\'s');
  if (mainBatch) { queue({ next: 4, green: 1, layers: [l1, l2, layer('L-003', { slug: 'main', files: ['main.txt'], green: 'green-1' })] }); commit(`green-1: the full check at ${m3.slice(0, 7)}, 9 passes`); }
  // the branch, from the base: its own L-003 (code, its folder, D2), green-1
  git('checkout', '-q', '-b', 'claude/x', mainBatch ? 'HEAD~2' : 'HEAD~1');
  put('code.txt', 'one\ntwo\nthree\nL-003 and D2 wrote this\n'); put('docs/decisions.md', `${get('docs/decisions.md')}| D2 | the branch's, after D1 |\n`);
  put('docs/loops/stack/L-003-own/brief.md', '# L-003: own\n\nSee D2.\n'); queue({ next: 4, green: 0, layers: [l1, l2, layer('L-003', { slug: 'own', files: ['code.txt'] })] });
  const b3 = commit('L-003: own, by D2');
  queue({ next: 4, green: 1, layers: [l1, l2, layer('L-003', { slug: 'own', files: ['code.txt'], commit: b3.slice(0, 7), green: 'green-1' })] }); put('docs/loops/stack/L-003-own/log.md', '| x | in green-1 |\n');
  commit(`green-1: the full check at ${b3.slice(0, 7)}, 9 passes`);
  git('tag', 'green-1', b3); mkdirSync(join(repo, '.green/green-1'), { recursive: true });
  put('docs/loops/stack/L-003-own/shots/a.png', 'ignored\n'); put('.gitignore', `${get('.gitignore')}docs/loops/**/shots/\n`); commit('ignore shots');
  return { repo, git, put, get, stack, sh };
};

test('sync renumbers the branch\'s own layer, decision and record past main\'s, and merges main in', () => {
  const { repo, git, get, put, stack } = repoWith();
  try {
    const old = git('rev-parse', 'HEAD'), when = git('log', '-1', '--format=%an %ae %aI %cI', 'HEAD~2');
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /L-003 → L-004/); assert.match(r.stdout, /D2 → D3/); assert.match(r.stdout, /green-1 → green-2/); assert.match(r.stdout, new RegExp(old.slice(0, 7)));
    const q = JSON.parse(get('docs/loops/stack/queue.json'));
    assert.deepEqual(q.layers.map((l) => `${l.id}-${l.slug}`), ['L-001-l-001', 'L-002-l-002', 'L-003-main', 'L-004-own']);
    assert.equal(q.next, 5); assert.equal(q.green, 2); assert.equal(q.layers[3].green, undefined, 'a superseded record marks nothing: the next batch marks it');
    assert.ok(existsSync(join(repo, 'docs/loops/stack/L-004-own/brief.md')) && !existsSync(join(repo, 'docs/loops/stack/L-003-own')), 'the own layer\'s folder moves with its number');
    assert.ok(existsSync(join(repo, 'docs/loops/stack/L-003-main/log.md')), 'main\'s folder stays');
    assert.equal(get('docs/loops/stack/L-004-own/brief.md'), '# L-004: own\n\nSee D3.\n');
    assert.match(get('docs/loops/stack/L-004-own/log.md'), /in green-2/);
    assert.equal(get('code.txt'), 'one\ntwo\nthree\nL-004 and D3 wrote this\n');
    assert.equal(get('main.txt'), 'L-003 is main\'s\n', 'main\'s text keeps main\'s numbers');
    assert.match(get('docs/decisions.md'), /\| D1 \| first \|\n\| D2 \| main's \|\n\| D3 \| the branch's, after D1 \|\n$/);
    const subjects = git('log', '--format=%s', 'main..HEAD').split('\n');
    assert.match(subjects[0], /^sync: main/); assert.ok(!subjects.some((s) => /^L-003|^green-1:/.test(s)), subjects.join(' | '));
    const record = git('log', '--format=%H %P %s', '--grep=^green-2 (superseded by sync, D227): the full check at ', 'HEAD').split(' ');
    assert.ok(record[1], 'the record is renumbered and superseded: no workflow tags a tree no check ran on');
    assert.ok(!git('log', '--format=%s', 'main..HEAD').split('\n').some((s) => /^green-\d+: the full check/.test(s)), 'no record is left for the green-tag workflow');
    assert.match(git('log', '-1', '--format=%s', record[1]), /^L-004: own, by D3$/);
    assert.equal(git('log', '-1', '--format=%an %ae %aI %cI', record[1]), when, 'the rewrite keeps the author and both dates');
    assert.equal(get('future.txt'), 'L-003 is planned\n', 'a file the branch never changed is not mapped, though it names an own id');
    assert.ok(existsSync(join(repo, 'docs/loops/stack/L-004-own/shots/a.png')) && !existsSync(join(repo, 'docs/loops/stack/L-003-own')), 'ignored files follow their folder');
    assert.ok(!git('log', '-1', '--format=%B', 'HEAD').includes('# Conflicts'), 'the merge message is ours, with its trailer last');
    assert.match(git('log', '-1', '--format=%B', 'HEAD').trim(), /Co-Authored-By: [^\n]+$/);
    assert.equal(git('rev-parse', 'HEAD^2'), git('rev-parse', 'main'), 'main is merged in');
    assert.equal(git('status', '--porcelain'), '', 'the tree is clean after');
    assert.equal(git('tag', '--list', 'green-*'), '', 'the superseded record\'s local tag is deleted, never moved to a tree no check ran on');
    assert.ok(existsSync(join(repo, '.green/green-2')) && !existsSync(join(repo, '.green/green-1')), 'the kept batch moves with its number');
    assert.match(get('docs/STATE.digest.md'), /green-2/, 'the digest is written again from the merged queue');
    const again = stack('sync', 'main'); assert.equal(again.status, 0, again.stderr); assert.match(again.stdout, /already holds main/);
    // main then takes green-2, the number the superseded record burned: a second sync moves the branch's past it, and leaves the first sync's message as it was.
    git('checkout', '-q', 'main'); put('docs/loops/stack/queue.json', JSON.stringify({ ...JSON.parse(get('docs/loops/stack/queue.json')), green: 2 }, null, 2) + '\n'); git('commit', '-qam', `green-2: the full check at ${git('rev-parse', '--short=7', 'HEAD')}, 9 passes`); git('checkout', '-q', 'claude/x');
    const first = git('log', '-1', '--format=%s', 'HEAD');
    const second = stack('sync', 'main'); assert.equal(second.status, 0, second.stdout + second.stderr); assert.match(second.stdout, /green-2 → green-3/);
    assert.match(get('docs/loops/stack/L-004-own/log.md'), /in green-3/);
    assert.ok(git('log', '--format=%s', 'main..HEAD').split('\n').includes(first), 'a sync\'s own message is not renumbered again');
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('sync refuses a dirty tree, an active stack layer and main itself', () => {
  const { repo, git, put, stack } = repoWith();
  try {
    put('code.txt', 'dirty\n'); assert.match(stack('sync', 'main').stderr, /uncommitted/); git('checkout', '-q', '--', 'code.txt');
    const q = JSON.parse(readFileSync(join(repo, 'docs/loops/stack/queue.json'), 'utf8')); q.layers[2].state = 'active'; put('docs/loops/stack/queue.json', JSON.stringify(q, null, 2) + '\n'); git('commit', '-qam', 'active');
    assert.match(stack('sync', 'main').stderr, /L-003 is active/); git('reset', '-q', '--hard', 'HEAD~1');
    git('checkout', '-q', 'main'); assert.match(stack('sync', 'main').stderr, /on main/);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('a conflict sync cannot join stops the merge, names its file and keeps the renumbered branch', () => {
  const { repo, git, put, get, stack } = repoWith();
  try {
    git('checkout', '-q', 'main'); put('code.txt', 'one\nTWO\nthree\n'); git('commit', '-qam', 'main edits two'); git('checkout', '-q', 'claude/x');
    put('code.txt', 'one\nzwei\nthree\nL-003 and D2 wrote this\n'); git('commit', '-qam', 'the branch edits two');
    const r = stack('sync', 'main'); assert.equal(r.status, 1, r.stdout); assert.match(r.stderr, /code\.txt/);
    assert.ok(existsSync(join(repo, 'docs/loops/stack/L-004-own')), 'renumbered before the merge');
    assert.ok(JSON.parse(get('docs/loops/stack/queue.json')).layers.some((l) => l.id === 'L-004'), 'the queue is merged though the code is not');
    assert.ok(existsSync(join(repo, git('rev-parse', '--git-path', 'MERGE_HEAD'))), 'the merge is left for a person');
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('a chain of kept batches (green-1 to 2, green-2 to 3) moves the highest first, each to its own new number', () => {
  const { repo, git, put, stack } = repoWith();
  try {
    put('code.txt', 'one\ntwo\nthree\nL-003 and D2 wrote this\nmore\n'); git('commit', '-qam', 'L-003: more');
    git('commit', '-q', '--allow-empty', '-m', `green-2: the full check at ${git('rev-parse', '--short=7', 'HEAD')}, 9 passes`);
    put('.green/green-1/which', 'one\n'); put('.green/green-2/which', 'two\n');
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /green-1 → green-2, green-2 → green-3/);
    assert.equal(readFileSync(join(repo, '.green/green-2/which'), 'utf8'), 'one\n'); assert.equal(readFileSync(join(repo, '.green/green-3/which'), 'utf8'), 'two\n');
    assert.ok(!existsSync(join(repo, '.green/green-1')));
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('a superseded record that keeps its number still loses its local tag', () => {
  const { repo, git, stack } = repoWith({ mainBatch: false });
  try {
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.doesNotMatch(r.stdout, /green-1 →/);
    assert.equal(git('tag', '--list', 'green-*'), '');
    assert.ok(git('log', '--format=%s', 'main..HEAD').split('\n').some((s) => s.startsWith('green-1 (superseded by sync, D227)')));
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

// The findings of the code review of L-498 (L-503), each a test that failed first.
test('an id-shaped token in SVG path data or a hex colour is left alone; an id at a sentence\'s end or in a folder is not', () => {
  for (const s of ['d="M 0 0 L-097 5"', "path('M0,0 L-097,5')", 'd="M0 0 L-097-5"', 'd="M-1.5 0\n L-097.5 5"', 'fill="#D33"', 'color: #D33;']) assert.equal(mapText(s, maps), s, s);
  assert.equal(mapText('See L-097. Then L-098-renumber/ and D33.', maps), 'See L-101. Then L-102-renumber/ and D36.');
  assert.equal(mapText('from L-097 5 files, since L-098 11H, Map L-097,2', maps), 'from L-101 5 files, since L-102 11H, Map L-101,2', 'prose followed by a number is not path data');
  for (const s of ['# Mass\n\n- L-097 done', 'Mac, L-097 is next', 'MSc at L-097', 'M\n- L-097', '"Mac, L-097', '(M L-097)', 'Size M 5, L-097']) assert.equal(mapText(s, maps), s.replace('L-097', 'L-101'), `prose that opens with M is not path data: ${s}`);
});

test('a record whose checked commit the rewrite kept loses its local tag when its number moves', () => {
  const { repo, git, put, stack } = repoWith();
  try {
    git('checkout', '-q', '-b', 'claude/y', 'main~2'); put('plain.txt', 'no ids here\n'); git('add', '-A'); git('commit', '-qm', 'plain');
    const checked = git('rev-parse', 'HEAD'); git('commit', '-q', '--allow-empty', '-m', `green-1: the full check at ${checked.slice(0, 7)}, 9 passes`); git('tag', '-f', 'green-1', checked);
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /green-1 → green-2/);
    assert.equal(git('rev-parse', 'HEAD^1~1'), checked, 'the checked commit kept its hash');
    assert.equal(git('tag', '--list', 'green-*'), '', 'main owns green-1 now: the branch\'s local tag goes');
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('kept batches that move down (green-4 to 3, green-5 to 4) each reach their new number', () => {
  const { repo, git, stack } = repoWith();
  try {
    for (const n of [4, 5]) git('commit', '-q', '--allow-empty', '-m', `green-${n}: the full check at ${git('rev-parse', '--short=7', 'HEAD')}, 9 passes`);
    for (const n of [1, 4, 5]) { mkdirSync(join(repo, `.green/green-${n}`), { recursive: true }); writeFileSync(join(repo, `.green/green-${n}/which`), `${n}\n`); }
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /green-1 → green-2, green-4 → green-3, green-5 → green-4/);
    assert.deepEqual([2, 3, 4].map((n) => readFileSync(join(repo, `.green/green-${n}/which`), 'utf8')), ['1\n', '4\n', '5\n']);
    assert.ok(!existsSync(join(repo, '.green/green-1')) && !existsSync(join(repo, '.green/green-5')));
    assert.deepEqual(readdirSync(join(repo, '.green')).filter((f) => f.startsWith('.sync-')), [], 'the parking folder goes');
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('a merge commit that fails is a refusal, not a report of success', () => {
  const { repo, git, stack } = repoWith();
  try {
    const hook = join(repo, '.git/hooks/pre-commit'); writeFileSync(hook, '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    const r = stack('sync', 'main'); assert.equal(r.status, 1, r.stdout); assert.match(r.stderr, /could not be committed/); assert.doesNotMatch(r.stdout, /merged into/);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});

test('a pushed branch whose commits sync rewrote moves to a new branch, so a plain push carries it: no force push', () => {
  const { repo, git, stack, sh } = repoWith();
  const remote = realpathSync(mkdtempSync(join(tmpdir(), 'affine-remote-')));
  try {
    sh('git', ['init', '-q', '--bare', remote]); git('remote', 'add', 'origin', remote); git('push', '-q', 'origin', 'claude/x');
    const old = git('rev-parse', 'claude/x');
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /--force|-f /);
    assert.equal(git('symbolic-ref', '--short', 'HEAD'), 'claude/x-r2', 'the rewritten history is a new branch');
    assert.equal(git('rev-parse', 'claude/x'), old, 'the pushed branch is left as it was');
    assert.match(r.stdout, /git push -u origin claude\/x-r2/);
    const p = sh('git', ['push', '-q', 'origin', 'claude/x-r2']); assert.equal(p.status, 0, p.stderr);
    // origin ahead of the branch (another session pushed): refused, nothing rewritten.
    git('checkout', '-q', 'claude/x'); git('commit', '-q', '--allow-empty', '-m', 'pushed elsewhere'); git('push', '-q', 'origin', 'claude/x'); git('reset', '-q', '--hard', 'HEAD~1');
    const ahead = stack('sync', 'main'); assert.equal(ahead.status, 1, ahead.stdout); assert.match(ahead.stderr, /pull them first/); assert.equal(git('rev-parse', 'HEAD'), old);
    // A branch whose pushed commits the sync kept is pushed as it is.
    const plain = repoWith({ mainBatch: false });
    try {
      sh('git', ['-C', plain.repo, 'remote', 'add', 'origin', remote]);
      plain.git('checkout', '-q', '-b', 'claude/z', 'main'); plain.put('z.txt', 'z\n'); plain.git('add', '-A'); plain.git('commit', '-qm', 'z'); plain.git('push', '-q', 'origin', 'claude/z');
      plain.git('checkout', '-q', 'main'); plain.put('m.txt', 'm\n'); plain.git('add', '-A'); plain.git('commit', '-qm', 'm'); plain.git('checkout', '-q', 'claude/z');
      const s = plain.stack('sync', 'main'); assert.equal(s.status, 0, s.stdout + s.stderr); assert.equal(plain.git('symbolic-ref', '--short', 'HEAD'), 'claude/z');
    } finally { rmSync(plain.repo, { recursive: true, force: true }); }
  } finally { rmSync(repo, { recursive: true, force: true }); rmSync(remote, { recursive: true, force: true }); }
});

test('main\'s tag of a number the branch also recorded stays: only a tag on the commit the branch\'s record names is the branch\'s', () => {
  const { repo, git, stack } = repoWith();
  try {
    const mains = git('rev-parse', 'main~1'); git('tag', '-f', 'green-1', mains);
    const r = stack('sync', 'main'); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /green-1 → green-2/);
    assert.equal(git('rev-parse', 'green-1^{commit}'), mains);
  } finally { rmSync(repo, { recursive: true, force: true }); }
});
