// The run board, "Affine UI Runs" (docs/registry.ts, kind live), derived from the repo's records: never from git, the network or the clock, so the same files give the same board.
// The page reads two collections of its own database (docs/loops/README.md, "The run board"); only an orchestrator session can write them (ArtifactData), so this script
// says what the rows should be and which differ from the last sync, and the session writes them, as a merge, pinned to the version it reads.
//   node scripts/board.mjs diff [--out <dir>]   the documents that differ from docs/loops/board.synced.json; with --out, one JSON file each and manifest.json
//   node scripts/board.mjs synced               record the derived board as written: a hash per document in docs/loops/board.synced.json
// Runs: one per lane folder whose log.md scripts/loop.mjs wrote; `stack`, the layer stack, with a step per layer of docs/loops/stack/queue.json; `register`, the open questions.
// A field the records do not prove is left out, so a merge keeps what a person wrote there. `createOnly` names the fields to write only when the row is new (a lane's title and order).
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SYNCED = 'docs/loops/board.synced.json';
/** The runs on the board before it was derived hold orders 1 to 8; derived runs come after them. */
export const FIRST_ORDER = 9;

/** The open question ids of docs/STATE.md's register ("## Open decisions", up to its first "###"): the parse check uses for the token-schema lines. */
export const registerIds = (state) => {
  const register = String(state ?? '').split(/^## Open decisions/m)[1]?.split(/^### /m)[0] ?? '';
  return [...register.matchAll(/^- \*\*(Q\d+)\*\*/gm)].map((m) => m[1]);
};

/** A log scripts/loop.mjs wrote: its own header line and table head. Hand-written logs of the first runs are not lanes on the board. */
const LOOP_LOG = /^Written by `scripts\/loop\.mjs`/m;
const laneRows = (text) => [...text.matchAll(/^\| (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ) \| ([\w-]+) \| (.*) \|$/gm)].map((m) => ({ time: m[1], node: m[2], result: m[3] }));
const layerRows = (text) => [...String(text ?? '').matchAll(/^\| (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ) \| (.*) \|$/gm)].map((m) => ({ time: m[1], what: m[2] }));
const heading = (text) => /^# +(.+?) *$/m.exec(text ?? '')?.[1];
/** A layer log row's verb, as a board node. */
const verb = (what) => (/^in green-/.test(what) ? 'batch' : { added: 'add', started: 'start', done: 'done', drop: 'drop', redo: 'redo', undone: 'undo' }[/^\w+/.exec(what)?.[0]] ?? 'stack');
const layerState = (l) => (l.state === 'active' ? 'building' : l.state === 'dropped' ? 'gap' : l.state === 'done' ? (l.green ? 'passed' : 'merged') : 'queued');
const layerNote = (l) => (l.state === 'dropped' ? `dropped: ${l.note ?? ''}`.trim() : l.state === 'done' ? (l.green ? `in ${l.green}` : 'not yet in a green batch') : l.note ?? '');
const latest = (times) => times.filter(Boolean).sort().at(-1);

/**
 * The whole board from a file reader. `fs.read(path)` returns the text or null; `fs.list(dir)` the names in it (or []). Paths are relative to the repo.
 * @returns {{ collection: 'runs' | 'steps', doc_id: string, data: Record<string, unknown>, createOnly: string[] }[]}
 */
export const derive = (fs) => {
  const docs = [];
  // Lanes, ordered after the hand-written runs by their first log time.
  const lanes = [];
  for (const slug of [...fs.list('docs/loops')].sort()) {
    if (slug === 'stack') continue;
    const log = fs.read(`docs/loops/${slug}/log.md`);
    if (!log || !LOOP_LOG.test(log)) continue;
    const rows = laneRows(log);
    if (!rows.length) continue;
    lanes.push({ slug, rows, title: heading(fs.read(`docs/loops/${slug}/plan.md`)) ?? heading(fs.read(`docs/loops/${slug}/result.md`)) ?? slug });
  }
  lanes.sort((a, b) => (a.rows[0].time < b.rows[0].time ? -1 : a.rows[0].time > b.rows[0].time ? 1 : a.slug < b.slug ? -1 : 1));
  lanes.forEach((lane, i) => {
    const last = lane.rows.at(-1), gate = lane.rows.filter((r) => r.node === 'gate').at(-1);
    const data = { title: lane.title, order: FIRST_ORDER + i, state: lane.rows.some((r) => r.node === 'finish') ? 'done' : 'running', node: last.node, branch: `loop/${lane.slug}`, updated: latest(lane.rows.map((r) => r.time)) };
    if (gate) data.check = gate.result;
    docs.push({ collection: 'runs', doc_id: lane.slug, data, createOnly: ['title', 'order'] });
  });
  // The layer stack: one run, a step per layer.
  const queueText = fs.read('docs/loops/stack/queue.json');
  if (queueText) {
    const q = JSON.parse(queueText);
    const layers = q.layers ?? [];
    const times = [];
    let lastRow = null;
    for (const l of layers) {
      const rows = layerRows(fs.read(`docs/loops/stack/${l.id}-${l.slug}/log.md`));
      for (const r of rows) if (!lastRow || r.time >= lastRow.time) lastRow = r;
      const updated = latest([...rows.map((r) => r.time), l.asked, l.started, l.finished]);
      times.push(updated);
      const data = { run: 'stack', n: l.id, order: Number(/\d+/.exec(l.id)?.[0] ?? 0), title: l.title, state: layerState(l), note: layerNote(l) };
      if (updated) data.updated = updated;
      docs.push({ collection: 'steps', doc_id: `stack.${l.id}`, data, createOnly: [] });
    }
    const greens = layers.map((l) => l.green).filter(Boolean).sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)));
    const data = {
      title: 'The layer stack', order: FIRST_ORDER + lanes.length, state: layers.some((l) => l.state === 'active' || l.state === 'queued') ? 'running' : 'done',
      step: layers.filter((l) => l.state === 'active').map((l) => l.id).join(', '),
      steps_total: layers.length, steps_merged: layers.filter((l) => l.state === 'done').length, steps_passed: layers.filter((l) => l.state === 'done' && l.green).length,
    };
    if (lastRow) data.node = verb(lastRow.what);
    if (greens.length) data.check = `last green batch ${greens.at(-1)}`;
    const updated = latest(times);
    if (updated) data.updated = updated;
    docs.push({ collection: 'runs', doc_id: 'stack', data, createOnly: ['order'] });
  }
  // The register: one run waiting on the user.
  const ids = registerIds(fs.read('docs/STATE.md'));
  docs.push({ collection: 'runs', doc_id: 'register', data: { title: 'Open decisions (the register)', order: FIRST_ORDER + lanes.length + 1, ...(ids.length ? { state: 'waiting', waiting: `${ids.length} open: ${ids.join(', ')}` } : { state: 'done', waiting: '', note: 'No question is open.' }) }, createOnly: ['order'] });
  return docs;
};

/** JSON with sorted keys, so a hash does not depend on the order fields were set in. */
const canonical = (v) => (Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}` : JSON.stringify(v));
export const keyOf = (d) => `${d.collection}/${d.doc_id}`;
export const hashOf = (d) => createHash('sha256').update(canonical({ data: d.data, createOnly: d.createOnly })).digest('hex').slice(0, 16);
/** The snapshot document: a status, as docs/registry.ts requires of a JSON document, and a hash per document synced. */
export const snapshotOf = (docs) => ({ status: 'Status: maintained.', synced: Object.fromEntries(docs.map((d) => [keyOf(d), hashOf(d)]).sort(([a], [b]) => (a < b ? -1 : 1))) });
/** What the board lacks: documents derived and not synced as they are now (`changed`), and documents synced that are no longer derived (`gone`, which no write removes). */
export const behind = (docs, snapshot) => {
  const synced = snapshot?.synced ?? {};
  const changed = docs.filter((d) => synced[keyOf(d)] !== hashOf(d));
  const keys = new Set(docs.map(keyOf));
  return { changed, gone: Object.keys(synced).filter((k) => !keys.has(k)).sort() };
};

/** A reader over the repo on disk. */
export const diskFs = (root) => ({
  read: (p) => { try { return readFileSync(join(root, p), 'utf8'); } catch { return null; } },
  list: (p) => { try { return readdirSync(join(root, p)); } catch { return []; } },
});
export const readSnapshot = (fs) => { try { return JSON.parse(fs.read(SYNCED) ?? 'null'); } catch { return null; } };

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const fs = diskFs(root);
  const [cmd, ...rest] = process.argv.slice(2);
  const docs = derive(fs);
  if (cmd === 'diff') {
    const { changed, gone } = behind(docs, readSnapshot(fs));
    const i = rest.indexOf('--out'), out = i < 0 ? null : rest[i + 1];
    if (i >= 0 && !out) { console.error('refused: --out needs a directory'); process.exit(1); }
    for (const d of changed) console.log(`${keyOf(d)}${d.createOnly.length ? `  (only when new: ${d.createOnly.join(', ')})` : ''}`);
    for (const k of gone) console.log(`${k}  gone from the records: delete it on the board by hand, if at all`);
    if (out) {
      mkdirSync(out, { recursive: true });
      const manifest = changed.map((d) => {
        const file = `${d.collection}__${d.doc_id}.json`;
        writeFileSync(join(out, file), JSON.stringify({ collection: d.collection, doc_id: d.doc_id, data: d.data, createOnly: d.createOnly }, null, 2) + '\n');
        return { collection: d.collection, doc_id: d.doc_id, file, createOnly: d.createOnly };
      });
      writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
      console.log(`${changed.length} documents written to ${out}, listed in ${join(out, 'manifest.json')}`);
    }
    console.log(`${changed.length} of ${docs.length} documents behind the records${gone.length ? `, ${gone.length} gone` : ''}`);
  } else if (cmd === 'synced') {
    writeFileSync(join(root, SYNCED), JSON.stringify(snapshotOf(docs), null, 2) + '\n');
    console.log(`${SYNCED}: ${docs.length} documents recorded as synced`);
  } else {
    console.error('refused: give diff [--out <dir>] or synced');
    process.exit(1);
  }
}
