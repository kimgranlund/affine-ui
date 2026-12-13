// The work stack: sequential, iterative work in ONE tree, the one the dev server serves, with no worktree per piece of work.
// A stack layer is one small change with one purpose. It has a folder, docs/loops/stack/<id>-<slug>/ (its brief, in the words it was asked in, and its log),
// a declared scope (the paths it may touch) and, when done, one commit. The queue, docs/loops/stack/queue.json, holds every stack layer in order.
// New work is always a new stack layer: nothing is added to one that is active. A change to a base goes in as its own stack layer, and `redo` marks what rests on it.
// Two stack layers are active together only when their scopes do not overlap. Generated files are not in git (D63): `done` builds them for its checks and commits none.
//   node scripts/stack.mjs add "<title>" --files a,b [--after L-001,L-002] [--say "<the words it was asked in>"]
//   node scripts/stack.mjs start <id>                 refuses when an active stack layer's scope overlaps, or one it comes after is not done
//   node scripts/stack.mjs done <id>... [--only a,b] [--only <id>:c]
//                                                     one or several active stack layers: names validated first, one build, one static check, one run of every name given (a red one prints each FAIL
//                                                     with its detail, and commits nothing), then one commit per stack layer in order, only its own paths. A name with `<id>:` belongs to that stack layer's record.
//                                                     Paths in the tested tree that no commit holds (another active stack layer's, or there before) are printed. After a crash, run the same command again.
//   node scripts/stack.mjs snapshot <id>              a throwaway worktree of HEAD with only that stack layer's changed, new and deleted paths laid over it; prints its path; commits nothing, touches no queue state
//   node scripts/stack.mjs snapshot --remove <path>  removes one copy this script made (its folder or its tree; any other path is refused: only an `affine-snap-<id>-*` worktree of this repo) and prunes the record; a builder removes its copies so, never by git
//   node scripts/stack.mjs snapshot --sweep [--all]   removes every `affine-snap-*` copy whose stack layer is not active (done, dropped or unknown), printing each, but spares a done stack layer's copy made more than a second after it was done (in use); a copy that cannot be removed is named on stderr; --all removes the active ones' too. `done` and `batch` sweep so at their end
//   node scripts/stack.mjs test <id> [--only a,b] [--static]   the check in such a copy (the whole check when neither flag is given), then removes the copy: a builder tests its own stack layer, not the tree
//   node scripts/stack.mjs redo <id> "<why>"          a done stack layer whose base moved: back to queued, its commit kept
//   node scripts/stack.mjs undo <id>                  revert a done stack layer's commit; it goes back to queued
//   node scripts/stack.mjs drop <id> "<why>"
//   node scripts/stack.mjs batch [--fewer "<why>"]    the full check on a clean snapshot of HEAD (the check builds first); green tags it `green-<n>` and keeps its built pages
//                                                     in .green/green-<n>/ with the hashes the stale line compares and its whole output (check.log); red lists the stack layers since the last tag.
//                                                     Fewer pass lines than the last green, in all or in one engine, is refused with no FAIL (a line that did not print either did not run or was lost when the check exited), unless --fewer says why
//   node scripts/stack.mjs status
// Every write of the queue also rewrites the working tree's docs/STATE.digest.md from the tree's sources (scripts/state-digest.mjs; the root CLAUDE.md imports it in place of STATE.md). `done`, `undo` and `batch` commit instead a digest built from the sources as the commit holds them:
// STATE.md and package.json as HEAD has them (or as the commit itself writes them, when a scope holds one) and the queue being committed, so an uncommitted edit of STATE.md is never in a commit and no commit holds a digest its own sources disagree with.
// The digest is the stack's own file, as docs/loops/stack is: `start` does not count it among what was changed before, `done` does not refuse it, and `test`'s copy gets one written from the copy's own sources.
// A locked screen: `done` and `test` pass --webkit-owed to check.mjs, so WebKit not run is a `skip` line and the stack layer is committed with `webkitOwed: true` (log, queue, `status`;
// "WebKit owed to the batch"). `batch` never passes it, refuses on a locked screen, prints the owed stack layers, and a green batch clears their mark. Commits end with COAUTHOR.
// Publish only a green tag's kept pages, .green/green-<n>/. Exit 1: refused, and why.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, appendFileSync, writeFileSync, readFileSync, symlinkSync, rmSync, cpSync, realpathSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { writeDigest, digestFor, digestFrom, DIGEST } from './state-digest.mjs'; // docs/STATE.digest.md, rewritten with every write of the queue (L-280)
import { OWED_FLAG, skipsIn, passCounts, fewerThan, endsPassed, END_PASSED } from './gate.mjs'; // the flag, what a check's skip lines mean, and its pass lines counted

const root = process.env.STACK_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs/loops/stack');
const queueFile = join(dir, 'queue.json');
// The generated paths (GENERATED in build/outputs.mjs) are ignored; one still in the index is removed by `git rm --cached`, which stages its deletion: `done` commits that and never adds one.
/** The co-author line of every commit this script makes. */
const COAUTHOR = 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>';
/** `done` and `test` pass OWED_FLAG to check.mjs: on a locked screen (and only then) WebKit is a `skip` line saying it is owed, not a FAIL. `batch` never passes it. Every other skip line is a check that did not run, and is refused though the check exits 0. */
const unrun = (out) => { const { refused } = skipsIn(out); return refused.length ? `the check did not run everything: ${refused.join(' | ')}` : null; };
const GENERATED = [/^tokens\/tokens\.[a-z]+\.css$/, /^kit\/catalog\.(json|md)$/, /^(jig|demo|site)\/dist\//, /^dist\//];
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
const BOOLEAN = new Set(['static', 'sweep', 'all']); // flags that take no value
const VALUED = new Set(['only', 'files', 'after', 'say', 'remove', 'fewer']); // flags that take one
for (const w of rest) if (w.startsWith('--') && !BOOLEAN.has(w.slice(2)) && !VALUED.has(w.slice(2))) { console.error(`refused: unknown flag ${w}; the flags are ${[...BOOLEAN, ...VALUED].map((f) => `--${f}`).join(', ')}`); process.exit(1); }
const flag = (name) => { const i = rest.indexOf(`--${name}`); return i < 0 ? null : BOOLEAN.has(name) ? '' : rest[i + 1] ?? ''; };
const flagAll = (name) => rest.flatMap((w, i) => (w === `--${name}` ? [rest[i + 1] ?? ''] : []));
const words = () => { const out = []; for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) { if (!BOOLEAN.has(rest[i].slice(2))) i++; } else out.push(rest[i]); } return out; };
const list = (text) => (text ?? '').split(',').map((s) => s.trim()).filter(Boolean);

const read = () => (existsSync(queueFile) ? JSON.parse(readFileSync(queueFile, 'utf8')) : { next: 1, green: 0, layers: [] });
// The digest follows the queue; a root with no STATE.md (a fixture's) has none. A missing heading or version is refused before the queue is written, never after.
const write = (q) => { try { digestFor(root, q); } catch (error) { die(`${error.message}; the queue was not written`); } mkdirSync(dir, { recursive: true }); writeFileSync(queueFile, JSON.stringify(q, null, 2) + '\n'); writeDigest(root, q); };
const digestPaths = () => (existsSync(join(root, DIGEST)) ? [DIGEST] : []); // staged and committed with the queue
/** The digest of what a commit will hold: each source as `inCommit` paths have it in the work tree (the commit writes it), any other as HEAD has it; the queue as the work tree has it, which the commit holds. Null where a source is missing. */
const committedDigest = (inCommit) => digestFrom((p) => {
  if (p === 'docs/loops/stack/queue.json' || inCommit.includes(p)) return existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null;
  const shown = git(['show', `HEAD:${p}`]); return shown.status === 0 ? shown.stdout : null;
});
/** Runs `commit` with the digest file holding `committedDigest(inCommit)`, then puts the tree's own digest (from the tree's sources) back, whatever `commit` did; `commit` returns, it must not exit. */
const withCommittedDigest = (inCommit, commit) => {
  let text = null; try { text = committedDigest(inCommit); } catch (error) { die(`${error.message}; nothing was committed`); }
  if (text === null) return commit();
  writeFileSync(join(root, DIGEST), text);
  try { return commit(); } finally { try { writeDigest(root); } catch { /* the tree's STATE.md lost a heading since: the check says so */ } }
};
const folder = (l) => join(dir, `${l.id}-${l.slug}`);
const log = (l, text) => appendFileSync(join(folder(l), 'log.md'), `| ${now()} | ${text} |\n`);
const find = (q, id) => q.layers.find((l) => l.id === id) ?? die(`no stack layer ${id}`);
/** Two scopes overlap when one path is the other, or lies under it. */
const under = (a, b) => a === b || a.startsWith(b.endsWith('/') ? b : `${b}/`);
export const overlap = (a, b) => a.some((x) => b.some((y) => under(x, y) || under(y, x)));
const inScope = (path, files) => files.some((f) => under(path, f));
/** A green batch keeps the generated pages it checked: each docs/registry.ts page of kind generated, from the snapshot `from` into .green/<tag>/, with its hash (keepPages in build/outputs.mjs, the hash the stale line compares). */
export async function keep(from, tag, to = join(root, '.green', tag)) {
  const { keepPages } = await import('./build/outputs.mjs');
  const rows = (await import(join(from, 'docs/registry.ts'))).default.pages;
  return keepPages(from, to, rows);
}
/** The tree's changes, one per path: index and work-tree status letters, the path, and for a rename the old path. */
const status = () => git(['status', '--porcelain', '-uall']).stdout.split('\n').filter(Boolean).map((line) => { const p = line.slice(3), at = p.indexOf(' -> '); return { x: line[0], y: line[1], path: at < 0 ? p : p.slice(at + 4), orig: at < 0 ? null : p.slice(0, at) }; });
const changed = () => status().map((e) => e.path);
/** The commit of a stack layer since it started (its subject begins with its id), or ''. The queue's own `commit` is the hash before the amend, so the log decides. */
const committedAs = (l) => (l.base ? git(['log', `${l.base}..HEAD`, '--format=%h', `--grep=^${l.id}: `, '-n', '1']).stdout.trim() : '');
/** `--only a,b` names for every stack layer given, `--only <id>:a,b` for one; `all` is the first kind, `per` the second, `union` every name once. */
const onlyOf = (ids) => {
  const all = new Set(), per = new Map();
  for (const v of flagAll('only')) {
    const m = /^(L-\d+):(.*)$/.exec(v);
    if (!m) { for (const n of list(v)) all.add(n); continue; }
    if (!ids.includes(m[1])) die(`--only ${v} names ${m[1]}, which is not one of ${ids.join(', ')}`);
    per.set(m[1], new Set([...(per.get(m[1]) ?? []), ...list(m[2])]));
  }
  return { all, per, union: new Set([...all, ...[...per.values()].flatMap((x) => [...x])]) };
};

/** A clean worktree of HEAD at `at` (one already there is removed first), with the checkout's node_modules linked; the one snapshot `batch`, `snapshot` and `test` share. */
const snapshotAt = (at) => {
  if (existsSync(at)) git(['worktree', 'remove', '--force', at]);
  const add = git(['worktree', 'add', '--detach', at, 'HEAD']); if (add.status !== 0) die(add.stderr.trim());
  try { symlinkSync(join(root, 'node_modules'), join(at, 'node_modules')); } catch { /* there already */ }
};
const dropSnapshot = (base) => { git(['worktree', 'remove', '--force', join(base, 'tree')]); rmSync(base, { recursive: true, force: true }); git(['worktree', 'prune']); };
/** The copies this script made that this repo still lists as worktrees: `affine-snap-<id>-*` folders of the temp folder, each with its tree; the stack layer's id in the name. */
const copies = () => {
  const tmp = realpathSync(tmpdir());
  return git(['worktree', 'list', '--porcelain']).stdout.split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9))
    .map((tree) => ({ tree, m: /^(.*\/affine-snap-(L-\d+)-[^/]+)\/tree$/.exec(tree) })).filter((c) => c.m && dirname(c.m[1]) === tmp)
    .map((c) => ({ tree: c.tree, base: c.m[1], layer: c.m[2] }));
};
/** Removes the copies whose stack layer is not active (all of them with `all`), printing each. A copy of an active stack layer stays. Returns the ones removed. */
const sweep = (all = false) => {
  const layers = read().layers, active = new Set(layers.filter((l) => l.state === 'active').map((l) => l.id)), gone = [];
  for (const c of copies()) {
    if (!all && (active.has(c.layer) || inUse(c, layers.find((l) => l.id === c.layer)))) continue;
    try { dropSnapshot(c.base); gone.push(c); console.log(`removed ${c.layer}'s copy ${c.base}`); } catch (error) { console.error(`could not remove ${c.layer}'s copy ${c.base}: ${error.message.split('\n')[0]}`); }
  }
  return gone;
};
/** A done stack layer's copy made after the stack layer was done is in use by someone (a review's probe, a later test): the copy's birth is more than a second past its `finished`, which is written to the second. A running process is not looked for. */
const inUse = (c, layer) => {
  if (layer?.state !== 'done' || !layer.finished) return false;
  let st; try { st = statSync(c.base); } catch { return false; } // a folder that is gone (git still lists its worktree) is not in use
  const born = st.birthtimeMs || st.mtimeMs;
  return born > Date.parse(layer.finished) + 1000;
};
/** A throwaway snapshot of HEAD in its own temp folder, overlaid with one stack layer's changed, new and deleted paths from the working tree (those in its scope, a rename's old path as a deletion). Touches no queue state. */
const layerSnapshot = (l) => {
  const base = mkdtempSync(join(tmpdir(), `affine-snap-${l.id}-`)), at = join(base, 'tree');
  try { snapshotAt(at); } catch (error) { rmSync(base, { recursive: true, force: true }); throw error; }
  const carried = [];
  for (const e of status()) {
    if (GENERATED.some((g) => g.test(e.path))) continue;
    if (!inScope(e.path, l.files) && !(e.orig && inScope(e.orig, l.files))) continue;
    for (const path of [e.path, e.orig].filter(Boolean)) {
      const from = join(root, path), to = join(at, path);
      if (existsSync(from)) { mkdirSync(dirname(to), { recursive: true }); cpSync(from, to); carried.push(path); } else { rmSync(to, { force: true, recursive: true }); carried.push(`${path} (deleted)`); }
    }
  }
  // The digest is the stack's own file: the copy's is written from the copy's own sources (its own state-digest.mjs), as it would be committed.
  if (existsSync(join(at, DIGEST))) run('node', ['scripts/state-digest.mjs'], at);
  return { base, at, carried };
};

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
  l.state = 'active'; l.base = git(['rev-parse', '--short', 'HEAD']).stdout.trim(); l.started = now(); l.before = changed().filter((path) => !under(path, 'docs/loops/stack') && path !== DIGEST); write(q); log(l, `started at ${l.base}`);
  console.log(`${l.id} active; it may touch ${l.files.join(', ')}`);
} else if (cmd === 'done') {
  const ids = [...new Set(words())];
  if (!ids.length) die('name the stack layers to finish: done <id>... [--only a,b | --only <id>:a,b]');
  const q = read(); const layers = ids.map((id) => find(q, id));
  const spec = onlyOf(ids);
  // A stack layer already committed (a rerun after a crash, or one finished by hand) is skipped when several are named; one that says done and has no commit of its own in the log was never committed: it goes back to active.
  const skipped = [], todo = [];
  for (const l of layers) {
    if (l.state === 'done' && committedAs(l)) { if (ids.length === 1) die(`${l.id} is done, not active`); skipped.push(l); const h = committedAs(l); if (!l.commit) { l.commit = h; write(q); } console.log(`${l.id} is already done at ${h}`); continue; }
    if (l.state === 'done') { l.state = 'active'; console.log(`${l.id} was marked done and has no commit: finishing it`); }
    if (l.state !== 'active') die(`${l.id} is ${l.state}, not active`);
    todo.push(l);
  }
  if (!todo.length) process.exit(0);
  for (const a of todo) for (const b of todo) if (a.id < b.id && overlap(a.files, b.files)) die(`${a.id} and ${b.id} have scopes that overlap: finish them one at a time`);
  const tag = todo.map((l) => l.id).join('+');
  // A name `check --only` does not know is refused now, before the build and the static check, with the nearest valid names.
  let webkitOwed = false;
  const union = [...spec.union];
  const only = union.join(',');
  if (only) { const names = run('node', ['scripts/check.mjs', '--only', only, '--names-only']); if (names.status !== 0) { process.stderr.write(names.stdout + names.stderr); die(`--only ${only} names something check does not know`); } }
  const build = run('npm', ['run', 'build']); if (build.status !== 0) { process.stderr.write(build.stdout + build.stderr); die('the build failed'); }
  const stat = run('node', ['scripts/check.mjs', '--static']); if (stat.status !== 0) { console.error(failing(stat, `${tag}-static`)); die('the static check is red'); }
  if (unrun(stat.stdout)) die(unrun(stat.stdout));
  if (only) { const part = run('node', ['scripts/check.mjs', '--only', only, OWED_FLAG]); if (part.status !== 0) { console.error(failing(part, `${tag}-only`)); die(`the tests of ${only} are red`); } if (unrun(part.stdout)) die(unrun(part.stdout)); webkitOwed = skipsIn(part.stdout).owed; }
  // The paths of the tree that was tested and are in no commit below: another active stack layer's, or changed before these started. Anything else outside every scope is refused; the stack's own records and the digest are committed below, with each.
  const others = q.layers.filter((o) => o.state === 'active' && !todo.some((t) => t.id === o.id));
  const present = [], stray = [];
  for (const path of changed()) {
    if (GENERATED.some((g) => g.test(path)) || under(path, 'docs/loops/stack') || path === DIGEST) continue; // ignored; the stack's own records and the digest are committed below
    if (todo.some((l) => inScope(path, l.files))) continue;
    if (todo.every((l) => (l.before ?? []).includes(path))) { present.push(`${path} (changed before ${tag} started)`); continue; }
    const o = others.find((x) => inScope(path, x.files));
    if (o) { present.push(`${path} (in the scope of ${o.id}, active)`); continue; }
    stray.push(path);
  }
  if (stray.length) die(`changed outside ${todo.map((l) => l.id).join(', ')}'s scope: ${stray.slice(0, 8).join(', ')}${stray.length > 8 ? ` and ${stray.length - 8} more` : ''}. Widen the scope with a new stack layer, or put them back`);
  if (present.length) console.log(`in the tested tree, in no commit below (the stack's records and the digest are in each):\n${present.map((x) => `  ${x}`).join('\n')}`);
  const queuePath = 'docs/loops/stack/queue.json';
  const finished = [];
  for (const [i, l] of todo.entries()) {
    const names = [...new Set([...spec.all, ...(spec.per.get(l.id) ?? [])])].join(',');
    // One stack layer's state at a time, so each commit's queue shows the later ones still active.
    l.state = 'done'; l.finished = now(); l.checked = names ? `static, ${names}` : 'static'; if (webkitOwed && names) { l.webkitOwed = true; l.checked += ', WebKit owed'; } else delete l.webkitOwed; write(q); log(l, `done: ${l.checked}`);
    const own = `docs/loops/stack/${l.id}-${l.slug}`;
    const mine = [], seen = new Set(), unstaged = new Set(status().filter((e) => e.y !== ' ').flatMap((e) => [e.path, e.orig ?? e.path]));
    const take = (path) => { if (!seen.has(path)) { seen.add(path); mine.push(path); } };
    for (const e of status()) {
      if (GENERATED.some((g) => g.test(e.path))) { if (i === 0 && e.x === 'D') take(e.path); continue; } // a staged deletion of a generated file goes in with the first
      if (e.path === DIGEST) { take(e.path); continue; } // the digest goes in with the queue, whichever stack layer's commit it falls in
      const stack = under(e.path, 'docs/loops/stack');
      if (stack ? (e.path === queuePath || under(e.path, own) || (i === 0 && !todo.some((t) => under(e.path, `docs/loops/stack/${t.id}-${t.slug}`)))) : inScope(e.path, l.files)) { take(e.path); if (e.orig) take(e.orig); }
    }
    if (digestPaths().length) take(DIGEST); // always: the digest committed is the one built from the commit's sources, which may be HEAD's own
    // Only these paths: whatever else is staged stays staged and out of the commit.
    const made = withCommittedDigest(mine, () => {
      const added = git(['add', '-A', '--', ...mine.filter((m) => unstaged.has(m) || m === DIGEST)]); // a path staged by an earlier, interrupted run needs no add
      return added.status !== 0 ? { added } : { commit: git(['commit', '-m', `${l.id}: ${l.title}\n\n${COAUTHOR}`, '--', ...mine]) };
    });
    const added = made.added ?? { status: 0 };
    if (added.status !== 0) { l.state = 'active'; write(q); die(`git add failed for ${l.id}, nothing of it was committed${finished.length ? ` (committed: ${finished.map((f) => f.id).join(', ')}; run the same command again)` : ''}: ${added.stderr.trim()}`); }
    const commit = made.commit;
    if (commit.status !== 0) { process.stderr.write(commit.stdout + commit.stderr); l.state = 'active'; write(q); die(`nothing of ${l.id} was committed${finished.length ? ` (committed: ${finished.map((f) => f.id).join(', ')}; run the same command again)` : ''}`); }
    l.commit = git(['rev-parse', '--short', 'HEAD']).stdout.trim(); write(q);
    withCommittedDigest([], () => { git(['add', '--', queuePath, ...digestPaths()]); git(['commit', '--amend', '--no-edit', '--only', '--', queuePath, ...digestPaths()]); }); // HEAD now holds the stack layer's own paths
    l.commit = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
    finished.push({ id: l.id, files: mine.length });
    console.log(`${l.id} done at ${l.commit}: ${mine.length} files, ${l.checked}; not yet in a green batch${l.webkitOwed ? '; WebKit owed to the batch' : ''}`);
  }
  sweep(); // the copies of the stack layers no longer active
} else if (cmd === 'snapshot' && (flag('remove') !== null || flag('sweep') !== null)) {
  if (flag('sweep') !== null) { const gone = sweep(flag('all') !== null); console.log(`${gone.length} copies removed`); }
  else {
    const given = flag('remove') || die('snapshot --remove <path>: which copy');
    let path; try { path = realpathSync(given); } catch { path = given; }
    const c = copies().find((x) => x.tree === path || x.base === path) ?? die(`${given} is not a snapshot copy of this repo (only an affine-snap-<id>-* worktree this script made, listed by git worktree list)`);
    dropSnapshot(c.base); console.log(`removed ${c.layer}'s copy ${c.base}`);
  }
} else if (cmd === 'snapshot' || cmd === 'test') {
  const l = find(read(), words()[0] ?? die(`${cmd} <id>: which stack layer`));
  const snap = layerSnapshot(l);
  if (cmd === 'snapshot') { console.log(snap.at); console.error(`HEAD plus ${l.id}'s ${snap.carried.length} paths: ${snap.carried.join(', ') || 'none'}; remove it with: node scripts/stack.mjs snapshot --remove ${snap.at}`); }
  else {
    // The check runs in the copy and the copy is removed after, red or green; nothing is committed and the queue is not read again or written.
    const only = flag('only'), started = Date.now(); let red = '', owed = false;
    try {
      const sh = (args) => { const r = run('node', ['scripts/check.mjs', ...args, ...(args.includes('--static') || args.includes('--names-only') ? [] : [OWED_FLAG])], snap.at); if (skipsIn(r.stdout).owed) owed = true; return r.status === 0 && unrun(r.stdout) ? { ...r, status: 1, stdout: `${r.stdout}\nFAIL  ${unrun(r.stdout)}\n` } : r; };
      if (only) { const names = sh(['--only', only, '--names-only']); if (names.status !== 0) red = names.stdout + names.stderr; }
      if (!red && (flag('static') !== null || !only)) { const r = sh(flag('static') !== null ? ['--static'] : []); if (r.status !== 0) red = failing(r, `${l.id}-test-static`); else console.log(`${(r.stdout.match(/^pass/gm) ?? []).length} passes${flag('static') !== null ? ', static' : ', the whole check'}`); }
      if (!red && only) { const r = sh(['--only', only]); if (r.status !== 0) red = failing(r, `${l.id}-test-only`); else console.log(`${(r.stdout.match(/^pass/gm) ?? []).length} passes, --only ${only}`); }
    } finally { dropSnapshot(snap.base); }
    if (red) { console.error(red); die(`${l.id} alone is red (${Math.round((Date.now() - started) / 1000)} s)`); }
    console.log(`${l.id} alone is green: ${snap.carried.length} paths carried over, ${Math.round((Date.now() - started) / 1000)} s; nothing was committed${owed ? '; WebKit owed to the batch' : ''}`);
  }
} else if (cmd === 'redo' || cmd === 'drop') {
  const q = read(); const l = find(q, rest[0]); const why = rest[1] ?? die('say why');
  l.state = cmd === 'redo' ? 'queued' : 'dropped'; l.note = why; write(q); log(l, `${cmd}: ${why}`); console.log(`${l.id} ${l.state}`);
} else if (cmd === 'undo') {
  const q = read(); const l = find(q, rest[0]);
  if (l.state !== 'done' || !l.commit) die(`${l.id} has no commit to undo`);
  const found = git(['log', '--format=%h', `--grep=^${l.id}: `, '-n', '1']).stdout.trim();
  if (digestPaths().length) git(['checkout', 'HEAD', '--', DIGEST]); // the stack's own file: a tree digest ahead of HEAD's would stop the revert
  const r = git(['revert', '--no-edit', found || l.commit]); if (r.status) { git(['revert', '--abort']); try { writeDigest(root); } catch { /* as above */ } die(`the revert of ${l.id} does not apply cleanly: a later stack layer changed the same lines`); }
  const q2 = read(); const l2 = find(q2, l.id); l2.state = 'queued'; l2.note = 'undone'; write(q2); log(l2, 'undone'); withCommittedDigest([], () => { git(['add', '--', 'docs/loops/stack', ...digestPaths()]); git(['commit', '-m', `${l.id}: undone, back in the queue\n\n${COAUTHOR}`]); });
  console.log(`${l.id} undone and queued`);
} else if (cmd === 'batch') {
  const q = read(); const head = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
  const at = join(root, '.claude/worktrees', 'batch');
  const owedIds = q.layers.filter((l) => l.webkitOwed && l.state === 'done').map((l) => l.id);
  if (owedIds.length) console.log(`WebKit owed by ${owedIds.join(', ')}: this batch runs it, and refuses on a locked screen`);
  snapshotAt(at);
  // The snapshot has no generated file (D63): the check builds them first, and the pages it checked are the ones kept below.
  const started = Date.now(); const check = run('npm', ['run', 'check'], at); const out = check.stdout + check.stderr;
  // The whole output is kept whatever the outcome, so a green batch can be read back: a line that did not print did not run.
  mkdirSync(join(root, '.green'), { recursive: true }); const kept1 = join(root, '.green', `check-${head}.log`); writeFileSync(kept1, out);
  const counts = passCounts(out), passes = counts.total, fails = out.split('\n').filter((line) => /^FAIL/.test(line));
  // The last green's counts are the queue's (stored by each green batch); with none stored the compare is skipped, and a refusal for fewer lines says so.
  const lastTag = q.green ? `green-${q.green}` : '';
  const last = q.greenCounts ?? null;
  const fewer = flag('fewer'), dropped = fewerThan(counts, last);
  const since = q.layers.filter((l) => l.state === 'done' && !l.green).map((l) => l.id);
  const notRun = skipsIn(out).owed ? 'the check did not run everything: WebKit, which a batch runs' : unrun(out);
  if (check.status === 0 && !fails.length && notRun) { git(['worktree', 'remove', '--force', at]); die(`the batch at ${head} has no FAIL, and ${notRun}. Nothing was tagged; the whole output is ${kept1}`); }
  if (check.status !== 0 || fails.length) { git(['worktree', 'remove', '--force', at]); console.error(failing(check, head)); die(`the batch at ${head} is red${check.status === null ? ` (the check was killed by ${check.signal})` : ''}: ${fails.length} FAIL, ${passes} passes, ${Math.round((Date.now() - started) / 1000)} s. Stack layers since the last green: ${since.join(', ') || 'none'}`); }
  // A check that exited 0 but did not print its end line last on stdout was cut short (killed, or its tail lost on exit): nothing is tagged on it. A warning on stderr after the end line is not a cut (L-158).
  if (!endsPassed(check.stdout)) { git(['worktree', 'remove', '--force', at]); die(`the batch at ${head} exited 0 with no FAIL, but its stdout does not end with the end line of a full pass ("${END_PASSED}"): the check ended early or its tail was lost. Nothing was tagged; the whole output is ${kept1}`); }
  if (!last) console.log(`no counts are stored from a last green: the pass lines were not compared with it`);
  if (dropped.length && !fewer) { git(['worktree', 'remove', '--force', at]); die(`the batch at ${head} has no FAIL, but fewer lines passed than at ${lastTag || 'the last green'}: ${dropped.join('; ')}. A line that did not print either did not run or was lost when the check exited; the whole output is ${kept1}. Nothing was tagged. If lines were removed on purpose, run batch --fewer "<why>"`); }
  // The check takes minutes and the queue may have moved meanwhile (a stack layer started): read it again, and mark only the stack layers that were done when the snapshot was taken.
  // The number comes from the tags as well as the counter: a write from another command that read the queue before this batch ended can roll the counter back (green-35 was first printed as green-34).
  const tagged = git(['tag', '--list', 'green-*']).stdout.split('\n').map((t) => Number(t.slice(6))).filter(Number.isFinite);
  const fresh = read(); fresh.green = Math.max(fresh.green ?? 0, ...tagged) + 1; const tag = `green-${fresh.green}`;
  let kept;
  try { kept = await keep(at, tag); cpSync(join(at, 'dist/packages'), join(root, '.green', tag, 'packages'), { recursive: true }); } catch (error) { git(['worktree', 'remove', '--force', at]); die(`the batch at ${head} is green, but its pages or packages could not be kept: ${error.message}. Nothing was tagged`); }
  git(['worktree', 'remove', '--force', at]);
  try { cpSync(kept1, join(root, '.green', tag, 'check.log')); } catch (error) { die(`the batch at ${head} is green, but its output could not be kept in .green/${tag}/: ${error.message}. Nothing was tagged`); }
  const tagged2 = git(['tag', tag, head]); if (tagged2.status) die(`the batch at ${head} is green, but the tag ${tag} could not be made: ${tagged2.stderr.trim()}`);
  for (const l of fresh.layers) if (since.includes(l.id) || (l.webkitOwed && l.state === 'done' && owedIds.includes(l.id))) { l.green = tag; if (l.webkitOwed) { delete l.webkitOwed; log(l, `in ${tag}: WebKit ran, no longer owed`); } else log(l, `in ${tag}`); }
  fresh.greenCounts = counts;
  write(fresh); withCommittedDigest([], () => { git(['add', '--', 'docs/loops/stack', ...digestPaths()]); git(['commit', '-m', `${tag}: the full check at ${head}, ${passes} passes${dropped.length ? `\n\nFewer than the last green (${dropped.join('; ')}), by --fewer: ${fewer}` : ''}\n\n${COAUTHOR}`]); });
  rmSync(kept1, { force: true });
  console.log(`${tag} at ${head}: ${passes} passes (chromium ${counts.chromium}, firefox ${counts.firefox}, webkit ${counts.webkit}), 0 FAIL, ${Math.round((Date.now() - started) / 1000)} s; stack layers ${since.join(', ') || 'none'}${dropped.length ? `; fewer than the last green, by --fewer: ${fewer}` : ''}; the whole output is .green/${tag}/check.log`);
  console.log(`the three npm packages, built by the same check: .green/${tag}/packages/tokens, kit and catalog (release the tokens first, then the kit, then the catalog, at the user's word)`);
  console.log(`the pages to publish from ${tag}, with the hash to write as published in docs/registry.ts:\n${kept.map((k) => `  ${k.file}  ${k.hash}  ${k.title}`).join('\n')}`);
  try { sweep(); } catch (error) { console.error(`the copies of stack layers no longer active were not swept: ${error.message.split('\n')[0]}`); } // after the report, so a failed sweep never costs it
} else if (cmd === 'status') {
  const q = read();
  for (const l of q.layers) if (l.state !== 'dropped') console.log(`${l.id}  ${l.state.padEnd(7)} ${(l.green ?? (l.commit ? 'not green' : '')).padEnd(10)} ${l.webkitOwed ? '[WebKit owed] ' : ''}${l.title}${l.note ? `  (${l.note})` : ''}`);
  if (!q.layers.length) console.log('the stack is empty');
} else if (cmd) die(`no command ${cmd}`);
