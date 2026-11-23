// The build-loop's bookkeeping, so the orchestrator does none of it by hand (.claude/skills/build-loop/SKILL.md).
// A lane is one goal in its own worktree, .claude/worktrees/lane-<slug>, on the branch loop/<slug>.
//   node scripts/loop.mjs start <slug>            make the lane from main, link node_modules, open its log
//   node scripts/loop.mjs gate <slug> "<message>" in the lane: build, full check, and commit only if it is green
//   node scripts/loop.mjs review <slug>           make a detached review worktree at the lane's tip and mark the review out
//   node scripts/loop.mjs reported <slug>         mark the review back (its worktree is removed)
//   node scripts/loop.mjs finish <slug>           merge into main with the undo point, rebuild, static check, remove the lane
//   node scripts/loop.mjs now                     the time on the clock, UTC, for a board row
// Every command appends a row to docs/loops/<slug>/log.md with the time from the clock. Exit 1: refused, and why.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync, writeFileSync, readFileSync, symlinkSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const main = join(dirname(fileURLToPath(import.meta.url)), '..');
const [cmd, slug, message] = process.argv.slice(2);
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const run = (c, args, cwd, quiet) => { const r = spawnSync(c, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 }); if (!quiet && r.status) process.stderr.write(r.stdout + r.stderr); return r; };
const git = (args, cwd = main) => run('git', args, cwd, true);
const die = (why) => { console.error(`refused: ${why}`); process.exit(1); };
const lane = slug && join(main, '.claude/worktrees', `lane-${slug}`);
const reviewAt = slug && join(main, '.claude/worktrees', `review-${slug}`);
const marker = slug && join(main, '.claude/worktrees', `.review-out-${slug}`);
const log = (where, row) => { const f = join(where, 'docs/loops', slug, 'log.md'); mkdirSync(dirname(f), { recursive: true }); if (!existsSync(f)) writeFileSync(f, `# ${slug}: the run's log\n\nWritten by \`scripts/loop.mjs\`; times are the clock's, UTC.\n\n| Time | Node | Result |\n|---|---|---|\n`); appendFileSync(f, `| ${now()} | ${row[0]} | ${row[1]} |\n`); };

if (cmd === 'now') { console.log(now()); process.exit(0); }
if (!slug || !/^[a-z0-9-]+$/.test(slug)) die('give a slug of lower-case letters, digits and hyphens');

if (cmd === 'start') {
  if (existsSync(lane)) die(`${lane} exists`);
  if (git(['status', '--porcelain']).stdout.trim()) die('main has uncommitted changes: they would not be part of the lane');
  const r = git(['worktree', 'add', lane, '-b', `loop/${slug}`, 'main']); if (r.status) die(r.stderr);
  if (existsSync(join(main, 'node_modules'))) symlinkSync(join(main, 'node_modules'), join(lane, 'node_modules'));
  log(lane, ['start', `from main at ${git(['rev-parse', '--short', 'main']).stdout.trim()}`]);
  console.log(lane);
} else if (cmd === 'gate') {
  if (!existsSync(lane)) die(`no lane ${slug}`);
  if (!message) die('give the commit message');
  const t0 = Date.now();
  const b = run('npm', ['run', 'build'], lane); if (b.status) die('the build failed');
  const c = run('npm', ['run', 'check'], lane, true);
  const out = c.stdout + c.stderr, n = (re) => (out.match(re) ?? []).length;
  const per = ['chromium', 'firefox', 'webkit'].map((e) => n(new RegExp(`^pass  ${e}`, 'gm')));
  const summary = `${n(/^pass/gm)} passes (Chromium ${per[0]}, Firefox ${per[1]}, WebKit ${per[2]}), ${n(/^FAIL/gm)} FAIL, ${n(/^skip/gm)} skip, ${n(/^stale/gm)} stale, ${Math.round((Date.now() - t0) / 1000)} s`;
  const bad = c.status !== 0 || n(/^skip/gm) || per[1] !== per[2] || per[0] !== per[1] + 1;
  if (bad) { log(lane, ['gate', `red: ${summary}`]); console.log(out.split('\n').filter((l) => /^(FAIL|skip)/.test(l) || /^ {8}/.test(l)).slice(0, 40).join('\n')); die(`the gate is red: ${summary}. Nothing was committed`); }
  log(lane, ['gate', `green: ${summary}`]);
  const files = git(['status', '--porcelain', '-z'], lane).stdout.split('\0').filter(Boolean).map((l) => l.slice(3)).filter((f) => f !== 'node_modules');
  if (files.length) { git(['add', '--', ...files], lane); const k = git(['commit', '-m', `${message}\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`], lane); if (k.status) die(k.stdout + k.stderr); }
  console.log(`green: ${summary}; committed ${files.length} files at ${git(['rev-parse', '--short', 'HEAD'], lane).stdout.trim()}`);
} else if (cmd === 'review') {
  if (existsSync(reviewAt)) die(`${reviewAt} exists`);
  const tip = existsSync(lane) ? `loop/${slug}` : 'main';
  const r = git(['worktree', 'add', '--detach', reviewAt, tip]); if (r.status) die(r.stderr);
  if (existsSync(join(main, 'node_modules'))) symlinkSync(join(main, 'node_modules'), join(reviewAt, 'node_modules'));
  writeFileSync(marker, now());
  if (existsSync(lane)) log(lane, ['review', `out, at ${git(['rev-parse', '--short', tip]).stdout.trim()}`]);
  console.log(reviewAt);
} else if (cmd === 'reported') {
  if (!existsSync(marker)) die(`no review of ${slug} is out`);
  git(['worktree', 'remove', '--force', reviewAt]); rmSync(marker);
  console.log(`review of ${slug} back after ${Math.round((Date.now() - Date.parse(readFileSync(join(main, 'docs/loops', slug, 'log.md'), 'utf8').match(/\| (\S+) \| start/)?.[1] ?? now())) / 60000)} min from the lane's start`);
} else if (cmd === 'finish') {
  if (!existsSync(lane)) die(`no lane ${slug}`);
  if (git(['status', '--porcelain'], lane).stdout.split('\n').some((l) => l && !l.endsWith('node_modules'))) die('the lane has uncommitted changes: gate it first');
  if (git(['status', '--porcelain']).stdout.trim()) die('main has uncommitted changes');
  log(lane, ['finish', 'merged into main']);
  const files = git(['status', '--porcelain', '-z'], lane).stdout.split('\0').filter(Boolean).map((l) => l.slice(3)).filter((f) => f !== 'node_modules');
  git(['add', '--', ...files], lane); git(['commit', '-m', `Loop ${slug}: the log\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`], lane);
  const undo = git(['rev-parse', '--short', 'main']).stdout.trim();
  const m = git(['merge', '--no-ff', `loop/${slug}`, '-m', `Merge loop/${slug}${message ? `: ${message}` : ''}\n\nTo undo: git reset --hard ${undo}.\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`]);
  if (m.status) { git(['merge', '--abort']); die(`the merge conflicts; main is untouched.\n${m.stdout}`); }
  const b = run('npm', ['run', 'build'], main); if (b.status) die('merged, and the build failed on main');
  const dirty = git(['status', '--porcelain']).stdout.trim();
  const s = run('npm', ['run', 'check:static'], main, true);
  rmSync(join(lane, 'node_modules'), { force: true }); git(['worktree', 'remove', '--force', lane]); git(['branch', '-d', `loop/${slug}`]);
  console.log(`merged at ${git(['rev-parse', '--short', 'main']).stdout.trim()}, undo point ${undo}; static check ${s.status ? 'RED' : 'green'}${dirty ? '; the build changed generated files on main: commit them' : ''}${existsSync(marker) ? `; a review of ${slug} is still out in its own worktree, which is kept` : ''}`);
  if (s.status) process.exit(1);
} else die('commands: start, gate, review, reported, finish, now');
