// The lane gate (D226, D232): whether a pull request into main may merge, and whether Kim audits it after the merge. `.github/workflows/lane.yml` runs it as the required check `lane`
// on every change to the pull request (push, body, labels, ready), reading the pull request's live state, so marking it ready never skips it.
// `decide(input)` is pure and tested by `scripts/test/lane-gate.test.mjs`; the command reads git and the pull request's JSON and prints the verdict.
//   node scripts/lane-gate.mjs --base <sha> --head <sha> --pr <pr.json> [--green-tags <tags.txt>]   exit 0 merge may go, 1 held (each reason printed)
// pr.json is `gh api repos/{owner}/{repo}/pulls/{n}`'s answer (body, labels, base.ref); tags.txt is `git ls-remote --tags origin 'green-*'`'s.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** The lanes a pull request's body names on a line `Lane: <lane>` (`.github/pull_request_template.md`). */
export const LANES = ['quick', 'standard', 'deep'];
/** Paths Kim audits after the merge (D232: merge first, audit later; they no longer wait for Kim), whatever the lane: the gate itself, CI, the stack (with its renumbering, which rewrites a branch's history) and the check, the published packages' manifests, the kit's core, the tokens (the system) and the Compose kernel. Markdown under them is a record, not audited. */
export const AUDIT = [/^\.github\//, /^\.claude\/settings\.json$/, /^package(-lock)?\.json$/, /^packages\//, /^scripts\/(lane-gate|stack|gate|check|renumber)\.mjs$/, /^scripts\/check\//, /^kit\/core\//, /^tokens\//, /^compose\/[^/]+\.js$/];
/** Paths a record changes: docs and Markdown anywhere, and the published pages' bytes. A pull request of only these needs no green batch. */
export const RECORD = [/^docs\//, /\.md$/, /^artifacts\//];
/** The label `.github/workflows/lane.yml` puts on a pull request the gate marks for audit; `.github/workflows/audit.yml` lists the merged ones each day. */
export const AUDIT_LABEL = 'audit';
/** The words the command prints for a pull request marked for audit; `.github/workflows/lane.yml` greps them (the tests hold the two together). */
export const AUDIT_NOTE = 'audit after the merge';

/** The command's first line for a verdict. */
export const summary = (v) => `lane: ${v.lane ?? 'none'}${v.audit ? `, ${AUDIT_NOTE}` : ''}`;
const GREEN = /^green-(\d+): the full check at ([0-9a-f]{7,40})/;

const any = (res, f) => res.some((re) => re.test(f));

/**
 * @param {{ base: string, body: string | null, files: string[],
 *   commits: { sha: string, parents: string[], subject: string, files: string[] }[],
 *   greenTags: Record<string, string> }} input
 *   commits: the pull request's own, oldest first; files: everything it changes against its base; greenTags: main's tags `green-<n>` to their commits.
 * @returns {{ ok: boolean, lane: string | null, audit: boolean, reasons: string[] }}
 */
export function decide({ base, body, files, commits, greenTags }) {
  const reasons = [];
  if (base !== 'main') reasons.push(`the base is ${base}, not main: the gate holds only pull requests into main`);
  const m = /^\s*Lane:\s*`?(\w+)`?/im.exec(body ?? '');
  const lane = m && LANES.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : null;
  if (!lane) reasons.push(`no lane: the body needs a line "Lane: quick", "Lane: standard" or "Lane: deep" (.github/pull_request_template.md)`);
  const audit = lane === 'deep' || files.some((f) => any(AUDIT, f) && !any(RECORD, f));
  if (lane === 'quick' && files.length > 3) reasons.push(`the quick lane is at most three files; this changes ${files.length}: say "Lane: standard"`);
  const code = files.filter((f) => !any(RECORD, f));
  if (code.length) {
    // The newest green record, and what came after it: only record paths, no merge (a merge brings in work the batch did not check).
    let i = commits.length - 1;
    while (i >= 0 && !GREEN.test(commits[i].subject)) i--;
    if (i < 0) reasons.push(`no green batch: it changes ${code.slice(0, 3).join(', ')}${code.length > 3 ? ', …' : ''}, so its branch ends with \`node scripts/stack.mjs batch --no-tag\`'s record`);
    else {
      const rec = commits[i], [, n, sha] = GREEN.exec(rec.subject), tag = `green-${n}`;
      if (!rec.parents[0]?.startsWith(sha) && !sha.startsWith(rec.parents[0] ?? '-')) reasons.push(`${tag} names ${sha}, but its record sits on ${rec.parents[0]?.slice(0, 12)}: a record goes right on the commit it checked`);
      if (greenTags[tag] && !greenTags[tag].startsWith(sha) && !sha.startsWith(greenTags[tag])) reasons.push(`${tag} is already main's tag on ${greenTags[tag].slice(0, 12)}: bring main in and batch again, for the next number`);
      for (const c of commits.slice(i + 1)) {
        if (c.parents.length > 1) reasons.push(`${c.sha.slice(0, 12)} is a merge after ${tag}: batch again on top of it`);
        const late = c.files.filter((f) => !any(RECORD, f));
        if (late.length) reasons.push(`${c.sha.slice(0, 12)} changes ${late.slice(0, 3).join(', ')} after ${tag}, which did not check it: batch again`);
      }
    }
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
    return { sha, parents: parents.split(' ').filter(Boolean), subject, files: parents.includes(' ') ? [] : lines(git('diff-tree', '--no-commit-id', '--name-only', '-r', sha)) };
  });
  const greenTags = {};
  const tags = flag('green-tags'); if (tags) for (const l of lines(readFileSync(tags, 'utf8'))) { const [sha, ref] = l.split(/\s+/); const t = ref.replace(/^refs\/tags\//, '').replace(/\^\{\}$/, ''); if (ref.endsWith('^{}') || !greenTags[t]) greenTags[t] = sha; }
  const v = decide({ base: pr.base.ref, body: pr.body, files: lines(git('diff', '--name-only', `${git('merge-base', baseSha, head)}...${head}`)), commits, greenTags });
  console.log(summary(v));
  for (const r of v.reasons) console.log(`held: ${r}`);
  console.log(v.ok ? 'the gate passes' : 'the gate holds');
  process.exit(v.ok ? 0 : 1);
}
