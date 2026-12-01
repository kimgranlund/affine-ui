// The work stack: sequential, iterative work in ONE tree, the one the dev server serves, with no worktree per piece of work.
// A stack layer is one small change with one purpose. It has a folder, docs/loops/stack/<id>-<slug>/ (its brief, in the words it was asked in, and its log),
// a declared scope (the paths it may touch) and, when done, one commit. The queue, docs/loops/stack/queue.json, holds every stack layer in order.
// New work is always a new stack layer: nothing is added to one that is active. A change to a base goes in as its own stack layer, and `redo` marks what rests on it.
// Two stack layers are active together only when their scopes do not overlap. Generated files are not in git (D63): `done` builds them for its checks and commits none.
//   node scripts/stack.mjs add "<title>" --files a,b [--after L-001,L-002] [--say "<the words it was asked in>"]
//   node scripts/stack.mjs start <id>                 refuses when an active stack layer's scope overlaps, or one it comes after is not done
//   node scripts/stack.mjs done <id> [--only a,b]     names validated first, then build, static check, the tests named (a red one prints each FAIL with its detail); commits the stack layer's own paths
//   node scripts/stack.mjs redo <id> "<why>"          a done stack layer whose base moved: back to queued, its commit kept
//   node scripts/stack.mjs undo <id>                  revert a done stack layer's commit; it goes back to queued
//   node scripts/stack.mjs drop <id> "<why>"
//   node scripts/stack.mjs batch                      the full check on a clean snapshot of HEAD (the check builds first); green tags it `green-<n>` and keeps its built pages
//                                                     in .green/green-<n>/ with the hashes the stale line compares; red lists the stack layers since the last tag
//   node scripts/stack.mjs status
// Publish only a green tag's kept pages, .green/green-<n>/. Exit 1: refused, and why.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync, writeFileSync, readFileSync, symlinkSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = process.env.STACK_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs/loops/stack');
const queueFile = join(dir, 'queue.json');
// The generated paths (GENERATED in lib.mjs) are ignored; one still in the index is removed by `git rm --cached`, which stages its deletion: `done` commits that and never adds one.
const GENERATED = [/^tokens\/tokens\.[a-z]+\.css$/, /^kit\/catalog\.(json|md)$/, /^(jig|demo|site)\/dist\//];
const [cmd, ...rest] = process.argv.slice(2);
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const run = (c, args, cwd = root) => spawnSync(c, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 });
const git = (args, cwd = root) => run('git', args, cwd);
/** Every FAIL line of a check's output with its detail lines (those indented under it, as check.mjs prints them), up to 12 of them; the whole output goes to a file under the temp folder, whose path is printed. */
const failing = (r, what) => {
  const out = r.stdout + r.stderr, lines = out.split('\n'), shown = []; let fails = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!/^FAIL/.test(lines[i])) continue;
    if (++fails > 12) continue;
    const block = [lines[i]]; while (/^\s+\S/.test(lines[i + 1] ?? '')) block.push(lines[++i]);
    shown.push(block.join('\n'));
  }
  const file = join(tmpdir(), `affine-check-${what}-${Date.now()}.log`); writeFileSync(file, out);
  return `${shown.join('\n')}${fails > 12 ? `\n... and ${fails - 12} more FAIL lines` : ''}\nThe whole output: ${file}`;
};
const die = (why) => { console.error(`refused: ${why}`); process.exit(1); };
const flag = (name) => { const i = rest.indexOf(`--${name}`); return i < 0 ? null : rest[i + 1] ?? ''; };
const words = () => { const out = []; for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) i++; else out.push(rest[i]); } return out; };
const list = (text) => (text ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const read = () => (existsSync(queueFile) ? JSON.parse(readFileSync(queueFile, 'utf8')) : { next: 1, green: 0, layers: [] });
const write = (q) => { mkdirSync(dir, { recursive: true }); writeFileSync(queueFile, JSON.stringify(q, null, 2) + '\n'); };
const folder = (l) => join(dir, `${l.id}-${l.slug}`);
const log = (l, text) => appendFileSync(join(folder(l), 'log.md'), `| ${now()} | ${text} |\n`);
const find = (q, id) => q.layers.find((l) => l.id === id) ?? die(`no stack layer ${id}`);
/** Two scopes overlap when one path is the other, or lies under it. */
const under = (a, b) => a === b || a.startsWith(b.endsWith('/') ? b : `${b}/`);
export const overlap = (a, b) => a.some((x) => b.some((y) => under(x, y) || under(y, x)));
const inScope = (path, files) => files.some((f) => under(path, f));
/** A green batch keeps the generated pages it checked: each docs/registry.ts page of kind generated, from the snapshot `from` into .green/<tag>/, with its hash (keepPages in lib.mjs, the hash the stale line compares). */
export async function keep(from, tag, to = join(root, '.green', tag)) {
  const { keepPages } = await import('./lib.mjs');
  const rows = (await import(join(from, 'docs/registry.ts'))).default.pages;
  return keepPages(from, to, rows);
}
const changed = () => git(['status', '--porcelain', '-uall']).stdout.split('\n').filter(Boolean).map((line) => line.slice(3).replace(/^.* -> /, ''));

if (cmd === 'add') {
  const [title] = words(); const files = list(flag('files'));
  if (!title) die('a stack layer needs a title');
  if (!files.length) die('a stack layer declares the paths it may touch: --files a,b');
  const q = read(); const after = list(flag('after'));
  for (const id of after) find(q, id);
  const id = `L-${String(q.next).padStart(3, '0')}`;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const layer = { id, slug, title, files, after, state: 'queued', asked: now() };
  q.layers.push(layer); q.next++; write(q);
  mkdirSync(folder(layer), { recursive: true });
  const say = flag('say');
  writeFileSync(join(folder(layer), 'brief.md'), `# ${id}: ${title}\n\nStatus: record.\n\n${say ? `Asked, in these words: "${say}"\n\n` : ''}Scope: ${files.map((f) => `\`${f}\``).join(', ')}.${after.length ? `\nAfter: ${after.join(', ')}.` : ''}\n`);
  writeFileSync(join(folder(layer), 'log.md'), `| When (UTC) | What |\n|---|---|\n`); log(layer, 'added');
  console.log(`${id} ${title}`);
} else if (cmd === 'start') {
  const q = read(); const l = find(q, rest[0]);
  if (l.state !== 'queued') die(`${l.id} is ${l.state}, not queued`);
  for (const id of l.after) if (find(q, id).state !== 'done') die(`${l.id} comes after ${id}, which is ${find(q, id).state}`);
  const clash = q.layers.find((o) => o.state === 'active' && overlap(o.files, l.files));
  if (clash) die(`${clash.id} is active on paths that overlap (${clash.files.join(', ')}): finish it first, or narrow a scope`);
  // What was already changed or untracked when the stack layer started is not its own: `done` leaves it alone (someone's own file, another session's edit).
  l.state = 'active'; l.base = git(['rev-parse', '--short', 'HEAD']).stdout.trim(); l.started = now(); l.before = changed().filter((path) => !under(path, 'docs/loops/stack')); write(q); log(l, `started at ${l.base}`);
  console.log(`${l.id} active; it may touch ${l.files.join(', ')}`);
} else if (cmd === 'done') {
  const q = read(); const l = find(q, rest[0]);
  if (l.state !== 'active') die(`${l.id} is ${l.state}, not active`);
  // A name `check --only` does not know is refused now, before the build and the static check, with the nearest valid names.
  const only = flag('only');
  if (only) { const names = run('node', ['scripts/check.mjs', '--only', only, '--names-only']); if (names.status) { process.stderr.write(names.stdout + names.stderr); die(`--only ${only} names something check does not know`); } }
  const build = run('npm', ['run', 'build']); if (build.status) { process.stderr.write(build.stdout + build.stderr); die('the build failed'); }
  const still = (r, what) => failing(r, `${l.id}-${what}`);
  const stat = run('node', ['scripts/check.mjs', '--static']); if (stat.status) { console.error(still(stat, 'static')); die('the static check is red'); }
  if (only) { const part = run('node', ['scripts/check.mjs', '--only', only]); if (part.status) { console.error(still(part, 'only')); die(`the tests of ${only} are red`); } }
  const others = q.layers.filter((o) => o.state === 'active' && o.id !== l.id);
  const mine = [], stray = [];
  for (const path of changed()) {
    if ((l.before ?? []).includes(path) && !inScope(path, l.files)) continue;
    // The stack's own records (the queue, every stack layer's brief and log) go in with whichever stack layer finishes next.
    if (GENERATED.some((g) => g.test(path))) continue; // ignored: a staged deletion is in the index already, and `git add` of an ignored path fails the whole add
    if (under(path, 'docs/loops/stack') || inScope(path, l.files)) mine.push(path);
    else if (others.some((o) => inScope(path, o.files))) continue;
    else stray.push(path);
  }
  if (stray.length) die(`changed outside ${l.id}'s scope: ${stray.slice(0, 8).join(', ')}${stray.length > 8 ? ` and ${stray.length - 8} more` : ''}. Widen the scope with a new stack layer, or put them back`);
  l.state = 'done'; l.finished = now(); l.checked = only ? `static, ${only}` : 'static'; write(q); log(l, `done: ${l.checked}`);
  const added = git(['add', '--', ...mine]); if (added.status) { l.state = 'active'; write(q); die(`git add failed, nothing was committed: ${added.stderr.trim()}`); }
  const commit = git(['commit', '-m', `${l.id}: ${l.title}\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`]);
  if (commit.status) { process.stderr.write(commit.stdout + commit.stderr); die('nothing was committed'); }
  l.commit = git(['rev-parse', '--short', 'HEAD']).stdout.trim(); write(q);
  git(['add', '--', 'docs/loops/stack/queue.json']); git(['commit', '--amend', '--no-edit']);
  l.commit = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
  console.log(`${l.id} done at ${l.commit}: ${mine.length} files, ${l.checked}; not yet in a green batch`);
} else if (cmd === 'redo' || cmd === 'drop') {
  const q = read(); const l = find(q, rest[0]); const why = rest[1] ?? die('say why');
  l.state = cmd === 'redo' ? 'queued' : 'dropped'; l.note = why; write(q); log(l, `${cmd}: ${why}`); console.log(`${l.id} ${l.state}`);
} else if (cmd === 'undo') {
  const q = read(); const l = find(q, rest[0]);
  if (l.state !== 'done' || !l.commit) die(`${l.id} has no commit to undo`);
  const found = git(['log', '--format=%h', `--grep=^${l.id}: `, '-n', '1']).stdout.trim();
  const r = git(['revert', '--no-edit', found || l.commit]); if (r.status) { git(['revert', '--abort']); die(`the revert of ${l.id} does not apply cleanly: a later stack layer changed the same lines`); }
  const q2 = read(); const l2 = find(q2, l.id); l2.state = 'queued'; l2.note = 'undone'; write(q2); log(l2, 'undone'); git(['add', '--', 'docs/loops/stack']); git(['commit', '-m', `${l.id}: undone, back in the queue\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`]);
  console.log(`${l.id} undone and queued`);
} else if (cmd === 'batch') {
  const q = read(); const head = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
  const at = join(root, '.claude/worktrees', 'batch');
  if (existsSync(at)) git(['worktree', 'remove', '--force', at]);
  const add = git(['worktree', 'add', '--detach', at, 'HEAD']); if (add.status) die(add.stderr.trim());
  try { symlinkSync(join(root, 'node_modules'), join(at, 'node_modules')); } catch { /* there already */ }
  // The snapshot has no generated file (D63): the check builds them first, and the pages it checked are the ones kept below.
  const started = Date.now(); const check = run('npm', ['run', 'check'], at); const out = check.stdout + check.stderr;
  const passes = (out.match(/^pass/gm) ?? []).length, fails = out.split('\n').filter((line) => /^FAIL/.test(line));
  const since = q.layers.filter((l) => l.state === 'done' && !l.green).map((l) => l.id);
  if (check.status || fails.length) { git(['worktree', 'remove', '--force', at]); console.error(failing(check, head)); die(`the batch at ${head} is red: ${fails.length} FAIL, ${passes} passes, ${Math.round((Date.now() - started) / 1000)} s. Stack layers since the last green: ${since.join(', ') || 'none'}`); }
  // The check takes minutes and the queue may have moved meanwhile (a stack layer started): read it again, and mark only the stack layers that were done when the snapshot was taken.
  // The number comes from the tags as well as the counter: a write from another command that read the queue before this batch ended can roll the counter back (green-35 was first printed as green-34).
  const tagged = git(['tag', '--list', 'green-*']).stdout.split('\n').map((t) => Number(t.slice(6))).filter(Number.isFinite);
  const fresh = read(); fresh.green = Math.max(fresh.green ?? 0, ...tagged) + 1; const tag = `green-${fresh.green}`;
  let kept;
  try { kept = await keep(at, tag); } catch (error) { git(['worktree', 'remove', '--force', at]); die(`the batch at ${head} is green, but its pages could not be kept: ${error.message}. Nothing was tagged`); }
  git(['worktree', 'remove', '--force', at]);
  const tagged2 = git(['tag', tag, head]); if (tagged2.status) die(`the batch at ${head} is green, but the tag ${tag} could not be made: ${tagged2.stderr.trim()}`);
  for (const l of fresh.layers) if (since.includes(l.id)) { l.green = tag; log(l, `in ${tag}`); }
  write(fresh); git(['add', '--', 'docs/loops/stack']); git(['commit', '-m', `${tag}: the full check at ${head}, ${passes} passes\n\nCo-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`]);
  console.log(`${tag} at ${head}: ${passes} passes, 0 FAIL, ${Math.round((Date.now() - started) / 1000)} s; stack layers ${since.join(', ') || 'none'}`);
  console.log(`the pages to publish from ${tag}, with the hash to write as published in docs/registry.ts:\n${kept.map((k) => `  ${k.file}  ${k.hash}  ${k.title}`).join('\n')}`);
} else if (cmd === 'status') {
  const q = read();
  for (const l of q.layers) if (l.state !== 'dropped') console.log(`${l.id}  ${l.state.padEnd(7)} ${(l.green ?? (l.commit ? 'not green' : '')).padEnd(10)} ${l.title}${l.note ? `  (${l.note})` : ''}`);
  if (!q.layers.length) console.log('the stack is empty');
} else if (cmd) die(`no command ${cmd}`);
