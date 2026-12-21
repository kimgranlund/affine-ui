// Renumber on sync (D227): the rules `node scripts/stack.mjs sync` follows to give a branch's own stack layers, `green-<n>` records and `D` entries numbers past main's, and to merge main's queue and records in.
// The functions above `rewrite` are pure and tested by `scripts/test/renumber.test.mjs` (with `sync` end to end in a throwaway repo); `rewrite` drives git's plumbing and touches no work tree.
import { spawnSync } from 'node:child_process';

/** The queue's path: mapped and merged as JSON, never as text. */
export const QUEUE = 'docs/loops/stack/queue.json';
/** Records whose conflicts sync joins when both sides only add lines (main's first): the decisions' table and STATE's lists. */
export const JOINED = ['docs/decisions.md', 'docs/STATE.md'];
const RECORD = /^green-(\d+): the full check at ([0-9a-f]{7,40})/;
const SUPERSEDED = /^green-(\d+) \(superseded by sync, D227\): the full check at /;

/** How a rewritten record reads: its tree is no longer the one the check ran on, so it stops being a record (no workflow tags it, the lane gate never takes it) and the branch batches again. */
export const supersede = (n, sha) => `green-${n} (superseded by sync, D227): the full check at ${sha}`;
/** Whether a commit subject is a green batch's record (the one `stack.mjs batch` writes and `.github/workflows/green-tag.yml` tags). */
export const isRecord = (subject) => RECORD.test(subject);
/** The numbers of a queue's stack layers. */
export const layerNumbers = (q) => (q?.layers ?? []).map((l) => Number(/^L-(\d+)$/.exec(l.id)?.[1])).filter(Number.isFinite);
/** The `D` numbers `docs/decisions.md` defines: a table row each, `| D<n> |`; a mention elsewhere defines nothing. */
export const decisionIds = (text) => [...(text ?? '').matchAll(/^\| D(\d+) \|/gm)].map((m) => Number(m[1]));
/** The `green-<n>` numbers of the records among commit subjects; with `superseded`, those a sync superseded too (a branch's burned number stays its own, so a later sync moves it past main's). */
export const greenIds = (subjects, superseded = false) => subjects.map((s) => (RECORD.exec(s) ?? (superseded ? SUPERSEDED.exec(s) : null))?.[1]).filter(Boolean).map(Number);
/** Whether a commit subject is a sync's own merge message, which is left as it was written. */
export const isSync = (subject) => /^sync: /.test(subject);

/**
 * The map from the branch's own numbers to new ones: none when every own number is past main's highest (nothing collides, nothing moves),
 * else every own number, in order, to main's highest + 1, + 2, …, so the branch's work comes after main's. Only the numbers that change are in it.
 * @param {number[]} own @param {number[]} taken @returns {Map<number, number>}
 */
export function renumberMap(own, taken) {
  const map = new Map(); if (!own.length) return map;
  const top = Math.max(0, ...taken), sorted = [...new Set(own)].sort((a, b) => a - b);
  if (sorted[0] > top) return map;
  sorted.forEach((n, i) => { if (n !== top + 1 + i) map.set(n, top + 1 + i); });
  return map;
}

const pad = (n) => String(n).padStart(3, '0');
// Each kind where it stands as a word: not after a letter, digit, `_` or `-`, not before one of those but `-` (a stack layer's folder is `L-<n>-<slug>`); `D` not after `#` (a hex colour, `#D234`).
const KINDS = [
  { key: 'L', re: /(?<![\w-])L-(\d{3,})(?![\w])/g, out: (n) => `L-${pad(n)}`, skip: (text, at) => inPath(text, at) },
  { key: 'D', re: /(?<![\w#-])D(\d+)(?![\w])/g, out: (n) => `D${n}` },
  { key: 'green', re: /(?<![\w-])green-(\d+)(?![\w])/g, out: (n) => `green-${n}` },
];
const PATH = /[MLHVCSQTAZmlhvcsqtaz\d.,\s+-]/;
/** Whether `at` stands in SVG path data (`d="M 0 0 L-500 30"`, `path('M0 0L-500 30')`): the run of path characters before it is a moveto and its number, opened by a quote or `(`. A lineto to a negative x reads as a stack layer's id. */
export const inPath = (text, at) => {
  let i = at; while (i > 0 && PATH.test(text[i - 1])) i--;
  while (i < at && /\s/.test(text[i])) i++;
  return /^[Mm]\s*[-+.]?\d/.test(text.slice(i, at)) && /["'`(]/.test(text[i - 1] ?? '');
};
/** A text with its own ids replaced, each kind in one pass (so a chain, n to n + 1 and n + 1 to n + 2, never maps a number twice). @param {string} text @param {{ L: Map<number, number>, D: Map<number, number>, green: Map<number, number> }} maps */
export const mapText = (text, maps) => KINDS.reduce((t, k) => (maps[k.key]?.size ? t.replace(k.re, (all, n, at, whole) => (maps[k.key].has(Number(n)) && !k.skip?.(whole, at) ? k.out(maps[k.key].get(Number(n))) : all)) : t), text);
/** The new short hash of a commit the rewrite moved, as long as the one given; the one given when the rewrite never saw it. @param {Map<string, string>} shas full old to full new */
export const mapSha = (sha, shas) => { if (!sha) return sha; for (const [from, to] of shas) if (from.startsWith(sha) || sha.startsWith(from)) return to.slice(0, sha.length); return sha; };

/** A queue's text with its own ids mapped (ids, `after`, green marks, the folders' names), its counters past them, each `commit` and `base` the rewrite moved named by its new hash,
 * and each green mark of a superseded record (by its new number) dropped, so the next batch marks those stack layers. */
export function mapQueue(text, maps, shas, superseded = new Set()) {
  const q = JSON.parse(mapText(text, maps));
  if (maps.L?.size) q.next = Math.max(q.next ?? 1, ...layerNumbers(q).map((n) => n + 1));
  if (maps.green?.has(q.green)) q.green = maps.green.get(q.green);
  for (const l of q.layers ?? []) { for (const k of ['commit', 'base']) if (l[k]) l[k] = mapSha(l[k], shas); if (superseded.has(Number(/^green-(\d+)$/.exec(l.green ?? '')?.[1]))) delete l.green; }
  return JSON.stringify(q, null, 2) + '\n';
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const higher = (a, b) => {
  if (typeof a === 'number' || typeof b === 'number') return Math.max(a ?? 0, b ?? 0);
  const out = { ...(b ?? {}) }; for (const [k, v] of Object.entries(a ?? {})) out[k] = higher(v, out[k]); return out;
};
/**
 * Main's queue and the branch's, merged: main's layers in its order (a layer the base had is taken from the side that changed it, main's when both did,
 * and named in `conflicts`), then the branch's own in its order; `next` and `green` the highest, the stored pass counts the larger per line (a floor for the next batch).
 * An own layer whose id main holds was not renumbered: refused.
 */
export function mergeQueues(base, ours, theirs) {
  const baseOf = new Map((base.layers ?? []).map((l) => [l.id, l])), oursOf = new Map((ours.layers ?? []).map((l) => [l.id, l])), theirIds = new Set((theirs.layers ?? []).map((l) => l.id));
  const conflicts = [], layers = (theirs.layers ?? []).map((t) => {
    const b = baseOf.get(t.id), o = oursOf.get(t.id);
    if (!b || !o || same(o, b)) return t;
    if (same(t, b)) return o;
    if (!same(o, t)) conflicts.push(t.id);
    return t;
  });
  for (const o of ours.layers ?? []) {
    if (baseOf.has(o.id)) continue;
    if (theirIds.has(o.id)) throw new Error(`${o.id} is the branch's own and main's: it was not renumbered`);
    layers.push(o);
  }
  const queue = { ...theirs, ...ours, layers, next: Math.max(theirs.next ?? 1, ours.next ?? 1, ...layerNumbers({ layers }).map((n) => n + 1)), green: Math.max(theirs.green ?? 0, ours.green ?? 0) };
  // A side that kept the base's counts takes the other's (a count main lowered by --fewer stays lowered); both changed, the larger per line.
  if (theirs.greenCounts || ours.greenCounts) queue.greenCounts = same(ours.greenCounts, base.greenCounts) ? theirs.greenCounts : same(theirs.greenCounts, base.greenCounts) ? ours.greenCounts : higher(ours.greenCounts, theirs.greenCounts);
  if (theirs.greenPlatform || ours.greenPlatform) queue.greenPlatform = (ours.green ?? 0) > (theirs.green ?? 0) ? ours.greenPlatform ?? theirs.greenPlatform : theirs.greenPlatform ?? ours.greenPlatform;
  return { queue, conflicts };
}

/**
 * A file with diff3 conflict blocks (ours, base, theirs, as `git merge-file --diff3` writes them), each joined when its base part is empty, that is both sides
 * only added lines there: main's (theirs) first, then the branch's. Null when any block changed a line the base had: that one is a person's to resolve.
 */
export function joinAdditions(text) {
  const lines = text.split('\n'), out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith('<<<<<<< ')) { out.push(lines[i]); continue; }
    const part = { ours: [], base: [], theirs: [] }; let at = 'ours';
    for (i++; i < lines.length && !lines[i].startsWith('>>>>>>> '); i++) {
      if (lines[i].startsWith('||||||| ')) at = 'base'; else if (lines[i] === '=======') at = 'theirs'; else part[at].push(lines[i]);
    }
    if (at !== 'theirs' || part.base.length) return null;
    out.push(...part.theirs, ...part.ours);
  }
  return out.join('\n');
}

/**
 * Rewrites the commits `range` lists (oldest first, each with its parents) with `maps`: every path holding an own id renamed, every text file whose blob differs from
 * `base`'s at that path mapped, the queue mapped as JSON, each message mapped and each record superseded (`supersede`: it names the commit it checked, which the rewrite replaced); authors and dates kept.
 * A commit that changes in nothing keeps its hash. Returns the new tip and the map of full hashes, old to new.
 * @param {(args: string[], opts?: { input?: string | Buffer, env?: Record<string, string>, raw?: boolean }) => { status: number, stdout: any, stderr: string }} git
 * @param {{ range: string[][], base: string, maps: object, index: string }} given index: a scratch index file's path
 */
export function rewrite(git, { range, base, maps, index }) {
  const must = (args, opts) => { const r = git(args, opts); if (r.status !== 0) throw new Error(`git ${args[0]}: ${String(r.stderr).trim()}`); return r.stdout; };
  const tree = (c) => must(['ls-tree', '-r', '-z', '--full-tree', c]).split('\0').filter(Boolean).map((rec) => { const tab = rec.indexOf('\t'), [mode, type, sha] = rec.slice(0, tab).split(' '); return { mode, type, sha, path: rec.slice(tab + 1) }; });
  const baseBlobs = new Map(tree(base).map((e) => [e.path, e.sha])), blobs = new Map(), shas = new Map();
  const superseded = new Set(range.map(([c]) => RECORD.exec(must(['log', '-1', '--format=%s', c]))?.[1]).filter(Boolean).map((n) => maps.green?.get(Number(n)) ?? Number(n)));
  const blob = (sha, path) => {
    if (path !== QUEUE && blobs.has(sha)) return blobs.get(sha);
    const buf = must(['cat-file', 'blob', sha], { raw: true }); let out = sha;
    if (!buf.includes(0)) {
      const text = buf.toString('utf8'), mapped = path === QUEUE ? mapQueue(text, maps, shas, superseded) : mapText(text, maps);
      if (mapped !== text) out = must(['hash-object', '-w', '--stdin'], { input: mapped }).trim();
    }
    if (path !== QUEUE) blobs.set(sha, out);
    return out;
  };
  let tip = null;
  for (const [c, ...parents] of range) {
    const entries = tree(c).map((e) => ({ ...e, path: mapText(e.path, maps), sha: e.type === 'blob' && baseBlobs.get(e.path) !== e.sha ? blob(e.sha, e.path) : e.sha }));
    must(['read-tree', '--empty'], { env: { GIT_INDEX_FILE: index } });
    must(['update-index', '-z', '--index-info'], { env: { GIT_INDEX_FILE: index }, input: entries.map((e) => `${e.mode} ${e.sha}\t${e.path}\0`).join('') });
    const newTree = must(['write-tree'], { env: { GIT_INDEX_FILE: index } }).trim();
    const raw = must(['cat-file', 'commit', c]), cut = raw.indexOf('\n\n'), head = raw.slice(0, cut), message = raw.slice(cut + 2);
    const who = (k) => { const m = new RegExp(`^${k} (.*) <(.*)> (\\d+ [+-]\\d{4})$`, 'm').exec(head); return m ? { name: m[1], email: m[2], date: `@${m[3]}` } : null; };
    const newParents = parents.map((p) => shas.get(p) ?? p);
    let newMessage = isSync(message) ? message : mapText(message, maps).replace(RECORD, (all, n, sha) => supersede(n, sha));
    const oldTree = must(['rev-parse', `${c}^{tree}`]).trim();
    if (newTree === oldTree && newMessage === message && newParents.every((p, i) => p === parents[i])) { shas.set(c, c); tip = c; continue; }
    const a = who('author'), k = who('committer');
    const env = { GIT_AUTHOR_NAME: a.name, GIT_AUTHOR_EMAIL: a.email, GIT_AUTHOR_DATE: a.date, GIT_COMMITTER_NAME: k.name, GIT_COMMITTER_EMAIL: k.email, GIT_COMMITTER_DATE: k.date };
    tip = must(['commit-tree', newTree, ...newParents.flatMap((p) => ['-p', p]), '-F', '-'], { input: newMessage, env }).trim();
    shas.set(c, tip);
  }
  return { tip, shas, superseded };
}

/** A git runner for `rewrite`, in `cwd`. */
export const gitIn = (cwd) => (args, { input, env, raw } = {}) => spawnSync('git', args, { cwd, input, env: { ...process.env, ...env }, encoding: raw ? 'buffer' : 'utf8', maxBuffer: 1 << 28 });
