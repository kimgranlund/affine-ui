// The lane gate (D226, D232, D237): whether a pull request into main may merge, and whether Kim audits it after the merge. `.github/workflows/lane.yml` runs it as the required check `lane`
// on every change to the pull request (push, body, labels, ready), reading the pull request's live state, so marking it ready never skips it.
// `decide(input)` is pure and tested by `scripts/test/lane-gate.test.mjs`; the command reads git and the pull request's JSON and prints the verdict.
//   node scripts/lane-gate.mjs --base <sha> --head <sha> --pr <pr.json> [--green-tags <tags.txt>]   exit 0 merge may go, 1 held (each reason printed)
// pr.json is `gh api repos/{owner}/{repo}/pulls/{n}`'s answer (body, labels, base.ref); tags.txt `git ls-remote --tags origin 'green-*'`'s. The browsers are not its job: a session runs the tests of what it touched, and the full check runs nightly on main (D237).
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** The lanes a pull request's body names on a line `Lane: <lane>` (`.github/pull_request_template.md`). */
export const LANES = ['quick', 'standard', 'deep'];
/** Paths Kim audits after the merge (D232: merge first, audit later; they no longer wait for Kim), whatever the lane: the gate itself, CI, the stack (with its renumbering, which rewrites a branch's history) and the check, the published packages' manifests, the kit's core, the tokens (the system) and the Compose kernel. Markdown under them is a record, not audited. */
export const AUDIT = [/^\.github\//, /^\.claude\/settings\.json$/, /^package(-lock)?\.json$/, /^packages\//, /^scripts\/(lane-gate|touched|stack|gate|check|renumber)\.mjs$/, /^scripts\/check\//, /^kit\/core\//, /^tokens\//, /^compose\/[^/]+\.js$/];
/** Paths a record changes: docs and Markdown anywhere, and the published pages' bytes. Under an audit path they are not audited. */
export const RECORD = [/^docs\//, /\.md$/, /^artifacts\//];
/** The label `.github/workflows/lane.yml` puts on a pull request the gate marks for audit; `.github/workflows/audit.yml` lists the merged ones each day. */
export const AUDIT_LABEL = 'audit';
/** The words the command prints for a pull request marked for audit; `.github/workflows/lane.yml` greps them (the tests hold the two together). */
export const AUDIT_NOTE = 'audit after the merge';

/** The command's first line for a verdict. */
export const summary = (v) => `lane: ${v.lane ?? 'none'}${v.audit ? `, ${AUDIT_NOTE}` : ''}`;
/** A stack layer's commit subject, `L-<n>: <title>`. */
const LAYER = /^(L-\d+): (.+)$/;
const GREEN = /^green-(\d+): the full check at ([0-9a-f]{7,40})/; // a superseded record ("green-<n> (superseded by sync, D227): …") is never tagged

const any = (res, f) => res.some((re) => re.test(f));

/**
 * @param {{ base: string, body: string | null, files: string[],
 *   commits: { sha: string, parents: string[], subject: string }[], greenTags?: Record<string, string> }} input
 *   commits: the pull request's own, oldest first; files: everything it changes against its base; greenTags: main's tags `green-<n>` to their commits.
 * @returns {{ ok: boolean, lane: string | null, audit: boolean, reasons: string[] }}
 */
export function decide({ base, body, files, commits, greenTags = {} }) {
  const reasons = [];
  if (base !== 'main') reasons.push(`the base is ${base}, not main: the gate holds only pull requests into main`);
  const m = /^\s*Lane:\s*`?(\w+)`?/im.exec(body ?? '');
  const lane = m && LANES.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : null;
  if (!lane) reasons.push(`no lane: the body needs a line "Lane: quick", "Lane: standard" or "Lane: deep" (.github/pull_request_template.md)`);
  const audit = lane === 'deep' || files.some((f) => any(AUDIT, f) && !any(RECORD, f));
  if (lane === 'quick' && files.length > 3) reasons.push(`the quick lane is at most three files; this changes ${files.length}: say "Lane: standard"`);
  // A branch renumbered on sync whose rewritten history (<branch>-r<n>) was merged back into the old branch carries each stack layer twice, under two numbers (PR 39):
  // the new branch's pull request replaces the old one (D227), so the copies never reach main.
  // Only a pair a sync in the range renumbered (its subject names `old → new`) counts: an undo's subject, or a title used again, repeats by design.
  // Either order: a merged-back history lists the newer numbers first (PR 39). Each pair is said once.
  const syncs = commits.filter((c) => c.subject.startsWith('sync: ')).map((c) => c.subject).join('\n'), seen = new Map(), said = new Set();
  const moved = (a, b) => [`${a} → ${b}`, `${b} → ${a}`].some((p) => new RegExp(`(^|[^\\d])${p}(?!\\d)`, 'm').test(syncs));
  for (const c of commits) {
    const m = LAYER.exec(c.subject); if (!m) continue;
    // A sync rewrites the ids inside a title too ("Review fixes, L-513: …"), so titles are compared with their ids taken out.
    const [, id, title] = m, key = title.replace(/L-\d+/g, 'L-#'), ids = seen.get(key) ?? new Set();
    seen.set(key, ids.add(id));
    for (const twin of ids) if (twin !== id && moved(twin, id) && !said.has(`${twin} ${id}`) && !said.has(`${id} ${twin}`)) { said.add(`${twin} ${id}`); reasons.push(`${id} and ${twin} are the same stack layer ("${title.slice(0, 60)}") under two numbers: a renumbered history was merged back into the old branch. Push the <branch>-r<n> branch that sync made, open its own pull request and close this one (D227, .github/CONTEXT.md)`); }
  }
  // A record a batch still makes (a release, a publish) must not take a number main tagged elsewhere: green-tag would refuse it after the merge.
  for (const c of commits) {
    const g = GREEN.exec(c.subject); if (!g) continue;
    const [, n, sha] = g, at = greenTags[`green-${n}`];
    if (at && !at.startsWith(sha) && !sha.startsWith(at)) reasons.push(`green-${n} is already main's tag on ${at.slice(0, 12)}: node scripts/stack.mjs sync, then batch again for the next number`);
  }
  return { ok: reasons.length === 0, lane, audit, reasons };
}

const flag = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : undefined; };
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const git = (...a) => { const r = spawnSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.error(r.stderr); process.exit(2); } return r.stdout.trim(); };
  const baseSha = flag('base'), head = flag('head'), pr = JSON.parse(readFileSync(flag('pr'), 'utf8'));
  const lines = (s) => s.split('\n').filter(Boolean);
  const commits = lines(git('rev-list', '--reverse', head, `^${baseSha}`)).map((sha) => {
    const [parents, subject] = git('log', '-1', '--format=%P%n%s', sha).split('\n');
    return { sha, parents: parents.split(' ').filter(Boolean), subject };
  });
  const greenTags = {};
  const tags = flag('green-tags'); if (tags) for (const l of lines(readFileSync(tags, 'utf8'))) { const [sha, ref] = l.split(/\s+/); const t = ref.replace(/^refs\/tags\//, '').replace(/\^\{\}$/, ''); if (ref.endsWith('^{}') || !greenTags[t]) greenTags[t] = sha; }
  const v = decide({ base: pr.base.ref, body: pr.body, files: lines(git('diff', '--name-only', `${git('merge-base', baseSha, head)}...${head}`)), commits, greenTags });
  console.log(summary(v));
  for (const r of v.reasons) console.log(`held: ${r}`);
  console.log(v.ok ? 'the gate passes' : 'the gate holds');
  process.exit(v.ok ? 0 : 1);
}
