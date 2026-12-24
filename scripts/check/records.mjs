// check.mjs's section "records": run(S) is called by scripts/check.mjs in the order the sections print. S carries what an earlier section declared that a later one reads.
import { readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { at, read, root } from '../fs.mjs';
import { blocks } from '../build/registries.mjs';
import { catalog } from '../build/catalog.mjs';
import { build, pageHash, keepPages } from '../build/outputs.mjs'; // the generated files, not in git (D63)
import { derive as deriveBoard, behind as boardBehind, snapshotOf as boardSnapshot, diskFs as boardFs, readSnapshot as boardSynced, SYNCED as BOARD_SYNCED } from '../board.mjs'; // the run board's rows and the register's ids
import { section, check, same, diff, say } from './shared.mjs';
import { claudeMarkdown, listDir } from './agents.mjs';

export default async function run(S) {
  const { diskFs, entryFiles } = S;
// ---- records: one register of open questions, a status on every document, a kind for every published page (docs/registry.ts) ----
section('records');
{
  const { createHash } = await import('node:crypto');
  const reg = (await import(at('docs/registry.ts'))).default;
  const onDisk = [...(await readdir(at('docs'))).filter((f) => f.endsWith('.md') || f.endsWith('.json')), 'loops/README.md', 'loops/board.synced.json'];
  const statusLine = (d) => d.status === 'maintained' ? 'Status: maintained.' : d.status === 'record' ? `Status: record of ${d.date}, waits for ${d.waitsFor}.` : `Status: superseded by ${d.by}.`;
  const docBad = [];
  if (!same(reg.docs.map((d) => d.file), onDisk)) docBad.push(`docs/registry.ts and the files under docs/ differ (${diff(reg.docs.map((d) => d.file), onDisk)})`);
  for (const d of reg.docs) {
    const text = await read('docs', d.file).catch(() => '');
    // A JSON document cannot carry a status line: its top-level "status" field holds the same sentence.
    const third = d.file.endsWith('.json') ? (() => { try { return String(JSON.parse(text).status ?? ''); } catch { return 'not valid JSON'; } })() : text.split('\n')[2] ?? '';
    if (!['maintained', 'record', 'superseded'].includes(d.status)) docBad.push(`${d.file}: status "${d.status}" is not maintained, record or superseded`);
    else if (d.status === 'record' && !(/^\d{4}-\d\d-\d\d$/.test(d.date ?? '') && d.waitsFor)) docBad.push(`${d.file}: a record needs a date and the goal it waits for`);
    else if (d.status === 'superseded' && !(d.by && await read(d.by).then(() => true, () => false))) docBad.push(`${d.file}: superseded by a file that does not exist`);
    else if (third !== statusLine(d)) docBad.push(`${d.file}: its ${d.file.endsWith('.json') ? 'status field' : 'third line'} is "${third.slice(0, 60)}", the registry says "${statusLine(d)}"`);
  }
  check(!docBad.length, 'docs: every document (.md or .json) is in docs/registry.ts, with the status its third line, or a JSON document\'s status field, states', docBad.join('; '));

  // Each decision row of docs/decisions.md has four cells, # | Decision | Why | Cost, once an escaped pipe (`\|`) is no divider (docs/language-rubric.md; L-371). A status in the Cost cell is allowed for now.
  const decisionRowProblems = (text) => text.split('\n').filter((l) => /^\| D\d+ \|/.test(l)).flatMap((l) => {
    const cells = l.replace(/\\\|/g, '\u0001').split('|'), id = /^\| (D\d+) \|/.exec(l)[1];
    return cells.length === 6 && cells[0] === '' && cells[5].trim() === '' ? [] : [`${id} has ${Math.max(cells.length - 2, 0)} cells, not four (escape a pipe inside a cell as \\|; a row ends with " |")`];
  });
  const decisionProblems = decisionRowProblems(await read('docs/decisions.md'));
  check(!decisionProblems.length, 'docs/decisions.md: every `| D<n> |` row has four cells: the id, the decision, why and the cost', decisionProblems.join('; '));
  {
    const row = (s) => `| D1 | a | b | c |${s}`;
    const wrong = [['a well-formed row', decisionRowProblems(row('')).length === 0], ['a short row', decisionRowProblems('| D1 | a | b |').length === 1], ['two cells', decisionRowProblems('| D1 | a |').length === 1], ['an unescaped pipe', decisionRowProblems('| D1 | a | b|c | d |').length === 1], ['an escaped pipe', decisionRowProblems('| D1 | a \\| b | c | d |').length === 0],
      ['an empty cost cell', decisionRowProblems('| D1 | a | b | |').length === 0], ['a row with no closing pipe', decisionRowProblems('| D1 | a | b | c').length === 1], ['a header row is not a decision', decisionRowProblems('| # | Decision | Why |').length === 0]].filter((c) => !c[1]).map((c) => c[0]);
    check(!wrong.length, 'docs/decisions.md: the four-cell rule refuses a short row, an unescaped pipe and an open row, and passes an escaped pipe and an empty cell, on fixtures', 'not as expected: ' + wrong.join(', '));
  }

  // The register: the "Open decisions" section of docs/STATE.md. A reference to a Q id anywhere else must name an entry it holds.
  const state = await read('docs/STATE.md');
  const regText = state.slice(state.indexOf('\n## Open decisions'), state.indexOf('\n## ', state.indexOf('\n## Open decisions') + 4));
  const open = regText.split('\n### ')[0]; // a sub-section holds what is settled, not open
  const entries = [...open.matchAll(/^- \*\*(Q\d+)\*\* \((.*?)\): /gm)].map((m) => ({ id: m[1], head: m[2] })); // the head ends at the first `): `, so it may hold a bracket
  const qBad = [];
  if (!regText) qBad.push('docs/STATE.md has no "## Open decisions" section');
  for (const e of entries) if (!/^asked \d{4}-\d\d-\d\d; blocks [^;]+(; deferred until [^;]+)?$/.test(e.head)) qBad.push(`${e.id}: its head must read "asked YYYY-MM-DD; blocks …" and may end "; deferred until …", it reads "${e.head}"`);
  const ids = entries.map((e) => e.id);
  if (new Set(ids).size !== ids.length) qBad.push(`an id is used twice: ${ids.join(', ')}`);
  for (const m of open.matchAll(/^[-*] \*\*(?!Q\d+\*\* \(.*?\): )[^\n]{0,40}/gm)) qBad.push(`an entry without an id and a head: "${m[0]}"`);
  const elsewhere = [['docs/STATE.md', state.replace(open, open.replace(/^- \*\*Q\d+\*\* /gm, '- '))]]; // the whole file but the entries' own ids: the settled part and an entry's text are scanned too
  for (const f of [...new Set(['CLAUDE.md', 'AGENTS.md', '.claude/CONTEXT.md', 'kit/CONTEXT.md', 'tokens/CONTEXT.md', 'scripts/CONTEXT.md', 'jig/CONTEXT.md', 'demo/CONTEXT.md', ...(await entryFiles(diskFs)).filter((f) => /(^|\/)(CLAUDE|AGENTS|INDEX|CONTEXT)\.md$/.test(f)), ...(await claudeMarkdown(listDir))]), 'docs/registry.ts', ...reg.docs.filter((d) => d.file !== 'STATE.md').map((d) => `docs/${d.file}`)]) elsewhere.push([f, await read(f).catch(() => '')]);
  const qRefs = (pairs, open) => pairs.flatMap(([f, text]) => [...text.matchAll(/(?<![\w-])Q(\d+)(?![\w-])/g)].filter((m) => !open.includes(`Q${m[1]}`)).map((m) => `${f} refers to Q${m[1]}, which the register does not hold (answered, or never asked)`));
  qBad.push(...qRefs(elsewhere, ids));
  check(!qBad.length, 'docs/STATE.md: every open question has an id, the date asked and what it blocks, and no file refers to one that is not open', [...new Set(qBad)].join('; '));
  {
    // Fixture: the files found by folder (an agent, a skill's file, a rule) are each refused for a Q id the register lacks, and none for one it holds.
    const tree = { '.claude/agents': ['a.md'], '.claude/skills': ['s'], '.claude/skills/s': ['SKILL.md'], '.claude/rules': ['r.md'] };
    const found = await claudeMarkdown(async (d) => tree[d] ?? []), bad = [];
    for (const f of found) {
      if (qRefs([[f, 'see Q999.']], ['Q1']).length !== 1) bad.push(`${f} with a Q id the register lacks was not refused`);
      if (qRefs([[f, 'see Q1.']], ['Q1']).length) bad.push(`${f} with an open Q id was refused`);
    }
    if (found.length !== 3) bad.push(`the fixture tree gave ${found.length} files, not 3`);
    check(!bad.length, 'docs/STATE.md: a Q id the register lacks is refused in an agent, a skill file and a rule found by folder, an open one is not, on fixtures', bad.join('; '));
  }

  // The digest the root CLAUDE.md imports in place of STATE.md (L-280): written by scripts/state-digest.mjs, and held to what that script writes now.
  {
    const { digest, digestFor, tryDigest, behind, DIGEST, COMMAND } = await import('../state-digest.mjs');
    // The line compares the file with what the script writes from this tree's own package.json, queue and STATE.md; a commit's digest is built by stack.mjs from the sources as committed (L-343), which this line does not see.
    let now = null, problem = '';
    try { now = digestFor(root); } catch (error) { problem = error.message; }
    const onDisk = await read(DIGEST).catch(() => null);
    check(now !== null && onDisk !== null && !behind(onDisk, now), `${DIGEST} is what \`${COMMAND}\` writes from this tree's package.json, queue and STATE.md`, problem || `${DIGEST} is behind its sources (package.json, the queue, STATE's register or Tracked) or missing: run \`${COMMAND}\` and keep the file`);
    const pkg = { version: '1.0.0' }, queue = { green: 3, greenCounts: { total: 30, chromium: 11, firefox: 10, webkit: 9 }, layers: [{ id: 'L-001', state: 'active', title: 'one' }] };
    const state = '# S\n\n## Open decisions (r)\n\n- **Q1** (asked 2026-01-01; blocks nothing): x\n\n### Settled\n\n- y\n\n## Known gaps\n\n### Tracked (t)\n\n- a\n\n1. n\n';
    const base = digest({ pkg, queue, state }), stale = [];
    if (behind(base, digest({ pkg, queue, state }))) stale.push('an unchanged digest is refused');
    for (const [what, input] of [['the version', { pkg: { version: '1.0.1' }, queue, state }], ['the last green', { pkg, queue: { ...queue, green: 4 }, state }], ['its counts', { pkg, queue: { ...queue, greenCounts: { ...queue.greenCounts, total: 31 } }, state }], ['its platform', { pkg, queue: { ...queue, greenPlatform: 'linux' }, state }], ['a layer', { pkg, queue: { ...queue, layers: [] }, state }], ['the register', { pkg, queue, state: state.replace('blocks nothing', 'blocks y') }], ['Tracked', { pkg, queue, state: state.replace('- a\n', '- b\n') }]]) if (!behind(base, digest(input))) stale.push(`a digest written before a change of ${what} is accepted`);
    // L-343: Tracked ends at the next heading, not at a numbered line; a missing heading or version is a named problem, never a throw.
    const tracked = (st) => { const text = digest({ pkg, queue, state: st }); return text.slice(text.indexOf('### Tracked')); };
    const withNumbered = state.replace('1. n\n', '1. n\n\n- kept after a numbered line\n\n## After\n\n- outside\n');
    if (!tracked(withNumbered).includes('- kept after a numbered line')) stale.push('a numbered line inside Tracked ends it');
    if (tracked(withNumbered).includes('outside') || tracked(withNumbered).includes('## After')) stale.push('Tracked runs past the next heading');
    const reader = (st, pk = '{"version":"1.0.0"}') => (p) => ({ 'package.json': pk, 'docs/STATE.md': st, 'docs/loops/stack/queue.json': JSON.stringify(queue) })[p] ?? null;
    for (const [what, st, pk, named] of [['Tracked', state.replace('### Tracked', '### Tracking'), undefined, '### Tracked'], ['the register', state.replace('## Open decisions', '## Questions'), undefined, '## Open decisions'], ['the version', state, '{}', 'version']]) {
      const got = tryDigest(reader(st, pk));
      if (got.text !== undefined || !got.problem?.includes(named)) stale.push(`a missing ${what} was not a problem naming ${named}: ${JSON.stringify(got).slice(0, 120)}`);
    }
    if (tryDigest(reader(state)).problem) stale.push('a whole fixture gave a problem');
    check(!stale.length, 'the state digest: one written before a change of the version, the last green, its counts or its platform, a layer, the register or Tracked is refused, an unchanged one is not, on fixtures', stale.join('; '));
    // L-420: green-143 ran on Linux and the digest printed macOS's flat counts under its name.
    const plat = [], counted = { ...queue.greenCounts, linux: { total: 20, chromium: 7, firefox: 7, webkit: 6 } };
    const lineOf = (q) => digest({ pkg, queue: q, state }).split('\n').find((l) => l.startsWith('**Last full check'));
    const onLinux = lineOf({ ...queue, greenCounts: counted, greenPlatform: 'linux' }), onMac = lineOf({ ...queue, greenCounts: counted });
    if (!onLinux.includes('run on Linux: 20 passes (Chromium 7, Firefox 7, WebKit 6)')) plat.push(`a Linux green printed ${onLinux}`);
    if (!onMac.includes('run on macOS: 30 passes (Chromium 11, Firefox 10, WebKit 9)')) plat.push(`a green with no platform printed ${onMac}`);
    if (!lineOf({ ...queue, greenPlatform: 'linux' }).includes('run on Linux, its counts not stored')) plat.push('a Linux green with only macOS counts printed counts');
    check(!plat.length, "the state digest prints the counts of the platform that ran the newest green (the queue's greenPlatform; none is macOS) and names it, on fixtures", plat.join('; '));
  }

  // D182: the line holds on main and on a batch's detached snapshot of it. A stack's queue (docs/loops/stack/queue.json) is main's own record, so a tree that holds one and is on no named branch is main; a named branch (a lane's `loop/<slug>`) is itself.
  const queue = await read('docs/loops/stack/queue.json').then((t) => JSON.parse(t), () => null);
  const gitBranch = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout?.trim();
  const inProgress = (st) => /^## In progress/m.test(st);
  const heldBranch = ({ git, queue: q }) => (git && git !== 'HEAD' ? git : q ? 'main' : git ?? '');
  const refused = ({ git, queue: q, state: st }) => heldBranch({ git, queue: q }) === 'main' && inProgress(st);
  check(!refused({ git: gitBranch, queue, state }), 'docs/STATE.md on main has no "In progress" section', 'a loop keeps that section on its own branch and removes it when it finishes: a loop was merged unfinished, or a session worked on main');
  {
    const open = '# S\n\n## In progress\n\n- x\n', q = { next: 1, layers: [] };
    const cases = [['main', { git: 'main', queue: q, state: open }, true], ['a batch\'s detached snapshot with the queue', { git: 'HEAD', queue: q, state: open }, true], ['a lane\'s own branch', { git: 'loop/x', queue: q, state: open }, false], ['a detached tree with no queue', { git: 'HEAD', queue: null, state: open }, false], ['main with the section gone', { git: 'main', queue: q, state: '# S\n' }, false]];
    const bad = cases.filter(([, input, want]) => refused(input) !== want).map(([what, , want]) => `${what} was ${want ? 'accepted' : 'refused'}`);
    check(!bad.length, 'docs/STATE.md: an "In progress" section is refused on main and on a detached snapshot that holds the stack\'s queue, not on a lane\'s branch, whatever branch this run is on, on fixtures', bad.join('; '));
  }

  // Published pages. A generated page is stale when its source file is no longer the one that was published. A stale line does not fail: read it, as a skip line.
  const pageBad = [];
  for (const m of state.matchAll(/https:\/\/claude\.ai\/artifact\/\w+/g)) if (!reg.pages.some((p) => p.url === m[0])) pageBad.push(`docs/STATE.md names ${m[0]}, which docs/registry.ts does not list`);
  for (const p of reg.pages) {
    if (!['live', 'generated', 'snapshot'].includes(p.kind) || !/^https:\/\//.test(p.url ?? '')) { pageBad.push(`${p.title}: needs a url and a kind of live, generated or snapshot`); continue; }
    if (p.kind === 'snapshot' && !/^\d{4}-\d\d-\d\d$/.test(p.asOf ?? '')) pageBad.push(`${p.title}: a snapshot needs the date it is as of`);
    // D213: every page's bytes are committed at artifacts/<id>/index.html, the copy /publish uploads; a generated page's copy is the bytes its published hash names.
    const local = /^artifacts\/[a-z0-9-]+\/index\.html$/.test(p.local ?? '') ? await readFile(at(p.local)).catch(() => null) : null;
    if (!local) { pageBad.push(`${p.title}: needs local, artifacts/<id>/index.html, a file that exists (${p.local ?? 'none'})`); continue; }
    if (p.kind === 'generated' && pageHash(local) !== p.published) pageBad.push(`${p.title}: ${p.local} is not the page published at ${p.published} (it is ${pageHash(local)}); copy the green batch's page there with the hash`);
    if (p.kind !== 'generated') continue;
    const bytes = await readFile(at(p.source ?? '')).catch(() => null);
    if (!bytes) { pageBad.push(`${p.title}: its source ${p.source} does not exist`); continue; }
    const now = pageHash(bytes); // the hash a green batch prints for its kept page (keepPages in scripts/build/outputs.mjs)
    if (now !== p.published) say('stale', `${p.title}: ${p.source} is not what was published (${p.published || 'never recorded'}); when Kim asks (D246), republish it, then set published: "${now}" in docs/registry.ts`);
  }
  const folders = (await readdir(at('artifacts'), { withFileTypes: true }).catch(() => [])).filter((d) => d.isDirectory()).map((d) => `artifacts/${d.name}/index.html`);
  for (const f of folders) if (!reg.pages.some((p) => p.local === f)) pageBad.push(`${f} is the page of no row of docs/registry.ts`);
  for (const f of new Set(reg.pages.map((p) => p.local).filter((l, i, a) => a.indexOf(l) !== i))) pageBad.push(`${f} is the local copy of two rows`);
  check(!pageBad.length, 'docs/registry.ts: every published page has a url, a kind and its committed copy in artifacts/ (D213), a snapshot its date, a generated page its source and a copy at its published hash; every folder of artifacts/ is a row\'s', pageBad.join('; '));

  // The run board, "Affine UI Runs" (live): its rows are derived from the records by scripts/board.mjs; only a session can write them, so a board behind is `stale`, not a FAIL.
  {
    const synced = boardSynced(boardFs(root));
    const shapeOk = !!synced && synced.status === 'Status: maintained.' && synced.synced && typeof synced.synced === 'object' && Object.values(synced.synced).every((h) => /^[0-9a-f]{16}$/.test(h));
    check(shapeOk, `${BOARD_SYNCED}: a status and a 16-digit hash per synced document`, 'write it only with node scripts/board.mjs synced');
    const board = deriveBoard(boardFs(root));
    const late = boardBehind(board, synced);
    const n = late.changed.length + late.gone.length;
    if (n) say('stale', `Affine UI Runs: ${n} rows behind the records; when Kim asks (D246), run node scripts/board.mjs diff, write them, then node scripts/board.mjs synced`);

    // Fixtures: an in-memory tree with a finished lane, a lane mid-run, a dropped layer, a layer in a green batch, a layer done since, an active layer and a register.
    const loopLog = (slug, rows) => `# ${slug}: the run's log\n\nWritten by \`scripts/loop.mjs\`; times are the clock's, UTC.\n\n| Time | Node | Result |\n|---|---|---|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
    const layerLog = (rows) => `| When (UTC) | What |\n|---|---|\n${rows.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
    const tree = () => ({
      'docs/loops/alpha/log.md': loopLog('alpha', [['2026-01-01T00:00:00Z', 'start', 'from loop/next at a1'], ['2026-01-01T01:00:00Z', 'gate', 'green: 10 passes'], ['2026-01-01T01:00:05Z', 'finish', 'merged into loop/next']]),
      'docs/loops/alpha/result.md': '# alpha: result\n',
      'docs/loops/beta/log.md': loopLog('beta', [['2026-01-02T00:00:00Z', 'start', 'from loop/next at b1']]),
      'docs/loops/handmade/log.md': '# handmade: the run\n\nWritten by hand.\n\n| Time | Node | Result |\n|---|---|---|\n| 2026-01-01T00:00:00Z | gate | green |\n',
      'docs/loops/stack/queue.json': JSON.stringify({ next: 5, green: 1, layers: [
        { id: 'L-001', slug: 'one', title: 'One', state: 'done', asked: '2026-01-03T00:00:00Z', finished: '2026-01-03T01:00:00Z', green: 'green-1' },
        { id: 'L-002', slug: 'two', title: 'Two', state: 'dropped', asked: '2026-01-03T00:00:00Z', note: 'not wanted' },
        { id: 'L-003', slug: 'three', title: 'Three', state: 'done', asked: '2026-01-03T00:00:00Z', finished: '2026-01-03T03:00:00Z' },
        { id: 'L-004', slug: 'four', title: 'Four', state: 'active', asked: '2026-01-03T00:00:00Z', started: '2026-01-03T03:00:00Z' },
      ] }),
      'docs/loops/stack/L-001-one/log.md': layerLog([['2026-01-03T00:00:00Z', 'added'], ['2026-01-03T01:00:00Z', 'done: static'], ['2026-01-03T02:00:00Z', 'in green-1']]),
      'docs/STATE.md': '# State\n\n## Open decisions (the register)\n\n- **Q2** (asked 2026-01-01; blocks nothing): x\n- **Q7** (asked 2026-01-01; blocks y): z\n\n### Settled\n\n- **Q9** is not open\n\n## Known gaps\n',
    });
    const memFs = (files) => ({ read: (p) => files[p] ?? null, list: (d) => [...new Set(Object.keys(files).filter((p) => p.startsWith(`${d}/`)).map((p) => p.slice(d.length + 1).split('/')[0]))] });
    const byKey = (docs) => Object.fromEntries(docs.map((d) => [`${d.collection}/${d.doc_id}`, d]));
    const unitBad = [];
    const got = byKey(deriveBoard(memFs(tree())));
    const expect = (key, want) => { const d = got[key]; if (!d) { unitBad.push(`${key} is not derived`); return; } if (!isDeepStrictEqual(d.data, want)) unitBad.push(`${key} is ${JSON.stringify(d.data)}, expected ${JSON.stringify(want)}`); };
    expect('runs/alpha', { title: 'alpha: result', order: 9, state: 'done', node: 'finish', branch: 'loop/alpha', check: 'green: 10 passes', updated: '2026-01-01T01:00:05Z' });
    expect('runs/beta', { title: 'beta', order: 10, state: 'running', node: 'start', branch: 'loop/beta', updated: '2026-01-02T00:00:00Z' });
    expect('steps/stack.L-001', { run: 'stack', n: 'L-001', order: 1, title: 'One', state: 'passed', note: 'in green-1', updated: '2026-01-03T02:00:00Z' });
    expect('steps/stack.L-002', { run: 'stack', n: 'L-002', order: 2, title: 'Two', state: 'gap', note: 'dropped: not wanted', updated: '2026-01-03T00:00:00Z' });
    expect('steps/stack.L-003', { run: 'stack', n: 'L-003', order: 3, title: 'Three', state: 'merged', note: 'not yet in a green batch', updated: '2026-01-03T03:00:00Z' });
    expect('steps/stack.L-004', { run: 'stack', n: 'L-004', order: 4, title: 'Four', state: 'building', note: '', updated: '2026-01-03T03:00:00Z' });
    expect('runs/stack', { title: 'The layer stack', order: 11, state: 'running', step: 'L-004', steps_total: 4, steps_merged: 2, steps_passed: 1, node: 'batch', check: 'last green batch green-1', updated: '2026-01-03T03:00:00Z' });
    expect('runs/register', { title: 'Open decisions (the register)', order: 12, state: 'waiting', waiting: '2 open: Q2, Q7' });
    if (got['runs/handmade']) unitBad.push('a log scripts/loop.mjs did not write is derived as a lane');
    if (got['runs/alpha'] && !isDeepStrictEqual(got['runs/alpha'].createOnly, ['title', 'order'])) unitBad.push("a lane's title and order are not create-only");
    check(!unitBad.length, 'run board: the derivation of a finished lane, a lane mid-run, a dropped layer, a layer in a green batch, one done since, an active one and the register, on fixtures', unitBad.join('; '));

    const staleBad = [];
    const base = tree(), snap = boardSnapshot(deriveBoard(memFs(base)));
    const count = (files) => { const b = boardBehind(deriveBoard(memFs(files)), snap); return b.changed.length + b.gone.length; };
    if (count(tree()) !== 0) staleBad.push(`an identical board reads ${count(tree())} rows behind`);
    const added = tree(); const q = JSON.parse(added['docs/loops/stack/queue.json']); q.layers.push({ id: 'L-005', slug: 'five', title: 'Five', state: 'queued', asked: '2026-01-04T00:00:00Z' }); added['docs/loops/stack/queue.json'] = JSON.stringify(q);
    if (count(added) === 0) staleBad.push('a layer added to the queue is not behind');
    const grown = tree(); grown['docs/loops/beta/log.md'] = loopLog('beta', [['2026-01-02T00:00:00Z', 'start', 'from loop/next at b1'], ['2026-01-02T01:00:00Z', 'gate', 'red: 1 FAIL']]);
    if (count(grown) === 0) staleBad.push('a lane log that gained a row is not behind');
    if (boardBehind(deriveBoard(memFs(tree())), { status: 'Status: maintained.', synced: {} }).changed.length !== Object.keys(snap.synced).length) staleBad.push('an empty snapshot does not count every document behind');
    check(!staleBad.length, 'run board: a layer added and a lane log row added make it stale, an identical board does not, an empty snapshot counts every row, on fixtures', staleBad.join('; '));
  }

  // The route trial (docs/loops/route-trial/tasks.json, schema 6a): its answer key names what exists, and each trial record beside it answers every task once.
  // A heading is a Markdown heading line outside a code fence, its text matched exactly (`kit/catalog.md#ui-button` is `### ui-button`).
  const headingsOf = (text) => { const out = new Set(); let fence = false; for (const line of text.split('\n')) { if (/^\s*(```|~~~)/.test(line)) fence = !fence; else if (!fence) { const m = /^#{1,6} +(.+?) *#* *$/.exec(line); if (m) out.add(m[1]); } } return out; };
  const routeProblems = async (doc, records, readText, choiceIds = []) => {
    const out = []; // [rule, message]
    const tasks = Array.isArray(doc?.tasks) ? doc.tasks : [];
    if (!Array.isArray(doc?.tasks) || !tasks.length) out.push(['shape', 'tasks.json has no tasks array']);
    if (typeof doc?.status !== 'string' || !/^Status: /.test(doc.status)) out.push(['shape', 'tasks.json needs a "status" field that reads "Status: …"']);
    const ids = tasks.map((t) => t?.id);
    for (const id of new Set(ids.filter((id, i) => ids.indexOf(id) !== i))) out.push(['duplicate', `the id "${id}" is used twice`]);
    for (const t of tasks) {
      if (typeof t?.id !== 'string' || !t.id || typeof t.task !== 'string' || !t.task || !Array.isArray(t.expect) || !t.expect.length) { out.push(['shape', `task ${JSON.stringify(t?.id)} needs an id, a task and a non-empty expect`]); continue; }
      if (t.as !== 'consumer' && t.as !== 'author') out.push(['as', `${t.id}: "as" is ${JSON.stringify(t.as)}, not consumer or author`]);
      for (const e of t.expect) {
        const [path, heading] = String(e).split(/#(.*)/s);
        const text = await readText(path);
        if (text === null) { out.push(['path', `${t.id}: ${path} does not exist`]); continue; }
        if (heading !== undefined && !(path.endsWith('.md') && headingsOf(text).has(heading))) out.push(['heading', `${t.id}: ${path} has no heading "${heading}"`]);
      }
    }
    // Every choice of kit/choices.ts has a consumer task whose id is the choice's id, a dash and a number (L-325): a new choice without one is a route nobody tried.
    for (const c of choiceIds) if (!tasks.some((t) => t?.as === 'consumer' && new RegExp(`^${c}-\\d+$`).test(String(t.id)))) out.push(['choice', `kit/choices.ts has the choice "${c}" and no consumer task "${c}-<n>" in tasks.json`]);
    for (const [name, rec] of records) {
      const rows = Array.isArray(rec?.rows) ? rec.rows : [];
      if (!Array.isArray(rec?.rows)) { out.push(['record', `${name}: has no rows array`]); continue; }
      const seen = rows.map((r) => r?.id);
      for (const id of ids) { const n = seen.filter((s) => s === id).length; if (n !== 1) out.push(['record', `${name}: ${n ? n + ' rows' : 'no row'} for task ${id}`]); }
      for (const s of new Set(seen.filter((s) => !ids.includes(s)))) out.push(['record', `${name}: a row for ${JSON.stringify(s)}, which is no task`]);
      for (const r of rows) if (!(Array.isArray(r?.opened) && typeof r?.answer === 'string' && typeof r?.match === 'boolean')) out.push(['record', `${name}: the row for ${JSON.stringify(r?.id)} needs opened (a list), answer (text) and match (true or false)`]);
    }
    return out;
  };
  const readOrNull = (p) => read(p).catch(() => null);
  const trialDir = 'docs/loops/route-trial';
  let trial = null, trialWhy = '';
  try { trial = JSON.parse(await read(`${trialDir}/tasks.json`)); } catch (e) { trialWhy = e.message; }
  const records = [];
  for (const f of (await readdir(at(trialDir)).catch(() => [])).filter((f) => f.endsWith('.json') && f !== 'tasks.json').sort()) {
    try { records.push([`${trialDir}/${f}`, JSON.parse(await read(`${trialDir}/${f}`))]); } catch (e) { records.push([`${trialDir}/${f}`, { why: e.message }]); }
  }
  const choiceIds = (await import(at('kit/choices.ts'))).default.map((c) => c.id);
  const trialBad = trial ? await routeProblems(trial, records, readOrNull, choiceIds) : [['shape', `${trialDir}/tasks.json cannot be read: ${trialWhy}`]];
  check(!trialBad.length, `route trial: every task's answer names an existing file or heading, ids are unique, and each trial record has a row per task (${trial?.tasks?.length ?? 0} tasks, ${records.length} records)`, trialBad.map((p) => p[1]).join('; ') + `. Fix ${trialDir}/tasks.json or the record: an expect entry is a repo path, or a .md path, # and a heading's exact text`);

  // Every folder guide with an "## Author…" heading has a task whose expect names that heading (a guide's way to change it is walked by the trial).
  const authorHeadings = (text) => { const out = []; let fence = false; for (const line of text.split('\n')) { if (/^\s*(```|~~~)/.test(line)) fence = !fence; else if (!fence) { const m = /^## (Author.*)$/.exec(line); if (m) out.push(m[1].trimEnd()); } } return out; };
  const authorGaps = (guides, doc) => {
    const named = new Set((doc?.tasks ?? []).filter((t) => t?.as === 'author').flatMap((t) => (Array.isArray(t.expect) ? t.expect : []).map(String)));
    return guides.flatMap(([file, text]) => authorHeadings(text).map((h) => `${file}#${h}`)).filter((e) => !named.has(e));
  };
  {
    const guides = [];
    for (const f of (await entryFiles(diskFs)).filter((f) => f.endsWith('/CONTEXT.md'))) guides.push([f, (await readOrNull(f)) ?? '']);
    const gaps = trial ? authorGaps(guides, trial) : [];
    check(!gaps.length, 'route trial: every folder CONTEXT.md with an "## Author" heading has an author task whose expect names it', `no task names: ${gaps.join(', ')}. Add one to ${trialDir}/tasks.json, shaped like author-tokens`);
    const g = [['a.md', '# A\n\n## Author a thing\n\n```\n## Author fenced\n```\n']], task = (e) => ({ tasks: [{ id: 'x', as: 'author', task: 't', expect: e }] });
    const bad = [];
    if (authorGaps(g, task(['a.md#Author a thing'])).length) bad.push('a named heading was refused');
    if (authorGaps(g, task(['a.md#Author fenced'])).join() !== 'a.md#Author a thing') bad.push('an unnamed heading was not the only one refused (a fenced heading counts or the wrong task passed)');
    if (authorGaps(g, { tasks: [] }).join() !== 'a.md#Author a thing') bad.push('a guide with no task at all was not refused');
    check(!bad.length, 'route trial: the author-coverage rule refuses a guide heading no task names and passes one it names, ignoring a fenced heading, on fixtures', bad.join('; '));
  }

  // Fixtures, each one change to a sample that passes, each caught by its own rule alone.
  {
    const files = { 'a.md': '# A\n\n## Author\n\n```\n## Fenced\n```\n', 'b.ts': 'x' };
    const readFixture = async (p) => files[p] ?? null;
    const sample = () => ({ status: 'Status: maintained.', tasks: [{ id: 't1', as: 'consumer', task: 'one', expect: ['a.md#A', 'b.ts'] }, { id: 't2', as: 'author', task: 'two', expect: ['a.md#Author'] }] });
    const row = (id) => ({ id, opened: ['a.md'], answer: 'b.ts', match: true });
    const fixtureBad = [];
    const control = await routeProblems(sample(), [['r.json', { rows: [row('t1'), row('t2')] }]], readFixture);
    if (control.length) fixtureBad.push(`the unchanged sample is refused: ${control.map((p) => p[1]).join('; ')}`);
    const cases = [
      ['path', 'a missing path', (d) => { d.tasks[0].expect[1] = 'c.ts'; }],
      ['heading', 'a missing heading', (d) => { d.tasks[0].expect[0] = 'a.md#B'; }],
      ['heading', 'a heading only inside a code fence', (d) => { d.tasks[1].expect[0] = 'a.md#Fenced'; }],
      ['duplicate', 'a duplicate id', (d) => { d.tasks.push({ ...d.tasks[0] }); }],
      ['as', 'an "as" that is neither value', (d) => { d.tasks[1].as = 'maintainer'; }],
      ['record', 'a record with a task left out', null, [['r.json', { rows: [row('t1')] }]]],
    ];
    for (const [rule, what, change, recs] of cases) {
      const d = sample(); change?.(d);
      const got = await routeProblems(d, recs ?? [['r.json', { rows: [row('t1'), row('t2')] }]], readFixture);
      if (!got.length || got.some((p) => p[0] !== rule)) fixtureBad.push(`${what}: expected the ${rule} rule alone, got ${got.length ? got.map((p) => `${p[0]} (${p[1]})`).join(', ') : 'nothing'}`);
    }
    check(!fixtureBad.length, 'route trial: the answer-key rules catch a missing path, a missing heading, a fenced heading, a duplicate id, an "as" that is neither value and a record with a task left out, on fixtures', fixtureBad.join('; '));
    // A choice with no consumer task: the control passes, and each way to lack one is caught by the choice rule alone.
    const tk = (id, as = 'consumer') => ({ id, as, task: 'x', expect: ['b.ts'] });
    const withTasks = (tasks) => ({ status: 'Status: maintained.', tasks });
    const choiceBad = [];
    for (const [what, tasks, ids, red] of [
      ['a choice with its task (the control)', [tk('pick-1')], ['pick'], false],
      ['a choice no task starts with', [tk('pick-1')], ['pick', 'ghost'], true],
      ['a choice only an author task starts with', [tk('pick-1'), tk('ghost-1', 'author')], ['pick', 'ghost'], true],
      ['a task id that only begins with the choice\'s letters', [tk('pickle-1')], ['pick'], true],
    ]) {
      const got = await routeProblems(withTasks(tasks), [], readFixture, ids);
      if (red ? !got.length || got.some((p) => p[0] !== 'choice') : got.length) choiceBad.push(`${what}: ${got.length ? got.map((p) => `${p[0]} (${p[1]})`).join(', ') : 'nothing was reported'}`);
    }
    check(!choiceBad.length, 'route trial: a choice of kit/choices.ts with no consumer task is caught by the choice rule alone, as is one only an author task or a longer id stands for, on fixtures', choiceBad.join('; '));
  }
}
}
