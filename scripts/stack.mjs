// The work stack: sequential, iterative work, by default in ONE tree, the one the dev server serves; a stack layer started with --worktree is built in a worktree of its own (L-294).
// A stack layer is one small change with one purpose. It has a folder, docs/loops/stack/<id>-<slug>/ (its brief, in the words it was asked in, and its log),
// a declared scope (the paths it may touch) and, when done, one commit. The queue, docs/loops/stack/queue.json, holds every stack layer in order.
// New work is always a new stack layer: nothing is added to one that is active. A change to a base goes in as its own stack layer, and `redo` marks what rests on it.
// Two stack layers are active together only when their scopes do not overlap. Generated files are not in git (D63): `done` builds them for its checks and commits none.
//   node scripts/stack.mjs add "<title>" --files a,b [--after L-001,L-002] [--say "<the words it was asked in>"]
//   node scripts/stack.mjs start <id> [--worktree]    refuses when an active stack layer's scope overlaps, or one it comes after is not done. --worktree makes .claude/worktrees/stack-<id> on the branch stack/<id> from HEAD
//                                                     (node_modules linked), prints its path and records it: the builder works there, and runs this script from the main checkout, never from the worktree
//   node scripts/stack.mjs done <id>... [--only a,b] [--only <id>:c]
//                                                     one or several active stack layers: names validated first, one build, one static check, one run of every name given (a red one prints each FAIL
//                                                     with its detail, and commits nothing), then one commit per stack layer in order, only its own paths. A name with `<id>:` belongs to that stack layer's record.
//                                                     Paths in the tested tree that no commit holds (another active stack layer's, or there before) are printed. After a crash, run the same command again.
//   A worktree stack layer is finished alone (`done <id>`, no other id): its scope's work is committed there as one commit, rebased on HEAD (a conflict is refused with its files, the work kept uncommitted), the build, the static
//                                                     check and every --only name run in the worktree, then HEAD is fast-forwarded to that commit only if the main tree has no uncommitted change in the scope; the queue, the log and the digest are
//                                                     folded into it from the main tree, as for any stack layer, and the worktree and its branch are removed. A red gate, or a refusal, leaves the worktree as it was, the work uncommitted. `test` runs in the worktree itself.
//   node scripts/stack.mjs snapshot <id>              a throwaway worktree of HEAD with only that stack layer's changed, new and deleted paths laid over it; prints its path; commits nothing, touches no queue state
//   node scripts/stack.mjs snapshot --remove <path>  removes one copy this script made (its folder or its tree; any other path is refused: only an `affine-snap-<id>-*` worktree of this repo) and prunes the record; a builder removes its copies so, never by git
//   node scripts/stack.mjs snapshot --sweep [--all]   removes every `affine-snap-*` copy whose stack layer is not active (done, dropped or unknown), printing each, but spares a done stack layer's copy made more than a second after it was done (in use); a copy that cannot be removed is named on stderr; --all removes the active ones' too. `done` and `batch` sweep so at their end
//   node scripts/stack.mjs test <id> [--only a,b] [--static]   the check in such a copy (the whole check when neither flag is given), then removes the copy: a builder tests its own stack layer, not the tree
//   node scripts/stack.mjs redo <id> "<why>"          a done stack layer whose base moved: back to queued, its commit kept
//   node scripts/stack.mjs undo <id>                  revert a done stack layer's commit; it goes back to queued
//   node scripts/stack.mjs drop <id> "<why>" [--force]   a worktree stack layer with work that has not landed (uncommitted, or commits HEAD lacks) is refused; --force deletes it (D201)
//   node scripts/stack.mjs batch [--fewer "<why>"] [--no-tag]  the full check on a clean snapshot of HEAD (the check builds first); green tags it `green-<n>` (with --no-tag, or CLAUDE_CODE_REMOTE set, it tags nothing: the record names the tag and the green-tag workflow makes it) and keeps its built pages
//                                                     in .green/green-<n>/ with the hashes the stale line compares and its whole output (check.log); red lists the stack layers since the last tag.
//                                                     Fewer pass lines than the last green, in all or in one engine, is refused with no FAIL (a line that did not print either did not run or was lost when the check exited), unless --fewer says why
//   node scripts/stack.mjs sync [<ref>]               renumber on sync (D227, scripts/renumber.mjs): on a branch with a clean tree and no active stack layer, <ref> (origin/main, fetched, by default) is merged in after
//                                                     the branch's own stack layers, green-<n> records and D entries move past <ref>'s when any collides: its own commits are rewritten (folders, the queue, every text file
//                                                     it changed, messages; a record is superseded and keeps the hash it checked, its local tag deleted, its .green/ folder moved with its number); the queue is merged as JSON, decisions' and STATE's added rows joined, the digest
//                                                     written again; another conflict stops with its files named. Then batch again and push: when origin holds commits the rewrite replaced, the rewritten history is a new branch <branch>-r<n> (a force push is refused), whose pull request replaces the old one
//   node scripts/stack.mjs status
// Every write of the queue also rewrites the working tree's docs/STATE.digest.md from the tree's sources (scripts/state-digest.mjs; the root CLAUDE.md imports it in place of STATE.md). `done`, `undo` and `batch` commit instead a digest built from the sources as the commit holds them:
// STATE.md and package.json as HEAD has them (or as the commit itself writes them, when a scope holds one) and the queue being committed, so an uncommitted edit of STATE.md is never in a commit and no commit holds a digest its own sources disagree with.
// The digest is the stack's own file, as docs/loops/stack is: `start` does not count it among what was changed before, `done` does not refuse it, and `test`'s copy gets one written from the copy's own sources.
// A locked screen: `done` and `test` pass --webkit-owed to check.mjs, so WebKit not run is a `skip` line and the stack layer is committed with `webkitOwed: true` (log, queue, `status`;
// "WebKit owed to the batch"). `batch` never passes it, refuses on a locked screen, prints the owed stack layers, and a green batch clears their mark. Commits end with COAUTHOR.
// Publish only a green tag's kept pages, .green/green-<n>/. Exit 1: refused, and why.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, appendFileSync, writeFileSync, readFileSync, symlinkSync, rmSync, cpSync, realpathSync, statSync, renameSync, rmdirSync } from 'node:fs';
import { join, dirname, basename, resolve, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { PACKAGES } from './build/package-paths.mjs'; // the packages a batch keeps, in the order they are released
import { writeDigest, digestFor, digestFrom, DIGEST } from './state-digest.mjs'; // docs/STATE.digest.md, rewritten with every write of the queue (L-280)
import { OWED_FLAG, skipsIn, passCounts, fewerThan, countsOf, withCounts, endsPassed, END_PASSED } from './gate.mjs'; // the flag, what a check's skip lines mean, and its pass lines counted

const root = process.env.STACK_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'docs/loops/stack');
const queueFile = join(dir, 'queue.json');
// The generated paths (GENERATED in build/outputs.mjs) are ignored; one still in the index is removed by `git rm --cached`, which stages its deletion: `done` commits that and never adds one.
/** The co-author line of every commit this script makes. */
const COAUTHOR = 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>';
/** `done` and `test` pass OWED_FLAG to check.mjs: on a locked screen (and only then) WebKit is a `skip` line saying it is owed, not a FAIL. `batch` never passes it. Every other skip line is a check that did not run, and is refused though the check exits 0. */
// The fixtures drive another platform's stated skips and counts (L-401); only in their throwaway repo, a STACK_ROOT other than this script's own checkout, never a real gate (D203, L-406).
const throwaway = (() => { if (!process.env.STACK_ROOT) return false; try { return realpathSync(process.env.STACK_ROOT) !== realpathSync(join(dirname(fileURLToPath(import.meta.url)), '..')); } catch { return false; } })();
if (process.env.STACK_PLATFORM && !throwaway) { console.error(`refused: STACK_PLATFORM is for the fixtures' throwaway repo only (D203): a real gate uses this machine's platform, ${process.platform}; unset it`); process.exit(1); }
const PLATFORM = (throwaway && process.env.STACK_PLATFORM) || process.platform;
const unrun = (out) => { const { refused } = skipsIn(out, PLATFORM); return refused.length ? `the check did not run everything: ${refused.join(' | ')}` : null; };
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
// Run only from the main checkout (L-406): from a worktree (a stack layer's, a lane's, a snapshot) `root` is that tree, whose queue and digest are a stale copy, and a commit there lands on its branch, not main.
{
  const at = (a) => { const r = git(['rev-parse', '--path-format=absolute', a]); return r.status ? null : realpathSync(r.stdout.trim()); };
  const own = at('--git-dir'), common = at('--git-common-dir');
  if (own && common && own !== common) die(`${root} is a git worktree, not the main checkout: run node scripts/stack.mjs from ${dirname(common)}`);
}
const BOOLEAN = new Set(['static', 'sweep', 'all', 'worktree', 'no-tag', 'force']); // flags that take no value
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
const status = (cwd = root) => git(['status', '--porcelain', '-uall'], cwd).stdout.split('\n').filter(Boolean).map((line) => { const p = line.slice(3), at = p.indexOf(' -> '); return { x: line[0], y: line[1], path: at < 0 ? p : p.slice(at + 4), orig: at < 0 ? null : p.slice(0, at) }; });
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
  gone.push(...sweepTrees());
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

// A worktree stack layer (L-294): its tree is .claude/worktrees/stack-<id> (loop.mjs's place for a lane's, ignored by git) on the branch stack/<id>, with the checkout's node_modules linked as loop.mjs and `snapshot` do.
const treeOf = (l) => (l.worktree ? join(root, l.worktree) : null);
const branchOf = (id) => `stack/${id}`;
const WORKTREES = '.claude/worktrees';
/** Removes a worktree stack layer's tree (the node_modules link first, so git never follows it) and its branch. */
const dropTreeAt = (at, id) => { rmSync(join(at, 'node_modules'), { force: true }); git(['worktree', 'remove', '--force', at]); rmSync(at, { recursive: true, force: true }); git(['worktree', 'prune']); git(['branch', '-D', branchOf(id)]); };
/** The trees `start --worktree` made that this repo still lists, by stack layer id. */
const trees = () => {
  let held; try { held = realpathSync(join(root, WORKTREES)); } catch { return []; }
  return git(['worktree', 'list', '--porcelain']).stdout.split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice(9))
    .map((at) => ({ at, m: /^stack-(L-\d+)$/.exec(basename(at)) })).filter((t) => t.m && dirname(t.at) === held).map((t) => ({ at: t.at, layer: t.m[1] }));
};
/** Removes the trees of the stack layers not active (done, dropped, unknown); an active one holds its builder's work and stays, `--all` too. */
const sweepTrees = () => {
  const active = new Set(read().layers.filter((l) => l.state === 'active').map((l) => l.id)), gone = [];
  for (const t of trees()) if (!active.has(t.layer)) { dropTreeAt(t.at, t.layer); gone.push(t); console.log(`removed ${t.layer}'s worktree ${t.at}`); }
  return gone;
};
/** The main tree's uncommitted paths in a stack layer's scope or its own folder (its log and brief are the stack's, written in the main tree whatever the stack layer does). */
const dirtyIn = (l) => { const own = `docs/loops/stack/${l.id}-${l.slug}`; return status().flatMap((e) => [e.path, e.orig].filter(Boolean)).filter((p) => !GENERATED.some((g) => g.test(p)) && (inScope(p, l.files) || (under(p, own) && !/\/(log|brief)\.md$/.test(p)))); };
/** `done` of one worktree stack layer: commit its scope in its tree, rebase on HEAD, gate there, fast-forward HEAD, then fold the queue, log and digest in from the main tree. See the header. */
const doneInTree = (q, l, spec) => {
  const at = treeOf(l), own = `docs/loops/stack/${l.id}-${l.slug}`, queuePath = 'docs/loops/stack/queue.json', tip = () => git(['rev-parse', 'HEAD']).stdout.trim(), wgit = (args) => git(args, at);
  if (!existsSync(at)) die(`${l.id}'s worktree ${l.worktree} is gone: drop the stack layer, or start it again`);
  const dirty = () => { const d = dirtyIn(l); if (d.length) die(`the main tree has uncommitted changes in ${l.id}'s scope: ${d.slice(0, 8).join(', ')}${d.length > 8 ? ` and ${d.length - 8} more`: ''}. The fast-forward would overwrite them: commit them or put them back, then run done again`); };
  const union = [...spec.union], only = union.join(',');
  if (only) { const names = run('node', ['scripts/check.mjs', '--only', only, '--names-only'], at); if (names.status !== 0) { process.stderr.write(names.stdout + names.stderr); die(`--only ${only} names something check does not know`); } }
  dirty();
  // The scope's work goes into one commit, over what the builder left committed too: the tree goes back to the merge base with the changes kept, and everything of the scope is added.
  wgit(['reset', '-q', '--soft', wgit(['merge-base', tip(), 'HEAD']).stdout.trim()]);
  const mine = (p) => inScope(p, l.files) || (under(p, own) && !/\/log\.md$/.test(p)), stray = [], paths = new Set();
  // The digest is the stack's own file (as in the main tree): what the builder left of it is put back, and it is written below from the rebased commit's sources.
  wgit(['reset', '-q', '--', DIGEST]); wgit(['checkout', '-q', '--', DIGEST]);
  for (const e of status(at)) for (const p of [e.path, e.orig].filter(Boolean)) { if (p === 'node_modules' || p === DIGEST || GENERATED.some((g) => g.test(p))) continue; if (mine(p)) paths.add(p); else stray.push(p); }
  if (stray.length) die(`changed in the worktree outside ${l.id}'s scope: ${stray.slice(0, 8).join(', ')}${stray.length > 8 ? ` and ${stray.length - 8} more` : ''}. Widen the scope with a new stack layer, or put them back`);
  // A deletion the builder staged (git mv, git rm) matches no file and no index entry, and `git add` refuses such a path: it is already in the index.
  for (const p of [...paths]) if (!existsSync(join(at, p)) && !wgit(['ls-files', '--', p]).stdout.trim()) paths.delete(p);
  const a = wgit(['add', '-A', '--', ...paths]); if (paths.size && a.status !== 0) die(`git add failed in the worktree: ${a.stderr.trim()}`);
  const landed = wgit(['merge-base', '--is-ancestor', 'HEAD', tip()]).status === 0 && committedAs(l); // a rerun after the fast-forward, before the record
  let files;
  if (wgit(['diff', '--cached', '--quiet']).status === 0) { if (!landed) die(`nothing to commit in ${l.id}'s worktree`); console.log(`${l.id} is already in HEAD at ${landed}: recording it`); files = 0; }
  else {
    files = wgit(['diff', '--cached', '--name-only']).stdout.split('\n').filter(Boolean).length;
    const c = wgit(['commit', '-q', '-m', `${l.id}: ${l.title}\n\n${COAUTHOR}`]); if (c.status !== 0) die(`nothing of ${l.id} was committed: ${(c.stdout + c.stderr).trim()}`);
  }
  const uncommit = () => { if (!landed) wgit(['reset', '-q', '--soft', 'HEAD~1']); }; // a refusal or a red gate leaves the work as the builder had it, uncommitted
  if (!landed) {
    const r = wgit(['rebase', tip()]);
    if (r.status !== 0) { const c = wgit(['diff', '--name-only', '--diff-filter=U']).stdout.trim().split('\n').filter(Boolean); wgit(['rebase', '--abort']); uncommit(); die(`${l.id} does not rebase on HEAD: ${c.join(', ') || r.stderr.trim()}. The work is kept uncommitted in ${l.worktree}: bring HEAD's change in by hand, then run done again`); }
    let webkitOwed = false;
    // The digest the gate reads, and the one committed, is the rebased commit's own (its STATE.md, queue and package.json): written and folded into the stack layer's commit.
    if (existsSync(join(at, DIGEST))) { run('node', ['scripts/state-digest.mjs'], at); if (wgit(['diff', '--quiet', '--', DIGEST]).status !== 0) { wgit(['add', '--', DIGEST]); wgit(['commit', '-q', '--amend', '--no-edit']); } }
    const fail = (why, r2, what) => { console.error(failing(r2, `${l.id}-${what}`)); uncommit(); die(why); };
    const build = run('npm', ['run', 'build'], at); if (build.status !== 0) { process.stderr.write(build.stdout + build.stderr); uncommit(); die('the build failed'); }
    const stat = run('node', ['scripts/check.mjs', '--static'], at); if (stat.status !== 0) fail('the static check is red', stat, 'static'); if (unrun(stat.stdout)) { uncommit(); die(unrun(stat.stdout)); }
    if (only) { const part = run('node', ['scripts/check.mjs', '--only', only, OWED_FLAG], at); if (part.status !== 0) fail(`the tests of ${only} are red`, part, 'only'); if (unrun(part.stdout)) { uncommit(); die(unrun(part.stdout)); } webkitOwed = skipsIn(part.stdout).owed; }
    if (wgit(['rev-parse', 'HEAD~1']).stdout.trim() !== tip()) { uncommit(); die(`HEAD moved while ${l.id} was gated: run done again, which rebases and gates it once more`); }
    const d = dirtyIn(l); if (d.length) { uncommit(); dirty(); }
    if (digestPaths().length) git(['checkout', 'HEAD', '--', DIGEST]); // the main tree's digest follows the queue's writes; the commit brings its own, and the fold below writes it again
    const ff = git(['merge', '--ff-only', branchOf(l.id)]); if (ff.status !== 0) { uncommit(); die(`HEAD could not be fast-forwarded to ${branchOf(l.id)}: ${(ff.stderr || ff.stdout).trim()}`); }
    l.checked = (only ? `static, ${only}` : 'static'); if (webkitOwed && only) { l.webkitOwed = true; l.checked += ', WebKit owed'; } else delete l.webkitOwed;
  } else { l.checked = l.checked ?? 'static'; }
  l.state = 'done'; l.finished = now(); delete l.worktree; l.commit = git(['rev-parse', '--short', 'HEAD']).stdout.trim(); write(q); log(l, `done: ${l.checked}`);
  dropTreeAt(at, l.id); // its branch is behind the amend below
  withCommittedDigest([], () => { git(['add', '-A', '--', queuePath, own, ...digestPaths()]); git(['commit', '--amend', '--no-edit', '--only', '--', queuePath, own, ...digestPaths()]); });
  l.commit = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
  console.log(`${l.id} done at ${l.commit}: ${files} files, ${l.checked}; not yet in a green batch${l.webkitOwed ? '; WebKit owed to the batch' : ''}`);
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
  const q = read(); const l = find(q, words()[0]);
  if (l.state !== 'queued') die(`${l.id} is ${l.state}, not queued`);
  for (const id of l.after) if (find(q, id).state !== 'done') die(`${l.id} comes after ${id}, which is ${find(q, id).state}`);
  const clash = q.layers.find((o) => o.state === 'active' && overlap(o.files, l.files));
  if (clash) die(`${clash.id} is active on paths that overlap (${clash.files.join(', ')}): finish it first, or narrow a scope`);
  const tree = flag('worktree') !== null ? join(root, WORKTREES, `stack-${l.id}`) : null;
  if (tree) {
    if (existsSync(tree) || git(['rev-parse', '--verify', '-q', `refs/heads/${branchOf(l.id)}`]).status === 0) die(`${tree} or the branch ${branchOf(l.id)} exists already: a worktree stack layer left by an earlier start; drop it first`);
    const made = git(['worktree', 'add', '-b', branchOf(l.id), tree, 'HEAD']); if (made.status !== 0) die(made.stderr.trim());
    try { symlinkSync(join(root, 'node_modules'), join(tree, 'node_modules')); } catch { /* none to link, or there already */ }
    l.worktree = join(WORKTREES, `stack-${l.id}`);
  }
  // What was already changed or untracked when the stack layer started is not its own: `done` leaves it alone (someone's own file, another session's edit).
  l.state = 'active'; l.base = git(['rev-parse', '--short', 'HEAD']).stdout.trim(); l.started = now(); l.before = changed().filter((path) => !under(path, 'docs/loops/stack') && path !== DIGEST); write(q); log(l, `started at ${l.base}`);
  console.log(tree ? `${tree}\n${l.id} active in that worktree on ${branchOf(l.id)}; it may touch ${l.files.join(', ')}; run this script from the main checkout` : `${l.id} active; it may touch ${l.files.join(', ')}`);
} else if (cmd === 'done') {
  const ids = [...new Set(words())];
  if (!ids.length) die('name the stack layers to finish: done <id>... [--only a,b | --only <id>:a,b]');
  const q = read(); const layers = ids.map((id) => find(q, id));
  const spec = onlyOf(ids);
  if (layers.some((l) => l.worktree)) {
    if (layers.length > 1) die(`${layers.filter((l) => l.worktree).map((l) => l.id).join(', ')} has a worktree: finish it alone, as its build and gate run there`);
    if (layers[0].state !== 'active') die(`${layers[0].id} is ${layers[0].state}, not active`);
    doneInTree(q, layers[0], spec); process.exit(0);
  }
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
  const snap = treeOf(l) ? { at: treeOf(l), carried: [], own: true } : layerSnapshot(l); // a worktree stack layer is its own copy
  if (cmd === 'snapshot' && snap.own) console.log(snap.at);
  else if (cmd === 'snapshot') { console.log(snap.at); console.error(`HEAD plus ${l.id}'s ${snap.carried.length} paths: ${snap.carried.join(', ') || 'none'}; remove it with: node scripts/stack.mjs snapshot --remove ${snap.at}`); }
  else {
    // The check runs in the copy and the copy is removed after, red or green; nothing is committed and the queue is not read again or written.
    const only = flag('only'), started = Date.now(); let red = '', owed = false;
    try {
      const sh = (args) => { const r = run('node', ['scripts/check.mjs', ...args, ...(args.includes('--static') || args.includes('--names-only') ? [] : [OWED_FLAG])], snap.at); if (skipsIn(r.stdout).owed) owed = true; return r.status === 0 && unrun(r.stdout) ? { ...r, status: 1, stdout: `${r.stdout}\nFAIL  ${unrun(r.stdout)}\n` } : r; };
      if (only) { const names = sh(['--only', only, '--names-only']); if (names.status !== 0) red = names.stdout + names.stderr; }
      if (!red && (flag('static') !== null || !only)) { const r = sh(flag('static') !== null ? ['--static'] : []); if (r.status !== 0) red = failing(r, `${l.id}-test-static`); else console.log(`${(r.stdout.match(/^pass/gm) ?? []).length} passes${flag('static') !== null ? ', static' : ', the whole check'}`); }
      if (!red && only) { const r = sh(['--only', only]); if (r.status !== 0) red = failing(r, `${l.id}-test-only`); else console.log(`${(r.stdout.match(/^pass/gm) ?? []).length} passes, --only ${only}`); }
    } finally { if (!snap.own) dropSnapshot(snap.base); }
    if (red) { console.error(red); die(`${l.id} alone is red (${Math.round((Date.now() - started) / 1000)} s)`); }
    console.log(`${l.id} alone is green: ${snap.own ? `run in its worktree ${l.worktree}` : `${snap.carried.length} paths carried over`}, ${Math.round((Date.now() - started) / 1000)} s; nothing was committed${owed ? '; WebKit owed to the batch' : ''}`);
  }
} else if (cmd === 'redo' || cmd === 'drop') {
  const q = read(); const l = find(q, rest[0]); const why = rest.slice(1).find((w) => !w.startsWith('--')) ?? die('say why');
  if (cmd === 'drop' && l.worktree) {
    // D201: a worktree's work that has not landed (uncommitted paths, the node_modules link aside, and commits HEAD lacks) is deleted only with --force.
    const at = treeOf(l), paths = git(['status', '--porcelain'], at).stdout.split('\n').filter(Boolean).map((x) => x.slice(3)).filter((x) => x !== 'node_modules'), ahead = Number(git(['rev-list', '--count', `HEAD..${branchOf(l.id)}`]).stdout.trim() || 0);
    if ((paths.length || ahead) && !rest.includes('--force')) die(`${l.id}'s worktree ${l.worktree} holds work that has not landed (${[paths.length && `uncommitted: ${paths.slice(0, 6).join(', ')}${paths.length > 6 ? ', …' : ''}`, ahead && `${ahead} commit${ahead === 1 ? '' : 's'} not on HEAD`].filter(Boolean).join('; ')}): finish it with done, or drop it with --force to delete it (D201)`);
    dropTreeAt(at, l.id); delete l.worktree; console.log(`${l.id}'s worktree and its branch are removed${paths.length || ahead ? ', with the work that had not landed (--force)' : ''}`);
  }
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
  // The last green's counts on this platform are the queue's (stored by each green batch, per platform: `countsOf`); with none stored the compare is skipped, and a refusal for fewer lines says so.
  const lastTag = q.green ? `green-${q.green}` : '';
  const last = countsOf(q.greenCounts, PLATFORM);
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
  // In a Claude Code session on the web (CLAUDE_CODE_REMOTE is set there) the proxy refuses a tag push: the record's commit carries the number and the green-tag workflow makes the tag (L-390). --no-tag does the same anywhere.
  const noTag = flag('no-tag') !== null || !!process.env.CLAUDE_CODE_REMOTE;
  const tagged2 = noTag ? { status: 0 } : git(['tag', tag, head]); if (tagged2.status) die(`the batch at ${head} is green, but the tag ${tag} could not be made: ${tagged2.stderr.trim()}`);
  for (const l of fresh.layers) if (since.includes(l.id) || (l.webkitOwed && l.state === 'done' && owedIds.includes(l.id))) { l.green = tag; if (l.webkitOwed) { delete l.webkitOwed; log(l, `in ${tag}: WebKit ran, no longer owed`); } else log(l, `in ${tag}`); }
  fresh.greenCounts = withCounts(fresh.greenCounts, counts, PLATFORM); fresh.greenPlatform = PLATFORM; // the digest prints the counts of the platform that ran the newest green (L-420)
  write(fresh); withCommittedDigest([], () => { git(['add', '--', 'docs/loops/stack', ...digestPaths()]); git(['commit', '-m', `${tag}: the full check at ${head}, ${passes} passes${dropped.length ? `\n\nFewer than the last green (${dropped.join('; ')}), by --fewer: ${fewer}` : ''}\n\n${COAUTHOR}`]); });
  rmSync(kept1, { force: true });
  console.log(`${tag} at ${head}: ${passes} passes (chromium ${counts.chromium}, firefox ${counts.firefox}, webkit ${counts.webkit}), 0 FAIL, ${Math.round((Date.now() - started) / 1000)} s; stack layers ${since.join(', ') || 'none'}${dropped.length ? `; fewer than the last green, by --fewer: ${fewer}` : ''}; the whole output is .green/${tag}/check.log`);
  if (noTag) console.log(`${tag} is not tagged here: push main, and the green-tag workflow tags ${head} with it (.github/workflows/green-tag.yml)`);
  console.log(`the npm packages, built by the same check: ${PACKAGES.map((n) => `.green/${tag}/packages/${n}`).join(', ')} (release them in that order, ${PACKAGES.join(', then ')}, at the user's word)`);
  console.log(`the pages to publish from ${tag}, with the hash to write as published in docs/registry.ts:\n${kept.map((k) => `  ${k.file}  ${k.hash}  ${k.title}`).join('\n')}`);
  try { sweep(); } catch (error) { console.error(`the copies of stack layers no longer active were not swept: ${error.message.split('\n')[0]}`); } // after the report, so a failed sweep never costs it
} else if (cmd === 'sync') {
  // Renumber on sync (D227): the branch's own stack layers, records and D entries move past main's (scripts/renumber.mjs), then main is merged in. See the header.
  const R = await import('./renumber.mjs');
  const ref = words()[0] ?? 'origin/main';
  const branch = git(['symbolic-ref', '--short', '-q', 'HEAD']).stdout.trim();
  if (!branch) die('HEAD is detached: sync runs on a branch');
  if (branch === ref.replace(/^origin\//, '') || branch === 'main') die(`you are on ${branch}: sync brings main into a branch; main is the one others sync to`);
  if (existsSync(resolve(root, git(['rev-parse', '--git-path', 'MERGE_HEAD']).stdout.trim()))) die('a merge is in progress: finish it (git commit) or abort it (git merge --abort) first');
  const dirty = changed(); if (dirty.length) die(`uncommitted changes: ${dirty.slice(0, 8).join(', ')}${dirty.length > 8 ? ` and ${dirty.length - 8} more` : ''}. Sync rewrites the branch: commit them or put them back first`);
  const active = read().layers.filter((l) => l.state === 'active'); if (active.length) die(`${active.map((l) => l.id).join(', ')} is active: finish it (done) or drop it first, as its number may change`);
  if (ref.startsWith('origin/')) { const f = git(['fetch', '-q', 'origin', ref.slice(7)]); if (f.status !== 0) die(`git fetch origin ${ref.slice(7)} failed: ${f.stderr.trim()}`); }
  const main = git(['rev-parse', '--verify', '-q', `${ref}^{commit}`]).stdout.trim() || die(`no commit ${ref}`);
  const base = git(['merge-base', 'HEAD', main]).stdout.trim() || die(`HEAD and ${ref} share no history`);
  if (base === main) { console.log(`${branch} already holds ${ref} (${main.slice(0, 7)}): nothing to sync`); process.exit(0); }
  const show = (at, p) => { const r = git(['show', `${at}:${p}`]); return r.status === 0 ? r.stdout : null; };
  const json = (at) => JSON.parse(show(at, R.QUEUE) ?? '{"next":1,"green":0,"layers":[]}');
  // The branch's own: what HEAD holds and the merge base does not (main may hold the same number for its own work: that is the collision).
  const [qMain, qHead] = [json(main), json('HEAD')], baseIds = new Set(json(base).layers.map((l) => l.id));
  const subjects = (range) => git(['log', '--format=%s', ...range]).stdout.split('\n');
  const maps = {
    L: R.renumberMap(R.layerNumbers({ layers: qHead.layers.filter((l) => !baseIds.has(l.id)) }), [...R.layerNumbers(qMain), (qMain.next ?? 1) - 1]),
    D: (() => { const b = new Set(R.decisionIds(show(base, 'docs/decisions.md'))); return R.renumberMap(R.decisionIds(show('HEAD', 'docs/decisions.md')).filter((n) => !b.has(n)), R.decisionIds(show(main, 'docs/decisions.md'))); })(),
    green: R.renumberMap(R.greenIds(subjects([`${main}..HEAD`]), true), [...R.greenIds(subjects([main])), qMain.green ?? 0]),
  };
  const moved = [...maps.L].map(([a, b]) => `L-${String(a).padStart(3, '0')} → L-${String(b).padStart(3, '0')}`).concat([...maps.D].map(([a, b]) => `D${a} → D${b}`), [...maps.green].map(([a, b]) => `green-${a} → green-${b}`));
  const old = git(['rev-parse', 'HEAD']).stdout.trim();
  const records = subjects([`${main}..HEAD`]).map((s) => /^green-(\d+): the full check at ([0-9a-f]{7,40})/.exec(s)).filter(Boolean).map(([, n, sha]) => ({ n: Number(n), sha }));
  // The branch as origin holds it, if it does: commits already pushed cannot be replaced by a plain push, and a force push is refused (.claude/settings.json).
  const hasOrigin = git(['remote', 'get-url', 'origin']).status === 0;
  if (hasOrigin) { const f = git(['fetch', '-q', 'origin', branch]); if (f.status !== 0 && !/couldn't find remote ref/i.test(f.stderr)) console.error(`git fetch origin ${branch} failed (${f.stderr.trim().split('\n')[0]}): what origin holds is read from the last fetch`); }
  const pushed = hasOrigin ? git(['rev-parse', '--verify', '-q', `refs/remotes/origin/${branch}^{commit}`]).stdout.trim() : '';
  if (pushed && git(['merge-base', '--is-ancestor', pushed, old]).status !== 0) die(`origin/${branch} has commits ${branch} lacks: pull them first (git merge origin/${branch}), then sync`);
  let into = branch;
  if (moved.length) {
    const range = git(['rev-list', '--reverse', '--topo-order', '--parents', `${main}..HEAD`]).stdout.split('\n').filter(Boolean).map((l) => l.split(' '));
    const index = join(mkdtempSync(join(tmpdir(), 'affine-sync-')), 'index');
    let out; try { out = R.rewrite(R.gitIn(root), { range, base, maps, index }); } catch (error) { die(`the rewrite failed, nothing moved: ${error.message}`); } finally { rmSync(dirname(index), { recursive: true, force: true }); }
    if (pushed && git(['merge-base', '--is-ancestor', pushed, out.tip]).status !== 0) {
      // origin holds commits the rewrite replaced: the rewritten history goes on a new branch, which a plain push carries; the pushed branch is left as it was (D227, L-503).
      const stem = branch.replace(/-r\d+$/, ''), taken = (b) => git(['rev-parse', '--verify', '-q', `refs/heads/${b}`]).status === 0 || git(['rev-parse', '--verify', '-q', `refs/remotes/origin/${b}`]).status === 0 || git(['ls-remote', '--exit-code', '--heads', 'origin', b]).status === 0;
      let k = 2; while (taken(`${stem}-r${k}`)) k++;
      into = `${stem}-r${k}`;
      const u = git(['update-ref', `refs/heads/${into}`, out.tip, '0'.repeat(40)]); if (u.status !== 0) die(`${into} could not be made at ${out.tip}: ${u.stderr.trim()}`);
      git(['symbolic-ref', 'HEAD', `refs/heads/${into}`]);
    } else {
      const u = git(['update-ref', `refs/heads/${branch}`, out.tip, old]); if (u.status !== 0) die(`${branch} could not be moved to ${out.tip}: ${u.stderr.trim()}`);
    }
    git(['reset', '-q', '--hard', out.tip]);
    // A desktop batch tags its record and keeps its pages under its number. The record is superseded: its local tag, on a commit the rewrite replaced, is deleted;
    // its kept pages move with its number, the highest first so a chain (171 to 172, 172 to 173) never meets its own next folder.
    // A tag is the branch's own when it sits on the commit its record names (main's tag of the same number sits elsewhere, and stays); it goes when its number moved or its commit was replaced.
    for (const { n, sha } of records) {
      const at = git(['rev-parse', '--verify', '-q', `refs/tags/green-${n}^{commit}`]).stdout.trim();
      if (at.startsWith(sha) && (maps.green.has(n) || (out.shas.has(at) && out.shas.get(at) !== at))) git(['tag', '-d', `green-${n}`]);
    }
    // Every folder that moves is parked first, then put at its number, so no order of moves (up, 171 to 172 to 173, or down, 179 to 178) meets a folder not yet moved.
    const parked = join(root, '.green', `.sync-${process.pid}`), moving = [...maps.green].filter(([a]) => existsSync(join(root, '.green', `green-${a}`)));
    if (moving.length) mkdirSync(parked, { recursive: true });
    for (const [a] of moving) renameSync(join(root, '.green', `green-${a}`), join(parked, `green-${a}`));
    for (const [a, b] of moving) { const to = join(root, '.green', `green-${b}`); if (existsSync(to)) console.error(`.green/green-${b} is not the branch's: its kept batch green-${a} stays in ${relative(root, parked)}/green-${a}`); else renameSync(join(parked, `green-${a}`), to); }
    if (moving.length) try { rmdirSync(parked); } catch { /* not empty: a folder left there is named above */ }
    // What git ignores in an own stack layer's folder (its shots) follows the folder to its new number.
    for (const l of qHead.layers.filter((x) => maps.L.has(Number(x.id.slice(2))))) {
      const from = join(dir, `${l.id}-${l.slug}`), to = join(dir, `L-${String(maps.L.get(Number(l.id.slice(2)))).padStart(3, '0')}-${l.slug}`);
      if (existsSync(from) && existsSync(to)) { cpSync(from, to, { recursive: true, force: false, errorOnExist: false }); rmSync(from, { recursive: true, force: true }); }
    }
    console.log(`renumbered: ${moved.join(', ')}; ${range.length} commits rewritten. ${into === branch ? `${branch} was at ${old.slice(0, 7)}: git reset --hard ${old.slice(0, 7)} undoes the commits` : `origin holds ${branch}'s commits, so the rewritten history is the new branch ${into}; ${branch} is left at ${old.slice(0, 7)}: git checkout ${branch} undoes it`} (a deleted tag and a moved .green/ folder stay)`);
  } else console.log(`no number of ${branch} collides with ${ref}'s: nothing renumbered`);
  const message = `sync: ${ref} (${main.slice(0, 7)}) into ${into}${moved.length ? `; renumbered ${moved.join(', ')}` : ''} (D227)\n\n${COAUTHOR}`;
  const m = git(['merge', '--no-ff', '--no-commit', '-m', message, main]);
  if (m.status !== 0 && !existsSync(resolve(root, git(['rev-parse', '--git-path', 'MERGE_HEAD']).stdout.trim()))) die(`git merge ${ref} did not start: ${(m.stdout + m.stderr).trim()}${moved.length ? ` (the renumbering is kept on ${into}; ${branch} was at ${old.slice(0, 7)})` : ''}`);
  const unmerged = () => git(['diff', '--name-only', '--diff-filter=U']).stdout.split('\n').filter(Boolean);
  // The queue is merged as JSON, whatever git made of it; the joined records' blocks that only add lines are joined; the digest is written again from the merged sources.
  const merged = R.mergeQueues(JSON.parse(show(base, R.QUEUE) ?? '{"next":1,"green":0,"layers":[]}'), json('HEAD'), qMain);
  writeFileSync(queueFile, JSON.stringify(merged.queue, null, 2) + '\n'); git(['add', '--', R.QUEUE]);
  if (merged.conflicts.length) console.log(`changed on both sides, main's kept: ${merged.conflicts.join(', ')}`);
  for (const p of R.JOINED.filter((f) => unmerged().includes(f))) {
    const scratch = mkdtempSync(join(tmpdir(), 'affine-join-')), stage = (n) => { const f = join(scratch, String(n)); writeFileSync(f, git(['show', `:${n}:${p}`]).stdout); return f; };
    const three = run('git', ['merge-file', '-p', '--diff3', '-L', 'ours', '-L', 'base', '-L', 'theirs', stage(2), stage(1), stage(3)]); rmSync(scratch, { recursive: true, force: true });
    const joined = R.joinAdditions(three.stdout); if (joined !== null) { writeFileSync(join(root, p), joined); git(['add', '--', p]); console.log(`joined ${p}: both sides only added lines, main's first`); }
  }
  if (existsSync(join(root, DIGEST)) && !unmerged().includes('docs/STATE.md')) { try { writeDigest(root, merged.queue); git(['add', '--', DIGEST]); } catch (error) { console.error(`the digest was not written: ${error.message}`); } }
  const left = unmerged().filter((p) => p !== DIGEST || unmerged().includes('docs/STATE.md'));
  if (left.length) die(`${ref} is merged in but for conflicts in ${left.join(', ')}: resolve them, run node scripts/state-digest.mjs, git add them and git commit (keep the prepared message, without git's # Conflicts lines), then batch again. ${moved.length ? `The renumbering is kept on ${into} (${branch} was at ${old.slice(0, 7)})` : 'Nothing was renumbered'}`);
  // not --no-edit: git's "# Conflicts" note would follow the trailer
  const c = git(['commit', '-q', '-m', message]);
  if (c.status !== 0) die(`the merge could not be committed: ${(c.stdout + c.stderr).trim()}. ${ref} is merged in the index: fix the cause and git commit, then batch again`);
  const push = into === branch ? `git push -u origin ${into}` : `git push -u origin ${into}, open its pull request and close ${branch}'s (a force push is refused; the old branch keeps the old numbers)`;
  console.log(`${ref} merged into ${into} at ${git(['rev-parse', '--short', 'HEAD']).stdout.trim()}. Batch again (D227): node scripts/stack.mjs batch${process.env.CLAUDE_CODE_REMOTE ? ' --no-tag' : ''}; then push with ${push}`);
} else if (cmd === 'status') {
  const q = read();
  for (const l of q.layers) if (l.state !== 'dropped') console.log(`${l.id}  ${l.state.padEnd(7)} ${(l.green ?? (l.commit ? 'not green' : '')).padEnd(10)} ${l.webkitOwed ? '[WebKit owed] ' : ''}${l.worktree ? `[worktree ${l.worktree}] ` : ''}${l.title}${l.note ? `  (${l.note})` : ''}`);
  if (!q.layers.length) console.log('the stack is empty');
} else if (cmd) die(`no command ${cmd}`);
