// check's fixtures for stack.mjs's worktree stack layers (L-294), in a throwaway repo: `kit.mjs` calls worktreeProblems and prints one line; each problem names the behaviour that broke.
import { mkdtemp, mkdir, writeFile, readFile, rm, realpath } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Runs the worktree stack layers' routes against `stack` (a stack.mjs) and returns what broke, one sentence each. The repo's npm and check are stand-ins:
 * the check fails when `red.txt` is in the folder it runs in, so a gate run in the wrong tree turns a route red.
 * @param {{ stack: string, digest: string, env: Record<string, string> }} given the script to drive, scripts/state-digest.mjs to copy in, the process environment
 * @returns {Promise<string[]>}
 */
export async function worktreeProblems({ stack, digest, env }) {
  const bad = [], repo = await realpath(await mkdtemp(join(tmpdir(), 'affine-wt-'))), bin = `${repo}-bin`;
  const e = { ...Object.fromEntries(Object.entries(env).filter(([k]) => !k.startsWith('GIT_'))), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'x', GIT_AUTHOR_EMAIL: 'x@example.com', GIT_COMMITTER_NAME: 'x', GIT_COMMITTER_EMAIL: 'x@example.com', STACK_ROOT: repo, TMPDIR: bin, PATH: `${bin}:${env.PATH}` };
  const sh = (c, args, cwd = repo) => spawnSync(c, args, { cwd, encoding: 'utf8', env: e });
  const git = (...args) => sh('git', args).stdout.trim(), stk = (...args) => sh('node', [stack, ...args]);
  const put = async (p, text, mode) => { await mkdir(join(p, '..'), { recursive: true }); await writeFile(p, text, mode ? { mode } : undefined); };
  const say = (ok, what) => { if (!ok) bad.push(what); };
  const text = (r) => `${r.stdout}${r.stderr}`.slice(-200);
  const rebasing = (cwd) => existsSync(join(cwd, sh('git', ['rev-parse', '--git-path', 'rebase-merge'], cwd).stdout.trim()));
  try {
    await put(`${bin}/npm`, '#!/bin/sh\n[ -f "$TMPDIR/dirty" ] && echo 9 > "$STACK_ROOT/l.txt"\nexit 0\n', 0o755);
    await put(join(repo, 'scripts/check.mjs'), "import { existsSync, readFileSync } from 'node:fs'; if (existsSync('red.txt')) { console.log('FAIL  red.txt is in the folder the check ran in'); process.exit(1); } if (existsSync('docs/STATE.md') && readFileSync('docs/STATE.md', 'utf8').includes('marker-l419') && !readFileSync('docs/STATE.digest.md', 'utf8').includes('marker-l419')) { console.log('FAIL  the digest is behind STATE.md'); process.exit(1); } console.log('pass  x'); process.exit(0);\n");
    await put(join(repo, 'scripts/state-digest.mjs'), await readFile(digest, 'utf8'));
    await put(join(repo, 'package.json'), '{"version":"1.0.0"}\n'); await put(join(repo, '.gitignore'), '.claude/worktrees/\nnode_modules/\n');
    await put(join(repo, 'docs/STATE.md'), '# S\n\n## Open decisions (r)\n\n- none\n\n## Known gaps\n\n### Tracked (t)\n\n- a\n'); await put(join(repo, 'docs/loops/stack/queue.json'), '{"next":1,"green":0,"layers":[]}\n');
    for (const f of 'abcdefghijl') await put(join(repo, `${f}.txt`), '0\n');
    sh('git', ['init', '-q']); sh('git', ['add', '-A']); sh('git', ['commit', '-qm', 'base']);
    const ids = {}; for (const [name, file] of [['a', 'a.txt'], ['a2', 'a.txt'], ['b', 'b.txt'], ['c', 'c.txt'], ['d', 'd.txt'], ['e', 'e.txt'], ['f', 'f.txt'], ['g', 'g.txt'], ['h', 'h.txt'], ['i', 'i.txt'], ['j', 'j.txt'], ['k', 'a.txt'], ['l', 'l.txt'], ['m', 'docs/STATE.md']]) ids[name] = stk('add', `Probe ${name}`, '--files', file).stdout.split(' ')[0];
    sh('git', ['add', '-A']); sh('git', ['commit', '-qm', 'queued']);
    const tree = (n) => join(repo, '.claude/worktrees', `stack-${ids[n]}`), branches = () => git('branch', '--list', 'stack/*'), count = (from) => Number(git('rev-list', '--count', `${from}..HEAD`)), state = (n) => JSON.parse(readFileSync(join(repo, 'docs/loops/stack/queue.json'), 'utf8')).layers.find((l) => l.id === ids[n]);
    const start = (n) => stk('start', ids[n], '--worktree');

    // start: the path is printed, the branch is HEAD, node_modules would be linked, and an overlapping scope is refused as before.
    const head0 = git('rev-parse', 'HEAD'), a = start('a');
    say(a.status === 0 && a.stdout.split('\n')[0] === tree('a') && existsSync(tree('a')), `start --worktree: exit ${a.status}, printed "${a.stdout.split('\n')[0]}", want ${tree('a')} to exist: ${text(a)}`);
    say(sh('git', ['rev-parse', 'HEAD'], tree('a')).stdout.trim() === head0 && /stack\/L-/.test(branches()), 'start --worktree: its branch is not HEAD');
    say(stk('start', ids.k, '--worktree').status === 1 && !existsSync(tree('k')), 'start --worktree: a scope that overlaps an active stack layer was not refused, or made a tree');
    say(new RegExp(`${ids.a}.*\\[worktree \\.claude/worktrees/stack-${ids.a}\\]`).test(stk('status').stdout), 'status: it does not show the worktree');

    // done, green, while the main tree holds a red file outside the scope: the gate runs in the worktree, one commit, the branch and the tree gone, the main tree's own file untouched.
    await put(join(repo, 'red.txt'), 'main\n'); await put(join(tree('a'), 'a.txt'), '1\n');
    const doneA = stk('done', ids.a), headA = git('rev-parse', 'HEAD');
    say(doneA.status === 0, `done, green: exit ${doneA.status}, ${text(doneA)}`);
    say(git('show', 'HEAD:a.txt') === '1' && count(head0) === 1 && git('log', '-1', '--format=%s').startsWith(`${ids.a}: `), `done, green: HEAD is not one commit of the stack layer (${count(head0)} commits after the queued one, "${git('log', '-1', '--format=%s')}")`);
    say(readFileSync(join(repo, 'a.txt'), 'utf8') === '1\n' && readFileSync(join(repo, 'red.txt'), 'utf8') === 'main\n', "done, green: the main tree's files are not the landed one and the one it kept");
    say(!existsSync(tree('a')) && !branches(), `done, green: the tree or the branch is left: ${branches()}`);
    say(state('a')?.state === 'done' && !state('a').worktree && git('show', 'HEAD:docs/loops/stack/queue.json').includes('"state": "done"'), 'done, green: the queue does not say done, in the tree and in the commit');
    say(git('show', 'HEAD:docs/STATE.digest.md') !== '' && sh('git', ['status', '--porcelain', '--', 'docs/loops/stack/queue.json', 'docs/STATE.digest.md']).stdout.trim() === '', 'done, green: the queue or the digest is left uncommitted');
    await rm(join(repo, 'red.txt'));

    // done, red: nothing lands, the worktree keeps the work uncommitted; after the fix a rerun is one commit.
    start('b'); await put(join(tree('b'), 'b.txt'), '1\n'); await put(join(tree('b'), 'red.txt'), 'wt\n');
    const redB = stk('done', ids.b);
    say(redB.status === 1 && git('rev-parse', 'HEAD') === headA && existsSync(tree('b')), `done, red: exit ${redB.status}, HEAD moved or the tree went: ${text(redB)}`);
    say(sh('git', ['status', '--porcelain'], tree('b')).stdout.includes('b.txt') && sh('git', ['rev-list', '--count', `${headA}..HEAD`], tree('b')).stdout.trim() === '0' && state('b').state === 'active', 'done, red: the work is not left uncommitted in the worktree, or the stack layer is not active');
    await rm(join(tree('b'), 'red.txt'));
    say(stk('done', ids.b).status === 0 && count(headA) === 1 && !branches(), 'done, after a red one: the rerun is not one commit with no branch left');

    // HEAD moved since the start: the stack layer is rebased and lands on top, in line.
    start('c'); await put(join(tree('c'), 'c.txt'), '1\n'); await put(join(repo, 'j.txt'), '1\n'); sh('git', ['add', 'j.txt']); sh('git', ['commit', '-qm', 'moved']);
    const moved = git('rev-parse', 'HEAD'), doneC = stk('done', ids.c);
    say(doneC.status === 0 && git('rev-parse', 'HEAD~1') === moved && git('rev-list', '--merges', '--count', `${moved}..HEAD`) === '0' && git('show', 'HEAD:c.txt') === '1' && git('show', 'HEAD:j.txt') === '1', `done, HEAD moved: not rebased onto it and landed (exit ${doneC.status}): ${text(doneC)}`);

    // A conflict: refused with the file, no rebase left, the work uncommitted, HEAD where it was.
    start('d'); await put(join(tree('d'), 'd.txt'), 'mine\n'); await put(join(repo, 'd.txt'), 'theirs\n'); sh('git', ['commit', '-qam', 'theirs']);
    const before = git('rev-parse', 'HEAD'), doneD = stk('done', ids.d);
    say(doneD.status === 1 && /d\.txt/.test(doneD.stderr) && git('rev-parse', 'HEAD') === before, `done, a conflict: exit ${doneD.status}, not refused with the file: ${text(doneD)}`);
    say(!rebasing(tree('d')) && readFileSync(join(tree('d'), 'd.txt'), 'utf8') === 'mine\n' && sh('git', ['rev-list', '--count', `${before}..HEAD`], tree('d')).stdout.trim() !== '' && sh('git', ['status', '--porcelain'], tree('d')).stdout.includes('d.txt'), 'done, a conflict: a rebase is left in progress, or the work is lost or committed');
    await stk('drop', ids.d, 'conflict probe', '--force');

    // The main tree changed a path of the scope: refused before the gate, and once put back a rerun lands one commit.
    start('e'); await put(join(tree('e'), 'e.txt'), '1\n'); await put(join(repo, 'e.txt'), '9\n');
    const dirtyE = stk('done', ids.e), headE = git('rev-parse', 'HEAD');
    say(dirtyE.status === 1 && /uncommitted changes in \S+'s scope: e\.txt/.test(dirtyE.stderr) && existsSync(tree('e')), `done, the main tree dirty in the scope: exit ${dirtyE.status}, ${text(dirtyE)}`);
    sh('git', ['checkout', '--', 'e.txt']);
    say(stk('done', ids.e).status === 0 && count(headE) === 1 && git('show', 'HEAD:e.txt') === '1' && !branches(), 'done, the main tree clean again: not one commit');

    // A stack layer in a worktree is finished alone.
    start('f'); stk('start', ids.g);
    const mixed = stk('done', ids.f, ids.g);
    say(mixed.status === 1 && /worktree/.test(mixed.stderr) && existsSync(tree('f')) && state('g').state === 'active', `done, a worktree stack layer with another: not refused (exit ${mixed.status})`);

    // test runs in the worktree (a red file there is seen, the work is there), and sweep keeps an active tree and removes an inactive one, `--all` too.
    await put(join(tree('f'), 'red.txt'), 'wt\n'); const red = stk('test', ids.f, '--static'); await rm(join(tree('f'), 'red.txt'));
    say(red.status === 1 && /FAIL/.test(red.stderr + red.stdout), `test: a red file in the worktree was not seen (exit ${red.status})`);
    await put(join(tree('f'), 'f.txt'), '1\n'); const green = stk('test', ids.f, '--static');
    say(green.status === 0 && /its worktree/.test(green.stdout) && readFileSync(join(tree('f'), 'f.txt'), 'utf8') === '1\n', `test: not green in the worktree: ${text(green)}`);
    // drop (D201, L-406): uncommitted work, or a commit HEAD lacks, is refused without --force and named; the tree, the branch and the work stay. With --force all goes.
    const asIn = (at, more = {}) => spawnSync('node', [stack, 'status'], { cwd: repo, encoding: 'utf8', env: { ...e, STACK_ROOT: at, ...more } });
    const inTree = asIn(tree('f'));
    say(inTree.status === 1 && new RegExp(`is a git worktree, not the main checkout: run node scripts/stack.mjs from ${repo}`).test(inTree.stderr), `run from inside a worktree: not refused with the main checkout's path (exit ${inTree.status}): ${text(inTree)}`);
    const real = asIn(join(stack, '..', '..'), { STACK_PLATFORM: 'linux' }), fixture = asIn(repo, { STACK_PLATFORM: 'linux' }); // the script's own checkout, and the throwaway repo
    say(real.status === 1 && /STACK_PLATFORM is for the fixtures' throwaway repo only/.test(real.stderr) && fixture.status === 0, `STACK_PLATFORM (D203): on the script's own checkout not refused (exit ${real.status}), or refused in the throwaway repo (exit ${fixture.status})`);
    start('h'); await put(join(tree('h'), 'h.txt'), 'work\n');
    const kept = stk('drop', ids.h, 'probe');
    say(kept.status === 1 && /h\.txt/.test(kept.stderr) && /--force/.test(kept.stderr) && existsSync(tree('h')) && readFileSync(join(tree('h'), 'h.txt'), 'utf8') === 'work\n' && state('h').state === 'active', `drop, uncommitted work: not refused with the path and --force, or the work is gone (exit ${kept.status}): ${text(kept)}`);
    sh('git', ['add', '-A'], tree('h')); sh('git', ['commit', '-qm', 'wip'], tree('h'));
    const ahead = stk('drop', ids.h, 'probe');
    say(ahead.status === 1 && /1 commit not on HEAD/.test(ahead.stderr) && existsSync(tree('h')), `drop, a commit HEAD lacks: not refused (exit ${ahead.status}): ${text(ahead)}`);
    stk('drop', ids.h, 'probe', '--force');
    say(!existsSync(tree('h')) && !/stack\/L-0*8\b/.test(branches()) && !state('h').worktree, 'drop: the worktree or its branch is left');
    start('i'); const q = JSON.parse(readFileSync(join(repo, 'docs/loops/stack/queue.json'), 'utf8')); q.layers.find((l) => l.id === ids.i).state = 'dropped'; await put(join(repo, 'docs/loops/stack/queue.json'), JSON.stringify(q));
    stk('snapshot', '--sweep', '--all');
    say(existsSync(tree('f')) && !existsSync(tree('i')), `snapshot --sweep --all: an active tree was removed or a dropped one kept (f ${existsSync(tree('f'))}, i ${existsSync(tree('i'))})`);

    // The main tree is changed in the scope while the gate runs (the build writes it): refused before the fast-forward, the work uncommitted.
    start('l'); await put(join(tree('l'), 'l.txt'), '1\n'); await put(`${bin}/dirty`, ''); const during = stk('done', ids.l); await rm(`${bin}/dirty`);
    say(during.status === 1 && /uncommitted changes in \S+'s scope: l\.txt/.test(during.stderr) && sh('git', ['status', '--porcelain'], tree('l')).stdout.includes('l.txt'), `done, the main tree changed during the gate: exit ${during.status}, ${text(during)}`);
    stk('drop', ids.l, 'probe', '--force');

    // A rerun after the fast-forward and before the record: recorded, not committed twice.
    stk('drop', ids.g, 'not needed'); start('j'); await put(join(tree('j'), 'j.txt'), '2\n'); sh('git', ['add', '-A'], tree('j')); sh('git', ['commit', '-qm', `${ids.j}: Probe j`], tree('j')); sh('git', ['merge', '--ff-only', `stack/${ids.j}`]);
    const landed = git('rev-parse', 'HEAD~1'), rerun = stk('done', ids.j);
    say(rerun.status === 0 && state('j').state === 'done' && count(landed) === 1 && !existsSync(tree('j')) && !branches().includes(ids.j), `done, a rerun after the fast-forward: not recorded alone (exit ${rerun.status}): ${text(rerun)}`);

    // The digest (L-419): a worktree stack layer that changes STATE.md lands with the digest written from its own commit, whether the builder left it stale or rewrote it, and is not refused for it.
    start('m'); const st = join(tree('m'), 'docs/STATE.md'); await put(st, readFileSync(st, 'utf8') + '- marker-l419\n');
    await put(join(tree('m'), 'docs/STATE.digest.md'), 'a stale digest\n');
    const doneM = stk('done', ids.m);
    say(doneM.status === 0 && git('show', 'HEAD:docs/STATE.digest.md').includes('marker-l419'), `done, a worktree stack layer that changes STATE.md: not landed with the digest of its own commit (exit ${doneM.status}): ${text(doneM)}`);
  } catch (error) { bad.push(`the throwaway repo: ${String(error.message).split('\n')[0]}`); }
  finally { for (const p of [repo, bin]) await rm(p, { recursive: true, force: true }); }
  return bad;
}
