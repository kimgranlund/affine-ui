// The build-loop's bookkeeping, so the orchestrator does none of it by hand (.claude/skills/build-loop/SKILL.md).
// A lane is one goal in its own worktree, .claude/worktrees/lane-<slug>, on the branch loop/<slug>.
// Lanes start from and merge into loop/next, in its own worktree (.claude/worktrees/next), so the queue never needs the shared checkout,
// where other sessions may have uncommitted work; `land` moves main up to it when main is clean.
//   node scripts/loop.mjs start <slug>            make the lane from main, link node_modules, open its log
//   node scripts/loop.mjs sync <slug>             take loop/next into the lane; a conflict in the test lists keeps both sides
//   node scripts/loop.mjs gate <slug> "<message>" in the lane: the check touched.mjs plans against loop/next (D243; it builds first), and commit only if it is green;
//                                                 a plan with browsers first waits for the machine (load-wait.mjs, D244; AFFINE_NO_LOAD_WAIT=1 does not)
//   node scripts/loop.mjs checkpoint <slug> "<message>"  commit with no gate, for a review of a lane that is red on purpose between steps
//   node scripts/loop.mjs review <slug>           make a detached review worktree at the lane's tip and mark the review out
//   node scripts/loop.mjs reported <slug>         mark the review back (its worktree is removed)
//   node scripts/loop.mjs finish <slug>           merge into the queue's branch, loop/next, static check (it builds first), remove the lane
//   node scripts/loop.mjs land                    take main into loop/next, then fast-forward main to it; needs a clean main
//   node scripts/loop.mjs now                     the time on the clock, UTC, for a board row
// Every command appends a row to docs/loops/<slug>/log.md with the time from the clock. Exit 1: refused, and why.
// The generated files are not in git (D63), so no merge meets one: nothing here rebuilds or commits them.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync, writeFileSync, readFileSync, symlinkSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skipsIn, engineGapsOk } from './gate.mjs'; // a stated skip is not a refusal; the engines' gap allows for it
import { waitForMachine } from './load-wait.mjs'; // a gate with browsers waits for the machine's load to fall (D244)

const main = join(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, slug, message] = process.argv.slice(2);
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const run = (c, args, cwd, quiet) => { const r = spawnSync(c, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }); if (!quiet && r.status) process.stderr.write(r.stdout + r.stderr); return r; };
const git = (args, cwd = main) => run('git', args, cwd, true);
const die = (why) => { console.error(`refused: ${why}`); process.exit(1); };
const lane = slug && join(main, '.claude/worktrees', `lane-${slug}`);
const reviewAt = slug && join(main, '.claude/worktrees', `review-${slug}`);
const next = join(main, '.claude/worktrees', 'next');
const ensureNext = () => { if (existsSync(next)) return; const has = !git(['rev-parse', '--verify', 'loop/next']).status; const r = git(has ? ['worktree', 'add', next, 'loop/next'] : ['worktree', 'add', next, '-b', 'loop/next', 'main']); if (r.status) die(r.stderr); if (existsSync(join(main, 'node_modules'))) symlinkSync(join(main, 'node_modules'), join(next, 'node_modules')); };
const marker = slug && join(main, '.claude/worktrees', `.review-out-${slug}`);
const log = (where, row) => { const f = join(where, 'docs/loops', slug, 'log.md'); mkdirSync(dirname(f), { recursive: true }); if (!existsSync(f)) writeFileSync(f, `# ${slug}: the run's log\n\nWritten by \`scripts/loop.mjs\`; times are the clock's, UTC.\n\n| Time | Node | Result |\n|---|---|---|\n`); appendFileSync(f, `| ${now()} | ${row[0]} | ${row[1]} |\n`); };

if (cmd === 'now') { console.log(now()); process.exit(0); }
if (cmd === 'land') {
  ensureNext();
  // Untracked files on main are left alone: a fast-forward refuses by itself if it would overwrite one.
  if (git(['status', '--porcelain', '--untracked-files=no']).stdout.trim()) die('main has uncommitted changes to tracked files (another session\'s, or yours): land when it is clean. The queue goes on in loop/next meanwhile');
  if (git(['status', '--porcelain'], next).stdout.split('\n').some((l) => l && !l.endsWith('node_modules'))) die('loop/next has uncommitted changes');
  if (git(['merge-base', '--is-ancestor', 'main', 'loop/next']).status) { const m = git(['merge', '--no-ff', 'main', '-m', 'Merge main into loop/next\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'], next); if (m.status) die(`main and loop/next conflict: resolve in ${next}, commit, and land again.\n${m.stdout}`); const s0 = run('npm', ['run', 'check:static'], next, true); if (s0.status) die('after taking main in, the static check is red in loop/next: run the full check there'); }
  const undo = git(['rev-parse', '--short', 'main']).stdout.trim();
  const f = git(['merge', '--ff-only', 'loop/next']); if (f.status) die(f.stderr);
  console.log(`main is at ${git(['rev-parse', '--short', 'main']).stdout.trim()}; undo point ${undo} (git reset --hard ${undo})`);
  process.exit(0);
}
if (!slug || !/^[a-z0-9-]+$/.test(slug)) die('give a slug of lower-case letters, digits and hyphens');

if (cmd === 'start') {
  if (existsSync(lane)) die(`${lane} exists`);
  ensureNext();
  const r = git(['worktree', 'add', lane, '-b', `loop/${slug}`, 'loop/next']); if (r.status) die(r.stderr);
  if (existsSync(join(main, 'node_modules'))) symlinkSync(join(main, 'node_modules'), join(lane, 'node_modules'));
  log(lane, ['start', `from loop/next at ${git(['rev-parse', '--short', 'loop/next']).stdout.trim()}`]);
  console.log(lane);
} else if (cmd === 'gate') {
  if (!existsSync(lane)) die(`no lane ${slug}`);
  if (!message) die('give the commit message');
  // A merge left half done, or a conflict marker in a tracked file, is never gated: a page with a marker in it can still load and pass.
  const unmerged = git(['diff', '--name-only', '--diff-filter=U'], lane).stdout.trim();
  if (unmerged) die(`the lane has an unfinished merge: ${unmerged.split('\n').join(', ')}. Settle it, commit, then gate`);
  const marked = git(['grep', '-lE', '^(<<<<<<<|>>>>>>>) ', '--', '.', ':!docs', ':!scripts/loop.mjs'], lane).stdout.trim();
  if (marked) die(`a conflict marker is in ${marked.split('\n').join(', ')}: settle it, then gate`);
  // The lane's own touched.mjs plans what to run from what the lane changed against loop/next (D237, D243): the static check, `--only <names>`, or the full check.
  const t = run(process.execPath, ['scripts/touched.mjs', 'loop/next', '--dry'], lane, true);
  if (t.status) die(`touched.mjs could not plan the gate: ${(t.stdout + t.stderr).trim()}`);
  const argv = (/^touched: node scripts\/check\.mjs(.*)$/m.exec(t.stdout)?.[1] ?? '').trim().split(/\s+/).filter(Boolean), mode = argv[0] === '--static' ? 'static' : argv[0] === '--only' ? 'only' : 'full';
  console.log(`plan: ${(t.stdout.split('\n')[0] ?? '').replace(/^touched: /, '')}`);
  if (mode !== 'static') await waitForMachine(); // here, not in check.mjs, whose output the gate holds until it ends: its lines show as they happen
  const t0 = Date.now();
  const c = run(process.execPath, ['scripts/check.mjs', ...argv], lane, true); // it builds the generated files first; one that does not build is a FAIL
  const out = c.stdout + c.stderr, n = (re) => (out.match(re) ?? []).length;
  const per = ['chromium', 'firefox', 'webkit'].map((e) => n(new RegExp(`^pass  ${e}`, 'gm')));
  const summary = `${mode === 'full' ? 'full check' : mode === 'only' ? `--only, ${argv[1].split(',').length} names` : 'static check'}: ${n(/^pass/gm)} passes (Chromium ${per[0]}, Firefox ${per[1]}, WebKit ${per[2]}), ${n(/^FAIL/gm)} FAIL, ${n(/^skip/gm)} skip, ${n(/^stale/gm)} stale, ${Math.round((Date.now() - t0) / 1000)} s`;
  // The engines' gap (Chromium over Firefox by gate.mjs's CHROMIUM_ONLY, Firefox over WebKit by its WEBKIT_ABSENT, L-417) is a full run's: an --only run must still pass in each engine.
  const bad = c.status !== 0 || skipsIn(out).refused.length || (mode === 'full' ? !engineGapsOk(per, out) : mode === 'only' && per.some((x) => !x));
  if (bad) { log(lane, ['gate', `red: ${summary}`]); console.log(out.split('\n').filter((l) => /^(FAIL|skip)/.test(l) || /^ {8}/.test(l)).slice(0, 40).join('\n')); die(`the gate is red: ${summary}. Nothing was committed`); }
  log(lane, ['gate', `green: ${summary}`]);
  const files = git(['status', '--porcelain', '-z'], lane).stdout.split('\0').filter(Boolean).map((l) => l.slice(3)).filter((f) => f !== 'node_modules');
  if (files.length) {
    // Everything the gate just judged goes into the commit: `add -A` reads renames and deletions itself (a path list built from porcelain output misreads a rename).
    const a = git(['add', '-A', '--', '.', ':(exclude)node_modules'], lane); if (a.status) die(a.stderr);
    const k = git(['commit', '-m', `${message}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`], lane); if (k.status) die(k.stdout + k.stderr);
    const left = git(['status', '--porcelain'], lane).stdout.split('\n').filter((l) => l && !l.endsWith('node_modules'));
    if (left.length) die(`the commit left ${left.length} paths out (${left.slice(0, 5).join('; ')}): the gate's verdict is for the working tree, not for this commit`);
  }
  writeFileSync(join(main, '.claude/worktrees', `.gate-${slug}`), git(['rev-parse', 'HEAD'], lane).stdout.trim()); // finish merges only this commit
  console.log(`green: ${summary}; committed ${files.length} files at ${git(['rev-parse', '--short', 'HEAD'], lane).stdout.trim()}`);
} else if (cmd === 'sync') {
  // Take loop/next into the lane. A conflict in the test lists keeps both sides; any other conflict is left for a person.
  if (!existsSync(lane)) die(`no lane ${slug}`);
  if (git(['status', '--porcelain'], lane).stdout.split('\n').some((l) => l && !l.endsWith('node_modules') && !l.endsWith(`docs/loops/${slug}/log.md`))) die('the lane has uncommitted changes: gate or checkpoint it first');
  const msg = `Merge loop/next into loop/${slug}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  const m = git(['merge', 'loop/next', '-m', msg], lane);
  if (m.status) {
    const bad = git(['diff', '--name-only', '--diff-filter=U'], lane).stdout.trim().split('\n').filter(Boolean);
    // kit/test/suite.js is a list every lane appends one line to: keep both sides' lines.
    if (bad.includes('kit/test/suite.js')) {
      const f = join(lane, 'kit/test/suite.js');
      writeFileSync(f, readFileSync(f, 'utf8').replace(/^<<<<<<< [^\n]*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n/gm, (_, ours, theirs) => {
        // A name the other side already lists is dropped from this side's lines, so no test file runs twice.
        const have = new Set(theirs.match(/'[^']+'/g) ?? []);
        const kept = ours.split('\n').map((l) => l.replace(/'[^']+',? ?/g, (n) => (have.has(n.replace(/,? ?$/, '')) ? '' : n))).filter((l) => l.trim()).map((l) => l.replace(/\s+$/, '') + '\n').join('');
        return theirs + kept;
      }));
      git(['add', '--', 'kit/test/suite.js'], lane); bad.splice(bad.indexOf('kit/test/suite.js'), 1);
      if (!bad.length) { const k0 = git(['commit', '-m', msg.replace('\n\n', ' (both sides of the test list kept)\n\n')], lane); if (k0.status) die(k0.stdout + k0.stderr); console.log('synced; kit/test/suite.js: both sides kept'); process.exit(0); }
    }
    // kit/test/index.html (stylesheet links) and kit/test/cases.js (a state row per component) are lists every component lane appends to: keep both sides' lines, each once.
    for (const listFile of ['kit/test/index.html', 'kit/test/cases.js']) if (bad.includes(listFile)) {
      const f = join(lane, listFile);
      writeFileSync(f, readFileSync(f, 'utf8').replace(/^<<<<<<< [^\n]*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> [^\n]*\n/gm, (_, ours, theirs) => theirs + ours.split('\n').filter((l) => l.trim() && !theirs.split('\n').includes(l)).map((l) => l + '\n').join('')));
      git(['add', '--', listFile], lane); bad.splice(bad.indexOf(listFile), 1);
    }
    {
      if (!bad.length && git(['diff', '--cached', '--quiet'], lane).status) { const k1 = git(['commit', '-m', msg.replace('\n\n', ' (both sides of the test lists kept)\n\n')], lane); if (k1.status) die(k1.stdout + k1.stderr); console.log('synced; the test lists: both sides kept'); process.exit(0); }
    }
    die(`conflicts to settle by hand in ${lane}: ${bad.join(', ') || m.stderr}`);
  } else console.log('synced');
} else if (cmd === 'checkpoint') {
  // A commit with no gate, for a lane that is red on purpose between steps (a guard line that later steps turn green) and needs a review of what it has.
  if (!existsSync(lane)) die(`no lane ${slug}`);
  if (!message) die('give the commit message');
  const files = git(['status', '--porcelain', '-z'], lane).stdout.split('\0').filter(Boolean).map((l) => l.slice(3)).filter((f) => f !== 'node_modules');
  if (!files.length) die('nothing to commit');
  log(lane, ['checkpoint', 'committed without a gate']);
  git(['add', '-A', '--', '.', ':(exclude)node_modules'], lane); const k = git(['commit', '-m', `${message} (checkpoint, not gated)\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`], lane); if (k.status) die(k.stdout + k.stderr);
  console.log(`checkpoint at ${git(['rev-parse', '--short', 'HEAD'], lane).stdout.trim()}: ${files.length} files, NOT gated`);
} else if (cmd === 'review') {
  if (existsSync(reviewAt)) die(`${reviewAt} exists`);
  ensureNext(); const tip = existsSync(lane) ? `loop/${slug}` : 'loop/next';
  const r = git(['worktree', 'add', '--detach', reviewAt, tip]); if (r.status) die(r.stderr);
  if (existsSync(join(main, 'node_modules'))) symlinkSync(join(main, 'node_modules'), join(reviewAt, 'node_modules'));
  writeFileSync(marker, now());
  if (existsSync(lane)) log(lane, ['review', `out, at ${git(['rev-parse', '--short', tip]).stdout.trim()}`]);
  console.log(reviewAt);
} else if (cmd === 'reported') {
  if (!existsSync(marker)) die(`no review of ${slug} is out`);
  git(['worktree', 'remove', '--force', reviewAt]); rmSync(marker);
  console.log(`review of ${slug} back at ${now()}; its worktree is removed`);
} else if (cmd === 'finish') {
  if (!existsSync(lane)) die(`no lane ${slug}`);
  if (git(['status', '--porcelain'], lane).stdout.split('\n').some((l) => l && !l.endsWith('node_modules') && !l.endsWith(`docs/loops/${slug}/log.md`))) die('the lane has uncommitted changes: gate it first'); // its own log is committed below
  ensureNext();
  if (git(['status', '--porcelain'], next).stdout.split('\n').some((l) => l && !l.endsWith('node_modules'))) die('loop/next has uncommitted changes');
  const gated = existsSync(join(main, '.claude/worktrees', `.gate-${slug}`)) ? readFileSync(join(main, '.claude/worktrees', `.gate-${slug}`), 'utf8').trim() : '';
  if (gated !== git(['rev-parse', 'HEAD'], lane).stdout.trim()) die(`the lane's tip is not the commit its last green gate made (${gated.slice(0, 7) || 'never gated'}): gate it again; a sync or a checkpoint after a gate needs a new gate`);
  if (git(['merge-base', '--is-ancestor', 'loop/next', `loop/${slug}`]).status) die('loop/next has moved since this lane last took it in: sync, then gate, then finish');
  log(lane, ['finish', 'merged into loop/next']);
  const files = git(['status', '--porcelain', '-z'], lane).stdout.split('\0').filter(Boolean).map((l) => l.slice(3)).filter((f) => f !== 'node_modules');
  git(['add', '--', ...files], lane); git(['commit', '-m', `Loop ${slug}: the log\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`], lane);
  const undo = git(['rev-parse', '--short', 'loop/next']).stdout.trim();
  const m = git(['merge', '--no-ff', `loop/${slug}`, '-m', `Merge loop/${slug}${message ? `: ${message}` : ''}\n\nBefore it, loop/next was at ${undo}.\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`], next);
  if (m.status) { const c = git(['diff', '--name-only', '--diff-filter=U'], next).stdout.trim(); git(['merge', '--abort'], next); die(`the merge conflicts in: ${c}. loop/next is untouched: merge loop/next into the lane, resolve there, gate, and finish again`); }
  const s = run('npm', ['run', 'check:static'], next, true); // it builds first, into ignored files: nothing to commit after a merge
  rmSync(join(lane, 'node_modules'), { force: true }); git(['worktree', 'remove', '--force', lane]); git(['branch', '-d', `loop/${slug}`]);
  console.log(`merged into loop/next at ${git(['rev-parse', '--short', 'loop/next']).stdout.trim()} (was ${undo}); static check ${s.status ? 'RED' : 'green'}; run the full check in loop/next before landing if another lane merged since this one's gate${existsSync(marker) ? `; a review of ${slug} is still out in its own worktree, which is kept` : ''}`);
  if (s.status) process.exit(1);
} else die('commands: start, sync, gate, checkpoint, review, reported, finish, land, now');
