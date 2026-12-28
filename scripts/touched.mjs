// The check of a pull request (D237): only the tests of what it touched, so a small change does not run the whole suite.
// It reads the files the branch changes against its merge base with <ref> (origin/main by default), with the working tree's changes (a move counts at
// both paths), maps them to `check --only` names (`touchedFrom`, pure, tested by `scripts/test/touched.test.mjs`) and runs the narrowest check that covers them:
// the static check alone when every file is one no browser test reads (`STATIC`), `--only <names>` in the three engines when each other file maps to a name,
// a kit/core/ or other shared kit module mapping to its importers' names, direct and transitive (`importersOf`, D243), and the full check when any file maps to none
// (a module no importer maps, tokens/, the suite's harness, the build, the check itself). The full check also runs nightly on main (D237). `loop.mjs gate` runs it against loop/next.
// A plan with browsers first waits for the machine's load to fall (load-wait.mjs, D244; AFFINE_NO_LOAD_WAIT=1 does not).
//   node scripts/touched.mjs [<ref>] [--dry]    --dry prints the plan and runs nothing. Exit: the check's.
import { spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { onlyNames } from './check/only-names.mjs';
import { esbuild } from './build/bundles.mjs';
import { waitForMachine } from './load-wait.mjs';

/** Paths no browser test reads: records, the agents' files, GitHub's, and the scripts the static check alone runs (the stack's bookkeeping and the gates) or that only the public chat's Worker runs (D253), with their Node tests. */
export const STATIC = [/^docs\/(?!registry\.ts$)/, /\.md$/, /^artifacts\//, /^\.claude\//, /^\.github\//, /^INSTRUCTIONS\.md$/, /^scripts\/(stack|loop|lane-gate|renumber|board|state-digest|touched|load-wait|stack-worktree-fixtures)\.mjs$/, /^scripts\/proxy\//, /^scripts\/test\//, /^\.gitignore$/];

/** What one changed path maps to, by itself: its `check --only` names, or none. */
function namesOf(f, names) {
  const has = (n, list) => list.includes(n);
  const got = [];
  let m;
  if ((m = /^kit\/components\/([^/]+)\//.exec(f)) && has(m[1], names.components)) got.push(m[1], ...(has(m[1], names.files) ? [m[1]] : []));
  else if ((m = /^kit\/test\/([^/]+)\.test\.js$/.exec(f)) && has(m[1], names.files)) got.push(m[1]);
  else if (/^kit\/test\/beforechange\//.test(f) && has('beforechange', names.files)) got.push('beforechange');
  else if ((m = /^kit\/test\/preupgrade\/([^/]+)\.js$/.exec(f)) && (has(m[1], names.components) || has(m[1], names.keys))) got.push(m[1]);
  else if (f === 'kit/test/trigger.html' && has('block-trigger', names.keys)) got.push('block-trigger');
  else if ((m = /^kit\/patterns\/([^/]+)\//.exec(f)) && has(`pattern-${m[1]}`, names.keys)) got.push(`pattern-${m[1]}`);
  else if ((m = /^kit\/(blocks|shells)\/([^/]+)\/(?:components\/([^/]+)\/)?/.exec(f)) && has(`${m[1].slice(0, -1)}-${m[2]}`, names.keys)) {
    const owner = `${m[1].slice(0, -1)}-${m[2]}`;
    if (m[3] && !has(`${owner}-${m[3]}`, names.keys)) return [];
    got.push(owner, ...(m[3] ? [`${owner}-${m[3]}`] : []));
  } else if (/^(demo|jig)\//.test(f)) got.push('pages');
  else if (/^site\//.test(f) || f === 'docs/registry.ts') got.push('site');
  // The site draws a page from every manifest.
  if (got.length && /\.manifest\.ts$/.test(f)) got.push('site');
  return got;
}

/** A kit script outside kit/test/ that maps to no name (a kit/core/ module, a shared one) stands for its importers: the suite's harness never does. */
const SHARED_JS = /^kit\/(?!test\/).*\.m?js$/;

/**
 * @param {string[]} files  the paths changed
 * @param {{ files: string[], components: string[], keys: string[] }} names  what `onlyNames()` returns
 * @param {Record<string, string[]>} [importers]  each script's direct importers, what `importersOf()` returns; without it a shared module asks for the full check
 * @returns {{ mode: 'static' | 'only' | 'full', names: string[], why: string[] }}  why: each path no name covers, which asks for the full check
 */
export function touchedFrom(files, names, importers) {
  const out = new Set(), why = [];
  for (const f of files) {
    if (STATIC.some((re) => re.test(f))) continue;
    let got = namesOf(f, names);
    if (!got.length && importers && SHARED_JS.test(f)) {
      // Every script that imports it, directly or through others, as if it had changed; the harness and kit/test's other plumbing are not walked through.
      const seen = new Set([f]), queue = [f];
      while (queue.length) for (const i of importers[queue.shift()] ?? []) {
        if (seen.has(i)) continue;
        seen.add(i);
        const n = namesOf(i, names);
        got.push(...n);
        if (n.length || SHARED_JS.test(i)) queue.push(i);
      }
    }
    if (!got.length) { why.push(f); continue; }
    for (const n of got) out.add(n);
  }
  if (why.length) return { mode: 'full', names: [], why };
  return { mode: out.size ? 'only' : 'static', names: [...out].sort(), why: [] };
}

/** The scripts whose importers `touchedFrom` maps: the kit's, the demo's, the jig's and the site's sources. */
const GRAPH = /^(kit|demo|jig|site)\/.*\.m?js$/;

/**
 * Each script's direct importers, read by esbuild (it parses: a comment or a string imports nothing): static imports, `export … from` and `import()` with a literal,
 * a relative specifier resolved against the file, one from the root (`/kit/…`) and `@affine-ui/kit/…` through the package's `exports`. Null when esbuild is missing or a file does not parse.
 * @param {string} [cwd]  the checkout to read
 * @returns {Promise<Record<string, string[]> | null>}
 */
export async function importersOf(cwd = process.cwd()) {
  const es = await esbuild();
  if (!es) return null;
  cwd = realpathSync(cwd); // esbuild's resolveDir is the real path
  const r = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
  const files = r.stdout.split('\n').filter((f) => GRAPH.test(f) && !/\/dist\//.test(f) && existsSync(join(cwd, f)));
  const self = { 'jsx-runtime': 'core/jsx-runtime.js', 'jsx-runtime.js': 'core/jsx-runtime.js' };
  const plugin = { name: 'importers', setup(b) { b.onResolve({ filter: /.*/ }, (a) => {
    if (a.kind === 'entry-point') return;
    const pkg = /^@affine-ui\/kit\/(.+)$/.exec(a.path);
    const to = pkg ? `kit/${self[pkg[1]] ?? pkg[1]}` : a.path.startsWith('.') ? relative(cwd, resolve(a.resolveDir, a.path)).split(sep).join('/') : /^\/(kit|demo|jig|site)\//.test(a.path) ? a.path.slice(1) : null;
    return { path: to ?? a.path, external: true };
  }); } };
  const built = await es.build({ entryPoints: files, absWorkingDir: cwd, bundle: true, write: false, metafile: true, outdir: 'out', format: 'esm', logLevel: 'silent', plugins: [plugin] }).catch(() => null);
  if (!built) return null;
  const out = {};
  for (const [file, { imports }] of Object.entries(built.metafile.inputs)) for (const { path } of imports) (out[path] ??= []).includes(file) || out[path].push(file);
  return out;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const args = process.argv.slice(2), dry = args.includes('--dry'), ref = args.find((a) => !a.startsWith('--')) ?? 'origin/main';
  const git = (...a) => { const r = spawnSync('git', a, { encoding: 'utf8' }); if (r.status) { console.error(r.stderr.trim()); process.exit(2); } return r.stdout.split('\n').filter(Boolean); };
  if (ref.startsWith('origin/')) spawnSync('git', ['fetch', '-q', 'origin', ref.slice(7)]);
  const base = git('merge-base', 'HEAD', ref)[0];
  const files = [...new Set([...git('diff', '--no-renames', '--name-only', base), ...git('ls-files', '--others', '--exclude-standard')])].filter((f) => !f.startsWith('docs/loops/stack/') && f !== 'node_modules');
  const plan = touchedFrom(files, await onlyNames(), await importersOf());
  const argv = plan.mode === 'static' ? ['--static'] : plan.mode === 'only' ? ['--only', plan.names.join(',')] : [];
  console.log(`touched: ${files.length} files against ${ref} (${base.slice(0, 7)}): ${plan.mode === 'full' ? `the full check, as no name covers ${plan.why.slice(0, 4).join(', ')}${plan.why.length > 4 ? ', …' : ''}` : plan.mode === 'only' ? `the static check and the tests of ${plan.names.join(', ')}` : 'the static check alone (no browser test reads these files)'}`);
  console.log(`touched: node scripts/check.mjs ${argv.join(' ')}`.trimEnd());
  if (dry) process.exit(0);
  if (plan.mode !== 'static') await waitForMachine();
  process.exitCode = spawnSync(process.execPath, ['scripts/check.mjs', ...argv], { stdio: 'inherit' }).status ?? 2;
}
