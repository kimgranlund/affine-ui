// The check of a pull request (D237): only the tests of what it touched, so a small change does not run the whole suite.
// It reads the files the branch changes against its merge base with <ref> (origin/main by default), with the working tree's changes (a move counts at
// both paths), maps them to `check --only` names (`touchedFrom`, pure, tested by `scripts/test/touched.test.mjs`) and runs the narrowest check that covers them:
// the static check alone when every file is one no browser test reads (`STATIC`), `--only <names>` in the three engines when each other file maps to a name,
// and the full check when any file maps to none (kit/core/, tokens/, a shared module, the suite's harness, the build, the check itself). The full check also runs nightly on main (D237).
//   node scripts/touched.mjs [<ref>] [--dry]    --dry prints the plan and runs nothing. Exit: the check's.
import { spawnSync } from 'node:child_process';
import { onlyNames } from './check/only-names.mjs';

/** Paths no browser test reads: records, the agents' files, GitHub's, and the scripts the static check alone runs (the stack's bookkeeping and the gates), with their Node tests. */
export const STATIC = [/^docs\/(?!registry\.ts$)/, /\.md$/, /^artifacts\//, /^\.claude\//, /^\.github\//, /^INSTRUCTIONS\.md$/, /^scripts\/(stack|loop|lane-gate|renumber|board|state-digest|touched|stack-worktree-fixtures)\.mjs$/, /^scripts\/test\//, /^\.gitignore$/];

/**
 * @param {string[]} files  the paths changed
 * @param {{ files: string[], components: string[], keys: string[] }} names  what `onlyNames()` returns
 * @returns {{ mode: 'static' | 'only' | 'full', names: string[], why: string[] }}  why: each path no name covers, which asks for the full check
 */
export function touchedFrom(files, names) {
  const out = new Set(), why = [];
  const has = (n, list) => list.includes(n);
  for (const f of files) {
    if (STATIC.some((re) => re.test(f))) continue;
    const got = [];
    let m;
    if ((m = /^kit\/components\/([^/]+)\//.exec(f)) && has(m[1], names.components)) got.push(m[1], ...(has(m[1], names.files) ? [m[1]] : []));
    else if ((m = /^kit\/test\/([^/]+)\.test\.js$/.exec(f)) && has(m[1], names.files)) got.push(m[1]);
    else if (/^kit\/test\/beforechange\//.test(f) && has('beforechange', names.files)) got.push('beforechange');
    else if ((m = /^kit\/test\/preupgrade\/([^/]+)\.js$/.exec(f)) && (has(m[1], names.components) || has(m[1], names.keys))) got.push(m[1]);
    else if (f === 'kit/test/trigger.html' && has('block-trigger', names.keys)) got.push('block-trigger');
    else if ((m = /^kit\/patterns\/([^/]+)\//.exec(f)) && has(`pattern-${m[1]}`, names.keys)) got.push(`pattern-${m[1]}`);
    else if ((m = /^kit\/(blocks|shells)\/([^/]+)\/(?:components\/([^/]+)\/)?/.exec(f)) && has(`${m[1].slice(0, -1)}-${m[2]}`, names.keys)) {
      const owner = `${m[1].slice(0, -1)}-${m[2]}`; got.push(owner);
      if (m[3]) { if (has(`${owner}-${m[3]}`, names.keys)) got.push(`${owner}-${m[3]}`); else { why.push(f); continue; } }
    } else if (/^(demo|jig)\//.test(f)) got.push('pages');
    else if (/^site\//.test(f) || f === 'docs/registry.ts') got.push('site');
    if (!got.length) { why.push(f); continue; }
    // The site draws a page from every manifest.
    if (/\.manifest\.ts$/.test(f)) got.push('site');
    for (const n of got) out.add(n);
  }
  if (why.length) return { mode: 'full', names: [], why };
  return { mode: out.size ? 'only' : 'static', names: [...out].sort(), why: [] };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const args = process.argv.slice(2), dry = args.includes('--dry'), ref = args.find((a) => !a.startsWith('--')) ?? 'origin/main';
  const git = (...a) => { const r = spawnSync('git', a, { encoding: 'utf8' }); if (r.status) { console.error(r.stderr.trim()); process.exit(2); } return r.stdout.split('\n').filter(Boolean); };
  if (ref.startsWith('origin/')) spawnSync('git', ['fetch', '-q', 'origin', ref.slice(7)]);
  const base = git('merge-base', 'HEAD', ref)[0];
  const files = [...new Set([...git('diff', '--no-renames', '--name-only', base), ...git('ls-files', '--others', '--exclude-standard')])].filter((f) => !f.startsWith('docs/loops/stack/'));
  const plan = touchedFrom(files, await onlyNames());
  const argv = plan.mode === 'static' ? ['--static'] : plan.mode === 'only' ? ['--only', plan.names.join(',')] : [];
  console.log(`touched: ${files.length} files against ${ref} (${base.slice(0, 7)}): ${plan.mode === 'full' ? `the full check, as no name covers ${plan.why.slice(0, 4).join(', ')}${plan.why.length > 4 ? ', …' : ''}` : plan.mode === 'only' ? `the static check and the tests of ${plan.names.join(', ')}` : 'the static check alone (no browser test reads these files)'}`);
  console.log(`touched: node scripts/check.mjs ${argv.join(' ')}`.trimEnd());
  if (dry) process.exit(0);
  process.exitCode = spawnSync(process.execPath, ['scripts/check.mjs', ...argv], { stdio: 'inherit' }).status ?? 2;
}
